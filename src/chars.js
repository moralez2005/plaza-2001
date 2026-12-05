// Personagens: malha única e contínua por personagem, dobrando nas juntas por ossos
// (skinning no shader), rosto pintado em textura e cabelo como volume sólido.
// Todos os personagens, roupas e estampas são originais.
"use strict";
const CHARS = (() => {
  const { V, M, hex, Mesh, seg, ik } = E;
  const BONE = { torso: 0, head: 1, thighF: 2, shinF: 3, footF: 4, thighB: 5, shinB: 6, footB: 7, upF: 8, foreF: 9, upB: 10, foreB: 11 };
  const LEN0 = { thigh: 0.45, shin: 0.45, torso: 0.46, up: 0.29, fore: 0.27 };
  const lenOf = (look) => (look && look.len ? Object.assign({}, LEN0, look.len) : LEN0);
  const bindOf = (look) => { const L = lenOf(look); return Object.assign({}, BIND, { py: L.thigh + L.shin + 0.16 }); };
  const INK = "#1b1530";
  const AW = 2048, AH = 4096; // metade de baixo (y >= 2048): rostos e estampas da galera da festa
  const R = (x, y, w, h) => [x / AW, y / AH, (x + w) / AW, (y + h) / AH];
  const FACE = { kf: [1024, 0], kaua: [1280, 0], manu: [1536, 0], gabi: [1792, 0], kauane: [1024, 256], julie: [1280, 256] };
  for (let i = 0; i < 12; i++) FACE["npc" + i] = [1536 + (i % 4) * 128, 640 + Math.floor(i / 4) * 128, 128];
  FACE.dudu = [1920, 512, 128];
  FACE.vava = [1920, 1664, 128];
  FACE.lucas = [0, 2048];
  FACE.mila = [512, 2048];
  FACE.diogo = [1024, 2048]; FACE.breno = [1280, 2048]; FACE.cabeca = [1536, 2048]; FACE.analivia = [1792, 2048];
  FACE.betao = [1792, 3200];
  for (let i = 0; i < 28; i++) FACE["fx" + i] = [(i % 16) * 128, 2304 + Math.floor(i / 16) * 128, 128];
  // mais galera pra pista do DJ (ninguém repetido): rostos de 64px nos cantinhos livres do atlas (rosto + rindo = 2 casinhas cada)
  const GX_CELLS = [];
  { const blk = [[256, 2176, 2], [1536, 2432, 2], [0, 2560, 8], [1536, 2560, 2], [0, 3968, 8]];
    for (const [x0, y0, n] of blk) for (let c = 0; c < n; c++) for (let q = 0; q < 4; q++) GX_CELLS.push([x0 + c * 128 + (q % 2) * 64, y0 + Math.floor(q / 2) * 64, 64]); }
  const GX_N = Math.floor(GX_CELLS.length / 2);
  for (let i = 0; i < GX_N; i++) FACE["gx" + i] = GX_CELLS[i * 2];
  const SPR = { cloud: R(1920, 256, 128, 128), dollar: R(1920, 384, 128, 128), checker: R(1024, 960, 64, 64), cat: R(1088, 960, 64, 64), nerd: R(512, 1920, 128, 128), shark: R(1536, 256, 128, 384), lion: R(1664, 256, 128, 384), crown: R(1792, 256, 128, 384), eq: R(256, 2048, 256, 128), reggae: R(768, 2048, 128, 128), num: R(896, 2048, 128, 128), hib: R(768, 2176, 128, 128), star: R(896, 2176, 128, 128) };

  const LOOKS = {
    kf: {
      cam: { body: 0xc9ced8, trim: 0xe8242c, lens: 0x2a2d38 },
      name: "K.F.", face: "kf", skin: 0xc68e62, hair: 0x2b170c, top: 0xff6a1a, top2: 0xd8460a, pants: 0x4f86d6, shoe: 0xe02a2a, shoeToe: 0xffffff, shoe2: 0xe02a2a, sole: 0xf4f1ea, tee: "loose", flare: 1.3,
      deck: 0x3fd0ff, deckShape: "shark", hairStyle: "afroLow", fadePaint: true, sleeve: "short", belt: true, print: "nerd", wristband: 0xe8262b,
      len: { thigh: 0.49, shin: 0.49, torso: 0.5, up: 0.31, fore: 0.29 }, headScale: 0.9, shoulder: 1.14, pantsR: 1.0, pyAdd: 0.06,
      headProf: "mature", stance: "regular", shades: true, ride: { lean: 0.2, twist: 0.32, hy: -1.05, hp: 0.02 }, idle: "peace",
    },
    kaua: {
      cam: { body: 0x2a5bd7, trim: 0xf6f8ff, lens: 0x1b1530, sticker: "dollar" },
      name: "Kauã", face: "kaua", skin: 0xf0c7a4, hair: 0xf5cf45, top: 0xf6f8ff, top2: 0xc9d4ec, pants: 0x1a1d2c, shoe: 0x2452d6, shoeToe: 0xf2f4fa, shoe2: 0x2a5bd7, sole: 0xf4f1ea, lace: 0xffffff, flare: 0.7,
      deck: 0x2fae6a, deckArt: "dollar", legArt: "dollar", hairStyle: "spiky", sleeve: "short", tie: 0x2a5bd7, glasses: true, buttons: true, stance: "goofy",
      len: { thigh: 0.47, shin: 0.47, torso: 0.48, up: 0.3, fore: 0.28 }, headScale: 0.93, shoulder: 1.02, pantsR: 0.95, pyAdd: 0.04,
      ride: { lean: 0.34, twist: 0.2, hy: -0.85, hp: 0.25 }, idle: "shy",
    },
    manu: {
      cam: { body: 0xff7ac0, trim: 0xffffff, lens: 0x3a2a4a, sticker: "cloud", charm: 0xffd23f },
      name: "Manu", face: "manu", skin: 0xf6d2bb, hair: 0xf7d76a, top: 0xffffff, top2: 0xe9e4ff, pants: 0x8a5cf0, dress: 0x8a5cf0, overall: true, shoe: 0xff7ac0, shoe2: 0xffffff,
      hairStyle: "long", beanie: 0x3f8fd8, skates: true, pyAdd: 0.1, socks: 0xffffff, scale: 0.8, print: "cloud", sleeve: "short",
      ride: { lean: 0.12, twist: 0.0, hy: -0.2, hp: -0.05 }, idle: "bounce",
    },
    gabi: {
      // prima: calma e acolhedora; cabelo castanho liso repartido no meio, delineado, batom vermelho, piercing no septo
      cam: { body: 0x3a4232, trim: 0xf7c531, lens: 0x1b1530, rasta: true },
      name: "Gabi", face: "gabi", skin: 0xf3cdb4, hair: 0x4a2c1c, browCol: 0x4a2c1c, top: 0x232029, top2: 0x34303c, pants: 0x3b4f7a, shoe: 0x1b1530, shoeToe: 0xffffff, sole: 0xf4f1ea, lace: 0xffffff,
      tee: "loose", sleeve: "short", flare: 0.7, pantsR: 0.86, hairStyle: "long", part: "center", streak: 0x2a8f94, septum: true, rasta: true,
      deck: 0x1f9a4a, deckArtLong: "lion", scale: 0.87, shoulder: 0.92, headScale: 0.96, stance: "regular",
      ride: { lean: 0.14, twist: 0.12, hy: -0.75, hp: 0.06 }, idle: "calm",
    },
    julie: {
      // a ruiva da pista: chanel bagunçado com franjinha, sardas, flanela xadrez aberta, jeans claro e tênis quadriculado
      cam: { body: 0xb79cff, trim: 0x1b1530, lens: 0x1b1530, sticker: "cat" },
      name: "Julie", face: "julie", skin: 0xf6d4bd, hair: 0xc4492a, browCol: 0xa8402a, top: 0xc8282e, top2: 0x5a1416, inner: 0xfafafa, pants: 0x8fb4e0, shoe: 0x1b1530, shoeToe: 0xffffff, sole: 0xf4f1ea, lace: 0xffffff,
      tee: "loose", jacket: true, flannel: true, flare: 0.6, pantsR: 0.95, hairStyle: "chanel", checkerShoe: true,
      deck: 0xb79cff, deckArt: "cat", scale: 0.95, shoulder: 0.94, headScale: 0.9, stance: "regular",
      ride: { lean: 0.18, twist: 0.22, hy: -0.9, hp: 0.0 }, idle: "kick",
    },
    kauane: {
      // irmã: rebelde e mandona; cabelo escuro liso com risca de lado, delineado gatinho, sardas, jaqueta creme felpuda
      cam: { body: 0x16141c, trim: 0xff2e7a, lens: 0x0d0c12, charm: 0xff2e7a },
      name: "Kauane", face: "kauane", skin: 0xc98d68, hair: 0x1e1411, browCol: 0x1e1411, top: 0xefe4d4, top2: 0xd8cab6, inner: 0x2f6fd8, pants: 0x1b1a22, shoe: 0x16141c, shoeToe: 0x16141c, sole: 0x2a2630, lace: 0x3a3644,
      tee: "loose", jacket: true, flare: 0.2, pantsR: 0.74, hairStyle: "long", part: "side", belt: true,
      deck: 0xe01e5a, deckArtLong: "crown", scale: 0.87, shoulder: 0.94, headScale: 0.96, stance: "goofy",
      ride: { lean: 0.26, twist: 0.3, hy: -0.95, hp: -0.06 }, idle: "boss",
    },
  };

  // ---------- moradores de Itaberá (mesmo modelo dos skatistas, rosto menor no atlas) ----------
  const TOWN = [
    { name: "Seu Zé", skin: 0xb07a52, hair: 0xd8d4cc, hairStyle: "hat", top: 0xf4efe2, top2: 0xd8d0bc, pants: 0x5a4a3a, shoe: 0x5a3a22, npc: { old: 1, mustache: 0xe8e4dc, mouth: "smile" }, stoop: 0.15 },
    { name: "Dona Cida", skin: 0xe8b894, hair: 0xb8b0bc, hairStyle: "bun", top: 0x8a5cc8, top2: 0x6a3ea8, pants: 0x2b3a7a, shoe: 0x1b1530, npc: { old: 1, glasses: 0x8a2a3a, lips: 0xc8506a, mouth: "smile" }, stoop: 0.12 },
    { name: "Tonho da feira", skin: 0xc98b62, hair: 0x2b170c, hairStyle: "short", top: 0x1fae5a, top2: 0x158a44, pants: 0x3a3a52, shoe: 0x2a2a2a, npc: { beard: 0x2b170c, mouth: "smile" } },
    { name: "Guarda Silva", skin: 0x8a5a3c, hair: 0x1b1530, hairStyle: "guard", top: 0x2457c8, top2: 0x1d3f8a, pants: 0x1d2a52, shoe: 0x111111, npc: { mouth: "flat", frown: 1 }, sleeve: "short" },
    { name: "Luana", skin: 0x6e452c, hair: 0x1b1210, hairStyle: "afro", top: 0xffd23f, top2: 0xff8a1f, pants: 0x2f6fd8, shoe: 0xffffff, npc: { lash: 1, lips: 0x8a3a4a, mouth: "smile" }, sleeve: "short" },
    { name: "Dona Rosa da padaria", skin: 0xf0c7a4, hair: 0x7a4a2a, hairStyle: "bun", top: 0xffffff, top2: 0xe8e8e8, pants: 0xe07a9a, shoe: 0xffffff, npc: { lips: 0xd04a5a, blush: 0.45, mouth: "smile" }, apron: 0xff8fc8 },
    { name: "Pedrinho", skin: 0xe8b894, hair: 0xc88a3a, hairStyle: "spiky", top: 0xe0302b, top2: 0xb8201b, pants: 0x3a5aa8, shoe: 0x1fae5a, npc: { freckles: 1, mouth: "o" }, sleeve: "short", kid: 1 },
    { name: "Seu Nonato", skin: 0x5a3a26, hair: 0xeae6e0, hairStyle: "bald", top: 0x9ad8f5, top2: 0x6ab8e0, pants: 0xd8cbb0, shoe: 0x6a4a2a, npc: { old: 1, mustache: 0xeae6e0, mouth: "flat" }, stoop: 0.2 },
    { name: "Mari", skin: 0xf3cdb4, hair: 0xd84a8a, hairStyle: "bob", top: 0x1b1530, top2: 0x2a2440, pants: 0x6a6a7a, shoe: 0xff4fa3, npc: { lash: 1, lips: 0x6a2a5a, mouth: "flat" }, sleeve: "short" },
    { name: "Seu Ditinho", skin: 0xc68e62, hair: 0x3a2a1a, hairStyle: "hat", hatCol: 0x6a4a2a, hatBand: 0x1b1530, top: 0xd84a3a, top2: 0xb83a2a, pants: 0x3a4a6a, shoe: 0x4a2a1a, npc: { mustache: 0x2a1a10, mouth: "smile" } },
    { name: "Bia do posto", skin: 0xd8a47e, hair: 0x2a1a10, hairStyle: "long", top: 0x1fae5a, top2: 0xffffff, pants: 0x1b1a22, shoe: 0x1b1530, npc: { lash: 1, lips: 0xb83a5a, mouth: "smile" }, sleeve: "short" },
    { name: "Padre Antônio", skin: 0xf0c7a4, hair: 0x8a8a8a, hairStyle: "short", top: 0x1b1530, top2: 0x2a2440, pants: 0x1b1530, shoe: 0x111111, npc: { old: 1, glasses: 0x2a2a2a, mouth: "smile" } },
  ];
  // variantes só pra cutscene: K.F. sem o fone grande (com fone de botão) e Julie com o outro lado do fone
  // (o K.F. não usa mais fone no dia a dia; só na cena do pôr do sol ele divide o fone de botão com a Julie)
  LOOKS.kf_ear = Object.assign({}, LOOKS.kf, { earbud: "one", walkman: true, phones: 0xe8262b, name: "K.F." });
  LOOKS.julie_ear = Object.assign({}, LOOKS.julie, { earbud: true, earSide: -1, name: "Julie" });
  // Seu Vavá dos Discos: senhor de idade estiloso — chapéu de feltro preto com fita vermelha, óculos de aro
  // dourado, bigode e cavanhaque brancos, jaqueta de camurça com gola de pelúcia, camisa estampada e sapato bicolor
  LOOKS.vava = {
    name: "Seu Vavá", face: "vava", skin: 0x9a5e3a, hair: 0xeeeeea, hairStyle: "hat", hatCol: 0x22202a, hatBand: 0xc8202a,
    top: 0x7a4a2a, top2: 0x6a3e22, jacket: true, inner: 0xe8d8a8, pants: 0x2a2a36, shoe: 0xf4f1ea, shoeToe: 0x1b1530, sole: 0x2a2630, lace: 0x1b1530,
    belt: true, sleeve: "long", scale: 0.93, headScale: 0.98, pantsR: 0.78, flare: 0.12, stoop: 0.04,
    npc: { old: 1, mustache: 0xf2f2ee, beard: 0xf2f2ee, glasses: 0xd0a040, brow: 0xe8e8e4, mouth: "smile", iris: "#3a2210" },
  };
  // Manu sem os patins (dentro da loja de discos): de chinelo, pé de fora
  LOOKS.manu_chinelo = Object.assign({}, LOOKS.manu, { skates: false, chinelo: 0xffffff, strap: 0xff4fa3, shortLegs: true, socks: LOOKS.manu.skin, pyAdd: 0, shoeScale: 1, name: "Manu" });
  // Dudu da lan house: 24 anos, eterno moleque, anda de skate nas horas vagas e é o brother da turma
  LOOKS.dudu = { name: "Dudu da Lan", face: "dudu", skin: 0xf0c49c, hair: 0xd8702a, hairStyle: "spiky", top: 0x2ab0e8, top2: 0x1f86b8, pants: 0x8a7a5a, shoe: 0x1b1530, shoeToe: 0xffffff, sole: 0xf4f1ea, lace: 0xffffff,
    sleeve: "short", pantsR: 0.78, flare: 0.2, scale: 1.0, headScale: 0.95, npc: { freckles: 1, mouth: "smile", brow: 0xb85a20, iris: "#3a6a8a" } };
  TOWN.forEach((t, i) => (t.face = "npc" + i));
  TOWN.forEach((t, i) => (LOOKS["npc" + i] = Object.assign({ sleeve: "long", pantsR: 0.9, flare: 0.4, shoeToe: t.shoe, sole: 0x2a2630, lace: t.shoe, scale: t.kid ? 0.72 : t.old ? 0.88 : 0.92, headScale: t.kid ? 1.08 : 0.97, pantsR: 0.72, flare: 0.1 }, t)));
  // DJ Luskinha (Lucas): magrão, cabelo liso texturizado com franja pra frente e laterais baixas no degradê,
  // óculos escuros, fone grande preto, camiseta preta larga com a faixa de equalizador no peito, relógio e tudo preto
  LOOKS.lucas = {
    name: "DJ Luskinha", face: "lucas", skin: 0xe2b48c, hair: 0x2a1a12, hairStyle: "quiff", top: 0x6a4cff, top2: 0x5236d8, jacket: true, inner: 0xf6f6f2, pants: 0x232a3e, shoe: 0xf4f4f4, shoeToe: 0xf4f4f4, sole: 0x6a4cff, lace: 0x6a4cff,
    tee: "loose", sleeve: "short", backPrint: "eq", phones: 0x15141a, phonesAcc: 0x6a4cff, shades: true, wristband: 0x2a2a30, watch: 0xc8ccd6, chain: 0xd5dbe8,
    len: { thigh: 0.5, shin: 0.5, torso: 0.5, up: 0.31, fore: 0.29 }, headScale: 0.9, shoulder: 1.04, pantsR: 0.6, flare: 0.0, pyAdd: 0.06,
    npc: { mouth: "smile", brow: 0x2a1a12, iris: "#3a2414", blush: 0 }, idle: "calm",
  };
  // Mila (Camila): skatista meio gótica, 18-19 anos. Franja reta, coque alto bagunçado e mechas soltas
  // emoldurando o rosto (uma azul). Delineado gatinho, batom escuro, piercing no nariz, brincos de
  // bolinha preta, choker, colar de cadeado, munhequeira de rebite, pulseirinhas coloridas, corrente de carteira,
  // cropped preto, calça preta larga e tênis azul
  LOOKS.mila = {
    name: "Mila", face: "mila", skin: 0xd9a27e, hair: 0x221822, hairStyle: "mila", streak: 0x2f7bff, top: 0x16141b, top2: 0x221f28, pants: 0x18171d, shoe: 0x2f6fe8, shoeToe: 0xf4f4f4, sole: 0xf4f1ea, lace: 0xf4f4f4,
    crop: true, sleeve: "short", belt: true, pantsR: 0.84, flare: 0.5, choker: 0x111015, lock: 0xd5dbe8, earrings: 0x111015, studs: true, rubber: [0xff4fa3, 0x2f7bff, 0x5fe08a], chain: 0xd5dbe8,
    scale: 0.92, shoulder: 0.92, headScale: 0.95, stance: "regular",
    npc: { lash: 1, wing: 1, lips: 0x5a1e2a, mouth: "flat", nosering: 1, brow: 0x221822, iris: "#3a2214", blush: 0.12 }, idle: "calm",
  };
  // Diogo: gente boa e desencanado, puxa papo fácil. Cabelo loiro escuro meio bagunçado, camiseta de uma banda de
  // reggae inventada, bermuda cáqui, tênis de lona e a pulseira rasta (é por ela que ele puxa conversa com a Gabi)
  LOOKS.diogo = {
    name: "Diogo", face: "diogo", skin: 0xeec3a0, hair: 0x9a7440, hairStyle: "shaggy", top: 0x2a6a3a, top2: 0x1f5a2e, pants: 0xb89a6a, bermuda: true, socks: 0xf4f4f4,
    shoe: 0xe8e0cc, shoeToe: 0xf4f4f4, sole: 0xf4f1ea, lace: 0xf4f4f4, tee: "loose", sleeve: "short", print: "reggae", rasta: true, flare: 0.3, pantsR: 0.9,
    len: { thigh: 0.49, shin: 0.49, torso: 0.49, up: 0.31, fore: 0.29 }, headScale: 0.92, shoulder: 1.06,
    npc: { mouth: "smile", brow: 0x7a5a30, iris: "#4a6a3a", blush: 0.1 }, idle: "calm",
  };
  // Cabeça (Luiz): o "dono da festa". Boné azul virado pra trás, regata de basquete por cima da camiseta branca,
  // corrente prata grossa, relógio dourado enorme, bermuda cargo abaixo do joelho, meião branco e tênis branco gigante
  LOOKS.cabeca = {
    name: "Cabeça", face: "cabeca", skin: 0xc68e62, hair: 0x1e1410, hairStyle: "cap", capC: 0x2457ff, top: 0xe8262b, top2: 0xb81a20, pants: 0x7a7a5a, bermuda: true, cargo: true, socks: 0xffffff,
    shoe: 0xf8f8f8, shoeToe: 0xf8f8f8, sole: 0xf4f1ea, lace: 0xd8dce4, shoeScale: 1.15, tee: "loose", sleeve: "short", armC: 0xffffff, print: "num", chainBig: 0xd5dbe8, watch: 0xe8b830, wristband: 0xe8b830,
    len: { thigh: 0.5, shin: 0.5, torso: 0.5, up: 0.32, fore: 0.3 }, headScale: 0.92, shoulder: 1.1, pantsR: 0.95, flare: 0.3,
    npc: { mouth: "smile", brow: 0x1e1410, iris: "#3a2214", blush: 0 }, idle: "boss",
  };
  // Breno: primo do Cabeça, rico tranquilo. Cabelo com luzes, camisa de linho aberta, colar de conchinha, óculos
  // escuros pendurado na gola, brinco de argola, bermuda de alfaiataria e tênis branco limpo
  LOOKS.breno = {
    name: "Breno", face: "breno", skin: 0xe8b894, hair: 0x6a4a2a, hairTip: 0xe8cf8a, hairStyle: "quiff", top: 0xf2ead8, top2: 0xe2d8c2, jacket: true, inner: 0xe8b894, pants: 0x2a3a5a, bermuda: true, socks: 0xe8b894,
    shoe: 0xfafafa, shoeToe: 0xfafafa, sole: 0xf4f1ea, lace: 0xfafafa, sleeve: "short", shells: 0xf6efe0, collarShades: true, hoop: 0xe8c860, tee: "loose",
    len: { thigh: 0.5, shin: 0.5, torso: 0.5, up: 0.31, fore: 0.29 }, headScale: 0.92, shoulder: 1.06, pantsR: 0.85, flare: 0.2,
    npc: { mouth: "smile", brow: 0x5a3a20, iris: "#5a7a4a", blush: 0 }, idle: "calm",
  };
  // Betão: primo do Diogo, 25 anos, dono da garagem onde a Raízes ensaia. Loiro escuro de cabelo curto,
  // cavanhaque, camisa xadrez aberta por cima da regata, bermuda jeans e chinelo: o mesmo jeito desencanado do Diogo
  LOOKS.betao = {
    name: "Betão", face: "betao", skin: 0xe8b894, hair: 0xa8823a, hairStyle: "long", part: "center", hairLen: 0.55, shells: 0xf6f0dc, top: 0x5e6252, top2: 0x4a4e40, jacket: true, inner: 0x3c3c38,
    pants: 0x5a7aa8, bermuda: true, socks: 0xe8b894, chinelo: 0x2a2a30, strap: 0xffd23f, shoe: 0x2a2a30, shoeToe: 0x2a2a30, sole: 0x2a2a30, lace: 0x2a2a30,
    tee: "loose", sleeve: "short", rasta: true, flare: 0.2, pantsR: 0.95,
    len: { thigh: 0.51, shin: 0.51, torso: 0.52, up: 0.32, fore: 0.3 }, headScale: 0.92, shoulder: 1.12,
    npc: { mouth: "smile", brow: 0x6a4a1c, iris: "#3a5a7a", blush: 0.04, mustache: 0x9a7432, goatee: 0x9a7432, adult: 1 }, idle: "calm",
  };
  // Ana Lívia: amiga da Kauane, estilo parecido mas de patricinha. Loira, olhos verdes, óculos de aro fino, jaqueta
  // felpuda rosa-bebê, blusinha branca, jeans claro boca de sino e tênis branco de plataforma
  LOOKS.analivia = {
    name: "Ana Lívia", face: "analivia", skin: 0xf6d6c2, hair: 0xf0d27a, browCol: 0xc8a050, hairStyle: "long", part: "center", top: 0xffd0e4, top2: 0xf4bcd6, jacket: true, inner: 0xffffff,
    pants: 0x9cc0e8, shoe: 0xfafafa, shoeToe: 0xfafafa, sole: 0xfafafa, lace: 0xffd0e4, platform: 1, glasses: true, glassCol: 0xb07a8a, tee: "loose", flare: 0.5, pantsR: 0.72,
    scale: 0.88, shoulder: 0.92, headScale: 0.96, hoop: 0xe8c860,
    npc: { lash: 1, lips: 0xf08aa8, mouth: "smile", noseBig: 1, brow: 0xc8a050, iris: "#3a9a5a", blush: 0.35 }, idle: "calm",
  };
  // galera da festa (anos 2000, cada um com seu estilo; todo mundo ganhou colar havaiano na porta)
  const FX = [
    { name: "Thaís", skin: 0xf0c7a4, hair: 0x3a2214, hairStyle: "long", part: "side", top: 0xff4fa3, top2: 0xe0308a, crop: true, pants: 0x7a8a5a, flare: 1, pantsR: 0.85, shoe: 0xffffff, scale: 0.88, shoulder: 0.9, lei: [0xffd23f, 0xff4fa3, 0xffffff], npc: { lash: 1, lips: 0xd04a7a, mouth: "smile" } },
    { name: "Rafa", skin: 0x8a5a3c, hair: 0x1b1210, hairStyle: "cap", capC: 0xffd23f, top: 0x1f5ad8, top2: 0x1a46a8, print: "num", pants: 0x2a2a3a, shoe: 0xffffff, lei: [0xff4fa3, 0x3fd0ff, 0xffd23f], chainBig: 0xe8b830, npc: { mouth: "smile", beard: 0x1b1210 } },
    { name: "Bruna", skin: 0x6e452c, hair: 0x1b1210, hairStyle: "afro", top: 0xffd23f, top2: 0xffb81f, crop: true, pants: 0xf4f4f4, flare: 1.2, pantsR: 0.8, shoe: 0xff4fa3, scale: 0.9, shoulder: 0.9, lei: [0xff6a1a, 0xffffff, 0xff4fa3], npc: { lash: 1, lips: 0x8a3a4a, mouth: "smile" } },
    { name: "Léo", skin: 0xf0c49c, hair: 0x8a5a2a, hairTip: 0xf4e0a0, hairStyle: "spiky", top: 0x2fb8c8, top2: 0x1f98a8, print: "hib", pants: 0xc8b896, bermuda: true, socks: 0xf0c49c, shoe: 0x2a2a30, lei: [0xffffff, 0xff4fa3, 0x8c5cff], npc: { mouth: "smile", freckles: 1 } },
    { name: "Carol", skin: 0xf3cdb4, hair: 0xc84a2a, hairStyle: "bob", top: 0x8c5cff, top2: 0x6a3ee0, pants: 0x1b1a22, flare: 0.8, shoe: 0x1b1530, scale: 0.88, shoulder: 0.9, lei: [0x5fe08a, 0xffd23f, 0xff4fa3], wristband: 0xff4fa3, npc: { lash: 1, lips: 0x9a2a4a, mouth: "flat" } },
    { name: "Juninho", skin: 0xc98b62, hair: 0x2b170c, hairStyle: "taper", top: 0xff8a1f, top2: 0xe06a10, print: "hib", pants: 0x3a5aa8, flare: 0.6, shoe: 0xf4f4f4, lei: [0xff4fa3, 0xffd23f, 0x3fd0ff], shades: true, npc: { mouth: "smile" } },
    { name: "Nanda", skin: 0xe8b894, hair: 0xf0d27a, hairStyle: "long", top: 0xf4f4f4, top2: 0xe4e4e4, crop: true, pants: 0x2f6fd8, flare: 1.3, pantsR: 0.85, shoe: 0xffffff, platform: 1, scale: 0.87, shoulder: 0.9, lei: [0xff4fa3, 0xffffff, 0xff8a1f], npc: { lash: 1, lips: 0xe06a8a, mouth: "smile" } },
    { name: "Tiago", skin: 0x5a3a26, hair: 0x1b1210, hairStyle: "short", top: 0xf4f4f4, top2: 0xdcdcdc, jacket: true, inner: 0x1f1f2a, pants: 0x1b1a22, shoe: 0xe8262b, lei: [0xffd23f, 0x5fe08a, 0xffffff], npc: { mouth: "smile", beard: 0x1b1210 } },
    { name: "Duda", skin: 0xd8a47e, hair: 0x2a1a10, hairStyle: "bun", top: 0x5fe08a, top2: 0x3fc06a, crop: true, pants: 0x8c5cff, flare: 1, pantsR: 0.85, shoe: 0xfafafa, scale: 0.86, shoulder: 0.88, lei: [0xff4fa3, 0xffd23f, 0x3fd0ff], npc: { lash: 1, lips: 0xb83a5a, mouth: "o" } },
    { name: "Vini", skin: 0xe8b894, hair: 0x3a2a1a, hairStyle: "quiff", top: 0x1b1530, top2: 0x2a2440, print: "star", pants: 0x5a6a7a, flare: 0.6, shoe: 0x2f6fe8, lei: [0x3fd0ff, 0xffffff, 0xff4fa3], wristband: 0x2f6fe8, npc: { mouth: "smile" } },
    { name: "Lari", skin: 0xc98d68, hair: 0x2a1810, hairStyle: "chanel", top: 0xff6a6a, top2: 0xe04a4a, pants: 0xe8e0cc, flare: 1.1, pantsR: 0.82, shoe: 0xff6a6a, scale: 0.86, shoulder: 0.88, lei: [0xffffff, 0xffd23f, 0x5fe08a], npc: { lash: 1, lips: 0xc8405a, mouth: "smile", freckles: 1 } },
    { name: "Fábio", skin: 0xf0c49c, hair: 0x1b1210, hairStyle: "guard", capC: 0x1b1530, top: 0xa8e07a, top2: 0x88c05a, print: "hib", pants: 0x2a2a3a, shoe: 0xf4f4f4, lei: [0xff4fa3, 0xffffff, 0xffd23f], npc: { mouth: "smile", glasses: 0x1b1530 } },
    { name: "Paty", skin: 0xf6d6c2, hair: 0x2a1a10, hairStyle: "long", part: "center", top: 0x3fd0ff, top2: 0x2fb0e0, crop: true, pants: 0xf4f4f4, flare: 1.2, pantsR: 0.82, shoe: 0xff4fa3, platform: 1, scale: 0.87, shoulder: 0.9, lei: [0xffd23f, 0xff4fa3, 0xffffff], npc: { lash: 1, lips: 0xe0507a, mouth: "smile" } },
    { name: "Dênis", skin: 0x6e452c, hair: 0x1b1210, hairStyle: "short", top: 0xffffff, top2: 0xe8e8e8, print: "star", pants: 0x2a3a6a, flare: 0.6, shoe: 0x1b1530, chainBig: 0xd5dbe8, shades: true, lei: [0xff8a1f, 0xffffff, 0x5fe08a], npc: { mouth: "smile" } },
    { name: "Bia", skin: 0xc98d68, hair: 0xd84a8a, hairStyle: "bob", top: 0x1b1530, top2: 0x2a2440, crop: true, pants: 0x8c5cff, flare: 1, pantsR: 0.85, shoe: 0xffffff, scale: 0.86, shoulder: 0.88, wristband: 0x5fe08a, lei: [0x5fe08a, 0xff4fa3, 0xffd23f], npc: { lash: 1, lips: 0x6a2a5a, mouth: "o" } },
    { name: "Marcão", skin: 0x8a5a3c, hair: 0x1b1210, hairStyle: "bald", top: 0xff4fa3, top2: 0xe0308a, print: "hib", pants: 0xc8b896, bermuda: true, socks: 0x8a5a3c, shoe: 0xf4f4f4, len: { thigh: 0.5, shin: 0.5, torso: 0.52, up: 0.32, fore: 0.3 }, shoulder: 1.15, lei: [0xffffff, 0xffd23f, 0xff4fa3], npc: { mouth: "smile", beard: 0x1b1210 } },
    { name: "Gi", skin: 0xf0c7a4, hair: 0xf0d27a, hairStyle: "bun", top: 0xff8a1f, top2: 0xe06a10, crop: true, pants: 0x1b1a22, flare: 1.1, pantsR: 0.84, shoe: 0xf4f4f4, scale: 0.86, shoulder: 0.88, lei: [0xff4fa3, 0x3fd0ff, 0xffffff], npc: { lash: 1, lips: 0xd04a5a, mouth: "smile", freckles: 1 } },
    { name: "Rodrigo", skin: 0xe8b894, hair: 0x6a3a1a, hairStyle: "shaggy", top: 0x2f6fd8, top2: 0x1f4fb8, jacket: true, inner: 0xf4f4f4, pants: 0x5a6a7a, flare: 0.5, shoe: 0x2a2a30, lei: [0xffd23f, 0xff8a1f, 0xffffff], npc: { mouth: "smile" } },
    { name: "Tati", skin: 0x5a3a26, hair: 0x1b1210, hairStyle: "afro", top: 0xff4fa3, top2: 0xe0308a, crop: true, pants: 0xfafafa, flare: 1.3, pantsR: 0.84, shoe: 0xffd23f, platform: 1, scale: 0.9, shoulder: 0.9, lei: [0xffffff, 0x5fe08a, 0xffd23f], npc: { lash: 1, lips: 0x8a3a4a, mouth: "smile" } },
    { name: "Caio", skin: 0xf0c49c, hair: 0xe8cf8a, hairStyle: "spiky", top: 0x5fe08a, top2: 0x3fc06a, print: "num", pants: 0x2a2a3a, flare: 0.7, shoe: 0xff4fa3, wristband: 0xffd23f, lei: [0xff4fa3, 0xffffff, 0x3fd0ff], npc: { mouth: "o", freckles: 1 } },
    { name: "Lu", skin: 0xe8b894, hair: 0x3a2214, hairStyle: "chanel", top: 0xffd23f, top2: 0xffb81f, pants: 0x2f6fd8, flare: 1.1, pantsR: 0.82, shoe: 0xffffff, glasses: true, glassCol: 0xff4fa3, scale: 0.86, shoulder: 0.88, lei: [0xff8a1f, 0xffffff, 0xff4fa3], npc: { lash: 1, lips: 0xc8405a, mouth: "smile" } },
    { name: "Beto", skin: 0xc98b62, hair: 0x2b170c, hairStyle: "cap", capC: 0xe0302b, top: 0x1b1530, top2: 0x2a2440, print: "num", pants: 0x7a7a5a, bermuda: true, cargo: true, socks: 0xffffff, shoe: 0xf4f4f4, lei: [0xffd23f, 0xff4fa3, 0xffffff], npc: { mouth: "smile" } },
    { name: "Mari Luz", skin: 0xf3cdb4, hair: 0x8a5a2a, hairStyle: "long", part: "side", top: 0x8c5cff, top2: 0x6a3ee0, crop: true, pants: 0x9cc0e8, flare: 1.2, pantsR: 0.82, shoe: 0xffffff, scale: 0.87, shoulder: 0.9, lei: [0xffffff, 0xff4fa3, 0xffd23f], npc: { lash: 1, lips: 0xb83a5a, mouth: "smile" } },
    { name: "Jefinho", skin: 0x8a5a3c, hair: 0x1b1210, hairStyle: "taper", top: 0xffffff, top2: 0xe8e8e8, print: "hib", pants: 0x1b1a22, flare: 0.6, shoe: 0xe8262b, wristband: 0xffffff, lei: [0x3fd0ff, 0xffd23f, 0xff4fa3], npc: { mouth: "smile" } },
    { name: "Nina Rosa", skin: 0xd8a47e, hair: 0x1b1210, hairStyle: "long", top: 0xff6a6a, top2: 0xe04a4a, crop: true, pants: 0x1b1a22, flare: 1, pantsR: 0.84, shoe: 0xff6a6a, scale: 0.86, shoulder: 0.88, lei: [0xffd23f, 0xffffff, 0x5fe08a], npc: { lash: 1, lips: 0xa83a4a, mouth: "o" } },
    { name: "Guto", skin: 0xf0c7a4, hair: 0x3a2a1a, hairStyle: "quiff", hairTip: 0xe8cf8a, top: 0xff8a1f, top2: 0xe06a10, jacket: true, inner: 0x1b1530, pants: 0x2a3a5a, flare: 0.5, shoe: 0xf4f4f4, shades: true, lei: [0xff4fa3, 0xffffff, 0x3fd0ff], npc: { mouth: "smile" } },
    { name: "Dani", skin: 0xc98d68, hair: 0xc84a2a, hairStyle: "chanel", top: 0x5fe08a, top2: 0x3fc06a, pants: 0xe8e0cc, flare: 1.1, pantsR: 0.82, shoe: 0x2f6fe8, scale: 0.87, shoulder: 0.9, lei: [0xffffff, 0xff8a1f, 0xff4fa3], npc: { lash: 1, lips: 0xc8405a, mouth: "smile", freckles: 1 } },
    { name: "Kiko do bar", skin: 0xc68e62, hair: 0x2b170c, hairStyle: "short", top: 0xffd23f, top2: 0xe8b81f, print: "hib", apron: 0x1b1530, pants: 0x2a2a3a, shoe: 0x1b1530, lei: [0xff4fa3, 0xffffff, 0xffd23f], npc: { mouth: "smile", mustache: 0x2b170c } },
  ];
  FX.forEach((t, i) => (LOOKS["fx" + i] = Object.assign({ face: "fx" + i, sleeve: "short", tee: "loose", shoeToe: t.shoe, sole: 0xf4f1ea, lace: t.shoe, socks: t.skin, flare: 0.4, pantsR: 0.8, idle: "calm" }, t)));
  // galera gerada: cada um com pele, cabelo, roupa e rosto próprios (sorteio fixo, então é sempre a mesma galera)
  {
    let sd = 20011;
    const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const pick = (a) => a[Math.floor(rr() * a.length)];
    const SKIN = [0xf6d6c2, 0xf3cdb4, 0xf0c7a4, 0xe8b894, 0xd8a47e, 0xc98d68, 0xc68e62, 0xa86a48, 0x8a5a3c, 0x6e452c, 0x5a3a26, 0x4a2e1e];
    const HAIRC = [0x1b1210, 0x1b1210, 0x2a1a10, 0x3a2214, 0x5a3a22, 0x8a5a2a, 0xc84a2a, 0xf0d27a, 0xe8cf8a, 0x2a2440, 0xd84a8a, 0x3a6ad8];
    const TOPS = [[0xff4fa3, 0xe0308a], [0x3fd0ff, 0x2fb0e0], [0xffd23f, 0xffb81f], [0x5fe08a, 0x3fc06a], [0x8c5cff, 0x6a3ee0], [0xf4f4f4, 0xdcdcdc], [0x1b1530, 0x2a2440], [0xff8a1f, 0xe06a10], [0xe8262b, 0xb81a20], [0x2f6fd8, 0x1f4fb8], [0xff6a6a, 0xe04a4a], [0xa8e07a, 0x88c05a], [0xc8a0ff, 0xa880e0], [0x9ae0d8, 0x7ac0b8]];
    const PANTS = [0x1b1a22, 0x2a2a3a, 0x2f6fd8, 0x9cc0e8, 0xf4f4f4, 0xe8e0cc, 0x8c5cff, 0x5a6a7a, 0x7a8a5a, 0xc8b896, 0x2a3a6a, 0xff4fa3];
    const SHOES = [0xffffff, 0xf4f4f4, 0x1b1530, 0xff4fa3, 0xe8262b, 0x2f6fe8, 0xffd23f, 0x2a2a30];
    const LEI = [0xffd23f, 0xff4fa3, 0xffffff, 0x3fd0ff, 0x5fe08a, 0xff8a1f, 0x8c5cff];
    const F_HAIR = ["long", "long", "bob", "bun", "chanel", "afro", "mila", "curlMop", "long"], M_HAIR = ["short", "taper", "spiky", "quiff", "shaggy", "cap", "afroLow", "surf", "curlMop", "guard", "afro", "bald"];
    const PRINTS = [null, null, "hib", "star", "num"];
    for (let i = 0; i < GX_N; i++) {
      const fem = i % 2 === 0, skin = pick(SKIN), hs = pick(fem ? F_HAIR : M_HAIR), hc = pick(HAIRC), tp = pick(TOPS), sh = pick(SHOES);
      const L = { name: "galera", face: "gx" + i, skin, hair: hc, hairStyle: hs, part: pick(["side", "center", undefined]), top: tp[0], top2: tp[1], pants: pick(PANTS), shoe: sh, shoeToe: sh, sole: 0xf4f1ea, lace: sh, socks: skin,
        sleeve: "short", tee: "loose", idle: "calm", lei: [pick(LEI), pick(LEI), pick(LEI)] };
      if (hs === "cap" || hs === "guard") L.capC = pick([0xffd23f, 0x1b1530, 0xe0302b, 0x2f6fd8, 0xf4f4f4, 0x5fe08a]);
      if (rr() < 0.25) L.hairTip = pick([0xf4e0a0, 0xe8cf8a, 0xff4fa3]);
      if (fem) Object.assign(L, { crop: rr() < 0.6, flare: 0.8 + rr() * 0.5, pantsR: 0.8 + rr() * 0.06, scale: 0.85 + rr() * 0.05, shoulder: 0.88 + rr() * 0.03, platform: rr() < 0.3 ? 1 : 0,
        npc: { lash: 1, lips: pick([0xd04a7a, 0xb83a5a, 0xe0507a, 0x9a2a4a, 0xc8405a, 0x8a3a4a]), mouth: pick(["smile", "smile", "o", "flat"]), freckles: rr() < 0.2 ? 1 : 0, iris: pick(["#4a2e1a", "#3a6a9a", "#3a9a5a", "#2a1a10"]) } });
      else Object.assign(L, { print: pick(PRINTS), flare: 0.4 + rr() * 0.4, pantsR: 0.8 + rr() * 0.1, jacket: rr() < 0.15, inner: 0xf4f4f4, bermuda: rr() < 0.2, shoulder: 1.0 + rr() * 0.1,
        npc: { mouth: pick(["smile", "smile", "o", "flat"]), beard: rr() < 0.3 ? hc : 0, mustache: rr() < 0.1 ? hc : 0, freckles: rr() < 0.15 ? 1 : 0 } });
      if (rr() < 0.15) L.shades = true; else if (rr() < 0.12) { L.glasses = true; L.glassCol = pick([0x1b1530, 0xff4fa3, 0x8a6a4a]); }
      if (rr() < 0.3) L.wristband = pick(LEI);
      if (rr() < 0.15 && !fem) L.chainBig = pick([0xe8b830, 0xd5dbe8]);
      LOOKS["gx" + i] = L;
    }
  }
  // Neide da Sorveteria Pinguim: atendente de avental rosa e cabelo preso
  LOOKS.neide = Object.assign({}, LOOKS.npc10, { name: "Neide", top: 0xffffff, top2: 0xeeeeee, apron: 0xff8fc8, pants: 0x3a4a7a, hairStyle: "bun", sleeve: "short" });

  // ---------- rostos pintados (256x256 cada) ----------
  function face(g, key, L) {
    const [X0, Y0, SZ = 256] = FACE[key];
    const skin = "#" + L.skin.toString(16).padStart(6, "0");
    g.save();
    // rosto menor (moradores): desenha no mesmo espaço de 256 e encolhe
    if (SZ !== 256) { g.translate(X0, Y0); g.scale(SZ / 256, SZ / 256); }
    const X = SZ !== 256 ? 0 : X0, Y = SZ !== 256 ? 0 : Y0;
    g.beginPath();
    g.rect(X, Y, 256, 256);
    g.clip();
    g.fillStyle = skin;
    g.fillRect(X, Y, 256, 256);
    g.lineCap = "round";
    g.lineJoin = "round";
    const ex = (s) => X + 128 + s * 42, ey = Y + 118;
    const eye = (s, o = {}) => {
      const x = ex(s), y = ey, w = o.w || 30, h = o.h || 22;
      g.fillStyle = "#fff";
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(x, y, w, h, 0, 0, 7);
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = o.iris || "#4a2a18";
      g.beginPath();
      const lx = o.lx || 0;
      g.arc(x + s * -2 + lx, y + (o.look || 0), h * 0.95, 0, 7);
      g.fill();
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x + s * -2 + lx, y + (o.look || 0), h * 0.5, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x + 6 + lx, y - 7 + (o.look || 0), h * 0.28, 0, 7);
      g.fill();
      g.restore();
      // pálpebra superior grossa (traço de mangá/cartum)
      g.lineWidth = 9;
      g.beginPath();
      g.ellipse(x, y, w + 1, h + 1, 0, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
      if (o.lash) {
        g.lineWidth = 5;
        for (const k of [0, 1]) {
          g.beginPath();
          g.moveTo(x + s * (w - 2), y - h * 0.5 - k * 6);
          g.lineTo(x + s * (w + 12), y - h * 0.8 - k * 10);
          g.stroke();
        }
      }
    };
    const brow = (s, tilt = 0, yo = 0) => {
      g.strokeStyle = o2(L.browCol) || INK;
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(ex(s) - s * 26, ey - 40 + yo - tilt * s * 0);
      g.quadraticCurveTo(ex(s), ey - 50 + yo - tilt, ex(s) + s * 28, ey - 40 + yo + tilt);
      g.stroke();
      g.strokeStyle = INK;
    };
    const o2 = (c) => (c ? "#" + c.toString(16).padStart(6, "0") : null);
    const nose = () => {
      g.strokeStyle = "rgba(60,25,15,.55)";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(X + 132, Y + 150);
      g.quadraticCurveTo(X + 140, Y + 168, X + 126, Y + 170);
      g.stroke();
      g.strokeStyle = INK;
    };
    const blush = (a = 0.35) => {
      g.fillStyle = `rgba(255,110,120,${a})`;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(ex(s) + s * 10, ey + 42, 20, 10, 0, 0, 7);
        g.fill();
      }
    };
    const my = Y + 196;
    if (key === "kf") {
      // olhos amendoados menores, pálpebra pesada; sobrancelhas grossas, uma arqueada; meio sorriso
      for (const sd of [-1, 1]) {
        const x = ex(sd), y = ey + 4;
        g.fillStyle = "#fff";
        g.strokeStyle = INK;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 26, y + 2);
        g.quadraticCurveTo(x - 4 * sd, y - 17, x + 26, y - 2);
        g.quadraticCurveTo(x + 2 * sd, y + 12, x - 26, y + 2);
        g.closePath();
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = "#3a200f";
        g.beginPath();
        g.arc(x - sd * 3, y - 1, 12, 0, 7);
        g.fill();
        g.fillStyle = INK;
        g.beginPath();
        g.arc(x - sd * 3, y - 1, 6, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(x - sd * 3 + 4, y - 5, 3, 0, 7);
        g.fill();
        g.restore();
        // pálpebra de cima grossa, puxada pra fora
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(x - 27 * sd * -1 - 0, y + 1);
        g.moveTo(x + (sd < 0 ? 28 : -28), y + 2);
        g.quadraticCurveTo(x - 4 * sd, y - 18, x + (sd < 0 ? -30 : 30), y - 4);
        g.stroke();
      }
      // sobrancelhas: grossas e afinando nas pontas
      const browK = (sd, lift) => {
        const x = ex(sd), y = ey - 30;
        g.fillStyle = "#24130a";
        g.beginPath();
        g.moveTo(x - sd * 30, y + 8);
        g.quadraticCurveTo(x - sd * 6, y - 8 - lift, x + sd * 30, y - 2 - lift * 0.4);
        g.quadraticCurveTo(x - sd * 4, y + 2 - lift, x - sd * 30, y + 14);
        g.closePath();
        g.fill();
      };
      browK(-1, 9);
      browK(1, 1);
      // nariz: dorso + asa
      g.strokeStyle = "rgba(70,30,12,.6)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X + 120, Y + 128);
      g.quadraticCurveTo(X + 116, Y + 152, X + 122, Y + 166);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(X + 114, Y + 168);
      g.quadraticCurveTo(X + 128, Y + 176, X + 144, Y + 166);
      g.stroke();
      // meio sorriso confiante
      g.strokeStyle = INK;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(X + 102, my - 4);
      g.quadraticCurveTo(X + 132, my + 6, X + 158, my - 14);
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X + 156, my - 18);
      g.lineTo(X + 162, my - 8);
      g.stroke();
      g.strokeStyle = "rgba(90,30,20,.35)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X + 116, my + 14);
      g.quadraticCurveTo(X + 130, my + 18, X + 144, my + 12);
      g.stroke();
    } else if (key === "kaua") {
      eye(-1, { look: 5, iris: "#3f7fd0", h: 20 });
      eye(1, { look: 5, iris: "#3f7fd0", h: 20 });
      g.strokeStyle = "#c79a3a";
      for (const s of [-1, 1]) {
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(ex(s) - s * 24, ey - 38);
        g.quadraticCurveTo(ex(s), ey - 34, ex(s) + s * 26, ey - 30);
        g.stroke();
      }
      nose();
      blush(0.5);
      // boquinha tímida torta
      g.strokeStyle = INK;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(X + 112, my - 4);
      g.quadraticCurveTo(X + 128, my + 2, X + 146, my - 8);
      g.stroke();
      // sardinhas
      g.fillStyle = "rgba(170,100,60,.6)";
      for (const [dx, dy] of [[-62, 40], [-50, 46], [-56, 52], [52, 42], [62, 48], [56, 54]]) {
        g.beginPath();
        g.arc(X + 128 + dx, ey + dy, 3, 0, 7);
        g.fill();
      }
    } else if (key === "manu") {
      eye(-1, { lash: true, w: 28, h: 21, iris: "#2f9a52" });
      eye(1, { lash: true, w: 28, h: 21, iris: "#2f9a52" });
      brow(-1, 6, -6);
      brow(1, 6, -6);
      blush(0.55);
      g.strokeStyle = "rgba(60,25,15,.4)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X + 128, Y + 160);
      g.lineTo(X + 124, Y + 168);
      g.stroke();
      // sorriso aberto com fileira de dentes de cima (contorno só no lábio, sem círculo)
      const mouth = () => {
        g.beginPath();
        g.moveTo(X + 100, my - 12);
        g.quadraticCurveTo(X + 128, my - 2, X + 158, my - 14);
        g.quadraticCurveTo(X + 148, my + 16, X + 128, my + 17);
        g.quadraticCurveTo(X + 108, my + 15, X + 100, my - 12);
        g.closePath();
      };
      g.fillStyle = "#8a2440";
      mouth();
      g.fill();
      g.save();
      mouth();
      g.clip();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.moveTo(X + 98, my - 14);
      g.quadraticCurveTo(X + 128, my - 4, X + 160, my - 16);
      g.lineTo(X + 160, my - 2);
      g.quadraticCurveTo(X + 128, my + 8, X + 98, my);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(120,110,130,.6)";
      g.lineWidth = 2;
      for (const dx of [-16, -5, 6, 17]) {
        g.beginPath();
        g.moveTo(X + 128 + dx, my - 8);
        g.lineTo(X + 128 + dx, my + 3);
        g.stroke();
      }
      g.fillStyle = "#ff8fa0";
      g.beginPath();
      g.ellipse(X + 132, my + 17, 15, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      g.strokeStyle = INK;
      g.lineWidth = 6;
      mouth();
      g.stroke();
    } else if (key === "gabi" || key === "kauane") {
      const gb = key === "gabi";
      // pálpebra de cima mais baixa (olhar tranquilo na Gabi, de lado e desconfiado na Kauane)
      for (const sd of [-1, 1]) {
        eye(sd, gb ? { w: 27, h: 17, iris: "#6b6a3a", look: 3 } : { w: 28, h: 18, iris: "#3a2214", look: 2, lx: 7 });
        const x = ex(sd), y = ey;
        // delineado gatinho saindo do canto de fora
        g.strokeStyle = INK;
        g.fillStyle = INK;
        g.beginPath();
        g.moveTo(x + sd * 14, y - (gb ? 16 : 17));
        g.quadraticCurveTo(x + sd * 26, y - 12, x + sd * (gb ? 44 : 50), y - (gb ? 20 : 26));
        g.lineTo(x + sd * 27, y - 3);
        g.closePath();
        g.fill();
        // sobrancelhas
        g.fillStyle = "#" + L.browCol.toString(16).padStart(6, "0");
        g.beginPath();
        if (gb) {
          // finas e suaves
          g.moveTo(x - sd * 26, y - 36);
          g.quadraticCurveTo(x, y - 48, x + sd * 30, y - 38);
          g.quadraticCurveTo(x, y - 42, x - sd * 26, y - 30);
        } else {
          // retas e inclinadas pra dentro: cara de "não enche"
          g.moveTo(x - sd * 26, y - 28);
          g.lineTo(x + sd * 30, y - 46);
          g.lineTo(x + sd * 30, y - 38);
          g.lineTo(x - sd * 26, y - 20);
        }
        g.closePath();
        g.fill();
      }
      nose();
      blush(gb ? 0.3 : 0.22);
      if (!gb) {
        // sardas no nariz e nas bochechas
        g.fillStyle = "rgba(110,55,30,.55)";
        for (const [dx, dy] of [[-58, 36], [-46, 44], [-64, 48], [-36, 34], [52, 38], [64, 46], [44, 48], [34, 34], [-10, 30], [10, 32], [0, 40]]) {
          g.beginPath();
          g.arc(X + 128 + dx, ey + dy, 2.6, 0, 7);
          g.fill();
        }
      }
      // boca: Gabi de batom vermelho e sorriso calmo; Kauane com bico torto de deboche
      const lip = gb ? "#c8324a" : "#9a4256";
      g.fillStyle = lip;
      g.strokeStyle = INK;
      g.lineWidth = 4;
      g.beginPath();
      if (gb) {
        g.moveTo(X + 104, my - 6);
        g.quadraticCurveTo(X + 116, my - 18, X + 128, my - 10);
        g.quadraticCurveTo(X + 140, my - 18, X + 152, my - 6);
        g.quadraticCurveTo(X + 128, my + 14, X + 104, my - 6);
      } else {
        g.moveTo(X + 108, my - 2);
        g.quadraticCurveTo(X + 120, my - 14, X + 130, my - 8);
        g.quadraticCurveTo(X + 142, my - 16, X + 156, my - 14);
        g.quadraticCurveTo(X + 134, my + 12, X + 108, my - 2);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = "rgba(40,10,20,.7)";
      g.lineWidth = 3;
      g.beginPath();
      if (gb) { g.moveTo(X + 108, my - 6); g.quadraticCurveTo(X + 128, my - 1, X + 148, my - 6); }
      else { g.moveTo(X + 112, my - 3); g.quadraticCurveTo(X + 132, my - 4, X + 152, my - 13); }
      g.stroke();
    } else if (key === "julie") {
      // olhar de desafio (olho verde meio fechado), delineado curtinho, muita sarda e sorrisinho torto
      for (const sd of [-1, 1]) {
        eye(sd, { w: 28, h: 19, iris: "#3f8a52", look: 2, lx: -3 });
        const x = ex(sd), y = ey;
        g.fillStyle = INK;
        g.beginPath(); g.moveTo(x + sd * 18, y - 17); g.quadraticCurveTo(x + sd * 28, y - 12, x + sd * 40, y - 18); g.lineTo(x + sd * 28, y - 4); g.closePath(); g.fill();
        g.fillStyle = "#" + L.browCol.toString(16).padStart(6, "0");
        g.beginPath(); g.moveTo(x - sd * 24, y - 32 + (sd > 0 ? -6 : 0)); g.quadraticCurveTo(x, y - 46 + (sd > 0 ? -8 : 0), x + sd * 30, y - 38 + (sd > 0 ? -4 : 0)); g.lineTo(x + sd * 30, y - 33 + (sd > 0 ? -4 : 0)); g.quadraticCurveTo(x, y - 40 + (sd > 0 ? -8 : 0), x - sd * 24, y - 27 + (sd > 0 ? -6 : 0)); g.closePath(); g.fill();
      }
      nose();
      blush(0.35);
      g.fillStyle = "rgba(170,80,40,.62)";
      const R = ART.rng(31);
      for (let i = 0; i < 34; i++) {
        const sd = i % 2 ? 1 : -1, dx = sd * (14 + R() * 62), dy = 26 + R() * 34 - Math.abs(dx) * 0.08;
        g.beginPath(); g.arc(X + 128 + dx, ey + dy, 2 + R() * 1.8, 0, 7); g.fill();
      }
      for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(X + 120 + R() * 18, ey + 22 + R() * 26, 2.2, 0, 7); g.fill(); }
      // sorrisinho torto, de canto de boca
      g.strokeStyle = INK; g.lineWidth = 6;
      g.beginPath(); g.moveTo(X + 104, my - 6); g.quadraticCurveTo(X + 128, my + 8, X + 156, my - 16); g.stroke();
      g.fillStyle = "rgba(200,80,90,.55)"; g.beginPath(); g.ellipse(X + 128, my + 8, 12, 4, 0, 0, 7); g.fill();
    } else if (L.npc) {
      // moradores: olho, sobrancelha, boca e detalhes (bigode, óculos, rugas, batom, sardas)
      const o = L.npc;
      for (const sd of [-1, 1]) eye(sd, { iris: o.iris || "#4a2a18", h: o.old ? 15 : o.adult ? 16 : 20, w: o.old ? 26 : o.adult ? 27 : 28, lash: o.lash, look: 3 });
      if (o.adult) {
        // olhar de adulto tranquilo: pálpebra de cima meio caída (traço reto por cima do olho)
        g.strokeStyle = INK; g.lineWidth = 6; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(ex(sd) - 27, ey - 4); g.quadraticCurveTo(ex(sd), ey - 13, ex(sd) + 27, ey - 5); g.stroke(); }
      }
      if (o.old) { g.strokeStyle = INK; g.lineWidth = 8; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(ex(sd) - 26, ey - 6); g.quadraticCurveTo(ex(sd), ey - 18, ex(sd) + 26, ey - 6); g.stroke(); } }
      g.fillStyle = "#" + (o.brow || 0x2a1a10).toString(16).padStart(6, "0");
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(ex(sd) - sd * 26, ey - 34 - (o.brow2 || 0) * sd); g.quadraticCurveTo(ex(sd), ey - 46, ex(sd) + sd * 30, ey - 36 + (o.frown ? 8 : 0)); g.lineTo(ex(sd) + sd * 30, ey - 30 + (o.frown ? 8 : 0)); g.quadraticCurveTo(ex(sd), ey - 38, ex(sd) - sd * 26, ey - 28); g.fill(); }
      nose();
      blush(o.blush ?? 0.25);
      if (o.noseBig) { g.strokeStyle = "rgba(60,25,15,.6)"; g.lineWidth = 6; g.beginPath(); g.moveTo(X + 131, Y + 132); g.quadraticCurveTo(X + 150, Y + 168, X + 124, Y + 176); g.stroke(); g.beginPath(); g.arc(X + 112, Y + 168, 6, 0.2, 2.4); g.stroke(); }
      if (o.wing) { g.strokeStyle = INK; g.lineWidth = 7; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(ex(sd) + sd * 18, ey - 10); g.lineTo(ex(sd) + sd * 44, ey - 26); g.stroke(); } }
      if (o.nosering) { g.strokeStyle = "#d5dbe8"; g.lineWidth = 4; g.beginPath(); g.arc(X + 146, my - 40, 7, -0.6, 2.2); g.stroke(); }
      if (o.freckles) { g.fillStyle = "rgba(120,60,30,.5)"; for (const [dx, dy] of [[-56, 40], [-46, 48], [52, 42], [60, 48], [-60, 50], [44, 38]]) { g.beginPath(); g.arc(X + 128 + dx, ey + dy, 3, 0, 7); g.fill(); } }
      if (o.adult) {
        // marcas de expressão leves: bigode chinês, pé de galinha, duas linhas na testa e barba por fazer
        const br = o.brow || 0x2a1a10, rgb = [(br >> 16) & 255, (br >> 8) & 255, br & 255].join(",");
        g.strokeStyle = "rgba(110,55,30,.28)"; g.lineWidth = 4;
        for (const sd of [-1, 1]) {
          g.beginPath(); g.moveTo(X + 128 + sd * 30, my - 34); g.quadraticCurveTo(X + 128 + sd * 42, my - 16, X + 128 + sd * 36, my + 2); g.stroke();
          for (const k of [-1, 1]) { g.beginPath(); g.moveTo(ex(sd) + sd * 33, ey + k * 4); g.lineTo(ex(sd) + sd * 43, ey + k * 9); g.stroke(); }
        }
        g.strokeStyle = "rgba(110,55,30,.2)"; g.lineWidth = 3;
        for (const dy of [0, 11]) { g.beginPath(); g.moveTo(X + 92, ey - 64 + dy); g.quadraticCurveTo(X + 128, ey - 70 + dy, X + 164, ey - 64 + dy); g.stroke(); }
        // sombra leve de barba no maxilar (tom do cabelo, bem transparente)
        g.fillStyle = `rgba(${rgb},.14)`; g.beginPath(); g.moveTo(X + 72, my - 34); g.quadraticCurveTo(X + 80, my + 46, X + 128, my + 54); g.quadraticCurveTo(X + 176, my + 46, X + 184, my - 34); g.quadraticCurveTo(X + 166, my + 14, X + 128, my + 18); g.quadraticCurveTo(X + 90, my + 14, X + 72, my - 34); g.fill();
      }
      if (o.old) { g.strokeStyle = "rgba(80,40,20,.35)"; g.lineWidth = 4; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X + 128 + sd * 38, my - 24); g.quadraticCurveTo(X + 128 + sd * 46, my - 8, X + 128 + sd * 40, my + 6); g.stroke(); g.beginPath(); g.moveTo(ex(sd) + sd * 30, ey + 6); g.lineTo(ex(sd) + sd * 40, ey + 2); g.stroke(); } }
      if (o.lips) { g.fillStyle = "#" + o.lips.toString(16).padStart(6, "0"); g.beginPath(); g.moveTo(X + 106, my - 6); g.quadraticCurveTo(X + 128, my - 16, X + 150, my - 6); g.quadraticCurveTo(X + 128, my + 12, X + 106, my - 6); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 6; g.beginPath();
      if (o.mouth === "o") g.arc(X + 128, my - 2, 9, 0, 7);
      else if (o.mouth === "flat") { g.moveTo(X + 110, my - 4); g.lineTo(X + 146, my - 4); }
      else { g.moveTo(X + 104, my - 10); g.quadraticCurveTo(X + 128, my + 8, X + 152, my - 10); }
      g.stroke();
      if (o.mustache) { g.fillStyle = "#" + o.mustache.toString(16).padStart(6, "0"); g.beginPath(); g.moveTo(X + 96, my - 10); g.quadraticCurveTo(X + 112, my - 30, X + 128, my - 20); g.quadraticCurveTo(X + 144, my - 30, X + 160, my - 10); g.quadraticCurveTo(X + 128, my - 16, X + 96, my - 10); g.fill(); }
      if (o.goatee && o.goateeChin) {
        // cavanhaque só no queixo (sem bigode): um tufo afinando pra baixo
        g.fillStyle = "#" + o.goatee.toString(16).padStart(6, "0"); g.globalAlpha = 0.95; g.beginPath();
        g.moveTo(X + 114, my + 16); g.quadraticCurveTo(X + 113, my + 44, X + 128, my + 58); g.quadraticCurveTo(X + 143, my + 44, X + 142, my + 16); g.quadraticCurveTo(X + 128, my + 24, X + 114, my + 16); g.fill(); g.globalAlpha = 1;
      } else if (o.goatee) { g.fillStyle = "#" + o.goatee.toString(16).padStart(6, "0"); g.globalAlpha = 0.92; g.beginPath(); g.moveTo(X + 110, my + 10); g.quadraticCurveTo(X + 112, my + 46, X + 128, my + 52); g.quadraticCurveTo(X + 144, my + 46, X + 146, my + 10); g.quadraticCurveTo(X + 128, my + 20, X + 110, my + 10); g.fill(); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(X + 128 + sd * 30, my - 12); g.quadraticCurveTo(X + 128 + sd * 34, my + 8, X + 128 + sd * 20, my + 16); g.lineTo(X + 128 + sd * 16, my + 12); g.quadraticCurveTo(X + 128 + sd * 26, my + 2, X + 128 + sd * 24, my - 10); g.fill(); } g.globalAlpha = 1; }
      if (o.beard) { g.fillStyle = "#" + o.beard.toString(16).padStart(6, "0"); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(X + 70, my - 30); g.quadraticCurveTo(X + 80, my + 50, X + 128, my + 56); g.quadraticCurveTo(X + 176, my + 50, X + 186, my - 30); g.quadraticCurveTo(X + 170, my + 18, X + 128, my + 20); g.quadraticCurveTo(X + 86, my + 18, X + 70, my - 30); g.fill(); g.globalAlpha = 1; }
      if (o.glasses) { g.strokeStyle = "#" + o.glasses.toString(16).padStart(6, "0"); g.lineWidth = 7; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(ex(sd), ey, 34, 28, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(ex(-1) + 34, ey - 4); g.lineTo(ex(1) - 34, ey - 4); g.stroke(); }
    } else {
      eye(-1, {});
      eye(1, {});
      brow(-1, 3);
      brow(1, 3);
      nose();
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(X + 100, my - 10);
      g.quadraticCurveTo(X + 128, my + 12, X + 158, my - 12);
      g.stroke();
    }
    g.restore();
  }
  // ---------- expressões: cópias do rosto com olhos e boca trocados (o shader troca na hora) ----------
  // happy: olhos fechados rindo; goofy: sorriso bobo; nervous: olho arregalado, boca tremida e gotinha de suor;
  // smile: olhar suave e sorriso; surprise: boca em "o"; sing: olhos fechados e boca aberta (curtindo a música); voc: cantando de olho aberto
  const EXPR_LIST = { kf: ["goofy", "happy"], julie: ["happy", "smile"], kaua: ["nervous", "happy"], mila: ["smile", "happy"], gabi: ["happy", "surprise", "voc", "sing"], kauane: ["happy", "surprise"],
    diogo: ["happy"], cabeca: ["happy"], breno: ["happy"], analivia: ["happy"], lucas: ["happy"], betao: ["happy", "voc", "sing"] };
  const EXPR = {};
  {
    let k = 0;
    for (const key in EXPR_LIST) for (const e of EXPR_LIST[key]) { (EXPR[key] = EXPR[key] || {})[e] = [(k % 8) * 256, 2688 + Math.floor(k / 8) * 256, 256]; k++; }
    // olhares dos cantores (Gabi e Betão): ficam no canto livre embaixo do atlas
    EXPR.gabi.alto = [1024, 3840, 256]; EXPR.gabi.forte = [1280, 3840, 256]; EXPR.betao.alto = [1536, 3840, 256]; EXPR.betao.forte = [1792, 3840, 256];
    // careta leve (quando a banda erra): dois cantos livres
    EXPR.gabi.careta = [1536, 3200, 256]; EXPR.betao.careta = [1792, 2432, 256];
    for (let i = 0; i < 28; i++) ["happy", "sing"].forEach((e, j) => { const q = i * 2 + j; (EXPR["fx" + i] = EXPR["fx" + i] || {})[e] = [(q % 16) * 128, 3456 + Math.floor(q / 16) * 128, 128]; });
    for (let i = 0; i < GX_N; i++) EXPR["gx" + i] = { happy: GX_CELLS[i * 2 + 1] };
  }
  function faceExpr(g, key, L, ex0, slot) {
    const keep = FACE[key];
    FACE[key] = slot; face(g, key, L); FACE[key] = keep;
    const [X0, Y0, SZ = 256] = slot, skin = "#" + L.skin.toString(16).padStart(6, "0");
    g.save();
    if (SZ !== 256) { g.translate(X0, Y0); g.scale(SZ / 256, SZ / 256); }
    const X = SZ !== 256 ? 0 : X0, Y = SZ !== 256 ? 0 : Y0, ex = (s) => X + 128 + s * 42, ey = Y + 118, my = Y + 196;
    const cover = (x, y, rx, ry) => { g.fillStyle = skin; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const blushA = (a) => { g.fillStyle = `rgba(255,90,110,${a})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(ex(s) + s * 12, ey + 40, 22, 11, 0, 0, 7); g.fill(); } };
    g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
    const closedUp = () => { for (const s of [-1, 1]) { cover(ex(s), ey, 36, 28); g.lineWidth = 8; g.beginPath(); g.moveTo(ex(s) - 22, ey + 6); g.quadraticCurveTo(ex(s), ey - 16, ex(s) + 22, ey + 6); g.stroke(); } };
    const closedDown = () => { for (const s of [-1, 1]) { cover(ex(s), ey, 36, 28); g.lineWidth = 8; g.beginPath(); g.moveTo(ex(s) - 22, ey - 2); g.quadraticCurveTo(ex(s), ey + 12, ex(s) + 22, ey - 2); g.stroke(); } };
    const mouthCover = () => cover(X + 128, my - 4, 40, 22);
    if (ex0 === "happy") {
      closedUp(); mouthCover(); blushA(L.npc && L.npc.adult ? 0.12 : 0.4);
      g.fillStyle = "#5a1622"; g.beginPath(); g.moveTo(X + 100, my - 12); g.quadraticCurveTo(X + 128, my + 26, X + 156, my - 12); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
      g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(X + 128, my + 4, 12, 6, 0, 0, 7); g.fill();
      g.fillStyle = "#ffffff"; g.fillRect(X + 108, my - 11, 40, 6);
    } else if (ex0 === "sing") {
      closedDown(); mouthCover(); blushA(0.25);
      g.fillStyle = "#5a1622"; g.beginPath(); g.ellipse(X + 128, my - 2, 13, 17, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
    } else if (ex0 === "careta") {
      // careta leve de "ops": um olho apertado, o outro meio fechado, sobrancelha de preocupado e dente cerrado de lado
      const brow = "#" + (((L.npc && L.npc.brow) || L.browCol || L.hair || 0x3a2214).toString(16).padStart(6, "0"));
      for (const s of [-1, 1]) {
        cover(ex(s), ey - 8, 46, 42); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath();
        if (s < 0) { g.moveTo(ex(s) - 20, ey - 8); g.lineTo(ex(s) + 6, ey); g.lineTo(ex(s) - 20, ey + 8); }
        else { g.moveTo(ex(s) - 20, ey + 2); g.quadraticCurveTo(ex(s), ey - 6, ex(s) + 20, ey + 2); }
        g.stroke();
        g.strokeStyle = brow; g.lineWidth = 9; g.beginPath(); g.moveTo(ex(s) - s * 22, ey - 30); g.lineTo(ex(s) + s * 20, ey - 40); g.stroke();
      }
      g.strokeStyle = INK; mouthCover(); blushA(0.2);
      g.save(); g.translate(X + 132, my - 4); g.rotate(-0.12);
      g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect ? g.roundRect(-26, -9, 52, 18, 7) : g.rect(-26, -9, 52, 18); g.fill(); g.lineWidth = 6; g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(-24, 0); g.lineTo(24, 0); for (const x of [-12, 0, 12]) { g.moveTo(x, -8); g.lineTo(x, 8); } g.stroke(); g.restore();
    } else if (ex0 === "alto" || ex0 === "forte") {
      // alto: nota aguda, sobrancelha lá em cima, olho arregalado olhando pra cima e boca em "ó"
      // forte: refrão com força, sobrancelha franzida, olho apertadinho e boca bem aberta
      const iris = key === "gabi" ? "#6b6a3a" : (L.npc && L.npc.iris) || "#4a2e1a", lash = key === "gabi" || (L.npc && L.npc.lash), brow = "#" + (((L.npc && L.npc.brow) || L.browCol || L.hair || 0x3a2214).toString(16).padStart(6, "0"));
      for (const s of [-1, 1]) {
        cover(ex(s), ey - 10, 48, 46);
        if (ex0 === "alto") {
          g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(ex(s), ey, 23, 25, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
          g.fillStyle = iris; g.beginPath(); g.arc(ex(s) + s * 1, ey - 7, 12, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(ex(s) + s * 1, ey - 7, 6, 0, 7); g.fill();
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ex(s) + 5, ey - 12, 3.5, 0, 7); g.fill();
          if (lash) { g.lineWidth = 4; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(ex(s) + s * (12 + k * 6), ey - 22 + Math.abs(k) * 3); g.lineTo(ex(s) + s * (18 + k * 8), ey - 31 + Math.abs(k) * 3); g.stroke(); } }
          g.strokeStyle = brow; g.lineWidth = 9; g.beginPath(); g.moveTo(ex(s) - 22, ey - 44); g.quadraticCurveTo(ex(s), ey - 60, ex(s) + 22, ey - 44); g.stroke();
        } else {
          g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(ex(s) - 22, ey + 2); g.quadraticCurveTo(ex(s), ey - 8, ex(s) + 22, ey + 2); g.stroke();
          g.lineWidth = 5; g.beginPath(); g.moveTo(ex(s) - 16, ey + 9); g.quadraticCurveTo(ex(s), ey + 13, ex(s) + 16, ey + 9); g.stroke();
          if (lash) { g.lineWidth = 4; g.beginPath(); g.moveTo(ex(s) + s * 22, ey + 2); g.lineTo(ex(s) + s * 30, ey - 4); g.stroke(); }
          g.strokeStyle = brow; g.lineWidth = 9; g.beginPath(); g.moveTo(ex(s) - s * 24, ey - 32); g.lineTo(ex(s) + s * 18, ey - 22); g.stroke();
        }
      }
      g.strokeStyle = INK; mouthCover(); blushA(ex0 === "forte" ? 0.45 : 0.3);
      g.fillStyle = "#5a1622"; g.beginPath();
      if (ex0 === "alto") g.ellipse(X + 128, my, 13, 19, 0, 0, 7); else g.ellipse(X + 128, my - 2, 22, 15, 0, 0, 7);
      g.fill(); g.lineWidth = key === "gabi" ? 7 : 6; if (key === "gabi") g.strokeStyle = "#c8283c"; g.stroke(); g.strokeStyle = INK;
      if (ex0 === "forte") { g.fillStyle = "#ffffff"; g.fillRect(X + 112, my - 15, 32, 5); g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(X + 128, my + 7, 10, 4, 0, 0, 7); g.fill(); }
    } else if (ex0 === "voc") {
      // cantando de olho aberto: boca aberta de "a"
      mouthCover();
      g.fillStyle = "#5a1622"; g.beginPath(); g.ellipse(X + 128, my - 1, 17, 15, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
      g.fillStyle = "#ffffff"; g.fillRect(X + 116, my - 14, 24, 5);
    } else if (ex0 === "goofy") {
      mouthCover(); blushA(0.45);
      g.lineWidth = 7; g.beginPath(); g.moveTo(X + 94, my - 16); g.quadraticCurveTo(X + 130, my + 18, X + 164, my - 20); g.stroke();
      g.lineWidth = 5; g.beginPath(); g.moveTo(X + 92, my - 20); g.lineTo(X + 96, my - 10); g.moveTo(X + 166, my - 24); g.lineTo(X + 162, my - 14); g.stroke();
    } else if (ex0 === "nervous") {
      for (const s of [-1, 1]) { cover(ex(s), ey, 36, 28); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(ex(s), ey, 24, 22, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ex(s) + 2, ey + 2, 6, 0, 7); g.fill(); }
      mouthCover(); blushA(0.5);
      g.lineWidth = 6; g.beginPath(); g.moveTo(X + 100, my - 6); for (let i = 1; i <= 6; i++) g.lineTo(X + 100 + i * 9.5, my - 6 + (i % 2 ? -7 : 5)); g.stroke();
      g.fillStyle = "#9fe0ff"; g.strokeStyle = "#2a6aa8"; g.lineWidth = 4; g.beginPath(); g.moveTo(X + 214, Y + 62); g.quadraticCurveTo(X + 232, Y + 96, X + 214, Y + 104); g.quadraticCurveTo(X + 196, Y + 96, X + 214, Y + 62); g.fill(); g.stroke();
    } else if (ex0 === "smile") {
      for (const s of [-1, 1]) { g.fillStyle = skin; g.beginPath(); g.ellipse(ex(s), ey - 12, 36, 16, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(ex(s) - 24, ey - 2); g.quadraticCurveTo(ex(s), ey - 10, ex(s) + 24, ey - 2); g.stroke(); }
      mouthCover(); blushA(0.38);
      g.lineWidth = 7; g.beginPath(); g.moveTo(X + 104, my - 12); g.quadraticCurveTo(X + 128, my + 10, X + 152, my - 12); g.stroke();
    } else if (ex0 === "surprise") {
      mouthCover();
      g.fillStyle = "#5a1622"; g.beginPath(); g.ellipse(X + 128, my - 2, 11, 14, 0, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();
      for (const s of [-1, 1]) { g.lineWidth = 6; g.beginPath(); g.moveTo(ex(s) - 20, ey - 58); g.quadraticCurveTo(ex(s), ey - 70, ex(s) + 20, ey - 58); g.stroke(); }
    }
    if (L.npc && L.npc.mustache && ex0 !== "nervous") { g.fillStyle = "#" + L.npc.mustache.toString(16).padStart(6, "0"); g.beginPath(); g.moveTo(X + 96, my - 16); g.quadraticCurveTo(X + 112, my - 36, X + 128, my - 26); g.quadraticCurveTo(X + 144, my - 36, X + 160, my - 16); g.quadraticCurveTo(X + 128, my - 22, X + 96, my - 16); g.fill(); }
    g.restore();
  }
  // retângulo do rosto no atlas e o deslocamento até a expressão (pro shader)
  function faceUV(key, e) {
    const b = FACE[key], v = EXPR[key] && EXPR[key][e];
    if (!b || !v) return null;
    const bs = b[2] || 256;
    return { r: new Float32Array([b[0] / AW, b[1] / AH, (b[0] + bs) / AW, (b[1] + bs) / AH]), o: new Float32Array([(v[0] - b[0]) / AW, (v[1] - b[1]) / AH]) };
  }
  function paint(g) {
    for (const k in FACE) face(g, k, LOOKS[k]);
    for (const k in EXPR) for (const e in EXPR[k]) if (LOOKS[k] && FACE[k]) faceExpr(g, k, LOOKS[k], e, EXPR[k][e]);
    // estampas da galera da festa: banda de reggae (inventada), número de regata, hibisco havaiano, estrela
    {
      let x = 768 + 64, y = 2048 + 64;
      g.save();
      [["#d62828", 50], ["#f7c531", 38], ["#1f9a4a", 26]].forEach(([col, r]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      g.fillStyle = "#1b1530"; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
      g.font = '900 22px "Arial Black","Impact","DejaVu Sans",sans-serif'; g.textAlign = "center"; g.lineWidth = 5; g.strokeStyle = "#1b1530";
      g.strokeText("RAÍZES", x, y + 58); g.fillStyle = "#f7c531"; g.fillText("RAÍZES", x, y + 58);
      x = 896 + 64;
      g.font = '900 76px "Arial Black","Impact","DejaVu Sans",sans-serif'; g.lineWidth = 10; g.strokeStyle = "#ffffff";
      g.strokeText("07", x, y + 28); g.fillStyle = "#1b1530"; g.fillText("07", x, y + 28);
      x = 768 + 64; y = 2176 + 64;
      for (const [dx, dy, r, col] of [[-30, -26, 26, "#ff4fa3"], [32, 20, 22, "#ffffff"], [-22, 34, 16, "#ffd23f"], [30, -34, 14, "#ffffff"]]) {
        g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.ellipse(x + dx + Math.cos(a) * r * 0.55, y + dy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.34, a, 0, 7); g.fill(); }
        g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x + dx, y + dy, r * 0.18, 0, 7); g.fill();
      }
      g.fillStyle = "#2fae6a"; for (const [dx, dy, a] of [[8, -6, 0.6], [-40, 8, 2.4], [12, 46, 1.6]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 20, 7, a, 0, 7); g.fill(); }
      x = 896 + 64;
      g.fillStyle = "#ffd23f"; g.strokeStyle = "#1b1530"; g.lineWidth = 6; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 22 : 52; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    // faixa de equalizador da camiseta do DJ Luskinha (fundo transparente: aparece só a faixa)
    {
      const x = 256, y = 2048;
      g.save();
      // nas costas da camisa: "LUSKINHA" e o equalizador embaixo
      g.font = '900 46px "Arial Black","Impact","DejaVu Sans",sans-serif'; g.textAlign = "center"; g.lineJoin = "round";
      g.lineWidth = 8; g.strokeStyle = "#1b1530"; g.strokeText("LUSKINHA", x + 128, y + 58); g.fillStyle = "#ffffff"; g.fillText("LUSKINHA", x + 128, y + 58);
      const H = [10, 18, 26, 14, 30, 20, 12, 24, 32, 18, 12, 28, 16, 22, 10, 16, 30, 20];
      H.forEach((h, i) => { g.fillStyle = i % 4 === 2 ? "#ffd23f" : "#5fe08a"; g.fillRect(x + 22 + i * 12, y + 100 - h / 2, 8, h); });
      g.restore();
    }
    // nuvem da Manu
    {
      const x = 1984, y = 320;
      g.save();
      g.fillStyle = "#fff";
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.arc(x - 26, y + 8, 22, Math.PI * 0.5, Math.PI * 1.5);
      g.arc(x - 6, y - 14, 26, Math.PI * 1.1, Math.PI * 1.9);
      g.arc(x + 24, y - 4, 22, Math.PI * 1.3, Math.PI * 0.5);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      g.beginPath(); g.arc(x - 12, y + 2, 4, 0, 7); g.arc(x + 10, y + 2, 4, 0, 7); g.fill();
      g.lineWidth = 4;
      g.beginPath(); g.arc(x - 1, y + 8, 7, 0.2, Math.PI - 0.2); g.stroke();
      g.restore();
    }
    // tubarão da sola do shape do K.F. (desenho original, vertical: bico em cima)
    {
      const x = 1600, y = 256;
      g.save();
      g.fillStyle = "#1b1530";
      g.fillRect(x - 64, y, 128, 384);
      g.fillStyle = "#3fd0ff";
      g.fillRect(x - 64, y + 300, 128, 84);
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#ffd23f" : "#ff4fa3"; g.fillRect(x - 64, y + 300 + i * 6, 128, 3); }
      // corpo
      g.fillStyle = "#9fb4d0"; g.strokeStyle = "#fff"; g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, y + 22);
      g.quadraticCurveTo(x + 40, y + 120, x + 26, y + 250);
      g.lineTo(x + 44, y + 300); g.lineTo(x, y + 270); g.lineTo(x - 44, y + 300); g.lineTo(x - 26, y + 250);
      g.quadraticCurveTo(x - 40, y + 120, x, y + 22);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#e9eef7";
      g.beginPath(); g.moveTo(x, y + 60); g.quadraticCurveTo(x + 16, y + 140, x, y + 230); g.quadraticCurveTo(x - 16, y + 140, x, y + 60); g.fill();
      // nadadeiras
      g.fillStyle = "#9fb4d0";
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * 24, y + 140); g.lineTo(x + sd * 58, y + 190); g.lineTo(x + sd * 22, y + 175); g.closePath(); g.fill(); g.stroke(); }
      // boca e dentes
      g.fillStyle = "#e23b3b"; g.beginPath(); g.moveTo(x - 14, y + 70); g.quadraticCurveTo(x, y + 92, x + 14, y + 70); g.closePath(); g.fill();
      g.fillStyle = "#fff"; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 5 - 2.5, y + 71); g.lineTo(x + i * 5 + 2.5, y + 71); g.lineTo(x + i * 5, y + 78); g.fill(); }
      g.fillStyle = "#1b1530"; for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + sd * 11, y + 56, 4, 0, 7); g.fill(); }
      g.font = '900 30px "Arial Black","Impact","DejaVu Sans",sans-serif'; g.textAlign = "center";
      g.lineWidth = 6; g.strokeStyle = "#1b1530"; g.strokeText("SHARK", x, y + 350); g.fillStyle = "#fff"; g.fillText("SHARK", x, y + 350);
      g.restore();
    }
    // cifrão do shape do Kauã
    {
      const x = 1984, y = 448;
      g.save();
      g.font = '900 104px "Arial Black","Impact","DejaVu Sans",sans-serif';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = 14;
      g.strokeStyle = INK;
      g.lineJoin = "round";
      g.strokeText("$", x, y + 6);
      g.fillStyle = "#ffd23f";
      g.fillText("$", x, y + 6);
      g.restore();
    }
    // xadrezinho do tênis da Julie e o gato preto do shape dela
    {
      const x = 1024, y = 960;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#1b1530" : "#ffffff"; g.fillRect(x + i * 8, y + j * 8, 8, 8); }
      const cx = 1120, cy = 994;
      g.save(); g.beginPath(); g.rect(1088, 960, 64, 64); g.clip();
      g.fillStyle = "#b79cff"; g.fillRect(1088, 960, 64, 64);
      g.fillStyle = "#1b1530";
      g.beginPath(); g.ellipse(cx, cy + 8, 17, 15, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(cx, cy - 8, 13, 0, 7); g.fill();
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 4, cy - 18); g.lineTo(cx + sd * 13, cy - 26); g.lineTo(cx + sd * 12, cy - 11); g.fill(); }
      g.lineWidth = 5; g.strokeStyle = "#1b1530"; g.beginPath(); g.moveTo(cx + 15, cy + 16); g.quadraticCurveTo(cx + 30, cy + 10, cx + 26, cy - 6); g.stroke();
      g.fillStyle = "#ffd23f"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * 5, cy - 9, 2.6, 3.4, 0, 0, 7); g.fill(); }
      g.fillStyle = "#ff8fc8"; g.beginPath(); g.arc(cx, cy - 4, 1.6, 0, 7); g.fill();
      g.restore();
    }
    // leão da Gabi: faixas vermelho/amarelo/verde e um leão de juba em raios (desenho original)
    {
      const x = 1728, y = 256;
      g.save();
      g.beginPath(); g.rect(x - 64, y, 128, 384); g.clip();
      [["#d62828", 0], ["#f7c531", 128], ["#1f9a4a", 256]].forEach(([c, o]) => { g.fillStyle = c; g.fillRect(x - 64, y + o, 128, 128); });
      g.fillStyle = "rgba(27,21,48,.18)";
      for (let i = 0; i < 9; i++) g.fillRect(x - 64, y + 40 * i + 18, 128, 3);
      const cx = x, cy = y + 192;
      g.lineJoin = "round";
      // juba: raios grossos alternando ferrugem e mel
      for (let i = 0; i < 18; i++) {
        const a0 = (i / 18) * Math.PI * 2, a1 = ((i + 0.5) / 18) * Math.PI * 2, a2 = ((i + 1) / 18) * Math.PI * 2;
        const R0 = 34, R1 = i % 2 ? 60 : 54;
        g.fillStyle = i % 2 ? "#8a3f12" : "#c46a1c";
        g.strokeStyle = INK; g.lineWidth = 4;
        g.beginPath();
        g.moveTo(cx + Math.cos(a0) * R0, cy + Math.sin(a0) * R0);
        g.lineTo(cx + Math.cos(a1) * R1, cy + Math.sin(a1) * R1);
        g.lineTo(cx + Math.cos(a2) * R0, cy + Math.sin(a2) * R0);
        g.closePath(); g.fill(); g.stroke();
      }
      // cara
      g.fillStyle = "#f2b84b"; g.strokeStyle = INK; g.lineWidth = 5;
      g.beginPath(); g.ellipse(cx, cy + 2, 38, 40, 0, 0, 7); g.fill(); g.stroke();
      for (const sd of [-1, 1]) {
        g.fillStyle = "#f2b84b"; g.beginPath(); g.arc(cx + sd * 30, cy - 32, 11, 0, 7); g.fill(); g.stroke();
        g.fillStyle = "#c46a1c"; g.beginPath(); g.arc(cx + sd * 30, cy - 32, 5, 0, 7); g.fill();
        // olhos calmos meio fechados
        g.strokeStyle = INK; g.lineWidth = 5;
        g.beginPath(); g.arc(cx + sd * 14, cy - 6, 7, Math.PI * 0.1, Math.PI * 0.9); g.stroke();
      }
      g.fillStyle = "#fbe3b0"; g.beginPath(); g.ellipse(cx, cy + 20, 22, 16, 0, 0, 7); g.fill();
      g.fillStyle = INK; g.beginPath(); g.moveTo(cx - 9, cy + 8); g.lineTo(cx + 9, cy + 8); g.lineTo(cx, cy + 18); g.closePath(); g.fill();
      g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy + 18); g.lineTo(cx, cy + 24);
      g.quadraticCurveTo(cx - 8, cy + 31, cx - 14, cy + 25); g.moveTo(cx, cy + 24); g.quadraticCurveTo(cx + 8, cy + 31, cx + 14, cy + 25); g.stroke();
      // estrelinhas
      g.fillStyle = "#fff";
      for (const [sx, sy] of [[-40, 40], [38, 80], [-34, 320], [40, 350]]) {
        g.beginPath();
        for (let k = 0; k < 8; k++) { const r = k % 2 ? 4 : 10, a = (k / 8) * Math.PI * 2; g.lineTo(x + sx + Math.cos(a) * r, y + sy + Math.sin(a) * r); }
        g.closePath(); g.fill();
      }
      g.restore();
    }
    // shape da Kauane: fundo preto, raio rosa-choque e coroa (quem manda aqui)
    {
      const x = 1856, y = 256;
      g.save();
      g.beginPath(); g.rect(x - 64, y, 128, 384); g.clip();
      g.fillStyle = "#16141c"; g.fillRect(x - 64, y, 128, 384);
      g.fillStyle = "#2a2632";
      for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(x - 64, y + i * 40); g.lineTo(x + 64, y + i * 40 + 60); g.lineTo(x + 64, y + i * 40 + 70); g.lineTo(x - 64, y + i * 40 + 10); g.fill(); }
      g.lineJoin = "round"; g.strokeStyle = "#fff"; g.lineWidth = 6;
      // raio
      g.fillStyle = "#ff2e7a";
      g.beginPath();
      g.moveTo(x + 18, y + 120); g.lineTo(x - 34, y + 238); g.lineTo(x - 2, y + 238); g.lineTo(x - 22, y + 350);
      g.lineTo(x + 36, y + 214); g.lineTo(x + 4, y + 214); g.lineTo(x + 26, y + 120); g.closePath();
      g.fill(); g.stroke();
      // coroa
      g.fillStyle = "#ffd23f"; g.strokeStyle = INK; g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x - 42, y + 96); g.lineTo(x - 48, y + 40); g.lineTo(x - 24, y + 66); g.lineTo(x, y + 28); g.lineTo(x + 24, y + 66); g.lineTo(x + 48, y + 40); g.lineTo(x + 42, y + 96);
      g.closePath(); g.fill(); g.stroke();
      for (const [dx, c] of [[-24, "#ff2e7a"], [0, "#3fd0ff"], [24, "#ff2e7a"]]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + 82, 6, 0, 7); g.fill(); g.stroke(); }
      g.restore();
    }
  }

  // ---------- esqueleto ----------
  const BIND = { px: 0, py: 1.06, pz: 0, lean: 0, twist: 0, hy: 0, hp: 0, hF: [0.06, 0.92, 0.42], hB: [0.06, 0.92, -0.42], lf: 0, lb: 0 };
  function frames(base, p, feetBase, look) {
    const LEN = lenOf(look);
    feetBase = feetBase || base;
    const F = new Array(12);
    const torso = M.mul(base, M.mul(M.T(p.px, p.py, p.pz), M.mul(M.RY(p.twist), M.mul(M.RZ(-p.lean), M.RX(p.roll || 0)))));
    F[BONE.torso] = torso;
    F[BONE.head] = M.mul(torso, M.mul(M.T(0, LEN.torso + 0.04, 0), M.mul(M.RY(p.hy), M.mul(M.RZ(p.hp || 0), M.RX(p.hr || 0)))));
    const fwd = M.dir(base, [1, 0, 0]), along = M.dir(base, [0, 0, 1]);
    for (const [s, hz, fz, lift] of [["F", 0.1, 0.2, p.lf], ["B", -0.1, -0.2, p.lb]]) {
      const hip = M.pt(torso, [0, -0.04, hz]);
      let foot, fb = feetBase, yawF = look.skates || p.walk ? 0 : s === "F" ? 0.25 : -0.2;
      const pushing = p.push !== undefined && !look.skates;
      const pd = p.pushDir || 1;
      if (pushing && s === (p.pushFoot || "B")) {
        // pé de trás no chão, ao lado do shape: pisa perto do truck da frente e varre pra trás
        fb = base;
        const ph = p.push;
        let zz, yy;
        if (ph < 0.5) { const u = ph / 0.5; zz = pd * (0.12 - 0.62 * u); yy = 0.075; }
        else { const u = (ph - 0.5) / 0.5; zz = pd * (-0.5 + 0.62 * u); yy = 0.075 + Math.sin(u * Math.PI) * 0.13; }
        foot = M.pt(base, [0.2, yy, zz]);
        yawF = (-Math.PI / 2) * pd * 0.88;
      } else if (pushing) {
        // pé da frente gira e aponta pra onde o skate vai, em cima dos parafusos
        foot = M.pt(feetBase, [0.0, 0.21, pd * 0.17]);
        yawF = (-Math.PI / 2) * pd;
      } else if (look.skates) {
        // patins: pés quase embaixo do quadril (afastados de leve) e joelho apontando pra frente
        const fzS = s === "F" ? (p.fzF ?? 0.13) : (p.fzB ?? -0.13);
        const fxS = (s === "F" ? p.fxF : p.fxB) ?? (p.fx || 0);
        foot = M.pt(feetBase, [0.02 + fxS, 0.21 + lift, fzS]);
      } else foot = M.pt(feetBase, [0.02 + ((s === "F" ? p.fxF : p.fxB) || p.fx || 0), 0.21 + lift, (s === "F" ? p.fzxF : p.fzxB) ?? (p.walk ? (s === "F" ? p.fzF : p.fzB) : fz)]);
      const hint = look.skates || p.walk ? V.add(fwd, V.mul(along, hz > 0 ? 0.04 : -0.04)) : V.add(fwd, V.mul(along, hz > 0 ? 0.2 : -0.2));
      const k = ik(hip, foot, LEN.thigh, LEN.shin, hint);
      F[BONE["thigh" + s]] = seg(hip, k.mid, along);
      F[BONE["shin" + s]] = seg(k.mid, k.end, along);
      const fl = M.pt(M.inv(fb), k.end);
      // fy = abre a ponta do pé pro lado; fp = levanta a ponta (pé apoiado no calcanhar, sola pra frente)
      const fy = (s === "F" ? p.fyF : p.fyB) || 0, fp = (s === "F" ? p.fpF : p.fpB) || 0;
      F[BONE["foot" + s]] = M.mul(fb, M.mul(M.T(fl[0], fl[1], fl[2]), M.mul(M.RY(yawF + fy), M.RZ(fp))));
    }
    for (const [s, sz, ht] of [["F", 0.19, p.hF], ["B", -0.19, p.hB]]) {
      const sh = M.pt(torso, [0, LEN.torso - 0.08, sz * (look.shoulder || 1)]);
      const tgt = M.pt(ht[3] ? feetBase : base, ht);
      // cotovelo: por padrão pra trás e pra baixo; a pose pode mandar pra onde (eF/eB, no espaço do tronco) — tocando
      // instrumento o braço de palhetar passa por cima do corpo do violão em vez de atravessar
      const eh = s === "F" ? p.eF : p.eB, hint = eh ? M.dir(torso, eh) : M.dir(torso, [-0.4, -0.5, sz * 5]);
      const k = ik(sh, tgt, LEN.up, LEN.fore + 0.04, hint);
      F[BONE["up" + s]] = seg(sh, k.mid, fwd);
      F[BONE["fore" + s]] = seg(k.mid, k.end, fwd);
    }
    return F;
  }

  // ---------- construção da malha contínua ----------
  // Seções poligonais desenhadas à mão (x = frente, z = lado), em vez de círculos:
  // peito com plano frontal, calça com vinco na frente e traseira reta, membros hexagonais.
  const SEC = {
    torso: [[1, 0], [0.86, 0.62], [0.3, 1], [-0.55, 0.92], [-1, 0.35], [-1, -0.35], [-0.55, -0.92], [0.3, -1], [0.86, -0.62]],
    leg: [[1, 0], [0.5, 0.95], [-0.45, 1], [-1, 0.3], [-1, -0.3], [-0.45, -1], [0.5, -0.95]],
    limb: [[1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0], [-0.5, -0.87], [0.5, -0.87]],
  };
  const SMOOTH = 1; // seções do corpo com o dobro de lados (mais redondinho, sem perder as facetas)
  const FLAT = 0.25; // material de facetas chapadas (roupa, cabelo, calçado)
  // extrusão de um perfil lateral (x,y) com largura variável em z — calçados e patins
  function extrude(t, prof, wfn, col, mat = FLAT) {
    const st = t.v.length, n = prof.length;
    const L = prof.map(([x, y]) => [x, y, -wfn(x) / 2]), Rr = prof.map(([x, y]) => [x, y, wfn(x) / 2]);
    const cx = prof.reduce((s, p) => s + p[0], 0) / n, cy = prof.reduce((s, p) => s + p[1], 0) / n;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      t.quad(L[i], L[j], Rr[j], Rr[i], col, mat);
      t.tri([cx, cy, -wfn(cx) / 2], L[j], L[i], col, mat);
      t.tri([cx, cy, wfn(cx) / 2], Rr[i], Rr[j], col, mat);
    }
    t.orient([cx, cy, 0], st);
  }
  // lâmina pontuda (mechas, espetos): base retangular achatada + ponta
  // ---------- vento no cabelo (Julie na lembrança) ----------
  // Ajuste aqui (ou no console: PLAZA_WIND.speed = 1.4 etc.):
  //   speed    = velocidade do vento (1 = brisa normal, 2 = ventania)
  //   strength = força da brisa (0 = parado, 1 = normal, 1.6 = forte)
  //   gust     = força das rajadas que vêm de vez em quando (0 desliga)
  //   dir      = de onde o vento vem pra onde vai, no mundo [x, y, z] (o carro anda pra +z: vento de frente = [0, 0, -1])
  const WIND = { speed: 1.0, strength: 1.0, gust: 0.6, dir: [0, 0, -1] };
  if (typeof window !== "undefined") window.PLAZA_WIND = WIND;
  let WIND_PARTS = null; // enquanto monta um look com windHair, as mechas soltas vêm pra cá em vez de grudar na cabeça
  const rotAxis = (ax, a) => {
    const [x, y, z] = V.norm(ax), c2 = Math.cos(a), s = Math.sin(a), t1 = 1 - c2;
    return [t1 * x * x + c2, t1 * x * y + s * z, t1 * x * z - s * y, 0, t1 * x * y - s * z, t1 * y * y + c2, t1 * y * z + s * x, 0, t1 * x * z + s * y, t1 * y * z - s * x, t1 * z * z + c2, 0, 0, 0, 0, 1];
  };
  function shard(t, base, tip, w, w2, col, mat = FLAT) {
    const st = t.v.length;
    const d = V.norm(V.sub(tip, base));
    let u = V.cross(d, [0, 1, 0]);
    if (V.len(u) < 0.1) u = V.cross(d, [1, 0, 0]);
    u = V.norm(u);
    const v = V.cross(d, u);
    const P = [V.add(V.add(base, V.mul(u, w)), V.mul(v, w2)), V.add(V.sub(base, V.mul(u, w)), V.mul(v, w2)), V.sub(V.sub(base, V.mul(u, w)), V.mul(v, w2)), V.sub(V.add(base, V.mul(u, w)), V.mul(v, w2))];
    for (let i = 0; i < 4; i++) t.tri(P[i], P[(i + 1) % 4], tip, col, mat);
    t.quad(P[3], P[2], P[1], P[0], col, mat);
    t.orient(V.lerp(base, tip, 0.3), st);
  }
  function build(look) {
    const LEN = lenOf(look);
    const m = new Mesh();
    const F = frames(M.I(), bindOf(look), null, look);
    const c = (h) => hex(h);
    const skin = c(look.skin), top = c(look.top), top2 = c(look.top2), pants = c(look.pants);
    // seção desenhada em volta de um osso (twist gira a seção pra gerar facetas diagonais)
    const sec = (bone, y, S, rx, rz, w, o = {}) => {
      const Fm = F[bone], tw = o.twist || 0, ct = Math.cos(tw), st = Math.sin(tw);
      // perfil 2D da seção; com SMOOTH cada lado ganha um ponto no meio empurrado pra fora (mais redondo, ainda facetado)
      const loc = S.map(([x, z], i) => { const k = o.f ? o.f(i) : 1, xx = x * ct - z * st, zz = x * st + z * ct; return [xx * rx * k, zz * rz * k]; });
      let L2 = loc;
      if (SMOOTH) {
        L2 = [];
        for (let i = 0; i < loc.length; i++) {
          const p = loc[i], q = loc[(i + 1) % loc.length], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, rm = Math.hypot(mx, mz) || 1e-6, ra = (Math.hypot(p[0], p[1]) + Math.hypot(q[0], q[1])) / 2, s = 1 + (ra / rm - 1) * 0.7;
          L2.push(p, [mx * s, mz * s]);
        }
      }
      const pts = L2.map(([xx, zz]) => M.pt(Fm, [(o.ox || 0) + xx, y, (o.oz || 0) + zz]));
      return { pts, w: w || [bone, bone, 0] };
    };
    const chain = (rings, cols, capA, capB, mat = 0) => {
      const n = rings[0].pts.length;
      for (let r = 0; r < rings.length - 1; r++) {
        const A = rings[r], B = rings[r + 1], col = Array.isArray(cols[0]) ? cols[r] || cols[cols.length - 1] : cols;
        const mm = Array.isArray(mat) ? mat[r] ?? mat[mat.length - 1] : mat;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          m.tri(A.pts[i], B.pts[i], B.pts[j], col, mm, null, [A.w, B.w, B.w]);
          m.tri(A.pts[i], B.pts[j], A.pts[j], col, mm, null, [A.w, B.w, A.w]);
        }
      }
      const cap = (Rg, col, down, mm) => {
        const ctr = Rg.pts.reduce((s, p) => V.add(s, p), [0, 0, 0]).map((v) => v / n);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          if (down) m.tri(ctr, Rg.pts[j], Rg.pts[i], col, mm, null, [Rg.w, Rg.w, Rg.w]);
          else m.tri(ctr, Rg.pts[i], Rg.pts[j], col, mm, null, [Rg.w, Rg.w, Rg.w]);
        }
      };
      const c0 = Array.isArray(cols[0]) ? cols[0] : cols, c1 = Array.isArray(cols[0]) ? cols[cols.length - 1] : cols;
      const m0 = Array.isArray(mat) ? mat[0] : mat, m1 = Array.isArray(mat) ? mat[mat.length - 1] : mat;
      if (capA) cap(rings[0], c0, true, m0);
      if (capB) cap(rings[rings.length - 1], c1, false, m1);
    };
    const rigid = (bone, build, sc = 1) => {
      const t = new Mesh();
      build(t);
      const Fm = F[bone];
      for (let i = 0; i < t.v.length; i += 12) {
        const p = M.pt(Fm, [t.v[i] * sc, t.v[i + 1] * sc, t.v[i + 2] * sc]);
        const n = M.dir(Fm, [t.v[i + 3], t.v[i + 4], t.v[i + 5]]);
        t.v[i] = p[0]; t.v[i + 1] = p[1]; t.v[i + 2] = p[2];
        t.v[i + 3] = n[0]; t.v[i + 4] = n[1]; t.v[i + 5] = n[2];
      }
      t.w = [];
      for (let i = 0; i < t.v.length / 12; i++) t.w.push(bone, bone, 0);
      m.merge(t);
    };
    const T0 = BONE.torso, HD = BONE.head, S9 = SEC.torso;
    const SHW = look.shoulder || 1, TL = LEN.torso;
    const loose = look.tee === "loose";
    const low = look.overall ? c(look.dress) : pants;
    const beltC = c(0x161320);
    // ----- tronco: quadril (calça) -> cinto -> barra da camiseta solta -> peito -> ombros -> pescoço -----
    const tor = [], tc = [], tm = [];
    const P = (y, rx, rz, col, mat, w) => { tor.push(sec(T0, y, S9, rx, rz, w)); if (col) { tc.push(col); tm.push(mat); } };
    P(-0.17, 0.11, 0.13, low, FLAT);
    P(-0.08, 0.14, 0.19, low, FLAT);
    P(0.0, 0.135, 0.18, look.belt ? beltC : low, look.belt ? 0 : FLAT);
    if (look.belt) P(0.075, 0.138, 0.183, look.crop ? skin : top, look.crop ? 0 : FLAT);
    // ressalto da barra: a camiseta cai por cima da cintura
    const hem = look.overall ? 0.02 : loose ? 0.08 : 0.06;
    if (look.flannel) {
      // flanela: faixas claras e escuras na altura do tronco dão o xadrez
      const K = [[hem, loose ? 0.168 : 0.142, loose ? 0.215 : 0.185], [0.2, loose ? 0.158 : 0.132, (loose ? 0.208 : 0.17) * SHW], [0.31, 0.155, 0.21 * SHW], [0.4, 0.13, 0.235 * SHW]];
      const at = (y) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= y) i++; const a = K[i], b = K[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
      const dark = c(look.top2);
      [hem, 0.1, 0.125, 0.2, 0.225, 0.29, 0.315, 0.37, 0.4].forEach((y, i) => { const [rx, rz] = at(y); P(y, rx, rz, i % 2 ? dark : top, FLAT); });
    } else if (look.crop) {
    P(0.17, 0.134, 0.172, skin, 0);
    P(0.2, 0.138, 0.178, top, FLAT);
    } else {
    P(hem, loose ? 0.168 : 0.142, loose ? 0.215 : 0.185, top, FLAT);
    P(0.2, loose ? 0.158 : 0.132, loose ? 0.208 * SHW : 0.17, top, FLAT);
    P(0.31, 0.155, 0.21 * SHW, top, FLAT);
    P(0.4, 0.13, 0.235 * SHW, top, FLAT);
    }
    P(TL - 0.015, 0.09, 0.19 * SHW, look.hood ? top : skin, look.hood ? FLAT : 0);
    P(TL + 0.02, 0.058, 0.064, skin, 0);
    P(TL + 0.11, 0.054, 0.058, null, 0, [T0, HD, 0.6]);
    chain(tor, tc, true, false, tm);
    rigid(T0, (t) => {
      if (look.belt) {
        t.box(0.128, 0.008, -0.05, 0.168, 0.07, 0.05, c(0xd5dbe8), { m: 1 });
        t.box(0.163, 0.022, -0.028, 0.172, 0.056, 0.028, beltC);
        shard(t, [0.11, 0.04, 0.13], [0.06, -0.09, 0.17], 0.018, 0.006, beltC);
      }
      if (look.lei) {
        // colar havaiano de flores
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2, fr = Math.max(0, Math.cos(a));
          const p2 = [Math.cos(a) * 0.095 + 0.02 + fr * 0.04, TL - 0.02 - fr * fr * 0.11, Math.sin(a) * 0.135];
          t.ball(p2, 0.026, c(look.lei[i % look.lei.length]), FLAT, 5, 3, { sy: 0.7 });
        }
      }
      if (look.chainBig) {
        const N3 = [[0.05, TL + 0.0, 0.07], [0.14, TL - 0.08, 0.05], [0.16, TL - 0.13, 0.0], [0.14, TL - 0.08, -0.05], [0.05, TL + 0.0, -0.07]];
        for (let i = 0; i < N3.length - 1; i++) t.tube(N3[i], N3[i + 1], 0.012, 0.012, 4, c(look.chainBig), 1, { cap: false });
      }
      if (look.shells) {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, fr = Math.max(0, Math.cos(a)); t.ball([Math.cos(a) * 0.075 + fr * 0.03, TL + 0.0 - fr * 0.05, Math.sin(a) * 0.07], 0.012, c(look.shells), 0, 4, 3); }
      }
      if (look.collarShades) {
        for (const sd of [-1, 1]) t.ball([0.15, TL - 0.1, sd * 0.03], 0.026, c(0x17151f), 2, 6, 4, { sx: 0.4, sy: 0.8 });
        t.tube([0.16, TL - 0.08, -0.01], [0.16, TL - 0.08, 0.01], 0.004, 0.004, 3, c(0x0e0d12), 1);
      }
      if (look.choker) {
        t.tube([0, TL + 0.01, 0], [0, TL + 0.04, 0], 0.066, 0.066, 10, c(look.choker), FLAT, { cap: false });
        t.tube([0.066, TL + 0.0, -0.012], [0.066, TL + 0.0, 0.012], 0.014, 0.014, 6, c(0xd5dbe8), 1, { cap: false });
      }
      if (look.lock) {
        const L1 = [[0.05, TL + 0.0, 0.07], [0.13, TL - 0.07, 0.05], [0.15, TL - 0.11, 0.0], [0.13, TL - 0.07, -0.05], [0.05, TL + 0.0, -0.07]];
        for (let i = 0; i < L1.length - 1; i++) t.tube(L1[i], L1[i + 1], 0.004, 0.004, 3, c(look.lock), 1, { cap: false });
        t.box(0.148, TL - 0.155, -0.018, 0.162, TL - 0.115, 0.018, c(look.lock), { m: 1 });
        t.tube([0.155, TL - 0.115, -0.01], [0.155, TL - 0.1, 0.0], 0.004, 0.004, 3, c(look.lock), 1);
        t.tube([0.155, TL - 0.1, 0.0], [0.155, TL - 0.115, 0.01], 0.004, 0.004, 3, c(look.lock), 1);
      }
      if (look.chain && !look.jacket) {
        const W = [[0.1, 0.02, 0.15], [0.07, -0.1, 0.19], [-0.02, -0.13, 0.19], [-0.1, -0.06, 0.15]];
        for (let i = 0; i < W.length - 1; i++) t.tube(W[i], W[i + 1], 0.006, 0.006, 3, c(look.chain), 1, { cap: false });
      }
      if (look.chain && look.jacket) {
        // corrente prata por cima da camiseta
        const N2 = [[0.05, TL + 0.0, 0.065], [0.14, TL - 0.08, 0.035], [0.15, TL - 0.1, 0.0], [0.14, TL - 0.08, -0.035], [0.05, TL + 0.0, -0.065]];
        for (let i = 0; i < N2.length - 1; i++) t.tube(N2[i], N2[i + 1], 0.006, 0.006, 3, c(look.chain), 1, { cap: false });
      }
      if (look.backPrint) t.decal([-0.176, 0.3, 0], [0, 0, 1], [0, 1, 0], 0.3, 0.15, SPR[look.backPrint]);
      if (look.print) t.decal(look.overall ? [0.152, 0.17, 0] : [0.168, 0.29, 0], [0, 0, -1], [0, 1, 0], look.overall ? 0.11 : 0.18, look.overall ? 0.11 : 0.18, SPR[look.print]);
      if (look.hood) {
        t.ball([-0.11, TL - 0.02, 0], 0.13, V.mul(top, 0.85), FLAT, 7, 3, { sx: 0.65, sy: 0.55 });
        t.box(0.125, 0.12, -0.012, 0.145, TL - 0.05, 0.012, top2);
      }
      if (look.tie) {
        // gola em duas abas + gravata frouxa e torta
        for (const s of [-1, 1]) t.tri([0.06, TL + 0.01, s * 0.035], [0.135, TL - 0.075, s * 0.11], [0.05, TL - 0.03, s * 0.115], c(0xffffff), FLAT);
        t.box(0.11, TL - 0.075, -0.024, 0.145, TL - 0.035, 0.024, c(look.tie), { m: FLAT });
        t.quad([0.145, TL - 0.075, -0.02], [0.145, TL - 0.075, 0.02], [0.168, 0.15, 0.05], [0.168, 0.15, 0.0], c(look.tie), FLAT);
        t.tri([0.168, 0.15, 0.05], [0.168, 0.15, 0.0], [0.17, 0.105, 0.027], c(look.tie), FLAT);
        for (let i = 0; i < 3; i++) t.box(0.142, 0.12 + i * 0.08, 0.04, 0.152, 0.135 + i * 0.08, 0.055, c(0xffffff));
      }
      if (look.walkman) {
        t.tube([0.0, -0.04, 0.18], [0.0, -0.04, 0.215], 0.072, 0.072, 10, c(0xd5dbe8), 1, { capCol: c(0xe9edf5) });
        t.tube([0.0, -0.04, 0.215], [0.0, -0.04, 0.22], 0.038, 0.038, 10, c(0xe23b3b), 0);
        const wc = c(look.earbud ? 0xf4f4f4 : 0x1b1530);
        t.tube([0.06, -0.01, 0.18], [0.17, TL - 0.12, 0.12], 0.006, 0.006, 3, wc, 0, { cap: false });
        t.tube([0.17, TL - 0.12, 0.12], [0.06, TL + 0.04, 0.08], 0.006, 0.006, 3, wc, 0, { cap: false });
      }
      if (look.jacket) {
        // frente aberta mostrando a blusa (segue o contorno do peito) + gola de pelúcia
        const inner = c(look.inner), ys = [hem + 0.01, 0.2, 0.31, 0.4, TL - 0.03], rx = [0.17, 0.16, 0.157, 0.132, 0.094];
        for (let i = 0; i < ys.length - 1; i++) {
          const w0 = 0.03 + i * 0.008, w1 = 0.03 + (i + 1) * 0.008;
          t.quad([rx[i] + 0.004, ys[i], -w0], [rx[i] + 0.004, ys[i], w0], [rx[i + 1] + 0.004, ys[i + 1], w1], [rx[i + 1] + 0.004, ys[i + 1], -w1], inner, FLAT);
          for (const sd of [-1, 1]) t.box(rx[i] - 0.004, ys[i], sd * (w0 + 0.004) - 0.008, rx[i] + 0.014, ys[i + 1], sd * (w0 + 0.004) + 0.008, V.mul(top, 0.9), { m: FLAT });
        }
        if (look.flannel) for (const s2 of [-1, 1]) t.tri([0.07, TL + 0.0, s2 * 0.04], [0.15, TL - 0.09, s2 * 0.12], [0.05, TL - 0.04, s2 * 0.13], top, FLAT);
        for (let i = 0; i < (look.flannel ? 0 : 15); i++) {
          const a = -Math.PI * 0.85 + (i / 14) * Math.PI * 1.7;
          if (Math.abs(a) < 0.42) continue;
          t.ball([Math.cos(a) * 0.098 - 0.02, TL - 0.035 + Math.abs(Math.sin(a * 0.5)) * 0.025, Math.sin(a) * 0.165], 0.068, V.mul(top, i % 2 ? 0.97 : 0.9), FLAT, 6, 4, { sy: 0.75 });
        }
      }
      if (look.overall) {
        const d = c(look.dress);
        t.box(0.115, 0.0, -0.1, 0.152, 0.25, 0.1, d, { m: FLAT }); // peitilho
        for (const s of [-1, 1]) {
          t.quad([0.15, 0.25, s * 0.07], [0.15, 0.25, s * 0.11], [0.08, TL + 0.0, s * 0.125], [0.08, TL + 0.0, s * 0.085], d, FLAT);
          t.quad([0.08, TL, s * 0.125], [0.08, TL, s * 0.085], [-0.14, 0.2, s * 0.06], [-0.14, 0.2, s * 0.1], d, FLAT);
          t.ball([0.152, 0.235, s * 0.08], 0.014, c(0xffd23f), 1, 6, 3);
        }
      }
    });
    // ----- pernas -----
    for (const s of ["F", "B"]) {
      const TH = BONE["thigh" + s], SH = BONE["shin" + s], FT = BONE["foot" + s];
      const sg = s === "F" ? 1 : -1;
      if (look.skates || look.shortLegs) {
        // shortinho + perna fina + meião
        const sh = c(look.dress), sock = c(look.socks), L7 = SEC.leg;
        const R = [
          sec(TH, -0.05, L7, 0.13, 0.13, [T0, TH, 0.6]), sec(TH, 0.08, L7, 0.13, 0.135), sec(TH, 0.12, L7, 0.136, 0.14),
          sec(TH, 0.125, L7, 0.07, 0.072), sec(TH, LEN.thigh - 0.03, L7, 0.058, 0.06, [TH, SH, 0.3]),
          sec(SH, 0.03, L7, 0.056, 0.058, [TH, SH, 0.75]), sec(SH, 0.1, L7, 0.06, 0.062), sec(SH, 0.105, L7, 0.066, 0.068),
          sec(SH, 0.22, L7, 0.06, 0.062), sec(SH, LEN.shin - 0.02, L7, 0.05, 0.05, [SH, FT, 0.5]),
        ];
        chain(R, [sh, sh, sh, skin, skin, skin, sock, sock, sock], false, true, [FLAT, FLAT, FLAT, 0, 0, 0, FLAT, FLAT, FLAT]);
      } else if (look.bermuda) {
        // bermuda até abaixo do joelho, canela de fora e meia (cano alto se for branca)
        const pa = pants, sock = c(look.socks || look.skin), L7 = SEC.leg, hi = look.socks === 0xffffff;
        const R = [
          sec(TH, -0.05, L7, 0.14, 0.14, [T0, TH, 0.6]), sec(TH, 0.2, L7, 0.15 * (look.pantsR || 1), 0.15 * (look.pantsR || 1)),
          sec(TH, LEN.thigh - 0.02, L7, 0.148 * (look.pantsR || 1), 0.148 * (look.pantsR || 1), [TH, SH, 0.4]), sec(SH, 0.07, L7, 0.14 * (look.pantsR || 1), 0.14 * (look.pantsR || 1), [TH, SH, 0.85]),
          sec(SH, 0.075, L7, 0.056, 0.058), sec(SH, 0.2, L7, 0.06, 0.062), sec(SH, hi ? 0.24 : LEN.shin - 0.1, L7, 0.056, 0.058),
          sec(SH, (hi ? 0.24 : LEN.shin - 0.1) + 0.005, L7, 0.062, 0.064), sec(SH, LEN.shin - 0.02, L7, 0.056, 0.056, [SH, FT, 0.5]),
        ];
        chain(R, [pa, pa, pa, pa, skin, skin, sock, sock], false, true, [FLAT, FLAT, FLAT, FLAT, 0, 0, FLAT, FLAT]);
        if (look.cargo) rigid(TH, (t) => t.box(0.0, 0.2, sg * 0.13, 0.1, 0.32, sg * 0.165, V.mul(pa, 0.85), { m: FLAT }));
      } else {
        // calça larga em trapézio: abre do quadril até o chão e cobre metade do tênis
        const L7 = SEC.leg, pr = look.pantsR || 1, fl = look.flare || 1;
        const tw = (k) => sg * k * 0.16;
        const R = [
          sec(TH, -0.05, L7, 0.15, 0.15, [T0, TH, 0.6]),
          sec(TH, 0.1, L7, 0.16 * pr, 0.158 * pr, null, { twist: tw(1) }),
          sec(TH, 0.26, L7, 0.168 * pr, 0.164 * pr, null, { twist: tw(-1) }),
          sec(TH, LEN.thigh - 0.02, L7, 0.172 * pr, 0.168 * pr, [TH, SH, 0.35], { twist: tw(1) }),
          sec(SH, 0.06, L7, 0.168 * pr, 0.164 * pr, [TH, SH, 0.8], { twist: tw(-1) }),
          sec(SH, 0.2, L7, (0.17 + 0.012 * fl) * pr, (0.166 + 0.01 * fl) * pr, null, { twist: tw(1) }),
          sec(SH, 0.33, L7, (0.175 + 0.022 * fl) * pr, (0.17 + 0.016 * fl) * pr, null, { twist: tw(-1) }),
          sec(SH, LEN.shin - 0.05, L7, (0.18 + 0.032 * fl) * pr, (0.172 + 0.024 * fl) * pr, [SH, FT, 0.2], { twist: tw(1) }),
          sec(SH, LEN.shin - 0.01, L7, (0.178 + 0.03 * fl) * pr, (0.168 + 0.022 * fl) * pr, [SH, FT, 0.4]),
        ];
        const dk = V.mul(pants, 0.9);
        chain(R, [pants, pants, pants, pants, pants, pants, pants, dk], false, false, FLAT);
        // barra: vira pra dentro (borda grossa visível)
        const inner = sec(SH, LEN.shin - 0.04, L7, 0.13 * pr, 0.125 * pr, [SH, FT, 0.5]);
        chain([R[R.length - 1], inner], V.mul(pants, 0.6), false, false, FLAT);
      }
      if (look.legArt && s === "B") rigid(SH, (t) => t.decal([0.0, 0.22, -0.218], [1, 0, 0], [0, -1, 0], 0.14, 0.14, SPR[look.legArt]));
      // calçado por perfil extrudado
      rigid(FT, (t) => {
        if (look.skates) {
          const boot = c(look.shoe), trim = c(look.shoe2);
          extrude(t, [[-0.12, -0.12], [0.17, -0.12], [0.2, -0.09], [0.18, -0.045], [0.07, -0.015], [0.03, 0.08], [0.0, 0.19], [-0.12, 0.19], [-0.135, 0.02]], (x) => 0.13 - Math.max(0, x - 0.08) * 0.35, boot);
          extrude(t, [[-0.125, 0.15], [0.005, 0.15], [-0.005, 0.2], [-0.125, 0.2]], () => 0.14, trim);
          for (let i = 0; i < 3; i++) t.box(0.04 + i * 0.03, -0.01 + i * 0.03, -0.045, 0.06 + i * 0.03, 0.002 + i * 0.03, 0.045, trim);
          t.box(-0.13, -0.15, -0.06, 0.18, -0.12, 0.06, c(0xd5dbe8), { m: 1 });
          for (const x of [-0.08, 0.12]) for (const z of [-0.065, 0.065]) t.tube([x, -0.185, z - 0.022], [x, -0.185, z + 0.022], 0.036, 0.036, 7, c(0xffd23f), FLAT, { capCol: c(0xfff3b0) });
          shard(t, [0.19, -0.13, 0], [0.235, -0.18, 0], 0.03, 0.025, c(0xff4fa3));
        } else if (look.chinelo) {
          // chinelo de dedo: solado fino, pé de fora e a tira em V
          const sk = c(look.skin), sol = c(look.chinelo), st = c(look.strap);
          t.box(-0.15, -0.092, -0.058, 0.2, -0.07, 0.058, sol);
          t.box(-0.15, -0.096, -0.06, 0.2, -0.092, 0.06, V.mul(sol, 0.8));
          extrude(t, [[-0.14, -0.07], [0.15, -0.07], [0.19, -0.05], [0.16, -0.03], [0.06, -0.0], [-0.02, 0.03], [-0.1, 0.05], [-0.15, 0.0]], (x) => 0.095 - Math.max(0, x - 0.1) * 0.3, sk);
          for (const z of [-1, 1]) t.tube([0.13, -0.045, 0], [0.0, -0.035, z * 0.05], 0.012, 0.012, 4, st);
          t.tube([0.13, -0.07, 0], [0.13, -0.04, 0], 0.01, 0.01, 4, st);
        } else {
          const body = c(look.shoe), toe = c(look.shoeToe || 0xffffff), sole = c(look.sole || 0xf4f1ea), lace = c(look.lace || 0xffffff);
          const W = (x) => 0.17 - Math.max(0, x - 0.08) * 0.42;
          // sola grossa com ponta levantada
          extrude(t, [[-0.175, -0.088], [0.19, -0.088], [0.25, -0.06], [0.255, -0.035], [-0.18, -0.035]], (x) => W(x) + 0.012, sole);
          // cabedal cano médio
          extrude(t, [[-0.17, -0.036], [0.245, -0.036], [0.235, -0.005], [0.16, 0.035], [0.06, 0.06], [-0.02, 0.12], [-0.14, 0.13], [-0.18, 0.05]], W, body);
          // biqueira
          extrude(t, [[0.1, -0.034], [0.248, -0.034], [0.238, -0.004], [0.165, 0.037], [0.1, 0.045]], (x) => W(x) + 0.008, toe);
          // calcanhar reforçado + gola
          extrude(t, [[-0.185, -0.036], [-0.11, -0.036], [-0.1, 0.1], [-0.145, 0.135], [-0.188, 0.06]], (x) => W(x) + 0.008, toe);
          // língua e cadarço
          shard(t, [0.03, 0.06, 0], [-0.03, 0.17, 0], 0.045, 0.012, body);
          for (let i = 0; i < 3; i++) t.box(0.01 + i * 0.045, 0.072 - i * 0.017, -0.05, 0.03 + i * 0.045, 0.085 - i * 0.017, 0.05, lace);
          // faixa lateral reta (ou o xadrezinho do tênis da Julie)
          if (look.checkerShoe) for (const z of [-1, 1]) t.decal([0.02, 0.0, z * 0.093], [1, 0, 0], [0, 1, 0], 0.26, 0.075, SPR.checker);
          else for (const z of [-1, 1]) t.quad([-0.08, -0.03, z * 0.088], [0.08, -0.03, z * 0.083], [0.03, 0.02, z * 0.078], [-0.1, 0.04, z * 0.084], toe, FLAT);
        }
      }, look.skates ? 1 : look.shoeScale || 1.15);
    }
    // ----- braços: manga larga com aba + braço hexagonal + mão -----
    for (const s of ["F", "B"]) {
      const UP = BONE["up" + s], FO = BONE["fore" + s], L6 = SEC.limb;
      const short = look.sleeve === "short";
      const sl = look.overall ? c(look.top) : look.armC ? c(look.armC) : top;
      const R = [], C = [], MT = [];
      const add = (r, col, mt) => { R.push(r); if (col) { C.push(col); MT.push(mt); } };
      if (short) {
        add(sec(UP, -0.06, L6, 0.1, 0.1, [T0, UP, 0.5]), sl, FLAT);
        add(sec(UP, 0.05, L6, 0.108, 0.105), sl, FLAT);
        add(sec(UP, 0.13, L6, loose ? 0.122 : 0.1, loose ? 0.118 : 0.098), loose ? V.mul(sl, 0.8) : top2, FLAT); // aba da manga
        add(sec(UP, 0.135, L6, 0.052, 0.05), skin, 0);
        add(sec(UP, 0.2, L6, 0.054, 0.05), skin, 0);
      } else {
        add(sec(UP, -0.06, L6, 0.095, 0.095, [T0, UP, 0.5]), sl, FLAT);
        add(sec(UP, 0.14, L6, 0.082, 0.08), sl, FLAT);
      }
      const arm = short ? skin : sl, am = short ? 0 : FLAT;
      add(sec(UP, LEN.up - 0.005, L6, short ? 0.046 : 0.074, short ? 0.044 : 0.072, [UP, FO, 0.5]), arm, am);
      add(sec(FO, 0.1, L6, short ? 0.047 : 0.072, short ? 0.044 : 0.07), arm, am);
      add(sec(FO, LEN.fore - 0.03, L6, short ? 0.035 : 0.066, short ? 0.034 : 0.066), short ? skin : top2, am);
      const hand = look.glove ? c(look.glove) : skin;
      add(sec(FO, LEN.fore, L6, 0.04, 0.046), hand, 0);
      add(sec(FO, LEN.fore + 0.06, L6, 0.03, 0.058), hand, 0);
      add(sec(FO, LEN.fore + 0.11, L6, 0.024, 0.05), hand, 0);
      add(sec(FO, LEN.fore + 0.135, L6, 0.01, 0.028), null, 0);
      chain(R, C, true, true, MT);
      rigid(FO, (t) => {
        t.tube([0.0, LEN.fore + 0.02, 0.04], [0.03, LEN.fore + 0.08, 0.058], 0.017, 0.012, 5, hand);
        if (look.rasta && s === "B") [0xd62828, 0xf7c531, 0x1f9a4a].forEach((col, i) => extrude(t, [[-0.05, LEN.fore - 0.07 + i * 0.022], [0.05, LEN.fore - 0.07 + i * 0.022], [0.05, LEN.fore - 0.048 + i * 0.022], [-0.05, LEN.fore - 0.048 + i * 0.022]], () => 0.096, c(col)));
        if (look.studs && s === "F") {
          extrude(t, [[-0.054, LEN.fore - 0.075], [0.054, LEN.fore - 0.075], [0.054, LEN.fore - 0.02], [-0.054, LEN.fore - 0.02]], () => 0.104, c(0x111015));
          for (const [x, z] of [[0.056, 0], [-0.056, 0], [0, 0.054], [0, -0.054], [0.04, 0.04], [-0.04, -0.04], [0.04, -0.04], [-0.04, 0.04]]) t.ball([x, LEN.fore - 0.048, z], 0.011, c(0xd5dbe8), 1, 4, 3);
        }
        if (look.rubber && s === "B") look.rubber.forEach((col, i) => extrude(t, [[-0.05, LEN.fore - 0.08 + i * 0.02], [0.05, LEN.fore - 0.08 + i * 0.02], [0.05, LEN.fore - 0.068 + i * 0.02], [-0.05, LEN.fore - 0.068 + i * 0.02]], () => 0.098, c(col)));
        if (look.watch && s === "B") t.box(0.045, LEN.fore - 0.058, -0.024, 0.066, LEN.fore - 0.012, 0.024, c(look.watch), { m: 1 });
        if (look.wristband && (!look.watch || s === "B")) extrude(t, [[-0.052, LEN.fore - 0.065], [0.052, LEN.fore - 0.065], [0.052, LEN.fore - 0.005], [-0.052, LEN.fore - 0.005]], () => 0.1, c(look.wristband));
      });
    }
    // ----- cabeça (rosto pintado por projeção frontal) -----
    const [FX, FY, FS = 256] = FACE[look.face];
    const uv = (p) => {
      if (p[0] < 0.03) return [(FX + 4) / AW, (FY + 4) / AH];
      const u = 0.5 - p[2] / 0.34, v = 0.5 - (p[1] - 0.21) / 0.34;
      return [(FX + Math.max(0.01, Math.min(0.99, u)) * FS) / AW, (FY + Math.max(0.01, Math.min(0.99, v)) * FS) / AH];
    };
    rigid(HD, (t) => {
      const N = 14;
      const prof = look.headProf === "mature" ? [
        [0.06, 0.03, 0.04, 0.062], [0.085, 0.072, 0.092, 0.046], [0.12, 0.115, 0.122, 0.02], [0.17, 0.132, 0.131, 0.004],
        [0.23, 0.139, 0.135, 0], [0.29, 0.139, 0.133, -0.004], [0.34, 0.124, 0.12, -0.01], [0.385, 0.085, 0.085, -0.012],
      ] : [
        [0.07, 0.035, 0.045, 0.055], [0.1, 0.085, 0.085, 0.035], [0.15, 0.125, 0.12, 0.012], [0.21, 0.142, 0.138, 0],
        [0.27, 0.146, 0.14, -0.003], [0.32, 0.136, 0.13, -0.008], [0.37, 0.104, 0.1, -0.012], [0.405, 0.05, 0.05, -0.012],
      ];
      const rings = prof.map(([y, rx, rz, cx]) => {
        const r = [];
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          r.push([cx + Math.cos(a) * rx, y, Math.sin(a) * rz]);
        }
        return r;
      });
      const white = [1, 1, 1];
      for (let k = 0; k < rings.length - 1; k++)
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, A = rings[k], B = rings[k + 1];
          t.tri(A[i], B[i], B[j], white, 4, [uv(A[i]), uv(B[i]), uv(B[j])]);
          t.tri(A[i], B[j], A[j], white, 4, [uv(A[i]), uv(B[j]), uv(A[j])]);
        }
      const topR = rings[rings.length - 1], bot = rings[0];
      const tc = [-0.012, 0.42, 0], bc = [0.055, 0.065, 0];
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        t.tri(tc, topR[i], topR[j], white, 4, [uv(tc), uv(topR[i]), uv(topR[j])]);
        t.tri(bc, bot[j], bot[i], white, 4, [uv(bc), uv(bot[j]), uv(bot[i])]);
      }
      shard(t, [0.13, 0.185, 0], [0.163, 0.152, 0], 0.016, 0.012, skin, 0); // nariz
      if (look.septum) {
        // argolinha prata pendurada embaixo da ponta do nariz
        const rp = (a) => [0.156 + Math.cos(a) * 0.011, 0.151 + Math.sin(a) * 0.011, 0];
        for (let i = 0; i < 7; i++) t.tube(rp(Math.PI * (0.05 + i * 0.13) - Math.PI), rp(Math.PI * (0.05 + (i + 1) * 0.13) - Math.PI), 0.0035, 0.0035, 4, c(0xeef1f7), 2, { cap: false });
      }
      if (look.fadePaint) {
        // degradê pintado na própria cabeça (segue exatamente os polígonos do crânio, nada fica pra fora):
        // escurece trás e lados da cor do cabelo (embaixo dos cachos) até a pele original na nuca, em curva de U
        const hc = c(look.hair), mul = [0, 1, 2].map((i) => Math.min(1, hc[i] / Math.max(0.02, skin[i])));
        const lineY = (p) => { const a = Math.atan2(p[2], p[0]), f = Math.cos(a); return f >= 0.1 ? 9 : 0.06 + 0.17 * Math.pow(Math.max(0, 1 + f - 0.1), 0.75); };
        for (let i = 0; i < t.v.length; i += 12) {
          if (t.v[i + 9] !== 4) continue;
          const p = [t.v[i], t.v[i + 1], t.v[i + 2]], y0 = lineY(p);
          if (y0 > 1) continue;
          const w = Math.max(0, Math.min(1, (p[1] - y0) / 0.21)), k = Math.pow(w, 1.25) * 0.96;
          for (let j = 0; j < 3; j++) t.v[i + 6 + j] = 1 + (mul[j] - 1) * k;
        }
      }
      for (const z of [-1, 1]) t.ball([-0.005, 0.2, z * 0.138], 0.032, V.mul(skin, 0.95), 0, 5, 3, { sz: 0.55 });
      hairAndGear(t, look);
    }, look.headScale || 1);
    return m;
  }
  // ---------- cabelo e acessórios (espaço local da cabeça) ----------
  // Cabelo = poucas massas grandes (volumes) + mechas/lâminas posicionadas na silhueta.
  function hairAndGear(t, L) {
    const c = (h) => hex(h);
    const hair = c(L.hair), hairD = V.mul(hair, 0.72), hairL = V.mul(hair, 1.3);
    const R = ART.rng(L.name.length * 7 + 3);
    // calota: casco que cobre o crânio com linha de cabelo (franja alta na frente, nuca atrás)
    const cap = (o) => {
      const N = 12, prof = o.prof, st = t.v.length;
      const rings = prof.map(([y, rx, rz, cx], k) => {
        const r = [];
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2, front = Math.cos(a);
          const edge = o.back + (o.bang - o.back) * Math.pow((front + 1) / 2, o.pow || 3);
          const yy = k === 0 ? edge : Math.max(y, edge + 0.03 * k);
          r.push([cx + Math.cos(a) * rx, yy, Math.sin(a) * rz]);
        }
        return r;
      });
      for (let k = 0; k < rings.length - 1; k++)
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, A = rings[k], B = rings[k + 1];
          t.quad(A[i], A[j], B[j], B[i], o.col || hair, FLAT);
        }
      const tp = rings[rings.length - 1], tcen = [prof[prof.length - 1][3], prof[prof.length - 1][0] + 0.02, 0];
      for (let i = 0; i < N; i++) t.tri(tcen, tp[(i + 1) % N], tp[i], o.col || hair, FLAT);
      t.orient([-0.01, 0.22, 0], st);
    };
    const P = (s) => [[0, 0.155 * s, 0.15 * s, -0.01], [0.27, 0.16 * s, 0.154 * s, -0.005], [0.33, 0.15 * s, 0.144 * s, -0.01], [0.38, 0.118 * s, 0.114 * s, -0.015], [0.42, 0.06 * s, 0.06 * s, -0.015]];
    // massa irregular (bola de poucos gomos, achatada/esticada) — facetada
    const lump = (p, r, sx, sy, sz, col) => t.ball(p, r, col, FLAT, 6, 4, { sx, sy, sz });
    if (L.hairStyle === "afro") {
      cap({ prof: P(1.02), back: 0.1, bang: 0.33, pow: 3 });
      // 15 gomos grandes que se fundem num volume só (topo alto, mais largo atrás)
      const G = [
        [-0.03, 0.47, 0, 0.14], [0.06, 0.44, 0.1, 0.11], [0.06, 0.44, -0.1, 0.115], [-0.11, 0.46, 0.09, 0.125], [-0.11, 0.46, -0.1, 0.12],
        [0.02, 0.36, 0.17, 0.105], [0.02, 0.36, -0.17, 0.105], [-0.12, 0.35, 0.16, 0.12], [-0.12, 0.35, -0.16, 0.12],
        [-0.19, 0.33, 0.02, 0.125], [-0.17, 0.22, 0.09, 0.1], [-0.17, 0.22, -0.09, 0.1], [-0.12, 0.13, 0.0, 0.085],
        [0.11, 0.38, 0.04, 0.085], [0.11, 0.38, -0.07, 0.08],
      ];
      G.forEach(([x, y, z, r], i) => lump([x, y, z], r, 0.9 + R() * 0.25, 0.85 + R() * 0.25, 0.9 + R() * 0.25, i % 4 === 1 ? hairL : hair));
      // cachos de borda: ganchos curtos que quebram a silhueta (frente, lados e nuca)
      const hooks = [[0.13, 0.36, 0.13, 1], [0.13, 0.36, -0.14, -1], [-0.02, 0.55, 0.08, 1], [-0.16, 0.53, -0.06, -1], [-0.26, 0.38, 0.06, 1], [-0.24, 0.26, -0.12, -1], [-0.06, 0.29, 0.24, 1], [-0.06, 0.29, -0.24, -1], [-0.2, 0.12, 0.08, 1]];
      for (const [x, y, z, sgn] of hooks) {
        const o = [x, y, z], out = V.norm([x + 0.03, y - 0.3, z]);
        const mid = V.add(o, V.add(V.mul(out, 0.055), [0, 0, sgn * 0.02]));
        shard(t, V.sub(o, V.mul(out, 0.02)), mid, 0.034, 0.026, hairL);
        shard(t, mid, V.add(mid, V.add(V.mul(out, 0.03), [0, -0.03, -sgn * 0.03])), 0.026, 0.02, hair);
      }
    } else if (L.hairStyle === "curlMop") {
      // cachos soltos médios (estilo batera de banda de colégio): volume em volta da cabeça toda, descendo até a
      // nuca e cobrindo as orelhas, com a franja de cachos caindo na testa; pontas mais claras de sol
      const PR = P(1.0);
      const hp = (a, y, off) => {
        let k = 0; while (k < PR.length - 2 && PR[k + 1][0] < y) k++;
        const A = PR[k], B = PR[k + 1], u = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0] || 1)));
        const rx = A[1] + (B[1] - A[1]) * u, rz = A[2] + (B[2] - A[2]) * u, cx = A[3] + (B[3] - A[3]) * u;
        const n = V.norm([Math.cos(a) / rx, (y - 0.25) * 2.2, Math.sin(a) / rz]);
        return V.add([cx + Math.cos(a) * rx, y, Math.sin(a) * rz], V.mul(n, off));
      };
      const sun = c(L.hairSun || 0xd8a860);
      cap({ prof: P(1.01), back: 0.08, bang: 0.3, pow: 3 });
      for (let ring = 0; ring < 8; ring++) {
        const y = 0.13 + ring * 0.042, n = ring < 6 ? 17 : 10, off = 0.008 + Math.sin((ring / 7) * Math.PI) * 0.014;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.43 + (R() - 0.5) * 0.25, f = Math.cos(a);
          if (f > 0.42 && y < 0.31) continue; // rosto livre
          if (f > 0.75 && y < 0.36) continue;
          const col = (i + ring) % 5 === 0 ? sun : (i + ring) % 3 === 0 ? hairL : hair;
          lump(hp(a, Math.min(y + (R() - 0.5) * 0.02, 0.42), off + R() * 0.01), 0.036 + R() * 0.014, 1.1, 0.85 + R() * 0.3, 1.1, col);
        }
      }
      lump([-0.02, 0.44, 0], 0.07, 1.3, 0.6, 1.25, hair);
      // franja: cachos caindo na testa, meio de lado
      for (let i = 0; i < 7; i++) { const a = -0.62 + i * 0.2, y = 0.33 - Math.abs(i - 3) * 0.006; lump(hp(a, y, 0.022), 0.034 + R() * 0.008, 1, 1.1, 1, i % 3 === 1 ? sun : i % 2 ? hairL : hair); }
      // cachinhos soltos nas pontas (quebram a silhueta)
      for (let i = 0; i < 10; i++) { const a = Math.PI * (0.35 + i * 0.13), y = 0.12 + (i % 3) * 0.05; const p = hp(a, y, 0.035); shard(t, p, V.add(p, [-0.015, -0.035, Math.sin(a) * 0.015]), 0.02, 0.016, i % 2 ? sun : hairL); }
    } else if (L.hairStyle === "afroLow") {
      // black power baixo (K.F.): volume redondo de cachos colado na cabeça, começando acima das orelhas;
      // embaixo dele não tem peça nenhuma — o degradê é pintado na própria cabeça (fadePaint, na montagem da cabeça)
      const PR = P(1.0);
      const headPt = (a, y, off) => {
        let k = 0; while (k < PR.length - 2 && PR[k + 1][0] < y) k++;
        const A = PR[k], B = PR[k + 1], u = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0] || 1)));
        const rx = A[1] + (B[1] - A[1]) * u, rz = A[2] + (B[2] - A[2]) * u, cx = A[3] + (B[3] - A[3]) * u;
        const n = V.norm([Math.cos(a) / rx, (y - 0.25) * 2.2, Math.sin(a) / rz]);
        return V.add([cx + Math.cos(a) * rx, y, Math.sin(a) * rz], V.mul(n, off));
      };
      cap({ prof: P(1.006), back: 0.27, bang: 0.3, pow: 3 });
      for (let ring = 0; ring < 5; ring++) {
        const y = 0.29 + ring * 0.032, n = Math.round(22 - ring * 3), off = 0.018 + ring * 0.01;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * 0.37; if (Math.cos(a) > 0.55 && ring < 2) continue; lump(headPt(a, Math.min(y, 0.41), off), 0.05 + R() * 0.012, 1.05, 0.85, 1.05, (i + ring) % 4 === 1 ? hairL : hair); }
      }
      lump([-0.02, 0.45, 0], 0.09, 1.25, 0.6, 1.2, hair);
      // franja de cachinhos na frente, sem descer na testa
      for (let i = 0; i < 6; i++) { const a = -0.55 + i * 0.22; lump(headPt(a, 0.33, 0.045), 0.04, 1, 0.9, 1, i % 2 ? hairL : hair); }
    } else if (L.hairStyle === "taper") {
      // cacheado com taper: laterais e nuca baixinhas (degradê pra pele), volume de cachos em cima
      // e uma franja de cachos caindo na testa
      const skin = c(L.skin), fade = V.add(V.mul(hair, 0.5), V.mul(skin, 0.5));
      cap({ prof: P(1.0), back: 0.1, bang: 0.33, pow: 3, col: fade });
      cap({ prof: P(1.018), back: 0.25, bang: 0.335, pow: 2 });
      const TC = [
        // miolo (topo)
        [0.02, 0.47, 0, 0.085], [-0.08, 0.47, 0.065, 0.08], [-0.08, 0.47, -0.065, 0.08], [0.08, 0.445, 0.07, 0.07], [0.08, 0.445, -0.07, 0.07],
        [-0.16, 0.42, 0, 0.07], [-0.15, 0.405, 0.085, 0.06], [-0.15, 0.405, -0.085, 0.06],
        // laterais de cima (o volume para antes do degradê)
        [0.0, 0.4, 0.115, 0.064], [0.0, 0.4, -0.115, 0.064], [-0.09, 0.4, 0.115, 0.06], [-0.09, 0.4, -0.115, 0.06],
        // franja
        [0.12, 0.405, 0.0, 0.066], [0.13, 0.385, 0.075, 0.055], [0.13, 0.385, -0.075, 0.055], [0.155, 0.35, 0.03, 0.042], [0.155, 0.355, -0.045, 0.04],
      ];
      TC.forEach(([x, y, z, r], i) => lump([x, y, z], r, 0.95 + R() * 0.2, 0.82 + R() * 0.18, 0.95 + R() * 0.2, i % 3 === 1 ? hairL : i % 3 === 2 ? hairD : hair));
      // cachos: bolinhas (molinhas) espalhadas por cima do volume + poucos ganchinhos curtos na borda
      const cen = [-0.02, 0.385, 0];
      for (let k = 0; k < 34; k++) {
        const a = R() * Math.PI * 2, el = 0.12 + R() * 1.25, rr = 0.155 + R() * 0.02;
        const d = [Math.cos(a) * Math.cos(el) * 1.08, Math.sin(el) * 0.92, Math.sin(a) * Math.cos(el)];
        const q = V.add(cen, V.mul(d, rr));
        if (q[1] < 0.35 && q[0] < 0.08) continue; // não desce no degradê (só na franja)
        lump(q, 0.026 + R() * 0.008, 1, 0.85, 1, k % 3 ? hair : hairL);
      }
      // franja: molinhas caindo na testa
      for (const [z, y] of [[-0.085, 0.33], [-0.04, 0.315], [0.0, 0.322], [0.045, 0.312], [0.088, 0.33]]) lump([0.162 - Math.abs(z) * 0.25, y, z], 0.03, 1, 1.1, 1, z > 0 ? hairL : hair);
      const CU = [[0.06, 0.53, 0.04, 1], [-0.05, 0.545, -0.03, -1], [-0.14, 0.5, 0.05, 1], [0.03, 0.44, 0.165, 1], [0.03, 0.44, -0.165, -1], [-0.2, 0.45, -0.07, -1]];
      for (const [x, y, z, sgn] of CU) {
        const o = [x, y, z], out = V.norm(V.sub(o, cen));
        const mid = V.add(o, V.add(V.mul(out, 0.026), [0, 0, sgn * 0.012]));
        shard(t, V.sub(o, V.mul(out, 0.012)), mid, 0.026, 0.02, hairL);
        shard(t, mid, V.add(mid, V.add(V.mul(out, 0.01), [0, -0.02, -sgn * 0.018])), 0.02, 0.014, hair);
      }
      // costeleta curtinha
      for (const sd of [-1, 1]) t.box(0.035, 0.2, sd * 0.148 - 0.008, 0.075, 0.3, sd * 0.148 + 0.008, fade, { m: FLAT });
    } else if (L.hairStyle === "shaggy") {
      // médio, bagunçado, caindo um pouco na testa e cobrindo a orelha
      cap({ prof: P(1.06), back: 0.06, bang: 0.3, pow: 2.5 });
      lump([-0.02, 0.4, 0], 0.15, 1.1, 0.62, 1.1, hair);
      for (const sd of [-1, 1]) lump([-0.03, 0.25, sd * 0.13], 0.1, 1.0, 1.1, 0.5, sd > 0 ? hair : hairL);
      lump([-0.13, 0.24, 0], 0.12, 0.8, 1.1, 1.05, hairD);
      for (let i = 0; i < 7; i++) shard(t, [0.1, 0.38, -0.13 + i * 0.043], [0.17, 0.27 - (i % 3) * 0.02, -0.15 + i * 0.05], 0.04, 0.014, i % 2 ? hairL : hair);
      for (const [b, tp] of [[[-0.05, 0.46, 0.05], [-0.12, 0.53, 0.12]], [[-0.1, 0.44, -0.05], [-0.2, 0.47, -0.12]], [[0.02, 0.47, -0.02], [0.05, 0.55, -0.08]], [[-0.16, 0.3, 0.08], [-0.24, 0.16, 0.13]], [[-0.16, 0.3, -0.08], [-0.24, 0.16, -0.13]]]) shard(t, b, tp, 0.04, 0.014, hair);
    } else if (L.hairStyle === "mila") {
      // cabelo preso: franja reta, coque alto bagunçado e mechas soltas dos dois lados (uma azul)
      const blue = c(L.streak);
      cap({ prof: P(1.04), back: 0.1, bang: 0.32, pow: 3 });
      lump([0.0, 0.41, 0], 0.13, 1.12, 0.6, 1.08, hair);
      lump([-0.1, 0.36, 0], 0.135, 0.95, 0.85, 1.12, hair);
      for (const sd of [-1, 1]) lump([-0.01, 0.26, sd * 0.125], 0.1, 1.0, 1.15, 0.45, sd < 0 ? hair : hairD);
      lump([-0.12, 0.25, 0], 0.11, 0.8, 1.0, 1.0, hairD);
      // franja reta (vai do lado do cabelo até passar do meio da testa)
      for (let i = 0; i < 8; i++) shard(t, [0.112, 0.385, -0.14 + i * 0.03], [0.172, 0.275 - (i % 2) * 0.018, -0.146 + i * 0.031], 0.03, 0.012, i % 3 === 1 ? hairL : hair);
      // coque alto bagunçado, com fios soltos
      lump([-0.09, 0.53, 0.0], 0.085, 1, 0.9, 1.05, hair);
      lump([-0.13, 0.51, 0.04], 0.055, 1, 1, 1, hairL);
      for (const [b, tp] of [[[-0.09, 0.56, 0.0], [-0.15, 0.66, 0.05]], [[-0.11, 0.54, -0.04], [-0.21, 0.6, -0.09]], [[-0.06, 0.55, 0.04], [-0.02, 0.64, 0.09]], [[-0.13, 0.52, 0.02], [-0.22, 0.5, 0.07]]]) shard(t, b, tp, 0.03, 0.01, hair);
      // mechas que emolduram o rosto: a azul grande e uma escura fininha
      shard(t, [0.08, 0.37, -0.128], [0.1, 0.0, -0.165], 0.052, 0.016, blue);
      shard(t, [0.05, 0.34, -0.15], [0.05, 0.04, -0.185], 0.04, 0.014, hair);
      shard(t, [0.1, 0.36, -0.06], [0.13, 0.12, -0.12], 0.026, 0.01, blue);
      shard(t, [0.07, 0.36, 0.13], [0.08, 0.06, 0.17], 0.044, 0.014, hair);
      shard(t, [0.04, 0.34, 0.15], [0.03, 0.1, 0.18], 0.034, 0.012, hairL);
    } else if (L.hairStyle === "quiff") {
      const skin = c(L.skin), fade = V.add(V.mul(hair, 0.78), V.mul(skin, 0.22));
      cap({ prof: P(1.0), back: 0.3, bang: 0.34, pow: 3, col: fade });
      cap({ prof: P(1.02), back: 0.24, bang: 0.32, pow: 2 });
      // volume do topo (baixo, liso), um pouco mais alto na frente
      for (const [x, y, z, r] of [[0.04, 0.42, 0, 0.1], [-0.06, 0.42, 0.055, 0.09], [-0.06, 0.42, -0.055, 0.09], [0.1, 0.4, 0.05, 0.075], [0.1, 0.4, -0.05, 0.075], [-0.15, 0.38, 0, 0.08], [-0.13, 0.37, 0.07, 0.065], [-0.13, 0.37, -0.07, 0.065]])
        lump([x, y, z], r, 1.08, 0.55, 1.12, hair);
      // mechas texturizadas penteadas pra frente; as da ponta caem um pouco na testa
      const MQ = [
        [0.02, 0.46, 0.0, 1, 0.22, 0.0, 0.12], [0.0, 0.46, 0.06, 1, 0.2, 0.3, 0.11], [0.0, 0.46, -0.06, 1, 0.2, -0.3, 0.11],
        [-0.08, 0.46, 0.03, 1, 0.3, 0.15, 0.11], [-0.08, 0.46, -0.04, 1, 0.3, -0.2, 0.11], [-0.15, 0.44, 0.0, 1, 0.35, 0.05, 0.1],
        [0.11, 0.43, 0.07, 1, -0.35, 0.35, 0.075], [0.11, 0.43, -0.07, 1, -0.35, -0.35, 0.075], [0.12, 0.44, 0.0, 1, -0.5, 0.05, 0.08],
        [0.12, 0.44, 0.035, 1, -0.6, 0.15, 0.07], [0.0, 0.43, 0.11, 0.6, 0.2, 1, 0.07], [0.0, 0.43, -0.11, 0.6, 0.2, -1, 0.07],
      ];
      const tip = L.hairTip ? c(L.hairTip) : null;
      MQ.forEach(([x, y, z, dx, dy, dz, len], i) => { const b = [x, y, z], e = V.add(b, V.mul(V.norm([dx, dy, dz]), len)); shard(t, b, e, 0.05, 0.016, tip && i % 2 === 0 ? tip : i % 3 === 1 ? hairL : i % 3 === 2 ? hairD : hair); });
      for (const sd of [-1, 1]) t.box(0.035, 0.22, sd * 0.148 - 0.008, 0.07, 0.3, sd * 0.148 + 0.008, fade, { m: FLAT });
    } else if (L.hairStyle === "spiky") {
      cap({ prof: P(1.05), back: 0.13, bang: 0.28, pow: 3 });
      // espetos de tamanhos e direções variados, mais longos atrás e no topo
      const SP = [
        [0.0, 0.42, 0.0, 0.0, 1.0, 0.1, 0.17], [-0.08, 0.41, 0.08, -0.4, 0.9, 0.5, 0.2], [-0.08, 0.41, -0.08, -0.4, 0.9, -0.5, 0.2],
        [0.06, 0.4, 0.09, 0.3, 0.9, 0.6, 0.15], [0.06, 0.4, -0.09, 0.3, 0.9, -0.6, 0.15], [-0.16, 0.35, 0.0, -1, 0.5, 0.0, 0.22],
        [-0.15, 0.33, 0.1, -0.8, 0.3, 0.7, 0.2], [-0.15, 0.33, -0.1, -0.8, 0.3, -0.7, 0.2], [-0.15, 0.22, 0.06, -1, -0.3, 0.4, 0.17],
        [-0.15, 0.22, -0.06, -1, -0.3, -0.4, 0.17], [0.0, 0.34, 0.15, 0.1, 0.4, 1, 0.16], [0.0, 0.34, -0.15, 0.1, 0.4, -1, 0.16],
        [-0.07, 0.26, 0.15, -0.4, -0.2, 1, 0.14], [-0.07, 0.26, -0.15, -0.4, -0.2, -1, 0.14], [-0.04, 0.47, -0.04, -0.3, 1, -0.1, 0.13],
        [-0.12, 0.45, 0.02, -0.7, 0.8, 0.1, 0.15],
      ];
      SP.forEach(([x, y, z, dx, dy, dz, len], i) => {
        const b = [x, y, z], d = V.norm([dx, dy, dz]);
        shard(t, b, V.add(b, V.mul(d, len)), 0.055 + (i % 3) * 0.008, 0.03, i % 5 === 0 ? hairL : hair);
      });
      // franja em lâminas caindo sobre a testa (tímido)
      for (let i = 0; i < 5; i++) shard(t, [0.11, 0.35, -0.1 + i * 0.05], [0.18, 0.25 - (i % 2) * 0.03, -0.11 + i * 0.055], 0.04, 0.015, i % 2 ? hairL : hair);
    } else if (L.hairStyle === "long") {
      cap({ prof: P(1.05), back: 0.05, bang: 0.28, pow: 2.2 });
      // cortina de trás: painel curvo descendo até o meio das costas, ponta em zigue-zague
      const st = t.v.length, N = 9, rows = [];
      const HL = L.hairLen || 1;
      for (let k = 0; k < 5; k++) {
        const y = 0.3 - k * 0.17 * HL, w = 0.17 + k * 0.012 * HL, dep = 0.06 + k * 0.01;
        const r = [];
        for (let i = 0; i < N; i++) {
          const a = -Math.PI * 0.42 + (i / (N - 1)) * Math.PI * 0.84;
          const zig = k === 4 ? (i % 2 ? 0.07 : 0) : 0;
          r.push([-0.1 - Math.cos(a) * dep - k * 0.012, y + zig, Math.sin(a) * w]);
        }
        rows.push(r);
      }
      for (let k = 0; k < rows.length - 1; k++)
        for (let i = 0; i < N - 1; i++) t.quad(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i], k % 2 ? hair : hairL, FLAT);
      t.orient([0.1, 0.0, 0], st);
      // mechas da frente sobre os ombros
      for (const z of [-1, 1]) {
        shard(t, [0.0, 0.24, z * 0.15], [0.03, 0.24 - 0.44 * HL, z * 0.18], 0.045, 0.02, hair);
        shard(t, [-0.04, 0.22, z * 0.16], [-0.03, 0.22 - 0.5 * HL, z * 0.2], 0.04, 0.02, L.streak && z > 0 ? c(L.streak) : hairL);
      }
      if (L.part) {
        // risca (no meio ou de lado): cortinas que se abrem a partir dela emoldurando o rosto
        const pz = L.part === "side" ? 0.05 : 0;
        for (const z of [-1, 1]) {
          const big = L.part === "side" && z < 0;
          shard(t, [0.1, 0.375, pz + z * 0.03], [0.1, 0.12, z * 0.18], big ? 0.055 : 0.04, 0.016, hair);
          shard(t, [0.05, 0.405, pz + z * 0.06], [0.04, 0.06, z * 0.2], 0.045, 0.018, hairL);
        }
        // risca de lado: mecha grande varrida por cima da testa
        if (L.part === "side") shard(t, [0.05, 0.415, pz + 0.01], [0.16, 0.275, -0.13], 0.05, 0.018, hair);
      } else {
        // franja em zigue-zague
        for (let i = 0; i < 6; i++) shard(t, [0.12, 0.34, -0.12 + i * 0.048], [0.165, 0.25 + (i % 2) * 0.02, -0.12 + i * 0.048], 0.03, 0.012, i % 2 ? hairL : hair);
      }
      if (L.beanie) {
        const b = c(L.beanie);
        t.ball([-0.01, 0.31, 0], 0.176, b, FLAT, 10, 4, { sy: 0.88, cut: 0.48 });
        t.tube([-0.01, 0.29, 0], [-0.01, 0.345, 0], 0.184, 0.18, 12, V.mul(b, 0.85), FLAT, { cap: false });
        lump([-0.04, 0.48, 0], 0.05, 1, 1, 1, c(0xffffff));
      }
    } else if (L.hairStyle === "bob") {
      cap({ prof: P(1.06), back: 0.06, bang: 0.28, pow: 5 });
      lump([-0.06, 0.24, 0], 0.17, 0.85, 0.95, 1.05, hair);
      shard(t, [-0.06, 0.37, 0.0], [-0.27, 0.47, 0.0], 0.06, 0.05, hair);
    } else if (L.hairStyle === "chanel") {
      cap({ prof: P(1.07), back: 0.08, bang: 0.3, pow: 4 });
      // volume dos lados até a linha do queixo e atrás
      for (const z of [-1, 1]) { lump([-0.02, 0.2, z * 0.135], 0.12, 0.95, 1.25, 0.55, hair); lump([0.04, 0.15, z * 0.14], 0.07, 0.8, 1.1, 0.6, hairL); }
      lump([-0.1, 0.22, 0], 0.17, 0.8, 1.05, 1.08, hair);
      // pontas bagunçadas viradas pra fora
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 1.8, z = Math.sin(a) * 0.16, x = Math.cos(a) * 0.1 - 0.06;
        if (x > 0.06) continue;
        const b0 = [x, 0.16, z], t0 = [x - 0.02, 0.06 - (i % 2) * 0.03, z * 1.25], col = i % 3 ? hair : hairL;
        // perto do rosto/pescoço (laterais): solta no vento; atrás fica presa
        if (WIND_PARTS && L.windHair && Math.abs(z) > 0.1) WIND_PARTS.push({ base: b0, tip: t0, w: 0.035, w2: 0.014, col, kind: "side" });
        else shard(t, b0, t0, 0.035, 0.014, col);
      }
      // franjinha reta e meio desfiada
      for (let i = 0; i < 7; i++) {
        const b0 = [0.115, 0.37, -0.12 + i * 0.04], t0 = [0.17, 0.28 - (i % 2) * 0.025, -0.125 + i * 0.042], col = i % 2 ? hairL : hair;
        if (WIND_PARTS && L.windHair) WIND_PARTS.push({ base: b0, tip: t0, w: 0.028, w2: 0.012, col, kind: "bang" });
        else shard(t, b0, t0, 0.028, 0.012, col);
      }
      // dois tufinhos no topo (só aparecem soltos quando tem vento)
      if (WIND_PARTS && L.windHair) for (const s2 of [-1, 1]) WIND_PARTS.push({ base: [0.0, 0.43, s2 * 0.04], tip: [-0.085, 0.455, s2 * 0.07], w: 0.026, w2: 0.012, col: s2 > 0 ? hair : hairL, kind: "tuft" });
    } else if (L.hairStyle === "surf") {
      // praieiro + hippie: base curta, mechas bagunçadas por cima com pontas queimadas de sol, ondinha na nuca
      // e sobre as orelhas, franja caída de lado e a faixa de pano na testa
      cap({ prof: P(1.04), back: 0.1, bang: 0.31, pow: 3 });
      const sun = c(L.hairSun || 0xe8c878);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + 0.2, x = Math.cos(a) * 0.1 - 0.02, z = Math.sin(a) * 0.11;
        shard(t, [x * 0.45, 0.4, z * 0.45], [x * 1.48 + (R() - 0.5) * 0.03, 0.31 + R() * 0.05, z * 1.5], 0.05, 0.02, i % 3 === 0 ? sun : i % 3 === 1 ? hairL : hair);
      }
      for (let i = 0; i < 5; i++) shard(t, [-0.05 + i * 0.02, 0.425, -0.06 + i * 0.03], [0.02 + i * 0.025 + (R() - 0.5) * 0.04, 0.415 + R() * 0.015, -0.1 + i * 0.05], 0.04, 0.016, i % 2 ? sun : hairL);
      for (let i = 0; i < 7; i++) { const z = -0.13 + i * 0.043; shard(t, [-0.12, 0.31, z], [-0.17, 0.13 - (i % 2) * 0.03, z * 1.2], 0.036, 0.014, i % 2 ? hair : sun); }
      for (const s of [-1, 1]) { shard(t, [0.0, 0.34, s * 0.15], [0.03, 0.2, s * 0.175], 0.04, 0.014, hairL); shard(t, [-0.06, 0.33, s * 0.15], [-0.07, 0.19, s * 0.18], 0.035, 0.013, sun); }
      shard(t, [0.08, 0.415, 0.03], [0.175, 0.3, -0.09], 0.05, 0.016, hair); shard(t, [0.06, 0.41, -0.05], [0.165, 0.32, -0.135], 0.036, 0.014, sun);
      if (L.headband) {
        const hb = c(L.headband);
        t.tube([-0.012, 0.3, 0], [-0.012, 0.332, 0], 0.17, 0.168, 14, hb, FLAT, { cap: false });
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (i % 2) t.ball([-0.012 + Math.cos(a) * 0.171, 0.316, Math.sin(a) * 0.17], 0.008, c(L.headband2 || 0xffd23f), FLAT, 4, 3); }
        lump([-0.18, 0.315, 0.03], 0.026, 1, 1, 1, hb);
        shard(t, [-0.18, 0.31, 0.03], [-0.22, 0.2, 0.06], 0.02, 0.008, hb); shard(t, [-0.18, 0.31, 0.03], [-0.21, 0.21, 0.0], 0.018, 0.008, hb);
      }
    } else if (L.hairStyle === "short") {
      cap({ prof: P(1.03), back: 0.12, bang: 0.32, pow: 3 });
    } else if (L.hairStyle === "bald") {
      // careca com cabelinho dos lados
      for (const z of [-1, 1]) lump([-0.04, 0.24, z * 0.13], 0.07, 1.3, 0.8, 0.5, hair);
      lump([-0.12, 0.22, 0], 0.08, 0.6, 0.8, 1.6, hair);
    } else if (L.hairStyle === "bun") {
      cap({ prof: P(1.04), back: 0.1, bang: 0.32, pow: 4 });
      lump([-0.14, 0.38, 0], 0.085, 1, 1, 1, hairL);
    } else if (L.hairStyle === "hat") {
      // chapéu de palha (aba larga) sobre cabelo curto
      cap({ prof: P(1.02), back: 0.12, bang: 0.3, pow: 3 });
      const straw = c(L.hatCol || 0xe8c878);
      t.tube([-0.01, 0.33, 0], [-0.01, 0.35, 0], 0.3, 0.3, 14, straw, FLAT);
      t.tube([-0.01, 0.35, 0], [-0.01, 0.48, 0], 0.17, 0.15, 12, straw, FLAT, { capCol: V.mul(straw, 0.9) });
      t.tube([-0.01, 0.36, 0], [-0.01, 0.4, 0], 0.175, 0.175, 12, c(L.hatBand || 0x7a3a1a), FLAT, { cap: false });
    } else if (L.hairStyle === "guard") {
      cap({ prof: P(1.03), back: 0.12, bang: 0.32, pow: 3 });
      const b = c(L.capCol || 0x1d3f8a);
      t.ball([0, 0.3, 0], 0.168, b, FLAT, 10, 4, { sy: 0.7, cut: 0.45 });
      t.box(0.06, 0.29, -0.11, 0.27, 0.31, 0.11, c(0x1b1530), { m: FLAT });
      t.box(0.14, 0.33, -0.03, 0.17, 0.37, 0.03, c(0xffd23f), { m: 1 });
    } else if (L.hairStyle === "cap") {
      // camadas: o cabelo fica por baixo (menor que a copa) e o boné por cima, com folga pra não "brigar"
      cap({ prof: P(0.95), back: 0.14, bang: 0.24, pow: 2 });
      t.ball([0, 0.29, 0], 0.178, c(L.capC || 0xff4fa3), FLAT, 12, 5, { sy: 0.88, cut: 0.45 });
      t.box(-0.34, 0.305, -0.09, -0.08, 0.33, 0.09, c(L.capC || 0xff4fa3), { m: FLAT });
    }
    // fones
    if (L.earbud) {
      // fone de botão (intra-auricular) com o fio descendo pro discman; "both" = nas duas orelhas,
      // senão só num lado (o outro tá com a Julie)
      const sides = L.earbud === "both" ? [-1, 1] : [L.earSide || 1];
      for (const sd of sides) {
        const z = sd * (L.hairStyle === "afro" ? 0.255 : L.hairStyle === "taper" ? 0.152 : 0.14);
        t.ball([0.03, 0.19, z], 0.028, c(0xf4f4f4), FLAT, 6, 4);
      }
    } else if (L.walkman) {
      const big = L.hairStyle === "afro", mid = L.hairStyle === "afroLow";
      const PZ = big ? 0.27 : mid ? 0.2 : 0.158, AY = big ? 0.3 : mid ? 0.26 : 0.27, AR = big ? 0.33 : mid ? 0.3 : 0.17, AZ = big ? 0.275 : mid ? 0.25 : 0.155;
      for (const s of [-1, 1]) {
        t.ball([0.01, 0.2, s * PZ], big ? 0.058 : mid ? 0.05 : 0.042, c(L.phones), FLAT, 8, 4, { sz: 0.5 });
        t.tube([0.01, 0.2, s * (PZ - 0.02)], [0.01, 0.2, s * (PZ - 0.05)], 0.026, 0.026, 6, c(0xd5dbe8), 1);
        t.box(-0.006, 0.2, s * (PZ - 0.004) - 0.005, 0.006, AY + 0.01, s * (PZ - 0.004) + 0.005, c(0xd5dbe8), { m: 1 });
      }
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * Math.PI, a1 = ((i + 1) / 8) * Math.PI;
        t.tube([0, AY + Math.sin(a0) * AR, Math.cos(a0) * AZ], [0, AY + Math.sin(a1) * AR, Math.cos(a1) * AZ], 0.011, 0.011, 4, c(0xd5dbe8), 1, { cap: false });
      }
    } else if (L.phones) {
      for (const s of [-1, 1]) t.tube([0, 0.2, s * 0.15], [0, 0.2, s * 0.21], 0.075, 0.075, 8, c(L.phones), FLAT);
      if (L.phonesAcc) for (const s of [-1, 1]) t.tube([0, 0.2, s * 0.21], [0, 0.2, s * 0.216], 0.045, 0.045, 8, c(L.phonesAcc), 2);
      for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI, a1 = ((i + 1) / 6) * Math.PI;
        t.tube([0, 0.2 + Math.sin(a0) * 0.22, Math.cos(a0) * 0.18], [0, 0.2 + Math.sin(a1) * 0.22, Math.cos(a1) * 0.18], 0.022, 0.022, 4, c(L.phones), 0, { cap: false });
      }
    }
    if (L.hoop) for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2; t.tube([Math.sin(a0) * 0.016, 0.135 - Math.cos(a0) * 0.016, sd * 0.152], [Math.sin(a1) * 0.016, 0.135 - Math.cos(a1) * 0.016, sd * 0.152], 0.003, 0.003, 3, c(L.hoop), 1, { cap: false }); }
    if (L.earrings) for (const sd of [-1, 1]) {
      t.ball([0.0, 0.155, sd * 0.152], 0.011, c(0xd5dbe8), 1, 4, 3);
      t.tube([0.0, 0.15, sd * 0.152], [0.0, 0.12, sd * 0.152], 0.003, 0.003, 3, c(0xd5dbe8), 1);
      t.ball([0.0, 0.112, sd * 0.152], 0.014, c(L.earrings), 1, 5, 4);
      t.ball([0.0, 0.078, sd * 0.152], 0.019, c(L.earrings), 1, 5, 4);
    }
    if (L.shades) {
      // óculos esportivos pretos anos 2000: duas lentes ovais envolventes, aro fino em cima, haste reta
      const frame = c(0x0e0d12), lens = c(0x17151f);
      const at = (a, y, r) => [Math.cos(a) * r - 0.004, y, Math.sin(a) * r];
      for (const sd of [-1, 1]) {
        const a0 = sd * 0.42, N = 10, pts = [];
        for (let i = 0; i < N; i++) {
          const u = (i / N) * Math.PI * 2;
          const top = Math.sin(u) > 0;
          const da = Math.cos(u) * 0.36, dy = Math.sin(u) * (top ? 0.026 : 0.03) - (top ? 0 : Math.abs(Math.cos(u)) * 0.006 * -sd * Math.sign(Math.cos(u)));
          pts.push(at(a0 + da, 0.228 + dy + Math.cos(u) * sd * 0.006, 0.158 - Math.abs(da + a0) * 0.012));
        }
        const ctr = at(a0, 0.228, 0.161);
        for (let i = 0; i < N; i++) t.tri(ctr, pts[i], pts[(i + 1) % N], lens, 0);
        // aro em volta (mais grosso em cima)
        for (let i = 0; i < N; i++) {
          const up = pts[i][1] > 0.228 && pts[(i + 1) % N][1] > 0.228;
          t.tube(pts[i], pts[(i + 1) % N], up ? 0.011 : 0.006, up ? 0.011 : 0.006, 4, frame, 0, { cap: false });
        }
        // reflexo discreto (faixa cinza-azulada)
        t.quad(at(a0 + 0.2, 0.248, 0.163), at(a0 + 0.08, 0.25, 0.164), at(a0 - 0.12, 0.214, 0.164), at(a0, 0.212, 0.163), c(0x5a6a8a), 2);
        // haste até a orelha
        const end = at(a0 + sd * 0.38, 0.235, 0.152);
        t.tube(end, [-0.06, 0.232, sd * 0.152], 0.009, 0.008, 4, frame, 0, { cap: false });
      }
      // ponte sobre o nariz
      t.tube(at(-0.08, 0.238, 0.162), at(0.08, 0.238, 0.162), 0.009, 0.009, 4, frame, 0, { cap: false });
    }
    if (L.glasses) {
      const fr = c(L.glassCol || 0x1b1530);
      for (const s of [-1, 1]) {
        const cz = s * 0.056, cx = 0.152 - Math.abs(cz) * 0.25, cy = 0.218;
        const pts = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          pts.push([cx, cy + Math.sin(a) * 0.036, cz + Math.cos(a) * 0.046]);
        }
        for (let i = 0; i < 8; i++) t.tube(pts[i], pts[(i + 1) % 8], 0.009, 0.009, 4, fr, 0, { cap: false });
        t.tube([cx - 0.01, cy + 0.01, s * 0.1], [-0.02, 0.21, s * 0.142], 0.007, 0.007, 3, fr, 0, { cap: false });
      }
      t.tube([0.152, 0.225, -0.012], [0.152, 0.225, 0.012], 0.007, 0.007, 3, fr, 0, { cap: false });
    }
  }

  // shape old school anos 80 ("tubarão"): largo, bico pontudo, rabo de peixe, rails na sola, rodas grandes
  function sharkBoard(look) {
    const m = new Mesh();
    const grip = hex(0x2a2638), side = hex(look.deck || 0x3fd0ff), T = 0.024;
    const st = [[-0.375, 0.118], [-0.3, 0.124], [-0.18, 0.13], [0.0, 0.136], [0.15, 0.14], [0.26, 0.128], [0.34, 0.1], [0.4, 0.06], [0.44, 0.022]];
    const yAt = (z) => 0.125 + (z < -0.27 ? (-0.27 - z) * 0.55 : 0) + (z > 0.3 ? (z - 0.3) * 0.35 : 0);
    const P = (x, z, top) => [x, yAt(z) - (top ? 0 : T), z];
    const strip = (a, b) => {
      const [za, wa] = a, [zb, wb] = b;
      m.quad(P(-wa, za, 1), P(wa, za, 1), P(wb, zb, 1), P(-wb, zb, 1), grip);
      m.quad(P(-wa, za, 0), P(-wb, zb, 0), P(wb, zb, 0), P(wa, za, 0), side);
      m.quad(P(wa, za, 1), P(wa, za, 0), P(wb, zb, 0), P(wb, zb, 1), V.mul(side, 0.8));
      m.quad(P(-wa, za, 0), P(-wa, za, 1), P(-wb, zb, 1), P(-wb, zb, 0), V.mul(side, 0.8));
    };
    for (let i = 0; i < st.length - 1; i++) strip(st[i], st[i + 1]);
    // ponta do bico
    const [zn, wn] = st[st.length - 1];
    m.tri(P(-wn, zn, 1), P(wn, zn, 1), P(0, 0.455, 1), grip);
    m.tri(P(-wn, zn, 0), P(0, 0.455, 0), P(wn, zn, 0), side);
    // rabo de peixe (nadadeira do tubarão) com recorte no meio
    const tail = [[-0.118, -0.375], [-0.13, -0.455], [-0.02, -0.405], [0, -0.395], [0.02, -0.405], [0.13, -0.455], [0.118, -0.375]];
    for (let i = 1; i < tail.length - 1; i++) {
      m.tri(P(tail[0][0], tail[0][1], 1), P(tail[i][0], tail[i][1], 1), P(tail[i + 1][0], tail[i + 1][1], 1), grip);
      m.tri(P(tail[0][0], tail[0][1], 0), P(tail[i + 1][0], tail[i + 1][1], 0), P(tail[i][0], tail[i][1], 0), side);
    }
    for (let i = 0; i < tail.length - 1; i++) {
      const [xa, za] = tail[i], [xb, zb] = tail[i + 1];
      m.quad(P(xa, za, 1), P(xa, za, 0), P(xb, zb, 0), P(xb, zb, 1), V.mul(side, 0.8));
    }
    m.orient([0, 0.115, 0]);
    // arte embaixo e rails (frisos de plástico típicos da época)
    m.decal([0, 0.098, 0.03], [-1, 0, 0], [0, 0, 1], 0.22, 0.66, SPR.shark);
    for (const x of [-0.06, 0.06]) m.box(x - 0.008, 0.088, -0.24, x + 0.008, 0.1, 0.2, hex(0xffd23f));
    m.box(-0.04, 0.084, -0.37, 0.04, 0.1, -0.33, hex(0x1b1530)); // tail guard
    // trucks largos e rodas grandes macias
    for (const z of [-0.24, 0.24]) {
      m.box(-0.09, 0.07, z - 0.03, 0.09, 0.1, z + 0.03, hex(0xd8dce8), { m: 1 });
      m.tube([-0.13, 0.04, z], [0.13, 0.04, z], 0.012, 0.012, 6, hex(0xd8dce8), 1);
      for (const x of [-0.115, 0.115]) m.tube([x - 0.03, 0.04, z], [x + 0.03, 0.04, z], 0.04, 0.04, 9, hex(0xff4fa3), 0, { capCol: hex(0xffd23f) });
    }
    return m;
  }
  function boardMesh(look) {
    if (look.deckShape === "shark") return sharkBoard(look);
    const b = ART.boardMesh(look.deck || 0xff4fa3);
    if (look.deckArtLong) b.decal([0, 0.104, 0], [-1, 0, 0], [0, 0, 1], 0.2, 0.6, SPR[look.deckArtLong]);
    if (look.deckArt) b.decal([0, 0.104, 0], [-1, 0, 0], [0, 0, 1], 0.19, 0.19, SPR[look.deckArt]);
    return b;
  }

  // câmera digital compacta (lente aponta pra +z, tela atrás em -z), no tamanho "de brinquedo" do jogo
  function camMesh(look) {
    const m = new Mesh(), C = look.cam || { body: 0xc9ced8, trim: 0xe8242c, lens: 0x2a2d38 };
    const body = hex(C.body), trim = hex(C.trim), W = 0.075, Hh = 0.045, D = 0.02;
    m.box(-W, -Hh, -D, W, Hh, D, body, { m: FLAT });
    m.box(-W - 0.002, -Hh - 0.002, -D * 0.4, W + 0.002, -Hh + 0.012, D * 0.4, trim, { m: FLAT }); // faixa de baixo
    m.tube([0.018, -0.004, D], [0.018, -0.004, D + 0.024], 0.032, 0.03, 12, hex(0xd5dbe8), 1, { capCol: hex(C.lens) });
    m.tube([0.018, -0.004, D + 0.024], [0.018, -0.004, D + 0.03], 0.024, 0.024, 12, hex(C.lens), 3);
    m.box(-0.06, 0.016, D, -0.03, 0.034, D + 0.004, hex(0xfff6d8), { m: 2 }); // flash
    m.box(0.035, Hh, -0.008, 0.06, Hh + 0.008, 0.008, trim, { m: 1 }); // botão
    m.box(-0.058, -0.03, -D - 0.003, 0.03, 0.032, -D, hex(0x2c3e66), { m: 2 }); // tela
    if (C.sticker) m.decal([-0.048, -0.018, D + 0.002], [-1, 0, 0], [0, 1, 0], 0.03, 0.03, SPR[C.sticker]);
    // cordinha de pulso (com pingente ou nas cores rasta)
    const sc = C.rasta ? [0xd62828, 0xf7c531, 0x1f9a4a] : [C.trim];
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 1.6 + 0.6, a1 = ((i + 1) / 6) * Math.PI * 1.6 + 0.6;
      m.tube([W + 0.01 + Math.sin(a0) * 0.035, -0.01 - (1 - Math.cos(a0)) * 0.05, 0], [W + 0.01 + Math.sin(a1) * 0.035, -0.01 - (1 - Math.cos(a1)) * 0.05, 0], 0.004, 0.004, 4, hex(sc[i % sc.length]), 0, { cap: false });
    }
    if (C.charm) m.ball([W + 0.012, -0.11, 0], 0.012, hex(C.charm), FLAT, 6, 3);
    return m;
  }

  function makeRig(Rn, look) {
    if (look.windHair) WIND_PARTS = [];
    const g = Rn.upload(build(look), { smooth: true, skin: true });
    const parts = WIND_PARTS || []; WIND_PARTS = null;
    const body = { g, mo: null, bones: new Float32Array(16 * 12), inkw: 1.3 };
    const bindInv = frames(M.I(), bindOf(look), null, look).map((f) => M.inv(f));
    const board = { g: Rn.upload(boardMesh(look)), mo: M.I(), hidden: !!look.skates };
    const camera = { g: Rn.upload(camMesh(look)), mo: M.I(), hidden: true, inkw: 0.7 };
    const out = { objs: [body], board, camera, pose, look, F: null };
    // mechas soltas: cada uma é um objeto com a raiz no ponto onde nasce (raiz presa na cabeça, ponta solta)
    const PH = { bang: 0, side: 0.9, tuft: 1.8 }, AMP = { bang: 0.3, side: 0.42, tuft: 0.3 };
    out.hair = parts.map((p, i) => { const m = new Mesh(); shard(m, [0, 0, 0], V.sub(p.tip, p.base), p.w, p.w2, p.col); return { g: Rn.upload(m), mo: M.I(), base: p.base, stem: V.norm(V.sub(p.tip, p.base)), kind: p.kind, side: p.base[2] >= 0 ? 1 : -1, ph: PH[p.kind] + i * 0.37 }; });
    out.objs.push(...out.hair);
    // vento: roda depois do pose(); t = tempo em segundos. Fase diferente por mecha (franja, laterais e tufos não andam juntos),
    // onda contínua + rajadas suaves, e um empurrão pra fora (laterais pro lado, franja pra frente) pra nunca entrar no rosto
    out.wind = (t, W = WIND) => {
      if (!out.F || !out.hair.length) return;
      const H = out.F[BONE.head], hs = look.headScale || 1;
      const sc = Math.hypot(H[0], H[1], H[2]) || 1;
      const dW = V.norm(W.dir || [0, 0, -1]);
      const dL = V.norm([(H[0] * dW[0] + H[1] * dW[1] + H[2] * dW[2]) / sc, (H[4] * dW[0] + H[5] * dW[1] + H[6] * dW[2]) / sc, (H[8] * dW[0] + H[9] * dW[1] + H[10] * dW[2]) / sc]);
      const w = 2 * Math.PI * 0.85 * (W.speed || 1);
      for (const h of out.hair) {
        const ph = h.ph, gust = (W.gust || 0) * (Math.pow(Math.max(0, Math.sin(t * 0.37 * (W.speed || 1) + ph * 0.25)), 3) * 0.7 + Math.sin(t * w * 2.3 + ph * 1.7) * 0.12);
        const s = (W.strength ?? 1) * (0.55 + 0.35 * Math.sin(t * w + ph) + 0.1 * Math.sin(t * w * 1.9 + ph * 2.1) + gust);
        let ax = V.cross(h.stem, dL); if (V.len(ax) < 0.05) ax = [0, 0, 1];
        const out2 = h.kind === "side" ? [0, 0, h.side] : h.kind === "bang" ? [1, 0, 0] : [0, 1, 0];
        let ab = V.cross(h.stem, out2); if (V.len(ab) < 0.05) ab = [0, 1, 0];
        const bias = h.kind === "side" ? 0.14 + 0.06 * s : h.kind === "bang" ? 0.08 + 0.04 * s : 0.0;
        h.mo = M.mul(H, M.mul(M.S(hs, hs, hs), M.mul(M.T(h.base[0], h.base[1], h.base[2]), M.mul(rotAxis(ab, bias), rotAxis(ax, Math.min(0.7, AMP[h.kind] * s))))));
      }
    };
    const s = look.scale || 1;
    function pose(base, p, feetBase) {
      const rot = look.skates ? M.RY(-Math.PI / 2) : M.I();
      // no skate, encolher o corpo puxaria o pé pra dentro do shape: sobe a base pra sola continuar na lixa
      const lift = look.skates ? M.I() : M.T(0, 0.21 * (1 - s), 0);
      const b = M.mul(base, M.mul(lift, M.mul(M.S(s, s, s), rot)));
      const fb = feetBase ? M.mul(feetBase, M.mul(lift, M.mul(M.S(s, s, s), rot))) : b;
      const L = lenOf(look);
      const pp = p.stand ? Object.assign({}, p, { py: L.thigh + L.shin + 0.235 - (p.dip || 0) }) : look.pyAdd ? Object.assign({}, p, { py: p.py + look.pyAdd }) : p;
      const F = frames(b, pp, fb, look);
      for (let i = 0; i < 12; i++) body.bones.set(M.mul(F[i], bindInv[i]), i * 16);
      out.F = F;
    }
    return out;
  }

  // poses de parado (trejeitos)
  // selfie (x = pra onde o peito aponta, z = lado do braço da frente): braço esticado pra frente e pra cima
  const SELFIE = (k = 0) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: -0.04, twist: 0.05, hy: 0, hp: -0.1, hF: [0.46, 1.66 + k * 0.25, 0.3], hB: [-0.02, 0.98, -0.29], lf: 0, lb: 0 });
  const IDLE = {
    peace: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.05, twist: 0.15, hy: -0.35, hp: 0.05 + Math.sin(t * 2) * 0.03, hF: [0.22, 1.66, 0.28], hB: [-0.12, 0.98, -0.24], lf: 0, lb: 0 }),
    shy: (t) => ({ stand: 1, px: 0, py: 0.92, pz: 0, lean: 0.22, twist: 0.35, hy: -0.6, hp: 0.32, hF: [0.22, 1.38, 0.08], hB: [0.1, 0.82, -0.2], lf: 0, lb: 0 }),
    bounce: (t) => ({ stand: 1, px: 0, py: 0.94 + Math.abs(Math.sin(t * 4)) * 0.04, pz: 0, lean: 0.0, twist: 0.0, hy: Math.sin(t * 1.3) * 0.4, hp: -0.1, hF: [-0.16, 0.92, 0.15], hB: [-0.16, 0.92, -0.15], lf: 0, lb: 0 }),
    kick: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.06, twist: 0.18 + Math.sin(t * 3) * 0.05, hy: -0.4 + Math.sin(t * 1.1) * 0.2, hp: 0.08, hF: [0.06, 0.96, 0.28], hB: [-0.04, 0.95, -0.27], fxF: Math.cos(t * 4) * 0.12, lf: 0.06 + Math.max(0, Math.sin(t * 4)) * 0.09, lb: 0 }),
    calm: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.04 + Math.sin(t * 1.1) * 0.02, twist: 0.12, hy: -0.35 + Math.sin(t * 0.6) * 0.18, hp: 0.14, hF: [0.06, 1.58, 0.17], hB: [0.02, 0.92, -0.25], lf: 0, lb: 0 }),
    boss: (t) => ({ stand: 1, px: 0, py: 0.93, pz: 0, lean: -0.05, twist: 0.28, hy: -0.55 + Math.sin(t * 0.9) * 0.08, hp: -0.12, hF: [-0.03, 0.98, 0.29], hB: [-0.03, 0.98, -0.29], lf: Math.max(0, Math.sin(t * 9)) * 0.05, lb: 0 }),
    // sentado na cadeira de fio na calçada, olhando o movimento
    sit: (t) => ({ stand: 0, px: -0.06, py: 0.6, pz: 0, lean: -0.1 + Math.sin(t * 0.7) * 0.015, twist: 0, hy: Math.sin(t * 0.37) * 0.45, hp: 0.04, hF: [0.3, 0.66, 0.2], hB: [0.3, 0.66, -0.2], lf: 0, lb: 0, fxF: 0.36, fxB: 0.36 }),
    // conversando: mexe as mãos e a cabeça
    chat: (t) => ({ stand: 1, px: 0, py: 0.94, pz: 0, lean: 0.04, twist: 0.1 + Math.sin(t * 1.3) * 0.06, hy: Math.sin(t * 0.9) * 0.2, hp: 0.06 + Math.sin(t * 2.6) * 0.04, hF: [0.26 + Math.sin(t * 3.1) * 0.06, 1.18 + Math.sin(t * 2.3) * 0.08, 0.26], hB: [0.02, 0.97, -0.3], lf: 0, lb: 0 }),
    hips: (t) => ({ stand: 1, px: 0, py: 0.93, pz: 0, lean: 0.05, twist: 0.2, hy: -0.7, hp: 0, hF: [0.0, 0.98, 0.32], hB: [0.0, 0.98, -0.32], lf: 0, lb: 0 }),
  };

  // ---------- danças (B = batida da música, contínua; a = intensidade 0.6–1.2) ----------
  // passos com cara de balada dos anos 90/2000: dois-pra-lá, running man, cabbage patch, raise the roof, Travolta,
  // vogue, Aserejé (mão rolando), robô, pulinho eurodance, Macarena, shuffle, soquinho pro alto, balanço com o copo,
  // rebolado com mão no cabelo. E o break do K.F.: toprock, footwork, freeze e giro de costas.
  const DANCE_NAMES = ["Dois pra lá", "Running man", "Cabbage patch", "Raise the roof", "Travolta", "Vogue", "Aserejé", "Robô", "Pulinho eurodance", "Macarena", "Shuffle", "Soquinho", "Balanço com o copo", "Rebolado"];
  const BREAK_NAMES = ["Toprock", "Footwork", "Freeze de uma mão", "Giro de costas", "Flare"];
  function dance(k, B, a = 1) {
    const T2 = Math.PI * 2, f = ((B % 1) + 1) % 1, on = Math.exp(-f * 7), down = 0.5 + 0.5 * Math.cos(T2 * B), side = Math.sin(Math.PI * B), side2 = Math.sin(Math.PI * B / 2);
    const P = (o) => Object.assign({ stand: 1, walk: 0, px: 0, py: 0.94, pz: 0, lean: 0.04, twist: 0, hy: 0, hp: 0.05, hr: 0, roll: 0, hF: [0.1, 0.95, 0.27], hB: [0.1, 0.95, -0.27], lf: 0, lb: 0, fxF: 0, fxB: 0, fzxF: 0.17, fzxB: -0.17, dip: 0 }, o);
    switch (k) {
      case 0: return P({ dip: 0.08 * down * a, pz: side * 0.06 * a, twist: side * 0.16 * a, roll: -side * 0.05, hp: 0.04 + down * 0.08, hy: side * 0.15, fzxF: 0.19 + Math.max(0, side) * 0.1, fzxB: -0.19 + Math.min(0, side) * 0.1, lf: Math.max(0, -side) * 0.04, lb: Math.max(0, side) * 0.04,
        hF: [0.3 + side * 0.09, 1.28 + down * 0.07, 0.28], hB: [0.3 - side * 0.09, 1.28 + down * 0.07, -0.28] });
      case 1: { const u = B % 2, A = u < 1, w = A ? f : 0, wb = A ? 0 : f, upF = A ? Math.sin(f * Math.PI) : 0, upB = A ? 0 : Math.sin(f * Math.PI);
        return P({ dip: 0.06 * on * a, lean: 0.1, hp: 0.1, fxF: upF * 0.12 - wb * 0.14, fxB: upB * 0.12 - w * 0.14, lf: upF * 0.2 * a, lb: upB * 0.2 * a, hF: [0.22 + (upF - upB) * 0.2, 1.36, 0.28], hB: [0.22 + (upB - upF) * 0.2, 1.36, -0.28], twist: (upF - upB) * 0.12 }); }
      case 2: { const an = Math.PI * B; return P({ dip: 0.05 * down * a, twist: Math.sin(an) * 0.28 * a, pz: Math.sin(an) * 0.04, hp: 0.08, hy: Math.sin(an) * 0.2, hF: [0.38 + Math.cos(an) * 0.13, 1.38 + Math.sin(an) * 0.13, 0.07], hB: [0.38 + Math.cos(an) * 0.13, 1.38 + Math.sin(an) * 0.13, -0.07] }); }
      case 3: return P({ dip: 0.07 * down * a, hp: -0.12, lean: -0.02, twist: side * 0.08, hF: [0.16, 2.02 + on * 0.16 * a, 0.3], hB: [0.16, 2.02 + on * 0.16 * a, -0.3], fzxF: 0.21, fzxB: -0.21 });
      case 4: { const up = (B % 2) < 1; return P({ dip: 0.04 * down * a, pz: side * 0.06, roll: -side * 0.08, twist: up ? 0.22 : -0.15, hy: up ? 0.35 : -0.2, hp: up ? -0.12 : 0.15, hF: up ? [0.3, 2.2, 0.55] : [0.38, 0.98, -0.2], hB: [0.06, 1.08, -0.32], fzxF: 0.2 + (up ? 0.06 : 0), lf: up ? 0 : 0.03 }); }
      case 5: { const q = Math.floor(B) % 4, F = [[[0.32, 1.82, 0.22], [0.32, 1.82, -0.22], 0.3], [[0.08, 2.2, 0.12], [0.34, 1.66, -0.05], -0.35], [[0.36, 1.58, -0.06], [0.36, 1.76, 0.06], 0.15], [[0.22, 1.8, 0.32], [0.22, 1.8, -0.32], -0.1]][q];
        return P({ dip: 0.03 * on, hF: F[0], hB: F[1], hy: F[2] * 1.2, twist: F[2] * 0.5, hp: -0.04, pz: (q % 2 ? -1 : 1) * 0.04, roll: (q % 2 ? 1 : -1) * 0.05 }); }
      case 6: { const wave = (B % 8) >= 6, an = T2 * B * 2;
        return wave ? P({ dip: 0.05 * down, twist: side * 0.2, hF: [0.28, 2.0, 0.22 + side * 0.3], hB: [0.28, 2.0, -0.22 + side * 0.3], hy: side * 0.3 })
          : P({ dip: 0.06 * down * a, pz: side * 0.04, twist: side * 0.1, hp: 0.1, hF: [0.4 + Math.cos(an) * 0.08, 1.4 + Math.sin(an) * 0.08, 0.09], hB: [0.4 + Math.cos(an + Math.PI) * 0.08, 1.4 + Math.sin(an + Math.PI) * 0.08, -0.09] }); }
      case 7: { const q = Math.floor(B * 2) % 4, sn = [0, 1, 0, -1][q]; return P({ dip: 0.02, twist: sn * 0.3, hy: -sn * 0.5, hp: q % 2 ? 0.1 : -0.05, lean: 0.02, hF: [0.48, q < 2 ? 1.5 : 1.25, 0.3], hB: [0.48, q < 2 ? 1.25 : 1.5, -0.3] }); }
      case 8: { const hop = Math.max(0, Math.sin(T2 * B)); return P({ dip: -0.1 * hop * a + 0.04 * (1 - hop), lf: 0.1 * hop, lb: 0.1 * hop, hp: -0.18, hF: [0.14, 2.15, 0.34 + Math.sin(T2 * B) * 0.1], hB: [0.14, 2.15, -0.34 - Math.sin(T2 * B) * 0.1], fzxF: 0.14, fzxB: -0.14 }); }
      case 9: { const q = Math.floor(B) % 8, out = [0.55, 1.52], L = [[out, out, 0.22, -0.22], [out, out, 0.22, -0.22], [out, out, 0.22, -0.22], [out, out, 0.22, -0.22], [[0.24, 1.6], out, -0.13, -0.22], [[0.24, 1.6], [0.24, 1.6], -0.13, 0.13], [[-0.02, 2.0], [0.24, 1.6], 0.13, 0.13], [[-0.02, 2.0], [-0.02, 2.0], 0.13, -0.13]][q];
        const hipS = q >= 6 ? Math.sin(T2 * B * 2) * 0.06 : 0;
        return P({ dip: 0.04 * down, pz: hipS + side * 0.03, roll: -hipS, hF: [L[0][0], L[0][1], q === 0 ? 0.2 : L[2]], hB: [L[1][0], L[1][1], q < 1 ? -0.27 : L[3]], hy: side * 0.15 }); }
      case 10: { const hs = Math.floor(B * 2) % 2; return P({ dip: 0.05 * on, fzxF: hs ? 0.28 : 0.12, fzxB: hs ? -0.12 : -0.28, fxF: hs ? 0.06 : -0.04, fxB: hs ? -0.04 : 0.06, lean: 0.08, twist: (hs ? 1 : -1) * 0.12, hF: [0.24 + (hs ? 0.14 : -0.05), 1.22, 0.3], hB: [0.24 + (hs ? -0.05 : 0.14), 1.22, -0.3], hp: 0.12 }); }
      case 11: return P({ dip: 0.06 * down * a, hp: 0.06 + on * 0.18, lean: 0.06 + on * 0.06, hF: [0.28, 1.8 + on * 0.42 * a, 0.2], hB: [0.18, 1.18, -0.3], twist: 0.1 });
      case 12: return P({ dip: 0.03 * down, pz: side2 * 0.05, roll: -side2 * 0.05, hy: side2 * 0.25, hp: 0.06 + down * 0.05, hF: [0.32, 1.4, 0.2], hB: [0.08, 1.08, -0.3], twist: side2 * 0.1 });
      case 13: { const an = Math.PI * B; return P({ dip: 0.05 * down, pz: Math.sin(an) * 0.08 * a, px: Math.cos(an) * 0.03, roll: -Math.sin(an) * 0.1, twist: Math.sin(an) * 0.12, hy: -Math.sin(an) * 0.3, hp: -0.02, hF: [0.06, 1.98, 0.14], hB: [0.04, 1.1, -0.3] }); }
      // ---- break do K.F. (tudo contínuo, sem trocar de pose aos trancos) ----
      case 20: { const c = Math.sin(Math.PI * B), op = 0.5 + 0.5 * Math.cos(T2 * B);
        return P({ dip: 0.05 + 0.04 * down, lean: 0.12, twist: c * 0.35, hy: -c * 0.22, hp: 0.1, fzxF: 0.18 - Math.max(0, c) * 0.28, fxF: Math.max(0, c) * 0.2, fzxB: -0.18 + Math.max(0, -c) * 0.28, fxB: Math.max(0, -c) * 0.2,
          lf: Math.max(0, Math.sin(T2 * B)) * 0.04, hF: [0.38, 1.36 + op * 0.06, 0.08 + op * 0.42], hB: [0.38, 1.36 + op * 0.06, -0.08 - op * 0.42] }); }
      case 21: { const an = Math.PI * B, sa = Math.sin(an), ca = Math.cos(an);
        return P({ stand: 0, py: 0.5, lean: 0.5, hp: -0.25, twist: sa * 0.3, hB: [0.22, 0.2, -0.26, 1], hF: [0.24 + Math.max(0, ca) * 0.1, 0.2 + Math.max(0, sa) * 0.3, 0.26, 1],
          fxF: 0.12 + ca * 0.32, fzxF: 0.12 + sa * 0.34, fxB: 0.12 - ca * 0.32, fzxB: -0.12 - sa * 0.34, lf: 0.02, lb: 0.02 }); }
      case 22: { const br = Math.sin(T2 * B * 0.5) * 0.03;
        return P({ stand: 0, py: 0.78 + br, lean: 0.25, roll: -1.15, hp: -0.35, hy: 0.3, hr: 0.3, hB: [0.06, 0.12, -0.5, 1], hF: [0.18, 0.95 + br, -0.12],
          fxF: 0.3, fzxF: 0.05, lf: 0.6 + br, fxB: -0.12, fzxB: 0.2, lb: 0.4 + br }); }
      case 23: return P({ stand: 0, py: 0.36, lean: -0.55, hp: 0.35, fxF: 0.32, fzxF: 0.12, lf: 0.3, fxB: 0.3, fzxB: -0.12, lb: 0.28, hF: [0.38, 0.62, 0.14], hB: [0.38, 0.62, -0.14] });
      case 24: { const a2 = Math.PI * B, s2 = Math.sin(a2), c2 = Math.cos(a2);
        return P({ stand: 0, py: 0.58, lean: 0.7, hp: -0.55, twist: s2 * 0.35, roll: c2 * 0.3, hF: [0.32, 0.12 + Math.max(0, s2) * 0.3, 0.24, 1], hB: [0.32, 0.12 + Math.max(0, -s2) * 0.3, -0.24, 1],
          fxF: -0.2 + c2 * 0.62, fzxF: s2 * 0.62, lf: 0.3 + Math.max(0, c2) * 0.3, fxB: -0.2 - c2 * 0.62, fzxB: -s2 * 0.62, lb: 0.3 + Math.max(0, -c2) * 0.3 }); }
    }
    return P({});
  }
  return { WIND, LOOKS, TOWN, makeRig, paint, IDLE, SELFIE, BONE, frames, BIND, lenOf, faceUV, dance, DANCE_NAMES, BREAK_NAMES };
})();
ART.makeRig = CHARS.makeRig;
ART.LOOKS = CHARS.LOOKS;
