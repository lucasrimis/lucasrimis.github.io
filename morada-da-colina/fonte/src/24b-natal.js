// ================= Natal brasileiro (só nos dias 24 e 25 de dezembro, todo ano) =================
// Natal de verão: nada de neve. Árvore e ceia no Parque Colina, Papai Noel de bermuda e chinelo com água de coco, presépio e Folia de Reis
// na igreja, pisca-pisca nos muros e nos postes, guirlanda nos portões, gorro no Portela e no Caudinho, sino e fogos à meia-noite do jogo.
// Liga e desliga sozinho pelo relógio do servidor, no horário de Brasília. Para ver fora da data: ?natal=1 (e ?natal=0 desliga).
const NATAL_URL = (/[?&]natal=([01])/.exec(location.search) || [])[1];
function natalOn() {
  if (window.__natal !== undefined) return !!window.__natal;   // testes
  if (NATAL_URL) return NATAL_URL === '1';
  const d = new Date(nowMs() - 3 * 3600e3); return d.getUTCMonth() === 11 && (d.getUTCDate() === 24 || d.getUTCDate() === 25);
}
GLYPH.Z = ['111', '001', '010', '100', '111'];
const NT_CORES = ['#ff4b3a', '#4be06a', '#4aa3ff', '#ffd23f', '#ff6ad5'].map(hex), NT_QUENTE = [hex('#ffe2a0')], NT_OURO = hex('#ffd45a'), NT_VERM = hex('#c9302c'), NT_VERDE = hex('#2f7d3a'), NT_BRANCO = hex('#f6f3ea');
// malhas do Natal: por tipo e por pedaço de 50 m. 'solido' faz sombra; 'enfeite' é miúdo (só perto); 'luz0..2' piscam à noite; 'brilho' fica sempre aceso
const NT_R = { solido: 260, enfeite: 90, luz0: 170, luz1: 170, luz2: 170, brilho: 320 };
function natalB(tipo, x, z) {
  const i = Math.floor(x / 50), j = Math.floor(z / 50), k = tipo + '|' + i + '|' + j; let c = NATAL.pedacos.get(k);
  if (!c) NATAL.pedacos.set(k, c = { tipo, B: new Builder(512), cx: (i + 0.5) * 50, cz: (j + 0.5) * 50 }); return c.B;
}
function natalLamp(p, cor, k, s) {   // uma lampadinha: apagada (vidro colorido escuro) e, por cima, a acesa
  const T = frame(p[0], p[1], p[2], 0), c = shade(cor, 0.62), g = s * 1.35;
  box(natalB('enfeite', p[0], p[2]), T, -s, s, -s, s, -s, s, c, c); box(natalB('luz' + k % 3, p[0], p[2]), T, -g, g, -g, g, -g, g, cor, cor, F_GLOW, true);
}
function natalFio(a, b, barriga, passo, cores, s) {   // fio com lampadinhas entre dois pontos, com barriga
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / passo)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - barriga * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let k = 0; k < 4; k++) { const p = at(k / 4), q = at((k + 1) / 4); beam(natalB('enfeite', p[0], p[2]), p, q, 0.018, hex('#1f3b26')); }
  for (let k = 0; k < n; k++) { const p = at((k + 0.5) / n); natalLamp([p[0], p[1] - 0.05, p[2]], cores[k % cores.length], k, s || 0.035); }
}
function natalEstrela(tipo, T, u, y, v, R, cor) {   // estrela de cinco pontas cheia, dos dois lados
  const pt = k => { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.42 : R; return P(T, u + Math.cos(a) * r, y + Math.sin(a) * r, v); }, B = natalB(tipo, T.o[0], T.o[2]);
  for (const sg of [-1, 1]) { const c = P(T, u, y, v + sg * R * 0.22); for (let k = 0; k < 10; k++) B.tri(c, pt(k), pt(k + 1), N(T, 0, 0, sg), k % 2 ? cor : shade(cor, 0.86), F_GLOW); }
}
function natalLinha(T, pts, v, passo, cores) {   // desenho de luz (postes): contorno com lampadinhas
  let n = 0; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], pa = P(T, a[0], a[1], v), pb = P(T, b[0], b[1], v), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / passo));
    beam(natalB('enfeite', T.o[0], T.o[2]), pa, pb, 0.03, hex('#c9ccc6'));
    for (let k = 0; k < m; k++) { const t = k / m; natalLamp([pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t], cores[(i + k) % cores.length], n++, 0.045); } }
}
// ---- gente do Natal ----
const NT_I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function natalGorro() {   // gorro vermelho caído para o lado, com barra e pompom brancos (cabe por cima do boné do Portela)
  return vxPart('ntGorro', b => { b(-5, 5, 8, 9, -5, 5, NT_BRANCO); b(-4, 4, 10, 10, -4, 4, NT_VERM); b(-3, 4, 11, 11, -3, 3, NT_VERM); b(0, 5, 12, 12, -2, 1, shade(NT_VERM, 0.88)); b(5, 6, 10, 11, -1, 1, NT_VERM); b(5, 7, 8, 10, 0, 2, NT_BRANCO); });
}
function natalNoel(B, n, t) {
  const SK = hex('#d99a72'), Pt = Object.assign({}, npcParts('ntNoel', { skin: SK, shirt: NT_VERM, sleeve: NT_VERM, pants: hex('#b32622'), belt: NT_BRANCO, shorts: true, shoe: hex('#2f7fd6'), slipper: true }), {
    torso: vxPart('ntNoelT', (b, put) => {   // camisa florida aberta, regata branca e a barriga
      b(-3, 3, 0, 6, -1, 1, (x, y, z) => z === 1 && Math.abs(x) < 2 ? NT_BRANCO : (x * 5 + y * 3 + z * 7 + 70) % 6 === 0 ? hex('#ffe9a8') : (x * 3 + y * 5 + z + 70) % 11 === 0 ? hex('#4fae5a') : NT_VERM);
      b(-2, 2, 0, 3, 2, 2, NT_BRANCO); b(-1, 1, 0, 2, 3, 3, NT_BRANCO); b(-1, 1, 7, 7, -1, 1, SK); put(0, 6, 1, SK); }) });
  const head = vxPart('ntNoelH', (b, put) => { const W_ = hex('#f4f2ee'), W2 = hex('#dcd9d2'), D = hex('#15181d');
    b(-3, 3, 0, 7, -3, 3, SK); b(-4, -4, 2, 6, -3, 0, W2); b(4, 4, 2, 6, -3, 0, W2); b(-3, 3, 2, 7, -4, -4, W2);
    b(-3, 3, -2, 1, 3, 4, W_); b(-2, 2, -3, -3, 3, 4, W_); b(-3, -3, 2, 2, 3, 3, W_); b(3, 3, 2, 2, 3, 3, W_); b(-2, 2, 2, 2, 4, 4, W2);   // barba e bigode
    b(-3, -1, 4, 5, 4, 4, D); b(1, 3, 4, 5, 4, 4, D); put(0, 5, 4, D); b(-4, -4, 5, 5, 1, 3, D); b(4, 4, 5, 5, 1, 3, D); put(-2, 5, 4, hex('#5a7f9c')); put(2, 5, 4, hex('#5a7f9c')); put(0, 3, 4, hex('#e08a68')); });   // óculos escuros
  NATAL.cabecas.add(head);
  const coco = vxPart('ntCoco', (b, put) => { b(-2, 2, 0, 3, -2, 2, hex('#4d9440')); b(-1, 1, 4, 4, -1, 1, hex('#efe8d2')); b(1, 1, 5, 7, 0, 0, hex('#ff6a5a')); put(2, 7, 0, hex('#ff6a5a')); });
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC * 1.04), oi = n.show ? Math.sin(t * 7) * 0.3 : 0, br = Math.sin(t * 1.5) * 0.08;
  npcPose(B, T, Pt, head, { y: 12 + br, hy: -(n.look || 0), legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]],
    arms: [[0.5, 1.2, 0.05], n.show ? [2.5, 0.5, 0.35 + oi, 0] : [-0.15, 1.9, 0.7, 1.2]], extra: [[coco, tor => vX(tor, [-4.5, 2, 8], NT_I)]] });
}
const NT_FOLIA = [hex('#2f63b8'), hex('#c9302c'), hex('#e2a92c')];
function natalFoliao(B, n, t) {   // Folia de Reis: bandeira, sanfona, caixa e os palhaços mascarados
  const pal = n.tipo === 'palhaco', sk = [hex('#8a5a3c'), hex('#c98d62'), hex('#6b4329'), hex('#b57a50'), hex('#8a5a3c')][n.i], faixa = NT_FOLIA[n.i % 3], bat = t * 4.6 + n.i * 0.4;
  let Pt, head;
  if (pal) { const cs = NT_CORES.map(c => shade(c, 0.85)), f = (x, y, z) => cs[(x * 2 + y + z * 3 + n.i + 60) % 5];   // roupa de retalhos coloridos
    Pt = Object.assign({}, npcParts('ntPal' + n.i, { skin: hex('#e9e2d0'), shirt: cs[0], sleeve: cs[(n.i + 1) % 5], pants: cs[(n.i + 2) % 5], belt: NT_OURO, shoe: hex('#33271f') }), {
      torso: vxPart('ntPalT' + n.i, b => { b(-4, 4, 0, 6, -2, 2, f); b(-1, 1, 7, 7, -1, 1, cs[3]); }), thigh: vxPart('ntPalC' + n.i, b => b(-1, 1, -6, -1, -1, 2, f)) });
    head = vxPart('ntPalH' + n.i, (b, put) => { const M = n.i % 2 ? hex('#f0e6cc') : hex('#d8b48a'), D = hex('#1c1410'), R = hex('#c9302c');   // máscara, barba de palha e chapéu de bico com fitas
      b(-3, 3, 0, 7, -3, 3, M); for (const s of [-1, 1]) { b(s * 2, s * 2, 4, 5, 4, 4, D); b(s * 2, s * 2, 6, 6, 4, 4, R); put(s * 3, 3, 4, R); } b(0, 0, 3, 4, 4, 6, R); b(-2, 2, 1, 1, 4, 4, D); b(-1, 1, 1, 1, 5, 5, NT_BRANCO); b(-3, 3, -3, 0, 3, 4, hex('#caa45a'));
      b(-4, 4, 8, 9, -4, 4, cs[1]); b(-3, 3, 10, 11, -3, 3, cs[3]); b(-2, 2, 12, 13, -2, 2, cs[0]); b(-1, 1, 14, 15, -1, 1, cs[2]); b(0, 0, 16, 17, 0, 0, NT_OURO); for (let k = -4; k <= 4; k += 2) b(k, k, 1, 7, -5, -5, cs[(k + 5) % 5]); });
  } else {
    Pt = npcParts('ntFol' + n.i, { skin: sk, shirt: NT_BRANCO, sleeve: NT_BRANCO, pants: hex('#ece8dc'), belt: faixa, buckle: NT_OURO, shoe: hex('#33271f') });
    head = vxPart('ntFolH' + n.i, (b, put) => { const S2 = shade(sk, 0.85), D = hex('#1c1410');
      b(-3, 3, 0, 7, -3, 3, sk); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2); b(-3, 3, 3, 6, -4, -4, D); put(-2, 4, 3, D); put(2, 4, 3, D); b(-1, 1, 3, 3, 4, 4, sk); b(-1, 1, 1, 1, 3, 3, hex('#7a3a2e'));
      b(-4, 4, 7, 9, -4, 4, faixa); b(-4, 4, 7, 7, 5, 6, D); b(-4, 4, 8, 8, 5, 5, NT_OURO); put(0, 9, 5, NT_BRANCO); });   // quepe enfeitado
  }
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), q = Math.sin(bat), pul = pal ? Math.abs(q) * 1.3 : Math.abs(q) * 0.25, pose = { y: 12 + pul, twist: pal ? Math.sin(bat * 0.5) * 0.5 : q * 0.06, hy: -(n.look || 0) * 0.5, legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]], arms: [[0.1, 0.4, 0.06], [0.1, 0.4, 0.06]], extra: [] };
  if (pal) { pose.legs = [[Math.max(0, q) * 0.7, Math.max(0, q) * 1.1, 0], [Math.max(0, -q) * 0.7, Math.max(0, -q) * 1.1, 0]]; pose.arms = [[1.1 + q * 0.4, 0.7, 0.5], [1.1 - q * 0.4, 0.7, 0.5]]; }
  else if (n.tipo === 'bandeira') { pose.arms = [[1.0, 0.5, 0, 0.35], [1.35, 0.4, 0, 0.35]];
    pose.extra.push([vxPart('ntBand', (b, put) => { b(0, 0, -12, 15, 0, 0, hex('#8a5a2c')); b(-6, 6, 14, 14, 0, 0, NT_OURO); b(-6, 6, 3, 13, 1, 1, (x, y) => x === -6 || x === 6 || y === 3 || y === 13 ? NT_OURO : hex('#b3262e'));
      b(0, 0, 6, 11, 2, 2, NT_BRANCO); b(-2, 2, 9, 9, 2, 2, NT_BRANCO); put(-1, 7, 2, NT_BRANCO); put(1, 7, 2, NT_BRANCO); [-6, -4, -2, 0, 2, 4, 6].forEach((x, k) => b(x, x, -3 - k % 2 * 2, 2, 1, 1, NT_CORES[k % 5])); }), tor => vX(tor, [0, 1, 8], vRy(Math.sin(t * 1.3) * 0.08))]); }
  else if (n.tipo === 'sanfona') { const ab = 2 + (0.5 + 0.5 * Math.sin(t * 2.3)) * 2.2; pose.arms = [[0.55, 1.35, 0.1, 0.1], [0.55, 1.35, 0.1 + ab * 0.05, 0]];
    const cx = vxPart('ntSanf', (b, put) => { b(-1, 1, 0, 6, -1, 2, hex('#b3202a')); b(-1, 1, 0, 6, 3, 3, (x, y) => (x + y + 9) % 2 ? NT_BRANCO : hex('#1d1d22')); });
    for (const s of [-1, 1]) pose.extra.push([cx, tor => vX(tor, [s * ab, 0, 4], NT_I)]);
    pose.extra.push([vxPart('ntFole', b => b(-1, 1, 1, 5, -1, 2, x => x ? hex('#2a2a30') : hex('#d8d4ca'))), tor => vX(tor, [0, 0, 4], [ab * 0.9, 0, 0, 0, 1, 0, 0, 0, 1])]); }
  else { pose.arms = [[0.7 + Math.max(0, q) * 0.5, 1.0, 0, 0.3], [0.7 + Math.max(0, -q) * 0.5, 1.0, 0, 0.3]];
    pose.extra.push([vxPart('ntCaixa', b => { b(-3, 3, -3, 1, -3, 3, (x, y) => (x + y + 12) % 3 ? hex('#2f63b8') : NT_BRANCO); b(-2, 2, 2, 2, -2, 2, hex('#efe6cf')); b(-3, 3, 1, 1, -3, 3, NT_OURO); }), tor => vX(tor, [0, 0, 6], NT_I)]); }
  npcPose(B, T, Pt, head, pose);
}
// ---- montagem (uma vez, só se for Natal) ----
function natalMonta() {
  NATAL.feito = true; const F = window.__pqF, lm = (W.landmarks || []).find(l => l.type === 'parque'), t0 = performance.now();
  if (F && lm) {
    const em = (u, v, a, h) => { const p = F.WP(u, v); return frame(p[0], groundAt(p[0], p[2]) + 0.07 + (h || 0), p[2], lm.ang + (a || 0)); }, pos = (u, v) => { const p = F.WP(u, v); return { x: p[0], z: p[2], y: groundAt(p[0], p[2]) + 0.07 }; };
    const S = (u, v) => { const p = F.WP(u, v); return natalB('solido', p[0], p[2]); }, col = (u, v, r) => { const p = F.WP(u, v); NATAL.col.push([p[0], p[2], r]); }, luz = (u, v, h, w) => { const p = pos(u, v); NATAL.luz.push({ w, x: p.x, z: p.z, q: [p.x, p.y + h, p.z] }); };
    const gente = o => NATAL.gente.push(Object.assign({ name: '', style: '', look: 0, r: 5, k: -1 }, pos(o.u, o.v), o, { base: lm.ang + (o.a || 0) }));
    // ---- árvore grande do Parque Colina, na frente da entrada ----
    { const TU = 41, TV = 11.5, T = em(TU, TV), B = S(TU, TV), H0 = 0.7, H = 8.4, seg = 14, rr = y => 2.05 * (1 - (y - H0) / (H - H0) * 0.97);
      box(B, T, -0.75, 0.75, 0, 0.6, -0.75, 0.75, NT_VERM, shade(NT_VERM, 0.85)); box(B, T, -0.8, 0.8, 0.45, 0.6, -0.8, 0.8, NT_OURO, NT_OURO); box(B, T, -0.18, 0.18, 0.6, 1.4, -0.18, 0.18, hex('#6b4a2c'), hex('#6b4a2c'));
      const NC = 9; for (let j = 0; j < NC; j++) { const y0 = H0 + (H - H0) * j / NC, y1 = Math.min(H, y0 + (H - H0) / NC * 1.5), r0 = rr(y0) * 1.04, r1 = rr(y1) * 0.72;
        for (let k = 0; k < seg; k++) { const a0 = (k + j % 2 * 0.5) / seg * Math.PI * 2, a1 = a0 + Math.PI * 2 / seg, am = (a0 + a1) / 2, b0 = k % 2 ? 0 : 0.16, b1 = 0.16 - b0, p = (a, r, y) => P(T, Math.cos(a) * r, y, Math.sin(a) * r), c = shade(k % 2 ? hex('#2f7a38') : hex('#276a31'), 0.92 + j * 0.02);
          B.quad(p(a0, r0, y0 - b0), p(a1, r0, y0 - b1), p(a1, r1, y1), p(a0, r1, y1), N(T, Math.cos(am) * 0.9, 0.43, Math.sin(am) * 0.9), c, F_TEX); B.tri(P(T, 0, y0 + 0.25, 0), p(a0, r0, y0 - b0), p(a1, r0, y0 - b1), [0, -1, 0], shade(c, 0.6), F_PLAIN);
          if ((k + j) % 2 === 0 && j < NC - 1) { const q = yawChild(T, Math.cos(am) * r0, y0 + 0.02, Math.sin(am) * r0, am), bc = [NT_VERM, NT_OURO, hex('#3f74d8')][(k / 2 + j | 0) % 3]; box(B, q, -0.1, 0.1, -0.2, 0, -0.1, 0.1, bc, shade(bc, 0.85)); } } }   // bolas
      const n = LITE ? 110 : 190; for (let k = 0; k < n; k++) { const f = k / n, y = H0 + (H - H0) * f * 0.97, a = Math.pow(f, 0.8) * Math.PI * 2 * 11, r = rr(y) * 0.98 + 0.05; natalLamp(P(T, Math.cos(a) * r, y + 0.1, Math.sin(a) * r), NT_CORES[k % 5], k, 0.055); }   // pisca-pisca em espiral
      natalEstrela('brilho', T, 0, H + 0.45, 0, 0.62, NT_OURO);
      [[1.6, 1.5, 0.5, 0], [-1.7, 1.2, 0.42, 1], [0.3, -2.1, 0.55, 2], [2.1, -0.5, 0.36, 3], [-2.0, -0.7, 0.45, 0], [-0.4, 2.2, 0.4, 2]].forEach(([u, v, s, c], i) => { const q = yawChild(T, u, 0, v, i * 0.9), cc = [NT_VERM, hex('#2f63b8'), NT_VERDE, hex('#8a4fb0')][c], f = NT_OURO;   // presentes
        box(B, q, -s / 2, s / 2, 0, s * 0.8, -s / 2, s / 2, cc, shade(cc, 0.85)); box(B, q, -0.045, 0.045, 0, s * 0.8 + 0.015, -s / 2 - 0.012, s / 2 + 0.012, f, f); box(B, q, -s / 2 - 0.012, s / 2 + 0.012, 0, s * 0.8 + 0.015, -0.045, 0.045, f, f); box(B, q, -0.12, 0.12, s * 0.8, s * 0.8 + 0.09, -0.05, 0.05, f, f); });
      col(TU, TV, 1.9); luz(TU, TV - 1, 3.4, 0.4); }
    // ---- Papai Noel no calor: guarda-sol, cadeira de praia, isopor e ventilador ----
    { const T = em(43.4, 16.4), B = S(43.4, 16.4), AL = hex('#c9ced3');
      box(B, T, -1.03, -0.97, 0, 2.5, 0.37, 0.43, AL, AL); for (let k = 0; k < 8; k++) { const p = a => P(T, -1 + Math.cos(a) * 1.35, 2.15, 0.4 + Math.sin(a) * 1.35), a0 = k / 8 * Math.PI * 2, a1 = (k + 1) / 8 * Math.PI * 2, tp = P(T, -1, 2.6, 0.4); B.tri(tp, p(a0), p(a1), faceN(tp, p(a0), p(a1), true), k % 2 ? NT_BRANCO : NT_VERM, F_PLAIN); }
      { const q = yawChild(T, -1.1, 0, 0.75, 0.2), L1 = hex('#2f8f5a'), L2 = hex('#f2d13a');   // cadeira de praia
        for (let k = 0; k < 5; k++) { box(B, q, -0.28, 0.28, 0.3, 0.33, -0.25 + k * 0.1, -0.15 + k * 0.1, k % 2 ? L1 : L2, k % 2 ? L1 : L2); box(B, q, -0.28, 0.28, 0.36 + k * 0.12, 0.48 + k * 0.12, 0.27 + k * 0.05, 0.3 + k * 0.05, k % 2 ? L1 : L2, k % 2 ? L1 : L2); }
        for (const u of [-0.3, 0.3]) { box(B, q, u - 0.02, u + 0.02, 0, 0.5, -0.24, -0.2, AL, AL); box(B, q, u - 0.02, u + 0.02, 0, 0.5, 0.24, 0.28, AL, AL); box(B, q, u - 0.03, u + 0.03, 0.5, 0.53, -0.28, 0.3, AL, AL); } }
      { const q = yawChild(T, -1.65, 0, -0.35, -0.2); box(B, q, -0.3, 0.3, 0, 0.36, -0.2, 0.2, hex('#f1f3f2'), hex('#dfe4e4')); box(B, q, -0.32, 0.32, 0.36, 0.43, -0.22, 0.22, hex('#fbfcfb'), hex('#d5dcdc')); }   // isopor
      { const q = yawChild(T, 0.55, 0, 0.75, 0), D = hex('#3a3f46'); box(B, q, -0.16, 0.16, 0, 0.04, -0.16, 0.16, D, D); box(B, q, -0.02, 0.02, 0.04, 1.1, -0.02, 0.02, AL, AL); for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2; beam(B, P(q, Math.cos(a0) * 0.27, 1.3 + Math.sin(a0) * 0.27, 0), P(q, Math.cos(a1) * 0.27, 1.3 + Math.sin(a1) * 0.27, 0), 0.025, AL); } box(B, q, -0.05, 0.05, 1.25, 1.35, -0.05, 0.12, D, D); NATAL.vent = q; }   // ventilador
      { const q = yawChild(T, 0.9, 0, -0.15, 0.5); box(B, q, -0.3, 0.3, 0, 0.62, -0.26, 0.26, hex('#a83228'), hex('#93291f')); box(B, q, -0.2, 0.2, 0.62, 0.76, -0.17, 0.17, hex('#a83228'), hex('#93291f')); box(B, q, -0.22, 0.22, 0.6, 0.65, -0.19, 0.19, NT_OURO, NT_OURO); }   // saco de presentes
      col(42.35, 16.9, 0.4); col(41.8, 16.1, 0.3); col(44.2, 16.5, 0.3);
      gente({ u: 43.4, v: 15.9, a: -Math.PI / 2, name: 'Papai Noel', draw: natalNoel, says: ['Ho, ho, ho! Feliz Natal! Ô calor, hein?', 'Lá no Polo Norte eu uso casaco. Aqui em Resende é bermuda, chinelo e água de coco!', 'As renas ficaram na sombra. Trinta e tantos graus não é pra elas, não.', 'Já passou na mesa da ceia? Guardei um pedaço de panetone pra você. O de chocolate acabou.', 'Aqui quase ninguém tem chaminé, então eu entro é pelo portão mesmo. O Portela já me conhece!', 'Meia-noite tem fogos! Dos que não fazem barulho, pra não assustar os cachorros.'] }); }
    // ---- mesa da ceia embaixo do varal de luzes ----
    { const T = em(42, 21.2), B = S(42, 21.2), Y = 0.78, b = (u0, u1, y0, y1, v0, v1, c, c2) => box(B, T, u0, u1, Y + y0, Y + y1, v0, v1, c, c2 || shade(c, 0.85)), WD = hex('#8a5f38');
      box(B, T, -2, 2, Y - 0.05, Y, -0.45, 0.45, NT_BRANCO, NT_BRANCO); for (const v of [-0.46, 0.45]) box(B, T, -2, 2, Y - 0.28, Y - 0.05, v, v + 0.01, NT_BRANCO, NT_BRANCO); box(B, T, -2.01, 2.01, Y, Y + 0.006, -0.12, 0.12, NT_VERM, NT_VERM); for (const u of [-1.8, 1.8]) for (const v of [-0.36, 0.36]) box(B, T, u - 0.04, u + 0.04, 0, Y - 0.05, v - 0.04, v + 0.04, WD, WD);
      b(-0.42, 0.42, 0, 0.03, -0.24, 0.24, hex('#d9dde0')); b(-0.26, 0.24, 0.03, 0.24, -0.16, 0.16, hex('#b5692c')); b(-0.18, 0.16, 0.24, 0.3, -0.1, 0.1, hex('#c57a36')); for (const v of [-0.19, 0.14]) { b(0.2, 0.38, 0.08, 0.16, v, v + 0.06, hex('#a65c25')); b(0.38, 0.43, 0.1, 0.14, v + 0.01, v + 0.05, NT_BRANCO); } for (const [u, v] of [[-0.36, -0.15], [-0.36, 0.12], [0.33, 0]]) b(u - 0.05, u + 0.05, 0.03, 0.09, v - 0.05, v + 0.05, hex('#f0b93a'));   // peru assado com fios de ovos
      b(-1.12, -0.76, 0, 0.12, -0.36, -0.02, hex('#e6e2d8')); b(-1.08, -0.8, 0.12, 0.17, -0.32, -0.06, hex('#fbf8ee')); for (let k = 0; k < 7; k++) { const u = -1.06 + (k * 37 % 24) / 100, v = -0.3 + (k * 53 % 22) / 100; b(u, u + 0.03, 0.17, 0.185, v, v + 0.03, hex('#4a2620')); }   // arroz com passas (sim, com passas)
      b(-1.1, -0.78, 0, 0.1, 0.06, 0.36, hex('#7a4a2c')); b(-1.06, -0.82, 0.1, 0.16, 0.1, 0.32, hex('#e3b04a')); b(-1.0, -0.96, 0.16, 0.18, 0.16, 0.2, NT_VERDE);   // farofa
      b(0.72, 1.08, 0, 0.03, -0.34, -0.04, hex('#d9dde0')); for (let k = 0; k < 6; k++) b(0.75 + k % 3 * 0.11, 0.84 + k % 3 * 0.11, 0.03 + (k > 2 ? 0.05 : 0), 0.08 + (k > 2 ? 0.05 : 0), -0.3 + (k > 2 ? 0.05 : 0), -0.09, k % 2 ? hex('#c98a45') : hex('#b8742f'));   // rabanada
      b(0.74, 0.96, 0, 0.16, 0.1, 0.32, hex('#8a4a24')); b(0.71, 0.99, 0.16, 0.27, 0.07, 0.35, hex('#a8622e')); b(0.77, 0.93, 0.27, 0.32, 0.13, 0.29, hex('#8f4f24')); for (const [u, v, c] of [[0.75, 0.2, NT_VERM], [0.87, 0.1, NT_VERDE], [0.9, 0.28, NT_OURO]]) b(u, u + 0.03, 0.27, 0.285, v, v + 0.03, c);   // panetone
      b(1.3, 1.62, 0, 0.13, -0.32, -0.04, hex('#cfe0e4')); b(1.33, 1.59, 0.13, 0.17, -0.29, -0.07, hex('#5a3320'));   // pavê
      b(1.28, 1.7, 0, 0.04, 0.08, 0.36, hex('#2f7d3a')); b(1.3, 1.68, 0.04, 0.16, 0.1, 0.34, hex('#e0483f')); for (let k = 0; k < 6; k++) b(1.34 + k % 3 * 0.12, 1.36 + k % 3 * 0.12, 0.16, 0.165, 0.15 + (k > 2 ? 0.1 : 0), 0.18 + (k > 2 ? 0.1 : 0), hex('#1d1a18'));   // melancia
      b(-1.68, -1.42, 0, 0.05, -0.3, -0.04, hex('#d9dde0')); for (let k = 0; k < 9; k++) b(-1.66 + k % 3 * 0.075, -1.6 + k % 3 * 0.075, 0.05 + (k / 3 | 0) * 0.04, 0.11 + (k / 3 | 0) * 0.04, -0.26 + (k / 3 | 0) * 0.05, -0.2 + (k / 3 | 0) * 0.05, hex('#5b2a6b'));   // uvas
      for (const [u, v, c] of [[-1.62, 0.18, hex('#2f6b38')], [-1.48, 0.28, hex('#b5651d')], [0.55, 0.3, hex('#2f6b38')]]) { b(u - 0.045, u + 0.045, 0, 0.24, v - 0.045, v + 0.045, c); b(u - 0.02, u + 0.02, 0.24, 0.34, v - 0.02, v + 0.02, c); b(u - 0.048, u + 0.048, 0.08, 0.16, v - 0.048, v + 0.048, NT_BRANCO); }   // sidra e guaraná
      for (const u of [-1.25, 0, 1.25]) for (const sg of [-1, 1]) { const q = yawChild(T, u, 0, sg * 0.85, sg > 0 ? 0 : Math.PI), c = hex('#f3f4f2'), c2 = hex('#dcdfdc');   // cadeiras de plástico brancas
        box(B, q, -0.22, 0.22, 0.42, 0.46, -0.2, 0.22, c, c2); for (const [a, d] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]]) box(B, q, a - 0.025, a + 0.025, 0, 0.42, d - 0.025, d + 0.025, c, c2); for (let k = -2; k <= 2; k++) box(B, q, k * 0.095 - 0.03, k * 0.095 + 0.03, 0.46, 0.82, 0.2, 0.23, c, c2); box(B, q, -0.23, 0.23, 0.8, 0.88, 0.19, 0.24, c, c2); }
      const qs = [[-3, -1.75], [3, -1.75], [3, 1.75], [-3, 1.75]].map(([u, v]) => { box(B, T, u - 0.05, u + 0.05, 0, 3, v - 0.05, v + 0.05, WD, shade(WD, 0.85)); return P(T, u, 2.95, v); });
      for (let k = 0; k < 4; k++) natalFio(qs[k], qs[(k + 1) % 4], 0.3, 0.32, NT_QUENTE, 0.034); natalFio(qs[0], qs[2], 0.35, 0.32, NT_QUENTE, 0.034); natalFio(qs[1], qs[3], 0.35, 0.32, NT_QUENTE, 0.034);
      for (const u of [-1.5, -0.5, 0.5, 1.5]) col(42 + u, 21.2, 0.75); luz(42, 21.2, 2.7, 0.45);
      gente({ u: 42, v: 21.2, r: 3.6, style: 'note', says: ['Ceia de Natal do bairro: cada um trouxe um prato!', 'E esse doce aí, é pavê ou pacumê?', 'Arroz COM passas. Metade do bairro ama, a outra metade cata uma por uma.', 'Rabanada quentinha, com açúcar e canela.', 'Ninguém encosta no peru antes da meia-noite!'] }); }
    // ---- faixa FELIZ NATAL em cima da entrada do parque e luzes nas árvores do parque ----
    { const [a, b_] = PARK_FILL.poly, vS = a[1] + (b_[1] - a[1]) * (47.5 - a[0]) / (b_[0] - a[0]), T = em(47.5, vS), B = S(47.5, vS);
      box(B, T, -2.35, 2.35, 4.7, 5.5, -0.05, 0.05, NT_VERM, NT_VERM); for (const u of [-2.1, 2.1]) box(B, T, u - 0.04, u + 0.04, 4.2, 4.75, -0.04, 0.04, hex('#2f63a8'), hex('#2f63a8'));
      for (const an of [0, Math.PI]) pixelText(B, em(47.5, vS, an), 'FELIZ NATAL', -2.15, 5.35, 0.06, 0.1, hex('#fff6d8'));
      natalLinha(T, [[-2.35, 4.7], [2.35, 4.7], [2.35, 5.5], [-2.35, 5.5], [-2.35, 4.7]], 0, 0.25, NT_CORES); }
    for (const [u, v, s] of [[32.5, 24.6, 1.55], [8.4, 8.3, 1.6], [29.5, 8.0, 1.45], [9.0, 25.0, 1.3]]) { const T = em(u, v), r = 0.3 * s + 0.06; for (let k = 0; k < 46; k++) { const a = k * 0.62; natalLamp(P(T, Math.cos(a) * r, 0.3 + k / 46 * 1.35 * s, Math.sin(a) * r), NT_QUENTE[0], k, 0.035); } }   // troncos enrolados
    // ---- presépio de barro no gramado da igreja (virado para a rua), com a estrela em cima ----
    { const PU = 54.5, PV = 53.3, T = em(PU, PV), B = S(PU, PV), WD = hex('#7d5230'), WD2 = hex('#694325'), PA = hex('#d9b765'), PA2 = hex('#c4a050'), b = (u0, u1, y0, y1, v0, v1, c, c2) => box(B, T, u0, u1, y0, y1, v0, v1, c, c2 || shade(c, 0.86));
      b(-2.1, 2.1, -0.2, 0.3, -1.1, 1.3, hex('#8f7a55')); b(-2.05, 2.05, 0.3, 0.33, -1.05, 1.25, PA, PA2);
      for (const u of [-1.7, 1.7]) for (const v of [-0.95, 0.55]) b(u - 0.07, u + 0.07, 0.3, 2.1, v - 0.07, v + 0.07, WD, WD2); for (let k = 0; k < 9; k++) b(-1.7, 1.7, 0.33 + k * 0.2, 0.5 + k * 0.2, -0.99, -0.95, k % 2 ? WD : WD2);
      for (const sg of [-1, 1]) for (let k = 0; k < 5; k++) { const f0 = k / 5, f1 = (k + 1) / 5, p = (f, v) => P(T, sg * 2.1 * (1 - f), 2.05 + f * 0.95, v), q = [p(f0, -1.2), p(f0, 0.85), p(f1, 0.85), p(f1, -1.2)]; B.quad(q[0], q[1], q[2], q[3], faceN(q[0], q[1], q[2], true), k % 2 ? PA : PA2, F_TEX); }   // telhado de palha
      B.tri(P(T, -1.75, 2.13, -0.97), P(T, 1.75, 2.13, -0.97), P(T, 0, 2.98, -0.97), N(T, 0, 0, 1), WD2, F_PLAIN); b(-1.77, 1.77, 2.05, 2.14, 0.5, 0.6, WD, WD2);   // fundo do telhado e viga da frente
      const boneco = (u, v, a, h, manto, tunica, pele, extra) => { const q = yawChild(T, u, 0.33, v, a), s = h, bx = (u0, u1, y0, y1, v0, v1, c) => box(B, q, u0 * s, u1 * s, y0 * s, y1 * s, v0 * s, v1 * s, c, shade(c, 0.87));   // frente = +v
        bx(-0.2, 0.2, 0, 0.62, -0.15, 0.13, manto); bx(-0.11, 0.11, 0.02, 0.6, 0.13, 0.15, tunica); bx(-0.11, 0.11, 0.62, 0.84, -0.1, 0.1, pele); bx(-0.06, -0.03, 0.72, 0.76, 0.1, 0.11, hex('#2a1a12')); bx(0.03, 0.06, 0.72, 0.76, 0.1, 0.11, hex('#2a1a12')); bx(-0.12, 0.12, 0.38, 0.46, 0.13, 0.24, pele); if (extra) extra(bx); };
      const P1 = hex('#b57a50'), P2 = hex('#6b4329'), P3 = hex('#d3a077'), AZ = hex('#3f74c8');
      boneco(-0.62, -0.1, -0.4, 1.1, AZ, NT_BRANCO, P1, q => { q(-0.14, 0.14, 0.82, 0.88, -0.13, 0.11, AZ); q(-0.14, 0.14, 0.5, 0.86, -0.14, -0.1, AZ); });   // Maria
      boneco(0.62, -0.15, 0.4, 1.2, hex('#7a5230'), hex('#c9a26a'), P1, q => { q(-0.12, 0.12, 0.8, 0.88, -0.12, 0.08, hex('#3a2416')); q(-0.09, 0.09, 0.6, 0.69, 0.08, 0.13, hex('#3a2416')); q(0.22, 0.25, 0, 1.0, 0.1, 0.13, WD); });   // José
      b(-0.3, 0.3, 0.4, 0.58, 0.05, 0.4, WD, WD2); b(-0.27, 0.27, 0.58, 0.64, 0.08, 0.37, PA, PA2); b(-0.18, 0.1, 0.64, 0.73, 0.15, 0.3, NT_BRANCO); b(0.1, 0.22, 0.64, 0.75, 0.16, 0.29, P1);   // o Menino na manjedoura
      boneco(-1.75, 0.95, -0.7, 0.95, NT_VERM, NT_OURO, P3, q => q(-0.12, 0.12, 0.84, 0.93, -0.11, 0.11, NT_OURO)); boneco(1.35, 0.95, 0.5, 0.95, hex('#6a3f9a'), NT_OURO, P2, q => q(-0.12, 0.12, 0.84, 0.93, -0.11, 0.11, NT_OURO)); boneco(1.85, 0.75, 0.8, 0.95, NT_VERDE, NT_BRANCO, P1, q => q(-0.13, 0.13, 0.84, 0.95, -0.12, 0.12, NT_BRANCO));   // os três Reis Magos
      const bicho = (u, v, a, s, c, orelha) => { const q = yawChild(T, u, 0.33, v, a), bx = (u0, u1, y0, y1, v0, v1, cc) => box(B, q, u0 * s, u1 * s, y0 * s, y1 * s, v0 * s, v1 * s, cc, shade(cc, 0.86)); bx(-0.4, 0.3, 0.3, 0.65, -0.17, 0.17, c); for (const [x, z] of [[-0.35, -0.13], [-0.35, 0.05], [0.2, -0.13], [0.2, 0.05]]) bx(x, x + 0.08, 0, 0.3, z, z + 0.08, shade(c, 0.8)); bx(0.28, 0.56, 0.55, 0.82, -0.1, 0.1, c); bx(0.56, 0.62, 0.55, 0.68, -0.09, 0.09, shade(c, 0.7)); for (const z of [-0.12, 0.08]) bx(0.3, 0.36, 0.8, orelha, z, z + 0.04, c); };
      bicho(-1.2, -0.5, 0.35, 1.05, hex('#8a5a34'), 0.9); bicho(1.25, -0.5, Math.PI - 0.35, 1, hex('#8c8a88'), 1.08); bicho(-0.95, 0.95, 0.4, 0.5, hex('#f0ece0'), 0.86); bicho(0.65, 1.0, 2.6, 0.45, hex('#f0ece0'), 0.86);   // boi, burrinho e ovelhas
      { const q = yawChild(T, 1.1, 2.1, 0.5, 0.3); box(B, q, -0.1, 0.12, 0.28, 0.46, -0.06, 0.06, hex('#b5482a'), hex('#9a3a20')); box(B, q, 0.08, 0.17, 0.42, 0.62, -0.04, 0.04, hex('#c9702c'), hex('#c9702c')); box(B, q, 0.08, 0.15, 0.62, 0.68, -0.015, 0.015, NT_VERM, NT_VERM); box(B, q, -0.22, -0.08, 0.4, 0.66, -0.03, 0.03, hex('#24503a'), hex('#24503a')); }   // o galo no telhado (Missa do Galo)
      { const q = yawChild(T, -0.15, 0.33, 1.08, 0); box(B, q, -0.05, 0.05, 0.04, 0.14, -0.05, 0.05, hex('#2f8fd8'), hex('#2f8fd8')); box(B, q, -0.13, 0.13, 0.06, 0.28, -0.07, -0.05, hex('#38a7ea'), hex('#2f8fd8')); box(B, q, -0.02, 0.02, 0.14, 0.22, 0, 0.04, hex('#2f8fd8'), hex('#2f8fd8')); }   // pavãozinho azul, como o dos figureiros do Vale do Paraíba
      b(-0.02, 0.02, 2.9, 3.4, -0.02, 0.02, WD); natalEstrela('brilho', T, 0, 3.75, 0, 0.42, NT_OURO); natalFio(P(T, -2.1, 2.05, 0.88), P(T, 0, 3.0, 0.88), 0.05, 0.22, NT_QUENTE, 0.035); natalFio(P(T, 0, 3.0, 0.88), P(T, 2.1, 2.05, 0.88), 0.05, 0.22, NT_QUENTE, 0.035);
      for (const u of [-1.3, 0, 1.3]) col(PU + u, PV + 0.1, 1.15); luz(PU, PV + 1.8, 2.4, 0.8); NATAL.igreja = pos(PU + 3, PV + 2.6);
      gente({ u: PU, v: PV + 1.2, r: 3.4, style: 'note', says: ['O presépio da Paróquia, com as figurinhas de barro no estilo do Vale do Paraíba.', 'O galo no telhado foi quem anunciou o nascimento. Por isso a missa da véspera se chama Missa do Galo.', 'O pavãozinho azul é uma tradição dos figureiros de Taubaté.'] }); }
    // ---- Folia de Reis cantando para o presépio ----
    [['bandeira', 58.2, 57.0], ['sanfona', 59.3, 56.1], ['caixa', 60.4, 57.2], ['palhaco', 57.1, 55.9], ['palhaco', 61.6, 56.0]].forEach(([tipo, u, v], i) => { gente({ u, v, tipo, i, a: Math.PI + (i === 3 ? 0.5 : 0.2), draw: natalFoliao, r: i ? 0 : 4.5,
      says: ['Ô de casa! A Folia de Reis chegou, com licença, meu senhor!', 'A bandeira abençoa a casa de quem abre a porta.', 'Não tenha medo dos palhaços: eles é que protegem a bandeira!', 'A Folia sai na noite de 24 de dezembro e anda até 6 de janeiro, Dia de Reis!'] }); col(u, v, 0.35); });
    // ---- luzes da igreja: estrela na torre, anel e beiral da frente ----
    { const T = em(56.4, 41.6), n = 14, p = k => P(T, Math.cos(k / n * Math.PI * 2) * 2.35, 8.2, Math.sin(k / n * Math.PI * 2) * 2.35); for (let k = 0; k < n; k++) natalFio(p(k), p(k + 1), 0.08, 0.3, NT_QUENTE, 0.05);
      box(S(56.4, 41.6), T, -0.05, 0.05, 9, 10, -0.05, 0.05, hex('#8a9096'), hex('#8a9096')); natalEstrela('brilho', T, 0, 10.7, 0, 0.95, NT_OURO); natalFio(P(em(61, 55.35), 0, 7.6, 0), P(em(69, 55.35), 0, 7.6, 0), 0.1, 0.3, NT_CORES, 0.05); }
  }
  // ---- pisca-pisca em cima dos muros: uns coloridos, outros brancos; nem toda casa enfeita ----
  for (const m of MUROS) { const h = srand(Math.round(m.x * 3), Math.round(m.z * 3)); if (h > 0.6) continue;
    const Q = m.pts || (m.L ? [[m.x - m.ax * m.L / 2, m.z - m.az * m.L / 2], [m.x + m.ax * m.L / 2, m.z + m.az * m.L / 2]] : []), cum = [0], cs = h < 0.38 ? NT_CORES : NT_QUENTE, fx = Math.cos(m.face), fz = Math.sin(m.face);
    for (let i = 1; i < Q.length; i++) cum.push(cum[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const L = Math.min(40, cum[cum.length - 1]); if (L < 1.5) continue;
    const pt = d => { let i = 1; while (i < Q.length - 1 && cum[i] < d) i++; const a = Q[i - 1], b = Q[i], l = cum[i] - cum[i - 1] || 1, f = (d - cum[i - 1]) / l; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (nx * fx + nz * fz < 0) { nx = -nx; nz = -nz; }   // lado da rua
      return [a[0] + (b[0] - a[0]) * f + nx * 0.2, m.y - 0.06, a[1] + (b[1] - a[1]) * f + nz * 0.2]; };
    const k = Math.max(1, Math.round((L - 0.3) / 2.2)); for (let i = 0; i < k; i++) natalFio(pt(0.15 + (L - 0.3) * i / k), pt(0.15 + (L - 0.3) * (i + 1) / k), 0.2, 0.4, cs); }
  // ---- guirlandas nos portões ----
  for (const hw of HOUSE_WALLS) { const g = hw.gate; if (!g || hw.noMuro || srand(Math.round(g.x * 7), Math.round(g.z * 7)) > 0.6) continue;
    const sg = fieldE(g.x + g.nx, g.z + g.nz) < fieldE(g.x - g.nx, g.z - g.nz) ? 1 : -1, x = g.x + g.nx * sg * 0.16, z = g.z + g.nz * sg * 0.16, T = frame(x, surfAt(g.x + g.nx * sg * 0.6, g.z + g.nz * sg * 0.6) + 1.5, z, Math.atan2(-g.nx * sg, g.nz * sg)), B = natalB('enfeite', x, z);   // +v = rua
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, u = Math.cos(a) * 0.25, y = Math.sin(a) * 0.25, c = k % 2 ? NT_VERDE : hex('#276a31'); box(B, T, u - 0.075, u + 0.075, y - 0.075, y + 0.075, -0.05, 0.05, c, c); if (k % 3 === 0) box(B, T, u - 0.03, u + 0.03, y - 0.03, y + 0.03, 0.05, 0.08, k % 2 ? NT_OURO : NT_VERM, NT_VERM); }
    for (const s of [-1, 1]) box(B, T, s * 0.09 - 0.08, s * 0.09 + 0.08, -0.31, -0.19, 0.05, 0.09, NT_VERM, NT_VERM); box(B, T, -0.035, 0.035, -0.45, -0.2, 0.05, 0.08, NT_VERM, NT_VERM); }
  // ---- desenhos de luz nos postes (viram para quem vem pela rua): estrela, sino e vela ----
  { const DES = [[...Array(11)].map((_, k) => { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.24 : 0.55; return [1.05 + Math.cos(a) * r, 5.1 + Math.sin(a) * r]; }),
      [[0.55, 4.6], [0.7, 4.8], [0.75, 5.3], [0.95, 5.55], [1.15, 5.55], [1.35, 5.3], [1.4, 4.8], [1.55, 4.6], [0.55, 4.6]],
      [[0.85, 4.35], [0.85, 5.15], [1.25, 5.15], [1.25, 4.35], [0.7, 4.35], [0.7, 4.2], [1.4, 4.2], [1.4, 4.35], [1.25, 4.35]]], CHAMA = [[1.05, 5.3], [0.88, 5.55], [1.05, 5.95], [1.22, 5.55], [1.05, 5.3]];
    for (const p of PROPS) { if (p.k !== 'poste') continue; const h = srand(Math.round(p.x * 5), Math.round(p.z * 5)); if (h > 0.55) continue; const T = frame(p.x, surfAt(p.x, p.z), p.z, p.a), i = Math.floor(h * 1000) % 3;
      beam(natalB('enfeite', p.x, p.z), P(T, 0.1, 5, 0), P(T, 0.8, 5, 0), 0.03, hex('#8a9096')); natalLinha(T, DES[i], 0, 0.17, [[NT_OURO], [NT_OURO, NT_CORES[0]], [NT_CORES[0], hex('#fff1e0')]][i]); if (i === 2) natalLinha(T, CHAMA, 0, 0.17, [NT_OURO]); } }
  for (const c of NATAL.pedacos.values()) { if (!c.B.n) continue; const m = weldUpload(c.B); m.simp = null; NATAL.malhas.push({ m, cx: c.cx, cz: c.cz, bb: c.B.bb || bbOf(c.B), nat: NT_R[c.tipo], tipo: c.tipo }); NATAL.tri += c.B.n / 3; }
  NATAL.pedacos.clear(); NATAL.ms = performance.now() - t0;
}
// malhas para desenhar neste quadro: as do jogo e, no Natal, as enfeitadas (as luzes piscam em três grupos, só com o sol baixo)
function natalMalhas(sombra) {
  if (!NATAL.on) return meshes; const noite = window.__sky ? window.__sky.night : 0, f = Math.floor(nowMs() / 650) % 3;
  return meshes.concat(NATAL.malhas.filter(c => sombra ? c.tipo === 'solido' : c.tipo[0] !== 'l' || (noite > 0.25 && +c.tipo[3] !== f)));
}
// ---- fogos: à meia-noite do jogo e, por 3 minutos, na meia-noite de verdade do dia 24 para o 25 (iguais para todo mundo, saem do relógio) ----
function natalFogos(B, h) {
  const d = new Date(nowMs() - 3 * 3600e3), viraDia = d.getUTCDate() === 25 && d.getUTCHours() === 0 && d.getUTCMinutes() < 3;
  if (!(h > 23.92 || h < 0.6 || viraDia) || WX.rain > 0.4) return;
  const PASSO = 0.42, T = nowMs() / 1000, F = window.__pqF, C = F ? F.WP(29, 42) : [player.x, 0, player.z], chao = groundAt(C[0], C[2]), N_ = LITE ? 24 : 56;
  for (let j = Math.floor(T / PASSO) - 8; j <= T / PASSO; j++) {
    const e = T - j * PASSO, r = k => srand(j % 1e6, k), x = C[0] + (r(1) - 0.5) * 90, z = C[2] + (r(2) - 0.5) * 90, alt = 34 + r(3) * 24, cor = NT_CORES[Math.floor(r(4) * 5)], cor2 = r(5) < 0.4 ? NT_QUENTE[0] : cor;
    const bola = (p, s, c) => box(B, frame(p[0], p[1], p[2], 0), -s, s, -s, s, -s, s, c, c, F_GLOW, true);
    if (e < 1) { const y = chao + alt * (1 - (1 - e) * (1 - e)); for (let k = 0; k < 4; k++) bola([x, y - k * 0.9, z], 0.16 - k * 0.03, NT_QUENTE[0]); continue; }
    const q = e - 1; if (q > 2) continue; if (NATAL.estouro < j) { NATAL.estouro = j; natalPof(x, z); }
    const R = (13 + r(6) * 9) * (1 - Math.exp(-2.6 * q)), s = 0.5 * (1 - q / 2.2);
    for (let k = 0; k < N_; k++) { const y = 1 - 2 * (k + 0.5) / N_, w = Math.sqrt(1 - y * y), a = k * 2.39996 + r(7) * 6; bola([x + Math.cos(a) * w * R, chao + alt + y * R - q * q * 1.6, z + Math.sin(a) * w * R], s, k % 3 ? cor : cor2); }
  }
}
const natalSom = () => AMB.ac && AMB.ac.state === 'running' && AMB.on && document.getElementById('lobby').style.display === 'none';
function natalPof(x, z) {   // fogos sem estampido: só um "pof" abafado e um chiado leve
  if (!natalSom()) return; const d = Math.hypot(x - player.x, z - player.z) + 40; if (d > 260) return; const t = AMB.ac.currentTime + 0.02, out = ambAt(d, ambPanOf(x, z), 0.5);
  tone(t, 0.35, [110, 52], 0.5, out, { at: 0.01 }); for (let k = 0; k < 5; k++) grains_live(t + 0.15 + Math.random() * 0.8, out);
}
// ---- "Noite Feliz" (Franz Gruber, 1818, domínio público) na sanfona da Folia; todos ouvem no mesmo ponto da música ----
const NT_MUS = (() => { const n = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77 }, m = s => s.split(' ').map(q => { const [a, b] = q.split(':'); return [n[a], +b]; });
  const A = 'G4:1.5 A4:.5 G4:1|E4:3', D = 'A4:2 A4:1|C5:1.5 B4:.5 A4:1|' + A;
  return { mel: [A, A, 'D5:2 D5:1|B4:3|C5:2 C5:1|G4:3', D, D, 'D5:2 D5:1|F5:1.5 D5:.5 B4:1|C5:3|E5:3|C5:1.5 G4:.5 E4:1|G4:1.5 F4:.5 D4:1|C4:3|C4:3'].join('|').split('|').map(m), ac: 'CCCCGGCCFFCCFFCCGGCCCGCC' }; })();
function natalMusica() {
  const g = NATAL.igreja; if (!g || !natalSom()) return; const d = Math.hypot(g.x - player.x, g.z - player.z); if (d > 60) return;
  const TP = 0.62, BAR = TP * 3, CIC = NT_MUS.mel.length * BAR + 16, s = nowMs() / 1000, pos = s % CIC, b = Math.floor((pos + 0.3) / BAR), id = Math.floor(s / CIC) * 100 + b; if (b >= NT_MUS.mel.length || id === NATAL.compasso) return; NATAL.compasso = id;
  const ac = AMB.ac, t0 = Math.max(ac.currentTime + 0.02, ac.currentTime + b * BAR - pos), lp = ac.createBiquadFilter(), hz = m => 440 * Math.pow(2, (m - 69) / 12); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.connect(ambAt(d, ambPanOf(g.x, g.z), 0.5));
  let t = t0; for (const [m, q] of NT_MUS.mel[b]) { const L = q * TP; for (const df of [0.997, 1.004]) tone(t, L * 0.98, [hz(m) * df], 0.16, lp, { type: 'sawtooth', at: 0.05, hold: 0.8 }); t += L; }
  const ac_ = { C: [48, 60, 64], G: [43, 59, 65], F: [41, 60, 65] }[NT_MUS.ac[b]]; tone(t0, TP * 0.9, [hz(ac_[0])], 0.22, lp, { type: 'triangle', at: 0.02 }); for (const k of [1, 2]) for (const m of ac_.slice(1)) tone(t0 + k * TP, TP * 0.6, [hz(m)], 0.05, lp, { type: 'sawtooth', at: 0.03 });
}
function natalFaixa(txt, sub) {   // aviso grande no alto da tela, por alguns segundos
  let el = document.getElementById('natalFx'); if (!el) { el = document.createElement('div'); el.id = 'natalFx'; document.body.appendChild(el); }
  el.textContent = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = txt; b.textContent = sub; el.append(a, b); el.classList.add('on'); clearTimeout(NATAL.fxT); NATAL.fxT = setTimeout(() => el.classList.remove('on'), 8000);
}
function natalFrame(B, dt, t) {
  const on = natalOn(); if (on !== NATAL.on) { NATAL.on = on; if (on && !NATAL.feito) natalMonta(); if (!on) for (const n of NATAL.gente) if (n.el) n.el.style.display = 'none'; }
  if (!on) return; const agora = performance.now() / 1000, h = gameClock().h, jogando = document.getElementById('lobby').style.display === 'none';
  if (jogando && !NATAL.oi && GUIDE.tour) { NATAL.oi = true; natalFaixa('🎄 FELIZ NATAL! 🎄', 'A ceia está na mesa do Parque Colina e o presépio está na igreja.'); }
  if (NATAL.h > 23 && h < 1 && jogando) { natalFaixa('🎆 MEIA-NOITE! FELIZ NATAL! 🎆', 'Olhe para o céu, em cima do Parque Colina!'); if (natalSom()) sndSino(AMB.ac.currentTime + 0.2, 1, 6); } NATAL.h = h;
  for (const n of NATAL.gente) { const dx = player.x - n.x, dz = player.z - n.z, d = Math.hypot(dx, dz), ce = CAM_EYE || [player.x, 0, player.z];
    let q = d < 12 ? Math.atan2(dz, dx) - n.base : 0; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; n.look += (Math.max(-1.2, Math.min(1.2, q)) - n.look) * Math.min(1, dt * 4);
    const perto = d < n.r; if (perto && (!n.show || agora - n.falaT > 6)) { n.k = (n.k + 1) % n.says.length; n.line = n.says[n.k]; n.falaT = agora; } n.show = perto;
    if (n.draw && Math.hypot(n.x - ce[0], n.z - ce[2]) < (LITE ? 70 : 130)) { if (d < 30) footMark(n.x, n.y, n.z, n.y); n.draw(B, n, t); } }
  if (NATAL.vent && Math.hypot(NATAL.vent.o[0] - player.x, NATAL.vent.o[2] - player.z) < 40) for (let k = 0; k < 3; k++) { const a = t * 17 + k * 2.094, V = NATAL.vent; beam(B, P(V, 0, 1.3, -0.02), P(V, Math.cos(a) * 0.23, 1.3 + Math.sin(a) * 0.23, -0.02), 0.07, hex('#7fb2d6')); }   // pás do ventilador
  natalFogos(B, h); natalMusica();
}
window.__natalInfo = NATAL;
