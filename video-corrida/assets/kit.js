// Kit compartilhado pelas cenas. Tudo é função do tempo da timeline (determinístico).
window.KIT = {
  make(tl, T) {
    const K = (id, w, f = 0) => {
      const L = T[id]; if (!L) throw new Error("fala inexistente " + id);
      const [a, b, c] = L;
      if (w) { const i = c.indexOf(w); if (i < 0) throw new Error(`"${w}" não está em ${id}`); return a + (i / c.length) * (b - a); }
      return a + f * (b - a);
    };
    const E = (id) => T[id][1];
    const IN = (s, t, d = 0.45, from = {}, to = {}) =>
      tl.fromTo(s, { opacity: 0, filter: "blur(10px)", ...from }, { opacity: 1, filter: "blur(0px)", duration: d, ease: "power3.out", immediateRender: false, ...to }, t);
    const OUT = (s, t, d = 0.25, to = {}) => tl.to(s, { opacity: 0, filter: "blur(8px)", duration: d, ease: "power2.in", ...to }, t);
    const POP = (s, t, d = 0.45) => tl.fromTo(s, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: d, ease: "back.out(2.2)", immediateRender: false }, t);
    // câmera numa ilustração: de um estado a outro
    const CAM = (s, t, d, from, to, ease = "sine.inOut") => tl.fromTo(s, from, { ...to, duration: d, ease, immediateRender: t <= 0.001 }, t);
    // boca pelos envelopes da fala (30 fps)
    const LIPS = (mouth, ids, base = 3, amp = 20, total = 60) => {
      const lines = ids.map((id) => T[id]).filter((l) => l && l[3]);
      const el = document.querySelectorAll(mouth);
      const p = { t: 0 };
      const upd = () => {
        let v = 0;
        for (const [a, b, , env] of lines) if (p.t >= a && p.t < b) { v = env[Math.min(env.length - 1, Math.floor((p.t - a) * 30))] || 0; break; }
        el.forEach((m) => m.setAttribute("ry", (base + amp * v).toFixed(2)));
      };
      upd();
      tl.to(p, { t: total, duration: total, ease: "none", onUpdate: upd }, 0);
    };
    // piscadas em instantes fixos
    const BLINK = (lid, times) => times.forEach((t) => {
      tl.to(lid, { scaleY: 0.08, duration: 0.06, ease: "power1.in", transformOrigin: "50% 50%" }, t);
      tl.to(lid, { scaleY: 1, duration: 0.09, ease: "power1.out" }, t + 0.08);
    });
    // respiração/flutuação do personagem (atuação, não decoração)
    const BOB = (s, total, amp = 5, period = 2.4, rot = 0) => {
      const el = document.querySelectorAll(s); const p = { t: 0 };
      const upd = () => el.forEach((e, i) => gsap.set(e, { y: amp * Math.sin((p.t / period + i * 0.3) * Math.PI * 2), rotation: rot * Math.sin((p.t / (period * 1.3)) * Math.PI * 2) }));
      upd(); tl.to(p, { t: total, duration: total, ease: "none", onUpdate: upd }, 0);
    };
    // corrente do Tato ondulando
    const WIGGLE = (beads, total, amp = 7, speed = 1.6) => {
      const el = Array.from(document.querySelectorAll(beads)); const p = { t: 0 };
      const upd = () => el.forEach((e, i) => e.setAttribute("cy", (75 + amp * Math.sin(p.t * speed * Math.PI * 2 - i * 0.55) * Math.min(1, (i + 1) / 3)).toFixed(2)));
      upd(); tl.to(p, { t: total, duration: total, ease: "none", onUpdate: upd }, 0);
    };
    // contador numérico
    const COUNT = (sel, t, d, from, to, fmt = (n) => Math.round(n)) => {
      const el = document.querySelector(sel); const p = { n: from };
      el.textContent = fmt(from);
      tl.to(p, { n: to, duration: d, ease: "power2.out", onUpdate: () => { el.textContent = fmt(p.n); } }, t);
    };
    // contador em degraus: mostra quantos instantes já passaram (seguro para ir e voltar no tempo)
    const STEPS = (sel, times, total = 60, map = (n) => n) => {
      const el = document.querySelector(sel); const p = { t: 0 };
      const upd = () => { const n = times.filter((x) => x <= p.t).length; el.textContent = map(n); };
      upd(); tl.to(p, { t: total, duration: total, ease: "none", onUpdate: upd }, 0);
    };
    return { K, E, IN, OUT, POP, CAM, LIPS, BLINK, BOB, WIGGLE, COUNT, STEPS };
  },
};
