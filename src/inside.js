// Dentro das lojas: a loja de discos e a lan house viram salas de verdade. O skatista desce do
// skate, encosta a prancha na porta e anda lá dentro. Aqui ficam a textura própria das salas
// (capas, rótulos, vinil, lombadas, cartazes e placas, tudo desenhado em canvas) e a montagem
// das duas salas: paredes, móveis, discos, PCs, luzes e os pontos onde dá pra mexer nas coisas.
"use strict";
const INSIDE = (() => {
  const { V, M, hex, Mesh } = E;
  // textura 2048 × 1024: a metade esquerda tem móveis, placas e cartazes; a direita, capas e rótulos (até 40 discos)
  const TW = 2048, TH = 2048, NCOV = 40, NLAB = 48; // metade de baixo (y >= 1024): placas do Aloha Club
  const RR = (x, y, w, h) => [x / TW, y / TH, (x + w) / TW, (y + h) / TH];
  const T = {
    covers: Array.from({ length: NCOV }, (_, i) => RR(1024 + (i % 8) * 128 + 2, Math.floor(i / 8) * 128 + 2, 124, 124)),
    vinyl: RR(0, 256, 256, 256),
    labels: Array.from({ length: NLAB }, (_, i) => RR(1024 + (i % 16) * 64, 640 + Math.floor(i / 16) * 64, 64, 64)),
    cd: RR(256, 384, 128, 128),
    spinesCD: RR(384, 384, 384, 64),
    booth: RR(768, 384, 256, 64),
    spinesLP: RR(384, 448, 640, 64),
    posters: [0, 1, 2, 3].map((i) => RR(i * 192 + 2, 514, 188, 284)),
    screens: Array.from({ length: 6 }, (_, i) => RR(768 + (i % 2) * 128 + 2, 512 + Math.floor(i / 2) * 96 + 2, 124, 92)),
    ouca: RR(0, 800, 512, 96), precos: RR(512, 800, 512, 96),
    neonD: RR(0, 896, 512, 64), semana: RR(512, 896, 256, 64), neonL: RR(768, 896, 256, 64),
    tags: Array.from({ length: 8 }, (_, i) => RR(i * 128 + 2, 962, 124, 60)),
    fNeon: RR(0, 1024, 1024, 192), fBar: RR(1024, 1024, 512, 256), fDJ: RR(1536, 1024, 512, 128), fSnack: RR(1536, 1152, 512, 64), fWelcome: RR(1536, 1216, 512, 64),
    gBanner: RR(0, 1300, 1024, 160), gShow: RR(1024, 1300, 256, 360), gSkate: RR(1280, 1300, 256, 360), gSet: RR(1536, 1300, 256, 360), gKick: RR(1792, 1300, 256, 256), gLive: RR(0, 1680, 1024, 200), gPraia: RR(1024, 1680, 1024, 200),
    sMenu: RR(1024, 832, 512, 192), sNeon: RR(1536, 832, 512, 64), sPicole: RR(1536, 896, 512, 64), sSabor: RR(1536, 960, 512, 64),
  };
  const FONT = (px, w = 900) => `${w} ${px}px Rubik, "Arial Black", Arial, sans-serif`;
  function rnd(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const PAL = [["#ff4fa3", "#ffd23f", "#1b1530"], ["#3fd0ff", "#1b1530", "#f5f1e6"], ["#ff8a1f", "#2457c8", "#f5f1e6"], ["#1fae5a", "#ffd23f", "#14213a"], ["#8c5cff", "#ff8fc8", "#120f24"], ["#e0302b", "#f5f1e6", "#1b1530"], ["#2a8a7a", "#f2c14e", "#0f1c1a"], ["#f5f1e6", "#e0302b", "#1b1530"]];
  const palOf = (a) => PAL[hash(a.a + (a.t || "")) % PAL.length];
  // texto que encolhe até caber
  function fit(g, t, maxW, px, w) { let f = px; g.font = FONT(f, w); while (g.measureText(t).width > maxW && f > 6) { f -= 1; g.font = FONT(f, w); } return f; }

  // ---------- capa gerada (álbuns sem foto): arte original, só formas e o nome ----------
  function drawCover(g, a, x, y, s) {
    g.save();
    g.beginPath(); g.rect(x, y, s, s); g.clip();
    if (a.img) { g.drawImage(a.img, x, y, s, s); g.restore(); return; }
    const r = rnd(hash(a.a)), [c1, c2, c3] = palOf(a), st = hash(a.a) % 4;
    g.fillStyle = c3; g.fillRect(x, y, s, s);
    if (st === 0) {
      for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(x, y + s * (0.5 + i * 0.07), s, s * 0.035); }
      g.fillStyle = c1; g.beginPath(); g.arc(x + s * 0.5, y + s * 0.5, s * 0.26, Math.PI, 0); g.fill();
    } else if (st === 1) {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 3 ? c1 : c2; const k = 0.25 + r() * 0.6; g.beginPath(); g.arc(x + s * (0.12 + i * 0.152), y + s * (0.12 + j * 0.152), s * 0.06 * k, 0, 7); g.fill(); }
    } else if (st === 2) {
      g.translate(x + s / 2, y + s / 2); g.rotate(-0.5);
      for (let i = -4; i < 5; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(-s, i * s * 0.12, s * 2, s * 0.06); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(x, y, s, s); g.clip();
    } else {
      for (let i = 6; i > 0; i--) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.arc(x + s * 0.62, y + s * 0.42, s * 0.07 * i, 0, 7); g.fill(); }
    }
    g.fillStyle = c3; g.globalAlpha = 0.85; g.fillRect(x, y + s * 0.74, s, s * 0.26); g.globalAlpha = 1;
    g.fillStyle = c1 === "#f5f1e6" ? c2 : "#f5f1e6"; g.textAlign = "left"; g.textBaseline = "alphabetic";
    fit(g, a.a.toUpperCase(), s * 0.88, Math.round(s * 0.13)); g.fillText(a.a.toUpperCase(), x + s * 0.06, y + s * 0.88);
    g.fillStyle = c1; fit(g, a.t || "", s * 0.88, Math.round(s * 0.075), 700); g.fillText(a.t || "", x + s * 0.06, y + s * 0.96);
    g.restore();
  }
  // rótulo do vinil (o meio do disco)
  function drawLabel(g, a, cx, cy, r, side) {
    const [c1, c2, c3] = palOf(a), R = a.rot || { bg: c1, fg: c3, ac: c2 };
    g.save();
    g.fillStyle = R.bg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = R.ac; g.lineWidth = Math.max(1, r * 0.04); g.beginPath(); g.arc(cx, cy, r * 0.9, 0, 7); g.stroke();
    g.fillStyle = R.fg; g.textAlign = "center"; g.textBaseline = "middle";
    fit(g, a.a.toUpperCase(), r * 1.4, Math.round(r * 0.22)); g.fillText(a.a.toUpperCase(), cx, cy - r * 0.45);
    fit(g, a.t || "", r * 1.5, Math.round(r * 0.13), 700); g.fillText(a.t || "", cx, cy + r * 0.42);
    g.font = FONT(Math.round(r * 0.14)); g.fillStyle = R.ac; g.fillText(side ? "LADO " + side : "33⅓", cx, cy + r * 0.68);
    g.fillStyle = "#050507"; g.beginPath(); g.arc(cx, cy, r * 0.07, 0, 7); g.fill();
    g.restore();
  }
  function drawVinyl(g, cx, cy, r, glow) {
    g.save();
    g.fillStyle = "#0c0c10"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    for (let i = 0; i < 46; i++) { const rr = r * (0.36 + (i / 46) * 0.6); g.strokeStyle = i % 2 ? "#17171d" : "#101015"; g.lineWidth = r * 0.008; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); }
    // faixas entre as músicas (anéis mais lisos)
    for (const k of [0.5, 0.63, 0.75, 0.86]) { g.strokeStyle = "#24242c"; g.lineWidth = r * 0.012; g.beginPath(); g.arc(cx, cy, r * k, 0, 7); g.stroke(); }
    // brilho de luz no sulco
    for (const [a0, al] of [[-0.9, glow ? 0.22 : 0.16], [2.24, glow ? 0.16 : 0.11]]) {
      for (let i = 0; i < 8; i++) { g.strokeStyle = `rgba(220,225,255,${al * (1 - i / 8)})`; g.lineWidth = r * 0.5; g.beginPath(); g.arc(cx, cy, r * 0.66, a0 - 0.05 * (8 - i), a0 + 0.05 * (8 - i)); g.stroke(); }
    }
    g.strokeStyle = "#2a2a33"; g.lineWidth = r * 0.02; g.beginPath(); g.arc(cx, cy, r * 0.985, 0, 7); g.stroke();
    g.restore();
  }
  function drawCD(g, cx, cy, r) {
    g.save();
    const cg = g.createConicGradient ? g.createConicGradient(0, cx, cy) : null;
    if (cg) { ["#dfe4ea", "#b9f0ff", "#ffd1f0", "#fff6c2", "#c9ffd8", "#dfe4ea", "#d6c9ff", "#ffe0c2", "#dfe4ea"].forEach((c, i, A) => cg.addColorStop(i / (A.length - 1), c)); g.fillStyle = cg; }
    else g.fillStyle = "#d6dbe2";
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = "rgba(240,244,250,.85)"; g.beginPath(); g.arc(cx, cy, r * 0.32, 0, 7); g.fill();
    g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(cx, cy, r * 0.11, 0, 7); g.fill();
    g.restore();
  }
  function spines(g, x, y, w, h, seed, thin) {
    const r = rnd(seed); let px = x;
    const C = ["#1b1530", "#f5f1e6", "#e0302b", "#2457c8", "#ffd23f", "#1fae5a", "#ff8fc8", "#8c5cff", "#ff8a1f", "#3fd0ff", "#6a4a3a", "#c9ced8", "#2a8a7a", "#101018"];
    while (px < x + w) {
      const sw = thin ? 3 + Math.floor(r() * 3) : 8 + Math.floor(r() * 4), c = C[Math.floor(r() * C.length)];
      g.fillStyle = c; g.fillRect(px, y, sw, h);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(px + sw - 1, y, 1, h);
      if (!thin) { g.fillStyle = c === "#f5f1e6" || c === "#ffd23f" || c === "#c9ced8" ? "rgba(27,21,48,.65)" : "rgba(255,255,255,.7)"; const n = 2 + Math.floor(r() * 3); for (let k = 0; k < n; k++) g.fillRect(px + sw / 2 - 1, y + 6 + r() * (h - 18), 2, 3 + r() * 9); }
      else if (r() < 0.4) { g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(px + 1, y + h * 0.3, 1, h * 0.3); }
      px += sw;
    }
  }
  function poster(g, x, y, w, h, k) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    const T2 = (t, yy, px, c, wt) => { g.fillStyle = c; fit(g, t, w * 0.86, px, wt); g.fillText(t, x + w / 2, y + yy); };
    if (k === 0) {
      g.fillStyle = "#ff8a1f"; g.fillRect(x, y, w, h);
      g.fillStyle = "#1b1530"; for (let i = 0; i < 16; i++) { g.save(); g.translate(x + w / 2, y + h * 0.42); g.rotate((i / 16) * Math.PI * 2); g.fillRect(0, -3, w, 6); g.restore(); }
      g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x + w / 2, y + h * 0.42, w * 0.24, 0, 7); g.fill();
      T2("ROCK", h * 0.17, 46, "#1b1530"); T2("NA PRAÇA", h * 0.27, 30, "#1b1530");
      g.fillStyle = "#1b1530"; g.fillRect(x, y + h * 0.66, w, h * 0.34);
      T2("OS CALANGOS", h * 0.74, 18, "#ffd23f"); T2("FERRUGEM · LUA DE LATA", h * 0.81, 13, "#f5f1e6"); T2("SÁBADO 21H · PRAÇA DA MATRIZ", h * 0.9, 11, "#ff8a1f", 700); T2("ENTRADA: 1 KG DE ALIMENTO", h * 0.96, 10, "#f5f1e6", 700);
    } else if (k === 1) {
      const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, "#2a1450"); gr.addColorStop(1, "#ff4fa3"); g.fillStyle = gr; g.fillRect(x, y, w, h);
      drawVinyl(g, x + w / 2, y + h * 0.45, w * 0.36, 1); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x + w / 2, y + h * 0.45, w * 0.12, 0, 7); g.fill();
      T2("NOITE DO", h * 0.11, 26, "#f5f1e6"); T2("VINIL", h * 0.2, 44, "#ffd23f");
      T2("TODA SEXTA · 20H", h * 0.8, 18, "#f5f1e6"); T2("TRAGA SEU DISCO", h * 0.87, 15, "#1b1530"); T2("DJ SEU VAVÁ", h * 0.94, 13, "#1b1530", 700);
    } else if (k === 2) {
      g.fillStyle = "#3fd0ff"; g.fillRect(x, y, w, h); g.fillStyle = "#ffd23f"; g.fillRect(x, y + h * 0.58, w, h * 0.42);
      g.save(); g.translate(x + w / 2, y + h * 0.42); g.rotate(-0.35);
      g.fillStyle = "#1b1530"; g.beginPath(); g.roundRect ? g.roundRect(-w * 0.36, -10, w * 0.72, 20, 10) : g.rect(-w * 0.36, -10, w * 0.72, 20); g.fill();
      g.fillStyle = "#ff4fa3"; for (const sx of [-0.22, 0.22]) { g.beginPath(); g.arc(w * sx, 16, 9, 0, 7); g.fill(); }
      g.restore();
      T2("SKATE JAM", h * 0.15, 40, "#1b1530"); T2("PLAZA 2001", h * 0.25, 26, "#f5f1e6");
      T2("CAMPEONATO NA PRAÇA", h * 0.72, 16, "#1b1530"); T2("INSCRIÇÕES AQUI NA LOJA", h * 0.81, 13, "#1b1530", 700); T2("PRÊMIO: SHAPE NOVO", h * 0.9, 14, "#e0302b");
    } else {
      g.fillStyle = "#0f1c3a"; g.fillRect(x, y, w, h);
      g.strokeStyle = "#1fae5a"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(x, y + h * 0.35 + i * 12); g.lineTo(x + w, y + h * 0.35 + i * 12 - 30); g.stroke(); }
      T2("CAMPEONATO", h * 0.13, 30, "#3fd0ff"); T2("5 x 5", h * 0.27, 54, "#ffd23f");
      T2("LAN MEGABYTE", h * 0.74, 20, "#f5f1e6"); T2("SÁBADO · 14H", h * 0.82, 16, "#3fd0ff"); T2("PRÊMIO: 10 HORAS GRÁTIS", h * 0.91, 12, "#ffd23f", 700);
    }
    g.restore();
  }
  function screen(g, x, y, w, h, k) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (k === 0) { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, "#6cc4ff"); gr.addColorStop(1, "#ffe2b0"); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = "#8f7fd6"; g.beginPath(); g.moveTo(x, y + h); g.quadraticCurveTo(x + w * 0.2, y + h * 0.35, x + w * 0.45, y + h); g.fill(); g.fillStyle = "#1b1530"; g.fillRect(x + w * 0.55, y + h * 0.62, 18, 4); g.fillStyle = "#ff4fa3"; g.fillRect(x + w * 0.57, y + h * 0.45, 8, 14); g.fillStyle = "#1b1530"; g.font = FONT(10); g.fillText("COMBO x4", x + 6, y + 14); }
    else if (k === 1) { g.fillStyle = "#9bbc0f"; g.fillRect(x, y, w, h); g.fillStyle = "#306230"; for (let i = 0; i < 9; i++) g.fillRect(x + 20 + i * 8, y + 40, 7, 7); for (let i = 0; i < 4; i++) g.fillRect(x + 84, y + 40 - i * 8, 7, 7); g.fillRect(x + 30, y + 70, 7, 7); }
    else if (k === 2) { g.fillStyle = "#06060c"; g.fillRect(x, y, w, h); g.fillStyle = "#3fd0ff"; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) g.fillRect(x + 14 + i * 17, y + 12 + j * 13, 10, 7); g.fillStyle = "#ff4fa3"; g.fillRect(x + w / 2 - 7, y + h - 14, 14, 7); }
    else if (k === 3) { g.fillStyle = "#1f7a8a"; g.fillRect(x, y, w, h); g.fillStyle = "#c9ced8"; g.fillRect(x, y + h - 10, w, 10); g.fillStyle = "#2457c8"; g.fillRect(x + 2, y + h - 8, 22, 6); for (let i = 0; i < 4; i++) { g.fillStyle = "#ffd23f"; g.fillRect(x + 8, y + 8 + i * 18, 10, 10); } g.fillStyle = "#f5f1e6"; g.fillRect(x + 40, y + 14, 70, 50); g.fillStyle = "#2457c8"; g.fillRect(x + 40, y + 14, 70, 8); }
    else if (k === 4) { g.fillStyle = "#3a2a1a"; g.fillRect(x, y, w, h); g.fillStyle = "#6a4a2a"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.4, y + h * 0.35); g.lineTo(x + w * 0.4, y + h * 0.7); g.lineTo(x, y + h); g.fill(); g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w * 0.6, y + h * 0.35); g.lineTo(x + w * 0.6, y + h * 0.7); g.lineTo(x + w, y + h); g.fill(); g.fillStyle = "#8a8a8a"; g.fillRect(x + w * 0.62, y + h * 0.7, 30, 26); g.fillStyle = "#ffd23f"; g.fillRect(x + w / 2 - 1, y + h / 2 - 5, 2, 10); g.fillRect(x + w / 2 - 5, y + h / 2 - 1, 10, 2); }
    else { g.fillStyle = "#e8eef8"; g.fillRect(x, y, w, h); g.fillStyle = "#2457c8"; g.fillRect(x, y, w, 12); g.fillStyle = "#1b1530"; g.font = FONT(9, 700); ["kf: bora pista?", "julie: bora!! 5h", "manu: levo o som", "kaua: tô indo"].forEach((t, i) => g.fillText(t, x + 6, y + 26 + i * 14)); }
    g.restore();
  }
  function sign(g, x, y, w, h, t, bg, fg, px, neon) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
    g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w * 0.9, px);
    if (neon) { g.shadowColor = neon; g.shadowBlur = 14; g.fillStyle = neon; g.fillText(t, x + w / 2, y + h / 2 + 2); g.shadowBlur = 4; g.fillStyle = fg; g.fillText(t, x + w / 2, y + h / 2 + 2); }
    else { g.fillStyle = fg; g.fillText(t, x + w / 2, y + h / 2 + 2); }
    g.restore();
  }

  // monta a textura das salas; albs = álbuns da loja (cada um ganha uma capa e um rótulo)
  function makeTex(albs, onUpdate) {
    const cv = document.createElement("canvas");
    cv.width = TW; cv.height = TH;
    const g = cv.getContext("2d");
    const P = (r) => [r[0] * TW, r[1] * TH, (r[2] - r[0]) * TW, (r[3] - r[1]) * TH];
    const paintAlb = (a, i) => {
      const [x, y, w] = P(T.covers[i % NCOV]);
      g.clearRect(x - 2, y - 2, w + 4, w + 4);
      drawCover(g, a, x, y, w);
      const [lx, ly, lw] = P(T.labels[i % NLAB]);
      g.clearRect(lx, ly, lw, lw);
      drawLabel(g, a, lx + lw / 2, ly + lw / 2, lw / 2 - 1);
    };
    albs.forEach(paintAlb);
    { const [x, y, w] = P(T.vinyl); drawVinyl(g, x + w / 2, y + w / 2, w / 2 - 2); }
    { const [x, y, w] = P(T.cd); drawCD(g, x + w / 2, y + w / 2, w / 2 - 2); }
    { const [x, y, w, h] = P(T.spinesCD); spines(g, x, y, w, h, 7); }
    { const [x, y, w, h] = P(T.spinesLP); spines(g, x, y, w, h, 19, 1); }
    T.posters.forEach((r, k) => { const [x, y, w, h] = P(r); poster(g, x, y, w, h, k); });
    T.screens.forEach((r, k) => { const [x, y, w, h] = P(r); screen(g, x, y, w, h, k); });
    { const [x, y, w, h] = P(T.ouca); sign(g, x, y, w, h, "OUÇA ANTES DE COMPRAR", "#c8282f", "#f5f1e6", 52); g.strokeStyle = "#f5f1e6"; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, w - 12, h - 12); }
    { const [x, y, w, h] = P(T.precos); g.fillStyle = "#6a4422"; g.fillRect(x, y, w, h); g.fillStyle = "#1e2a24"; g.fillRect(x + 7, y + 7, w - 14, h - 14); sign(g, x, y, w, h, "LP R$ 15 · CD R$ 18 · K7 R$ 5", null, "#f2efe6", 38); }
    { const [x, y, w, h] = P(T.neonD); sign(g, x, y, w, h, "VAVÁ DISCOS", null, "#ffe3f3", 50, "#ff4fa3"); }
    { const [x, y, w, h] = P(T.semana); sign(g, x, y, w, h, "DISCO DA SEMANA", "#ffd23f", "#1b1530", 26); }
    { const [x, y, w, h] = P(T.neonL); sign(g, x, y, w, h, "MEGABYTE", null, "#e6fbff", 44, "#3fd0ff"); }
    { const [x, y, w, h] = P(T.booth); g.fillStyle = "#1b1418"; g.fillRect(x, y, w, h); sign(g, x + 4, y + 6, w - 8, h - 12, "OUÇA AQUI", "#f4efe0", "#1b1418", 34); }
    ["ROCK", "NACIONAL", "POP", "ANOS 90", "CLÁSSICOS", "PROMOÇÃO", "R$ 2 / HORA", "SKATE NA PORTA ;)"].forEach((t, i) => {
      const [x, y, w, h] = P(T.tags[i]);
      sign(g, x, y, w, h, t, i === 5 ? "#ffd23f" : i === 6 ? "#3fd0ff" : i === 7 ? "#f5f1e6" : "#f5f1e6", i === 7 ? "#e0302b" : "#1b1530", 26);
    });
    // sorveteria: quadro de preços (giz), neon, adesivo do freezer de picolé e plaquinha de sabores
    {
      const [x, y, w, h] = P(T.sMenu);
      g.fillStyle = "#7a4a2a"; g.fillRect(x, y, w, h); g.fillStyle = "#1f3a2e"; g.fillRect(x + 8, y + 8, w - 16, h - 16);
      g.textBaseline = "middle"; g.fillStyle = "#ffe3f3"; g.font = "900 30px Rubik, Arial Black, sans-serif"; g.textAlign = "center"; g.fillText("SORVETES", x + w / 2, y + 30);
      g.font = "700 19px Rubik, Arial, sans-serif";
      const L = [["Casquinha 1 bola", "1,50"], ["Casquinha 2 bolas", "2,50"], ["Taça c/ calda", "4,00"], ["Milk-shake", "3,50"], ["Picolé de fruta", "1,00"], ["Açaí na tigela", "5,00"]];
      L.forEach(([n, v], i) => { const cx = x + 22 + (i % 2) * (w / 2), cy = y + 70 + Math.floor(i / 2) * 38; g.textAlign = "left"; g.fillStyle = "#f4f1e6"; g.fillText(n, cx, cy); g.textAlign = "right"; g.fillStyle = "#ffd23f"; g.fillText("R$ " + v, cx + w / 2 - 40, cy); });
    }
    { const [x, y, w, h] = P(T.sNeon); sign(g, x, y, w, h, "SORVETERIA PINGUIM", null, "#e6fbff", 42, "#3fd0ff"); }
    { const [x, y, w, h] = P(T.sPicole); sign(g, x, y, w, h, "PICOLÉ GELADINHO", "#2457c8", "#ffffff", 34); }
    { const [x, y, w, h] = P(T.sSabor); sign(g, x, y, w, h, "FLOCOS · CHOCOLATE · MORANGO · LIMÃO · CREME", "#fff7e8", "#c8287a", 22); }
    // Aloha Club: neon da casa, quadro do bar, faixa da cabine do DJ e plaquinhas
    { const [x, y, w, h] = P(T.fNeon); sign(g, x, y, w, h * 0.62, "ALOHA CLUB", null, "#fff0fa", 120, "#ff4fa3"); sign(g, x, y + h * 0.6, w, h * 0.4, "✿ LUAU TODA SEXTA ✿", null, "#e6fbff", 52, "#3fd0ff"); }
    {
      const [x, y, w, h] = P(T.fBar);
      g.fillStyle = "#6a4422"; g.fillRect(x, y, w, h); g.fillStyle = "#1e2a24"; g.fillRect(x + 10, y + 10, w - 20, h - 20);
      g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#ffd23f"; g.font = "900 36px Rubik, Arial Black, sans-serif"; g.fillText("BAR DO KIKO", x + w / 2, y + 42);
      g.font = "700 24px Rubik, Arial, sans-serif";
      [["Refri lata", "1,50"], ["Suco de maracujá", "2,00"], ["Água de coco", "2,50"], ["Coquetel de frutas", "3,00"], ["Pastel / coxinha", "1,00"]].forEach(([n, v], i) => { const cy = y + 92 + i * 32; g.textAlign = "left"; g.fillStyle = "#f4f1e6"; g.fillText(n, x + 34, cy); g.textAlign = "right"; g.fillStyle = "#7dff9a"; g.fillText(v, x + w - 34, cy); });
    }
    { const [x, y, w, h] = P(T.fDJ); g.fillStyle = "#14121c"; g.fillRect(x, y, w, h); sign(g, x, y, w, h, "DJ LUSKINHA", null, "#f0ecff", 70, "#8c5cff"); }
    { const [x, y, w, h] = P(T.fSnack); sign(g, x, y, w, h, "SALGADINHOS · PODE PEGAR", "#ffd23f", "#1b1530", 30); }
    { const [x, y, w, h] = P(T.fWelcome); sign(g, x, y, w, h, "ALOHA! ✿ BEM-VINDOS", "#2fae6a", "#ffffff", 32); }
    // garagem do Betão: faixa da Raízes, cartaz do show, cartaz de skate e o setlist colado na parede
    {
      const [x, y, w, h] = P(T.gBanner);
      ["#d8282c", "#ffd23f", "#2fae6a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y + (i * h) / 3, w, h / 3 + 1); });
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.font = FONT(118); g.lineWidth = 16; g.strokeStyle = "#1b1530"; g.strokeText("RAÍZES", x + w / 2, y + h * 0.47); g.fillStyle = "#fff8e8"; g.fillText("RAÍZES", x + w / 2, y + h * 0.47);
      g.font = FONT(24, 800); g.fillStyle = "#1b1530"; g.fillText("REGGAE · ROCK · MPB · DESDE 1999", x + w / 2, y + h * 0.88);
    }
    {
      const [x, y, w, h] = P(T.gShow);
      g.fillStyle = "#1b1530"; g.fillRect(x, y, w, h); g.fillStyle = "#2fae6a"; g.beginPath(); g.arc(x + w / 2, y + 120, 70, 0, 7); g.fill();
      g.fillStyle = "#ffd23f"; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32; g.beginPath(); g.ellipse(x + w / 2 + Math.cos(a) * 36, y + 120 + Math.sin(a) * 36, 9, 34, a + Math.PI / 2, 0, 7); g.fill(); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff8e8"; fit(g, "RAÍZES", w * 0.86, 52); g.fillText("RAÍZES", x + w / 2, y + 230);
      g.fillStyle = "#ffd23f"; fit(g, "AO VIVO · SÁBADO", w * 0.86, 24, 800); g.fillText("AO VIVO · SÁBADO", x + w / 2, y + 278);
      g.fillStyle = "#d8282c"; fit(g, "BAR DO ZÉ · 21H", w * 0.86, 22, 800); g.fillText("BAR DO ZÉ · 21H", x + w / 2, y + 316);
    }
    {
      const [x, y, w, h] = P(T.gSkate);
      g.fillStyle = "#ffd23f"; g.fillRect(x, y, w, h); g.fillStyle = "#1b1530"; g.fillRect(x + 12, y + 12, w - 24, h - 24); g.fillStyle = "#ff4fa3";
      g.save(); g.translate(x + w / 2, y + 140); g.rotate(-0.4); g.beginPath(); g.roundRect ? g.roundRect(-90, -22, 180, 44, 22) : g.rect(-90, -22, 180, 44); g.fill(); g.fillStyle = "#fff"; for (const sx of [-58, 58]) { g.beginPath(); g.arc(sx, 30, 14, 0, 7); g.fill(); } g.restore();
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff8e8"; fit(g, "CAMPEONATO", w * 0.8, 36); g.fillText("CAMPEONATO", x + w / 2, y + 250);
      g.fillStyle = "#3fd0ff"; fit(g, "DE SKATE 2001", w * 0.8, 30); g.fillText("DE SKATE 2001", x + w / 2, y + 292);
    }
    // pele do bumbo (círculo com as cores da banda) e as faixas dos palcos do "flow"
    {
      const [x, y, w, h] = P(T.gKick), cx = x + w / 2, cy = y + h / 2;
      g.fillStyle = "#f6f2e4"; g.fillRect(x, y, w, h);
      [["#d8282c", 118], ["#ffd23f", 104], ["#2fae6a", 90], ["#1b1530", 76]].forEach(([c, r]) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); });
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff8e8"; fit(g, "RAÍZES", 140, 40); g.fillText("RAÍZES", cx, cy - 4);
      g.fillStyle = "#ffd23f"; g.font = FONT(14, 800); g.fillText("DESDE 1999", cx, cy + 30);
    }
    {
      const [x, y, w, h] = P(T.gLive);
      g.fillStyle = "#0c0a18"; g.fillRect(x, y, w, h);
      for (let k = 0; k < 40; k++) { g.fillStyle = ["#ff4fa3", "#3fd0ff", "#ffd23f"][k % 3]; g.globalAlpha = 0.25; g.fillRect(x + k * 26, y, 3, h); } g.globalAlpha = 1;
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.font = FONT(120); g.lineWidth = 14; g.strokeStyle = "#ff4fa3"; g.strokeText("RAÍZES", x + w * 0.4, y + h * 0.5); g.fillStyle = "#ffffff"; g.fillText("RAÍZES", x + w * 0.4, y + h * 0.5);
      g.font = FONT(46, 900); g.fillStyle = "#ffd23f"; g.fillText("AO VIVO", x + w * 0.83, y + h * 0.36); g.font = FONT(26, 800); g.fillStyle = "#3fd0ff"; g.fillText("TURNÊ 2001", x + w * 0.83, y + h * 0.68);
    }
    {
      const [x, y, w, h] = P(T.gPraia);
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#ff7a4a"); gr.addColorStop(1, "#ffd27a"); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = "#ffe8a0"; g.beginPath(); g.arc(x + w * 0.12, y + h * 0.62, 56, 0, 7); g.fill();
      ["#d8282c", "#ffd23f", "#2fae6a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y + h - 30 + i * 10, w, 10); });
      g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      g.font = FONT(104); g.lineWidth = 14; g.strokeStyle = "#5a2a10"; g.strokeText("RAÍZES", x + w * 0.5, y + h * 0.42); g.fillStyle = "#fff8e8"; g.fillText("RAÍZES", x + w * 0.5, y + h * 0.42);
      g.font = FONT(34, 900); g.fillStyle = "#5a2a10"; g.fillText("☀ FESTIVAL DE VERÃO ☀", x + w * 0.82, y + h * 0.42);
    }
    {
      const [x, y, w, h] = P(T.gSet);
      g.fillStyle = "#f6f2e4"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(60,120,200,.25)"; for (let k = 0; k < 14; k++) g.fillRect(x, y + 52 + k * 22, w, 2);
      g.fillStyle = "#c8282c"; g.fillRect(x + 22, y, 3, h);
      g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#1b1530"; g.font = "italic 900 28px Rubik, Arial, sans-serif"; g.fillText("SETLIST ♪", x + 34, y + 28);
      g.font = "italic 700 15px Rubik, Arial, sans-serif"; g.fillStyle = "#1f3a8a";
      ["Céu Azul", "Anjos", "Como Tudo Deve Ser", "Zóio de Lula", "Garota Nacional", "Pacato Cidadão", "Ainda Gosto Dela", "Tão Seu", "Jackie Tequila", "A Mais Pedida", "Ainda Bem", "Velha Infância", "Você Sempre Será"].forEach((t, k) => g.fillText((k + 1) + ". " + t, x + 32, y + 62 + k * 22));
      g.fillStyle = "rgba(255,210,60,.55)"; g.fillRect(x + w * 0.35, y - 4, 60, 18);
    }
    // fotos de capa chegam depois (decodificar a imagem é assíncrono)
    albs.forEach((a, i) => {
      if (!a.capa || a.img) return;
      const im = new Image();
      im.onload = () => { a.img = im; paintAlb(a, i); onUpdate && onUpdate(cv); };
      im.src = a.capa;
    });
    return cv;
  }
  // capa, verso e rótulo em tamanho grande pra tela de olhar o disco (HTML)
  function coverURL(a, s = 320) {
    const c = document.createElement("canvas"); c.width = c.height = s; drawCover(c.getContext("2d"), a, 0, 0, s); return c.toDataURL("image/jpeg", 0.9);
  }
  function labelURL(a, side, s = 220) {
    const c = document.createElement("canvas"); c.width = c.height = s; drawLabel(c.getContext("2d"), a, s / 2, s / 2, s / 2 - 2, side); return c.toDataURL();
  }

  // ---------- peças ----------
  const C = {
    wood: hex(0x7a4a2a), woodD: hex(0x4a2c1c), woodL: hex(0xc8955a), woodT: hex(0x2b1a12), teal: hex(0x2c6e6b), cream: hex(0xeadfc6), wine: hex(0x5a2433),
    ceil: hex(0x2b2236), metal: hex(0xb8bcc4), dark: hex(0x1d1a22), black: hex(0x0f0f14), white: hex(0xf2efe6), beige: hex(0xd8d0b8), navy: hex(0x2f3e66), navyD: hex(0x22283a),
    pink: hex(0xff4fa3), cyan: hex(0x3fd0ff), lamp: hex(0xfff2d0), green: hex(0x2fae4a), terra: hex(0xb8603a), red: hex(0xc8282f), blue: hex(0x2457c8),
  };
  // sala: paredes, piso, teto, vitrine e porta (a rua lá fora é um painel aceso)
  function shell(st, fl, o) {
    const { wallLo, wallHi, floorA, floorB, tile } = o, W = o.W || 4, D = o.D || 10, H = o.H || 3.3;
    for (let i = 0; i < (2 * W) / tile; i++) for (let j = 0; j < D / tile; j++) {
      const x = -W + i * tile, z = j * tile;
      fl.quad([x, 0, z], [x, 0, z + tile], [x + tile, 0, z + tile], [x + tile, 0, z], (i + j) % 2 ? floorA : floorB);
    }
    st.box(-W - 0.1, 0, 0, -W, 1.0, D, wallLo); st.box(-W - 0.1, 1.0, 0, -W, H, D, wallHi);
    st.box(W, 0, 0, W + 0.1, 1.0, D, wallLo); st.box(W, 1.0, 0, W + 0.1, H, D, wallHi);
    st.box(-W, 0, D, W, 1.0, D + 0.1, wallLo); st.box(-W, 1.0, D, W, H, D + 0.1, wallHi);
    for (const [x0, x1] of [[-W, -W + 0.03], [W - 0.03, W]]) st.box(x0, 0.97, 0, x1, 1.05, D, C.woodT);
    st.box(-W, 0.97, D - 0.03, W, 1.05, D, C.woodT);
    for (const [x0, x1] of [[-W, -W + 0.02], [W - 0.02, W]]) fl.box(x0, 0, 0, x1, 0.1, D, C.woodT);
    // fachada por dentro: porta de vidro no meio e duas vitrines
    const wx = W - 0.4;
    const fw = (x0, y0, x1, y1) => st.box(x0, y0, -0.1, x1, y1, 0, wallHi);
    fw(-W, 0, -wx, H); fw(wx, 0, W, H); fw(-1.2, 0, -0.7, H); fw(0.7, 0, 1.2, H);
    fw(-wx, 0, -1.2, 0.55); fw(1.2, 0, wx, 0.55); fw(-wx, 2.4, -1.2, H); fw(1.2, 2.4, wx, H); fw(-0.7, 2.3, 0.7, H);
    // rua lá fora (acesa): céu, prédios do outro lado, calçada
    const out = o.outside || [hex(0xffe0b0), hex(0xffc98a), hex(0xbfa890)];
    fl.quad([-W, 1.5, -0.9], [W, 1.5, -0.9], [W, H, -0.9], [-W, H, -0.9], out[0], 2);
    fl.quad([-W, 0.35, -0.9], [W, 0.35, -0.9], [W, 1.5, -0.9], [-W, 1.5, -0.9], out[1], 2);
    fl.quad([-W, 0, -0.9], [W, 0, -0.9], [W, 0.35, -0.9], [-W, 0.35, -0.9], out[2], 2);
    for (let k = 0; k < Math.ceil((2 * W) / 1.4); k++) { const x = -W + 0.2 + k * 1.4, h = 1.6 + ((k * 37) % 5) * 0.18; fl.quad([x, 0.35, -0.85], [x + 1.1, 0.35, -0.85], [x + 1.1, h, -0.85], [x, h, -0.85], [out[1][0] * 0.82, out[1][1] * 0.78, out[1][2] * 0.8], 2); }
    const glass = hex(0xcfe8ff);
    for (const [x0, y0, x1, y1] of [[-wx, 0.55, -1.2, 2.4], [1.2, 0.55, wx, 2.4], [-0.7, 0, 0.7, 2.3]]) {
      fl.quad([x0, y0, -0.05], [x1, y0, -0.05], [x1, y1, -0.05], [x0, y1, -0.05], glass, 3);
      st.box(x0, y0, -0.07, x1, y0 + 0.05, -0.02, C.metal); st.box(x0, y1 - 0.05, -0.07, x1, y1, -0.02, C.metal);
      st.box(x0, y0, -0.07, x0 + 0.05, y1, -0.02, C.metal); st.box(x1 - 0.05, y0, -0.07, x1, y1, -0.02, C.metal);
    }
    st.box(-0.02, 0, -0.07, 0.02, 2.3, -0.02, C.metal);
    st.box(-0.45, 1.0, -0.02, -0.12, 1.04, 0.03, C.metal); st.box(0.12, 1.0, -0.02, 0.45, 1.04, 0.03, C.metal);
    st.box(-W - 0.1, H, -0.1, W + 0.1, H + 0.1, D + 0.1, C.ceil);
    for (let z = 2.5; z < D; z += 2.5) st.box(-W, H - 0.16, z - 0.08, W, H, z + 0.08, C.woodT);
    fl.box(-0.8, 0, 0.12, 0.8, 0.012, 1.15, hex(0x8a2a2a)); fl.box(-0.7, 0.012, 0.2, 0.7, 0.016, 1.07, hex(0x6a1e22));
  }
  // luminária pendente (cúpula + lâmpada acesa)
  function pendant(st, x, y, z, col = C.pink) {
    st.tube([x, 3.3, z], [x, y + 0.2, z], 0.008, 0.008, 4, C.dark);
    st.tube([x, y + 0.22, z], [x, y, z], 0.035, 0.2, 10, col, 0, { cap: false });
    st.ball([x, y + 0.02, z], 0.07, C.lamp, 2, 8, 4);
  }
  function tube(st, x0, x1, y, z) {
    st.box(x0 - 0.05, y + 0.02, z - 0.09, x1 + 0.05, y + 0.07, z + 0.09, C.metal);
    st.box(x0, y - 0.02, z - 0.035, x1, y + 0.02, z + 0.035, hex(0xf8f4ea), { m: 2 });
  }
  const dec = (m, c, r, u, w, h, rect, col, mat) => m.decal(c, r, u, w, h, rect, col || [1, 1, 1], mat || 4);

  // ---------- loja de discos ----------
  // peças de tocar: vitrola (TT), aparelho de CD (CDP) e o rádio (boombox). Tudo virado pra -z
  // (quem usa fica na frente, do lado do z menor).
  function addTT(st, P) {
    st.tf = M.T(...P);
    st.box(-0.26, 0, -0.2, 0.26, 0.1, 0.2, hex(0x8a5a32)); st.box(-0.25, 0.1, -0.19, 0.25, 0.106, 0.19, C.metal, { m: 1 });
    st.tube([0, 0.106, 0], [0, 0.124, 0], 0.158, 0.158, 22, hex(0x26262c));
    st.tube([0.19, 0.106, 0.13], [0.19, 0.165, 0.13], 0.026, 0.022, 8, C.metal, 1);
    st.box(0.17, 0.106, -0.17, 0.23, 0.13, -0.12, C.dark); st.ball([-0.21, 0.11, -0.16], 0.018, hex(0x7dff9a), 2, 6, 3);
    st.tf = null;
  }
  function addCDP(st, P) {
    st.tf = M.T(...P);
    st.box(-0.22, 0, -0.16, 0.22, 0.09, 0.16, hex(0xc9ced8), { m: 1 }); st.box(-0.18, 0.045, -0.165, 0.06, 0.055, -0.16, C.dark);
    st.tf = null;
  }
  // rádio de CD (3 em 1 portátil): caixas dos lados, gaveta no meio, alça e antena
  function addBox(st, P) {
    st.tf = M.T(...P);
    const body = hex(0x2a2a32), sil = hex(0xb8bcc4);
    st.box(-0.36, -0.02, -0.12, 0.36, 0.3, 0.1, body); st.box(-0.34, 0.3, -0.1, 0.34, 0.32, 0.08, sil, { m: 1 });
    for (const sx of [-1, 1]) {
      st.tube([sx * 0.24, 0.13, -0.121], [sx * 0.24, 0.13, -0.13], 0.1, 0.1, 14, sil, 1); st.tube([sx * 0.24, 0.13, -0.13], [sx * 0.24, 0.13, -0.135], 0.085, 0.085, 14, C.black);
      st.ball([sx * 0.24, 0.13, -0.135], 0.035, hex(0x4a4a55), 1, 8, 4, { sz: 0.4 });
    }
    st.box(-0.1, 0.2, -0.125, 0.1, 0.26, -0.12, hex(0x1d3a2a)); st.box(-0.08, 0.215, -0.127, 0.06, 0.245, -0.124, hex(0x7dff9a), { m: 2 });
    st.box(-0.11, 0.02, -0.125, 0.11, 0.06, -0.12, C.dark);
    for (const sx of [-0.3, 0.3]) st.tube([sx, 0.32, 0], [sx, 0.42, 0], 0.012, 0.012, 4, sil, 1);
    st.tube([-0.3, 0.42, 0], [0.3, 0.42, 0], 0.014, 0.014, 6, sil, 1);
    st.tube([0.3, 0.32, 0.06], [0.36, 0.78, 0.1], 0.005, 0.003, 4, sil, 1);
    st.tf = null;
  }
  // cabine de audição no formato da cabine telefônica inglesa (vermelha, vidrinhos em grade, teto abaulado)
  function addBooth(st, fl, thin, bx, z0, z1) {
    const red = hex(0xc8202a), redD = hex(0x9a1820), glass = hex(0xcfe8ff), w = 0.55, H = 2.45;
    // pilares
    for (const sx of [-1, 1]) for (const zz of [z0, z1 - 0.08]) st.box(bx + sx * w - (sx > 0 ? 0.08 : 0), 0, zz, bx + sx * w + (sx < 0 ? 0.08 : 0), H, zz + 0.08, red);
    // paredes dos lados e do fundo: moldura vermelha + vidrinhos em grade
    const panel = (x0, za, x1, zb) => {
      st.box(x0, 0, za, x1, 0.75, zb, red);
      st.box(x0, 2.05, za, x1, H - 0.05, zb, red);
      const vx = Math.abs(x1 - x0) > Math.abs(zb - za);
      const L = vx ? x1 - x0 : zb - za;
      for (let i = 0; i <= 3; i++) { const u = i / 3; if (vx) st.box(x0 + u * L - 0.015, 0.75, za, x0 + u * L + 0.015, 2.05, zb, red); else st.box(x0, 0.75, za + u * L - 0.015, x1, 2.05, za + u * L + 0.015, red); }
      for (let j = 0; j <= 6; j++) { const y = 0.75 + (j / 6) * 1.3; st.box(vx ? x0 : x0, y - 0.012, vx ? za : za, vx ? x1 : x1, y + 0.012, vx ? zb : zb, red); }
      const mx = (x0 + x1) / 2, mz = (za + zb) / 2;
      if (vx) thin.quad([x0, 0.75, mz], [x1, 0.75, mz], [x1, 2.05, mz], [x0, 2.05, mz], glass, 3);
      else thin.quad([mx, 0.75, za], [mx, 0.75, zb], [mx, 2.05, zb], [mx, 2.05, za], glass, 3);
    };
    panel(bx - w, z0 + 0.08, bx - w + 0.06, z1 - 0.08);
    panel(bx + w - 0.06, z0 + 0.08, bx + w, z1 - 0.08);
    panel(bx - w + 0.08, z1 - 0.07, bx + w - 0.08, z1 - 0.01);
    // faixa de cima com a placa "OUÇA AQUI" (frente e lados) e o teto abaulado
    st.box(bx - w - 0.03, H - 0.32, z0 - 0.03, bx + w + 0.03, H, z1 + 0.03, red);
    dec(thin, [bx, H - 0.16, z0 - 0.035], [-1, 0, 0], [0, 1, 0], 0.8, 0.2, T.booth);
    for (const sx of [-1, 1]) dec(thin, [bx + sx * (w + 0.035), H - 0.16, (z0 + z1) / 2], [0, 0, sx > 0 ? 1 : -1], [0, 1, 0], 0.8, 0.2, T.booth);
    st.box(bx - w - 0.06, H, z0 - 0.06, bx + w + 0.06, H + 0.06, z1 + 0.06, redD);
    st.tf = M.mul(M.T(bx, H + 0.06, (z0 + z1) / 2), M.S(1, 0.35, 1.05));
    st.ball([0, 0, 0], w + 0.04, red, 0, 10, 4, { cut: 0.5 });
    st.tf = null;
    // porta (presa na dobradiça da esquerda), com vidrinhos: é uma peça à parte, que abre e fecha
    const door = new Mesh();
    door.box(0, 0.02, -0.03, 1.08, 0.75, 0.02, red); door.box(0, 2.0, -0.03, 1.08, 2.35, 0.02, red);
    for (let i = 0; i <= 3; i++) door.box(i * 0.36 - 0.015, 0.75, -0.03, i * 0.36 + 0.015, 2.0, 0.02, red);
    for (let j = 0; j <= 5; j++) door.box(0, 0.75 + j * 0.25 - 0.012, -0.03, 1.08, 0.75 + j * 0.25 + 0.012, 0.02, red);
    for (const zz of [-0.06, 0.05]) door.box(0.97, 1.2, zz, 1.0, 1.3, zz + 0.03, C.metal, { m: 1 });
    door.quad([0, 0.75, 0], [1.08, 0.75, 0], [1.08, 2.0, 0], [0, 2.0, 0], glass, 3);
    // bancada com a vitrola e prateleira de cima com o aparelho de CD
    st.box(bx - w + 0.08, 0, z1 - 0.48, bx + w - 0.08, 0.86, z1 - 0.08, C.woodD, { top: C.woodT });
    st.box(bx - w + 0.08, 1.22, z1 - 0.38, bx + w - 0.08, 1.25, z1 - 0.08, C.woodT);
    // luz do teto da cabine e o gancho do fone
    st.box(bx - 0.12, H - 0.36, (z0 + z1) / 2 - 0.12, bx + 0.12, H - 0.33, (z0 + z1) / 2 + 0.12, C.lamp, { m: 2 });
    st.box(bx + w - 0.1, 1.55, z1 - 0.5, bx + w - 0.06, 1.58, z1 - 0.44, C.metal, { m: 1 });
    return door;
  }
  // fone de ouvido (aro + conchas). r = raio do aro, pz = distância das conchas pro meio
  function phoneMesh(r, pz, y0) {
    const m = new Mesh(), band = hex(0x1b1530), pad = hex(0x2a2a32), cup = hex(0xe8262b);
    for (const s of [-1, 1]) {
      m.tube([0, y0, s * (pz + 0.035)], [0, y0, s * pz], 0.062, 0.062, 10, cup, 0);
      m.tube([0, y0, s * pz], [0, y0, s * (pz - 0.025)], 0.058, 0.058, 10, pad, 0);
      m.box(-0.012, y0, s * (pz + 0.02) - 0.01, 0.012, y0 + 0.09, s * (pz + 0.02) + 0.01, C.metal, { m: 1 });
    }
    const N = 10;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI, a1 = ((i + 1) / N) * Math.PI;
      m.tube([0, y0 + 0.09 + Math.sin(a0) * r, Math.cos(a0) * (pz + 0.02)], [0, y0 + 0.09 + Math.sin(a1) * r, Math.cos(a1) * (pz + 0.02)], 0.016, 0.016, 5, band, 0, { cap: false });
    }
    return m;
  }
  function buildDiscos(albs, Rn, tex) {
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh();
    const W = 5.5, D = 13;
    const solids = [];
    const S = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
    shell(st, fl, { wallLo: C.wood, wallHi: C.teal, floorA: C.wine, floorB: C.cream, tile: 0.5, W, D, H: 3.4 });
    const N = albs.length, all = albs.map((a, i) => i);
    // discos escolhidos (os de verdade, com capa) ficam na parede; o resto nas gôndolas
    let wall = all.filter((i) => albs[i].parede && (albs[i].fmt || ["lp"]).includes("lp"));
    if (!wall.length) wall = all.filter((i) => albs[i].capa && (albs[i].fmt || ["lp"]).includes("lp")).slice(0, 5);
    let bins = all.filter((i) => !wall.includes(i) && (albs[i].fmt || ["lp"]).includes("lp"));
    if (!bins.length) bins = wall.slice();
    const cdI = all.filter((i) => (albs[i].fmt || ["cd"]).includes("cd"));
    const colOf = (i) => hex(parseInt((palOf(albs[i % N])[0]).slice(1), 16));
    // vitrines da frente
    for (const [x0, x1] of [[-W + 0.4, -1.2], [1.2, W - 0.4]]) {
      st.box(x0, 0, 0, x1, 0.5, 0.6, C.red, { top: C.woodT });
      for (let k = 0; k < 4; k++) { thin.tf = M.mul(M.T(x0 + 0.5 + k * 0.95, 0.5, 0.3), M.RX(-0.12)); thin.box(-0.155, 0, -0.003, 0.155, 0.31, 0.003, C.white); thin.tf = null; }
      S(x0, 0, x1, 0.62);
    }
    // ---- parede esquerda (x = -W): estante de CDs ----
    const cz0 = 4.4, cz1 = 10.2, cx = -W;
    st.box(cx, 0, cz0, cx + 0.38, 0.12, cz1, C.woodD); st.box(cx, 2.4, cz0, cx + 0.42, 2.48, cz1, C.woodD);
    const segs = [];
    for (let z = cz0; z < cz1 - 0.1; z += (cz1 - cz0) / 4) segs.push([z + 0.05, z + (cz1 - cz0) / 4]);
    for (const [z0] of segs) st.box(cx, 0, z0 - 0.05, cx + 0.4, 2.4, z0, C.woodD);
    st.box(cx, 0, cz1 - 0.05, cx + 0.4, 2.4, cz1, C.woodD);
    const rowsY = [0.12, 0.5, 0.88, 1.26, 1.64, 2.02];
    for (const y of rowsY.slice(1)) st.box(cx, y - 0.025, cz0, cx + 0.38, y, cz1, C.wood);
    rowsY.forEach((y, r) => segs.forEach(([z0, z1], s) => {
      if (r === 3 && s === 2) return;
      fl.box(cx, y, z0, cx + 0.28, y + 0.142, z1, C.dark);
      const R = T.spinesCD, du = (R[2] - R[0]) * 0.8, off = (((r * 4 + s) * 0.37) % 0.2) * (R[2] - R[0]);
      const rect = (r + s) % 2 ? [R[0] + off, R[1], R[0] + off + du, R[3]] : [R[0] + off + du, R[1], R[0] + off, R[3]];
      dec(fl, [cx + 0.285, y + 0.071, (z0 + z1) / 2], [0, 0, -1], [0, 1, 0], z1 - z0, 0.142, rect);
    }));
    {
      const y = 1.26, [z0, z1] = segs[2], n = Math.min(6, cdI.length);
      fl.box(cx, y, z0, cx + 0.2, y + 0.15, z1, C.dark);
      for (let k = 0; k < n; k++) {
        const z = z0 + 0.15 + k * ((z1 - z0 - 0.3) / Math.max(1, n - 1)), ai = cdI[k];
        thin.tf = M.mul(M.T(cx + 0.26, y, z), M.RZ(0.1));
        thin.box(-0.012, 0, -0.072, 0.012, 0.142, 0.072, hex(0xdfe6ee));
        dec(thin, [0.0125, 0.071, 0], [0, 0, -1], [0, 1, 0], 0.122, 0.122, T.covers[ai % NCOV]);
        thin.tf = null;
      }
      dec(fl, [cx + 0.4, y + 0.33, (z0 + z1) / 2], [0, 0, -1], [0, 1, 0], 0.5, 0.25, T.tags[4]);
    }
    S(cx, cz0, cx + 0.48, cz1);
    // ---- parede direita (x = +W): os discos escolhidos, um do lado do outro, cada um com sua luz ----
    const wallZ0 = 5.0, wallZ1 = 10.2, nW = Math.max(1, wall.length), wsp = Math.min(1.15, (wallZ1 - wallZ0) / nW);
    const wallSlots = wall.map((ai, k) => ({ ai, z: wallZ0 + (k + 0.5) * wsp }));
    st.box(W - 0.16, 1.18, wallZ0 - 0.1, W, 1.22, wallZ0 + nW * wsp + 0.1, C.woodT);
    st.box(W - 0.2, 1.18, wallZ0 - 0.1, W - 0.16, 1.26, wallZ0 + nW * wsp + 0.1, C.woodT);
    wallSlots.forEach(({ ai, z }, k) => {
      thin.box(W - 0.05, 1.22, z - 0.24, W - 0.03, 1.72, z + 0.24, C.dark);
      dec(thin, [W - 0.075, 1.47, z], [0, 0, 1], V.norm([0.05, 1, 0]), 0.46, 0.46, T.covers[ai % NCOV], [1.1, 1.1, 1.1]);
      st.tube([W - 0.02, 2.35, z], [W - 0.3, 2.22, z], 0.03, 0.06, 8, C.dark, 0, { cap: false }); st.ball([W - 0.29, 2.22, z], 0.03, C.lamp, 2, 6, 3);
      if (k === 0) dec(fl, [W - 0.02, 1.95, z], [0, 0, 1], [0, 1, 0], 0.56, 0.14, T.semana);
    });
    // ---- cantinho das poltronas (frente, lado direito): deita e curte o som ----
    const chairs = [];
    for (const z of [1.55, 3.25]) {
      const cxp = W - 0.62;
      st.tf = M.mul(M.T(cxp, 0, z), M.RY(Math.PI));
      const leather = hex(0x7a3a22), leatherD = hex(0x5a2a18);
      st.box(-0.42, 0, -0.42, 0.42, 0.18, 0.42, leatherD);
      st.box(-0.38, 0.18, -0.36, 0.36, 0.38, 0.36, leather, { top: hex(0x8a4a2a) });
      for (const sz of [-1, 1]) st.box(-0.42, 0.18, sz * 0.42 - (sz > 0 ? 0.1 : 0), 0.4, 0.62, sz * 0.42 + (sz < 0 ? 0.1 : 0), leatherD, { top: leather });
      st.tf = M.mul(M.mul(M.T(cxp, 0, z), M.RY(Math.PI)), M.mul(M.T(-0.38, 0.3, 0), M.RZ(0.38)));
      st.box(-0.12, 0, -0.34, 0.05, 0.85, 0.34, leather); st.ball([-0.02, 0.86, 0], 0.18, leatherD, 0, 8, 4, { sz: 1.9, sy: 0.6 });
      st.tf = M.mul(M.T(cxp, 0, z), M.RY(Math.PI));
      st.box(0.42, 0, -0.32, 0.9, 0.36, 0.32, leatherD, { top: leather }); // pufe pros pés
      st.tf = null;
      S(cxp - 0.95, z - 0.45, W, z + 0.45);
      chairs.push({ x: cxp, z });
    }
    fl.box(W - 2.4, 0, 0.9, W - 0.2, 0.012, 3.95, hex(0x3a6a5a)); fl.box(W - 2.3, 0.012, 1.0, W - 0.3, 0.016, 3.85, hex(0x2c5a4c));
    // abajur de pé e violão no pedestal
    st.tube([W - 0.35, 0, 4.35], [W - 0.35, 1.55, 4.35], 0.02, 0.02, 6, C.dark); st.tube([W - 0.35, 1.45, 4.35], [W - 0.35, 1.75, 4.35], 0.17, 0.11, 10, hex(0xf2c14e), 0, { cap: false }); st.ball([W - 0.35, 1.55, 4.35], 0.06, C.lamp, 2, 6, 3);
    {
      const g0 = [W - 0.4, 0, 0.8];
      st.tube([g0[0] - 0.1, 0, g0[2]], [g0[0] - 0.05, 0.32, g0[2]], 0.012, 0.012, 4, C.dark); st.tube([g0[0] + 0.1, 0, g0[2]], [g0[0] - 0.05, 0.32, g0[2]], 0.012, 0.012, 4, C.dark);
      st.tf = M.mul(M.T(g0[0] - 0.03, 0.12, g0[2]), M.mul(M.RY(-Math.PI / 2), M.RX(0.16)));
      st.ball([0, 0.2, 0], 0.2, hex(0xc8722a), 0, 12, 6, { sz: 0.25 }); st.ball([0, 0.46, 0], 0.15, hex(0xc8722a), 0, 12, 6, { sz: 0.25 });
      st.tube([0, 0.33, -0.052], [0, 0.33, -0.054], 0.05, 0.05, 10, C.black);
      st.box(-0.025, 0.5, -0.03, 0.025, 1.02, 0.01, C.woodT); st.box(-0.04, 1.02, -0.035, 0.04, 1.16, 0.0, C.woodT);
      st.tf = null;
      S(W - 0.65, 0.6, W, 1.05);
    }
    // ---- gôndolas do meio com caixotes ----
    const crates = [];
    const table = (z0, z1) => {
      st.box(-1.35, 0.72, z0, 1.35, 0.77, z1, C.woodD, { top: C.wood });
      for (const [x, z] of [[-1.28, z0 + 0.07], [1.28, z0 + 0.07], [-1.28, z1 - 0.07], [1.28, z1 - 0.07]]) st.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.72, z + 0.04, C.woodD);
      st.box(-1.25, 0.12, z0 + 0.1, 1.25, 0.15, z1 - 0.1, C.woodD);
      [-0.85, 0, 0.85].forEach((bxc, c) => {
        const za = z0 + 0.12, zb = z1 - 0.12, yt = 0.77, wc = 0.2, cc = C.woodL;
        for (const [hy0, hy1] of [[0, 0.1], [0.14, 0.24]]) {
          st.box(bxc - wc - 0.02, yt + hy0, za, bxc - wc, yt + hy1, zb, cc); st.box(bxc + wc, yt + hy0, za, bxc + wc + 0.02, yt + hy1, zb, cc);
          st.box(bxc - wc, yt + hy0, za - 0.02, bxc + wc, yt + hy1, za, cc); st.box(bxc - wc, yt + hy0, zb, bxc + wc, yt + hy1, zb + 0.02, cc);
        }
        fl.box(bxc - wc, yt, za, bxc + wc, yt + 0.01, zb, C.woodT);
        const n = 26, ci = crates.length;
        for (let k = 0; k < n; k++) {
          const z = za + 0.05 + k * ((zb - za - 0.08) / n), ai = bins[(ci * 5 + k * 3) % bins.length];
          thin.tf = M.mul(M.T(bxc, yt + 0.012, z), M.RX(0.2 + Math.sin(k * 1.7 + c) * 0.03));
          thin.box(-0.155, 0, -0.002, 0.155, 0.31, 0.002, k % 5 === 0 ? C.white : colOf(ai));
          thin.tf = null;
        }
        const a0 = bins[(ci * 2) % bins.length];
        thin.tf = M.mul(M.T(bxc, yt + 0.012, za + 0.04), M.RX(0.34));
        thin.box(-0.155, 0, -0.002, 0.155, 0.31, 0.002, C.white);
        dec(thin, [0, 0.155, -0.003], [-1, 0, 0], [0, 1, 0], 0.305, 0.305, T.covers[a0 % NCOV]);
        thin.tf = M.mul(M.T(bxc, yt + 0.012, za + 0.35), M.RX(0.22));
        thin.box(-0.16, 0, -0.002, 0.16, 0.36, 0.002, hex(0xd9c9a0));
        dec(thin, [0, 0.395, -0.003], [-1, 0, 0], [0, 1, 0], 0.2, 0.095, T.tags[[0, 1, 2, 3, 5][ci % 5]]);
        thin.box(-0.1, 0.35, -0.0015, 0.1, 0.445, 0.0015, hex(0xd9c9a0));
        thin.tf = null;
        crates.push({ x: bxc, z: za });
      });
      S(-1.4, z0 - 0.05, 1.4, z1 + 0.05);
    };
    table(3.6, 4.9);
    table(6.5, 7.8);
    // ---- balcão do Seu Vavá (fundo à esquerda), com o rádio de CD em cima ----
    const kz0 = 10.8, kz1 = 11.45;
    st.box(-W + 0.2, 0, kz0, -2.3, 0.95, kz1, hex(0x6b3b24)); st.box(-W + 0.15, 0.95, kz0 - 0.05, -2.25, 1.0, kz1 + 0.05, C.woodT);
    dec(fl, [-4.0, 0.55, kz0 - 0.015], [-1, 0, 0], [0, 1, 0], 1.6, 0.3, T.precos);
    st.box(-2.3, 0, kz1, -2.22, 0.95, 12.45, hex(0x6b3b24));
    st.tf = M.T(-4.75, 1.0, 11.1);
    st.box(-0.21, 0, -0.18, 0.21, 0.12, 0.19, hex(0x7a7f8a)); st.box(-0.19, 0.12, -0.13, 0.19, 0.2, 0.07, hex(0x5a5f6a));
    st.box(-0.17, 0.2, 0.07, 0.17, 0.36, 0.17, hex(0x7a7f8a)); st.box(-0.11, 0.27, 0.065, 0.11, 0.33, 0.07, hex(0x7dff9a), { m: 2 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) st.box(-0.15 + i * 0.08, 0.2, -0.11 + j * 0.06, -0.1 + i * 0.08, 0.215, -0.07 + j * 0.06, C.white);
    st.tf = null;
    for (let k = 0; k < 6; k++) { thin.tf = M.mul(M.T(-3.9, 1.0 + k * 0.012, 11.15), M.RY(k * 0.09 - 0.2)); thin.box(-0.155, 0, -0.155, 0.155, 0.01, 0.155, k === 5 ? C.white : colOf(k)); thin.tf = null; }
    const BOX = [-2.95, 1.02, 11.1];
    addBox(st, BOX);
    S(-W, kz0 - 0.08, -2.2, kz1 + 0.08); S(-2.32, kz1, -2.2, 12.5);
    st.box(-W + 0.05, 0, 12.55, -2.3, 2.35, D, C.woodD);
    for (const y of [0.15, 0.68, 1.21, 1.74]) {
      fl.box(-W + 0.1, y, 12.62, -2.35, y + 0.33, D - 0.04, C.dark);
      const R = T.spinesLP, off = ((y * 7) % 0.4) * (R[2] - R[0]);
      dec(fl, [(-W + 0.1 - 2.35) / 2, y + 0.165, 12.615], [-1, 0, 0], [0, 1, 0], W - 2.45, 0.33, [R[0] + off, R[1], R[0] + off + (R[2] - R[0]) * 0.6, R[3]]);
      st.box(-W + 0.05, y - 0.03, 12.58, -2.3, y, D, C.wood);
    }
    S(-W, 12.5, -2.25, D);
    dec(fl, [-3.9, 2.9, D - 0.04], [-1, 0, 0], [0, 1, 0], 2.0, 0.25, T.neonD, [1.6, 1.6, 1.6]);
    // TV de tubo num suporte de parede (passa os comerciais da loja); a imagem do vídeo vai por cima da tela
    {
      const tz0 = D - 0.66, tz1 = D - 0.12, grey = hex(0x3a3a42), bez = hex(0x4e4e58);
      st.box(-2.19, 2.11, tz0 + 0.07, -1.31, 2.79, tz1, grey, { top: hex(0x45454e) });
      st.box(-2.19, 2.11, tz0, -1.31, 2.79, tz0 + 0.07, bez);
      st.box(-2.05, 2.2, tz1, -1.45, 2.68, tz1 + 0.07, grey); // traseira do tubo
      thin.box(-2.0, 2.18, tz0 - 0.006, -1.38, 2.66, tz0, hex(0x0c1014), { m: 2 });
      thin.box(-2.15, 2.3, tz0 - 0.008, -2.05, 2.32, tz0, hex(0x8a8a90));
      for (const ky of [2.46, 2.58]) thin.ball([-2.1, ky, tz0 - 0.012], 0.024, hex(0x9a9aa2), 1, 8, 4);
      thin.box(-2.13, 2.19, tz0 - 0.008, -2.07, 2.22, tz0, hex(0xff3a3a), { m: 2 }); // luzinha de ligado
      // suporte: prateleira de ferro presa na parede + mão-francesa
      st.box(-2.1, 2.06, tz0 + 0.05, -1.4, 2.11, D, C.metal, { m: 1 });
      st.tube([-1.75, 1.62, D], [-1.75, 2.06, tz0 + 0.3], 0.028, 0.028, 6, C.metal, 1);
    }
    for (const y of [2.72, 3.08]) st.tube([-4.95, y, D - 0.05], [-2.85, y, D - 0.05], 0.012, 0.012, 4, C.pink, 2);
    // ---- cantinho de audição com caixas de som (fundo, no meio) ----
    const mz = 12.25, TT = [-0.42, 0.82, mz], CDP = [0.42, 0.82, mz];
    st.box(-0.95, 0, mz - 0.5, 0.95, 0.82, mz + 0.5, C.woodD, { top: C.woodT });
    st.box(-0.9, 0.12, mz - 0.52, -0.02, 0.75, mz - 0.5, C.wood); st.box(0.02, 0.12, mz - 0.52, 0.9, 0.75, mz - 0.5, C.wood);
    addTT(st, TT); addCDP(st, CDP);
    for (const x of [-1.5, 1.04]) {
      st.box(x, 0, mz - 0.25, x + 0.46, 1.05, mz + 0.25, hex(0x2a2226));
      st.tube([x + 0.23, 0.36, mz - 0.251], [x + 0.23, 0.36, mz - 0.27], 0.16, 0.16, 14, C.black); st.ball([x + 0.23, 0.36, mz - 0.265], 0.06, hex(0x3a3a44), 0, 8, 4, { sz: 0.4 });
      st.tube([x + 0.23, 0.8, mz - 0.251], [x + 0.23, 0.8, mz - 0.265], 0.06, 0.06, 10, C.black); st.ball([x + 0.23, 0.8, mz - 0.265], 0.03, C.metal, 1, 6, 3, { sz: 0.4 });
    }
    S(-1.55, mz - 0.55, 1.55, D);
    dec(fl, [0, 2.05, D - 0.04], [-1, 0, 0], [0, 1, 0], 1.5, 0.28, T.ouca);
    st.box(-0.6, 1.32, D - 0.07, -0.56, 1.36, D, C.metal);
    // ---- três cabines de audição (fundo à direita) ----
    const booths = [];
    [2.35, 3.55, 4.75].forEach((bx, k) => {
      const z0 = 11.15, z1 = 12.45;
      const door = addBooth(st, fl, thin, bx, z0, z1);
      const bTT = [bx, 0.86, z1 - 0.29], bCD = [bx, 1.25, z1 - 0.22];
      addTT(st, bTT); addCDP(st, bCD);
      S(bx - 0.6, z0, bx - 0.47, z1); S(bx + 0.47, z0, bx + 0.6, z1); S(bx - 0.6, z1 - 0.5, bx + 0.6, D);
      booths.push({ k, bx, z0, z1, w: 0.55, TT: bTT, CDP: bCD, hook: [bx + 0.44, 1.5, z1 - 0.47], doorM: door });
    });
    // cartazes, planta, ventilador e luzes
    dec(fl, [-W + 0.01, 1.75, 0.95], [0, 0, -1], [0, 1, 0], 0.5, 0.75, T.posters[2]);
    dec(fl, [W - 0.01, 2.1, 2.4], [0, 0, 1], [0, 1, 0], 0.5, 0.75, T.posters[1]);
    dec(fl, [1.5, 2.65, D - 0.04], [-1, 0, 0], [0, 1, 0], 0.45, 0.68, T.posters[0]);
    dec(fl, [-0.95, 1.65, 0.005], [1, 0, 0], [0, 1, 0], 0.4, 0.2, T.tags[7]);
    st.tube([-W + 0.45, 0, 2.6], [-W + 0.45, 0.36, 2.6], 0.16, 0.2, 10, C.terra);
    for (let k = 0; k < 7; k++) { const a = k * 0.9; st.ball([-W + 0.45 + Math.cos(a) * 0.14, 0.62 + (k % 3) * 0.16, 2.6 + Math.sin(a) * 0.14], 0.16, C.green, 0, 6, 4, { sy: 1.4 }); }
    S(-W, 2.35, -W + 0.75, 2.85);
    st.tube([0, 3.4, 5.6], [0, 3.08, 5.6], 0.02, 0.02, 6, C.dark); st.ball([0, 3.05, 5.6], 0.1, C.dark, 1, 8, 4, { sy: 0.6 });
    tube(st, -0.9, 0.9, 3.14, 4.25); tube(st, -0.9, 0.9, 3.14, 7.15); tube(st, -W + 0.7, -W + 1.9, 3.14, 7.3);
    pendant(st, -3.8, 2.55, 11.1, C.pink); pendant(st, 0, 2.55, 11.6, C.cyan); pendant(st, W - 1.4, 2.5, 2.4, hex(0xf2c14e));
    const lights = [[0, 3.0, 4.25], [0, 3.0, 7.15], [-3.8, 2.5, 11.1], [0, 2.5, 11.6], [W - 1.4, 2.45, 2.4], [W - 0.6, 2.2, 7.6], [-W + 1.3, 2.9, 7.3], [0, 2.2, 0.6], [W - 0.35, 1.6, 4.35]];
    booths.forEach((b) => lights.push([b.bx, 2.05, (b.z0 + b.z1) / 2]));
    // ---- partes que mexem: ventilador, e em cada aparelho o disco, rótulo, braço, gaveta e luz ----
    const up = (m, o) => Rn.upload(m, o);
    const fan = new Mesh();
    for (let k = 0; k < 4; k++) { fan.tf = M.RY((k * Math.PI) / 2); fan.box(0.08, -0.012, -0.07, 0.62, 0.0, 0.07, C.woodL); fan.tf = null; }
    const disc = new Mesh();
    disc.tube([0, 0, 0], [0, 0.003, 0], 0.15, 0.15, 24, C.black, 0, { cap: true });
    dec(disc, [0, 0.0035, 0], [1, 0, 0], [0, 0, -1], 0.3, 0.3, T.vinyl);
    const discG = up(disc);
    const labG = albs.map((a, i) => { const m = new Mesh(); dec(m, [0, 0.0045, 0], [1, 0, 0], [0, 0, -1], 0.1, 0.1, T.labels[i % NLAB]); return up(m, { outline: false }); });
    const arm = new Mesh();
    arm.tube([0, 0, 0], [0, 0, -0.2], 0.006, 0.006, 5, C.metal, 1); arm.tube([0, 0, -0.2], [-0.02, -0.005, -0.235], 0.006, 0.006, 5, C.metal, 1);
    arm.box(-0.035, -0.02, -0.25, -0.005, 0.0, -0.225, C.dark); arm.tube([0, 0, 0], [0, 0, 0.07], 0.012, 0.012, 6, C.metal, 1); arm.tube([0, 0, 0.07], [0, 0, 0.1], 0.025, 0.025, 8, C.dark);
    const armG = up(arm);
    const nowG = albs.map((a, i) => { const m = new Mesh(); m.box(-0.155, 0, -0.004, 0.155, 0.31, 0.0, C.white); dec(m, [0, 0.155, -0.0045], [-1, 0, 0], [0, 1, 0], 0.305, 0.305, T.covers[i % NCOV]); return up(m, { outline: false }); });
    const caseG = albs.map((a, i) => { const m = new Mesh(); m.box(-0.071, 0, -0.012, 0.071, 0.142, 0, hex(0xdfe6ee)); dec(m, [0, 0.071, -0.0125], [-1, 0, 0], [0, 1, 0], 0.124, 0.124, T.covers[i % NCOV]); m.box(-0.071, 0, -0.0128, -0.062, 0.142, -0.012, hex(0xf4f8fc)); return up(m, { outline: false }); });
    const trayG = up(new Mesh().box(-0.075, 0, -0.14, 0.075, 0.008, 0, hex(0x2a2a30)));
    const cdD = new Mesh(); dec(cdD, [0, 0.0105, -0.07], [1, 0, 0], [0, 0, -1], 0.12, 0.12, T.cd);
    const cdDG = up(cdD, { outline: false });
    const ledG = up(new Mesh().box(0.08, 0.045, -0.166, 0.19, 0.075, -0.16, hex(0x7dff9a), { m: 2 }), { outline: false });
    const boxLedG = up(new Mesh().box(-0.08, 0.215, -0.128, 0.06, 0.245, -0.125, hex(0x7dff9a), { m: 2 }), { outline: false });
    const mkDeck = (o) => {
      const d = Object.assign({ objs: {} }, o), O = d.objs;
      if (d.TT) { O.disc = { g: discG, mo: M.I(), tex, hidden: true }; O.lab = { g: labG[0], mo: M.I(), tex, hidden: true }; O.arm = { g: armG, mo: M.I(), inkw: 0.6 }; }
      if (d.stand) O.nowP = { g: nowG[0], mo: M.mul(M.T(d.TT[0], d.TT[1], d.TT[2] + 0.38), M.RX(0.18)), tex, hidden: true };
      if (d.CDP) { O.tray = { g: trayG, mo: M.I(), inkw: 0.6 }; O.cdDisc = { g: cdDG, mo: M.I(), tex, hidden: true }; O.led = { g: d.box ? boxLedG : ledG, mo: M.T(...d.CDP), tint: [0.25, 0.4, 0.3] }; O.case = { g: caseG[0], mo: M.I(), tex, hidden: true }; }
      return d;
    };
    booths.forEach((b) => { b.door = { g: up(b.doorM), mo: M.mul(M.T(b.bx - b.w, 0, b.z0), M.RY(1.75)), a: 1.75 }; delete b.doorM; });
    const decks = [
      mkDeck({ id: "main", TT, CDP, stand: true, pub: true, cam: [0.95, 0.96, -0.72], notes: [[-1.27, 1.15, mz - 0.3], [1.27, 1.15, mz - 0.3]], caseAt: [CDP[0] + 0.32, CDP[1], CDP[2] - 0.05] }),
      ...booths.map((b) => mkDeck({ id: "b" + b.k, TT: b.TT, CDP: b.CDP, booth: b, cam: [0.34, 1.22, -0.72], caseAt: [b.CDP[0] + 0.12, b.CDP[1] + 0.09, b.CDP[2]] })),
      mkDeck({ id: "box", CDP: [BOX[0], BOX[1] + 0.02, BOX[2] - 0.01], box: true, pub: true, cam: [0.8, 0.7, -1.0], notes: [[BOX[0] - 0.24, 1.3, BOX[2] - 0.2], [BOX[0] + 0.24, 1.3, BOX[2] - 0.2]], caseAt: [BOX[0] + 0.55, BOX[1], BOX[2] - 0.05] }),
    ];
    const dyn = {
      fan: { g: up(fan), mo: M.T(0, 3.05, 5.6) },
      heldLP: { g: nowG[0], mo: M.I(), tex, hidden: true },
      heldCD: { g: caseG[0], mo: M.I(), tex, hidden: true },
      flyDisc: { g: discG, mo: M.I(), tex, hidden: true }, flyLab: { g: labG[0], mo: M.I(), tex, hidden: true },
      flySleeve: { g: nowG[0], mo: M.I(), tex, hidden: true }, flyCD: { g: cdDG, mo: M.I(), tex, hidden: true },
    };
    const G = { labG, nowG, caseG };
    const spots = [
      { id: "door", x: 0, z: 0.55, r: 0.62, act: "door", label: "Sair da loja" },
      { id: "lpA", x: 0, z: 3.2, r: 0.95, act: "dig", fmt: "lp", start: 0, label: "Fuçar nas gôndolas", face: [0, 4.2] },
      { id: "lpB", x: 0, z: 6.0, r: 0.7, act: "dig", fmt: "lp", start: 4, label: "Fuçar nas gôndolas", face: [0, 7.0] },
      { id: "cd", x: -W + 0.95, z: 7.3, r: 2.2, act: "dig", fmt: "cd", start: 0, label: "Ver os CDs", face: [-W, 7.3] },
      { id: "box", x: BOX[0], z: kz0 - 0.5, r: 0.5, act: "deck", deck: "box", label: "Rádio de CD", face: [BOX[0], BOX[2]] },
      { id: "vava", x: -4.0, z: kz0 - 0.55, r: 0.8, act: "talk", who: "vava", label: "Falar com o Seu Vavá", face: [-4.0, 12.0] },
      { id: "tt", x: TT[0], z: mz - 0.85, r: 0.48, act: "deck", deck: "main", fmt: "lp", label: "Vitrola", face: [TT[0], TT[2]] },
      { id: "cdp", x: CDP[0], z: mz - 0.85, r: 0.42, act: "deck", deck: "main", fmt: "cd", label: "Aparelho de CD", face: [CDP[0], CDP[2]] },
    ];
    wallSlots.forEach(({ ai, z }) => spots.push({ id: "w" + ai, x: W - 0.95, z, r: Math.min(0.5, wsp / 2), act: "insp", alb: ai, fmt: "lp", label: "Pegar: " + (albs[ai].t || albs[ai].a), face: [W, z] }));
    booths.forEach((b) => spots.push({ id: "b" + b.k, x: b.bx, z: (b.z0 + b.z1) / 2 - 0.15, r: 0.36, act: "deck", deck: "b" + b.k, booth: 1, label: "Cabine", face: [b.bx, D] }));
    chairs.forEach((c, i) => spots.push({ id: "chair" + i, x: c.x - 1.15, z: c.z, r: 0.42, act: "lounge", chair: c, label: "Deitar na poltrona", face: [W, c.z] }));
    return {
      tv: { corners: [[-1.38, 2.66, D - 0.667], [-2.0, 2.66, D - 0.667], [-2.0, 2.18, D - 0.667], [-1.38, 2.18, D - 0.667]], c: [-1.69, 2.42, D - 0.66] },
      id: "discos", name: "VAVÁ DISCOS", W, D, H: 3.4, booths, base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }], dyn, decks, G, solids, spots, lights, crates, wall, bins,
      npcs: [
        { look: "vava", x: -4.0, z: 12.0, yaw: Math.PI / 2, idle: "calm", who: "vava" },
        { look: "fig12", x: -W + 0.95, z: 5.0, yaw: Math.PI, idle: "browse", who: "cli" },
      ],
      spawn: [0, 1.5, 0],
      scene: { sun: V.norm([0.18, 0.95, 0.22]), top: hex(0x2b2236), mid: hex(0x2b2236), hz: hex(0x2b2236), fog: hex(0x2a1e22), fogd: 0.006, shade: hex(0xb4a4c4), ink: hex(0x1b1530), ink_w: 1.5, amb: [0.98, 0.9, 0.84], night: 0.42, wet: 0, winc: [9, 9, 9] },
    };
  }

  // ---------- lan house ----------
  function buildLan(Rn, tex) {
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh();
    const solids = [];
    const S = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
    shell(st, fl, { wallLo: C.navyD, wallHi: C.navy, floorA: hex(0x3a4252), floorB: hex(0x343b4a), tile: 1, outside: [hex(0xffe8c0), hex(0xffd29a), hex(0xbfae98)] });
    const pcs = [];
    // bancadas de PC nas duas paredes (4 de cada lado)
    for (const sd of [-1, 1]) {
      const xw = 4 * sd, xd = 3.25 * sd;
      st.box(Math.min(xw, xd), 0.72, 1.55, Math.max(xw, xd), 0.77, 8.45, hex(0xe8e2d0), { side: hex(0xb8b0a0) });
      for (const z of [1.6, 8.4]) st.box(Math.min(xw, xd), 0, z - 0.03, Math.max(xw, xd), 0.72, z + 0.03, hex(0xb8b0a0));
      [2.35, 3.95, 5.55, 7.15].forEach((z, k) => {
        const T0 = M.mul(M.T(3.62 * sd, 0.77, z), M.RY(sd > 0 ? Math.PI : 0));
        st.tf = T0;
        // monitor de tubo (bege), teclado, mouse e gabinete
        st.box(-0.3, 0.02, -0.17, -0.02, 0.36, 0.17, C.beige); st.box(-0.06, 0.0, -0.2, 0.1, 0.4, 0.2, hex(0xe2dac4)); st.box(-0.1, -0.0, -0.09, 0.05, 0.03, 0.09, C.beige);
        st.box(0.2, 0, -0.2, 0.34, 0.025, 0.2, hex(0xd8d0bc)); st.box(0.22, 0.025, 0.24, 0.29, 0.045, 0.29, hex(0xd8d0bc));
        st.tf = M.mul(M.T(3.84 * sd, 0, z + 0.32), M.RY(sd > 0 ? Math.PI : 0));
        st.box(-0.12, 0, -0.1, 0.12, 0.46, 0.1, C.beige); st.box(0.121, 0.36, -0.03, 0.125, 0.38, -0.01, hex(0x7dff9a), { m: 2 });
        st.tf = null;
        // tela acesa
        thin.tf = T0;
        dec(thin, [0.103, 0.2, 0], [0, 0, -1], [0, 1, 0], 0.3, 0.24, T.screens[(k * 2 + (sd > 0 ? 1 : 0)) % 6], [1.35, 1.35, 1.35], 4);
        thin.tf = null;
        // divisória azul e cadeira
        if (k) st.box(Math.min(xw, 3.3 * sd), 0.77, z - 0.82, Math.max(xw, 3.3 * sd), 1.25, z - 0.78, C.blue);
        const cx = 2.78 * sd;
        st.tf = M.mul(M.T(cx, 0, z), M.RY(sd > 0 ? Math.PI : 0));
        st.tube([0, 0.05, 0], [0, 0.42, 0], 0.025, 0.025, 6, C.dark);
        for (let a = 0; a < 5; a++) { const an = (a / 5) * Math.PI * 2; st.tube([0, 0.05, 0], [Math.cos(an) * 0.26, 0.03, Math.sin(an) * 0.26], 0.015, 0.015, 4, C.dark); }
        st.box(-0.22, 0.42, -0.22, 0.22, 0.5, 0.22, hex(0x1b1530)); st.box(0.2, 0.5, -0.2, 0.26, 0.98, 0.2, hex(0x1b1530));
        st.tf = null;
        pcs.push({ sd, z, cx, k });
      });
      S(Math.min(xw, xd) - 0.05, 1.5, Math.max(xw, xd) + 0.05, 8.5);
    }
    // balcão do Dudu, baleiro e estante de jogos
    st.box(-1.6, 0, 8.0, 1.6, 1.0, 8.6, hex(0x2457c8)); st.box(-1.65, 1.0, 7.95, 1.65, 1.05, 8.65, hex(0xe8e2d0));
    dec(fl, [0.9, 0.62, 7.985], [-1, 0, 0], [0, 1, 0], 0.7, 0.33, T.tags[6]);
    st.box(-1.2, 1.05, 8.2, -0.8, 1.38, 8.5, C.beige); dec(thin, [-1.0, 1.22, 8.195], [-1, 0, 0], [0, 1, 0], 0.3, 0.22, T.screens[3], [1.3, 1.3, 1.3]);
    st.tube([0.4, 1.05, 8.3], [0.4, 1.12, 8.3], 0.06, 0.05, 8, C.red); st.ball([0.4, 1.26, 8.3], 0.14, hex(0xcfe8ff), 3, 10, 6);
    for (let k = 0; k < 9; k++) st.ball([0.33 + (k % 3) * 0.07, 1.16 + Math.floor(k / 3) * 0.06, 8.27 + ((k * 7) % 3) * 0.03], 0.028, [C.pink, hex(0xffd23f), C.cyan][k % 3], 0, 5, 3);
    S(-1.7, 7.9, 1.7, 8.7);
    st.box(-3.2, 0, 9.55, 3.2, 2.2, 10, C.navyD);
    for (const y of [0.2, 0.75, 1.3]) {
      fl.box(-3.1, y, 9.6, 3.1, y + 0.3, 9.96, C.dark);
      const R = T.spinesCD, off = ((y * 5) % 0.25) * (R[2] - R[0]);
      dec(fl, [0, y + 0.15, 9.595], [-1, 0, 0], [0, 1, 0], 6.2, 0.3, [R[0] + off, R[1], R[0] + off + (R[2] - R[0]) * 0.75, R[3]]);
      st.box(-3.2, y - 0.03, 9.57, 3.2, y, 10, hex(0x3a4a7a));
    }
    S(-3.3, 9.5, 3.3, 10);
    dec(fl, [0, 2.72, 9.96], [-1, 0, 0], [0, 1, 0], 2.2, 0.55, T.neonL, [1.6, 1.6, 1.6]);
    for (const y of [2.42, 3.02]) st.tube([-1.15, y, 9.95], [1.15, y, 9.95], 0.012, 0.012, 4, C.cyan, 2);
    // fliperama perto da porta
    {
      st.tf = M.mul(M.T(-3.45, 0, 0.95), M.RY(0));
      st.box(-0.3, 0, -0.32, 0.3, 1.75, 0.32, hex(0x8c5cff)); st.box(0.3, 0.85, -0.3, 0.48, 0.95, 0.3, hex(0x1b1530));
      st.box(0.3, 1.0, -0.26, 0.32, 1.4, 0.26, C.black); st.box(0.3, 1.55, -0.3, 0.36, 1.72, 0.3, hex(0xffd23f), { m: 2 });
      st.ball([0.4, 0.98, 0.1], 0.035, C.red, 0, 6, 3); st.tube([0.4, 0.95, -0.1], [0.4, 1.02, -0.1], 0.01, 0.01, 4, C.dark); st.ball([0.4, 1.03, -0.1], 0.025, C.red, 0, 6, 3);
      st.tf = null;
      dec(thin, [-3.125, 1.2, 0.95], [0, 0, -1], [0, 1, 0], 0.48, 0.36, T.screens[2], [1.4, 1.4, 1.4]);
      S(-3.8, 0.6, -3.0, 1.3);
    }
    // sofá e pufes no fundo à direita? cartazes e luz
    dec(fl, [2.4, 1.85, 9.96], [-1, 0, 0], [0, 1, 0], 0.5, 0.75, T.posters[3]);
    dec(fl, [-2.4, 1.85, 9.96], [-1, 0, 0], [0, 1, 0], 0.5, 0.75, T.posters[2]);
    dec(fl, [-0.95, 1.65, 0.005], [1, 0, 0], [0, 1, 0], 0.4, 0.2, T.tags[7]);
    st.box(3.3, 2.5, 4.4, 4, 2.85, 5.4, C.white); st.box(3.29, 2.55, 4.45, 3.3, 2.6, 5.35, hex(0x9aa0aa));
    for (const z of [2.6, 5.4]) { tube(st, -2.0, -0.4, 3.04, z); tube(st, 0.4, 2.0, 3.04, z); }
    for (let k = 0; k < 6; k++) st.box(-3.95, 0.02, 1.3 + k * 1.3, -3.85, 0.06, 1.35 + k * 1.3, hex(0x1b1530));
    const lights = [[-1.2, 2.9, 2.6], [1.2, 2.9, 2.6], [-1.2, 2.9, 5.4], [1.2, 2.9, 5.4], [0, 2.6, 8.4], [-3.4, 1.6, 1.0]];
    const base = [
      { g: Rn.upload(fl, { outline: false }), tex },
      { g: Rn.upload(st), tex },
      { g: Rn.upload(thin, { outline: false }), tex },
    ];
    const spots = [
      { id: "door", x: 0, z: 0.55, r: 0.62, act: "door", label: "Sair da lan" },
      { id: "dudu", x: 0, z: 7.3, r: 1.0, act: "talk", who: "dudu", label: "Falar com o Dudu", face: [0, 9] },
      { id: "fli", x: -2.6, z: 0.95, r: 0.7, act: "pc", game: "inv", label: "Jogar no fliperama", face: [-4, 0.95] },
    ];
    // PCs livres (os outros têm gente jogando)
    const busy = new Set([1, 6]);
    pcs.forEach((p, i) => { if (!busy.has(i)) spots.push({ id: "pc" + i, x: p.cx - p.sd * 0.55, z: p.z, r: 0.55, act: "pc", pc: p, game: ["rush", "snake", "inv"][i % 3], label: "Sentar e jogar", face: [p.sd * 4, p.z] }); });
    return {
      id: "lan", name: "LAN HOUSE MEGABYTE", W: 4, D: 10, H: 3.3, base, dyn: {}, decks: [], solids, spots, lights, pcs,
      npcs: [
        { look: "dudu", x: 0, z: 9.05, yaw: Math.PI / 2, idle: "bounce", who: "dudu" },
        { look: "fig7", x: pcs[1].cx, z: pcs[1].z, yaw: pcs[1].sd > 0 ? 0 : Math.PI, idle: "play" },
        { look: "fig23", x: pcs[6].cx, z: pcs[6].z, yaw: pcs[6].sd > 0 ? 0 : Math.PI, idle: "play" },
        { look: "fig33", x: pcs[6].cx - 0.75, z: pcs[6].z + 0.45, yaw: 0.25, idle: "watch" },
      ],
      spawn: [0, 1.5, 0],
      scene: { sun: V.norm([0.18, 0.95, 0.22]), top: hex(0x1a1e2e), mid: hex(0x1a1e2e), hz: hex(0x1a1e2e), fog: hex(0x161a28), fogd: 0.006, shade: hex(0xa8b0d0), ink: hex(0x0f0d1e), ink_w: 1.5, amb: [0.9, 0.94, 1.02], night: 0.38, wet: 0, winc: [9, 9, 9] },
    };
  }

  // falas de quem trabalha lá
  const LINES = {
    vava: [
      "Vinil é que nem skate, menino: tem que cuidar, senão empena.",
      "Esse do prisma é clássico. Põe na vitrola e escuta de olho fechado.",
      "Pode fuçar à vontade, só não deixa digital no vinil, hein!",
      "Tem disco chegando semana que vem. Me fala o que você quer que eu encomendo.",
      "O CD é prático, mas o chiadinho do vinil... não tem igual.",
      "Seu skate tá bem ali na porta, ninguém mexe. Aqui é família.",
    ],
    neide: [
      "Calor desse jeito, o freezer não dá conta. Hoje o flocos tá saindo que nem água.",
      "Pode sentar na mesinha, fica à vontade.",
      "Vocês da pista passam aqui todo fim de tarde. Já sei o pedido de cada um.",
      "No verão o de limão é o mais pedido. Mas flocos nunca sai de moda.",
    ],
    dudu: [
      "E aí, mano! Escolhe um PC aí, a ficha é por minha conta.",
      "O 3 tá com o mouse meio ruim, mas dá pra jogar de boa.",
      "Sábado tem campeonato, bora montar um time?",
      "Depois que fechar aqui eu vou pra pista, me espera!",
      "Se o PC travar é só dar um tapinha no gabinete. Brincadeira... ou não.",
    ],
  };

  // ---------- Sorveteria Pinguim (onde o K.F. leva a Julie) ----------
  function buildSorveteria(Rn, tex) {
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh();
    const W = 4, D = 9, H = 3.2, solids = [];
    const S = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
    const mint = hex(0xbfeee0), cream = hex(0xfff7e8), pink = hex(0xff9ccf), pinkD = hex(0xe06aa8), white = hex(0xf6f6f2), blue = hex(0x2457c8);
    shell(st, fl, { wallLo: pinkD, wallHi: hex(0xfde6ef), floorA: mint, floorB: cream, tile: 0.5, W, D, H, outside: [hex(0xffe8c0), hex(0xffd29a), hex(0xbfae98)] });
    // ---- balcão-vitrine de sorvete (freezer com vidro curvo e as cubas de sabor) ----
    const cz0 = 5.3, cz1 = 6.0, cx0 = -3.0, cx1 = 2.2;
    st.box(cx0, 0, cz0, cx1, 0.85, cz1, white, { top: hex(0xe8e8e4) });
    st.box(cx0, 0.42, cz0 - 0.005, cx1, 0.5, cz0, pink);
    thin.box(cx0 + 0.05, 0.85, cz0 + 0.12, cx1 - 0.05, 1.22, cz0 + 0.16, hex(0xcfe8ff), { m: 3 });
    thin.box(cx0 + 0.05, 1.22, cz0 + 0.14, cx1 - 0.05, 1.25, cz1 - 0.1, hex(0xcfe8ff), { m: 3 });
    st.box(cx0, 0.85, cz1 - 0.1, cx1, 1.27, cz1, white);
    const flav = [0xf8f2e6, 0x5a3424, 0xff8fb0, 0xa8e07a, 0xfff0a0, 0x7a3aa8, 0xffb070, 0xd8f0ff, 0xc8282a, 0x3a2418];
    for (let i = 0; i < 10; i++) {
      const x = cx0 + 0.18 + i * ((cx1 - cx0 - 0.36) / 9.4), c = hex(flav[i]);
      st.box(x - 0.2, 0.85, cz0 + 0.2, x + 0.2, 0.9, cz1 - 0.15, hex(0xc8ccd4), { m: 1 });
      st.box(x - 0.18, 0.88, cz0 + 0.22, x + 0.18, 0.95, cz1 - 0.17, c);
      st.ball([x - 0.05, 0.96, cz0 + 0.38], 0.07, c, 0, 7, 4, { sy: 0.6 }); st.ball([x + 0.07, 0.95, cz0 + 0.45], 0.06, c, 0, 7, 4, { sy: 0.6 });
      if (i === 0) for (const [dx, dz] of [[-0.06, 0.34], [0.05, 0.42], [0.1, 0.36], [-0.02, 0.47]]) st.ball([x + dx, 0.995, cz0 + dz], 0.012, hex(0x2a1810), 2, 4, 3); // flocos
    }
    dec(fl, [-0.4, 0.62, cz0 - 0.012], [-1, 0, 0], [0, 1, 0], 2.6, 0.32, T.sSabor);
    S(cx0, cz0, cx1, cz1);
    // ---- balcão de trás: casquinhas, máquina de milk-shake e caixa registradora ----
    st.box(-3.6, 0, 8.25, 3.6, 0.92, D, cream, { top: hex(0xf0e2d0) }); S(-3.6, 8.25, 3.6, D);
    for (let k = 0; k < 6; k++) st.tube([-2.8 + k * 0.07, 0.92, 8.55], [-2.8 + k * 0.07, 1.12, 8.55], 0.01, 0.035, 6, hex(0xd8a25a));
    st.tube([-2.05, 0.92, 8.6], [-2.05, 1.35, 8.6], 0.09, 0.09, 10, hex(0xb8bcc4), 1); st.box(-2.15, 1.35, 8.5, -1.95, 1.45, 8.7, pink);
    for (let k = 0; k < 3; k++) st.tube([-1.7 + k * 0.16, 0.92, 8.55], [-1.7 + k * 0.16, 1.1, 8.55], 0.045, 0.06, 8, hex([0xff8fb0, 0xf8f2e6, 0x5a3424][k]));
    st.box(1.4, 0.92, 8.4, 1.85, 1.12, 8.8, hex(0x9a9aa2)); st.box(1.45, 1.12, 8.6, 1.8, 1.25, 8.8, hex(0x7a7a84)); thin.box(1.5, 1.14, 8.399, 1.75, 1.2, 8.4, hex(0x7dff9a), { m: 2 });
    dec(fl, [0, 2.15, D - 0.04], [-1, 0, 0], [0, 1, 0], 2.4, 0.9, T.sMenu);
    dec(fl, [-W + 0.04, 2.6, 4.6], [0, 0, -1], [0, 1, 0], 2.4, 0.3, T.sNeon, [1.6, 1.6, 1.6]);
    // ---- freezer horizontal de picolé (parede esquerda) ----
    st.box(-W, 0, 2.0, -W + 0.8, 0.82, 3.5, white, { top: hex(0xe4e4e0) });
    thin.box(-W + 0.08, 0.82, 2.08, -W + 0.72, 0.835, 3.42, hex(0xbfe0ff), { m: 3 });
    for (let k = 0; k < 7; k++) { const c = hex([0xff6a6a, 0xffd23f, 0x7ae07a, 0xff9ccf, 0x8c5cff, 0xff9a3a, 0x3fd0ff][k]); st.box(-W + 0.15 + (k % 3) * 0.2, 0.6, 2.2 + k * 0.17, -W + 0.27 + (k % 3) * 0.2, 0.8, 2.26 + k * 0.17, c); }
    dec(fl, [-W + 0.81, 0.55, 2.75], [0, 0, -1], [0, 1, 0], 1.2, 0.15, T.sPicole);
    S(-W, 2.0, -W + 0.8, 3.5);
    // ---- mesinhas redondas com cadeiras de plástico ----
    const tables = [[2.1, 2.0], [2.1, 3.9]];
    for (const [tx, tz] of tables) {
      st.tube([tx, 0, tz], [tx, 0.72, tz], 0.04, 0.04, 8, C.metal, 1); st.tube([tx, 0, tz], [tx, 0.03, tz], 0.25, 0.25, 12, C.metal, 1);
      st.tube([tx, 0.72, tz], [tx, 0.75, tz], 0.42, 0.42, 16, white);
      thin.box(tx - 0.05, 0.75, tz - 0.05, tx + 0.05, 0.86, tz + 0.05, hex(0xf4f4f4)); // porta-guardanapo
      for (const sd of [-1, 1]) {
        st.tf = M.mul(M.T(tx + sd * 0.72, 0, tz), M.RY(sd > 0 ? Math.PI : 0));
        const red = hex(0xe0302b);
        st.box(-0.2, 0.42, -0.2, 0.2, 0.46, 0.2, red);
        for (const [lx, lz] of [[-0.17, -0.17], [-0.17, 0.17], [0.17, -0.17], [0.17, 0.17]]) st.box(lx - 0.02, 0, lz - 0.02, lx + 0.02, 0.42, lz + 0.02, red);
        st.box(-0.22, 0.46, -0.2, -0.18, 0.86, 0.2, red);
        st.tf = null;
      }
      S(tx - 0.45, tz - 0.45, tx + 0.45, tz + 0.45);
    }
    // ---- mascote na porta: um pinguim de cachecol segurando uma casquinha ----
    {
      const px = -2.4, pz = 1.0, blk = hex(0x1d2130), wht = hex(0xf8f8f4), org = hex(0xff9a3a), sc = hex(0xff4fa3);
      st.tube([px, 0, pz], [px, 0.08, pz], 0.32, 0.32, 12, hex(0x3fd0ff));
      st.ball([px, 0.62, pz], 0.3, blk, 0, 10, 7, { sy: 1.6 }); st.ball([px + 0.08, 0.6, pz], 0.24, wht, 0, 10, 7, { sy: 1.5, sx: 0.9 });
      st.ball([px, 1.12, pz], 0.21, blk, 0, 10, 7); st.ball([px + 0.15, 1.13, pz], 0.12, wht, 0, 8, 5, { sx: 0.6 });
      for (const ez of [-0.07, 0.07]) { st.ball([px + 0.19, 1.17, pz + ez], 0.035, wht, 2, 6, 4); st.ball([px + 0.215, 1.17, pz + ez], 0.018, blk, 0, 5, 3); }
      st.ball([px + 0.25, 1.09, pz], 0.05, org, 0, 6, 4, { sx: 1.8, sy: 0.6 });
      st.tube([px, 0.96, pz], [px, 1.0, pz], 0.2, 0.2, 12, sc); st.box(px - 0.02, 0.72, pz + 0.12, px + 0.05, 0.98, pz + 0.2, sc);
      for (const ez of [-0.1, 0.1]) st.ball([px + 0.1, 0.12, pz + ez], 0.08, org, 0, 6, 4, { sx: 1.6, sy: 0.4 });
      st.ball([px + 0.02, 0.6, pz - 0.3], 0.08, blk, 0, 6, 4, { sy: 2 });
      st.tube([px + 0.12, 0.6, pz + 0.3], [px + 0.12, 0.8, pz + 0.3], 0.01, 0.05, 7, hex(0xd8a25a)); st.ball([px + 0.12, 0.84, pz + 0.3], 0.06, hex(0xff8fb0), 0, 7, 5);
      S(px - 0.35, pz - 0.35, px + 0.35, pz + 0.35);
    }
    // ---- teto: ventilador e pendentes coloridos ----
    for (const [x, z, c] of [[-1.6, 4.6, C.pink], [0.6, 4.6, C.cyan], [2.1, 3.0, hex(0xffd23f)]]) pendant(st, x, 2.2, z, c);
    st.tube([0, H, 2.8], [0, H - 0.35, 2.8], 0.02, 0.02, 6, C.metal, 1);
    const fan = new Mesh(); fan.ball([0, 0, 0], 0.08, white, 1, 8, 4); for (let k = 0; k < 4; k++) { fan.tf = M.RY(k * Math.PI / 2); fan.box(0.08, -0.01, -0.06, 0.7, 0.0, 0.06, hex(0xf0e2d0)); } fan.tf = null;
    const up = (m, o) => Rn.upload(m, o);
    const lights = [[-1.6, 2.2, 4.6], [0.6, 2.2, 4.6], [2.1, 2.2, 3.0], [0, 2.9, 7.5], [-3, 2.6, 2.7], [0, 2.4, 0.6]];
    const spots = [
      { id: "door", x: 0, z: 0.55, r: 0.62, act: "door", label: "Sair da sorveteria" },
      { id: "balcao", x: -0.5, z: 4.75, r: 0.7, act: "order", label: "Pedir sorvete", face: [-0.5, 5.6] },
      { id: "picole", x: -W + 1.25, z: 2.75, r: 0.6, act: "picole", label: "Pegar um picolé", face: [-W, 2.75] },
      { id: "neide", x: 1.2, z: 4.75, r: 0.55, act: "talk", who: "neide", label: "Falar com a Neide", face: [1.2, 6.8] },
      ...tables.map(([tx, tz], i) => ({ id: "mesa" + i, x: tx - 1.15, z: tz, r: 0.42, act: "seat", at: [tx - 0.72, tz], yaw: 0, label: "Sentar na mesinha", face: [tx, tz] })),
    ];
    return {
      id: "sorveteria", name: "SORVETERIA PINGUIM", W, D, H, base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }],
      dyn: { fanS: { g: up(fan), mo: M.T(0, H - 0.35, 2.8) } }, decks: [], solids, spots, lights, tables,
      npcs: [
        { look: "neide", x: 0.4, z: 6.8, yaw: Math.PI / 2, idle: "calm", who: "neide" },
        { look: "julie", x: 0.35, z: 4.55, yaw: -Math.PI / 2 + 0.25, idle: "calm", who: "julie", julie: 1 },
        { look: "npc7", x: 2.1 + 0.72, z: 3.9, yaw: Math.PI, idle: "seat" },
      ],
      spawn: [0, 1.5, 0],
      scene: { sun: V.norm([0.18, 0.95, 0.22]), top: hex(0xfde6ef), mid: hex(0xfde6ef), hz: hex(0xfde6ef), fog: hex(0xfde6ef), fogd: 0.004, shade: hex(0xd4b4cc), ink: hex(0x1b1530), ink_w: 1.5, amb: [0.92, 0.88, 0.88], night: 0.36, wet: 0, winc: [9, 9, 9] },
    };
  }
  // ---------- Aloha Club: a festa do DJ Luskinha (dois andares, decoração havaiana) ----------
  // térreo: entrada com tochas, pista de luz no meio, palco com a cabine do DJ no fundo, bar embaixo do mezanino da
  // direita, mesa de salgadinhos embaixo do da esquerda; em cima, mezanino em U com guarda-corpo, mesinhas altas e
  // gente olhando a pista. Teto alto com cordão de luzinhas, folhas de palmeira penduradas e o globo.
  function buildFesta(Rn, tex) {
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh();
    const W = 8.5, D = 20, H = 7.2, MY = 3.4, MX = 5.9, MZ0 = 7.0, MZB = 17.6, solids = [], solidsUp = [];
    const SU = (x0, z0, x1, z1) => solidsUp.push([x0, z0, x1, z1]);
    const S = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
    const bamboo = hex(0xc8a05a), bambooD = hex(0x8a6a32), wood = hex(0x5a3a22), woodD = hex(0x3a2416), straw = hex(0xd8b870), leaf = hex(0x2f9a4a), leafD = hex(0x1f7a3a);
    const pink = hex(0xff4fa3), cyan = hex(0x3fd0ff), yel = hex(0xffd23f), purple = hex(0x8c5cff), blk = hex(0x16141c);
    shell(st, fl, { wallLo: bambooD, wallHi: hex(0x2a1f4a), floorA: hex(0x3a2418), floorB: hex(0x4a2e1e), tile: 1.0, W, D, H, outside: [hex(0x14123a), hex(0x221c4a), hex(0x2e2a3e)] });
    // bambu no rodapé das paredes
    for (const sx of [-1, 1]) for (let z = 0.15; z < D; z += 0.22) st.tube([sx * (W - 0.03), 0, z], [sx * (W - 0.03), 1.0, z], 0.06, 0.06, 5, ((z * 10) | 0) % 2 ? bamboo : bambooD, 0, { cap: false });
    const leafQ = (m, a, b, w, col) => {
      const d = V.sub(b, a), side = V.mul(V.norm(V.cross(d, [0, 1, 0.01])), w), mid = V.add(a, V.mul(d, 0.45));
      m.tri(a, V.add(mid, side), b, col, 0); m.tri(a, b, V.sub(mid, side), V.mul(col, 0.8), 0);
    };
    // ---- mezanino em U ----
    const deck = (x0, z0, x1, z1) => { st.box(x0, MY - 0.25, z0, x1, MY, z1, woodD, { top: wood }); };
    deck(-W, MZ0, -MX, D); deck(MX, MZ0, W, D); deck(-MX, MZB, MX, D);
    for (const [x, z] of [[-MX, MZ0], [-MX, 10.5], [-MX, 14.0], [-MX, MZB], [MX, MZ0], [MX, 10.5], [MX, 14.0], [MX, MZB], [-2.2, MZB], [2.2, MZB]]) { st.tube([x, 0, z], [x, MY - 0.25, z], 0.11, 0.11, 7, bamboo); S(x - 0.15, z - 0.15, x + 0.15, z + 0.15); }
    // guarda-corpo (borda de dentro do U e as pontas da frente)
    const rail = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 0.6));
      for (let i = 0; i <= n; i++) { const p = V.lerp(a, b, i / n); st.tube(p, [p[0], MY + 1.0, p[2]], 0.025, 0.025, 4, bamboo); }
      st.tube([a[0], MY + 1.0, a[2]], [b[0], MY + 1.0, b[2]], 0.045, 0.045, 6, bambooD); st.tube([a[0], MY + 0.5, a[2]], [b[0], MY + 0.5, b[2]], 0.025, 0.025, 4, bamboo);
    };
    rail([-MX, MY, MZ0], [-MX, MY, MZB]); rail([-MX, MY, MZB], [MX, MY, MZB]); rail([MX, MY, MZB], [MX, MY, MZ0]); rail([MX, MY, MZ0], [W, MY, MZ0]); rail([-W + 1.2, MY, MZ0], [-MX, MY, MZ0]);
    // franja de palha embaixo da borda do mezanino (cara de quiosque) e colares de flor pendurados no guarda-corpo
    for (const [a, b] of [[[-MX, MZ0], [-MX, MZB]], [[-MX, MZB], [MX, MZB]], [[MX, MZB], [MX, MZ0]]]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.12);
      for (let i = 0; i < n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; st.box(x - 0.05, MY - 0.55 - (i % 3) * 0.06, z - 0.05, x + 0.05, MY - 0.25, z + 0.05, i % 2 ? straw : V.mul(straw, 0.85)); }
      for (let k = 0; k < L / 1.6; k++) for (let j = 0; j <= 8; j++) {
        const u = (k * 1.6 + j * 0.15) / L; if (u > 1) break;
        const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, sag = Math.sin((j / 8) * Math.PI) * 0.28;
        st.ball([x, MY + 0.98 - sag, z], 0.045, [pink, yel, hex(0xffffff), hex(0xff8a1f)][(j + k) % 4], 0, 5, 3);
      }
    }
    // escada pro mezanino (parede esquerda, sobe da entrada até a ponta do mezanino)
    {
      const n = 15, z0 = 1.2, z1 = MZ0, x0 = -W, x1 = -W + 1.15;
      for (let i = 0; i < n; i++) { const za = z0 + ((z1 - z0) * i) / n, zb = z0 + ((z1 - z0) * (i + 1)) / n, y = (MY * (i + 1)) / n; st.box(x0, 0, za, x1, y, zb, i % 2 ? wood : woodD, { top: hex(0x7a5232) }); }
      for (let i = 0; i <= 6; i++) { const u = i / 6, z = z0 + (z1 - z0) * u, y = MY * u; st.tube([x1, y, z], [x1, y + 0.95, z], 0.022, 0.022, 4, bamboo); }
      st.tube([x1, 0.95, z0], [x1, MY + 0.95, z1], 0.035, 0.035, 5, bambooD);
      S(x1 - 0.02, z0, x1 + 0.08, z1 - 0.6); // corrimão (a escada em si é andável: o jogo calcula a altura)
    }
    // ---- pista com piso de luz (as placas acendem pelo jogo) ----
    const PX0 = -5.25, PZ0 = 5.25, TS = 0.75, NX = 14, NZ = 12;
    st.box(PX0 - 0.12, 0, PZ0 - 0.12, PX0 + NX * TS + 0.12, 0.03, PZ0 + NZ * TS + 0.12, hex(0xb8bcc4), { m: 1 });
    const tileG = new Mesh(); tileG.box(-TS / 2 + 0.03, 0.03, -TS / 2 + 0.03, TS / 2 - 0.03, 0.05, TS / 2 - 0.03, hex(0xffffff), { m: 2 });
    // ---- palco e cabine do DJ ----
    st.box(-3.2, 0, 15.0, 3.2, 0.4, 17.4, blk, { top: hex(0x24202e) });
    st.box(-3.2, 0.04, 14.97, 3.2, 0.1, 15.0, pink, { m: 2 });
    S(-3.2, 15.0, 3.2, 17.4);
    st.box(-1.5, 0.4, 15.35, 1.5, 1.32, 16.0, hex(0x1c1a24), { top: hex(0x2a2632) });
    // ---- o equipamento do Luskinha (visto de perto em primeira pessoa): toca-discos à esquerda, CDJ à direita e a
    // controladora/mixer no meio. As partes que giram/mexem são objetos separados (dyn.dj), no ponto zero de cada uma.
    const DY = 1.32, ZC = 15.67, djG = new Mesh(), gry = hex(0x2a2a32), gryT = hex(0x3a3a44), blkM = hex(0x16161c), silver = hex(0xb8bcc4), wht = hex(0xf0f0f0);
    const knob = (x, z, r, ring) => { djG.tube([x, DY + 0.06, z], [x, DY + 0.082, z], r, r * 0.85, 10, hex(0x202026), 0); djG.box(x - 0.002, DY + 0.082, z - r * 0.85, x + 0.002, DY + 0.084, z - r * 0.2, wht); if (ring) djG.tube([x, DY + 0.06, z], [x, DY + 0.064, z], r + 0.006, r + 0.006, 12, ring, 2, { cap: false }); };
    const pad = (x, z, w, col) => djG.box(x - w / 2, DY + 0.06, z - w / 2, x + w / 2, DY + 0.072, z + w / 2, col, { m: 2 });
    { // toca-discos (estilo prata-escuro dos clássicos)
      const cx = -0.8;
      djG.box(cx - 0.25, DY, ZC - 0.2, cx + 0.25, DY + 0.075, ZC + 0.2, gry, { top: gryT });
      for (let i = 0; i < 4; i++) for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (i === 0) djG.tube([cx + fx * 0.22, DY - 0.01, ZC + fz * 0.17], [cx + fx * 0.22, DY + 0.005, ZC + fz * 0.17], 0.03, 0.03, 8, blkM);
      djG.tube([cx - 0.03, DY + 0.075, ZC - 0.01], [cx - 0.03, DY + 0.09, ZC - 0.01], 0.162, 0.162, 24, silver, 1);
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; djG.box(cx - 0.03 + Math.cos(a) * 0.158 - 0.004, DY + 0.08, ZC - 0.01 + Math.sin(a) * 0.158 - 0.004, cx - 0.03 + Math.cos(a) * 0.158 + 0.004, DY + 0.086, ZC - 0.01 + Math.sin(a) * 0.158 + 0.004, hex(0x7a7c84)); }
      // braço: base, contrapeso, haste e cápsula
      const pv = [cx + 0.18, DY + 0.1, ZC - 0.13];
      djG.tube([pv[0], DY + 0.075, pv[2]], pv, 0.035, 0.03, 10, silver, 1); djG.tube(pv, [pv[0] + 0.015, pv[1] + 0.005, pv[2] - 0.07], 0.022, 0.022, 8, blkM); 
      djG.tube(pv, [cx + 0.11, DY + 0.105, ZC + 0.03], 0.007, 0.007, 6, silver, 1); djG.tube([cx + 0.11, DY + 0.105, ZC + 0.03], [cx + 0.07, DY + 0.1, ZC + 0.07], 0.007, 0.007, 6, silver, 1);
      djG.box(cx + 0.045, DY + 0.093, ZC + 0.06, cx + 0.085, DY + 0.108, ZC + 0.095, blkM);
      djG.tube([cx + 0.205, DY + 0.075, ZC - 0.17], [cx + 0.205, DY + 0.11, ZC - 0.17], 0.008, 0.006, 6, silver, 1); djG.ball([cx + 0.205, DY + 0.112, ZC - 0.17], 0.01, hex(0xffe8a0), 2, 6, 4); // lampadinha de agulha
      // pitch (fader comprido do lado direito), start/stop e 33/45
      djG.box(cx + 0.195, DY + 0.075, ZC - 0.02, cx + 0.215, DY + 0.077, ZC + 0.17, blkM); 
      djG.box(cx - 0.235, DY + 0.075, ZC + 0.12, cx - 0.17, DY + 0.088, ZC + 0.18, hex(0x5a5c64)); djG.box(cx - 0.16, DY + 0.075, ZC + 0.15, cx - 0.13, DY + 0.083, ZC + 0.18, hex(0x5a5c64)); djG.box(cx - 0.125, DY + 0.075, ZC + 0.15, cx - 0.095, DY + 0.083, ZC + 0.18, hex(0x5a5c64));
      djG.ball([cx - 0.12, DY + 0.084, ZC + 0.135], 0.006, hex(0xff4040), 2, 5, 3);
    }
    { // CDJ (toca-CD com o prato grande, tela de forma de onda, play/cue)
      const cx = 0.8;
      djG.box(cx - 0.23, DY, ZC - 0.21, cx + 0.23, DY + 0.08, ZC + 0.21, hex(0x1c1c22), { top: hex(0x26262e) });
      djG.box(cx - 0.18, DY + 0.08, ZC - 0.2, cx + 0.18, DY + 0.083, ZC - 0.11, hex(0x081024), { m: 2 });
      for (let k = 0; k < 40; k++) { const x = cx - 0.17 + k * 0.0085, h = 0.006 + Math.abs(Math.sin(k * 1.7) * Math.cos(k * 0.6)) * 0.024; djG.box(x, DY + 0.084, ZC - 0.155 - h / 2, x + 0.005, DY + 0.0845, ZC - 0.155 + h / 2, k < 14 ? hex(0xff8a1f) : hex(0x3fd0ff), { m: 2 }); }
      djG.box(cx - 0.004, DY + 0.0845, ZC - 0.198, cx + 0.004, DY + 0.0848, ZC - 0.112, hex(0xff3030), { m: 2 });
      djG.tube([cx - 0.02, DY + 0.08, ZC + 0.03], [cx - 0.02, DY + 0.088, ZC + 0.03], 0.142, 0.142, 28, silver, 1, { cap: false });
      djG.box(cx - 0.215, DY + 0.08, ZC + 0.13, cx - 0.17, DY + 0.09, ZC + 0.175, hex(0x30c060), { m: 2 }); djG.box(cx - 0.215, DY + 0.08, ZC + 0.075, cx - 0.17, DY + 0.09, ZC + 0.12, hex(0xff9a2a), { m: 2 });
      djG.box(cx + 0.185, DY + 0.08, ZC - 0.05, cx + 0.205, DY + 0.082, ZC + 0.17, blkM);
      for (let k = 0; k < 4; k++) djG.box(cx - 0.2 + k * 0.03, DY + 0.08, ZC - 0.095, cx - 0.178 + k * 0.03, DY + 0.087, ZC - 0.075, [hex(0x3fd0ff), hex(0x3fd0ff), hex(0xffd23f), hex(0xff4fa3)][k], { m: 2 });
      djG.box(cx - 0.12, DY + 0.035, ZC + 0.209, cx + 0.12, DY + 0.045, ZC + 0.212, hex(0x050508)); // gaveta do CD
    }
    { // controladora/mixer: 2 canais (EQ alto/médio/grave, filtro, fader), VU no meio, pads coloridos nas laterais, crossfader
      djG.box(-0.33, DY, ZC - 0.23, 0.33, DY + 0.06, ZC + 0.25, hex(0x141418), { top: hex(0x1e1e24) });
      djG.box(-0.09, DY + 0.06, ZC - 0.215, 0.09, DY + 0.063, ZC - 0.165, hex(0x0a2a10), { m: 2 });
      for (let k = 0; k < 3; k++) djG.box(-0.075 + k * 0.055, DY + 0.0635, ZC - 0.2, -0.04 + k * 0.055, DY + 0.064, ZC - 0.18, hex(0x7dff9a), { m: 2 });
      knob(0, ZC - 0.135, 0.022, hex(0xffffff));
      for (const sx of [-1, 1]) {
        const x = sx * 0.115;
        [ZC - 0.15, ZC - 0.1, ZC - 0.05, ZC].forEach((z, i) => knob(x, z, 0.016));
        knob(x, ZC + 0.055, 0.02, sx < 0 ? hex(0xff4fa3) : hex(0x3fd0ff));
        djG.box(x - 0.018, DY + 0.06, ZC + 0.088, x + 0.018, DY + 0.07, ZC + 0.105, hex(0xff9a2a), { m: 2 });
        djG.box(x - 0.004, DY + 0.06, ZC + 0.115, x + 0.004, DY + 0.062, ZC + 0.205, blkM);
        for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 2; c2++) pad(sx * (0.24 + c2 * 0.045), ZC - 0.12 + r * 0.05, 0.036, [hex(0xff4fa3), hex(0x3fd0ff), hex(0xffd23f), hex(0x7dff9a)][(r + c2 + (sx > 0 ? 2 : 0)) % 4]);
        for (let k = 0; k < 10; k++) djG.box(sx * 0.03 - 0.008, DY + 0.06, ZC - 0.1 + k * 0.017, sx * 0.03 + 0.008, DY + 0.063, ZC - 0.1 + k * 0.017 + 0.011, k < 2 ? hex(0xff3030) : k < 4 ? hex(0xffd23f) : hex(0x30d060), { m: 2 });
      }
      djG.box(-0.1, DY + 0.06, ZC + 0.222, 0.1, DY + 0.062, ZC + 0.232, blkM);
    }
    // fone de ouvido em cima da mesa, caixote de vinil no chão e a carteira de CDs aberta
    djG.tube([1.18, DY + 0.03, ZC - 0.07], [1.18, DY + 0.03, ZC + 0.07], 0.045, 0.045, 10, blkM); djG.tube([1.28, DY + 0.03, ZC - 0.07], [1.28, DY + 0.03, ZC + 0.07], 0.045, 0.045, 10, blkM);
    djG.tube([1.18, DY + 0.075, ZC], [1.28, DY + 0.075, ZC], 0.012, 0.012, 6, hex(0x8c5cff));
    djG.box(-1.45, 0.4, 16.15, -1.0, 0.75, 16.55, hex(0x6a4a2a)); for (let k = 0; k < 14; k++) djG.box(-1.43 + k * 0.03, 0.42, 16.18, -1.41 + k * 0.03, 0.8 + (k % 3) * 0.01, 16.52, hex([0xd8282c, 0xffd23f, 0x2fae6a, 0x3fd0ff, 0xff4fa3, 0xf6f2e4, 0x1b1530][k % 7]));
    djG.box(-1.42, DY, ZC - 0.12, -1.12, DY + 0.012, ZC + 0.12, hex(0x2a2a32)); for (let k = 0; k < 4; k++) djG.tube([-1.35 + (k % 2) * 0.15, DY + 0.013, ZC - 0.05 + Math.floor(k / 2) * 0.11], [-1.35 + (k % 2) * 0.15, DY + 0.016, ZC - 0.05 + Math.floor(k / 2) * 0.11], 0.05, 0.05, 14, hex(0xd8dce4), 1);
    // partes que se mexem: disco de vinil (gira), prato do CDJ (gira), faders e crossfader
    const vinyl = new Mesh();
    vinyl.tube([0, 0, 0], [0, 0.004, 0], 0.152, 0.152, 28, hex(0x101014)); vinyl.tube([0, 0.004, 0], [0, 0.007, 0], 0.148, 0.148, 28, hex(0x0a0a0c), 1);
    for (const r of [0.13, 0.11, 0.09, 0.07]) vinyl.tube([0, 0.0072, 0], [0, 0.0074, 0], r, r, 28, hex(0x26262c), 0, { cap: false });
    vinyl.tube([0, 0.0072, 0], [0, 0.008, 0], 0.048, 0.048, 18, hex(0xff4fa3)); vinyl.box(-0.03, 0.0081, -0.004, 0.03, 0.0083, 0.004, hex(0xffd23f)); vinyl.tube([0, 0.008, 0], [0, 0.02, 0], 0.004, 0.004, 6, silver, 1);
    const jog = new Mesh(); jog.tube([0, 0, 0], [0, 0.012, 0], 0.128, 0.128, 28, hex(0x18181c)); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; jog.box(Math.cos(a) * 0.105 - 0.006, 0.012, Math.sin(a) * 0.105 - 0.006, Math.cos(a) * 0.105 + 0.006, 0.014, Math.sin(a) * 0.105 + 0.006, hex(0x3a3a44)); }
    jog.tube([0, 0.012, 0], [0, 0.016, 0], 0.045, 0.045, 18, hex(0x081024), 2); jog.box(-0.003, 0.0165, -0.04, 0.003, 0.017, 0, hex(0x3fd0ff), { m: 2 });
    const fader = new Mesh(); fader.box(-0.016, 0, -0.01, 0.016, 0.022, 0.01, hex(0x2a2a30)); fader.box(-0.016, 0.022, -0.002, 0.016, 0.024, 0.002, wht);
    const xfader = new Mesh(); xfader.box(-0.01, 0, -0.016, 0.01, 0.022, 0.016, hex(0x2a2a30)); xfader.box(-0.002, 0.022, -0.016, 0.002, 0.024, 0.016, wht);
    for (const sx of [-1, 1]) {
      const x = sx * 2.75;
      st.box(x - 0.38, 0.4, 15.1, x + 0.38, 2.3, 15.8, blk);
      for (const [y, r] of [[0.85, 0.26], [1.55, 0.26], [2.05, 0.1]]) { st.tube([x, y, 15.09], [x, y, 15.07], r, r, 14, hex(0x2a2832)); st.tube([x, y, 15.07], [x, y, 15.06], r * 0.35, r * 0.35, 10, hex(0x4a4652), 1); }
    }
    // neon da casa no fundo (embaixo do mezanino de trás) e coqueiros de neon dos lados
    dec(fl, [0, 2.3, D - 0.04], [-1, 0, 0], [0, 1, 0], 4.6, 0.86, T.fNeon, [1.6, 1.6, 1.6]);
    const neonPalm = (m, x, y, z, nx, s = 1) => {
      // tronco curvo verde-água e folhas cor-de-rosa (tubos acesos)
      let p = [x, y, z];
      for (let i = 0; i < 6; i++) { const q = [x + Math.sin(i * 0.25) * 0.12 * s, y + (i + 1) * 0.28 * s, z]; m.tube(p, q, 0.03, 0.03, 5, hex(0x5fe0c0), 2, { cap: false }); p = q; }
      for (let k = 0; k < 6; k++) { const tip = [p[0] + (k - 2.5) * 0.24 * s, p[1] + Math.sin(k * 1.1) * 0.12 - 0.15 * s, p[2] - 0.04], mid = [(p[0] + tip[0]) / 2, p[1] + 0.12 * s, p[2] - 0.04]; m.tube(p, mid, 0.025, 0.025, 4, pink, 2); m.tube(mid, tip, 0.025, 0.02, 4, pink, 2); }
      void nx;
    };
    neonPalm(thin, 4.6, 0.45, D - 0.08, 0, 1.0); neonPalm(thin, -4.6, 0.45, D - 0.08, 0, 1.0);
    // ---- bar do Kiko (embaixo do mezanino da direita) ----
    {
      const x0 = 6.1, x1 = 6.65, z0 = 8.5, z1 = 15.5;
      st.box(x0, 0, z0, x1, 1.08, z1, bamboo, { top: hex(0x6a4422) });
      for (let z = z0 + 0.1; z < z1; z += 0.16) st.tube([x0 - 0.01, 0, z], [x0 - 0.01, 1.0, z], 0.045, 0.045, 5, ((z * 7) | 0) % 2 ? bamboo : bambooD, 0, { cap: false });
      S(x0, z0, x1, z1);
      st.box(W - 0.45, 0, z0, W, 0.9, z1, woodD, { top: wood });
      for (let k = 0; k < 2; k++) st.box(W - 0.4, 1.4 + k * 0.5, z0, W, 1.44 + k * 0.5, z1, wood);
      const bc = [0x2fae6a, 0xff8a1f, 0xffd23f, 0x3fd0ff, 0xff4fa3, 0x8a5a2a, 0xe0302b, 0xf4f4f4];
      for (let k = 0; k < 2; k++) for (let i = 0; i < 31; i++) { const z = z0 + 0.15 + i * 0.22, y = 1.44 + k * 0.5, c = hex(bc[(i * 3 + k) % bc.length]); st.tube([W - 0.22, y, z], [W - 0.22, y + 0.22, z], 0.04, 0.04, 6, c, 3); st.tube([W - 0.22, y + 0.22, z], [W - 0.22, y + 0.3, z], 0.04, 0.014, 6, c, 3); }
      // coco com canudinho, copos e abacaxi no balcão
      for (const [z, k] of [[9.2, 0], [10.8, 1], [12.6, 2], [14.4, 0]]) {
        if (k === 0) { st.ball([6.38, 1.17, z], 0.09, hex(0x5a8a2a), 0, 7, 5); st.tube([6.38, 1.22, z], [6.32, 1.36, z + 0.03], 0.008, 0.008, 3, pink); }
        else if (k === 1) for (let j = 0; j < 3; j++) st.tube([6.35, 1.08, z + j * 0.12], [6.35, 1.22, z + j * 0.12], 0.035, 0.04, 7, [yel, pink, hex(0xff8a1f)][j], 3);
        else { st.ball([6.38, 1.2, z], 0.1, hex(0xf0b030), 0, 7, 5, { sy: 1.3 }); for (let j = 0; j < 5; j++) leafQ(st, [6.38, 1.3, z], [6.38 + Math.cos(j * 1.25) * 0.08, 1.48, z + Math.sin(j * 1.25) * 0.08], 0.03, leaf); }
      }
      dec(fl, [W - 0.04, 2.45, 12.0], [0, 0, 1], [0, 1, 0], 1.6, 0.8, T.fBar);
      for (const z of [9.5, 12.0, 14.5]) pendant(st, 6.4, 2.35, z, [pink, yel, cyan][(z | 0) % 3]);
    }
    // ---- mesa de salgadinhos e refri (embaixo do mezanino da esquerda) ----
    {
      const x0 = -W, x1 = -7.55, z0 = 9.0, z1 = 12.4;
      st.box(x0, 0, z0, x1, 0.82, z1, hex(0xff4fa3), { top: hex(0xfff0f6) });
      for (let z = z0; z < z1; z += 0.3) st.box(x1 - 0.005, 0.5, z, x1 + 0.005, 0.82, z + 0.15, hex(0xffffff));
      S(x0, z0, x1, z1);
      for (const [z, c] of [[9.35, 0xd88a3a], [10.0, 0xe8b840], [10.7, 0xc8702a], [11.4, 0xe8c860]]) {
        st.tube([-8.0, 0.82, z], [-8.0, 0.9, z], 0.14, 0.2, 10, hex(0xf4f4f4));
        for (let j = 0; j < 6; j++) st.ball([-8.0 + Math.cos(j * 1.05) * 0.09, 0.93, z + Math.sin(j * 1.05) * 0.09], 0.045, hex(c), 0, 5, 3);
      }
      for (let j = 0; j < 4; j++) { const z = 11.75 + (j % 2) * 0.16, x = -8.2 + ((j / 2) | 0) * 0.16, c = hex([0x3a1a10, 0x2fae6a, 0xff8a1f, 0x3a1a10][j]); st.tube([x, 0.82, z], [x, 1.1, z], 0.045, 0.045, 7, c, 3); st.tube([x, 1.1, z], [x, 1.2, z], 0.045, 0.018, 7, c, 3); }
      for (let j = 0; j < 4; j++) st.tube([-7.75, 0.82 + j * 0.03, 9.1], [-7.75, 0.85 + j * 0.03, 9.1], 0.04, 0.045, 7, hex(0xf4f4f4));
      dec(fl, [-W + 0.04, 1.4, 10.6], [0, 0, -1], [0, 1, 0], 2.0, 0.25, T.fSnack);
    }
    // ---- entrada: tochas tiki, plantas grandes, mesinhas altas e boas-vindas ----
    for (const sx of [-1, 1]) {
      const x = sx * 2.4, z = 1.0;
      st.tube([x, 0, z], [x, 1.55, z], 0.045, 0.04, 6, bamboo); st.tube([x, 1.5, z], [x, 1.72, z], 0.08, 0.11, 8, woodD);
      thin.ball([x, 1.85, z], 0.08, hex(0xff9a2a), 2, 7, 5, { sy: 1.7 }); thin.ball([x, 1.8, z], 0.05, hex(0xffe14d), 2, 6, 4, { sy: 1.4 });
      S(x - 0.12, z - 0.12, x + 0.12, z + 0.12);
    }
    const plant = (x, z, s = 1) => {
      st.tube([x, 0, z], [x, 0.55 * s, z], 0.22 * s, 0.3 * s, 10, hex(0xb8603a)); st.tube([x, 0.5 * s, z], [x, 0.56 * s, z], 0.31 * s, 0.31 * s, 10, hex(0x9a4a2a));
      for (let k = 0; k < 9; k++) { const a = k * 0.7, r = (0.5 + (k % 3) * 0.18) * s, h = (1.1 + (k % 4) * 0.25) * s; leafQ(st, [x, 0.55 * s, z], [x + Math.cos(a) * r, h, z + Math.sin(a) * r], 0.16 * s, k % 2 ? leaf : leafD); }
      S(x - 0.32 * s, z - 0.32 * s, x + 0.32 * s, z + 0.32 * s);
    };
    plant(-6.4, 0.8); plant(7.6, 0.8); plant(-3.9, 16.6, 0.9); plant(3.9, 16.6, 0.9); plant(7.6, 16.6, 1.1); plant(-7.6, 16.6, 1.1);
    const tables = [[-3.6, 3.4], [3.6, 3.4], [-5.8, 4.1], [5.8, 4.1]];
    for (const [x, z] of tables) { st.tube([x, 0, z], [x, 1.05, z], 0.035, 0.035, 6, C.metal, 1); st.tube([x, 0, z], [x, 0.03, z], 0.22, 0.22, 10, C.metal, 1); st.tube([x, 1.05, z], [x, 1.08, z], 0.32, 0.32, 14, bamboo); S(x - 0.34, z - 0.34, x + 0.34, z + 0.34); }
    dec(fl, [0, 2.65, 0.04], [1, 0, 0], [0, 1, 0], 2.2, 0.28, T.fWelcome);
    // ---- pranchas de surfe nas paredes (lá em cima, acima do mezanino) ----
    for (const sx of [-1, 1]) for (const [k, z] of [[0, 9.5], [1, 12.5], [2, 15.5]]) {
      const x = sx * (W - 0.1), c = [hex(0xff8a1f), cyan, pink][(k + (sx > 0 ? 1 : 0)) % 3];
      st.ball([x, 5.4, z], 0.5, c, 0, 10, 6, { sx: 0.06, sy: 2.4, sz: 0.55 });
      st.box(x - 0.035, 4.35, z - 0.04, x + 0.035, 6.45, z + 0.04, hex(0xffffff));
    }
    // ---- mezanino: mesinhas altas com banquinhos ----
    for (const [x, z] of [[-7.4, 9.6], [-7.4, 13.6], [7.4, 9.6], [7.4, 13.6], [-3.8, 19.0], [3.8, 19.0]]) {
      SU(x - 0.32, z - 0.32, x + 0.32, z + 0.32);
      st.tube([x, MY, z], [x, MY + 1.0, z], 0.03, 0.03, 6, C.metal, 1); st.tube([x, MY + 1.0, z], [x, MY + 1.03, z], 0.28, 0.28, 12, bamboo);
      for (const d of [-0.45, 0.45]) { st.tube([x + (Math.abs(x) > 6 ? 0 : d), MY, z + (Math.abs(x) > 6 ? d : 0)], [x + (Math.abs(x) > 6 ? 0 : d), MY + 0.66, z + (Math.abs(x) > 6 ? d : 0)], 0.025, 0.025, 4, C.metal, 1); st.tube([x + (Math.abs(x) > 6 ? 0 : d), MY + 0.66, z + (Math.abs(x) > 6 ? d : 0)], [x + (Math.abs(x) > 6 ? 0 : d), MY + 0.7, z + (Math.abs(x) > 6 ? d : 0)], 0.16, 0.16, 10, pink); }
    }
    // ---- teto: folhas de palmeira penduradas e o cordão de luzinhas em zigue-zague ----
    for (let k = 0; k < 18; k++) {
      const x = -MX + 0.5 + (k % 9) * 1.35, z = k < 9 ? 6.4 : 14.2, a = k * 1.7;
      for (let j = 0; j < 4; j++) { const b = a + j * 1.57; leafQ(thin, [x, H, z], [x + Math.cos(b) * 0.9, H - 0.75 - (j % 2) * 0.3, z + Math.sin(b) * 0.9], 0.22, j % 2 ? leaf : leafD); }
    }
    const bulbs = [];
    for (let k = 0; k < 8; k++) {
      const z = 4.4 + k * 1.75, a = [-MX, H - 0.5, z], b = [MX, H - 0.5, z + 0.9];
      for (let j = 0; j <= 16; j++) { const u = j / 16, p = V.lerp(a, b, u); p[1] -= Math.sin(u * Math.PI) * 0.6; if (j) thin.tube(V.lerp(a, b, (j - 1) / 16).map((v, i) => (i === 1 ? H - 0.5 - Math.sin(((j - 1) / 16) * Math.PI) * 0.6 : v)), p, 0.006, 0.006, 3, blk, 0, { cap: false }); thin.ball(p, 0.04, [pink, yel, cyan, hex(0x7dff9a), purple][(j + k) % 5], 2, 5, 3); bulbs.push(p); }
    }
    const up = (m, o) => Rn.upload(m, o);
    const tileUp = up(tileG, { outline: false });
    // moving heads no teto (cabeça preta + feixe de luz) e lasers saindo da cabine do DJ
    const headG = up((() => { const m = new Mesh(); m.box(-0.14, -0.1, -0.14, 0.14, 0.12, 0.14, blk); m.tube([0, -0.1, 0], [0, -0.16, 0], 0.1, 0.1, 8, hex(0xffffff), 2); return m; })());
    const beamG = [pink, cyan, purple, yel, hex(0x5fe08a), hex(0xffffff)].map((c) => up((() => { const m = new Mesh(); m.tube([0, 0, 0], [0, -1, 0], 0.04, 0.38, 10, c, 6, { cap: false }); return m; })(), { outline: false }));
    const laserG = [hex(0x5fe08a), pink, cyan].map((c) => up((() => { const m = new Mesh(); m.tube([0, 0, 0], [0, 0, 1], 0.012, 0.012, 4, c, 2); return m; })(), { outline: false }));
    const heads = [], beams = [], lasers = [];
    for (let k = 0; k < 6; k++) { const x = -3.6 + k * 1.44, z = k % 2 ? 8.2 : 11.6; heads.push({ g: headG, mo: M.T(x, H - 0.25, z), x, z }); beams.push({ g: beamG[k], mo: M.I(), x, z, k }); }
    // mais moving heads (fileira da frente e de trás da pista)
    for (let k = 0; k < 6; k++) { const x = -4.2 + k * 1.68, z = k % 2 ? 5.6 : 14.2; heads.push({ g: headG, mo: M.T(x, H - 0.25, z), x, z }); beams.push({ g: beamG[(k + 3) % 6], mo: M.I(), x, z, k: k + 6 }); }
    // lasers: leque da cabine (o = de onde sai), dos lados das caixas e dos cantos do teto
    for (let k = 0; k < 6; k++) lasers.push({ g: laserG[k % 3], mo: M.I(), k, hidden: true, o: [0, 2.25, 15.3], yb: Math.PI, sp: 0.13 });
    for (let k = 0; k < 8; k++) { const sx = k < 4 ? -1 : 1; lasers.push({ g: laserG[(k + 1) % 3], mo: M.I(), k, hidden: true, o: [sx * 2.75, 2.45, 15.05], yb: Math.PI + sx * 0.25, sp: 0.1 }); }
    for (let k = 0; k < 8; k++) { const sx = k % 2 ? 1 : -1, zz = k < 4 ? 4.6 : 15.4; lasers.push({ g: laserG[k % 3], mo: M.I(), k, hidden: true, o: [sx * 5.4, H - 0.6, zz], yb: zz < 10 ? (sx > 0 ? -0.35 : 0.35) : Math.PI + (sx > 0 ? 0.35 : -0.35), sp: 0.16, pd: 0.35 }); }
    // telão de LED atrás da cabine (cada placa é um objeto pra fazer desenho, onda e clarão no drop)
    const ledT = up((() => { const m = new Mesh(); m.box(-0.2, -0.2, -0.02, 0.2, 0.2, 0.02, hex(0xffffff), { m: 2 }); return m; })(), { outline: false });
    const led = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) led.push({ g: ledT, mo: M.T(-2.73 + i * 0.42, 0.72 + j * 0.42, 17.36), tint: [0.2, 0.1, 0.4], i, j });
    st.box(-3.0, 0.4, 17.38, 3.0, 3.12, 17.42, hex(0x0a0a10));
    // fumaça baixa (feixe translúcido achatado) e neon nas bordas do mezanino
    const fogM = new Mesh();
    for (let k = 0; k < 16; k++) { const x = -4.6 + (k % 6) * 1.85 + (k % 2) * 0.4, z = 5.8 + Math.floor(k / 6) * 3.6 + (k % 3) * 0.5; fogM.ball([x, 0.18, z], 1.25, hex(0xb8a8ff), 6, 10, 6, { sy: 0.22 }); }
    for (let k = 0; k < 5; k++) fogM.ball([-2.4 + k * 1.2, 0.55, 15.0], 0.9, hex(0xd8c8ff), 6, 10, 6, { sy: 0.4 });
    const fog = { g: up(fogM, { outline: false }), mo: M.I(), tint: [1, 1, 1] };
    const neonM = new Mesh();
    for (const [a, b, c] of [[[-MX, MY - 0.28, MZ0], [-MX, MY - 0.28, MZB], cyan], [[-MX, MY - 0.28, MZB], [MX, MY - 0.28, MZB], pink], [[MX, MY - 0.28, MZB], [MX, MY - 0.28, MZ0], cyan], [[-3.2, 0.42, 14.98], [3.2, 0.42, 14.98], cyan]]) neonM.tube(a, b, 0.03, 0.03, 6, c, 2, { cap: false });
    for (const [x, z] of [[-MX, MZ0], [-MX, 10.5], [-MX, 14.0], [MX, MZ0], [MX, 10.5], [MX, 14.0]]) neonM.tube([x, 0.05, z], [x, MY - 0.3, z], 0.135, 0.135, 7, purple, 2, { cap: false });
    const neon = { g: up(neonM, { outline: false }), mo: M.I(), tint: [1, 1, 1] };
    const floor = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) floor.push({ g: tileUp, mo: M.T(PX0 + (i + 0.5) * TS, 0, PZ0 + (j + 0.5) * TS), tint: [1, 1, 1], i, j });
    // luzes: 0-5 pista (piscam no ritmo), 6-7 palco, 8-10 bar, 11 salgadinho, 12-14 entrada e tochas, 15-18 mezanino, 19 neon do fundo
    const lights = [[-3, 5.6, 7.5], [0, 5.6, 7.5], [3, 5.6, 7.5], [-3, 5.6, 12], [0, 5.6, 12], [3, 5.6, 12], [-1.5, 3.2, 16.2], [1.5, 3.2, 16.2], [6.6, 2.3, 9.6], [6.6, 2.3, 12.2], [6.6, 2.3, 14.6], [-7.6, 2.3, 10.6], [0, 2.4, 1.6], [-2.4, 2.0, 1.0], [2.4, 2.0, 1.0], [-7.2, 5.4, 11], [7.2, 5.4, 11], [-3, 5.4, 18.8], [3, 5.4, 18.8], [0, 2.4, 19.6], [0, 1.9, 16.9], [-2.75, 2.6, 14.8], [2.75, 2.6, 14.8], [0, 1.2, 10.0]];
    const P2 = (x, z) => ({ x, z });
    const spots = [
      { id: "door", x: 0, z: 0.55, r: 0.62, act: "door", label: "Sair da festa" },
      { id: "snack", x: -7.05, z: 10.4, r: 0.6, act: "snack", label: "Pegar um salgadinho", face: [-8.2, 10.4] },
      { id: "bar", x: 5.6, z: 12.0, r: 0.6, act: "drink", label: "Pedir um refri no Kiko", face: [6.6, 12.0] },
      { id: "dj", x: 0, z: 14.55, r: 0.55, act: "talk", who: "lucas", label: "Falar com o DJ Luskinha", face: [0, 16.4] },
    ];
    void P2;
    return {
      id: "festa", name: "ALOHA CLUB", W, D, H, MY, base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }],
      dyn: { floor, heads, beams, lasers, led, fog, neon, djG: { g: up(djG), mo: M.I() },
        djVinyl: { g: up(vinyl), mo: M.T(-0.83, 1.41, 15.66) }, djJog: { g: up(jog), mo: M.T(0.78, 1.408, 15.7) },
        djFad: [-1, 1].map((sx) => ({ g: up(fader), mo: M.T(sx * 0.115, 1.38, 15.67 + 0.16) })), djX: { g: up(xfader), mo: M.T(0, 1.38, 15.67 + 0.227) } }, decks: [], solids, solidsUp, spots, lights, tables, ball: [0, 10.0], floorRect: [PX0, PZ0, NX, NZ, TS], MX, MZ0, MZB, stairs: [-W, -W + 1.15, 1.2, MZ0],
      npcs: [],
      spawn: [0, 1.5, 0],
      scene: { sun: V.norm([0.18, 0.95, 0.22]), top: hex(0x0c0820), mid: hex(0x0c0820), hz: hex(0x0c0820), fog: hex(0x120a2a), fogd: 0.022, shade: hex(0x2a1a5a), ink: hex(0x05030c), ink_w: 1.5, amb: [0.46, 0.38, 0.7], night: 0.9, wet: 0, winc: [9, 9, 9], uv: 0.85 },
    };
  }
  // ---------- noite da chuva de meteoros na pista ----------
  // a pista de skate à noite, sem paredes: chão de cimento, rampa grande no fundo, funbox, corrimão, grama em volta,
  // postes fracos, a cidade acesa lá longe e um céu cheio de estrelas. Os panos de cada grupinho ficam no chão.
  // ---------- garagem do Betão: onde a Raízes ensaia (à tarde, portão aberto pra rua) ----------
  // a banda fica de frente pro portão: Diogo (guitarra), Betão (voz e violão), Gabi (vocais), K.F. (baixo) e o Cabeça na bateria
  // vozes na frente, cordas atrás e meio de lado (o K.F. perto do bumbo), bateria no fundo em cima do tablado
  const STAGE = { gabi: [0.75, 3.7], betao: [-0.75, 3.7], diogo: [1.85, 4.75], kf: [-1.65, 4.95], cabeca: [0, 6.32] };
  // bateria (f = pra frente do batera, h = altura acima do tablado, s = lado direito dele, que é +x)
  const KIT = { X: 0, Z: 6.32, Y: 0.2, pads: {
    kick: { f: 0.82, h: 0.27, s: 0, r: 0.27, d: 0.36 }, sn: { f: 0.48, h: 0.72, s: -0.2, r: 0.16, d: 0.13 }, hh: { f: 0.52, h: 0.94, s: 0.52, r: 0.17 },
    t1: { f: 0.76, h: 0.9, s: -0.15, r: 0.12, d: 0.18 }, t2: { f: 0.76, h: 0.9, s: 0.16, r: 0.13, d: 0.19 }, ft: { f: 0.5, h: 0.62, s: -0.64, r: 0.19, d: 0.36 },
    cr: { f: 0.84, h: 1.32, s: -0.52, r: 0.23 }, rd: { f: 0.72, h: 1.12, s: 0.82, r: 0.26 } } };
  let ROOM_CAR = null;
  // cartaz em pixel art da Raízes (Betão, Diogo e Gabi no palco) — imagem pequena, ampliada sem suavizar
  const POSTER_PX = "data:image/png;base64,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";
  function buildGaragem(Rn, tex) {
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh();
    const W = 3.6, D = 7.2, H = 2.9, solids = [];
    const S = (x0, z0, x1, z1) => solids.push([x0, z0, x1, z1]);
    const concA = hex(0x9a968c), concB = hex(0xa39f95), wallLo = hex(0x7a8a7a), wallHi = hex(0xe2d8bc), metal = hex(0xb8bcc4), dark = hex(0x24222a), wood = hex(0x8a5a32), woodD = hex(0x5a3a22);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = -W + i * 0.6, z = j * 0.6; fl.quad([x, 0, z], [x, 0, z + 0.6], [x + 0.6, 0, z + 0.6], [x + 0.6, 0, z], (i + j) % 2 ? concA : concB); }
    fl.quad([1.6, 0.004, 1.0], [1.6, 0.004, 1.9], [2.7, 0.004, 1.9], [2.7, 0.004, 1.0], hex(0x6a665e));
    for (const sx of [-1, 1]) { st.box(sx < 0 ? -W - 0.12 : W, 0, 0, sx < 0 ? -W : W + 0.12, 1.1, D, wallLo); st.box(sx < 0 ? -W - 0.12 : W, 1.1, 0, sx < 0 ? -W : W + 0.12, H, D, wallHi); }
    st.box(-W, 0, D, W, 1.1, D + 0.12, wallLo); st.box(-W, 1.1, D, W, H, D + 0.12, wallHi);
    // portão de enrolar lá em cima, colunas e a rua (fim de tarde)
    st.box(-W - 0.12, 2.45, -0.15, W + 0.12, H, 0.05, wallHi); st.tube([-W, 2.62, 0.12], [W, 2.62, 0.12], 0.17, 0.17, 10, metal, 1);
    for (const sx of [-1, 1]) st.box(sx * W - 0.12, 0, -0.15, sx * W + 0.12, 2.45, 0.05, wallLo);
    fl.quad([-W - 6, -0.005, -6], [-W - 6, -0.005, 0], [W + 6, -0.005, 0], [W + 6, -0.005, -6], hex(0xb4ac9c));
    fl.quad([-W - 30, -0.01, -14], [-W - 30, -0.01, -6], [W + 30, -0.01, -6], [W + 30, -0.01, -14], hex(0x6a6672));
    for (let k = 0; k < 7; k++) { const x = -14 + k * 4.6, h2 = 2.8 + ((k * 37) % 5) * 0.6, c = [0xf0b48a, 0xc8d8a0, 0xf4d58a, 0xb8c8e8, 0xe8a0a8, 0xf0e0c0, 0xa8d8c8][k]; st.box(x, 0, -19, x + 3.8, h2, -15, hex(c), { top: hex(0x8a5a4a) }); thin.box(x + 0.6, 1.0, -15.02, x + 1.4, 1.8, -15.0, hex(0xfff0c0), { m: 2 }); thin.box(x + 2.2, 1.0, -15.02, x + 3.0, 1.8, -15.0, hex(0xfff0c0), { m: 2 }); }
    fl.quad([-60, 0, -40], [60, 0, -40], [60, 30, -40], [-60, 30, -40], hex(0xffb070), 2);
    fl.quad([-60, -1, -39.9], [60, -1, -39.9], [60, 6, -39.9], [-60, 6, -39.9], hex(0xffd29a), 2);
    // tapete listrado, sofá velho, geladeirinha, bancada de ferramentas
    for (let k = 0; k < 6; k++) fl.quad([-2.1 + k * 0.7, 0.006, 2.7], [-2.1 + k * 0.7, 0.006, 6.0], [-1.4 + k * 0.7, 0.006, 6.0], [-1.4 + k * 0.7, 0.006, 2.7], hex([0xc83a2a, 0xe8b830, 0x2f9a4a][k % 3]));
    st.box(-W + 0.05, 0, 1.0, -W + 0.85, 0.42, 2.9, hex(0x8a4a2a)); st.box(-W + 0.05, 0.42, 1.0, -W + 0.3, 0.95, 2.9, hex(0x7a3e22));
    for (const z of [1.0, 2.75]) st.box(-W + 0.05, 0.42, z, -W + 0.85, 0.62, z + 0.15, hex(0x6a3418));
    st.box(-W + 0.35, 0.42, 1.2, -W + 0.8, 0.5, 2.7, hex(0xb86a3a)); S(-W, 1.0, -W + 0.9, 2.9);
    st.box(W - 0.6, 0, 0.5, W - 0.05, 0.9, 1.1, hex(0xf2f2ee)); st.box(W - 0.62, 0.55, 0.52, W - 0.6, 0.6, 0.7, metal); thin.box(W - 0.61, 0.25, 0.75, W - 0.6, 0.4, 0.95, hex(0xff4fa3)); S(W - 0.6, 0.5, W, 1.1);
    st.box(W - 0.55, 0, 2.2, W - 0.05, 0.85, 3.9, woodD, { top: wood }); st.box(W - 0.45, 0.85, 2.4, W - 0.25, 0.97, 2.9, hex(0xc8282c)); st.box(W - 0.5, 0.85, 3.1, W - 0.2, 0.92, 3.6, metal); S(W - 0.55, 2.2, W, 3.9);
    // equipamento da banda (fica de pé também quando a garagem "vira" palco): tablado, bateria, amplificadores e pedestais
    const gear = new Mesh(), chrome = hex(0xd8dce4), brass = hex(0xe8c050), shell = hex(0xc8282c);
    { // tablado com carpete
      gear.box(-1.2, 0, 5.12, 1.2, KIT.Y, 7.1, woodD, { top: hex(0x6a1e24) }); gear.box(-1.22, KIT.Y - 0.03, 5.1, 1.22, KIT.Y + 0.005, 5.14, wood);
      S(-1.2, 5.12, 1.2, 7.1);
    }
    const kw = (f, h, s2) => [KIT.X + s2, KIT.Y + h, KIT.Z - f];
    const tripod = (c, y0, r = 0.2) => { for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; gear.tube([c[0], y0, c[2]], [c[0] + Math.cos(a) * r, KIT.Y, c[2] + Math.sin(a) * r], 0.009, 0.009, 4, chrome, 1); } };
    const drum = (p, leg) => {
      const c = kw(p.f, p.h, p.s), b2 = [c[0], c[1] - p.d, c[2]];
      gear.tube(b2, [c[0], c[1] - 0.004, c[2]], p.r, p.r, 18, shell, 1);
      gear.tube([c[0], c[1] - 0.006, c[2]], [c[0], c[1], c[2]], p.r - 0.004, p.r - 0.004, 18, hex(0xf6f2e4), 0);
      for (const y of [c[1] - 0.014, b2[1] + 0.014]) gear.tube([c[0], y - 0.013, c[2]], [c[0], y + 0.013, c[2]], p.r + 0.012, p.r + 0.012, 18, chrome, 1, { cap: false });
      const n = p.r > 0.15 ? 8 : 6;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + 0.2, x = c[0] + Math.cos(a) * (p.r + 0.01), z = c[2] + Math.sin(a) * (p.r + 0.01); gear.box(x - 0.009, b2[1] + p.d * 0.3, z - 0.009, x + 0.009, b2[1] + p.d * 0.7, z + 0.009, chrome); }
      if (leg === "tri") tripod([c[0], b2[1] - 0.02, c[2]], b2[1] - 0.02), gear.tube([c[0], b2[1], c[2]], [c[0], b2[1] - 0.12, c[2]], 0.012, 0.012, 5, chrome, 1);
      if (leg === "legs") for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.6, x = c[0] + Math.cos(a) * (p.r + 0.03), z = c[2] + Math.sin(a) * (p.r + 0.03); gear.tube([x, c[1] - 0.06, z], [x + Math.cos(a) * 0.06, KIT.Y, z + Math.sin(a) * 0.06], 0.01, 0.01, 4, chrome, 1); }
      if (leg === "mount") { const k2 = kw(KIT.pads.kick.f - 0.04, KIT.pads.kick.h + KIT.pads.kick.r - 0.02, p.s * 0.4); gear.tube(k2, [c[0], b2[1] + 0.02, c[2]], 0.012, 0.012, 5, chrome, 1); }
      return c;
    };
    const cym = (p, stand) => {
      const c = kw(p.f, p.h, p.s);
      gear.tube([c[0], c[1] - 0.008, c[2]], [c[0], c[1] + 0.006, c[2]], p.r, 0.045, 20, brass, 1, { capCol: hex(0xc89a30) });
      gear.ball([c[0], c[1] + 0.006, c[2]], 0.045, brass, 1, 10, 4, { sy: 0.45, cut: 0.5 });
      if (stand) { gear.tube([c[0], KIT.Y + 0.02, c[2]], [c[0], c[1] - 0.01, c[2]], 0.011, 0.011, 5, chrome, 1); gear.tube([c[0], c[1] + 0.006, c[2]], [c[0], c[1] + 0.04, c[2]], 0.006, 0.006, 4, chrome, 1); tripod([c[0], KIT.Y + 0.28, c[2]], KIT.Y + 0.28, 0.24); }
      return c;
    };
    { const P = KIT.pads, k = P.kick, kb = kw(k.f - k.d / 2, k.h, 0), kf = kw(k.f + k.d / 2, k.h, 0);
      // bumbo deitado: casco, pele da frente com o desenho da banda, aros, tensores, esporas e pedal
      gear.tube(kb, kf, k.r, k.r, 20, shell, 1);
      for (const p2 of [kb, kf]) gear.tube([p2[0], p2[1], p2[2] + 0.016], [p2[0], p2[1], p2[2] - 0.016], k.r + 0.014, k.r + 0.014, 20, chrome, 1, { cap: false });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * (k.r + 0.012), y = Math.sin(a) * (k.r + 0.012); gear.box(x - 0.009, k.h + KIT.Y + y - 0.009, kf[2] + 0.04, x + 0.009, k.h + KIT.Y + y + 0.009, kb[2] - 0.04, chrome); }
      gear.tube([0, kf[1], kf[2] + 0.002], [0, kf[1], kf[2] - 0.003], k.r - 0.004, k.r - 0.004, 20, hex(0xf6f2e4));
      dec(gear, [0, kf[1], kf[2] - 0.006], [-1, 0, 0], [0, 1, 0], k.r * 1.36, k.r * 1.36, T.gKick);
      for (const sx of [-1, 1]) gear.tube([sx * 0.2, kf[1] - 0.1, kf[2] + 0.06], [sx * 0.34, KIT.Y, kf[2] - 0.08], 0.01, 0.008, 4, chrome, 1);
      gear.box(-0.05, KIT.Y, kb[2] + 0.05, 0.05, KIT.Y + 0.03, kb[2] + 0.3, dark); gear.tube([0, KIT.Y + 0.03, kb[2] + 0.04], [0, k.h + KIT.Y, kb[2] + 0.02], 0.007, 0.007, 4, chrome, 1); gear.ball([0, k.h + KIT.Y, kb[2] + 0.02], 0.03, hex(0xf6f2e4), 0, 6, 4);
      drum(P.sn, "tri"); { const c = kw(P.sn.f, P.sn.h, P.sn.s); gear.box(c[0] - P.sn.r - 0.03, c[1] - 0.09, c[2] - 0.02, c[0] - P.sn.r - 0.005, c[1] - 0.04, c[2] + 0.02, chrome); }
      drum(P.t1, "mount"); drum(P.t2, "mount"); drum(P.ft, "legs");
      cym(P.cr, 1); cym(P.rd, 1);
      // chimbal: dois pratos, haste, pedal e tripé
      { const c = kw(P.hh.f, P.hh.h, P.hh.s); cym(P.hh, 0); gear.tube([c[0], c[1] - 0.035, c[2]], [c[0], c[1] - 0.022, c[2]], 0.045, P.hh.r, 20, brass, 1);
        gear.tube([c[0], KIT.Y + 0.02, c[2]], [c[0], c[1] + 0.06, c[2]], 0.01, 0.01, 5, chrome, 1); tripod([c[0], KIT.Y + 0.3, c[2]], KIT.Y + 0.3, 0.22); gear.box(c[0] - 0.05, KIT.Y, c[2] + 0.06, c[0] + 0.05, KIT.Y + 0.03, c[2] + 0.3, dark); }
      // banquinho
      { const c = kw(-0.1, 0, 0); gear.tube([c[0], KIT.Y, c[2]], [c[0], KIT.Y + 0.48, c[2]], 0.025, 0.025, 6, chrome, 1); tripod([c[0], KIT.Y + 0.25, c[2]], KIT.Y + 0.25, 0.22); gear.tube([c[0], KIT.Y + 0.48, c[2]], [c[0], KIT.Y + 0.55, c[2]], 0.18, 0.18, 14, dark); }
    }
    // amplificadores: o de baixo (grandão) atrás do K.F., o de guitarra atrás do Diogo, o pequeno do violão
    const amp = (x, z, w, h, d, c) => { gear.box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, dark); gear.quad([x - w / 2 + 0.04, 0.05, z - d / 2 - 0.005], [x + w / 2 - 0.04, 0.05, z - d / 2 - 0.005], [x + w / 2 - 0.04, h - 0.14, z - d / 2 - 0.005], [x - w / 2 + 0.04, h - 0.14, z - d / 2 - 0.005], hex(0x4a4650)); for (let k = 0; k < 4; k++) gear.ball([x - w / 2 + 0.1 + k * 0.08, h - 0.07, z - d / 2 - 0.01], 0.018, hex(c), 1, 5, 3); S(x - w / 2, z - d / 2, x + w / 2, z + d / 2); };
    amp(-2.5, 5.55, 0.7, 0.92, 0.45, 0xd8dce4); amp(2.45, 5.5, 0.62, 0.62, 0.34, 0xe8c860); amp(-1.6, 6.5, 0.5, 0.5, 0.3, 0xe8c860);
    // pedestais de microfone (Betão e Gabi), na frente
    for (const [w2, hm] of [["betao", 1.66], ["gabi", 1.41]]) {
      const [x, z] = STAGE[w2], z0 = z - 0.55, mz = z - 0.3;
      gear.tube([x, 0, z0], [x, 0.03, z0], 0.14, 0.14, 8, dark); gear.tube([x, 0, z0], [x, hm - 0.12, z0], 0.014, 0.014, 4, metal);
      gear.tube([x, hm - 0.12, z0], [x, hm, mz], 0.012, 0.012, 4, metal); gear.tube([x, hm, mz - 0.02], [x, hm - 0.03, mz + 0.06], 0.022, 0.026, 6, dark); gear.ball([x, hm + 0.012, mz + 0.07], 0.034, hex(0x9aa0aa), 1, 6, 4);
      S(x - 0.15, z0 - 0.15, x + 0.15, z0 + 0.15);
    }
    // varal de lâmpadas e a lâmpada pendurada
    // varal de lâmpadas (pisca no ritmo: fica no dyn) — fio
    for (const [ax, az, bx, bz] of [[-W + 0.2, D - 0.25, W - 0.2, D - 0.25], [-W + 0.15, 1.0, -W + 0.15, D - 0.3], [W - 0.15, 1.0, W - 0.15, D - 0.3]]) for (let k = 0; k < 12; k++) { const t0 = k / 12, t1 = (k + 1) / 12; st.tube([ax + (bx - ax) * t0, 2.62 - Math.sin(t0 * Math.PI) * 0.2, az + (bz - az) * t0], [ax + (bx - ax) * t1, 2.62 - Math.sin(t1 * Math.PI) * 0.2, az + (bz - az) * t1], 0.006, 0.006, 3, dark); }
    // prateleira com latas de tinta, caixas e um rádio velho (fundo à esquerda)
    st.box(-W + 0.02, 0, 5.9, -W + 0.45, 1.9, 7.1, woodD);
    for (const y of [0.5, 1.0, 1.5]) st.box(-W + 0.02, y, 5.9, -W + 0.47, y + 0.03, 7.1, wood);
    for (let k = 0; k < 4; k++) st.tube([-W + 0.24, 0.53, 6.05 + k * 0.26], [-W + 0.24, 0.72, 6.05 + k * 0.26], 0.08, 0.08, 8, hex([0xc8282c, 0x2f78c8, 0xf6f2e4, 0x2fae6a][k]), 1);
    for (let k = 0; k < 3; k++) st.box(-W + 0.08, 1.03, 6.0 + k * 0.36, -W + 0.42, 1.28 + (k % 2) * 0.1, 6.3 + k * 0.36, hex([0xc8a070, 0xb88a58, 0xd8b080][k]));
    st.box(-W + 0.1, 1.53, 6.2, -W + 0.4, 1.73, 6.7, hex(0x3a3a44)); st.tube([-W + 0.405, 1.63, 6.3], [-W + 0.41, 1.63, 6.3], 0.06, 0.06, 10, dark); st.tube([-W + 0.405, 1.63, 6.6], [-W + 0.41, 1.63, 6.6], 0.06, 0.06, 10, dark);
    S(-W, 5.9, -W + 0.47, 7.1);
    // bicicleta pendurada e o skate na parede da direita
    { const x = W - 0.12, y = 1.75, z = 6.1; for (const dz of [-0.42, 0.42]) st.tube([x, y, z + dz], [x - 0.04, y, z + dz], 0.32, 0.32, 16, dark, 0, { cap: false }); st.tube([x - 0.05, y, z - 0.42], [x - 0.05, y + 0.25, z], 0.018, 0.018, 4, hex(0xd8282c)); st.tube([x - 0.05, y + 0.25, z], [x - 0.05, y, z + 0.42], 0.018, 0.018, 4, hex(0xd8282c)); st.tube([x - 0.05, y, z - 0.42], [x - 0.05, y, z + 0.1], 0.018, 0.018, 4, hex(0xd8282c)); st.tube([x - 0.05, y + 0.25, z + 0.05], [x - 0.05, y + 0.36, z + 0.2], 0.014, 0.014, 4, metal); }
    { const x = W - 0.06, z = 4.0; st.box(x - 0.03, 1.1, z - 0.4, x, 1.12, z + 0.4, hex(0xff4fa3)); st.box(x - 0.025, 1.12, z - 0.42, x, 1.32, z + 0.42, hex(0x1b1530)); for (const dz of [-0.28, 0.28]) st.tube([x - 0.08, 1.1, z + dz - 0.06], [x - 0.08, 1.1, z + dz + 0.06], 0.035, 0.035, 8, hex(0xffd23f)); }
    // prancha de surfe encostada, plantas na porta, engradado de refri, TV velha na bancada
    st.ball([-W + 0.25, 1.05, 3.55], 0.95, hex(0x3fd0ff), 0, 12, 6, { sx: 0.06, sz: 0.24 }); st.ball([-W + 0.255, 1.05, 3.55], 0.7, hex(0xffd23f), 0, 12, 6, { sx: 0.065, sz: 0.06 }); S(-W, 3.3, -W + 0.4, 3.8);
    for (const [x, z, c] of [[-W + 0.45, 0.35, 0x2f9a4a], [W - 0.45, 0.35, 0x3aa858]]) { st.tube([x, 0, z], [x, 0.34, z], 0.17, 0.2, 10, hex(0xb85a3a)); for (let k = 0; k < 7; k++) { const a = k * 0.9; st.ball([x + Math.cos(a) * 0.12, 0.5 + (k % 3) * 0.1, z + Math.sin(a) * 0.12], 0.14, hex(c), 0, 6, 4, { sy: 1.6 }); } S(x - 0.22, z - 0.22, x + 0.22, z + 0.22); }
    st.box(W - 0.95, 0, 1.3, W - 0.6, 0.3, 1.75, hex(0xd8282c)); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) st.tube([W - 0.9 + i * 0.12, 0.3, 1.38 + j * 0.13], [W - 0.9 + i * 0.12, 0.5, 1.38 + j * 0.13], 0.03, 0.022, 6, hex(0x3a1a10), 3); S(W - 0.95, 1.3, W - 0.6, 1.75);
    st.box(W - 0.5, 0.97, 3.2, W - 0.1, 1.3, 3.7, hex(0x5a5a62)); fl.quad([W - 0.505, 1.0, 3.25], [W - 0.505, 1.0, 3.65], [W - 0.505, 1.27, 3.65], [W - 0.505, 1.27, 3.25], hex(0x3a8a9a), 2);
    // o Fusca do Betão estacionado lá fora
    { const car = ART.carMesh(new Mesh(), "bubble", 0x3a8fd8, { chrome: true }); fl.tf = null; st.tf = M.mul(M.T(-0.4, 0, -3.4), M.RY(Math.PI / 2)); const tmp = car; st.tf = null; ROOM_CAR = tmp; }
    st.tube([0, H, 3.3], [0, 2.35, 3.3], 0.008, 0.008, 3, dark); thin.ball([0, 2.3, 3.3], 0.07, hex(0xfff0c0), 2, 7, 5);
    // faixa, cartazes e setlist
    dec(fl, [0, 2.05, D - 0.02], [-1, 0, 0], [0, 1, 0], 3.4, 0.53, T.gBanner, [1.1, 1.1, 1.1]);
    dec(fl, [-W + 0.02, 1.55, 4.2], [0, 0, -1], [0, 1, 0], 0.62, 0.87, T.gShow, [1.05, 1.05, 1.05]);
    dec(fl, [W - 0.02, 1.6, 5.0], [0, 0, 1], [0, 1, 0], 0.62, 0.87, T.gSkate, [1.05, 1.05, 1.05]);
    dec(fl, [1.75, 1.45, D - 0.02], [-1, 0, 0], [0, 1, 0], 0.4, 0.56, T.gSet, [1.05, 1.05, 1.05]);
    const up = (m, o) => Rn.upload(m, o);
    // cartaz da Raízes na parede da esquerda, em cima do sofá (moldura preta + a arte em pixel)
    const PW = 0.92, PH = PW * 176 / 200, PZ = 1.95, PY = 1.66;
    st.box(-W + 0.005, PY - PH / 2 - 0.03, PZ - PW / 2 - 0.03, -W + 0.018, PY + PH / 2 + 0.03, PZ + PW / 2 + 0.03, hex(0x14101c));
    const posterM = new Mesh(); posterM.decal([-W + 0.021, PY, PZ], [0, 0, -1], [0, 1, 0], PW, PH, [0, 0, 1, 1], [1.3, 1.3, 1.3], 4);
    const poster = { g: up(posterM, { outline: false }), mo: M.I(), hidden: true };
    { const img = new Image(); img.onload = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 1024; const g = cv.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 1024, 1024); poster.tex = Rn.texture(cv); poster.hidden = false; }; img.src = POSTER_PX; }
    // coisas vivas: varal de lâmpadas que pisca, ventilador de pé e o Reggae (o cachorro do Betão) no tapete
    const bulbs = new Mesh();
    for (const [ax, az, bx, bz] of [[-W + 0.2, D - 0.25, W - 0.2, D - 0.25], [-W + 0.15, 1.0, -W + 0.15, D - 0.3], [W - 0.15, 1.0, W - 0.15, D - 0.3]]) for (let k = 0; k <= 12; k++) { const t2 = k / 12; bulbs.ball([ax + (bx - ax) * t2, 2.6 - Math.sin(t2 * Math.PI) * 0.2, az + (bz - az) * t2], 0.038, hex([0xffd23f, 0xff6a5a, 0x5fe08a, 0x3fd0ff][k % 4]), 2, 5, 3); }
    const fanBase = new Mesh(); fanBase.tube([0, 0, 0], [0, 0.03, 0], 0.18, 0.18, 10, dark); fanBase.tube([0, 0, 0], [0, 1.05, 0], 0.02, 0.02, 5, metal);
    const fanHead = new Mesh(); fanHead.ball([0, 0, -0.04], 0.07, dark, 0, 8, 5); fanHead.tube([0, 0, 0.02], [0, 0, 0.05], 0.22, 0.22, 14, hex(0xc8ccd4), 1, { cap: false });
    const blades = new Mesh(); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; blades.ball([Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.035], 0.09, hex(0x3fd0ff), 0, 6, 3, { sz: 0.15, sx: 1, sy: 0.55 }); }
    const dog = new Mesh(), fur = hex(0xc8803a), furD = hex(0x8a5226);
    dog.ball([0, 0.16, 0], 0.2, fur, 0, 10, 6, { sx: 1.6, sy: 0.75 }); dog.ball([0.3, 0.2, 0.0], 0.11, fur, 0, 8, 6); dog.ball([0.4, 0.17, 0], 0.06, furD, 0, 6, 4, { sx: 1.3 }); dog.ball([0.45, 0.19, 0], 0.022, dark, 0, 5, 3);
    for (const dz of [-0.07, 0.07]) { dog.ball([0.27, 0.28, dz], 0.05, furD, 0, 6, 4, { sy: 1.4 }); dog.ball([0.34, 0.23, dz * 0.7], 0.012, dark, 0, 4, 3); }
    for (const [dx, dz] of [[0.18, -0.12], [0.18, 0.12], [-0.18, -0.12], [-0.18, 0.12]]) dog.ball([dx, 0.06, dz], 0.06, fur, 0, 6, 4, { sx: 1.6 });
    dog.tube([0.18, 0.08, 0.15], [0.32, 0.04, 0.2], 0.04, 0.04, 6, hex(0xd8282c));
    const tail = new Mesh(); tail.tube([0, 0, 0], [-0.2, 0.08, 0], 0.03, 0.02, 6, fur);
    const carG = up(ROOM_CAR);
    const spots = [
      { id: "door", x: 0, z: 0.35, r: 0.6, act: "door", label: "Sair da garagem" },
      { id: "band", x: 0, z: 2.3, r: 0.95, act: "band", label: "Tocar com a Raízes ♪", face: [0, 4.0] },
    ];
    const lights = [[0, 2.3, 3.3], [0, 2.2, 1.0], [-2.4, 1.6, 5.4], [2.4, 1.6, 5.4], [0, 1.6, 6.4]];
    return {
      id: "garagem", name: "GARAGEM DO BETÃO", W, D, H, base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }],
      dyn: { gear: { g: up(gear), tex, mo: M.I() }, poster, bulbs: { g: up(bulbs, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, fanB: { g: up(fanBase), mo: M.T(2.95, 0, 4.35) }, fanH: { g: up(fanHead), mo: M.T(2.95, 1.05, 4.35) }, fanR: { g: up(blades), mo: M.T(2.95, 1.05, 4.35) },
        dog: { g: up(dog), mo: M.mul(M.T(-2.3, 0, 2.2), M.RY(-0.4)) }, tail: { g: up(tail), mo: M.I() }, car: { g: carG, mo: M.mul(M.T(-0.4, 0, -3.6), M.RY(Math.PI / 2)) } },
      decks: [], solids: solids.concat([[-2.75, 1.85, -1.8, 2.55], [2.75, 4.15, 3.15, 4.55]]), spots, lights, STAGE, npcs: [], flow: buildFlow(Rn, tex),
      spawn: [0, 1.0, 0],
      scene: { sun: V.norm([-0.35, 0.55, -0.75]), top: hex(0xff9a6a), mid: hex(0xffc08a), hz: hex(0xffe0b0), fog: hex(0xffd8b0), fogd: 0.006, shade: hex(0x8a6a8a), ink: hex(0x1b1530), ink_w: 1.5, amb: [1.0, 0.9, 0.82], night: 0.3, wet: 0, winc: [9, 9, 9] },
    };
  }

  // ---------- "flow": quando a banda tá voando, a garagem vira palco (praia no reggae, show no rock, luau na MPB) ----------
  function buildFlow(Rn, tex) {
    const up = (m, o) => Rn.upload(m, o);
    const dark = hex(0x24222a), metal = hex(0xb8bcc4);
    const R0 = rnd(2001), pick = (a) => a[Math.floor(R0() * a.length)];
    const SK = [0xf0c7a4, 0xd8a47a, 0xa8714a, 0x8a5a3a, 0x6a4028, 0xf5d0b0], HR = [0x2a1a10, 0x3a2214, 0x5a3a1a, 0xc8a050, 0x1b1530, 0x8a3a1a];
    // pessoa low-poly de frente pro palco (+z); pose: 0 em pé, 1 braço pra cima, 2 sentado
    const person = (m, x, y, z, tops, pose) => {
      const sc = 0.82 + R0() * 0.26, top = hex(pick(tops)), pants = hex(pick([0x2a3a6a, 0x3a3a44, 0x6a5a3a, 0x1b1530, 0xe8e0d0, 0x2f6a8a])), sk = hex(pick(SK)), hr = hex(pick(HR));
      const L = (a) => a * sc;
      if (pose === 2) {
        for (const sx of [-1, 1]) { m.tube([x + sx * 0.08, y + L(0.12), z], [x + sx * 0.1, y + L(0.14), z + L(0.38)], L(0.07), L(0.06), 5, pants); m.tube([x + sx * 0.1, y + L(0.14), z + L(0.38)], [x + sx * 0.1, y, z + L(0.42)], L(0.06), L(0.05), 5, pants); }
        m.tube([x, y + L(0.08), z], [x, y + L(0.62), z + 0.02], L(0.17), L(0.15), 7, top, 0, { ez: 0.7 });
        for (const sx of [-1, 1]) m.tube([x + sx * L(0.18), y + L(0.56), z], [x + sx * L(0.2), y + L(0.28), z + L(0.2)], L(0.045), L(0.04), 5, top);
        m.ball([x, y + L(0.78), z + 0.02], L(0.12), sk, 0, 7, 5); m.ball([x, y + L(0.83), z - 0.01], L(0.125), hr, 0, 7, 4, { cut: 0.45 });
        return;
      }
      for (const sx of [-1, 1]) m.tube([x + sx * L(0.08), y, z], [x + sx * L(0.08), y + L(0.82), z], L(0.07), L(0.075), 5, pants);
      m.tube([x, y + L(0.78), z], [x, y + L(1.34), z], L(0.17), L(0.18), 7, top, 0, { ez: 0.7 });
      for (const sx of [-1, 1]) {
        const sh = [x + sx * L(0.2), y + L(1.3), z];
        if (pose === 1 && (sx > 0 || R0() < 0.6)) m.tube(sh, [x + sx * L(0.3), y + L(1.88), z + 0.05], L(0.05), L(0.045), 5, R0() < 0.5 ? sk : top);
        else m.tube(sh, [x + sx * L(0.25), y + L(0.84), z + 0.03], L(0.05), L(0.045), 5, top);
      }
      m.ball([x, y + L(1.5), z], L(0.13), sk, 0, 7, 5); m.ball([x, y + L(1.56), z - 0.01], L(0.135), hr, 0, 7, 4, { cut: 0.42 });
    };
    // plateia em grupinhos: cada grupo pula no seu tempo (é o que dá vida)
    const crowd = (n, place, tops, poses, groups = 8) => {
      const G = Array.from({ length: groups }, () => new Mesh());
      for (let i = 0; i < n; i++) { const [x, y, z] = place(i); person(G[i % groups], x, y, z, tops, pick(poses)); }
      return G.map((m, i) => ({ g: up(m), mo: M.I(), ph: R0() * 6.28, sp: 0.5 + R0() * 0.9, amp: 0.03 + R0() * 0.08, k: i }));
    };
    const stageFloor = (m, drop, col, side, front = 2.6) => {
      m.box(-5.2, -drop, front, 5.2, 0, 8.6, side, { top: col });
      for (let k = 0; k < 14; k++) m.quad([-5.2 + k * 0.75, 0.003, front], [-5.2 + k * 0.75, 0.003, 8.6], [-5.2 + k * 0.75 + 0.02, 0.003, 8.6], [-5.2 + k * 0.75 + 0.02, 0.003, front], hex(0x000000));
    };
    const out = {};
    // ===== SHOW (rock): noite, treliça, canhões de luz, telão, caixas de som e a galera de braço pra cima =====
    {
      const st = new Mesh(), fl = new Mesh(), thin = new Mesh(), drop = 1.1;
      fl.quad([-60, -drop, -40], [-60, -drop, 2.6], [60, -drop, 2.6], [60, -drop, -40], hex(0x1a1822));
      stageFloor(st, drop, hex(0x22202a), hex(0x15131c));
      st.box(-4.8, 0, 8.4, 4.8, 4.3, 8.6, hex(0x0c0a14));
      dec(fl, [0, 2.5, 8.38], [-1, 0, 0], [0, 1, 0], 7.6, 1.48, T.gLive, [1.6, 1.6, 1.6]);
      // treliça: duas barras com zigue-zague
      const truss = (a, b2) => { const d = V.sub(b2, a), L2 = V.len(d), n = Math.max(2, Math.round(L2 / 0.5)); const off = Math.abs(d[1]) > 0.5 ? [0.18, 0, 0] : [0, 0.18, 0];
        st.tube(a, b2, 0.025, 0.025, 5, metal, 1); st.tube(V.add(a, off), V.add(b2, off), 0.025, 0.025, 5, metal, 1);
        for (let k = 0; k < n; k++) { const p0 = V.add(a, V.mul(d, k / n)), p1 = V.add(V.add(a, V.mul(d, (k + 0.5) / n)), off); st.tube(p0, p1, 0.012, 0.012, 4, metal, 1); st.tube(p1, V.add(a, V.mul(d, (k + 1) / n)), 0.012, 0.012, 4, metal, 1); } };
      for (const x of [-4.7, 4.5]) for (const z of [2.9, 8.1]) truss([x, 0, z], [x, 4.6, z]);
      truss([-4.7, 4.6, 2.9], [4.7, 4.6, 2.9]); truss([-4.7, 4.6, 8.1], [4.7, 4.6, 8.1]); truss([-4.7, 4.6, 2.9], [-4.7, 4.6, 8.1]); truss([4.5, 4.6, 2.9], [4.5, 4.6, 8.1]);
      // caixas de som empilhadas e retornos
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const x = sx * 5.7, y0 = -drop + k * 0.95; st.box(x - 0.55, y0, 2.3, x + 0.55, y0 + 0.92, 3.1, dark); for (const dy of [0.28, 0.64]) thin.tube([x, y0 + dy, 2.29], [x, y0 + dy, 2.27], 0.2, 0.2, 12, hex(0x3a3842)); }
      for (const x of [-0.75, 0.75, -1.7, 1.9]) { st.box(x - 0.3, 0, 2.7, x + 0.3, 0.26, 3.05, dark); thin.quad([x - 0.25, 0.27, 3.0], [x + 0.25, 0.27, 3.0], [x + 0.25, 0.1, 2.74], [x - 0.25, 0.1, 2.74], hex(0x3a3842)); }
      // grade na frente do palco
      for (let k = 0; k <= 16; k++) st.tube([-6 + k * 0.75, -drop, 1.7], [-6 + k * 0.75, -drop + 1.1, 1.7], 0.018, 0.018, 4, metal, 1);
      st.tube([-6, -drop + 1.1, 1.7], [6, -drop + 1.1, 1.7], 0.025, 0.025, 5, metal, 1);
      // canhões (corpo) + luz (brilho) + feixes (translúcidos, mudam de cor na música)
      const cans = new Mesh(), lamps = new Mesh(), beams = new Mesh(), tgt = [[-1.7, 0, 4.95], [-0.75, 0, 3.7], [0.75, 0, 3.7], [1.85, 0, 4.75], [0, 0.2, 6.3], [-3, -drop, -2], [3, -drop, -2], [0, -drop, -5]];
      tgt.forEach((tp, i) => { const src = [-3.5 + i * 1.0, 4.45, 3.0], d = V.norm(V.sub(tp, src));
        cans.tube(V.sub(src, V.mul(d, 0.05)), V.add(src, V.mul(d, 0.25)), 0.11, 0.12, 8, dark, 1); lamps.tube(V.add(src, V.mul(d, 0.25)), V.add(src, V.mul(d, 0.26)), 0.1, 0.1, 8, hex(0xffffff), 2);
        beams.tube(V.add(src, V.mul(d, 0.26)), tp, 0.1, 0.55, 10, hex(0xffffff), 6, { cap: false }); });
      // fumaça no chão do palco
      const smoke = new Mesh(); for (let k = 0; k < 18; k++) smoke.ball([-4.5 + R0() * 9, 0.15, 3.0 + R0() * 5], 0.5 + R0() * 0.5, hex(0xd8d0f0), 6, 7, 4, { sy: 0.4 });
      // estrelas
      const sky = new Mesh(); for (let k = 0; k < 160; k++) { const az = R0() * Math.PI * 2, el = 0.2 + R0() * 1.2; sky.ball([Math.cos(az) * Math.cos(el) * 90, Math.sin(el) * 90, Math.sin(az) * Math.cos(el) * 90], 0.25, hex(0xffffff), 2, 4, 2); }
      const tops = [0x1b1530, 0x2a2a32, 0xd8282c, 0xffffff, 0x3a3a44, 0xff4fa3, 0x2457c8, 0x6a6a72];
      const cr = [];
      out.show = { base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }, { g: up(sky, { outline: false }), tex }],
        crowd: cr, beams: { g: up(beams, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, lamps: { g: up(lamps, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, cans: { g: up(cans), mo: M.I() }, smoke: { g: up(smoke, { outline: false }), mo: M.I() },
        lights: [[-0.75, 3.2, 3.2], [0.75, 3.2, 3.2], [-1.7, 3.2, 4.4], [1.85, 3.2, 4.3], [0, 3.0, 5.9], [0, 2.0, -2]],
        cols: [[1, 0.3, 0.7], [0.3, 0.8, 1], [1, 0.85, 0.3], [0.6, 0.3, 1]],
        scene: { sun: V.norm([0.2, 0.7, -0.6]), top: hex(0x05030e), mid: hex(0x120a28), hz: hex(0x2a1448), fog: hex(0x140c26), fogd: 0.012, shade: hex(0x2a1a4a), ink: hex(0x05030c), ink_w: 1.5, amb: [0.5, 0.45, 0.7], night: 1, wet: 0 } };
    }
    // ===== PRAIA (reggae): fim de tarde, palco de madeira na areia, mar e o sol se pondo atrás da banda =====
    {
      const st = new Mesh(), fl = new Mesh(), thin = new Mesh(), drop = 0.7, sand = hex(0xf0d8a0), wood = hex(0xa86a3a), woodD = hex(0x7a4a26), bamboo = hex(0xd8b060);
      fl.quad([-80, -drop, -40], [-80, -drop, 14], [80, -drop, 14], [80, -drop, -40], sand);
      fl.quad([-300, -drop - 0.05, 14], [-300, -drop - 0.05, 300], [300, -drop - 0.05, 300], [300, -drop - 0.05, 14], hex(0x3a9ac8));
      fl.quad([-80, -drop - 0.02, 13], [-80, -drop - 0.02, 15.5], [80, -drop - 0.02, 15.5], [80, -drop - 0.02, 13], hex(0xfff6e0));
      fl.quad([-3, -drop - 0.04, 15], [-3, -drop - 0.04, 200], [3, -drop - 0.04, 200], [3, -drop - 0.04, 15], hex(0xffc070), 2);
      thin.ball([0, 8, 220], 22, hex(0xffd070), 2, 16, 8, { cut: 0.0 });
      stageFloor(st, drop, wood, woodD);
      for (const x of [-4.9, 4.9]) for (const z of [2.8, 8.4]) st.tube([x, -drop, z], [x, 3.6, z], 0.08, 0.08, 7, bamboo);
      // toldo de lona e bandeirinhas
      st.quad([-5.3, 3.6, 2.5], [5.3, 3.6, 2.5], [5.3, 3.9, 8.6], [-5.3, 3.9, 8.6], hex(0xf6f2e4));
      for (let k = 0; k < 22; k++) { const x0 = -5.2 + k * 0.48; st.tri([x0, 3.5, 2.55], [x0 + 0.4, 3.5, 2.55], [x0 + 0.2, 3.2, 2.55], hex([0xd8282c, 0xffd23f, 0x2fae6a][k % 3])); }
      dec(fl, [0, 3.0, 8.35], [-1, 0, 0], [0, 1, 0], 4.6, 0.9, T.gPraia);
      st.box(-2.4, 2.5, 8.38, 2.4, 3.5, 8.4, woodD);
      // coqueiros
      const palm = (x, z, h, lean) => { let p0 = [x, -drop, z]; for (let k = 0; k < 6; k++) { const p1 = [x + lean * Math.pow((k + 1) / 6, 2), -drop + (h * (k + 1)) / 6, z]; st.tube(p0, p1, 0.16 - k * 0.015, 0.15 - k * 0.015, 7, hex(k % 2 ? 0x8a6a42 : 0x9a7a4a)); p0 = p1; }
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; st.ball([p0[0] + Math.cos(a) * 0.9, p0[1] - 0.25, p0[2] + Math.sin(a) * 0.9], 0.9, hex(k % 2 ? 0x2f9a4a : 0x3aa858), 0, 6, 3, { sy: 0.18, sx: 1.4, sz: 0.5 }); }
        st.ball([p0[0], p0[1] - 0.15, p0[2]], 0.16, hex(0x6a4a2a), 0, 6, 4); };
      palm(-7.5, 6, 6.5, 1.0); palm(-9, -1, 7, -0.8); palm(8, 5, 7, -1.2); palm(9.5, -3, 6, 0.9); palm(-13, 10, 8, 1.4); palm(14, 9, 7.5, -1);
      // bandeiras nas pontas
      for (const sx of [-1, 1]) { const x = sx * 6.3; st.tube([x, -drop, 2.4], [x, 4.6, 2.4], 0.035, 0.035, 5, bamboo); ["#d8282c", "#ffd23f", "#2fae6a"].forEach((c, i) => st.box(x, 4.4 - i * 0.22, 2.38, x + sx * 0.9, 4.6 - i * 0.22, 2.42, hex(parseInt(c.slice(1), 16)))); }
      // caixas de som de madeira
      for (const sx of [-1, 1]) { const x = sx * 5.6; st.box(x - 0.45, -drop, 2.2, x + 0.45, -drop + 1.5, 2.9, woodD); for (const dy of [0.45, 1.1]) thin.tube([x, -drop + dy, 2.19], [x, -drop + dy, 2.17], 0.22, 0.22, 12, dark); }
      const tops = [0xffd23f, 0x2fae6a, 0xd8282c, 0xff8a1f, 0x3fd0ff, 0xffffff, 0xff4fa3, 0xf0c7a4];
      const cr = [];
      out.praia = { base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }], crowd: cr,
        lights: [[0, 3.0, 3.3], [-2.5, 3.0, 5], [2.5, 3.0, 5], [0, 2, 0]], cols: [[1, 0.75, 0.45]],
        scene: { sun: V.norm([0.15, 0.32, 0.93]), top: hex(0xff6a7a), mid: hex(0xffa070), hz: hex(0xffe0a0), fog: hex(0xffc898), fogd: 0.004, shade: hex(0x9a5a7a), ink: hex(0x2a1530), ink_w: 1.5, amb: [1.05, 0.88, 0.8], night: 0.15, wet: 0 } };
    }
    // ===== LUAU (MPB): noite de lua, fogueira, tochas, varal de luz e a galera sentada na areia =====
    {
      const st = new Mesh(), fl = new Mesh(), thin = new Mesh(), sand = hex(0xc8b088), bamboo = hex(0xc8a050);
      fl.quad([-80, 0, -40], [-80, 0, 14], [80, 0, 14], [80, 0, -40], sand);
      fl.quad([-300, -0.08, 14], [-300, -0.08, 300], [300, -0.08, 300], [300, -0.08, 14], hex(0x14284a));
      fl.quad([-0.8, -0.06, 15], [-0.8, -0.06, 90], [0.8, -0.06, 90], [0.8, -0.06, 15], hex(0x6a80a8));
      thin.ball([0, 30, 200], 9, hex(0xf6f2e4), 2, 14, 8);
      for (let k = 0; k < 260; k++) { const az = R0() * Math.PI * 2, el = 0.15 + R0() * 1.3; thin.ball([Math.cos(az) * Math.cos(el) * 110, Math.sin(el) * 110, Math.sin(az) * Math.cos(el) * 110], 0.28, hex(k % 9 ? 0xffffff : 0xbfd8ff), 2, 4, 2); }
      // tapetinho de esteira sob a banda, troncos pra sentar, tochas e varal de lâmpadas
      for (let k = 0; k < 9; k++) fl.quad([-3 + k * 0.7, 0.004, 3.2], [-3 + k * 0.7, 0.004, 7.4], [-2.35 + k * 0.7, 0.004, 7.4], [-2.35 + k * 0.7, 0.004, 3.2], hex(k % 2 ? 0xd8c090 : 0xc8a870));
      for (const [x, z, r] of [[-5.2, -1.6, 0.4], [5.2, -1.4, -0.4]]) { st.tf = M.mul(M.T(x, 0.13, z), M.RY(r)); st.tube([-0.8, 0, 0], [0.8, 0, 0], 0.14, 0.14, 8, hex(0x6a4a2a)); st.tf = null; }
      const fl2 = new Mesh(), torches = [[-3.6, 2.9], [3.6, 2.9], [-3.8, 7.3], [3.8, 7.3], [-5.5, -2], [5.5, -2]];
      for (const [x, z] of torches) { st.tube([x, 0, z], [x, 1.8, z], 0.035, 0.035, 5, bamboo); st.tube([x, 1.8, z], [x, 2.0, z], 0.07, 0.08, 7, hex(0x5a3a1a)); fl2.tube([x, 2.0, z], [x, 2.35, z], 0.07, 0.0, 7, hex(0xffa030), 2); fl2.tube([x, 2.0, z], [x, 2.22, z], 0.045, 0.0, 6, hex(0xfff0a0), 2); }
      // fogueira no meio da roda
      const FC = [0, 0, 0.6];
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; st.tube([FC[0] + Math.cos(a) * 0.4, 0.05, FC[2] + Math.sin(a) * 0.4], [FC[0] - Math.cos(a) * 0.4, 0.05, FC[2] - Math.sin(a) * 0.4], 0.05, 0.05, 6, hex(0x5a3a1a)); }
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; st.ball([FC[0] + Math.cos(a) * 0.55, 0.06, FC[2] + Math.sin(a) * 0.55], 0.09, hex(0x8a8a92), 0, 6, 3); }
      for (let k = 0; k < 6; k++) { const a = k * 1.1, r = 0.12 + (k % 3) * 0.06; fl2.tube([FC[0] + Math.cos(a) * r, 0.05, FC[2] + Math.sin(a) * r], [FC[0] + Math.cos(a) * r * 0.5, 0.6 + (k % 3) * 0.2, FC[2] + Math.sin(a) * r * 0.5], 0.13, 0.0, 7, hex(k % 2 ? 0xff7a20 : 0xffb030), 2); }
      fl2.tube([FC[0], 0.05, FC[2]], [FC[0], 0.45, FC[2]], 0.16, 0.0, 8, hex(0xfff0a0), 2);
      const bulbs = new Mesh();
      for (const [ax, az, bx, bz] of [[-3.6, 2.9, 3.6, 2.9], [-3.8, 7.3, -3.6, 2.9], [3.8, 7.3, 3.6, 2.9]]) for (let k = 0; k <= 10; k++) { const t2 = k / 10, p = [ax + (bx - ax) * t2, 1.95 - Math.sin(t2 * Math.PI) * 0.3, az + (bz - az) * t2]; bulbs.ball(p, 0.04, hex(0xffe0a0), 2, 5, 3); if (k < 10) { const t3 = (k + 1) / 10; st.tube(p, [ax + (bx - ax) * t3, 1.95 - Math.sin(t3 * Math.PI) * 0.3, az + (bz - az) * t3], 0.005, 0.005, 3, dark); } }
      const palm = (x, z, h, lean) => { let p0 = [x, 0, z]; for (let k = 0; k < 6; k++) { const p1 = [x + lean * Math.pow((k + 1) / 6, 2), (h * (k + 1)) / 6, z]; st.tube(p0, p1, 0.16 - k * 0.015, 0.15 - k * 0.015, 7, hex(k % 2 ? 0x5a4a32 : 0x6a5a3a)); p0 = p1; }
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; st.ball([p0[0] + Math.cos(a) * 0.9, p0[1] - 0.25, p0[2] + Math.sin(a) * 0.9], 0.9, hex(k % 2 ? 0x1f5a3a : 0x2a6a44), 0, 6, 3, { sy: 0.18, sx: 1.4, sz: 0.5 }); } };
      palm(-6.5, 5, 6.2, 1.0); palm(7, 4, 6.8, -1.1); palm(-9, -3, 7, 0.8); palm(10, -4, 6.5, -0.7);
      const tops = [0xf6f2e4, 0xff8a6a, 0x3fd0ff, 0xffd23f, 0xe8a0c8, 0x8ad8a8, 0xffffff];
      // roda em volta da fogueira (sentados) e alguns em pé atrás
      const cr = [];
      out.luau = { base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }], crowd: cr,
        fire: { g: up(fl2, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, bulbs: { g: up(bulbs, { outline: false }), mo: M.I(), tint: [1, 1, 1] },
        lights: [[FC[0], 0.9, FC[2]], [-3.6, 2.2, 2.9], [3.6, 2.2, 2.9], [-3.8, 2.2, 7.3], [3.8, 2.2, 7.3], [0, 1.9, 2.9]], cols: [[1, 0.55, 0.22]],
        scene: { sun: V.norm([0.1, 0.8, 0.6]), top: hex(0x040818), mid: hex(0x0c1838), hz: hex(0x1c2c58), fog: hex(0x0c1430), fogd: 0.006, shade: hex(0x1c2450), ink: hex(0x05030c), ink_w: 1.5, amb: [0.4, 0.42, 0.62], night: 1, wet: 0 } };
    }
    return out;
  }
  function buildMeteoros(Rn, tex) {
    // a pista é a da cidade (o jogo desenha a cidade por baixo, deslocada); aqui só entram os panos, as lanterninhas e o céu
    const st = new Mesh(), fl = new Mesh(), thin = new Mesh(), sky = new Mesh();
    const W = 11, D = 15.2, H = 40, solids = [];
    const metal = hex(0xb8bcc4);
    // estrelas (cúpula bem longe) e a Via Láctea em faixa
    for (let k = 0; k < 420; k++) {
      const u = ((k * 0.618034) % 1), v = ((k * 0.7548777) % 1), az = u * Math.PI * 2, el = 0.26 + v * 1.25, R0 = 110;
      const p2 = [Math.cos(az) * Math.cos(el) * R0, Math.sin(el) * R0, 8 + Math.sin(az) * Math.cos(el) * R0], sz = k % 13 === 0 ? 0.55 : k % 5 === 0 ? 0.38 : 0.24;
      sky.ball(p2, sz, k % 17 === 0 ? hex(0xbfd8ff) : k % 11 === 0 ? hex(0xffe0b8) : hex(0xffffff), 2, 4, 2);
    }
    for (let k = 0; k < 160; k++) { const t2 = k / 160, az = 0.3 + t2 * 2.6, el = 0.5 + Math.sin(t2 * Math.PI) * 0.75 + (((k * 37) % 10) - 5) * 0.02, R0 = 108; sky.ball([Math.cos(az) * Math.cos(el) * R0, Math.sin(el) * R0, 8 + Math.sin(az) * Math.cos(el) * R0], 1.6 + (k % 3), hex(0x2a2a5a), 2, 4, 2); }
    // panos de cada grupinho (o do Kauã aparece quando você estende) e a cesta de lanche
    const blanket = (m, x, z, c1, c2, r = 0) => { m.tf = M.mul(M.T(x, 0.012, z), M.RY(r)); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.quad([-1.0 + i * 0.34, 0, -0.65 + j * 0.33], [-1.0 + i * 0.34, 0, -0.32 + j * 0.33], [-0.66 + i * 0.34, 0, -0.32 + j * 0.33], [-0.66 + i * 0.34, 0, -0.65 + j * 0.33], (i + j) % 2 ? hex(c1) : hex(c2)); m.tf = null; };
    blanket(fl, 0, 6.2, 0xe0302b, 0xf5f1e6, 0.1); blanket(fl, -4.0, 11.0, 0x8c5cff, 0xffd6ee, -0.15); blanket(fl, -1.4, 13.8, 0x2fae6a, 0xffd23f, 0.2); blanket(fl, 4.8, 13.9, 0x1b1530, 0xff4fa3, -0.1);
    st.box(0.7, 0, 6.6, 1.1, 0.25, 6.9, hex(0xc8955a)); st.tube([0.75, 0.25, 6.75], [1.05, 0.25, 6.75], 0.03, 0.03, 4, hex(0x8a5a2a));
    for (let k = 0; k < 4; k++) st.tube([-0.6 + k * 0.12, 0, 6.9], [-0.6 + k * 0.12, 0.2, 6.9], 0.035, 0.04, 6, hex([0x3a1a10, 0x2fae6a, 0xff8a1f, 0x3a1a10][k]), 3);
    // lanterninha em cada pano (é ela que ilumina os rostos)
    const lant = (x, z) => { st.tube([x, 0, z], [x, 0.05, z], 0.07, 0.07, 8, hex(0x2a2a32)); thin.tube([x, 0.05, z], [x, 0.2, z], 0.055, 0.055, 8, hex(0xffd88a), 2); st.tube([x, 0.2, z], [x, 0.24, z], 0.07, 0.04, 8, hex(0x2a2a32)); st.tube([x - 0.05, 0.27, z], [x + 0.05, 0.27, z], 0.008, 0.008, 3, hex(0x8a8a92)); };
    for (const [x, z] of [[-5.2, 11.5], [-2.55, 14.3], [6.0, 14.4], [-1.2, 6.7], [5.2, 11.0]]) lant(x, z);
    const kbl = new Mesh(); blanket(kbl, 0, 0, 0x2457c8, 0xffffff);
    const radioG = new Mesh(); radioG.box(-0.22, 0, -0.08, 0.22, 0.24, 0.08, hex(0x2a2a32)); for (const sx of [-0.12, 0.12]) radioG.tube([sx, 0.12, -0.081], [sx, 0.12, -0.09], 0.065, 0.065, 10, hex(0x4a4a52), 1); radioG.box(-0.05, 0.16, -0.085, 0.05, 0.2, -0.08, hex(0x7dff9a), { m: 2 }); radioG.tube([-0.18, 0.24, 0], [0.18, 0.24, 0], 0.015, 0.015, 4, metal, 1);
    const pileG = new Mesh(); pileG.box(-0.3, 0, -0.2, 0.3, 0.18, 0.2, hex(0x2457c8)); pileG.box(-0.28, 0.18, -0.18, 0.28, 0.3, 0.18, hex(0xffffff)); radioG.tf = null;
    const markG = new Mesh(); markG.tube([0, 0, 0], [0, 0.02, 0], 0.7, 0.7, 20, hex(0xffd23f), 2); markG.tube([0, 0.02, 0], [0, 0.03, 0], 0.58, 0.58, 20, hex(0x1b1530));
    // meteoros: risco brilhante (a cauda é um cone esticado)
    const metG = new Mesh(); metG.tube([0, 0, 0], [0, 0, -1], 0.18, 0.01, 6, hex(0xe8f0ff), 2); metG.ball([0, 0, 0], 0.32, hex(0xffffff), 2, 6, 4);
    const up = (m, o) => Rn.upload(m, o);
    const KB = [4.0, 10.5];
    const spots = [{ id: "door", x: 0, z: 0.0, r: 0.7, act: "door", label: "Ir embora" }];
    const lights = [[0, 0.6, 6.4], [-4.6, 0.9, 12.1], [-2.0, 0.9, 14.6], [5.4, 0.9, 14.5], [4.6, 0.9, 11.4]];
    return {
      id: "meteoros", name: "CHUVA DE METEOROS", W, D, H, base: [{ g: up(fl, { outline: false }), tex }, { g: up(st), tex }, { g: up(thin, { outline: false }), tex }, { g: up(sky, { outline: false }), tex }],
      dyn: { kbl: { g: up(kbl, { outline: false }), mo: M.T(KB[0], 0.014, KB[1]), hidden: true }, radio: { g: up(radioG), mo: M.T(KB[0] + 0.5, 0.02, KB[1] + 0.3), hidden: true }, pile: { g: up(pileG), mo: M.T(2.0, 0, 4.4), hidden: false },
        mark: { g: up(markG, { outline: false }), mo: M.T(KB[0], 0.02, KB[1]), hidden: true }, mets: Array.from({ length: 10 }, () => ({ g: up(metG, { outline: false }), mo: M.I(), hidden: true })) },
      decks: [], solids, spots, lights, KB, tables: [],
      npcs: [],
      spawn: [0, 1.2, 0],
      scene: { sun: V.norm([0.3, 0.8, -0.4]), top: hex(0x03051a), mid: hex(0x0c1236), hz: hex(0x26285a), fog: hex(0x0c1236), fogd: 0.0022, shade: hex(0x232a5a), ink: hex(0x05030c), ink_w: 1.5, amb: [0.36, 0.4, 0.66], night: 1, wet: 0, winc: [9, 9, 9], lightCols: new Float32Array(Array.from({ length: 24 }, () => [0.55, 0.42, 0.26]).flat()) },
    };
  }
  return { T, makeTex, buildDiscos, buildLan, buildSorveteria, buildFesta, buildMeteoros, buildGaragem, STAGE, KIT, coverURL, labelURL, drawCover, palOf, LINES, phoneMesh };
})();
