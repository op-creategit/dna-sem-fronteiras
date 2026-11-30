// Monta assets/trilha.wav: camas sonoras (abaixam sob as vozes) + batidas sincronizadas com a imagem.
import { readFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const root = new URL("..", import.meta.url).pathname;
const timing = JSON.parse(readFileSync(root + "timing.json", "utf8"));
const S = JSON.parse(readFileSync(root + "sound.json", "utf8"));
const SR = 48000, total = timing.total, tmp = root + ".mix/";
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const ff = (a) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...a], { maxBuffer: 1 << 28 });
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const sc = Object.fromEntries(timing.scenes.map((s) => [s.id, s]));
const line = {}; for (const s of timing.scenes) for (const l of s.lines) line[l.id] = { ...l, s: s.start };
const at = (ref) => {
  if (ref.includes("|")) { const [id, w] = ref.split("|"); return sc[id].start + (w === "end" ? sc[id].duration : +w); }
  if (ref.endsWith(">")) { const l = line[ref.slice(0, -1)]; return l.s + l.end; }
  const [id, w] = ref.split(":"); const l = line[id];
  if (!w) return l.s + l.start;
  const i = l.cap.indexOf(w); if (i < 0) throw new Error(`"${w}" não está em ${id}`);
  return l.s + l.start + (i / l.cap.length) * (l.end - l.start);
};
const peak = (f) => {
  const raw = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "s16le", "-ac", "1", "-ar", "8000", "-"], { maxBuffer: 1 << 28 });
  let mx = 0, idx = 0; for (let i = 0; i < raw.length / 2; i++) { const v = Math.abs(raw.readInt16LE(i * 2)); if (v > mx) { mx = v; idx = i; } }
  return idx / 8000;
};
const sfx = (n) => root + `assets/sfx/${n}.mp3`;
let k = 0;
const layer = (file, start, d, { vol = 1, fi = 0.05, fo = 0.1, ss = 0, loop = false }) => {
  const out = tmp + `${String(k++).padStart(3, "0")}.wav`;
  start = Math.max(0, start); d = Math.min(d, total - start); if (d <= 0.05) return null;
  const af = [`afade=t=in:d=${fi}`, `afade=t=out:st=${Math.max(0, d - fo).toFixed(3)}:d=${fo}`, `volume=${vol}`, `adelay=${Math.round(start * 1000)}:all=1`, `apad=whole_dur=${total.toFixed(3)}`].join(",");
  ff([...(loop ? ["-stream_loop", "-1"] : []), "-ss", String(ss), "-t", d.toFixed(3), "-i", file, "-af", af, "-ar", String(SR), "-ac", "2", out]);
  return out;
};
// camas
const beds = [];
for (const c of S.camas) {
  const a = at(c.de) + (c.off || 0), b = at(c.ate) + (c.off2 || 0);
  const src = sfx(c.f), len = dur(src), ss = (c.ss || 0) % Math.max(1, len - 1);
  const o = layer(src, a, b - a, { vol: c.vol, fi: c.fi, fo: c.fo, ss, loop: true });
  if (o) beds.push(o);
}
// batidas
const hits = [];
const pk = {};
const hit = (f, t, vol, usePeak) => {
  const src = sfx(f); const p = usePeak ? (pk[f] ??= peak(src)) : 0;
  const start = t - p + 1 / 30, d = Math.min(dur(src), 8);
  const o = layer(src, start, d, { vol, fi: 0.005, fo: 0.25 }); if (o) hits.push(o);
};
for (const h of S.batidas) hit(h.f, at(h.em) + (h.off || 0), h.vol, h.pico);
// os 7 cortes da beta-oxidação (mesma conta da cena c10)
const c10 = sc.c10, L = (id) => line[id];
const cuts = [at("c10b:cortados")];
const a0 = L("c10e").s + L("c10e").start + 0.1, a1 = L("c10e").s + L("c10e").end + 0.2, step = (a1 - a0) / 6;
for (let i = 2; i <= 7; i++) cuts.push(a0 + (i - 1) * step);
const tes = sfx(S.cortes_beta.f), tp = (pk.tes ??= peak(tes));
cuts.forEach((t) => { const o = layer(tes, t - tp + 1 / 30, 0.9, { vol: S.cortes_beta.vol, fi: 0.005, fo: 0.2, ss: 0 }); if (o) hits.push(o); });
// mixagem: camas abaixam sob as vozes; batidas por cima
const mixList = (files, out) => {
  const inputs = files.flatMap((f) => ["-i", f]);
  ff([...inputs, "-filter_complex", `amix=inputs=${files.length}:normalize=0:dropout_transition=0`, "-ar", String(SR), "-ac", "2", out]);
};
mixList(beds, tmp + "camas.wav");
mixList(hits, tmp + "batidas.wav");
ff(["-i", tmp + "camas.wav", "-i", root + "assets/vozes.wav", "-i", tmp + "batidas.wav", "-filter_complex",
  "[1:a]aformat=channel_layouts=stereo,asplit=1[key];[0:a][key]sidechaincompress=threshold=0.035:ratio=4:attack=30:release=500:makeup=1[duck];[duck][2:a]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=false",
  "-ar", String(SR), "-ac", "2", root + "assets/trilha.wav"]);
console.log("trilha:", beds.length, "camas,", hits.length, "batidas,", dur(root + "assets/trilha.wav").toFixed(1), "s");
