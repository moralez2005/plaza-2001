// Jogabilidade: física arcade de skate (ollie carregado, vert com 180 automático, flips e
// grabs por direção, grinds com equilíbrio, manual, revert, especial, gaps e combos com
// multiplicador) + coleta de latas e grafite nos pontos marcados.
"use strict";
const STREET = (() => {
  const { V, M, hex, Mesh } = E;
  const G = 16;
  const FLIPS = {
    none: { name: "Kickflip", pts: 100, r: (f) => M.RZ(f * Math.PI * 2) },
    right: { name: "Heelflip", pts: 100, r: (f) => M.RZ(-f * Math.PI * 2) },
    down: { name: "Pop Shove-it", pts: 125, r: (f) => M.RY(f * Math.PI) },
    up: { name: "Hardflip", pts: 150, r: (f) => M.mul(M.RX(f * Math.PI * 2), M.RY(f * Math.PI)) },
    left: { name: "Varial Kickflip", pts: 175, r: (f) => M.mul(M.RY(f * Math.PI), M.RZ(f * Math.PI * 2)) },
  };
  const GRABN = { none: "Indy", left: "Melon", right: "Stalefish", up: "Nosegrab", down: "Tailgrab" };
  const GRINDN = { none: "50-50", up: "Nosegrind", down: "5-0", left: "Boardslide", right: "Lipslide" };
  const SK_FLIP = { none: "Mortal", back: "Mortal de Costas", right: "Parafuso", down: "Mortal de Costas", up: "Estrela", left: "Pirueta Dupla" };
  // patins: o corpo inteiro gira (mortal pra frente no plano, mortal de costas na rampa)
  const SK_ROT = {
    none: (f) => M.RX(f * Math.PI * 2),
    back: (f) => M.RX(-f * Math.PI * 2),
    right: (f) => M.mul(M.RY(f * Math.PI * 2), M.RX(f * Math.PI * 2)),
    up: (f) => M.RZ(f * Math.PI * 2),
    left: (f) => M.RY(f * Math.PI * 4),
  };
  const SK_PTS = { none: 250, back: 450, right: 350, up: 350, left: 400 };
  const GRAB_POSE = { none: "Indy", left: "Melon", right: "Stalefish", up: "Nosegrab", down: "Tailgrab" };
  const SK_GRAB = { none: "Pegada no Patins", left: "Pernas Abertas", right: "Patins na Mão", up: "Joelho no Peito", down: "Pegada de Trás" };
  const SK_GRIND = { none: "Soul", up: "Royale", down: "Unity", left: "Makio", right: "Frontside" };
  const GOALS = [
    { id: "score", t: "Fazer 30.000 pontos numa sessão de 3 min" },
    { id: "combo5", t: "Fechar um combo de 5.000" },
    { id: "plaza", t: "Pegar as letras P · L · A · Z · A" },
    { id: "tags", t: "Grafitar os 6 pontos marcados (gasta lata)" },
    { id: "gaps", t: "Achar 4 gaps diferentes" },
    { id: "fio", t: "Grind no fio lá no alto do half norte" },
    { id: "combo15", t: "Combo insano de 15.000" },
  ];

  function Game(canvas, ui, opt = {}) {
    const Rn = E.Renderer(canvas, { lowH: opt.lowH || 400, keep: opt.keep });
    Rn.setAtlas(ART.makeAtlas());
    const L = LEVEL.build(ART.RECT);
    const H = L.heightAt;
    const objs = [];
    const add = (g, mo, extra) => { const o = Object.assign({ g, mo: mo || null }, extra || {}); objs.push(o); return o; };
    add(Rn.upload(L.flat, { outline: false }));
    add(Rn.upload(L.solid));
    add(Rn.upload(L.deco, { outline: false }));
    add(Rn.upload(L.far, { outline: false }));
    add(Rn.upload(L.clouds), null, { tint: [1.05, 1.05, 1.05] });
    for (const t of L.tags) {
      t.go = add(Rn.upload(t.ghost, { outline: false }));
      t.ao = add(Rn.upload(t.art, { outline: false }), null, { hidden: true });
    }
    // lata de spray
    const canM = new Mesh();
    canM.tube([0, -0.17, 0], [0, 0.13, 0], 0.11, 0.11, 8, hex(0xffffff));
    canM.tube([0, -0.05, 0], [0, 0.07, 0], 0.113, 0.113, 8, hex(0xff4fa3), 0, { cap: false });
    canM.ball([0, 0.13, 0], 0.11, hex(0xd5dbe8), 1, 8, 3, { sy: 0.6, cut: 0.5 });
    canM.tube([0, 0.18, 0], [0, 0.24, 0], 0.035, 0.035, 6, hex(0x1b1530));
    const canG = Rn.upload(canM, { smooth: true });
    const cans = L.cans.map((p) => ({ p, o: add(canG, M.I()), got: false }));
    const letterG = {};
    for (const ch of "PLAZ") letterG[ch] = Rn.upload(new Mesh().decal([0, 0, 0], [1, 0, 0], [0, 1, 0], 1.1, 1.1, ART.RECT.letter[ch], [1, 1, 1], 4), { outline: false });
    const letters = L.letters.map((l, i) => ({ ...l, i, o: add(letterG[l.ch], M.I()), got: false }));
    // sombra, faíscas, spray
    const shadow = add(Rn.upload(new Mesh().decal([0, 0, 0], [1, 0, 0], [0, 0, -1], 1.3, 1.3, ART.RECT.shadow, [1, 1, 1], 5), { outline: false }), M.I());
    const sparkG = Rn.upload(new Mesh().box(-0.03, -0.03, -0.03, 0.03, 0.03, 0.03, hex(0xffe14d), { m: 2 }), { outline: false });
    const sparks = Array.from({ length: 10 }, () => add(sparkG, M.I(), { hidden: true, v: [0, 0, 0], p: [0, 0, 0], life: 0 }));
    const puffG = [0xff4fa3, 0xffe14d, 0x3fd0ff, 0x8c5cff].map((c) => Rn.upload(new Mesh().ball([0, 0, 0], 0.18, hex(c), 2, 6, 4), { outline: false }));
    const puffs = Array.from({ length: 28 }, (_, i) => add(puffG[i % 4], M.I(), { hidden: true, v: [0, 0, 0], p: [0, 0, 0], life: 0 }));
    // ---------- fachada da Vavá Discos: um vinil gigante girando acima da porta e o letreiro em neon ----------
    const vava = (() => {
      const cv = document.createElement("canvas");
      cv.width = 1024; cv.height = 512;
      const g = cv.getContext("2d");
      // vinil (512 × 512 à esquerda)
      const cx = 256, cy = 256, R0 = 250;
      g.fillStyle = "#0d0c12"; g.beginPath(); g.arc(cx, cy, R0, 0, Math.PI * 2); g.fill();
      for (let r = 96; r < R0 - 6; r += 3.2) { g.strokeStyle = (r | 0) % 7 < 3 ? "#26232e" : "#18161e"; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
      g.strokeStyle = "#8a84a0"; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R0 - 4, 0, Math.PI * 2); g.stroke();
      // brilho (gira junto: é ele que mostra o disco rodando)
      for (const a0 of [-0.9, Math.PI - 0.9]) {
        const gr = g.createRadialGradient(cx, cy, 90, cx, cy, R0);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.6, "rgba(200,190,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0.05)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R0 - 6, a0, a0 + 0.55); g.closePath(); g.fill();
      }
      // rótulo do meio
      g.fillStyle = "#ff4fa3"; g.beginPath(); g.arc(cx, cy, 92, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(cx, cy, 92, Math.PI, Math.PI * 2); g.fill();
      g.strokeStyle = "#1b1530"; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 90, 0, Math.PI * 2); g.stroke();
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1b1530";
      g.font = "900 40px Rubik, Arial Black, sans-serif"; g.fillText("VAVÁ", cx, cy - 38);
      g.font = "800 22px Rubik, Arial, sans-serif"; g.fillStyle = "#fff6e6"; g.fillText("DISCOS · 33⅓", cx, cy + 40);
      g.fillStyle = "#0d0c12"; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
      // letreiro (512 × 256 à direita): placa escura com neon rosa e azul
      const x = 512, y = 0, w = 512, h = 256;
      g.fillStyle = "#1b1530"; g.beginPath(); g.roundRect ? g.roundRect(x + 6, y + 6, w - 12, h - 12, 28) : g.rect(x + 6, y + 6, w - 12, h - 12); g.fill();
      g.lineWidth = 8; g.strokeStyle = "#ff4fa3"; g.shadowColor = "#ff4fa3"; g.shadowBlur = 18; g.stroke();
      // neon: brilho em volta e depois o texto nítido por cima
      for (const [txt, ty, fs, glow, core, tube] of [["VAVÁ", 100, 128, "#ff4fa3", "#fff0f8", "#ff7ac0"], ["D I S C O S", 196, 62, "#3fd0ff", "#f0fcff", "#7ae0ff"]]) {
        g.font = "900 " + fs + "px Rubik, Arial Black, sans-serif";
        g.shadowColor = glow; g.shadowBlur = 26; g.fillStyle = tube; g.fillText(txt, x + w / 2, y + ty);
        g.shadowBlur = 0; g.lineWidth = 7; g.strokeStyle = tube; g.strokeText(txt, x + w / 2, y + ty); g.fillStyle = core; g.fillText(txt, x + w / 2, y + ty);
      }
      const tex = Rn.texture(cv);
      const U = (x0, y0, x1, y1) => [x0 / 1024, y0 / 512, x1 / 1024, y1 / 512];
      // prédio da loja: x -25..-16, frente em z = 44 (olha pra -z), telhado em ~7.5
      const SW = 0.14, cz = 43.78;
      const dM = new Mesh().decal([0, 0, 0], [-1, 0, 0], [0, 1, 0], 4.3, 4.3, U(4, 4, 508, 508), [1.08, 1.08, 1.08], 4);
      const disc = add(Rn.upload(dM, { outline: false }), M.I(), { tex });
      const at = M.T(-18.3, SW + 7.15, cz);
      // espessura e suporte do disco (de lado não parece papel)
      const back = new Mesh();
      back.tube([-18.3, SW + 7.15, cz + 0.02], [-18.3, SW + 7.15, cz + 0.12], 2.13, 2.13, 28, hex(0x0d0c12));
      back.tube([-18.3, SW + 7.15, cz + 0.12], [-18.3, SW + 7.15, 44.02], 0.12, 0.12, 8, hex(0xb8bcc4), 1);
      add(Rn.upload(back), M.I());
      const sM = new Mesh().decal([-22.55, SW + 6.05, 43.94], [-1, 0, 0], [0, 1, 0], 3.9, 1.95, U(516, 6, 1020, 250), [1.25, 1.25, 1.25], 4);
      add(Rn.upload(sM, { outline: false }), M.I(), { tex });
      const plate = new Mesh();
      plate.box(-24.62, SW + 5.0, 43.95, -20.48, SW + 7.1, 44.0, hex(0x15111f));
      add(Rn.upload(plate), M.I());
      return { disc, at, spin: (t) => { disc.mo = M.mul(at, M.RZ(-t * 0.55)); } };
    })();
    vava.spin(0);
    // skatista
    let look = ART.LOOKS[opt.look || "kf"];
    let skFwd = opt.skatesForward !== false;
    let rig = ART.makeRig(Rn, look);
    let rigObjs = [...rig.objs, rig.board, rig.camera];
    objs.push(...rigObjs);
    function setLook(k) {
      look = ART.LOOKS[k];
      for (const o of rigObjs) o.hidden = true;
      for (const o of rigObjs) objs.splice(objs.indexOf(o), 1);
      rig = ART.makeRig(Rn, look);
      rigObjs = [...rig.objs, rig.board, rig.camera];
      objs.push(...rigObjs);
    }
    const fName = (k) => (look.skates ? SK_FLIP[k] : FLIPS[k].name);
    const gName = (k) => (look.skates ? SK_GRAB[k] : GRABN[k]);
    const grName = (k) => (look.skates ? SK_GRIND[k] : GRINDN[k]);
    const scene = {
      sun: V.norm([-0.45, 0.78, 0.42]), top: hex(0x1f78ff), mid: hex(0x6cc4ff), hz: hex(0xffe2b0),
      fog: hex(0xf3e2cf), fogd: 0.0046, shade: hex(0x8f7fd6), ink: hex(0x1b1530), ink_w: 1.5, objects: objs,
      amb: [1, 1, 1], night: 0, wet: 0, winc: L.winC, lights: new Float32Array(72),
    };

    // ---------- moradores: andam pelas calçadas ou ficam parados nos seus cantos ----------
    // k = morador (CHARS.TOWN), path = caminho (loop ou vai-e-volta), at/dir = lugar fixo e pra onde olha
    const NPC_DEF = [
      { k: 1, path: [[-36.4, 110.6], [34.4, 110.6], [34.4, 198.4], [-36.4, 198.4]], loop: 1, sp: 0.85 },
      { k: 4, path: [[-35, 42.6], [33, 42.6]], sp: 1.3 },
      { k: 6, path: [[-34, 211.6], [32, 211.6], [32, 241.2], [-34, 241.2]], loop: 1, sp: 1.7 },
      { k: 8, path: [[55, 141.5], [101, 141.5]], sp: 1.05 },
      { k: 11, path: [[-48.6, 113], [-48.6, 196]], sp: 0.9 },
      { k: 0, at: [-12, 126.4], dir: [0, -1], idle: "calm" },
      { k: 2, at: [-16, 218.6], dir: [0, -1], idle: "hips" },
      { k: 3, at: [10.2, 167.5], dir: [0, -1], idle: "boss" },
      { k: 5, at: [6, 226.6], dir: [0, -1], idle: "calm" },
      { k: 7, at: [90, 143.5], dir: [0, -1], idle: "calm" },
      { k: 9, at: [-50.6, 150], dir: [-1, 0], idle: "peace" },
      { k: 10, at: [72, 228], dir: [0, -1], idle: "hips" },
    ];
    // figurantes: gente que só passeia ou trabalha nas lojas (mesmos rostos dos moradores, outras roupas e cabelos)
    {
      const HAIRS = ["short", "long", "bun", "cap", "afro", "bob", "spiky", "taper", "long", "bald"];
      const HC = [0x1b1210, 0x2b170c, 0x6a3a1a, 0xc88a3a, 0x1b1530, 0x8a5a2a, 0xd84a8a, 0x2a1a10];
      const TOPS = [0x2457c8, 0xe0302b, 0x1fae5a, 0xffd23f, 0xff8fc8, 0x8c5cff, 0xf5f1e6, 0x1b1530, 0xff8a1f, 0x3fd0ff, 0x7a4a9a, 0x2a8a7a];
      const PANTS = [0x2b3a7a, 0x3a3a52, 0x5a4a3a, 0x1b1a22, 0x6a6a7a, 0xd8cbb0, 0x2f6fd8];
      const dk = (c) => (((c >> 16) & 255) * 0.78) << 16 | (((c >> 8) & 255) * 0.78) << 8 | ((c & 255) * 0.78);
      // cada figurante ganha um jeito de vestir (camiseta larga, jaqueta, camisa xadrez, moletom, avental),
      // chapéu ou boné de cor própria, óculos escuros às vezes e altura um pouco diferente
      const HATS = [0xe8c878, 0x22202a, 0xf4f1ea, 0x6a4a2a, 0x2457c8];
      const CAPS = [0xe0302b, 0x2457c8, 0x1b1530, 0x1fae5a, 0xffd23f, 0xf5f1e6];
      const PRINTS = [undefined, "cloud", "dollar", "nerd", undefined, undefined];
      for (let i = 0; i < 52; i++) {
        const src = ART.LOOKS["npc" + ((i * 5 + 3) % 12)], top = TOPS[(i * 7 + 2) % TOPS.length];
        const old = src.npc && src.npc.old, kind = (i * 7 + 3) % 6;
        let hairStyle = old ? src.hairStyle : HAIRS[(i * 3 + 1) % HAIRS.length];
        const hat = !old && i % 9 === 4 ? "hat" : !old && i % 7 === 2 ? "cap" : null;
        if (hat) hairStyle = hat;
        const L = Object.assign({}, src, {
          name: "", hairStyle, hair: old ? src.hair : HC[(i * 5) % HC.length], hatCol: hat === "hat" ? HATS[i % HATS.length] : undefined, hatBand: hat === "hat" ? TOPS[(i + 3) % TOPS.length] : undefined, capC: CAPS[i % CAPS.length],
          top, top2: dk(top), pants: PANTS[(i * 5 + 1) % PANTS.length], apron: kind === 5 && i >= 18 ? TOPS[(i + 4) % TOPS.length] : undefined, sleeve: i % 3 ? "short" : "long",
          scale: (src.scale || 0.92) * (0.94 + ((i * 13) % 7) * 0.02),
        });
        if (kind === 0) Object.assign(L, { tee: "loose", print: PRINTS[i % PRINTS.length] });
        else if (kind === 1) Object.assign(L, { jacket: true, inner: TOPS[(i * 3 + 5) % TOPS.length], top: [0x3a3a46, 0x6a3e22, 0x1f3a6a, 0x2a2a2a][i % 4], sleeve: "long" });
        else if (kind === 2) Object.assign(L, { jacket: true, flannel: true, inner: 0xf5f1e6, sleeve: "long" });
        else if (kind === 3) Object.assign(L, { hood: true, sleeve: "long" });
        else if (kind === 4) Object.assign(L, { belt: true, tee: "loose" });
        L.top2 = dk(L.top);
        if (!old && i % 5 === 3) L.shades = true;
        ART.LOOKS["fig" + i] = L;
      }

      // calçadas por onde eles andam (anel da cidade velha, quadra da prefeitura, Av. Brasil e R. São Pedro)
      const W = [
        [[-48.6, -42.6], [46.6, -42.6], [46.6, 42.6], [-48.6, 42.6]],
        [[-48.6, 110.4], [34.4, 110.4], [34.4, 198.6], [-48.6, 198.6]],
        [[-98, 210.4], [110, 210.4]],
        [[-48.6, -98], [-48.6, 298]],
        [[-98, 42.6], [-50, 42.6]],
        [[110, 110.4], [36, 110.4]],
        [[-37.2, -102], [-37.2, -198.6], [34.8, -198.6], [34.8, -102]],
        [[-98, -199.2], [-49, -199.2]],
        [[4.2, -104], [4.2, -171]],
      ];
      const plan = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 6, 6, 6, 7, 8];
      plan.forEach((w, i) => {
        let path = W[w].slice();
        const loop = path.length > 2;
        if (loop && i % 2) path = path.reverse();
        NPC_DEF.push({ look: "fig" + i, path, loop, sp: 1.0 + ((i * 37) % 10) / 20, seg0: loop ? i % path.length : 0, u0: ((i * 0.37) % 1), extra: 1 });
      });
      // atendentes nas portas das lojas abertas
      const IDL = ["calm", "hips", "boss", "peace", "shy"];
      (L.shops || []).slice(0, 12).forEach((sh, i) => NPC_DEF.push({ look: "fig" + (18 + i), at: [sh.x, sh.z], dir: [sh.nx, sh.nz], idle: IDL[i % IDL.length], extra: 1 }));
      // vida de interior: gente sentada na cadeira de fio na calçada, rodinhas de conversa,
      // criançada brincando e gente esperando o circular no ponto
      let fi = 30;
      const P = (at, dir, idle, chair) => NPC_DEF.push({ look: "fig" + (fi++ % 52), at, dir, idle, chair, extra: 1 });
      // Ladeira: posições escritas como no projeto (z 300..440) e espelhadas pro sul (z' = 200 - z)
      const PL = (at, dir, idle, chair) => P([at[0], 200 - at[1]], [dir[0], -dir[1]], idle, chair);
      P([-88, 43.2], [0, -1], "sit", 1); P([-86.9, 43.2], [0.3, -1], "sit", 1); P([-70, 43.2], [0, -1], "sit", 1);
      PL([-36.75, 320], [-1, 0], "sit", 1); PL([-36.75, 321.1], [-1, 0.3], "sit", 1); PL([-36.75, 352], [-1, 0], "sit", 1);
      PL([34.75, 330], [1, 0], "sit", 1); PL([34.75, 362], [1, 0], "sit", 1);
      PL([-80, 398.8], [0, 1], "sit", 1); PL([-78.9, 398.8], [-0.3, 1], "sit", 1); PL([80, 398.8], [0, 1], "sit", 1);
      P([-4.6, 130.6], [1, 0], "chat"); P([-3.0, 130.6], [-1, 0], "chat");
      PL([-0.8, 393.5], [1, 0.2], "chat"); PL([0.7, 393.8], [-1, -0.1], "chat"); PL([0, 392.6], [0, 1], "calm");
      P([70, 141.5], [1, 0], "chat"); P([71.4, 141.5], [-1, 0], "chat");
      PL([-10, 377], [0, 1], "bounce"); PL([-8.6, 377.4], [0, -1], "bounce"); P([2.6, 139.5], [-1, 0], "bounce"); P([-56, 43.0], [0, -1], "bounce");
      // Dudu na porta da lan house e o Seu Vavá na loja de discos
      NPC_DEF.push({ look: "dudu", at: [-27.4, 43.1], dir: [0, -1], idle: "bounce", extra: 1 });
      NPC_DEF.push({ look: "vava", at: [-18.2, 43.1], dir: [0, -1], idle: "calm", extra: 1 });
      for (const [x, z, y] of L.stops || []) { P([x - 2.6, z - 0.1], [0, z > 300 ? 1 : -1], "calm"); P([x + 0.4, z + 0.05], [0, z > 300 ? 1 : -1], "sit", 0); }
    }
    // cadeira de fio (aquela de área, colorida)
    const chairG = (() => {
      const m = new Mesh(), fr = hex(0xc8ccd6), cols = [0xe0302b, 0x2457c8, 0xffd23f, 0x1fae5a].map(hex);
      for (const sz of [-0.24, 0.24]) {
        m.tube([0.22, 0, sz], [0.18, 0.42, sz], 0.018, 0.018, 4, fr);
        m.tube([-0.22, 0, sz], [-0.2, 0.42, sz], 0.018, 0.018, 4, fr);
        m.tube([0.18, 0.42, sz], [-0.2, 0.42, sz], 0.018, 0.018, 4, fr);
        m.tube([-0.2, 0.42, sz], [-0.36, 0.95, sz], 0.018, 0.018, 4, fr);
      }
      for (let k = 0; k < 6; k++) { const x = 0.16 - k * 0.07; m.box(x - 0.02, 0.41, -0.24, x + 0.02, 0.435, 0.24, cols[k % 4]); }
      for (let k = 0; k < 7; k++) { const t = k / 6, x = -0.2 - t * 0.16, y = 0.47 + t * 0.46; m.box(x - 0.015, y - 0.02, -0.24, x + 0.015, y + 0.02, 0.24, cols[(k + 1) % 4]); }
      return Rn.upload(m);
    })();
    const NPCS = NPC_DEF.map((d, i) => {
      const look = ART.LOOKS[d.look || "npc" + d.k], r = ART.makeRig(Rn, look), body = r.objs[0];
      objs.push(body);
      if (d.chair) {
        const yaw = Math.atan2(-d.dir[1], d.dir[0]), gy = H(d.at[0], d.at[1]);
        add(chairG, M.mul(M.T(d.at[0] - Math.cos(yaw) * 0.04, gy, d.at[1] + Math.sin(yaw) * 0.04), M.RY(yaw)));
      }
      let p0 = d.at || d.path[0];
      if (d.path && d.seg0 != null) { const A = d.path[d.seg0], B = d.path[(d.seg0 + 1) % d.path.length]; p0 = [A[0] + (B[0] - A[0]) * d.u0, A[1] + (B[1] - A[1]) * d.u0]; }
      const n = { d, look, rig: r, body, x: p0[0], z: p0[1], seg: d.seg0 || 0, u: d.u0 || 0, dirS: 1, ph: i * 1.7, yaw: 0, wait: 0, name: look.name };
      n.ob = { x: n.x, z: n.z, r: 0.32, y1: 0 };
      n.yaw = d.dir ? Math.atan2(-d.dir[1], d.dir[0]) : 0;
      return n;
    });
    function npcFrame(dt, t) {
      const e = cam.eye;
      for (const n of NPCS) {
        const far = Math.hypot(n.x - e[0], n.z - e[2]);
        n.body.hidden = far > 85;
        if (far > 85) continue;
        const d = n.d, look = n.look;
        let pose;
        if (d.path) {
          // segue o caminho; espera se o skatista estiver bem na frente
          const P = d.path, a = P[n.seg], b = P[(n.seg + 1) % P.length];
          const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L2, dz = (b[1] - a[1]) / L2;
          const fx = n.dirS * dx, fz = n.dirS * dz;
          // morador com missão para quando você chega perto devagar (pra dar pra conversar)
          const talk = d.k != null && !d.extra && Math.hypot(S.x - n.x, S.z - n.z) < 3.6 && S.speed < 4.5;
          const close = talk || Math.hypot(S.x - n.x - fx * 0.9, S.z - n.z - fz * 0.9) < 1.1;
          n.talk = talk;
          if (!close) {
            n.u += (d.sp * dt * n.dirS) / L2;
            n.ph += d.sp * dt * 5.2;
          }
          if (n.u > 1) { if (d.loop) { n.seg = (n.seg + 1) % P.length; n.u -= 1; } else if (n.seg + 2 < P.length) { n.seg++; n.u -= 1; } else { n.u = 1; n.dirS = -1; } }
          if (n.u < 0) { if (n.seg > 0) { n.seg--; n.u += 1; } else { n.u = 0; n.dirS = 1; } }
          const A = P[n.seg], B = P[(n.seg + 1) % P.length];
          n.x = A[0] + (B[0] - A[0]) * n.u;
          n.z = A[1] + (B[1] - A[1]) * n.u;
          const want = n.talk ? Math.atan2(-(S.z - n.z), S.x - n.x) : Math.atan2(-fz, fx);
          let dd = want - n.yaw;
          while (dd > Math.PI) dd -= Math.PI * 2;
          while (dd < -Math.PI) dd += Math.PI * 2;
          n.yaw += dd * Math.min(1, dt * 6);
          const sw = close ? 0 : Math.sin(n.ph);
          pose = { stand: 1, walk: 1, px: 0, py: 0.94, pz: 0, lean: 0.05 + (look.stoop || 0), twist: sw * 0.07, hy: 0, hp: 0.04, fxF: sw * 0.2, fxB: -sw * 0.2, fzF: 0.1, fzB: -0.1, lf: close ? 0 : Math.max(0, Math.cos(n.ph)) * 0.07, lb: close ? 0 : Math.max(0, -Math.cos(n.ph)) * 0.07, hF: [-sw * 0.18, 0.93, 0.27], hB: [sw * 0.18, 0.93, -0.27] };
        } else {
          pose = Object.assign({}, CHARS.IDLE[d.idle](t + n.ph));
          pose.lean += look.stoop || 0;
          // vira o rosto pro skatista quando ele chega perto
          if (far < 6) pose.hy = Math.max(-0.9, Math.min(0.9, -(Math.atan2(-(S.z - n.z), S.x - n.x) - n.yaw)));
        }
        const gy = H(n.x, n.z);
        n.rig.pose(M.mul(M.T(n.x, gy - 0.1, n.z), M.RY(n.yaw)), pose);
        n.ob.x = n.x; n.ob.z = n.z; n.ob.y1 = gy + 1.6;
      }
    }

    // ---------- missões dos moradores e desafios de cada skatista ----------
    const FLIP_N = new Set([...Object.values(FLIPS).map((f) => f.name), ...Object.values(SK_FLIP)]);
    const near = (e, x, z, r) => Math.hypot(e.x - x, e.z - z) < r;
    const clipHas = (c, f) => (c.ev || []).some(f);
    let jSelfies = 0;
    try { jSelfies = +localStorage.getItem("plaza-selfies-julie") || 0; } catch (e) {}
    // relógio do jogo e registro dos pontos (pra desafios de "some X pontos em Y segundos")
    let NOW = 0;
    const PTS = [];
    const ptsIn = (win, f) => PTS.filter((p) => NOW - p.t <= win && (!f || f(p))).reduce((a, p) => a + p.pts, 0);
    const FLIP_SORT = () => [...FLIP_N].sort((a, b) => b.length - a.length);
    const baseFlip = (n) => (FLIP_N.has(n) ? n : FLIP_SORT().find((f) => n.endsWith(" " + f)) || null);
    const fmt = (n) => Math.floor(n).toLocaleString("pt-BR");
    const recTricks = () => (REC ? distinctTricks({ ev: REC.events }) : 0);
    const distinctTricks = (c) => new Set((c.ev || []).filter((e) => e.type === "trick" && !e.name.startsWith("GAP")).map((e) => e.name)).size;
    // k = morador que pede; check(e) recebe cada evento do jogo
    const MISSIONS = [
      { k: 3, title: "Desça a escadaria da prefeitura", line: "Aqui não é pista, hein... Brincadeira. Se descer a escadaria da prefeitura de uma vez, eu finjo que não vi.", check: (e) => e.type === "gap" && e.name === "ESCADARIA DA PREFEITURA" },
      { k: 1, title: "Deslize na borda do chafariz", line: "Meu neto jurava que dava pra deslizar na borda do chafariz. Me mostra, querido?", check: (e) => e.type === "grind" && e.rail === "borda do chafariz" },
      { k: 6, title: "Ache as 5 bolinhas de gude (60 s)", line: "Perdi minhas bolinhas de gude pela feira! São cinco. Me ajuda a achar rapidinho?", time: 60, items: [[-21.5, 221], [0.5, 229], [12, 237.5], [-10, 213], [24, 221]] },
      { k: 2, title: "Deslize em cima de uma banca da feira", line: "Ô, skatista! Faz uma manobra em cima da minha banca que eu te dou uma laranja!", check: (e) => e.type === "grind" && e.rail === "banca da feira" },
      { k: 0, title: "Pule por cima do chafariz", line: "No meu tempo a molecada pulava o chafariz inteiro de bicicleta. E você, pula?", check: (e) => e.type === "gap" && e.name === "SOBRE O CHAFARIZ" },
      { k: 7, title: "Deslize no trilho do trem", line: "O trem não passa mais aqui faz tempo... Desliza no trilho pra mim, pra eu lembrar do barulho.", check: (e) => e.type === "grind" && e.rail === "trilho do trem" },
      { k: 10, title: "Some 3.000 pontos no posto (60 s)", line: "Movimento tá fraco hoje. Faz 3.000 pontos aqui no posto em um minuto pra animar?", time: 60, score: 3000, where: (e) => e.x > 46 && e.x < 112 && e.z > 210 && e.z < 247 },
      { k: 9, title: "Deslize no travessão do gol", line: "Aposto um pastel que você não desliza no travessão do gol.", check: (e) => e.type === "grind" && e.rail === "travessão do gol" },
      { k: 8, title: "Tire uma foto sua na estação", line: "Tô montando um zine sobre a cidade. Tira uma foto sua aqui na estação? (F abre a câmera)", check: (e) => e.type === "photo" && e.x > 46 && e.z > 108 && e.z < 162 },
      { k: 4, title: "Filme 3 manobras diferentes", line: "Grava um vídeo com três manobras diferentes pro meu fotolog! (R liga a filmadora)", check: (e) => e.type === "clip" && distinctTricks(e.clip) >= 3 },
      { k: 11, title: "Pule do teto do vagão", line: "Se você pular lá do teto do vagão, eu rezo pelos seus joelhos, meu filho.", check: (e) => e.type === "gap" && e.name === "TETO DO VAGÃO" },
      { k: 5, title: "Leve o pão pra Dona Cida (90 s)", line: "Leva esse pão quentinho pra Dona Cida? Ela tá passeando em volta da praça da prefeitura. Corre que esfria!", time: 90, deliver: 1 },
    ];
    // desafios de cada skatista: ok(e) conclui; score = some X pontos dentro de "win" segundos;
    // prog() mostra o andamento no canto da tela; hint diz como fazer
    const DESAFIOS = {
      kf: [
        { t: "Some 4.000 pontos em 60 s", hint: "emende manobras: cada combo soma", score: 4000, win: 60 },
        { t: "Grave um vídeo com 4 manobras diferentes", hint: "R liga a filmadora · R de novo salva", ok: (e) => e.type === "clip" && distinctTricks(e.clip) >= 4, prog: () => (REC ? [recTricks(), 4] : null) },
        { t: "Filme um gap na cidade nova", at: [0, 163], hint: "R grava · escadaria da prefeitura, chafariz, vagão", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "gap" && v.z > 100) },
        { t: "Selfie à noite em frente à prefeitura", at: [-1, 150], hint: "Hora: Noite (menu) · F abre a câmera · Espaço tira", ok: (e) => e.type === "photo" && e.night > 0.5 && e.view === "selfie" && near(e, -1, 155, 30) },
        { t: "Tire 4 selfies com a Julie, cada uma com uma pose", hint: "pare perto dela e aperte F · cada foto ela muda a pose", ok: (e) => e.type === "photo" && e.julie && jSelfies >= 4, prog: () => [Math.min(4, jSelfies), 4] },
      ],
      manu: [
        { t: "Some 3.500 pontos em 60 s", hint: "manobras na rampa rendem mais", score: 3500, win: 60 },
        { t: "Grave uma Parada de Mão na rampa", at: [0, -23], hint: "R grava · no alto da rampa segure L", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "trick" && v.name === "Parada de Mão") },
        { t: "Grave um grind na borda do chafariz", at: [-1, 136], hint: "R grava · K em cima da borda do chafariz", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "grind" && v.rail === "borda do chafariz") },
        { t: "Selfie no meio da feira", at: [-4, 226], hint: "F abre a câmera · Espaço tira", ok: (e) => e.type === "photo" && e.view === "selfie" && near(e, -4, 226, 22) },
      ],
      kaua: [
        { t: "Some 5.000 pontos em 60 s", hint: "flip + grind + manual no mesmo combo", score: 5000, win: 60 },
        { t: "Grave um flip e um grind no mesmo vídeo", hint: "R grava · J flip · K grind", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "grind") && clipHas(e.clip, (v) => v.type === "trick" && baseFlip(v.name)) },
        { t: "Foto de amigo no campo de várzea", at: [-75, 154], hint: "F câmera · V troca pra AMIGO · Espaço tira", ok: (e) => e.type === "photo" && e.view === "amigo" && near(e, -75, 154, 32) },
      ],
      gabi: [
        { t: "Foto no campo de várzea com o céu de tarde", at: [-75, 154], hint: "Hora: Fim de tarde · F câmera · Espaço tira", ok: (e) => e.type === "photo" && near(e, -75, 154, 32) && e.night < 0.4 },
        { t: "Grave um grind no trilho do trem", at: [78, 130.5], hint: "R grava · K no trilho, na estação", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "grind" && v.rail === "trilho do trem") },
        { t: "Grave 20 segundos de rolê sem cair", hint: "R grava · se cair, recomeça", ok: (e) => e.type === "clip" && e.clip.len >= 20 && !clipHas(e.clip, (v) => v.type === "bail"), prog: () => (REC ? [REC.events.some((v) => v.type === "bail") ? 0 : Math.floor(REC.t), 20, "s"] : null) },
        { t: "Some 3.000 pontos em 60 s", hint: "sem pressa, só não para", score: 3000, win: 60 },
      ],
      kauane: [
        { t: "Some 5.000 pontos em 45 s", hint: "rápido e sem cair", score: 5000, win: 45 },
        { t: "Filme a escadaria da prefeitura", at: [0, 163], hint: "R grava · desça a escadaria pulando", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "gap" && v.name === "ESCADARIA DA PREFEITURA") },
        { t: "Selfie debaixo de chuva", hint: "Chuva: Chovendo (menu) · F câmera · Espaço tira", ok: (e) => e.type === "photo" && e.view === "selfie" && e.rain > 0.4 },
      ],
      julie: [
        { t: "Mande um Hardflip", hint: "no ar: J + W", ok: (e) => e.type === "trick" && baseFlip(e.name) === "Hardflip" },
        { t: "Grind no corrimão da prefeitura", at: [0, 163], hint: "K em cima do corrimão da escadaria", ok: (e) => e.type === "grind" && (e.rail === "corrimão da prefeitura" || e.rail === "corrimão do meio") },
        { t: "Some 6.000 pontos em 60 s", hint: "combo grande ou vários seguidos", score: 6000, win: 60 },
        { t: "Filme um Varial Kickflip", hint: "R grava · no ar: J + A", ok: (e) => e.type === "clip" && clipHas(e.clip, (v) => v.type === "trick" && baseFlip(v.name) === "Varial Kickflip") },
        { t: "Selfie à noite na estação", at: [70, 141], hint: "Hora: Noite (menu) · F câmera · Espaço tira", ok: (e) => e.type === "photo" && e.view === "selfie" && e.night > 0.5 && e.x > 46 && e.z > 115 && e.z < 162 },
      ],
    };
    for (const k in DESAFIOS) for (const c of DESAFIOS[k]) if (c.score) {
      c.ok = (e) => e.type === "combo" && ptsIn(c.win) >= c.score;
      c.prog = () => [ptsIn(c.win), c.score, "pts"];
    }
    // celebração na tela + fumacinha colorida em volta do skatista
    function celebrate(kind, title, sub) {
      sfx.goal();
      // anel de fumacinha colorida subindo em volta do skatista
      puffs.forEach((p, i) => {
        const an = (i / puffs.length) * Math.PI * 2;
        p.hidden = false;
        p.life = 0.7 + Math.random() * 0.3;
        p.p = [S.x + Math.cos(an) * 0.7, S.y + 0.4, S.z + Math.sin(an) * 0.7];
        p.v = [Math.cos(an) * 1.6, 2.6 + Math.random() * 1.6, Math.sin(an) * 1.6];
      });
      ui.win && ui.win({ kind, title, sub });
    }
    let mDone = {}, dDone = {};
    try { mDone = JSON.parse(localStorage.getItem("plaza-missoes") || "{}"); dDone = JSON.parse(localStorage.getItem("plaza-desafios") || "{}"); } catch (e) {}
    const saveM = () => { try { localStorage.setItem("plaza-missoes", JSON.stringify(mDone)); localStorage.setItem("plaza-desafios", JSON.stringify(dDone)); } catch (e) {} };
    let MA = null, offer = null;
    const npcOf = (k) => NPCS.find((n) => n.d.k === k);
    // "!" amarelo em cima de quem tem missão
    const markM = new Mesh();
    markM.box(-0.07, 0.25, -0.07, 0.07, 0.75, 0.07, hex(0xffd23f), { m: 2 });
    markM.box(-0.07, 0, -0.07, 0.07, 0.14, 0.07, hex(0xffd23f), { m: 2 });
    const markG = Rn.upload(markM);
    const marks = MISSIONS.map(() => add(markG, M.I(), { hidden: true }));
    const itemG = Rn.upload(new Mesh().ball([0, 0, 0], 0.16, hex(0x3fd0ff), 2, 8, 5));
    const items = Array.from({ length: 5 }, () => add(itemG, M.I(), { hidden: true }));
    function emit(type, d) {
      const e = Object.assign({ type, x: S.x, z: S.z, t: REC ? REC.t : 0 }, d);
      if (REC && type !== "clip") REC.events.push(e);
      if (type === "combo") { PTS.push({ t: NOW, pts: e.pts, x: e.x, z: e.z }); if (PTS.length > 300) PTS.shift(); }
      if (MA && MA.m.check && MA.m.check(e)) missionDone();
      if (MA && MA.m.score && type === "combo" && (!MA.m.where || MA.m.where(e))) { MA.pts += e.pts; if (MA.pts >= MA.m.score) missionDone(); }
      storyEvent(e);
      const key = lookKey(), list = DESAFIOS[key];
      if (list) list.forEach((c, i) => {
        const id = key + i;
        if (!dDone[id] && c.ok(e)) {
          dDone[id] = 1;
          saveM();
          const left = list.filter((_, j) => !dDone[key + j]).length;
          celebrate("DESAFIO CONCLUÍDO", c.t, left ? `${look.name}: faltam ${left}` : `${look.name}: todos os desafios feitos!`);
          ui.mission && ui.mission("challenge", { t: c.t, who: look.name });
        }
      });
    }
    function missionDone() {
      const m = MA.m;
      mDone[MISSIONS.indexOf(m)] = 1;
      saveM();
      S.score += 1000;
      celebrate("MISSÃO CUMPRIDA", m.title.replace(/ \(\d+ s\)$/, ""), `${npcOf(m.k).name} agradece · +1.000`);
      items.forEach((o) => (o.hidden = true));
      ui.mission && ui.mission("done", { title: m.title, who: npcOf(m.k).name });
      MA = null;
    }
    const curChal = () => { const key = lookKey(), list = DESAFIOS[key] || []; const i = list.findIndex((_, j) => !dDone[key + j]); return i < 0 ? null : list[i]; };
    const cMark = add(Rn.upload((() => { const m = new Mesh(); m.box(-0.09, 0.3, -0.09, 0.09, 0.95, 0.09, hex(0xff4fa3), { m: 2 }); m.box(-0.09, 0, -0.09, 0.09, 0.18, 0.09, hex(0xff4fa3), { m: 2 }); return m; })()), M.I(), { hidden: true });
    function trackFrame() {
      const cc = curChal();
      cMark.hidden = !(cc && cc.at) || !!CUT || !!PH;
      if (!cMark.hidden) cMark.mo = M.mul(M.T(cc.at[0], H(cc.at[0], cc.at[1]) + 2.6 + Math.sin(NOW * 3) * 0.12, cc.at[1]), M.RY(NOW * 2));
      const key = lookKey(), list = DESAFIOS[key] || [];
      const i = list.findIndex((_, j) => !dDone[key + j]);
      if (i < 0) return ui.track && ui.track(null);
      const c = list[i], pr = c.prog && c.prog();
      ui.track && ui.track({ n: i + 1, of: list.length, t: c.t, hint: c.hint, prog: pr ? (pr[2] === "pts" ? `${fmt(Math.min(pr[0], pr[1]))}/${fmt(pr[1])}` : `${pr[0]}/${pr[1]}${pr[2] === "s" ? " s" : ""}`) : null, pct: pr ? Math.min(1, pr[0] / pr[1]) : null });
    }
    function missionFrame(dt, t) {
      // marcadores e oferta quando o skatista para perto
      MISSIONS.forEach((m, i) => {
        const n = npcOf(m.k), o = marks[i];
        o.hidden = !!mDone[i] || n.body.hidden || (MA && MA.m === m && !m.deliver);
        if (!o.hidden) o.mo = M.mul(M.T(n.x, H(n.x, n.z) + 2.05 * (n.look.scale || 1) + Math.sin(t * 3 + i) * 0.08, n.z), M.RY(t * 2));
      });
      // dá pra conversar com qualquer morador do "!" amarelo, mesmo no meio de outra missão (aí troca)
      if (!SA && !soffer && S.running && !PH && !REC && !CUT) {
        let best = null;
        MISSIONS.forEach((m, i) => { if (mDone[i] || (MA && MA.m === m)) return; const n = npcOf(m.k), d = Math.hypot(n.x - S.x, n.z - S.z); if (d < 3.2 && Math.abs(S.y - H(n.x, n.z)) < 1.6 && (!best || d < best.d)) best = { m, n, d }; });
        if (best && S.speed < 4 && (!offer || offer.m !== best.m)) { offer = best; ui.mission && ui.mission("offer", { who: best.n.name, line: best.m.line, title: best.m.title + (MA ? " (troca a missão atual)" : "") }); }
        if (offer && (!best || best.m !== offer.m)) { offer = null; ui.mission && ui.mission("hide"); if (MA) ui.mission && ui.mission("start", { title: MA.m.title }); }
      }
      if (!MA) return;
      const m = MA.m;
      if (m.time) {
        MA.left -= S.running ? dt : 0;
        if (MA.left <= 0) { say("MISSÃO FALHOU", 2, true); sfx.nocan(); ui.mission && ui.mission("fail", { title: m.title }); items.forEach((o) => (o.hidden = true)); MA = null; return; }
      }
      if (m.items) {
        MA.got.forEach((g, i) => {
          const o = items[i];
          if (g) return (o.hidden = true);
          const [x, z] = m.items[i], y = H(x, z) + 0.55 + Math.sin(t * 3 + i) * 0.1;
          o.hidden = false;
          o.mo = M.T(x, y, z);
          if (Math.hypot(S.x - x, S.y + 0.6 - y, S.z - z) < 1.3) { MA.got[i] = true; sfx.can(); say(`BOLINHA ${MA.got.filter(Boolean).length}/5`, 1); }
        });
        if (MA.got.every(Boolean)) return missionDone();
      }
      if (m.deliver != null) {
        const n = npcOf(m.deliver);
        if (Math.hypot(n.x - S.x, n.z - S.z) < 2.4) return missionDone();
      }
      ui.mission && ui.mission("tick", { title: m.title, left: m.time ? MA.left : null, prog: m.items ? `${MA.got.filter(Boolean).length}/5` : m.score ? `${fmt(MA.pts)}/${fmt(m.score)}` : null });
    }
    // lugares onde dá pra entrar: lan house (minigames) e loja de discos (ouvir álbuns)
    // onde a turma se encontra na pista (a cena da chuva de meteoros usa a pista da cidade com essa origem)
    const MET_O = [2, 10.5];
    // garagem do Betão (ensaio da Raízes): na calçada do leste, do lado da pista
    const GAR_AT = [32.8, -18];
    const PLACES = [
      { id: "lan", at: [-30, 42.4], who: "Dudu da Lan", line: "E aí, mano! Bora jogar um pouco? Pra vocês a ficha é por minha conta... só não conta pro meu chefe, kkkk.", title: "Entrar na Lan House" },
      { id: "sorveteria", at: [15.5, 42.4], who: "Neide da Sorveteria", line: "Entra que tá fresquinho aqui dentro! Hoje o flocos tá caprichado.", title: "Entrar na Sorveteria Pinguim" },
      { id: "festa", at: [27, 42.4], who: "Lucas (DJ Luskinha)", line: "Chega mais! A festa tá começando... hoje o som vai ser pesado, só pedrada dos anos 90!", title: "Entrar no Aloha Club" },
      { id: "meteoros", at: [MET_O[0], MET_O[1] + 0.7], who: "Recado da turma", line: "Hoje à noite tem chuva de meteoros aqui na pista! Cada grupinho traz um pano. O Lucas leva o rádio com a fita que o Vavá gravou.", title: "Ver a chuva de meteoros com a turma" },
      { id: "garagem", at: GAR_AT, who: "Betão (Raízes)", line: "Ensaio da Raízes rolando aqui na garagem! Só entra quem é da banda.", title: "Entrar na garagem do Betão" },
      { id: "discos", at: [-20.5, 42.4], who: "Seu Vavá dos Discos", line: "Chegou coisa nova! Pode escutar à vontade na cabine, só não risca meus vinis, hein.", title: "Entrar na Vavá Discos" },
    ];
    let poffer = null;
    function placeFrame() {
      const iceOn = SA && SA.def.kind === "ice";
      if ((SA && !iceOn) || soffer || PH || REC || CUT || offer) { if (poffer && (offer || soffer)) poffer = null; return; }
      const manu = /^manu/.test(lookKey() || "");
      const band = /^(kf|gabi)$/.test((lookKey() || "").replace(/_.*/, ""));
      const p = PLACES.find((q) => (!iceOn || q.id === "sorveteria") && !(manu && q.id === "festa") && !(q.id === "garagem" && !band) && Math.hypot(S.x - q.at[0], S.z - q.at[1]) < 2.4) || null;
      if (manu && Math.hypot(S.x - 27, S.z - 42.4) < 2.4 && S.speed < 4) { if (!placeFrame.mn) { placeFrame.mn = 1; say("A MANU PREFERE FICAR EM CASA (VIDEOGAME E SORVETE)", 2.6, true); } } else placeFrame.mn = 0;
      if (p && S.speed < 4 && poffer !== p) { poffer = p; ui.mission && ui.mission("offer", { who: p.who, line: p.line, title: p.title, place: 1 }); }
      if (!p && poffer) { poffer = null; ui.mission && ui.mission("hide"); if (MA) ui.mission && ui.mission("start", { title: MA.m.title }); }
    }
    // ---------- dentro das lojas: desce do skate e anda a pé ----------
    let IN = null, inTex = null, inCv = null, inAlbs = null;
    const ROOMS = {};
    const noteG = Rn.upload(new Mesh().ball([0, 0, 0], 0.035, hex(0xff4fa3), 2, 6, 4, { sy: 0.8 }).box(0.022, 0, -0.006, 0.034, 0.13, 0.006, hex(0xff4fa3), { m: 2 }).box(0.022, 0.1, -0.006, 0.08, 0.13, 0.006, hex(0xff4fa3), { m: 2 }), { outline: false });
    // par de patins da Manu (fica na porta enquanto ela anda de chinelo lá dentro)
    const skatePropG = (() => {
      const m = new Mesh(), L = ART.LOOKS.manu || {}, boot = hex(L.shoe || 0xff7ac0), trim = hex(L.shoe2 || 0xffffff);
      for (const [x, z, r] of [[0.84, 0.3, 0.25], [1.06, 0.38, -0.15]]) {
        m.tf = M.mul(M.T(x, 0, z), M.RY(Math.PI / 2 + r));
        m.box(-0.13, 0.05, -0.045, 0.17, 0.072, 0.045, hex(0xd5dbe8), { m: 1 });
        for (const wx of [-0.08, 0.12]) for (const wz of [-0.05, 0.05]) m.tube([wx, 0.036, wz - 0.02], [wx, 0.036, wz + 0.02], 0.036, 0.036, 7, hex(0xffd23f));
        m.box(-0.12, 0.072, -0.058, 0.16, 0.16, 0.058, boot); m.box(-0.12, 0.16, -0.056, 0.03, 0.34, 0.056, boot);
        m.box(-0.125, 0.31, -0.062, 0.035, 0.36, 0.062, trim); m.box(0.16, 0.035, -0.03, 0.21, 0.08, 0.03, hex(0xff4fa3));
        for (let i = 0; i < 3; i++) m.box(0.02 + i * 0.035, 0.16 + i * 0.035, -0.06, 0.04 + i * 0.035, 0.172 + i * 0.035, 0.06, trim);
      }
      m.tf = null;
      return Rn.upload(m);
    })();
    function shopAlbums() { if (!inAlbs) inAlbs = RADIO_ ? RADIO_.albums() : []; return inAlbs; }
    function roomOf(id) {
      if (ROOMS[id]) return ROOMS[id];
      if (!inCv) {
        inCv = INSIDE.makeTex(shopAlbums(), (cv) => { inTex = Rn.texture(cv, inTex); });
        inTex = Rn.texture(inCv, inTex);
      }
      const R = id === "lan" ? INSIDE.buildLan(Rn, inTex) : id === "sorveteria" ? INSIDE.buildSorveteria(Rn, inTex) : id === "festa" ? INSIDE.buildFesta(Rn, inTex) : id === "meteoros" ? INSIDE.buildMeteoros(Rn, inTex) : id === "garagem" ? INSIDE.buildGaragem(Rn, inTex) : INSIDE.buildDiscos(shopAlbums(), Rn, inTex);
      if (id === "festa") R.npcs = FESTA_CAST.map((c) => Object.assign({}, c));
      if (id === "garagem") R.npcs = GAR_CAST.map((c) => Object.assign({}, c));
      if (id === "meteoros") {
        R.npcs = MET_CAST.map((c) => Object.assign({}, c));
        // a pista de verdade: a cidade inteira desenhada por baixo, deslocada pra origem da cena (MET_O)
        const sh = M.T(-MET_O[0], 0, -MET_O[1]);
        const city = objs.slice(0, 4).map((o) => ({ g: o.g, mo: sh }));
        for (const t of L.tags) city.push({ g: t.ao.g, mo: sh, get hidden() { return t.ao.hidden; } });
        R.base = city.concat(R.base);
        R.scene.winc = L.winC;
      }
      R.npcR = R.npcs.map((d, i) => Object.assign({ rig: ART.makeRig(Rn, ART.LOOKS[d.look] || ART.LOOKS.npc0), ph: i * 1.9 }, d));
      R.scene.lights = new Float32Array(R.lights.flat());
      R.notes = Array.from({ length: 8 }, (_, i) => ({ g: noteG, mo: M.I(), hidden: true, t: i * 0.45, sp: i % 2 }));
      ROOMS[id] = R;
      return R;
    }
    const POSE = (o) => Object.assign({ stand: 1, walk: 1, px: 0, py: 0.94, pz: 0, lean: 0.04, twist: 0, hy: 0, hp: 0.04, hr: 0, roll: 0, hF: [0.04, 0.95, 0.27], hB: [0.02, 0.95, -0.27], lf: 0, lb: 0, fxF: 0, fxB: 0, fzF: 0.1, fzB: -0.1 }, o);
    const SITP = (t, o) => POSE(Object.assign({ stand: 0, walk: 0, px: -0.06, py: 0.68, lean: 0.14, hp: 0.12, hF: [0.42, 0.86, 0.13], hB: [0.42, 0.86, -0.13], fxF: 0.36, fxB: 0.36, fzF: 0.1, fzB: -0.1 }, o));
    function enterPlace(id) {
      if (id === "garagem" && !/^(kf|gabi)$/.test((lookKey() || "").replace(/_.*/, ""))) { say("O ENSAIO É SÓ PRA BANDA (K.F. E GABI)", 2.6, true); return false; }
      if (id === "festa" && /^manu/.test(lookKey() || "")) { say("A MANU PREFERE FICAR EM CASA (VIDEOGAME E SORVETE)", 2.6, true); return false; }
      const R = roomOf(id);
      if (REC) recStop();
      if (PH) photoOff();
      for (const k in keys) keys[k] = false;
      IN = { id, R, x: R.spawn[0], z: R.spawn[1], yaw: -Math.PI / 2, yawT: null, v: 0, ph: 0, spot: null, hold: false, sit: null, talk: null, li: 0, pose: POSE({}), play: null, prog: 0, ang: 0, spin: 0, armA: 0, armY: 0, carry: null, ds: {}, anim: null, needle: null, curTi: 0, lb: null, phones: false, phoneDeck: null, lounge: null, vol: 0, cam: { eye: [0, 2.5, -1.2], at: [0, 1.1, 3], fov: 1.08 }, synth: false, t: 0 };
      if (music && music.playing) { music.stop(); IN.synth = true; }
      // patins não entram na loja de discos: a Manu tira na porta e calça o chinelo
      const ck = lookKey() + "_chinelo";
      if ((id === "discos" || id === "sorveteria" || id === "meteoros") && look.skates && ART.LOOKS[ck]) { IN.skates = { prev: lookKey(), key: ck }; setLook(ck); IN.change = 0; }
      ui.inside && ui.inside("enter", { id, name: R.name, skates: !!IN.skates });
      if (id === "festa") festaEnter(R);
      if (id === "meteoros") metEnter(R);
      if (id === "garagem") garEnter(R);
      return true;
    }
    function exitPlace() {
      if (!IN) return;
      if (DJ) djExit();
      if (FS && FS.met) { metView(false); FS = null; }
      if (FS && FS.gar) { if (FS.flow) flowSet(IN.R, IN.R.dyn || {}, false); if (FS.play) ui.band && ui.band("stop"); FS = null; }
      rig.objs[0].ly = null;
      rig.objs[0].hidden = false;
      const p = PLACES.find((q) => q.id === IN.id);
      // sai na calçada olhando pro lado (a câmera fica na calçada, não dentro da loja)
      Object.assign(S, { x: p.at[0] + 0.6, z: p.at[1] - 1.0, head: Math.PI / 2, camYaw: Math.PI / 2, speed: 0, vy: 0, mode: "ground", air: null, grind: null, man: null, hop: null });
      S.y = H(S.x, S.z);
      cam.eye = [S.x - 4, S.y + 2.4, S.z + 0.6]; cam.at = [S.x + 2, S.y + 1, S.z];
      if (IN.skates && lookKey() === IN.skates.key) setLook(IN.skates.prev);
      rig.board.hidden = !!look.skates;
      if (IN.synth && music && !music.playing && !opt.noMusic) music.start();
      const id = IN.id;
      IN = null;
      poffer = p;
      ui.inside && ui.inside("exit", { id });
    }
    function blockedIn(x, z) {
      if (IN.R.id === "festa") return festaBlocked(x, z);
      const RW = IN.R.W - 0.28, RD = IN.R.D - 0.28;
      if (x < -RW || x > RW || z < 0.28 || z > RD) return true;
      const r = 0.27;
      for (const [x0, z0, x1, z1] of IN.R.solids) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return true;
      for (const n of IN.R.npcR) if (!n.off && !n.hide && !((n.y || 0) > 1) && Math.hypot(x - n.x, z - n.z) < 0.5) return true;
      // portas das cabines: fechada tranca a frente; aberta fica pra fora, do lado da dobradiça
      for (const b of IN.R.booths || []) {
        const d = b.door, Q = d.a < 0.6 ? [b.bx - b.w, b.z0 - 0.06, b.bx + b.w, b.z0 + 0.06] : [b.bx - b.w - 0.25, b.z0 - 1.1, b.bx - b.w + 0.02, b.z0 - 0.02];
        if (x > Q[0] - r && x < Q[2] + r && z > Q[1] - r && z < Q[3] + r) return true;
      }
      return false;
    }
    const boothAt = (x, z) => (IN.R.booths || []).find((b) => Math.abs(x - b.bx) < b.w && z > b.z0 && z < b.z1);
    // abre/fecha a porta da cabine onde você está (ou da que está na sua frente)
    function doorToggle() {
      if (!IN || !IN.R.booths || IN.hold) return false;
      const b = boothAt(IN.x, IN.z) || IN.R.booths.find((q) => Math.abs(IN.x - q.bx) < 0.7 && IN.z > q.z0 - 1.3 && IN.z <= q.z0);
      if (!b) return false;
      b.open = b.open === false;
      if (b.open === false && !boothAt(IN.x, IN.z)) { b.open = true; return false; }
      IN.lb = null;
      return true;
    }
    function inInteract() {
      if (IN && IN.cut) { cutEnd(); return true; }
      if (!IN || IN.hold || IN.sit || !S.running) return false;
      const s = IN.spot;
      if (IN.R.id === "garagem" && FS && FS.gar && s && s.act !== "door") return garAct(s);
      if (IN.R.id === "meteoros" && FS && FS.met) { if (FS.view) return metShoot(); if (!(s && s.act === "door")) return metAct(s); }
      if (!s) return false;
      if (IN.R.id === "festa" && s.act !== "door") { if (s.face) IN.yawT = Math.atan2(-(s.face[1] - IN.z), s.face[0] - IN.x); return festaAct(s); }
      if (s.act === "door") {
        if (IN.carry) { IN.carry = null; vavaSay("Ô, menino! Disco só sai daqui pago, hein. Deixa que eu guardo."); return true; }
        ui.inside && ui.inside("leave");
        return true;
      }
      if (s.act === "deck") return deckInteract(s);
      if (s.act === "lounge") { IN.lounge = { c: s.chair, t: 0, from: [IN.x, IN.z, IN.yaw] }; IN.hold = true; ui.inside && ui.inside("lounge", { on: true }); return true; }
      if (s.face) IN.yawT = Math.atan2(-(s.face[1] - IN.z), s.face[0] - IN.x);
      if (s.act === "talk") {
        const L = INSIDE.LINES[s.who];
        sayIn(s.who, L[IN.li++ % L.length], 4);
        return true;
      }
      // sorveteria: pedir no balcão, pegar picolé no freezer, sentar na mesinha
      if (s.act === "order") {
        const ice = SA && SA.def.kind === "ice";
        if (IN.sayQ && IN.sayQ.length) return true;
        if (ice && !SA.phase) {
          sayIn("julie", "Pra mim, de flocos!", 2.2);
          IN.sayQ = [{ t: 2.3, who: "kf", line: "Faz dois de flocos, por favor. Deixa que eu pago." },
            { t: 2.6, who: "neide", line: "Dois de flocos, então. Aqui, ó.", give: 1 },
            { t: 2.3, who: "julie", line: "Ah, não precisava... valeu, K.F.! Da próxima é por minha conta." },
            { t: 3.0, who: "julie", line: "Bora ver o pôr do sol lá em cima da rampa?" }];
        } else if (IN.cone || IN.pop) sayIn("neide", "Termina esse primeiro, hein!");
        else {
          const F = [["flocos", 0xf8f2e6], ["chocolate", 0x5a3424], ["morango", 0xff8fb0], ["limão", 0xa8e07a], ["creme", 0xfff0a0]], f = F[(IN.li++) % F.length];
          IN.cone = { kf: 1, c: f[1] }; sfx.can();
          sayIn("neide", "Uma de " + f[0] + "? Tá na mão!");
        }
        return true;
      }
      if (s.act === "picole") {
        if (IN.cone || IN.pop) { sayIn("neide", "Termina esse primeiro, hein!"); return true; }
        IN.pop = [0xff6a6a, 0xffd23f, 0x7ae07a, 0xff9ccf, 0x8c5cff][(IN.li++) % 5]; sfx.can();
        sayIn("neide", "Pode pegar. Depois acerta ali no caixa.");
        return true;
      }
      if (s.act === "seat") {
        IN.sit = { s, t: 0, from: [IN.x, IN.z, IN.yaw], at: s.at, yaw: s.yaw, stand: false, opened: true, seat: true };
        IN.hold = true;
        ui.inside && ui.inside("lounge", { on: true, seat: true });
        return true;
      }
      if (s.act === "pc") {
        const p = s.pc;
        const at = p ? [p.cx + p.sd * 0.04, p.z] : [-2.95, 0.95];
        IN.sit = { s, t: 0, from: [IN.x, IN.z, IN.yaw], at, yaw: p ? (p.sd > 0 ? 0 : Math.PI) : Math.PI, stand: !p, opened: false };
        IN.hold = true;
        return true;
      }
      IN.hold = true;
      ui.inside && ui.inside("open", { act: s.act, fmt: s.fmt, start: s.start || 0, alb: s.alb });
      return true;
    }
    // a página fecha a tela (disco, vitrola, PC) e o skatista volta a andar
    function inRelease() {
      if (!IN) return;
      if (IN.sit) { const [x, z, y] = IN.sit.from, seat = IN.sit.seat; IN.x = x; IN.z = z; IN.yaw = y + Math.PI; IN.yawT = null; IN.sit = null; if (seat) ui.inside && ui.inside("lounge", { on: false }); }
      if (IN.lounge) { const [x, z] = IN.lounge.from; IN.x = x; IN.z = z; IN.yaw = Math.PI; IN.yawT = null; IN.lounge = null; ui.inside && ui.inside("lounge", { on: false }); }
      IN.hold = false;
      IN.spot = null;
    }
    // ângulo do braço da vitrola pra agulha cair no raio r do disco
    function armFor(r) {
      let best = 0, be = 9;
      for (let a = 0; a <= 1.3; a += 0.01) {
        const c = Math.cos(a), s = Math.sin(a), x = 0.19 + c * -0.02 + s * -0.235, z = 0.13 + -s * -0.02 + c * -0.235;
        const e = Math.abs(Math.hypot(x, z) - r);
        if (e < be) { be = e; best = a; }
      }
      return best;
    }
    // ---------- vitrolas, aparelhos de CD e o rádio: põe o disco com a mão, mexe na agulha ----------
    const progOf = (ai, ti) => { const a = shopAlbums()[ai]; if (!a) return 0; ti = Math.max(0, Math.min(a.faixas.length - 1, ti)); return a.um ? a.faixas[ti].s / a.fim : ti / a.faixas.length; };
    const deckOf = (id) => IN && IN.R.decks.find((d) => d.id === id);
    const dsOf = (id) => (IN.ds[id] = IN.ds[id] || { lp: null, cd: null, ang: 0, spin: 0, armA: 0, armY: 0, trayK: 0, drop: null });
    const WHO = { vava: "Seu Vavá", dudu: "Dudu", neide: "Neide", julie: "Julie", kf: "K.F." };
    function sayIn(who, line, t = 3.5) { IN.talk = { who, t }; ui.inside && ui.inside("say", { who: WHO[who] || who, line }); }
    function vavaSay(line) { IN.talk = { who: "vava", t: 3.5 }; ui.inside && ui.inside("say", { who: "Seu Vavá", line }); }
    // qual formato o aparelho vai usar agora (cabine tem os dois; o rádio só CD)
    function deckFmt(s, d) {
      if (s.fmt) return s.fmt;
      if (!d.TT) return "cd";
      const c = IN.carry, ds = dsOf(d.id);
      if (c) return c.fmt;
      if (IN.play && IN.play.deck === d.id) return IN.play.fmt;
      return ds.lp != null ? "lp" : ds.cd != null ? "cd" : "lp";
    }
    function spotLabel(s) {
      const c = IN.carry;
      if (s.act === "deck") {
        const d = deckOf(s.deck), ds = dsOf(d.id), f = deckFmt(s, d), loaded = ds.lp != null || ds.cd != null;
        const bt = s.booth && IN.R.booths.find((b) => "b" + b.k === d.id);
        const fone = s.booth ? (IN.phones && IN.phoneDeck === d.id ? " · F tira o fone" : " · F põe o fone") + (bt && bt.open === false ? " · Q abre" : " · Q fecha") : "";
        if (d.box) return (c ? (c.fmt === "cd" ? "Pôr o CD no rádio" : "O rádio só toca CD") : ds.cd != null ? "Trocar faixa do rádio" : "Rádio de CD (traga um CD)");
        if (s.booth) return (c ? (c.fmt === "lp" ? "Pôr o disco na vitrola da cabine" : "Pôr o CD no aparelho da cabine") : loaded ? "Trocar faixa" : "Cabine livre") + fone;
        if (f === "lp") return c ? (c.fmt === "lp" ? "Pôr o disco na vitrola" : "CD vai no aparelho do lado →") : ds.lp != null ? "Mexer na agulha (trocar faixa)" : "Vitrola vazia";
        return c ? (c.fmt === "cd" ? "Pôr o CD no aparelho" : "← Vinil vai na vitrola") : ds.cd != null ? "Trocar faixa do CD" : "Aparelho de CD vazio";
      }
      if (s.act === "dig" && c) return "Trocar o disco da mão";
      if (s.act === "insp" && c) return s.label.replace("Pegar:", "Trocar por:");
      if (s.act === "door" && c) return "Sair (o disco fica)";
      return s.label;
    }
    // deitado na poltrona: recostado, mãos atrás da cabeça, pernas esticadas no pufe e tornozelos cruzados,
    // calcanhares apoiados com a ponta do pé pra cima (a sola fica virada pra frente); o pé de cima balança no ritmo
    function LOUNGE(t, br) {
      const sw = Math.sin(t * 2.1) * 0.05;
      return POSE({ stand: 0, walk: 0, px: -0.06, py: 0.47 + br, pz: 0, lean: -0.72, twist: 0.04, hy: Math.sin(t * 0.25) * 0.2, hp: 0.32, hr: 0.05,
        hF: [-0.5, 1.02, 0.15], hB: [-0.52, 1.0, -0.15],
        fxF: 0.75, fxB: 0.7, fzxF: -0.015, fzxB: 0.03, lf: 0.56, lb: 0.44, fyF: 0.14 + sw, fyB: -0.12, fpF: 1.38 + sw, fpB: 1.32 });
    }
    // ---------- modo discoteca: em certas músicas desce o globo do teto, o chão ganha luzes e as paredes, brilhos ----------
    function discoFx(R, D, dt, t) {
      const on = !!(IN.disco && IN.disco.on);
      IN.discoK = Math.max(0, Math.min(1, (IN.discoK || 0) + (on ? dt / 2.2 : -dt / 1.2)));
      const k = IN.discoK, e = k * k * (3 - 2 * k);
      if (!D.disco) {
        const bm = new Mesh();
        bm.ball([0, 0, 0], 0.26, hex(0xd8dde8), 0.25, 12, 8);
        for (let i = 0; i < 18; i++) { const a = i * 2.4, b = (i % 6) / 6 * 2.2 - 1.1; bm.ball([Math.cos(a) * Math.cos(b) * 0.25, Math.sin(b) * 0.25, Math.sin(a) * Math.cos(b) * 0.25], 0.035, hex(0xffffff), 2, 4, 2); }
        const ch = new Mesh(); ch.tube([0, 0, 0], [0, 1, 0], 0.008, 0.008, 4, hex(0x9a9aa2), 1);
        const cols = [0xff4fa3, 0x3fd0ff, 0xffe14d, 0x8c5cff, 0x2fe08a, 0xff8a3a];
        const spotG = cols.map((c) => { const m = new Mesh(); m.tube([0, 0, 0], [0, 0.006, 0], 0.42, 0.42, 18, hex(c), 2); return Rn.upload(m, { outline: false }); });
        const sparkG = Rn.upload(new Mesh().box(-0.03, -0.03, -0.03, 0.03, 0.03, 0.03, hex(0xffffff), { m: 2 }), { outline: false });
        D.disco = [{ g: Rn.upload(bm), mo: M.I(), hidden: true }, { g: Rn.upload(ch, { outline: false }), mo: M.I(), hidden: true },
          ...Array.from({ length: 8 }, (_, i) => ({ g: spotG[i % 6], mo: M.I(), hidden: true })), ...Array.from({ length: 28 }, () => ({ g: sparkG, mo: M.I(), hidden: true }))];
        R.ambBase = R.scene.amb.slice();
      }
      const [ball, chain] = D.disco, [BX, BZ] = R.ball || [0, 6.4], H = R.H || 3.4, hide = k <= 0.001;
      const by = H + 0.35 - e * 0.95;
      ball.hidden = chain.hidden = hide;
      ball.mo = M.mul(M.T(BX, by, BZ), M.RY(t * 1.1));
      chain.mo = M.mul(M.T(BX, by + 0.25, BZ), M.S(1, Math.max(0.01, H - by - 0.25), 1));
      D.disco.slice(2, 10).forEach((o, i) => { o.hidden = k < 0.5; const a = t * (0.6 + i * 0.07) * (i % 2 ? -1 : 1) + i * 0.785, r = 0.9 + (i % 3) * 1.05; o.mo = M.T(BX + Math.cos(a) * r * 1.3, 0.014, BZ + Math.sin(a) * r * 1.5); });
      D.disco.slice(10).forEach((o, i) => {
        o.hidden = k < 0.5;
        const a = t * 0.55 + i * (Math.PI * 2 / 28), el = ((i * 37) % 11) / 11 * 0.8 - 0.45, d = [Math.cos(a), el, Math.sin(a)];
        let best = 99;
        for (const [ax, w] of [[0, R.W], [0, -R.W], [2, R.D], [2, 0]]) { const dd = d[ax]; if (Math.abs(dd) < 1e-3) continue; const tt = (w - (ax ? BZ : BX)) / dd; if (tt > 0 && tt < best) best = tt; }
        const q = [BX + d[0] * best * 0.995, Math.max(0.3, Math.min(H - 0.1, by + d[1] * best)), BZ + d[2] * best * 0.995];
        o.mo = M.T(q[0], q[1], q[2]);
      });
      if (R.ambBase) {
        const cyc = [[1, 0.35, 0.7], [0.35, 0.8, 1], [0.75, 0.45, 1], [1, 0.9, 0.4]], ph = (t * 1.6) % 4, i0 = Math.floor(ph), u = ph - i0, A = cyc[i0], B = cyc[(i0 + 1) % 4];
        R.scene.amb = R.ambBase.map((v, j) => v * (1 - e * 0.5) + (A[j] + (B[j] - A[j]) * u) * e * 0.45);
      }
    }
    // casquinha na mão do K.F. (e da Julie, na missão) e picolé
    const scoopG = {}, popG = {};
    const scoopOf = (c) => scoopG[c] || (scoopG[c] = Rn.upload((() => { const m = new Mesh(); m.tube([0, -0.16, 0], [0, 0, 0], 0.005, 0.045, 7, hex(0xd8a25a)); m.ball([0, 0.04, 0], 0.052, hex(c), 0, 7, 5); if (c === 0xf8f2e6) { m.ball([0.02, 0.07, 0.01], 0.012, hex(0x3a2418), 2, 4, 3); m.ball([-0.02, 0.05, -0.02], 0.01, hex(0x3a2418), 2, 4, 3); } return m; })()));
    const popOf = (c) => popG[c] || (popG[c] = Rn.upload((() => { const m = new Mesh(); m.box(-0.008, -0.12, -0.004, 0.008, 0, 0.004, hex(0xe8d0a0)); m.box(-0.03, 0, -0.016, 0.03, 0.13, 0.016, hex(c)); return m; })()));
    function iceFrame(R, D) {
      if (!D.ice) D.ice = [{ g: coneG, mo: M.I(), hidden: true }, { g: coneG, mo: M.I(), hidden: true }, { g: scoopOf(0xff8fb0), mo: M.I(), hidden: true }];
      const [a, b, cc] = D.ice;
      const cl = R.npcR.find((n) => n.idle === "seat"), hc = cl && cl.rig.F ? handOf(cl.rig, ART.LOOKS[cl.look], "F") : null;
      cc.hidden = !hc; if (hc) cc.mo = M.mul(M.T(hc[0], hc[1] + 0.05, hc[2]), M.RZ(0.25));
      const h = rig.F ? handOf(rig, look, "F") : null;
      a.hidden = !(h && (IN.cone || IN.pop));
      if (!a.hidden) { a.g = IN.pop ? popOf(IN.pop) : scoopOf(IN.cone.c); a.mo = M.mul(M.T(h[0], h[1] + 0.05, h[2]), M.RZ(0.25)); }
      const j = R.npcR.find((n) => n.julie && !n.off), hj = j && IN.cone && IN.cone.julie && j.rig.F ? handOf(j.rig, ART.LOOKS.julie, "F") : null;
      b.hidden = !hj;
      if (hj) { b.g = scoopOf(0xf8f2e6); b.mo = M.mul(M.T(hj[0], hj[1] + 0.05, hj[2]), M.RZ(0.25)); }
    }
    function needleInfo() {
      const N = IN.needle, ds = dsOf(N.deck), ai = ds[N.fmt], a = shopAlbums()[ai];
      ui.inside && ui.inside("needle", { on: true, fmt: N.fmt, ti: N.ti, n: a.faixas.length, t: a.faixas[N.ti].t, lado: a.faixas[N.ti].lado || "", a: a.a, playing: !!(IN.play && IN.play.deck === N.deck && IN.play.fmt === N.fmt) });
    }
    function deckInteract(s) {
      const d = deckOf(s.deck), ds = dsOf(d.id), c = IN.carry, fmt = deckFmt(s, d);
      if (c && c.fmt !== fmt) { vavaSay(d.box ? "Esse rádio só toca CD, menino!" : fmt === "lp" ? "Isso é CD, menino! Vai no aparelho do lado." : "Vinil vai na vitrola, ali do lado!"); return true; }
      if (fmt === "lp" && !d.TT) { vavaSay("Esse rádio só toca CD!"); return true; }
      if (s.face) IN.yawT = Math.atan2(-(s.face[1] - IN.z), s.face[0] - IN.x);
      if (c) {
        if (IN.play && IN.play.deck === d.id && IN.play.fmt === fmt) ui.inside && ui.inside("lift", {});
        IN.anim = { kind: fmt, ai: c.ai, t: 0, deck: d.id, from: null };
        ds[fmt] = null;
        IN.hold = true;
        return true;
      }
      if (ds[fmt] == null) { vavaSay(d.box ? "Escolhe um CD na estante e põe aí no rádio, que todo mundo escuta." : s.booth ? "Pega um disco ou um CD e leva pra cabine. Lá dentro é só você e o som." : fmt === "lp" ? "Pega um disco nas gôndolas ou na parede e traz aqui." : "Os CDs tão na estante do outro lado. Escolhe um e traz."); return true; }
      IN.needle = { deck: d.id, fmt, ti: IN.play && IN.play.deck === d.id && IN.play.fmt === fmt ? IN.curTi || 0 : 0 };
      IN.hold = true;
      needleInfo();
      return true;
    }
    function needleMove(d) { if (!IN || !IN.needle) return; const N = IN.needle, n = shopAlbums()[dsOf(N.deck)[N.fmt]].faixas.length; N.ti = (N.ti + d + n) % n; needleInfo(); }
    function needleDrop() {
      if (!IN || !IN.needle) return;
      const N = IN.needle, ds = dsOf(N.deck);
      if (N.fmt === "cd") ui.inside && ui.inside("drop", { ai: ds.cd, fmt: "cd", ti: N.ti, deck: N.deck });
      else ds.drop = { ti: N.ti };
      needleExit();
    }
    function needleLift() { if (!IN || !IN.needle) return; const N = IN.needle; if (IN.play && IN.play.deck === N.deck && IN.play.fmt === N.fmt) ui.inside && ui.inside("lift", {}); needleInfo(); }
    function needleTake() {
      if (!IN || !IN.needle) return;
      const N = IN.needle, ds = dsOf(N.deck);
      if (IN.play && IN.play.deck === N.deck && IN.play.fmt === N.fmt) ui.inside && ui.inside("lift", {});
      IN.carry = { ai: ds[N.fmt], fmt: N.fmt };
      ds[N.fmt] = null;
      needleExit();
    }
    function needleExit() { if (!IN) return; IN.needle = null; IN.hold = false; IN.spot = null; ui.inside && ui.inside("needle", { on: false }); }
    // fone de ouvido: só nas cabines. Põe e tira com F; sai da cabine, ele volta pro gancho.
    const phoneCache = {};
    function phoneG() {
      const k = lookKey();
      if (phoneCache[k]) return phoneCache[k];
      const hs = look.hairStyle, big = hs === "afro";
      const pz = big ? 0.27 : hs === "afroLow" ? 0.19 : look.beanie ? 0.178 : hs === "spiky" ? 0.168 : hs === "taper" ? 0.172 : 0.166;
      const r = big ? 0.33 : hs === "afroLow" ? 0.31 : look.beanie ? 0.24 : hs === "spiky" ? 0.27 : hs === "taper" ? 0.31 : 0.21;
      return (phoneCache[k] = Rn.upload(INSIDE.phoneMesh(r, pz, 0.2)));
    }
    const hookG = Rn.upload(INSIDE.phoneMesh(0.16, 0.13, 0.0));
    function phonesToggle() {
      if (!IN || IN.R.id !== "discos") return false;
      const s = IN.spot;
      if (IN.phones) { IN.phones = false; IN.lb = null; return true; }
      if (!s || !s.booth || IN.hold || IN.sit) return false;
      IN.phones = true; IN.phoneDeck = s.deck; IN.lb = null;
      return true;
    }
    function discosFrame(R, Dy, dt, t, fx, fz, px, pz, yaw) {
      const P = IN.play, A = IN.anim, G = R.G;
      if (A) A.t += dt;
      for (const b of R.booths || []) {
        // andando pra fora com a porta fechada, ela abre sozinha
        const inside = Math.abs(px - b.bx) < b.w && pz > b.z0 && pz < b.z1;
        if (b.open === false && inside && Math.abs(IN.v) > 0.1 && fz * Math.sign(IN.v) < -0.3) { b.open = true; IN.lb = null; }
        const tgt = b.open === false ? 0 : 1.75;
        b.door.a += (tgt - b.door.a) * Math.min(1, dt * 5);
        b.door.mo = M.mul(M.T(b.bx - b.w, 0, b.z0), M.RY(b.door.a));
      }
      const ease = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
      const L3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      const ya = Math.atan2(fx, fz);
      const sdx = Math.sin(yaw), sdz = Math.cos(yaw), cdh = IN.carry && IN.carry.fmt === "cd";
      const chest = [px + sdx * 0.3 + fx * 0.04, cdh ? 0.82 : 0.66, pz + sdz * 0.3 + fz * 0.04];
      // na mão
      Dy.heldLP.hidden = Dy.heldCD.hidden = true;
      Dy.flyDisc.hidden = Dy.flyLab.hidden = Dy.flySleeve.hidden = Dy.flyCD.hidden = true;
      const c = IN.carry;
      if (c && !A) {
        const o = c.fmt === "cd" ? Dy.heldCD : Dy.heldLP;
        o.g = (c.fmt === "cd" ? G.caseG : G.nowG)[c.ai];
        o.hidden = false;
        o.mo = M.mul(M.T(...chest), M.mul(M.RY(ya), M.T(0, c.fmt === "cd" ? -0.071 : -0.155, 0)));
      }
      let anyPub = false;
      for (const d of R.decks) {
        const ds = dsOf(d.id), O = d.objs, mine = A && A.deck === d.id;
        const playingHere = P && P.deck === d.id;
        // ---- vitrola ----
        if (d.TT) {
          const TT = d.TT, TTm = M.T(...TT);
          ds.spin += ((ds.lp != null ? 1 : 0) - ds.spin) * Math.min(1, dt * 1.6);
          ds.ang += dt * 3.49 * ds.spin;
          const standM = d.booth ? M.mul(M.T(d.booth.bx - 0.4, 0, d.booth.z1 - 0.75), M.mul(M.RY(Math.PI / 2), M.RX(0.22))) : M.mul(M.T(TT[0], TT[1], TT[2] + 0.38), M.RX(0.18));
          O.disc.hidden = ds.lp == null; O.lab.hidden = ds.lp == null;
          if (ds.lp != null) { const dm = M.mul(TTm, M.mul(M.T(0, 0.124, 0), M.RY(-ds.ang))); O.disc.mo = dm; O.lab.mo = dm; O.lab.g = G.labG[ds.lp]; }
          if (!O.nowP) O.nowP = { g: G.nowG[0], mo: standM, tex: Dy.fan && O.disc.tex, hidden: true };
          O.nowP.hidden = ds.lp == null; if (ds.lp != null) { O.nowP.g = G.nowG[ds.lp]; O.nowP.mo = standM; }
          if (mine && A.kind === "lp") {
            if (!A.from) { A.from = chest.slice(); IN.carry = null; }
            const over = [TT[0], TT[1] + 0.3, TT[2] - 0.12], k1 = ease(0, 0.55, A.t), slv = L3(A.from, over, k1), k3 = ease(1.25, 2.0, A.t);
            if (A.t < 2.0) {
              const S2 = Dy.flySleeve; S2.hidden = false; S2.g = G.nowG[A.ai];
              const tgt = [standM[12], standM[13], standM[14]];
              S2.mo = M.mul(M.T(...L3(slv, tgt, k3)), M.mul(M.RY(ya * (1 - k3)), M.T(0, -0.155 * (1 - k3), 0)));
            }
            const rise = ease(0.55, 1.15, A.t) * 0.3, k2 = ease(1.15, 1.9, A.t);
            const pp = L3([slv[0], slv[1] + rise, slv[2] - 0.01], [TT[0], TT[1] + 0.124, TT[2]], k2);
            pp[1] += Math.sin(k2 * Math.PI) * 0.08;
            if (A.t > 0.55) { const fm = M.mul(M.T(...pp), M.mul(M.RY(ya * (1 - k2)), M.RX((-Math.PI / 2) * (1 - k2)))); Dy.flyDisc.hidden = Dy.flyLab.hidden = false; Dy.flyDisc.mo = Dy.flyLab.mo = fm; Dy.flyLab.g = G.labG[A.ai]; }
            if (A.t >= 2.05) { ds.lp = A.ai; IN.anim = null; ds.drop = { ti: 0 }; IN.hold = false; IN.spot = null; IN.lb = null; }
          }
          let tp = null, lifted = true;
          if (ds.lp != null) {
            if (ds.drop) { tp = progOf(ds.lp, ds.drop.ti); lifted = false; }
            else if (IN.needle && IN.needle.deck === d.id && IN.needle.fmt === "lp") tp = progOf(ds.lp, IN.needle.ti);
            else if (playingHere && P.fmt === "lp") { tp = IN.prog; lifted = false; }
          }
          const tgt = tp == null ? 0 : armFor(0.145 - Math.max(0, Math.min(1, tp)) * 0.08);
          const da = tgt - ds.armA;
          ds.armA += Math.sign(da) * Math.min(Math.abs(da), dt * 0.9);
          const down = tp != null && !lifted && Math.abs(da) < 0.02;
          ds.armY += ((down ? -0.016 : tp != null ? 0.012 : 0) - ds.armY) * Math.min(1, dt * 6);
          O.arm.mo = M.mul(TTm, M.mul(M.T(0.19, 0.165 + ds.armY, 0.13), M.RY(ds.armA)));
          if (ds.drop && down && ds.armY < -0.012) { const ti = ds.drop.ti; ds.drop = null; ui.inside && ui.inside("drop", { ai: ds.lp, fmt: "lp", ti, deck: d.id }); }
          if (playingHere && P.fmt === "lp" && down && d.pub) anyPub = d;
        }
        // ---- CD (aparelho ou rádio) ----
        if (d.CDP) {
          const CDP = d.CDP, ty = d.box ? 0.025 : 0.045, tz = d.box ? -0.125 : -0.16;
          let trayK = 0, cdM = null;
          if (mine && A.kind === "cd") {
            if (!A.from) { A.from = chest.slice(); IN.carry = null; }
            trayK = ease(0, 0.45, A.t) * (1 - ease(1.2, 1.6, A.t));
            const over = [CDP[0], CDP[1] + 0.25, CDP[2] - 0.3], k1 = ease(0, 0.5, A.t), cs = L3(A.from, over, k1);
            O.case.hidden = false; O.case.g = G.caseG[A.ai];
            O.case.mo = A.t < 1.0 ? M.mul(M.T(...cs), M.RY(ya)) : M.mul(M.T(...d.caseAt), M.RX(Math.PI / 2));
            if (A.t > 0.45) { const k2 = ease(0.5, 1.0, A.t); cdM = M.T(...L3([cs[0], cs[1] + 0.07, cs[2] - 0.01], [CDP[0], CDP[1] + ty, CDP[2] + tz + 0.07 + 0.14 * (1 - trayK) - 0.14], k2)); }
            if (A.t >= 1.65) { ds.cd = A.ai; IN.anim = null; IN.hold = false; IN.spot = null; IN.lb = null; ui.inside && ui.inside("drop", { ai: A.ai, fmt: "cd", ti: 0, deck: d.id }); }
          } else {
            O.case.hidden = ds.cd == null;
            if (ds.cd != null) { O.case.g = G.caseG[ds.cd]; O.case.mo = M.mul(M.T(...d.caseAt), M.RX(Math.PI / 2)); }
          }
          O.tray.mo = M.mul(M.T(...CDP), M.T(0, ty, tz + 0.14 * (1 - trayK)));
          O.cdDisc.hidden = !cdM;
          if (cdM) O.cdDisc.mo = M.mul(cdM, M.T(0, 0, 0.07));
          const cdPlay = playingHere && P.fmt === "cd";
          O.led.tint = cdPlay ? [1.25, 1.25, 1.25] : ds.cd != null ? [0.6, 0.8, 0.6] : [0.25, 0.4, 0.3];
          if (cdPlay && d.pub) anyPub = d;
        }
        // fone pendurado no gancho da cabine
        if (d.booth) {
          if (!O.hang) O.hang = { g: hookG, mo: M.mul(M.T(...d.booth.hook), M.RY(Math.PI / 2)), hidden: false };
          O.hang.hidden = !!(IN.phones && IN.phoneDeck === d.id);
        }
      }
      // notas saindo das caixas de quem está tocando pra loja toda
      for (const nt of R.notes) {
        nt.t += dt;
        if (nt.t > 3.2) nt.t -= 3.2;
        nt.hidden = !anyPub;
        if (!anyPub) continue;
        const k = nt.t / 3.2, src = anyPub.notes[nt.sp % anyPub.notes.length];
        nt.mo = M.mul(M.T(src[0] + Math.sin(k * 7 + nt.sp * 2) * 0.18, src[1] + k * 1.3, src[2] - k * 0.5), M.mul(M.RY(Math.sin(t * 2 + nt.sp) * 0.6), M.S(1 - k * 0.6, 1 - k * 0.6, 1 - k * 0.6)));
      }
      // volume: perto das caixas mais alto; na cabine, só com o fone fica alto
      // volume: cabine com o próprio disco toca alto lá dentro (com o fone, mais ainda); de porta fechada o
      // som de fora quase some e o de dentro quase não vaza
      let vol = 60;
      const myB = boothAt(px, pz);
      if (P) {
        const d = deckOf(P.deck);
        if (d && d.booth) {
          const b = d.booth, closed = R.booths[b.k].open === false;
          if (myB && myB.k === b.k) vol = IN.phones ? 100 : closed ? 96 : 90;
          else vol = closed ? 6 : 22;
        } else if (d) {
          const src = d.TT && P.fmt === "lp" ? d.TT : d.CDP, dist = Math.hypot(px - src[0], pz - src[2]);
          vol = Math.round(100 * Math.max(0.62, Math.min(1, 1 - (dist - 3) / 14)));
          if (myB) vol = Math.round(vol * (myB.open === false ? 0.18 : 0.6));
          if (IN.phones) vol = Math.round(vol * 0.35);
        }
      }
      if (Math.abs(vol - (IN.vol || 0)) >= 3) { IN.vol = vol; ui.inside && ui.inside("vol", { v: vol }); }
      // fone na cabeça
      if (!Dy.headP) Dy.headP = { g: phoneG(), mo: M.I(), hidden: true };
      Dy.headP.hidden = !IN.phones || !rig.F;
      if (IN.phones && rig.F) { Dy.headP.g = phoneG(); Dy.headP.mo = M.mul(rig.F[CHARS.BONE.head], M.S(look.headScale || 1, look.headScale || 1, look.headScale || 1)); }
    }
    // ================= festa no Aloha Club =================
    // elenco fixo: a turma (quem você joga some da lista de NPCs), Julie, DJ Luskinha, Mila, Diogo, os primos Cabeça
    // e Breno, Ana Lívia, o Kiko no bar e a galera: dançando na pista, olhando do mezanino, no bar e andando por aí
    const FESTA_CAST = (() => {
      const C = [
        { look: "lucas", who: "lucas", x: 0, z: 16.4, y: 0.4, yaw: Math.PI / 2, idle: "dj" },
        { look: "julie", who: "julie", x: 4.35, z: 11.4, yaw: Math.PI * 0.62 },
        { look: "kf", who: "kf", x: 4.1, z: 12.35, yaw: -Math.PI * 0.4 },
        { look: "kaua", who: "kaua", x: -6.95, z: 10.9, yaw: Math.PI, idle: "shy" },
        { look: "mila", who: "mila", x: -3.0, z: 12.6, yaw: Math.PI * 0.55, dance: 13 },
        { look: "gabi", who: "gabi", x: 2.9, z: 3.4, yaw: 0.1 },
        { look: "diogo", who: "diogo", x: 4.3, z: 4.05, yaw: Math.PI * 0.85 },
        { look: "kauane", who: "kauane", x: -2.9, z: 3.45, yaw: Math.PI },
        { look: "cabeca", who: "cabeca", x: -4.25, z: 4.1, yaw: -0.5 },
        { look: "breno", who: "breno", x: -4.35, z: 2.75, yaw: 0.5 },
        { look: "analivia", who: "analivia", x: -3.15, z: 2.6, yaw: 2.6 },
        { look: "fx27", who: "kiko", x: 7.45, z: 12.0, yaw: Math.PI, idle: "bar" },
      ];
      // pista (14), mezanino (5 no guarda-corpo + 2 dançando), bar (2), entrada (2) e 2 andando
      const floor = [[-3.8, 6.6], [-2.2, 6.4], [-0.6, 6.7], [1.0, 6.4], [2.6, 6.8], [4.0, 6.5], [-3.6, 8.2], [-1.6, 8.0], [2.2, 8.2], [3.9, 8.6], [-4.0, 9.8], [-1.0, 11.0], [3.6, 10.2], [1.4, 12.9]];
      const moves = [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 13, 5, 7, 0];
      floor.forEach(([x, z], i) => C.push({ look: "fx" + i, who: "fx", x, z, yaw: Math.atan2(-(10 - z), 0 - x) + (i % 3 - 1) * 0.6, dance: moves[i], boff: (i * 0.037) % 0.12, amp: 0.8 + (i % 4) * 0.12 }));
      const rail = [[-6.15, 9.0, 0], [-6.15, 13.2, 0], [6.15, 10.2, Math.PI], [6.15, 13.6, Math.PI], [-1.2, 17.85, Math.PI / 2]];
      rail.forEach(([x, z, yaw], i) => C.push({ look: "fx" + (16 + i), who: "fx", x, z, y: 3.4, yaw, idle: "rail" }));
      C.push({ look: "fx23", who: "fx", x: -5.2, z: 18.9, y: 3.4, yaw: 0.4, dance: 12, boff: 0.05 }, { look: "fx24", who: "fx", x: 5.6, z: 18.9, y: 3.4, yaw: 2.5, dance: 3, boff: 0.08 });
      C.push({ look: "fx25", who: "fx", x: 5.5, z: 9.6, yaw: 0, dance: 12 }, { look: "fx26", who: "fx", x: 5.5, z: 14.2, yaw: 0.2, dance: 12, boff: 0.1 });
      C.push({ look: "fx21", who: "fx", x: 1.7, z: 2.3, yaw: 2.4, idle: "talk2" }, { look: "fx22", who: "fx", x: 1.0, z: 3.0, yaw: -0.7, idle: "talk2" });
      C.push({ look: "fx14", who: "fx", x: -1.0, z: 4.5, yaw: 0, walk: [[-1.0, 4.5], [-5.6, 7.6], [-6.4, 13.5], [-4.8, 14.2], [-1.0, 4.5]] });
      return C;
    })();
    Object.assign(WHO, { lucas: "DJ Luskinha", mila: "Mila", diogo: "Diogo", cabeca: "Cabeça", breno: "Breno", analivia: "Ana Lívia", kaua: "Kauã", gabi: "Gabi", kauane: "Kauane", kiko: "Kiko do bar", fx: "", batalha: "BATALHA" });
    const FLINES = {
      lucas: ["Fala, parceiro! Tá curtindo o set?", "Hoje eu trouxe só pedrada dos anos 90. Segura essa!", "Quer outra? Aperta N que eu solto a próxima.", "Daqui a pouco tem surpresa... fica ligado."],
      julie: ["Esse DJ é muito bom, né?", "Você dança, garoto tubarão? Hehe.", "Que bom que você veio."],
      kf: ["Olha a pista, mano! Tá lotada.", "O Lucas é brabo demais, falei pra você.", "Bora dançar, sem vergonha!"],
      kaua: ["Essa coxinha tá muito boa...", "Tá cheio, né? Nunca vi tanta gente junta.", "Eu tô de boa aqui, sério."],
      mila: ["Essa música é muito boa!", "Gostei do seu estilo.", "O Lucas manda bem demais."],
      diogo: ["Fala aí! Curtindo a festa?", "Esse som tá demais, mas falta um reggaezinho, hein.", "Já pegou água de coco? Tá geladinha."],
      cabeca: ["E aí, firmeza?", "Essa festa tá pegando fogo!", "Ó o meu tênis novo, nem pisa."],
      breno: ["Fala, tudo certo?", "Ambiente maneiro, né?", "O Kiko do bar faz um coquetel de frutas brabo."],
      analivia: ["Ai, amei a decoração!", "Você viu a Kauane? Ela tá linda hoje.", "Esse colar de flor combina com tudo, né?"],
      gabi: ["Que festa massa!", "Já foi no bar? Tem água de coco.", "Olha a decoração... parece praia."],
      kauane: ["Hmpf. Até que tá legal.", "Se alguém pisar no meu tênis, briga.", "O Lucas manda bem, vai."],
      kiko: ["Refri, suco ou água de coco? Hoje é por conta da casa!", "Aloha! O abacaxi é só enfeite, hein.", "Essa pista tá pegando fogo hoje."],
      fx: ["Essa música é muito boa!", "Já pegou um colar de flor? Deram na porta!", "O DJ tá on fire hoje!", "Bora pra pista!", "Aloha! Hahaha.", "Você viu o cara dançando break? Brabo!", "Tô sem voz de tanto cantar."],
    };
    const SIGN = { kf: 20, kaua: 7, gabi: 6, kauane: 5, julie: 13 };
    const PARTNER = { kf: "julie", julie: "kf", kaua: "mila", gabi: "diogo" };
    // poses que não são passo de dança
    const SLOW_A = (t, gap) => POSE({ py: 0.94, lean: 0.05, twist: Math.sin(t * 1.3) * 0.08, hp: 0.12, hF: [0.25 + gap * 0.2, 1.08, 0.17], hB: [0.25 + gap * 0.2, 1.08, -0.17], fzF: 0.1, fzB: -0.1, fxF: Math.sin(t * 1.3) * 0.05, fxB: -Math.sin(t * 1.3) * 0.05 });
    const SLOW_B = (t, gap) => POSE({ py: 0.94, lean: 0.05, twist: -Math.sin(t * 1.3) * 0.08, hp: -0.06, hF: [0.24 + gap * 0.2, 1.45, 0.17], hB: [0.24 + gap * 0.2, 1.45, -0.17], fzF: 0.1, fzB: -0.1, fxF: -Math.sin(t * 1.3) * 0.05, fxB: Math.sin(t * 1.3) * 0.05 });
    // a Julie deita a cabeça no peito do K.F. e ele abraça
    const CHEST_A = (t) => POSE({ lean: 0.08, hp: 0.3, hy: -0.25, twist: Math.sin(t * 1.1) * 0.05, hF: [0.36, 1.22, 0.2], hB: [0.36, 1.18, -0.2], fzF: 0.11, fzB: -0.11 });
    const CHEST_B = (t) => POSE({ lean: 0.2, hp: 0.12, hy: 0.85, hr: 0.25, twist: -Math.sin(t * 1.1) * 0.05, hF: [0.24, 1.32, 0.16], hB: [0.3, 1.2, -0.12], fzF: 0.09, fzB: -0.09 });
    const GIGGLE = (t) => POSE({ lean: 0.08 + Math.abs(Math.sin(t * 9)) * 0.03, twist: 0.15, hp: 0.14, hy: 0.25, hF: [0.2, 1.52, 0.05], hB: [0.18, 1.47, -0.07] });
    const SHY = (t) => POSE({ lean: 0.14, twist: 0.3, hy: -0.4, hp: 0.25, hF: [0.24, 1.66, 0.02], hB: [0.02, 0.98, -0.32] });
    const SURPRISE = (t) => POSE({ lean: -0.06, hp: -0.06, hF: [0.18, 1.55, 0.06], hB: [0.16, 1.5, -0.06] });
    const NUDGE = (t) => POSE({ lean: 0.04, twist: 0.3, hy: 0.5, hp: 0.02, hF: [0.1, 1.15, 0.42 + Math.max(0, Math.sin(t * 7)) * 0.08], hB: [0.2, 1.5, -0.05] });
    const yawTo = (x, z, tx, tz) => Math.atan2(-(tz - z), tx - x);
    let FS = null;
    const pkey = () => (lookKey() || "kf").replace(/_.*/, "");
    const exprCache = {};
    function setExpr(obj, face, e) {
      if (!obj) return;
      if (!e) { obj.face = null; return; }
      const k = face + ":" + e;
      if (!(k in exprCache)) exprCache[k] = CHARS.faceUV(face, e);
      obj.face = exprCache[k];
    }
    const faceOfLook = (lk) => (ART.LOOKS[lk] && ART.LOOKS[lk].face) || lk;
    function festaEnter(R) {
      const pk = pkey();
      FS = { pk, t: 0, B: 0, bpm: 124, mt: null, main: 0, slow: 0, slowAt: 0, slowK: 0, cup: null, pairOk: 0, keys: {} };
      for (const n of R.npcR) {
        if (!n.home) n.home = { x: n.x, z: n.z, yaw: n.yaw, dance: n.dance, idle: n.idle };
        Object.assign(n, n.home); n.ov = null; n.goal = null; n.expr = null; n.hide = n.who === pk; n.off = n.hide; n.wi = 1; n.wait = 0;
        setExpr(n.rig.objs[0], null, null);
      }
      Object.assign(IN, { disco: { on: true }, ov: null, cut: null, cutCam: null, dancing: null, cup: null, snack: 0, lv: 0, y: 0, pair: null, battle: null });
      ui.festa && ui.festa("on", { rnd: 1 }); // cada vez que entra no Aloha, começa numa música diferente
      const hint = { kf: "A Julie tá perto do bar... vai lá dar um oi.", kaua: "Que tanto de gente... a mesa de salgadinho parece um bom esconderijo.", gabi: "Aquele cara de camiseta de reggae tá olhando sua pulseira...", kauane: "Ih... o Cabeça e o Breno tão ali na mesinha da esquerda.", julie: "O K.F. tá ali perto do bar." }[pk] || "Bora curtir a festa!";
      IN.sayQ = [{ t: 1.2, who: "", line: hint }, { t: 4.2, who: "", line: "Espaço dança · J troca o passo · K passo especial" + (pk === "kf" ? " (break!)" : "") + " · a escada da esquerda sobe pro mezanino" }];
    }
    // música: a página manda o bpm da faixa e o segundo do vídeo; entre um aviso e outro a batida segue sozinha
    function festaSync(d) { if (!FS) return; FS.bpm = d.bpm || FS.bpm; FS.slowNow = !!d.slow; if (d.t > 0) { const B = (d.t * FS.bpm) / 60; if (Math.abs(B - FS.B) > 0.4) FS.B = B; } }
    const fNpc = (who) => IN.R.npcR.find((n) => n.who === who || n.look === who);
    function place2(who, x, z, yaw, pose, e) {
      if (who === FS.pk) { IN.ov = { x, z, yaw, pose }; IN.x = x; IN.z = z; IN.yaw = yaw; if (e !== undefined) setExpr(rig.objs[0], look.face, e); return; }
      const n = fNpc(who); if (n) { n.ov = { x, z, yaw, pose }; if (e !== undefined) n.expr = e; }
    }
    function setHome(who, x, z, yaw, extra) {
      if (who === FS.pk) { IN.x = x; IN.z = z; IN.yaw = yaw; return; }
      const n = fNpc(who); if (!n) return;
      Object.assign(n, { x, z, yaw, dance: null, idle: null }, extra || {});
    }
    // anda até um ponto (NPC); quando chega vira pra onde mandarem
    function walkTo(who, x, z, face, then) { const n = fNpc(who); if (!n || n.hide) return; n.goal = { x, z, face, then }; }
    function cutStart(shots, done) { IN.cut = { shots, t: 0, i: -1, done }; IN.dancing = null; IN.pair = null; IN.talk = null; ui.cut && ui.cut("start"); ui.inside && ui.inside("spot", null); }
    function cutEnd() {
      const C = IN.cut; if (!C) return;
      IN.cut = null; IN.cutCam = null; IN.ov = null; IN.cam.fov = 1.08;
      for (const n of IN.R.npcR) { n.ov = null; if (n.expr && !n.keepExpr) n.expr = null; }
      setExpr(rig.objs[0], null, null);
      ui.cut && ui.cut("end");
      C.done && C.done();
    }
    function cutTick(dt) {
      const C = IN.cut; C.t += dt;
      let acc = 0, i = 0;
      while (i < C.shots.length && C.t > acc + C.shots[i].dur) { acc += C.shots[i].dur; i++; }
      if (i >= C.shots.length) return cutEnd();
      const sh = C.shots[i], u = (C.t - acc) / sh.dur;
      if (i !== C.i) { C.i = i; ui.cut && ui.cut("line", { who: sh.who ? WHO[sh.who] || sh.who : "", text: sh.text || "" }); if (sh.on) sh.on(); }
      IN.cutCam = sh.cam(u);
      if (C.act) C.act(C.t, u, i);
    }
    const walkP = (ph) => POSE({ lean: 0.08, twist: Math.sin(ph) * 0.07, fxF: Math.sin(ph) * 0.2, fxB: -Math.sin(ph) * 0.2, lf: Math.max(0, Math.cos(ph)) * 0.07, lb: Math.max(0, -Math.cos(ph)) * 0.07, hF: [0.1 + Math.sin(ph) * 0.12, 0.95, 0.27], hB: [0.1 - Math.sin(ph) * 0.12, 0.95, -0.27] });
    const STILL = () => POSE({ hp: 0.05, hF: [0.03, 0.95, 0.27], hB: [0.02, 0.95, -0.27] });
    // ---- cena: o Kauã esbarra na Mila ----
    function cutBump() {
      const KX0 = -6.6, KZ0 = 10.95, KX = -3.55, KZ = 12.45, MXp = -3.0, MZp = 12.6, KF0 = [4.1, 12.35], JU0 = [4.35, 11.4];
      const shots = [
        { dur: 2.8, who: "kaua", text: "Licença... licença...", cam: (u) => ({ eye: [-5.6 + u * 1.2, 1.75, 9.0], at: [-5.4 + u * 1.6, 1.15, 11.6] }) },
        { dur: 1.5, who: "", text: "", on: () => { sfx.nocan && sfx.nocan(); }, cam: () => ({ eye: [-3.3, 1.45, 11.0], at: [-3.25, 1.05, 12.55] }) },
        { dur: 3.2, who: "kaua", text: "Foi mal! Foi mal mesmo, eu não vi...", cam: () => ({ eye: [-3.3, 1.62, 10.85], at: [-3.27, 1.42, 12.53] }) },
        { dur: 3.2, who: "mila", text: "Relaxa, não foi nada. Era só refri.", cam: () => ({ eye: [-4.15, 1.78, 11.6], at: [-3.0, 1.5, 12.6] }) },
        { dur: 4.2, who: "mila", text: "Gostei do cabelo. Espetado assim... tem personalidade.", cam: (u) => ({ eye: [-4.15 + u * 0.12, 1.78, 11.6], at: [-3.0, 1.5, 12.6] }) },
        { dur: 2.8, who: "kaua", text: "Ah... v-valeu.", cam: () => ({ eye: [-2.25, 1.72, 12.05], at: [-3.55, 1.52, 12.45] }) },
        { dur: 3.0, who: "mila", text: "Eu sou a Mila. E você?", cam: () => ({ eye: [-4.15, 1.78, 11.6], at: [-3.0, 1.5, 12.6] }) },
        { dur: 2.4, who: "kaua", text: "Kauã. Prazer.", cam: () => ({ eye: [-2.25, 1.72, 12.05], at: [-3.55, 1.52, 12.45] }) },
        { dur: 3.8, who: "kf", text: "Cara... quem te viu, quem te vê, hein, amigão! Hehehe.", cam: () => ({ eye: [3.0, 1.78, 13.6], at: [4.1, 1.52, 12.3] }) },
        { dur: 2.6, who: "julie", text: "Hihi...", cam: () => ({ eye: [3.2, 1.72, 10.3], at: [4.35, 1.5, 11.4] }) },
      ];
      cutStart(shots, () => {
        setHome("kaua", KX, KZ, yawTo(KX, KZ, MXp, MZp), { idle: "talk2", expr: "happy" });
        setHome("mila", MXp, MZp, yawTo(MXp, MZp, KX, KZ), { idle: "talk2", expr: "smile" });
        FS.main = 1; FS.slowAt = FS.t + 8;
      });
      IN.cut.act = (T, u, i) => {
        const tk = Math.min(1, T / 2.8), kx = KX0 + (KX - KX0) * tk, kz = KZ0 + (KZ - KZ0) * tk;
        const kp = i === 0 ? walkP(T * 9) : i === 1 ? POSE({ lean: -0.12, hp: -0.1, hF: [0.3, 1.3, 0.25], hB: [0.3, 1.3, -0.25] }) : i === 5 || i === 7 ? SHY(T) : POSE({ lean: 0.06, hp: 0.1, twist: 0.1, hF: [0.3, 1.15, 0.2], hB: [0.02, 0.95, -0.27] });
        place2("kaua", kx, kz, yawTo(KX0, KZ0, KX, KZ), kp, i >= 1 && i <= 5 ? "nervous" : i >= 7 ? "happy" : null);
        const my = i >= 1 ? yawTo(MXp, MZp, KX, KZ) : Math.PI * 0.55;
        const mp = i === 0 ? CHARS.dance(13, FS.B, 1) : i === 1 ? POSE({ lean: -0.08, hp: -0.15, hF: [0.25, 1.25, 0.25], hB: [0.1, 0.95, -0.3] }) : POSE({ lean: 0.03, twist: 0.12, hp: 0.04, hy: 0.15, hF: [0.12, 1.0, 0.28], hB: [0.05, 1.68, -0.12] });
        place2("mila", MXp, MZp, my, mp, i === 1 ? "surprise" : i >= 3 ? "smile" : null);
        FS.cup = i === 0 ? { x: MXp + 0.15, y: 1.25, z: MZp - 0.2 } : i === 1 ? { x: MXp - 0.15 - u * 0.2, y: Math.max(0.03, 1.2 - u * u * 3), z: MZp - 0.3, r: u * 3 } : { x: MXp - 0.35, y: 0.03, z: MZp - 0.3, r: 1.57 };
        place2("kf", KF0[0], KF0[1], yawTo(KF0[0], KF0[1], KX, KZ), i === 8 ? POSE({ twist: 0.15, hF: [0.25, 1.2 + Math.sin(T * 6) * 0.05, 0.25], hB: [0.02, 0.95, -0.27] }) : STILL(), i === 8 ? "goofy" : null);
        place2("julie", JU0[0], JU0[1], yawTo(JU0[0], JU0[1], KX, KZ), i === 9 ? GIGGLE(T) : STILL(), i === 9 ? "happy" : null);
      };
    }
    // ---- a música lenta: cada protagonista tem a sua cena ----
    const KJ = [0.6, 9.4], KM = [-2.3, 11.3], GD = [2.6, 11.8];
    const SLOW_PAIRS = [["fx0", "fx2", 3.6, 7.0, 0.4], ["fx3", "fx4", -3.6, 7.2, -0.3], ["fx5", "fx7", -0.6, 13.6, 2.4], ["fx1", "fx8", 3.9, 13.4, 1.2], ["fx6", "fx13", -1.8, 6.6, 0.9]];
    // todo mundo que tá dançando no chão vira casal na lenta, espalhado pela pista (longe dos três casais principais)
    function crowdPairs() {
      if (FS.pairs) return FS.pairs;
      const L = IN.R.npcR.filter((n) => n.who === "fx" && !(n.y > 1) && !n.walk && n.home.dance != null).map((n) => n.look);
      const spots = [];
      for (const z of [6.0, 7.6, 9.2, 10.8, 12.4, 13.9]) for (const x of [-4.6, -3.1, -1.5, 0.1, 1.7, 3.3, 4.7]) if (![KJ, KM, GD].some((c) => Math.hypot(x - c[0], z - c[1]) < 1.35)) spots.push([x, z]);
      const out = [];
      for (let i = 0; i + 1 < L.length && out.length < spots.length; i += 2) { const [x, z] = spots[(out.length * 5) % spots.length]; if (out.some((q) => q[2] === x && q[3] === z)) continue; out.push([L[i], L[i + 1], x, z, (i * 0.7) % 3]); }
      return (FS.pairs = out);
    }
    function couplesAt(T, skip) {
      const pairs = [["kf", "julie", KJ], ["kaua", "mila", KM], ["diogo", "gabi", GD]];
      for (const [a, b2, c] of pairs) if (!skip || !skip.includes(a)) { place2(a, c[0] - 0.24, c[1], 0, SLOW_A(T, 0)); place2(b2, c[0] + 0.24, c[1], Math.PI, SLOW_B(T, 0)); }
      crowdPairs().forEach(([a, b2, x, z, r], k) => { place2(a, x - Math.cos(r) * 0.24, z + Math.sin(r) * 0.24, r, SLOW_A(T + k, 0)); place2(b2, x + Math.cos(r) * 0.24, z - Math.sin(r) * 0.24, r + Math.PI, SLOW_B(T + k, 0)); });
    }
    function slowHomes() {
      const pairs = [["kf", "julie", KJ], ["kaua", "mila", KM], ["diogo", "gabi", GD]];
      for (const [a, b2, c] of pairs) { setHome(a, c[0] - 0.24, c[1], 0, { idle: "slowA" }); setHome(b2, c[0] + 0.24, c[1], Math.PI, { idle: "slowB" }); }
      crowdPairs().forEach(([a, b2, x, z, r]) => { setHome(a, x - Math.cos(r) * 0.24, z + Math.sin(r) * 0.24, r, { idle: "slowA" }); setHome(b2, x + Math.cos(r) * 0.24, z - Math.sin(r) * 0.24, r + Math.PI, { idle: "slowB" }); });
    }
    function cutSlow() {
      const pk = FS.pk, focus = pk === "julie" ? "kf" : pk;
      FS.slow = 1; FS.slowStart = FS.t;
      ui.festa && ui.festa("slow");
      const dj = [
        { dur: 3.8, who: "lucas", text: "Agora a gente vai diminuir o ritmo um pouquinho...", cam: (u) => ({ eye: [0.3 - u * 0.4, 2.0, 13.4], at: [0, 1.75, 16.4] }) },
        { dur: 3.2, who: "lucas", text: "Chama o seu par e vem pra pista!", cam: () => ({ eye: [-0.2, 1.95, 14.0], at: [0, 1.8, 16.4] }) },
        { dur: 4.0, who: "", text: "♪", cam: (u) => ({ eye: [-6.6 + u * 0.8, 5.6, 16.6], at: [0, 0.8, 10.2] }) },
      ];
      const end = { dur: 4.4, who: "", text: "♪ ♪ ♪", cam: (u) => ({ eye: [4.6 - u * 1.0, 4.8, 4.4], at: [0, 2.6, 10.5] }) };
      const C2 = (c, side) => ({ eye: [c[0] + side * 0.95, 1.76, c[1] - 0.72], at: [c[0] - side * 0.24, 1.5, c[1]] });
      let shots, act;
      if (focus === "kf") {
        shots = [...dj,
          { dur: 4.4, who: "julie", text: "Sabe que eu nunca dancei música lenta com ninguém?", cam: () => C2(KJ, -1) },
          { dur: 4.0, who: "kf", text: "Nem eu. Mas acho que a gente tá indo bem.", cam: () => C2(KJ, 1) },
          { dur: 6.0, who: "", text: "", cam: (u) => ({ eye: [KJ[0] + 0.55 - u * 0.2, 1.66, KJ[1] + 1.15 - u * 0.1], at: [KJ[0] + 0.05, 1.42, KJ[1]], fov: 0.85 }) },
          end];
        act = (T, u, i) => {
          couplesAt(T, ["kf"]);
          const lay = i === 5 ? Math.min(1, Math.max(0, (u - 0.1) / 0.4)) : i > 5 ? 1 : 0, e = lay * lay * (3 - 2 * lay), g = 0.24 - e * 0.07;
          const A = e > 0 ? ART.lerpPose(SLOW_A(T, 0), CHEST_A(T), e) : SLOW_A(T, 0), Bp = e > 0 ? ART.lerpPose(SLOW_B(T, 0), CHEST_B(T), e) : SLOW_B(T, 0);
          place2("kf", KJ[0] - g, KJ[1], 0, A, i >= 4 ? "goofy" : null); place2("julie", KJ[0] + g, KJ[1], Math.PI, Bp, i >= 5 ? "happy" : i >= 3 ? "smile" : null);
        };
      } else if (focus === "kaua") {
        shots = [...dj,
          { dur: 3.6, who: "mila", text: "Relaxa... é só ir no balanço.", cam: () => C2(KM, -1) },
          { dur: 3.4, who: "kaua", text: "Tô tentando! Acho que tô pegando o jeito.", cam: () => C2(KM, 1) },
          { dur: 3.4, who: "mila", text: "Tá vendo? Você manda bem, Kauã.", cam: () => C2(KM, -1) },
          { dur: 4.6, who: "", text: "", cam: (u) => ({ eye: [KM[0] + 0.1, 1.9 - u * 0.15, KM[1] - 1.5 + u * 0.3], at: [KM[0], 1.5, KM[1]], fov: 0.9 }) },
          end];
        act = (T, u, i) => { couplesAt(T); place2("kaua", KM[0] - 0.24, KM[1], 0, SLOW_A(T, 0), i === 4 ? "nervous" : i >= 5 ? "happy" : null); place2("mila", KM[0] + 0.24, KM[1], Math.PI, SLOW_B(T, 0), i >= 3 ? "smile" : null); };
      } else if (focus === "gabi") {
        shots = [...dj,
          { dur: 3.6, who: "diogo", text: "Bora? Prometo não pisar no seu pé.", cam: () => C2(GD, 1) },
          { dur: 3.4, who: "gabi", text: "Hahaha, vou cobrar, hein.", cam: () => C2(GD, -1) },
          { dur: 4.6, who: "", text: "", cam: (u) => ({ eye: [GD[0] - 0.2, 1.85, GD[1] - 1.5 + u * 0.3], at: [GD[0], 1.5, GD[1]], fov: 0.9 }) },
          end];
        act = (T, u, i) => { couplesAt(T); place2("diogo", GD[0] - 0.24, GD[1], 0, SLOW_A(T, 0), i >= 3 ? "happy" : null); place2("gabi", GD[0] + 0.24, GD[1], Math.PI, SLOW_B(T, 0), i >= 4 ? "happy" : null); };
      } else if (focus === "kauane") {
        // ela quebra o clima: tira o Cabeça pra uma batalha de dança (só amigos!)
        shots = [...dj.slice(0, 2),
          { dur: 3.4, who: "cabeca", text: "E aí, Kauane... bora?", cam: () => ({ eye: [-1.0, 1.7, 7.0], at: [-0.2, 1.45, 8.2] }) },
          { dur: 4.2, who: "kauane", text: "Dançar música lenta com você? Nem a pau. Mas te desafio pra uma batalha!", cam: () => ({ eye: [0.8, 1.7, 7.2], at: [-0.25, 1.45, 8.1] }) },
          { dur: 3.0, who: "cabeca", text: "Hahaha! Aí sim. Valendo!", cam: () => ({ eye: [-1.0, 1.7, 7.0], at: [-0.2, 1.45, 8.2] }) },
          { dur: 3.0, who: "lucas", text: "Ih, batalha! Abre a roda que eu solto o som!", on: () => { ui.festa && ui.festa("next", { force: 1 }); }, cam: () => ({ eye: [0.2, 2.0, 13.6], at: [0, 1.75, 16.4] }) }];
        act = (T, u, i) => {
          couplesAt(T);
          place2("kauane", 0.2, 8.0, yawTo(0.2, 8.0, -0.6, 8.3), i === 3 ? POSE({ twist: 0.2, hF: [0.3, 1.5, 0.3], hB: [0.02, 1.05, -0.3] }) : STILL(), i >= 3 ? "happy" : null);
          place2("cabeca", -0.6, 8.3, yawTo(-0.6, 8.3, 0.2, 8.0), i === 2 ? POSE({ twist: 0.1, hF: [0.38, 1.3, 0.2], hB: [0.02, 0.95, -0.27] }) : STILL(), i >= 4 ? "happy" : null);
        };
      } else return;
      cutStart(shots, () => {
        FS.slowDone = 1; FS.slowEnd = FS.t + 60;
        slowHomes();
        if (focus === "kauane") { FS.slowEnd = 0; battleStart(); }
        else { FS.pairOk = 1; IN.sayQ = [{ t: 1.0, who: "", line: "L: dançar junto com " + WHO[PARTNER[pk]] + " · setas: rodar pela pista · J gira · K balança · L solta" }]; }
      });
      IN.cut.act = act;
    }
    // ---- batalha de dança da Kauane contra o Cabeça: ele faz 4 passos, você repete com as setas ----
    const BROUNDS = [{ up: 3, right: 4, down: 10, left: 5 }, { up: 8, right: 1, down: 7, left: 2 }, { up: 11, right: 6, down: 21, left: 13 }];
    const BARROW = { up: "⬆", right: "➡", down: "⬇", left: "⬅" }, BKEYS = ["up", "right", "down", "left"];
    const bName = (k) => (k >= 20 ? CHARS.BREAK_NAMES[k - 20] : CHARS.DANCE_NAMES[k]);
    function battleStart() {
      const ring = [];
      IN.R.npcR.forEach((n, i) => { if (n.who === "fx" && !(n.y > 1) && ring.length < 14 && !n.walk) ring.push(n); });
      ring.forEach((n, k) => { const a = (k / ring.length) * Math.PI * 2, x = Math.cos(a) * 2.6, z = 8.2 + Math.sin(a) * 2.2; Object.assign(n, { x, z, yaw: yawTo(x, z, 0, 8.2), dance: null, idle: "cheer" }); });
      setHome("cabeca", -0.8, 8.2, yawTo(-0.8, 8.2, 0.8, 8.2), { idle: "talk2" });
      IN.x = 0.8; IN.z = 8.2; IN.yaw = yawTo(0.8, 8.2, -0.8, 8.2);
      IN.battle = { round: 0, phase: "show", t: 0, seq: [], idx: 0, hits: 0, ring };
      battleRound();
    }
    function battleRound() {
      const Bt = IN.battle;
      Bt.map = BROUNDS[Bt.round];
      Bt.seq = Array.from({ length: 4 + Bt.round }, (_, k) => BKEYS[(Math.floor(Math.random() * 4) + k * 3 + Bt.round) % 4]);
      Bt.phase = "show"; Bt.t = 0; Bt.idx = 0;
      sayIn("batalha", "Rodada " + (Bt.round + 1) + " · " + BKEYS.map((k) => BARROW[k] + " " + bName(Bt.map[k])).join(" · "), 6);
    }
    function battleKey(k) {
      const Bt = IN.battle;
      if (!Bt || Bt.phase !== "input") return;
      const ok = Bt.seq[Bt.idx] === k;
      Bt.hits += ok ? 1 : 0; Bt.idx++; Bt.mv = Bt.map[k]; Bt.mvT = 0.9;
      ui.inside && ui.inside("say", { who: "", line: ok ? "Boa! " + BARROW[k] : "Errou! " + BARROW[k], mini: 1 });
      if (Bt.idx >= Bt.seq.length) { Bt.phase = "wait"; Bt.t = 0; }
    }
    function battleFrame(dt) {
      const Bt = IN.battle; Bt.t += dt;
      const cab = fNpc("cabeca");
      Bt.mvT = (Bt.mvT || 0) - dt;
      IN.ov = { x: IN.x, z: IN.z, yaw: IN.yaw, pose: Bt.mvT > 0 ? CHARS.dance(Bt.mv, FS.B, 1.15) : CHARS.dance(12, FS.B, 0.6) };
      if (Bt.phase === "show") {
        const q = Math.floor(Bt.t / 0.85);
        if (cab) cab.ov = { x: cab.x, z: cab.z, yaw: cab.yaw, pose: q < Bt.seq.length ? CHARS.dance(Bt.map[Bt.seq[q]], FS.B, 1.1) : STILL() };
        if (q < Bt.seq.length && q !== Bt.lastQ) { Bt.lastQ = q; ui.inside && ui.inside("say", { who: "", line: "Cabeça: " + BARROW[Bt.seq[q]] + " " + bName(Bt.map[Bt.seq[q]]), mini: 1 }); }
        if (Bt.t > Bt.seq.length * 0.85 + 0.6) { Bt.lastQ = -1; Bt.phase = "input"; Bt.t = 0; if (cab) cab.ov = null; sayIn("batalha", "Sua vez! Repete com as setas: " + Bt.seq.map((k) => BARROW[k]).join(" "), 5); }
      } else if (Bt.phase === "wait" && Bt.t > 1.2) {
        Bt.round++;
        if (Bt.round < 3) battleRound();
        else {
          const win = Bt.hits >= 11;
          IN.battle = null; IN.ov = null; FS.slowEnd = FS.t + 0.1;
          for (const n of Bt.ring) Object.assign(n, { x: n.home.x, z: n.home.z, yaw: n.home.yaw, dance: n.home.dance, idle: n.home.idle });
          IN.sayQ = (win ? [["batalha", "Kauane venceu! " + Bt.hits + " de 15"], ["cabeca", "Tá bom, tá bom... perdi de novo. Você é brabíssima."], ["kauane", "Eu avisei, hein!"], ["cabeca", "Amigos?"], ["kauane", "Amigos. Mas na próxima ladeira eu te deixo comendo poeira."], ["breno", "Hahaha! Essa eu quero ver."]]
            : [["batalha", "Cabeça venceu! (" + Bt.hits + " de 15)"], ["cabeca", "Uhuul! Finalmente ganhei uma!"], ["kauane", "Sorte de principiante. Revanche na ladeira."], ["cabeca", "Fechou! Amigos?"], ["kauane", "...Amigos. Hmpf."]]).map(([w, l], k) => ({ t: k ? 2.9 : 0.4, who: w, line: l }));
          const cab2 = fNpc("cabeca"); if (cab2) { cab2.expr = "happy"; cab2.keepExpr = 1; }
          setExpr(rig.objs[0], look.face, "happy");
        }
      }
    }
    function festaTalk(who) {
      const pk = FS.pk, L = FLINES[who] || FLINES.fx;
      const Q = (arr) => { IN.sayQ = arr.map(([w, line], k) => ({ t: k ? 2.9 : 0.05, who: w, line })); };
      if (IN.sayQ && IN.sayQ.some((q) => q.who || q.fn)) return true;
      IN.sayQ = null;
      if ((pk === "kf" && who === "julie") || (pk === "julie" && who === "kf")) {
        if (!FS.greet) {
          FS.greet = 1;
          // Gabi e Kauane chegam de mansinho pra ver o K.F. com a Julie
          if (pk !== "gabi") walkTo("gabi", 2.7, 13.2, [4.2, 11.9]);
          if (pk !== "kauane") walkTo("kauane", 2.0, 12.4, [4.2, 11.9]);
          FS.react = 1;
          Q([["julie", "Oi, garoto tubarão!"], ["gabi", "...garoto tubarão?"], ["kauane", "Oxe. Que apelido é esse?"], ["kf", "E aí, Julie! Nem sabia que você vinha."], ["julie", "O Lucas é meu vizinho. Não ia perder o set dele por nada."], ["kf", "O cara tá brabo hoje, né?"], ["julie", "Tá demais! Fica aqui com a gente... quer dizer, comigo. Hehe."], ["julie", "Ei... o Kauã tá sozinho lá no salgadinho. Chama ele pra cá!"]]);
          IN.sayQ.push({ t: 2.9, who: "", line: "", fn: () => { FS.react = 0; for (const w of ["gabi", "kauane"]) { const n = fNpc(w); if (n && !n.hide) { n.expr = null; walkTo(w, n.home.x, n.home.z, null, () => (n.yaw = n.home.yaw)); } } } });
          return true;
        }
      }
      if ((pk === "kf" || pk === "julie") && who === "kaua" && FS.greet && !FS.main) {
        Q([[pk === "julie" ? "julie" : "kf", pk === "julie" ? "Kauã! Vem ficar com a gente lá no bar!" : "Ô Kauã, cola aqui com a gente!"], ["kaua", "Já vou, já vou..."]]);
        IN.sayQ.push({ t: 1.6, who: "", line: "", fn: () => cutBump() });
        return true;
      }
      if (pk === "kaua" && who === "mila" && FS.main && !FS.milaTalk) {
        FS.milaTalk = 1;
        Q([["mila", "Então, Kauã... você anda de skate também?"], ["kaua", "Ando. Comecei faz pouco tempo, mas tô pegando o jeito."], ["mila", "Eu ando na pista do centro. Um dia a gente racha uma sessão."], ["kaua", "S-sério? Fechou!"]]);
        return true;
      }
      if (pk === "gabi" && who === "diogo" && !FS.main) {
        Q([["diogo", "Opa! Pulseira da hora essa. Curte reggae?"], ["gabi", "Demais. Lá em casa só toca Cidade Negra e Natiruts."], ["diogo", "Sério? Eu toco numa banda com uns amigos. Uns covers e umas nossas."], ["gabi", "Mentira! Qual o nome?"], ["diogo", "Raízes. Tá até na camiseta, ó. Hahaha."], ["gabi", "Hahaha, propaganda gratuita. Gostei."], ["diogo", "Sábado tem ensaio na garagem do meu primo. Cola lá!"], ["gabi", "Fechou! Valeu, Diogo."]]);
        IN.sayQ.push({ t: 2.9, who: "", line: "", fn: () => { FS.main = 1; FS.slowAt = FS.t + 6; } });
        return true;
      }
      if (pk === "kauane" && (who === "cabeca" || who === "breno") && !FS.main) {
        Q([["cabeca", "Olha só quem chegou... a rainha da ladeira."], ["kauane", "Vai começar, Cabeça?"], ["cabeca", "Calma, calma! Na real... foi mal por aquele dia. A gente foi muito mal perdedor."], ["breno", "Foi feio mesmo. Você desceu aquela ladeira voando."], ["kauane", "...Tá. Desculpa também por ter chamado vocês de criança. Mas que pareceram, pareceram."], ["cabeca", "Hahaha! Justo. Ó, fiquei sabendo que você tá treinando uma manobra nova."], ["kauane", "Tô. Mas é segredo. Quando sair, vocês vão ver."], ["breno", "Então já é. Quando for lançar, chama a gente."], ["analivia", "Viu? Eu falei que ela não era brava, só marrenta! Hihi."], ["kauane", "Ana Lívia!"]]);
        IN.sayQ.push({ t: 2.9, who: "", line: "", fn: () => { FS.main = 1; FS.slowAt = FS.t + 6; } });
        return true;
      }
      sayIn(who, L[IN.li++ % L.length], 3.5);
      return true;
    }
    // pontos de conversa acompanham as pessoas (no andar de cima só dá pra falar estando lá)
    function festaSpots(R) {
      R.spots = R.spots.filter((s) => !s.npc);
      const djs = R.spots.find((s) => s.id === "dj"); if (djs) djs.label = DJ ? "" : FS.pk === "kf" ? "Tocar na cabine com o Luskinha ♫" : "Falar com o DJ Luskinha";
      for (const n of R.npcR) {
        if (n.hide || n.who === "lucas" || n.goal || (IN.pair && IN.pair.who === n.who)) continue;
        const nm = n.who === "fx" ? ART.LOOKS[n.look].name : WHO[n.who];
        R.spots.push({ id: "t_" + n.look + n.x.toFixed(1), npc: 1, x: n.x, z: n.z, r: 0.95, lv: (n.y || 0) > 1 ? 1 : 0, act: "ftalk", who: n.who, look: n.look, label: "Falar com " + nm, face: [n.x, n.z] });
      }
    }
    // ---- andar de cima: a escada da esquerda sobe até o mezanino em U ----
    function festaBlocked(x, z) {
      const R = IN.R, r = 0.27, [sx0, sx1, sz0, sz1] = R.stairs, lv = IN.lv || 0;
      if (x < -R.W + r || x > R.W - r || z < 0.28 || z > R.D - r) return true;
      const inSt = x > sx0 && x < sx1 && z > sz0 && z < sz1 + 0.05;
      if (lv === 2) return !(x > sx0 + r * 0.6 && x < sx1 - r * 0.6);
      if (lv === 1) {
        if (inSt) return IN.z < sz1 - 0.45;
        const ok = x < -R.MX - r || x > R.MX + r || z > R.MZB + r;
        if (!ok || z < R.MZ0 + r && x > sx1) return true;
        for (const [x0, z0, x1, z1] of R.solidsUp) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return true;
        for (const n of R.npcR) if (!n.hide && (n.y || 0) > 1 && Math.hypot(x - n.x, z - n.z) < 0.5) return true;
        return false;
      }
      if (inSt) return !(IN.z < sz0 + 0.4 && x > sx0 + r * 0.6 && x < sx1 - r * 0.6);
      for (const [x0, z0, x1, z1] of R.solids) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return true;
      for (const n of R.npcR) if (!n.off && !n.hide && !((n.y || 0) > 1) && !n.goal && !(IN.pair && n.who === IN.pair.who) && Math.hypot(x - n.x, z - n.z) < 0.5) return true;
      return false;
    }
    function festaLevel(R) {
      const [sx0, sx1, sz0, sz1] = R.stairs, onSt = IN.x > sx0 && IN.x < sx1 && IN.z > sz0 && IN.z < sz1;
      if (onSt) IN.lv = 2;
      else if (IN.lv === 2) IN.lv = IN.z >= sz1 ? 1 : 0;
      IN.y = IN.lv === 1 ? R.MY : IN.lv === 2 ? Math.max(0, Math.min(R.MY, (R.MY * (IN.z - sz0)) / (sz1 - sz0))) : 0;
    }
    // ---- dança a dois (depois da lenta): o casal roda pela pista. Setas: ⬆⬇ anda, ⬅➡ muda o rumo; parado, só balança.
    // Quem conduz: K.F. e Kauã conduzem; jogando com a Julie ou a Gabi, quem conduz é o K.F. / o Diogo e o giro é seu.
    const LEADS = { kf: 1, kaua: 1 };
    function pairFrame(dt, t) {
      const P = IN.pair, n = fNpc(P.who);
      if (!n) { IN.pair = null; return; }
      if (P.cx == null) { P.cx = (IN.x + n.x) / 2; P.cz = (IN.z + n.z) / 2; P.f = IN.yaw; P.h = IN.yaw; }
      P.spin = Math.max(0, P.spin - dt); P.dip = Math.max(0, P.dip - dt);
      const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), mv = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      P.h += turn * dt * 1.8;
      P.v = (P.v || 0) + (mv * 1.25 - (P.v || 0)) * Math.min(1, dt * 4);
      const hx = Math.cos(P.h), hz = -Math.sin(P.h);
      const nx = P.cx + hx * P.v * dt, nz = P.cz + hz * P.v * dt;
      const R = IN.R, lim = (x, z) => Math.abs(x) < R.W - 0.6 && z > 0.8 && z < R.D - 0.6 && !R.solids.some(([x0, z0, x1, z1]) => x > x0 - 0.5 && x < x1 + 0.5 && z > z0 - 0.5 && z < z1 + 0.5);
      if (lim(nx, nz)) { P.cx = nx; P.cz = nz; }
      // rodando: andando o casal gira junto (valsa); parado, gira bem devagar
      P.f += dt * (Math.abs(P.v) > 0.15 ? 2.0 * Math.sign(P.v || 1) : 0.35);
      const fx = Math.cos(P.f), fz = -Math.sin(P.f), d = 0.22;
      const meLead = !!LEADS[FS.pk];
      const leadPos = [P.cx - fx * d, P.cz - fz * d], folPos = [P.cx + fx * d, P.cz + fz * d];
      const sp = P.spin > 0 ? (1 - P.spin / 1.1) * Math.PI * 2 : 0, dp = P.dip > 0 ? Math.sin((1 - P.dip / 1.4) * Math.PI) : 0;
      const slowNow = FS.slowNow || FS.slowK > 0.5, B = FS.B, step = Math.abs(P.v) > 0.15 ? Math.sin(t * 8) : 0;
      const walkMix = (p) => { if (!step) return p; p.fxF = (p.fxF || 0) + step * 0.12; p.fxB = (p.fxB || 0) - step * 0.12; p.lf = Math.max(0, step) * 0.05; p.lb = Math.max(0, -step) * 0.05; return p; };
      const lead = walkMix(P.spin > 0 ? POSE({ lean: 0.04, hp: 0.05, hF: [0.32, 1.95, 0.12], hB: [0.08, 1.0, -0.3] }) : dp > 0 ? POSE({ lean: 0.1 + dp * 0.25, hp: 0.25 * dp + 0.1, hF: [0.42, 1.05 - dp * 0.15, 0.15], hB: [0.38, 1.1, -0.2] }) : slowNow ? SLOW_A(t, 0) : ART.lerpPose(SLOW_A(t, 0), CHARS.dance(0, B, 0.6), 0.35));
      const fol = walkMix(P.spin > 0 ? POSE({ lean: 0.02, hp: -0.05, hF: [0.1, 1.9, 0.12], hB: [0.1, 1.05, -0.28] }) : dp > 0 ? POSE({ lean: -0.35 * dp, hp: -0.35 * dp, hF: [0.25, 1.45, 0.17], hB: [0.1, 1.0 + dp * 0.3, -0.45] }) : slowNow ? SLOW_B(t, 0) : ART.lerpPose(SLOW_B(t, 0), CHARS.dance(0, B + 0.5, 0.6), 0.35));
      const leadO = { x: leadPos[0], z: leadPos[1], yaw: P.f, pose: lead }, folO = { x: folPos[0], z: folPos[1], yaw: P.f + Math.PI + sp, pose: fol };
      const mine = meLead ? leadO : folO, theirs = meLead ? folO : leadO;
      IN.x = mine.x; IN.z = mine.z; IN.yaw = mine.yaw; IN.ov = mine;
      n.ov = theirs; n.x = theirs.x; n.z = theirs.z;
      // quem é conduzido ri de olho fechado; quem conduz, sorriso bobo
      const folFace = "happy", leadFace = FS.pk === "kf" || P.who === "kf" ? "goofy" : "happy";
      n.expr = meLead ? folFace : leadFace;
      setExpr(rig.objs[0], look.face, meLead ? leadFace : folFace);
    }
    // ---- luzes da balada: tudo no ritmo; strobo a cada 8 tempos; luz negra fixa ----
    const LCOL = [[1, 0.25, 0.7], [0.25, 0.75, 1], [0.6, 0.3, 1], [1, 0.85, 0.2], [0.3, 1, 0.5]];
    const LC = (i) => LCOL[(((Math.floor(i) % 5) + 5) % 5) || 0]; // índice seguro (a batida pode vir negativa antes da música começar)
    function festaLights(R, D, dt, t) {
      const B = Math.max(0, FS.B || 0), f = ((B % 1) + 1) % 1, pulse = Math.exp(-f * 7), slow = FS.slowNow || FS.slowK > 0.5, strobe = !slow && (B % 8) < 0.12;
      const L = R.scene.lightCols || (R.scene.lightCols = new Float32Array(72));
      const set = (i, c, k) => { L[i * 3] = c[0] * k; L[i * 3 + 1] = c[1] * k; L[i * 3 + 2] = c[2] * k; };
      for (let i = 0; i < 24; i++) set(i, [0, 0, 0], 0);
      for (let i = 0; i < 6; i++) set(i, slow ? [0.6, 0.35, 1] : LC((i + Math.floor(B)) % 5), slow ? 0.55 : 0.45 + pulse * 0.9);
      set(6, slow ? [0.9, 0.4, 1] : LC(Math.floor(B) % 5), 0.8 + pulse * 0.5); set(7, slow ? [0.9, 0.4, 1] : LC((Math.floor(B) + 2) % 5), 0.8 + pulse * 0.5);
      for (let i = 8; i <= 10; i++) set(i, [1, 0.7, 0.4], 0.75);
      set(11, [1, 0.75, 0.45], 0.7); set(12, [1, 0.6, 0.9], 0.5);
      set(13, [1, 0.55, 0.2], 0.75 + Math.sin(t * 17) * 0.12); set(14, [1, 0.55, 0.2], 0.75 + Math.sin(t * 13 + 1) * 0.12);
      for (let i = 15; i <= 18; i++) set(i, [0.55, 0.3, 1], 0.65);
      set(19, [1, 0.3, 0.75], 0.9);
      if (strobe) for (let i = 0; i < 8; i++) set(i, [1, 1, 1], 1.6);
      R.scene.uv = 0.85;
      // piso de luz em ondas no tempo; na lenta, roxinho e calmo
      const sk = FS.slowK;
      for (const o of D.floor) {
        const w = (o.i + o.j + Math.floor(B)) % 5, on = ((o.i * 3 + o.j * 5 + Math.floor(B)) % 4) !== 0, c = LC(w), lv = strobe ? 1.6 : on ? 0.6 + pulse * 0.6 : 0.2;
        o.tint = [c[0] * lv * (1 - sk) + 0.45 * sk, c[1] * lv * (1 - sk) + 0.25 * sk, c[2] * lv * (1 - sk) + 0.75 * sk];
      }
      // moving heads varrendo a pista; lasers saindo da cabine nas partes mais animadas
      for (const b of D.beams) {
        const k = b.k, a = t * (slow ? 0.25 : 0.7) * (k % 2 ? -1 : 1) + k * 1.1, tilt = 0.3 + Math.sin(t * (slow ? 0.3 : 0.8) + k) * 0.22;
        b.hidden = slow && k % 2 === 1;
        b.mo = M.mul(M.T(b.x, R.H - 0.42, b.z), M.mul(M.RY(a), M.mul(M.RX(tilt), M.S(1, 6.6, 1))));
        if (b.k >= 6) b.hidden = slow;
        b.tint = [0.55 + pulse * 0.5, 0.55 + pulse * 0.5, 0.55 + pulse * 0.5];
      }
      const drop = !slow && (B % 32) >= 16;
      clubFx(R, D, t, B, { lasers: drop ? 1 : 0, slow, pulse, strobe, led: slow ? "calm" : drop ? "eq" : "wave", hot: 0 });
    }
    // lasers, telão de LED, fumaça e as luzes extras (a pista normal e a cabine do DJ usam a mesma coisa)
    function clubFx(R, D, t, B, o) {
      const L = R.scene.lightCols, f = ((B % 1) + 1) % 1, pulse = o.pulse != null ? o.pulse : Math.exp(-f * 7);
      const set = (i, c, k) => { L[i * 3] = c[0] * k; L[i * 3 + 1] = c[1] * k; L[i * 3 + 2] = c[2] * k; };
      for (const l of D.lasers) {
        const on = o.lasers > 0 && (l.o[1] < 3 || o.lasers > 1);
        l.hidden = !on;
        if (!on) continue;
        const yw = l.yb + (l.k - (l.o[0] === 0 ? 2.5 : 3.5)) * l.sp + Math.sin(t * (o.hot ? 2.2 : 1.4) + l.k * 0.3) * 0.28, pt = -(l.pd || 0) - 0.04 + Math.sin(t * 0.9 + l.k) * 0.05;
        l.mo = M.mul(M.T(l.o[0], l.o[1], l.o[2]), M.mul(M.RY(yw), M.mul(M.RX(pt), M.S(1, 1, 16))));
      }
      const C = LC(Math.floor(B / 4) % 5), C2 = LC((Math.floor(B / 4) + 2) % 5);
      if (D.led) for (const p of D.led) {
        let k = 0.15, c = C;
        if (o.flash > 0) { k = 0.5 + o.flash * 0.6; c = C2; }
        else if (o.led === "eq") { const h = (Math.abs(Math.sin(p.i * 1.3 + Math.floor(B * 2) * 0.9)) * 5 + pulse * 1.5) | 0; k = p.j <= h ? 0.35 + pulse * 0.9 : 0.06; c = p.j > 3 ? C2 : C; }
        else if (o.led === "build") { const u = o.build || 0, on = ((p.i + p.j + Math.floor(B * (2 + u * 6))) % 3) === 0; k = on ? 0.3 + u * 1.2 : 0.05; c = [1, 1, 1]; }
        else if (o.led === "chev") { const v = Math.abs(p.i - 6.5) * 0.5 + p.j * 0.5 - B * 2; k = ((Math.floor(v) % 2) + 2) % 2 ? 0.5 + pulse * 0.7 : 0.08; c = (Math.floor(B / 2) % 2) ? C : C2; }
        else if (o.led === "calm") { k = 0.18 + 0.12 * Math.sin(t * 0.8 + p.i * 0.4 + p.j * 0.3); c = [0.6, 0.35, 1]; }
        else { const w = Math.sin(p.i * 0.6 - B * Math.PI * 0.5 + p.j * 0.3); k = 0.12 + Math.max(0, w) * (0.4 + pulse * 0.5); c = w > 0.6 ? C2 : C; }
        p.tint = [c[0] * k, c[1] * k, c[2] * k];
      }
      if (D.fog) { const k = 0.7 + pulse * 0.4 + (o.flash || 0) * 0.8; D.fog.tint = [C[0] * 0.5 + 0.5 * k, C[1] * 0.5 + 0.4 * k, C[2] * 0.5 + 0.6 * k]; }
      if (D.neon) { const k = 0.8 + pulse * 0.5; D.neon.tint = [k, k, k]; }
      set(20, o.flash > 0 ? [1, 1, 1] : C, 0.7 + pulse * 0.8 + (o.flash || 0) * 1.5);
      set(21, C2, 0.6 + pulse * 0.6); set(22, C, 0.6 + pulse * 0.6);
      set(23, o.strobe ? [1, 1, 1] : C2, o.strobe ? 1.8 : 0.35 + pulse * 0.5);
    }
    const cupG = Rn.upload((() => { const m = new Mesh(); m.tube([0, -0.06, 0], [0, 0.06, 0], 0.035, 0.042, 8, hex(0xe0302b)); m.tube([0, 0.06, 0], [0, 0.065, 0], 0.042, 0.042, 8, hex(0xffffff)); m.tube([0.01, 0.06, 0], [0.03, 0.15, 0], 0.005, 0.005, 3, hex(0xff4fa3)); return m; })());
    const coxG = Rn.upload((() => { const m = new Mesh(); m.ball([0, 0.02, 0], 0.04, hex(0xd88a3a), 0, 7, 5, { sy: 1.25 }); return m; })());
    function festaFrame(R, D, dt, t) {
      if (!FS) return;
      const pkNow = pkey();
      if (pkNow !== FS.pk && !IN.cut) {
        if (pkNow === "manu") { ui.inside && ui.inside("leave"); say("A MANU PREFERE FICAR EM CASA (VIDEOGAME E SORVETE)", 2.6, true); return; }
        festaEnter(R);
      }
      FS.t += dt;
      FS.B += (dt * (FS.bpm > 140 ? FS.bpm / 2 : FS.bpm)) / 60;
      FS.slowK = Math.max(0, Math.min(1, FS.slowK + (FS.slowNow ? dt / 2 : -dt / 3)));
      festaLevel(R);
      discoFx(R, D, dt, t);
      if (R.scene.amb) R.scene.amb = R.scene.amb.map((v) => v * (0.85 - FS.slowK * 0.25));
      festaLights(R, D, dt, t);
      // gente: anda até o ponto, troca de cara (curtindo, cantando), olha a cena
      for (const n of R.npcR) {
        if (n.hide) continue;
        if (n.goal) {
          const dx = n.goal.x - n.x, dz = n.goal.z - n.z, dd = Math.hypot(dx, dz);
          if (dd < 0.08) { const g = n.goal; n.goal = null; if (g.face) n.yaw = yawTo(n.x, n.z, g.face[0], g.face[1]); if (g.then) g.then(); }
          else { const sp = Math.min(dd, dt * 1.3); n.x += (dx / dd) * sp; n.z += (dz / dd) * sp; n.yaw = Math.atan2(-dz, dx); n.walkPh = (n.walkPh || 0) + dt * 9; }
        } else if (n.walk && !IN.battle && !FS.slowNow) {
          if (n.wait > 0) n.wait -= dt;
          else { const w = n.walk[n.wi % n.walk.length]; n.goal = { x: w[0], z: w[1], then: () => { n.wi++; n.wait = 2 + (n.wi % 3) * 2; } }; }
        }
        if (n.who === "fx" && !n.ov) {
          n.exT = (n.exT || Math.random() * 6) - dt;
          if (n.exT <= 0) { n.exT = 3 + Math.random() * 6; n.expr = n.dance != null ? ["happy", "sing", null, "happy"][Math.floor(Math.random() * 4)] : Math.random() < 0.4 ? "happy" : null; }
        }
        if (FS.react && (n.who === "gabi" || n.who === "kauane") && !n.goal && !n.ov) n.expr = "surprise";
        setExpr(n.rig.objs[0], faceOfLook(n.look), n.expr);
      }
      // copo que cai na cena do esbarrão
      if (!D.cup) D.cup = { g: cupG, mo: M.I(), hidden: true };
      D.cup.hidden = !(IN.cut && FS.cup);
      if (!D.cup.hidden) D.cup.mo = M.mul(M.T(FS.cup.x, FS.cup.y, FS.cup.z), M.RZ(FS.cup.r || 0));
      if (!D.hand) D.hand = { g: cupG, mo: M.I(), hidden: true };
      const h = !IN.cut && !IN.dancing && !IN.pair && (IN.cup || IN.snack > 0) && rig.F ? handOf(rig, look, "F") : null;
      D.hand.hidden = !h;
      if (h) { D.hand.g = IN.snack > 0 ? coxG : cupG; D.hand.mo = M.T(h[0], h[1] + 0.04, h[2]); }
      if (IN.snack > 0) IN.snack -= dt;
      if (DJ) { djFrame(R, D, dt, t); return; }
      if (IN.cut) { cutTick(dt); return; }
      if (!IN.pair) IN.ov = null;
      if (IN.pair) pairFrame(dt, t);
      else if (IN.dancing) setExpr(rig.objs[0], look.face, "happy");
      else if (!IN.battle) setExpr(rig.objs[0], null, null);
      if (IN.battle) {
        // setas = passos na batalha
        for (const k of BKEYS) { if (keys[k] && !FS.keys[k]) battleKey(k); FS.keys[k] = keys[k]; }
        battleFrame(dt);
      }
      festaSpots(R);
      // Kauã (jogando com ele): depois do salgadinho o K.F. chama; indo até eles, esbarra na Mila
      if (FS.pk === "kaua" && !FS.main) {
        if (!FS.call && ((FS.ate && FS.t > FS.ate + 3.5) || FS.t > 25)) { FS.call = 1; IN.sayQ = [{ t: 0.4, who: "kf", line: "Ô Kauã! Larga essa coxinha e cola aqui com a gente!" }, { t: 3.2, who: "julie", line: "Vem, Kauã! A gente tá aqui perto do bar." }]; }
        if (FS.call && IN.x > -5.2 && IN.lv === 0 && !(IN.sayQ && IN.sayQ.length)) cutBump();
      }
      if (FS.main && !FS.slow && FS.t > FS.slowAt && !(IN.sayQ && IN.sayQ.length) && IN.lv === 0) cutSlow();
      if (FS.slowEnd && FS.t > FS.slowEnd) {
        FS.slowEnd = 0;
        if (FS.slowNow) ui.festa && ui.festa("next", { force: 1 });
        for (const n of R.npcR) if (n.who === "fx") Object.assign(n, { x: n.home.x, z: n.home.z, yaw: n.home.yaw, dance: n.home.dance, idle: n.home.idle });
        for (const w of ["kf", "julie", "kaua", "mila", "gabi", "diogo"]) { const n = fNpc(w); if (n && n.idle && /^slow/.test(n.idle) && !(IN.pair && IN.pair.who === w)) Object.assign(n, { idle: null, dance: [0, 13, 2, 3, 6, 4][["kf", "julie", "kaua", "mila", "gabi", "diogo"].indexOf(w)] }); }
      }
    }
    // teclas da festa: Espaço dança/para, J troca o passo, K passo especial (K.F.: break), L dança a dois
    function festaKey(k) {
      if (IN && IN.R.id === "meteoros") return metKey(k);
      if (!FS || !IN || IN.R.id !== "festa" || IN.cut || (IN.battle && k !== "cam")) return;
      const say1 = (line) => ui.inside && ui.inside("say", { who: "", line, mini: 1 });
      if (IN.pair) {
        if (k === "next") { IN.pair.spin = 1.1; say1("Girou! ♪"); }
        else if (k === "special") { IN.pair.dip = 1.4; say1("Balancinho ♪"); }
        else if (k === "pair" || k === "dance") { const n = fNpc(IN.pair.who); if (n) { n.ov = null; n.x = IN.x + Math.cos(IN.yaw) * 0.5; n.z = IN.z - Math.sin(IN.yaw) * 0.5; n.yaw = IN.yaw + Math.PI; n.idle = null; n.dance = 0; } IN.pair = null; IN.ov = null; }
        return;
      }
      if (k === "cam") { FS.cam = ((FS.cam || 0) + 1) % 5; say1("Câmera: " + ["atrás", "de lado", "de cima", "de frente", "girando"][FS.cam]); return; }
      if (k === "pair") {
        const pw = PARTNER[FS.pk], n = pw && fNpc(pw);
        if (!FS.pairOk || !n) { say1(FS.pairOk ? "Cadê o seu par?" : "Isso fica pra depois da música lenta ;)"); return; }
        if (Math.hypot(n.x - IN.x, n.z - IN.z) > 2.4) { say1("Chega mais perto de " + WHO[pw] + "!"); return; }
        IN.dancing = null; IN.pair = { who: pw, spin: 0, dip: 0 }; n.goal = null; n.idle = null; n.dance = null;
        sayIn(pw, { julie: "Hihi... vem!", kf: "Bora, Julie!", mila: "Só não pisa no meu pé, hein!", diogo: "Bora, Gabi!" }[pw] || "Bora!", 2.4);
        return;
      }
      if (k === "dance") { IN.dancing = IN.dancing ? null : { k: 0 }; IN.cup = null; if (IN.dancing) say1("♪ " + CHARS.DANCE_NAMES[0]); return; }
      if (k === "next") { const c = IN.dancing && IN.dancing.k < 14 ? IN.dancing.k : -1; IN.dancing = { k: (c + 1) % 14 }; IN.cup = null; say1("♪ " + CHARS.DANCE_NAMES[IN.dancing.k]); return; }
      if (k === "special") {
        IN.cup = null;
        if (FS.pk === "kf") { const c = IN.dancing && IN.dancing.k >= 20 ? IN.dancing.k : 19; const n2 = c >= 24 ? 20 : c + 1; IN.dancing = { k: n2 }; say1("Break: " + CHARS.BREAK_NAMES[n2 - 20]); }
        else { const s2 = SIGN[FS.pk] != null ? SIGN[FS.pk] : 4; IN.dancing = { k: s2 }; say1("Passo especial: " + CHARS.DANCE_NAMES[s2]); }
      }
    }

    // ================= cabine do Luskinha: o K.F. toca em primeira pessoa (D vinil, F/J pads, K CDJ e crossfader) =================
    // a pista dança virada pra cabine e reage (acertou: enlouquece; errou: fica meio decepcionada). No flow, a cabeça
    // do K.F. vai pra uma lembrança que nunca existiu, gravada numa filmadora: ele e a Julie num conversível na orla
    let DJ = null, MEM = null;
    const DJH = (() => { try { return JSON.parse(localStorage.getItem("plaza-dj") || "{}"); } catch (e) { return {}; } })();
    const djSave = () => { try { localStorage.setItem("plaza-dj", JSON.stringify(DJH)); } catch (e) {} };
    const DJ_EYE = [0, 2.02, 16.5];
    function djTalk() {
      if (DJ) return true;
      DJ = { on: 1, u: 0.45, va: 0, ja: 0, xf: -0.07, xfT: 0.07, fx: [0, 0, 0, 0], sad: 0, play: null, open: 0, memN: 0, hid: rig.objs.map((o) => !!o.hidden) };
      IN.lock = 1; IN.dancing = null; IN.cup = null; IN.pair = null;
      rig.objs.forEach((o) => (o.hidden = true));
      const L = DJH.intro ? [
        { t: 0.3, who: "lucas", line: ["A cabine é sua, parceiro. Solta o som!", "Volta aqui! A pista tava pedindo você.", "Lembra: sente a música, não só os botões."][(DJH.n = (DJH.n || 0) + 1) % 3] },
      ] : [
        { t: 0.3, who: "lucas", line: "Ô K.F.! Sobe aqui na cabine que eu vou te passar a manha." },
        { t: 3.4, who: "lucas", line: "Na esquerda é o vinil: o D faz o scratch. O F e o J são os pads de efeito." },
        { t: 4.0, who: "lucas", line: "Na direita é o CDJ, e o K passa o crossfader: é ali que uma música vira a outra." },
        { t: 4.0, who: "lucas", line: "E o segredo: não fica parado. Dança junto, olha pra pista. Eles sentem quando você sente." },
        { t: 4.2, who: "kf", line: "Bora. Deixa comigo." },
      ];
      IN.sayQ = L; DJ.openAt = FS.t + L.reduce((s, q) => s + q.t, 0) + 2.4;
      if (!DJH.intro) { DJH.intro = 1; } djSave();
      return true;
    }
    function djExit() {
      if (!DJ) return;
      if (DJ.memOn) memSet(false);
      rig.objs.forEach((o, i) => (o.hidden = DJ.hid[i]));
      const n = fNpc("lucas"); if (n) n.ov = null;
      for (const m of IN.R.npcR) m.djc = null;
      IN.lock = 0; IN.cutCam = null; IN.x = 0; IN.z = 14.2; IN.yaw = -Math.PI / 2 + Math.PI; IN.sayQ = []; IN.disco = null;
      DJ = null;
    }
    function djCmd(ev, d) {
      if (!DJ) return;
      if (ev === "start") { const sk = SONG_MEM[d.song]; setTimeout(() => { try { if (MEM_SCENES[sk]) memScene(sk); else if (sk === "clubJu" || sk === "euph") memCore(); else if (sk === "disco") djCrowd70(IN.R); } catch (e) { console.error(e); } }, 60); DJ.Bl = NaN; DJ.song = d.song; DJ.dur = 0; DJ.play = { streak: 0, hits: 0, mem: d.mem || 0 }; DJ.per = d.per; DJ.ph = d.ph; DJ.B = 0; DJ.notes = null; DJ.sad = 0; }
      else if (ev === "charts") DJ.notes = d.all && d.all.dj;
      else if (ev === "tick") { if (d.dur) DJ.dur = d.dur; if (d.t != null && d.t !== DJ.tt) DJ.tickAt = FS.t; if (d.t != null) { DJ.per = d.per || DJ.per; DJ.ph = d.ph != null ? d.ph : DJ.ph; DJ.B = (d.t - DJ.ph) / DJ.per; DJ.tt = d.t; } }
      else if (ev === "hit" && DJ.play) {
        DJ.play.streak++; DJ.play.hits++; const l = d && d.l != null ? d.l : 1; DJ.fx[l] = 1;
        if (l === 3) DJ.xfT = -DJ.xfT;
      } else if (ev === "cam") DJ.cam = d && d.i != null ? d.i : ((DJ.cam || 0) + 1) % DJ_CAMS.length;
      else if (ev === "miss" && DJ.play) {
        // um erro solto só desanima uns poucos e rapidinho; esvaziar o medidor desanima a pista toda (as primeiras notas não contam)
        DJ.play.streak = 0;
        if (DJ.play.hits >= 6 || (d && d.big)) { DJ.sad = Math.max(DJ.sad, d && d.big ? 2.6 : 0.7); DJ.sadBig = !!(d && d.big); }
        if (DJ.memOn) memSet(false);
      }
      else if (ev === "end") { DJ.play = null; if (DJ.memOn) memSet(false); if (d && d.leave) djExit(); else if (d && !d.quit) DJ.endCheer = FS.t; }
    }
    // ---- as lembranças do set: cada música leva o K.F. pra um lugar (ou faz o club explodir) ----
    const SONG_MEM = { tb9netvSOrc: "orla", uPhWWs49fgY: "clubJu", LWDQxZE4dBs: "club", P7fKBeRUC3g: "fest", enGaEfAoLik: "club", xvTQV7vncEo: "space", "bfl76Sr-Rsk": "greece", dEOmR6b0IqM: "disco", NmJmtKFAhiE: "euph", HBxt_v0WF6Y: "city" };
    const MEM_GRADE = { orla: "film", clubJu: "red", fest: "warm", space: "synth", greece: "warm", euph: "euph", city: "synth" };
    const MEM_IN_CLUB = { club: 1, disco: 1, clubJu: 1, euph: 1 };
    // "I still believe in your eyes" (versão de ~4 min e a estendida de ~7 min): close nos olhos dela
    const LAMOUR_LINES = [55.47, 60.33, 67.45, 74.75, 81.58, 88.17, 95.67, 102.18, 108.87, 126.32, 134.13, 143.18, 145.21, 158.86, 164.14, 171.29, 177.96, 184.69, 202.32, 205.12, 209.74, 212.23, 233.89, 235.37];
    const LAMOUR_EYES = [55.47, 81.58, 209.74, 235.37];
    const EYES_AT = { 242: [55.47, 81.58, 209.74, 235.37], 418: [14.32, 40.86, 223.17, 254.23] };
    const FW = Math.PI / 2;
    const fxLooks = () => Object.keys(ART.LOOKS).filter((k) => /^fx\d+$/.test(k) && k !== "fx27" && ART.LOOKS[k].name !== "Marcão");
    // gente (reaproveita os figurantes da festa, com camiseta trocada pra ninguém ficar gêmeo)
    function memPeople(n, seed, over) {
      const R1 = ART.rng(seed), keys = fxLooks(), out = [];
      for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R1() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
      const TOPS = [0x2f6fd8, 0xe8262b, 0xf4f4f4, 0xffd23f, 0x2fae6a, 0x8c5cff, 0xff8a1f, 0xff4fa3, 0x3fd0ff, 0x1b1530];
      for (let i = 0; i < n; i++) {
        const k = keys[i % keys.length], base = ART.LOOKS[k], tp = TOPS[Math.floor(R1() * TOPS.length)];
        const look = Object.assign({}, base, { phones: null, walkman: false }, i >= keys.length || R1() < 0.5 ? { top: tp, top2: tp, print: null } : {}, over ? over(R1, i) : {});
        out.push({ rig: ART.makeRig(Rn, look), face: base.face, ph: R1() * 6.28, sp: 0.8 + R1() * 0.5, r: R1(), x: 0, y: 0, z: 0, yaw: 0 });
      }
      return out;
    }
    const headPos = (r, lk, p) => { const H = r.F[CHARS.BONE.head], hs = (ART.LOOKS[lk] && ART.LOOKS[lk].headScale) || 1; return M.pt(M.mul(H, M.S(hs, hs, hs)), p || [0.1, 0.2, 0]); };
    const walkM = (ph, o) => POSE(Object.assign({ walk: 1, fxF: Math.sin(ph) * 0.24, fxB: -Math.sin(ph) * 0.24, lf: Math.max(0, Math.cos(ph)) * 0.08, lb: Math.max(0, -Math.cos(ph)) * 0.08, dip: Math.abs(Math.cos(ph)) * 0.015, hF: [0.04 - Math.sin(ph) * 0.12, 0.95, 0.27], hB: [0.04 + Math.sin(ph) * 0.12, 0.95, -0.27] }, o));
    // corrida: joelho sobe, passada longa, braço solto balançando e o corpo quicando (leve, de quem corre rindo)
    const runP = (ph, o) => { const s = Math.sin(ph), c = Math.cos(ph); return POSE(Object.assign({ walk: 1, lean: 0.16, twist: s * 0.16, roll: s * 0.04, hp: -0.04, fxF: s * 0.46, fxB: -s * 0.46, lf: Math.max(0, c) * 0.34, lb: Math.max(0, -c) * 0.34, dip: -Math.abs(c) * 0.03 + 0.03, hF: [0.14 - s * 0.3, 1.08 + Math.max(0, -s) * 0.12, 0.24], hB: [0.14 + s * 0.3, 1.08 + Math.max(0, s) * 0.12, -0.24] }, o)); };
    // núcleo: os dois (o K.F. sem fone, a Julie com o cabelo no vento) e o conversível vermelho
    function memCore() {
      if (MEM) return MEM;
      const car = new Mesh(), red = hex(0xd8282c), redD = hex(0xb01e22), chr = hex(0xd8dce4), seat = hex(0xe8d8b0);
      car.box(-0.9, 0.28, 0.55, 0.9, 0.78, 2.15, red, { top: red }); car.box(-0.9, 0.28, -2.15, 0.9, 0.8, -0.95, red, { top: red });
      for (const sx of [-1, 1]) car.box(sx > 0 ? 0.8 : -0.9, 0.28, -0.95, sx > 0 ? 0.9 : -0.8, 0.82, 0.55, red, { top: redD });
      car.box(-0.8, 0.28, -0.95, 0.8, 0.34, 0.55, hex(0x2a2226));
      car.box(-0.84, 0.56, 0.45, 0.84, 0.86, 0.55, hex(0x2a2226));
      for (const sx of [-1, 1]) { car.box(sx * 0.42 - 0.27, 0.34, -0.55, sx * 0.42 + 0.27, 0.52, -0.05, seat); car.box(sx * 0.42 - 0.27, 0.52, -0.62, sx * 0.42 + 0.27, 1.12, -0.5, seat); car.box(sx * 0.42 - 0.12, 1.12, -0.6, sx * 0.42 + 0.12, 1.28, -0.52, seat); }
      car.box(-0.75, 0.34, -0.95, 0.75, 0.7, -0.7, seat);
      for (const z of [-2.18, 2.18]) car.box(-0.95, 0.3, z - 0.04, 0.95, 0.42, z + 0.04, chr);
      for (const sx of [-1, 1]) { car.ball([sx * 0.62, 0.6, 2.16], 0.11, hex(0xfff4d0), 2, 8, 5, { sz: 0.4 }); car.box(sx * 0.7 - 0.13, 0.55, -2.17, sx * 0.7 + 0.13, 0.66, -2.14, hex(0xff3030), { m: 2 }); car.tube([sx * 0.84, 0.82, 0.55], [sx * 0.78, 1.22, 0.38], 0.022, 0.022, 5, chr, 1); }
      car.tube([-0.78, 1.22, 0.38], [0.78, 1.22, 0.38], 0.022, 0.022, 5, chr, 1);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, b = ((k + 1) / 14) * Math.PI * 2, P2 = (q) => [0.42 + Math.cos(q) * 0.17, 0.98 + Math.sin(q) * 0.17 * 0.8, 0.26 - Math.sin(q) * 0.17 * 0.6]; car.tube(P2(a), P2(b), 0.016, 0.016, 5, hex(0x1b1a22)); }
      car.tube([0.42, 0.98, 0.26], [0.42, 0.82, 0.45], 0.02, 0.02, 5, hex(0x1b1a22));
      const wheel = new Mesh(); wheel.tube([-0.11, 0, 0], [0.11, 0, 0], 0.32, 0.32, 14, hex(0x16161a)); wheel.tube([-0.115, 0, 0], [0.115, 0, 0], 0.17, 0.17, 10, chr, 1); wheel.box(-0.118, -0.03, -0.15, 0.118, 0.03, 0.15, hex(0x8a8c94));
      const wg = Rn.upload(wheel);
      // brilhinho no rosto (Euphoria): pontinhos acesos embaixo dos olhos, presos na cabeça dela
      const glit = new Mesh(); for (const sz of [-1, 1]) for (let k = 0; k < 7; k++) { const x = 0.195 - (k % 3) * 0.006, y = 0.19 - Math.floor(k / 3) * 0.018 - (k % 2) * 0.008, z = sz * (0.05 + (k % 3) * 0.016); glit.box(x - 0.005, y - 0.005, z - 0.005, x + 0.005, y + 0.005, z + 0.005, hex([0xffffff, 0xe0c8ff, 0xa8e8ff][k % 3]), { m: 2 }); }
      MEM = {
        car: { g: Rn.upload(car), mo: M.I() }, wheels: [0, 1, 2, 3].map(() => ({ g: wg, mo: M.I() })),
        kf: ART.makeRig(Rn, Object.assign({}, ART.LOOKS.kf, { phones: null, walkman: false })), ju: ART.makeRig(Rn, Object.assign({}, ART.LOOKS.julie, { windHair: 1 })),
        glit: { g: Rn.upload(glit, { outline: false }), mo: M.I(), hidden: true }, S: {}, off: 0, n: 0,
      };
      return MEM;
    }
    const E2 = (r, who, e) => setExpr(r.objs[0], faceOfLook(who), e);
    function carAt(m, mo, spin) { m.car.mo = mo; [[0.83, 1.35], [-0.83, 1.35], [0.83, -1.35], [-0.83, -1.35]].forEach(([x, z], i) => (m.wheels[i].mo = M.mul(mo, M.mul(M.T(x, 0.32, z), M.RX(spin))))); }
    // os dois sentados no conversível (base = matriz do carro)
    function seatBoth(m, mo, t, mt, o) {
      m.kf.pose(M.mul(mo, M.mul(M.T(0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: 0.02, hp: 0.06, hy: (o.kfLook ? -0.95 : -0.15) + Math.sin(mt * 0.7) * 0.06, hF: [0.56, 1.02, 0.12], hB: [0.56, 1.02, -0.12] }));
      E2(m.kf, "kf", "happy");
      if (o.juStand) m.ju.pose(M.mul(mo, M.mul(M.T(-0.42, 0.24, -0.3), M.RY(-FW))), POSE({ lean: -0.08, hp: (o.juHp != null ? o.juHp : -0.25) + Math.sin(mt * 1.3) * 0.08, hy: o.juHy || 0.3, twist: Math.sin(mt * 0.9) * 0.1, roll: Math.sin(mt * 1.1) * 0.05, hF: o.oneHand ? [0.1, 2.0, 0.32] : [0.05, 1.98, 0.34], hB: o.oneHand ? [0.3, 1.0, -0.4] : [0.05, 1.98, -0.34] }));
      else m.ju.pose(M.mul(mo, M.mul(M.T(-0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: -0.06, hp: o.look ? 0.03 : -0.06, hy: o.juHy != null ? o.juHy : o.look ? 0.85 : -0.25 + Math.sin(mt * 0.5) * 0.15, hF: o.handUp ? [0.1, 1.95, 0.4] : [0.12, 1.0, 0.46], hB: [0.32, 0.78, -0.08] }));
      E2(m.ju, "julie", o.look || o.juStand || o.handUp ? "happy" : null);
    }

    // ======== 1. orla no pôr do sol (My Love): conversível, a cidade cheia de gente, e ela correndo na areia com o mar atrás ========
    function sceneOrla(m) {
      const L = 40, R1 = ART.rng(2001), seg = new Mesh(), asf = hex(0x3a3842), wt = hex(0xf2efe6), bk = hex(0x1b1a22);
      seg.quad([-4, 0, 0], [-4, 0, L], [4, 0, L], [4, 0, 0], asf);
      for (let k = 0; k < L / 4; k++) seg.box(-0.08, 0, k * 4, 0.08, 0.008, k * 4 + 2, wt);
      for (const sx of [-1, 1]) seg.box(sx > 0 ? 4 : -4.25, 0, 0, sx > 0 ? 4.25 : -4, 0.16, L, hex(0xb8b4a8));
      for (const [x0, x1] of [[4.25, 8.2], [-8.2, -4.25]]) for (let k = 0; k < L * 2; k++) { const z = k * 0.5, w = Math.sin(k * 0.9) * 0.6; seg.quad([x0, 0.16, z], [x0, 0.16, z + 0.5], [(x0 + x1) / 2 + w, 0.16, z + 0.5], [(x0 + x1) / 2 + w, 0.16, z], k % 2 ? wt : bk); seg.quad([(x0 + x1) / 2 + w, 0.16, z], [(x0 + x1) / 2 + w, 0.16, z + 0.5], [x1, 0.16, z + 0.5], [x1, 0.16, z], k % 2 ? bk : wt); }
      seg.quad([-17, 0.04, 0], [-17, 0.04, L], [-8.2, 0.04, L], [-8.2, 0.04, 0], hex(0xe8c890)); seg.quad([-17.5, 0.02, 0], [-17.5, 0.02, L], [-16.6, 0.03, L], [-16.6, 0.03, 0], hex(0xfff6e0));
      seg.quad([-16.6, 0.035, 0], [-16.6, 0.035, L], [-15.2, 0.04, L], [-15.2, 0.035, 0], hex(0xc8a070)); // areia molhada
      seg.box(-8.4, 0, 0, -8.2, 0.45, L, hex(0xd8d0c0));
      for (const z of [8, 28]) for (const sx of [1, -1]) { const x = sx * 4.6; seg.tube([x, 0.16, z], [x, 5.6, z], 0.07, 0.05, 6, hex(0x5a5c64)); seg.tube([x, 5.6, z], [x - sx * 1.2, 5.8, z], 0.04, 0.04, 5, hex(0x5a5c64)); seg.box(x - sx * 1.2 - 0.18, 5.62, z - 0.12, x - sx * 1.2 + 0.18, 5.75, z + 0.12, hex(0xffd890), { m: 2 }); }
      const palm = (x, z, h, lean) => { let p0 = [x, 0.16, z]; for (let k = 0; k < 6; k++) { const p1 = [x + lean * Math.pow((k + 1) / 6, 2), 0.16 + (h * (k + 1)) / 6, z]; seg.tube(p0, p1, 0.17 - k * 0.015, 0.16 - k * 0.015, 7, hex(k % 2 ? 0x8a6a42 : 0x9a7a4a)); p0 = p1; }
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; seg.ball([p0[0] + Math.cos(a) * 1.0, p0[1] - 0.3, p0[2] + Math.sin(a) * 1.0], 1.0, hex(k % 2 ? 0x2f8a4a : 0x3a9a58), 0, 6, 3, { sy: 0.18, sx: 1.4, sz: 0.5 }); } };
      palm(-6.6, 3, 7.5, -0.9); palm(-6.8, 18, 8, 0.8); palm(-6.4, 33, 7, -0.6); palm(6.6, 18, 6.5, 0.6);
      // guarda-sol e cadeiras na areia, quiosque, bicicletas encostadas
      for (const [x, z, c] of [[-9.2, 34, 0xff4fa3], [-9.4, -12, 0x3fd0ff]]) { seg.tube([x, 0, z], [x, 2.2, z], 0.03, 0.03, 4, hex(0xf4f4f4)); seg.ball([x, 2.0, z], 1.1, hex(c), 0, 10, 4, { sy: 0.32 }); seg.box(x + 0.5, 0, z - 0.3, x + 1.5, 0.35, z + 0.3, hex(0xf4f4f4)); }
      seg.box(-7.9, 0.16, 11, -5.9, 2.4, 13.2, hex(0xf0e0c0), { top: hex(0x2fae6a) }); seg.box(-8.0, 2.4, 10.8, -5.8, 2.6, 13.4, hex(0xff8a1f));
      let z = 0;
      while (z < L) {
        const w = 5 + R1() * 4, h = 8 + R1() * 9, x0 = 9.5 + R1() * 1.5, c = [0xe8c890, 0xe0a890, 0xb8cce0, 0xe8b870, 0xb0c8a8, 0xf0d0b8][Math.floor(R1() * 6)];
        seg.box(x0, 0, z, x0 + 7, h, z + w - 0.6, hex(c), { top: hex(0xb8603a) }); seg.box(x0 - 0.5, 2.6, z + 0.3, x0, 2.75, z + w - 0.9, hex([0x2a6a8a, 0xb83a3a, 0x3a7a5a][Math.floor(R1() * 3)]));
        for (let fy = 2; fy < h - 1; fy += 2.4) for (let fz = z + 0.6; fz < z + w - 1.4; fz += 1.5) seg.quad([x0 - 0.02, fy, fz], [x0 - 0.02, fy, fz + 0.8], [x0 - 0.02, fy + 1.1, fz + 0.8], [x0 - 0.02, fy + 1.1, fz], R1() < 0.15 ? hex(0xffd890) : hex(0x6a8aa8), 0);
        z += w;
      }
      const st = new Mesh();
      st.quad([-600, -0.06, -500], [-600, -0.06, 500], [-17, -0.06, 500], [-17, -0.06, -500], hex(0x2f6a9a));
      st.quad([-400, -0.04, -14], [-400, -0.04, 34], [-20, -0.04, 14], [-20, -0.04, 6], hex(0xffb060), 2); // caminho do sol no mar
      st.ball([-420, 5, 20], 26, hex(0xffa858), 2, 16, 8);
      for (const [x, zz, r, h] of [[-260, 120, 40, 70], [-230, 175, 26, 110], [-300, -150, 60, 50]]) st.ball([x, 0, zz], r, hex(0x5a3a6a), 0, 10, 6, { sy: h / r });
      const sg = Rn.upload(seg), S = { L, segObj: [0, 1, 2].map(() => ({ g: sg, mo: M.I() })), stat: { g: Rn.upload(st, { outline: false }), mo: M.I() } };
      // gente no calçadão e na areia (anda, para, conversa, corre)
      // ---- o mar de verdade: faixas de cor (raso turquesa -> fundo azul), ondas chegando com espuma, e o vai-e-vem na areia molhada ----
      const sea = new Mesh();
      sea.quad([-17, -0.05, -300], [-17, -0.05, 300], [-24, -0.05, 300], [-24, -0.05, -300], hex(0x58c0b8));
      sea.quad([-24, -0.052, -300], [-24, -0.052, 300], [-40, -0.052, 300], [-40, -0.052, -300], hex(0x3a8eb0));
      for (let k = 0; k < 40; k++) { const x = -20 - (k % 10) * 3.1, z = -40 + Math.floor(k / 10) * 22 + (k % 3) * 4; sea.quad([x, -0.045, z], [x, -0.045, z + 6], [x - 0.5, -0.045, z + 6], [x - 0.5, -0.045, z], hex(0xffd8a8), 2); } // brilhinhos do sol na água
      sea.quad([-15.2, 0.036, -300], [-15.2, 0.036, 300], [-17.2, 0.03, 300], [-17.2, 0.03, -300], hex(0xb08a62)); // areia molhada escura
      S.seaN = { g: Rn.upload(sea, { outline: false }), mo: M.I() };
      const crest = new Mesh(); crest.box(-0.35, -0.02, -150, 0.35, 0.14, 150, hex(0xf2fbff), { m: 2 }); crest.box(0.35, -0.03, -150, 1.8, 0.05, 150, hex(0x8ad8d0), { m: 2 });
      const cg = Rn.upload(crest, { outline: false });
      S.waves = [0, 1, 2, 3].map((k) => ({ g: cg, mo: M.I(), tint: [1, 1, 1], k }));
      const sw = new Mesh(); sw.box(-0.5, 0, -150, 0.5, 0.012, 150, hex(0xf6fcff), { m: 2 }); for (let k = 0; k < 60; k++) { const z = -150 + k * 5; sw.box(0.5, 0, z, 0.5 + 0.2 + (k % 3) * 0.15, 0.011, z + 2.2, hex(0xe8f6f6)); }
      S.swash = { g: Rn.upload(sw, { outline: false }), mo: M.I(), tint: [1, 1, 1] };
      const wet = new Mesh(); wet.quad([0, 0.034, -150], [0, 0.034, 150], [1.6, 0.034, 150], [1.6, 0.034, -150], hex(0xffd8a0), 2); // brilho do sol na areia molhada
      S.sheen = { g: Rn.upload(wet, { outline: false }), mo: M.I(), tint: [0.5, 0.4, 0.3] };
      // respingos (quando ela chuta a água)
      const dropM = new Mesh(); dropM.ball([0, 0, 0], 0.035, hex(0xf4fcff), 2, 5, 3); const dg = Rn.upload(dropM, { outline: false });
      S.drops = Array.from({ length: 18 }, (_, i) => ({ g: dg, mo: M.T(0, -50, 0), i }));
      // chinelos dela na areia e um coração desenhado
      const props = new Mesh(); for (const dz of [0, 0.22]) props.box(-11.2, 0.04, 5.4 + dz, -10.95, 0.06, 5.55 + dz, hex(0xff4fa3));
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); props.box(-13.4 + y * 0.03 - 0.025, 0.041, 9 + x * 0.03 - 0.025, -13.4 + y * 0.03 + 0.025, 0.046, 9 + x * 0.03 + 0.025, hex(0x9a7048)); }
      S.props = { g: Rn.upload(props, { outline: false }), mo: M.I() };
      S.segObj.forEach((o, i) => (o.mo = M.T(0, 0, (i - 1) * L)));
      S.peds = memPeople(16, 77).map((p, i) => Object.assign(p, { x: i < 8 ? -7.6 + (i % 3) * 1.1 : i < 12 ? 5.0 + (i % 2) * 1.6 : -9.6 - (i % 2) * 0.8, zl: (i * 13.7) % 80, v: i >= 12 ? 0 : i % 4 === 3 ? 0 : (i % 2 ? 1 : -1) * (1.0 + p.r * 0.4), run: i === 5, sitSand: i >= 12 }));
      S.objs = [S.stat, S.seaN, ...S.segObj, ...S.waves, S.swash, S.sheen, S.props, ...S.drops, m.kf.objs[0], ...m.ju.objs, ...S.peds.map((p) => p.rig.objs[0])];
      S.scene = { sun: V.norm([-0.95, 0.14, 0.3]), top: hex(0x7a7ab8), mid: hex(0xff9a6a), hz: hex(0xffc070), fog: hex(0xf2a884), fogd: 0.0045, shade: hex(0xb07a5a), ink: hex(0x2a1424), ink_w: 1.5, amb: [1.15, 0.92, 0.7], night: 0.1, wet: 0 };
      // a história segue a música (tempos da versão de 4:19): chegada, corrida até o mar, brincadeira na água no instrumental, o pôr do sol sentados, e o fim de mãos dadas
      S.amb = "ondas";
      S.story = [[0, ["arrive", "wideSun", "walkSmile"]], [32, ["beachRun", "beachSpin", "beachRun"]], [78, ["splash", "chase", "sideRun", "splash"]], [128, ["sitSun", "sitFace", "sitHead"]], [196, ["standHand", "walkAway"]]];
      S.base = 259;
      const SHORE = -16.0;
      S.frame = (dt, t, mt, cut, cu, sh, B, E, ch) => {
        // ondas: cada uma nasce lá no fundo e morre na areia, uma atrás da outra; a espuma sobe e desce na areia
        const cyc = 7.2;
        for (const w of S.waves) { const u = (((mt / cyc + w.k / 4) % 1) + 1) % 1, x = -34 + u * (34 + SHORE - 0.6), h = Math.sin(u * Math.PI) * (u > 0.85 ? (1 - u) / 0.15 : 1); w.mo = M.mul(M.T(x, -0.04, 0), M.S(1, 0.4 + h * 0.9, 1)); w.tint = [0.55 + h * 0.45, 0.5 + h * 0.42, 0.45 + h * 0.4]; }
        const sv = Math.sin((mt / cyc) * Math.PI * 2), sx = SHORE + 0.4 + sv * 0.9;
        S.swash.mo = M.T(sx, 0, 0); S.swash.tint = [0.75, 0.68, 0.62]; S.sheen.mo = M.T(sx + 0.4, 0, 0); S.sheen.tint = [0.35 + 0.25 * (1 - sv), 0.28 + 0.2 * (1 - sv), 0.2 + 0.1 * (1 - sv)];
        for (const p of S.peds) {
          if (p.sitSand) { p.rig.pose(M.mul(M.T(p.x, 0.04, 6 + (p.zl % 30)), M.RY(Math.PI)), SITG ? SITG(t, {}) : POSE({})); continue; }
          p.zl = (p.zl + p.v * dt * (p.run ? 2.4 : 1)) % 80;
          const zw = (((p.zl % 80) + 80) % 80) - 20, ph = mt * (p.run ? 9 : 5.5) * Math.abs(p.v || 1) + p.ph;
          const pose = p.v ? (p.run ? runP(ph, {}) : walkM(ph, { hy: Math.sin(mt * 0.4 + p.ph) * 0.3 })) : POSE({ hF: [0.25, 1.2 + Math.sin(mt * 2 + p.ph) * 0.08, 0.25], hB: [0.02, 0.95, -0.27], hy: Math.sin(mt * 0.6 + p.ph) * 0.4 });
          p.rig.pose(M.mul(M.T(p.x, 0.06, zw), M.RY(p.v >= 0 ? -FW : FW)), pose);
          if (p.e == null) { p.e = 1; setExpr(p.rig.objs[0], p.face, p.r < 0.6 ? "happy" : null); }
        }
        for (const d of S.drops) d.mo = M.T(0, -50, 0);
        m.kf.objs[0].hidden = true; m.kf.pose(M.T(0, -50, 0), POSE({}));
        // o caminho deles na areia anda com o capítulo (ninguém fica correndo no lugar)
        const z0 = 2 + (ch.t || 0) * 0.6, ph = mt * 10.5, bob = Math.abs(Math.sin(ph)) * 0.05;
        let C;
        const jl = (x, z, yaw, pose, ex) => { m.ju.pose(M.mul(M.T(x, 0.04, z), M.RY(yaw)), pose); E2(m.ju, "julie", ex === undefined ? "happy" : ex); };
        if (cut === "arrive" || cut === "walkSmile") {
          // chegando na praia: ela vai na frente, descalça, com os chinelos na mão, olhando pra trás
          CHARS.WIND.dir = [0.9, 0, 0.3]; CHARS.WIND.strength = 0.8;
          const zz = z0 + mt * 0.9, w = mt * 6.4;
          jl(-11.6, zz + 1.4, -FW - 0.25, walkM(w, { hy: 0.85 + Math.sin(mt * 0.7) * 0.1, twist: -0.18, hB: [-0.36, 1.0, -0.24], hF: [0.05, 0.9, 0.28] }));
          if (cut === "arrive") C = { eye: [-10.9, 1.56 + Math.abs(Math.sin(w)) * 0.02, zz - 0.2], at: [-14.5, 1.2, zz + 4], fov: 0.95 };
          else { const hp = headPos(m.ju, "julie", [0.12, 0.2, 0]); C = { eye: [hp[0] + 0.9, hp[1] + 0.02, hp[2] - 0.9 + cu * 0.2], at: hp, fov: 0.5 - cu * 0.12 }; }
        } else if (cut === "wideSun") {
          // plano aberto: os dois pequenininhos na areia, o sol encostando no mar
          const zz = z0 + mt * 0.9;
          jl(-12.4, zz + 1.2, -FW, walkM(mt * 6.4, {}));
          m.kf.objs[0].hidden = false; m.kf.pose(M.mul(M.T(-11.8, 0.04, zz), M.RY(-FW)), walkM(mt * 6.4 + 1, { hF: [0.05, 0.95, 0.3] })); E2(m.kf, "kf", "happy");
          C = { eye: [-9.8, 2.1, zz - 6.5], at: [-18, 1.0, zz + 5], fov: 0.9 };
        } else if (cut === "beachRun" || cut === "sideRun") {
          // correndo atrás dela pela beira d'água, ela te puxando e rindo
          CHARS.WIND.dir = [0.2, 0, -1]; CHARS.WIND.strength = 1.1;
          const zz = z0 + mt * 3.6;
          jl(-15.1, zz + 1.3, -FW, runP(ph, { hy: 1.0, twist: -0.22, hB: [-0.45, 1.08, -0.2], hF: [0.2, 1.4, 0.6], hp: 0.02 }));
          if (cut === "beachRun") C = { eye: [-13.9, 1.52 + bob, zz - 0.1], at: [-17.5, 1.35, zz + 3.2], fov: 0.95 };
          else { m.kf.objs[0].hidden = false; m.kf.pose(M.mul(M.T(-14.4, 0.04, zz + 0.6), M.RY(-FW)), runP(ph + Math.PI, { hF: [-0.4, 1.08, 0.22] })); E2(m.kf, "kf", "happy"); C = { eye: [-10.2, 1.15, zz + 1.4], at: [-15.0, 1.1, zz + 0.9], fov: 0.85 }; } // de lado, com o mar atrás deles
        } else if (cut === "beachSpin") {
          CHARS.WIND.dir = [0.3, 0, 0.9];
          const zz = z0 + mt * 2.2, w = Math.sin(mt * 2.2);
          jl(-15.0, zz + 1.5, FW + w * 0.25, runP(ph * 0.7, { lean: -0.05, hp: -0.12, hy: -w * 0.2, twist: w * 0.15, hF: [0.2, 1.5, 0.68], hB: [0.2, 1.5, -0.68] }));
          C = { eye: [-13.8, 1.5 + bob * 0.6, zz - 0.2], at: [-16.6, 1.45, zz + 2.0], fov: 0.9 };
        } else if (cut === "splash" || cut === "chase") {
          // na água rasa: ela chuta água em você e foge rindo
          const zz = z0 + 6, kick = Math.max(0, Math.sin(mt * 3.1)), jx = SHORE - 0.8 + Math.sin(mt * 0.8) * 0.3;
          if (cut === "splash") {
            jl(jx, zz + 1.6, FW, POSE({ lean: -0.08, hp: -0.1, twist: kick * 0.3, fxF: kick * 0.35, lf: kick * 0.25, hF: [0.1, 1.3 + kick * 0.2, 0.55], hB: [0.1, 1.2, -0.5] }));
            S.drops.forEach((d, i) => { const u = ((mt * 1.6 + i / 18) % 1), a = (i / 18) * Math.PI - Math.PI / 2; d.mo = M.T(jx + 0.3 + Math.sin(a) * 0.4 + u * 1.2, 0.1 + u * 1.6 - u * u * 1.9, zz + 1.3 + Math.cos(a) * 0.5 - u * 0.9); });
            C = { eye: [jx + 1.9, 1.5, zz - 0.3], at: [jx, 1.15, zz + 1.6], fov: 0.9 };
          } else {
            jl(jx - 0.6, zz + 1.8 + mt * 1.5 % 4, -FW, runP(ph, { hy: 1.1, twist: -0.3, hB: [0.1, 1.5, -0.5], hF: [0.2, 1.5, 0.55] }));
            C = { eye: [jx + 1.0, 1.52 + bob, zz + mt * 1.5 % 4], at: [jx - 1.6, 1.3, zz + 3 + mt * 1.5 % 4], fov: 0.95 };
          }
        } else if (cut === "sitSun" || cut === "sitFace" || cut === "sitHead") {
          // sentados na areia vendo o sol ir embora; ela encosta a cabeça no seu ombro
          const zz = 14, lean = cut === "sitHead" ? 1 : 0.4;
          m.ju.pose(M.mul(M.T(-12.75, 0.02, zz + 0.45), M.RY(Math.PI)), SITG(t, { lean: 0.05, roll: -0.2 * lean, hy: cut === "sitFace" ? -0.9 : -0.2, hp: 0.05, hF: [0.35, 0.55, 0.15], hB: [0.35, 0.55, -0.15] }));
          E2(m.ju, "julie", cut === "sitFace" ? "smile" : null);
          CHARS.WIND.dir = [0.8, 0, 0.4]; CHARS.WIND.strength = 0.6;
          if (cut === "sitSun") C = { eye: [-12.6, 1.0, zz - 0.15], at: [-40, 3, zz + 2], fov: 0.95 };
          else { const hp = headPos(m.ju, "julie", [0.12, 0.2, 0]); C = cut === "sitFace" ? { eye: [hp[0] + 0.15, hp[1] + 0.02, hp[2] - 0.75], at: hp, fov: 0.55 - cu * 0.15 } : { eye: [-12.55, 1.02, zz - 0.25], at: [hp[0] - 3, hp[1] - 0.2, hp[2] + 1.5], fov: 0.9 }; }
        } else {
          // fim: ela se levanta, te dá a mão... e os dois vão embora pela beira do mar
          const zz = 15 + (cut === "walkAway" ? cu * 3 : 0);
          if (cut === "standHand") { jl(-13.4, 14.8, 0.2, POSE({ lean: -0.04, hp: -0.08, twist: 0.12, hF: [0.55, 1.15, 0.08], hB: [0.05, 0.95, -0.26] })); C = { eye: [-12.2, 1.0, 14.5], at: [-13.6, 1.45, 14.9], fov: 0.85 }; }
          else {
            jl(-15.2, zz + 0.1, -FW, walkM(mt * 6, { hB: [0.05, 0.95, -0.38] }));
            m.kf.objs[0].hidden = false; m.kf.pose(M.mul(M.T(-14.6, 0.04, zz), M.RY(-FW)), walkM(mt * 6 + 0.5, { hF: [0.05, 0.95, 0.38] })); E2(m.kf, "kf", "happy");
            C = { eye: [-13.2, 1.7, zz - 6 - cu], at: [-16.5, 1.1, zz + 6], fov: 0.9 };
          }
        }
        return C;
      };
      return S;
    }

    // ======== 4. festival na praia (Lost): o K.F. tocando no palco de frente pro pôr do sol, a galera na areia ========
    function sceneFest(m) {
      const st = new Mesh(), sand = hex(0xe8c08a), wood = hex(0x8a5a32), woodD = hex(0x5a3a22), blk = hex(0x16141c);
      st.quad([-600, -0.06, -500], [-600, -0.06, 500], [-20, -0.06, 500], [-20, -0.06, -500], hex(0x4a5a8a));
      st.quad([-400, -0.04, -12], [-400, -0.04, 12], [-22, -0.04, 4], [-22, -0.04, -4], hex(0xff9a40), 2);
      for (let k = 0; k < 8; k++) st.box(-21 - k * 3, -0.03, -300, -20.7 - k * 3, -0.02, 300, hex(k % 2 ? 0xffd0a0 : 0x7a8ab8));
      st.quad([-20, 0, -300], [-20, 0, 300], [80, 0, 300], [80, 0, -300], sand); st.quad([-20.6, 0.01, -300], [-20.6, 0.01, 300], [-19.2, 0.02, 300], [-19.2, 0.02, -300], hex(0xfff4e0));
      st.ball([-420, 6, 10], 28, hex(0xffa050), 2, 16, 8);
      // palco de madeira com a mesa do DJ, caixas e a torre de treliça
      st.box(-13, 0, -4.5, -8, 0.9, 4.5, woodD, { top: wood });
      for (let k = 0; k < 9; k++) st.box(-8.02, 0.1, -4.4 + k, -7.98, 0.85, -4.0 + k, wood);
      st.box(-9.9, 0.9, -1.2, -9.3, 1.95, 1.2, blk, { top: hex(0x26262e) });
      for (const z of [-0.55, 0.55]) { st.tube([-9.6, 1.95, z], [-9.6, 1.97, z], 0.2, 0.2, 16, hex(0xb8bcc4), 1); st.tube([-9.6, 1.97, z], [-9.6, 1.98, z], 0.18, 0.18, 16, hex(0x101014)); }
      st.box(-9.75, 1.95, -0.15, -9.45, 1.98, 0.15, hex(0x3fd0ff), { m: 2 });
      for (const z of [-3.6, 3.6]) { st.box(-9.6, 0.9, z - 0.45, -8.5, 3.3, z + 0.45, blk); for (const y of [1.5, 2.5]) st.tube([-8.49, y, z], [-8.47, y, z], 0.32, 0.32, 14, hex(0x2a2832)); }
      for (const z of [-6.5, 6.5]) { for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) st.tube([-10.5 + dx, 0, z + dz], [-10.5 + dx, 9, z + dz], 0.05, 0.05, 5, hex(0x3a3a44), 1); for (let y = 0.5; y < 9; y += 0.9) st.tube([-10.9, y, z - 0.4], [-10.1, y + 0.45, z + 0.4], 0.025, 0.025, 4, hex(0x3a3a44), 1); st.box(-10.8, 8.6, z - 0.3, -10.2, 9.0, z + 0.3, blk); }
      // coqueiros altos atrás do palco
      const palm = (x, z, h, lean) => { let p0 = [x, 0, z]; for (let k = 0; k < 8; k++) { const p1 = [x + lean * Math.pow((k + 1) / 8, 2), (h * (k + 1)) / 8, z]; st.tube(p0, p1, 0.2 - k * 0.012, 0.19 - k * 0.012, 7, hex(k % 2 ? 0x5a4a32 : 0x6a5a3a)); p0 = p1; }
        for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; st.ball([p0[0] + Math.cos(a) * 1.3, p0[1] - 0.35, p0[2] + Math.sin(a) * 1.3], 1.3, hex(k % 2 ? 0x1f5a3a : 0x2a6a44), 0, 6, 3, { sy: 0.16, sx: 1.4, sz: 0.45 }); } };
      palm(-14, -3, 12, 0.9); palm(-13.2, 2.5, 13.5, -0.6); palm(14, -12, 10, -0.4); palm(16, 9, 11, 0.5);
      // varal de lampadinhas por cima da galera e postes de madeira
      const bulb = new Mesh();
      for (const z of [-9, 9]) st.tube([10, 0, z], [10, 5, z], 0.08, 0.08, 6, wood);
      for (const [a, b] of [[[-13.2, 6.5, 2.5], [10, 4.8, 9]], [[-14, 6.0, -3], [10, 4.8, -9]], [[-13.6, 5.5, 0], [10, 4.6, 0]]]) {
        for (let j = 0; j <= 24; j++) { const u = j / 24, p = V.lerp(a, b, u); p[1] -= Math.sin(u * Math.PI) * 1.2; bulb.ball(p, 0.07, hex(0xffd890), 2, 5, 3); if (j) st.tube(V.lerp(a, b, (j - 1) / 24).map((v, i) => (i === 1 ? v - Math.sin(((j - 1) / 24) * Math.PI) * 1.2 : v)), p, 0.008, 0.008, 3, blk); }
      }
      const S = { stat: { g: Rn.upload(st), mo: M.I() }, bulbs: { g: Rn.upload(bulb, { outline: false }), mo: M.I(), tint: [1, 1, 1] } };
      // mais vida: tenda de bar, bandeirinhas, telão no palco, um art car com laser (aparece de noite), gente sentada na areia
      const ex = new Mesh();
      ex.box(9, 0, -17, 14, 0.05, -12, hex(0xd8b888)); for (const [x, z] of [[9, -17], [14, -17], [9, -12], [14, -12]]) ex.tube([x, 0, z], [x, 2.6, z], 0.06, 0.06, 5, wood);
      ex.tri([8.6, 2.6, -17.4], [14.4, 2.6, -17.4], [11.5, 3.8, -14.5], hex(0xf4f0e8)); ex.tri([14.4, 2.6, -11.6], [8.6, 2.6, -11.6], [11.5, 3.8, -14.5], hex(0xff8a5a)); ex.tri([8.6, 2.6, -11.6], [8.6, 2.6, -17.4], [11.5, 3.8, -14.5], hex(0xf4f0e8)); ex.tri([14.4, 2.6, -17.4], [14.4, 2.6, -11.6], [11.5, 3.8, -14.5], hex(0xff8a5a));
      ex.box(9.4, 0, -13.2, 13.6, 1.1, -12.6, wood, { top: hex(0xe8d8b8) });
      for (let k = 0; k < 18; k++) { const u = k / 18, p = [-12 + u * 22, 6.6 - Math.sin(u * Math.PI) * 1.5, -9]; ex.tri([p[0], p[1], p[2]], [p[0] + 1.0, p[1] - 0.05, p[2]], [p[0] + 0.5, p[1] - 0.7, p[2]], hex([0xff4fa3, 0xffd23f, 0x3fd0ff, 0x5fe08a, 0xff8a1f][k % 5])); }
      ex.box(-12.6, 3.5, -3.0, -12.4, 6.6, 3.0, blk);
      // art car (de noite): caminhão baixo com uma escultura de luz em cima
      ex.box(4, 0.3, 9, 9, 1.4, 12, hex(0x2a2232)); for (const [x, z] of [[4.6, 9], [8.4, 9], [4.6, 12], [8.4, 12]]) ex.tube([x, 0.32, z - 0.05], [x, 0.32, z + 0.05], 0.32, 0.32, 10, blk);
      const led = new Mesh(); for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) led.box(-12.38, 3.6 + j * 0.6, -2.9 + i * 0.6, -12.36, 4.1 + j * 0.6, -2.4 + i * 0.6, hex(0xffffff), { m: 2 });
      const art = new Mesh(); art.tube([6.5, 1.4, 10.5], [6.5, 3.6, 10.5], 0.25, 0.08, 8, hex(0xffffff), 2); art.ball([6.5, 4.0, 10.5], 0.7, hex(0xffffff), 2, 10, 6); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; art.tube([6.5, 3.2, 10.5], [6.5 + Math.cos(a) * 1.6, 2.4, 10.5 + Math.sin(a) * 1.6], 0.04, 0.04, 4, hex(0xffffff), 2); }
      const lz = new Mesh(); lz.box(-0.01, -0.01, 0, 0.01, 0.01, 1, hex(0x5fe08a), { m: 2 });
      S.ex = { g: Rn.upload(ex), mo: M.I() }; S.led = { g: Rn.upload(led, { outline: false }), mo: M.I(), tint: [1, 1, 1] }; S.art = { g: Rn.upload(art, { outline: false }), mo: M.I(), tint: [1, 1, 1], hidden: true };
      const lzg = Rn.upload(lz, { outline: false });
      S.lz = Array.from({ length: 10 }, (_, k) => ({ g: lzg, mo: M.I(), k, hidden: true }));
      S.crowd = memPeople(50, 99).map((p, i) => Object.assign(p, { x: -6.4 + (i % 9) * 1.45 + (Math.floor(i / 9) % 2) * 0.7 + (p.r - 0.5) * 0.5, z: -8 + Math.floor(i / 9) * 2.9 + (p.r - 0.5) * 1.2, y: 0, dk: [0, 1, 2, 3, 4, 6, 8, 10, 11, 13][i % 10], amp: 0.6 + p.r * 0.4, mood: ["hands", "sway", "light", "dance", "pump", "wave"][i % 6], mood0: ["hands", "sway", "light", "dance", "pump", "wave"][i % 6], hm: ["rave", "hands", "jump", "pump"][i % 4] }));
      for (const c of S.crowd) c.yaw = Math.PI + Math.atan2(c.z, c.x + 10) * 0.6;
      S.objs = [S.stat, S.bulbs, S.ex, S.led, S.art, ...S.lz, m.kf.objs[0], ...S.crowd.map((c) => c.rig.objs[0])];
      S.scene = { sun: V.norm([-0.95, 0.12, 0.15]), top: hex(0x4a5a9a), mid: hex(0xff8a5a), hz: hex(0xffc070), fog: hex(0xf0a880), fogd: 0.004, shade: hex(0x7a4a7a), ink: hex(0x2a1424), ink_w: 1.5, amb: [1.08, 0.8, 0.62], night: 0.18, wet: 0 };
      S.cuts = ["fCrowd", "fDJ", "fBehind", "fDrone"]; S.amb = "ondas";
      // capítulos: o set começa no pôr do sol com a galera chegando, a golden hour com todo mundo dançando, anoitece (telão e laser), e a noite com o art car
      S.story = [[0, ["fDrone", "fCrowd", "fDJ"]], [90, ["fCrowd", "fBehind", "fDJ"]], [170, ["fBehind", "fCrowd", "fDJ", "fDrone"]], [240, ["fArt", "fCrowd", "fBehind", "fDJ"]]];
      S.base = 300;
      const SUN = S.scene, NIGHT = { top: hex(0x0a0c2a), mid: hex(0x2a1a4a), hz: hex(0x6a3a5a), fog: hex(0x1a1430), shade: hex(0x2a2050), amb: [0.45, 0.42, 0.7], night: 0.85 };
      S.frame = (dt, t, mt, cut, cu, sh, B, E, ch) => {
        const q = ((B % 1) + 1) % 1, k2 = Math.exp(-q * 5), hot = E && E.drop, ci = ch.i || 0;
        // anoitecendo aos poucos
        const nt = ci < 2 ? 0 : ci === 2 ? Math.min(1, (ch.u || 0) * 1.2) : 1, Rs = IN.R.scene, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * nt);
        for (const k of ["top", "mid", "hz", "fog", "shade"]) Rs[k] = mix(SUN[k], NIGHT[k]); Rs.amb = mix(SUN.amb, NIGHT.amb); Rs.night = SUN.night + (NIGHT.night - SUN.night) * nt;
        m.kf.objs[0].hidden = false;
        const n0 = ci === 0 ? Math.floor(S.crowd.length * (0.55 + 0.45 * (ch.u || 0))) : S.crowd.length; // no começo a galera ainda tá chegando
        S.crowd.forEach((c, i) => { c.mood = hot ? c.hm : i % 3 === 0 ? c.mood0 : "groove"; crowdPose(c, B, t); c.rig.objs[0].hidden = i >= n0; });
        S.led.tint = nt > 0.2 ? [0.4 + k2 * 0.8, 0.3 + k2 * 0.5, 0.9 + k2 * 0.4].map((v) => v * nt) : [0.15, 0.12, 0.1];
        S.art.hidden = ci < 3; S.art.tint = [0.6 + k2 * 0.6, 0.3 + Math.sin(t) * 0.3 + 0.4, 1];
        S.lz.forEach((l) => { l.hidden = nt < 0.5; const o = l.k < 5 ? [-12.4, 6.2, -2 + l.k] : [6.5, 4.0, 10.5]; l.mo = M.mul(M.T(o[0], o[1], o[2]), M.mul(M.RY((l.k < 5 ? FW * -1 + Math.PI : Math.PI * 0.8) + Math.sin(t * 0.7 + l.k) * 0.5), M.mul(M.RX(0.2 + Math.sin(t * 0.5 + l.k * 0.7) * 0.12), M.S(1, 1, 40)))); });
        S.bulbs.tint = [0.9 + k2 * 0.3, 0.9 + k2 * 0.3, 0.9 + k2 * 0.3];
        // o K.F. aproveitando o som: cabeça no tempo, olho fechado, uma mão pro alto de vez em quando
        const up = Math.floor(B / 16) % 4 === 2, sw = Math.sin((B * Math.PI) / 2), nod = Math.sin(B * Math.PI * 2 - 0.9) * 0.5 + 0.5;
        m.kf.pose(M.mul(M.T(-10.3, 0.8, 0), M.RY(0)), POSE({ lean: 0.1 + nod * 0.03, dip: 0.015 + nod * 0.03, hp: 0.12 + nod * 0.1 - (up ? 0.15 : 0), twist: sw * 0.08, roll: sw * 0.04, hy: sw * 0.12, px: Math.sin((B * Math.PI) / 2 + 0.6) * 0.025, hF: up ? [0.2, 1.8, 0.3] : [0.55, 1.0, 0.45], hB: [0.55, 1.0 + nod * 0.012, -0.45] }));
        E2(m.kf, "kf", "happy");
        let C;
        const s1 = Math.sin(mt * 0.2);
        if (cut === "fCrowd") C = { eye: [6 + s1 * 0.8, 1.85, 1.5], at: [-11, 2.8, -0.5], fov: 0.85 };
        else if (cut === "fDJ") { const hp = headPos(m.kf, "kf"); C = { eye: [-7.4, 2.25, 1.8 + s1 * 0.4], at: hp, fov: 0.62 }; }
        else if (cut === "fBehind") C = { eye: [-12.3, 3.0, 0.7], at: [4, 1.3, -0.6], fov: 0.95 };
        else if (cut === "fArt") C = { eye: [1.5, 2.0, 4.5], at: [6.5, 3, 10.5], fov: 0.9 };
        else C = { eye: [8 + s1 * 2, 9, 14], at: [-6, 1, -1], fov: 1.0 };
        const ce = C.eye, fw = V.norm(V.sub(C.at, ce));
        if (cut === "fCrowd") for (const c of S.crowd) { const dx = c.x - ce[0], dz = c.z - ce[2], f = dx * fw[0] + dz * fw[2]; if (f > -0.6 && f < 3 && Math.abs(dx * fw[2] - dz * fw[0]) < 0.8 + f * 0.25) c.rig.objs[0].hidden = true; }
        return C;
      };
      return S;
    }

    // ======== 6. If You: uma odisseia de boa pelo espaço — carro retrô da era espacial (perolado e água-marinha, com rabo de peixe e luz embaixo),
    // passando pela Terra, por um planeta de anéis, por dentro de uma nebulosa e beirando um buraco negro. Tempo de qualidade, sem pressa. ========
    function sceneSpace(m) {
      const R1 = ART.rng(606);
      // o carro: conversível anos 60 de linhas arredondadas, rabo de peixe, frisos cromados e neon por baixo
      const cm = new Mesh(), pearl = hex(0xf2eef8), aqua = hex(0x7ad8d8), chr = hex(0xe0e4ee), seat = hex(0xf4f0e8);
      cm.box(-0.92, 0.3, -2.2, 0.92, 0.72, 2.2, pearl, { top: pearl }); cm.box(-0.93, 0.5, -2.25, 0.93, 0.62, 2.25, aqua);
      cm.ball([0, 0.62, 1.7], 0.9, pearl, 0, 12, 6, { sx: 1.0, sy: 0.25, sz: 0.6 });
      for (const sx of [-1, 1]) { cm.tri([sx * 0.88, 0.72, -1.2], [sx * 0.88, 0.72, -2.25], [sx * 0.86, 1.15, -2.2], aqua); cm.ball([sx * 0.7, 0.62, -2.24], 0.1, hex(0xff4fa3), 2, 8, 5, { sz: 0.4 }); cm.ball([sx * 0.62, 0.6, 2.2], 0.12, hex(0xfff4d0), 2, 8, 5, { sz: 0.4 }); cm.tube([sx * 0.94, 0.6, -2.1], [sx * 0.94, 0.6, 2.1], 0.02, 0.02, 4, chr, 1); }
      cm.box(-0.8, 0.3, -0.95, 0.8, 0.36, 0.55, hex(0x2a2a3a)); cm.box(-0.86, 0.72, 0.45, 0.86, 0.98, 0.52, hex(0xbfe8f0));
      for (const sx of [-1, 1]) { cm.box(sx * 0.42 - 0.27, 0.36, -0.55, sx * 0.42 + 0.27, 0.54, -0.05, seat); cm.box(sx * 0.42 - 0.27, 0.54, -0.62, sx * 0.42 + 0.27, 1.1, -0.5, seat); }
      for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, b = ((k + 1) / 14) * Math.PI * 2, P2 = (q) => [0.42 + Math.cos(q) * 0.17, 0.98 + Math.sin(q) * 0.17 * 0.8, 0.26 - Math.sin(q) * 0.17 * 0.6]; cm.tube(P2(a), P2(b), 0.016, 0.016, 5, chr, 1); }
      const glow = new Mesh(); glow.box(-0.85, 0.12, -2.0, 0.85, 0.16, 2.0, hex(0x6af0ff), { m: 2 });
      const wh = new Mesh(); wh.tube([-0.1, 0, 0], [0.1, 0, 0], 0.3, 0.3, 14, hex(0x1a1a22)); wh.tube([-0.105, 0, 0], [0.105, 0, 0], 0.22, 0.22, 12, hex(0xf6f6f6)); wh.tube([-0.11, 0, 0], [0.11, 0, 0], 0.13, 0.13, 10, chr, 1);
      const car = { g: Rn.upload(cm), mo: M.I() }, under = { g: Rn.upload(glow, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, wg = Rn.upload(wh), wheels = [0, 1, 2, 3].map(() => ({ g: wg, mo: M.I() }));
      // céu: estrelas pra todo lado e a via láctea
      const st = new Mesh();
      for (let k = 0; k < 900; k++) { const a = R1() * Math.PI * 2, b = Math.acos(1 - R1() * 2), r = 380 + R1() * 200, p = [Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r], s = 0.3 + R1() * 0.9; st.box(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s, p[2] + s, hex([0xffffff, 0xd8e4ff, 0xffe8d0, 0xb8c8ff][k % 4]), { m: 2 }); }
      for (let k = 0; k < 600; k++) { const u = R1() * Math.PI * 2, w = (R1() - 0.5) * 0.22, r = 430, p = [Math.cos(u) * r, Math.sin(u) * r * 0.5 + 40 + w * r, Math.sin(u + 0.8) * r * 0.85 + w * 120], s = 0.22 + R1() * 0.4; st.box(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s, p[2] + s, hex(k % 3 ? 0xe8d8ff : 0xffd8f0), { m: 2 }); }
      const sky = { g: Rn.upload(st, { outline: false }), mo: M.I() };
      // paradas da viagem (cada uma é um grupo que aparece no seu capítulo)
      const earth = new Mesh(); earth.ball([0, -100, -50], 72, hex(0x1f5ac8), 0, 48, 24);
      for (let k = 0; k < 46; k++) { const a = R1() * Math.PI * 2, b = R1() * 1.3, d = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]; earth.ball([d[0] * 72.3, -100 + d[1] * 72.3, -50 + d[2] * 72.3], 3 + R1() * 7, hex(k % 3 ? 0xf4f8ff : 0x3a8a4a), 0, 8, 4, { sy: 0.12 }); }
      const earthG = new Mesh(); earthG.ball([0, -100, -50], 75, hex(0x6ad8ff), 6, 48, 24);
      const ringP = new Mesh(); ringP.ball([60, 10, 90], 34, hex(0xe8c890), 0, 40, 20); for (let k = 0; k < 5; k++) ringP.ball([60, 10 - 18 + k * 9, 90], 34.3, hex([0xd8a870, 0xf0d8a8, 0xc89060, 0xe8c890, 0xd0a878][k]), 0, 40, 4, { sy: 0.06 });
      const ringR = new Mesh(); for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, b = ((k + 1) / 60) * Math.PI * 2; for (const [r, c] of [[48, 0xf0e0c0], [54, 0xd8c098], [60, 0xe8d0a8]]) ringR.quad([60 + Math.cos(a) * r, 10, 90 + Math.sin(a) * r], [60 + Math.cos(b) * r, 10, 90 + Math.sin(b) * r], [60 + Math.cos(b) * (r + 5), 10, 90 + Math.sin(b) * (r + 5)], [60 + Math.cos(a) * (r + 5), 10, 90 + Math.sin(a) * (r + 5)], hex(c)); }
      const neb = new Mesh(); for (let k = 0; k < 70; k++) { const p = [(R1() - 0.5) * 160, (R1() - 0.4) * 90, 40 + R1() * 220]; neb.ball(p, 10 + R1() * 26, hex([0xff4fd8, 0x8c5cff, 0x3fd0ff, 0xff8a6a, 0x6af0d8][k % 5]), 6, 10, 6, { sx: 1 + R1(), sy: 0.6 + R1() * 0.6 }); }
      for (let k = 0; k < 60; k++) { const p = [(R1() - 0.5) * 140, (R1() - 0.4) * 80, 40 + R1() * 200], s = 0.5 + R1(); neb.box(p[0] - s, p[1] - s, p[2] - s, p[0] + s, p[1] + s, p[2] + s, hex(0xffffff), { m: 2 }); }
      const bh = new Mesh(); bh.ball([-40, 25, 150], 22, hex(0x020204), 0, 32, 16);
      for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2, b = ((k + 1) / 90) * Math.PI * 2; for (const [r, w, c] of [[28, 10, 0xffd890], [38, 14, 0xff8a3a], [52, 10, 0xb84fff]]) bh.quad([-40 + Math.cos(a) * r, 25 + Math.sin(a) * r * 0.12, 150 + Math.sin(a) * r], [-40 + Math.cos(b) * r, 25 + Math.sin(b) * r * 0.12, 150 + Math.sin(b) * r], [-40 + Math.cos(b) * (r + w), 25 + Math.sin(b) * (r + w) * 0.12, 150 + Math.sin(b) * (r + w)], [-40 + Math.cos(a) * (r + w), 25 + Math.sin(a) * (r + w) * 0.12, 150 + Math.sin(a) * (r + w)], hex(c), 2); }
      const bhG = new Mesh(); bhG.ball([-40, 25, 150], 27, hex(0xffc878), 6, 32, 16);
      const moon = new Mesh(); moon.ball([-140, 70, 260], 16, hex(0xe8e4dc), 0, 16, 10);
      const up = (mm, ol) => ({ g: Rn.upload(mm, ol ? undefined : { outline: false }), mo: M.I(), hidden: true });
      const G = { earth: [up(earth, 1), up(earthG)], ring: [up(ringP, 1), up(ringR)], neb: [up(neb)], bh: [up(bh), up(bhG)], moon: [up(moon, 1)] };
      const S = { G, car, under, wheels };
      S.objs = [sky, ...Object.values(G).flat(), car, under, ...wheels, m.kf.objs[0], ...m.ju.objs];
      S.scene = { sun: V.norm([0.7, 0.45, 0.4]), top: hex(0x020208), mid: hex(0x050a1c), hz: hex(0x0c1c44), fog: hex(0x050a1c), fogd: 0.0002, shade: hex(0x1a2050), ink: hex(0x05040c), ink_w: 1.5, amb: [0.62, 0.68, 0.95], night: 0.5, wet: 0 };
      // capítulos (versão de 4 min): saindo da Terra, o planeta de anéis, dentro da nebulosa, o buraco negro, e flutuando entre as estrelas
      S.story = [[0, ["sWide", "sPov", "sFront"]], [48, ["sRing", "sPov", "sHand"]], [100, ["sNeb", "sLie", "sPov"]], [150, ["sBH", "sHand", "sWide"]], [200, ["sDrift", "sLie", "sPov"]]];
      S.base = 240;
      const VIS = [["earth", "moon"], ["ring", "moon"], ["neb"], ["bh"], ["moon"]], SCN = [[0x020208, 0x050a1c, 0x0c1c44, [0.62, 0.68, 0.95]], [0x05040e, 0x120a1c, 0x2a1a34, [0.85, 0.75, 0.7]], [0x0a0418, 0x2a0a3a, 0x4a1a5a, [0.9, 0.6, 1.0]], [0x020102, 0x0a0606, 0x2a140a, [1.0, 0.75, 0.55]], [0x020208, 0x060a18, 0x101830, [0.6, 0.65, 0.9]]];
      S.frame = (dt, t, mt, cut, cu, sh, B, E, ch) => {
        const ci = ch.i || 0;
        for (const k in G) G[k].forEach((o) => (o.hidden = !VIS[ci].includes(k)));
        const sc = SCN[ci]; IN.R.scene.top = hex(sc[0]); IN.R.scene.mid = hex(sc[1]); IN.R.scene.hz = hex(sc[2]); IN.R.scene.amb = sc[3];
        // o cenário passa devagar (a viagem), e o carro só flutua
        const drift = (ch.t || 0) * 0.9, dm = M.T(0, 0, -drift);
        for (const k in G) G[k].forEach((o) => (o.mo = dm));
        const mo = M.mul(M.T(0, 0.5 + Math.sin(mt * 0.6) * 0.18, 0), M.mul(M.RZ(Math.sin(mt * 0.4) * 0.04), M.RX(Math.sin(mt * 0.3) * 0.03)));
        car.mo = mo; under.mo = mo; under.tint = [0.7 + Math.sin(mt * 2) * 0.2, 0.9, 1];
        [[0.83, 1.35], [-0.83, 1.35], [0.83, -1.35], [-0.83, -1.35]].forEach(([x, z], i) => (wheels[i].mo = M.mul(mo, M.mul(M.T(x, 0.3, z), M.RX(mt * 1.2)))));
        CHARS.WIND.dir = [0.2, 0.6, -0.8]; CHARS.WIND.strength = 0.45;
        const lie = cut === "sLie";
        if (lie) {
          // deitados no banco, ela com os pés pra fora, olhando o céu
          m.kf.pose(M.mul(mo, M.mul(M.T(0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: -0.45, hp: -0.4, hy: -0.4, hF: [0.1, 1.5, 0.2], hB: [-0.2, 1.4, -0.2] }));
          m.ju.pose(M.mul(mo, M.mul(M.T(-0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: -0.5, hp: -0.45, hy: 0.5, roll: 0.15, hF: [-0.15, 1.45, 0.25], hB: [0.1, 1.0, -0.35] }));
          E2(m.kf, "kf", "happy"); E2(m.ju, "julie", "smile");
        } else seatBoth(m, mo, t, mt, { kfLook: cut !== "sFront" || Math.sin(mt * 0.5) > 0, look: cut !== "sRing" && cut !== "sNeb" && cut !== "sBH", handUp: cut === "sHand" || cut === "sWide", juHy: cut === "sHand" ? -0.1 : cut === "sRing" || cut === "sNeb" || cut === "sBH" ? -0.6 : null });
        m.kf.objs[0].hidden = cut === "sPov";
        const y0 = mo[13], s1 = Math.sin(mt * 0.15);
        if (cut === "sWide") return { eye: [4.6 + s1 * 0.6, 2.6 + y0, 6.2], at: [0, 0.6 + y0, 0], fov: 0.9 };
        if (cut === "sPov") return { eye: [0.4, 1.36 + y0, -0.28], at: headPos(m.ju, "julie"), fov: 0.82 };
        if (cut === "sHand") return { eye: [-1.5, 1.05 + y0, 1.7], at: [-0.42, 1.75 + y0, -0.3], fov: 1.0 };
        if (cut === "sRing") return { eye: [-2.2, 1.6 + y0, -4.2], at: [20, 6, 40 - drift], fov: 1.0 }; // de trás do carro: o planeta de anéis lá na frente
        if (cut === "sNeb") return { eye: [1.8 + s1, 2.2 + y0, -5], at: [0, 1 + y0, 8], fov: 1.05 };
        if (cut === "sBH") return { eye: [2.4, 1.5 + y0, -3.8], at: [-20, 12, 60 - drift], fov: 1.0 };
        if (cut === "sLie") return { eye: [0.05, 2.4 + y0, 0.9], at: [0, 0.9 + y0, -0.4], fov: 0.9 };
        if (cut === "sDrift") return { eye: [6 * Math.cos(mt * 0.05), 3 + y0, 6 * Math.sin(mt * 0.05)], at: [0, 0.8 + y0, 0], fov: 0.95 };
        return { eye: [-0.05, 1.55 + y0, 3.3 - cu * 0.6], at: [0, 1.05 + y0, -0.35], fov: 0.9 };
      };
      return S;
    }

    // ======== 7. ilha grega (Stereo Love): vielas brancas, portas azuis, buganvília, o mar lá embaixo no fim da tarde ========
    function sceneGreece(m) {
      const st = new Mesh(), R1 = ART.rng(707), wht = hex(0xf6f2ea), whtS = hex(0xe8e0d4), blue = hex(0x1f5aa8), stone = hex(0xb8ac98), bou = [hex(0xe02a8a), hex(0xff4fa3), hex(0xc8207a)];
      const gy = (z) => -Math.max(0, z) * 0.09;
      for (let z = -4; z < 44; z += 1) { const y = gy(z); st.box(-1.7, y - 0.6, z, 1.7, y, z + 1, stone, { top: stone }); st.box(-1.7, y - 0.002, z, 1.7, y + 0.004, z + 0.05, hex(0xf4f0e8)); }
      for (const sx of [-1, 1]) {
        let z = -4;
        while (z < 40) {
          const w = 2.5 + R1() * 3, h = 3 + R1() * 3.5, x0 = sx * 1.7, x1 = sx * (5 + R1() * 2), y = gy(z + w) - 0.6;
          st.box(Math.min(x0, x1), y, z, Math.max(x0, x1), gy(z) + h, z + w - 0.05, R1() < 0.5 ? wht : whtS, { top: wht });
          const dz = z + 0.5 + R1() * (w - 1.6), dy = gy(dz);
          st.box(x0 + sx * -0.03, dy, dz, x0 + sx * 0.02, dy + 2.0, dz + 0.9, R1() < 0.7 ? blue : hex(0x2a8a8a));
          for (let k = 0; k < 2; k++) { const wz = z + 0.4 + R1() * (w - 1.2), wy = gy(wz) + 2.4 + R1() * 0.6; st.box(x0 - sx * 0.03, wy, wz, x0 + sx * 0.02, wy + 0.8, wz + 0.6, blue); }
          if (R1() < 0.6) { const bz = z + R1() * w, by = gy(bz) + h; for (let k = 0; k < 14; k++) st.ball([x0 + sx * (-0.15 + R1() * 0.3), by - R1() * 2.2, bz + (R1() - 0.5) * 1.6], 0.22 + R1() * 0.18, bou[k % 3], 0, 6, 4); for (let k = 0; k < 4; k++) st.ball([x0 + sx * 0.05, by - 0.4 - R1() * 1.5, bz + (R1() - 0.5) * 1.4], 0.25, hex(0x2f7a3a), 0, 5, 3); }
          if (R1() < 0.4) { const pz = z + R1() * w, py = gy(pz); st.tube([x0 - sx * 0.35, py, pz], [x0 - sx * 0.35, py + 0.4, pz], 0.15, 0.2, 8, hex(0xc86a3a)); st.ball([x0 - sx * 0.35, py + 0.55, pz], 0.25, hex(0x3a8a4a), 0, 6, 4); }
          z += w;
        }
      }
      // igrejinha de cúpula azul no fim, à esquerda, e o mar
      st.box(-6.5, gy(38) - 0.6, 36, -2.2, gy(38) + 4, 40, wht); st.ball([-4.35, gy(38) + 4, 38], 1.6, blue, 0, 14, 8, { cut: 1 }); st.tube([-4.35, gy(38) + 5.6, 38], [-4.35, gy(38) + 6.6, 38], 0.05, 0.05, 4, wht);
      st.quad([-600, -9, 44], [-600, -9, 900], [600, -9, 900], [600, -9, 44], hex(0x2a6ab0));
      st.quad([-14, -8.98, 60], [-60, -8.98, 600], [60, -8.98, 600], [14, -8.98, 60], hex(0xffb060), 2);
      st.ball([0, 14, 560], 30, hex(0xffb868), 2, 16, 8);
      for (let k = 0; k < 6; k++) st.box(-30 + k * 12, -9, 44, -24 + k * 12, -5 - R1() * 4, 50, wht, { top: wht }); // casinhas lá embaixo
      // o miradouro lá embaixo (fim da viela): mureta, mesa de jantar pra dois com vela, e o varal de lanternas
      const tz = 42.5, ty = gy(tz);
      st.box(-3.5, ty - 0.6, 40.5, 3.5, ty, 45, stone, { top: hex(0xd8ccb8) });
      st.box(-3.5, ty, 44.7, 3.5, ty + 0.75, 45, wht); st.box(-3.5, ty, 40.5, -3.2, ty + 0.75, 45, wht);
      st.box(0.9, ty, 42.6, 1.7, ty + 0.72, 43.4, wht, { top: hex(0xf4f0e8) }); for (const dz of [-0.62, 0.62]) st.box(1.1, ty, 43 + dz - 0.2, 1.5, ty + 0.45, 43 + dz + 0.2, hex(0x2a6ab0));
      st.box(1.28, ty + 0.72, 42.98, 1.32, ty + 0.85, 43.02, hex(0xf4f0e8)); st.box(1.2, ty + 0.72, 42.8, 1.36, ty + 0.74, 42.9, hex(0x8ad8f0)); st.box(1.2, ty + 0.72, 43.1, 1.36, ty + 0.74, 43.2, hex(0x8ad8f0));
      const lan = new Mesh(); lan.ball([1.3, ty + 0.9, 43], 0.025, hex(0xffc860), 2, 6, 4);
      for (let k = 0; k <= 16; k++) { const u = k / 16, x = -3.3 + u * 6.6, y = ty + 2.8 - Math.sin(u * Math.PI) * 0.5; lan.ball([x, y, 41], 0.07, hex([0xffd890, 0xff9a6a, 0xffe8b0][k % 3]), 2, 6, 4); lan.ball([x, y - 0.1, 44.6], 0.07, hex([0xffe8b0, 0xffd890, 0xff9a6a][k % 3]), 2, 6, 4); }
      const S = { stat: { g: Rn.upload(st), mo: M.I() }, lan: { g: Rn.upload(lan, { outline: false }), mo: M.I(), tint: [1, 1, 1] }, gy };
      S.objs = [S.stat, S.lan, m.kf.objs[0], ...m.ju.objs];
      S.scene = { sun: V.norm([0.15, 0.25, 1]), top: hex(0x6a8ad8), mid: hex(0xffc09a), hz: hex(0xffe0b0), fog: hex(0xf8d8c0), fogd: 0.004, shade: hex(0x8a7ab0), ink: hex(0x2a2038), ink_w: 1.5, amb: [0.9, 0.82, 0.76], night: 0.1, wet: 0 };
      // lua de mel: chegando na vila, se perdendo pelas vielas, a igrejinha e a buganvília, o pôr do sol no miradouro, e o jantar com dança à luz das lanternas
      S.story = [[0, ["gPull", "gPov", "gSmile"]], [55, ["gPov", "gRoof", "gPull", "gSmile"]], [110, ["gChurch", "gSmile", "gPov"]], [160, ["gSunset", "gHead", "gRoof"]], [205, ["gDinner", "gDance", "gDinner", "gDance"]]];
      S.base = 250;
      const DUSK = { top: hex(0x3a4a8a), mid: hex(0xe8806a), hz: hex(0xffb080), fog: hex(0xc89090), shade: hex(0x5a4a8a), amb: [0.78, 0.66, 0.72], night: 0.35 }, NIGHT = { top: hex(0x0a1030), mid: hex(0x1a1a44), hz: hex(0x3a2a5a), fog: hex(0x1a1830), shade: hex(0x2a2a5a), amb: [0.55, 0.5, 0.72], night: 0.85 };
      S.frame = (dt, t, mt, cut, cu, sh, B, E, ch) => {
        const ci = ch.i || 0, Rs = IN.R.scene, base = S.scene;
        const blend = (A, Bb, u) => { for (const k of ["top", "mid", "hz", "fog", "shade"]) Rs[k] = A[k].map((v, i) => v + (Bb[k][i] - v) * u); Rs.amb = A.amb.map((v, i) => v + (Bb.amb[i] - v) * u); Rs.night = A.night + (Bb.night - A.night) * u; };
        if (ci === 3) blend(base, DUSK, Math.min(1, ch.u || 0)); else if (ci >= 4) blend(DUSK, NIGHT, Math.min(1, (ch.u || 0) * 3));
        S.lan.tint = ci >= 3 ? [1.2, 1.1, 0.9] : [0.4, 0.38, 0.35];
        // avança pela viela conforme a história (0 -> 30 m nos 3 primeiros capítulos)
        const p = ci <= 2 ? 1 + Math.min(29, ((ci === 0 ? 0 : ci === 1 ? 9 : 19) + (ch.t || 0) * (ci === 1 ? 0.18 : 0.16))) : 30, ph = mt * 6.2, bob = Math.abs(Math.sin(ph)) * 0.025;
        m.kf.pose(M.T(0, -50, 0), POSE({})); m.kf.objs[0].hidden = true;
        CHARS.WIND.dir = [0.6, 0, -0.8]; CHARS.WIND.strength = 0.6;
        let C;
        if (cut === "gPov" || cut === "gRoof") {
          const jz = p + 1.4;
          m.ju.pose(M.mul(M.T(-0.25, gy(jz) - 0.1, jz), M.RY(-FW)), walkM(ph, { hy: 0.9 + Math.sin(mt * 0.8) * 0.15, twist: -0.2, hB: [-0.38, 1.02, -0.24] }));
          E2(m.ju, "julie", "happy");
          C = cut === "gPov" ? { eye: [0.25, gy(p) + 1.58 + bob, p], at: [-0.3, gy(jz) + 1.3, jz + 2.5], fov: 0.95 } : { eye: [3, gy(p) + 14, p - 6], at: [0, -7, Math.max(p + 30, 50)], fov: 1.0 };
        } else if (cut === "gPull") {
          const jz = p + 1.0;
          m.ju.pose(M.mul(M.T(0, gy(jz) - 0.1, jz), M.RY(FW)), walkM(-ph, { lean: -0.12, hp: -0.1, hF: [0.5, 1.12, 0.18], hB: [0.5, 1.12, -0.18], hy: Math.sin(mt) * 0.15 }));
          E2(m.ju, "julie", "happy");
          C = { eye: [0.05, gy(p) + 1.6 + bob, p - 0.1], at: [0, gy(jz) + 1.35, jz], fov: 0.9 };
        } else if (cut === "gChurch") {
          // ela parada olhando a cúpula azul, você vê os dois lados: ela e a igrejinha
          const jz = 34.5;
          m.ju.pose(M.mul(M.T(-0.6, gy(jz) - 0.1, jz), M.RY(Math.PI - 0.4)), POSE({ hp: -0.18, hy: 0.3, hF: [0.2, 1.05, 0.3], hB: [0.02, 0.95, -0.26] }));
          E2(m.ju, "julie", "smile");
          C = { eye: [1.2, gy(32) + 1.6, 32], at: [-4, gy(38) + 3.5, 38.5], fov: 0.95 };
        } else if (cut === "gSunset" || cut === "gHead") {
          // sentados na mureta do miradouro, o sol indo embora no mar; ela encosta a cabeça no seu ombro
          m.ju.pose(M.mul(M.T(-0.55, ty + 0.38, 44.55), M.RY(-FW)), SITP(t, { lean: 0, hp: 0.1, roll: cut === "gHead" ? 0.32 : 0.05, hy: cut === "gHead" ? -0.5 : 0, hF: [0.3, 0.5, 0.2], hB: [0.3, 0.5, -0.2] }));
          E2(m.ju, "julie", cut === "gHead" ? "smile" : "happy");
          C = cut === "gSunset" ? { eye: [0.05, ty + 1.32, 44.4], at: [0, ty - 3, 300], fov: 0.95 } : { eye: [0.55, ty + 1.25, 45.5], at: headPos(m.ju, "julie", [0.12, 0.2, 0]), fov: 0.7 };
        } else if (cut === "gDinner") {
          // jantar à luz de vela: ela do outro lado da mesa, rindo
          m.ju.pose(M.mul(M.T(1.3, ty - 0.05, 43.62), M.RY(FW)), SITP(t, { lean: 0.12, hp: 0.04, hy: Math.sin(mt * 0.6) * 0.15, hF: [0.42, 0.95, 0.15], hB: [0.4, 0.92, -0.18] }));
          E2(m.ju, "julie", Math.sin(mt * 0.5) > 0 ? "happy" : "smile");
          C = { eye: [1.3, ty + 1.18, 42.35], at: headPos(m.ju, "julie", [0.12, 0.2, 0]), fov: 0.72 };
        } else if (cut === "gDance") {
          // dançando devagar debaixo das lanternas, coladinhos
          const sw = Math.sin(B * Math.PI * 0.5);
          m.ju.pose(M.mul(M.T(-0.6, ty - 0.1, 42.55), M.RY(FW + sw * 0.15)), POSE({ lean: 0.05, hp: -0.12, hy: sw * 0.1, roll: 0.08, dip: Math.abs(sw) * 0.02, px: sw * 0.04, hF: [0.32, 1.55, 0.22], hB: [0.32, 1.55, -0.22] }));
          E2(m.ju, "julie", "smile");
          const hp = headPos(m.ju, "julie", [0.12, 0.2, 0]);
          C = { eye: [hp[0] + 0.1 + sw * 0.05, hp[1] + 0.03, hp[2] - 0.62], at: hp, fov: 0.85 };
        } else {
          const jz = p + 1.0;
          const yw = FW + 0.25;
          m.ju.pose(M.mul(M.T(-0.2, gy(jz) - 0.1, jz), M.RY(yw)), POSE({ hp: -0.05, hy: 0.5, hF: [0.15, 1.65, 0.12], hB: [0.02, 0.95, -0.26], twist: Math.sin(mt * 0.7) * 0.1 }));
          E2(m.ju, "julie", "happy");
          const hp = headPos(m.ju, "julie", [0.12, 0.2, 0]);
          C = { eye: [hp[0] + 0.35, hp[1] + 0.03, hp[2] - 1.15], at: hp, fov: 0.55 - cu * 0.15 };
        }
        return C;
      };
      return S;
    }

    // ======== 10. Where Have You Been: a noite numa metrópole (Tóquio + Los Angeles) — sedã tipo Lancer com teto solar,
    // a Julie de pé no teto curtindo, a câmera sobe pra cima do teto e filma a cidade viva: letreiros, telões, gente na rua, trânsito ========
    function sceneCity(m) {
      const L = 40;
      // o carro: sedã esportivo branco com aerofólio, vidros escuros e o teto solar aberto
      const cm = new Mesh(), wht = hex(0xf2f4f8), wht2 = hex(0xd8dce6), glass = hex(0x1a2030), blk = hex(0x16161c);
      cm.box(-0.88, 0.3, -2.25, 0.88, 0.82, 2.25, wht, { top: wht }); cm.box(-0.89, 0.3, -2.26, 0.89, 0.42, 2.26, wht2);
      // cabine com os vidros abaixados: só as colunas e o teto (dá pra ver a cidade de dentro)
      for (const [x, z0, z1] of [[-0.8, 0.62, 0.75], [0.74, 0.62, 0.75], [-0.8, -0.3, -0.2], [0.74, -0.3, -0.2], [-0.8, -1.2, -1.05], [0.74, -1.2, -1.05]]) cm.box(x, 0.82, z0, x + 0.06, 1.3, z1, glass);
      cm.box(-0.8, 0.82, 0.7, 0.8, 0.9, 0.78, glass);
      // teto com o vão do teto solar aberto de verdade (x -0.62..0.18, z -0.7..0.2)
      cm.box(-0.78, 1.3, 0.2, 0.78, 1.38, 0.7, wht, { top: wht }); cm.box(-0.78, 1.3, -1.15, 0.78, 1.38, -0.7, wht, { top: wht });
      cm.box(-0.78, 1.3, -0.7, -0.62, 1.38, 0.2, wht, { top: wht }); cm.box(0.18, 1.3, -0.7, 0.78, 1.38, 0.2, wht, { top: wht });
      cm.box(-0.82, 1.0, -2.3, 0.82, 1.06, -2.05, wht2); for (const sx of [-1, 1]) cm.box(sx * 0.66 - 0.04, 0.82, -2.2, sx * 0.66 + 0.04, 1.0, -2.1, wht2);
      for (const sx of [-1, 1]) { cm.box(sx * 0.62 - 0.2, 0.58, 2.24, sx * 0.62 + 0.2, 0.7, 2.27, hex(0xf4f8ff), { m: 2 }); cm.box(sx * 0.62 - 0.22, 0.6, -2.27, sx * 0.62 + 0.22, 0.72, -2.24, hex(0xff2a3a), { m: 2 }); }
      cm.box(-0.5, 0.36, 2.24, 0.5, 0.55, 2.28, blk);
      const wh = new Mesh(); wh.tube([-0.12, 0, 0], [0.12, 0, 0], 0.33, 0.33, 14, blk); wh.tube([-0.125, 0, 0], [0.125, 0, 0], 0.22, 0.22, 10, hex(0x8a8c94), 1);
      const car = { g: Rn.upload(cm), mo: M.I() }, wg = Rn.upload(wh), wheels = [0, 1, 2, 3].map(() => ({ g: wg, mo: M.I() }));
      // trânsito: carros com farol e lanterna (mão e contramão)
      const tc = new Mesh(); tc.box(-0.85, 0.3, -2.1, 0.85, 0.8, 2.1, hex(0x2a2a3a)); tc.box(-0.75, 0.8, -1.1, 0.75, 1.25, 0.9, glass); for (const sx of [-1, 1]) { tc.box(sx * 0.6 - 0.18, 0.55, 2.1, sx * 0.6 + 0.18, 0.66, 2.14, hex(0xfff4d8), { m: 2 }); tc.box(sx * 0.6 - 0.2, 0.55, -2.14, sx * 0.6 + 0.2, 0.66, -2.1, hex(0xff2a3a), { m: 2 }); }
      const tcg = Rn.upload(tc);
      const traffic = Array.from({ length: 6 }, (_, k) => ({ g: tcg, mo: M.I(), k, x: k < 3 ? 2.2 : -2.2, z0: k * 23, v: k < 3 ? -12 : 6, tint: [[0.6, 0.15, 0.2], [0.2, 0.3, 0.6], [0.9, 0.9, 0.95], [0.15, 0.15, 0.18], [0.9, 0.6, 0.1], [0.3, 0.6, 0.5]][k] }));
      const sign = (s, x, y, z, w, h, c, sx) => s.box(x - (sx > 0 ? 0.25 : 0.05), y, z, x + (sx > 0 ? 0.05 : 0.25), y + h, z + w, hex(c), { m: 2 });
      const city = (seed, kind) => {
        const s = new Mesh(), R1 = ART.rng(seed), tokyo = kind === "tokyo";
        s.quad([-4.5, 0, 0], [-4.5, 0, L], [4.5, 0, L], [4.5, 0, 0], hex(0x1a1a22));
        for (let k = 0; k < L / 4; k++) { s.box(-0.08, 0, k * 4, 0.08, 0.008, k * 4 + 2, hex(0xf0e8a0)); }
        if (tokyo) for (let k = 0; k < 9; k++) s.box(-4.4 + k * 1.0, 0.002, 18, -3.9 + k * 1.0, 0.01, 21, hex(0xf4f4f4)); // faixa de pedestre (o cruzamento)
        for (const sx of [-1, 1]) {
          s.box(sx > 0 ? 4.5 : -7.5, 0, 0, sx > 0 ? 7.5 : -4.5, 0.15, L, hex(0x3a3842));
          let z = 0;
          while (z < L) {
            const w = 4 + R1() * 6, h = tokyo ? 18 + R1() * 34 : 8 + R1() * 16, x0 = sx * 7.6, x1 = sx * (13 + R1() * 6);
            s.box(Math.min(x0, x1), 0, z, Math.max(x0, x1), h, z + w - 0.3, hex([0x14121e, 0x1c1828, 0x221a2c, 0x101420, 0x2a2030][Math.floor(R1() * 5)]));
            // vitrine acesa no térreo (loja de conveniência, ramen, lanchonete)
            s.quad([x0 - sx * 0.02, 0.2, z + 0.3], [x0 - sx * 0.02, 0.2, z + w - 0.6], [x0 - sx * 0.02, 2.6, z + w - 0.6], [x0 - sx * 0.02, 2.6, z + 0.3], hex([0xfff0d0, 0xd8f4ff, 0xffd8a8, 0xffe8f0][Math.floor(R1() * 4)]), 2);
            s.box(x0 - sx * 0.4, 2.7, z + 0.3, x0 - sx * 0.02, 2.85, z + w - 0.6, hex([0xff4fa3, 0x3fd0ff, 0xffd23f, 0x5fe08a, 0xff6a3a][Math.floor(R1() * 5)]), { m: 2 });
            for (let fy = 3.6; fy < h - 1; fy += 1.6) for (let fz = z + 0.4; fz < z + w - 1; fz += 1.1) if (R1() < 0.45) s.quad([x0 - sx * 0.02, fy, fz], [x0 - sx * 0.02, fy, fz + 0.7], [x0 - sx * 0.02, fy + 0.9, fz + 0.7], [x0 - sx * 0.02, fy + 0.9, fz], hex([0xffd890, 0xffb070, 0x9ad8ff, 0xffe8c8][Math.floor(R1() * 4)]), 2);
            if (tokyo) {
              // letreiros verticais e telões (Tóquio)
              for (let k = 0; k < 2; k++) { const ny = 4 + R1() * 8, nz = z + R1() * (w - 1.2), col = [0xff4fa3, 0x3fd0ff, 0xb84fff, 0xff6a3a, 0x5fe08a, 0xffd23f][Math.floor(R1() * 6)]; sign(s, x0 - sx * 0.7, ny, nz, 0.7, 3 + R1() * 4, col, sx); for (let j = 0; j < 4; j++) s.box(x0 - sx * 0.7 - 0.27 * sx, ny + 0.4 + j * 0.8, nz + 0.15, x0 - sx * 0.7 - 0.22 * sx, ny + 0.9 + j * 0.8, nz + 0.55, hex(0xffffff), { m: 2 }); }
              if (R1() < 0.5) s.quad([x0 - sx * 0.05, 10, z + 0.5], [x0 - sx * 0.05, 10, z + w - 1], [x0 - sx * 0.05, 15, z + w - 1], [x0 - sx * 0.05, 15, z + 0.5], hex([0xff5ac8, 0x5ac8ff, 0xffb84f][Math.floor(R1() * 3)]), 2);
            } else {
              // LA: palmeiras altas e placas de motel
              if (R1() < 0.6) { const pz = z + R1() * w, px = sx * 5.2; s.tube([px, 0.15, pz], [px, 11, pz], 0.12, 0.08, 6, hex(0x3a2a22)); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; s.ball([px + Math.cos(a) * 1.0, 10.8, pz + Math.sin(a) * 1.0], 1.0, hex(0x1a3a2a), 0, 6, 3, { sy: 0.18, sx: 1.4, sz: 0.45 }); } }
              if (R1() < 0.5) sign(s, x0 - sx * 0.5, 3.2, z + 0.5, 2.6, 1.2, [0xff4fa3, 0x3fd0ff, 0xff6a3a][Math.floor(R1() * 3)], sx);
            }
            z += w;
          }
          for (let z2 = 5; z2 < L; z2 += 10) { const x = sx * 4.8; s.tube([x, 0.15, z2], [x, 6, z2], 0.06, 0.05, 6, hex(0x2a2a32)); s.tube([x, 6, z2], [x - sx * 1.4, 6.2, z2], 0.04, 0.04, 5, hex(0x2a2a32)); s.box(x - sx * 1.4 - 0.2, 6.0, z2 - 0.15, x - sx * 1.4 + 0.2, 6.14, z2 + 0.15, hex(0xffc878), { m: 2 }); }
          for (let k = 0; k < 10; k++) { const y = 0.4 + R1() * 4.5, z0 = R1() * L, len = 2 + R1() * 6, x = sx * (5.8 + R1() * 1.4); s.box(x - 0.025, y - 0.025, z0, x + 0.025, y + 0.025, Math.min(L, z0 + len), hex([0xff3a5a, 0xfff0d0, 0xff9a3a, 0x7ad8ff, 0xff4fd8][Math.floor(R1() * 5)]), { m: 2 }); }
        }
        return Rn.upload(s);
      };
      const tun = (() => {
        const s = new Mesh();
        s.quad([-4.5, 0, 0], [-4.5, 0, L], [4.5, 0, L], [4.5, 0, 0], hex(0x1a1a22));
        for (let k = 0; k < L / 4; k++) s.box(-0.08, 0, k * 4, 0.08, 0.008, k * 4 + 2, hex(0xf0e8a0));
        for (const sx of [-1, 1]) { s.box(sx * 4.5, 0, 0, sx * 5.2, 6.5, L, hex(0x3a3430)); for (let z = 0; z < L; z += 2) s.box(sx * 4.45 - 0.05, 4.2, z, sx * 4.45 + 0.05, 4.36, z + 1.2, hex(0xffa040), { m: 2 }); }
        s.box(-5.2, 6.5, 0, 5.2, 7.0, L, hex(0x2a2622));
        for (let z = 1; z < L; z += 4) s.box(-0.5, 6.42, z, 0.5, 6.5, z + 0.6, hex(0xffb050), { m: 2 });
        return Rn.upload(s);
      })();
      const st = new Mesh();
      for (let k = 0; k < 14; k++) { const x = (k % 2 ? 1 : -1) * (40 + k * 8), h = 70 + ((k * 37) % 60); st.box(x - 8, 0, 120 + k * 22, x + 8, h, 140 + k * 22, hex(0x0c0a16)); for (let j = 0; j < 36; j++) { const y = 4 + ((j * 13 + k * 7) % h), z = 120 + k * 22 + 1 + (j % 4) * 4; st.box(x - (k % 2 ? 8.05 : -8.05), y, z, x - (k % 2 ? 8.0 : -8.0), y + 1, z + 1.5, hex(0xffd890), { m: 2 }); } st.box(x - 0.3, h, 130 + k * 22, x + 0.3, h + 6, 130.6 + k * 22, hex(0xff3030), { m: 2 }); }
      st.ball([60, 70, 400], 10, hex(0xf0e8ff), 2, 12, 8);
      const segs = { la: city(11, "la"), la2: city(23, "la"), tk: city(37, "tokyo"), tk2: city(53, "tokyo"), tun };
      const S = { L, segObj: [0, 1, 2].map(() => ({ g: segs.la, mo: M.I() })), stat: { g: Rn.upload(st, { outline: false }), mo: M.I() } };
      // gente na calçada (anda junto com o cenário)
      S.peds = memPeople(18, 313).map((p, i) => Object.assign(p, { x: (i % 2 ? 1 : -1) * (5.4 + (i % 3) * 0.6), zl: (i * 9.3) % 80, v: i % 5 === 4 ? 0 : (i % 2 ? 1 : -1) * (1 + p.r * 0.3) }));
      S.objs = [S.stat, ...S.segObj, car, ...wheels, ...traffic, m.kf.objs[0], ...m.ju.objs, ...S.peds.map((p) => p.rig.objs[0])];
      S.scene = { sun: V.norm([0.3, 0.6, 0.5]), top: hex(0x05030e), mid: hex(0x1a0a2e), hz: hex(0x5a1a5a), fog: hex(0x1a0a28), fogd: 0.011, shade: hex(0x1a1040), ink: hex(0x05030c), ink_w: 1.5, amb: [0.6, 0.48, 0.78], night: 1, wet: 0 };
      // capítulos (4:05): saindo por LA, ela abre o teto e sobe, a câmera em cima do teto pela cidade, o túnel, o centro de Tóquio, e ela volta pro banco rindo
      S.story = [[0, ["cPov", "cFront", "cSide"]], [40, ["cRise", "cBack", "cPov"]], [75, ["cRoof", "cRoofFront", "cSide", "cRoof"]], [130, ["cTunnel", "cRoof"]], [160, ["cRoofFront", "cRoof", "cHigh", "cBack"]], [215, ["cPovSit", "cFront"]]];
      S.base = 245;
      const SEQ = [["la", "la2"], ["la", "la2"], ["la2", "tk"], ["tun"], ["tk", "tk2"], ["la", "la2"]];
      S.frame = (dt, t, mt, cut, cu, sh, B, E, ch) => {
        const ci = ch.i || 0, sp = ci === 5 ? 8 : 14, was = m.off; m.off = (m.off + dt * sp) % L; if (m.off < was) m.n++;
        const seq = SEQ[ci];
        S.segObj.forEach((o, i) => { o.g = segs[seq[(m.n + i) % seq.length]]; o.mo = M.T(0, 0, (i - 1) * L - m.off); });
        const inTun = ci === 3;
        const fl = Math.max(0, Math.sin(mt * (inTun ? 15.7 : 4.7))), A = inTun ? [1.2, 0.62, 0.3] : [[0.95, 0.4, 0.9], [0.4, 0.7, 1.1], [1.1, 0.6, 0.4]][Math.floor(mt * 0.7) % 3];
        IN.R.scene.amb = [0.5 + A[0] * fl * 0.5, 0.42 + A[1] * fl * 0.5, 0.7 + A[2] * fl * 0.4];
        for (const c of traffic) { const zz = ((((c.z0 + mt * (c.v - sp)) % 92) + 92) % 92) - 30; c.mo = M.mul(M.T(c.x, 0, zz), M.RY(c.v < 0 ? Math.PI : 0)); c.hidden = inTun && c.k % 2 === 1; }
        for (const p of S.peds) {
          p.zl = (p.zl + p.v * dt) % 80; const zw = ((((p.zl - m.off * 1) % 80) + 80) % 80) - 20;
          p.rig.objs[0].hidden = inTun;
          p.rig.pose(M.mul(M.T(p.x, 0.12, zw), M.RY(p.v >= 0 ? -FW : FW)), p.v ? walkM(mt * 5.5 + p.ph, {}) : POSE({ hF: [0.25, 1.3, 0.2], hB: [0.02, 0.95, -0.27], hy: Math.sin(mt + p.ph) * 0.4 }));
          if (p.e == null) { p.e = 1; setExpr(p.rig.objs[0], p.face, p.r < 0.6 ? "happy" : null); }
        }
        const bump = Math.sin(mt * 9.3) * 0.006, mo = M.T(0, bump, 0);
        car.mo = mo; [[0.8, 1.4], [-0.8, 1.4], [0.8, -1.4], [-0.8, -1.4]].forEach(([x, z], i) => (wheels[i].mo = M.mul(mo, M.mul(M.T(x, 0.33, z), M.RX((mt * sp) / 0.33)))));
        CHARS.WIND.dir = [0.1, 0.1, -1]; CHARS.WIND.strength = 1.5;
        // K.F. dirigindo
        m.kf.pose(M.mul(mo, M.mul(M.T(0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: 0.02, hp: 0.06, hy: (cut === "cPov" || cut === "cPovSit" ? -0.9 : -0.15) + Math.sin(mt * 0.7) * 0.06, hF: [0.56, 1.02, 0.12], hB: [0.56, 1.02, -0.12] }));
        E2(m.kf, "kf", "happy");
        const sit = ci === 0 || ci === 5 || (ci === 1 && cut === "cPov");
        if (sit) { m.ju.pose(M.mul(mo, M.mul(M.T(-0.42, -0.02, -0.34), M.RY(-FW))), SITP(t, { lean: -0.06, hp: 0.03, hy: 0.85, hF: [0.12, 1.0, 0.46], hB: [0.32, 0.78, -0.08] })); E2(m.ju, "julie", "happy"); }
        else {
          // de pé no teto solar: a cintura na abertura, o braço pra cima, cabelo voando
          const rise = cut === "cRise" ? Math.min(1, cu * 1.6) : 1, oneHand = Math.floor(mt / 3) % 2 === 1;
          m.ju.pose(M.mul(mo, M.mul(M.T(-0.22, -0.2 + rise * 0.55, -0.25), M.RY(-FW))), POSE({ lean: -0.05, hp: -0.25 + Math.sin(mt * 1.3) * 0.08, hy: 0.2 + Math.sin(mt * 0.5) * 0.3, twist: Math.sin(mt * 0.9) * 0.1, roll: Math.sin(mt * 1.1) * 0.05, hF: oneHand ? [0.1, 2.0, 0.32] : [0.05, 1.98, 0.34], hB: oneHand ? [0.4, 1.4, -0.45] : [0.05, 1.98, -0.34] }));
          E2(m.ju, "julie", "happy");
        }
        m.kf.objs[0].hidden = cut === "cPov" || cut === "cPovSit";
        const s1 = Math.sin(mt * 0.3);
        if (cut === "cPov" || cut === "cPovSit") return { eye: [0.42, 1.2, -0.28], at: headPos(m.ju, "julie"), fov: 0.85 };
        if (cut === "cFront") return { eye: [-0.1, 1.5, 4.2 - cu * 0.6], at: [0, 1.1, -0.3], fov: 0.85 };
        if (cut === "cSide") return { eye: [-3.4, 1.4, 1.0], at: [-0.2, 1.2, -0.3], fov: 0.9 };
        if (cut === "cRise") return { eye: [0.35, 1.18, -0.75], at: [-0.22, 1.85, 0.1], fov: 1.0 };
        if (cut === "cBack") return { eye: [0.7, 2.6, -4.8], at: [-0.2, 1.9, 3], fov: 0.95 };
        if (cut === "cRoof") return { eye: [0.15 + s1 * 0.2, 2.55, -1.6], at: [-0.1, 2.0, 8], fov: 1.05 }; // em cima do teto, por trás dela, a cidade passando
        if (cut === "cRoofFront") return { eye: [-0.1, 2.35, 1.25], at: headPos(m.ju, "julie"), fov: 0.95 };
        if (cut === "cTunnel") return { eye: [0.6, 1.8, -3.5], at: [-0.2, 1.6, 6], fov: 1.0 };
        return { eye: [3.2, 7, -9], at: [0, 1.4, 6], fov: 1.0 };
      };
      return S;
    }

    // ======== 2/9. no club com ela (L'Amour Toujours: vermelho e granulado; Say It Right: Euphoria) ========
    const CLUB_CUTS = { clubJu: ["jDance", "jZoom", "jSpin", "jClose"], euph: ["eFloat", "eZoom", "eSide", "eDance"] };
    function clubJuFrame(R, D, dt, t, mt, B, cut, cu, kind) {
      const m = MEM, q = ((B % 1) + 1) % 1, k2 = Math.exp(-q * 5);
      const JX = 0.4, JZ = 10.6, eu = kind === "euph";
      // luz: vermelho de fumaça (L'Amour) ou roxo/azul/rosa (Euphoria)
      const Lc = R.scene.lightCols, pal = eu ? [[0.7, 0.3, 1], [0.3, 0.5, 1.1], [1, 0.35, 0.8]] : [[1, 0.12, 0.18], [1, 0.25, 0.4], [0.8, 0.1, 0.3]];
      for (let i = 0; i < 24; i++) { const c = pal[(i + Math.floor(B / 4)) % 3], k = (i < 8 ? 0.9 + k2 * 0.6 : 0.6) * (eu ? 1 : 1.1); Lc[i * 3] = c[0] * k; Lc[i * 3 + 1] = c[1] * k; Lc[i * 3 + 2] = c[2] * k; }
      for (const o of D.floor) { const c = pal[(o.i + o.j + Math.floor(B)) % 3], lv = 0.25 + k2 * 0.4; o.tint = c.map((v) => v * lv); }
      if (D.led) for (const p of D.led) { const c = pal[(p.i + Math.floor(B / 2)) % 3], k = 0.2 + Math.max(0, Math.sin(p.i * 0.5 + p.j * 0.4 - B)) * 0.6; p.tint = c.map((v) => v * k); }
      if (D.fog) D.fog.tint = eu ? [0.9, 0.6, 1.3] : [1.5, 0.35, 0.45];
      R.scene.amb = eu ? [0.62, 0.45, 0.95] : [0.95, 0.32, 0.38];
      for (const n of R.npcR) if (n.who === "julie") n.rig.objs[0].hidden = true;
      // ela dançando na sua frente
      const mv = eu ? [13, 5, 0, 12][Math.floor(B / 16) % 4] : [13, 0, 3, 8][Math.floor(B / 16) % 4];
      let p = CHARS.dance(mv, B, eu ? 0.75 : 0.95), yaw = FW;
      if (cut === "jSpin") { yaw = FW + cu * Math.PI * 2; p = POSE({ hF: [0.05, 1.95, 0.3], hB: [0.05, 1.95, -0.3], hp: -0.2, twist: 0, dip: 0.03 * k2 }); }
      // L'Amour: a cada frase da letra a luz vermelha passa no rosto dela e o corte chega mais perto (aberto -> médio -> rosto),
      // até os olhos no "I still believe in your eyes"; ela sabe o efeito que tem: olhar fixo em você, queixo baixo, cabeça de lado
      let eyes = false, lineU = 9;
      if (!eu) {
        const dur = DJ.dur > 20 ? DJ.dur : 242, k = dur / 242, ts = (window.__memT != null ? window.__memT : DJ.tt || 0) / k;
        let li = -1; for (let i = 0; i < LAMOUR_LINES.length; i++) if (ts >= LAMOUR_LINES[i]) li = i;
        if (li >= 0 && ts - LAMOUR_LINES[li] < 9) {
          let lv = 0; for (let i = li; i >= 0 && !LAMOUR_EYES.includes(LAMOUR_LINES[i]); i--) lv++;
          lineU = ts - LAMOUR_LINES[li];
          if (lv === 0 && lineU < 3.4) { eyes = true; cut = "eyes"; } else cut = lv === 0 || lv >= 3 ? "lvFace" : lv === 1 ? "lvWide" : "lvMed";
          if (window.__memCut) cut = window.__memCut, eyes = cut === "eyes";
          cu = Math.min(1, lineU / 6);
        } else if (!window.__memCut) cut = Math.floor(B / 8) % 2 ? "jSpin" : "jDance";
      }
      const flirt = !eu && /^lv|eyes/.test(cut);
      if (flirt) p = Object.assign({}, CHARS.dance(13, B, 0.45), { hy: 0, hp: 0.1, roll: 0.09, twist: 0.05, hF: [-0.02, 1.98, 0.2], hB: [0.05, 0.98, -0.27] });
      else if (cut === "jZoom" || cut === "jClose" || cut === "eZoom") p = Object.assign({}, p, { hy: 0, hp: p.hp * 0.5, twist: p.twist * 0.3 });
      m.ju.pose(M.mul(M.T(JX, -0.1, JZ), M.RY(yaw)), p);
      E2(m.ju, "julie", flirt ? "smile" : "happy");
      // a luz que passa no rosto dela a cada frase
      { const Lp = R.scene.lights; if (!R.l23) R.l23 = [Lp[69], Lp[70], Lp[71]]; else { Lp[69] = R.l23[0]; Lp[70] = R.l23[1]; Lp[71] = R.l23[2]; } }
      if (!eu && lineU < 1.6) { const u = lineU / 1.6, Lp = R.scene.lights; Lp[69] = JX - 1.2 + u * 2.4; Lp[70] = 2.0; Lp[71] = JZ - 0.8; const kk = Math.sin(u * Math.PI) * 2.6; Lc[69] = 1.0 * kk; Lc[70] = 0.12 * kk; Lc[71] = 0.18 * kk; }
      CHARS.WIND.dir = [0.3, 0.5, -0.6]; CHARS.WIND.strength = 0.35;
      m.glit.hidden = !eu;
      const hs = ART.LOOKS.julie.headScale || 1;
      if (eu) m.glit.mo = M.mul(m.ju.F[CHARS.BONE.head], M.S(hs, hs, hs));
      const hp = headPos(m.ju, "julie", [0.12, 0.2, 0]), bob = Math.exp(-q * 5) * 0.02, s1 = Math.sin(mt * 0.35);
      let C;
      if (eyes) { const ep = headPos(m.ju, "julie", [0.16, 0.235, 0]); C = { eye: [ep[0] + s1 * 0.02, ep[1] + 0.01, ep[2] - 0.55], at: ep, fov: 0.2 - cu * 0.05 }; }
      else if (cut === "lvWide") C = { eye: [0.3 + s1 * 0.1, 1.62, 8.9], at: [JX, 1.4, JZ], fov: 0.95 - cu * 0.12 };
      else if (cut === "lvMed") C = { eye: [0.32, 1.66, 9.3], at: [hp[0], hp[1] - 0.25, hp[2]], fov: 0.6 - cu * 0.1 };
      else if (cut === "lvFace") C = { eye: [0.34 + s1 * 0.03, hp[1] + 0.02, 9.5], at: hp, fov: 0.32 - cu * 0.08 };
      else if (cut === "jDance" || cut === "eDance") C = { eye: [0.3 + s1 * 0.15, 1.62 + bob, 9.15], at: [JX, 1.35, JZ], fov: 0.92 };
      else if (cut === "jZoom" || cut === "eZoom") C = { eye: [0.32, 1.66, 9.2 + cu * 0.3], at: hp, fov: 0.62 - cu * 0.36 };
      else if (cut === "jSpin") C = { eye: [0.3, 1.6 + bob, 9.0], at: [JX, 1.5, JZ], fov: 0.85 };
      else if (cut === "jClose") C = { eye: [hp[0] - 0.25 + s1 * 0.1, hp[1] + 0.05, hp[2] - 0.95], at: hp, fov: 0.55 };
      else if (cut === "eFloat") { const a = mt * 0.25 + 1.2; C = { eye: [JX + Math.cos(a) * 1.7, 1.85 + Math.sin(mt * 0.4) * 0.15, JZ - Math.abs(Math.sin(a)) * 1.7 - 0.2], at: [hp[0], hp[1] - 0.2, hp[2]], fov: 0.75 }; }
      else C = { eye: [JX + 0.95, 1.72, JZ - 0.95], at: hp, fov: 0.5 }; // eSide: de perfil com o neon atrás
      // ninguém da galera entre você e ela
      const ce = C.eye, fw = V.norm(V.sub(C.at, ce)), near = (x, z) => { const dx = x - ce[0], dz = z - ce[2], f = dx * fw[0] + dz * fw[2]; return Math.hypot(x - JX, z - JZ) < 0.75 || Math.hypot(dx, dz) < 1.3 || (f > -0.5 && f < 2.4 && Math.abs(dx * fw[2] - dz * fw[0]) < 0.6 + f * 0.2); };
      for (const c of djCrowd(R)) c.rig.objs[0].hidden = !c.rail && near(c.x, c.z);
      for (const n of R.npcR) if (!n.hide && n.who !== "lucas" && near(n.x, n.z)) n.rig.objs[0].hidden = true;
      rig.objs.forEach((o) => (o.hidden = true));
      m.ju.wind(t);
      IN.cutCam = C;
    }

    // ======== 8. anos 70/80 (What Is Love): do nada a pista inteira de black power, boca de sino e camisa de gola, dançando junto ========
    let DJC70 = null;
    function djCrowd70(R) {
      if (DJC70) return DJC70;
      const base = djCrowd(R), R1 = ART.rng(1979), cols = [[0xff8a1f, 0xd86a10], [0xffd23f, 0xe8a81f], [0x8a4a22, 0x6a3a1a], [0x2fae9a, 0x1f8e7a], [0xff4fa3, 0xd83a88], [0xf4f4f4, 0xffd23f], [0xb84fff, 0x8a3ae0]];
      DJC70 = base.map((c, i) => {
        const lk = ART.LOOKS[c.key], cc = cols[Math.floor(R1() * cols.length)];
        const hs = ["afro", "afro", "curlMop", "long", "bob", "shaggy", "quiff", "afroLow", "long", "afro"][Math.floor(R1() * 10)];
        const look = Object.assign({}, lk, { hairStyle: hs, hair: [0x1b1210, 0x1b1210, 0x5a3a22, 0x8a5a2a, 0xc84a2a, 0xf0d27a][Math.floor(R1() * 6)], top: cc[0], top2: cc[1], print: null, lei: null, crop: lk.crop && R1() < 0.5,
          jacket: R1() < 0.3, inner: [0x1b1530, 0xffd23f, 0xff4fa3][Math.floor(R1() * 3)], flare: 1.3 + R1() * 0.3, pantsR: 0.92, pants: [0xf4f4f4, 0x2a2a6a, 0x8a5a2a, 0xe8d8b0, 0xff4fa3, 0x2fae9a, 0x1b1530][Math.floor(R1() * 7)],
          headband: R1() < 0.3 ? [0xff4fa3, 0xffd23f, 0x3fd0ff, 0xffffff][Math.floor(R1() * 4)] : null, shades: R1() < 0.25, chainBig: R1() < 0.2 ? 0xe8b830 : null, phones: null });
        return Object.assign({}, c, { rig: ART.makeRig(Rn, look), face: lk.face, dk70: [4, 3, 1, 6, 9, 0, 10, 11, 13, 2, 7, 8][i % 12] });
      });
      return DJC70;
    }
    const DISCO_MOVES = [4, 3, 1, 6, 9, 0];
    const DISCO_SOLO = [4, 10, 7, 1, 4, 11];
    let DSOLO = null;
    function discoSolo(R) {
      if (DSOLO) return DSOLO;
      const look = Object.assign({}, ART.LOOKS.gx1, { name: "o cara do meio", hairStyle: "quiff", hair: 0x1b1210, top: 0xf4f4f4, top2: 0xe8e8e8, jacket: true, inner: 0x1b1530, pants: 0xf4f4f4, flare: 1.5, pantsR: 0.95, shoe: 0x1b1530, shoeToe: 0x1b1530, chainBig: 0xe8b830, lei: null, print: null, shades: false });
      DSOLO = { rig: ART.makeRig(Rn, look) };
      return DSOLO;
    }

    const MEM_SCENES = { orla: sceneOrla, fest: sceneFest, space: sceneSpace, greece: sceneGreece, city: sceneCity };
    function memScene(kind) { const m = memCore(); return m.S[kind] || (m.S[kind] = MEM_SCENES[kind](m)); }
    function memSet(on) {
      const R = IN.R;
      if (on && !DJ.memOn) {
        const kind = SONG_MEM[DJ.song] || "orla", inClub = !!MEM_IN_CLUB[kind];
        DJ.memOn = { t0: FS.t, kind, inClub, b0: null };
        if (inClub) { if (kind === "clubJu" || kind === "euph") memCore(); if (kind === "disco") djCrowd70(R); }
        else {
          const S = memScene(kind);
          DJ.scSave = Object.assign({}, R.scene); DJ.scSave.lights = R.scene.lights; DJ.scSave.lightCols = R.scene.lightCols ? R.scene.lightCols.slice() : null;
          MEM.cur = S; MEM.off = 0;
        }
        ui.band && ui.band("flow", { on: 1, th: inClub && kind !== "clubJu" && kind !== "euph" ? "club" : "vhs", grade: MEM_GRADE[kind] || "film", amb: !inClub && MEM.cur ? MEM.cur.amb : null });
      } else if (!on && DJ.memOn) {
        const k = DJ.memOn.kind, inClub = DJ.memOn.inClub; DJ.ringK = 0; DJ.discoCam = null;
        DJ.memOn = null;
        if (!inClub) { const s = DJ.scSave; if (s) { Object.assign(R.scene, s); R.scene.lights = s.lights; if (s.lightCols) R.scene.lightCols = s.lightCols; } }
        if (MEM) MEM.glit.hidden = true;
        if (R.l23) { const Lp = R.scene.lights; Lp[69] = R.l23[0]; Lp[70] = R.l23[1]; Lp[71] = R.l23[2]; }
        for (const n of R.npcR) n.rig.objs[0].hidden = !!n.hide;
        CHARS.WIND.strength = 1;
        ui.band && ui.band("flow", { on: 0, th: inClub && k !== "clubJu" && k !== "euph" ? "club" : "vhs" });
      }
    }
    // cortes (um a cada 8 tempos)
    function memCut(cuts, B) {
      const o = DJ.memOn; if (o.b0 == null) o.b0 = Math.floor(B / 8) * 8;
      const ci = Math.max(o.ci || 0, Math.floor((Math.max(0, B) - o.b0) / 8)); o.ci = ci;
      let cut = cuts[((ci % cuts.length) + cuts.length) % cuts.length];
      if (window.__memCut) cut = window.__memCut;
      return { cut, cu: ((((Math.max(0, B) - o.b0) / 8) % 1) + 1) % 1 };
    }
    // história pelos tempos da música: cada capítulo tem seus cortes (um a cada 8 tempos); se o vídeo tiver outra duração, escala
    function storyCut(S, B) {
      const dur = DJ.dur > 20 ? DJ.dur : S.base, k = dur / S.base, ts = (window.__memT != null ? window.__memT : DJ.tt || 0) / k;
      let i = 0; for (let j = 0; j < S.story.length; j++) if (ts >= S.story[j][0]) i = j;
      const st = S.story[i][0], en = i + 1 < S.story.length ? S.story[i + 1][0] : S.base, cuts = S.story[i][1], per8 = 8 * (DJ.per || 0.5) / k;
      const q = Math.max(0, ts - st) / per8, cut = window.__memCut || cuts[Math.floor(q) % cuts.length];
      return { cut, cu: q % 1, ch: { i, t: Math.max(0, ts - st), u: (ts - st) / (en - st) } };
    }
    function memFrame(R, D, dt, t, B, E) {
      const o = DJ.memOn, mt = FS.t - o.t0;
      if (o.kind === "clubJu" || o.kind === "euph") { const { cut, cu } = memCut(CLUB_CUTS[o.kind], B); clubJuFrame(R, D, dt, t, mt, B, cut, cu, o.kind); return true; }
      if (o.inClub) return false; // club / disco: a cabine continua, quem muda é a pista
      const S = MEM.cur;
      Object.assign(R.scene, S.scene);
      R.scene.lights = new Float32Array([0, -80, 0]); const Lc = R.scene.lightCols || (R.scene.lightCols = new Float32Array(72)); Lc.fill(0);
      const { cut, cu, ch } = S.story ? storyCut(S, B) : memCut(S.cuts, B);
      const sh = [Math.sin(t * 2.3) * 0.02 + Math.sin(t * 7.1) * 0.006, Math.sin(t * 1.7) * 0.015, Math.sin(t * 2.9) * 0.012];
      let C = S.frame(dt, t, mt, cut, cu, sh, B, E, ch || {});
      MEM.ju.wind(t);
      if (window.__memC) C = window.__memC;
      IN.cutCam = { eye: V.add(C.eye, sh), at: C.at, fov: C.fov };
      return true;
    }

    // energia da música no set (mesma estrutura das notas): a cada 64 tempos, 2 compassos de subida e o drop
    function djPhase(B) {
      const bar = Math.floor(B / 4), b4 = ((bar % 4) + 4) % 4, phr = Math.floor(bar / 4), p4 = ((phr % 4) + 4) % 4;
      const build = p4 === 3 && b4 >= 2 ? Math.min(1, (B - (phr * 16 + 8)) / 8) : 0;
      const since = p4 <= 1 && phr > 0 ? B - (phr - p4) * 16 : 99;
      return { build, drop: since < 32, since, bar, p4 };
    }
    // galera extra da pista e do mezanino (só existe com o K.F. na cabine): mais gente, todo mundo virado pra cabine
    let DJC = null;
    function djCrowd(R) {
      if (DJC) return DJC;
      const R1 = ART.rng(4242), keys = Object.keys(ART.LOOKS).filter((k) => /^gx\d+$/.test(k)); // cada pessoa é única (rosto, cabelo e roupa próprios)
      for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R1() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
      const TOPS = [[0x2f6fd8, 0x1f4fb8], [0xe8262b, 0xb81a20], [0x1b1530, 0x2a2440], [0xffd23f, 0xe8b81f], [0x2fae6a, 0x1f8e4a], [0xf4f4f4, 0xdcdcdc], [0x8c5cff, 0x6a3ee0], [0xff8a1f, 0xe06a10], [0xff4fa3, 0xd83a88]];
      const taken = R.npcR.filter((n) => !n.hide).map((n) => [n.x, n.z]), out = [], used = {};
      const add = (k, x, y, z, rail) => {
        const n = (used[k] = (used[k] || 0) + 1), base = ART.LOOKS[k], tp = TOPS[(n * 4 + k.length + out.length) % TOPS.length];
        const look = Object.assign({}, base, n > 1 ? { top: tp[0], top2: tp[1], print: null } : {});
        out.push({ key: k, rig: ART.makeRig(Rn, look), face: base.face, x, y, z, rail, yaw: rail ? (x > 0 ? Math.PI : 0) + (x > 0 ? 1 : -1) * Math.atan2(16 - z, 3) * 0.5 : Math.atan2(-(16.2 - z), 0 - x), ph: R1() * 6.28, sp: 0.8 + R1() * 0.5, hm: ["rave", "rave", "bang", "hands", "jump", "pump"][Math.floor(R1() * 6)], dm: ["dance", "clap", "dance", "wave", "pump", "jump"][Math.floor(R1() * 6)] });
      };
      let i = 0;
      const nPista = keys.length - 10;
      const cand = [];
      for (let z = 5.5; z < 14.3; z += 0.95) for (let x = -5.0; x <= 5.05; x += 0.95) {
        const px = x + (R1() - 0.5) * 0.4 + (Math.round(z) % 2 ? 0.3 : 0), pz = z + (R1() - 0.5) * 0.35;
        if (Math.abs(px) <= 5.2 && !taken.some(([a, b]) => Math.hypot(a - px, b - pz) < 0.65)) cand.push([px, pz]);
      }
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(R1() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      for (const [px, pz] of cand) { if (i >= nPista) break; add(keys[i++], px, 0, pz, 0); }
      for (const sx of [-1, 1]) for (const z of [8.0, 10.1, 12.2, 14.0, 15.4]) if (i < keys.length) add(keys[i++], sx * 6.25, R.MY || 3.4, z + (R1() - 0.5) * 0.3, 1);
      return (DJC = out);
    }
    // ---- club anos 2000 no flow: Show Me Love = club de luxo roxo com dançarinas no podium; I Don't Know Why = rave verde com balões de smiley ----
    let CLUBX = null;
    function clubX(R) {
      if (CLUBX) return CLUBX;
      const sm = new Mesh(); sm.ball([0, 0, 0], 0.45, hex(0xd8ff3a), 2, 12, 8);
      for (const sx of [-1, 1]) sm.ball([sx * 0.13, 0.12, 0.41], 0.05, hex(0x1b1a10), 0, 6, 4, { sz: 0.4 });
      for (let k = 0; k < 9; k++) { const a = -0.9 + (k / 8) * 1.8, x = Math.sin(a) * 0.24, y = -0.06 - Math.cos(a) * 0.12; sm.box(x - 0.025, y - 0.025, 0.4, x + 0.025, y + 0.025, 0.46, hex(0x1b1a10)); }
      sm.tube([0, -0.45, 0], [0, -1.6, 0], 0.006, 0.006, 3, hex(0xf4f4f4));
      const sg = Rn.upload(sm, { outline: false });
      const pod = new Mesh(); pod.box(-0.6, 0, -0.6, 0.6, 0.9, 0.6, hex(0x1a1028), { top: hex(0x2a1840) });
      for (const [a, b] of [[[-0.62, 0.9, -0.62], [0.62, 0.9, -0.62]], [[-0.62, 0.9, 0.62], [0.62, 0.9, 0.62]], [[-0.62, 0.9, -0.62], [-0.62, 0.9, 0.62]], [[0.62, 0.9, -0.62], [0.62, 0.9, 0.62]], [[-0.62, 0.05, 0.62], [0.62, 0.05, 0.62]]]) pod.tube(a, b, 0.025, 0.025, 5, hex(0xff4fd8), 2, { cap: false });
      const pg = Rn.upload(pod);
      const ring = new Mesh(); for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2, b = ((k + 1) / 28) * Math.PI * 2; ring.tube([Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [Math.cos(b) * 1.6, 0, Math.sin(b) * 1.6], 0.06, 0.06, 5, hex(0xe8d8ff), 2, { cap: false }); if (k % 2 === 0) ring.tube([Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [Math.cos(a) * 1.6, -0.7 - (k % 4) * 0.15, Math.sin(a) * 1.6], 0.012, 0.012, 3, hex(0xffffff), 2); }
      const rg = Rn.upload(ring, { outline: false });
      CLUBX = {
        smiles: [[-3.6, 4.4, 7.0], [-1.2, 5.0, 9.2], [1.8, 4.6, 6.4], [3.9, 5.1, 10.5], [-3.0, 5.3, 12.0], [0.4, 4.2, 11.6], [2.6, 4.8, 13.4]].map(([x, y, z], i) => ({ g: sg, mo: M.T(x, y, z), x, y, z, i, hidden: true })),
        pods: [[-4.3, 12.6], [4.3, 12.6], [-4.4, 7.2], [4.4, 7.2]].map(([x, z]) => ({ g: pg, mo: M.T(x, 0, z), x, z, hidden: true })),
        rings: [[0, 6.2, 9.5, 1], [0, 6.4, 9.5, 0.7]].map(([x, y, z, s]) => ({ g: rg, mo: M.mul(M.T(x, y, z), M.S(s, 1, s)), hidden: true, tint: [1, 1, 1] })),
      };
      CLUBX.all = [...CLUBX.smiles, ...CLUBX.pods, ...CLUBX.rings];
      return CLUBX;
    }
    function clubXFrame(R, D, B, t, lux) {
      const X = clubX(R), q = ((B % 1) + 1) % 1, k2 = Math.exp(-q * 5), Lc = R.scene.lightCols;
      const pal = lux ? [[0.75, 0.3, 1], [1, 0.4, 0.85], [0.9, 0.85, 1]] : [[0.35, 1, 0.3], [0.8, 1, 0.2], [0.2, 0.9, 0.6]];
      for (let i = 0; i < 24; i++) { const c = pal[(i + Math.floor(B / 2)) % 3], k = (i < 8 ? 0.85 + k2 * 0.6 : 0.65); Lc[i * 3] = c[0] * k; Lc[i * 3 + 1] = c[1] * k; Lc[i * 3 + 2] = c[2] * k; }
      for (const o of D.floor) { const c = pal[(o.i + o.j + Math.floor(B)) % 3]; o.tint = c.map((v) => v * (0.3 + k2 * 0.45)); }
      if (D.led) for (const p of D.led) { const c = pal[(p.i + p.j + Math.floor(B / 2)) % 3], k = 0.2 + Math.max(0, Math.sin(p.i * 0.7 - B * 1.5)) * 0.7; p.tint = c.map((v) => v * k); }
      if (D.fog) D.fog.tint = lux ? [1.1, 0.6, 1.4] : [0.5, 1.5, 0.45];
      R.scene.amb = lux ? [0.78, 0.55, 0.98] : [0.5, 0.92, 0.48];
      for (const s of X.smiles) { s.hidden = lux; s.mo = M.mul(M.T(s.x + Math.sin(t * 0.5 + s.i) * 0.15, s.y + Math.sin(t * 0.9 + s.i * 1.7) * 0.18, s.z), M.RY(Math.sin(t * 0.4 + s.i) * 0.5)); }
      for (const p of X.pods) p.hidden = !lux;
      for (const r of X.rings) { r.hidden = !lux; r.tint = [0.8 + k2 * 0.5, 0.75 + k2 * 0.4, 0.95 + k2 * 0.3]; }
      if (lux) { // dançarinas nos podiums (as 4 primeiras meninas da galera sobem)
        const girls = DJC.filter((c) => !c.rail && /gx\d*[02468]$/.test(c.key)).slice(0, 4);
        girls.forEach((c, i) => { const p = X.pods[i]; c.rig.pose(M.mul(M.T(p.x, 0.8, p.z), M.RY(-FW + (p.x > 0 ? 0.5 : -0.5))), CHARS.dance([13, 5, 13, 8][i], B + i * 0.25, 1.05)); c.rig.objs[0].hidden = false; });
      }
    }
    const DJ_CAMS = ["Primeira pessoa", "Da pista", "Ombro do DJ", "Mãos nos pratos", "Club inteiro"];
    // nada pode travar: a batida da pista anda sozinha pelo relógio do jogo e só se acerta com a música aos poucos;
    // se der erro em alguma parte, o resto continua (e avisa uma vez na tela)
    function djFrame(R, D, dt, t) {
      const P = DJ.play;
      if (P) {
        const per = isFinite(DJ.per) && DJ.per > 0.25 && DJ.per < 1.6 ? DJ.per : 0.5;
        DJ.Bl = isFinite(DJ.Bl) ? DJ.Bl + dt / per : isFinite(DJ.B) ? DJ.B : 0;
        if (isFinite(DJ.B) && FS.t - (DJ.tickAt || 0) < 0.4) { const e = DJ.B - DJ.Bl; if (Math.abs(e) > 2) DJ.Bl = DJ.B; else DJ.Bl += e * Math.min(1, dt * 2); }
      } else DJ.Bl = NaN;
      const t0p = performance.now(); window.__DJ = DJ; window.__DJC = DJC;
      try { djFrame0(R, D, dt, t); }
      catch (e) { if (!DJ.errShown) { DJ.errShown = 1; console.error(e); ui.inside && ui.inside("say", { who: "", line: "⚠ erro na cabine: " + (e && e.message), mini: 1 }); } }
      window.__djms = (window.__djms || 0) * 0.9 + (performance.now() - t0p) * 0.1;
    }
    function djFrame0(R, D, dt, t) {
      if (DJ.openAt && FS.t > DJ.openAt) { DJ.openAt = 0; ui.band && ui.band("menu", { kind: "dj" }); }
      for (let i = 0; i < 4; i++) DJ.fx[i] = Math.max(0, DJ.fx[i] - dt * 4);
      DJ.sad = Math.max(0, DJ.sad - dt);
      const P = DJ.play, B = Math.max(0, P && isFinite(DJ.Bl) ? DJ.Bl : FS.B || 0), q = (((B % 1) + 1) % 1);
      if (P) FS.B = B;
      if (P && !DJ.memOn && P.streak >= 25) memSet(true);
      DJ.fr = ((DJ.fr || 0) + 1) & 1023;
      let E = P ? djPhase(B) : { build: 0, drop: false, since: 99 };
      const sad = DJ.sad > 0, MK = DJ.memOn ? DJ.memOn.kind : null, disco = MK === "disco";
      // flow no club (Show Me Love, I Don't Know Why, What Is Love): a pista fica no drop o tempo todo, com clarão a cada 32 tempos
      if (MK === "club" || disco) { if (DJ.memOn.bd == null) DJ.memOn.bd = B; E = { build: 0, drop: true, since: (((B - DJ.memOn.bd) % 32) + 32) % 32 }; }
      else if (CLUBX) CLUBX.all.forEach((o) => (o.hidden = true));
      // drop: clarão branco, laser em tudo, globo desce; subida: estrobo acelerando
      const flash = E.drop && E.since < 1 ? 1 - E.since : 0, bk = E.build;
      const strobe = bk > 0 ? (Math.floor(B * (bk > 0.75 ? 8 : bk > 0.4 ? 4 : 2)) % 2 === 0 && bk > 0.15) : E.drop && E.since < 4 && (B * 4 % 1) < 0.3;
      clubFx(R, D, t, B, { lasers: E.drop ? 2 : P && P.streak >= 12 ? 1 : 0, pulse: Math.exp(-q * 7), strobe, flash, build: bk, hot: E.drop, led: flash > 0 ? "eq" : bk > 0 ? "build" : E.drop ? (Math.floor(B / 16) % 2 ? "chev" : "eq") : "wave" });
      // estrobo/drop mais suaves (não pode atrapalhar a leitura das notas)
      if (strobe || flash > 0) { const Lc = R.scene.lightCols; for (let i = 0; i < 8; i++) { const k = 0.85 + flash * 0.35; Lc[i * 3] = k; Lc[i * 3 + 1] = k * 0.9; Lc[i * 3 + 2] = k; } for (const o of D.floor) o.tint = o.tint.map((v) => Math.min(1.1, v * 1.25 + 0.15)); }
      if (bk > 0) for (const o of D.floor) if (!strobe) o.tint = o.tint.map((v) => v * (1 - bk * 0.7));
      IN.disco = E.drop || (P && P.streak >= 20) ? { on: 1 } : null;
      const sadOf = (c) => sad && (DJ.sadBig ? (c.ph % 1) < 0.75 : (c.ph % 1) < 0.3);
      // ninguém fica parado: no normal cada um faz um passo de verdade; desanimado, dança devagarinho de cabeça baixa
      const crowdMood = (c) => { if (c.dk == null) { c.dk = [0, 1, 2, 3, 4, 6, 8, 10, 11, 13][Math.floor((c.ph * 7.3) % 10)]; c.amp = 0.7 + (c.ph % 1) * 0.35; } const lam = DJ.song === "uPhWWs49fgY" && P && ((DJ.tt || 0) < 7 || ((DJ.tt || 0) > 55 && (DJ.tt || 0) < 64)); // L'Amour: a galera grita no começo e canta junto na primeira frase
        return lam ? c.hm : sadOf(c) ? "meh" : bk > 0 ? "build" : E.drop ? c.hm : P && P.streak >= 15 ? c.hm : (c.ph % 1) < 0.25 ? c.dm : "groove"; };
      // equipamento: disco girando (scratch no D), prato do CDJ, crossfader indo e vindo no K, faders respirando
      const sc = DJ.fx[0], ex = Math.sin((1 - sc) * Math.PI * 4) * 0.45 * sc;
      DJ.va += dt * 3.46 * (1 - sc * 0.9); DJ.ja += dt * (1.2 + DJ.fx[3] * 14);
      if (D.djVinyl) D.djVinyl.mo = M.mul(M.T(-0.83, 1.41, 15.66), M.RY(DJ.va + ex));
      if (D.djJog) D.djJog.mo = M.mul(M.T(0.78, 1.408, 15.7), M.RY(-DJ.ja));
      DJ.xf += (DJ.xfT - DJ.xf) * Math.min(1, dt * 9);
      if (D.djX) D.djX.mo = M.T(DJ.xf, 1.38, 15.897);
      if (D.djFad) D.djFad.forEach((o, i) => (o.mo = M.T((i ? 1 : -1) * 0.115, 1.38, 15.83 + Math.sin(B * Math.PI / 16 + i * 2) * 0.03)));
      if (!D.djPads) {
        const mk = (sx) => { const m = new Mesh(); for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 2; c2++) { const x = sx * (0.24 + c2 * 0.045), z = 15.67 - 0.12 + r * 0.05; m.box(x - 0.019, 1.392, z - 0.019, x + 0.019, 1.396, z + 0.019, hex(0xffffff), { m: 2 }); } return { g: Rn.upload(m, { outline: false }), mo: M.I(), hidden: true }; };
        D.djPads = [mk(-1), mk(1)];
      }
      D.djPads[0].hidden = DJ.fx[1] < 0.35; D.djPads[1].hidden = DJ.fx[2] < 0.35;
      // Luskinha do lado, curtindo e vibrando junto
      const L = fNpc("lucas");
      if (L) {
        const hype = P && P.streak >= 12, talk = IN.sayQ && IN.sayQ.length;
        L.ov = { x: 2.1, z: 16.75, yaw: Math.PI / 2 + 0.75, pose: talk ? POSE({ hF: [0.32, 1.25, 0.18], hB: [0.28, 1.2, -0.2], hy: 0.5, hp: 0.05 }) : hype ? POSE({ hF: [0.15, 1.75 + Math.exp(-q * 6) * 0.25, 0.22], hB: [0.02, 0.98, -0.26], hp: -0.15, hy: 0.2 }) : DJ.sad > 0 ? POSE({ hF: [0.1, 1.62, 0.12], hB: [0.1, 1.62, -0.12], hp: 0.1, hy: 0.3 }) : POSE({ hp: -0.1 * Math.exp(-q * 5), hy: 0.35, twist: Math.sin(B * Math.PI / 2) * 0.1, dip: 0.02 * Math.exp(-q * 5) }) };
        L.y = 0.4; L.expr = hype ? "happy" : null;
      }
      // pista virada pra cabine, reagindo ao K.F.
      if (P) for (const n of R.npcR) {
        if (n.hide || n.who === "lucas" || (n.y || 0) > 1 || Math.abs(n.x) > 5.6 || n.z < 4.8 || n.z > 14.6) continue;
        const c = n.djc || (n.djc = { rig: n.rig, face: faceOfLook(n.look), ph: Math.random() * 6.28, sp: 0.85 + Math.random() * 0.4, hm: ["rave", "jump", "hands", "pump", "bang"][Math.floor(Math.random() * 5)], dm: ["dance", "clap", "dance", "wave", "pump"][Math.floor(Math.random() * 5)] });
        c.x = n.x; c.z = n.z; c.y = n.y || 0; c.yaw = Math.atan2(-(16 - n.z), 0 - n.x);
        c.mood = crowdMood(c); c.bk = bk;
        crowdPose(c, B, t);
      }
      if (disco) {
        // What Is Love: cada um no seu passo; a galera abre uma roda, o cara de terno branco manda ver no meio, e no fim todo mundo dança junto
        const dur = DJ.dur > 20 ? DJ.dur : 270, ts = (window.__memT != null ? window.__memT : DJ.tt || 0) * (270 / dur);
        const phase = ts < 95 ? 0 : ts < 120 ? 1 : ts < 200 ? 2 : 3, X0 = 0, Z0 = 10.2, RR = 2.7, mvAll = DISCO_MOVES[Math.floor(B / 8) % DISCO_MOVES.length];
        const crowd70 = djCrowd70(R), floorC = crowd70.filter((c) => !c.rail), sol = discoSolo(R);
        if (!DJ.ringA) { const srt = floorC.slice().sort((a, b) => Math.atan2(a.z - Z0, a.x - X0) - Math.atan2(b.z - Z0, b.x - X0)); srt.forEach((c, i) => (c.ra = (i / srt.length) * Math.PI * 2 + 0.3)); DJ.ringA = 1; }
        const ringK = DJ.ringK = Math.max(0, Math.min(1, (DJ.ringK || 0) + (phase === 1 || phase === 2 ? dt : -dt) * 0.6));
        for (const c of crowd70) {
          if (c.rail) { c.bk = 0; c.hot = 1; c.mood = "rail"; crowdPose(c, B, t); continue; }
          const rx = X0 + Math.cos(c.ra) * (RR + (c.ph % 1) * 1.1), rz = Z0 + Math.sin(c.ra) * (RR + (c.ph % 1) * 1.1), px = c.x + (rx - c.x) * ringK, pz = c.z + (rz - c.z) * ringK;
          const yaw = ringK > 0.5 ? Math.atan2(-(Z0 - pz), X0 - px) : c.yaw;
          const pose = phase === 3 ? CHARS.dance(mvAll, B, 1.15) : phase === 2 && ringK > 0.8 ? (Math.floor(B / 4) % 2 ? POSE({ hF: [0.3, 1.25 + Math.exp(-(((B * 2) % 1)) * 6) * 0.1, 0.06], hB: [0.3, 1.25, -0.06], hp: 0.05, dip: 0.03 * Math.abs(Math.sin(B * Math.PI)) }) : CHARS.dance(0, B, 0.6)) : CHARS.dance(c.dk70, B + (c.ph % 1) * 0.1, 1.05);
          c.rig.pose(M.mul(M.T(px, c.y - 0.1, pz), M.RY(yaw)), pose);
          if (!c.e) { c.e = 1; setExpr(c.rig.objs[0], c.face, "happy"); }
        }
        // o dançarino do meio
        const solo = phase === 2 ? DISCO_SOLO[Math.floor(B / 8) % DISCO_SOLO.length] : mvAll;
        sol.rig.objs[0].hidden = phase === 0;
        sol.rig.pose(M.mul(M.T(X0, -0.1, Z0), M.RY(-FW + Math.sin(B * 0.25) * 0.6)), CHARS.dance(solo, B, 1.25));
        if (!sol.e) { sol.e = 1; setExpr(sol.rig.objs[0], "gx1", "happy"); }
        DJ.discoCam = phase === 1 ? { eye: [5.6, 5.0, 6.8], at: [0, 0.8, Z0], fov: 0.95 } : phase === 2 ? (Math.floor(B / 16) % 2 ? { eye: [Math.cos(t * 0.3) * 1.9, 1.3, Z0 + Math.sin(t * 0.3) * 1.9], at: [0, 1.1, Z0], fov: 0.95 } : { eye: [0.3, 1.1, Z0 - 1.8], at: [0, 1.2, Z0], fov: 1.0 }) : null;
        for (const n of R.npcR) if (n.who !== "lucas" && !n.hide && (n.y || 0) < 1) n.rig.objs[0].hidden = true;
        const ck = Math.exp(-q * 4), warm = [[1, 0.45, 0.15], [1, 0.25, 0.6], [1, 0.85, 0.3]];
        for (const o of D.floor) { const c = warm[(o.i + o.j + Math.floor(B)) % 3], on = (o.i + o.j + Math.floor(B)) % 2 === 0; o.tint = on ? c.map((v) => v * (0.8 + ck * 0.8)) : [0.08, 0.05, 0.1]; }
        IN.disco = { on: 1 };
      } else for (const c of djCrowd(R)) {
        // metade da galera atualiza num quadro e metade no outro (fica leve e ninguém para)
        if (((c.ix = c.ix != null ? c.ix : (c.ix = DJC.indexOf(c))) + DJ.fr) & 1) continue;
        c.bk = bk; c.hot = E.drop || (P && P.streak >= 15);
        c.mood = c.rail ? "rail" : crowdMood(c);
        crowdPose(c, B, t);
      }
      if (MK === "club") clubXFrame(R, D, B, t, DJ.song === "LWDQxZE4dBs");
      if (DJ.memOn && memFrame(R, D, dt, t, B, E)) return;
      // câmera nos olhos do K.F.: olha o equipamento, levanta pra pista no começo da frase, quando a pista ferve ou quando ela esfria
      let u = 0.14;
      if (IN.sayQ && IN.sayQ.length && !P) u = -1;
      else if (P) { const bar = Math.floor(B / 4), b4 = ((bar % 4) + 4) % 4; if (b4 === 0 && ((Math.floor(bar / 4) % 2) + 2) % 2 === 0) u = 0.55; if (P.streak >= 12 || E.drop) u = 0.72; }
      else u = 0.4;
      const tu = u < 0 ? 0.3 : u; DJ.u += (tu - DJ.u) * Math.min(1, dt * 1.5);
      const bob = P ? Math.exp(-q * 5) * 0.035 : Math.sin(t * 2) * 0.006, sway = P ? Math.sin((B * Math.PI) / 2) * 0.04 : 0;
      const eye = [DJ_EYE[0] + sway, DJ_EYE[1] - bob, DJ_EYE[2]];
      let at = V.lerp([0, 1.32, 15.5], [0, 1.35, 9.0], DJ.u); at = [at[0] + sway * 0.6, at[1], at[2]];
      if (u < 0) at = [2.1, 1.85, 16.6];
      IN.cutCam = { eye, at, fov: 1.0 };
      IN.x = 0; IN.z = 16.4;
      // outras câmeras (C): aí o K.F. aparece na cabine, tocando e curtindo o som
      const cam = u < 0 ? 0 : DJ.cam || 0;
      rig.objs.forEach((o) => (o.hidden = cam === 0));
      if (cam > 0) {
        const fx = DJ.fx, k2 = Math.exp(-q * 5), sw = Math.sin((B * Math.PI) / 2);
        // tranquilo, no tempo, sem pressa: balança o peso de um pé pro outro, cabeça acompanhando de leve,
        // mão no fone na subida e só um braço pro alto nos primeiros tempos do drop
        const hot = E.drop && E.since < 4, ear = bk > 0.3, sw2 = Math.sin((B * Math.PI) / 2 + 0.6), nod = Math.sin(B * Math.PI * 2 - 0.9) * 0.5 + 0.5;
        const hF = fx[3] > 0.2 ? [0.6, 1.0, 0.02] : fx[2] > 0.2 ? [0.62, 0.98 + fx[2] * 0.03, 0.4] : hot ? [0.2, 1.85, 0.3] : [0.56, 1.0 + nod * 0.012, 0.34];
        const hB = fx[0] > 0.2 ? [0.62, 0.99, -0.55 + Math.sin(t * 40) * 0.03 * fx[0]] : fx[1] > 0.2 ? [0.62, 0.98 + fx[1] * 0.03, -0.42] : ear ? [0.08, 1.6, -0.2] : [0.58, 1.0, -0.38];
        const p = POSE({ lean: 0.12 + nod * 0.03, dip: 0.015 + nod * 0.025, hp: 0.14 + nod * 0.1, twist: sw * 0.07, roll: sw2 * 0.04, hy: sw * 0.1 + (ear ? -0.15 : 0), px: sw2 * 0.025, hF, hB });
        rig.pose(M.mul(M.T(0, 0.3, 16.42), M.RY(Math.PI / 2)), p);
        setExpr(rig.objs[0], faceOfLook(FS.pk), hot || (P && P.streak >= 10) ? "happy" : sad ? null : "smile");
        const s1 = Math.sin(t * 0.25), s2 = Math.sin(t * 0.17);
        if (cam === 1) IN.cutCam = { eye: [0.9 + s1 * 0.6, 2.05 + k2 * 0.02, 11.4], at: [0, 1.85, 16.4], fov: 0.8 }; // da pista, de olho no DJ (com a galera na frente)
        else if (cam === 2) IN.cutCam = { eye: [0.55 + s2 * 0.2, 2.75, 17.25], at: [-0.2, 1.3, 9.5], fov: 0.95 }; // ombro: o DJ de costas e a pista inteira
        else if (cam === 3) IN.cutCam = { eye: [1.35, 1.62, 15.05], at: [-0.15, 1.38, 15.85], fov: 0.8 }; // de lado, baixinho, nas mãos
        else IN.cutCam = { eye: [6.2 + s1 * 0.8, 6.2, 4.4], at: [0, 1.0, 12.5], fov: 1.0 }; // club inteiro de cima
        // quem está colado na câmera some (senão uma cabeça tapa tudo)
        const ce = IN.cutCam.eye, fw = V.norm(V.sub(IN.cutCam.at, ce));
        const near = (x, z) => { const dx = x - ce[0], dz = z - ce[2], f = dx * fw[0] + dz * fw[2]; return f > -0.6 && f < 2.6 && Math.abs(dx * fw[2] - dz * fw[0]) < 0.75 + f * 0.25; };
        if (cam === 1) { for (const c of djCrowd(R)) c.rig.objs[0].hidden = !c.rail && near(c.x, c.z); for (const n of R.npcR) if (!n.hide && n.who !== "lucas" && near(n.x, n.z)) n.rig.objs[0].hidden = true; }
        else for (const c of djCrowd(R)) c.rig.objs[0].hidden = false;
      } else for (const c of djCrowd(R)) c.rig.objs[0].hidden = false;
      if (DJ.memOn && DJ.memOn.kind === "disco" && DJ.discoCam) { IN.cutCam = DJ.discoCam; rig.objs.forEach((o) => (o.hidden = true)); }
    }
    function festaAct(s) {
      if (s.act === "ftalk") { IN.dancing = null; return festaTalk(s.who); }
      if (s.act === "talk" && s.who === "lucas") return FS.pk === "kf" && !IN.battle && !IN.cut ? djTalk() : festaTalk("lucas");
      if (s.act === "snack") { IN.snack = 2.2; IN.cup = null; FS.ate = FS.ate || FS.t; sayIn(FS.pk, ["Hmm, coxinha quentinha.", "Mais uma não faz mal...", "Esse pastelzinho tá bom demais."][IN.li++ % 3], 2.2); return true; }
      if (s.act === "drink") { IN.cup = true; IN.snack = 0; sayIn("kiko", "Refri geladinho saindo! Por conta da casa hoje.", 2.6); return true; }
      return false;
    }
    // ================= chuva de meteoros: a turma toda na pista, de noite, cada grupinho no seu pano =================
    // panos: turma (Lucas, Manu e o rádio com a fita do Vavá), K.F. e Julie (roxo), Gabi e Diogo (verde),
    // Kauane com a Ana Lívia e os primos (preto e rosa) e o do Kauã (azul), que o K.F. ajuda a estender pra ele chamar a Mila
    const UPZ = -Math.PI / 2;
    const MSEAT = {
      turma: { c: [0, 6.2], A: "lucas", B: "manu" }, kj: { c: [-4.0, 11.0], A: "kf", B: "julie" }, kb: { c: [4.0, 10.5], A: "kaua", B: "mila" },
      gd: { c: [-1.4, 13.8], A: "diogo", B: "gabi" }, kn: { c: [4.8, 13.9], A: "kauane", B: "analivia" },
    };
    const MGAP = 0.3;
    const MET_CAST = (() => {
      const C = [];
      for (const k in MSEAT) { const s = MSEAT[k]; C.push({ who: s.A, x: s.c[0] - MGAP, z: s.c[1] }, { who: s.B, x: s.c[0] + MGAP, z: s.c[1] }); }
      C.push({ who: "cabeca", x: 3.75, z: 13.2 }, { who: "breno", x: 5.9, z: 13.25 });
      return C.map((c) => Object.assign({ look: c.who === "manu" ? "manu_chinelo" : c.who, yaw: UPZ, idle: "sitg" }, c));
    })();
    const seatOf = (who) => { for (const k in MSEAT) { const s = MSEAT[k]; if (s.A === who) return { k, side: -1, x: s.c[0] - MGAP, z: s.c[1] }; if (s.B === who) return { k, side: 1, x: s.c[0] + MGAP, z: s.c[1] }; } return null; };
    const MGROUP = { kf: "kj", julie: "kj", kaua: "kb", mila: "kb", gabi: "gd", diogo: "gd", kauane: "kn", analivia: "kn", cabeca: "kn", breno: "kn", lucas: "turma", manu: "turma" };
    Object.assign(WHO, { manu: "Manu", lucas: "Lucas", mila: "Mila", diogo: "Diogo", cabeca: "Cabeça", breno: "Breno", analivia: "Ana Lívia", kaua: "Kauã", gabi: "Gabi", kauane: "Kauane" });
    // sentado no chão: apoiado nas mãos pra trás, pernas esticadas e cabeça pro céu
    const SITG = (t, o) => POSE(Object.assign({ stand: 0, walk: 0, px: -0.1, py: 0.27, lean: -0.2 + Math.sin(t * 0.8) * 0.012, twist: 0, hy: 0, hp: 0.3, hF: [-0.3, 0.13, 0.27, 1], hB: [-0.3, 0.13, -0.27, 1], fxF: 0.78, fxB: 0.66, fzxF: 0.13, fzxB: -0.13, lf: 0, lb: 0, fpF: 0.6, fpB: 0.45 }, o));
    // abraçando os joelhos (Kauã nervoso, Manu)
    const HUGP = (t, o) => POSE(Object.assign({ stand: 0, walk: 0, px: -0.1, py: 0.27, lean: 0.16 + Math.sin(t * 0.9) * 0.012, hy: 0, hp: -0.12, hF: [0.36, 0.5, 0.1], hB: [0.36, 0.5, -0.1], fxF: 0.38, fxB: 0.36, fzxF: 0.11, fzxB: -0.11, lf: 0, lb: 0 }, o));
    // fazendo o pedido: mãos juntinhas na frente do peito
    const WISHP = (t, o) => SITG(t, Object.assign({ lean: 0.02, hp: -0.18, hF: [0.3, 0.72, 0.03], hB: [0.3, 0.72, -0.03] }, o));
    // segurando a câmera digital na frente do rosto, apontada pro céu
    const CAMP = (t, o) => SITG(t, Object.assign({ lean: -0.05, hp: 0.5, hF: [0.26, 0.98, 0.07], hB: [0.26, 0.98, -0.07] }, o));
    const NERV = (t) => POSE({ lean: 0.08, twist: Math.sin(t * 2.3) * 0.08, hy: Math.sin(t * 0.9) * 0.3, hp: 0.12, py: 0.94 + Math.abs(Math.sin(t * 5)) * 0.012, hF: [0.24, 1.6, 0.05], hB: [0.08, 1.0, -0.28] });
    const MLINES = {
      lucas: ["Essa fita o Vavá gravou especialmente pra hoje. Seleção de primeira!", "Aperta N que eu passo a faixa.", "Olha pra cima, não pra mim! Hahaha."],
      manu: ["Trouxe picolé pra todo mundo!", "Já fiz uns três pedidos. Ou quatro.", "Olha, olha! Ali! ...ah, passou."],
      julie: ["Ué, o que você e o Kauã tão aprontando?", "Olha quantas estrelas... na cidade nunca dá pra ver assim.", "Trouxe minha câmera. Vou pegar um meteoro, você vai ver."],
      kf: ["Esse céu tá surreal, né?", "Fica de olho, o pico é daqui a pouco.", "Já tirou foto de algum?"],
      kaua: ["Tá... tá tudo certo. Eu acho.", "O céu tá bonito hoje, né?", "Valeu de novo pela força."],
      mila: ["Eu adoro olhar estrela.", "Que noite linda.", "Tô contando os meteoros... já vi sete!"],
      gabi: ["Que noite massa!", "Dá até vontade de compor uma música.", "Viu aquele? Foi enorme!"],
      diogo: ["Noite boa pra um violão, hein.", "Céu limpinho, sem uma nuvem.", "Faz um pedido, faz um pedido!"],
      kauane: ["Hmpf. Até que tá bonito.", "Se o Cabeça falar alto de novo, eu jogo ele da rampa.", "Já vi uns cinco."],
      analivia: ["Ai, que romântico tudo isso!", "Trouxe repelente, quer?", "Você viu a Kauane? Ela fingindo que não tá curtindo. Hihi."],
      cabeca: ["Firmeza? Noite brabíssima.", "Esse aí foi meu, eu vi primeiro!", "Ó a estrela cadente... não, era avião."],
      breno: ["Fala aí. Pegou uma câmera?", "Meu primo jura que viu um disco voador.", "Noite boa, hein."],
    };
    // ---- céu: meteoros riscando (cabeça brilhante + cauda); a foto vale se tiver um no quadro ----
    const metDir = (a, p) => [Math.cos(a) * Math.cos(p), Math.sin(p), -Math.sin(a) * Math.cos(p)];
    function metSpawn(at) {
      const eye = [IN.x, 1.0, IN.z], R0 = 70;
      let a, p;
      if (at) { a = at.a + (Math.random() - 0.5) * 0.45; p = Math.max(0.3, Math.min(1.3, at.p + 0.05 + (Math.random() - 0.4) * 0.25)); }
      else { a = UPZ + (Math.random() - 0.5) * 2.4; p = 0.45 + Math.random() * 0.6; }
      const s = metDir(a + 0.12, p + 0.14), e = metDir(a - 0.2 - Math.random() * 0.15, p - 0.2 - Math.random() * 0.12), dir = Math.random() < 0.5 ? 1 : -1;
      const sx = dir > 0 ? s : metDir(a - 0.12, p + 0.14), ex = dir > 0 ? e : metDir(a + 0.2 + Math.random() * 0.15, p - 0.2 - Math.random() * 0.12);
      const p0 = V.add(eye, V.mul(sx, R0)), p1 = V.add(eye, V.mul(ex, R0)), life = 0.7 + Math.random() * 0.4;
      FS.mets.push({ p: p0, v: V.mul(V.sub(p1, p0), 1 / life), u: 0, life, big: Math.random() < 0.25 ? 1.5 : 1 });
      if (FS.mets.length > 10) FS.mets.shift();
    }
    function metSky(D, dt) {
      FS.nextMet -= dt;
      const rate = FS.burst > 0 ? 0.3 : FS.view ? 1.1 + Math.random() * 1.2 : FS.ph >= 5 ? 1.6 + Math.random() * 2.2 : 2.6 + Math.random() * 3;
      if (FS.burst > 0) FS.burst -= dt;
      if (FS.nextMet <= 0) { FS.nextMet = rate; metSpawn(FS.view && Math.random() < 0.6 ? FS.view : FS.burstAt && FS.burst > 0 ? FS.burstAt : null); }
      if (FS.view) { FS.view.dry = (FS.view.dry || 0) + dt; if (FS.view.dry > 3.2) { FS.view.dry = 0; metSpawn(FS.view); } }
      for (const m of FS.mets) { m.u += dt / m.life; m.p = V.add(m.p, V.mul(m.v, dt)); }
      FS.mets = FS.mets.filter((m) => m.u < 1);
      D.mets.forEach((o, i) => {
        const m = FS.mets[i];
        o.hidden = !m;
        if (!m) return;
        const env = Math.sin(Math.min(1, m.u) * Math.PI), k = 2.6 * m.big * (0.35 + env * 0.65), sp = Math.hypot(...m.v), d = V.mul(m.v, -1 / sp), L = sp * 0.22 * env + 0.5;
        const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax = V.norm(V.cross(up, d)), ay = V.cross(d, ax);
        o.mo = [ax[0] * k, ax[1] * k, ax[2] * k, 0, ay[0] * k, ay[1] * k, ay[2] * k, 0, -d[0] * L, -d[1] * L, -d[2] * L, 0, m.p[0], m.p[1], m.p[2], 1];
      });
    }
    function metInView() {
      if (!FS.view) return false;
      const eye = [IN.x, 1.0, IN.z], f = metDir(FS.view.a, FS.view.p);
      const m = FS.mets.find((q) => !q.shot && q.u > 0.08 && q.u < 0.95 && V.dot(V.norm(V.sub(q.p, eye)), f) > Math.cos(0.42));
      return m || null;
    }
    // ---- entrada: cada protagonista chega com a noite num ponto diferente ----
    const PREP = { kf: 1, kaua: 1, julie: 1 };
    function metEnter(R) {
      const pk = pkey();
      FS = { met: 1, pk, t: 0, B: 0, bpm: 96, ph: 0, mets: [], nextMet: 1.2, good: 0, shots: 0, cam: 0, keys: {}, close: 0, pex: null };
      for (const n of R.npcR) {
        if (!n.home) n.home = { x: n.x, z: n.z, yaw: n.yaw, idle: n.idle };
        Object.assign(n, n.home); n.ov = null; n.goal = null; n.expr = null; n.keepExpr = 0; n.hide = n.who === pk; n.off = n.hide; n.carry = 0;
        setExpr(n.rig.objs[0], null, null);
      }
      Object.assign(IN, { ov: null, cut: null, cutCam: null, gsit: null, carryB: 0, lock: 0, y: 0, lv: 0, sayQ: null });
      const D = R.dyn;
      D.radio.hidden = false; D.radio.mo = M.mul(M.T(0.0, 0.02, 6.62), M.RY(Math.PI / 2));
      D.mark.hidden = true; D.pile.mo = M.T(2.0, 0, 4.4);
      const prep = !!PREP[pk];
      D.kbl.hidden = prep; D.pile.hidden = !prep;
      FS.ph = 0;
      if (prep) {
        const mila = fNpc("mila"); Object.assign(mila, { hide: true, off: true, away: 1 });
        const helper = pk === "kaua" ? "kf" : "kaua";
        if (pk === "julie") { npcAt("kf", 2.75, 3.75, yawTo(2.75, 3.75, 1.55, 4.0), "talk2"); npcAt("kaua", 1.55, 4.0, yawTo(1.55, 4.0, 2.75, 3.75), "nervous"); }
        else npcAt(helper, 2.8, 3.7, yawTo(2.8, 3.7, 0, 1.2), helper === "kaua" ? "nervous" : null);
      }
      const hint = { kf: "O Kauã tá ali do lado das coisas, com cara de quem quer contar alguma coisa...", kaua: "O K.F. tá ali perto das coisas. Respira... e conta pra ele.", julie: "O K.F. tá cochichando com o Kauã... o que esses dois tão aprontando?", gabi: "O Diogo guardou lugar no pano verde, lá no fundo.", kauane: "A Ana Lívia e os primos tão no pano preto e rosa, perto da rampa.", manu: "O Lucas tá no pano da turma, com o rádio. Vai lá!" }[pk] || "Olha pra cima!";
      IN.sayQ = [{ t: 1.2, who: "", line: hint }, { t: 4.4, who: "", line: "F: câmera (fotografa meteoro) · C: muda a câmera · N: próxima música da fita do Vavá" }];
      ui.festa && ui.festa("on", { i: 0, src: "met" });
    }
    function npcAt(who, x, z, yaw, idle) { const n = fNpc(who); if (n && !n.hide) Object.assign(n, { x, z, yaw, idle: idle || null }); }
    function npcSeat(who) { const n = fNpc(who), s = seatOf(who); if (n && s) Object.assign(n, { x: s.x, z: s.z, yaw: UPZ, idle: "sitg", goal: null, ov: null }); }
    // gente andando até um ponto (Mila chegando, o K.F. levando o pano, quem vai sentar)
    function npcGoals(R, dt) {
      for (const n of R.npcR) {
        if (n.hide || !n.goal) continue;
        const dx = n.goal.x - n.x, dz = n.goal.z - n.z, dd = Math.hypot(dx, dz);
        if (dd < 0.08) { const g = n.goal; n.goal = null; if (g.face) n.yaw = yawTo(n.x, n.z, g.face[0], g.face[1]); if (g.then) g.then(); }
        else { const sp = Math.min(dd, dt * 1.35); n.x += (dx / dd) * sp; n.z += (dz / dd) * sp; n.yaw = Math.atan2(-dz, dx); n.walkPh = (n.walkPh || 0) + dt * 9; }
      }
    }
    // ---- sentar no pano (o par senta junto, lado a lado) ----
    function sitDown(key, then) {
      const s = MSEAT[key], me = FS.pk, side = s.A === me ? -1 : 1;
      IN.gsit = { k: key, side, t: 0, from: [IN.x, IN.z, IN.yaw] };
      IN.lock = 1; IN.ov = null;
      if (then) then();
    }
    function standUp() {
      const G = IN.gsit; if (!G) return;
      IN.gsit = null; IN.lock = 0; IN.ov = null;
      const s = MSEAT[G.k]; IN.x = s.c[0] + G.side * MGAP; IN.z = s.c[1] - 1.0; IN.yaw = UPZ;
      const pw = G.side < 0 ? s.B : s.A, n = fNpc(pw); if (n) { n.ov = null; npcSeat(pw); }
    }
    // pose do casal sentado: com o tempo (e as fotos) quem tá do lado B chega mais perto e deita a cabeça no ombro
    function seatPoses(T, dt) {
      const G = IN.gsit; if (!G || IN.cut) return;
      G.t += dt;
      const s = MSEAT[G.k], couple = G.k !== "turma" && G.k !== "kn";
      const cl = couple ? FS.close : 0, e = cl * cl * (3 - 2 * cl), g = MGAP - e * 0.08;
      const xA = s.c[0] - g, xB = s.c[0] + g, z = s.c[1];
      const pw = G.side < 0 ? s.B : s.A;
      const mine = G.side < 0 ? [xA, z] : [xB, z], theirs = G.side < 0 ? [xB, z] : [xA, z];
      // o lado A (esquerda) é quem recebe a cabeça no ombro; B se inclina
      const poseA = (tt) => SITG(tt, { twist: 0.06 * e, hy: Math.sin(tt * 0.2) * 0.2 * (1 - e) + 0.25 * e, hp: 0.3 - 0.08 * e });
      const poseB = (tt) => SITG(tt, { lean: -0.2 + 0.1 * e, twist: -0.12 * e, roll: 0.16 * e, hy: Math.sin(tt * 0.23 + 1) * 0.2 * (1 - e) - 0.15 * e, hr: 0.3 * e, hp: 0.3 - 0.12 * e, hF: [-0.3 + 0.12 * e, 0.13 + 0.25 * e, 0.27 - 0.1 * e, 1] });
      let myPose = G.side < 0 ? poseA(T) : poseB(T);
      if (FS.view) myPose = CAMP(T);
      else if (FS.wishing > 0) myPose = WISHP(T);
      const k = Math.min(1, G.t / 0.7);
      const px = G.from[0] + (mine[0] - G.from[0]) * k, pz = G.from[1] + (mine[1] - G.from[1]) * k;
      IN.ov = { x: px, z: pz, yaw: k < 1 ? yawTo(G.from[0], G.from[1], mine[0], mine[1]) * (1 - k) + UPZ * k : UPZ, pose: k < 0.6 ? walkP(T * 9) : myPose };
      IN.x = px; IN.z = pz; IN.yaw = UPZ;
      const n = fNpc(pw);
      if (n && !n.goal && !n.hide) {
        let p = G.side < 0 ? poseB(T + 3) : poseA(T + 3);
        if (FS.wishing > 0 && couple) p = WISHP(T + 0.5);
        n.ov = { x: theirs[0], z: theirs[1], yaw: UPZ, pose: p };
      }
    }
    // ---- pontos de interação: gente (falar), o pano do Kauã, o círculo, a cesta de picolé, sentar ----
    function metSpots(R) {
      R.spots = R.spots.filter((s) => s.act === "door");
      const pk = FS.pk;
      if (FS.view && !IN.gsit) { R.spots.push({ id: "gv", x: IN.x, z: IN.z, r: 3, act: "gsit", label: "Enter: bater a foto · setas: mirar · F: sair" }); return; }
      if (IN.gsit) { R.spots.push({ id: "gs", x: IN.x, z: IN.z, r: 3, act: "gsit", label: FS.view ? "Enter: bater a foto · setas: mirar · F: sair" : FS.wish === 1 ? "Fazer um pedido ✨ (Enter) · F: câmera" : FS.ph >= 5 ? "F: câmera · Enter: levantar" : "Enter: levantar" }); return; }
      if (FS.ph === 1 && pk !== "julie") R.spots.push({ id: "pile", x: 2.0, z: 4.4, r: 1.0, act: "pile", label: "Pegar o pano azul do Kauã", face: [2.0, 4.4] });
      if (FS.ph === 2 && IN.carryB) R.spots.push({ id: "mark", x: R.KB[0], z: R.KB[1], r: 1.1, act: "mark", label: "Estender o pano aqui" });
      if (pk === "manu" && FS.ph === 1) R.spots.push({ id: "pops", x: 0.9, z: 6.75, r: 0.9, act: "pops", label: "Pegar os picolés da caixa de isopor", face: [0.9, 6.75] });
      const own = seatOf(pk);
      if (own && FS.ph >= 5 && FS.sitOk) R.spots.push({ id: "sit", x: own.x, z: own.z - 0.2, r: 1.0, act: "sit", label: "Sentar no pano" });
      for (const n of R.npcR) {
        if (n.hide || n.goal) continue;
        R.spots.push({ id: "t_" + n.who, npc: 1, x: n.x, z: n.z, r: 0.9, act: "mtalk", who: n.who, label: "Falar com " + (WHO[n.who] || n.who), face: [n.x, n.z] });
      }
    }
    // ---- conversas e o roteiro de cada um ----
    const Qs = (arr, gap = 2.9) => arr.map(([w, line], k) => ({ t: k ? gap : 0.05, who: w, line }));
    function qThen(fn, t = 2.9) { (IN.sayQ = IN.sayQ || []).push({ t, who: "", line: "", fn }); }
    function hintLater(line, t = 2.4) { (IN.sayQ = IN.sayQ || []).push({ t, who: "", line }); }
    function metTalk(who) {
      const pk = FS.pk;
      if (IN.sayQ && IN.sayQ.some((q) => q.who || q.fn)) return true;
      IN.sayQ = null;
      // K.F. / Kauã: o Kauã conta que vai chamar a Mila
      if (FS.ph === 0 && ((pk === "kf" && who === "kaua") || (pk === "kaua" && who === "kf"))) {
        FS.ph = 0.5;
        IN.sayQ = Qs([["kaua", "Mano... preciso te contar uma coisa."], ["kf", "Fala, Kauã."], ["kaua", "Eu decidi. Vou chamar a Mila pra ver os meteoros comigo."], ["kf", "Aí sim, garoto! Até que enfim!"], ["kaua", "Mas eu tô nervoso pra caramba. Trouxe um pano, mas nem sei onde estender..."], ["kf", "Relaxa que eu te ajudo. Ali perto da rampa, ó: de frente pro céu. Lugar perfeito."]]);
        qThen(() => { FS.ph = 1; ui.inside && ui.inside("say", { who: "", line: "Pega o pano azul do Kauã (do lado das coisas) e leva até o círculo amarelo.", mini: 1 }); fNpc(pk === "kf" ? "kaua" : "kf").idle = pk === "kf" ? "nervous" : null; });
        return true;
      }
      // Julie: o K.F. tá em missão secreta
      if (pk === "julie" && FS.ph === 0 && (who === "kf" || who === "kaua")) {
        FS.ph = 0.5;
        IN.sayQ = Qs([["kf", "Oi, Julie! Já vou aí, tô numa missão secreta."], ["kaua", "Shhh! Fala baixo, mano!"], ["julie", "Missão secreta? Hmm... tô de olho em vocês, hein."], ["kf", "Guarda o nosso lugar no pano roxo? Prometo que já volto."], ["julie", "Tá bom. Mas não demora, garoto tubarão."]]);
        qThen(() => autoPrep());
        return true;
      }
      // K.F.: depois do convite, a Julie
      if (pk === "kf" && who === "julie" && FS.ph === 4) {
        FS.ph = 4.5;
        IN.sayQ = Qs([["julie", "Achei que você não vinha mais, garoto tubarão."], ["kf", "Tava numa missão. O Kauã chamou a Mila!"], ["julie", "Eu vi tudo daqui! Você é um ótimo cupido, sabia?"], ["kf", "Cupido nas horas vagas. Hehe."], ["julie", "Senta aqui. O céu tá começando a pegar fogo."]]);
        qThen(() => sitDown("kj", () => { FS.ph = 5; FS.sitOk = 1; hintLater("F: câmera. Mira no céu e espera um risco passar!", 1.2); }), 2.6);
        return true;
      }
      // Gabi: o Diogo guardou lugar e conta que a banda ficou sem baixista; ela corre contar pro primo
      if (pk === "gabi" && who === "diogo" && FS.ph === 0) {
        FS.ph = 0.5;
        IN.sayQ = Qs([["diogo", "Opa, Gabi! Guardei seu lugar, ó. Pano oficial da Raízes."], ["gabi", "Hahaha, tem até as cores do reggae."], ["diogo", "Pior que a Raízes tá meio sem rumo... o Marquinhos, nosso baixista, se mudou pra Curitiba."], ["gabi", "Sério? Peraí... meu primo toca baixo! O K.F.!"], ["diogo", "O K.F. da pista? Mentira! Chama ele pro ensaio de sábado, na garagem do Betão."], ["gabi", "Deixa comigo. Já volto!"]]);
        qThen(() => { FS.ph = 1; ui.inside && ui.inside("say", { who: "", line: "Conta pro K.F. (ele tá no pano roxo com a Julie)", mini: 1 }); });
        return true;
      }
      if (pk === "gabi" && who === "kf" && FS.ph === 1) {
        FS.ph = 1.5;
        IN.sayQ = Qs([["gabi", "Primo! O Diogo tá sem baixista na banda."], ["kf", "E...?"], ["gabi", "E eu falei que você toca! Ensaio sábado à tarde, na garagem do Betão."], ["kf", "Você falou O QUÊ? Faz tempo que eu não pego no baixo..."], ["julie", "Ah, vai sim! Eu quero ver."], ["kf", "...Tá bom. Mas se eu errar, a culpa é sua, prima."], ["gabi", "Fechou! Hehe."]]);
        qThen(() => { FS.ph = 2; RZH.conv = 1; saveRZH(); ui.inside && ui.inside("say", { who: "", line: "Volta pro pano verde: o Diogo tá esperando", mini: 1 }); });
        return true;
      }
      if (pk === "gabi" && who === "diogo" && FS.ph === 2) {
        FS.ph = 4.5;
        IN.sayQ = Qs([["gabi", "Pronto! O K.F. topou. Sábado ele tá lá."], ["diogo", "Aí sim! A Raízes tá de volta. Senta aí, vai."]]);
        qThen(() => sitDown("gd", () => { FS.ph = 5; FS.sitOk = 1; hintLater("F: câmera. Fotografa um meteoro e faz um pedido!", 1.2); }), 2.6);
        return true;
      }
      // Kauane: aposta com o Cabeça (só amigos!)
      if (pk === "kauane" && (who === "cabeca" || who === "breno" || who === "analivia") && FS.ph === 0) {
        FS.ph = 5; FS.sitOk = 1;
        IN.sayQ = Qs([["cabeca", "E aí, rainha da ladeira. Bora uma aposta?"], ["kauane", "Fala."], ["cabeca", "Quem fotografar três meteoros primeiro ganha. Quem perder paga o açaí."], ["kauane", "Fechou. Pode ir separando o dinheiro."], ["analivia", "Eu sou a juíza! Hihi."]]);
        qThen(() => { FS.bet = { me: 0, him: 0, next: FS.t + 22 + Math.random() * 8 }; ui.inside && ui.inside("say", { who: "", line: "Aposta: 3 meteoros na foto (F: câmera). Senta no pano se quiser.", mini: 1 }); });
        return true;
      }
      // Manu: entrega de picolé
      if (pk === "manu" && who === "lucas" && FS.ph === 0) {
        FS.ph = 0.5;
        IN.sayQ = Qs([["lucas", "Manu! Me ajuda? Trouxe picolé pra galera, mas não posso largar o rádio."], ["manu", "Deixa comigo! Entrega expressa... de chinelo."], ["lucas", "Hahaha. Tá na caixa de isopor, do lado da cesta."]]);
        qThen(() => { FS.ph = 1; });
        return true;
      }
      if (pk === "manu" && FS.ph === 2 && MGROUP[who] && MGROUP[who] !== "turma" && !FS.pops[MGROUP[who]]) {
        const g = MGROUP[who]; FS.pops[g] = 1;
        const L = { kj: [["julie", "Picolé de uva! Meu preferido. Valeu, Manu!"], ["kf", "Opa! Entrega VIP, hein."]], kb: [["kaua", "V-valeu, Manu."], ["mila", "Que fofa! Obrigada."]], gd: [["diogo", "Aí sim! Serviço de primeira."], ["gabi", "Manu, você é um anjo."]], kn: [["kauane", "Limão? Hmm. Serve."], ["analivia", "Ai, obrigadaaa!"], ["cabeca", "Não tem de chocolate?"], ["kauane", "Pega o que tem, Cabeça."]] }[g];
        IN.sayQ = Qs(L, 2.6);
        const left = ["kj", "kb", "gd", "kn"].filter((q) => !FS.pops[q]).length;
        if (!left) qThen(() => { FS.ph = 3; ui.inside && ui.inside("say", { who: "", line: "Entregou tudo! Volta pro pano da turma: o Lucas guardou seu lugar.", mini: 1 }); }, 2.4);
        else hintLater(left > 1 ? "Faltam " + left + " grupinhos" : "Falta só 1 grupinho", 2.2);
        return true;
      }
      if (pk === "manu" && who === "lucas" && FS.ph === 3) {
        FS.ph = 4.5;
        IN.sayQ = Qs([["lucas", "Valeu, Manu! Senta aqui que agora começa o show."], ["manu", "Quero ver um gigante!"]]);
        qThen(() => sitDown("turma", () => { FS.ph = 5; FS.sitOk = 1; hintLater("F: câmera. Pega um meteoro e faz um pedido!", 1.2); }), 2.4);
        return true;
      }
      const L = MLINES[who] || ["Olha o céu!"];
      sayIn(who, L[IN.li++ % L.length], 3.5);
      return true;
    }
    // Julie: o K.F. leva o pano sozinho, o Kauã atrás
    function autoPrep() {
      const kf = fNpc("kf"), ka = fNpc("kaua"), D = IN.R.dyn, KB = IN.R.KB;
      FS.ph = 1;
      kf.idle = null; ka.idle = null;
      walkTo("kf", 2.0, 4.0, [2.0, 4.4], () => {
        kf.carry = 1; D.pile.hidden = false;
        walkTo("kf", KB[0] - 0.9, KB[1] - 0.6, KB, () => { FS.npcSpread = 1.2; });
        walkTo("kaua", 2.8, 10.0, KB);
      });
    }
    function spreadDone() {
      const D = IN.R.dyn;
      D.kbl.hidden = false; D.mark.hidden = true; D.pile.hidden = true; IN.carryB = 0;
      const kf = fNpc("kf"); if (kf) kf.carry = 0;
      FS.ph = 3;
      const pk = FS.pk;
      if (pk !== "kaua") npcAt("kaua", 2.8, 10.0, yawTo(2.8, 10.0, 0, 1), "nervous");
      if (pk !== "kf") { const kf2 = fNpc("kf"); if (kf2) Object.assign(kf2, { x: 1.6, z: 10.6, yaw: yawTo(1.6, 10.6, 2.8, 10.0), idle: null }); }
      IN.sayQ = Qs([["kaua", "Ficou perfeito... valeu, mano."], ["kf", "Agora é com você. Se travar, fala qualquer bobeira. Se ela rir, já era."], ["kaua", "Bobeira eu sei falar. Isso é fácil."], ["kf", "Ó lá... é ela chegando!"]]);
      qThen(() => {
        const mila = fNpc("mila");
        Object.assign(mila, { hide: false, off: false, away: 0, x: 0.2, z: 0.6, idle: null, expr: "smile" });
        walkTo("mila", 2.8, 8.9, [2.8, 10.0], () => cutInvite());
      }, 2.6);
    }
    // ---- cena: o Kauã chama a Mila (e conta a piada) ----
    function cutInvite() {
      const K0 = [2.8, 10.0], M0 = [2.8, 8.9], s = MSEAT.kb, KA = [s.c[0] - MGAP, s.c[1]], MA2 = [s.c[0] + MGAP, s.c[1]], KFp = [1.6, 10.6];
      const two = (u) => ({ eye: [s.c[0] + 0.05, 0.98, s.c[1] + 1.75 - u * 0.12], at: [s.c[0], 0.72, s.c[1]], fov: 0.9 });
      const onM = () => ({ eye: [s.c[0] - 0.25, 0.95, s.c[1] + 1.05], at: [MA2[0], 0.78, s.c[1]], fov: 0.8 });
      const onK = () => ({ eye: [s.c[0] + 0.3, 0.95, s.c[1] + 1.05], at: [KA[0], 0.78, s.c[1]], fov: 0.8 });
      const pk = FS.pk;
      const shots = [
        { dur: 2.6, who: "mila", text: "Oi, Kauã! Cheguei.", cam: () => ({ eye: [K0[0] + 0.7, 1.65, K0[1] + 0.85], at: [M0[0], 1.45, M0[1]] }) },
        { dur: 3.0, who: "kaua", text: "M-Mila! Que bom que você veio.", cam: () => ({ eye: [M0[0] + 0.65, 1.62, M0[1] - 0.8], at: [K0[0], 1.5, K0[1]] }) },
        { dur: 3.6, who: "mila", text: "Você me chamou pra ver estrela cadente... como é que eu ia perder?", cam: () => ({ eye: [K0[0] + 0.7, 1.65, K0[1] + 0.85], at: [M0[0], 1.45, M0[1]] }) },
        { dur: 4.4, who: "kaua", text: "Eu... estendi um pano ali. Quer ver comigo? Quer dizer, com a gente. Quer dizer... comigo.", cam: () => ({ eye: [M0[0] + 0.65, 1.62, M0[1] - 0.8], at: [K0[0], 1.5, K0[1]] }) },
        { dur: 2.6, who: "mila", text: "Hihi. Quero sim.", cam: () => ({ eye: [K0[0] + 0.55, 1.6, K0[1] + 0.7], at: [M0[0], 1.5, M0[1]], fov: 0.8 }) },
        { dur: 3.0, who: "", text: "", cam: (u) => ({ eye: [s.c[0] - 2.4, 1.8 - u * 0.4, s.c[1] - 1.6], at: [s.c[0], 0.6, s.c[1]] }) },
        { dur: 3.6, who: "kaua", text: "Sabe por que a estrela cadente nunca chega atrasada?", cam: two },
        { dur: 1.8, who: "mila", text: "Por quê?", cam: onM },
        { dur: 3.2, who: "kaua", text: "Porque ela chega num piscar de olhos!", cam: onK },
        { dur: 2.0, who: "", text: "...", cam: onM },
        { dur: 3.4, who: "mila", text: "Hahahaha! Que piada horrível!", cam: onM },
        { dur: 2.4, who: "kaua", text: "Mas você riu!", cam: onK },
        { dur: 3.0, who: "mila", text: "Ri. Hihi... você é bobo, Kauã.", cam: two },
        { dur: 2.8, who: "kf", text: "(Esse é o meu garoto.)", cam: () => ({ eye: [KFp[0] - 0.8, 1.65, KFp[1] - 0.9], at: [KFp[0], 1.5, KFp[1]], fov: 0.85 }) },
      ];
      cutStart(shots, () => {
        FS.ph = 4;
        const mila = fNpc("mila"); if (mila) { mila.keepExpr = 1; mila.expr = "smile"; }
        if (pk !== "kaua") { npcSeat("kaua"); const ka = fNpc("kaua"); ka.expr = "happy"; ka.keepExpr = 1; }
        npcSeat("mila");
        if (pk === "kaua") { IN.x = KA[0]; IN.z = KA[1] - 0.6; sitDown("kb", () => { FS.ph = 5; FS.sitOk = 1; FS.close = 0.15; }); hintLater("F: câmera. Pega um meteoro e faz um pedido!", 1.4); }
        if (pk === "kf") { IN.x = KFp[0]; IN.z = KFp[1]; IN.yaw = yawTo(KFp[0], KFp[1], -4, 11); hintLater("A Julie tá te esperando no pano roxo...", 1.0); FS.gabiAt = FS.t + 5; }
        if (pk === "julie") {
          // a Julie já tava no pano: o K.F. chega e senta do lado
          IN.x = MSEAT.kj.c[0] + MGAP; IN.z = MSEAT.kj.c[1] - 0.7; IN.yaw = UPZ;
          sitDown("kj", () => { FS.sitOk = 1; });
          const kf = fNpc("kf"); kf.x = -2.2; kf.z = 9.6; kf.idle = null;
          walkTo("kf", MSEAT.kj.c[0] - MGAP, MSEAT.kj.c[1] - 0.05, null, () => {
            npcSeat("kf");
            IN.sayQ = Qs([["kf", "Missão cumprida. O Kauã tá lá todo bobo."], ["julie", "Eu vi! Que fofo... e você, hein? Virou cupido agora?"], ["kf", "Cupido nas horas vagas. Hehe."]]);
            qThen(() => { FS.ph = 5; hintLater("F: câmera. Mira no céu e espera um risco passar!", 0.6); });
          });
        }
        if (pk !== "kf" && pk !== "julie" && pk !== "kaua") npcSeat("kf");
        if (pk !== "julie") npcSeat("julie");
      });
      IN.cut.act = (T, u, i) => {
        const sit = i >= 5, e5 = i === 5 ? Math.min(1, u * 1.6) : 1;
        let kp, mp, kx = K0[0], kz = K0[1], mx = M0[0], mz = M0[1], ky = yawTo(K0[0], K0[1], M0[0], M0[1]), my = yawTo(M0[0], M0[1], K0[0], K0[1]);
        if (!sit) { kp = i === 3 ? NERV(T) : i === 4 ? POSE({ twist: 0.1, hp: 0.05, hF: [0.3, 1.2, 0.22], hB: [0.02, 0.95, -0.27] }) : NERV(T * 0.6); mp = i === 4 ? GIGGLE(T) : POSE({ lean: 0.03, twist: 0.12, hp: 0.04, hy: 0.1, hF: [0.12, 1.0, 0.28], hB: [0.05, 1.0, -0.26] }); }
        else if (i === 5) {
          kx = K0[0] + (KA[0] - K0[0]) * e5; kz = K0[1] + (KA[1] - K0[1]) * e5; mx = M0[0] + (MA2[0] - M0[0]) * e5; mz = M0[1] + (MA2[1] - M0[1]) * e5;
          if (u < 0.6) { ky = yawTo(K0[0], K0[1], KA[0], KA[1]); my = yawTo(M0[0], M0[1], MA2[0], MA2[1]); kp = walkP(T * 9); mp = walkP(T * 9 + 1); } else { ky = my = UPZ; kp = HUGP(T); mp = SITG(T); }
        } else {
          kx = KA[0]; kz = KA[1]; mx = MA2[0]; mz = MA2[1]; ky = my = UPZ;
          kp = i === 6 || i === 8 ? HUGP(T, { hy: 0.5, lean: 0.1, hF: [0.36, 0.55 + (i === 8 ? Math.abs(Math.sin(T * 6)) * 0.08 : 0), 0.1] }) : i === 11 ? HUGP(T, { hy: 0.45, hp: 0.15, lean: 0.05 }) : HUGP(T, { hy: 0.35 });
          mp = i === 10 ? SITG(T, { lean: -0.1 + Math.abs(Math.sin(T * 9)) * 0.06, hp: 0.1, hy: -0.4, hF: [0.24, 0.66, 0.12] }) : i === 9 ? SITG(T, { hy: -0.5, hp: 0.05 }) : SITG(T, { hy: -0.4, hp: 0.05 });
        }
        place2("kaua", kx, kz, ky, kp, i === 1 || i === 3 || i === 7 ? "nervous" : i >= 8 && i !== 9 ? "happy" : null);
        place2("mila", mx, mz, my, mp, i === 10 || i === 12 ? "happy" : i === 9 ? null : "smile");
        place2("kf", KFp[0], KFp[1], yawTo(KFp[0], KFp[1], (kx + mx) / 2, (kz + mz) / 2), i === 13 ? POSE({ twist: 0.15, hF: [0.25, 1.2 + Math.sin(T * 6) * 0.05, 0.25], hB: [0.02, 0.95, -0.27] }) : STILL(), i === 13 ? "goofy" : null);
      };
    }
    // ---- cena: o primeiro beijo do K.F. e da Julie, sentados no pano: viram um pro outro e as bocas se encontram ----
    // de perfil contra o céu; as cabeças inclinam pra lados opostos e a distância é medida pela boca, não pelo nariz
    const KISS = { g: 0.17, a: 0.75, tw: 0.2, hy: 0.15, leanA: 0.34, leanB: 0.21, hpA: -0.33, hpB: 0.33, hr: 0.16, gz: 0.031 };
    function kissSeat(side, T, e) {
      const K = KISS, A = side < 0, sg = A ? 1 : -1;
      return SITG(T, { lean: -0.2 + ((A ? K.leanA : K.leanB) + 0.2) * e, twist: sg * K.tw * e, hy: sg * K.hy * e, hp: 0.3 + ((A ? K.hpA : K.hpB) - 0.3) * e, hr: K.hr * e,
        fxF: 0.78 - 0.34 * e, fxB: 0.66 - 0.26 * e, fzxF: 0.13 + 0.03 * e, fzxB: -0.13 - 0.03 * e, fpF: 0.6 - 0.5 * e, fpB: 0.45 - 0.4 * e,
        hF: A ? [-0.3 + 0.62 * e, 0.13 + 0.3 * e, 0.27 - 0.04 * e, 1] : [-0.3 + 0.3 * e, 0.13, 0.27, 1],
        hB: A ? [-0.3 + 0.3 * e, 0.13, -0.27, 1] : [-0.3 + 0.62 * e, 0.13 + 0.3 * e, -0.27 + 0.04 * e, 1] });
    }
    function kissPlace(T, e, apart) {
      const s = MSEAT.kj, cx = s.c[0], cz = s.c[1], K = KISS, g = MGAP - (MGAP - K.g) * e + (apart || 0);
      place2("kf", cx - g, cz - K.gz * e, UPZ + K.a * e, kissSeat(-1, T, e * (1 - (apart ? 0.35 : 0))), e > 0.6 ? "happy" : "goofy");
      place2("julie", cx + g, cz + K.gz * e, UPZ - K.a * e, kissSeat(1, T, e * (1 - (apart ? 0.35 : 0))), e > 0.6 ? "happy" : "smile");
    }
    function cutKiss() {
      const s = MSEAT.kj, cx = s.c[0], cz = s.c[1];
      FS.ph = 6.5;
      const front = (u) => ({ eye: [cx, 1.3, cz + 3.0 - u * 0.15], at: [cx, 0.8, cz], fov: 0.8 });
      const C = [cx + 0.054, 0.77, cz + 0.073];
      const prof = (u) => ({ eye: [C[0] - 0.25, C[1] + 0.1, C[2] + 1.55 - u * 0.12], at: C, fov: 0.48 });
      const shots = [
        { dur: 3.0, who: "julie", text: "O que você pediu?", cam: front },
        { dur: 2.8, who: "kf", text: "Se eu contar, não vale.", cam: () => ({ eye: [cx + 0.45, 1.05, cz + 1.6], at: [cx - MGAP, 0.85, cz], fov: 0.8 }) },
        { dur: 3.4, who: "julie", text: "Então deixa que eu adivinho...", cam: () => ({ eye: [cx - 0.45, 1.05, cz + 1.6], at: [cx + MGAP, 0.85, cz], fov: 0.8 }) },
        { dur: 4.8, who: "", text: "", cam: prof },
        { dur: 4.6, who: "", text: "", on: () => { FS.burst = 4.6; FS.burstAt = { a: Math.PI / 2 - 0.15, p: 0.32 }; }, cam: (u) => { const k = u * u * (3 - 2 * u); return { eye: [C[0] - 0.25 - k * 0.3, C[1] + 0.1 + k * 0.45, C[2] + 1.45 + k * 1.9], at: [C[0], C[1] + k * 0.95, C[2] - k * 0.3], fov: 0.48 + k * 0.4 }; } },
        { dur: 3.8, who: "kf", text: "...acho que meu pedido acabou de se realizar.", cam: (u) => ({ eye: [C[0] - 0.3, C[1] + 0.12, C[2] + 1.6 - u * 0.1], at: [C[0], C[1] - 0.02, C[2]], fov: 0.58 }) },
        { dur: 3.0, who: "julie", text: "Bobo. Hihi.", cam: (u) => ({ eye: [C[0] - 0.28, C[1] + 0.12, C[2] + 1.5 - u * 0.1], at: [C[0], C[1] - 0.02, C[2]], fov: 0.58 }) },
      ];
      cutStart(shots, () => {
        FS.ph = 7; FS.close = 1; FS.burstAt = null;
        const me = FS.pk; IN.x = me === "kf" ? cx - MGAP : cx + MGAP; IN.z = cz;
        sitDown("kj"); IN.gsit.t = 1;
        FS.pex = "happy";
        hintLater("✨ Fim da noite ✨ · fica à vontade (F: câmera · Enter: levantar)", 0.8);
      });
      IN.cut.act = (T, u, i) => {
        if (i < 3) {
          place2("kf", cx - MGAP, cz, UPZ, SITG(T, { hy: i === 1 ? 0.5 : 0.3, hp: 0.05 }), i === 1 ? "goofy" : null);
          place2("julie", cx + MGAP, cz, UPZ, SITG(T, { hy: -0.45, hp: 0.05, lean: -0.15 }), "smile");
          return;
        }
        let e = i === 3 ? Math.min(1, Math.max(0, (u - 0.08) / 0.8)) : 1;
        e = e * e * (3 - 2 * e);
        kissPlace(T, e, i >= 5 ? 0.03 : 0);
        if (i >= 5) { const n = fNpc("julie"); if (n) n.expr = i === 6 ? "happy" : "smile"; if (FS.pk === "julie") setExpr(rig.objs[0], look.face, i === 6 ? "happy" : "smile"); }
      };
    }
    // ---- o pedido e o fim de cada versão ----
    function makeWish() {
      FS.wish = 2; FS.wishing = 3.2; FS.pex = "happy";
      const pk = FS.pk;
      ui.inside && ui.inside("say", { who: WHO[pk] || "", line: "(pedido secreto ✨)" });
      if (pk === "kf" || pk === "julie") { qThen(() => { FS.pex = null; cutKiss(); }, 3.4); return; }
      const end = {
        kaua: [["mila", "Fez um pedido?"], ["kaua", "Fiz. Mas se eu contar, não realiza."], ["mila", "Então eu também não conto o meu."], ["mila", "...Mas acho que é parecido com o seu. Hihi."], ["kaua", "S-sério?"]],
        gabi: [["diogo", "Pediu o quê?"], ["gabi", "Segredo. E você?"], ["diogo", "Que a Raízes toque no Aloha um dia. E que você esteja lá na frente."], ["gabi", "Hahaha, bobo. Vou estar."]],
        kauane: [["analivia", "Pediu o quê, Kauane?"], ["kauane", "Segredo. Mas envolve uma ladeira e uma manobra nova."], ["cabeca", "Ih, lá vem."], ["breno", "Hahaha! Essa eu quero ver."]],
        manu: [["lucas", "Pediu o quê, Manu?"], ["manu", "Se eu falar não vale! ...Mas tem luzinha. E rodinha."], ["lucas", "Hahaha! Patins novos?"], ["manu", "Eu não falei nada!"]],
      }[pk] || [];
      qThen(() => {
        FS.pex = pk === "kauane" || pk === "manu" ? null : "happy";
        IN.sayQ = Qs(end);
        qThen(() => {
          FS.ph = 7; if (pk === "kaua" || pk === "gabi") FS.closeT = 1;
          hintLater("✨ Fim da noite ✨ · fica à vontade" + (IN.gsit ? " (F: câmera · Enter: levantar)" : " (F: câmera)"), 0.4);
        });
      }, 3.4);
    }
    // ---- câmera digital apontada pro céu: F liga/desliga, setas miram, Enter/Espaço bate a foto ----
    function metView(on) {
      if (on && !FS.view) { FS.view = { a: IN.gsit ? UPZ : IN.yaw, p: 0.62, dry: 0 }; IN.lock = 1; ui.media && ui.media("met-view", { on: true }); }
      else if (!on && FS.view) { FS.view = null; IN.lock = IN.gsit ? 1 : 0; IN.cutCam = null; ui.media && ui.media("met-view", { on: false }); }
    }
    function metShoot() {
      if (FS.t - (FS.lastShot || -9) < 0.6) return true;
      FS.lastShot = FS.t;
      const hit = metInView(), ok = !!hit;
      if (hit) hit.shot = 1;
      FS.shots++;
      ui.media && ui.media("met-shot", { ok });
      if (!ok) { ui.inside && ui.inside("say", { who: "", line: "Só estrela... espera um risco passar e aperta de novo!", mini: 1 }); return true; }
      FS.good++;
      FS.close = Math.min(1, FS.close + 0.25);
      const pk = FS.pk;
      if (FS.bet) {
        FS.bet.me++;
        ui.inside && ui.inside("say", { who: "", line: "📸 Meteoro! Kauane " + FS.bet.me + " × " + FS.bet.him + " Cabeça", mini: 1 });
        if (FS.bet.me >= 3) betEnd(true);
        return true;
      }
      ui.inside && ui.inside("say", { who: "", line: "📸 Pegou um meteoro! (" + FS.good + ")", mini: 1 });
      if (FS.ph === 5 && !FS.wish && (IN.gsit || pk === "kauane")) {
        FS.wish = 1;
        setTimeout(() => { if (FS && FS.view) metView(false); }, 700);
        hintLater(pk === "kf" ? "A Julie tá olhando pra você... faz um pedido! (Enter)" : pk === "julie" ? "O K.F. tá olhando pra você... faz um pedido! (Enter)" : pk === "kaua" ? "A Mila tá sorrindo pra você... faz um pedido! (Enter)" : "Faz um pedido! (Enter)", 0.9);
      }
      return true;
    }
    function betEnd(win) {
      const B = FS.bet; FS.bet = null; FS.wish = 1;
      metView(false);
      IN.sayQ = Qs(win ? [["analivia", "E a vencedora é... Kauane!"], ["cabeca", "Ah, não! Era minha vez de ganhar alguma coisa!"], ["kauane", "Açaí com granola, hein. Capricha."], ["cabeca", "Tá bom, tá bom. Amigos?"], ["kauane", "Amigos. Agora quieto que eu vou fazer um pedido."]] : [["cabeca", "TRÊS! Ganhei! Finalmente ganhei uma!"], ["kauane", "Sorte de principiante."], ["analivia", "Foi justo, Kauane. Hihi."], ["kauane", "Tá. Eu pago o açaí. Mas agora quieto que eu vou fazer um pedido."]], 2.8);
      const cab = fNpc("cabeca"); if (cab) { cab.expr = "happy"; cab.keepExpr = 1; }
      hintLater("Faz um pedido! (Enter)", 2.6);
    }
    function metAct(s) {
      const pk = FS.pk;
      if (FS.wish === 1 && (IN.gsit || pk === "kauane") && !(IN.sayQ && IN.sayQ.some((q) => q.who || q.fn))) return makeWish(), true;
      if (!s) return false;
      if (s.act === "gsit") { if (FS.wishing > 0 || (IN.sayQ && IN.sayQ.some((q) => q.fn))) return true; standUp(); return true; }
      if (s.act === "mtalk") { if (s.face) IN.yawT = Math.atan2(-(s.face[1] - IN.z), s.face[0] - IN.x); return metTalk(s.who); }
      if (s.act === "pile") { IN.carryB = 1; FS.ph = 2; IN.R.dyn.mark.hidden = false; const h = fNpc(pk === "kf" ? "kaua" : "kf"); if (h) walkTo(h.who, 2.8, 9.6, IN.R.KB, () => (h.idle = pk === "kf" ? "nervous" : null)); ui.inside && ui.inside("say", { who: "", line: "Leva até o círculo amarelo perto da rampa", mini: 1 }); return true; }
      if (s.act === "mark") { FS.spread = 1.3; IN.lock = 1; IN.yaw = yawTo(IN.x, IN.z, IN.R.KB[0], IN.R.KB[1]); return true; }
      if (s.act === "pops") { FS.ph = 2; FS.pops = {}; sayIn("manu", "Uva, limão, morango e chocolate... ops, chocolate já era.", 3); hintLater("Entrega pros 4 grupinhos (fala com alguém de cada pano)", 3.2); return true; }
      if (s.act === "sit") { const own = seatOf(pk); sitDown(own.k); return true; }
      return false;
    }
    // teclas: F câmera, C ângulo
    function metKey(k) {
      if (!FS || !FS.met || IN.cut) return;
      const say1 = (line) => ui.inside && ui.inside("say", { who: "", line, mini: 1 });
      if (k === "photo") { if (FS.wishing > 0 || FS.spread > 0 || IN.carryB) return; metView(!FS.view); return; }
      if (k === "cam") { if (FS.view) return; FS.cam = ((FS.cam || 0) + 1) % 4; say1("Câmera: " + ["atrás", "olhando o céu", "de frente", "de cima"][FS.cam]); }
    }
    function metFrame(R, D, dt, t) {
      if (!FS || !FS.met) return;
      const pkNow = pkey();
      if (pkNow !== FS.pk && !IN.cut) { metView(false); metEnter(R); }
      FS.t += dt; FS.B += (dt * FS.bpm) / 60;
      npcGoals(R, dt);
      metSky(D, dt);
      // apostando com o Cabeça: ele também vai pegando os dele
      if (FS.bet && FS.t > FS.bet.next) {
        FS.bet.him++; FS.bet.next = FS.t + 24 + Math.random() * 14;
        sayIn("cabeca", FS.bet.him >= 3 ? "TRÊS!" : ["Peguei um! Um a zero pra mim... ou sei lá quanto.", "Mais um! Tá ficando difícil pra você, hein!"][FS.bet.him - 1] || "Peguei!", 2.6);
        if (FS.bet.him >= 3) betEnd(false);
      }
      // estendendo o pano: agacha e abre
      if (FS.spread > 0) {
        FS.spread -= dt;
        const k = Math.sin(Math.min(1, 1 - FS.spread / 1.3) * Math.PI);
        IN.ov = { x: IN.x, z: IN.z, yaw: IN.yaw, pose: POSE({ lean: 0.2 + 0.5 * k, hp: 0.3 + 0.3 * k, py: 0.94 - 0.32 * k, stand: k > 0.05 ? 0 : 1, hF: [0.42, 0.9 - 0.55 * k, 0.25], hB: [0.42, 0.9 - 0.55 * k, -0.25], fxF: 0.12 * k }) };
        if (FS.spread <= 0) { IN.ov = null; IN.lock = 0; spreadDone(); }
      }
      if (FS.npcSpread > 0) {
        FS.npcSpread -= dt;
        const kf = fNpc("kf"), k = Math.sin(Math.min(1, 1 - FS.npcSpread / 1.2) * Math.PI);
        if (kf) kf.ov = { x: kf.x, z: kf.z, yaw: kf.yaw, pose: POSE({ lean: 0.2 + 0.5 * k, hp: 0.3 + 0.3 * k, py: 0.94 - 0.32 * k, stand: k > 0.05 ? 0 : 1, hF: [0.42, 0.9 - 0.55 * k, 0.25], hB: [0.42, 0.9 - 0.55 * k, -0.25], fxF: 0.12 * k }) };
        if (FS.npcSpread <= 0) { if (kf) kf.ov = null; spreadDone(); }
      }
      // o pano do Kauã na mão (de quem estiver carregando)
      const holder = IN.carryB ? { r: rig, l: look } : (() => { const n = fNpc("kf"); return n && n.carry ? { r: n.rig, l: ART.LOOKS[n.look] } : null; })();
      if (holder) { const a = handOf(holder.r, holder.l, "F"), b = handOf(holder.r, holder.l, "B"); if (a && b) D.pile.mo = M.T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.16, (a[2] + b[2]) / 2); }
      // K.F.: a prima passa por ele na pista e conta do ensaio da Raízes
      if (FS.pk === "kf" && FS.ph === 4 && FS.gabiAt && FS.t > FS.gabiAt && !IN.cut && !(IN.sayQ && IN.sayQ.length)) {
        FS.gabiAt = 0;
        const ga = fNpc("gabi"), tx = IN.x + 0.7, tz = IN.z - 0.5;
        if (ga) {
          ga.idle = null;
          walkTo("gabi", tx, tz, [IN.x, IN.z], () => {
            IN.sayQ = Qs([["gabi", "Ô primo! Rapidinho: o baixista da banda do Diogo se mudou."], ["kf", "Hm?"], ["gabi", "E eu falei que você toca baixo. Ensaio sábado à tarde, na garagem do Betão!"], ["kf", "Peraí, você falou O QUÊ? Faz tempo que eu não pego no baixo..."], ["gabi", "Relaxa, primo. Vai ser massa! Agora vai lá que a Julie tá te esperando. Hihi."]]);
            qThen(() => { RZH.conv = 1; saveRZH(); const s = seatOf("gabi"); walkTo("gabi", s.x, s.z - 0.05, null, () => npcSeat("gabi")); });
          });
        }
      }
      // pedido de olhos fechados
      if (FS.wishing > 0) { FS.wishing -= dt; if (FS.wishing <= 0) FS.pex = FS.pk === "kf" || FS.pk === "julie" ? FS.pex : null; }
      // chegando mais perto com o tempo (casal sentado)
      if (IN.gsit && FS.ph >= 5 && FS.ph < 6.5) FS.close = Math.min(FS.closeT ? 1 : 0.75, FS.close + dt / 70);
      if (FS.closeT) FS.close = Math.min(1, FS.close + dt / 3);
      for (const n of R.npcR) { if (n.hide) continue; setExpr(n.rig.objs[0], faceOfLook(n.look), n.expr); }
      rig.objs[0].hidden = !!FS.view;
      if (IN.cut) { cutTick(dt); return; }
      if (!IN.gsit && !(FS.spread > 0)) IN.ov = null;
      seatPoses(t, dt);
      if (!IN.gsit && FS.view && !(FS.spread > 0)) IN.ov = { x: IN.x, z: IN.z, yaw: IN.yaw, pose: POSE({ lean: -0.04, hp: -0.4, hF: [0.3, 1.5, 0.07], hB: [0.3, 1.5, -0.07] }) };
      setExpr(rig.objs[0], look.face, FS.pex || null);
      metSpots(R);
      // câmera digital: mira com as setas
      if (FS.view) {
        const V2 = FS.view;
        V2.a += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * dt * 1.1;
        V2.p = Math.max(0.12, Math.min(1.35, V2.p + ((keys.up ? 1 : 0) - (keys.down ? 1 : 0)) * dt * 0.8));
        const eye = [IN.x, 1.0 + (IN.gsit ? 0 : 0.55), IN.z], f = metDir(V2.a, V2.p);
        IN.cutCam = { eye, at: V.add(eye, V.mul(f, 10)), fov: 0.85 };
      }
    }
    // câmera do jogo lá fora: sentado, olha o céu; C troca o ângulo
    function metCam(px, pz, yaw, eye, at) {
      const fx = Math.cos(yaw), fz = -Math.sin(yaw), cm = FS ? FS.cam || 0 : 0;
      if (cm === 1) return { eye: [px - fx * 1.3 + 0.5, 0.55, pz - fz * 1.3], at: [px + fx * 4, 4.2, pz + fz * 4], fov: 1.2 };
      if (cm === 2) return { eye: [px + fx * 2.3, 1.2, pz + fz * 2.3], at: [px, 0.85, pz], fov: 1.0 };
      if (cm === 3) return { eye: [px * 0.6, 8.5, pz - 6.5], at: [px, 0.2, pz + 1.5], fov: 1.0 };
      if (IN.gsit) return { eye: [px - fx * 2.1 + 0.45, 1.3, pz - fz * 2.1], at: [px + fx * 4, 3.0, pz + fz * 4], fov: 1.1 };
      return { eye, at, fov: 1.08 };
    }
    // ================= Raízes: o ensaio na garagem do Betão (à tarde) =================
    // a banda: Diogo (guitarra), Betão (voz e violão), Gabi (vocais), K.F. (baixo) e o Cabeça na bateria.
    // o jogo de ritmo fica na página (pistas de notas no tempo da música); aqui é a banda tocando, as câmeras e as falas
    const RZH_KEY = "plaza-raizes-hist";
    let RZH = { conv: 0, intro: 0 };
    try { Object.assign(RZH, JSON.parse(localStorage.getItem(RZH_KEY) || "{}")); } catch (e) {}
    const saveRZH = () => { try { localStorage.setItem(RZH_KEY, JSON.stringify(RZH)); } catch (e) {} };
    const BANDM = ["diogo", "betao", "gabi", "kf", "cabeca"];
    const GAR_CAST = BANDM.map((who) => ({ look: who, who, x: INSIDE.STAGE[who][0], z: INSIDE.STAGE[who][1], yaw: Math.PI / 2, idle: who === "cabeca" ? "drum" : "band" }));
    Object.assign(WHO, { betao: "Betão" });
    const GLINES = {
      betao: ["Fica à vontade, a garagem é de todo mundo.", "Na Raízes ninguém é estrela. Só o som.", "Quando a gente tocar no Bar do Zé, você vai ver a galera."],
      diogo: ["O segredo do reggae é tocar no contratempo, sacou?", "Essa guitarra é velha, mas tem alma.", "Valeu por topar, de verdade."],
      cabeca: ["Pode falar: eu sou o melhor batera da cidade.", "A Kauane não pode saber que eu toco. Ela ia me zoar pra sempre.", "Um, dois, três, quatro! Hehe, treinando."],
      gabi: ["Primo, você manda bem demais!", "Eu canto, mas quem manda no vocal é o Betão.", "Essa garagem tem cheiro de ensaio, né? Hihi."],
      kf: ["Faz tempo que eu não pegava no baixo...", "O Cabeça na batera, quem diria.", "Bora mais uma!"],
    };
    // instrumentos, montados no espaço do tronco de quem toca (x pra frente, y pra cima, z pro lado do braço)
    // instrumentos (referência: o baixo preto de escudo tartaruga das fotos do K.F., a Strato e o violão de nylon).
    // cada um é montado no próprio eixo (x = frente do tampo, y = rumo do braço, z = de lado) e posto no tronco já inclinado:
    // corpo baixo, na altura do quadril, e o braço subindo na diagonal pro lado esquerdo de quem toca
    const INST = {
      kf: { C: [0.25, -0.15, 0.08], U: [0.06, 0.45, -0.89], L: 0.74, strings: 4 },
      diogo: { C: [0.23, -0.09, 0.07], U: [0.06, 0.5, -0.87], L: 0.56, strings: 6 },
      betao: { C: [0.25, -0.06, 0.07], U: [0.05, 0.36, -0.93], L: 0.56, strings: 6 },
    };
    const instFrame = (I) => { const U = V.norm(I.U), X = [1, 0, 0], Z = V.cross(X, U); return { U, X, Z, m: [X[0], X[1], X[2], 0, U[0], U[1], U[2], 0, Z[0], Z[1], Z[2], 0, I.C[0], I.C[1], I.C[2], 1] }; };
    const instPt = (w, p) => { const I = INST[w], f = instFrame(I); return M.pt(f.m, p); };
    const instG = (() => {
      const chrome = hex(0xd8dce4), dk = hex(0x16141c), rose = hex(0x3a2216), maple = hex(0xd8a868), pearl = hex(0xf4f0e4);
      const neck = (m, L, w, wood, head, strings, slot) => {
        m.box(-0.02, 0.17, -w, 0.022, 0.17 + L, w, hex(wood));
        m.box(0.022, 0.17, -w * 0.95, 0.03, 0.17 + L, w * 0.95, rose);
        for (let i = 1; i < 14; i++) { const y = 0.17 + L * (1 - Math.pow(0.88, i)) * 1.12; if (y > 0.17 + L) break; m.box(0.03, y, -w * 0.95, 0.034, y + 0.004, w * 0.95, hex(0xc8ccd4)); if ([3, 5, 7, 9, 12].includes(i)) m.box(0.031, y + 0.02, -0.006, 0.035, y + 0.032, 0.006, pearl); }
        m.box(-0.012, 0.17 + L, -w * 1.25, 0.016, 0.17 + L + 0.17, w * 1.5, hex(head));
        if (slot) m.box(0.0, 0.17 + L + 0.03, -0.012, 0.02, 0.17 + L + 0.15, 0.012, dk);
        const pegs = strings === 4 ? 4 : 6;
        for (let i = 0; i < pegs; i++) { const y = 0.17 + L + 0.03 + (i % (pegs === 4 ? 4 : 3)) * (pegs === 4 ? 0.038 : 0.045), z = pegs === 4 ? w * 1.5 + 0.015 : (i < 3 ? 1 : -1) * (w * 1.4 + 0.012); m.ball([0.0, y, z], 0.012, chrome, 1, 6, 4); m.tube([0.0, y, z], [0.0, y, z + Math.sign(z) * 0.03], 0.006, 0.006, 4, chrome, 1); }
        for (let i = 0; i < strings; i++) { const z = (i / (strings - 1) - 0.5) * w * 1.5; m.box(0.036, -0.15, z - 0.0015, 0.04, 0.17 + L, z + 0.0015, hex(0xe8e8e8), { m: 1 }); }
      };
      const bass = new Mesh(); bass.tf = instFrame(INST.kf).m;
      bass.ball([0, -0.06, 0.01], 0.2, dk, 0, 14, 8, { sx: 0.2, sz: 1.02 }); bass.ball([0, 0.1, -0.02], 0.15, dk, 0, 14, 8, { sx: 0.2 });
      bass.ball([0, 0.22, 0.09], 0.065, dk, 0, 10, 6, { sx: 0.3, sy: 1.4 }); bass.ball([0, 0.2, -0.1], 0.055, dk, 0, 10, 6, { sx: 0.35, sy: 1.2 });
      bass.ball([0.036, 0.02, 0.05], 0.14, hex(0x8a2a18), 0, 12, 6, { sx: 0.05 }); bass.ball([0.038, 0.06, 0.07], 0.06, hex(0x5a1a10), 0, 8, 4, { sx: 0.05 });
      for (const y of [-0.04, 0.05]) bass.box(0.038, y, -0.05, 0.05, y + 0.03, 0.05, dk);
      bass.box(0.036, -0.17, -0.05, 0.046, -0.12, 0.05, chrome, { m: 1 }); for (const [y, z] of [[-0.14, 0.13], [-0.09, 0.15], [-0.04, 0.16]]) bass.tube([0.04, y, z], [0.06, y, z], 0.014, 0.012, 6, chrome, 1);
      neck(bass, INST.kf.L, 0.026, 0xc89458, 0x16141c, 4);
      bass.tf = null;
      const guit = new Mesh(); guit.tf = instFrame(INST.diogo).m; const blue = hex(0x2f78c8);
      guit.ball([0, -0.05, 0.01], 0.17, blue, 0, 14, 8, { sx: 0.2 }); guit.ball([0, 0.09, 0], 0.13, blue, 0, 14, 8, { sx: 0.2 });
      guit.ball([0, 0.2, 0.08], 0.055, blue, 0, 10, 6, { sx: 0.32, sy: 1.5 }); guit.ball([0, 0.18, -0.09], 0.045, blue, 0, 10, 6, { sx: 0.4, sy: 1.3 });
      guit.ball([0.033, 0.0, 0.04], 0.13, pearl, 0, 12, 6, { sx: 0.05 });
      for (const y of [-0.08, -0.01, 0.06]) guit.box(0.035, y, -0.035, 0.046, y + 0.018, 0.035, pearl);
      guit.box(0.034, -0.15, -0.045, 0.045, -0.11, 0.045, chrome, { m: 1 }); guit.tube([0.04, -0.12, 0.11], [0.06, -0.12, 0.11], 0.012, 0.01, 6, pearl);
      neck(guit, INST.diogo.L, 0.022, 0xe0b070, 0xe0b070, 6);
      guit.tf = null;
      const viol = new Mesh(); viol.tf = instFrame(INST.betao).m; const top = hex(0xe8c080), side = hex(0x7a3a1a);
      viol.ball([0, -0.07, 0], 0.22, side, 0, 16, 8, { sx: 0.3 }); viol.ball([0, 0.13, 0], 0.17, side, 0, 16, 8, { sx: 0.3 });
      viol.ball([0.02, -0.07, 0], 0.212, top, 0, 16, 8, { sx: 0.22 }); viol.ball([0.02, 0.13, 0], 0.162, top, 0, 16, 8, { sx: 0.22 });
      viol.tube([0.066, 0.08, 0], [0.072, 0.08, 0], 0.07, 0.07, 16, hex(0x3a6a3a)); viol.tube([0.068, 0.08, 0], [0.075, 0.08, 0], 0.058, 0.058, 16, dk);
      viol.box(0.06, -0.15, -0.07, 0.075, -0.12, 0.07, hex(0x3a1a0c));
      neck(viol, INST.betao.L, 0.026, 0x7a4a22, 0x7a3a1a, 6, true);
      viol.tf = null;
      // correia por cima do ombro esquerdo (do chifre do instrumento até as costas)
      const strap = (m, w) => { const a = instPt(w, [0, 0.24, -0.1]), b = [0.06, 0.47, -0.17], c2 = [-0.12, 0.44, -0.08], d = [-0.12, -0.05, 0.2]; for (const [p, q] of [[a, b], [b, c2], [c2, d]]) m.tube(p, q, 0.02, 0.02, 4, hex(0x1b1530)); };
      strap(bass, "kf"); strap(guit, "diogo"); strap(viol, "betao");
      const stick = new Mesh(); stick.tube([0, 0, 0], [0, 0, 0.38], 0.011, 0.008, 5, hex(0xe8d0a0)); stick.ball([0, 0, 0.38], 0.012, hex(0xe8d0a0), 0, 5, 3);
      // pandeirola da Gabi: aro de madeira com platinelas
      const pand = new Mesh(); pand.tube([0, 0, -0.02], [0, 0, 0.02], 0.11, 0.11, 14, hex(0xc88a4a), 0, { cap: false }); pand.tube([0, 0, -0.019], [0, 0, 0.019], 0.095, 0.095, 14, hex(0x8a5226), 0, { cap: false });
      pand.tube([0, 0, 0.018], [0, 0, 0.021], 0.11, 0.11, 14, hex(0xf6f2e4));
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.6; pand.tube([Math.cos(a) * 0.105, Math.sin(a) * 0.105, -0.01], [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.01], 0.022, 0.022, 8, hex(0xe8c860), 1); }
      return { kf: Rn.upload(bass), diogo: Rn.upload(guit), betao: Rn.upload(viol), stick: Rn.upload(stick), pand: Rn.upload(pand) };
    })();
    const rigOfW = (who) => (who === FS.pk ? { r: rig, l: look } : (() => { const n = fNpc(who); return n && !n.hide ? { r: n.rig, l: ART.LOOKS[n.look] } : null; })());
    function garEnter(R) {
      const pk = pkey();
      FS = { gar: 1, pk, t: 0, B: 0, per: 0.5, ph: 0, play: null, cam: 0, keys: {}, pex: null, react: 0 };
      for (const n of R.npcR) {
        if (!n.home) n.home = { x: n.x, z: n.z, yaw: n.yaw, idle: n.idle };
        Object.assign(n, n.home); n.ov = null; n.goal = null; n.expr = null; n.keepExpr = 0; n.hide = n.who === pk; n.off = n.hide;
        setExpr(n.rig.objs[0], null, null);
      }
      Object.assign(IN, { ov: null, cut: null, cutCam: null, lock: 0, y: 0, lv: 0, sayQ: null });
      const D = R.dyn;
      if (!D.inst) { D.inst = BANDM.filter((w) => instG[w]).map((w) => ({ who: w, g: instG[w], mo: M.I(), hidden: true })); D.sticks = [0, 1].map(() => ({ g: instG.stick, mo: M.I(), hidden: true })); D.pand = { g: instG.pand, mo: M.I(), hidden: true }; }
      if (!RZH.intro) {
        RZH.intro = 1; saveRZH();
        const L = pk === "kf"
          ? [["betao", "E aí! Você que é o famoso K.F., primo da Gabi?"], ["kf", "Eu mesmo. Prazer, Betão."], ["betao", "Seja bem-vindo à garagem da Raízes! Pode chegar, a casa é sua."], ["diogo", "Valeu por topar, mano. Sem baixo a gente não vive."], ["cabeca", "E aí, K.F.! Eu sou da banda também. Na batera."], ["kf", "Cabeça?! Você toca bateria?"], ["cabeca", "Desde os 12. Só não conta pra sua irmã, senão ela me zoa pro resto da vida."], ["gabi", "Bora, primo! Começa com Céu Azul, que é tranquila."]]
          : [["betao", "Gabi! E aí, trouxe o primo?"], ["gabi", "Trouxe! Betão, esse é o K.F."], ["kf", "Prazer, Betão. Valeu pelo convite."], ["diogo", "Valeu por topar, mano. Sem baixo a gente não vive."], ["cabeca", "E aí, K.F.! Eu sou da banda também. Na batera."], ["kf", "Cabeça?! Você toca bateria?"], ["cabeca", "Desde os 12. Só não conta pra Kauane, senão ela me zoa pro resto da vida."], ["gabi", "Bora, primo! Começa com Céu Azul, que é tranquila."]];
        IN.sayQ = L.map(([w, line], k) => ({ t: k ? 2.9 : 1.0, who: w, line }));
        IN.sayQ.push({ t: 2.6, who: "", line: "", fn: () => ui.band && ui.band("menu", { pk }) });
      } else IN.sayQ = [{ t: 1.0, who: "", line: "Fala com a banda ou vai pro meio da garagem pra tocar ♪" }];
    }
    // a página manda o tempo da música (segundo do vídeo, período da batida e fase) e os acertos
    function bandCmd(ev, d) {
      if (IN && IN.R && IN.R.id === "festa") return djCmd(ev, d || {});
      if (!FS || !FS.gar || !IN) return;
      if (ev === "start") {
        FS.play = { who: d.who, song: d.song, style: d.style || "rock", hits: 0, miss: 0, streak: 0, t0: FS.t };
        sayIn("cabeca", "Um, dois, três, quatro!", 2.2);
        try { crowdBuild(flowTh(FS.play.style)); } catch (e) {}
        FS.per = d.per || 0.5; FS.ph = d.ph || 0; IN.lock = 1; IN.dancing = null;
        for (const n of IN.R.npcR) { n.expr = null; n.keepExpr = 0; }
      } else if (ev === "charts") { FS.charts = d.all || null; FS.ci = {}; FS.lane = {}; }
      else if (ev === "tick") {
        if (d.per) { FS.per = d.per; FS.ph = d.ph; }
        if (d.t != null) { FS.B = (d.t - FS.ph) / FS.per; FS.clockT = d.t; }
      } else if (ev === "hit" && FS.play) { FS.play.hits++; FS.play.streak++; FS.react = 0.5; }
      else if (ev === "miss" && FS.play) { FS.play.miss++; FS.play.streak = 0; FS.react = d && d.big ? -1 : -0.6; FS.missT = FS.t; }
      else if (ev === "end") { FS.charts = null; FS.clockT = null; garEnd(d || {}); }
    }
    function garEnd(d) {
      const P = FS.play; FS.play = null; IN.lock = 0; IN.ov = null; IN.cutCam = null;
      for (const n of IN.R.npcR) n.ov = null;
      const say = (arr) => { IN.sayQ = arr.map(([w, line], k) => ({ t: k ? 2.8 : 0.4, who: w, line })); };
      if (d.quit) { say([["betao", "Tranquilo, depois a gente volta nessa."]]); return; }
      if (d.fail) { say([["cabeca", "Opa, opa, para tudo! Desandou!"], ["betao", "Relaxa, ensaio é pra isso. Bora de novo?"]]); return; }
      const who = d.who || (P && P.who) || "kf";
      if (d.first) {
        say([["betao", "É isso aí! Bem-vindo à Raízes, K.F.!"], ["diogo", "Falei que o primo da Gabi era brabo."], ["cabeca", "Segurou o tempo comigo, hein. Respeito."], ["gabi", "Esse é o meu primo! Hehe."], ["", "Agora dá pra escolher qualquer integrante e qualquer música."]]);
        for (const w of ["betao", "diogo", "cabeca", "gabi"]) { const n = fNpc(w); if (n && !n.hide) { n.expr = "happy"; n.keepExpr = 1; } }
        return;
      }
      const good = (d.stars || 0) >= 4;
      const pool = good
        ? [["betao", "Que som! Assim a gente lota o Bar do Zé."], ["diogo", "Aí sim! Essa ficou redondinha."], ["cabeca", "Pancada! Ninguém segura a Raízes."], ["gabi", "Arrepiei! Hihi."]]
        : [["betao", "Tá ficando bom. Mais uma passada e fica liso."], ["diogo", "Deu pra tirar onda. Bora de novo?"], ["cabeca", "Eu acertei tudo, tá? Só pra constar."]];
      say([pool[Math.floor(Math.random() * pool.length)].filter(Boolean)].filter((x) => x[0] !== who));
    }
    // poses da banda: cada um no seu instrumento, no tempo (B = batida da música)
    // alvos das baquetas no espaço do tronco do Cabeça (sentado): chimbal, caixa, surdo e prato
    const MOVES = { kf: ["bob", "bang", "sway", "lean", "bob", "neck"], diogo: ["sway", "neck", "bang", "lean", "sway", "bob"], betao: ["bob", "sway", "bob", "lean"], gabi: ["sway", "bob", "hip", "sway"], cabeca: ["bang", "bob", "bang", "bang"] };
    // nota mais recente e a próxima de cada músico (o mapa de notas segue a batida da música)
    function noteEv(who, t) {
      const L = FS.charts && FS.charts[who];
      if (!L || !L.length) return null;
      let i = FS.ci[who] || 0;
      if (i > 0 && L[i - 1].t > t + 0.5) i = 0;
      while (i < L.length && L[i].t <= t) i++;
      FS.ci[who] = i;
      const last = i > 0 ? L[i - 1] : null, next = i < L.length ? L[i] : null;
      return { age: last ? t - last.t : 9, lane: last ? last.l : 0, next: next ? next.t - t : 9, nlane: next ? next.l : 0, chord: last ? L.slice(Math.max(0, i - 3), i).filter((n) => Math.abs(n.t - last.t) < 0.02).map((n) => n.l) : [] };
    }
    // voz: Gabi (feminina) e Betão (masculina) abrem a boca em cada sílaba; nota longa fecha o olho e segura
    function voiceOf(who) {
      if (FS.clockT == null) return null;
      const ne = noteEv(who === "betao" ? "betaoV" : "gabi", FS.clockT);
      if (!ne) return null;
      const per = FS.per || 0.5, gap = ne.age + ne.next, inP = ne.age < per * 2.2 || ne.next < per * 0.6;
      const open = ne.age < Math.min(0.24, gap * 0.62), held = ne.next > per * 1.4 && ne.age < per * 1.3;
      // olhar de quem canta: nota aguda arregala (alto), refrão aperta o olho (forte), nota longa fecha o olho (sing),
      // e de vez em quando pisca entre uma frase e outra
      const phr = Math.floor(Math.floor((FS.B || 0) / 4) / 4), cho = ((phr % 4) + 4) % 4 === 2;
      const blink = ((FS.clockT * 0.31 + (who === "betao" ? 0.5 : 0)) % 1) < 0.045;
      let e = null;
      if (inP) {
        if (held && ne.age > 0.14) e = cho && ne.lane >= 2 ? "forte" : "sing";
        else if (open) e = cho && ne.lane >= 1 ? "forte" : "voc";
        else if (blink) e = "happy";
      }
      return { e, inP, amt: open ? 1 - ne.age / 0.24 : held ? 0.6 : 0, held: held && ne.age > 0.14, lane: ne.lane, alto: ne.lane === 3 && (open || held) };
    }
    // cada um reage do seu jeito (nada de todo mundo pulando junto): o K.F. na dele e ligado no batera, o Diogo agitado,
    // o Betão tranquilo, a Gabi no quadril, o Cabeça batendo cabeça. No refrão, Gabi e Betão se olham
    // rosto de quem canta: careta leve logo depois de um erro; cantando, o olhar da voz; fora da vez, curtindo
    // (sorriso de olho fechado no tempo, mais vezes quando a sequência tá boa)
    function singerFace(who, sv, B, ph, on) {
      if (!on) return null;
      if (FS.missT != null && FS.t - FS.missT < 0.55 && (who === "gabi" || who === "betao")) return "careta";
      if (sv && sv.inP) return sv.e;
      const good = FS.play && FS.play.streak > 8;
      return Math.sin(B * (good ? 0.5 : 0.25) + ph) > (good ? 0.2 : 0.55) ? "happy" : null;
    }
    function bandMove(who, B, on, hype) {
      const o = { dip: 0, lean: 0, hp: 0, twist: 0, roll: 0, step: 0, jump: 0, dx: 0, hy: 0 };
      if (!on) return o;
      const bar = Math.floor(B / 4), beat = ((Math.floor(B) % 4) + 4) % 4, q = (((B % 1) + 1) % 1), b8 = ((bar % 8) + 8) % 8, b16 = ((bar % 16) + 16) % 16, phr = Math.floor(bar / 4);
      const s = Math.abs(Math.sin(B * Math.PI)), hit = Math.exp(-q * 6), cho = ((phr % 4) + 4) % 4 === 2;
      if (who === "kf") {
        o.hp = -0.15 * (beat % 2 === 0 ? hit : hit * 0.3); o.dip = 0.03 * hit + (hype ? 0.03 * s : 0);
        if (b8 === 4 || b8 === 5) { const k = Math.sin((((b8 - 4) * 4 + beat + q) / 8) * Math.PI); o.twist = -0.5 * k; o.hy = -0.45 * k; }
      } else if (who === "diogo") {
        const w = (B / 8) * Math.PI; o.dx = 0.24 * Math.sin(w); o.step = 0.08 * Math.sin(B * Math.PI); o.dip = 0.04 * s; o.twist = 0.12 * Math.sin(w);
        if (b8 === 7) { const k = Math.sin(((beat + q) / 4) * Math.PI); o.lean = -0.17 * k; o.hp = 0.26 * k; }
        if (hype && (b16 === 12 || b16 === 13)) { o.dip = 0.3; o.lean = 0.1; o.dx *= 0.3; }
        if (b16 === 15 && beat === 3) o.jump = Math.sin(q * Math.PI) * 0.2;
      } else if (who === "betao") {
        const sw = Math.sin((B / 4) * Math.PI); o.roll = 0.06 * sw; o.twist = 0.08 * sw; o.dip = 0.015 * s;
        if (cho) { o.twist -= 0.22; o.hy = -0.32; }
      } else if (who === "gabi") {
        o.twist = 0.14 * Math.sin(B * Math.PI); o.roll = 0.07 * Math.sin(B * Math.PI); o.dip = 0.025 * s; o.step = 0.05 * Math.sin((B * Math.PI) / 2);
        if (cho) { o.hy = 0.32; o.twist += 0.16; }
      } else if (who === "cabeca") o.hp = -0.1 * hit;
      return o;
    }
    function bandPose(who, B, t, on, hype) {
      const MV = bandMove(who, B, on, hype);
      const ph = B * Math.PI, bob = on ? Math.abs(Math.sin(ph)) * 0.018 : 0, sway = on ? Math.sin(ph / 2) * 0.07 : Math.sin(t * 0.6) * 0.03;
      const e8 = (((B * 2) % 1) + 1) % 1, beat = ((Math.floor(B) % 4) + 4) % 4, bar = Math.floor(B / 4), q = (((B % 1) + 1) % 1);
      if (who === "cabeca") {
        // cada baqueta encosta na pele/prato na hora da nota (a ponta para na superfície, nunca entra) e sobe entre uma e outra
        const lift = (f) => (on ? Math.pow(Math.sin(f * Math.PI), 0.7) * 0.15 : 0.07 + Math.sin(t * 2) * 0.02);
        const phr = Math.floor(bar / 4), cho = on && ((phr % 4) + 4) % 4 === 2;
        const fill = on && beat === 3 && bar % 4 === 3, crash = on && beat === 0 && bar % 4 === 0 && q < 0.5;
        let rk = crash ? "cr" : cho ? "rd" : "hh", lk = fill ? (e8 < 0.5 ? "t1" : "ft") : "sn";
        let rh = lift(e8), lh = beat % 2 || fill ? lift(fill ? e8 : q) : 0.1, kick = on && (beat === 0 || beat === 2) && q < 0.2 ? 0.06 : 0, bang = 0;
        if (fill) rk = e8 < 0.5 ? "t2" : "t1";
        const ne = on && FS.clockT != null ? noteEv("cabeca", FS.clockT) : null;
        if (ne) {
          const h = (age, nx) => 0.15 * Math.min(1, age * 7, Math.max(0, nx) * 7);
          const ch = ne.chord.length ? ne.chord : [ne.lane];
          if (!fill) { rk = ch.includes(3) || ne.nlane === 3 ? "cr" : cho ? "rd" : "hh"; lk = "sn"; }
          rh = fill || ch.includes(2) || ch.includes(3) || ne.nlane >= 2 ? h(ne.age, ne.next) : 0.12;
          lh = fill || ch.includes(1) || ne.nlane === 1 ? h(ne.age, ne.next) : 0.12;
          kick = ch.includes(0) && ne.age < 0.12 ? 0.07 : 0;
          if (ch.includes(3)) bang = Math.exp(-ne.age * 5);
        } else if (crash) bang = 1 - q;
        // gira a baqueta da direita no último tempo da frase (quando a direita tá livre)
        const twirl = on && ((bar % 8) + 8) % 8 === 7 && beat === 2 && !fill ? q : 0;
        const cnt = on && FS.play && FS.t - FS.play.t0 < 2.4 ? 1 : 0;
        const sc = (ART.LOOKS.cabeca && ART.LOOKS.cabeca.scale) || 1, P = INSIDE.KIT.pads;
        const tipOf = (k, l) => { const p = P[k], cymb = !p.d; const rr = cymb ? 0.72 * p.r : 0.3 * p.r, hh = cymb ? -0.008 + ((p.r - rr) / (p.r - 0.045)) * 0.014 : 0; return [p.f - rr - l * 0.5, p.h + hh + 0.014 + l, p.s + (k === "hh" || k === "rd" ? -0.02 : 0)]; };
        let RT = tipOf(rk, rh + twirl * 0.12), LT = tipOf(lk, lh);
        if (cnt) { const c2 = Math.exp(-q * 8) * 0.04; RT = [0.25, 1.78 - c2, 0.1 - c2]; LT = [0.25, 1.78 - c2, -0.1 + c2]; }
        FS.drum = { R: RT, L: LT, twirl, cnt };
        const hand = (T2, sd) => [(T2[0] - 0.25) / sc, (T2[1] + 0.12) / sc, (T2[2] + sd) / sc];
        return SITP(t, { py: 0.8, lean: 0.12 + (on ? Math.abs(Math.sin(ph)) * 0.03 : 0) + bang * 0.1, hp: 0.04 + (on ? -0.06 * Math.abs(Math.sin(ph)) : 0) - bang * 0.3, hy: sway * 0.6, hF: hand(RT, 0.03), hB: hand(LT, -0.03), eF: [-0.2, -1, 0.9], eB: [-0.2, -1, -0.9], fxF: 0.34, fxB: 0.32, lf: kick });
      }
      if (who === "gabi") {
        // cantando: chega no microfone, cabeça sobe na sílaba; nota longa abre a mão livre pro alto.
        // Quando o Betão canta sozinho ela bate palma no 2 e no 4; quando ninguém canta, toca pandeirola
        const v = on ? voiceOf("gabi") : null, vb = on ? voiceOf("betao") : null;
        const sg = v && v.inP ? 1 : 0, a = v ? v.amt : 0, hd = v && v.held ? 1 : 0, cl = on && !sg && vb && vb.inP ? 1 : 0, pd = on && !sg && !cl ? 1 : 0;
        const sm = (k2, x) => (FS[k2] = (FS[k2] || 0) + (x - (FS[k2] || 0)) * 0.12);
        const k = sm("gv", sg), hk = sm("gh", hd), ck = sm("gc", cl), pk2 = sm("gp", pd);
        FS.pand = pk2;
        const clap = beat % 2 === 1 ? Math.min(1, q * 9) * Math.exp(-q * 3) : 0, shake = Math.exp(-(((B * 2) % 1) + 1) % 1 * 5);
        const free = 1 - k;
        let hF = [0.27 - free * 0.06, 1.565 - free * 0.04, 0.03], hB = on ? [0.16 + Math.sin(ph / 2) * 0.06 * (1 - hk) + hk * 0.12, 1.0 + Math.abs(Math.sin(ph)) * 0.08 + hk * 0.42 + k * a * 0.05, -0.3 - hk * 0.18] : [0.02, 0.95, -0.27];
        const mix = (A, Bv, w) => A.map((x, i) => x + (Bv[i] - x) * w);
        const cF = [0.32, 1.28, 0.03 + (1 - clap) * 0.12], cB = [0.32, 1.28, -0.03 - (1 - clap) * 0.12];
        const pB = [0.3, 1.22 + (beat % 2 ? 0.1 : 0) + shake * 0.03, -0.16], pF = [0.3 + (beat % 2 ? 0 : 0.02), 1.16 + (beat % 2 ? 0.14 : 0.02) + (1 - Math.min(1, q * 6)) * 0.0, -0.06];
        hF = mix(mix(hF, cF, ck), pF, pk2); hB = mix(mix(hB, cB, ck), pB, pk2);
        return POSE({ py: 0.94 - bob, dip: MV.dip * (1 - k * 0.6), roll: MV.roll * (1 - k * 0.5), twist: sway * 0.6 + MV.twist * (1 - k * 0.7), hy: sway * 0.4 * (1 - k * 0.6) + MV.hy, hp: (on ? 0.02 : 0.04) + MV.hp * 0.5 * (1 - k) + k * (0.05 + a * 0.05) + hk * 0.06 + (v && v.alto ? 0.08 : 0), lean: 0.04 + MV.lean * 0.5 * (1 - k) + k * 0.06, fxF: MV.step, fxB: -MV.step,
          hF, eF: [-0.3, -1, 0.7], hB });
      }
      // cordas (como nas fotos): instrumento baixo, mão esquerda por trás do braço trocando de casa a cada acorde,
      // a direita nas cordas perto dos captadores com o antebraço apoiado por cima do corpo; o K.F. olha pro braço do baixo
      const I = INST[who], Lk = CHARS.lenOf(ART.LOOKS[who] || look), PY = Lk.thigh + Lk.shin + 0.235;
      const ne = on && FS.clockT != null ? noteEv(who, FS.clockT) : null;
      // casa do braço: cada pista é uma posição; a mão desliza até a próxima nota
      const POS = [0.3, 0.42, 0.55, 0.68];
      FS.lane = FS.lane || {};
      const tgtC = ne ? POS[ne.next < 0.25 ? ne.nlane : ne.lane] : on ? [0.5, 0.36, 0.62, 0.44][((bar % 4) + 4) % 4] : 0.45;
      const cur = FS.lane[who] == null ? tgtC : FS.lane[who];
      const chord = (FS.lane[who] = cur + (tgtC - cur) * 0.2);
      const hit = ne ? Math.exp(-ne.age * 14) : 0, press = hit * 0.01;
      const fret = instPt(who, [0.03 - press, 0.17 + I.L * chord, -0.035]);
      // direita: baixo belisca (puxa a corda pra dentro); guitarra/violão palhetam pra baixo na nota e voltam
      let pluck, py2 = 0;
      if (who === "kf") pluck = ne ? -0.035 * hit : on ? -Math.abs(Math.sin(ph * 2)) * 0.02 : 0;
      else { pluck = 0; py2 = ne ? 0.05 - 0.1 * Math.min(1, ne.age * 9) * (ne.next > 0.12 ? 1 : 0.5) : on ? Math.cos(e8 * Math.PI * 2) * 0.04 : 0; }
      // moinho de vento no fim da frase (Diogo e K.F. com combo alto): o braço direito dá uma volta grande
      let wind = 0;
      if (on && (who === "diogo" || (who === "kf" && hype)) && ((bar % 8) + 8) % 8 === 7 && beat >= 2) wind = Math.sin(((beat - 2 + q) / 2) * Math.PI);
      const pick = instPt(who, [0.1 + wind * 0.25, (who === "betao" ? 0.02 : -0.03) + py2 + wind * 0.45, 0.03 + pluck]);
      let bv = 0, ba = 0;
      if (who === "betao") { const v = on ? voiceOf("betao") : null; FS.bv = (FS.bv || 0) + ((v && v.inP ? 1 : 0) - (FS.bv || 0)) * 0.12; bv = FS.bv; ba = v ? v.amt + (v.held ? 0.5 : 0) : 0; }
      const look2 = who === "kf" ? (on && beat < 2 ? 1 : 0.35) : who === "diogo" ? (on && bar % 2 ? 0.8 : 0.2) : 0;
      // as mãos seguem o instrumento mesmo com o tronco inclinando/rodando (alvo calculado com a mesma pose do tronco)
      const tw = (sway * 0.5 + MV.twist) * (1 - bv * 0.7), le = 0.06 + 0.04 * look2 + MV.lean * (1 - bv * 0.6) + bv * 0.05, ro = MV.roll * (1 - bv * 0.6), dp = bob + MV.dip * (1 - bv * 0.5);
      const Mt = M.mul(M.T(0, PY - dp, 0), M.mul(M.RY(tw), M.mul(M.RZ(-le), M.RX(ro))));
      const hb = M.pt(Mt, fret), hf = M.pt(Mt, pick);
      return POSE({ dip: dp, roll: ro, fxF: MV.step + 0.04, fxB: -MV.step - 0.04, fzF: 0.16, fzB: -0.16, twist: tw, hy: (who === "betao" && on ? -0.1 * (1 - bv) : -0.3 * look2 + sway * 0.5) + MV.hy, hp: (who === "betao" ? 0.02 + bv * (0.06 + ba * 0.05) : -0.08 - 0.32 * look2) + MV.hp * (1 - bv), lean: le,
        hB: hb, eB: [-0.1, -1, -0.45], hF: hf, eF: [-0.65, 0.45, 0.7] });
    }
    function garSpots(R) {
      R.spots = R.spots.filter((s) => s.act === "door" || s.act === "band");
      if (FS.play) { R.spots = []; return; }
      for (const n of R.npcR) { if (n.hide) continue; R.spots.push({ id: "t_" + n.who, npc: 1, x: n.x, z: n.z - 0.45, r: 0.75, act: "gtalk", who: n.who, label: "Falar com " + (WHO[n.who] || n.who), face: [n.x, n.z] }); }
    }
    function garAct(s) {
      if (s.act === "band") { if (IN.sayQ && IN.sayQ.some((q) => q.who || q.fn)) return true; ui.band && ui.band("menu", { pk: FS.pk }); return true; }
      if (s.act === "gtalk") { if (s.face) IN.yawT = Math.atan2(-(s.face[1] - IN.z), s.face[0] - IN.x); const L = GLINES[s.who] || ["♪"]; sayIn(s.who, L[IN.li++ % L.length], 3.2); return true; }
      return false;
    }
    // "flow": quando você tá mandando muito bem, a mente da banda vai pra um show de verdade
    const FLOW_AT = 25;
    // plateia de verdade (personagens da festa reaproveitados): cada um com seu jeito de curtir e seu tempo
    const CROWD = {}, flowTh = (st) => (st === "reggae" ? "praia" : st === "mpb" ? "luau" : "show");
    function crowdBuild(th) {
      if (CROWD[th]) return CROWD[th];
      const R1 = ART.rng(th.length * 31 + 7), keys = Object.keys(ART.LOOKS).filter((k) => /^fx\d+$/.test(k) && k !== "fx27" && ART.LOOKS[k].name !== "Marcão");
      for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(R1() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
      // quem aparece de novo ganha outra camiseta (ninguém fica "gêmeo" na plateia)
      const TOPS = [[0x2f6fd8, 0x1f4fb8], [0xe8262b, 0xb81a20], [0x1b1530, 0x2a2440], [0xffd23f, 0xe8b81f], [0x2fae6a, 0x1f8e4a], [0xf4f4f4, 0xdcdcdc], [0x8c5cff, 0x6a3ee0], [0xff8a1f, 0xe06a10]];
      const used = {};
      const out = [], add = (k, x, y, z, yaw, mood) => {
        const n = (used[k] = (used[k] || 0) + 1), base = ART.LOOKS[k], tp = TOPS[(n * 3 + k.length) % TOPS.length];
        const look = Object.assign({}, base, th === "show" ? { lei: null } : {}, n > 1 ? { top: tp[0], top2: tp[1], print: n % 2 ? base.print : null } : {});
        out.push({ rig: ART.makeRig(Rn, look), face: base.face, x, y, z, yaw, mood, ph: R1() * 6.28, sp: 0.8 + R1() * 0.5, k });
      };
      if (th === "show") {
        const moods = ["pump", "jump", "hands", "pump", "sway", "light", "jump", "pump"];
        for (let i = 0; i < 44; i++) { const row = Math.floor(i / 9), x = -5.2 + (i % 9) * 1.3 + (row % 2) * 0.6 + (R1() - 0.5) * 0.35, z = 1.25 - row * 1.0 + (R1() - 0.5) * 0.3; add(keys[i % keys.length], x, -1.1, z, -Math.PI / 2 + (R1() - 0.5) * 0.4 - x * 0.03, moods[(i * 3 + row) % moods.length]); }
      } else if (th === "praia") {
        const moods = ["sway", "wave", "sway", "clap", "dance", "wave"];
        for (let i = 0; i < 34; i++) { const row = Math.floor(i / 7), x = -5.2 + (i % 7) * 1.7 + (row % 2) * 0.8 + (R1() - 0.5) * 0.5, z = 1.4 - row * 1.3 + (R1() - 0.5) * 0.4; add(keys[i % keys.length], x, -0.7, z, -Math.PI / 2 + (R1() - 0.5) * 0.6 - x * 0.04, moods[(i * 5 + row) % moods.length]); }
      } else {
        // luau: roda sentada na areia em volta da fogueira, virada pra banda
        const moods = ["sitsway", "sitclap", "sitlight", "sitsway", "hug"];
        for (let i = 0; i < 14; i++) { const a = Math.PI * (1.1 + (i / 13) * 0.8), r = 2.3 + (i % 2) * 0.6, x = Math.cos(a) * r * 1.45, z = 0.6 + Math.sin(a) * r * 0.9 - 0.1; add(keys[i % keys.length], x, 0, z, -Math.PI / 2 - Math.atan2(x, 4.5 - z) * 0.8, moods[i % moods.length]); }
        // em pé atrás da roda, curtindo de boa
        for (let i = 0; i < 10; i++) { const x = (i < 5 ? -5.8 + i * 1.0 : 1.6 + (i - 5) * 1.0) + (R1() - 0.5) * 0.3, z = -3.4 - (i % 2) * 0.9 - R1() * 0.4; add(keys[(i + 14) % keys.length], x, 0, z, -Math.PI / 2 + (R1() - 0.5) * 0.5, ["sway", "light", "sway", "clap"][i % 4]); }
      }
      return (CROWD[th] = out);
    }
    function crowdPose(c, B, t) {
      const b = B * c.sp + c.ph, q = (((B % 1) + 1) % 1), hit = Math.exp(-q * 6), s = Math.abs(Math.sin(b * Math.PI));
      let p, hop = 0;
      if (c.mood === "pump") { const up = 1.62 + hit * 0.38; p = POSE({ hF: [0.18, up, 0.2], hB: [0.02, 0.98, -0.26], hp: -0.18, lean: -0.05, hy: Math.sin(b * 0.5) * 0.25 }); hop = hit * 0.05; }
      else if (c.mood === "jump") { hop = Math.max(0, Math.sin(b * Math.PI)) * 0.16; p = POSE({ hF: [0.05, 1.3 + hop * 2, 0.32], hB: [0.05, 1.3 + hop * 2, -0.32], hp: -0.1 }); }
      else if (c.mood === "hands") { const w = Math.sin(b * Math.PI * 0.5) * 0.2; p = POSE({ hF: [0.08, 1.95, 0.3 + w], hB: [0.08, 1.95, -0.3 + w], hp: -0.25, roll: w * 0.4 }); }
      else if (c.mood === "light") { const w = Math.sin(b * Math.PI * 0.25) * 0.25; p = POSE({ hF: [0.15, 1.9, 0.18 + w], hB: [0.02, 0.98, -0.26], hp: -0.2, roll: w * 0.3, twist: w * 0.3 }); }
      else if (c.mood === "wave") { const w = Math.sin(b * Math.PI * 0.5) * 0.3; p = POSE({ hF: [0.1, 1.85, 0.22 + w], hB: [0.02, 0.98, -0.26], twist: w * 0.4, roll: w * 0.2, dip: 0.03 * s }); }
      else if (c.mood === "clap") { const cl = (Math.floor(B) % 2) ? Math.exp(-q * 5) : 0; p = POSE({ hF: [0.32, 1.32, 0.03 + (1 - cl) * 0.12], hB: [0.32, 1.32, -0.03 - (1 - cl) * 0.12], dip: 0.025 * s, hy: Math.sin(b * 0.5) * 0.2 }); }
      else if (c.mood === "dance") { const w = Math.sin(b * Math.PI); p = POSE({ twist: w * 0.3, roll: w * 0.12, dip: 0.05 * s, hF: [0.2, 1.15 + s * 0.2, 0.3], hB: [0.2, 1.15 + (1 - s) * 0.2, -0.3], fxF: w * 0.08, fxB: -w * 0.08 }); }
      else if (c.mood === "sway") { const w = Math.sin(b * Math.PI * 0.5); p = POSE({ twist: w * 0.15, roll: w * 0.08, dip: 0.02 * s, hy: w * 0.2 }); }
      else if (c.mood === "sitclap") { const cl = (Math.floor(B) % 2) ? Math.exp(-q * 5) : 0; p = SITG(t, { lean: 0.05, hp: 0.05, hF: [0.3, 0.72, 0.03 + (1 - cl) * 0.1], hB: [0.3, 0.72, -0.03 - (1 - cl) * 0.1] }); }
      else if (c.mood === "sitlight") { const w = Math.sin(b * Math.PI * 0.25) * 0.2; p = SITG(t, { lean: -0.05, hp: -0.15, roll: w * 0.3, hF: [0.12, 1.32, 0.2 + w], hB: [-0.3, 0.13, -0.27, 1] }); }
      else if (c.mood === "groove") { p = CHARS.dance(c.dk, B + (c.ph % 1) * 0.06, c.amp || 0.85); }
      else if (c.mood === "meh") { const d0 = CHARS.dance(0, B, 0.45); p = Object.assign({}, d0, { hp: (d0.hp || 0) + 0.18, hy: Math.sin(b * 0.4) * 0.35, hF: [0.12, 0.98, 0.25], hB: [0.12, 0.98, -0.25] }); }
      else if (c.mood === "rave") { const j = Math.max(0, Math.sin((B + c.ph * 0.03) * Math.PI)); hop = j * (0.2 + (c.sp - 0.8) * 0.2); p = POSE({ hF: [0.05, 1.92 + j * 0.12, 0.27], hB: [0.05, 1.92 + j * 0.12, -0.27], hp: -0.22 - j * 0.08, lean: -0.04, lf: j * 0.12, lb: j * 0.12, fxF: -j * 0.12, fxB: -j * 0.12 }); }
      else if (c.mood === "bang") { const k2 = Math.exp(-q * 5); p = POSE({ hp: -0.12 + k2 * 0.42, lean: 0.06 + k2 * 0.1, dip: k2 * 0.07, hF: [0.2, 1.55 + k2 * 0.4, 0.2], hB: [0.15, 1.1, -0.28], twist: Math.sin(b * 0.5) * 0.15 }); hop = k2 * 0.04; }
      else if (c.mood === "build") { const u = c.bk || 0, sh = Math.sin(t * 34 + c.ph) * 0.03 * u; p = POSE({ dip: 0.05 + 0.3 * u, lean: 0.12 + 0.22 * u, hp: 0.15 - u * 0.35, hF: [0.3, 1.05 - 0.3 * u + sh + (u > 0.85 ? 0.8 : 0), 0.22], hB: [0.3, 1.05 - 0.3 * u - sh + (u > 0.85 ? 0.8 : 0), -0.22] }); }
      else if (c.mood === "rail") { const w = Math.sin(b * Math.PI * 0.5), k2 = Math.exp(-q * 5); p = POSE({ lean: 0.12 + k2 * 0.04, dip: 0.03 * s + k2 * 0.04, hp: -0.1 + k2 * 0.15, twist: w * 0.15, hy: w * 0.2, hF: c.hot ? [0.15, 1.9 + k2 * 0.15, 0.25] : [0.42, 1.0, 0.25], hB: c.hot ? [0.15, 1.9 + k2 * 0.15, -0.25] : [0.42, 1.0, -0.25] }); hop = c.hot ? k2 * 0.05 : 0; }
      else if (c.mood === "sad") { const w = Math.sin(b * Math.PI * 0.5); p = POSE({ hp: 0.22, lean: 0.05, roll: w * 0.05, twist: w * 0.08, dip: 0.015 * s, hF: [0.1, 0.96, 0.24], hB: [0.1, 0.96, -0.24], hy: Math.sin(b * 0.4) * 0.35 }); }
      else if (c.mood === "hug") p = HUGP(t, { roll: Math.sin(b * Math.PI * 0.5) * 0.08, hy: Math.sin(b * 0.3) * 0.2 });
      else { const w = Math.sin(b * Math.PI * 0.5); p = SITG(t, { roll: w * 0.1, twist: w * 0.08, hp: 0.15 }); }
      c.rig.pose(M.mul(M.T(c.x, c.y - 0.1 + hop, c.z), M.RY(c.yaw)), p);
      const e = c.mood === "sad" ? null : c.mood === "hug" || c.mood === "sitsway" ? (Math.sin(b * 0.4) > 0.6 ? "happy" : null) : Math.sin(b * 0.6) > 0.1 ? "happy" : null;
      if (e !== c.e) { c.e = e; setExpr(c.rig.objs[0], c.face, e); }
    }
    function flowSet(R, D, on) {
      if (!!FS.flow === on) return;
      if (on) {
        const th = flowTh(FS.play.style), F = R.flow[th];
        FS.garScene = FS.garScene || Object.assign({}, R.scene);
        Object.assign(R.scene, F.scene); R.scene.lights = new Float32Array(F.lights.flat());
        const ex = [F.beams, F.lamps, F.cans, F.smoke, F.fire, F.bulbs].filter(Boolean), CR = crowdBuild(th);
        FS.flow = { th, F, t0: FS.t, CR, objs: F.base.concat(ex, CR.map((c) => c.rig.objs[0])) };
      } else {
        if (FS.garScene) { const keep = R.scene.lightCols; Object.assign(R.scene, FS.garScene); R.scene.lightCols = keep; R.scene.lights = new Float32Array(R.lights.flat()); }
        FS.flow = null;
      }
      for (const k of ["bulbs", "fanB", "fanH", "fanR", "car"]) if (D[k]) D[k].hidden = on;
      if (D.poster) D.poster.hidden = on || !D.poster.tex;
      if (D.dog) { D.dog.hidden = D.tail.hidden = on && FS.flow && FS.flow.th !== "luau"; }
      ui.band && ui.band("flow", { on: on ? 1 : 0, th: on ? FS.flow.th : null });
    }
    function flowFrame(R, D, B, t) {
      const F = FS.flow.F, th = FS.flow.th, bar = Math.floor(B / 4), q = (((B % 1) + 1) % 1);
      for (const c of FS.flow.CR) crowdPose(c, B, t);
      const Lc = R.scene.lightCols || (R.scene.lightCols = new Float32Array(72)), pulse = 0.6 + Math.exp(-q * 5) * 0.9;
      if (th === "show") {
        const C = F.cols[((bar % 4) + 4) % 4], C2 = F.cols[(((bar + 2) % 4) + 4) % 4];
        F.beams.tint = C.map((x) => x * (0.7 + pulse * 0.5)); F.lamps.tint = C.map((x) => 0.6 + x * pulse);
        for (let i = 0; i < 24; i++) { const k = i < 6 ? pulse * 1.2 : 0, cc = i % 2 ? C : C2; Lc[i * 3] = cc[0] * k; Lc[i * 3 + 1] = cc[1] * k; Lc[i * 3 + 2] = cc[2] * k; }
      } else if (th === "luau") {
        const fl = 0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.07;
        F.fire.tint = [fl, fl, fl]; F.fire.mo = M.mul(M.T(0, 0, 0.6), M.mul(M.S ? M.S(1, fl, 1) : M.I(), M.T(0, 0, -0.6)));
        F.bulbs.tint = [0.9, 0.9, 0.9];
        for (let i = 0; i < 24; i++) { const k = i === 0 ? 1.6 * fl : i < 6 ? 0.8 * (0.9 + Math.sin(t * 9 + i) * 0.1) : 0; Lc[i * 3] = k; Lc[i * 3 + 1] = 0.55 * k; Lc[i * 3 + 2] = 0.22 * k; }
      } else {
        for (let i = 0; i < 24; i++) { const k = i < 4 ? 0.8 + (i === 0 ? pulse * 0.3 : 0) : 0; Lc[i * 3] = k; Lc[i * 3 + 1] = 0.78 * k; Lc[i * 3 + 2] = 0.5 * k; }
      }
    }
    function garFrame(R, D, dt, t) {
      if (!FS || !FS.gar) return;
      const pkNow = pkey();
      if (pkNow !== FS.pk && !FS.play) { if (!/^(kf|gabi)$/.test(pkNow)) { ui.inside && ui.inside("leave"); return; } garEnter(R); }
      FS.t += dt;
      if (!FS.play) FS.B += dt * 1.6;
      FS.react *= Math.pow(0.2, dt);
      const on = !!FS.play, B = FS.B;
      // a banda no palco (quem você joga também sobe quando a música começa)
      for (const n of R.npcR) {
        if (n.hide) continue;
        const st = INSIDE.STAGE[n.who];
        const mv = bandMove(n.who, B, on);
        n.ov = { x: st[0] + mv.dx, z: st[1], yaw: Math.PI / 2, pose: bandPose(n.who, B, t + n.ph, on) };
        n.y = mv.jump + (n.who === "cabeca" ? INSIDE.KIT.Y : 0);
        const sv = on && (n.who === "gabi" || n.who === "betao") ? voiceOf(n.who) : null;
        if (!n.keepExpr) n.expr = singerFace(n.who, sv, B, n.ph, on);
        setExpr(n.rig.objs[0], faceOfLook(n.look), n.expr);
      }
      if (on) {
        const st = INSIDE.STAGE[FS.pk];
        const hype = FS.play.streak >= 12;
        const mv = bandMove(FS.pk, B, true, hype);
        IN.ov = { x: st[0] + mv.dx, z: st[1], yaw: Math.PI / 2, pose: bandPose(FS.pk, B, t, true, hype) };
        IN.y = mv.jump;
        FS.pex = FS.react > 0.2 ? "happy" : FS.react < -0.2 ? null : FS.play.streak > 8 ? "happy" : null;
        const pv = FS.pk === "gabi" || FS.pk === "betao" ? voiceOf(FS.pk) : null;
        if (pv) FS.pex = singerFace(FS.pk, pv, B, 0, true);
      } else { IN.ov = null; FS.pex = null; IN.y = 0; }
      setExpr(rig.objs[0], look.face, FS.pex);
      // instrumentos presos no tronco; baquetas nas mãos do Cabeça
      FS.lay = [];
      for (const o of D.inst) {
        const w = o.who, rr = rigOfW(w);
        const show = rr && rr.r.F && (w !== FS.pk || on);
        o.hidden = !show;
        if (show) o.mo = rr.r.F[CHARS.BONE.torso];
        // camadas: perna/corpo embaixo, instrumento por cima, antebraço e mão por cima de tudo (ajustado antes de desenhar)
        if (rr && rr.r.objs) { rr.r.objs[0].ly = null; if (show) FS.lay.push({ body: rr.r.objs[0], inst: o, T: o.mo }); }
      }
      const cab = rigOfW("cabeca");
      D.sticks.forEach((o, i) => {
        o.hidden = !(cab && cab.r.F); if (o.hidden) return;
        // a ponta da baqueta fica exatamente no ponto da batida (em cima da pele); a mão segura perto da outra ponta
        const K = INSIDE.KIT, dr = FS.drum || { R: [0.3, 1.0, 0.5], L: [0.3, 0.8, -0.2], twirl: 0 }, T2 = i ? dr.L : dr.R;
        const tip = [K.X + T2[2], K.Y + T2[1], K.Z - T2[0]], h = handOf(cab.r, cab.l, i ? "B" : "F");
        let d = V.norm(V.sub(tip, h));
        if (!i && dr.twirl) { const a = dr.twirl * Math.PI * 2, up = [0, 1, 0]; d = V.norm(V.add(V.mul(d, Math.cos(a)), V.mul(up, Math.sin(a)))); }
        const o0 = !i && dr.twirl ? V.sub(h, V.mul(d, 0.1)) : V.sub(tip, V.mul(d, 0.392));
        const up = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], ax = V.norm(V.cross(up, d)), ay = V.cross(d, ax);
        o.mo = [ax[0], ax[1], ax[2], 0, ay[0], ay[1], ay[2], 0, d[0], d[1], d[2], 0, o0[0], o0[1], o0[2], 1];
        o.ly = [0.02, 0];
      });
      { // pandeirola na mão esquerda da Gabi (só nas partes sem voz)
        const gr = rigOfW("gabi"), show = gr && gr.r.F && FS.play && (FS.pand || 0) > 0.5;
        D.pand.hidden = !show;
        if (show) { const h = handOf(gr.r, gr.l, "B"), T0 = gr.r.F[CHARS.BONE.torso]; D.pand.mo = M.mul(M.T(h[0], h[1], h[2]), M.mul([T0[0], T0[1], T0[2], 0, T0[4], T0[5], T0[6], 0, T0[8], T0[9], T0[10], 0, 0, 0, 0, 1], M.mul(M.RZ(1.2), M.T(0, -0.09, 0)))); }
      }
      // garagem viva: ventilador que vira, o Reggae abanando o rabo (mais rápido com a música), lâmpadas no ritmo
      const fa = Math.sin(t * 0.5) * 0.9 - Math.PI / 2 - 0.3;
      D.fanH.mo = M.mul(M.T(2.95, 1.05, 4.35), M.RY(fa)); D.fanR.mo = M.mul(M.T(2.95, 1.05, 4.35), M.mul(M.RY(fa), M.RZ(t * 18)));
      const dogM = M.mul(M.T(-2.3, 0, 2.2), M.RY(-0.4));
      D.tail.mo = M.mul(dogM, M.mul(M.T(-0.3, 0.18, 0), M.RY(Math.sin(t * (on ? 14 : 5)) * 0.6)));
      D.dog.mo = M.mul(dogM, M.T(0, on ? Math.abs(Math.sin(B * Math.PI)) * 0.01 : Math.sin(t * 1.5) * 0.004, 0));
      const pulse = on ? 0.75 + Math.exp(-((((B % 1) + 1) % 1)) * 5) * 0.9 : 0.85 + Math.sin(t * 3) * 0.08;
      D.bulbs.tint = [pulse, pulse, pulse];
      if (on && !FS.flow && FS.play.streak >= FLOW_AT) flowSet(R, D, true);
      else if (FS.flow && (!on || FS.play.streak === 0)) flowSet(R, D, false);
      if (FS.flow) flowFrame(R, D, B, t);
      else {
        const Lc = R.scene.lightCols || (R.scene.lightCols = new Float32Array(72));
        for (let i = 0; i < 24; i++) { const k = i < 5 ? (i === 0 ? pulse * 0.6 + 0.3 : 0.75) : 0; Lc[i * 3] = 1 * k; Lc[i * 3 + 1] = 0.74 * k; Lc[i * 3 + 2] = 0.45 * k; }
      }
      garSpots(R);
      // câmeras do ensaio: geral, quem você escolheu, o batera, de lado — troca a cada 4 compassos
      if (on) {
        const k = Math.floor(Math.max(0, B) / 16) % 5, who = FS.play.who, sp = INSIDE.STAGE[who] || [0, 4.3], sw = Math.sin(t * 0.3) * 0.15;
        const cams = [
          { eye: [0.6 + sw, 1.75, 0.95], at: [-0.35, 1.2, 4.6], fov: 1.0 },
          { eye: [sp[0] + 0.35, 1.5, sp[1] - 1.55], at: [sp[0] - 0.15, 1.3, sp[1]], fov: 0.8 },
          { eye: [-3.0, 1.55, 3.0], at: [0.2, 1.15, 4.9], fov: 0.95 },
          { eye: [0.5, 1.35, 4.8], at: [0, 1.0, 6.3], fov: 0.85 },
          { eye: [sp[0] - 0.4, 1.6, sp[1] - 1.7], at: [sp[0] + 0.1, 1.35, sp[1]], fov: 0.75 },
        ];
        if (FS.flow) {
          const k2 = Math.floor(Math.max(0, B) / 8) % 5;
          const fc = [
            FS.flow.th === "luau" ? { eye: [0.5 + sw, 1.75, -1.4], at: [0, 1.0, 4.6], fov: 0.95 } : FS.flow.th === "praia" ? { eye: [0.4 + sw, 1.3, -4.4], at: [0, 1.2, 4.6], fov: 0.95 } : { eye: [0.4 + sw, 0.95, -4.4], at: [0, 1.25, 4.6], fov: 0.95 },
            { eye: [1.3, 2.5, 7.7], at: [-0.3, 0.3, -2.5], fov: 1.1 },
            { eye: [-5.4, 2.3, 0.8], at: [0.3, 0.8, 4.4], fov: 1.0 },
            { eye: [sp[0] + 0.35, 1.5, sp[1] - 1.55], at: [sp[0] - 0.15, 1.3, sp[1]], fov: 0.8 },
            { eye: [Math.sin(t * 0.2) * 2, 5.2, -7.8], at: [0, 0.8, 4.2], fov: 0.9 },
          ];
          IN.cutCam = fc[k2];
        } else IN.cutCam = cams[k];
      } else if (!IN.cut) IN.cutCam = null;
    }
    function inFrame(dt, t) {
      const R = IN.R;
      IN.t += dt;
      const walk = S.running && !IN.hold && !IN.sit && IN.change == null && !IN.lounge && !IN.cut && !IN.battle && !IN.pair && !IN.lock;
      if (IN.dancing && (keys.up || keys.down) && !IN.battle) IN.dancing = null;
      IN.spinY = IN.dancing && IN.dancing.k === 23 ? (IN.spinY || 0) + dt * 7 : IN.dancing && IN.dancing.k === 24 ? (IN.spinY || 0) + dt * 2.2 : 0;
      let mv = 0;
      if (walk) {
        const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
        if (turn) IN.yawT = null;
        IN.yaw += turn * dt * 2.7;
        mv = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      }
      if (IN.yawT != null) {
        let d = IN.yawT - IN.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        IN.yaw += d * Math.min(1, dt * 8);
        if (Math.abs(d) < 0.01) IN.yawT = null;
      }
      const want = mv > 0 ? 1.9 : mv < 0 ? -1.0 : 0;
      IN.v += (want - IN.v) * Math.min(1, dt * 10);
      const fx = Math.cos(IN.yaw), fz = -Math.sin(IN.yaw);
      if (Math.abs(IN.v) > 0.01 && !IN.sit) {
        const nx = IN.x + fx * IN.v * dt, nz = IN.z + fz * IN.v * dt;
        if (!blockedIn(nx, IN.z)) IN.x = nx;
        if (!blockedIn(IN.x, nz)) IN.z = nz;
      }
      IN.ph += Math.abs(IN.v) * dt * 5.4;
      // ponto de interação mais perto
      if (!IN.hold && !IN.sit) {
        let sp = null, bd = 9;
        for (const s of R.spots) { if ((s.lv || 0) !== (IN.lv === 1 ? 1 : 0) || (IN.lv === 2 && s.act !== "door")) continue; const d = Math.hypot(IN.x - s.x, IN.z - s.z); if (d < s.r && d < bd) { sp = s; bd = d; } }
        if (IN.phones && !(sp && sp.deck === IN.phoneDeck)) { IN.phones = false; ui.inside && ui.inside("say", { who: "", line: "Fone de volta no gancho", mini: 1 }); }
        const lb = sp ? spotLabel(sp) : null;
        if (sp !== IN.spot || lb !== IN.lb) { IN.spot = sp; IN.lb = lb; ui.inside && ui.inside("spot", sp ? { label: lb, act: sp.act } : null); }
      }
      // sentando no PC / fliperama
      let yaw = IN.yaw, px = IN.x, pz = IN.z, tp;
      if (IN.sit) {
        const Z = IN.sit;
        Z.t += dt;
        const k = Math.min(1, Z.t / 0.6), e = k * k * (3 - 2 * k);
        px = Z.from[0] + (Z.at[0] - Z.from[0]) * e; pz = Z.from[1] + (Z.at[1] - Z.from[1]) * e;
        let d = Z.yaw - Z.from[2];
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        yaw = Z.from[2] + d * e;
        IN.x = px; IN.z = pz; IN.yaw = yaw;
        if (Z.seat) tp = k < 1 ? POSE({ py: 0.94 - 0.26 * e }) : SITP(t, { lean: 0.06, hp: 0.04, hy: Math.sin(t * 0.3) * 0.25, hF: IN.cone || IN.pop ? [0.3, 1.12, 0.16] : [0.36, 0.8, 0.14], hB: [0.36, 0.78, -0.14] });
        else tp = Z.stand ? POSE({ lean: 0.1, hp: -0.05, hF: [0.42, 1.08, 0.12], hB: [0.4, 1.05, -0.14] }) : k < 1 ? POSE({ py: 0.94 - 0.26 * e }) : SITP(t, { hp: 0.1 + Math.sin(t * 7) * 0.02, hF: [0.44, 0.87 + Math.sin(t * 9) * 0.01, 0.13], hB: [0.44, 0.86, -0.15] });
        if (k >= 1 && !Z.opened) { Z.opened = true; ui.inside && ui.inside("open", { act: "pc", game: Z.s.game }); }
      } else if (IN.lounge) {
        // deita na poltrona: vai até ela, vira de costas, senta e reclina
        const Lg = IN.lounge, ch = Lg.c;
        Lg.t += dt;
        const k = Math.min(1, Lg.t / 0.7), e = k * k * (3 - 2 * k);
        px = Lg.from[0] + (ch.x - 0.05 - Lg.from[0]) * e; pz = Lg.from[1] + (ch.z - Lg.from[1]) * e;
        let d = Math.PI - Lg.from[2];
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        yaw = Lg.from[2] + d * e;
        IN.x = px; IN.z = pz; IN.yaw = yaw;
        const br = Math.sin(t * 0.8) * 0.01;
        tp = k < 1 ? POSE({ py: 0.94 - 0.3 * e }) : LOUNGE(t, br);
      } else if (IN.dancing && Math.abs(IN.v) < 0.12) {
        tp = CHARS.dance(IN.dancing.k, FS ? FS.B : t * 2, 1);
      } else if (Math.abs(IN.v) > 0.12) {
        const sw = Math.sin(IN.ph), cw = Math.cos(IN.ph), sg = IN.v < 0 ? -1 : 1;
        tp = POSE({ lean: 0.06, twist: sw * 0.07, fxF: sw * 0.2 * sg, fxB: -sw * 0.2 * sg, lf: Math.max(0, cw) * 0.07, lb: Math.max(0, -cw) * 0.07, hF: [-sw * 0.18 * sg, 0.93, 0.27], hB: [sw * 0.18 * sg, 0.93, -0.27] });
      } else if (IN.hold && IN.spot) {
        const a = IN.spot.act;
        if (a === "dig") tp = IN.spot.fmt === "cd" ? POSE({ lean: 0.02, hp: -0.08, hF: [0.5, 1.36 + Math.sin(t * 2.2) * 0.04, 0.08], hB: [0.08, 0.95, -0.27] }) : POSE({ lean: 0.36, hp: 0.48, hF: [0.46, 1.08, 0.12 + Math.sin(t * 3) * 0.04], hB: [0.44, 1.06, -0.16] });
        else if (a === "vit") tp = POSE({ lean: 0.22, hp: 0.32, hF: [0.48, 1.0, 0.1], hB: [0.06, 0.95, -0.27] });
        else tp = POSE({ lean: 0.08, hp: 0.0, hF: [0.42, 1.25, 0.18], hB: [0.4, 1.22, -0.18] });
      } else if (IN.talk) {
        tp = POSE({ twist: 0.1 + Math.sin(t * 1.3) * 0.05, hy: Math.sin(t * 0.9) * 0.15, hp: 0.04, hF: [0.24 + Math.sin(t * 3.1) * 0.06, 1.16 + Math.sin(t * 2.3) * 0.07, 0.26] });
      } else tp = POSE({ lean: 0.04 + Math.sin(t * 1.1) * 0.015, hy: Math.sin(t * 0.45) * 0.35, hp: 0.1, hF: [0.03, 0.95, 0.27], hB: [0.02, 0.95, -0.27] });
      if (IN.talk) { IN.talk.t -= dt; if (IN.talk.t <= 0) IN.talk = null; }
      // tirando os patins: agacha, mexe no pé e levanta
      if (IN.change != null) {
        IN.change += dt;
        if (IN.change < 1.5) { const k = Math.sin(Math.min(1, IN.change / 1.5) * Math.PI); tp = POSE({ lean: 0.2 + 0.5 * k, hp: 0.3 + 0.4 * k, py: 0.94 - 0.3 * k, stand: k > 0.05 ? 0 : 1, hF: [0.3, 0.94 - 0.55 * k, 0.12], hB: [0.28, 0.94 - 0.5 * k, -0.14 + Math.sin(t * 9) * 0.03], fxF: 0.12 * k }); }
        else IN.change = null;
      }
      // disco (ou CD) na mão: as duas mãos seguram nas bordas, na frente do peito
      if (IN.carry && !IN.sit && !(IN.hold && IN.spot && IN.spot.act === "dig")) { tp.hF = IN.carry.fmt === "cd" ? [0.04, 1.0, 0.3] : [0.04, 0.88, 0.3]; tp.twist = 0; }
      if (IN.anim || IN.needle) { tp = POSE({ lean: 0.2, hp: 0.36, hF: [0.5, 1.0 + Math.sin(t * 2) * 0.02, 0.08], hB: [0.1, 0.95, -0.27] }); if (IN.anim && IN.anim.t < 1.4) { const w = IN.anim.kind === "cd" ? 0.075 : 0.16; tp.hF = [0.5, 1.12, w]; tp.hB = [0.5, 1.1, -w]; } }
      if ((IN.cone || IN.pop || IN.cup) && !IN.sit && !IN.anim && !IN.lounge && !IN.dancing) tp.hF = [0.3, 1.22, 0.2];
      if (IN.carryB) { tp.hF = [0.36, 1.0, 0.2]; tp.hB = [0.36, 1.0, -0.2]; tp.twist = 0; }
      if (IN.snack > 0) tp.hF = IN.snack > 1.1 ? [0.22, 1.55, 0.06] : [0.3, 1.2, 0.2];
      if (!IN.ov) {
        IN.pose = ART.lerpPose(IN.pose, tp, Math.min(1, dt * 10));
        for (const k of ["stand", "walk", "hr", "roll"]) IN.pose[k] = tp[k];
      }
      if (IN.ov) { px = IN.ov.x; pz = IN.ov.z; yaw = IN.ov.yaw; IN.pose = ART.lerpPose(IN.pose, IN.ov.pose, Math.min(1, dt * 12)); IN.pose.stand = IN.ov.pose.stand; IN.pose.walk = IN.ov.pose.walk; }
      const sk = look.skates ? Math.PI / 2 : 0;
      rig.pose(M.mul(M.T(px, (look.skates ? 0 : -0.1) + (IN.y || 0), pz), M.RY(yaw + sk + (IN.spinY || 0))), IN.pose);
      rig.board.hidden = true;
      // gente lá dentro
      if (IN.sayQ && IN.sayQ.length) { IN.sayQ[0].t -= dt; if (IN.sayQ[0].t <= 0) { const q = IN.sayQ.shift(); if (q.line) sayIn(q.who, q.line); if (q.fn) q.fn(); if (q.give && SA && SA.def.kind === "ice") { SA.phase = 1; IN.cone = { kf: 1, julie: 1, c: 0xf8f2e6 }; sfx.can(); } } }
      for (const n of R.npcR) {
        n.rig.objs[0].hidden = !!n.hide;
        if (n.hide) continue;
        if (n.julie) { const vis = !!(SA && SA.def.kind === "ice"); n.rig.objs[0].hidden = !vis; n.off = !vis; if (!vis) continue; }
        const near = Math.hypot(IN.x - n.x, IN.z - n.z) < 3.2;
        const talking = IN.talk && IN.talk.who === n.who;
        let p;
        if (n.idle === "play") p = SITP(t, { hp: 0.14, hy: Math.sin(t * 0.7 + n.ph) * 0.12, hF: [0.44, 0.87 + Math.abs(Math.sin(t * 8 + n.ph)) * 0.02, 0.13], hB: [0.44, 0.86, -0.15], lean: 0.18 + Math.sin(t * 0.5 + n.ph) * 0.04 });
        else if (n.idle === "browse") p = POSE({ lean: 0.04, hp: -0.05 + Math.sin(t * 0.6) * 0.05, hy: Math.sin(t * 0.3 + 1) * 0.2, hF: [0.48, 1.3 + Math.sin(t * 1.3 + n.ph) * 0.08, 0.06], hB: [0.04, 0.95, -0.27] });
        else if (talking && /^sitg|hug/.test(n.idle || "")) p = SITG(t + n.ph, { lean: -0.08, hp: 0.06, twist: Math.sin(t * 1.3) * 0.05, hF: [0.3 + Math.sin(t * 3.1) * 0.05, 0.72 + Math.sin(t * 2.3) * 0.06, 0.22] });
        else if (talking) p = POSE({ twist: 0.1 + Math.sin(t * 1.3) * 0.06, hp: 0.06 + Math.sin(t * 2.6) * 0.04, hF: [0.26 + Math.sin(t * 3.1) * 0.06, 1.18 + Math.sin(t * 2.3) * 0.08, 0.26] });
        else if (n.idle === "seat") p = SITP(t, { lean: 0.05, hp: 0.05 + Math.sin(t * 0.7 + n.ph) * 0.04, hy: Math.sin(t * 0.4 + n.ph) * 0.2, hF: [0.3, 1.08 + Math.max(0, Math.sin(t * 1.7 + n.ph)) * 0.12, 0.14], hB: [0.36, 0.78, -0.14] });
        else if (n.idle === "bounce") p = POSE({ py: 0.94 + Math.abs(Math.sin(t * 4)) * 0.03, hy: Math.sin(t * 1.3) * 0.4, hp: -0.06, hF: [-0.14, 0.92, 0.15], hB: [-0.14, 0.92, -0.15] });
        else if (n.idle === "dj") { const b = t * Math.PI * 2 * 2.08, ph = Math.floor(t / 4) % 3; p = POSE({ lean: 0.16, hp: 0.22 + Math.abs(Math.sin(b)) * 0.08, twist: Math.sin(b / 2) * 0.08, hF: ph === 2 ? [0.08, 1.62, 0.16] : [0.46, 1.38 + Math.sin(b * 2) * 0.012, 0.3 + Math.sin(b / 2) * 0.04], hB: [0.46, 1.38, -0.32 + (ph === 1 ? Math.sin(b * 2) * 0.05 : 0)] }); }
        else if (n.idle === "rail") p = POSE({ lean: 0.22, hp: 0.32 + Math.sin(t * 0.7 + n.ph) * 0.05, hy: Math.sin(t * 0.4 + n.ph) * 0.3, hF: [0.4, 1.0, 0.2], hB: [0.4, 1.0, -0.2] });
        else if (n.idle === "shy") p = POSE({ lean: 0.1, hp: 0.18, hy: Math.sin(t * 0.5) * 0.2, hF: [0.42, 1.0 + Math.max(0, Math.sin(t * 0.9 + n.ph)) * 0.45, 0.12], hB: [0.02, 0.95, -0.27] });
        else if (n.idle === "talk2") p = POSE({ twist: 0.08 + Math.sin(t * 1.1 + n.ph) * 0.06, hp: 0.06, hy: Math.sin(t * 0.7 + n.ph) * 0.12, hF: [0.22 + Math.sin(t * 2.7 + n.ph) * 0.05, 1.12 + Math.sin(t * 2.1) * 0.06, 0.24], hB: [0.02, 0.95, -0.27] });
        else if (n.idle === "slowA") p = SLOW_A(t, 0);
        else if (n.idle === "slowB") p = SLOW_B(t, 0);
        else if (n.idle === "cheer") { const b = FS ? FS.B : t * 2; p = POSE({ py: 0.94, lean: -0.02, hp: -0.08, twist: Math.sin(b * Math.PI) * 0.1, hF: [0.25, 1.7 + Math.abs(Math.sin(b * Math.PI * 2 + n.ph)) * 0.25, 0.2], hB: [0.25, 1.6 + Math.abs(Math.sin(b * Math.PI * 2 + n.ph + 1)) * 0.25, -0.2] }); }
        else if (n.idle === "bar") p = POSE({ lean: 0.2, hp: 0.15, hy: Math.sin(t * 0.5) * 0.3, hF: [0.42 + Math.sin(t * 3) * 0.08, 1.0, 0.12 + Math.cos(t * 3) * 0.08], hB: [0.4, 1.0, -0.22] });
        else if (n.idle === "sitg") p = SITG(t + n.ph, { hy: Math.sin(t * 0.21 + n.ph) * 0.35, hp: 0.3 + Math.sin(t * 0.17 + n.ph * 2) * 0.1 });
        else if (n.idle === "hug") p = HUGP(t + n.ph, { hy: Math.sin(t * 0.3 + n.ph) * 0.3 });
        else if (n.idle === "nervous") p = NERV(t + n.ph);
        else if (n.dance != null) p = CHARS.dance(n.dance, (FS ? FS.B : t * 2) + (n.boff || 0), n.amp || 1);
        else p = POSE({ lean: 0.04 + Math.sin(t * 1.1 + n.ph) * 0.02, twist: 0.1, hy: -0.3 + Math.sin(t * 0.6 + n.ph) * 0.2, hp: 0.12, hF: [0.06, 1.0, 0.2], hB: [0.02, 0.92, -0.25] });
        if (FS && FS.react && !n.goal && !n.ov && n.who === "gabi") p = SURPRISE(t);
        if (FS && FS.react && !n.goal && !n.ov && n.who === "kauane") p = NUDGE(t);
        if (n.goal) p = walkP(n.walkPh || 0);
        const dance = n.who === "vava" && IN.disco && IN.disco.vava && (IN.discoK || 0) > 0.4 && !talking;
        if (dance) {
          // passinho de discoteca: quica no tempo, gira o quadril e alterna o dedo pro alto com a mão na cintura
          const b = t * Math.PI * 2, up = Math.sin(b / 2) > -0.2;
          p = POSE({ py: 0.92 + Math.abs(Math.sin(b)) * 0.035, lean: 0.06, twist: Math.sin(b / 2) * 0.28, hy: Math.sin(b / 2) * 0.35, hp: -0.04 + Math.sin(b) * 0.05,
            hF: up ? [0.2, 1.78, 0.34] : [0.06, 0.98, 0.3], hB: [0.04, 0.98, -0.3], lf: Math.max(0, Math.sin(b)) * 0.05, lb: Math.max(0, -Math.sin(b)) * 0.05 });
        }
        if (n.julie && IN.cone && IN.cone.julie && !talking) p.hF = [0.28, 1.2, 0.2];
        if (!dance && (near || talking) && n.idle !== "play" && n.idle !== "browse" && n.idle !== "seat" && (!/^sitg|hug/.test(n.idle || "") || talking)) p.hy = Math.max(-1, Math.min(1, -(Math.atan2(-(IN.z - n.z), IN.x - n.x) - n.yaw)));
        if (n.ov) { n.x = n.ov.x; n.z = n.ov.z; n.yaw = n.ov.yaw; p = n.ov.pose; }
        if ((n.dance != null || /^slow|dj|rail/.test(n.idle || "")) && !talking && !n.ov) { /* dançando: não vira pra olhar */ } else if (!n.ov && (near || talking) && !dance && n.idle !== "play" && n.idle !== "browse" && n.idle !== "seat" && R.id === "festa") p.hy = Math.max(-1, Math.min(1, -(Math.atan2(-(IN.z - n.z), IN.x - n.x) - n.yaw)));
        n.pose = n.pose ? ART.lerpPose(n.pose, p, Math.min(1, dt * 8)) : p;
        n.pose.stand = p.stand; n.pose.walk = p.walk;
        n.rig.pose(M.mul(M.T(n.x, -0.1 + (n.y || 0), n.z), M.RY(n.yaw)), n.pose);
      }
      // ventilador, vitrola, notas saindo das caixas
      const D = R.dyn;
      if (D.fan) D.fan.mo = M.mul(M.T(0, 2.95, 5.2), M.RY(t * 2.4));
      if (D.fanS) D.fanS.mo = M.mul(M.T(0, R.H - 0.35, 2.8), M.RY(t * 2.8));
      if (R.id === "sorveteria") iceFrame(R, D);
      if (R.id === "discos") { discosFrame(R, D, dt, t, fx, fz, px, pz, yaw); discoFx(R, D, dt, t); }
      if (R.id === "festa") festaFrame(R, D, dt, t);
      if (R.id === "meteoros") metFrame(R, D, dt, t);
      if (R.id === "garagem") garFrame(R, D, dt, t);
      IN.tLast = t;
      // câmera: atrás e acima; quando mexe em alguma coisa, chega perto por cima do ombro
      let eye, at;
      const sx = -fz, sz = fx;
      if (IN.sit) { eye = [px - fx * 1.05 + sx * 0.35, 1.62, pz - fz * 1.05 + sz * 0.35]; at = [px + fx * 1.2, 0.95, pz + fz * 1.2]; }
      else if (IN.anim || IN.needle) { const dd = deckOf(IN.anim ? IN.anim.deck : IN.needle.deck), dk = (IN.anim ? IN.anim.kind : IN.needle.fmt) === "cd" ? dd.CDP : dd.TT, cm = dd.cam; eye = [dk[0] + cm[0], dk[1] + cm[1], dk[2] + cm[2]]; at = [dk[0] - 0.05, dk[1] + 0.12, dk[2] - 0.05]; }
      else if (IN.lounge) { const ch = IN.lounge.c; eye = [ch.x - 2.1, 1.55, ch.z + 1.15]; at = [ch.x - 0.1, 0.75, ch.z]; }
      else if (IN.hold && IN.spot && IN.spot.face) { const f = IN.spot.face; eye = [px - fx * 1.25 + sx * 0.45, 2.05, pz - fz * 1.25 + sz * 0.45]; at = [(px + f[0]) / 2, 1.0, (pz + f[1]) / 2]; }
      else { eye = [px - fx * 2.4, 2.55, pz - fz * 2.4]; at = [px + fx * 0.9, 1.05, pz + fz * 0.9]; }
      eye[0] = Math.max(-R.W + 0.25, Math.min(R.W - 0.25, eye[0])); eye[2] = Math.max(0.12, Math.min(R.D - 0.2, eye[2])); eye[1] = Math.min(R.H - 0.3, eye[1]);
      if (R.id === "festa" && !IN.cutCam) {
        const y0 = IN.y || 0;
        if (IN.lv === 0) { const under = (Math.abs(eye[0]) > R.MX - 0.3 && eye[2] > R.MZ0 - 0.4) || eye[2] > R.MZB - 0.3 || (Math.abs(px) > R.MX - 0.2 && pz > R.MZ0 - 0.2); eye[1] = under ? Math.min(eye[1], R.MY - 0.85) : Math.min(eye[1] + 0.35, R.H - 0.3); }
        else { eye[1] = Math.min(eye[1] + y0 + 0.2, R.H - 0.25); at[1] += y0; }
        const cm = FS ? FS.cam || 0 : 0;
        if (cm && !IN.battle && !IN.pair) {
          const fx2 = Math.cos(IN.yaw), fz2 = -Math.sin(IN.yaw);
          if (cm === 1) { eye = [px - fz2 * 2.7, y0 + 1.75, pz + fx2 * 2.7]; at = [px, y0 + 1.1, pz]; }
          else if (cm === 2) { eye = [px * 0.7, R.H - 0.45, pz - 3.6]; at = [px, y0 + 0.5, pz + 0.6]; }
          else if (cm === 3) { eye = [px + fx2 * 2.5, y0 + 1.6, pz + fz2 * 2.5]; at = [px, y0 + 1.25, pz]; }
          else if (cm === 4) { const a = IN.t * 0.3; eye = [px + Math.cos(a) * 3.5, y0 + 2.3, pz + Math.sin(a) * 3.5]; at = [px, y0 + 1.0, pz]; }
          eye[0] = Math.max(-R.W + 0.3, Math.min(R.W - 0.3, eye[0])); eye[2] = Math.max(0.3, Math.min(R.D - 0.3, eye[2]));
        }
        if (IN.battle) { eye = [0.4, 3.9, 4.4]; at = [0, 0.9, 8.4]; }
        if (IN.pair && IN.pair.cx != null) { const P = IN.pair, hx = Math.cos(P.h), hz = -Math.sin(P.h); eye = [P.cx - hx * 3.0, 2.5, P.cz - hz * 3.0]; at = [P.cx + hx * 0.6, 1.2, P.cz + hz * 0.6]; }
      }
      if (R.id === "garagem" && !IN.cutCam) { eye[1] = 1.85; at[1] = 1.2; }
      if (R.id === "meteoros" && !IN.cutCam) { const c = metCam(px, pz, yaw, eye, at); eye = c.eye; at = c.at; IN.cam.fov = c.fov; }
      if (IN.cutCam) { IN.cam.eye = IN.cutCam.eye.slice(); IN.cam.at = IN.cutCam.at.slice(); IN.cam.fov = IN.cutCam.fov || 0.95; }
      else {
      if (IN.t < 0.05) { IN.cam.eye = eye.slice(); IN.cam.at = at.slice(); }
      IN.cam.eye = V.lerp(IN.cam.eye, eye, Math.min(1, dt * 4.5));
      IN.cam.at = V.lerp(IN.cam.at, at, Math.min(1, dt * 7));
      }
      const sc = R.scene;
      sc.objects = (R.id === "garagem" && FS && FS.flow ? FS.flow.objs : R.base).concat(Object.values(D).flat(), ...R.decks.map((d) => Object.values(d.objs)), (R.booths || []).map((b) => b.door), R.npcR.map((n) => n.rig.objs[0]), rig.objs, R.notes);
      if (IN.skates) sc.objects.push({ g: skatePropG, mo: M.I() });
      else if (!look.skates) sc.objects.push({ g: rig.board.g, mo: M.mul(M.T(0.95, 0.42, 0.16), M.mul(M.RY(0.25), M.mul(M.RX(1.3), M.RZ(Math.PI)))) });
      if (R.id === "festa" && DJ && !(DJ.memOn && !DJ.memOn.inClub)) {
        const dc = DJ.memOn && DJ.memOn.kind === "disco" ? DJC70 : DJC;
        if (dc) sc.objects = sc.objects.concat(dc.map((c) => c.rig.objs[0]));
        if (DSOLO && DJ.memOn && DJ.memOn.kind === "disco") sc.objects.push(DSOLO.rig.objs[0]);
        if (CLUBX) sc.objects = sc.objects.concat(CLUBX.all);
        if (DJ.memOn && MEM && (DJ.memOn.kind === "clubJu" || DJ.memOn.kind === "euph")) sc.objects = sc.objects.concat(MEM.ju.objs, [MEM.glit]);
      }
      if (R.id === "festa" && DJ && DJ.memOn && !DJ.memOn.inClub && MEM && MEM.cur) sc.objects = MEM.cur.objs.slice();
      if (R.id === "garagem" && FS && FS.lay) {
        // camadas só valem olhando de frente pro músico (de costas, o instrumento não pode aparecer por cima das costas)
        const ce = (window.__cam || IN.cam).eye;
        for (const L of FS.lay) {
          const T = L.T, f = V.norm([T[0], T[1], T[2]]), d = V.norm(V.sub(ce, [T[12], T[13], T[14]]));
          const k = Math.max(0, Math.min(1, (f[0] * d[0] + f[1] * d[1] + f[2] * d[2] - 0.05) / 0.4));
          L.inst.ly = [0.07 * k, 0]; L.body.ly = k > 0 ? [0, 0.17 * k] : null;
        }
      }
      Rn.draw(sc, window.__cam || IN.cam);
    }
    function acceptMission() {
      if (soffer) return acceptStory();
      if (poffer) { const p = poffer; ui.mission && ui.mission("hide"); ui.place && ui.place(p.id); return true; }
      if (!offer) return false;
      if (MA) { items.forEach((o) => (o.hidden = true)); say("TROCOU DE MISSÃO", 1.4); }
      MA = { m: offer.m, left: offer.m.time || 0, pts: 0, got: offer.m.items ? offer.m.items.map(() => false) : null };
      offer = null;
      sfx.beep();
      ui.mission && ui.mission("start", { title: MA.m.title });
      return true;
    }

    // ---------- história: capítulos por skatista, com save (o do K.F. é com a Julie) ----------
    let HS = {}, julieOn = false;
    try { HS = JSON.parse(localStorage.getItem("plaza-historia") || "{}"); julieOn = localStorage.getItem("plaza-julie") === "1"; } catch (e) {}
    const saveHS = () => { try { localStorage.setItem("plaza-historia", JSON.stringify(HS)); localStorage.setItem("plaza-julie", julieOn ? "1" : "0"); } catch (e) {} };
    const STORY = {
      kf: [
        { title: "A garota da pista", line: "Ei, você do shape de tubarão. Até que você anda... Faz 2.000 pontos em 90 segundos que eu quero ver.", kind: "score", pts: 2000, time: 90 },
        { title: "Game de S.K.A.T.E. com a Julie", line: "Ok, ok, não foi ruim. Mas aguenta um game de S.K.A.T.E. comigo? 5 rodadas: eu mando, você repete, depois inverte. Errou, ganha letra. Uma tentativa só, hein!", kind: "skate" },
        { title: "Rolê com a Julie até a estação", line: "Tá bom, você anda bem. Bora dar um rolê? Me leva até a estação de trem, lá na cidade nova.", kind: "ride", to: [48, 112, 109, 160] },
        { title: "Sorvete na pista", line: "Tá um calor, hein... bora tomar um sorvete? A Sorveteria Pinguim é ali do outro lado da rua. Depois a gente senta lá em cima da rampa pra ver o pôr do sol.", kind: "ice" },
      ],
    };
    const JULIE_HOME = [8, 16];
    // rolê da Julie pela pista: atravessa o funbox, sobe as duas rampas e volta (kickturn lá em cima)
    const JPATH = [[8, 16], [4, 10], [0, 6.5], [0, 0], [0, -7], [3, -16], [5, -22], [6, -27.6, 1], [8, -20], [11, -12], [10, -4], [9, 6], [10, 14], [11, 21], [12, 27.6, 1], [11, 19]];
    const julie = (() => {
      const look = ART.LOOKS.julie, r = ART.makeRig(Rn, look);
      objs.push(r.objs[0], r.board);
      return { look, rig: r, pi: 0, posed: false, perf: null, x: JULIE_HOME[0], z: JULIE_HOME[1], head: 0, pitch: 0, follow: false, trail: [], wp: 1, v: 0, act: null, nextTrick: 4, cur: Object.assign({}, ART.POSES.ride), state: "ride" };
    })();
    // poses dela quando você tira foto perto (troca a cada foto)
    const JPOSES = [
      { n: "paz e amor", p: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.02, twist: -0.1, hy: 0.3, hp: 0.14 + Math.sin(t * 2) * 0.02, hF: [-0.05, 0.98, 0.28], hB: [0.26, 1.7, -0.22], lf: 0, lb: 0 }) },
      { n: "uhuuul", p: (t) => ({ stand: 1, px: 0, py: 0.96 + Math.abs(Math.sin(t * 5)) * 0.03, pz: 0, lean: -0.08, twist: 0, hy: 0, hp: -0.18, hF: [0.12, 1.98, 0.34], hB: [0.12, 1.98, -0.34], lf: 0, lb: 0 }) },
      { n: "coração", p: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.05, twist: 0, hy: 0.12, hp: 0.12, hF: [0.34, 1.5, 0.07], hB: [0.34, 1.5, -0.07], lf: 0, lb: 0 }) },
      { n: "joinha", p: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.06, twist: 0.2, hy: 0.25, hp: 0.1, hF: [-0.02, 0.98, 0.3], hB: [0.46, 1.38, -0.12], lf: 0, lb: 0.1 }) },
    ];
    const angTo = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
    const jSlope = (x, z, h) => (H(x + Math.sin(h) * 0.3, z + Math.cos(h) * 0.3) - H(x - Math.sin(h) * 0.3, z - Math.cos(h) * 0.3)) / 0.6;
    // a Julie faz uma manobra de verdade: pula, o shape gira; se errar, cai e o shape escapa
    function jTrick(key, ok) {
      julie.act = { key, t: 0, dur: 0.78, ok, ft: 0 };
      if (Math.hypot(S.x - julie.x, S.z - julie.z) < 30) sfx.pop();
    }
    // sequência de manobra da Julie no game: vai até o canteiro, pula, desliza, desce e volta
    function jRoutine(st, ok) {
      const key = FKEY[st.f] || "none", R = [];
      if (st.grind) {
        R.push({ go: [13.6, 10.5] }, { go: [15, 6.4] });
        if (ok) R.push({ air: [[15, 0, 6.4], [15, 0.9, 2.6]], dur: 0.72, h: 0.7, key, dbl: st.dbl }, { grind: [[15, 0.9, 2.6], [15, 0.9, -2.8]] }, { air: [[15, 0.9, -2.8], [15, 0, -5.6]], dur: 0.62, h: 0.45, grab: st.grab ? "Indy" : null });
        else R.push({ air: [[15, 0, 6.4], [15, 0, 3.7]], dur: 0.72, h: 0.75, key, dbl: st.dbl, fail: true });
        R.push({ go: [12.5, -7.5] }, { go: [10, 4] }, { go: JULIE_HOME });
      } else {
        R.push({ go: [9.2, 12.5] });
        const last = !st.grab;
        R.push({ air: [[9.2, 0, 12.5], [9.6, 0, 9.4]], dur: st.dbl ? 0.95 : 0.78, h: st.dbl ? 1.05 : 0.8, key, dbl: st.dbl, fail: !ok && last });
        if (st.grab && (ok || true)) R.push({ go: [9.8, 7.2] }, { air: [[9.8, 0, 7.2], [10.2, 0, 3.6]], dur: 0.85, h: 1.0, grab: "Indy", fail: !ok });
        R.push({ go: [11.5, 2] }, { go: [11, 10] }, { go: JULIE_HOME });
      }
      julie.perf = { R, i: 0, t: 0 };
    }
    // casquinhas de sorvete (flocos) e o fio do fone dividido
    const coneG = Rn.upload((() => { const m = new Mesh(); m.tube([0, -0.16, 0], [0, 0, 0], 0.005, 0.045, 7, hex(0xd8a25a)); m.ball([0, 0.04, 0], 0.052, hex(0xf8f2e6), 0, 7, 5); m.ball([0.02, 0.07, 0.01], 0.012, hex(0x3a2418), 2, 4, 3); m.ball([-0.02, 0.05, -0.02], 0.01, hex(0x3a2418), 2, 4, 3); return m; })());
    const cones = [add(coneG, M.I(), { hidden: true }), add(coneG, M.I(), { hidden: true })];
    const cableG = Rn.upload(new Mesh().box(-0.0025, -0.0025, 0, 0.0025, 0.0025, 1, hex(0xf4f4f4), { m: 2 }), { outline: false });
    const cable = [add(cableG, M.I(), { hidden: true }), add(cableG, M.I(), { hidden: true })];
    const lineM = (a, b) => {
      const z = V.sub(b, a), L0 = V.len ? V.len(z) : Math.hypot(z[0], z[1], z[2]), zn = V.mul(z, 1 / (L0 || 1));
      let x = V.cross([0, 1, 0], zn); const xl = Math.hypot(x[0], x[1], x[2]) || 1; x = V.mul(x, 1 / xl);
      const y = V.cross(zn, x);
      return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, a[0], a[1], a[2], 1];
    };
    const handOf = (rig, look, side = "F") => { if (!rig.F) return null; const Lh = CHARS.lenOf(look); return M.pt(rig.F[CHARS.BONE["fore" + side]], [0, Lh.fore + 0.08, 0]); };
    const coneAt = (o, p) => { o.hidden = !p; if (p) o.mo = M.mul(M.T(p[0], p[1] + 0.05, p[2]), M.RZ(0.25)); };
    let EAR = null;
    const jSparks = Array.from({ length: 8 }, () => add(sparkG, M.I(), { hidden: true, v: [0, 0, 0], p: [0, 0, 0], life: 0 }));
    // marca no chão da pista onde a turma se encontra pra ver a chuva de meteoros (anel roxo + coluna de luz com estrela)
    const garMark = add(Rn.upload((() => { const m = new Mesh(); m.tube([0, 0, 0], [0, 0.04, 0], 1.1, 1.1, 24, hex(0x2fae6a), 2); m.tube([0, 0.04, 0], [0, 0.05, 0], 0.94, 0.94, 24, hex(0x1b1530)); m.tube([0, 0.05, 0], [0, 2.3, 0], 0.05, 0.05, 6, hex(0xffd23f), 2); m.ball([0, 2.55, 0], 0.24, hex(0xd8282c), 2, 6, 4); return m; })(), { outline: false }), M.T(GAR_AT[0], H(GAR_AT[0], GAR_AT[1]) + 0.01, GAR_AT[1]));
    const metMark = add(Rn.upload((() => { const m = new Mesh(); m.tube([0, 0, 0], [0, 0.04, 0], 1.3, 1.3, 24, hex(0xb79cff), 2); m.tube([0, 0.04, 0], [0, 0.05, 0], 1.12, 1.12, 24, hex(0x2a1f4a)); m.tube([0, 0.05, 0], [0, 2.6, 0], 0.05, 0.05, 6, hex(0xd8c8ff), 2); m.ball([0, 2.9, 0], 0.26, hex(0xffe27a), 2, 6, 4); return m; })(), { outline: false }), M.T(MET_O[0], H(MET_O[0], MET_O[1] + 0.7) + 0.01, MET_O[1] + 0.7));
    const jMark = add(Rn.upload((() => { const m = new Mesh(); m.box(-0.07, 0.25, -0.07, 0.07, 0.75, 0.07, hex(0xff4fa3), { m: 2 }); m.box(-0.07, 0, -0.07, 0.07, 0.14, 0.07, hex(0xff4fa3), { m: 2 }); return m; })()), M.I(), { hidden: true });
    // lugar marcado em frente à rampa grande (missão do sorvete): chegando lá com a Julie, começa a cena do pôr do sol
    const SUNSPOT = [0, 23.4];
    const sunMark = add(Rn.upload((() => { const m = new Mesh(); m.tube([0, 0, 0], [0, 0.03, 0], 1.0, 1.0, 24, hex(0xff4fa3), 2); m.tube([0, 0.03, 0], [0, 0.04, 0], 0.82, 0.82, 24, hex(0xffd23f), 2); m.box(-0.06, 0.3, -0.06, 0.06, 2.6, 0.06, hex(0xff4fa3), { m: 2 }); return m; })(), { outline: false }), M.I(), { hidden: true });
    let SA = null, soffer = null, replay = null;
    const stepOf = (k) => HS[k] || 0;
    const LET = "SKATE";
    const letters5 = (n) => LET.split("").map((c, i) => (i < n ? c : "_")).join(" ");
    // ---------- game de S.K.A.T.E.: 5 rodadas (Julie manda nas ímpares, você nas pares) ----------
    const FKEY = Object.fromEntries(Object.entries(FLIPS).map(([k, f]) => [f.name, k]));
    const FHINT = { Kickflip: "J", Heelflip: "J + D", "Pop Shove-it": "J + S", Hardflip: "J + W", "Varial Kickflip": "J + A" };
    const GRIND_N = new Set([...Object.values(GRINDN), ...Object.values(SK_GRIND)]);
    const GRAB_N = new Set([...Object.values(GRABN), ...Object.values(SK_GRAB)]);
    const J_SETS = [
      [{ n: "Kickflip", f: "Kickflip" }, { n: "Heelflip", f: "Heelflip" }, { n: "Pop Shove-it", f: "Pop Shove-it" }],
      [{ n: "Hardflip", f: "Hardflip" }, { n: "Varial Kickflip", f: "Varial Kickflip" }, { n: "Kickflip + grind", f: "Kickflip", grind: 1 }, { n: "Heelflip + grab", f: "Heelflip", grab: 1 }],
      [{ n: "Varial Kickflip + grind", f: "Varial Kickflip", grind: 1 }, { n: "Hardflip + grind", f: "Hardflip", grind: 1 }, { n: "Double Kickflip", f: "Kickflip", dbl: 1 }, { n: "Pop Shove-it + grab", f: "Pop Shove-it", grab: 1 }],
    ];
    const setHint = (st) => [FHINT[st.f] + (st.dbl ? " (segure o J)" : "") + " no ar", st.grind && "K no corrimão", st.grab && "L no ar"].filter(Boolean).join(" · ");
    const comboHas = (names, st) => names.some((n) => baseFlip(n) === st.f && (!st.dbl || /^(Double|Triple|\d+x) /.test(n))) && (!st.grind || names.some((n) => GRIND_N.has(n))) && (!st.grab || names.some((n) => GRAB_N.has(n)));
    // chance da Julie repetir o que você mandou: quanto mais difícil, mais ela erra
    function julieChance(names) {
      const fl = names.map(baseFlip).filter(Boolean);
      const B = { Kickflip: 0.82, Heelflip: 0.8, "Pop Shove-it": 0.86, Hardflip: 0.6, "Varial Kickflip": 0.56 };
      let p = Math.min(...fl.map((f) => B[f] ?? 0.65));
      if (names.some((n) => /^(Double|Triple|\d+x) /.test(n) && baseFlip(n))) p *= 0.72;
      if (new Set(fl).size > 1) p *= 0.82;
      if (names.some((n) => GRIND_N.has(n))) p *= 0.82;
      if (names.some((n) => GRAB_N.has(n))) p *= 0.86;
      return Math.max(0.2, Math.min(0.9, p));
    }
    const describe = (names) => [...new Set(names.filter((n) => !n.startsWith("GAP") && n !== "GRAFITE"))].slice(0, 4).join(" + ");
    function storyEvent(e) {
      if (!SA) return;
      const st = SA.def;
      if (st.kind === "score" && e.type === "combo") { SA.pts += e.pts; if (SA.pts >= st.pts) storyStepDone(); }
      if (st.kind === "skate") {
        const G = SA.g;
        if (G.phase !== "copy" && G.phase !== "pset") return;
        if (e.type === "bail") G.att = { bail: true };
        if (e.type === "combo" && e.names && e.names.some((n) => baseFlip(n))) G.att = { names: e.names };
      }
    }
    function storyStepDone() {
      const k = lookKey(), st = SA.def;
      if (SA.replay) {
        // capítulo rejogado: comemora, mas não mexe no save
        ui.mission && ui.mission("done", { title: st.title, who: "Julie" });
        celebrate("CAPÍTULO REJOGADO", st.title, "");
        replay = null; SA = null;
        return;
      }
      HS[k] = stepOf(k) + 1;
      ui.mission && ui.mission("done", { title: st.title, who: "Julie" });
      const nx = STORY.kf[HS[k]];
      celebrate(`CAPÍTULO ${HS[k]} CONCLUÍDO`, st.title, nx ? `Próximo: ${nx.title} · fale com a Julie` : "");
      if (st.kind === "ride") {
        julieOn = true;
        celebrate("JULIE DESBLOQUEADA ♡", "Agora dá pra jogar com ela", "escolha a Julie no menu · rádio Travessura FM");
        ui.mission && ui.mission("unlock", { who: "Julie" });
      }
      saveHS();
      SA = null;
    }
    function skateFrame(dt) {
      const G = SA.g;
      const head = () => `S.K.A.T.E. · rodada ${Math.min(G.round, 5)}${G.round > 5 ? "+ desempate" : "/5"} · você ${letters5(G.pl)} · Julie ${letters5(G.ju)}`;
      const tick = (txt, left) => ui.mission && ui.mission("tick", { title: `${head()} · ${txt}`, left: left ?? null });
      const next = () => {
        // fim: depois da 5ª rodada (ou de cada par de desempate) quem tiver menos letras ganha
        if (G.round >= 5 && G.pl !== G.ju && (G.round === 5 || G.round % 2 === 0)) {
          if (G.pl < G.ju) {
            say("VOCÊ GANHOU O GAME!", 2.4, true);
            const def = SA.def, rp = SA.replay;
            SA = null;
            ui.mission && ui.mission("hide");
            // cena dos dois e depois a comemoração do capítulo
            setTimeout(() => { if (!CUT_ON.game || !playCut("game", () => { SA = { def, replay: rp }; storyStepDone(); })) { SA = { def, replay: rp }; storyStepDone(); } }, 1400);
            return;
          }
          say("A JULIE GANHOU! fala com ela pra revanche", 2.8, true); sfx.nocan();
          ui.mission && ui.mission("fail", { title: "Game de S.K.A.T.E." });
          SA = null; return;
        }
        if (G.round === 5 && G.pl === G.ju) say("EMPATE! DESEMPATE!", 2, true);
        G.round++;
        Object.assign(G, { phase: G.round % 2 ? "jprep" : "pprep", t: 2.2, att: null });
      };
      G.t -= dt;
      if (G.phase === "jprep") {
        tick("vez da Julie…");
        if (G.t > 0 || julie.state !== "park") return;
        const tier = J_SETS[G.round >= 5 ? 2 : G.round >= 3 ? 1 : 0];
        G.set = tier[Math.floor(Math.random() * tier.length)];
        G.jok = Math.random() < (G.round >= 5 ? 0.72 : G.round >= 3 ? 0.82 : 0.92);
        jRoutine(G.set, G.jok);
        say(`A JULIE VAI DE ${G.set.n.toUpperCase()}`, 1.8);
        G.phase = "jset";
      } else if (G.phase === "jset") {
        tick(`a Julie manda: ${G.set.n}`);
        if (julie.act || julie.perf || julie.state !== "park") return;
        if (!G.jok) { say("A JULIE ERROU A PRÓPRIA MANOBRA! sem letra", 2.2, true); return next(); }
        say(`REPITA: ${G.set.n.toUpperCase()}`, 2, true);
        Object.assign(G, { phase: "copy", t: 15, att: null });
      } else if (G.phase === "copy") {
        tick(`repita ${G.set.n} (${setHint(G.set)}) · uma tentativa`, G.t);
        const a = G.att;
        if (!a && G.t > 0) return;
        if (a && a.names && comboHas(a.names, G.set)) { say("ACERTOU!", 1.6, true); sfx.combo(true); }
        else { G.pl++; say(`${!a ? "TEMPO ESGOTADO" : a.bail ? "CAIU" : "NÃO FOI ESSA"}! letra ${LET[G.pl - 1]} pra você`, 2, true); sfx.nocan(); }
        next();
      } else if (G.phase === "pprep") {
        tick("sua vez de mandar…");
        if (G.t > 0) return;
        say("SUA VEZ! mande uma manobra com flip", 2, true);
        Object.assign(G, { phase: "pset", t: 15, att: null });
      } else if (G.phase === "pset") {
        tick("mande um flip (dá pra emendar grind e grab) · uma tentativa", G.t);
        const a = G.att;
        if (!a && G.t > 0) return;
        if (!a || a.bail) { say(a ? "VOCÊ CAIU NA SUA! sem letra" : "TEMPO ESGOTADO, sem letra", 2, true); return next(); }
        G.mine = describe(a.names);
        G.jp = julieChance(a.names);
        const fl = a.names.map(baseFlip).find(Boolean);
        // o que a Julie precisa repetir: o flip + grind/grab se você emendou
        G.pst = { f: fl, grind: a.names.some((n) => GRIND_N.has(n)), grab: a.names.some((n) => GRAB_N.has(n)), dbl: a.names.some((n) => /^(Double|Triple|\d+x) /.test(n) && baseFlip(n)) };
        say(`VOCÊ MANDOU: ${G.mine.toUpperCase()}`, 1.8, true);
        Object.assign(G, { phase: "jtry", t: 1.4, fl });
      } else if (G.phase === "jtry") {
        tick(`a Julie tenta: ${G.mine}`);
        if (G.t > 0) return;
        if (!G.tried) { G.tried = true; G.jok = Math.random() < G.jp; jRoutine(G.pst, G.jok); return; }
        if (julie.act || julie.perf || julie.state !== "park") return;
        G.tried = false;
        if (G.jok) say("A JULIE ACERTOU", 1.8);
        else { G.ju++; say(`A JULIE ERROU! letra ${LET[G.ju - 1]} pra ela`, 2, true); sfx.combo(true); }
        next();
      }
    }
    function storyFrame(dt, t) {
      const k = lookKey(), steps = STORY.kf, kfStep = stepOf("kf");
      const isJulie = k === "julie";
      julie.rig.objs[0].hidden = julie.rig.board.hidden = isJulie;
      if (isJulie) { jMark.hidden = true; if (soffer) { soffer = null; ui.mission && ui.mission("hide"); } return; }
      if (CUT) return;
      // trilha do skatista (pra Julie seguir atrás e do lado)
      julie.trail.push([S.x, S.z, S.head, t]);
      while (julie.trail.length && t - julie.trail[0][3] > 1.2) julie.trail.shift();
      const following = julie.follow && k === "kf";
      const dPl = Math.hypot(S.x - julie.x, S.z - julie.z);
      const faceP = () => Math.atan2(S.x - julie.x, S.z - julie.z) - Math.PI / 2;
      const flatHere = Math.abs(jSlope(julie.x, julie.z, julie.head)) < 0.03 && H(julie.x, julie.z) < 0.05;
      const game = SA && SA.def.kind === "skate";
      const talkable = k === "kf" && !following && !game && !MA;
      let target = null, want = Object.assign({}, ART.POSES.ride, julie.look.ride), wantHead = julie.head;
      for (const sp of jSparks) {
        if (sp.life > 0) { sp.life -= dt; sp.v[1] -= 12 * dt; sp.p = V.add(sp.p, V.mul(sp.v, dt)); sp.mo = M.T(sp.p[0], sp.p[1], sp.p[2]); }
        sp.hidden = sp.life <= 0;
      }
      // manobra em sequência (game): controla posição, pose e shape direto
      const P = julie.perf;
      let perfBoard = null;
      if (P && !julie.act) {
        const st = P.R[P.i];
        julie.state = "perf";
        if (!st) { julie.perf = null; julie.state = "go"; }
        else if (st.go) {
          const dx = st.go[0] - julie.x, dz = st.go[1] - julie.z, d = Math.hypot(dx, dz);
          julie.v += (4.2 - julie.v) * Math.min(1, dt * 3);
          wantHead = Math.atan2(dx, dz);
          julie.head = angTo(julie.head, wantHead, Math.min(1, dt * 9));
          const stepL = Math.min(d, julie.v * dt);
          julie.x += (dx / (d || 1)) * stepL;
          julie.z += (dz / (d || 1)) * stepL;
          if (d < 0.25) { P.i++; P.t = 0; }
        } else if (st.air) {
          if (P.t === 0 && dPl < 30) sfx.pop();
          P.t += dt;
          const f = Math.min(1, P.t / st.dur), [a0, a1] = st.air;
          julie.x = a0[0] + (a1[0] - a0[0]) * f;
          julie.z = a0[2] + (a1[2] - a0[2]) * f;
          julie.head = angTo(julie.head, Math.atan2(a1[0] - a0[0], a1[2] - a0[2]), Math.min(1, dt * 9));
          const y = a0[1] + (a1[1] - a0[1]) * f + Math.sin(f * Math.PI) * st.h;
          const e = f * f * (3 - 2 * f), k = Math.sin(f * Math.PI);
          const rideP = Object.assign({}, ART.POSES.ride, julie.look.ride);
          want = st.grab ? ART.lerpPose(rideP, ART.grabPose(st.grab), Math.min(1, k * 1.6)) : ART.lerpPose(rideP, ART.POSES.flip, k);
          julie.cur = ART.lerpPose(julie.cur, want, Math.min(1, dt * 14));
          const base = M.mul(M.T(julie.x, y, julie.z), M.RY(julie.head));
          const fm = st.key ? FLIPS[st.key].r((st.fail ? 0.7 : st.dbl ? 2 : 1) * e) : null;
          perfBoard = { base, bm: fm ? M.mul(base, M.mul(M.T(0, 0.12, 0), M.mul(fm, M.T(0, -0.09, 0)))) : base };
          if (f >= 1) {
            P.i++; P.t = 0;
            if (st.fail) {
              // errou: cai e depois volta pra casa
              julie.act = { key: st.key || "none", t: 1, dur: 0.78, ok: false, ft: 0 };
              while (P.R[P.i] && !P.R[P.i].go) P.i++;
            } else if (dPl < 30) sfx.land();
          }
        } else if (st.grind) {
          const [a0, a1] = st.grind, L0 = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]);
          P.t += dt;
          const f = Math.min(1, (P.t * 4.2) / L0);
          julie.x = a0[0] + (a1[0] - a0[0]) * f;
          julie.z = a0[2] + (a1[2] - a0[2]) * f;
          julie.head = Math.atan2(a1[0] - a0[0], a1[2] - a0[2]);
          want = Object.assign({}, ART.POSES.grind);
          julie.cur = ART.lerpPose(julie.cur, want, Math.min(1, dt * 14));
          const base = M.mul(M.T(julie.x, a0[1] + (a1[1] - a0[1]) * f, julie.z), M.RY(julie.head));
          perfBoard = { base, bm: base };
          for (const sp of jSparks) if (sp.life <= 0 && Math.random() < 0.5) {
            sp.life = 0.15 + Math.random() * 0.2;
            sp.p = [julie.x, a0[1] + 0.02, julie.z];
            sp.v = [(Math.random() - 0.5) * 3 - Math.sin(julie.head) * 2, Math.random() * 3, (Math.random() - 0.5) * 3 - Math.cos(julie.head) * 2];
          }
          if (f >= 1) { P.i++; P.t = 0; }
        }
      }
      // foto: se ela tá perto, chega do seu lado (do lado contrário da mão da câmera) e faz pose
      const hh = PH && dPl < 7 && !julie.act && !game ? handAndHead() : null;
      if (julie.perf || perfBoard) {
        // já tratado acima
      } else if (hh) {
        if (julie.state !== "pose") { julie.state = "pose"; julie.posed = false; }
        let sx = hh.hand[0] - hh.head[0], sz = hh.hand[2] - hh.head[2];
        const sl0 = Math.hypot(sx, sz) || 1;
        sx /= sl0; sz /= sl0;
        const f = V.norm([hh.fwd[0], 0, hh.fwd[2]]), sc = look.scale || 1;
        const tx = hh.head[0] - sx * 1.0 * sc + f[0] * 0.28, tz = hh.head[2] - sz * 1.0 * sc + f[2] * 0.28;
        julie.x += (tx - julie.x) * Math.min(1, dt * 6);
        julie.z += (tz - julie.z) * Math.min(1, dt * 6);
        julie.v = 0;
        const c = PH.cam.eye;
        wantHead = Math.atan2(c[0] - julie.x, c[2] - julie.z) - Math.PI / 2;
        want = JPOSES[julie.pi % JPOSES.length].p(t);
        if (!julie.posed && Math.hypot(tx - julie.x, tz - julie.z) < 0.3) { julie.posed = true; say(`A JULIE ENTROU NA FOTO: ${JPOSES[julie.pi % JPOSES.length].n.toUpperCase()}`, 1.6); }
      } else if (following) {
        julie.state = "follow";
        let tp = julie.trail[0];
        for (const q of julie.trail) if (t - q[3] >= 0.35) tp = q;
        const side = [Math.cos(tp[2]), -Math.sin(tp[2])];
        const tx = tp[0] + side[0] * 1.3, tz = tp[1] + side[1] * 1.3;
        if (Math.hypot(tx - julie.x, tz - julie.z) > 25) { julie.x = tx; julie.z = tz; }
        julie.x += (tx - julie.x) * Math.min(1, dt * 7);
        julie.z += (tz - julie.z) * Math.min(1, dt * 7);
        wantHead = tp[2];
        if (S.speed < 0.6) { want = CHARS.IDLE.kick(t); wantHead = faceP(); }
      } else {
        // pra onde ela vai: casa (no game), parar pra conversar, ou seguir o rolê
        if (game) target = JULIE_HOME;
        else if (julie.state === "wait") { if (dPl > 11 || !talkable) julie.state = "ride"; }
        else if (talkable && dPl < 8 && flatHere && !julie.act) julie.state = "wait";
        if (target) {
          const dx = target[0] - julie.x, dz = target[1] - julie.z, d = Math.hypot(dx, dz);
          if (d > 0.3) { julie.state = "go"; julie.v = Math.min(4.5, d * 2 + 0.5); wantHead = Math.atan2(dx, dz); }
          else { julie.state = "park"; julie.v = 0; julie.x = target[0]; julie.z = target[1]; want = CHARS.IDLE.kick(t); wantHead = faceP(); }
        } else if (julie.state === "wait") {
          julie.v = Math.max(0, julie.v - dt * 8);
          if (julie.v < 0.5) { want = CHARS.IDLE.kick(t); wantHead = faceP(); }
        } else {
          if (julie.state !== "ride") {
            // volta pro rolê pelo ponto mais perto
            let bi = 0, bd = 1e9;
            JPATH.forEach((q, i) => { const dd = Math.hypot(q[0] - julie.x, q[1] - julie.z); if (dd < bd) { bd = dd; bi = i; } });
            julie.wp = (bi + 1) % JPATH.length;
            julie.state = "ride";
          }
          const w = JPATH[julie.wp], dx = w[0] - julie.x, dz = w[1] - julie.z, d = Math.hypot(dx, dz);
          const h = H(julie.x, julie.z);
          julie.v += ((w[2] ? 2.6 : 5) * Math.max(0.45, 1 - h * 0.22) - julie.v) * Math.min(1, dt * 2);
          wantHead = Math.atan2(dx, dz);
          const passed = d < 1.6 && dx * Math.sin(julie.head) + dz * Math.cos(julie.head) < 0;
          if (d < (w[2] ? 0.35 : 0.9) || passed) {
            julie.wp = (julie.wp + 1) % JPATH.length;
            if (w[2]) { julie.head += Math.PI; julie.v = 1.2; } // kickturn no alto da rampa
          }
          // de vez em quando manda um flip no chão liso
          julie.nextTrick -= dt;
          if (julie.nextTrick <= 0 && flatHere && !julie.act && !game) {
            julie.nextTrick = 5 + Math.random() * 5;
            const ks = Object.keys(FLIPS);
            jTrick(ks[Math.floor(Math.random() * ks.length)], true);
          }
        }
        if (julie.state !== "park" && !(julie.state === "wait" && julie.v < 0.5)) {
          julie.x += Math.sin(julie.head) * julie.v * dt;
          julie.z += Math.cos(julie.head) * julie.v * dt;
        }
      }
      if (!julie.perf) julie.head = angTo(julie.head, wantHead, Math.min(1, dt * (julie.state === "ride" ? 5 : julie.state === "pose" ? 12 : 8)));
      // inclina o shape com a rampa
      const sl = (julie.state === "park" || julie.state === "wait" || julie.state === "pose") ? 0 : jSlope(julie.x, julie.z, julie.head);
      julie.pitch += (Math.atan(Math.max(-2.5, Math.min(2.5, sl))) - julie.pitch) * Math.min(1, dt * 12);
      if (Math.abs(sl) > 0.25 && julie.state === "ride") want = ART.lerpPose(want, ART.POSES.crouch, Math.min(0.6, Math.abs(sl) * 0.5));
      // manobra em andamento
      let hop = 0, flipM = null, fall = 0, up = 0;
      const A = julie.act;
      if (A) {
        A.t += dt;
        const f = Math.min(1, A.t / A.dur);
        if (f < 1) {
          hop = Math.sin(f * Math.PI) * 0.8;
          const e = f * f * (3 - 2 * f);
          flipM = FLIPS[A.key].r(A.ok ? e : e * 0.7);
          want = ART.lerpPose(Object.assign({}, ART.POSES.ride, julie.look.ride), ART.POSES.flip, Math.sin(f * Math.PI));
        } else if (A.ok) { julie.act = null; if (dPl < 30) sfx.land(); }
        else {
          if (!A.ft) { if (dPl < 30) sfx.bail(); A.bx = julie.x; A.bz = julie.z; A.bh = julie.head; }
          A.ft += dt;
          const ss = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
          fall = ss(0, 0.3, A.ft); up = ss(1.1, 1.6, A.ft);
          want = ART.lerpPose(ART.POSES.crouch, CHARS.IDLE.kick(t), up);
          if (A.ft > 1.7) julie.act = null;
        }
      }
      if (!perfBoard) julie.cur = ART.lerpPose(julie.cur, want, Math.min(1, dt * 10));
      const gy = H(julie.x, julie.z) + hop;
      const base = M.mul(M.T(julie.x, gy, julie.z), M.mul(M.RY(julie.head), M.RX(-julie.pitch)));
      if (perfBoard) {
        julie.rig.pose(perfBoard.base, julie.cur, perfBoard.bm);
        julie.rig.board.mo = perfBoard.bm;
      } else if (A && !A.ok && A.ft > 0) {
        // caiu: tomba sentada e o shape escapa de cabeça pra baixo
        const ang = 1.2 * fall * (1 - up);
        const body = M.mul(M.T(julie.x, gy, julie.z), M.mul(M.RY(julie.head), M.RX(ang)));
        julie.rig.pose(body, julie.cur);
        const away = 1.5 * fall;
        julie.rig.board.mo = M.mul(M.T(A.bx + Math.sin(A.bh) * away, H(A.bx, A.bz) + 0.05, A.bz + Math.cos(A.bh) * away), M.mul(M.RY(A.bh + fall * 0.7), M.RZ(Math.PI * fall)));
      } else {
        const bm = flipM ? M.mul(base, M.mul(M.T(0, 0.12, 0), M.mul(flipM, M.T(0, -0.09, 0)))) : base;
        julie.rig.pose(base, julie.cur, bm);
        julie.rig.board.mo = bm;
      }
      // "!" rosa quando tem capítulo pra fazer com o K.F.
      const hasStep = k === "kf" && (kfStep < steps.length || replay != null) && !SA;
      jMark.hidden = !hasStep || !!PH;
      if (hasStep) jMark.mo = M.mul(M.T(julie.x, gy + 2.15, julie.z), M.RY(t * 2));
      // oferta: chegou perto da Julie parada
      // andando junto, ela só pergunta se quer parar quando vocês voltam pra pista dela
      const near = dPl < 3.4 && S.speed < 4 && S.running && !PH && !REC && !MA && !SA && !julie.act &&
        (following ? Math.hypot(S.x - JULIE_HOME[0], S.z - JULIE_HOME[1]) < 7 : julie.state === "wait" && julie.v < 0.5);
      if (near && k === "kf" && !soffer) {
        if (replay != null) soffer = { step: replay, line: steps[replay].line, title: steps[replay].title + " (de novo)" };
        else if (kfStep < steps.length) soffer = { step: kfStep, line: steps[kfStep].line, title: steps[kfStep].title };
        else soffer = { toggle: true, line: julie.follow ? "Já vou indo... amanhã a gente anda de novo?" : "Bora dar um rolê?", title: julie.follow ? "Deixar a Julie em casa" : "Andar com a Julie" };
        ui.mission && ui.mission("offer", { who: "Julie", line: soffer.line, title: soffer.title });
      } else if (!near && soffer) { soffer = null; ui.mission && ui.mission("hide"); }
      if (!SA || SA.def.kind !== "ice" || !SA.phase) sunMark.hidden = true;
      if (!SA) return;
      if (SA.def.kind === "skate") skateFrame(dt);
      else if (SA.def.kind === "ride") {
        const [x0, x1, z0, z1] = SA.def.to;
        ui.mission && ui.mission("tick", { title: SA.def.title });
        if (S.x > x0 && S.x < x1 && S.z > z0 && S.z < z1 && Math.hypot(S.x - julie.x, S.z - julie.z) < 20) storyStepDone();
      } else if (SA.def.kind === "ice") {
        const sv = L.sorveteria || [15.5, 42.4];
        if (!SA.phase) {
          if (!poffer) ui.mission && ui.mission("tick", { title: "Leve a Julie na Sorveteria Pinguim e peça dois de flocos" });
        } else {
          ui.mission && ui.mission("tick", { title: "Vá com a Julie até o lugar marcado na rampa grande" });
          sunMark.hidden = false; sunMark.mo = M.mul(M.T(SUNSPOT[0], H(SUNSPOT[0], SUNSPOT[1]) + 0.02, SUNSPOT[1]), M.RY(t * 0.8));
          coneAt(cones[0], (() => { const h = handAndHead(); return h && h.hand; })());
          coneAt(cones[1], handOf(julie.rig, julie.look, "F"));
          if (Math.hypot(S.x - SUNSPOT[0], S.z - SUNSPOT[1]) < 2.2 && S.mode === "ground" && S.speed < 6 && dPl < 22) {
            sunMark.hidden = true;
            const def = SA.def, rp = SA.replay;
            SA = null;
            ui.mission && ui.mission("hide");
            cones.forEach((o) => (o.hidden = true));
            if (!CUT_ON.sorvete || !playCut("sorvete", () => { SA = { def, replay: rp }; storyStepDone(); })) { SA = { def, replay: rp }; storyStepDone(); }
          }
        }
      } else if (SA.def.kind === "score") {
        SA.left -= S.running ? dt : 0;
        ui.mission && ui.mission("tick", { title: SA.def.title, prog: `${fmt(SA.pts)}/${fmt(SA.def.pts)}`, left: SA.left });
        if (SA.left <= 0) { say("NÃO DEU! fala com a Julie e tenta de novo", 2.6, true); sfx.nocan(); ui.mission && ui.mission("fail", { title: SA.def.title }); SA = null; }
      }
    }
    // ---------- cutscene (estilo PS1/PS2): barras pretas, cortes de câmera e poses mais vivas ----------
    let CUT = null;
    // por enquanto só a cena do pôr do sol (sorvete) toca dentro da história; as outras passam pelo menu (pra revisar)
    const CUT_ON = { sorvete: true };
    const ez = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    const STD = (o) => Object.assign({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.02, twist: 0.05, hy: 0, hp: 0.02, hF: [0.02, 0.97, 0.3], hB: [0.02, 0.97, -0.3], lf: 0, lb: 0 }, o);
    // poses do K.F. e da Julie (peito pra +x; mão da frente em +z)
    const KP = {
      stand: (t) => STD({ py: 0.94 + Math.sin(t * 2.2) * 0.006, hy: Math.sin(t * 0.9) * 0.08 }),
      scratch: (t) => STD({ lean: 0.06, twist: 0.15, hy: 0.25 + Math.sin(t * 6) * 0.05, hp: 0.14, hF: [-0.1, 1.74 + Math.sin(t * 14) * 0.025, 0.16] }),
      proud: (t) => STD({ py: 0.95, lean: -0.12, twist: 0, hy: -0.05, hp: -0.18 + Math.sin(t * 3) * 0.02, hF: [-0.02, 1.0, 0.33], hB: [-0.02, 1.0, -0.33] }),
      recoil: (t) => STD({ px: -0.06, py: 0.93, lean: -0.14, twist: -0.4, hy: 0.35, hp: 0.05, hF: [0.12, 1.36, -0.1] }),
      laugh: (t) => STD({ py: 0.94 + Math.abs(Math.sin(t * 12)) * 0.015, lean: 0.14, twist: 0.1, hy: 0.1, hp: -0.18 + Math.sin(t * 12) * 0.07, hF: [0.2, 1.05, 0.14] }),
      wave: (t) => STD({ twist: 0.1, hp: -0.06, hF: [0.12, 1.9, 0.4 + Math.sin(t * 11) * 0.17] }),
    };
    const JPc = {
      cross: (t) => STD({ py: 0.94 + Math.sin(t * 2) * 0.008, lean: -0.05, twist: 0.12 + Math.sin(t * 1.5) * 0.05, hy: -0.18, hp: -0.1, hF: [0.24, 1.24, -0.07], hB: [0.24, 1.2, 0.07] }),
      shrug: (t) => STD({ py: 0.96, lean: 0.02, twist: 0.05, hy: 0.28, hp: 0.14, hF: [0.3, 1.14, 0.5], hB: [0.3, 1.14, -0.5] }),
      // risada: primeiro joga a cabeça pra trás com a mão na boca, depois dobra de rir
      laugh: (t) => t < 0.9
        ? STD({ py: 0.95 + Math.abs(Math.sin(t * 14)) * 0.02, lean: -0.2, twist: 0.1, hy: 0.1, hp: -0.5 + Math.sin(t * 14) * 0.06, hF: [0.22, 1.02, 0.12], hB: [0.3, 1.52, -0.04] })
        : STD({ py: 0.84 + Math.abs(Math.sin(t * 16)) * 0.03, lean: 0.72 + Math.sin(t * 16) * 0.09, twist: 0.2, hy: 0.2, hp: 0.45 + Math.sin(t * 16) * 0.1, hF: [0.42, 0.72, 0.16], hB: [0.44, 0.76, -0.14], lf: 0.04 }),
      punch: (t) => { const k = Math.sin(Math.min(1, t / 0.32) * Math.PI); return STD({ lean: 0.1 + 0.18 * k, twist: -0.1 - 0.3 * k, hy: -0.1, hp: 0.05, hF: [0.25 + 0.5 * k, 1.3 + 0.08 * k, 0.18], hB: [0.1, 1.0, -0.3] }); },
      point: (t) => STD({ py: 0.94 + Math.abs(Math.sin(t * 4)) * 0.01, lean: 0.08, twist: -0.15, hy: -0.12, hp: 0.12, hF: [0.64, 1.42, 0.12], hB: [-0.02, 0.98, -0.32] }),
      wave: (t) => STD({ twist: 0.2, hy: 0.15, hp: 0.05, hF: [0.1, 1.86, 0.38 + Math.sin(t * 12) * 0.17] }),
    };
    const SCENES = {
      game: () => {
        const K = [5.6, 15.0], J = [7.8, 15.8];
        const dl = Math.hypot(J[0] - K[0], J[1] - K[1]), d = [(J[0] - K[0]) / dl, (J[1] - K[1]) / dl], pp = [-d[1], d[0]];
        const M = [(K[0] + J[0]) / 2, (K[1] + J[1]) / 2];
        const at3 = (b, a, s, y) => [b[0] + d[0] * a + pp[0] * s, y, b[1] + d[1] * a + pp[1] * s];
        return {
          K, J, d,
          shots: [
            { dur: 4.4, who: "Julie", text: "Tá bom, tá bom... você ganhou. Mas foi sorte, hein!",
              cam: (u) => ({ eye: at3(M, -1.6 + u * 1.2, 5.2 - u * 0.6, 1.9), at: at3(M, 0, 0, 1.05), fov: 0.85 }),
              kf: (t) => KP.stand(t), ju: (t) => (t < 1.8 ? JPc.cross(t) : JPc.shrug(t)) },
            { dur: 3.4, who: "K.F.", text: "Sorte? Isso aí se chama talento.",
              cam: (u) => ({ eye: at3(J, 1.1, 0.55, 1.62), at: at3(K, 0, -0.1 + u * 0.05, 1.55), fov: 0.66 - u * 0.04 }),
              kf: (t) => (t < 1.5 ? KP.scratch(t) : KP.proud(t)), ju: (t) => JPc.cross(t) },
            { dur: 4.0, who: "Julie", text: "Hahaha! Você é muito convencido, sabia?",
              cam: (u) => ({ eye: at3(J, -1.8, 0.5, 1.3 + u * 0.05), at: at3(J, 0, 0, 1.0), fov: 0.74 }),
              kf: (t) => KP.proud(t), ju: (t) => JPc.laugh(t) },
            { dur: 3.8, who: "Julie", text: "Mas até que você anda bem, tubarão.",
              cam: (u) => ({ eye: at3(M, 0.3 - u * 0.5, 3.3, 1.4), at: at3(M, 0, 0, 1.08), fov: 0.75 }),
              kf: (t) => (t < 0.25 ? KP.proud(t) : t < 1.4 ? KP.recoil(t) : KP.laugh(t)), ju: (t) => (t < 0.9 ? JPc.punch(t) : JPc.point(t)) },
            { dur: 4.6, who: "Julie", text: "Amanhã tem mais. Não se atrasa!",
              cam: (u) => ({ eye: at3(K, -1.7, 0.7, 1.6), at: at3(J, 1 + u * 3.5, 0, 1.0), fov: 0.8 }),
              kf: (t) => (t < 1.2 ? KP.stand(t) : KP.wave(t)), ju: (t) => (t < 1.0 ? JPc.wave(t) : null),
              jmove: (t) => (t < 1.0 ? null : { a: Math.pow((t - 1.0) / 3.6, 1.3) * 9 }) },
          ],
        };
      },
    };
    // sentados na borda da rampa grande, de frente pra pista (pôr do sol atrás da cidade)
    const SIT = (o) => STD(Object.assign({ stand: 0, px: -0.04, py: 0.6, lean: -0.06, twist: 0, hy: 0, hp: 0.06, hF: [0.3, 0.66, 0.2], hB: [0.12, 0.62, -0.3], lf: -0.12, lb: -0.06, fxF: 0.44, fxB: 0.4 }, o));
    SCENES.sorvete = () => {
      const RAD = L.RAD || 3.2, ZC = 28.32, Y = RAD - 0.5;
      return {
        K: [-0.34, ZC], J: [0.34, ZC], d: [1, 0], ky: Y, jy: Y, kHead: Math.PI / 2, jHead: Math.PI / 2, ear: true, sit: true,
        shots: [
          { dur: 4.6, who: "Julie", text: "Flocos é o melhor sabor que existe. Nem tenta discutir.",
            cam: (u) => ({ eye: [1.2 - u * 0.9, 1.5 + u * 0.2, 23.2], at: [0, RAD + 0.4, ZC], fov: 0.6 }), cones: 1,
            kf: (t) => SIT({ hF: [0.24, 1.38 + Math.max(0, Math.sin(t * 2.2)) * 0.12, 0.1], hy: 0.15 }), ju: (t) => SIT({ hF: [0.24, 1.34 + Math.max(0, Math.sin(t * 2.6 + 1)) * 0.1, 0.08], hy: -0.2, hp: 0.1 }) },
          { dur: 3.6, who: "K.F.", text: "Ei... escuta essa aqui.",
            cam: (u) => ({ eye: [-0.9, RAD + 1.45, ZC - 1.6], at: [-0.34, RAD + 0.75, ZC], fov: 0.62 }), cones: 1,
            kf: (t) => { const k = Math.min(1, t / 1.4), e = k * k * (3 - 2 * k); return SIT({ hF: [0.08 + e * 0.26, 1.62 - e * 0.42, 0.26 + e * 0.12], hy: 0.35, hp: 0.12 }); }, ju: (t) => SIT({ hF: [0.24, 1.3, 0.08], hy: -0.35 }) },
          { dur: 4.4, who: "Julie", text: "...ah, essa eu conheço.", kfEar: 1, juEar: 1, cable: 1, music: 1,
            cam: (u) => ({ eye: [0.15, RAD + 1.0, ZC - 1.35], at: [0, RAD + 0.88, ZC + 0.05], fov: 0.64 }),
            kf: (t) => SIT({ hB: [0.3, 0.66, -0.2], hF: [0.3 - Math.min(1, t / 1.2) * 0.1, 0.9, 0.32], hy: 0.45, hp: 0.12 }), ju: (t) => SIT({ hB: [0.02, 1.36, -0.24], hy: -0.3, hp: 0.15 }) },
          { dur: 3.6, who: "", text: "♪ ♪ ♪", kfEar: 1, juEar: 1, cable: 1, lean: 1,
            cam: (u) => ({ eye: [0.55 - u * 0.15, RAD + 1.05, ZC - 2.3 + u * 0.2], at: [-0.04, RAD + 0.82, ZC], fov: 0.66 }) },
          { dur: 5.4, who: "", text: "♪ ♪ ♪", kfEar: 1, juEar: 1, cable: 1, lean: 2,
            cam: (u) => ({ eye: [0.4 + u * 0.4, RAD + 1.6 + u * 0.9, ZC + 3.2 + u * 2.4], at: [0, RAD + 0.7, ZC - 4], fov: 0.86 }) },
        ],
      };
    };
    function playCut(key, onEnd) {
      if (CUT || !SCENES[key] || lookKey() !== "kf") return false;
      const sc = SCENES[key]();
      CUT = { sc, i: -1, t: 0, onEnd, eye: cam.eye.slice(), at: cam.at.slice(), fov: 0.8, kfPose: null };
      if (PH) photoOff();
      if (REC) recStop();
      julie.perf = null; julie.act = null; julie.follow = false;
      Object.assign(S, { x: sc.K[0], z: sc.K[1], y: sc.ky ?? H(sc.K[0], sc.K[1]), speed: 0, mode: "ground", air: null, grind: null, man: null, hop: null, fakie: false, head: sc.kHead ?? Math.atan2(sc.d[0], sc.d[1]) - Math.PI / 2 });
      julie.x = sc.J[0]; julie.z = sc.J[1]; julie.head = sc.jHead ?? Math.atan2(-sc.d[0], -sc.d[1]) - Math.PI / 2;
      if (sc.ear && !EAR) { EAR = { kf: ART.makeRig(Rn, ART.LOOKS.kf_ear), ju: ART.makeRig(Rn, ART.LOOKS.julie_ear), kfN: ART.makeRig(Rn, ART.LOOKS.kf) }; objs.push(EAR.kf.objs[0], EAR.ju.objs[0], EAR.kfN.objs[0]); }
      if (EAR) EAR.kf.objs[0].hidden = EAR.ju.objs[0].hidden = EAR.kfN.objs[0].hidden = true;
      if (sc.sit) rig.board.hidden = julie.rig.board.hidden = true;
      if (soffer) { soffer = null; }
      ui.mission && ui.mission("hide");
      ui.cut && ui.cut("start");
      if (RADIO_ && RADIO_.special && !sc.ear) RADIO_.special("juntos");
      return true;
    }
    function endCut() {
      const c = CUT;
      CUT = null;
      ui.cut && ui.cut("end");
      julie.state = "go";
      if (EAR) EAR.kf.objs[0].hidden = EAR.ju.objs[0].hidden = EAR.kfN.objs[0].hidden = true;
      rig.objs[0].hidden = false; rig.board.hidden = false; julie.rig.board.hidden = false;
      cones.forEach((o) => (o.hidden = true)); cable.forEach((o) => (o.hidden = true));
      if (c && c.sc.sit) { S.y = H(S.x, S.z); S.z -= 2.5; S.y = H(S.x, S.z); julie.z -= 2.5; }
      if (RADIO_ && RADIO_.special && !julie.follow) RADIO_.special(null);
      if (c && c.onEnd) c.onEnd();
    }
    function cutFrame(dt, t) {
      const C = CUT, shots = C.sc.shots;
      C.t += dt;
      let acc = 0, i = 0;
      while (i < shots.length && C.t > acc + shots[i].dur) { acc += shots[i].dur; i++; }
      if (i >= shots.length) return endCut();
      const sh = shots[i], lt = C.t - acc, u = lt / sh.dur;
      if (i !== C.i) { C.i = i; ui.cut && ui.cut("line", { who: sh.who, text: sh.text, n: i }); }
      const cv = sh.cam(u);
      C.eye = cv.eye; C.at = cv.at; C.fov = cv.fov;
      if (sh.lean) {
        // com calma: os dois lado a lado, curtindo o som e balançando a cabeça (sem deitar no ombro)
        const k = sh.lean === 2 ? 1 : Math.min(1, Math.max(0, (lt - 0.5) / 1.6)), e = k * k * (3 - 2 * k), bob = Math.sin(lt * 4.2) * 0.04 * e;
        sh.jx = () => 0.34 - 0.03 * e;
        sh.kf = (t) => SIT({ hy: 0.06 + 0.05 * e, hp: 0.04 + bob, hr: 0.03 * e, twist: 0.04 });
        sh.ju = (t) => SIT({ roll: -0.04 * e, lean: -0.03, hy: -0.08 * e, hp: 0.02 * e - bob, hr: -0.06 * e, hB: [0.22, 0.72, -0.22], hF: [0.3, 0.66, 0.2] });
      }
      C.kfPose = sh.kf(lt);
      const sc = C.sc;
      if (sh.music && !C.musicOn) { C.musicOn = true; if (RADIO_ && RADIO_.special) RADIO_.special("juntos"); }
      // K.F. com o fone de botão (rig só da cena) ou o normal
      if (sc.sit && EAR) {
        // cena sentada: K.F. é um boneco só da cena (com ou sem o fone grande)
        rig.objs[0].hidden = true; rig.board.hidden = true;
        const kr0 = sh.kfEar ? EAR.kf : EAR.kfN;
        EAR.kf.objs[0].hidden = kr0 !== EAR.kf; EAR.kfN.objs[0].hidden = kr0 !== EAR.kfN;
        C.kfCur = ART.lerpPose(C.kfCur || C.kfPose, C.kfPose, Math.min(1, dt * 12));
        C.kfCur.stand = C.kfPose.stand; C.kfCur.hr = C.kfPose.hr || 0; C.kfCur.roll = C.kfPose.roll || 0;
        const kb = M.mul(M.T(S.x, S.y, S.z), M.RY(S.head));
        kr0.pose(kb, C.kfCur, kb);
      } else {
        rig.objs[0].hidden = false; if (EAR) EAR.kf.objs[0].hidden = true;
        if (sc.sit) rig.board.hidden = true;
      }
      // Julie
      let jp = sh.ju(lt);
      const mv = sh.jmove && sh.jmove(lt);
      let base;
      if (mv) {
        const d = C.sc.d, J = C.sc.J;
        julie.x = J[0] + d[0] * mv.a; julie.z = J[1] + d[1] * mv.a;
        julie.head = angTo(julie.head, Math.atan2(d[0], d[1]), Math.min(1, dt * 8));
        jp = Object.assign({}, ART.POSES.ride, julie.look.ride);
      }
      if (sh.jx) julie.x = sh.jx(lt);
      else if (sc.sit) julie.x = sc.J[0];
      julie.cur = ART.lerpPose(julie.cur, jp || julie.cur, Math.min(1, dt * 12));
      if (jp) { julie.cur.hr = jp.hr || 0; julie.cur.roll = jp.roll || 0; julie.cur.stand = jp.stand; for (const k of ["fxF", "fxB"]) if (k in jp) julie.cur[k] = jp[k]; }
      base = M.mul(M.T(julie.x, sc.jy ?? H(julie.x, julie.z), julie.z), M.RY(julie.head));
      const jr = sh.juEar && EAR ? EAR.ju : julie.rig;
      julie.rig.objs[0].hidden = jr !== julie.rig;
      julie.rig.board.hidden = !!sc.sit;
      if (EAR) EAR.ju.objs[0].hidden = jr === julie.rig;
      jr.pose(base, julie.cur, base);
      if (!sc.sit) julie.rig.board.mo = base;
      jMark.hidden = true;
      // casquinhas nas mãos e o fio do fone ligando os dois
      const kr = sc.sit && EAR ? (sh.kfEar ? EAR.kf : EAR.kfN) : rig, kl = look;
      if (sh.cones) { coneAt(cones[0], handOf(kr, kl, "F")); coneAt(cones[1], handOf(jr, julie.look, "F")); }
      else cones.forEach((o) => (o.hidden = true));
      if (sh.cable && EAR && EAR.kf.F && EAR.ju.F) {
        const ks = (ART.LOOKS.kf_ear.scale || 1), js = (julie.look.scale || 1);
        const a = M.pt(EAR.kf.F[CHARS.BONE.head], [0.03 * ks, 0.19 * ks, 0.255 * ks]);
        const b = M.pt(EAR.ju.F[CHARS.BONE.head], [0.03 * js, 0.19 * js, -0.14 * js]);
        const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.2, (a[2] + b[2]) / 2 - 0.1];
        cable[0].mo = lineM(a, mid); cable[1].mo = lineM(mid, b);
        cable.forEach((o) => (o.hidden = false));
      } else cable.forEach((o) => (o.hidden = true));
    }
    function acceptStory() {
      if (!soffer) return false;
      const o = soffer;
      soffer = null;
      if (o.toggle) {
        julie.follow = !julie.follow;
        if (RADIO_ && RADIO_.special) RADIO_.special(julie.follow ? "juntos" : null);
        ui.mission && ui.mission("hide");
        say(julie.follow ? "A JULIE TÁ ANDANDO COM VOCÊ" : "TCHAU, JULIE!", 1.8, true);
        return true;
      }
      const def = STORY.kf[o.step];
      SA = { def, pts: 0, left: def.time || 0, replay: replay != null };
      if (def.kind === "skate") SA.g = { round: 1, pl: 0, ju: 0, phase: "jprep", t: 1.5, att: null };
      if (def.kind === "ride" || def.kind === "ice") { julie.follow = true; if (RADIO_ && RADIO_.special) RADIO_.special("juntos"); }
      sfx.beep();
      ui.mission && ui.mission("start", { title: def.title });
      return true;
    }
    const RADIO_ = typeof RADIO !== "undefined" ? RADIO : null;

    // ---------- clima: hora do dia e chuva ----------
    // paletas por hora (0 = fim de tarde, ciclo completo em CYCLE segundos)
    const SKY = [
      { t: 0.0, sun: [-0.45, 0.78, 0.42], top: 0x1f78ff, mid: 0x6cc4ff, hz: 0xffe2b0, fog: 0xf3e2cf, shade: 0x8f7fd6, amb: [1, 1, 1], night: 0 },
      { t: 0.22, sun: [-0.8, 0.3, 0.45], top: 0x3550c0, mid: 0xf08f78, hz: 0xffb46e, fog: 0xf2bf9c, shade: 0x7a62b8, amb: [1.02, 0.9, 0.84], night: 0 },
      { t: 0.32, sun: [-0.85, 0.16, 0.4], top: 0x241f6e, mid: 0xb4588c, hz: 0xff8a5c, fog: 0xb07a8c, shade: 0x5a4a9a, amb: [0.78, 0.66, 0.78], night: 0.35 },
      { t: 0.42, sun: [0.42, 0.72, -0.3], top: 0x080c28, mid: 0x18225a, hz: 0x3c3474, fog: 0x1e2250, shade: 0x2c3170, amb: [0.34, 0.38, 0.64], night: 1 },
      { t: 0.8, sun: [0.42, 0.72, -0.3], top: 0x080c28, mid: 0x18225a, hz: 0x3c3474, fog: 0x1e2250, shade: 0x2c3170, amb: [0.34, 0.38, 0.64], night: 1 },
      { t: 0.9, sun: [0.8, 0.22, -0.4], top: 0x3d5ccc, mid: 0xf3b6c8, hz: 0xffd6ae, fog: 0xf0cfc6, shade: 0x8676c6, amb: [0.86, 0.82, 0.9], night: 0.2 },
      { t: 1.0, sun: [-0.45, 0.78, 0.42], top: 0x1f78ff, mid: 0x6cc4ff, hz: 0xffe2b0, fog: 0xf3e2cf, shade: 0x8f7fd6, amb: [1, 1, 1], night: 0 },
    ].map((k) => ({ ...k, sun: V.norm(k.sun), top: hex(k.top), mid: hex(k.mid), hz: hex(k.hz), fog: hex(k.fog), shade: hex(k.shade) }));
    const CYCLE = 480;
    // hora fixa de cada modo: dia, pôr do sol (dourado), noite
    const TOD = { dia: 0.02, tarde: 0.25, noite: 0.6 };
    const ATM = { mode: opt.time || "tarde", rainMode: opt.rain || "off", tod: TOD[opt.time || "tarde"] ?? 0.25, rain: 0, rainT: 0, raining: false, nextW: 40 };
    const lerpA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const allLights = L.lights;
    let lightT = 0;
    // chuva: riscos finos num bloco que acompanha a câmera e desce em loop
    const RAIN_H = 14, RAIN_W = 34;
    const rainM = new Mesh();
    {
      const R = ART.rng(77), col = [0.78, 0.84, 0.98];
      for (let i = 0; i < 900; i++) {
        const x = (R() - 0.5) * RAIN_W, z = (R() - 0.5) * RAIN_W, y = R() * RAIN_H, len = 0.45 + R() * 0.35;
        const a = [x, y, z], b = [x + 0.05, y + len, z + 0.03], w = 0.008;
        rainM.quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], col, 2);
        rainM.quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], col, 2);
      }
    }
    const rainG = Rn.upload(rainM, { outline: false });
    const rainO = [add(rainG, M.I(), { hidden: true }), add(rainG, M.I(), { hidden: true })];
    function atmos(dt, t) {
      if (ATM.mode === "ciclo") ATM.tod = (ATM.tod + dt / CYCLE) % 1;
      else {
        const want = TOD[ATM.mode] ?? 0.25;
        ATM.tod += (want - ATM.tod) * Math.min(1, dt * 1.5);
      }
      // chuva às vezes: troca o tempo de tempos em tempos
      if (ATM.rainMode === "auto") {
        ATM.nextW -= dt;
        if (ATM.nextW <= 0) { ATM.raining = !ATM.raining && Math.random() < 0.6; ATM.nextW = ATM.raining ? 70 + Math.random() * 60 : 90 + Math.random() * 90; }
      } else ATM.raining = ATM.rainMode === "on";
      ATM.rain += ((ATM.raining ? 1 : 0) - ATM.rain) * Math.min(1, dt * 0.35);
      scene.wet += ((ATM.rain > 0.3 ? 1 : 0) - scene.wet) * Math.min(1, dt * (ATM.rain > 0.3 ? 0.18 : 0.05));
      let i = 0;
      while (i < SKY.length - 2 && SKY[i + 1].t <= ATM.tod) i++;
      const A = SKY[i], B = SKY[i + 1], k0 = (ATM.tod - A.t) / Math.max(1e-4, B.t - A.t), k = k0 * k0 * (3 - 2 * k0);
      const r = ATM.rain;
      const grey = (c, g) => lerpA(c, [g, g, g * 1.06], r * 0.55);
      scene.sun = V.norm(lerpA(A.sun, B.sun, k));
      const nt = A.night + (B.night - A.night) * k;
      scene.top = grey(lerpA(A.top, B.top, k), 0.42 - nt * 0.3);
      scene.mid = grey(lerpA(A.mid, B.mid, k), 0.6 - nt * 0.45);
      scene.hz = grey(lerpA(A.hz, B.hz, k), 0.7 - nt * 0.5);
      scene.fog = grey(lerpA(A.fog, B.fog, k), 0.66 - nt * 0.5);
      scene.shade = lerpA(A.shade, B.shade, k);
      scene.amb = lerpA(A.amb, B.amb, k).map((v) => v * (1 - r * 0.18));
      scene.night = Math.min(1, nt + r * 0.25);
      scene.fogd = 0.0046 * (1 + r * 1.6);
      // postes mais próximos da câmera (o shader ilumina até 24)
      lightT -= dt;
      if (lightT <= 0 && scene.night > 0.01) {
        lightT = 0.3;
        const e = cam.eye;
        const near = allLights.map((p) => [p, (p[0] - e[0]) ** 2 + (p[2] - e[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 24);
        scene.lights = new Float32Array(near.length * 3);
        near.forEach(([p], j) => scene.lights.set(p, j * 3));
      }
      const on = r > 0.04;
      const e = cam.eye, fall = (t * 16) % RAIN_H;
      rainO.forEach((o, j) => { o.hidden = !on; o.mo = M.T(e[0], e[1] - RAIN_H * 0.7 - fall + j * RAIN_H, e[2]); });
      if (ac && rainN) rainN.gain.setTargetAtTime(r * 0.11, ac.currentTime, 0.3);
    }

    // ---------- estado ----------
    const S = {
      mode: "ground", x: 0, y: 0, z: 14, head: Math.PI, speed: 0, vy: 0, vx: 0, vz: 0, fakie: false,
      air: null, grind: null, man: null, hop: null, bailT: 0, charge: 0, charging: false, landT: 0,
      combo: [], grace: 0, graceRevert: 0, revertOK: 0, special: 0, specialOn: false,
      score: 0, time: 120, run: "free", running: false, over: false, endWait: 0,
      cans: 2, tags: 0, letters: [], gapsFound: {}, bal: 0, balV: 0, balT: 0,
      msg: "", msgT: 0, msgBig: false, pitch: 0, camYaw: Math.PI, pushPh: 0, needCanT: 0, lastLand: "",
      bestCombo: 0,
    };
    let goals = {};
    try { goals = JSON.parse(localStorage.getItem("plaza2001-metas") || "{}"); } catch (e) {}
    const saveGoals = () => { try { localStorage.setItem("plaza2001-metas", JSON.stringify(goals)); } catch (e) {} };
    function goal(id) {
      if (goals[id]) return;
      goals[id] = 1;
      saveGoals();
      const g = GOALS.find((x) => x.id === id);
      ui.goal && ui.goal(g.t);
      sfx.goal();
    }

    // ---------- entrada ----------
    const keys = {};
    const edge = {};
    const lastTap = { up: -9, down: -9 };
    let clock = 0;
    function press(k, v) {
      if (v && !keys[k]) {
        edge[k] = true;

      }
      keys[k] = v;
      if (k === "jump" && !v) edge.jumpUp = true;
    }
    const dirKey = () => (keys.up ? "up" : keys.down ? "down" : keys.left ? "left" : keys.right ? "right" : "none");

    // ---------- som ----------
    let ac = null, sfxOut = null, musOut = null, music = null, roll = null, grindN = null, rainN = null;
    const sfx = {};
    function initAudio() {
      if (ac) return;
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const comp = ac.createDynamicsCompressor();
      comp.connect(ac.destination);
      sfxOut = ac.createGain();
      sfxOut.gain.value = 0.6;
      sfxOut.connect(comp);
      musOut = ac.createGain();
      musOut.gain.value = 0.3;
      musOut.connect(comp);
      music = MUSIC(ac, musOut);
      const nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q) => {
        const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = nb;
        s.loop = true;
        fl.type = type;
        fl.frequency.value = f;
        fl.Q.value = q;
        g.gain.value = 0;
        s.connect(fl).connect(g).connect(sfxOut);
        s.start();
        return g;
      };
      roll = loop("lowpass", 420, 0.7);
      rainN = loop("bandpass", 2400, 0.35);
      grindN = loop("bandpass", 2600, 3);
      const tone = (f0, f1, dur, v, type = "triangle", delay = 0) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(sfxOut);
        o.start(t);
        o.stop(t + dur + 0.02);
      };
      const hiss = (dur, v, f = 5000) => {
        const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
        s.buffer = nb;
        fl.type = "highpass";
        fl.frequency.value = f;
        g.gain.setValueAtTime(v, t);
        g.gain.linearRampToValueAtTime(v * 0.7, t + dur * 0.8);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        s.connect(fl).connect(g).connect(sfxOut);
        s.start(t);
        s.stop(t + dur);
      };
      Object.assign(sfx, {
        pop: () => { tone(900, 200, 0.04, 0.25, "square"); tone(160, 60, 0.12, 0.35, "sine"); },
        land: () => { tone(120, 50, 0.16, 0.45, "sine"); hiss(0.06, 0.08, 2000); },
        bail: () => { tone(200, 40, 0.5, 0.4, "sawtooth"); hiss(0.3, 0.15, 800); },
        bump: () => tone(110, 70, 0.1, 0.3, "square"),
        flip: () => hiss(0.05, 0.05, 3000),
        can: () => { tone(880, 1760, 0.12, 0.18); tone(1320, 2640, 0.14, 0.14, "triangle", 0.07); },
        letter: () => { [0, 4, 7, 12].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 523 * Math.pow(2, n / 12), 0.1, 0.15, "square", i * 0.06)); },
        spray: () => { hiss(0.9, 0.22, 3500); tone(1200, 1200, 0.05, 0.1, "square"); },
        combo: (big) => { tone(660, 990, 0.12, 0.15, "triangle"); if (big) tone(990, 1480, 0.18, 0.15, "triangle", 0.08); },
        special: () => [0, 4, 7, 11, 14].forEach((n, i) => tone(440 * Math.pow(2, n / 12), 880 * Math.pow(2, n / 12), 0.2, 0.12, "sawtooth", i * 0.05)),
        goal: () => [0, 7, 12, 16, 19].forEach((n, i) => tone(392 * Math.pow(2, n / 12), 392 * Math.pow(2, n / 12), 0.18, 0.16, "square", i * 0.09)),
        nocan: () => tone(300, 200, 0.15, 0.15, "square"),
        snap: () => { tone(2600, 1800, 0.03, 0.12, "square"); hiss(0.07, 0.2, 4500); tone(900, 600, 0.05, 0.08, "square", 0.08); },
        beep: () => tone(1760, 1760, 0.09, 0.1, "sine"),
      });
    }
    for (const k of ["pop", "land", "bail", "bump", "flip", "can", "letter", "spray", "combo", "special", "goal", "nocan", "snap", "beep"]) sfx[k] = () => {};

    // ---------- combo ----------
    const say = (t, d = 1.6, big = false) => { S.msg = t; S.msgT = d; S.msgBig = big; };
    function addTrick(name, pts) {
      emit("trick", { name });
      const rep = S.combo.filter((c) => c.name === name).length;
      const p = Math.round(pts * Math.pow(0.6, rep));
      S.combo.push({ name, pts: p });
    }
    const comboBase = () => S.combo.reduce((s, c) => s + c.pts, 0);
    function commit() {
      if (!S.combo.length) return;
      const tot = comboBase() * S.combo.length;
      emit("combo", { pts: tot, names: S.combo.map((c) => c.name) });
      S.score += tot;
      S.bestCombo = Math.max(S.bestCombo, tot);
      const lbl = tot >= 15000 ? "INSANO!!" : tot >= 5000 ? "IRADO!" : tot >= 1500 ? "BOA!" : "";
      say(`${lbl ? lbl + "  " : ""}+${tot.toLocaleString("pt-BR")}`, 1.8, tot >= 1500);
      sfx.combo(tot >= 1500);
      if (!S.specialOn) {
        S.special = Math.min(1, S.special + tot / 3500);
        if (S.special >= 1) {
          S.specialOn = true;
          sfx.special();
          say("ESPECIAL PRONTO! aperte E", 1.8, true);
        }
      }
      if (tot >= 5000) goal("combo5");
      if (tot >= 15000) goal("combo15");
      if (S.run === "session" && S.score >= 30000) goal("score");
      S.combo = [];
      S.grace = 0;
    }
    function bail(why) {
      emit("bail", {});
      S.mode = "bail";
      S.bailT = 1.5;
      S.combo = [];
      S.grace = 0;
      S.air = null;
      S.grind = null;
      S.man = null;
      S.hop = null;
      S.special = 0;
      S.specialOn = false;
      const sp = S.mode === "air" ? Math.hypot(S.vx || 0, S.vz || 0) : S.speed;
      S.bailBoard = { x: S.x, y: S.y, z: S.z, vx: Math.sin(S.head) * sp * 0.9, vz: Math.cos(S.head) * sp * 0.9, vy: 2.5 + sp * 0.15, r: 0 };
      S.bailHead = S.head;
      S.bailT = 1.9;
      S.bailV = Math.max(1.2, sp * 0.7);
      S.bailRoll = Math.random() < 0.5 ? -1 : 1;
      S.bailY = S.y;
      say(why || "TOMBO!", 1.3, true);
      sfx.bail();
    }

    // ---------- corrimãos ----------
    function railNear(x, y, z, hr, below, above) {
      let best = null;
      for (const r of L.rails) {
        const dx = r.b[0] - r.a[0], dz = r.b[2] - r.a[2], L2 = dx * dx + dz * dz;
        let t = ((x - r.a[0]) * dx + (z - r.a[2]) * dz) / L2;
        if (t < 0.01 || t > 0.99) continue;
        const px = r.a[0] + dx * t, pz = r.a[2] + dz * t, py = r.a[1] + (r.b[1] - r.a[1]) * t;
        const d = Math.hypot(x - px, z - pz);
        const dy = y - py;
        if (d < hr && dy > -below && dy < above) {
          const sc = d + Math.abs(dy) * 0.5;
          if (!best || sc < best.sc) best = { r, t, sc, p: [px, py, pz] };
        }
      }
      return best;
    }
    function startGrind(n, dirName) {
      const r = n.r;
      const d3 = V.sub(r.b, r.a), len = V.len(d3);
      const hv = [Math.sin(S.head), Math.cos(S.head)];
      const sgn = hv[0] * d3[0] + hv[1] * d3[2] >= 0 ? 1 : -1;
      // pousar no grind no meio de um flip = tombo
      if (S.air && S.air.flip && S.air.flip.t > 0.32 && S.air.flip.t < 0.6) return bail();
      finishAir(false);
      let name = grName(dirName) || grName("none");
      if (r.kind === "wire") name = "Fio: " + name;
      if (r.kind === "coping" && dirName === "none") name = "Lip 50-50";
      S.mode = "grind";
      S.grind = { r, t: n.t, sgn, len, name, el: 0, startT: n.t, type: dirName, special: false };
      emit("grind", { rail: r.name || r.kind, name });
      S.speed = Math.max(S.speed, 4.2);
      S.bal = (Math.random() - 0.5) * 0.2;
      S.balV = 0;
      S.balT = 0;
      S.y = n.p[1];
      if (r.kind === "wire" && !S.gapsFound["FIO NO CÉU"]) { gapHit("FIO NO CÉU", 750); goal("fio"); }
      else if (r.kind === "wire") gapHit("FIO NO CÉU", 750);
      sfx.land();
    }
    function endGrindTrick() {
      const g = S.grind;
      const base = g.special ? 800 : 100;
      const rate = g.special ? 450 : 150;
      addTrick(g.special ? "Faísca Longa" : g.name, base + g.el * rate);
      if (g.r.stair && Math.abs(g.t - g.startT) > 0.8) gapHit("CORRIMÃO INTEIRO", 250);
    }
    function gapHit(name, pts) {
      emit("gap", { name });
      addTrick("GAP: " + name, pts);
      if (!S.gapsFound[name]) {
        S.gapsFound[name] = 1;
        if (Object.keys(S.gapsFound).length >= 4) goal("gaps");
      }
    }

    function startPlant(qq) {
      const a = S.air;
      if (a.grab) { addTrick(a.grab.name, 150 + Math.round(a.grab.t * 260)); a.grab = null; }
      S.mode = "plant";
      S.plant = { t: 0, dur: 1.2, cop: [S.x, L.RAD, qq.q.zLip], y0: S.y, head0: a.vert.head0 };
      S.air = null;
      S.vy = 0;
      sfx.land();
    }
    // ---------- ar ----------
    function goAir(vy, vx, vz, vert) {
      S.mode = "air";
      S.vy = vy;
      S.vx = vx;
      S.vz = vz;
      S.air = { t: 0, spin: 0, spinV: 0, flip: null, flips: {}, grab: null, vert: vert || null, take: { x: S.x, y: S.y, z: S.z }, special: null, grabbed: 0 };
      S.grace = 0;
    }
    function finishAir(landing) {
      const a = S.air;
      if (!a) return;
      if (a.grab) {
        addTrick(a.grab.name, 150 + Math.round(a.grab.t * 260));
        a.grab = null;
      }
      if (landing) {
        const k = Math.round(a.spin / Math.PI);
        if (k !== 0) {
          const n = Math.abs(k) * 180;
          addTrick(`${a.spin > 0 ? "FS" : "BS"} ${n}`, Math.abs(k) * 90 + k * k * 30);
        }
      }
    }
    function land() {
      const a = S.air;
      const g = H(S.x, S.z);
      // checagens de tombo
      if (a.flip && a.flip.t > 0.32 && a.flip.t < 0.6) return bail();
      // flip quase terminado conta (o shape "assenta" no pé)
      if (a.flip && a.flip.t >= 0.6) {
        const f = a.flip;
        a.flips[f.key] = (a.flips[f.key] || 0) + 1;
        addTrick(fName(f.key), look.skates ? SK_PTS[f.key] || 250 : FLIPS[f.key].pts);
        a.flip = null;
      }
      if (a.grab && keys.grab && a.grab.t < 0.05) return bail();
      if (a.special && a.special.t < a.special.dur * 0.55) return bail();
      const k = Math.round(a.spin / Math.PI);
      const err = Math.abs(a.spin - k * Math.PI);
      if (err > 1.22) return bail("TORTO! TOMBO");
      finishAir(true);
      for (const gp of L.gaps) {
        if (gp.cond && !gp.cond(S)) continue;
        if (gp.from(a.take) && gp.to(S)) gapHit(gp.name, gp.pts);
      }
      if (a.t > 1.55 && !a.vert) gapHit("HANG TIME", 300);
      if (k % 2) S.fakie = !S.fakie;
      S.y = g;
      if (a.vert) {
        S.head = a.vert.head0 + Math.PI;
        S.speed = Math.min(12, Math.abs(S.vy) * 0.95);
        S.revertOK = 0.45;
      } else {
        const vhz = Math.hypot(S.vx, S.vz);
        const vh = Math.atan2(S.vx, S.vz);
        if (vhz > 0.3) S.head = vh;
        // projeta a velocidade na superfície: descida aproveita a queda, subida perde
        const s = slopeAt(S.x, S.z, Math.sin(S.head), Math.cos(S.head));
        const ca = 1 / Math.sqrt(1 + s * s), sa = s * ca;
        const along = vhz * ca + S.vy * sa; // vy negativo
        S.speed = Math.min(10, Math.max(0, along * (s < -0.05 ? 1 : 0.92)));
        S.lastSlope = s;
      }
      S.vy = 0;
      S.mode = "ground";
      S.air = null;
      S.landT = 0.22;
      sfx.land();
      if (S.combo.length) S.grace = 0.42;
    }

    // ---------- obstáculos sólidos (postes, troncos, cones, lixeira...) ----------
    const OB = L.obstacles || [];
    for (const n of NPCS) OB.push(n.ob);

    // ---------- carros rodando pelas ruas (param se tiver gente ou outro carro na frente) ----------
    const CARS = (() => {
      // trânsito: carros de cara anos 90/2000 (bolinha, três volumes, besouro e caminhonete) em cores variadas
      const KINDS = ["hatch", "sedan", "bubble", "hatch", "pickup", "sedan", "hatch", "bubble"];
      const carG = [0xe0302b, 0xf5f1e6, 0x3f63c8, 0x1fae5a, 0xffd166, 0x7cc8ff, 0xff8fc8, 0x2a2a34].map((col, i) => Rn.upload(ART.carMesh(new Mesh(), KINDS[i], col, { chrome: i % 3 === 1 })));
      const shG = Rn.upload(new Mesh().decal([0, 0.03, 0], [1, 0, 0], [0, 0, -1], 2.4, 4.6, ART.RECT.shadow, [1, 1, 1], 5), { outline: false });
      const shBus = Rn.upload(new Mesh().decal([0, 0.03, 0], [1, 0, 0], [0, 0, -1], 3.2, 11.4, ART.RECT.shadow, [1, 1, 1], 5), { outline: false });
      const wheel = (m, x, z, r = 0.45) => { const d = x > 0 ? 1 : -1; m.tube([x - d * 0.02, r, z], [x + d * 0.12, r, z], r, r, 8, hex(0x1b1a22)); };
      // ônibus circular: branco com faixa azul e amarela, janelas escuras e letreiro aceso
      const busG = (() => {
        const m = new Mesh(), Lb = 10.4, Wb = 2.5, body = hex(0xf4f1e8), blue = hex(0x2457c8), yel = hex(0xffd23f), glass = hex(0x2b3a67);
        m.box(-Wb / 2, 0.35, -Lb / 2, Wb / 2, 3.0, Lb / 2, body, { top: hex(0xdcd8cc) });
        for (const sx of [-1, 1]) {
          const x = sx * (Wb / 2 + 0.012);
          const q = (y0, y1, z0, z1, c, mm = 0) => sx > 0 ? m.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c, mm) : m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c, mm);
          q(1.55, 2.6, -Lb / 2 + 0.4, Lb / 2 - 1.2, glass);
          q(0.9, 1.2, -Lb / 2 + 0.1, Lb / 2 - 0.1, blue);
          q(1.2, 1.32, -Lb / 2 + 0.1, Lb / 2 - 0.1, yel);
          wheel(m, sx * Wb / 2, Lb / 2 - 1.8); wheel(m, sx * Wb / 2, -Lb / 2 + 2.2);
        }
        const f = Lb / 2 + 0.012;
        m.quad([-1.1, 1.4, f], [1.1, 1.4, f], [1.1, 2.6, f], [-1.1, 2.6, f], glass);
        m.quad([-0.9, 2.66, f], [0.9, 2.66, f], [0.9, 2.92, f], [-0.9, 2.92, f], hex(0xffb03a), 2);
        for (const sx of [-0.9, 0.9]) {
          m.quad([sx - 0.15, 0.6, f], [sx + 0.15, 0.6, f], [sx + 0.15, 0.8, f], [sx - 0.15, 0.8, f], hex(0xfff6d8), 2);
          m.quad([sx + 0.15, 0.6, -f], [sx - 0.15, 0.6, -f], [sx - 0.15, 0.8, -f], [sx + 0.15, 0.8, -f], hex(0xe0302b), 2);
        }
        m.quad([1.1, 1.0, -f], [-1.1, 1.0, -f], [-1.1, 2.4, -f], [1.1, 2.4, -f], glass);
        // para-choque traseiro (onde dá pra pegar rabeira)
        m.box(-1.2, 0.35, -Lb / 2 - 0.18, 1.2, 0.55, -Lb / 2, hex(0x6a6a7a));
        return Rn.upload(m);
      })();
      // Kombi da pamonha: saia e frente brancas, teto e meio verde, alto-falante no teto
      const kombiG = (() => {
        const m = new Mesh(), Lk = 4.4, Wk = 1.75, w = hex(0xf5f1e6), g = hex(0x3fae5c);
        m.box(-Wk / 2, 0.3, -Lk / 2, Wk / 2, 1.05, Lk / 2, g, { top: g });
        m.box(-Wk / 2, 1.05, -Lk / 2, Wk / 2, 1.95, Lk / 2, w, { top: w });
        for (const sx of [-1, 1]) {
          const x = sx * (Wk / 2 + 0.012);
          const q = (y0, y1, z0, z1, c) => sx > 0 ? m.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], c) : m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], c);
          q(1.25, 1.75, -Lk / 2 + 0.3, Lk / 2 - 0.4, hex(0x2b3a67));
          wheel(m, sx * Wk / 2, Lk / 2 - 0.7, 0.33); wheel(m, sx * Wk / 2, -Lk / 2 + 0.8, 0.33);
        }
        const f = Lk / 2 + 0.012;
        m.quad([-0.8, 1.2, f], [0.8, 1.2, f], [0.8, 1.8, f], [-0.8, 1.8, f], hex(0x2b3a67));
        m.quad([-0.2, 0.75, f], [0.2, 0.75, f], [0.2, 1.05, f], [-0.2, 1.05, f], hex(0xc0c6d2));
        for (const sx of [-0.62, 0.62]) m.quad([sx - 0.13, 0.62, f], [sx + 0.13, 0.62, f], [sx + 0.13, 0.82, f], [sx - 0.13, 0.82, f], hex(0xfff6d8), 2);
        m.box(-0.5, 1.95, -0.9, 0.5, 2.0, 0.9, hex(0x6a6a7a));
        m.tube([0, 2.15, 0.2], [0, 2.15, 0.75], 0.12, 0.32, 8, hex(0xd5dbe8));
        m.tube([0, 2.0, 0.2], [0, 2.15, 0.2], 0.05, 0.05, 5, hex(0x6a6a7a));
        return Rn.upload(m);
      })();
      // rotas: anel da cidade velha e anel da cidade nova, nos dois sentidos (mão direita)
      const RT = [
        [[-42.5, -204.5], [40.5, -204.5], [40.5, 36.5], [-42.5, 36.5]],
        [[-42.5, 104.5], [40.5, 104.5], [40.5, 204.5], [-42.5, 204.5]],
      ];
      const lanes = [];
      for (const P0 of RT) for (const rev of [false, true]) {
        const P = rev ? P0.slice().reverse() : P0, n = P.length, LANE = 1.6;
        const corners = P.map((b, i) => {
          const a = P[(i - 1 + n) % n], c = P[(i + 1) % n];
          const d1 = V.norm([b[0] - a[0], 0, b[1] - a[1]]), d2 = V.norm([c[0] - b[0], 0, c[1] - b[1]]);
          return { p: [b[0] + (-d1[2] - d2[2]) * LANE, b[1] + (d1[0] + d2[0]) * LANE], d1, d2 };
        });
        // cada esquina vira 3 pontos (5 m antes, a esquina, 5 m depois): a curva fica dentro do cruzamento
        let pts = [];
        for (const c of corners) pts.push([c.p[0] - c.d1[0] * 5, c.p[1] - c.d1[2] * 5], c.p, [c.p[0] + c.d2[0] * 5, c.p[1] + c.d2[2] * 5]);
        // arredonda as esquinas (Chaikin) e guarda o comprimento acumulado
        for (let it = 0; it < 4; it++) {
          const q = [];
          pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); });
          pts = q;
        }
        const cum = [0];
        for (let i = 1; i <= pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i % pts.length][0] - pts[i - 1][0], pts[i % pts.length][1] - pts[i - 1][1]));
        lanes.push({ pts, cum, len: cum[cum.length - 1] });
      }
      const at = (ln, s) => {
        s = ((s % ln.len) + ln.len) % ln.len;
        let lo = 0, hi = ln.cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ln.cum[m] <= s) lo = m; else hi = m; }
        const a = ln.pts[lo], b = ln.pts[(lo + 1) % ln.pts.length], f = (s - ln.cum[lo]) / (ln.cum[lo + 1] - ln.cum[lo] || 1);
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[0] - a[0], b[1] - a[1])];
      };
      const list = [];
      // quem roda em cada pista: ônibus circular nos dois anéis, a Kombi da pamonha no anel velho
      const stopsNear = (ln) => (L.stops || []).filter((st) => { for (let q = 0; q < ln.len; q += 1) { const p = at(ln, q); if (Math.hypot(p[0] - st[0], p[1] - st[1]) < 6) return true; } return false; }).length;
      const sc = lanes.map(stopsNear), PLAN = [];
      for (let r = 0; r < lanes.length; r += 2) {
        const busL = sc[r + 1] > sc[r] ? r + 1 : r;
        PLAN[busL] = ["bus", "car", "car"];
        PLAN[busL === r ? r + 1 : r] = r === 0 ? ["kombi", "car", "car"] : ["car", "car", "car"];
      }
      lanes.forEach((ln, li) => {
        const kinds = PLAN[li] || ["car", "car", "car"], N = kinds.length;
        kinds.forEach((kind, i) => {
          const len = kind === "bus" ? 10.4 : kind === "kombi" ? 4.4 : 3.9;
          const c = { kind, len, ln, pos: (q) => at(ln, q), s: (ln.len * (i + (li % 2) * 0.5)) / N, v: 6, vmax: kind === "bus" ? 6.2 : kind === "kombi" ? 4.2 : 6.5 + ((i * 3 + li) % 4) * 0.6, head: 0, x: 0, z: 0, wait: 0, honk: 0, stopT: 0, served: -1 };
          c.o = add(kind === "bus" ? busG : kind === "kombi" ? kombiG : carG[(li * 3 + i) % carG.length], M.I());
          c.sh = add(kind === "bus" ? shBus : shG, M.I());
          const n = kind === "bus" ? 4 : 2;
          c.obs = Array.from({ length: n }, () => ({ x: 0, z: 0, r: kind === "bus" ? 1.3 : 0.95, y1: 1.5 }));
          OB.push(...c.obs);
          // pontos de ônibus que essa pista passa perto
          c.stops = [];
          if (kind === "bus") for (const st of L.stops || []) {
            let best = null;
            for (let q = 0; q < ln.len; q += 0.5) { const p = at(ln, q), d = Math.hypot(p[0] - st[0], p[1] - st[1]); if (!best || d < best.d) best = { q, d }; }
            if (best && best.d < 6.0) c.stops.push(best.q);
          }
          list.push(c);
        });
      });
      return list;
    })();
    // rabeira: segura (L) no para-choque do ônibus e vai junto
    let HITCH = null;
    function hitchFrame(dt) {
      if (!HITCH) {
        if (!keys.grab || S.mode !== "ground" || CUT || PH) return;
        for (const c of CARS) {

          const fx = Math.sin(c.head), fz = Math.cos(c.head);
          const bx = c.x - fx * (c.len / 2 + 0.9), bz = c.z - fz * (c.len / 2 + 0.9);
          if (Math.hypot(S.x - bx, S.z - bz) < 1.8) { HITCH = { c }; say(c.kind === "bus" ? "RABEIRA NO CIRCULAR! (solte o L pra largar)" : c.kind === "kombi" ? "RABEIRA NA KOMBI DA PAMONHA!" : "RABEIRA NO CARRO! (solte o L pra largar)", 2, true); sfx.bump(); break; }
        }
        return;
      }
      const c = HITCH.c, fx = Math.sin(c.head), fz = Math.cos(c.head);
      if (!keys.grab || S.mode !== "ground") { HITCH = null; S.speed = Math.max(S.speed, c.v); say("SOLTOU!", 1); return; }
      S.x = c.x - fx * (c.len / 2 + 0.75); S.z = c.z - fz * (c.len / 2 + 0.75);
      S.y = H(S.x, S.z);
      S.head = c.head; S.speed = c.v; S.fakie = false;
      S.score += dt * c.v * 3;
    }
    function carFrame(dt) {
      const e = cam.eye;
      for (const c of CARS) {
        const [x, z, hd] = c.pos(c.s);
        const fx = Math.sin(hd), fz = Math.cos(hd);
        // tem alguém na frente? (skatista, morador ou outro carro)
        let block = 0, byPlayer = false;
        const chk = (px, pz, py) => {
          const rx = px - x, rz = pz - z, along = rx * fx + rz * fz, lat = Math.abs(-rx * fz + rz * fx);
          return along > 1.2 && along < 8.5 && lat < 1.5 && (py == null || py < 2.5) ? along : 0;
        };
        const half = (c.len - 3.9) / 2;
        const pb = HITCH && HITCH.c === c ? 0 : chk(S.x, S.z, S.y - H(S.x, S.z));
        if (pb) { block = Math.max(0.01, pb - half); byPlayer = true; }
        for (const n of NPCS) { let b = chk(n.x, n.z); if (b) { b = Math.max(0.01, b - half); if (!block || b < block) block = b; } }
        for (const o of CARS) if (o !== c && o.ln === c.ln) {
          let gap = ((o.s - c.s) % c.ln.len + c.ln.len) % c.ln.len;
          gap -= (c.len + o.len) / 2 - 3.9;
          if (gap > -3 && gap < 8.5 && (!block || gap < block)) block = Math.max(0.01, gap);
        }
        // ônibus encosta no ponto e espera um pouco
        if (c.kind === "bus") {
          for (const q of c.stops) {
            const ahead = ((q - c.s) % c.ln.len + c.ln.len) % c.ln.len;
            if (c.served === q) { if (ahead > 2 && ahead < c.ln.len - 20) c.served = -1; continue; }
            if (ahead < 0.6 || ahead > c.ln.len - 1) { c.stopT += dt; block = 0.01; if (c.stopT > 4.5) { c.served = q; c.stopT = 0; } }
            else if (ahead < 14) { const b = 2.6 + ahead; if (!block || b < block) block = b; }
          }
        }
        const want = block ? Math.max(0, (block - 2.6) * 1.6) : c.vmax;
        c.v += (Math.min(want, c.vmax) - c.v) * Math.min(1, dt * (want < c.v ? 5 : 1.2));
        if (c.v < 0.05) c.v = 0;
        c.s += c.v * dt;
        // buzina quando o skatista fica parado na frente
        if (byPlayer && c.v < 0.3) { c.wait += dt; if (c.wait > 1.6 && c.honk <= 0 && Math.hypot(S.x - x, S.z - z) < 12) { sfx.beep(); say("BII-BIII!", 0.9); c.honk = 5; } }
        else c.wait = 0;
        c.honk -= dt;
        c.head = hd;
        const y = H(x, z);
        c.x = x; c.z = z;
        // inclina na ladeira
        const sl = (H(x + fx * 1.4, z + fz * 1.4) - H(x - fx * 1.4, z - fz * 1.4)) / 2.8;
        c.pitch = (c.pitch || 0) + (Math.atan(sl) - (c.pitch || 0)) * Math.min(1, dt * 6);
        c.o.mo = M.mul(M.T(x, y, z), M.mul(M.RY(hd), M.RX(-c.pitch)));
        c.sh.mo = M.mul(M.T(x, y, z), M.mul(M.RY(hd), M.RX(-c.pitch)));
        const far = Math.hypot(x - e[0], z - e[2]) > 160;
        c.o.hidden = c.sh.hidden = far;
        const nO = c.obs.length, span = c.len / 2 - (c.kind === "bus" ? 1.3 : 0.95);
        c.obs.forEach((ob, k) => {
          const a = nO > 1 ? -span + (2 * span * k) / (nO - 1) : 0;
          ob.x = x + fx * a; ob.z = z + fz * a;
          ob.y1 = HITCH && HITCH.c === c ? -99 : y + (c.kind === "bus" ? 3.0 : c.kind === "kombi" ? 1.95 : 1.5);
        });
        // Kombi da pamonha anunciando no alto-falante
        if (c.kind === "kombi") {
          c.ann = (c.ann || 6) - dt;
          if (c.ann <= 0 && Math.hypot(S.x - x, S.z - z) < 26 && !CUT) { c.ann = 9; say(["🔊 PAMONHA FRESQUINHA, CURAU E BOLO DE MILHO!", "🔊 OLHA A PAMONHA! É DE MILHO VERDE, FREGUESA!", "🔊 PAMONHA DOCE, PAMONHA SALGADA!"][Math.floor(Math.random() * 3)], 2.6); }
        }
      }
    }
    function blocked(x, z, y) {
      for (const o of OB) {
        if (y > o.y1) continue;
        if (o.r) { if (Math.hypot(x - o.x, z - o.z) < o.r + 0.28) return o; }
        else if (x > o.x0 - 0.28 && x < o.x1 + 0.28 && z > o.z0 - 0.28 && z < o.z1 + 0.28) return o;
      }
      return null;
    }
    // ---------- chão ----------
    function slopeAt(x, z, dx, dz) {
      return (H(x + dx * 0.25, z + dz * 0.25) - H(x - dx * 0.25, z - dz * 0.25)) / 0.5;
    }
    function moveGround(dt, push) {
      const dx = Math.sin(S.head), dz = Math.cos(S.head);
      const s = Math.max(-12, Math.min(12, slopeAt(S.x, S.z, dx, dz)));
      const ca = 1 / Math.sqrt(1 + s * s), sa = s * ca;
      S.speed -= 9.8 * sa * dt * (sa > 0 ? 0.72 : 0.92);
      // atrito de rolagem: o skate para sozinho se ninguém remar (sem "andar sozinho")
      const brake = keys.down && S.mode === "ground" ? 5.5 : 0;
      if (Math.abs(s) < 0.05) S.speed -= (0.45 + 0.06 * S.speed + brake) * dt;
      else S.speed -= (0.06 * S.speed + brake) * dt;
      const maxV = look.skates ? 9.5 : 9;
      // dá pra remar em ladeira (até ~30%); rampa de pista continua sem remada
      if (push && keys.up && Math.abs(s) < 0.3) {
        // remada: só empurra quando o pé está no chão (primeira parte do ciclo)
        S.pushPh += dt * (look.skates ? 1.9 : 1.45);
        const ph = S.pushPh % 1;
        if (ph < 0.5 && S.speed < maxV) S.speed += ((look.skates ? 7.5 : 8.5) + Math.max(0, s) * 14) * dt;
      } else if (S.pushPh > 0) {
        // termina a passada antes de voltar o pé pro shape
        const ph = S.pushPh % 1;
        S.pushPh = ph > 0.5 ? S.pushPh + dt * 1.6 : 0;
        if (S.pushPh % 1 < ph) S.pushPh = 0;
      }
      if (!(push && keys.up) && Math.abs(s) < 0.05 && S.speed < 0.08) S.speed = 0;
      if (S.speed < 0) {
        S.speed = -S.speed;
        S.head += Math.PI;
        S.fakie = !S.fakie;
        // patins sempre de frente: ela gira o corpo na volta da rampa em vez de estalar 180°
        if (look.skates && skFwd) S.turnOff = (S.turnOff || 0) - Math.PI;
        return null;
      }
      const ndx = Math.sin(S.head), ndz = Math.cos(S.head);
      const st = S.speed * ca * dt;
      const nx = S.x + ndx * st, nz = S.z + ndz * st;
      // vert: chegou na parte reta do quarter pipe
      const q = L.qpAt(nx, nz);
      if (q && q.d > L.RAD - 0.14 && ndz * -q.q.dir < -0.35) {
        const d = L.RAD - 0.08;
        S.z = q.q.zBot + q.q.dir * d;
        S.x = nx;
        S.y = H(S.x, S.z);
        const vy0 = Math.min(9.5, Math.max(3, S.speed * 1.0 + 1.0));
        goAir(vy0, 0, 0, { head0: S.head, T: (2 * vy0) / G });
        return "vert";
      }
      const h1 = H(nx, nz);
      const ob = blocked(S.x, S.z, S.y) ? null : blocked(nx, nz, S.y);
      if (h1 - S.y > 0.14 || ob) {
        let bx, bz;
        if (ob) { bx = !!blocked(nx, S.z, S.y); bz = !!blocked(S.x, nz, S.y); }
        else { bx = H(nx, S.z) - S.y > 0.14; bz = H(S.x, nz) - S.y > 0.14; }
        // de frente e rápido: tombo; de raspão: desliza junto da parede
        const head_on = (bx && Math.abs(ndx) > 0.8) || (bz && Math.abs(ndz) > 0.8) || (bx && bz);
        if (head_on && S.speed > 8.8) { bail("BATEU!"); return "bail"; }
        let vx = ndx, vz = ndz;
        if (bx) vx = 0;
        if (bz) vz = 0;
        if (!bx && !bz) { vx = -ndx; vz = -ndz; }
        if (Math.hypot(vx, vz) < 0.2) { vx = -ndx; vz = -ndz; S.speed *= 0.3; }
        else S.speed *= 0.7;
        S.head = Math.atan2(vx, vz);
        sfx.bump();
        return "bump";
      }
      if (S.y - h1 > 0.1 + (S.landT > 0 ? 0.12 : 0) && S.speed > 1) {
        const ls = Math.max(0, S.lastSlope || 0);
        S.x = nx;
        S.z = nz;
        goAir(ls * S.speed * ca * 0.95, ndx * S.speed * ca, ndz * S.speed * ca);
        return "air";
      }
      S.x = nx;
      S.z = nz;
      S.y = h1;
      S.lastSlope = slopeAt(S.x, S.z, ndx, ndz);
      return null;
    }
    function ollie(extra = 0) {
      const ls = Math.max(0, Math.min(2.5, S.lastSlope || 0));
      const ca = 1 / Math.sqrt(1 + ls * ls);
      const vy = 5.4 + S.charge * 2.2 + ls * S.speed * ca * 0.75 + extra;
      const dx = Math.sin(S.head), dz = Math.cos(S.head);
      goAir(vy, dx * S.speed * ca, dz * S.speed * ca);
      S.air.ollied = true;
      S.charge = 0;
      sfx.pop();
    }

    // ---------- passo de simulação ----------
    function step(dt) {
      clock += dt;
      S.msgT -= dt;
      S.needCanT -= dt;
      S.landT = Math.max(0, S.landT - dt);
      S.revertOK = Math.max(0, S.revertOK - dt);
      if (S.run === "session" && S.running && !S.over) {
        S.time = Math.max(0, S.time - dt);
        if (S.time <= 0) {
          S.endWait += dt;
          if ((S.mode === "ground" && !S.combo.length) || S.mode === "bail" || S.endWait > 6) {
            commit();
            if (S.score >= 30000) goal("score");
            S.over = true;
            S.running = false;
            ui.end && ui.end(S);
          }
        }
      }
      const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      const dk = dirKey();
      if (S.mode === "bail") {
        S.bailT -= dt;
        const b = S.bailBoard;
        b.vy -= G * dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.y += b.vy * dt;
        b.r += dt * 9;
        const g = H(b.x, b.z);
        if (b.y < g) { b.y = g; b.vy = Math.abs(b.vy) * 0.3; b.vx *= 0.6; b.vz *= 0.6; }
        // o corpo desliza pra frente perdendo velocidade (sem atravessar parede)
        const nx = S.x + Math.sin(S.bailHead) * S.bailV * dt, nz = S.z + Math.cos(S.bailHead) * S.bailV * dt;
        if (H(nx, nz) - H(S.x, S.z) < 0.3 && !blocked(nx, nz, S.y)) { S.x = nx; S.z = nz; }
        else S.bailV = 0;
        S.bailV = Math.max(0, S.bailV - 7 * dt);
        const gy = H(S.x, S.z);
        S.bailY = Math.max(gy, S.bailY - dt * 6);
        S.y = S.bailY;
        if (S.bailT <= 0) {
          S.mode = "ground";
          S.speed = 0;
          S.fakie = false;
          S.y = H(S.x, S.z);
        }
        return;
      }
      if (S.mode === "ground") {
        if (S.grace > 0) {
          S.grace -= dt;
          if (S.grace <= 0) commit();
        }
        const rate = (look.skates ? 3.1 : 2.5) * (0.55 + 0.45 * Math.min(1, S.speed / 6));
        S.head += turn * rate * dt;
        if (keys.jump) {
          S.charging = true;
          S.charge = Math.min(1, S.charge + dt * 2.6);
        }
        if (edge.jumpUp && S.charging) {
          S.charging = false;
          if (S.grace > 0) commit();
          ollie();
          return;
        }
        // especial no chão: pula sozinho e já sai girando
        if (edge.special && S.specialOn) {
          if (S.grace > 0) commit();
          ollie(1.2);
          S.air.special = { t: 0, dur: 0.95 };
          sfx.special();
          return;
        }
        if (edge.grind || keys.grind) {
          let n = null;
          for (const ahead of [0, 0.7, 1.4]) {
            n = railNear(S.x + Math.sin(S.head) * ahead, S.y, S.z + Math.cos(S.head) * ahead, 1.4, 1.5, 0.4);
            if (n) break;
          }
          if (n) {
            if (S.grace > 0) commit();
            S.hop = { n, from: [S.x, S.y, S.z], el: 0, dur: 0.26, dir: dirKey() };
            S.mode = "hop";
            sfx.pop();
            return;
          }
        }
        const ev = moveGround(dt, true);
        if (ev === "air" && S.grace > 0) { /* combo segue no ar */ }
        return;
      }
      if (S.mode === "hop") {
        const h = S.hop;
        h.el += dt;
        const t = Math.min(1, h.el / h.dur);
        const p = V.lerp(h.from, h.n.p, t);
        S.x = p[0];
        S.z = p[2];
        S.y = p[1] + Math.sin(t * Math.PI) * 0.45;
        if (t >= 1) {
          S.air = { t: 0, spin: 0, flip: null, take: { x: S.x, y: S.y, z: S.z } };
          startGrind(h.n, h.dir);
          S.air = null;
          S.hop = null;
        }
        return;
      }
      if (S.mode === "manual") {
        const m = S.man;
        m.el += dt;
        S.balT += dt;
        const inp = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
        S.balV += ((Math.random() - 0.5) * 2.2 + S.bal * 1.6) * (0.45 + S.balT * 0.16) * dt * (m.special ? 0.4 : 1) - inp * 4.8 * dt * (m.nose ? -1 : 1);
        S.bal += S.balV * dt;
        if (Math.abs(S.bal) > 1) return bail();
        S.head += turn * 2.2 * dt;
        if (edge.special && S.specialOn && !m.special) { m.special = true; m.name = "Pião no Manual"; }
        if (m.special) S.spinVis = (S.spinVis || 0) + dt * 9;
        if (edge.jump) {
          endManual();
          ollie(-0.4);
          return;
        }
        const ev = moveGround(dt, false);
        if (ev === "air" || ev === "vert") { endManual(true); return; }
        if (S.speed < 0.6) { endManual(); S.mode = "ground"; commit(); }
        return;
      }
      if (S.mode === "grind") {
        const g = S.grind, r = g.r;
        g.el += dt;
        S.balT += dt;
        const d3 = V.mul(V.sub(r.b, r.a), 1 / g.len);
        S.speed -= 9.8 * d3[1] * g.sgn * dt * 0.85;
        S.speed = Math.max(3.6, Math.min(13, S.speed));
        g.t += (g.sgn * S.speed * dt) / g.len;
        const p = V.lerp(r.a, r.b, Math.max(0, Math.min(1, g.t)));
        S.x = p[0]; S.y = p[1]; S.z = p[2];
        S.head = Math.atan2(d3[0] * g.sgn, d3[2] * g.sgn);
        const inp = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        S.balV += ((Math.random() - 0.5) * 2.3 + S.bal * 1.7) * (0.45 + S.balT * 0.18) * dt * (g.special ? 0.35 : 1) + inp * 5 * dt;
        S.bal += S.balV * dt;
        if (Math.abs(S.bal) > 1) return bail("CAIU DO CORRIMÃO!");
        if (edge.special && S.specialOn && !g.special) {
          endGrindTrick();
          g.el = 0;
          g.special = true;
          g.name = "Faísca Longa";
          sfx.special();
        }
        if (false) {
          endGrindTrick();
          g.type = dk;
          g.name = (r.kind === "wire" ? "Fio: " : "") + grName(dk);
          g.el = 0;
        }
        if (edge.jump) {
          endGrindTrick();
          S.grind = null;
          const hd = S.head + turn * 0.35;
          goAir(5.0 + Math.max(0, d3[1] * g.sgn) * S.speed, Math.sin(hd) * S.speed * 0.9, Math.cos(hd) * S.speed * 0.9);
          sfx.pop();
          return;
        }
        if (g.t < 0 || g.t > 1) {
          endGrindTrick();
          S.grind = null;
          goAir(1.6 + d3[1] * g.sgn * S.speed * 0.6, Math.sin(S.head) * S.speed, Math.cos(S.head) * S.speed);
        }
        return;
      }
      if (S.mode === "plant") {
        const p = S.plant;
        p.t += dt;
        if (p.t >= p.dur || (!keys.grab && p.t > 0.5)) {
          addTrick(look.skates ? "Parada de Mão" : "Handplant", 350 + Math.round(p.t * 320));
          S.plant = null;
          S.y = L.RAD + 0.25;
          goAir(-0.3, 0, 0, { head0: p.head0, T: 0.3 });
        }
        return;
      }
      if (S.mode === "air") {
        const a = S.air;
        a.t += dt;
        // giro
        const tv = turn * 7.6;
        a.spinV += (tv - a.spinV) * Math.min(1, dt * 14);
        a.spin += a.spinV * dt;
        // flips
        if (a.flip) {
          a.flip.t += dt / (look.skates ? 0.55 : 0.36);
          if (a.flip.t >= 1) {
            const f = a.flip;
            a.flips[f.key] = (a.flips[f.key] || 0) + 1;
            const n = a.flips[f.key];
            const pre = n === 2 ? "Double " : n === 3 ? "Triple " : n > 3 ? n + "x " : "";
            if (n > 1) {
              const last = S.combo[S.combo.length - 1];
              if (last && last.name.endsWith(fName(f.key))) S.combo.pop();
            }
            addTrick(pre + fName(f.key), (look.skates ? SK_PTS[f.key] || 250 : FLIPS[f.key].pts) * n * (n > 1 ? 1.4 : 1));
            a.flip = keys.flip ? { key: f.key, t: 0 } : null;
            if (a.flip) sfx.flip();
          }
        } else if (edge.flip && !a.grab && !a.special) {
          const dk = dirKey();
          a.flip = { key: look.skates ? (a.vert || dk === "down" ? "back" : dk) : dk, t: 0 };
          sfx.flip();
        }
        // grabs
        if (a.grab) {
          if (keys.grab) a.grab.t += dt;
          else {
            addTrick(a.grab.name, 150 + Math.round(a.grab.t * 260));
            a.grab = null;
          }
        } else if (edge.grab && !a.flip && !a.special) {
          const qq = a.vert ? L.qpAt(S.x, S.z) : null;
          if (qq && S.y > L.RAD - 0.35 && S.y < L.RAD + 1.25) { startPlant(qq); return; }
          const dk = dirKey();
          a.grab = { name: gName(dk), gkey: GRAB_POSE[dk], t: 0 };
        }
        // especial
        if (edge.special && S.specialOn && !a.special && !a.flip && !a.grab) {
          a.special = { t: 0, dur: 0.95 };
          sfx.special();
        }
        if (a.special) {
          a.special.t += dt;
          if (a.special.t >= a.special.dur && !a.special.done) {
            a.special.done = true;
            addTrick("Estrela 2001", 1500);
          }
        }
        // grind no ar
        if (keys.grind || edge.grind) a.kBuf = 0.45;
        if (edge.jumpUp && !a.ollied && !a.vert && a.t < 0.16 && S.charging) {
          a.ollied = true;
          S.vy = Math.max(S.vy, 0) + 5.4 + S.charge * 2.2;
          S.charge = 0;
          S.charging = false;
          sfx.pop();
        }
        if (!keys.jump && !edge.jumpUp) S.charging = false;
        a.kBuf = (a.kBuf || 0) - dt;
        if (a.kBuf > 0 && S.vy < 2.5) {
          const n = railNear(S.x, S.y, S.z, a.vert ? 0.9 : 0.75, 0.55, 0.9);
          if (n) { startGrind(n, dirKey()); return; }
        }
        S.vy -= G * dt;
        if (!a.vert) {
          const nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
          // só é parede se a altura "salta" (degrau/prédio); rampa contínua é pouso normal
          const here = H(S.x, S.z);
          const inOb = blocked(S.x, S.z, S.y);
          if ((H(nx, S.z) > S.y + 0.25 && H(nx, S.z) - here > 0.45) || (!inOb && blocked(nx, S.z, S.y))) { S.vx = 0; sfx.bump(); }
          if ((H(S.x, nz) > S.y + 0.25 && H(S.x, nz) - here > 0.45) || (!inOb && blocked(S.x, nz, S.y))) { S.vz = 0; sfx.bump(); }
          S.x += S.vx * dt;
          S.z += S.vz * dt;
        }
        S.y += S.vy * dt;
        const g = H(S.x, S.z);
        if (S.y <= g && S.vy <= 0) land();
        else if (S.y < g - 0.4) { S.y = g; land(); }
        return;
      }
    }
    function startManual(nose) {
      S.mode = "manual";
      S.man = { el: 0, nose, special: false, name: nose ? "Nose Manual" : "Manual" };
      S.bal = (Math.random() - 0.5) * 0.15;
      S.balV = 0;
      S.balT = 0;
      S.grace = 0;
    }
    function endManual(toAir) {
      const m = S.man;
      if (!m) return;
      addTrick(m.special ? "Pião no Manual" : m.name, (m.special ? 600 : 50) + Math.round(m.el * (m.special ? 350 : 110)));
      S.man = null;
      S.spinVis = 0;
      if (!toAir && S.mode === "manual") S.mode = "ground";
    }

    // ---------- coletáveis e grafite ----------
    function collect() {
      const cx = S.x, cy = S.y + 0.9, cz = S.z;
      for (const c of cans) {
        if (c.got) continue;
        if (Math.hypot(c.p[0] - cx, c.p[1] - cy, c.p[2] - cz) < 1.15) {
          c.got = true;
          c.o.hidden = true;
          S.cans++;
          sfx.can();
          say(`+1 LATA (${S.cans})`, 1);
        }
      }
      for (const l of letters) {
        if (l.got) continue;
        if (Math.hypot(l.p[0] - cx, l.p[1] - cy, l.p[2] - cz) < 1.2) {
          l.got = true;
          l.o.hidden = true;
          S.letters.push(l.i);
          sfx.letter();
          say(`LETRA ${l.ch}!`, 1.2, true);
          if (S.letters.length >= 5) { goal("plaza"); say("P-L-A-Z-A COMPLETO!", 2, true); }
        }
      }
      for (const t of L.tags) {
        if (t.done) continue;
        if (Math.hypot(t.trigger[0] - cx, t.trigger[1] - cy, t.trigger[2] - cz) < 2.7) {
          if (S.cans <= 0) {
            if (S.needCanT <= 0) { say("SEM LATA! pegue latas de spray", 1.5); sfx.nocan(); S.needCanT = 2.5; }
            continue;
          }
          S.cans--;
          t.done = true;
          t.go.hidden = true;
          t.ao.hidden = false;
          S.tags++;
          sfx.spray();
          puffAt(t.c, t.n);
          if (S.mode === "ground" && !S.combo.length) {
            S.score += 300;
            say(`GRAFITE! ${S.tags}/6  +300`, 1.6, true);
          } else {
            addTrick("GRAFITE", 300);
            say(`GRAFITE! ${S.tags}/6`, 1.4, true);
          }
          if (S.tags >= 6) goal("tags");
        }
      }
    }
    function puffAt(c, n) {
      puffs.forEach((p, i) => {
        p.hidden = false;
        p.life = 0.5 + Math.random() * 0.4;
        p.p = V.add(V.add(c, V.mul(n, 0.3)), [(Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 3.5]);
        p.v = V.add(V.mul(n, 1.5 + Math.random() * 2), [(Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2]);
      });
    }

    // ---------- visual do skatista ----------
    let curPose = Object.assign({}, ART.POSES.ride);
    let pitchVis = 0;
    // sentido da viagem no espaço do boneco: +1 = pro bico (regular andando pra frente)
    const lead = () => ((look.stance === "goofy") !== !!(S.fakie && !(look.skates && skFwd)) ? -1 : 1);
    // espelha uma pose pra quem anda com o outro pé na frente
    function mirror(p, sg) {
      if (sg > 0 || !p) return p;
      const m = (h) => (h ? [h[0], h[1], -h[2], h[3]] : h);
      const o = Object.assign({}, p, { hy: -(p.hy || 0), twist: -(p.twist || 0), pz: -(p.pz || 0), hF: m(p.hB), hB: m(p.hF), lf: p.lb, lb: p.lf, fxF: p.fxB, fxB: p.fxF });
      if (o.hF && o.hF[3] === undefined) o.hF.length = 3;
      if (o.hB && o.hB[3] === undefined) o.hB.length = 3;
      return o;
    }
    function pushPose(sg) {
      const ph = S.pushPh % 1;
      const sw = Math.sin(ph * Math.PI * 2);
      return {
        px: 0.02, py: 0.86 - Math.max(0, Math.sin(ph * Math.PI * 2)) * 0.05, pz: 0.04 * sg, lean: 0.32, twist: -1.2 * sg, hy: -0.15 * sg, hp: 0.1,
        hF: [0.32 - sw * 0.12, 0.88, 0.1 * sg + sw * 0.14], hB: [0.1 + sw * 0.12, 0.86, -0.12 * sg - 0.1], lf: 0, lb: 0,
        push: ph, pushFoot: sg > 0 ? "B" : "F", pushDir: sg,
      };
    }
    function targetPose() {
      const P = ART.POSES;
      const sg = look.skates ? 1 : lead();
      if (window.__pose) return typeof window.__pose === "string" ? (P[window.__pose] || ART.grabPose(window.__pose)) : window.__pose;
      if (CUT && CUT.kfPose) return CUT.kfPose;
      if (PH) return mirror(CHARS.SELFIE(PH.arm), sg);
      if (S.mode === "plant") return mirror(ART.grabPose("Plant"), sg);
      if (S.mode === "air") {
        const a = S.air;
        if (a.special) return P.special;
        if (a.grab) return mirror(ART.grabPose(a.grab.gkey || a.grab.name), sg);
        if (a.flip) return look.skates ? Object.assign({}, P.air, { py: 0.62, lean: 0.6, lf: 0.15, lb: 0.15, hF: [0.25, 0.75, 0.25], hB: [0.25, 0.75, -0.25] }) : mirror(P.flip, sg);
        if (a.t < 0.12) return mirror(P.crouch, sg);
        return mirror(P.air, sg);
      }
      if (S.mode === "hop") return mirror(P.crouch, sg);
      if (S.mode === "grind") return mirror(P.grind, sg);
      if (S.mode === "manual") return S.man.nose ? P.nmanual : P.manual;
      if (S.charging || S.landT > 0) return mirror(P.crouch, sg);
      if (S.pushPh > 0) {
        if (look.skates) {
          // passada de patins: empurra pra fora com um pé de cada vez, balançando os braços
          // cada pé empurra pra fora e pra trás enquanto o outro desliza embaixo do corpo
          const ph = S.pushPh * Math.PI * 2, sw = Math.sin(ph), oF = Math.max(0, sw), oB = Math.max(0, -sw);
          return Object.assign({}, P.ride, look.ride || {}, {
            lean: 0.34, py: 0.99, twist: 0, hp: -0.05,
            fzF: 0.12 + oF * 0.17, fxF: -oF * 0.16 + oB * 0.05, lf: oB * 0.05,
            fzB: -0.12 - oB * 0.17, fxB: -oB * 0.16 + oF * 0.05, lb: oF * 0.05,
            roll: -sw * 0.07, hy: -sw * 0.18, hF: [0.16 - sw * 0.26, 0.98, 0.3], hB: [0.16 + sw * 0.26, 0.98, -0.3],
          });
        }
        return pushPose(sg);
      }
      if (S.speed < 0.25 && S.idleT > 1.2 && look.idle && CHARS.IDLE[look.idle]) return CHARS.IDLE[look.idle](clock);
      if (look.skates) {
        // patins andando sem remar: deslizando com balanço leve
        const sw = Math.sin(clock * 3);
        return Object.assign({}, P.ride, look.ride || {}, { lean: 0.2, py: 1.02, twist: 0, roll: sw * 0.04, fxF: 0.07, fxB: -0.07, fzF: 0.12, fzB: -0.12, hF: [0.12, 0.95, 0.32 + sw * 0.05], hB: [0.12, 0.95, -0.32 + sw * 0.05] });
      }
      return mirror(Object.assign({}, P.ride, look.ride || {}), sg);
    }
    function rigFrame(dt) {
      S.idleT = S.mode === "ground" && S.speed < 0.25 ? (S.idleT || 0) + dt : 0;
      const tp = targetPose();
      curPose = ART.lerpPose(curPose, tp, Math.min(1, dt * (S.mode === "air" ? 16 : 11)));
      curPose.stand = tp.stand;
      curPose.fx = tp.fx || 0;
      if (tp.push !== undefined) { curPose.push = tp.push; curPose.pushFoot = tp.pushFoot; curPose.pushDir = tp.pushDir; }
      else delete curPose.push;
      // fk = corpo virado de costas pro movimento. Com "Manu sempre de frente" ela anda de fakie
      // olhando pra frente, então inclinação e giro usam fk (não S.fakie) pra não afundar na rampa.
      const fk = S.fakie && !(look.skates && skFwd);
      const fs = fk ? -1 : 1;
      if (S.turnOff) {
        const d = S.turnOff * Math.min(1, dt * 7);
        S.turnOff = Math.abs(S.turnOff - d) < 0.01 ? 0 : S.turnOff - d;
      }
      let yaw = S.head + (fk ? Math.PI : 0) + (S.turnOff || 0), pitch = 0, roll = 0, y = S.y;
      let flipM = null, lift = 0;
      if (S.mode === "ground" || S.mode === "manual") {
        const dx = Math.sin(S.head), dz = Math.cos(S.head);
        const s = slopeAt(S.x, S.z, dx, dz);
        pitch = Math.atan(s) * fs;
        if (S.mode === "manual") pitch += (S.man.nose ? -0.22 : 0.22) * fs;
        if (S.man && S.man.special) yaw += S.spinVis || 0;
        roll = -((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * (look.skates ? 0.22 : 0.12) * Math.min(1, S.speed / 5);
      }
      if (S.mode === "air") {
        const a = S.air;
        yaw += a.spin;
        if (a.vert) {
          const p = Math.min(1, a.t / a.vert.T);
          yaw = a.vert.head0 + Math.PI * (p * p * (3 - 2 * p)) + a.spin + (fk ? Math.PI : 0);
          pitch = (Math.PI / 2) * (1 - 2 * p) * 0.92 * fs;
        } else pitch = Math.max(-0.45, Math.min(0.45, Math.atan2(S.vy, Math.hypot(S.vx, S.vz) + 2) * 0.6)) * fs;
        if (a.flip) {
          const f = Math.min(1, a.flip.t);
          const e = f * f * (3 - 2 * f);
          flipM = look.skates ? (SK_ROT[a.flip.key] || SK_ROT.none)(e) : FLIPS[a.flip.key].r(f);
          lift = Math.sin(f * Math.PI) * 0.22;
        }
        if (a.special) {
          flipM = M.mul(M.RY(a.special.t * 14), M.RZ(Math.sin(a.special.t * 6) * 0.6));
          lift = 0.35;
        }
      }
      if (S.mode === "grind") {
        const g = S.grind;
        const d3 = V.norm(V.sub(g.r.b, g.r.a));
        yaw = Math.atan2(d3[0] * g.sgn, d3[2] * g.sgn) + (fk ? Math.PI : 0);
        pitch = Math.asin(d3[1] * g.sgn) * fs;
        if (g.type === "left" || g.type === "right" || g.special) yaw += Math.PI / 2;
        if (g.type === "up") pitch -= 0.2;
        if (g.type === "down") pitch += 0.2;
        roll = S.bal * 0.35;
        y -= g.type === "left" || g.type === "right" || g.special ? 0.13 : 0.05;
      }
      if (S.mode === "hop") yaw += 0;
      if (S.revertAnim > 0) { S.revertAnim -= dt; yaw += Math.PI * (S.revertAnim / 0.35); }
      // suaviza a inclinação
      let dp = pitch - pitchVis;
      pitchVis += dp * Math.min(1, dt * (S.mode === "air" ? 30 : 14));
      let base = M.mul(M.T(S.x, y, S.z), M.mul(M.RY(yaw), M.mul(M.RX(-pitchVis), M.RZ(roll))));
      if (S.mode === "plant") {
        // gira em volta do coping até ficar de ponta-cabeça, com a mão apoiada na borda
        const p = S.plant, k = Math.min(1, p.t / 0.24), e = k * k * (3 - 2 * k);
        const h0 = p.cop[1] - p.y0, h1 = 1.9 * (look.scale || 1), h = h0 + (h1 - h0) * e;
        base = M.mul(M.T(p.cop[0], p.cop[1], p.cop[2]), M.mul(M.RY(p.head0 + (fk ? Math.PI : 0)), M.mul(M.RX(Math.PI * e), M.T(0, -h, 0))));
      }
      let boardM = base;
      if (flipM) boardM = M.mul(base, M.mul(M.T(0, 0.12 + lift, 0), M.mul(flipM, M.T(0, -0.09, 0))));
      const goofy = !look.skates && look.stance === "goofy" ? M.RY(Math.PI) : null;
      if (S.mode === "bail") {
        const b = S.bailBoard;
        const t = 1.9 - S.bailT;
        const ss = (a, b2, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return u * u * (3 - 2 * u); };
        const fall = ss(0, 0.32, t), up = ss(1.45, 1.9, t);
        const rollA = ss(0.25, 1.15, t) * Math.PI * 2 * S.bailRoll * (1 - up);
        const ang = 1.42 * fall * (1 - up);
        // cai pra frente (no sentido do movimento), rola de lado no chão e levanta
        const rb = M.mul(M.T(S.x, S.y + 0.14 * fall * (1 - up), S.z), M.mul(M.RY(S.bailHead), M.mul(M.RZ(rollA), M.mul(M.RX(ang), M.RY(-Math.PI / 2)))));
        const fl = Math.sin(t * 15) * (1 - fall * 0.6);
        const bp = {
          px: 0, py: 0.86 - 0.1 * fall, pz: 0, lean: 0.25 - 0.4 * fall, twist: 0, hy: 0, hp: -0.2 * fall,
          hF: [0.15 + fl * 0.2, 1.2 + fl * 0.25 - fall * 0.2, 0.55], hB: [0.15 - fl * 0.2, 1.15 - fl * 0.25 - fall * 0.2, -0.55], lf: 0.25 * fall, lb: 0.1 * fall,
        };
        rig.pose(rb, up > 0 ? ART.lerpPose(bp, ART.POSES.ride, up) : bp);
        rig.board.mo = M.mul(M.T(b.x, b.y, b.z), M.mul(M.RY(S.bailHead + b.r * 0.3), M.RZ(Math.PI + b.r)));
      } else if (look.skates) {
        const bb = flipM ? M.mul(base, M.mul(M.T(0, 0.45 + lift, 0), M.mul(flipM, M.T(0, -0.45, 0)))) : base;
        rig.pose(bb, curPose, bb);
      } else {
        const rb = goofy ? M.mul(base, goofy) : base;
        const fb = flipM ? (goofy ? M.mul(boardM, goofy) : boardM) : rb;
        rig.pose(rb, curPose, fb);
        rig.board.mo = boardM;
      }
      // sombra
      const gh = H(S.x, S.z);
      const sc = Math.max(0.35, 1 - (S.y - gh) * 0.15);
      shadow.mo = M.mul(M.T(S.x, gh + 0.025, S.z), M.S(sc, 1, sc));
      shadow.hidden = gh > 50;
      // faíscas no grind
      sparks.forEach((s, i) => {
        if (S.mode === "grind" && Math.random() < 0.6 && s.life <= 0) {
          s.life = 0.15 + Math.random() * 0.2;
          s.p = [S.x, S.y + 0.02, S.z];
          s.v = [(Math.random() - 0.5) * 3 - Math.sin(S.head) * 2, Math.random() * 3, (Math.random() - 0.5) * 3 - Math.cos(S.head) * 2];
        }
        if (s.life > 0) {
          s.life -= dt;
          s.v[1] -= 12 * dt;
          s.p = V.add(s.p, V.mul(s.v, dt));
          s.mo = M.mul(M.T(s.p[0], s.p[1], s.p[2]), M.S(S.grind && S.grind.special ? 2 : 1, 1, 1));
        }
        s.hidden = s.life <= 0;
      });
      for (const p of puffs) {
        if (p.life > 0) {
          p.life -= dt;
          p.p = V.add(p.p, V.mul(p.v, dt));
          p.v = V.mul(p.v, 0.96);
          const s = 0.4 + (0.9 - p.life) * 1.4;
          p.mo = M.mul(M.T(p.p[0], p.p[1], p.p[2]), M.S(s, s, s));
        }
        p.hidden = p.life <= 0;
      }
    }

    // ---------- câmera ----------
    const cam = { eye: [0, 3, 22], at: [0, 1, 14], fov: 1.15 };
    let camMode = 0;
    const CAMS = ["CÂMERA TRASEIRA", "CÂMERA FRONTAL", "CÂMERA LATERAL"];
    function camFrame(dt) {
      if (CUT) { cam.eye = CUT.eye; cam.at = CUT.at; cam.fov = CUT.fov; return; }
      let want = S.head;
      if (S.mode === "air" && S.air.vert) want = S.air.vert.head0;
      if (S.mode === "plant") want = S.plant.head0;
      if (S.mode === "bail") want = S.camYaw;
      let d = want - S.camYaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const k = S.mode === "air" ? (S.air.vert ? 0 : 1.5) : S.mode === "grind" ? 5 : 3.2;
      S.camYaw += d * Math.min(1, dt * k);
      const tgt = [S.x, S.y + 1.15, S.z];
      const dist = 3.05 + Math.min(1.2, S.speed * 0.08);
      let fx = Math.sin(S.camYaw), fz = Math.cos(S.camYaw);
      let hgt = 1.15;
      // frontal: a câmera vai na frente olhando pro personagem; lateral: do lado
      if (camMode === 1) { fx = -fx; fz = -fz; hgt = 0.75; }
      if (camMode === 2) { const t = fx; fx = fz; fz = -t; hgt = 0.6; }
      let want3 = [tgt[0] - fx * (camMode ? dist * 0.95 : dist), tgt[1] + hgt, tgt[2] - fz * (camMode ? dist * 0.95 : dist)];
      if ((S.mode === "air" && S.air.vert) || S.mode === "plant") {
        const ty = S.mode === "plant" ? S.plant.y0 : S.air.take.y;
        want3 = [tgt[0] - fx * (dist + 1.5), Math.max(ty + 2.2, tgt[1] + 0.6), tgt[2] - fz * (dist + 1.5)];
      }
      // não entrar em parede/prédio
      for (let i = 1; i <= 10; i++) {
        const p = V.lerp(tgt, want3, i / 10);
        if (H(p[0], p[2]) > p[1] - 0.35) {
          want3 = V.lerp(tgt, want3, Math.max(0.15, (i - 1.5) / 10));
          want3[1] = Math.max(want3[1], H(want3[0], want3[2]) + 0.6);
          break;
        }
      }
      const kk = Math.min(1, dt * 7);
      cam.eye = V.lerp(cam.eye, want3, kk);
      const look = camMode ? V.add(tgt, [0, -0.15, 0]) : V.add(tgt, [fx * 1.4, -0.1, fz * 1.4]);
      cam.at = V.lerp(cam.at, look, Math.min(1, dt * 10));
      cam.fov = 1.12 + Math.min(0.14, S.speed * 0.012);
    }

    // ---------- laço ----------
    let tPrev = performance.now(), acc = 0, frames = 0, slow = 0, lowIdx = 0;
    // resolução interna proporcional ao tamanho da tela (tela grande = mais linhas), com degraus pra baixo se pesar
    // e de volta pra cima se sobrar fôlego. window.__lowH (testes) trava num valor fixo
    const QF = [0.9, 0.74, 0.6, 0.46], qH = (f) => Math.round(Math.max(360, Math.min(1100, canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 2) * f)));
    const LOWS = window.__lowH ? [window.__lowH, 320, 260] : new Proxy([], { get: (t, k) => (k === "length" ? QF.length : qH(QF[k])) });
    let fastN = 0;
    Rn.size(LOWS[0]);
    function frame(now) {
      requestAnimationFrame(frame);
      const rawDt = (now - tPrev) / 1000;
      tPrev = now;
      const dt = Math.min(0.04, rawDt);
      if (window.__freeze) {
        render(0);
        return;
      }
      vava.spin(now / 1000);
      if (PLAY) {
        playFrame(dt, now / 1000);
        return;
      }
      if (IN) {
        inFrame(dt, now / 1000);
        return;
      }
      if (!PH && !CUT && (S.running || S.mode !== "ground" || S.speed > 0)) {
        // passos fixos curtos pra física estável
        let left = dt;
        while (left > 0) {
          const h = Math.min(1 / 120, left);
          if (S.running) step(h);
          for (const k in edge) delete edge[k];
          left -= h;
        }
        if (S.running) collect();
      }
      // gira os coletáveis
      const t = now / 1000;
      cans.forEach((c, i) => (c.o.mo = M.mul(M.T(c.p[0], c.p[1] + Math.sin(t * 2 + i) * 0.1, c.p[2]), M.mul(M.RY(t * 2.4 + i), M.RZ(0.35)))));
      letters.forEach((l, i) => (l.o.mo = M.mul(M.T(l.p[0], l.p[1] + Math.sin(t * 2.5 + i) * 0.12, l.p[2]), M.RY(S.camYaw + Math.PI + Math.sin(t * 3 + i) * 0.5))));
      L.tags.forEach((tg, i) => { if (!tg.done) tg.go.tint = [1, 1, 1].map(() => 0.75 + 0.25 * Math.sin(t * 4 + i)); });
      atmos(dt, t);
      npcFrame(dt, t);
      carFrame(dt);
      hitchFrame(dt);
      NOW = t;
      missionFrame(dt, t);
      placeFrame();
      storyFrame(dt, t);
      if (CUT) cutFrame(dt, t);
      trackFrame();
      render(dt);
      if (REC) recFrame(dt);
      // som de rodinha
      if (ac && roll) {
        const rv = (S.mode === "ground" || S.mode === "manual") && S.running ? Math.min(1, S.speed / 9) * 0.09 : 0;
        roll.gain.setTargetAtTime(rv, ac.currentTime, 0.05);
        grindN.gain.setTargetAtTime(S.mode === "grind" ? 0.06 : 0, ac.currentTime, 0.03);
      }
      // desempenho: baixa a resolução se estiver pesado
      acc += rawDt;
      frames++;
      if (acc > 2) {
        const avg = acc / frames;
        if (avg > 0.03 && lowIdx < LOWS.length - 1 && !window.__lowLock) { lowIdx++; fastN = 0; Rn.size(LOWS[lowIdx]); }
        else if (avg < 0.0185 && lowIdx > 0 && !window.__lowLock) { if (++fastN >= 3) { lowIdx--; fastN = 0; Rn.size(LOWS[lowIdx]); } }
        else fastN = 0;
        acc = 0;
        frames = 0;
      }
      ui.hud && ui.hud(S, hudInfo());
    }
    function render(dt) {
      rigFrame(dt || 0.016);
      camFrame(dt || 0.016);
      if (PH) photoCam(dt || 0.016);
      else rig.camera.hidden = true;
      if (REC) filmerCam(dt || 0.016);
      const c = window.__cam || (PH ? PH.cam : REC ? REC.cam : cam);
      Rn.draw(scene, c);
    }

    // ---------- câmera digital (modo foto / selfie) ----------
    let PH = null;
    const handAndHead = () => {
      const F = rig.F, Lh = CHARS.lenOf(look), s = look.scale || 1;
      if (!F) return null;
      const hand = M.pt(F[CHARS.BONE.foreF], [0, Lh.fore + 0.11, 0]);
      const head = M.pt(F[CHARS.BONE.head], [0.06 * s, 0.24 * s, 0]);
      const fwd = V.norm(M.dir(F[CHARS.BONE.head], [1, 0, 0]));
      return { hand, head, fwd };
    };
    function photoCam(dt) {
      const hh = handAndHead();
      if (!hh) return;
      const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0), lift = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      if (PH.view === "selfie") {
        S.head += turn * dt * 1.4;
        PH.arm = Math.max(-0.6, Math.min(0.6, PH.arm + lift * dt * 0.8));
      } else {
        PH.yaw += turn * dt * 1.6;
        PH.pitch = Math.max(-0.15, Math.min(1.2, PH.pitch + lift * dt * 0.9));
      }
      // câmera na mão, lente virada pro rosto
      const z = V.norm(V.sub(hh.head, hh.hand)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x);
      rig.camera.mo = [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, hh.hand[0], hh.hand[1], hh.hand[2], 1];
      rig.camera.hidden = PH.view === "selfie";
      const c = PH.cam;
      if (PH.view === "selfie") {
        // na frente do rosto, de cima (ângulo clássico de foto de perfil)
        const s = look.scale || 1, f = V.norm([hh.fwd[0], 0, hh.fwd[2]]);
        // com a Julie na foto, o braço estica e a câmera pega os dois
        const jw = julie.state === "pose" && !julie.rig.objs[0].hidden ? 1 : 0;
        PH.jw = (PH.jw || 0) + (jw - (PH.jw || 0)) * Math.min(1, dt * 5);
        const jh = [julie.x, H(julie.x, julie.z) + 1.38 * (julie.look.scale || 1), julie.z];
        const mid = V.add(V.lerp(hh.head, jh, 0.45 * PH.jw), [0, -0.12 * PH.jw, 0]), dd = (0.78 + 0.62 * PH.jw) * s;
        c.eye = V.add(mid, [f[0] * dd, (0.2 + PH.arm * 0.5 + 0.08 * PH.jw) * s, f[2] * dd]);
        c.at = V.add(mid, [0, -0.05 * s, 0]);
      } else {
        const tgt = [S.x, S.y + 1.0 * (look.scale || 1), S.z], d = PH.dist;
        const want = [tgt[0] + Math.sin(PH.yaw) * Math.cos(PH.pitch) * d, tgt[1] + Math.sin(PH.pitch) * d, tgt[2] + Math.cos(PH.yaw) * Math.cos(PH.pitch) * d];
        want[1] = Math.max(want[1], H(want[0], want[2]) + 0.3);
        c.eye = V.lerp(c.eye, want, Math.min(1, dt * 10));
        c.at = tgt;
      }
      c.fov = PH.fov;
    }
    function photoOn() {
      if (PH) return true;
      if (REC) recStop();
      if (S.mode !== "ground" || S.speed > 2.5) { say("PARA NO CHÃO PRA TIRAR FOTO", 1.4); return false; }
      S.speed = 0;
      const hh0 = handAndHead();
      PH = { view: "selfie", arm: 0.15, yaw: hh0 ? Math.atan2(hh0.fwd[0], hh0.fwd[2]) + 0.5 : S.head, pitch: 0.25, dist: 3.2, fov: 1.15, cam: { eye: cam.eye.slice(), at: cam.at.slice(), fov: 1.15 } };
      ui.media && ui.media("photo-on", { look: lookKey() });
      return true;
    }
    function photoOff() {
      if (!PH) return;
      PH = null;
      rig.camera.hidden = true;
      for (const k in edge) delete edge[k];
      ui.media && ui.media("photo-off");
    }
    const lookKey = () => Object.keys(ART.LOOKS).find((k) => ART.LOOKS[k] === look);
    // tira a foto numa resolução maior e devolve a imagem crua (o filtro de cada câmera é aplicado na página)
    function snap() {
      const prev = LOWS[lowIdx];
      Rn.size(Math.max(prev, 720));
      if (IN) inFrame(0, IN.tLast || 0); else render(0);
      const url = canvas.toDataURL("image/png");
      const withJ = julie.state === "pose" && julie.posed;
      if (withJ && PH && PH.view === "selfie") { jSelfies++; try { localStorage.setItem("plaza-selfies-julie", jSelfies); } catch (e) {} }
      emit("photo", { view: PH ? PH.view : "", night: scene.night, tod: ATM.tod, rain: ATM.rain, julie: withJ });
      // na próxima foto ela faz outra pose
      if (withJ) { julie.pi++; julie.posed = false; }
      Rn.size(prev);
      sfx.snap();
      return url;
    }

    // ---------- filmadora: grava a linha e passa a fita depois ----------
    let REC = null, PLAY = null;
    const tapes = [];
    const FPS = 30, MAXT = 30;
    function filmerCam(dt) {
      // amigo filmando: baixo, de lado e atrás, lente olho de peixe e mão tremida
      const R = REC, fwd = [Math.sin(S.camYaw), 0, Math.cos(S.camYaw)], side = [fwd[2], 0, -fwd[0]];
      const tgt = [S.x, S.y + 0.55, S.z];
      const t = performance.now() / 1000;
      const want = V.add(tgt, V.add(V.mul(fwd, -2.3), V.add(V.mul(side, 1.25), [0, 0.15, 0])));
      want[1] = Math.max(want[1], H(want[0], want[2]) + 0.25);
      R.cam.eye = V.lerp(R.cam.eye, want, Math.min(1, dt * 6));
      R.cam.at = V.lerp(R.cam.at, V.add(tgt, V.add(V.mul(fwd, 1.2), [Math.sin(t * 7.1) * 0.03, Math.sin(t * 5.3) * 0.03, 0])), Math.min(1, dt * 9));
      R.cam.fov = 1.62;
    }
    function recStart() {
      if (PLAY || PH) return false;
      REC = { events: [], frames: [], t: 0, acc: 0, look: lookKey(), cam: { eye: cam.eye.slice(), at: cam.at.slice(), fov: 1.6 }, score0: S.score };
      sfx.beep();
      ui.media && ui.media("rec-on");
      return true;
    }
    function recFrame(dt) {
      REC.t += dt;
      REC.acc += dt;
      if (REC.acc >= 1 / FPS) {
        REC.acc %= 1 / FPS;
        REC.frames.push({
          b: rig.objs[0].bones.slice(), bd: Array.from(rig.board.mo), bh: rig.board.hidden, sh: Array.from(shadow.mo), shh: shadow.hidden,
          e: REC.cam.eye.slice(), a: REC.cam.at.slice(), f: REC.cam.fov, tr: S.combo.length ? S.combo[S.combo.length - 1].name : "",
        });
      }
      ui.media && ui.media("rec-tick", { t: REC.t });
      if (REC.t >= MAXT) recStop();
    }
    function recStop() {
      if (!REC) return null;
      sfx.beep();
      const clip = { frames: REC.frames, look: REC.look, len: REC.frames.length / FPS, when: new Date(), tricks: [...new Set(REC.frames.map((f) => f.tr).filter(Boolean))], ev: REC.events };
      REC = null;
      emit("clip", { clip });
      if (clip.frames.length > 10) { tapes.unshift(clip); if (tapes.length > 6) tapes.pop(); }
      ui.media && ui.media("rec-off", { clip });
      return clip;
    }
    let lookBeforePlay = null;
    function playStart(i) {
      const clip = tapes[i || 0];
      if (!clip) return false;
      if (REC) recStop();
      if (PH) photoOff();
      if (clip.look !== lookKey()) { lookBeforePlay = lookKey(); setLook(clip.look); }
      PLAY = { clip, t: 0, paused: false, cam: { eye: [0, 0, 0], at: [0, 0, 1], fov: 1.6 } };
      ui.media && ui.media("play-on", { clip });
      return true;
    }
    function playFrame(dt, t) {
      const P = PLAY, n = P.clip.frames.length;
      if (!P.paused) P.t += dt;
      if (P.t * FPS >= n) { P.t = (n - 1) / FPS; if (!P.ended) { P.ended = true; ui.media && ui.media("play-end"); } }
      const f = P.clip.frames[Math.min(n - 1, Math.floor(P.t * FPS))];
      rig.objs[0].bones.set(f.b);
      rig.board.mo = f.bd;
      rig.board.hidden = f.bh;
      rig.camera.hidden = true;
      shadow.mo = f.sh;
      shadow.hidden = f.shh;
      sparks.forEach((s) => (s.hidden = true));
      P.cam.eye = f.e; P.cam.at = f.a; P.cam.fov = f.f;
      atmos(dt, t);
      Rn.draw(scene, P.cam);
      ui.media && ui.media("play-tick", { t: P.t, len: P.clip.len, tr: f.tr });
    }
    function playStop() {
      if (!PLAY) return;
      PLAY = null;
      if (lookBeforePlay) { setLook(lookBeforePlay); lookBeforePlay = null; }
      ui.media && ui.media("play-off");
    }
    function hudInfo() {
      const base = comboBase();
      return {
        comboText: S.combo.map((c) => c.name).slice(-5).join(" + ") + (S.mode === "grind" ? (S.combo.length ? " + " : "") + S.grind.name : "") + (S.mode === "manual" ? (S.combo.length ? " + " : "") + S.man.name : "") + (S.mode === "air" && S.air.grab ? (S.combo.length ? " + " : "") + S.air.grab.name : ""),
        comboPts: base,
        mult: S.combo.length + (S.mode === "grind" || S.mode === "manual" ? 1 : 0),
        bal: S.mode === "grind" ? { kind: "h", v: S.bal } : S.mode === "manual" ? { kind: "v", v: S.bal } : null,
        goals: GOALS.map((g) => ({ ...g, done: !!goals[g.id] })),
        letters: L.letters.map((l, i) => ({ ch: l.ch, got: S.letters.includes(i) })),
        track: music ? music.name : "",
        charge: S.charging ? S.charge : 0,
      };
    }
    requestAnimationFrame(frame);
    addEventListener("resize", () => Rn.size(LOWS[lowIdx]));

    // cada um começa onde é a primeira missão da sua história
    const SPAWN = { kf: [0, 14, Math.PI], julie: [15.5, 39.4, Math.PI], manu: [76, -48.5, Math.PI], gabi: [-1, 124.5, 0], kaua: [64, 213.5, 0], kauane: [0, -176, Math.PI] };
    const SPW = () => SPAWN[lookKey()] || SPAWN.kf;
    function reset(run) {
      if (IN) { const sk = IN.skates; IN = null; if (sk && lookKey() === sk.key) setLook(sk.prev); rig.board.hidden = !!look.skates; ui.inside && ui.inside("exit", { reset: 1 }); }
      if (soffer) ui.mission && ui.mission("hide");
      SA = null; soffer = null; julie.follow = false;
      Object.assign(S, {
        mode: "ground", x: SPW()[0], y: H(SPW()[0], SPW()[1]), z: SPW()[1], head: SPW()[2], camYaw: SPW()[2], speed: 0, vy: 0, fakie: false, air: null, grind: null, man: null, hop: null,
        combo: [], grace: 0, score: 0, time: 180, run, running: true, over: false, endWait: 0, cans: 2, tags: 0, letters: [], gapsFound: {},
        special: 0, specialOn: false, bestCombo: 0, charge: 0, charging: false,
      });
      cans.forEach((c) => { c.got = false; c.o.hidden = false; });
      letters.forEach((l) => { l.got = false; l.o.hidden = false; });
      L.tags.forEach((t) => { t.done = false; t.go.hidden = false; t.ao.hidden = true; });
      cam.eye = [0, 3, 20.5];
      cam.at = [0, 1, 12];
    }
    return {
      S, press, setLook, goals: () => GOALS.map((g) => ({ ...g, done: !!goals[g.id] })),
      // o = { radio: true } quando o skatista tem rádio própria (aí a trilha sintetizada fica quieta)
      start(run, o) {
        initAudio();
        if (ac && ac.state === "suspended") ac.resume();
        if (o && o.radio) {
          if (music && music.playing) music.stop();
        } else if (music && !music.playing && !opt.noMusic) music.start();
        reset(run || "session");
      },
      setSkatesForward(v) { skFwd = !!v; },
      enterPlace, exitPlace, interact: inInteract, release: inRelease, shopAlbums, festaKey: (k) => festaKey(k), festaSync: (d) => festaSync(d), bandCmd: (e, d) => bandCmd(e, d),
      get inside() { return IN ? IN.id : null; },
      shopPlay(ai, fmt, deck) { if (IN) { IN.play = { ai, fmt, deck: deck || "main" }; } },
      phones: () => phonesToggle(),
      door: () => doorToggle(),
      get lounging() { return !!(IN && (IN.lounge || (IN.sit && IN.sit.seat))); },
      shopProg(p, ti) { if (IN) { IN.prog = p; if (ti != null) IN.curTi = ti; } },
      carry(ai, fmt) { if (IN) IN.carry = { ai, fmt }; },
      get carrying() { return IN ? IN.carry : null; },
      get needleOn() { return !!(IN && IN.needle); },
      needleMove, needleDrop, needleLift, needleTake, needleExit,
      shopStop() { if (IN) { IN.play = null; IN.disco = null; } },
      disco(on, vava) { if (IN) IN.disco = on ? { on: true, vava: !!vava } : null; },
      // cantos da tela da TV em pixels da tela (pra pôr o vídeo do comercial em cima); null se não dá pra ver
      tvQuad() {
        if (!IN || !IN.R.tv) return null;
        const cam = window.__cam || IN.cam, W = canvas.clientWidth, Hh = canvas.clientHeight;
        const VP = M.mul(M.persp(cam.fov || 1.1, W / Hh, 0.12, 650), M.look(cam.eye, cam.at, [0, 1, 0]));
        const pts = [];
        for (const q of IN.R.tv.corners) {
          const x = VP[0] * q[0] + VP[4] * q[1] + VP[8] * q[2] + VP[12], y = VP[1] * q[0] + VP[5] * q[1] + VP[9] * q[2] + VP[13], w = VP[3] * q[0] + VP[7] * q[1] + VP[11] * q[2] + VP[15];
          if (w < 0.2) return null;
          pts.push([((x / w + 1) / 2) * W, ((1 - y / w) / 2) * Hh]);
        }
        const c = IN.R.tv.c;
        // a tela está virada pra câmera?
        if ((cam.eye[2] - c[2]) > -0.05) return null;
        return { pts, dist: Math.hypot(IN.x - c[0], IN.z - c[2]) };
      },
      acceptMission, dropMission() { if (MA) { MA = null; items.forEach((o) => (o.hidden = true)); ui.mission && ui.mission("hide"); } },
      get offering() { return (!!offer && !MA) || !!soffer; },
      playCut: (k) => playCut(k || "game"),
      cutList: () => [{ k: "game", n: "Depois do game de S.K.A.T.E." }, { k: "sorvete", n: "Sorvete em cima da rampa" }],
      cutSkip() { if (CUT) endCut(); },
      get cutOn() { return !!CUT; },
      storyInfo: () => ({ kf: { step: stepOf("kf"), total: STORY.kf.length, next: STORY.kf[stepOf("kf")] ? STORY.kf[stepOf("kf")].title : null }, julie: julieOn, active: SA ? SA.def.title : null }),
      storyReset() { HS = {}; julieOn = false; julie.follow = false; SA = null; replay = null; saveHS(); },
      storyReplay(i) { if (i < 0 || i >= STORY.kf.length || i >= Math.max(1, stepOf("kf"))) return false; replay = i; julie.follow = false; return true; },
      continueStory() { return lookKey() === "kf"; },
      missionList: () => MISSIONS.map((m, i) => ({ who: npcOf(m.k).name, title: m.title, done: !!mDone[i], on: !!(MA && MA.m === m) })),
      challenges: (k) => (DESAFIOS[k || lookKey()] || []).map((c, i) => ({ t: c.t, done: !!dDone[(k || lookKey()) + i] })),
      missionMarks: () => {
        const out = MISSIONS.map((m, i) => (mDone[i] || (MA && MA.m === m) ? null : { x: npcOf(m.k).x, z: npcOf(m.k).z, on: false })).filter(Boolean);
        if (MA && MA.m.deliver != null) { const n = npcOf(MA.m.deliver); out.push({ x: n.x, z: n.z, on: true }); }
        if (MA && MA.m.items) MA.m.items.forEach(([x, z], i) => { if (!MA.got[i]) out.push({ x, z, on: true }); });
        { const key = lookKey(); (DESAFIOS[key] || []).forEach((c, j) => { if (c.at && !dDone[key + j]) out.push({ x: c.at[0], z: c.at[1], on: false, c: "#ff4fa3" }); }); }
        out.push({ x: -30, z: 42.4, on: false, c: "#3fd0ff", t: "L" }, { x: -20.5, z: 42.4, on: false, c: "#ffd23f", t: "♪" }, { x: 27, z: 42.4, on: false, c: "#b79cff", t: "A" }, { x: MET_O[0], z: MET_O[1] + 0.7, on: true, c: "#b79cff", t: "★" }, ...(/^(kf|gabi)$/.test((lookKey() || "").replace(/_.*/, "")) ? [{ x: GAR_AT[0], z: GAR_AT[1], on: true, c: "#2fae6a", t: "♫" }] : []));
        if (SA && SA.def.kind === "ice" && !SA.phase && L.sorveteria) out.push({ x: L.sorveteria[0], z: L.sorveteria[1], on: true, c: "#ff4fa3" });
        if (SA && SA.def.kind === "ice" && SA.phase) out.push({ x: SUNSPOT[0], z: SUNSPOT[1], on: true, c: "#ffd23f" });
        if (lookKey() === "kf" && (stepOf("kf") < STORY.kf.length || replay != null) && !SA) out.push({ x: julie.x, z: julie.z, on: false, c: "#ff4fa3" });
        return out;
      },
      // câmera digital e filmadora
      photo(v) { return v ? photoOn() : (photoOff(), false); },
      get photoMode() { return PH ? PH.view : null; },
      photoView() { if (PH) PH.view = PH.view === "selfie" ? "amigo" : "selfie"; return PH && PH.view; },
      photoZoom(d) { if (PH) PH.fov = Math.max(0.55, Math.min(1.55, PH.fov + d)); },
      snap,
      rec() { if (REC) return recStop(), false; return recStart(); },
      get recording() { return !!REC; },
      tapes: () => tapes.map((c) => ({ len: c.len, look: c.look, when: c.when, tricks: c.tricks })),
      play: playStart, stopPlay: playStop,
      playPause() { if (PLAY) PLAY.paused = !PLAY.paused; return PLAY && PLAY.paused; },
      playRestart() { if (PLAY) { PLAY.t = 0; PLAY.ended = false; PLAY.paused = false; } },
      playSeek(d) { if (PLAY) { PLAY.t = Math.max(0, Math.min(PLAY.clip.len - 0.01, PLAY.t + d)); PLAY.ended = false; } },
      get playing() { return !!PLAY; },
      // clima: time = "tarde" | "noite" | "ciclo"; rain = "off" | "on" | "auto"
      setWeather(o) {
        if (o.time) { ATM.mode = o.time; if (o.now) ATM.tod = TOD[o.time] ?? ATM.tod; }
        if (o.tod != null) ATM.tod = o.tod;
        if (o.rain) { ATM.rainMode = o.rain; if (o.rain === "auto") ATM.nextW = 20; if (o.now) ATM.rain = o.rain === "on" ? 1 : 0; }
      },
      get weather() { return { tod: ATM.tod, rain: ATM.rain, mode: ATM.mode, rainMode: ATM.rainMode }; },
      synthOn() { initAudio(); if (music && !music.playing && !opt.noMusic) music.start(); },
      pause(v) { S.running = !v; },
      cycleCam() { camMode = (camMode + 1) % 3; say(CAMS[camMode], 1.2); return camMode; },
      nextTrack() { initAudio(); if (music) { if (!music.playing) music.start(); return music.nextTrack(); } return ""; },
      toggleMusic() { initAudio(); if (!music) return false; if (music.playing) music.stop(); else music.start(); return music.playing; },
      resetGoals() { goals = {}; saveGoals(); },
      cam, scene, L, Rn,
      isolate(v) { objs.forEach((o, i) => { if (i === 0 || rigObjs.includes(o) || o === shadow) return; o.hiddenSave = o.hiddenSave ?? o.hidden; o.hidden = v ? true : o.hiddenSave; }); },
    };
  }
  return { Game, GOALS };
})();
