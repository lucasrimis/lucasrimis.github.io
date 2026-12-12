// ---------------- trees ----------------
function tree(B, x, z, kind, s, castMask) {
  const r = rngFor(x, z, 7);
  const T = frame(x, groundAt(x, z) - 0.2, z, r() * Math.PI);
  const leaf = jit(pick(LEAF, r), r, 0.1), leaf2 = jit(leaf, r, 0.12), trunk = jit(C.trunk, r, 0.1);
  if (kind === 3) {
    const h = 6.5 * s, lean = (r() - 0.5) * 0.8;
    box(B, T, -0.2, 0.2, 0, h * 0.5, -0.2, 0.2, trunk, trunk);
    box(B, T, -0.18 + lean * 0.5, 0.18 + lean * 0.5, h * 0.5, h, -0.18, 0.18, trunk, trunk);
    const top = P(T, lean * 0.5, h, 0);
    const pc = jit(hex('#4f9a3a'), r, 0.1);
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * Math.PI * 2 + r(), L = 3.2 * s, cx = Math.cos(a), cz = Math.sin(a);
      const mid = [top[0] + cx * L * 0.55, top[1] + 0.5, top[2] + cz * L * 0.55], tip = [top[0] + cx * L, top[1] - 1.4 * s, top[2] + cz * L];
      const wx = -cz * 0.45, wz = cx * 0.45;
      B.quad([top[0] - wx * 0.4, top[1], top[2] - wz * 0.4], [mid[0] - wx, mid[1], mid[2] - wz], [mid[0] + wx, mid[1], mid[2] + wz], [top[0] + wx * 0.4, top[1], top[2] + wz * 0.4], UP, pc, F_TEX);
      B.quad([mid[0] - wx, mid[1], mid[2] - wz], [tip[0], tip[1], tip[2]], [tip[0], tip[1], tip[2]], [mid[0] + wx, mid[1], mid[2] + wz], faceN([mid[0] - wx, mid[1], mid[2] - wz], tip, [mid[0] + wx, mid[1], mid[2] + wz], true), pc, F_TEX);
    }
    box(B, T, -0.35 + lean * 0.5, 0.35 + lean * 0.5, h - 0.4, h + 0.2, -0.35, 0.35, hex('#6b5a2a'), hex('#6b5a2a'));
    if (castMask) maskCircle(x, z, 0.3);
    return;
  }
  if (kind === 1) {
    const h = 2.4 * s;
    box(B, T, -0.2 * s, 0.2 * s, 0, h, -0.2 * s, 0.2 * s, trunk, trunk);
    box(B, T, -1.3 * s, 1.3 * s, h * 0.8, h * 0.8 + 1.6 * s, -1.3 * s, 1.3 * s, leaf, leaf);
    box(B, T, -0.95 * s, 0.95 * s, h * 0.8 + 1.6 * s, h * 0.8 + 3.0 * s, -0.95 * s, 0.95 * s, leaf2, leaf2);
    box(B, T, -0.5 * s, 0.5 * s, h * 0.8 + 3.0 * s, h * 0.8 + 3.9 * s, -0.5 * s, 0.5 * s, leaf, leaf);
  } else if (kind === 2) {
    const h = 2.2 * s;
    box(B, T, -0.35 * s, 0.35 * s, 0, h + 0.5, -0.35 * s, 0.35 * s, trunk, trunk);
    box(B, T, -2.6 * s, 2.6 * s, h, h + 1.7 * s, -2.2 * s, 2.2 * s, leaf, leaf);
    const ou = (r() - 0.5) * 1.6 * s, ov = (r() - 0.5) * 1.6 * s;
    box(B, T, ou - 1.6 * s, ou + 1.6 * s, h + 1.7 * s, h + 2.6 * s, ov - 1.4 * s, ov + 1.4 * s, leaf2, leaf2);
  } else {
    const h = 2.0 * s;
    const c1 = kind === 4 ? jit(pick(IPE, r), r, 0.08) : leaf, c2 = kind === 4 ? jit(c1, r, 0.1) : leaf2;
    box(B, T, -0.25 * s, 0.25 * s, 0, h + 0.4, -0.25 * s, 0.25 * s, trunk, trunk);
    box(B, T, -1.7 * s, 1.7 * s, h, h + 2.2 * s, -1.7 * s, 1.7 * s, c1, c1);
    box(B, T, -1.1 * s, 1.1 * s, h + 2.2 * s, h + 3.1 * s, -1.1 * s, 1.1 * s, c2, c2);
    if (r() < 0.5) { const su = (r() < 0.5 ? -1 : 1) * 1.5 * s; box(B, T, su - 0.8 * s, su + 0.8 * s, h + 0.6 * s, h + 1.8 * s, -0.8 * s, 0.8 * s, c2, c2); }
  }
  if (castMask) maskCircle(x, z, 0.35 * s);
}
await LOADY(75, 'Plantando as árvores');   // tela de carregamento: atualiza e deixa a tela respirar
for (const t of W.trees) tree(chunkB(t[0], t[1]), t[0], t[1], t[2], t[3], true);
// praça do alto do bairro (ilha da rotatória): no lugar da árvore, um banco de madeira de dois lados com encosto no meio
let BENCH = null;
for (const a of W.areas) if (a.t === 'island') {
  const [cx, cz] = centroid(a.pts), ba = 0.35, gy = groundAt(cx, cz), T = frame(cx, gy, cz, ba), B = chunkB(cx, cz);
  const WD = hex('#9a6a3e'), WD2 = hex('#86592f'), WD3 = hex('#7a4f2a'), IR = hex('#3a3a3c'), L = 1.15, SY = 0.46;
  for (const u of [-L + 0.15, 0, L - 0.15]) {   // pés de ferro (em A, um de cada lado) + travessa
    box(B, T, u - 0.05, u + 0.05, -0.2, SY - 0.06, -0.5, -0.42, IR, IR); box(B, T, u - 0.05, u + 0.05, -0.2, SY - 0.06, 0.42, 0.5, IR, IR);
    box(B, T, u - 0.05, u + 0.05, SY - 0.1, SY - 0.05, -0.55, 0.55, IR, IR);
    box(B, T, u - 0.04, u + 0.04, SY - 0.05, 0.98, -0.04, 0.04, IR, IR);   // poste do encosto
  }
  for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { const v0 = 0.1 + k * 0.155, c = k % 2 ? WD2 : WD;   // assento: 3 ripas de cada lado
    box(B, T, -L, L, SY - 0.05, SY, Math.min(sg * v0, sg * (v0 + 0.13)), Math.max(sg * v0, sg * (v0 + 0.13)), c, WD3); }
  for (const [y0, c] of [[0.56, WD], [0.72, WD2], [0.88, WD]]) box(B, T, -L, L, y0, y0 + 0.11, -0.045, 0.045, c, WD3);   // encosto no meio, serve dos dois lados
  maskRect(T, -L, L, -0.55, 0.55);
  const spot = (u, v) => P(T, u, 0, v);
  BENCH = { T, a: ba, seatY: gy + SY, spots: [], tape: null };
  for (const u of [-0.55, 0.55]) for (const sg of [-1, 1]) { const p = spot(u, sg * 0.2), st = spot(u, sg * 1.05); BENCH.spots.push({ x: p[0], z: p[2], a: ba + sg * Math.PI / 2, sx: st[0], sz: st[2] }); }
  const tp = spot(L + 1.4, 0); BENCH.tape = [tp[0], tp[2], ba];   // fita ao lado do banco
  // ---- pracinha (como nas fotos da rua): meio-fio de blocos brancos, caminhos de brita com bordas brancas até o banco no meio,
  // caixa de areia com balanço, caixa de areia redonda (anel duplo) com gangorra e escorregador, floreira comprida, base de concreto,
  // pilar branco e azul do relógio de luz com o poste azul alto, palmeirinhas e árvores novas com gaiola de proteção
  {
    const WHT = hex('#eef0ec'), WHT2 = hex('#d9dcd6'), GRV = hex('#8f8b84'), GRV2 = hex('#9c978f'), SAND = hex('#e2d3ae'), SAND2 = hex('#d6c59d'), DIRT = hex('#8e6c4c'), BLU = hex('#2f5fa8');
    const gw = (u, v) => { const p = P(T, u, 0, v); return [p[0], groundAt(p[0], p[2]), p[2]]; };
    const inIsl = (u, v) => { const p = P(T, u, 0, v); return inPoly(p[0], p[2], a.pts) && polyEdgeDist(p[0], p[2], a.pts) > 0.6; };
    const flat = (u0, v0, u1, v1, u2, v2, u3, v3, dy, c) => { const q = (u, v) => { const g = gw(u, v); return [g[0], g[1] + dy, g[2]]; }; B.quad(q(u0, v0), q(u1, v1), q(u2, v2), q(u3, v3), UP, c, F_TEX); };
    // meio-fio de blocos brancos em volta da ilha
    for (let i = 0; i < a.pts.length; i++) { const p0 = a.pts[i], p1 = a.pts[(i + 1) % a.pts.length], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.round(L / 0.9)), ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = p0[0] + (p1[0] - p0[0]) * t, z = p0[1] + (p1[1] - p0[1]) * t, Tb = frame(x, groundAt(x, z), z, ang), l = L / n / 2 - 0.03;
        box(B, Tb, -l, l, -0.1, 0.22, -0.13, 0.13, k % 3 ? WHT : WHT2, WHT2); } }
    // caminhos de brita (sinuosos) com bordinha branca dos dois lados
    const path = (pts, w, fromPlaza) => {
      for (let i = 0; i < pts.length - 1; i++) { { const A = P(T, pts[i][0], 0, pts[i][1]), Bq = P(T, pts[i + 1][0], 0, pts[i + 1][1]); NOGRASS.push({ t: 's', a: [A[0], A[2]], b: [Bq[0], Bq[2]], r: w / 2 + 0.25 }); }
        const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1, nu = -dv / l * w / 2, nv = du / l * w / 2;
        flat(u0 - nu, v0 - nv, u1 - nu, v1 - nv, u1 + nu, v1 + nv, u0 + nu, v0 + nv, 0.05, i % 2 ? GRV : GRV2);
        if (fromPlaza && i === 0) continue;   // o primeiro pedaço entra no largo: sem bordinha (fica a abertura no anel)
        for (const s of [-1, 1]) { const p = gw((u0 + u1) / 2 + s * nu * 1.08, (v0 + v1) / 2 + s * nv * 1.08), Tb = frame(p[0], p[1], p[2], Math.atan2(P(T, u1, 0, v1)[2] - P(T, u0, 0, v0)[2], P(T, u1, 0, v1)[0] - P(T, u0, 0, v0)[0]));
          box(B, Tb, -l / 2 - 0.04, l / 2 + 0.04, -0.05, 0.14, -0.08, 0.08, WHT, WHT2); } } };
    // largo de brita do banco (raio RP) com anel de pedrinhas brancas, aberto onde cada caminho chega; os caminhos saem retos do largo e depois serpenteiam
    { const c0 = P(T, 0, 0, 0); NOGRASS.push({ t: 'c', x: c0[0], z: c0[2], r: 3.2 }); }
    const RP = 2.8, PW = 1.5, PATHS = [[-Math.PI / 2, 1.4, 1], [0.15, 1.1, -1], [Math.PI - 0.2, 1.2, 1], [1.5, 0.7, -1]];
    const wiggle = (ang, amp, sg) => { const out = []; for (let s = RP - 0.35; s < 30; s += 0.9) { const t = Math.max(0, s - RP), off = sg * amp * Math.sin(t * 0.3) * sstep(0, 3, t), u = Math.cos(ang) * s - Math.sin(ang) * off, v = Math.sin(ang) * s + Math.cos(ang) * off;
      out.push([u, v]); if (!inIsl(u, v)) break; } return out; };
    for (let k = 0; k < 20; k++) { const a0 = k / 20 * Math.PI * 2, a1 = (k + 1) / 20 * Math.PI * 2; flat(0, 0, Math.cos(a0) * RP, Math.sin(a0) * RP, Math.cos(a1) * RP, Math.sin(a1) * RP, Math.cos(a1) * 0.01, Math.sin(a1) * 0.01, 0.05, k % 2 ? GRV : GRV2); }
    { const gap = (PW / 2 + 0.22) / RP, n = 40;   // anel de pedra branca em volta do largo, com as aberturas dos caminhos
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
        if (PATHS.some(([ang]) => { let d = Math.abs(am - ang) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); return d < gap; })) continue;
        const r = RP + 0.08, p = gw(Math.cos(am) * r, Math.sin(am) * r), q0 = P(T, Math.cos(a0) * r, 0, Math.sin(a0) * r), q1 = P(T, Math.cos(a1) * r, 0, Math.sin(a1) * r), Tb = frame(p[0], p[1], p[2], Math.atan2(q1[2] - q0[2], q1[0] - q0[0])), l = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) / 2 + 0.02;
        box(B, Tb, -l, l, -0.05, 0.14, -0.08, 0.08, WHT, WHT2); } }
    for (const [ang, amp, sg] of PATHS) path(wiggle(ang, amp, sg), PW, true);
    // caixa de areia retangular (muretinha branca) com o balanço colorido
    const sandRect = (cu, cv, w, d, ang) => { const Ts = { o: P(T, cu, 0, cv), ax: [T.ax[0] * Math.cos(ang) + T.az[0] * Math.sin(ang), 0, T.ax[2] * Math.cos(ang) + T.az[2] * Math.sin(ang)], ay: [0, 1, 0], az: [T.az[0] * Math.cos(ang) - T.ax[0] * Math.sin(ang), 0, T.az[2] * Math.cos(ang) - T.ax[2] * Math.sin(ang)] };
      Ts.o[1] = groundAt(Ts.o[0], Ts.o[2]); box(B, Ts, -w / 2, w / 2, -0.2, 0.12, -d / 2, d / 2, SAND, SAND2); NOGRASS.push({ t: 'r', T: Ts, u0: -w / 2 - 0.3, u1: w / 2 + 0.3, v0: -d / 2 - 0.3, v1: d / 2 + 0.3 });
      for (const [a0, a1, b0, b1] of [[-w / 2 - 0.15, w / 2 + 0.15, -d / 2 - 0.15, -d / 2], [-w / 2 - 0.15, w / 2 + 0.15, d / 2, d / 2 + 0.15], [-w / 2 - 0.15, -w / 2, -d / 2, d / 2], [w / 2, w / 2 + 0.15, -d / 2, d / 2]]) box(B, Ts, a0, a1, -0.2, 0.38, b0, b1, WHT, WHT2);
      return Ts; };
    { const Ts = sandRect(-7.5, 7, 6.5, 4.2, 0.25), legs = [hex('#e3b62a'), hex('#d2402f'), hex('#2f8a3e'), hex('#2f5fa8')];
      pgSwing(B, Ts, 2.4, 2.3, [-1.0, 1.0], legs[0], BLU, hex('#1e1f22')); }
    // caixa de areia redonda (anel duplo, terra entre os anéis) com gangorra e escorregador
    { const cu = 7.5, cv = 6.5, R1 = 2.9, R2 = 3.5, n = 22, C0 = gw(cu, cv), _ng = NOGRASS.push({ t: 'c', x: gw(cu, cv)[0], z: gw(cu, cv)[2], r: R2 + 0.35 }), Tc = { o: [C0[0], C0[1], C0[2]], ax: T.ax, ay: [0, 1, 0], az: T.az };
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, P_ = (r, a, y) => { const q = P(Tc, Math.cos(a) * r, 0, Math.sin(a) * r); return [q[0], groundAt(q[0], q[2]) + y, q[2]]; };   // acompanha o chão (a ilha fica numa encosta)
        B.quad(P_(R1 - 0.15, a0, 0.06), P_(R1 - 0.15, a1, 0.06), P_(0.01, a1, 0.06), P_(0.01, a0, 0.06), UP, k % 2 ? SAND : SAND2, F_TEX);
        B.quad(P_(R1, a0, 0.05), P_(R1, a1, 0.05), P_(R2, a1, 0.05), P_(R2, a0, 0.05), UP, DIRT, F_TEX);
        for (const [r, h] of [[R1, 0.38], [R2 + 0.1, 0.24]]) { const m = (a0 + a1) / 2, Tb = { o: P_(r, m, 0.02), ax: [-Math.sin(m) * T.ax[0] + Math.cos(m) * T.az[0], 0, -Math.sin(m) * T.ax[2] + Math.cos(m) * T.az[2]], ay: [0, 1, 0], az: [Math.cos(m) * T.ax[0] + Math.sin(m) * T.az[0], 0, Math.cos(m) * T.ax[2] + Math.sin(m) * T.az[2]] }, l = r * Math.PI / n + 0.02;
          box(B, Tb, -l, l, -0.35, h, -0.08, 0.08, WHT, WHT2); } }
      // gangorra: base azul e prancha vermelha inclinada com pegadores
      { const gS = gw(cu - 1.2, cv); Tc.o[1] = gS[1]; }
      pgSeesaw(B, yawChild(Tc, -1.2, 0, 0, 0), 2.7, 0.19, [BLU, hex('#c8452f'), hex('#a8382a'), hex('#e3b62a')]);
      // escorregador: escada e plataforma azuis, rampa amarela (a escada fica do lado de fora da caixa de areia)
      { const Fs = yawChild(Tc, 1.6, 0, 0.95, Math.PI); Fs.o[1] = groundAt(Fs.o[0], Fs.o[2]); pgSlide(B, Fs, 1.45, 1.45, [BLU, hex('#9aa0a6'), hex('#f0c52e'), hex('#e3b62a')]); } }
    // floreira comprida de concreto branco (com terra) e base quadrada de concreto
    { const g = gw(-3.5, -9.5), Tf = frame(g[0], g[1], g[2], 0.35 + 0.15); NOGRASS.push({ t: 'r', T: Tf, u0: -2.6, u1: 2.6, v0: -0.6, v1: 0.6 }); box(B, Tf, -2.4, 2.4, -0.1, 0.42, -0.4, 0.4, WHT, WHT2); box(B, Tf, -2.25, 2.25, 0.3, 0.44, -0.26, 0.26, DIRT, DIRT); maskRect(Tf, -2.4, 2.4, -0.4, 0.4); }
    { const g = gw(7.5, -7.5), Tq = frame(g[0], g[1], g[2], 0.35 - 0.2); NOGRASS.push({ t: 'r', T: Tq, u0: -1.4, u1: 1.4, v0: -1.2, v1: 1.2 }); box(B, Tq, -1.2, 1.2, -0.1, 0.16, -1.0, 1.0, WHT, WHT2); box(B, Tq, -0.45, 0.25, 0.16, 0.42, -0.3, 0.3, WHT2, WHT2); box(B, Tq, 0.35, 0.7, 0.16, 0.3, -0.2, 0.2, hex('#4a4d52'), hex('#4a4d52')); }
    // pilar do relógio de luz (branco com a base azul) e o poste azul alto ao lado (fica ao lado do balanço, como na rua)
    { const g = gw(-11.7, 5.9), Tp = frame(g[0], g[1], g[2], 0.35 + 0.25);   // do lado do balanço, na ponta da caixa de areia
      box(B, Tp, -0.3, 0.3, -0.1, 0.45, -0.3, 0.3, BLU, BLU); box(B, Tp, -0.28, 0.28, 0.45, 2.1, -0.28, 0.28, WHT, WHT2);
      box(B, Tp, 0.29, 0.31, 1.2, 1.6, -0.15, 0.15, hex('#9aa0a6'), hex('#9aa0a6')); box(B, Tp, 0.29, 0.31, 0.8, 1.0, -0.12, 0.12, hex('#6b6f74'), hex('#6b6f74'));
      box(B, Tp, -0.07, 0.07, 2.1, 7.2, -0.07, 0.07, BLU, BLU); maskRect(Tp, -0.32, 0.32, -0.32, 0.32); }
    // palmeirinhas baixas (folhas em leque) e árvores novas com gaiola de proteção
    const palm = (u, v) => { const g = gw(u, v), C = hex('#5f8f3a'), C2 = hex('#79a54a'), rr = rngFor(u * 7, v * 7, 3); for (let k = 0; k < 9; k++) { const an = k / 9 * Math.PI * 2 + rr(), L = 0.7 + rr() * 0.4; beam(B, [g[0], g[1] + 0.05, g[2]], [g[0] + Math.cos(an) * L, g[1] + 0.55 + rr() * 0.4, g[2] + Math.sin(an) * L], 0.05, k % 2 ? C : C2); } };
    for (const [u, v] of [[-12, -3], [-2, 13], [4, 12], [13, -6], [-9, -13], [2.2, -15.5], [14, 7], [-14.6, 6.2], [5, -12]]) if (inIsl(u, v)) palm(u, v);   // todas na grama, fora dos caminhos de brita
    const young = (u, v) => { const g = gw(u, v), Ty = frame(g[0], g[1], g[2], 0), BR = hex('#6b5440'), LF = hex('#8ab35a'), LF2 = hex('#a3c46d');
      box(B, Ty, -0.05, 0.05, 0, 2.6, -0.05, 0.05, BR, BR); for (const [x, y, z, s] of [[0.3, 2.5, 0.1, 0.45], [-0.3, 2.8, -0.2, 0.4], [0.1, 3.1, 0.3, 0.35], [-0.1, 2.3, -0.4, 0.3]]) box(B, Ty, x - s, x + s, y - s * 0.6, y + s * 0.6, z - s, z + s, LF, LF2);
      for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]) box(B, Ty, x - 0.015, x + 0.015, 0, 1.1, z - 0.015, z + 0.015, hex('#8a8d90'), hex('#8a8d90'));
      for (const y of [0.35, 0.75, 1.1]) for (const [x0, z0, x1, z1] of [[-0.22, -0.22, 0.22, -0.22], [0.22, -0.22, 0.22, 0.22], [0.22, 0.22, -0.22, 0.22], [-0.22, 0.22, -0.22, -0.22]]) beam(B, P(Ty, x0, y, z0), P(Ty, x1, y, z1), 0.01, hex('#8a8d90'));
      maskRect(Ty, -0.25, 0.25, -0.25, 0.25); };
    for (const [u, v] of [[3.2, 3.6], [-11.4, -0.8], [12.5, -2.5]]) if (inIsl(u, v)) young(u, v);   // a do oeste fica na grama, ao lado do caminho
  }
}

