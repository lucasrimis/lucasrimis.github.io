// ---------------- landmark: AEDB · Faculdades Dom Bosco (2011–2012) ----------------
{
  const c = Math.cos(AEDB_ANG), s = Math.sin(AEDB_ANG), T0 = frame(0, 0, 0, AEDB_ANG);
  const W2 = (u, b) => aedbWorld(u, b), G = (u, b) => { const p = W2(u, b); return groundAt(p[0], p[1]); };
  const TT = (u, b) => { const p = W2(u, b); return { o: [p[0], 0, p[1]], ax: T0.ax, ay: T0.ay, az: T0.az }; };   // moldura local com origem em (u, b)
  const CB = (u, b) => { const p = W2(u, b); return chunkB(p[0], p[1]); };
  const BLUE = hex('#a9cbe2'), BLUE2 = hex('#98bdd6'), WHITE = hex('#f1f3f2'), GLASS = hex('#2c3641'), ROOF = hex('#c7cacd'), NAVY = hex('#2c3a6e'), DARKG = hex('#3a404b');
  const PAVER = hex('#b4a089'), ASPH = hex('#55565d'), CURB = hex('#e2c34a'), LAWN = hex('#6fa64c'), CONC = hex('#c9c5bc');
  // chão: retângulo que acompanha o terreno (em pedaços de ~3 m)
  function ground(u0, u1, b0, b1, off, col, fl) {
    { const c = W2((u0 + u1) / 2, (b0 + b1) / 2); PLATS.push({ ox: c[0], oz: c[1], r2: ((u1 - u0) ** 2 + (b1 - b0) ** 2) / 4 + 1, ax: T0.ax, az: T0.az, bx: AEDB_O[0], bz: AEDB_O[1], u0, u1, v0: b0, v1: b1, dy: off }); }   // pisa em cima do piso (pés não afundam)
    const nu = Math.max(1, Math.ceil((u1 - u0) / 1.25)), nb = Math.max(1, Math.ceil((b1 - b0) / 1.25));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nb; j++) {
      const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, c0 = b0 + (b1 - b0) * j / nb, c1 = b0 + (b1 - b0) * (j + 1) / nb;
      const q = (u, b) => { const p = W2(u, b); return [p[0], groundAt(p[0], p[1]) + off, p[1]]; };
      CB((a0 + a1) / 2, (c0 + c1) / 2).quad(q(a0, c0), q(a1, c0), q(a1, c1), q(a0, c1), UP, col, fl || F_TEX);
    }
  }
  const curb = (u0, u1, b0, b1) => { for (const [a0, a1, c0, c1] of [[u0, u1, b0 - 0.15, b0], [u0, u1, b1, b1 + 0.15], [u0 - 0.15, u0, b0, b1], [u1, u1 + 0.15, b0, b1]]) { const y = G((a0 + a1) / 2, (c0 + c1) / 2); box(CB((a0 + a1) / 2, (c0 + c1) / 2), TT(0, 0), a0, a1, y - 0.2, y + 0.16, c0, c1, CURB, CURB); } };
  const mask = (u0, u1, b0, b1) => maskRect(TT(0, 0), u0, u1, b0, b1);
  // fachada: pilastras brancas, faixas nos pisos e janelas (moldura branca + vidro escuro). face: 'n' (b0), 's' (b1), 'w' (u0), 'e' (u1)
  function facade(Bk, u0, u1, b0, b1, y0, floors, fh, face, o) {
    o = o || {}; const T = TT(0, 0), along = face === 'n' || face === 's', L0 = along ? u0 : b0, L1 = along ? u1 : b1, len = L1 - L0;
    const bay = o.bay || 3.6, n = Math.max(1, Math.round(len / bay)), bw = len / n, sg = (face === 'n' || face === 'w') ? -1 : 1, base = face === 'n' ? b0 : face === 's' ? b1 : face === 'w' ? u0 : u1;
    const bx = (a0, a1, y_0, y_1, d0, d1, col) => { const p0 = base + sg * d0, p1 = base + sg * d1, lo = Math.min(p0, p1), hi = Math.max(p0, p1);
      if (along) box(Bk, T, a0, a1, y_0, y_1, lo, hi, col, col); else box(Bk, T, lo, hi, y_0, y_1, a0, a1, col, col); };
    for (let k = 0; k <= n; k++) { const a = L0 + k * bw; bx(a - 0.22, a + 0.22, y0, y0 + floors * fh + 0.2, 0, 0.16, WHITE); }   // pilastras
    for (let f = 0; f <= floors; f++) bx(L0, L1, y0 + f * fh - 0.15, y0 + f * fh + 0.2, 0, 0.12, WHITE);                    // faixas dos pisos
    for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) {
      if (o.skip && o.skip(k, f)) continue;
      const a0 = L0 + k * bw, a1 = a0 + bw, wy0 = y0 + f * fh + (o.sill || 0.95), wy1 = y0 + f * fh + fh - (o.head || 0.55), m = o.ribbon ? 0.4 : bw * 0.22;
      bx(a0 + m, a1 - m, wy0, wy1, 0, 0.05, WHITE);
      bx(a0 + m + 0.1, a1 - m - 0.1, wy0 + 0.1, wy1 - 0.1, 0.05, 0.07, GLASS);
      if (o.ribbon) for (let q = 1; q < 4; q++) { const a = a0 + m + (a1 - a0 - 2 * m) * q / 4; bx(a - 0.05, a + 0.05, wy0, wy1, 0.06, 0.09, DARKG); }   // caixilhos das janelas em fita
    }
  }
  // prédio: caixa azul-clara com platibanda, cobertura clara e fachadas nos lados pedidos
  function building(u0, u1, b0, b1, floors, fh, faces, o) {
    o = o || {}; const T = TT(0, 0), Bk = CB((u0 + u1) / 2, (b0 + b1) / 2);
    const y0 = Math.min(G(u0, b0), G(u1, b0), G(u0, b1), G(u1, b1)) + 0.05, H = floors * fh, top = y0 + H;
    box(Bk, T, u0, u1, y0 - 1.2, top, b0, b1, ROOF, o.wall || BLUE);
    box(Bk, T, u0 - 0.1, u1 + 0.1, top, top + 0.8, b0 - 0.1, b0 + 0.25, WHITE, WHITE); box(Bk, T, u0 - 0.1, u1 + 0.1, top, top + 0.8, b1 - 0.25, b1 + 0.1, WHITE, WHITE);
    box(Bk, T, u0 - 0.1, u0 + 0.25, top, top + 0.8, b0, b1, WHITE, WHITE); box(Bk, T, u1 - 0.25, u1 + 0.1, top, top + 0.8, b0, b1, WHITE, WHITE);
    for (const f of faces) facade(Bk, u0, u1, b0, b1, y0, floors, fh, f, o);
    box(Bk, T, u0 - 0.3, u1 + 0.3, y0 - 0.3, y0 + 0.12, b0 - 0.3, b1 + 0.3, CONC, CONC);   // calçadinha em volta
    mask(u0 - 0.2, u1 + 0.2, b0 - 0.2, b1 + 0.2);
    return y0;
  }
  // grade de barras verticais cinza-escuras sobre mureta (como a da frente da faculdade)
  function grade(u0, b0, u1, b1, h, gaps) {
    const L = Math.hypot(u1 - u0, b1 - b0), du = (u1 - u0) / L, db = (b1 - b0) / L, T = TT(0, 0);
    const Y = t => G(u0 + du * t, b0 + db * t), gy = t => { const t0 = Math.min(Math.floor(t / 4) * 4, L), t1 = Math.min(L, t0 + 4); return t1 > t0 ? Y(t0) + (Y(t1) - Y(t0)) * (t - t0) / (t1 - t0) : Y(t0); };   // altura lisa: mesma reta das travessas
    for (let t = 0; t < L; t += 0.26) {
      if ((gaps || []).some(([g0, g1]) => t > g0 && t < g1)) continue;
      const u = u0 + du * t, b = b0 + db * t, y = gy(t), Bk = CB(u, b), post = Math.abs(t % 2.6) < 0.26;
      if (post) box(Bk, T, u - 0.06, u + 0.06, y, y + h + 0.1, b - 0.06, b + 0.06, DARKG, DARKG);
      else box(Bk, T, u - 0.02, u + 0.02, y + 0.35, y + h, b - 0.02, b + 0.02, DARKG, DARKG);
    }
    for (let t = 0; t < L; t += 4) { const t1 = Math.min(L, t + 4); if ((gaps || []).some(([g0, g1]) => t1 > g0 && t < g1)) continue;
      const ua = u0 + du * t, ba = b0 + db * t, ub = u0 + du * t1, bb = b0 + db * t1, ya = gy(t), yb = gy(t1 - 1e-6), Bk = CB(ua, ba), pa = W2(ua, ba), pb = W2(ub, bb);
      beam(Bk, [pa[0], ya + 0.06, pa[1]], [pb[0], yb + 0.06, pb[1]], 0.3, CONC);                                  // mureta (desce um pouco no chão: sem fresta embaixo)
      beam(Bk, [pa[0], ya + h - 0.15, pa[1]], [pb[0], yb + h - 0.15, pb[1]], 0.04, DARKG);                       // travessa de cima
      beam(Bk, [pa[0], ya + 0.45, pa[1]], [pb[0], yb + 0.45, pb[1]], 0.04, DARKG);
    }
    for (let t = 0; t < L; t += 0.5) { const t1 = Math.min(L, t + 0.5); if ((gaps || []).some(([g0, g1]) => t1 > g0 + 0.01 && t < g1 - 0.01)) continue;   // colisão só onde há grade
      const pa = W2(u0 + du * t, b0 + db * t), pb = W2(u0 + du * t1, b0 + db * t1); mx.beginPath(); mx.lineWidth = 0.3; mx.strokeStyle = '#000'; mx.moveTo(pa[0], pa[1]); mx.lineTo(pb[0], pb[1]); mx.stroke(); }
  }
  // letras "AEDB" em blocos (5x5)
  const FONT = { A: ['01110', '10001', '11111', '10001', '10001'], E: ['11111', '10000', '11110', '10000', '11111'], D: ['11110', '10001', '10001', '10001', '11110'], B: ['11110', '10001', '11110', '10001', '11110'] };
  function letters(Bk, txt, uc, y, b, px, col) {   // escreve na face norte (b), centrado em uc
    const T = TT(0, 0), w = txt.length * 6 * px - px;
    [...txt].forEach((ch, i) => FONT[ch].forEach((row, r) => [...row].forEach((on, k) => { if (on !== '1') return; const u = uc + w / 2 - (i * 6 + k) * px - px; const yy = y + (4 - r) * px; box(Bk, T, u, u + px, yy, yy + px, b - 0.12, b, col, col); })));
  }

  // ---- chão: gramado no terreno todo (até a fileira de árvores da R. Um) e, por cima, estacionamentos, vias internas e a praça da entrada ----
  { const uR = b => b < 80 ? 204 - (b - 27.5) * (49 / 52.5) : 155 - (b - 80) * (45 / 51);
    for (let b = 0; b < 114; b += 6) ground(3.6, Math.min(186, uR(b + 6) - 7), b, Math.min(114, b + 6), 0.05, LAWN); }
  // ---- chão: estacionamentos, vias internas, praça da entrada ----
  ground(3, 64, 13.5, 19.5, 0.12, ASPH);                         // acesso pela R. Cel. José Fernando Bruno (a entrada "8 Av. Antenor" do Street View)
  ground(26, 33.5, 19.5, 100, 0.12, ASPH);                       // corredor entre o prédio alto e as alas
  ground(33.5, 64, 19.5, 33, 0.12, ASPH);                        // estacionamento da frente
  for (let u = 35; u < 63; u += 2.6) { for (const [b0, b1] of [[19.7, 24.3], [28.2, 32.8]]) { const y = G(u, (b0 + b1) / 2); box(CB(u, b0), TT(0, 0), u - 0.05, u + 0.05, y + 0.13, y + 0.14, b0, b1, WHITE, WHITE); } }
  ground(64, 140, 30, 36.5, 0.12, ASPH); ground(134, 141, 36.5, 86, 0.12, ASPH);   // R. 10: na frente das alas e descendo até a R. Um
  ground(88, 116, 54, 92, 0.12, ASPH); ground(46, 76, 54, 100, 0.11, LAWN);       // pátio de estacionamento entre as alas | jardim interno
  ground(128, 134, 54, 92, 0.12, ASPH);
  ground(58, 82, 5, 30, 0.14, PAVER, F_PAVE); ground(73.4, 82.2, -1.45, 5, 0.14, PAVER, F_PAVE);   // praça de bloquetes e a entrada dos carros                    // praça de bloquetes do portão até a rotatória
  ground(34, 128, 36.5, 42, 0.13, PAVER, F_PAVE);                // calçada larga em frente ao pórtico
  // rotatória com o canteiro redondo
  { const uc = 72, bc = 24, R = 4.2, Bk = CB(uc, bc), y = G(uc, bc);
    for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2, a1 = (k + 1) / 16 * Math.PI * 2, q = (a, r, h) => { const p = W2(uc + Math.cos(a) * r, bc + Math.sin(a) * r); return [p[0], y + h, p[1]]; };
      Bk.quad(q(a0, R, 0.45), q(a1, R, 0.45), q(a1, R, -0.3), q(a0, R, -0.3), [Math.cos(a0) * c - Math.sin(a0) * s, 0, Math.cos(a0) * s + Math.sin(a0) * c], CURB, F_PLAIN);
      Bk.tri([W2(uc, bc)[0], y + 0.42, W2(uc, bc)[1]], q(a1, R, 0.42), q(a0, R, 0.42), UP, LAWN, F_TEX); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = 2.8; const p = W2(uc + Math.cos(a) * r, bc + Math.sin(a) * r); box(Bk, frame(p[0], y + 0.42, p[1], a), -0.4, 0.4, 0, 0.35, -0.4, 0.4, hex('#e8c235'), hex('#5f9a3b')); }
    tree(Bk, ...W2(uc, bc), 3, 0.8, false); maskCircle(...W2(uc, bc), R); }
  // ---- entrada (Street View): de quem olha da estrada, da esquerda para a direita: portão de carros | pórtico de granito com a guarita e, à direita, as catracas
  //      a placa de vidro com o logo fica na frente da guarita, num canteiro; o bicicletário fica atrás da grade à direita ----
  ground(62, 73.4, -1.45, 4.6, 0.13, hex('#c9c6bf'));                                                 // calçada até as catracas
  { const Bk = CB(70.6, 2.2), T = TT(0, 0), y = G(70.6, 2.2);                                    // canteiro com a placa, em frente à guarita
    box(Bk, T, 68.4, 72.8, y - 0.2, y + 0.28, 0.6, 3.9, hex('#e6e4de'), hex('#e6e4de'));
    box(Bk, T, 68.6, 72.6, y + 0.28, y + 0.3, 0.8, 3.7, hex('#8a6d4c'), hex('#8a6d4c'));
    for (const [u, b, sc] of [[69.1, 1.3, 0.5], [70.0, 3.2, 0.55], [71.2, 1.2, 0.45], [72.1, 3.0, 0.5], [69.4, 2.4, 0.4], [71.8, 2.2, 0.4]]) {
      box(Bk, T, u - sc, u + sc, y + 0.3, y + 0.3 + sc * 1.3, b - sc, b + sc, hex('#4f8a3a'), hex('#3f7630'));
      if (sc > 0.45) box(Bk, T, u - 0.18, u + 0.18, y + 0.3 + sc * 1.3, y + 0.42 + sc * 1.3, b - 0.18, b + 0.18, hex('#d8423a'), hex('#c23a33')); }
    const u0 = 69.2, u1 = 72.0, bb = 1.9, y0 = y + 0.3, y1 = y + 2.4, MET = hex('#8c939c');
    for (const u of [u0, u1]) box(Bk, T, u - 0.06, u + 0.06, y0, y1, bb - 0.06, bb + 0.06, MET, MET);
    box(Bk, T, u0 - 0.06, u1 + 0.06, y1 - 0.08, y1, bb - 0.07, bb + 0.07, MET, MET);
    box(Bk, T, u0 + 0.06, u1 - 0.06, y0 + 0.3, y1 - 0.08, bb - 0.02, bb + 0.02, hex('#cfe0e6'), hex('#cfe0e6'));
    const uc = (u0 + u1) / 2, yc = y0 + 1.25, D = TT(0, 0);
    for (let k = 0; k < 24; k++) { const a0 = k / 24 * Math.PI * 2, a1 = (k + 1) / 24 * Math.PI * 2, q = (a, r) => P(D, uc + Math.cos(a) * r * 1.05, yc + Math.sin(a) * r * 0.82, bb - 0.05);
      Bk.quad(q(a0, 0.82), q(a1, 0.82), q(a1, 0.64), q(a0, 0.64), N(D, 0, 0, -1), hex('#2d4f9c'), F_PLAIN); Bk.tri(q(a0, 0.64), q(a1, 0.64), P(D, uc, yc, bb - 0.05), N(D, 0, 0, -1), WHITE, F_PLAIN); }
    letters(Bk, 'AEDB', uc, yc - 0.16, bb - 0.07, 0.058, hex('#cf2f2a'));
    mask(68.4, 72.8, 0.6, 3.9); }
  { const Bk = CB(67.7, 6.5), T = TT(0, 0), y = G(67.7, 6.5), GR = hex('#4b525c'), GR2 = hex('#5f6771');   // pórtico de granito
    for (const [a, z] of [[62.0, 62.8], [72.6, 73.4]]) box(Bk, T, a, z, y, y + 3.5, 4.6, 8.4, GR2, GR);
    box(Bk, T, 62.0, 73.4, y + 3.5, y + 4.2, 4.6, 8.4, GR2, GR); box(Bk, T, 62.8, 72.6, y + 3.42, y + 3.5, 4.8, 8.2, hex('#e8e8e4'), hex('#e8e8e4'));
    // guarita (balcão branco com faixa azul e vidro em cima), do lado esquerdo de quem chega
    box(Bk, T, 68.4, 72.6, y, y + 1.1, 5.2, 8.0, hex('#ecedec'), hex('#ecedec')); box(Bk, T, 68.38, 72.62, y + 0.35, y + 0.55, 5.18, 8.02, hex('#3a4f86'), hex('#3a4f86'));
    box(Bk, T, 68.45, 72.55, y + 1.1, y + 3.42, 5.25, 7.95, hex('#d7e3e8'), hex('#9fb4bf'));
    box(Bk, T, 70.6, 71.2, y, y + 1.8, 6.4, 7.0, hex('#c9b58e'), hex('#c9b58e'));                // vigia lá dentro
    mask(68.4, 72.6, 5.2, 8.0); mask(62.0, 62.8, 4.6, 8.4); mask(72.6, 73.4, 4.6, 8.4);
    // catracas, do lado direito
    for (let k = 0; k < 4; k++) { const u = 63.3 + k * 1.2; box(Bk, T, u - 0.14, u + 0.14, y, y + 1.0, 6.2, 6.55, hex('#3a3f47'), hex('#3a3f47')); box(Bk, T, u + 0.14, u + 0.66, y + 0.82, y + 0.88, 6.35, 6.41, hex('#c9ced4'), hex('#c9ced4')); maskRect(T, u - 0.14, u + 0.14, 6.2, 6.55); }
    // bicicletário atrás da grade, à direita
    const cols = ['#c8352b', '#2e57a3', '#e2b23a', '#3c8a4a', '#8a3fa0', '#d8d8d8'].map(hex);
    for (let k = 0; k < 9; k++) { const u = 56.0 + k * 0.6, b = 2.6, cc = cols[k % cols.length];
      box(Bk, T, u - 0.03, u + 0.03, y + 0.05, y + 0.75, b - 0.85, b + 0.85, hex('#222'), hex('#222')); box(Bk, T, u - 0.04, u + 0.04, y + 0.5, y + 0.95, b - 0.5, b + 0.5, cc, cc); }
    mask(55.6, 61.4, 1.5, 3.7);
    for (const u of [73.4, 82.2]) box(Bk, T, u - 0.2, u + 0.2, y, y + 2.3, -0.2, 0.2, DARKG, DARKG); }   // pilares do portão de carros
  grade(5.4, 0, 62, 0, 2.0);
  { const e0 = u => { const p = W2(u, 0), r = roadSurf(p[0], p[1]); return r ? r.e : 1.47; }, FB = u => Math.min(0, 1.47 - e0(u));   // mesma faixa de grama (1,5 m) entre a calçada e a grade
    const pts = []; for (let u = 82.2; u < 186; u += 4) pts.push([u, FB(u)]); pts.push([186, FB(186)]); AEDB_FB_END = pts[pts.length - 1][1];
    for (let i = 0; i < pts.length - 1; i++) grade(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.0); }
  grade(62, 0, 62, 4.6, 2.0); grade(73.4, 0.2, 73.4, 4.6, 2.0);
  grade(5.4, 0, 5.4, 13.3, 2.0);                                                                     // lado da R. Cel. José Fernando Bruno
  grade(5.6, 13.3, 26, 13.3, 1.8, [[14, 19]]);                                                     // grade do Colégio, com portão (Street View 10/2011)
  // ---- muro em volta do resto do terreno (separa do bairro) ----
  { const WALL = hex('#d9d3c4'), WALL2 = hex('#cbc4b3'), CAP = hex('#a9a293');
    const muroH = pts => { for (let i = 0; i < pts.length - 1; i++) { const [u0, b0] = pts[i], [u1, b1] = pts[i + 1], L = Math.hypot(u1 - u0, b1 - b0), n = Math.max(1, Math.round(L / 3));
      for (let k = 0; k < n; k++) { const ua = u0 + (u1 - u0) * k / n, ba = b0 + (b1 - b0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n, bb = b0 + (b1 - b0) * (k + 1) / n;
        const pa = W2(ua, ba), pb = W2(ub, bb), ya = G(ua, ba), yb = G(ub, bb), Bk = CB(ua, ba), dx = pb[0] - pa[0], dz = pb[1] - pa[1], l = Math.hypot(dx, dz), nx = -dz / l * 0.1, nz = dx / l * 0.1;
        const V = (p, yy, sg) => [p[0] + nx * sg, yy, p[1] + nz * sg];
        for (const sg of [-1, 1]) Bk.quad(V(pa, ya - 0.6, sg), V(pb, yb - 0.6, sg), V(pb, yb + 2.4, sg), V(pa, ya + 2.4, sg), [nx * 10 * sg, 0, nz * 10 * sg], k % 2 ? WALL : WALL2, F_TEX);
        Bk.quad(V(pa, ya + 2.4, -1.4), V(pa, ya + 2.4, 1.4), V(pb, yb + 2.4, 1.4), V(pb, yb + 2.4, -1.4), UP, CAP, F_PLAIN);
        box(Bk, frame(pa[0], 0, pa[1], Math.atan2(dz, dx)), -0.2, 0.2, ya - 0.5, ya + 2.55, -0.2, 0.2, CAP, WALL2);
        mx.beginPath(); mx.lineWidth = 0.4; mx.strokeStyle = '#000'; mx.moveTo(pa[0], pa[1]); mx.lineTo(pb[0], pb[1]); mx.stroke(); } } };
    const east = []; for (let b = 114; b >= 30; b -= 6) east.push([aedbWallU(b), b]);
    muroH([[5.4, 19.8], [5.4, 49.5], [25.5, 49.5], [25.5, 114], [aedbWallU(114), 114], ...east, [aedbWallU(30), 30], [186, 30], [186, AEDB_FB_END]]); }
  // portões de correr (mesmo estilo da grade): abrem para a esquerda de quem chega de fora
  AEDB_GATES.push({ a: W2(5.4, 19.6), b: W2(5.4, 13.6), y: G(5.4, 16.6), open: 0, segs: [] });                      // ligação com o bairro (R. Cel. José Fernando Bruno)
  AEDB_GATES.push({ a: W2(73.6, 0), b: W2(82.0, 0), y: G(77.8, 0), open: 0, segs: [] });                            // portão de carros, ao lado das catracas
  // pontos de ônibus com cobertura laranja na calçada da estrada (Street View 09/2011)
  // (na vida real só tem um em frente à AEDB: o mais perto do bairro)
  { const p = W2(18, -3.3); busShelter(p[0], G(18, -2.2), p[1], T0.ax, T0.az, 'bairro', true); }
  // ponto na direção da igreja: na Av. Prof. Darcy Ribeiro (a avenida por onde o ônibus passa), na calçada do lado da igreja
  { const C = [139, -394], IN = [155, -340]; let best = null;
    for (const r of W.roads) { if (!/Darcy Ribeiro/.test(r.n || '')) continue;
      for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((C[0] - a[0]) * dx + (C[1] - a[1]) * dz) / l2));
        const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(C[0] - px, C[1] - pz); if (!best || d < best.d) best = { d, px, pz, ux: dx / Math.sqrt(l2), uz: dz / Math.sqrt(l2) }; } }
    if (best) { let nx = -best.uz, nz = best.ux; if ((IN[0] - best.px) * nx + (IN[1] - best.pz) * nz < 0) { nx = -nx; nz = -nz; }
      let v0 = -1, v1 = -1; for (let v = 1; v < 12; v += 0.05) { if (isWalk(best.px + nx * v, best.pz + nz * v)) { if (v0 < 0) v0 = v; v1 = v; } else if (v0 > 0) break; }
      if (v0 > 0) { const v = Math.max(v0 + 0.3, Math.min(v0 + 0.6, v1 - 1.5)), x = best.px + nx * v, z = best.pz + nz * v;
        busShelter(x, swLevel(x, z), z, [best.ux, 0, best.uz], [nx, 0, nz], 'bairro'); } } }

  // ---- Colégio de Aplicação: casinha azul + parquinho atrás da grade (Street View 09–10/2011) ----
  building(7, 13.5, 3, 10, 1, 3.4, ['n', 'e', 's'], { wall: hex('#9fc6dc'), bay: 2.4, sill: 1.2, head: 0.9 });
  { const Bk = CB(36, 7), T = TT(0, 0), y = G(36, 7), R = hex('#c94a3a'), Y = hex('#e6c23b'), BL = hex('#3c6fb6'), WD = hex('#9a6b3e');
    ground(28, 46, 2, 12, 0.08, hex('#cdb99a'));
    box(Bk, T, 30, 33, y, y + 2.4, 4, 7, WD, WD); box(Bk, T, 29.8, 33.2, y + 2.4, y + 3.2, 3.8, 7.2, R, R);        // casinha do escorregador
    { const A = W2(33, 5.5), Z = W2(36.4, 5.5); beam(Bk, [A[0], y + 2.2, A[1]], [Z[0], y + 0.25, Z[1]], 0.35, BL); }   // escorregador azul
    { const p = W2(41, 4.6), Fw = { o: [p[0], y, p[1]], ax: T.ax, ay: [0, 1, 0], az: T.az }; pgSwing(Bk, Fw, 2.0, 2.4, [-0.8, 0.8], Y, Y, R); }   // balanço amarelo com assentos vermelhos
    mask(29.8, 33.2, 3.8, 7.2); }

  // ---- prédio alto (5 andares) na esquina da R. Cel. José Fernando Bruno: azul-claro, pilastras brancas e janelas em fita (Street View 10/2011) ----
  { const y0 = building(8, 25, 19.5, 47, 5, 3.4, ['n', 'e', 's', 'w'], { ribbon: true, bay: 4.6, sill: 0.9, head: 0.5, skip: (k, f) => false });
    const Bk = CB(16, 19), T = TT(0, 0), H = 5 * 3.4;
    box(Bk, T, 9, 13.5, y0, y0 + H + 2.6, 17.8, 19.6, ROOF, BLUE);                                 // torre da escada, mais alta, na ponta norte
    for (let f = 0; f < 6; f++) box(Bk, T, 10.6, 11.9, y0 + 1 + f * 3.4, y0 + 2.4 + f * 3.4, 17.72, 17.8, GLASS, GLASS);
    box(Bk, T, 9, 13.5, y0 + H + 2.6, y0 + H + 3.4, 17.8, 19.6, WHITE, WHITE);
    box(Bk, T, 18, 18.12, y0 + H + 0.8, y0 + H + 4.5, 30, 30.12, DARKG, DARKG);                    // antena no topo
    mask(9, 13.5, 17.8, 19.6);
    grade(7, 17.2, 26.5, 17.2, 1.8, [[13, 17]]); }

  // ---- prédio principal: pórtico com colunas brancas e frontão "AEDB", alas de 2 andares em volta de jardins internos ----
  const FH = 3.6;
  const yF = building(34, 128, 42, 54, 2, FH, ['n', 's'], { bay: 3.8 });
  building(34, 46, 54, 100, 2, FH, ['w', 'e'], { bay: 3.8 });
  building(76, 88, 54, 100, 2, FH, ['w', 'e'], { bay: 3.8 });
  building(116, 128, 54, 92, 2, FH, ['w', 'e'], { bay: 3.8 });
  building(46, 76, 100, 111, 2, FH, ['n', 's'], { bay: 3.8 });
  // pórtico (sai 5 m da fachada, na direção da rotatória)
  { const uc = 74, P0 = 64, P1 = 84, b0 = 37, b1 = 42, Bk = CB(uc, b0), T = TT(0, 0), y = yF, top = y + 2 * FH;
    for (let k = 0; k < 3; k++) box(Bk, T, P0 - 0.5, P1 + 0.5, y - 0.3, y + 0.15 + k * 0.17, b0 - 1.3 + k * 0.4, b1, hex('#d9d6cf'), hex('#cfcac1'));   // degraus
    const col = (u, b, ya, yb) => { box(Bk, T, u - 0.32, u + 0.32, ya, yb, b - 0.32, b + 0.32, WHITE, WHITE); box(Bk, T, u - 0.42, u + 0.42, ya, ya + 0.2, b - 0.42, b + 0.42, WHITE, WHITE); box(Bk, T, u - 0.42, u + 0.42, yb - 0.2, yb, b - 0.42, b + 0.42, WHITE, WHITE); };
    for (let k = 0; k < 6; k++) { const u = P0 + 0.8 + k * (P1 - P0 - 1.6) / 5; for (const b of [b0 + 0.5, b0 + 3]) { col(u, b, y + 0.65, y + FH); col(u, b, y + FH + 0.35, top); } }
    box(Bk, T, P0, P1, y + FH, y + FH + 0.35, b0, b1, hex('#d7dfe6'), WHITE);                     // laje da varanda
    for (let u = P0 + 0.3; u < P1 - 0.2; u += 0.5) box(Bk, T, u - 0.05, u + 0.05, y + FH + 0.35, y + FH + 1.25, b0 + 0.05, b0 + 0.15, WHITE, WHITE);   // guarda-corpo
    box(Bk, T, P0, P1, y + FH + 1.2, y + FH + 1.3, b0, b0 + 0.2, WHITE, WHITE);
    box(Bk, T, P0 - 0.3, P1 + 0.3, top, top + 0.5, b0 - 0.3, b1, WHITE, WHITE);                    // entablamento
    box(Bk, T, P0 - 0.1, P1 + 0.1, top + 0.5, top + 0.62, b0 - 0.45, b1, NAVY, NAVY);              // filete azul-escuro
    box(Bk, T, P0, P1, top + 0.62, top + 2.9, b0 - 0.1, b1, ROOF, BLUE);                            // frontão azul
    { const q = (u, yy, b) => P(T, u, yy, b), y3 = top + 2.9, apex = top + 3.9;                     // empena baixa em triângulo
      Bk.tri(q(P0, y3, b0 - 0.1), q(P1, y3, b0 - 0.1), q(uc, apex, b0 - 0.1), N(T, 0, 0, -1), BLUE2, F_PLAIN);
      Bk.quad(q(P0, y3, b0 - 0.1), q(uc, apex, b0 - 0.1), q(uc, apex, b1), q(P0, y3, b1), faceN(q(P0, y3, b0 - 0.1), q(uc, apex, b0 - 0.1), q(uc, apex, b1)), ROOF, F_PLAIN);
      Bk.quad(q(uc, apex, b0 - 0.1), q(P1, y3, b0 - 0.1), q(P1, y3, b1), q(uc, apex, b1), faceN(q(uc, apex, b0 - 0.1), q(P1, y3, b0 - 0.1), q(P1, y3, b1)), ROOF, F_PLAIN);
      box(Bk, T, P0 - 0.2, P1 + 0.2, y3 - 0.12, y3, b0 - 0.3, b1, WHITE, WHITE); }
    letters(Bk, 'AEDB', uc, top + 0.95, b0 - 0.1, 0.32, NAVY);
    // portas de vidro e piso xadrez embaixo do pórtico
    box(Bk, T, uc - 3, uc + 3, y + 0.15, y + 2.9, b1 - 0.08, b1, GLASS, WHITE);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) box(Bk, T, uc - 5 + i, uc - 4 + i, y + 0.66, y + 0.67, b0 + 0.6 + j, b0 + 1.6 + j, hex('#3b4a7a'), hex('#3b4a7a'));
    mask(P0 - 0.5, P1 + 0.5, b0 - 1.3, b1);
    POIS.push({ n: 'AEDB · Dom Bosco', x: W2(uc, b0)[0], z: W2(uc, b0)[1], y: 12 }); }
  // jardins internos: palmeiras e arvoretas
  for (const [u, b] of [[52, 62], [60, 74], [68, 86], [54, 92], [70, 64], [102, 96], [108, 84]]) { const p = W2(u, b); tree(CB(u, b), p[0], p[1], u % 2 ? 3 : 1, 0.9, true); }
  // árvores do gramado da frente e da fileira junto à R. Um (satélite)
  for (const [u, b, k, sc] of [[30, 16, 2, 1.1], [50, 6, 2, 1.2], [56, 15, 1, 1], [88, 8, 2, 1.3], [88, 24, 1, 1.1], [144, 12, 1, 1], [144, 24, 2, 1.1], [150, 2.5, 1, 0.9], [183, 28, 2, 0.9],
    [146, 40, 1, 1], [148, 56, 2, 1.1], [146, 72, 1, 1], [128, 97, 2, 1], [20, 52, 1, 0.9], [4, 30, 3, 0.9]]) { const p = W2(u, b); tree(CB(u, b), p[0], p[1], k, sc, true); }
  // quadra poliesportiva na frente do terreno, ao lado do campo, junto ao muro do lado leste (cerca de tela com postes amarelos)
  { const u0 = 156, u1 = 181, b0 = 6, b1 = 24, um = (u0 + u1) / 2, bm = (b0 + b1) / 2, Bk = CB(um, bm), T = TT(0, 0), y = G(um, bm), YE = hex('#e3bd2e');
    ground(u0, u1, b0, b1, 0.13, hex('#4e7fa8')); ground(u0 + 2, u1 - 2, b0 + 2, b1 - 2, 0.145, hex('#5d8fb8'));
    for (const [a0, a1, c0, c1] of [[u0 + 2, u1 - 2, b0 + 2, b0 + 2.1], [u0 + 2, u1 - 2, b1 - 2.1, b1 - 2], [u0 + 2, u0 + 2.1, b0 + 2, b1 - 2], [u1 - 2.1, u1 - 2, b0 + 2, b1 - 2], [um - 0.05, um + 0.05, b0 + 2, b1 - 2]]) box(Bk, T, a0, a1, y + 0.15, y + 0.16, c0, c1, WHITE, WHITE);
    // gols de futsal (3 m × 2 m) na linha de fundo, com rede para fora; área de meta em meia-lua e marca do pênalti
    for (const [ue, sg] of [[u0 + 2, 1], [u1 - 2, -1]]) {
      const RD = hex('#d23a2e'), NT = hex('#e9ecef'), back = ue - sg * 0.95, yy = y + 0.15;
      for (const bb of [bm - 1.5, bm + 1.5]) for (let s = 0; s < 4; s++) box(Bk, T, ue - 0.06, ue + 0.06, yy + s * 0.5, yy + s * 0.5 + 0.5, bb - 0.06, bb + 0.06, s % 2 ? RD : WHITE, s % 2 ? RD : WHITE);   // traves listradas
      for (let s = 0; s < 6; s++) box(Bk, T, ue - 0.06, ue + 0.06, yy + 1.94, yy + 2.06, bm - 1.56 + s * 0.52, bm - 1.04 + s * 0.52, s % 2 ? RD : WHITE, s % 2 ? RD : WHITE);   // travessão
      const BAR = (a0, a1, h0, h1, c0, c1) => { const A = W2(a0, c0), Z = W2(a1, c1); beam(Bk, [A[0], yy + h0, A[1]], [Z[0], yy + h1, Z[1]], 0.025, NT); };
      for (const bb of [bm - 1.5, bm + 1.5]) { BAR(ue, back, 2.0, 1.1, bb, bb); BAR(back, back, 1.1, 0, bb, bb); BAR(ue, back, 0.02, 0.02, bb, bb); }   // armação da rede
      BAR(back, back, 1.1, 1.1, bm - 1.5, bm + 1.5); BAR(back, back, 0.02, 0.02, bm - 1.5, bm + 1.5);
      for (let q = 1; q < 10; q++) { const bb = bm - 1.5 + 3 * q / 10; BAR(ue, back, 2.0, 1.1, bb, bb); BAR(back, back, 1.1, 0.02, bb, bb); }      // rede: fios do teto e do fundo
      for (let q = 1; q < 5; q++) { const h = 2.0 * q / 5; for (const bb of [bm - 1.5, bm + 1.5]) BAR(ue, back, h, Math.min(h, 1.1), bb, bb); BAR(back, back, Math.min(h, 1.1) * 0.999, Math.min(h, 1.1), bm - 1.5, bm + 1.5); }
      maskRect(T, Math.min(ue, back) - 0.06, Math.max(ue, back) + 0.06, bm - 1.62, bm - 1.42); maskRect(T, Math.min(ue, back) - 0.06, Math.max(ue, back) + 0.06, bm + 1.42, bm + 1.62);
      maskRect(T, Math.min(back, back - sg * 0.1), Math.max(back, back - sg * 0.1), bm - 1.6, bm + 1.6);
      // meia-lua da área (raio 4 m) e marca do pênalti
      for (let q = 0; q < 64; q++) { const t = -Math.PI / 2 + Math.PI * q / 63, uu = ue + sg * Math.cos(t) * 4, bb = bm + Math.sin(t) * 4; box(Bk, T, uu - 0.11, uu + 0.11, y + 0.15, y + 0.16, bb - 0.11, bb + 0.11, WHITE, WHITE); }
      box(Bk, T, ue + sg * 5 - 0.1, ue + sg * 5 + 0.1, y + 0.15, y + 0.16, bm - 0.1, bm + 0.1, WHITE, WHITE);
    }
    for (let t = 0; t <= 1.001; t += 1 / 8) { if (Math.abs(t - 0.5) < 0.01) continue; for (const ba of [b0, b1]) { const ua = u0 + (u1 - u0) * t; box(Bk, T, ua - 0.07, ua + 0.07, y, y + 3.2, ba - 0.07, ba + 0.07, YE, YE); } }   // sem poste no meio: ali é a entrada
    for (let t = 0; t <= 1.001; t += 1 / 5) for (const ua of [u0, u1]) { const ba = b0 + (b1 - b0) * t; box(Bk, T, ua - 0.07, ua + 0.07, y, y + 3.2, ba - 0.07, ba + 0.07, YE, YE); }
    const gm = (u1 - u0) / 2, GAP = [[gm - 0.8, gm + 0.8]];   // entradas no meio das duas laterais compridas (1,6 m: passa um jogador)
    for (const bb of [b0, b1]) for (const [ua, ub] of [[u0, um - 0.8], [um + 0.8, u1]]) for (const h of [3.1, 1.6]) { const A = W2(ua, bb), Bq = W2(ub, bb); beam(Bk, [A[0], y + h, A[1]], [Bq[0], y + h, Bq[1]], 0.03, hex('#9aa0a6')); }
    for (const uu of [u0, u1]) for (const h of [3.1, 1.6]) { const A = W2(uu, b0), Bq = W2(uu, b1); beam(Bk, [A[0], y + h, A[1]], [Bq[0], y + h, Bq[1]], 0.03, hex('#9aa0a6')); }
    for (const bb of [b0, b1]) for (const du of [-0.8, 0.8]) box(Bk, T, um + du - 0.08, um + du + 0.08, y, y + 3.2, bb - 0.08, bb + 0.08, YE, YE);   // batentes da entrada
    grade(u0, b0, u1, b0, 3.0, GAP); grade(u0, b1, u1, b1, 3.0, GAP); grade(u0, b0, u0, b1, 3.0); grade(u1, b0, u1, b1, 3.0);
    // tabelas de basquete em cima dos gols, nas duas pontas (medidas oficiais: tabela 1,80 x 1,05 com a borda de baixo a 2,90 m, aro de 45 cm a 3,05 m,
    // garrafão marcado na tabela 59 x 45 cm; poste de tubo com base parafusada, braço em treliça, suporte atrás da tabela, aro com chapa e rede em losangos)
    for (const [ue, sg] of [[u0, 1], [u1, -1]]) {
      const pu = ue + sg * 0.7, bu = ue + sg * 1.6, hu = ue + sg * 2.05, GR = hex('#4b5563'), GR2 = hex('#3a414c'), OR = hex('#e0682b'), OR2 = hex('#c4561f'), BK = hex('#1f2328'), NET = hex('#f4f4f0');
      const L = (u, yy, b) => { const q = W2(u, b); return [q[0], y + yy, q[1]]; }, fr = bu + sg * 0.045;   // fr = frente da tabela (lado da quadra)
      box(Bk, T, pu - 0.25, pu + 0.25, y, y + 0.03, bm - 0.25, bm + 0.25, GR2, GR2);                                  // chapa da base
      for (const du of [-0.19, 0.19]) for (const db of [-0.19, 0.19]) box(Bk, T, pu + du - 0.025, pu + du + 0.025, y + 0.03, y + 0.07, bm + db - 0.025, bm + db + 0.025, BK, BK);   // parafusos
      beam(Bk, L(pu, 0.03, bm), L(pu, 3.62, bm), 0.085, GR);                                                           // poste (tubo)
      box(Bk, T, pu - 0.1, pu + 0.1, y + 3.6, y + 3.66, bm - 0.1, bm + 0.1, GR2, GR2);                                 // tampa
      const bk = bu - sg * 0.09;                                                                                       // suporte atrás da tabela
      for (const yy of [3.55, 3.15]) { beam(Bk, L(pu, yy, bm - 0.07), L(bk, yy, bm - 0.35), 0.03, GR); beam(Bk, L(pu, yy, bm + 0.07), L(bk, yy, bm + 0.35), 0.03, GR); }   // braço em treliça
      beam(Bk, L(pu, 3.15, bm), L(bk, 3.55, bm), 0.025, GR);
      for (const db of [-0.35, 0.35]) beam(Bk, L(bk, 3.0, bm + db), L(bk, 3.85, bm + db), 0.03, GR2);                  // quadro atrás da tabela
      for (const yy of [3.05, 3.8]) beam(Bk, L(bk, yy, bm - 0.38), L(bk, yy, bm + 0.38), 0.03, GR2);
      box(Bk, T, bu - 0.04, bu + 0.04, y + 2.9, y + 3.95, bm - 0.9, bm + 0.9, WHITE, hex('#e6e8ea'));                  // tabela
      for (const [a, c] of [[-0.9, -0.86], [0.86, 0.9]]) box(Bk, T, bu - 0.045, bu + 0.045, y + 2.9, y + 3.95, bm + a, bm + c, BK, BK);   // borda preta
      for (const [y0, y1] of [[2.9, 2.94], [3.91, 3.95]]) box(Bk, T, bu - 0.045, bu + 0.045, y + y0, y + y1, bm - 0.9, bm + 0.9, BK, BK);
      for (const [y0, y1, b0_, b1_] of [[3.05, 3.1, -0.295, 0.295], [3.45, 3.5, -0.295, 0.295], [3.05, 3.5, -0.295, -0.245], [3.05, 3.5, 0.245, 0.295]])   // quadrado do arremesso (só o contorno)
        box(Bk, T, fr - 0.006, fr + 0.006, y + y0, y + y1, bm + b0_, bm + b1_, OR, OR);
      box(Bk, T, Math.min(fr, fr + sg * 0.12), Math.max(fr, fr + sg * 0.12), y + 2.97, y + 3.07, bm - 0.13, bm + 0.13, OR2, OR2);   // chapa do aro
      beam(Bk, L(fr + sg * 0.1, 3.0, bm), L(hu - sg * 0.21, 3.05, bm), 0.02, OR);                                       // mão-francesa do aro
      const N = 16, r = 0.225, rim = [];
      for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2; rim.push([hu + Math.cos(a) * r, bm + Math.sin(a) * r]); }
      for (let k = 0; k < N; k++) beam(Bk, L(rim[k][0], 3.05, rim[k][1]), L(rim[k + 1][0], 3.05, rim[k + 1][1]), 0.012, OR);   // aro
      // rede: 12 pontos no aro, 4 fileiras de losangos, afinando até 15 cm de raio 42 cm abaixo
      const NP = 12, rows = [[0.225, 0], [0.2, -0.12], [0.175, -0.23], [0.16, -0.33], [0.15, -0.42]];
      const np = (ri, k) => { const [rr, yy] = rows[ri], a = (k + (ri % 2) * 0.5) / NP * Math.PI * 2; return L(hu + Math.cos(a) * rr, 3.05 + yy, bm + Math.sin(a) * rr); };
      for (let ri = 0; ri < rows.length - 1; ri++) for (let k = 0; k < NP; k++) { const dk = ri % 2 ? 1 : 0;
        beam(Bk, np(ri, k), np(ri + 1, k - 1 + dk), 0.006, NET); beam(Bk, np(ri, k), np(ri + 1, k + dk), 0.006, NET); }
      for (let k = 0; k < NP; k++) beam(Bk, np(rows.length - 1, k), np(rows.length - 1, k + 1), 0.006, NET);          // barra de baixo da rede
      maskRect(T, pu - 0.26, pu + 0.26, bm - 0.26, bm + 0.26); }
  }
  { const yC = G(168.5, 15), yF = G(116, 17);   // geometria do basquete e dos gols para a física das bolas
    window.AEDB_SPORT = { yAt: (u, b) => G(u, b),
      hoops: [{ u: 156 + 2.05, b: 15, y: yC + 3.05, bu: 156 + 1.6 }, { u: 181 - 2.05, b: 15, y: yC + 3.05, bu: 181 - 1.6 }],
      goals: [{ ue: 158, sg: 1, back: 157.05, bm: 15, half: 1.5, h: 2.0, y: yC + 0.15 }, { ue: 179, sg: -1, back: 179.95, bm: 15, half: 1.5, h: 2.0, y: yC + 0.15 },
              { ue: 92.9, sg: 1, back: 91.25, bm: 17, half: 2.56, h: 2.08, y: yF + 0.075 }, { ue: 139.1, sg: -1, back: 140.75, bm: 17, half: 2.56, h: 2.08, y: yF + 0.075 }] };
    BOLA_SITES.push(bolaSite(AEDB_O[0], AEDB_O[1], AEDB_ANG, { hoops: window.AEDB_SPORT.hoops, goals: window.AEDB_SPORT.goals, balls: [['bb', 163, 10], ['fs', 168.5, 15], ['fs', 116, 17]], box: [4, 192, -1, 116], near: [-20, 210, -20, 130] }));
    placaAdd(BOLA_SITES[BOLA_SITES.length - 1], 168.5, 25.4, -1, ['c', 'g'], 3.1); placaAdd(BOLA_SITES[BOLA_SITES.length - 1], 116, 29.4, -1, ['g']); }
  // campo de futebol de grama no gramado da frente, onde ficava a quadra
  { const u0 = 92, u1 = 140, b0 = 6, b1 = 28, um = (u0 + u1) / 2, bm = (b0 + b1) / 2, Bk = CB(um, bm), T = TT(0, 0), y = G(um, bm), LN = hex('#eef2ea');
    for (let k = 0; k < 8; k++) ground(u0 + (u1 - u0) * k / 8, u0 + (u1 - u0) * (k + 1) / 8, b0, b1, 0.07, k % 2 ? hex('#5f9c41') : hex('#6cab4a'));   // faixas da grama cortada
    const ln = (a0, a1, c0, c1) => box(Bk, T, Math.min(a0, a1), Math.max(a0, a1), y + 0.075, y + 0.085, Math.min(c0, c1), Math.max(c0, c1), LN, LN);
    const m = 1, w = 0.12;
    ln(u0 + m, u1 - m, b0 + m - w, b0 + m); ln(u0 + m, u1 - m, b1 - m, b1 - m + w); ln(u0 + m - w, u0 + m, b0 + m, b1 - m); ln(u1 - m, u1 - m + w, b0 + m, b1 - m); ln(um - w / 2, um + w / 2, b0 + m, b1 - m);
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, r = 3.2; ln(um + Math.cos(a) * r - 0.07, um + Math.cos(a) * r + 0.07, bm + Math.sin(a) * r - 0.07, bm + Math.sin(a) * r + 0.07); }
    for (const [ue, sg] of [[u0 + m, 1], [u1 - m, -1]]) {   // grandes áreas e gols
      ln(ue, ue + sg * 5, bm - 5, bm - 5 + w); ln(ue, ue + sg * 5, bm + 5 - w, bm + 5); ln(ue + sg * 5 - w / 2, ue + sg * 5 + w / 2, bm - 5, bm + 5);
      const gu = ue - sg * 0.1, gp = W2(gu, bm);   // gol igual ao da praça (society 5 m × 2,2 m com rede)
      socGoal(Bk, { o: [gp[0], y + 0.075, gp[1]], ax: T.ax, ay: [0, 1, 0], az: T.az }, -sg, true); }
  }
  // carros parados no estacionamento da frente
  { const cols = ['#c9ccd1', '#2b2f36', '#8b1e22', '#e8e8e8', '#3b5a8c', '#6d7077'].map(hex);
    [[36.6, 22], [41.8, 22], [49.6, 22], [57.4, 22], [39.2, 30.5], [46.9, 30.5], [54.7, 30.5], [62.5, 30.5], [92, 70], [102, 80], [110, 62], [131, 64]].forEach(([u, b], i) => {
      const Bk = CB(u, b), y = G(u, b), D = TT(u, b), col = cols[i % cols.length], vert = u > 88;
      const [w, l] = vert ? [2.1, 4.2] : [1.8, 4.2], A = vert ? [-w / 2, w / 2, -l / 2, l / 2] : [-w / 2, w / 2, -l / 2, l / 2];
      const p = W2(u, b), ang = AEDB_ANG + (vert ? 0 : Math.PI / 2) + (i % 3 === 1 ? Math.PI : 0);   // mesmo modelo dos carros do bairro (hatch, sedã, SUV e picape), alguns de ré na vaga
      carMesh(Bk, frame(p[0], y, p[1], ang), col, { kind: (i * 3 + 1) % 4 });
      maskRect(D, vert ? A[2] : A[0], vert ? A[3] : A[1], vert ? A[0] : A[2], vert ? A[1] : A[3]); }); }
}
// ---------------- continuação da avenida depois da AEDB (só cenário, não dá para ir até lá) ----------------
// A Av. Prof. Darcy Ribeiro vira a RJ-161: pista dupla com canteiro gramado no meio, postes de concreto com luminária dupla e fiação,
// árvores grandes, ipês floridos, cerca de arame num terreno de capim, uma rua lateral, umas casas e um prédio ao longe.
// Pouca geometria (caixas simples, cada pedaço no seu bloco do mapa) e uma barreira invisível onde a rua termina hoje.
{
  const RD = (W.roads || []).find(r => r.n === 'Avenida Professor Darcy Ribeiro' && r.pts.some(p => p[0] > 450));
  if (RD) {
    const pts = RD.pts, E = pts[0][0] > pts[pts.length - 1][0] ? pts[0] : pts[pts.length - 1], Pv = pts[0][0] > pts[pts.length - 1][0] ? pts[1] : pts[pts.length - 2];
    const a0 = Math.atan2(E[1] - Pv[1], E[0] - Pv[0]), rr = rngFor(461, 77, 5);
    // lado do canteiro: o lado oposto ao da AEDB
    const rgt = [-Math.sin(a0), Math.cos(a0)], aedbSide = Math.sign((AEDB_O[0] - E[0]) * rgt[0] + (AEDB_O[1] - E[1]) * rgt[1]) || 1, MS = aedbSide;
    const LEN = 620, DS = 12, cl = [];   // linha central (curva bem suave para a esquerda)
    { let x = E[0], z = E[1], a = a0; for (let s = 0; s <= LEN; s += DS) { cl.push({ s, x, z, a }); a += 0.0009 * DS * MS; x += Math.cos(a) * DS; z += Math.sin(a) * DS; } }
    const inA = p => { const [u, b] = aedbLoc(p[0], p[1]); return u > -6 && u < 200 && b > -8 && b < 124; };   // dentro do terreno da AEDB (com folga): nada do cenário entra ali
    const at_ = (i, off) => { const c = cl[i], n = [-Math.sin(c.a), Math.cos(c.a)]; return [c.x + n[0] * off, c.z + n[1] * off]; };
    // altura de cada seção: um pouco acima do chão mais alto da largura toda (nada atravessa o asfalto), suavizada
    const Hs = cl.map((c, i) => { let m = -1e9; for (let o = -10; o <= 30; o += 5) { const p = at_(i, o * MS); m = Math.max(m, groundAt(p[0], p[1])); } return m + 0.15; });
    for (let k = 0; k < 3; k++) for (let i = 1; i < Hs.length - 1; i++) Hs[i] = Math.max(Hs[i], (Hs[i - 1] + Hs[i + 1]) / 2);
    Hs[0] = roadY(E[0], E[1]) + 0.02;
    const ASF = hex('#4b4e53'), ASF2 = hex('#53565b'), WL = hex('#e9e9e4'), YL = hex('#e8c33a'), GR = hex('#6e9a45'), GR2 = hex('#8aa356'), DRY = hex('#b9a46a'), CUR = hex('#cfcac0'), POLE = hex('#c9c6bf'), DK = hex('#3a3c3f');
    const strip = (o0, o1, dy, col, i0, i1, fl) => {   // faixa entre dois afastamentos da linha central (o0..o1), da seção i0 até i1
      for (let i = i0; i < i1; i++) { if (inA(at_(i, o0)) || inA(at_(i, o1))) continue; const B = chunkB(...at_(i, (o0 + o1) / 2)), p0 = at_(i, o0), p1 = at_(i, o1), q1 = at_(i + 1, o1), q0 = at_(i + 1, o0), y0 = Hs[i] + dy, y1 = Hs[i + 1] + dy;
        B.quad([p0[0], y0, p0[1]], [q0[0], y1, q0[1]], [q1[0], y1, q1[1]], [p1[0], y0, p1[1]], UP, typeof col === 'function' ? col(i) : col, fl || F_TEX); } };
    const skirt = (o, i0, i1, col) => { for (let i = i0; i < i1; i++) { if (inA(at_(i, o)) || inA(at_(i + 1, o))) continue; const B = chunkB(...at_(i, o)), p = at_(i, o), q = at_(i + 1, o), gp = groundAt(p[0], p[1]) - 0.3, gq = groundAt(q[0], q[1]) - 0.3;
        B.quad([p[0], gp, p[1]], [q[0], gq, q[1]], [q[0], Hs[i + 1], q[1]], [p[0], Hs[i], p[1]], faceN([p[0], gp, p[1]], [q[0], gq, q[1]], [q[0], Hs[i + 1], q[1]], false), DRY, F_PLAIN); } };
    const N_ = cl.length - 1, m = MS;
    // pista 1 (a avenida continua) — 10 m; a faixa amarela dupla vira tracejado branco depois do início do canteiro
    strip(-5 * m, 5 * m, 0, i => i % 2 ? ASF : ASF2, 0, N_);
    strip(-4.75 * m, -4.6 * m, 0.012, WL, 0, N_, F_PLAIN); strip(4.6 * m, 4.75 * m, 0.012, WL, 2, N_, F_PLAIN);
    strip(-0.18, -0.06, 0.012, YL, 0, 3, F_PLAIN); strip(0.06, 0.18, 0.012, YL, 0, 3, F_PLAIN);
    for (let i = 3; i < N_; i++) strip(-0.08, 0.08, 0.012, WL, i, i + 1, F_PLAIN);   // tracejado (um traço por seção)
    // canteiro central gramado (com meio-fio), postes de concreto com luminária dupla e fiação
    strip(5.2 * m, 17 * m, 0.12, i => i % 3 ? GR : GR2, 2, N_); strip(5 * m, 5.2 * m, 0.12, CUR, 2, N_, F_PLAIN); strip(17 * m, 17.2 * m, 0.12, CUR, 2, N_, F_PLAIN);
    // pista 2 (sentido contrário), um pouco mais estreita
    strip(17.2 * m, 26 * m, 0, i => i % 2 ? ASF2 : ASF, 2, N_); strip(17.5 * m, 17.65 * m, 0.012, WL, 2, N_, F_PLAIN); strip(25.6 * m, 25.75 * m, 0.012, WL, 2, N_, F_PLAIN);
    for (let i = 3; i < N_; i++) strip(21.5 * m, 21.65 * m, 0.012, WL, i, i + 1, F_PLAIN);
    strip(-9 * m, -5 * m, 0.08, CUR, 0, N_, F_PLAIN); strip(26 * m, 31 * m, 0.04, i => i % 4 ? GR : DRY, 2, N_);   // calçada e acostamento de grama
    skirt(-9 * m, 0, N_); skirt(31 * m, 2, N_);
    // postes do canteiro e da calçada + fiação
    const poleAt = (i, off, two) => { const p = at_(i, off), B = chunkB(p[0], p[1]), y = Hs[i] + 0.1, T = frame(p[0], y, p[1], cl[i].a);
      box(B, T, -0.16, 0.16, 0, 10.5, -0.16, 0.16, POLE, hex('#b5b2ab')); box(B, T, -0.12, 0.12, 8.6, 8.8, -1.1, 1.1, DK, DK);   // poste e cruzeta
      for (const s of two ? [-1, 1] : [1]) { const sd = s * (off > 0 ? 1 : -1); beam(B, P(T, 0, 9.3, 0), P(T, 0, 10.1, sd * 1.4), 0.06, DK); beam(B, P(T, 0, 10.1, sd * 1.4), P(T, 0, 9.9, sd * 2.6), 0.06, DK); box(B, T, -0.18, 0.18, 9.7, 9.85, sd * 2.4 - 0.35, sd * 2.4 + 0.35, hex('#d9d9d4'), hex('#fff6d8')); }
      return [P(T, 0, 8.7, -1.0), P(T, 0, 8.7, 0), P(T, 0, 8.7, 1.0), P(T, 0, 10.4, 0)]; };
    let prevM = null, prevS = null;
    for (let i = 3; i < N_; i += 3) {
      const tm = poleAt(i, 11 * m, true), ts = inA(at_(i, -7.5 * m)) ? null : poleAt(i, -7.5 * m, false);
      for (const [cur, prev] of [[tm, prevM], [ts, prevS]]) if (prev && cur) for (let k = 0; k < 4; k++) { const a = prev[k], b = cur[k], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.7, (a[2] + b[2]) / 2]; const B = chunkB(mid[0], mid[2]); beam(B, a, mid, 0.025, DK); beam(B, mid, b, 0.025, DK); }
      prevM = tm; prevS = ts; }
    // cerca de arame do terreno de capim (lado da calçada) e o capim seco
    for (let i = 0; i < N_ - 1; i++) { const p = at_(i, -13 * m), q = at_(i + 1, -13 * m); if (inA(p) || inA(q)) continue; const B = chunkB(p[0], p[1]), gp = groundAt(p[0], p[1]), gq = groundAt(q[0], q[1]);
      maskRect(frame((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], q[0] - p[0])), -DS / 2 - 0.5, DS / 2 + 0.5, -0.4, 0.4);   // a cerca também é a barreira desse lado
      beam(B, [p[0], gp, p[1]], [p[0], gp + 1.6, p[1]], 0.06, hex('#d6d3cc'));
      for (const h of [0.5, 1.0, 1.45]) beam(B, [p[0], gp + h, p[1]], [q[0], gq + h, q[1]], 0.012, hex('#8f949a')); }
    for (let i = 4; i < N_ - 1; i += 2) { const p = at_(i, -(16 + rr() * 30) * m); if (inA(p)) { rr(); rr(); rr(); rr(); rr(); rr(); continue; } const B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]), T = frame(p[0], g, p[1], rr() * 3);
      box(B, T, -2.5 - rr() * 3, 2.5 + rr() * 3, -0.2, 0.35 + rr() * 0.5, -2 - rr() * 2, 2 + rr() * 2, rr() < 0.5 ? DRY : hex('#a39360'), hex('#9c8b58')); }
    // árvores: grandes depois da pista 2, ipês rosa e árvores do lado do terreno
    const ipe = (x, z, s) => { const B = chunkB(x, z), g = groundAt(x, z), T = frame(x, g, z, rr() * 3), PK = hex('#d77fb0'), PK2 = hex('#c76aa0'), BR = hex('#5d4636');
      box(B, T, -0.2 * s, 0.2 * s, 0, 3.2 * s, -0.2 * s, 0.2 * s, BR, BR); for (const [u, v] of [[0.9, 0], [-0.7, 0.6], [0, -0.9]]) beam(B, P(T, 0, 2.6 * s, 0), P(T, u * 1.6 * s, 4.4 * s, v * 1.6 * s), 0.12 * s, BR);
      for (const [u, y, v, w] of [[0, 4.6, 0, 1.6], [1.4, 4.3, 0.3, 1.1], [-1.1, 4.4, 1.0, 1.1], [0.2, 4.2, -1.4, 1.0], [0.6, 5.3, 0.4, 0.9]]) box(B, T, (u - w) * s, (u + w) * s, (y - 0.45) * s, (y + 0.45) * s, (v - w) * s, (v + w) * s, rr() < 0.5 ? PK : PK2, PK2); };
    for (let i = 3; i < N_; i++) {
      if (rr() < 0.75) { const p = at_(i, (34 + rr() * 40) * m); tree(chunkB(p[0], p[1]), p[0], p[1], rr() < 0.5 ? 2 : 1, 1.1 + rr() * 0.6, false); }
      if (rr() < 0.35) { const p = at_(i, -(16 + rr() * 26) * m); if (inA(p)) continue; if (rr() < 0.5) ipe(p[0], p[1], 0.9 + rr() * 0.4); else tree(chunkB(p[0], p[1]), p[0], p[1], 1, 0.9 + rr() * 0.4, false); }
      if (i % 6 === 2) { const p = at_(i, 11 * m); tree(chunkB(p[0], p[1]), p[0], p[1], 3, 0.8, false); }   // palmeirinhas no canteiro
    }
    // rua lateral (do lado da calçada) com meio-fio amarelo e duas casas
    { const i = 11, c = cl[i], n = [-Math.sin(c.a), Math.cos(c.a)], sd = -m, dir = [n[0] * sd, n[1] * sd], o = at_(i, -5 * m), y = Hs[i];
      for (let k = 0; k < 4; k++) { const a = [o[0] + dir[0] * k * 8, o[1] + dir[1] * k * 8], b = [o[0] + dir[0] * (k + 1) * 8, o[1] + dir[1] * (k + 1) * 8], tw = [Math.cos(c.a) * 4, Math.sin(c.a) * 4], B = chunkB(a[0], a[1]), ya = Math.max(y - k * 0.1, groundAt(a[0], a[1]) + 0.1), yb = Math.max(y - (k + 1) * 0.1, groundAt(b[0], b[1]) + 0.1);
        B.quad([a[0] - tw[0], ya + 0.01, a[1] - tw[1]], [b[0] - tw[0], yb + 0.01, b[1] - tw[1]], [b[0] + tw[0], yb + 0.01, b[1] + tw[1]], [a[0] + tw[0], ya + 0.01, a[1] + tw[1]], UP, ASF, F_TEX); }
      for (const [du, dv, w, d, col] of [[-9, 22, 8, 7, '#ece7dc'], [10, 26, 9, 8, '#e6dccb'], [-12, 40, 10, 8, '#f1eee6']]) { const p = [o[0] + dir[0] * dv + Math.cos(c.a) * du, o[1] + dir[1] * dv + Math.sin(c.a) * du], B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]), T = frame(p[0], g, p[1], c.a);
        box(B, T, -w / 2, w / 2, -0.4, 3.0, -d / 2, d / 2, hex(col), hex(col).map(v => Math.round(v * 0.9))); hipRoof(B, { o: P(T, 0, 0, 0), ax: T.ax, ay: T.ay, az: T.az }, w, d, 3.0, 1.4, 0.5, hex('#c26a45')); } }
    // prédio ao longe e um galpão
    { const p = at_(N_ - 6, 45 * m), B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]), T = frame(p[0], g, p[1], cl[N_ - 6].a); box(B, T, -7, 7, -1, 34, -6, 6, hex('#dcd8cf'), hex('#c9c4ba'));
      for (let y = 3; y < 33; y += 3.2) box(B, T, -7.05, 7.05, y, y + 1.3, -6.05, 6.05, hex('#7d8a95'), hex('#76828c')); }
    { const p = at_(N_ - 14, -45 * m), B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]), T = frame(p[0], g, p[1], cl[N_ - 14].a); box(B, T, -14, 14, -0.5, 7, -9, 9, hex('#d5d2cb'), hex('#c3c0b8')); B.quad(P(T, -14.5, 7, -9.5), P(T, 14.5, 7, -9.5), P(T, 14.5, 8.6, 0), P(T, -14.5, 8.6, 0), UP, hex('#a9b0b5'), F_TEX); B.quad(P(T, -14.5, 7, 9.5), P(T, 14.5, 7, 9.5), P(T, 14.5, 8.6, 0), P(T, -14.5, 8.6, 0), UP, hex('#9da4a9'), F_TEX); }
    // barreira invisível onde a rua termina hoje (de uma beira à outra, com folga)
    { const TE = frame(E[0], 0, E[1], a0); maskRect(TE, 1, 3, -9.5, 9.5);   // atravessa a pista onde ela terminava
      maskRect(TE, 1, 3, m > 0 ? 9 : -70, m > 0 ? 70 : -9); }   // e o gramado do lado de fora (o lado da AEDB já tem o muro dela e a cerca)
  }
}
