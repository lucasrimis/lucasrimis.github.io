// ---------------- landmark: Parque de Exposições (Exapicor) ----------------
// Do outro lado da Av. Prof. Darcy Ribeiro. Posições do satélite (EXPO_R em 00-base), cores e jeitos do Street View 2026:
// galpões de baias (telha cinza, pilar de ferro, mureta branca), estacionamento coberto com frades brancos, galpão grande branco
// com portões azuis, casinha azul com a lua pintada, arena de areia com cerca de madeira, pátio de cascalho com ônibus escolares.
Object.assign(GLYPH, { D: ['110', '101', '101', '101', '110'], X: ['101', '101', '010', '101', '101'] });
{
  const CONC = hex('#bdb8ad'), CONC2 = hex('#aaa59a'), TEL = hex('#a7abae'), TEL2 = hex('#8e9295'), TELB = hex('#6f7275'), FERRO = hex('#5f6368'), FERRO2 = hex('#4e5156');
  const BR = hex('#eeede8'), BR2 = hex('#d9d8d2'), AZ = hex('#3d7ee6'), AZ2 = hex('#346fd0'), AZC = hex('#86b2f0'), BEGE = hex('#e3dccb'), BEGE2 = hex('#cfc7b4');
  const ESC = hex('#4b5056'), ESC2 = hex('#3d4146'), AREIA = hex('#d6be8a'), AREIA2 = hex('#c9ad75'), MAD = hex('#cdb48a'), MAD2 = hex('#a48659');
  const CASC = hex('#8f8b83'), CASC2 = hex('#9a958c'), CASC3 = hex('#837f77'), ASF = hex('#5e5f63'), TERRA = hex('#9c8a6e'), AMA = hex('#f0b92a'), AMA2 = hex('#d9a31f'), PNEU = hex('#1e1f22'), VID = hex('#22262b');
  const FR = (r, du, dv) => { const x = r[0] + du * EXPO_C - dv * EXPO_S, z = r[1] + du * EXPO_S + dv * EXPO_C; return frame(x, groundAt(r[0], r[1]), z, EXPO_A); };
  const wall = (B, T, u0, u1, y0, y1, v0, v1, top, side, fl) => { box(B, T, u0, u1, y0, y1, v0, v1, top, side, fl); maskRect(T, u0, u1, v0, v1); };
  // chão em pedaços que acompanham o terreno (como o da AEDB), para não flutuar nem afundar no morro
  function chao(T, u0, u1, v0, v1, off, cols, fl) {
    const nu = Math.max(1, Math.ceil((u1 - u0) / 2.5)), nv = Math.max(1, Math.ceil((v1 - v0) / 2.5));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, c0 = v0 + (v1 - v0) * j / nv, c1 = v0 + (v1 - v0) * (j + 1) / nv;
      const q = (u, v) => { const p = P(T, u, 0, v); return [p[0], groundAt(p[0], p[2]) + off, p[2]]; }, m = P(T, (a0 + a1) / 2, 0, (c0 + c1) / 2);
      chunkB(m[0], m[2]).quad(q(a0, c0), q(a1, c0), q(a1, c1), q(a0, c1), UP, cols[(i * 7 + j * 3 + (i * j) % 5) % cols.length], fl || F_TEX); }
    NOGRASS.push({ t: 'r', T, u0, u1, v0, v1 });
  }
  // telhado de duas águas ao longo de u (cumeeira em v = 0), visto de cima e de baixo
  function telhado(B, T, L, Wd, e, h, top, top2, under) {
    const u0 = -L / 2 - 0.5, u1 = L / 2 + 0.5, w = Wd / 2 + 0.6;
    for (const sd of [-1, 1]) { const a = P(T, u0, e, sd * w), b = P(T, u1, e, sd * w), c = P(T, u1, e + h, 0), d = P(T, u0, e + h, 0), n = faceN(a, b, c, true);
      B.quad(a, b, c, d, n, sd > 0 ? top : top2, F_PLAIN); B.quad(a, d, c, b, [-n[0], -n[1], -n[2]], under, F_PLAIN);
      for (let u = u0 + 1.2; u < u1; u += 2.4) beam(B, P(T, u, e + 0.03, sd * w), P(T, u, e + h + 0.03, 0), 0.05, top2); }   // ondas da telha
    box(B, T, u0, u1, e + h - 0.06, e + h + 0.08, -0.18, 0.18, TELB, TELB);
  }
  for (const r of EXPO_R) {
    const [x, z, L, Wd, tipo] = r, T = FR(r, 0, 0), B = chunkB(x, z), L2 = L / 2, W2 = Wd / 2;
    if (tipo === 'baia' || tipo === 'cobertura') {
      const E = tipo === 'baia' ? 3.8 : 3.2, n = Math.max(2, Math.round(L / 5)), bw = L / n;
      chao(T, -L2, L2, -W2, W2, 0.03, [CONC, CONC2, CONC]);
      for (let k = 0; k <= n; k++) for (const sd of [-1, 1]) { const u = -L2 + k * bw; box(B, T, u - 0.1, u + 0.1, -0.6, E, sd * (W2 - 0.25) - 0.1, sd * (W2 - 0.25) + 0.1, FERRO, FERRO2); maskRect(T, u - 0.12, u + 0.12, sd * (W2 - 0.25) - 0.12, sd * (W2 - 0.25) + 0.12); }
      if (Wd > 17) for (let k = 0; k <= n; k += 2) { const u = -L2 + k * bw; box(B, T, u - 0.1, u + 0.1, -0.6, E + 1.1, -0.1, 0.1, FERRO, FERRO2); maskRect(T, u - 0.12, u + 0.12, -0.12, 0.12); }   // pilares do meio
      for (const sd of [-1, 1]) box(B, T, -L2, L2, E - 0.25, E, sd * (W2 - 0.25) - 0.08, sd * (W2 - 0.25) + 0.08, FERRO2, FERRO2);   // viga
      if (tipo === 'baia') {
        for (let k = 0; k < n; k++) for (const sd of [-1, 1]) { if (k % 3 === 1) continue;   // a cada três vãos, uma passagem
          const a0 = -L2 + k * bw + 0.1, a1 = -L2 + (k + 1) * bw - 0.1, v = sd * (W2 - 0.25); wall(B, T, a0, a1, -0.5, 1.1, v - 0.09, v + 0.09, BR, BR2); }
        for (const su of [-1, 1]) { const u = su * L2; wall(B, T, u - 0.09, u + 0.09, -0.5, 1.1, -W2 + 0.2, -1.6, BR, BR2); wall(B, T, u - 0.09, u + 0.09, -0.5, 1.1, 1.6, W2 - 0.2, BR, BR2); }
        const fundo = Math.min(3.6, W2 - 2.2);   // baias dos dois lados, corredor no meio
        if (fundo > 1.2) for (let k = 1; k < n; k++) for (const sd of [-1, 1]) { const u = -L2 + k * bw, v0 = sd > 0 ? W2 - 0.25 - fundo : -W2 + 0.25, v1 = v0 + fundo;
          box(B, T, u - 0.05, u + 0.05, 0, 1.15, v0, v1, BR, BR2); maskRect(T, u - 0.07, u + 0.07, v0, v1);
          if (r === EXPO_R[3] && k % 4 === 2) box(B, T, u + 0.6, u + 1.6, 0.03, 0.55, sd * (W2 - 1.2) - 0.5, sd * (W2 - 1.2) + 0.5, hex('#d9c36a'), hex('#c4ad55')); }   // fardo de feno
      } else {
        for (let k = 0; k <= Math.round(L / 2.5); k++) { const u = -L2 + k * 2.5, v = W2 + 0.7; box(B, T, u - 0.12, u + 0.12, -0.4, 1.15, v - 0.12, v + 0.12, BR, BR2); maskRect(T, u - 0.13, u + 0.13, v - 0.13, v + 0.13); }   // frades brancos
        box(B, T, -L2, L2, -0.4, 0.12, W2 + 0.4, W2 + 0.55, BR, BR2);   // meio-fio
        for (const [k, col] of [[2, '#8a1f2a'], [5, '#3a3f47'], [6, '#c9ccd0'], [9, '#2f4d7a'], [13, '#d8d8d4']]) if (k < n) { const u = -L2 + (k + 0.5) * bw, v = W2 - 3;   // carros parados
          box(B, T, u - 0.9, u + 0.9, 0.3, 1.0, v - 2.1, v + 2.1, hex(col), hex(col)); box(B, T, u - 0.8, u + 0.8, 1.0, 1.45, v - 1.1, v + 1.0, VID, VID); maskRect(T, u - 0.95, u + 0.95, v - 2.15, v + 2.15); }
      }
      telhado(B, T, L, Wd, E, Math.max(0.6, W2 * 0.16), TEL, TEL2, TELB);
    } else if (tipo === 'secretaria' || tipo === 'casinha' || tipo === 'estreito') {
      const H = tipo === 'estreito' ? 4.2 : 3.6, cw = tipo === 'estreito' ? BR : BEGE, cs = tipo === 'estreito' ? BR2 : BEGE2;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, cw, cs);
      const comp = L >= Wd, F = comp ? T : yawChild(T, 0, 0, 0, Math.PI / 2), LL = comp ? L : Wd, WW = comp ? Wd : L;   // fachada no lado comprido
      for (let u = -LL / 2 + 2.5; u < LL / 2 - 1.5; u += 3.2) { const porta = Math.abs(u) < 1.7; box(B, F, u - (porta ? 0.6 : 0.8), u + (porta ? 0.6 : 0.8), porta ? 0 : 1.1, porta ? 2.2 : 2.3, WW / 2, WW / 2 + 0.05, porta ? hex('#6d4a2e') : VID, porta ? hex('#6d4a2e') : VID, F_TEX); }
      telhado(B, F, LL, WW, H, Math.max(0.5, WW * 0.08), ESC, ESC2, TELB);
    } else if (tipo === 'galpao') {
      const H = 7;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, BR, BR2);
      box(B, T, -L2 - 0.03, L2 + 0.03, H - 0.9, H - 0.6, -W2 - 0.03, W2 + 0.03, hex('#2f7a4a'), hex('#2f7a4a'));   // faixa verde em cima
      for (const u of [-L2 + 10, -4, L2 - 10]) { box(B, T, u - 3, u + 3, 0, 5, W2, W2 + 0.06, AZ, AZ2); for (let k = 1; k < 6; k++) box(B, T, u - 3, u + 3, k * 0.85, k * 0.85 + 0.06, W2 + 0.06, W2 + 0.09, AZ2, AZ2); }   // portões azuis de correr
      telhado(B, T, L, Wd, H, 1.6, ESC, ESC2, TELB);
    } else if (tipo === 'lua') {
      const H = 4.2;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, AZ, AZ2);
      box(B, T, -L2 - 0.02, L2 + 0.02, -0.8, 0.9, -W2 - 0.02, W2 + 0.02, AZC, AZC);   // barrado mais claro
      for (const [a, b] of [[0, 4], [-1, 3], [-2, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2], [0, -3], [1, -3]]) box(B, T, 3 + a * 0.22, 3 + a * 0.22 + 0.22, 2.2 + b * 0.22, 2.42 + b * 0.22, W2, W2 + 0.04, hex('#fff4c4'), hex('#fff4c4'));   // a lua pintada na parede
      for (const [a, b] of [[-3.5, 3.2], [-1.2, 2.6], [5.8, 3.1]]) box(B, T, a, a + 0.16, b, b + 0.16, W2, W2 + 0.04, BR, BR);   // estrelas
      box(B, T, -5.5, -4.2, 0, 2.2, W2, W2 + 0.06, hex('#1d3f7c'), hex('#1d3f7c'));   // porta
      for (const [a, col] of [[-7.5, '#c2414b'], [-6.7, '#e2b23a'], [-2.6, '#c2414b']]) { box(B, T, a - 0.3, a + 0.3, 0, 0.45, W2 + 0.3, W2 + 0.9, hex('#9a5a36'), hex('#86492a')); box(B, T, a - 0.25, a + 0.25, 0.45, 0.85, W2 + 0.35, W2 + 0.85, hex(col), hex('#3f7a35')); }   // vasos de flor
      telhado(B, T, L, Wd, H, 0.9, hex('#8a6a4a'), hex('#7a5c3f'), TELB);
    } else if (tipo === 'arena') {
      const a2 = L2 - 4, b2 = W2 - 4;   // areia por dentro da faixa de grama
      chao(T, -a2, a2, -b2, b2, 0.025, [AREIA, AREIA2, AREIA, AREIA]);
      for (const [cu, cv] of [[-8, -20], [10, 14], [-4, 28]]) chao(yawChild(T, cu, 0, cv, 0.3), -2.2, 2.2, -2.2, 2.2, 0.03, [AREIA2]);   // marcas de casco
      const gate = (u, v) => u > a2 - 0.5 && Math.abs(v) < 2.2;   // porteira do lado da rua de dentro
      const fence = (u0, v0, u1, v1) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(l / 2.5);
        for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, v = v0 + (v1 - v0) * k / n; if (gate(u, v)) continue; box(B, T, u - 0.08, u + 0.08, -0.3, 1.5, v - 0.08, v + 0.08, MAD2, MAD2); }
        for (let k = 0; k < n; k++) { const ua = u0 + (u1 - u0) * k / n, va = v0 + (v1 - v0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n, vb = v0 + (v1 - v0) * (k + 1) / n; if (gate(ua, va) || gate(ub, vb)) continue;
          for (const y of [0.45, 0.9, 1.35]) beam(B, P(T, ua, y, va), P(T, ub, y, vb), 0.06, MAD);
          maskRect(T, Math.min(ua, ub) - 0.1, Math.max(ua, ub) + 0.1, Math.min(va, vb) - 0.1, Math.max(va, vb) + 0.1); } };
      fence(-a2, -b2, a2, -b2); fence(a2, -b2, a2, b2); fence(a2, b2, -a2, b2); fence(-a2, b2, -a2, -b2);
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = su * (a2 + 1.5), v = sv * (b2 + 1.5); box(B, T, u - 0.15, u + 0.15, -0.5, 9, v - 0.15, v + 0.15, FERRO, FERRO2); box(B, T, u - 0.6, u + 0.6, 9, 9.5, v - 0.25, v + 0.25, BR2, FERRO2); maskCircle(...[P(T, u, 0, v)].map(p => [p[0], p[2]])[0], 0.25); }   // postes de luz
    }
  }
  // pátio de cascalho, rua de dentro e corredores de terra entre os galpões
  { const T = frame(0, 0, 0, 0), xs = EXPO_LOTE.map(p => p[0]), zs = EXPO_LOTE.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (let x = x0; x < x1; x += 2.5) for (let z = z0; z < z1; z += 2.5) { if (!inPoly(x + 1.25, z + 1.25, EXPO_LOTE) || expoIn(x + 1.25, z + 1.25, 0.5)) continue;
      const q = (a, b) => [a, groundAt(a, b) + 0.02, b], k = Math.floor(srand(x * 0.4, z * 0.4) * 3); chunkB(x, z).quad(q(x, z), q(x + 2.5, z), q(x + 2.5, z + 2.5), q(x, z + 2.5), UP, [CASC, CASC2, CASC3][k], F_TEX); }
    NOGRASS.push({ t: 'r', T, u0: x0, u1: x1, v0: z0, v1: z1 });
    for (let i = 0; i < EXPO_RUA.length - 1; i++) { const [ax, az] = EXPO_RUA[i], [bx, bz] = EXPO_RUA[i + 1], a = Math.atan2(bz - az, bx - ax), l = Math.hypot(bx - ax, bz - az), TR = frame(ax, 0, az, a);
      chao(TR, -2, l + 2, -4, 4, 0.05, [ASF, hex('#646569'), ASF]); }
    for (let k = 0; k < 6; k++) { const ra = EXPO_R[k], rb = EXPO_R[k + 1], m = [(ra[0] + rb[0]) / 2, (ra[1] + rb[1]) / 2], gap = expoLoc(ra, rb[0], rb[1])[1] - (ra[3] + rb[3]) / 2;
      if (gap < 3) continue; const L = Math.min(ra[2], rb[2]); chao(FR([m[0], m[1]], 0, 0), -L / 2, L / 2, -gap / 2 + 0.6, gap / 2 - 0.6, 0.015, [TERRA, hex('#a8957a'), TERRA]); } }
  // ônibus escolares amarelos parados no pátio (Street View); sem nome de empresa
  for (let k = 0; k < 6; k++) { const x = 18 + k * 4.2 + (k > 2 ? 6 : 0), z = -657 + (k % 2) * 1.5, B = chunkB(x, z), T = frame(x, groundAt(x, z), z, EXPO_A + Math.PI / 2);
    box(B, T, -5.2, 5.2, 0.55, 3.0, -1.25, 1.25, hex('#f4e9c8'), AMA); box(B, T, -5.25, 5.25, 0.5, 0.95, -1.27, 1.27, PNEU, PNEU);
    box(B, T, -4.2, 4.6, 1.75, 2.5, -1.28, 1.28, VID, VID); box(B, T, 4.95, 5.25, 1.45, 2.55, -1.1, 1.1, VID, VID); box(B, T, -5.22, 5.22, 1.3, 1.42, -1.27, 1.27, AMA2, AMA2);
    for (const u of [-3.4, 3.2]) for (const sd of [-1, 1]) box(B, T, u - 0.55, u + 0.55, 0, 1.0, sd * 1.25 - 0.18, sd * 1.25 + 0.18, PNEU, PNEU);
    maskRect(T, -5.3, 5.3, -1.3, 1.3); }
  // cerca branca de ripas na beira da avenida, com placa de entrada (Street View: gramado com árvores e palmeiras)
  { const av = W.roads.filter(r => r.n === 'Avenida Professor Darcy Ribeiro');
    for (const r of av) for (let i = 0; i < r.pts.length - 1; i++) { const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; if (Math.max(ax, bx) < -70 || Math.min(ax, bx) > 165) continue;
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); let nx = dz / l, nz = -dx / l; if (nz > 0) { nx = -nx; nz = -nz; }
      const off = r.h + (r.sw || 2.4) + 2.2, n = Math.ceil(l / 2.5), pts = [];
      for (let k = 0; k <= n; k++) { const x = ax + dx * k / n + nx * off, z = az + dz * k / n + nz * off, rs = roadSurf(x, z); pts.push(rs && rs.e < 1.2 ? null : [x, z]); }
      for (let k = 0; k <= n; k++) { const p = pts[k]; if (!p) continue; const B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]); B.quad && box(B, frame(p[0], g, p[1], Math.atan2(dz, dx)), -0.07, 0.07, -0.3, 1.05, -0.07, 0.07, hex('#ffffff'), hex('#f4f4f0'));
        const q = pts[k + 1]; if (!q) continue; const gq = groundAt(q[0], q[1]); for (const y of [0.45, 0.9]) beam(B, [p[0], g + y, p[1]], [q[0], gq + y, q[1]], 0.05, hex('#ffffff')); mx.lineWidth = 0.6; mx.beginPath(); mx.moveTo(p[0], p[1]); mx.lineTo(q[0], q[1]); mx.strokeStyle = '#000'; mx.stroke(); } }
    // placa: "PARQUE DE EXPOSIÇÕES" no gramado, de frente para a avenida
    { const x = 88, z = -409, B = chunkB(x, z), g = groundAt(x, z), T = frame(x, g, z, Math.atan2(-17, 49)), px = 0.1, txt = 'PARQUE DE EXPOSIÇOES', w = txt.length * px * 4;
      for (const u of [-w / 2 - 0.2, w / 2 + 0.2]) { box(B, T, u - 0.12, u + 0.12, -0.4, 2.9, -0.12, 0.12, BR2, BR2); maskCircle(...[P(T, u, 0, 0)].map(p => [p[0], p[2]])[0], 0.2); }
      box(B, T, -w / 2 - 0.45, w / 2 + 0.45, 1.6, 2.9, -0.08, 0.08, BR, BR2); box(B, T, -w / 2 - 0.45, w / 2 + 0.45, 1.6, 1.75, -0.1, 0.1, hex('#2f7a4a'), hex('#2f7a4a'));
      for (const sd of [1, -1]) { const F = sd > 0 ? T : yawChild(T, 0, 0, 0, Math.PI); pixelText(B, F, txt, -w / 2 + 0.05, 2.62, 0.09, px, hex('#2f7a4a'));
        const io = txt.indexOf('O', 14), u = -w / 2 + 0.05 + io * px * 4; for (const [k, dy] of [[0, 0], [1, 1], [2, 0]]) B.quad(P(F, u + k * px, 2.62 + px + dy * px * 0.5, 0.09), P(F, u + (k + 1) * px, 2.62 + px + dy * px * 0.5, 0.09), P(F, u + (k + 1) * px, 2.62 + 2 * px + dy * px * 0.5, 0.09), P(F, u + k * px, 2.62 + 2 * px + dy * px * 0.5, 0.09), N(F, 0, 0, 1), hex('#2f7a4a'), F_PLAIN); } } }   // til do Õ
}
