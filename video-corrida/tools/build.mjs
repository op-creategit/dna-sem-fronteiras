// Monta index.html e compositions/legendas.html a partir de timing.json;
// injeta tempos/envelopes nas cenas (/*@T*/ ... /*@T-end*/) e os personagens (<!--@CHAR nome prefixo estilo-->).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const root = new URL("..", import.meta.url).pathname;
const timing = JSON.parse(readFileSync(root + "timing.json", "utf8"));
const script = JSON.parse(readFileSync(root + "script.json", "utf8"));
const fdur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const total = timing.total;
const chars = { mito: readFileSync(root + "assets/chars/mito.svg", "utf8"), tato: readFileSync(root + "assets/chars/tato.svg", "utf8") };

for (const s of timing.scenes) {
  const f = root + `compositions/${s.id}.html`;
  if (!existsSync(f)) continue;
  const T = {};
  for (const l of s.lines) T[l.id] = l.env ? [l.start, l.end, l.cap, l.env] : [l.start, l.end, l.cap];
  let src = readFileSync(f, "utf8");
  src = src.replace(/\/\*@T\*\/[\s\S]*?\/\*@T-end\*\//, `/*@T*/const T = ${JSON.stringify(T)}; const D = ${s.duration};/*@T-end*/`);
  // personagens: o bloco gerado fica entre marcadores para poder ser regenerado
  src = src.replace(/<!--@CHAR (\w+) (\w+) "([^"]*)"-->[\s\S]*?<!--@\/CHAR-->/g, (_, n, p, st) => `<!--@CHAR ${n} ${p} "${st}"-->${chars[n].replaceAll("@", p).replace("<svg ", `<svg style="${st}" `).trim()}<!--@/CHAR-->`);
  src = src.replace(/<!--@CHAR (\w+) (\w+) "([^"]*)"-->(?!<svg)/g, (_, n, p, st) => `<!--@CHAR ${n} ${p} "${st}"-->${chars[n].replaceAll("@", p).replace("<svg ", `<svg style="${st}" `).trim()}<!--@/CHAR-->`);
  writeFileSync(f, src);
}

// legendas: grupos curtos, com o nome de quem fala
const who = { T: ["TAMU", "var(--tamu)"], M: ["MITO", "var(--mito)"], P: ["TATO", "var(--tato)"] };
const groups = [];
for (const s of timing.scenes) for (const l of s.lines) {
  const segs = []; let cur = [];
  for (const w of l.cap.split(/\s+/)) { cur.push(w); if (/[.:?!;,]$/.test(w) && cur.length >= 3) { segs.push(cur); cur = []; } }
  if (cur.length) { if (cur.length <= 2 && segs.length) segs[segs.length - 1].push(...cur); else segs.push(cur); }
  const chunks = [];
  for (const sg of segs) { const n = Math.ceil(sg.length / 7), sz = Math.ceil(sg.length / n); for (let i = 0; i < sg.length; i += sz) chunks.push(sg.slice(i, i + sz).join(" ")); }
  const len = chunks.reduce((n, c) => n + c.length + 1, 0);
  let acc = 0;
  chunks.forEach((c) => {
    const a = s.start + l.start + (acc / len) * (l.end - l.start);
    acc += c.length + 1;
    const b = s.start + l.start + (acc / len) * (l.end - l.start);
    groups.push({ text: c, q: l.q, start: +a.toFixed(3), end: +b.toFixed(3) });
  });
}
groups.forEach((g, i) => { const nx = groups[i + 1]; g.hold = +Math.min(g.end + 0.4, nx ? nx.start - 0.02 : total).toFixed(3); });
const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
writeFileSync(root + "compositions/legendas.html", `<template>
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    .lg { position: absolute; left: 0; right: 0; bottom: 64px; text-align: center; opacity: 0; }
    .lg span { display: inline-block; max-width: 1560px; padding: 10px 26px 13px; background: rgba(18,9,4,0.72); color: #FBF3E4; font: 800 44px/1.25 Nunito, sans-serif; }
    .lg em { font-style: normal; margin-right: 14px; font: 400 44px/1 "League Gothic", sans-serif; letter-spacing: 0.06em; }
  </style>
  <div id="root" data-composition-id="legendas" data-width="1920" data-height="1080">
${groups.map((g, i) => `    <div id="lg-${i}" class="lg"><span>${who[g.q] ? `<em style="color:${who[g.q][1]}">${who[g.q][0]}</em>` : ""}${esc(g.text)}</span></div>`).join("\n")}
  </div>
  <script>
    const G = ${JSON.stringify(groups.map((g) => [g.start, g.hold]))};
    const tl = gsap.timeline({ paused: true });
    G.forEach(([a, b], i) => {
      const el = "#lg-" + i;
      tl.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.14, ease: "power2.out" }, Math.max(0.05, a));
      tl.to(el, { opacity: 0, duration: 0.1, ease: "power2.in" }, b - 0.1);
      tl.set(el, { opacity: 0, visibility: "hidden" }, b);
    });
    window.__timelines["legendas"] = tl;
  </script>
</template>
`);

const vars = [
  { id: "color-ink", type: "color", label: "Texto", default: "#F7EEDC" },
  { id: "color-accent", type: "color", label: "Destaque", default: "#F2A33A" },
  { id: "font-display", type: "string", label: "Fonte de títulos", default: "League Gothic" },
];
const hosts = timing.scenes.filter((s) => existsSync(root + `compositions/${s.id}.html`));
const vozD = +Math.min(fdur(root + "assets/vozes.wav"), total).toFixed(3);
const hasTrilha = existsSync(root + "assets/trilha.wav");
writeFileSync(root + "index.html", `<!doctype html>
<html lang="pt-BR" data-composition-variables='${JSON.stringify(vars)}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="assets/vendor/gsap.min.js"></script>
    <script src="assets/kit.js"></script>
    <link rel="stylesheet" href="assets/shared.css" />
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1920" data-height="1080">
      <div id="fundo" class="full" style="background:#140A04"></div>
${hosts.map((s) => `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${s.duration}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`).join("\n")}
      <div id="legendas" data-composition-id="legendas" data-composition-src="compositions/legendas.html" data-start="0" data-duration="${total}" data-track-index="2" data-track-kind="captions" data-width="1920" data-height="1080"></div>
      <audio id="vozes" class="clip" src="assets/vozes.wav" data-start="0" data-duration="${vozD}" data-track-index="3" data-volume="1"></audio>
${hasTrilha ? `      <audio id="trilha" class="clip" src="assets/trilha.wav" data-start="0" data-duration="${+Math.min(fdur(root + "assets/trilha.wav"), total).toFixed(3)}" data-track-index="4" data-volume="1"></audio>` : ""}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log("total", total, "s ·", hosts.length, "cenas ·", groups.length, "legendas", hasTrilha ? "· com trilha" : "· sem trilha");
