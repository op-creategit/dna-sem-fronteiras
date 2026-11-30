// Vozes dos personagens (Kokoro local, pt-BR) + tratamento + tempos + envelopes para lip-sync.
// Uso: HF=<plugin-cli.mjs> HYPERFRAMES_PYTHON=<venv python> node tools/tts.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const root = new URL("..", import.meta.url).pathname;
const S = JSON.parse(readFileSync(root + "script.json", "utf8"));
const HF = process.env.HF;
const GAP = 0.35, TAIL = 0.7, SR = 48000, FPS = 30;
const vdir = root + "assets/voice/";
mkdirSync(vdir, { recursive: true });
const cacheF = vdir + ".cache.json";
const cache = existsSync(cacheF) ? JSON.parse(readFileSync(cacheF, "utf8")) : {};
const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

// cadeia de tratamento por personagem
const chain = (q, v) => {
  const f = [];
  if (v.semitons) f.push(`rubberband=pitch=${Math.pow(2, v.semitons / 12).toFixed(5)}`);
  f.push("highpass=f=75", "equalizer=f=250:t=q:w=1.2:g=-2", "equalizer=f=3200:t=q:w=1.4:g=2.5", "equalizer=f=9000:t=q:w=1:g=1.5");
  f.push("acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2");
  if (q === "N") f.push("aecho=0.85:0.6:38|61:0.07|0.04");
  f.push("loudnorm=I=-17:TP=-2:LRA=7", `aresample=${SR}`);
  return f.join(",");
};
// envelope RMS a 30 fps, normalizado 0..1 (para a boca dos personagens)
const envelope = (file) => {
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-f", "s16le", "-ac", "1", "-ar", "12000", "-"], { maxBuffer: 1 << 28 });
  const n = raw.length / 2, hop = 12000 / FPS, out = [];
  for (let i = 0; i < n; i += hop) {
    let s = 0, c = 0;
    for (let j = i; j < Math.min(n, i + hop); j++) { const x = raw.readInt16LE(j * 2) / 32768; s += x * x; c++; }
    out.push(Math.sqrt(s / Math.max(1, c)));
  }
  const mx = Math.max(...out, 1e-6);
  return out.map((x) => +Math.min(1, Math.pow(x / mx, 0.7) * 1.15).toFixed(2));
};

const timing = { scenes: [], total: 0 };
const concat = [];
const sil = (d, name) => { const f = vdir + `.sil-${name}.wav`; ff(["-f", "lavfi", "-i", `anullsrc=r=${SR}:cl=mono`, "-t", d.toFixed(3), f]); concat.push(f); };
let t = 0;
for (const sc of S.cenas) {
  const scene = { id: sc.id, start: +t.toFixed(3), lines: [] };
  let lt = sc.pre || 0;
  if (lt > 0) sil(lt, sc.id + "-pre");
  sc.falas.forEach((p, i) => {
    const v = S.vozes[p.q], say = p.say || p.cap;
    const h = createHash("sha1").update(JSON.stringify([say, v, chain(p.q, v)])).digest("hex");
    const out = vdir + `${p.id}.wav`;
    if (cache[p.id] !== h || !existsSync(out)) {
      const rawf = vdir + `.raw-${p.id}.wav`;
      execFileSync("node", [HF, "tts", say, "-v", v.voz, "-l", "pt-br", "-s", String(v.vel), "-o", rawf], { stdio: "ignore" });
      // corta silêncio das pontas e trata
      ff(["-i", rawf, "-af", `silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,${chain(p.q, v)}`, "-ac", "1", out]);
      cache[p.id] = h;
    }
    const d = dur(out);
    const line = { id: p.id, q: p.q, cap: p.cap, start: +lt.toFixed(3), end: +(lt + d).toFixed(3) };
    if (p.q === "M" || p.q === "P" || p.q === "T") line.env = envelope(out);
    scene.lines.push(line);
    concat.push(out); lt += d;
    const g = (i < sc.falas.length - 1 ? GAP : 0) + (p.pausa || 0);
    if (g > 0) { sil(g, p.id + "-gap"); lt += g; }
  });
  const tail = sc.pos ?? TAIL;
  let total = lt + tail;
  if (sc.min && total < sc.min) total = sc.min;
  sil(total - lt, sc.id + "-tail");
  scene.duration = +total.toFixed(3);
  timing.scenes.push(scene);
  t += total;
  process.stdout.write(`${sc.id} ${total.toFixed(1)}s  `);
}
timing.total = +t.toFixed(3);
writeFileSync(cacheF, JSON.stringify(cache, null, 1));
writeFileSync(root + "timing.json", JSON.stringify(timing));
writeFileSync(vdir + ".list.txt", concat.map((f) => `file '${f}'`).join("\n"));
ff(["-f", "concat", "-safe", "0", "-i", vdir + ".list.txt", "-ar", String(SR), "-ac", "1", root + "assets/vozes.wav"]);
console.log("\ntotal", timing.total.toFixed(1), "s");
