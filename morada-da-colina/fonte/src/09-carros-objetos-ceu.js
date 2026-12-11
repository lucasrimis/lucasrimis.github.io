// ---------------- cars ----------------
// 4 modelos (hatch, sedã, SUV e picape), escolhidos pela cor do carro (cada carro mantém sempre o mesmo modelo)
function carKinds() { return carKinds.K || (carKinds.K = [
  { n: 'hatch', L: 1.95, W: 0.86, R: 0.31, b0: 0.3, b1: 0.8, fa: 1.28, ra: -1.25, cab: [[0.9, 0.82], [0.22, 1.42], [-1.42, 1.42], [-1.86, 0.88]] },
  { n: 'seda', L: 2.2, W: 0.87, R: 0.31, b0: 0.3, b1: 0.8, fa: 1.42, ra: -1.4, cab: [[0.95, 0.82], [0.32, 1.41], [-0.9, 1.41], [-1.48, 0.86]], trunk: 1 },
  { n: 'suv', L: 2.15, W: 0.9, R: 0.36, b0: 0.38, b1: 0.95, fa: 1.38, ra: -1.35, cab: [[1.02, 0.97], [0.48, 1.66], [-1.9, 1.66], [-2.06, 1.0]], rails: 1 },
  { n: 'picape', L: 2.22, W: 0.86, R: 0.32, b0: 0.32, b1: 0.8, fa: 1.45, ra: -1.35, cab: [[1.0, 0.82], [0.4, 1.42], [-0.3, 1.42], [-0.38, 0.86]], bed: 1 },
]); }
function carKind(col) { return ((Math.round(col[0]) * 7 + Math.round(col[1]) * 13 + Math.round(col[2]) * 31) >>> 0) % carKinds().length; }
function carMesh(B, T, col, o) {
  o = o || {};
  const K = carKinds()[o.kind != null ? o.kind : carKind(col)], L = K.L, W = K.W, R = K.R, b0 = K.b0, b1 = K.b1;
  const dark = hex('#1b1d22'), trim = hex('#2a2d33'), glass = hex('#2c3d50'), glass2 = hex('#4b6680'), tire = hex('#151619'), tire2 = hex('#222327'), rim = hex('#b9bec4'), rim2 = hex('#8e949b'),
    shd = (c, k) => c.map(x => Math.max(0, Math.min(255, Math.round(x * k)))), col2 = shd(col, 0.86), col3 = shd(col, 0.72), HL = hex('#fff6d0'), TL = hex('#c81e1e'), chrome = hex('#d5d9dd'), plate = hex('#f2f2ee'), arch = hex('#0f1012');
  const sideQ = (pts, v, c, fl) => { const s = Math.sign(v); B.quad(P(T, pts[0][0], pts[0][1], v), P(T, pts[1][0], pts[1][1], v), P(T, pts[2][0], pts[2][1], v), P(T, pts[3][0], pts[3][1], v), N(T, 0, 0, s), c, fl || F_PLAIN); };
  const bandQ = (a, b, v0, v1, c, fl) => { const p0 = P(T, a[0], a[1], v0), p1 = P(T, b[0], b[1], v0), p2 = P(T, b[0], b[1], v1), p3 = P(T, a[0], a[1], v1); B.quad(p0, p1, p2, p3, faceN(p0, p1, p2, true), c, fl || F_PLAIN); };
  // ---- carroceria de baixo (com caixas de roda escuras) e capô/porta-malas
  const ar = R + 0.06, cutU = (u0, u1) => { let s = [[u0, u1]]; for (const [h0, h1] of [[K.fa - ar, K.fa + ar], [K.ra - ar, K.ra + ar]]) { const nx = []; for (const [a, b] of s) { if (h1 <= a || h0 >= b) { nx.push([a, b]); continue; } if (h0 > a) nx.push([a, h0]); if (h1 < b) nx.push([h1, b]); } s = nx; } return s; };
  for (const [a, b] of cutU(-L + 0.08, L - 0.08)) box(B, T, a, b, b0, b1, -W, W, col, col2);
  for (const u of [K.fa, K.ra]) { box(B, T, u - ar, u + ar, R * 2 + 0.02, b1, -W, W, col, col2); box(B, T, u - ar, u + ar, b0, R * 2 + 0.02, -W + 0.26, W - 0.26, arch, arch); }
  box(B, T, -W * 0 - L + 0.08, -L + 0.2, b0 + 0.05, b1 - 0.04, -W + 0.04, W - 0.04, col, col2); box(B, T, L - 0.2, L - 0.08, b0 + 0.05, b1 - 0.04, -W + 0.04, W - 0.04, col, col2);   // cantos arredondados
  for (const sd of [-1, 1]) box(B, T, -L + 0.3, L - 0.3, b0, b0 + 0.07, sd > 0 ? W - 0.02 : -W - 0.01, sd > 0 ? W + 0.01 : -W + 0.02, trim, trim);   // soleira
  const c0 = K.cab[0], c3 = K.cab[3];
  bandQ([L - 0.08, b1], [c0[0], c0[1]], -W + 0.03, W - 0.03, col);           // capô (levemente inclinado)
  for (const sd of [-1, 1]) sideQ([[L - 0.08, b1], [c0[0], c0[1]], [c0[0], b1], [L - 0.08, b1]], sd * (W - 0.03), col2);
  if (K.trunk) { bandQ([c3[0], c3[1]], [-L + 0.08, b1 + 0.04], -W + 0.03, W - 0.03, col); for (const sd of [-1, 1]) sideQ([[c3[0], c3[1]], [-L + 0.08, b1 + 0.04], [-L + 0.08, b1], [c3[0], b1]], sd * (W - 0.03), col2); }
  else if (!K.bed) { const rb = [-L + 0.08, b1]; bandQ([c3[0], c3[1]], rb, -W + 0.05, W - 0.05, col); }
  // ---- cabine: vidros inclinados, colunas e teto
  const cw = W - 0.07, [p0, p1, p2, p3] = K.cab;
  bandQ(p0, p1, -cw, cw, glass); bandQ([p0[0] - 0.02, p0[1] + 0.02], [p0[0] - 0.04, p0[1] + 0.04], -cw, cw, trim);   // para-brisa
  bandQ(p2, p3, -cw, cw, glass);                                                                                        // vidro de trás
  bandQ(p1, p2, -cw, cw, col);                                                                                          // teto
  { const q = 0.18, m = (p0[0] + p1[0]) / 2; bandQ([m + 0.12, (p0[1] + p1[1]) / 2 - 0.08], [m - 0.1, (p0[1] + p1[1]) / 2 + 0.12], -cw + q, cw - q, glass2); }   // reflexo no para-brisa
  for (const sd of [-1, 1]) { const v = sd * cw, v2 = sd * (cw + 0.004);
    sideQ([p0, p1, p2, p3], v, glass);                                                                                  // janelas laterais
    const k = 0.07, lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    sideQ([p0, p1, [p1[0] - k, p1[1]], [p0[0] - k * 1.4, p0[1]]], v2, col);                                           // coluna A
    sideQ([p3, p2, [p2[0] + k, p2[1]], [p3[0] + k * 1.6, p3[1]]], v2, col);                                           // coluna C
    sideQ([[p1[0], p1[1]], [p2[0], p2[1]], [p2[0], p2[1] - 0.06], [p1[0], p1[1] - 0.06]], v2, col);                     // calha do teto
    const bu = K.bed ? null : (p1[0] + p2[0]) / 2 + 0.05; if (bu != null) sideQ([[bu - 0.05, p1[1]], [bu + 0.05, p1[1]], [bu + 0.05, p0[1]], [bu - 0.05, p0[1]]], v2, trim);   // coluna B
    sideQ([[p0[0], p0[1] + 0.005], [p3[0], p3[1] + 0.005], [p3[0], p3[1] - 0.03], [p0[0], p0[1] - 0.03]], v2, trim);   // friso dos vidros
    // portas: linhas e maçanetas
    const dz = sd > 0 ? [W, W + 0.006] : [-W - 0.006, -W];
    const doorsU = K.bed ? [p0[0] + 0.05, p3[0] - 0.02] : [p0[0] + 0.05, bu, p3[0] + (K.trunk ? 0.1 : 0.25)];
    for (const du of doorsU) box(B, T, du - 0.012, du + 0.012, b0 + 0.1, b1 - 0.02, dz[0], dz[1], col3, col3);
    for (let i = 0; i < doorsU.length - 1; i++) { const hu = doorsU[i + 1] + 0.12; box(B, T, hu, hu + 0.14, b1 - 0.12, b1 - 0.08, sd > 0 ? W : -W - 0.02, sd > 0 ? W + 0.02 : -W, chrome, chrome); }
    const mu = p0[0] - 0.12, mv = sd * (W + 0.1); box(B, T, mu - 0.06, mu + 0.06, p0[1] + 0.05, p0[1] + 0.18, Math.min(mv, sd * W), Math.max(mv, sd * W), col, dark);   // retrovisor
  }
  if (K.rails) for (const sd of [-1, 1]) box(B, T, p2[0] + 0.15, p1[0] - 0.1, p1[1], p1[1] + 0.06, sd * (cw - 0.12) - 0.03, sd * (cw - 0.12) + 0.03, dark, dark);   // rack do teto
  // ---- caçamba da picape
  if (K.bed) { const u0 = -L + 0.08, u1 = p3[0] - 0.08, yt = b1 + 0.22;
    box(B, T, u0 + 0.06, u1 - 0.06, b1 + 0.03, b1 + 0.05, -W + 0.06, W - 0.06, hex('#2b2b2e'), dark);   // assoalho um pouco acima do topo da carroceria (no mesmo plano, piscava)
    for (const sd of [-1, 1]) box(B, T, u0, u1, b1, yt, sd > 0 ? W - 0.06 : -W, sd > 0 ? W : -W + 0.06, col, col2);
    box(B, T, u1 - 0.06, u1, b1, yt + 0.02, -W + 0.06, W - 0.06, col, col2); box(B, T, u0, u0 + 0.06, b1, yt - 0.01, -W + 0.06, W - 0.06, col, col2);   // frente e tampa entre as laterais (sem faces sobrepostas)
    box(B, T, -L + 0.06, -L + 0.08, b1 + 0.02, yt - 0.03, -0.3, 0.3, col3, col3); }
  // ---- frente: grade, faróis, para-choque, placa
  const F = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, L - 0.08, L - 0.08 + d, y0, y1, v0, v1, c, c, fl);
  box(B, T, L - 0.12, L + 0.02, b0 - 0.02, b0 + 0.24, -W - 0.02, W + 0.02, trim, trim);   // para-choque
  F(b0 + 0.3, b1 - 0.08, -0.42, 0.42, dark, 0.03); F(b0 + 0.36, b0 + 0.39, -0.4, 0.4, trim, 0.04); F(b0 + 0.3, b0 + 0.33, -0.2, 0.2, chrome, 0.045);   // grade e emblema
  for (const sd of [-1, 1]) { const v = sd * (W - 0.24); F(b1 - 0.2, b1 - 0.05, v - 0.18, v + 0.18, hex('#3b4048'), 0.025); F(b1 - 0.17, b1 - 0.08, v - 0.14, v + 0.12 * sd, HL, 0.035, F_UNLIT); F(b0 + 0.06, b0 + 0.14, v - 0.08, v + 0.08, hex('#e9e6d6'), 0.12, F_UNLIT); }   // faróis e milha
  box(B, T, L + 0.02, L + 0.035, b0 + 0.04, b0 + 0.18, -0.25, 0.25, plate, plate);
  // ---- traseira: lanternas, para-choque, placa
  const Bk = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, -L + 0.08 - d, -L + 0.08, y0, y1, v0, v1, c, c, fl);
  box(B, T, -L - 0.02, -L + 0.12, b0 - 0.02, b0 + 0.22, -W - 0.02, W + 0.02, trim, trim);
  const tl = K.bed ? [b1 - 0.02, b1 + 0.2] : [b1 - 0.14, b1 + 0.02];
  for (const sd of [-1, 1]) { const v = sd * (W - 0.17); Bk(tl[0], tl[1], v - 0.15, v + 0.15, o.brake ? hex('#ff3a2a') : TL, 0.03, F_UNLIT); Bk(tl[0] + 0.02, tl[0] + 0.06, v - 0.13, v + 0.13, hex('#f2f2f2'), 0.035); }
  Bk(b0 + 0.28, b0 + 0.44, -0.25, 0.25, plate, 0.03);
  // ---- rodas: pneu octogonal, aro e cubo
  const wr = -(o.wr || 0);   // sinal: a roda gira para a frente quando o carro anda para a frente
  for (const u of [K.fa, K.ra]) for (const sd of [-1, 1]) {
    const v = sd * (W - 0.11), oo = P(T, u, R, v), th = 0.11;
    for (let k = 0; k < 4; k++) { const a2 = wr + k * Math.PI / 4, c2 = Math.cos(a2), s2 = Math.sin(a2), Tw = { o: oo, ax: [T.ax[0] * c2 + T.ay[0] * s2, T.ax[1] * c2 + T.ay[1] * s2, T.ax[2] * c2 + T.ay[2] * s2], ay: [T.ay[0] * c2 - T.ax[0] * s2, T.ay[1] * c2 - T.ax[1] * s2, T.ay[2] * c2 - T.ax[2] * s2], az: T.az };
      box(B, Tw, -R, R, -R * 0.414, R * 0.414, -th, th, tire, tire2);
      const rr = R * 0.62; box(B, Tw, -rr, rr, -rr * 0.414, rr * 0.414, sd > 0 ? th : -th - 0.012, sd > 0 ? th + 0.012 : -th, rim, rim2);
      if (k < 2) box(B, Tw, -rr * 0.95, rr * 0.95, -0.025, 0.025, sd > 0 ? th + 0.012 : -th - 0.02, sd > 0 ? th + 0.02 : -th - 0.012, rim2, rim2); }   // raios
    box(B, { o: oo, ax: T.ax, ay: T.ay, az: T.az }, -0.05, 0.05, -0.05, 0.05, sd > 0 ? th : -th - 0.03, sd > 0 ? th + 0.03 : -th, dark, dark);
  }
}

// ---------------- objetos "viráveis" (esconde-esconde): mesmo modelo do cenário ----------------
const PROPDEF = {
  lixeira:   { nome: 'lixeira', r: 0.35, h: 1.5 },
  poste:     { nome: 'poste', r: 0.45, h: 9.0 },
  luminaria: { nome: 'poste de luz', r: 0.35, h: 7.0 },
  carro:     { nome: 'carro', r: 1.5, h: 1.7 },
  casinha:   { nome: 'casinha de cachorro', r: 0.7, h: 0.95 },
  bike:      { nome: 'bicicleta', r: 0.7, h: 1.15 },
  mesa:      { nome: 'mesa de xadrez', r: 0.6, h: 0.85 },
  banco:     { nome: 'banquinho', r: 0.3, h: 0.5 },
  quadro:    { nome: 'quadro de luz', r: 0.7, h: 1.7 },
  coco:      { nome: 'pilha de cocô', r: 0.4, h: 0.45 },
  arbusto:   { nome: 'arbusto', r: 0.75, h: 0.9 },
};
function buildProp(B, k, x, z, a, o) {
  o = o || {};
  const y = o.y !== undefined ? o.y : surfAt(x, z), T = frame(x, y, z, a);
  if (k === 'carro') { carMesh(B, groundFrame(x, z, a, 0.0), o.col || hex('#d63b2f')); return; }
  if (k === 'lixeira') {
    box(B, T, -0.03, 0.03, 0, 1.1, -0.03, 0.03, hex('#55595f'), hex('#55595f'));
    box(B, T, -0.28, 0.28, 1.1, 1.45, -0.2, 0.2, hex('#7a7f86'), hex('#8f949a'));
    box(B, T, -0.24, 0.24, 1.44, 1.46, -0.16, 0.16, hex('#2b2d30'), hex('#2b2d30')); return;
  }
  if (k === 'poste') {
    box(B, T, -0.14, 0.14, -0.3, 9, -0.14, 0.14, hex('#b9b6ad'), hex('#a7a49b'));
    box(B, T, -0.07, 0.07, 8.4, 8.55, -0.9, 0.9, hex('#8a8780'), hex('#8a8780'));
    box(B, T, -0.2, 0.2, 6.4, 6.9, -0.2, 0.2, hex('#7e848c'), hex('#6c7279'));
    const arm = [[0.12, 6.0], [0.6, 6.25], [1.1, 6.6], [1.5, 7.05], [1.85, 7.45], [2.2, 7.65], [2.55, 7.7]];
    for (let q = 0; q < arm.length - 1; q++) beam(B, P(T, arm[q][0], arm[q][1], 0), P(T, arm[q + 1][0], arm[q + 1][1], 0), 0.08, hex('#9a9890'));
    box(B, T, 2.35, 3.05, 7.58, 7.74, -0.22, 0.22, hex('#c9cbc6'), hex('#aeb1ad')); box(B, T, 2.42, 2.98, 7.52, 7.58, -0.18, 0.18, hex('#e9e4d0'), hex('#e9e4d0')); return;
  }
  if (k === 'luminaria') {
    const g = hex('#7d838c');
    box(B, T, -0.12, 0.12, -0.3, 7, -0.12, 0.12, g, g);
    box(B, T, 0, 1.8, 6.8, 7.0, -0.08, 0.08, g, g);
    box(B, T, 1.4, 2.1, 6.6, 6.9, -0.25, 0.25, hex('#5c6168'), hex('#fff3c4')); return;
  }
  if (k === 'casinha') {
    const wood = hex('#b07a43'), wood2 = hex('#9a6a39');
    box(B, T, -0.65, 0.65, 0, 0.12, -0.5, 0.5, hex('#8a6a45'), hex('#7a5b3a'));
    box(B, T, -0.55, 0.55, 0.12, 0.85, -0.42, 0.42, wood, wood);
    for (let yy = 0.25; yy < 0.85; yy += 0.16) box(B, T, -0.56, 0.56, yy, yy + 0.03, -0.43, 0.43, wood2, wood2);
    box(B, T, 0.555, 0.565, 0.14, 0.6, -0.18, 0.18, hex('#2a2016'), hex('#2a2016'));
    box(B, T, -0.68, 0.68, 0.85, 0.9, -0.55, 0.55, hex('#a9bccb'), hex('#94a8b8'));
    for (let v = -0.5; v < 0.55; v += 0.12) box(B, T, -0.68, 0.68, 0.9, 0.92, v, v + 0.05, hex('#c4d3de'), hex('#c4d3de')); return;
  }
  if (k === 'bike') {
    const K = T, tire = hex('#17181b'), fr = hex('#2f6a42'), steel = hex('#9aa0a6');
    const wheel = (cu) => { const n = 10, r = 0.33; for (let q = 0; q < n; q++) { const a0 = q / n * Math.PI * 2, a1 = (q + 1) / n * Math.PI * 2; beam(B, P(K, cu + Math.cos(a0) * r, r + Math.sin(a0) * r, 0), P(K, cu + Math.cos(a1) * r, r + Math.sin(a1) * r, 0), 0.06, tire); } };
    wheel(-0.52); wheel(0.52);
    const rear = P(K, -0.52, 0.33, 0), crank = P(K, -0.05, 0.33, 0), seatP = P(K, -0.18, 0.92, 0), head = P(K, 0.42, 0.95, 0), front = P(K, 0.52, 0.33, 0);
    beam(B, rear, crank, 0.04, fr); beam(B, rear, seatP, 0.04, fr); beam(B, crank, seatP, 0.045, fr); beam(B, crank, head, 0.05, fr); beam(B, seatP, head, 0.045, fr); beam(B, head, front, 0.04, fr);
    box(B, K, -0.32, -0.08, 1.0, 1.06, -0.07, 0.07, tire, tire);
    beam(B, P(K, 0.42, 0.95, 0), P(K, 0.38, 1.12, 0), 0.03, steel);
    beam(B, P(K, 0.38, 1.12, -0.28), P(K, 0.38, 1.12, 0.28), 0.03, steel); return;
  }
  if (k === 'mesa') {
    const CON = hex('#bdb8ad'), CON2 = hex('#a9a498');
    box(B, T, -0.18, 0.18, 0, 0.7, -0.18, 0.18, CON2, CON2);
    box(B, T, -0.55, 0.55, 0.7, 0.8, -0.55, 0.55, CON, CON2);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const u0 = -0.4 + i * 0.1, v0 = -0.4 + j * 0.1, c = (i + j) % 2 ? hex('#1f1f22') : hex('#efece4'); B.quad(P(T, u0, 0.805, v0), P(T, u0 + 0.1, 0.805, v0), P(T, u0 + 0.1, 0.805, v0 + 0.1), P(T, u0, 0.805, v0 + 0.1), UP, c, F_PLAIN); }
    return;
  }
  if (k === 'banco') {
    const CON = hex('#bdb8ad'), CON2 = hex('#a9a498');
    box(B, T, -0.12, 0.12, 0, 0.38, -0.12, 0.12, CON2, CON2); box(B, T, -0.22, 0.22, 0.38, 0.46, -0.22, 0.22, CON, CON2); return;
  }
  if (k === 'quadro') {
    box(B, T, -0.65, 0.65, -0.2, 1.55, -0.3, 0.3, hex('#d6e2ea'), hex('#c4d2dc'));
    box(B, T, -0.75, 0.75, 1.55, 1.66, -0.4, 0.42, hex('#a39f95'), hex('#8f8b82'));
    box(B, T, -0.52, -0.12, 0.92, 1.42, 0.3, 0.32, hex('#2f5fb0'), hex('#2f5fb0'));
    box(B, T, 0.0, 0.52, 0.95, 1.42, 0.3, 0.32, hex('#2f5fb0'), hex('#8a5a3a')); return;
  }
  if (k === 'coco') {
    const br = hex('#5b3a1a'), br2 = hex('#6e4722');
    box(B, T, -0.32, 0.32, 0, 0.13, -0.3, 0.3, br, br); box(B, T, -0.24, 0.22, 0.13, 0.25, -0.22, 0.2, br2, br2); box(B, T, -0.15, 0.13, 0.25, 0.35, -0.13, 0.12, br, br); box(B, T, -0.06, 0.04, 0.35, 0.43, -0.05, 0.06, br2, br2); return;
  }
  if (k === 'arbusto') { const h = (o.s || 1) * 0.5; box(B, T, -h, h, 0, 0.8 + (o.s > 1.2 ? 0.1 : 0), -h, h, hex('#4c8f3d'), hex('#3f7c33'), F_TEX); return; }
}
{
  const r = rngFor(5, 5, 5);
  for (const rd of W.roads) {
    if (rd.t !== 'residential' || rd.ring) continue;
    const pts = rd.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 20) continue;
      const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
      let t = 9 + r() * 20;
      while (t < l - 9) {
        if (r() < 0.3) {
          const side = r() < 0.5 ? -1 : 1, off = (rd.h - 0.95) * side;
          const x = a[0] + ux * t - uz * off, z = a[1] + uz * t + ux * off;
          if (x > BX0 && x < BX1 && z > BZ0 && z < BZ1 && !SEGS.some(sg => sg.n !== rd.n && segDist(x, z, sg) < sg.h + 4)) {
            const ang = Math.atan2(uz, ux) + (side < 0 ? Math.PI : 0);
            const pcol = jit(pick(CARS, r), r, 0.05); carMesh(chunkB(x, z), groundFrame(x, z, ang, 0.0), pcol); PROPS.push({ k: 'carro', x, z, a: ang, col: pcol.map(Math.round) });
            maskRect(frame(x, 0, z, ang), -2.1, 2.1, -0.95, 0.95);
          }
        }
        t += 8 + r() * 28;
      }
    }
  }
}

// ---------------- mountains & clouds (far scenery) ----------------
{
  const FOGC = [0.72, 0.82, 0.90];
  const r = rngFor(9, 9, 9), cx = (BX0 + BX1) / 2, cz = (BZ0 + BZ1) / 2;
  // anel de morros baixos e arredondados no horizonte (sem picos)
  const n = 96, R0 = 1250;
  const raw = [];
  for (let i = 0; i < n; i++) raw.push(r());
  const hs = [];
  for (let i = 0; i <= n; i++) {          // ruído suavizado: média de vizinhos para não ter bicos
    let acc = 0, w = 0; for (let k = -4; k <= 4; k++) { const ww = 5 - Math.abs(k); acc += raw[(i + k + n * 2) % n] * ww; w += ww; }
    const a = i / n * Math.PI * 2, nz = acc / w;
    let dn = Math.abs(a - Math.PI * 1.5); dn = Math.min(dn, Math.PI * 2 - dn);            // distância angular do norte
    const k = Math.max(0, Math.min(1, (dn - 0.75) / 0.35)), ks = k * k * (3 - 2 * k);
    hs.push((30 + nz * 20) * (1 - ks) + (45 + nz * 60) * ks);                            // ao norte ficam bem baixos, na frente da serra
  }
  hs[n] = hs[0];
  // faixa contínua: base -> crista -> encosta de trás (sem bicos entre os pedaços)
  const ringP = (k, rr, y) => { const a = k / n * Math.PI * 2; return [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr]; };
  for (let i = 0; i < n; i++) {
    const col = jit(hex('#4f7a54'), r, 0.06), col2 = jit(hex('#5c7d6a'), r, 0.06);
    const b0 = ringP(i, R0, 0), b1 = ringP(i + 1, R0, 0);
    const c0 = ringP(i, R0 + 170, hs[i]), c1 = ringP(i + 1, R0 + 170, hs[i + 1]);
    const k0 = ringP(i, R0 + 420, hs[i] * 0.55), k1 = ringP(i + 1, R0 + 420, hs[i + 1] * 0.55);
    farB.quad(b0, b1, c1, c0, faceN(b0, b1, c1, true), col, F_FAR);
    farB.quad(c0, c1, k1, k0, faceN(c0, c1, k1, true), col2, F_FAR);
  }
  // ---- Serra da Mantiqueira ao norte: silhueta e cores tiradas da foto (malha única, sem luz nem sombra) ----
  {
    const S = {"h":[0.0,0.0,0.001,0.002,0.003,0.005,0.006,0.008,0.01,0.012,0.014,0.015,0.017,0.018,0.019,0.02,0.02,0.041,0.045,0.026,0.047,0.044,0.094,0.103,0.144,0.151,0.142,0.156,0.191,0.201,0.208,0.227,0.22,0.192,0.187,0.185,0.172,0.176,0.205,0.25,0.247,0.272,0.307,0.309,0.335,0.352,0.357,0.372,0.386,0.403,0.413,0.414,0.427,0.436,0.44,0.43,0.432,0.432,0.435,0.458,0.468,0.478,0.499,0.515,0.508,0.521,0.538,0.556,0.599,0.616,0.638,0.652,0.672,0.667,0.694,0.703,0.698,0.684,0.697,0.711,0.732,0.751,0.776,0.813,0.881,0.916,0.945,0.994,0.976,0.963,0.871,0.861,0.889,0.855,0.911,0.9,0.889,0.867,0.848,0.873,0.866,0.876,0.884,0.867,0.862,0.842,0.807,0.814,0.845,0.861,0.863,0.848,0.854,0.829,0.817,0.806,0.778,0.754,0.765,0.728,0.664,0.623,0.608,0.56,0.521,0.503,0.492,0.47,0.468,0.468,0.468,0.469,0.469,0.473,0.483,0.493,0.495,0.478,0.47,0.449,0.438,0.42,0.423,0.395,0.398,0.4,0.386,0.386,0.383,0.385,0.403,0.414,0.431,0.429,0.413,0.402,0.407,0.417,0.42,0.427,0.428,0.434,0.454,0.499,0.534,0.53,0.508,0.508,0.489,0.475,0.454,0.414,0.392,0.379,0.379,0.378,0.382,0.391,0.386,0.4,0.374,0.379,0.373,0.38,0.393,0.407,0.436,0.467,0.487,0.497,0.517,0.533,0.554,0.573,0.576,0.588,0.59,0.601,0.61,0.6,0.577],"c":["405b633357603a59602d535c044e591a505b33555e","405b633357603a59602d535c044e591a505b33555e","385a6134575f39585f3f5960495c614a5d62505f63","385a6134575f39585f3f5960495c614a5d62505f63","014e5d31575f044f5c24515c475c62606667656969","014f5e18505d024f5c044f5c445c61576266666b6b","014f5e18505d024f5c044f5c445c61576266666b6b","014e5e014e5d014f5d034f5d10515c566265606869","014e5e014e5d014f5d034f5d10515c566265606869","014f5e024e5e014f5d034f5c0d4f5c515e63495c63","024f5e054e5d014e5e024f5d094f5c25535e596668","024f5e054e5d014e5e024f5d094f5c25535e596668","014e5e024e5d014e5d024f5c084f5c24535e6b6c6a","014e5e024e5d014e5d024f5c084f5c24535e6b6c6a","014e5e014e5d014e5c034e5c094f5c23535e5d6568","014e5e014d5d024e5c024e5c0a4f5d1f535e3e5b63","014e5e014d5d024e5c024e5c0a4f5d1f535e3e5b63","024e5d0a4e5d024e5d014e5c0d4f5c21535e405b64","024e5d0a4e5d024e5d014e5c0d4f5c21535e405b64","054e5d27535e024e5c014e5d0c4f5c34576259666a","0a4f5d0d4f5d014d5d014e5d0f505d3c5b63465d64","0a4f5d0d4f5d014d5d014e5d0f505d3c5b63465d64","20535f054f5d014d5d014e5c485e642654604e6167","20535f054f5d014d5d014e5c485e642654604e6167","1e535f0e505d004d5c19505c20545f465e6459666b","044d5e104d5d014c5c22525d2e58604d6167566469","044d5e104d5d014c5c22525d2e58604d6167566469","1d535e024b5b1d4f5b26555f3a596154646a526268","1d535e024b5b1d4f5b26555f3a596154646a526268","19525e024b5a28545e24525e13505d4a5e66516069","2452601b525d25545d1b515c3e5b62506268526268","2452601b525d25545d1b515c3e5b62506268526268","024f6010505c20535d27555f4e61674f62685c676c","024f6010505c20535d27555f4e61674f62685c676c","0150610e505c20525c2e575f5163675f696c556569","014f6210515f34585f3a5a605564695a676b5d696c","014f6210515f34585f3a5a605564695a676b5d696c","0150620b506023545e30565e586769606a6c5f6a6d","0150620b506023545e30565e586769606a6c5f6a6d","01506103506116515c2f565e2c5761616a6c636a6e","01506202506112505c395a624761675e696d646c6e","01506202506112505c395a624761675e696d646c6e","0150610350610f4f5c1d545e446066606a6d636c6e","0150610350610f4f5c1d545e446066606a6d636c6e","024f61035061124e5c0c4f5d496167506369616c6e","014e60024f5f2d565f024e5b4c6167536569656d6f","014e60024f5f2d565f024e5b4c6167536569656d6f","365a65034f5f23545f335a625062685a686c5f6b6d","365a65034f5f23545f335a625062685a686c5f6b6d","2d5761024f6019525f435e654e636a54666a5b686b","2b5963024f5f08505f2c57614861684f63685d696d","2b5963024f5f08505f2c57614861684f63685d696d","2b5b64014e5f024f5f15525d47616752656a59696b","2b5b64014e5f024f5f15525d47616752656a59696b","2a5b66014f5f015060355b6344606854666b5e6b6d","205a6504506001506006515f3a5d654f656a53666a","205a6504506001506006515f3a5d654f656a53666a","0f556210526002505e03515e3a5c6351666b5f6b6e","0f556210526002505e03515e3a5c6351666b5f6b6e","235a64325b640d51600f535f0e536059686c4e6469","3e61692d5c66024f5e365c643b5d6557686c55676b","3e61692d5c66024f5e365c643b5d6557686c55676b","4160680953600b505f1f5560355d6551656b57676b","4160680953600b505f1f5560355d6551656b57676b","47636b1155611c5261085360345b644c6469626d6f","356169185761305e660d5460315c64355b63676f70","356169185761305e660d5460315c64355b63676f70","45636b0e53600a55614a646b2f5b64405f66656d70","45636b0e53600a55614a646b2f5b64405f66656d70","40626a0d535f0e55604362694161684462685f6b6f","1c57641d586316576123586347636a52676c4d656c","1c57641d586316576123586347636a52676c4d656c","0c55621f5863145861025461456268596b6e616e70","0c55621f5863145861025461456268596b6e616e70","1e5963275c641558620653614562694863685b6b6f","1b55620953600c54610353613a5d6650676c52686d","1b55620953600c54610353613a5d6650676c52686d","4a636c1958630d55601857623d5f674e656b626e71","4a636c1958630d55601857623d5f674e656b626e71","2f5f671d5863205863095662305b654b656b616e70","265a6402515f2e5b650254621859644c656b596b6e","265a6402515f2e5b650254621859644c656b596b6e","0954610252601054610b54611b59644f676b576b6e","0954610252601054610b54611b59644f676b576b6e","225764025160045361355f681858644a656a5b6c70","08506102505f0855621f586319596449636a54696d","08506102505f0855621f586319596449636a54696d","0f50600b535f15586128596318586448656b51676c","0f50600b535f15586128596318586448656b51676c","2d58651354602c5d652f5f671658643d626b50686d","3a5e6b1e57621157621d5864195763325f684b656c","3a5e6b1e57621157621d5864195763325f684b656c","55686f1f58620253610254611357633d616943636a","55686f1f58620253610254611357633d616943636a","44626a1c58620153600355621d5a6447666d4f686c","2757660a5360035461015462396069516a6f576b6e","2757660a5360035461015462396069516a6f576b6e","41616b1154600854610454623d636a4d696f44656b","41616b1154600854610454623d636a4d696f44656b","52676e0453600353600c576242656b4b686d406169","4b666e04515f04536136616947666c5d707247646a","4b666e04515f04536136616947666c5d707247646a","4c656d1155621e5a642d5e6647666c546c704f676c","4c656d1155621e5a642d5e6647666c546c704f676c","40636b0955612b5d650556613e636a5b6e71416369","3c60680b56620453602e5f6747676d586e71436369","3c60680b56620453602e5f6747676d586e71436369","065262025261095561305e663260695c6f73406167","065262025261095561305e663260695c6f73406167","0250610253620654611759633f646b5e6f723b6167","0e52620454611259642b5d663c626a596d6f3b5f66","0e52620454611259642b5d663c626a596d6f3b5f66","1557620c5661055462325f663b636a50696e4b6569","1557620c5661055462325f663b636a50696e4b6569","0b54611959630153611859623862684e686d54696c","17576203536102536135606643666c4e686c3d5e66","17576203536102536135606643666c4e686c3d5e66","01526001536101546247676a4d696d51696d375c64","01526001536101546247676a4d696d51696d375c64","025160005260015460375e65506a6d43656a385c63","03515f02515f366267165963536c6f4f696b395d64","03515f02515f366267165963536c6f4f696b395d64","3d6167435f663f636743656a536b6e4d6669375c63","3d6167435f663f636743656a536b6e4d6669375c63","355f63396165315e6449676c546d6f4d666b365a62","1c59601357600155601058624d686c4f686b3d5d62","1c59601357600155601058624d686c4f686b3d5d62","22585f08555f0155600e5762235d664d666a3a5a60","22585f08555f0155600e5762235d664d666a3a5a60","15586101535f015560095661235b644262673f5b60","0a545e01535f0254600656601d5a633159603b595e","0a545e01535f0254600656601d5a633159603b595e","02515e01535f0154600856601f5a632b555d37575d","02515e01535f0154600856601f5a632b555d37575d","02525e01535f02546008566120596327535b3c5b60","01525e01535f0254600755601d596235585e4a6062","01525e01535f0254600755601d596235585e4a6062","01525d01535f01535f09555f1d59612a545b3f595f","01525d01535f01535f09555f1d59612a545b3f595f","02515e00525e01535f07555f19586131595e3e595e","02515e02515e01535e08555e1b586033595f445c5f","02515e02515e01535e08555e1b586033595f445c5f","01505d02515e01525e06545e1d5861415e6134545b","01505d02515e01525e06545e1d5861415e6134545b","01505d02515e02525e06545e335c63405d632f525b","01505d01505d02525e08545d3e606448626532545b","01505d01505d02525e08545d3e606448626532545b","01505c02505d02515e2c575e365d63385d6436545b","01505c02505d02515e2c575e365d63385d6436545b","04515c11545c24585e355c62375e63325b6239565e","07515c14545c1a555c2a595f2c5a60325b623a585e","07515c14545c1a555c2a595f2c5a60325b623a585e","07515a0a525b24565e28585e2c595f305a613a5b60","07515a0a525b24565e28585e2c595f305a613a5b60","1c555c08515910545a3a5d633b5d612f5a603b5b61","16535b064f5a1d555d385c6221565e2e5960405b61","16535b064f5a1d555d385c6221565e2e5960405b61","2d5a5f0b515921565c21565d18555c2c59603e5c61","2d5a5f0b515921565c21565d18555c2c59603e5c61","17545a22555b1f555c28585d15545c2a585e3c5c61","155359125259325a5e22555c15545c2b575e3b5a61","155359125259325a5e22555c15545c2b575e3b5a61","07515909515a19565c27565d17535c28565e3a5a62","07515909515a19565c27565d17535c28565e3a5a62","045059054f5813525b1b545c18545c2a565d385960","024f59014f5a0c515906525a19535c2d565e3b5960","024f59014f5a0c515906525a19535c2d565e3b5960","034f5903505905505a03505a1b525b2d555d39585f","034f5903505905505a03505a1b525b2d555d39585f","18535911515a09515a08505a1d525c29555c37565d","26555a13525a034f590550591d515b29545c35545b","26555a13525a034f590550591d515b29545c35545b","0b5158085059024f59044f5919515a2b545c38555b","0b5158085059024f59044f5919515a2b545c38555b","024f59024f58014e58064f5918515a2d545b39565b","014e59014e58024e580b4e5923535b445c5f4e5f61","014e59014e58024e580b4e5923535b445c5f4e5f61","014e58014d58024d57084f5829545a36555d4a5c5f","014e58014d58024d57084f5829545a36555d4a5c5f","034e56014e58004d572050582f545a3f585e4f6061","034e57014d57024c572352582c555a30535b3a585c","034e57014d57024c572352582c555a30535b3a585c","034e57014d57184e5729535838585c3e595d3d595c","034e57014d57184e5729535838585c3e595d3d595c","034d56044d55194e552251572d545938555a475a5d","185357104d54134e551d4e562451582a515933535b","185357104d54134e551d4e562451582a515933535b","184e56064c55184d541c4f571d4f572a515931535b","184e56064c55184d541c4f571d4f572a515931535b","024b55064b56154e561c4f56194f572a51592e5259","024b55134d55114d550f4c56174e562a51592d5259","024b55134d55114d550f4c56174e562a51592d5259","064b540e4d55044b55084c55194e56285058305159","064b540e4d55044b55084c55194e56285058305159","024b54024a55024b55084c551a4e552850572e5158","014a55014a54024a55054b55124e56264f572d5158","014a55014a54024a55054b55124e56264f572d5158","024953024a54024a54044b54154d56244f562c5157","024953024a54024a54044b54154d56244f562c5157","0b4d54054a52034954034a54114c552a50562e5057"]};
    const N_ = S.c.length, ROWS = 7, R = 1850, SPAN = 1.5, HM = 300, BASE = -40;   // silhueta da foto do pôr do sol, pico com o formato da foto aproximada
    const hAt = i => { const e = Math.min(i / 14, (N_ - i) / 14), t = Math.max(0, Math.min(1, e)), f = t * t * (3 - 2 * t); return BASE + (0.06 + (Math.max(0.06, S.h[i]) - 0.06) * f) * (HM - BASE); };   // pontas descem suaves dos dois lados
    { let bi = 0; for (let i = 0; i <= N_; i++) if (S.h[i] > S.h[bi]) bi = i; PEAK_A = -Math.PI / 2 - SPAN / 2 + SPAN * bi / N_; window.__peak = { a: PEAK_A, cx, cz, R }; }
    const vtx = (i, j) => { const a = -Math.PI / 2 - SPAN / 2 + SPAN * i / N_, rr = R - j * 45, t = j / ROWS; return [cx + Math.cos(a) * rr, hAt(i) * (1 - t) + BASE * t, cz + Math.sin(a) * rr]; };
    for (let i = 0; i < N_; i++) for (let j = 0; j < ROWS; j++) {
      const hz = 0.2 + 0.3 * Math.pow(j / (ROWS - 1), 2);   // névoa cresce perto da base
      const c = [0, 2, 4].map((o, q) => Math.round(parseInt(S.c[i].substr(j * 6 + o, 2), 16) * (1 - hz) + FOGC[q] * 255 * hz));
      farB.quad(vtx(i, j), vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1), [0, 0, 1], c, F_SKY);
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = cx + (r() - 0.5) * 2400, z = cz + (r() - 0.5) * 2400, y = 160 + r() * 80;
    const T = frame(x, y, z, r() * 0.5), wc = hex('#ffffff'), sc = hex('#e8eef5');
    const k = 2 + Math.floor(r() * 4);
    for (let j = 0; j < k; j++) { const u = (r() - 0.5) * 40, v = (r() - 0.5) * 20, s = 10 + r() * 16; box(farB, T, u - s, u + s, 0, 5 + r() * 6, v - s * 0.6, v + s * 0.6, wc, sc, F_SKY, true); }   // nuvens acompanham a cor do céu
  }
}

// collision bitmap
const MASK = new Uint8Array(MW * MH);
{
  const id = mx.getImageData(0, 0, MW, MH).data;
await LOADY(80, 'Subindo os muros e portões');   // tela de carregamento: atualiza e deixa a tela respirar
  for (let i = 0; i < MW * MH; i++) MASK[i] = id[i * 4 + 3] > 100 ? 1 : 0;
}
function gateBlocks(x, z) {
  for (const G of AEDB_GATES) for (const [ax, az, bx, bz] of G.segs) { const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t - x, qz = az + ez * t - z; if (qx * qx + qz * qz < 0.05) return true; }
  if (GATE9) for (const [ax, az, bx, bz] of GATE9.segs) { const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t - x, qz = az + ez * t - z; if (qx * qx + qz * qz < 0.03) return true; }
  { const G = GATE389G; if (G && G.blk) { const dx = x - G.T.o[0], dz = z - G.T.o[2], u = dx * G.T.ax[0] + dz * G.T.ax[2], v = dx * G.T.az[0] + dz * G.T.az[2]; if (Math.abs(v - G.MV) < 0.12 && u > G.u0 - 0.05 && u < G.u1 + 0.05) return true; } }
  { const G = GATE489; if (G && G.open < 0.4) { const dx = x - G.T.o[0], dz = z - G.T.o[2], u = dx * G.T.ax[0] + dz * G.T.ax[2], v = dx * G.T.az[0] + dz * G.T.az[2]; if (Math.abs(v) < 0.12 && u > -0.05 && u < G.L + 0.05) return true; } }
  const G = GATE116; if (!G) return false;
  const dx = x - G.T.o[0], dz = z - G.T.o[2], u = dx * G.T.ax[0] + dz * G.T.ax[2], v = dx * G.T.az[0] + dz * G.T.az[2];
  const s = G.open * (G.gB - G.gA - 0.15);
  return Math.abs(v - G.BV) < 0.16 && u > G.gA - s - 0.05 && u < G.gB - s + 0.05;
}
function blocked(x, z) {
  if (inSerrinha(x, z)) { const u = x - SITIO_C[0], v = z - SITIO_C[1]; for (const r of SITIO_COL) if (u > r[0] && u < r[1] && v > r[2] && v < r[3]) return true; for (const c of SITIO_CIRC) if ((u - c[0]) ** 2 + (v - c[1]) ** 2 < c[2] * c[2]) return true; return false; }
  if (x < EX0 + 2 || x > EX1 - 2 || z < EZ0 + 2 || z > EZ1 - 2) return true;
  if (gateBlocks(x, z)) return true;
  return MASK[Math.floor((z - EZ0) * MR) * MW + Math.floor((x - EX0) * MR)] === 1;
}
function freeAt(x, z, rad) {
  if (blocked(x, z)) return false;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (blocked(x + Math.cos(a) * rad, z + Math.sin(a) * rad)) return false; }
  return true;
}

