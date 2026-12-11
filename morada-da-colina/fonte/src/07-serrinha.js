// ---------------- Serrinha: sítio com piscina natural, casa, churrasqueira e paredão de rocha (só se chega de ônibus) ----------------
// referencial: u = largura (-17..17), v = comprimento (-36 = entrada ... +36 = paredão de rocha). A casa fica em v 0..4,8 (+ cômodo de trás até 8,2) com a frente para o gramado (v < 0).
// O terreno tem um desnível: da parede da piscina (v -24) para a frente ele desce ~1 m (a água escoa para baixo).
let SITIO_DATA = null, FIRE = null;   // FIRE: posição da fogueira (mundo)
const SITIO_COL = [], SITIO_CIRC = [];   // colisão precisa da Serrinha (retângulos em coordenadas locais): o mapa de colisão geral tem células de 0,5 m e as paredes da casa têm 18 cm
const MASK_RECT_G = maskRect;   // (dentro do bloco da Serrinha, maskRect vira a colisão precisa)
await LOADY(77, 'Subindo os muros e portões');   // tela de carregamento: atualiza e deixa a tela respirar
if (SITIO) {
  const maskRect = (TT, u0, u1, v0, v1) => { const ps = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => P(TT, a, 0, b)), xs = ps.map(p => p[0] - SITIO_C[0]), zs = ps.map(p => p[2] - SITIO_C[1]);   // tudo vira retângulo (alinhado) na colisão própria
    SITIO_COL.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); };
  const maskCircle = (x, z, rr) => SITIO_CIRC.push([x - SITIO_C[0], z - SITIO_C[1], rr]);
  const [cx, cz] = SITIO_C, H = groundAt(cx, cz), T = frame(cx, H, cz, 0), Bt = (u, v) => chunkB(cx + u, cz + v);
  const gy = (u, v) => groundAt(cx + u, cz + v) - H;   // chão local (acompanha o desnível)
  const bx = (u0, u1, y0, y1, v0, v1, top, side, fl) => box(Bt((u0 + u1) / 2, (v0 + v1) / 2), T, u0, u1, y0, y1, v0, v1, top, side, fl);
  const bxg = (u0, u1, y0, y1, v0, v1, top, side, fl) => { const g = gy((u0 + u1) / 2, (v0 + v1) / 2); bx(u0, u1, g + y0, g + y1, v0, v1, top, side, fl); };   // apoiado no chão do lugar
  const wall = (u0, u1, v0, v1, h, top, side) => { bxg(u0, u1, -0.2, h, v0, v1, top, side); maskRect(T, u0, u1, v0, v1); };
  const quad = (a, b, c, d, n, col, fl) => Bt((a[0] + c[0]) / 2, (a[2] + c[2]) / 2).quad(P(T, ...a), P(T, ...b), P(T, ...c), P(T, ...d), n, col, fl || F_PLAIN);
  const flat = (u0, u1, v0, v1, y, col, fl) => quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], UP, col, fl);
  const flatG = (u0, u1, v0, v1, dy, col, fl) => quad([u0, gy(u0, v0) + dy, v0], [u1, gy(u1, v0) + dy, v0], [u1, gy(u1, v1) + dy, v1], [u0, gy(u0, v1) + dy, v1], UP, col, fl);   // segue o terreno
  const shd = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))), r = rngFor(cx, cz, 91), jit2 = (c, a) => c.map(x => Math.max(0, Math.min(255, Math.round(x * (1 + (r() - 0.5) * a)))));
  const GRASS = hex('#5f8b3c'), GRASS2 = hex('#557f36'), HEDGE = hex('#3f6f33'), HEDGE2 = hex('#355f2b'), PINK = hex('#c98bb9'), PINK2 = hex('#b06fa3');
  const WAT = hex('#4d7a63'), WAT2 = hex('#3f6a56'), CON = hex('#a9a69d'), CON2 = hex('#8f8c84'), STONE = hex('#7c776c');
  // ---- piscina de formato arredondado (orgânico), cortada reta na parede de concreto do fim (v = -24)
  const PC = [-12.4, -15], PA = 3.3, PB = 9.6, pool = [];
  for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 1 + 0.06 * Math.sin(3 * t + 1) + 0.04 * Math.sin(5 * t), rr = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
    pool.push([PC[0] + PA * e * rr(c, 0.75), Math.max(-24, PC[1] + PB * e * rr(sn, 0.75))]); }
  const inPool = (u, v) => { let ins = false; for (let i = 0, j = pool.length - 1; i < pool.length; j = i++) { const a = pool[i], b = pool[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };
  // ---- riacho sinuoso: desce do fundo (perto da rocha), passa do lado da casa e entra na piscina; depois do ladrão continua, mais baixo, até o muro
  const creekIn = [], creekOut = [];
  for (let v = 32; v >= -5.4; v -= 0.8) creekIn.push([-12.6 + 1.4 * Math.sin(v * 0.33) + 0.55 * Math.sin(v * 0.95 + 1), v]);
  creekIn.push([PC[0] + 0.3, PC[1] + PB * 0.97]);
  for (let v = -24.6; v >= -37.4; v -= 0.6) creekOut.push([-12.4 + 0.9 * Math.sin((v + 24.6) * 0.55) + 0.4 * Math.sin(v * 1.3), v]);
  const nearCreek = (u, v, L, w) => { for (const p of L) if (Math.abs(p[1] - v) < 0.6 && Math.abs(p[0] - u) < w) return true; return false; };
  // gramado (segue o desnível; não cobre a piscina nem o riacho)
  for (let u = -SITIO_W; u < SITIO_W; u += 1) for (let v = -SITIO_L; v < 33; v += 1) { const cu = u + 0.5, cv = v + 0.5;
    if (inPool(cu, cv) || (cv > -24.6 && cv < -23.6 && Math.abs(cu - PC[0]) < 4) || nearCreek(cu, cv, creekIn, 0.9) || nearCreek(cu, cv, creekOut, 0.9)) continue;
    flatG(u, u + 1, v, v + 1, 0.03, (Math.floor(u / 2) + Math.floor(v / 2)) % 2 ? GRASS : GRASS2, F_TEX); }
  // muro vivo (arbustos) em volta, com flores rosadas; entrada na frente
  const hedge = (u0, u1, v0, v1) => { const n = Math.max(1, Math.round(Math.max(u1 - u0, v1 - v0) / 1.6));
    for (let i = 0; i < n; i++) { const a0 = u0 + (u1 - u0) * i / n, a1 = u0 + (u1 - u0) * (i + 1) / n, b0 = v0 + (v1 - v0) * i / n, b1 = v0 + (v1 - v0) * (i + 1) / n, along = u1 - u0 > v1 - v0;
      const h = 2.1 + r() * 0.5, c = jit2(r() < 0.5 ? HEDGE : HEDGE2, 0.15), q0 = along ? a0 : u0, q1 = along ? a1 : u1, w0 = along ? v0 : b0, w1 = along ? v1 : b1, g = gy((q0 + q1) / 2, (w0 + w1) / 2);
      bx(q0, q1, g - 0.3, g + h, w0, w1, c, shd(c, 0.85), F_TEX);
      if (r() < 0.45) { const fu = along ? a0 + r() * (a1 - a0 - 0.6) : u0 - 0.05, fv = along ? v0 - 0.05 : b0 + r() * (b1 - b0 - 0.6); bx(fu, fu + (along ? 0.7 : u1 - u0 + 0.1), g + h - 0.5 - r() * 0.6, g + h + 0.05, fv, fv + (along ? v1 - v0 + 0.1 : 0.7), PINK, PINK2); } }
    maskRect(T, u0, u1, v0, v1); };
  hedge(-SITIO_W - 1.2, -SITIO_W, -SITIO_L, 33); hedge(SITIO_W, SITIO_W + 1.2, -SITIO_L, 33);
  hedge(-SITIO_W, 6, -SITIO_L - 1.2, -SITIO_L); hedge(10, SITIO_W, -SITIO_L - 1.2, -SITIO_L);
  // entrada: telhadinho de telha sobre um portão de madeira (aberto)
  { const TL = hex('#a4523a'), TL2 = hex('#8a4330'), WD = hex('#7a5232'), WD2 = hex('#664328'), g = gy(8, -36);
    for (const [u, v] of [[5.6, -37.2], [10.4, -37.2], [5.6, -34.6], [10.4, -34.6]]) wall(u - 0.09, u + 0.09, v - 0.09, v + 0.09, 2.5, WD, WD2);
    for (let k = 0; k < 6; k++) { const y = g + 2.5 + k * 0.1, a = 0.9 - k * 0.15; bx(5.2 + a * 0.4, 10.8 - a * 0.4, y, y + 0.1, -37.6 + a, -34.2 - a, k % 2 ? TL : TL2, TL2); }
    for (let k = 0; k < 7; k++) bx(10.32, 10.42, g + 0.1, g + 1.3, -37.0 + k * 0.32, -36.84 + k * 0.32, WD, WD2);   // portão aberto encostado
    bx(10.35, 10.45, g + 0.35, g + 0.45, -37.0, -34.9, WD, WD2); bx(10.35, 10.45, g + 1.0, g + 1.1, -37.0, -34.9, WD, WD2); }
  // caminho de lajotas escuras da entrada até a cobertura da casa
  for (let k = 0; k < 16; k++) { const v = -34 + k * 2.1, u = 8 - k * 0.32 + (r() - 0.5) * 0.3, c = jit2(hex('#3b3f44'), 0.2); if (v > -2.6) break; bxg(u - 0.55, u + 0.55, 0.02, 0.07, v - 0.35, v + 0.35, c, shd(c, 0.8)); }
  // ---- água: riacho (faixa sinuosa com pedras nas margens) e piscina
  const creek = (L, w) => { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(dx, dv) || 1, nx = -dv / l * w, nv = dx / l * w, ya = gy(a[0], a[1]) + 0.06, yb = gy(b[0], b[1]) + 0.06;
      quad([a[0] - nx, ya, a[1] - nv], [a[0] + nx, ya, a[1] + nv], [b[0] + nx, yb, b[1] + nv], [b[0] - nx, yb, b[1] - nv], UP, (i % 2 ? WAT : shd(WAT, 1.06)), F_WATER);
      if (i % 2 === 0) for (const sd of [-1, 1]) { const c = jit2(STONE, 0.3), su = a[0] + sd * nx * 1.25, sv = a[1] + sd * nv * 1.25, s_ = 0.14 + r() * 0.12; bxg(su - s_, su + s_, 0, 0.1 + r() * 0.12, sv - s_, sv + s_, c, shd(c, 0.85)); } } };
  creek(creekIn, 0.42); creek(creekOut, 0.38);
  { const WL = 0.22; for (let i = 0; i < pool.length; i++) { const a = pool[i], b = pool[(i + 1) % pool.length]; Bt(PC[0], PC[1]).tri(P(T, PC[0], WL, PC[1]), P(T, a[0], WL, a[1]), P(T, b[0], WL, b[1]), UP, i % 3 ? WAT2 : shd(WAT2, 1.05), F_WATER); }
    for (let i = 0; i < pool.length; i++) { const a = pool[i], b = pool[(i + 1) % pool.length]; if (a[1] <= -23.99 && b[1] <= -23.99) continue;   // borda de pedra e concreto em volta (menos no fim, onde fica a parede)
      const c = jit2(i % 3 ? CON : STONE, 0.12), oa = [a[0] + (a[0] - PC[0]) * 0.06, a[1] + (a[1] - PC[1]) * 0.02], ob = [b[0] + (b[0] - PC[0]) * 0.06, b[1] + (b[1] - PC[1]) * 0.02];
      beam(Bt(a[0], a[1]), P(T, oa[0], 0.17, oa[1]), P(T, ob[0], 0.17, ob[1]), 0.36, c); }
    flat(PC[0] - 0.45, PC[0] + 0.45, PC[1] + PB * 0.92, PC[1] + PB * 1.02, 0.12, WAT, F_WATER);   // onde o riacho entra
    const wu0 = PC[0] - PA * 1.02, wu1 = PC[0] + PA * 1.02, gw = gy(PC[0], -24.8);
    bx(wu0 - 0.3, wu1 + 0.3, gw - 0.2, 0.42, -24.4, -24, CON, CON2);                                         // parede de concreto no fim (do lado de fora fica alta: o terreno desce)
    bx(PC[0] - 0.25, PC[0] + 0.25, gw + 0.05, gw + 0.3, -24.48, -24.38, hex('#1d2226'), hex('#1d2226'));    // ladrão no pé da parede
    quad([PC[0] - 0.2, gw + 0.12, -24.5], [PC[0] + 0.2, gw + 0.12, -24.5], [PC[0] + 0.3, gw + 0.07, -25.2], [PC[0] - 0.3, gw + 0.07, -25.2], UP, hex('#cfe3e8'), F_WATER);   // água saindo
    for (let u = PC[0] - PA; u <= PC[0] + PA; u += 0.7) for (let v = -24; v <= PC[1] + PB; v += 0.7) if (inPool(u, v)) maskCircle(cx + u, cz + v, 0.55);
    maskRect(T, wu0 - 0.3, wu1 + 0.3, -24.4, -24); }
  // ---- jabuticabeira em frente à piscina, um pouco para o lado (fora do caminho da água): vários troncos finos, copa densa, frutinhas roxas no tronco
  { const ju = -8.6, jv = -28.2, g = gy(ju, jv), TR = hex('#6e5a4a'), TR2 = hex('#5d4b3d'), LF = hex('#2f5a2a'), LF2 = hex('#284d24'), FR = hex('#2a1730');
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + r(), lean = 0.6 + r() * 0.5, top = P(T, ju + Math.cos(a) * lean, g + 2.4 + r() * 0.5, jv + Math.sin(a) * lean), base = P(T, ju + Math.cos(a) * 0.15, g, jv + Math.sin(a) * 0.15);
      beam(Bt(ju, jv), base, top, 0.11, k % 2 ? TR : TR2);
      for (let f = 0; f < 7; f++) { const t = 0.15 + r() * 0.7, p = [base[0] + (top[0] - base[0]) * t, base[1] + (top[1] - base[1]) * t, base[2] + (top[2] - base[2]) * t]; box(Bt(ju, jv), frame(p[0], p[1], p[2], r() * 3), -0.05, 0.05, -0.05, 0.05, -0.07, 0.03, FR, FR); } }
    for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, d = r() * 1.6, y = g + 2.3 + r() * 1.4, s_ = 0.7 + r() * 0.6; bx(ju + Math.cos(a) * d - s_, ju + Math.cos(a) * d + s_, y, y + s_ * 1.1, jv + Math.sin(a) * d - s_, jv + Math.sin(a) * d + s_, k % 3 ? LF : LF2, LF2, F_TEX); }
    maskCircle(cx + ju, cz + jv, 0.45); }
  // ---- barracas no gramado (como na foto)
  { const tent = (u, v, a, c1, c2) => { const Tt = frame(cx + u, H + gy(u, v), cz + v, a), Bb = Bt(u, v), w = 1.1, d = 1.05, h = 1.25;
      const A = P(Tt, -w, 0.02, -d), Bq = P(Tt, w, 0.02, -d), C2 = P(Tt, w, 0.02, d), D = P(Tt, -w, 0.02, d), top = P(Tt, 0, h, 0);
      Bb.tri(A, Bq, top, N(Tt, 0, 0.7, -0.7), c1, F_PLAIN); Bb.tri(Bq, C2, top, N(Tt, 0.7, 0.7, 0), shd(c1, 0.9), F_PLAIN); Bb.tri(C2, D, top, N(Tt, 0, 0.7, 0.7), shd(c1, 0.85), F_PLAIN); Bb.tri(D, A, top, N(Tt, -0.7, 0.7, 0), shd(c1, 0.95), F_PLAIN);
      for (const [p, q] of [[A, C2], [Bq, D]]) { beam(Bb, p, top, 0.025, c2); beam(Bb, top, q, 0.025, c2); }
      Bb.quad(P(Tt, -0.45, 0.04, -d - 0.005), P(Tt, 0.45, 0.04, -d - 0.005), P(Tt, 0.2, 0.75, -d * 0.55), P(Tt, -0.2, 0.75, -d * 0.55), N(Tt, 0, 0.5, -1), hex('#1b2230'), F_PLAIN);
      maskRect(Tt, -w, w, -d, d); };
    const FC = [-0.5, -15.2], cols = [[hex('#2f6e6c'), hex('#e8c440')], [hex('#2f5fb0'), hex('#2b55a0')], [hex('#3a5a4a'), hex('#e08a4a')], [hex('#24346a'), hex('#e3e25a')]];
    cols.forEach(([c1, c2], i) => { const th = Math.PI / 4 + i * Math.PI / 2, R0 = 3.4; tent(FC[0] + Math.cos(th) * R0, FC[1] + Math.sin(th) * R0, Math.atan2(-Math.cos(th), Math.sin(th)), c1, c2); });   // em círculo, com as portas para a fogueira
    // fogueirinha no meio: roda de pedras e lenha (as chamas e a fumaça são animadas em sitioFrame)
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, c = jit2(hex('#7d776d'), 0.25), su = FC[0] + Math.cos(a) * 0.5, sv = FC[1] + Math.sin(a) * 0.5; bxg(su - 0.1, su + 0.1, 0, 0.13 + r() * 0.05, sv - 0.09, sv + 0.09, c, shd(c, 0.85)); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.3, g0 = gy(FC[0], FC[1]); beam(Bt(FC[0], FC[1]), P(T, FC[0] + Math.cos(a) * 0.35, g0 + 0.05, FC[1] + Math.sin(a) * 0.35), P(T, FC[0] - Math.cos(a) * 0.35, g0 + 0.12, FC[1] - Math.sin(a) * 0.35), 0.07, k % 2 ? hex('#5b3d26') : hex('#4a3020')); }
    flatG(FC[0] - 0.4, FC[0] + 0.4, FC[1] - 0.4, FC[1] + 0.4, 0.035, hex('#2a2522'), F_PLAIN);   // cinzas
    maskCircle(cx + FC[0], cz + FC[1], 0.62); FIRE = P(T, FC[0], gy(FC[0], FC[1]), FC[1]); }
  GLASSIFY = true;
  // ---- casa (pela planta): frente em v = 0. Da esquerda para a direita de quem olha do gramado (u de +8,9 a -8,9):
  // quarto (janela) | sala (porta de entrada, sofá de concreto) | cozinha (janela, geladeira, fogão, bancada com pia) | 2 banheiros + corredor (porta) | sauna (forno com pedras, banco de madeira).
  // Atrás da cozinha, um cômodo a mais (banheiro do fundo). Na frente, cobertura de fora a fora.
  const BR = hex('#8a4b37'), BR2 = hex('#77402f'), WH = hex('#ecebe5'), WH2 = hex('#d6d4cc'), FLR = hex('#b9a58c'), GL = hex('#24384d'), WF = hex('#f4f4f0'), WT = 0.18, HH = 2.7;
  const U0 = 8.9, U1 = -8.92, VB = 4.77, VX = 8.18;   // laterais, fundo da casa, fundo do cômodo de trás
  flat(U1, U0, 0, VB, 0.06, FLR, F_PLAIN); flat(-2.37, 1.54, VB, VX, 0.06, FLR, F_PLAIN);
  const opening = (horiz, c, g0, g1, t, ext) => {   // pedaço de parede em cima (e embaixo, na janela) de uma abertura
    const top = t === 'p' ? 2.1 : 2.15, bot = t === 'p' ? 0 : 1.0, B3 = (a0, a1, y0, y1, col, col2) => horiz ? bx(a0, a1, y0, y1, c - WT / 2, c + WT / 2, col, col2) : bx(c - WT / 2, c + WT / 2, y0, y1, a0, a1, col, col2);
    B3(g0, g1, top, HH, WH, WH2);
    if (t === 'j') { B3(g0, g1, 0, 1.0, ext ? BR : WH, ext ? BR2 : WH2); B3(g0, g1, 1.0, top, GL, GL);
      const fr = (a0, a1, y0, y1) => horiz ? bx(a0, a1, y0, y1, c - WT / 2 - 0.02, c + WT / 2 + 0.02, WF, WF) : bx(c - WT / 2 - 0.02, c + WT / 2 + 0.02, y0, y1, a0, a1, WF, WF);
      fr(g0, g1, bot, bot + 0.06); fr(g0, g1, top - 0.06, top); fr(g0, g0 + 0.06, bot, top); fr(g1 - 0.06, g1, bot, top); fr((g0 + g1) / 2 - 0.03, (g0 + g1) / 2 + 0.03, bot, top);
      horiz ? maskRect(T, g0, g1, c - WT / 2, c + WT / 2) : maskRect(T, c - WT / 2, c + WT / 2, g0, g1); } };
  const run = (horiz, c, a0, a1, gaps, ext) => {   // parede reta com aberturas: gaps = [[ini, fim, 'p'|'j']] (em qualquer ordem)
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1), G = gaps.map(g => [Math.min(g[0], g[1]), Math.max(g[0], g[1]), g[2]]).sort((x, y) => x[0] - y[0]); let a = lo;
    const seg = (s0, s1) => { if (s1 - s0 < 0.01) return; const B3 = (y0, y1, col, col2) => horiz ? bx(s0, s1, y0, y1, c - WT / 2, c + WT / 2, col, col2) : bx(c - WT / 2, c + WT / 2, y0, y1, s0, s1, col, col2);
      if (ext) { B3(0, 1.0, BR, BR2); B3(1.0, HH, WH, WH2); } else B3(0, HH, WH, WH2); horiz ? maskRect(T, s0, s1, c - WT / 2, c + WT / 2) : maskRect(T, c - WT / 2, c + WT / 2, s0, s1); };
    for (const [g0, g1, t] of G) { seg(a, g0); opening(horiz, c, g0, g1, t, ext); a = g1; } seg(a, hi); };
  run(true, 0, U1, U0, [[7.99, 6.4, 'j'], [4.49, 3.31, 'p'], [0.08, -1.01, 'j'], [-4.28, -5.33, 'p']], true);   // frente
  run(true, VB, U1, U0, [[1.25, 0.35, 'p']], true);                                                                // fundo (porta da cozinha para o banheiro de trás)
  run(false, U0, 0, VB, [], true); run(false, U1, 0, VB, [], true);                                               // laterais
  run(false, 1.54, VB, VX, [], true); run(false, -2.37, VB, VX, [], true); run(true, VX, -2.37, 1.54, [[-0.1, -1.05, 'j']], true);   // cômodo de trás
  run(false, 5.47, 0, 3.36, []); run(false, 2.17, 0, 3.41, []);                                                   // quarto | sala | cozinha: meias-paredes, a passagem fica no fundo
  run(false, -2.46, 0, VB, []);                                                                                    // cozinha | banheiros
  run(true, 2.5, -2.46, -6.5, [[-3.1, -3.92, 'p'], [-5.05, -5.87, 'p']]); run(false, -4.3, 2.5, VB, []);          // 2 banheiros no fundo, corredor na frente
  run(false, -6.5, 0, VB, [[0.95, 2.0, 'p']]);                                                                     // porta da sauna
  { const WHT = hex('#f1f1ee'), WHT2 = hex('#dadad6'), INOX = hex('#b9bec4'), INOX2 = hex('#9ea4ab'), DK = hex('#2a2a2c'), SA = hex('#b48a5a'), SA2 = hex('#9c7449'), WOOD = hex('#9a7048'), WOOD2 = hex('#83603d'), GRT = hex('#8f8a80');
    bx(2.27, 2.95, 0, 0.42, 0.5, 2.8, CON, CON2); bx(2.27, 2.45, 0.42, 0.85, 0.5, 2.8, CON, CON2); bx(2.45, 2.9, 0.42, 0.5, 0.6, 2.7, hex('#5a6e8c'), hex('#4b5d78'));   // sofá de concreto da sala
    // quarto: cama encostada na parede lateral, do lado da janela
    bx(6.75, 8.8, 0, 0.32, 0.2, 1.65, hex('#7a5536'), hex('#664629')); bx(6.8, 8.75, 0.32, 0.5, 0.25, 1.6, hex('#e8e2d4'), hex('#d4ccbb'));
    bx(6.8, 7.95, 0.5, 0.56, 0.25, 1.6, hex('#8aa6c4'), hex('#7591ad')); bx(8.2, 8.7, 0.5, 0.66, 0.35, 1.5, WHT, WHT2); bx(8.75, 8.82, 0, 0.95, 0.2, 1.65, hex('#7a5536'), hex('#664629'));   // lençol, travesseiro, cabeceira
    // geladeira branca (frente para a cozinha): porta do congelador em cima, porta principal embaixo, puxadores
    bx(1.15, 1.99, 0.03, 1.75, 2.27, 3.09, WHT, WHT2); bx(1.13, 1.15, 1.24, 1.27, 2.29, 3.07, hex('#9a9a96'), hex('#9a9a96'));
    bx(1.08, 1.13, 1.33, 1.62, 2.36, 2.41, INOX, INOX2); bx(1.08, 1.13, 0.62, 1.15, 2.36, 2.41, INOX, INOX2); bx(1.16, 1.98, 0, 0.03, 2.3, 3.06, DK, DK);
    // fogão de 4 bocas: corpo branco, mesa preta com grades, forno com vidro e puxador, botões, espelho atrás
    bx(1.2, 1.99, 0, 0.08, 1.35, 2.2, DK, DK); bx(1.2, 1.99, 0.08, 0.86, 1.35, 2.2, WHT, WHT2); bx(1.2, 1.99, 0.86, 0.89, 1.35, 2.2, hex('#1c1c1e'), hex('#1c1c1e'));
    bx(1.17, 1.2, 0.22, 0.62, 1.45, 2.1, hex('#1e2a33'), hex('#1e2a33')); bx(1.17, 1.2, 0.62, 0.66, 1.45, 2.1, WHT2, WHT2); bx(1.11, 1.15, 0.68, 0.71, 1.48, 2.07, INOX, INOX2);   // porta do forno e puxador
    for (let k = 0; k < 4; k++) { const v = 1.48 + k * 0.19; bx(1.15, 1.2, 0.76, 0.82, v, v + 0.06, DK, DK); }                                             // botões
    for (const [a, b] of [[1.4, 1.55], [1.4, 2.0], [1.8, 1.55], [1.8, 2.0]]) { bx(a - 0.07, a + 0.07, 0.89, 0.9, b - 0.07, b + 0.07, hex('#4a4a4c'), hex('#4a4a4c')); bx(a - 0.1, a + 0.1, 0.9, 0.915, b - 0.01, b + 0.01, DK, DK); bx(a - 0.01, a + 0.01, 0.9, 0.915, b - 0.1, b + 0.1, DK, DK); }   // bocas e grades
    bx(1.93, 1.99, 0.89, 1.05, 1.35, 2.2, WHT, WHT2);
    const pu = 1.58, pv = 1.77, PI2 = shd(INOX, 0.85); bx(pu - 0.17, pu + 0.17, 0.915, 0.935, pv - 0.17, pv + 0.17, INOX, PI2); bx(pu - 0.17, pu + 0.17, 0.935, 1.12, pv - 0.17, pv - 0.15, INOX, PI2); bx(pu - 0.17, pu + 0.17, 0.935, 1.12, pv + 0.15, pv + 0.17, INOX, PI2); bx(pu - 0.17, pu - 0.15, 0.935, 1.12, pv - 0.15, pv + 0.15, INOX, PI2); bx(pu + 0.15, pu + 0.17, 0.935, 1.12, pv - 0.15, pv + 0.15, INOX, PI2);   // panela (oca)
    bx(pu - 0.32, pu - 0.17, 1.06, 1.09, pv - 0.02, pv + 0.02, DK, DK);   // cabo
    flat(pu - 0.15, pu + 0.15, pv - 0.15, pv + 0.15, 1.08, hex('#c9dfe6'), F_WATER);
    for (const [du, dv, a] of [[-0.06, -0.05, 0.3], [0.05, 0.02, 1.4], [-0.02, 0.08, 2.2], [0.07, -0.08, 0.9]]) { const p = P(T, pu + du, 1.075, pv + dv); box(Bt(pu, pv), frame(p[0], p[1], p[2], a), -0.065, 0.065, -0.012, 0.014, -0.016, 0.016, hex('#c8644a'), hex('#a94f3a')); }   // salsichas
    // bancada com cuba e torneira, portas embaixo; armário do mesmo tamanho na parede, em cima
    const ku0 = -2.37, ku1 = -1.46, kv0 = 0.18, kv1 = 3.59, sv0 = 1.45, sv1 = 2.1, su0 = -2.2, su1 = -1.62;
    bx(ku0, ku1 - 0.03, 0, 0.86, kv0, kv1, WOOD, WOOD2); bx(ku1 - 0.03, ku1, 0, 0.08, kv0, kv1, DK, DK);
    for (let v = kv0; v < kv1 - 0.1; v += (kv1 - kv0) / 6) { bx(ku1 - 0.03, ku1 - 0.01, 0.1, 0.84, v + 0.02, v + (kv1 - kv0) / 6 - 0.02, shd(WOOD, 1.06), WOOD2); bx(ku1 - 0.01, ku1 + 0.02, 0.7, 0.74, v + 0.08, v + 0.2, INOX, INOX2); }   // portas e puxadores
    bx(ku0, ku1 + 0.02, 0.86, 0.9, kv0, sv0, GRT, GRT); bx(ku0, ku1 + 0.02, 0.86, 0.9, sv1, kv1, GRT, GRT); bx(ku0, su0, 0.86, 0.9, sv0, sv1, GRT, GRT); bx(su1, ku1 + 0.02, 0.86, 0.9, sv0, sv1, GRT, GRT);   // tampo de granito com o furo da cuba
    bx(su0, su1, 0.66, 0.68, sv0, sv1, INOX2, INOX2); bx(su0, su1, 0.68, 0.9, sv0, sv0 + 0.02, INOX, INOX); bx(su0, su1, 0.68, 0.9, sv1 - 0.02, sv1, INOX, INOX); bx(su0, su0 + 0.02, 0.68, 0.9, sv0, sv1, INOX, INOX); bx(su1 - 0.02, su1, 0.68, 0.9, sv0, sv1, INOX, INOX);   // cuba
    bx(-2.33, -2.27, 0.9, 1.22, 1.745, 1.805, INOX, INOX2); bx(-2.3, -1.92, 1.18, 1.22, 1.755, 1.795, INOX, INOX2); bx(-1.95, -1.91, 1.09, 1.19, 1.755, 1.795, INOX, INOX2); bx(-2.3, -2.2, 1.24, 1.27, 1.7, 1.86, INOX, INOX2);   // torneira com bica e alavanca
    bx(ku0, -2.02, 1.55, 2.25, kv0, kv1, WHT, WHT2);   // armário de parede
    for (let v = kv0; v < kv1 - 0.1; v += (kv1 - kv0) / 6) { bx(-2.02, -2.0, 1.57, 2.23, v + 0.015, v + (kv1 - kv0) / 6 - 0.015, shd(WHT, 0.97), WHT2); bx(-2.0, -1.97, 1.6, 1.66, v + 0.08, v + 0.2, INOX, INOX2); }
    // vasos sanitários (caixa encostada na parede)
    const toilet = (u, v, a) => { const p = P(T, u, 0, v), Tt = frame(p[0], H, p[2], a), Bb = Bt(u, v); box(Bb, Tt, -0.3, 0.18, 0, 0.4, -0.19, 0.19, WHT, WHT2); box(Bb, Tt, -0.28, 0.16, 0.4, 0.43, -0.17, 0.17, hex('#e8e8e4'), WHT2); box(Bb, Tt, 0.18, 0.34, 0.3, 0.78, -0.2, 0.2, WHT, WHT2); };
    const basin = (u, v, a) => { const p = P(T, u, 0, v), Tt = frame(p[0], H, p[2], a), Bb = Bt(u, v); box(Bb, Tt, -0.1, 0.06, 0, 0.72, -0.08, 0.08, WHT, WHT2); box(Bb, Tt, -0.3, 0.12, 0.72, 0.85, -0.25, 0.25, WHT, WHT2); box(Bb, Tt, -0.26, 0.05, 0.8, 0.851, -0.2, 0.2, hex('#dfe8ec'), hex('#dfe8ec'));
      box(Bb, Tt, 0.03, 0.08, 0.85, 1.0, -0.02, 0.02, INOX, INOX2); box(Bb, Tt, -0.1, 0.08, 0.96, 1.0, -0.02, 0.02, INOX, INOX2); box(Bb, Tt, 0.12, 0.14, 1.15, 1.7, -0.25, 0.25, hex('#c7d6de'), hex('#c7d6de')); };   // pia de coluna, torneira e espelho
    toilet(1.18, 6.7, 0); basin(-2.15, 6.3, Math.PI);   // banheiro do fundo da cozinha: vaso na parede da esquerda, pia na da direita (de quem entra)
    bx(-2.3, -1.2, 0.06, 0.1, 7.1, 8.1, hex('#9fb3c2'), hex('#9fb3c2')); bx(-1.8, -1.7, 1.9, 2.1, 8.0, 8.1, INOX, INOX);   // box com chuveiro no fundo
    toilet(-3.4, 4.32, Math.PI / 2); toilet(-5.4, 4.32, Math.PI / 2);   // os 2 banheiros do lado da sauna: caixa na parede do fundo
    // sauna: forno com pedras no canto e banco de madeira em 2 degraus ao longo da parede (embaixo e em cima)
    bx(-7.6, -6.6, 0, 0.8, 3.64, 4.68, hex('#3a3a3c'), hex('#2e2e30')); for (let k = 0; k < 9; k++) { const c = jit2(hex('#8c8478'), 0.3), a = -7.5 + (k % 3) * 0.3, b = 3.75 + Math.floor(k / 3) * 0.3; bx(a, a + 0.25, 0.8, 0.95 + r() * 0.08, b, b + 0.25, c, c); }
    bx(-8.83, -8.3, 0, 0.95, 0.2, 4.68, SA2, SA2); bx(-8.3, -7.82, 0, 0.47, 0.2, 4.68, SA2, SA2);   // degraus (alto junto à parede, baixo na frente)
    for (let k = 0; k < 4; k++) { bx(-8.83 + k * 0.13, -8.83 + k * 0.13 + 0.11, 0.95, 0.98, 0.2, 4.68, SA, SA2); bx(-8.3 + k * 0.12, -8.3 + k * 0.12 + 0.1, 0.47, 0.5, 0.2, 4.68, SA, SA2); }   // ripas dos assentos
    maskRect(T, -8.83, -7.82, 0.2, 4.68); maskRect(T, -7.6, -6.6, 3.64, 4.68);   // banco e forno da sauna
    maskRect(T, 2.27, 2.95, 0.5, 2.8); maskRect(T, 6.75, 8.8, 0.2, 1.65); maskRect(T, 1.15, 1.99, 1.35, 3.09); maskRect(T, -2.37, -1.46, 0.18, 3.59);   // sofá, cama, geladeira+fogão, bancada
    maskRect(T, 0.9, 1.5, 6.45, 6.95); maskRect(T, -2.3, -1.85, 6.05, 6.55); maskRect(T, -3.6, -3.2, 4.0, 4.7); maskRect(T, -5.6, -5.2, 4.0, 4.7);   // vasos e pia dos banheiros
    flat(-8.82, -6.6, 0.1, 4.7, 0.07, hex('#a47c50'), F_PLAIN); }
  // cobertura de fora a fora na frente da casa (com a mesa amarela de escola e as cadeiras dobráveis em frente à janela da cozinha)
  { const vv0 = -2.2, WD = hex('#6e4b30'), WD2 = hex('#5c3e27'), SL = hex('#4f5650'), SL2 = hex('#444a45'), YE = hex('#e8c235'), YE2 = hex('#c9a62a');
    flat(U1 - 0.2, U0 + 0.2, vv0, 0, 0.05, hex('#7d7a72'), F_PLAIN);
    for (let u = U0; u >= U1 - 0.01; u -= (U0 - U1) / 5) wall(u - 0.1, u + 0.1, vv0 - 0.1, vv0 + 0.1, 2.45, WD, WD2);
    bx(U1 - 0.4, U0 + 0.4, 2.45, 2.6, vv0 - 0.4, 0.1, hex('#9a4d36'), hex('#7e3f2c'));
    { const LW = 0.16; bx(U1 - 0.02, U1 + LW, 0, 1.0, vv0, -0.05, BR, BR2); bx(U1 - 0.02, U1 + LW, 1.0, 2.45, vv0, -0.05, WH, WH2); maskRect(T, U1 - 0.02, U1 + LW, vv0, 0); }   // lateral (ponta da sauna): parede normal
    { const L1 = U1 + (U0 - U1) / 5; bx(U1, L1, 0, 1.2, vv0 - 0.06, vv0 + 0.06, SL, SL2); maskRect(T, U1, L1, vv0 - 0.06, vv0 + 0.06);   // frente, da ponta até o 1º pilar: ardósia embaixo e treliça de madeira em cima
      for (let u = U1 + 0.2; u < L1 - 0.05; u += 0.4) bx(u, u + 0.06, 1.2, 2.45, vv0 - 0.04, vv0 + 0.04, WD, WD2); for (let y = 1.3; y < 2.45; y += 0.3) bx(U1, L1, y, y + 0.05, vv0 - 0.04, vv0 + 0.04, WD, WD2); }
    const tu = -3.0, tv = -1.05; bx(tu - 0.75, tu + 0.75, 0.72, 0.76, tv - 0.42, tv + 0.42, YE, YE2); for (const [a, b] of [[-0.7, -0.37], [0.7, -0.37], [-0.7, 0.37], [0.7, 0.37]]) bx(tu + a - 0.02, tu + a + 0.02, 0, 0.72, tv + b - 0.02, tv + b + 0.02, YE2, YE2);
    const chair = (u, v, a) => { const Tc = frame(cx + u, H, cz + v, a), Bc = Bt(u, v); box(Bc, Tc, -0.22, 0.22, 0.44, 0.48, -0.2, 0.2, YE, YE2); box(Bc, Tc, -0.22, 0.22, 0.5, 0.88, 0.18, 0.21, YE, YE2); for (const sx of [-0.2, 0.2]) { beam(Bc, P(Tc, sx, 0, -0.2), P(Tc, sx, 0.88, 0.2), 0.025, YE2); beam(Bc, P(Tc, sx, 0, 0.2), P(Tc, sx, 0.46, -0.15), 0.025, YE2); } };
    chair(tu - 1.05, tv, Math.PI / 2); chair(tu + 1.05, tv, -Math.PI / 2); chair(tu - 0.4, tv - 0.75, Math.PI); chair(tu + 0.4, tv - 0.75, Math.PI);
    maskRect(T, tu - 0.8, tu + 0.8, tv - 0.45, tv + 0.45);
    // muretinhas baixas na borda da cobertura: da parede da ponta da sauna até o 2º pilar, e de depois da janela da cozinha até o lado da janela do quarto
    const step = (U0 - U1) / 5, low = (a, b) => { bx(Math.min(a, b), Math.max(a, b), 0, 0.55, vv0 - 0.1, vv0 + 0.1, BR, BR2); bx(Math.min(a, b) - 0.02, Math.max(a, b) + 0.02, 0.55, 0.6, vv0 - 0.13, vv0 + 0.13, CON, CON2); maskRect(T, Math.min(a, b), Math.max(a, b), vv0 - 0.1, vv0 + 0.1); };
    low(U1 + step + 0.1, U1 + 2 * step - 0.1); low(0.3, U0 + 0.1);   // uma só abertura, em frente à janela da cozinha
    bx(U0 - 0.1, U0 + 0.1, 0, 0.55, vv0, 0, BR, BR2); bx(U0 - 0.13, U0 + 0.13, 0.55, 0.6, vv0, 0, CON, CON2); maskRect(T, U0 - 0.1, U0 + 0.1, vv0, 0); }   // e dá a volta até a parede do quarto
  const ROOF = { y0: HH, y1: HH + 1.3, u0: U1 - 0.45, u1: U0 + 0.45, v0: -0.3, v1: VB + 0.4, b: { u0: -2.7, u1: 1.9, v1: VX + 0.4 } };
  GLASSIFY = false;
  // ---- área coberta da churrasqueira atrás da casa, mesa de madeira com bancos
  { const v0 = 11, v1 = 16, WD = hex('#6e4b30'), WD2 = hex('#5c3e27'), TB = hex('#8a6440'), TB2 = hex('#76542f');
    flat(-5, 5, v0, v1, 0.05, hex('#8a8478'), F_PLAIN);
    for (const [u, v] of [[-4.8, v0 + 0.1], [4.8, v0 + 0.1], [-4.8, v1 - 0.1], [4.8, v1 - 0.1]]) wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 2.6, WD, WD2);
    for (let k = 0; k < 6; k++) { const y = 2.6 + k * 0.12, a = k * 0.32; bx(-5.5 + a * 0.1, 5.5 - a * 0.1, y, y + 0.12, v0 - 0.5 + a, v1 + 0.5 - a, k % 2 ? hex('#a4523a') : hex('#8a4330'), hex('#7e3f2c')); }
    wall(-2.2, 2.2, v1 - 0.8, v1 - 0.1, 0.95, BR, BR2); bx(-2.2, 2.2, 0.95, 1.0, v1 - 0.8, v1 - 0.1, CON, CON2); bx(-1.6, 1.6, 1.0, 1.6, v1 - 0.6, v1 - 0.1, BR, BR2);
    bx(-1.3, 1.3, 1.0, 1.04, v1 - 0.75, v1 - 0.55, hex('#3a3a3a'), hex('#3a3a3a')); bx(-0.4, 0.4, 1.6, 3.6, v1 - 0.5, v1 - 0.1, BR, BR2);
    bx(-1.6, 1.6, 0.74, 0.8, 12.6, 13.6, TB, TB2); for (const a of [-1.3, 1.3]) bx(a - 0.06, a + 0.06, 0, 0.74, 12.7, 13.5, TB2, TB2); maskRect(T, -1.6, 1.6, 12.6, 13.6); maskRect(T, -1.6, 1.6, 12.05, 12.35); maskRect(T, -1.6, 1.6, 13.85, 14.15);
    for (const v of [12.2, 14.0]) { bx(-1.6, 1.6, 0.42, 0.46, v - 0.15, v + 0.15, TB, TB2); for (const a of [-1.3, 1.3]) bx(a - 0.05, a + 0.05, 0, 0.42, v - 0.1, v + 0.1, TB2, TB2); } }
  // ---- vegetação no fundo e paredão de rocha
  for (let k = 0; k < 16; k++) { const u = -15 + r() * 30, v = 19 + r() * 12; if (nearCreek(u, v, creekIn, 1.8)) continue; tree(Bt(u, v), cx + u, cz + v, k % 3 === 0 ? 3 : 1 + (k % 2), 0.8 + r() * 0.5, true); }
  for (let k = 0; k < 22; k++) { const u = -16 + r() * 32, v = 18 + r() * 14, s_ = 0.5 + r() * 0.6; if (nearCreek(u, v, creekIn, 1.4)) continue; bx(u - s_, u + s_, 0, s_ * 1.3, v - s_, v + s_, jit2(HEDGE, 0.2), HEDGE2, F_TEX); }
  for (let u = -22; u < 22; u += 2.2) { const base = 32.5 + r() * 1.5; let y = 0;
    for (let k = 0; k < 5; k++) { const h = 2 + r() * 3.5, ins = k * (0.35 + r() * 0.3), c = jit2(hex('#7d7a74'), 0.18); bx(u - 0.3 + r() * 0.3, u + 2.5 - r() * 0.3, y, y + h, base + ins, 40, c, shd(c, 0.82)); y += h; if (y > 11 + r() * 5) break; } }
  maskRect(T, -24, 24, 32.5, 40);
  // ---- estradinha de terra na frente do sítio e o ponto de ônibus do OUTRO lado da rua (o ônibus passa no sentido -u e para do lado de lá)
  const DIRT = hex('#9b7b57'), DIRT2 = hex('#8c6e4c');
  for (let u = -80; u < 80; u += 2) { const q = [[u, -44.5], [u + 2, -44.5], [u + 2, -38.5], [u, -38.5]].map(([a, b]) => { const p = P(T, a, 0, b); return [p[0], groundAt(p[0], p[2]) + 0.05, p[2]]; }); Bt(u, -41.5).quad(q[0], q[1], q[2], q[3], UP, (u / 2) % 2 ? DIRT : DIRT2, F_TEX); }
  { const OR = hex('#d9682a'), us = 8, vs = -46.0, g = gy(us, vs); for (const du of [-1.4, 1.4]) bx(us + du - 0.06, us + du + 0.06, g - 0.2, g + 2.4, vs - 0.06, vs + 0.06, OR, OR);
    bx(us - 1.9, us + 1.9, g + 2.4, g + 2.55, vs - 0.5, vs + 0.9, OR, OR); bx(us - 1.2, us + 1.2, g + 0.45, g + 0.52, vs - 0.05, vs + 0.35, hex('#8a5a32'), hex('#8a5a32'));
    maskRect(T, us - 1.5, us + 1.5, vs - 0.1, vs + 0.1);
    const sp = P(T, us, 0, -45.3); BUS_STOPS.push({ x: sp[0], z: sp[2], kind: 'serrinha' }); }
  // a Serrinha fica isolada: mata fechada em volta e só se entra/sai de ônibus (a estrada atravessa a mata)
  for (let k = 0; k < 60; k++) { const side = k % 3, t = r(); let u, v;
    if (side === 0) { u = -34 + t * 68; v = -49.5 - r() * 5; if (Math.abs(u - 8) < 4) continue; } else if (side === 1) { u = -21 - r() * 9; v = -48 + t * 82; } else { u = 21 + r() * 9; v = -48 + t * 82; }
    if (v > -47 && v < -37 && Math.abs(u) > 20) continue; tree(Bt(u, v), cx + u, cz + v, 1 + (k % 3), 0.9 + r() * 0.6, false); }
  maskRect(T, -36, 36, -52, -50.5); maskRect(T, -36, -34.5, -52, 41); maskRect(T, 34.5, 36, -52, 41); maskRect(T, -36, 36, 32.5, 41);   // cerca invisível em volta da mata
  // terreno do vale e dos morros em volta (malha própria) e mata nos morros
  { const G1 = hex('#5a8a3a'), G2 = hex('#4f7d33'), F1 = hex('#3a6630'), F2 = hex('#30582a'), RK = hex('#7d7a74');
    const cell = (u0, v0, s_) => { const p = [[u0, v0], [u0 + s_, v0], [u0 + s_, v0 + s_], [u0, v0 + s_]].map(([a, b]) => [cx + a, groundAt(cx + a, cz + b), cz + b]);
      const hgt = (p[0][1] + p[2][1]) / 2 - H, sl = Math.abs(p[2][1] - p[0][1]) / s_, c = hgt > 30 && sl > 0.9 ? RK : hgt > 3 ? ((Math.floor(u0 / s_) + Math.floor(v0 / s_)) % 2 ? F1 : F2) : ((Math.floor(u0 / s_) + Math.floor(v0 / s_)) % 2 ? G1 : G2);
      Bt(u0 + s_ / 2, v0 + s_ / 2).quad(p[0], p[3], p[2], p[1], UP, c, F_TEX); };
    for (let u = -400; u < 400; u += 8) for (let v = -400; v < 400; v += 8) { if (Math.abs(u + 4) < 104 && v + 4 > -64 && v + 4 < 48) { for (let a = 0; a < 8; a += 4) for (let b = 0; b < 8; b += 4) cell(u + a, v + b, 4); } else cell(u, v, 8); }
    for (let k = 0; k < 260; k++) { const a = r() * Math.PI * 2, d = 60 + r() * 220, u = Math.cos(a) * d * 1.2, v = Math.sin(a) * d; if (Math.abs(u) < 100 && v > -60 && v < 45) continue; if (Math.abs(u) > 395 || Math.abs(v) > 395) continue;
      tree(Bt(u, v), cx + u, cz + v, 1 + (k % 3), 1.0 + r() * 0.9, false); } }
  { const TS_ = frame(SITIO_C[0], 0, SITIO_C[1], 0);   // Serrinha: sem tufos na piscina, no riacho, na estrada de terra, na fogueira e na casa
    for (const [u0, u1, v0, v1] of [[-16.2, -8.6, -25.2, -4.8], [-100, 100, -45.5, -37.5], [-9.6, 9.6, -0.6, 8.6], [-4, 6, 9.5, 17]]) NOGRASS.push({ t: 'r', T: TS_, u0, u1, v0, v1 });
    NOGRASS.push({ t: 'c', x: SITIO_C[0] - 0.5, z: SITIO_C[1] - 15.2, r: 1.6 }); }
  SITIO_DATA = { T, H, roof: ROOF, house: [U1, U0, 0, VB, -2.37, 1.54, VX], road: { a: P(T, 80, 0, -42.8), b: P(T, -80, 0, -42.8) } };
}
