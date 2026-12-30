// ---------------- utility poles with wires (Rua Albert Sabin) ----------------
{
  const PL = W.poles || [], wire = hex('#1b1b1b');
  // postes e luminárias que caíram no asfalto (dados do mapa imprecisos): vão para o lugar mais perto fora do asfalto de TODAS as ruas
  // (o poste fica a 70 cm do meio-fio: antes vários ficavam em cima do meio-fio, metade no asfalto), de preferência na calçada
  { const asf = (x, z) => { const L = roadGrid.get(Math.floor(x / RG) * 100003 + Math.floor(z / RG)) || [];
      for (const sg of L) { if (sg[4]) continue; const a = sg[0], b = sg[1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz; let t = LL ? ((x - a[0]) * dx + (z - a[1]) * dz) / LL : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < sg[3] + 0.7) return true; }
      const f = fieldEC(x, z); return !!(f && f[1] <= 0.7); };
    let n = 0; for (const L of [PL, W.lamps || []]) for (const q of L) { if (!asf(q[0], q[1])) continue; let best = null, alt = null;
      for (let r = 0.25; r < 9 && !best; r += 0.25) for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, x = q[0] + Math.cos(a) * r, z = q[1] + Math.sin(a) * r;
        if (asf(x, z)) continue; if (isWalk(x, z)) { best = [x, z]; break; } if (!alt) alt = [x, z]; }
      best = best || alt; if (best) { (window.__postesLista || (window.__postesLista = [])).push([q[0], q[1], best[0], best[1]]); q[0] = best[0]; q[1] = best[1]; n++; } }
    window.__postesMovidos = n; window.__postesFalta = [PL, W.lamps || []].flat().filter(q => asf(q[0], q[1])).map(q => [q[0], q[1]]); }
await LOADY(72, 'Pondo os telhados');   // tela de carregamento: atualiza e deixa a tela respirar
  const tops = PL.map(([x, z, pa]) => { const y = surfAt(x, z); const B = chunkB(x, z);
    // rua mais próxima: o braço da luminária aponta para ela
    let best = null, bd = 1e9;
    for (const sg of SEGS) { if (sg.t === 'footway') continue; const [d, t] = segDistT(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]); if (d < bd) { bd = d; best = { sg, t }; } }
    let ra = 0;
    if (best) { const { sg, t } = best, qx = sg.a[0] + (sg.b[0] - sg.a[0]) * t, qz = sg.a[1] + (sg.b[1] - sg.a[1]) * t; ra = Math.atan2(qz - z, qx - x); if (bd < 0.3) ra = Math.atan2(sg.b[1] - sg.a[1], sg.b[0] - sg.a[0]) + Math.PI / 2; }
    if (pa !== undefined) ra = pa;   // a rua de onde o poste foi gerado
    const T = frame(x, y, z, ra);   // u = em direção à rua, v = ao longo da rua
    box(B, T, -0.14, 0.14, -0.3, 9, -0.14, 0.14, hex('#b9b6ad'), hex('#a7a49b'));
    box(B, T, -0.07, 0.07, 8.4, 8.55, -0.9, 0.9, hex('#8a8780'), hex('#8a8780'));   // cruzeta ao longo da rua
    for (const v of [-0.75, 0, 0.75]) { box(B, T, -0.05, 0.05, 8.55, 8.75, v - 0.05, v + 0.05, hex('#f0eee8'), hex('#d9d6cf')); }   // isoladores
    box(B, T, -0.2, 0.2, 6.4, 6.9, -0.2, 0.2, hex('#7e848c'), hex('#6c7279'));
    // braço curvo de iluminação pública + luminária "pétala" (como na foto)
    const ARM = hex('#9a9890'), arm = [[0.12, 6.0], [0.6, 6.25], [1.1, 6.6], [1.5, 7.05], [1.85, 7.45], [2.2, 7.65], [2.55, 7.7]];
    for (let k = 0; k < arm.length - 1; k++) beam(B, P(T, arm[k][0], arm[k][1], 0), P(T, arm[k + 1][0], arm[k + 1][1], 0), 0.08, ARM);
    box(B, T, 2.35, 3.05, 7.58, 7.74, -0.22, 0.22, hex('#c9cbc6'), hex('#aeb1ad'));   // corpo da luminária
    box(B, T, 2.45, 2.95, 7.66, 7.8, -0.17, 0.17, hex('#d8dad5'), hex('#bfc2bd'));     // tampa arredondada
    box(B, T, 2.42, 2.98, 7.52, 7.58, -0.18, 0.18, hex('#e9e4d0'), hex('#e9e4d0'));   // difusor (acende à noite)
    maskCircle(x, z, 0.2); PROPS.push({ k: 'poste', x, z, a: ra }); return [x, y, z]; });
  // liga cada poste ao vizinho mais próximo para cada lado da sua rua (antes só ligava postes seguidos na lista e alguns ficavam sem fio)
  const cross = (ax, az, bx, bz, cx, cz, dx, dz) => { const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax), d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx); return d1 * d2 < 0 && d3 * d4 < 0; };
  const crossesRoad = (ax, az, bx, bz) => SEGS.some(sg => sg.t !== 'footway' && cross(ax, az, bx, bz, sg.a[0], sg.a[1], sg.b[0], sg.b[1]));   // fio não passa por cima de rua
  const links = new Set(), pairs = [];
  PL.forEach(([x, z, pa], i) => {
    const sa = (pa !== undefined ? pa : 0) + Math.PI / 2, sx = Math.cos(sa), sz = Math.sin(sa);
    for (const dir of [1, -1]) { let best = -1, bd = 62;
      PL.forEach(([x2, z2], j) => { if (j === i) return; const dx = x2 - x, dz = z2 - z, d = Math.hypot(dx, dz); if (d < 4 || d >= bd) return; const c = (dx * sx + dz * sz) * dir / d; if (c > 0.82 && !crossesRoad(x, z, x2, z2)) { bd = d; best = j; } });
      if (best >= 0) { const k = Math.min(i, best) + ',' + Math.max(i, best); if (!links.has(k)) { links.add(k); pairs.push([i, best]); } } }
  });
  for (const [ia, ib] of pairs) {
    const a = tops[ia], b = tops[ib];
    const B = chunkB((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    for (const [h, off] of [[8.55, -0.8], [8.55, 0.8], [8.55, 0], [6.7, 0]]) {
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), ox = -dz / l * off * 0.0 + (off ? (dz / l) * 0 : 0);
      const pa = [a[0] + (off ? -dz / l * off : 0), a[1] + h, a[2] + (off ? dx / l * off : 0)], pb = [b[0] + (off ? -dz / l * off : 0), b[1] + h, b[2] + (off ? dx / l * off : 0)];
      const n = 4; let prev = pa; if (h > 8) WIRES.push({ a: pa, b: pb, L: Math.hypot(pb[0] - pa[0], pb[2] - pa[2]) });
      for (let k = 1; k <= n; k++) { const t = k / n, sag = Math.sin(t * Math.PI) * 0.55; const p = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t - sag, pa[2] + (pb[2] - pa[2]) * t]; beam(B, prev, p, 0.03, wire, F_UNLIT); prev = p; }
    }
  }
  GLASSIFY = true;
  for (const lm of (W.landmarks || [])) if (lm.type === 'esquina' && !(W.landmarks || []).some(l => l.type === 'as2011' && l.id === '84')) {   // substituída pela casa 84 (Street View 2011) // casa de esquina com jardim (Albert Sabin x Cel. Bruno)
    const [ux, uz] = lm.u, [vx, vz] = lm.v;
    const WP2 = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const B = chunkB(...WP2(17, 17));
    const T0 = { o: [lm.x, 0, lm.z], ax: [ux, 0, uz], ay: [0, 1, 0], az: [vx, 0, vz] };
    const at2 = (u, v, lift) => { const p = WP2(u, v); return { o: [p[0], groundAt(p[0], p[1]) + (lift || 0), p[1]], ax: T0.ax, ay: T0.ay, az: T0.az }; };
    // lawn
    const U0 = 6.2, V0 = 6.2, U1 = 32, V1 = 30, n = 8;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a0 = U0 + (U1 - U0) * i / n, a1 = U0 + (U1 - U0) * (i + 1) / n, b0 = V0 + (V1 - V0) * j / n, b1 = V0 + (V1 - V0) * (j + 1) / n;
      const q = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, v]) => { const p = WP2(u, v); return [p[0], groundAt(p[0], p[1]) + 0.04, p[1]]; });
      B.quad(q[0], q[1], q[2], q[3], UP, (i + j) % 2 ? hex('#6fae4c') : hex('#76b553'), F_TEX);
    }
    // house (one storey, hip roof), set back in the lot
    const hc = at2(20, 19, 0); const [hmin, hmax] = cornersH(frame(hc.o[0], 0, hc.o[2], Math.atan2(uz, ux)), 13, 11);
    const T = { o: [hc.o[0], hmax + 0.1, hc.o[2]], ax: T0.ax, ay: T0.ay, az: T0.az }, wall = hex('#efe0c8');
    box(B, T, -6.5, 6.5, hmin - hmax - 0.5, 0.35, -5.5, 5.5, hex('#c9c5bb'), hex('#c9c5bb'));
    box(B, T, -6.5, 6.5, 0.35, 3.0, -5.5, 5.5, wall, wall);
    hipRoof(B, T, 13, 11, 3.0, 2.6, 0.7, hex('#b5532f'));
    for (const u of [-4, -1, 2.5]) wallFeat(B, T, u - 0.7, u + 0.7, 1.0, 2.3, -5.5, -1, hex('#2c3f58'));
    for (const v of [-3, 0.5, 3.5]) sideFeat(B, T, v - 0.7, v + 0.7, 1.0, 2.3, -6.5, -1, hex('#2c3f58'));
    wallFeat(B, T, 4.2, 5.4, 0.35, 2.5, -5.5, -1, hex('#7a4b2a'));
    maskRect(frame(hc.o[0], 0, hc.o[2], Math.atan2(uz, ux)), -6.5, 6.5, -5.5, 5.5);
    // palms and shrubs in the garden
    for (const [u, v, k, s2] of [[9, 9.5, 3, 1.15], [11, 22, 3, 1.0], [27, 9, 0, 1.0]]) { const p = WP2(u, v); tree(chunkB(p[0], p[1]), p[0], p[1], k, s2, true); }
    for (const [u, v] of [[8, 14], [14, 8], [8, 26]]) { const S = at2(u, v, 0); box(B, S, -0.7, 0.7, 0, 0.9, -0.7, 0.7, hex('#3f8c3a'), hex('#357a31')); PROPS.push({ k: 'arbusto', x: S.o[0], z: S.o[2], a: Math.atan2(uz, ux), s: 1.4 }); }
    // low white wall with gradil on both street sides, behind a grass verge
    const WL = (u0, v0, u1, v1) => {
      const L = Math.hypot(u1 - u0, v1 - v0), m = Math.ceil(L / 2);
      for (let k = 0; k < m; k++) { const a = WP2(u0 + (u1 - u0) * k / m, v0 + (v1 - v0) * k / m), b = WP2(u0 + (u1 - u0) * (k + 1) / m, v0 + (v1 - v0) * (k + 1) / m);
        const ya = groundAt(a[0], a[1]), yb = groundAt(b[0], b[1]);
        beam(B, [a[0], ya + 0.45, a[1]], [b[0], yb + 0.45, b[1]], 0.9, hex('#ece9e2'));
        beam(B, [a[0], ya + 1.55, a[1]], [b[0], yb + 1.55, b[1]], 0.05, hex('#f4f4f4'));
        for (let q = 0; q < 8; q++) { const t = q / 8, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = ya + (yb - ya) * t; beam(B, [x, y + 0.9, z], [x, y + 1.55, z], 0.035, hex('#f4f4f4')); }
        mx.beginPath(); mx.lineWidth = 0.4; mx.strokeStyle = '#000'; mx.moveTo(a[0], a[1]); mx.lineTo(b[0], b[1]); mx.stroke(); }
    };
    WL(U0, V0 + 3.5, U0, V1); WL(U0 + 3.5, V0, U1, V0);
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'sobrado9') { // sobrado de esquina Darci de Carvalho x Cel. José Fernando Bruno (Street View 10/2024)
    const [ux, uz] = lm.u, [vx, vz] = lm.v;
    const WP0 = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const SH = -3, WP = (u, v) => WP0(u + SH, v);           // tudo deslocado 3 m em direção à esquina
    const sideU = v => (5.5 - lm.sn[1] * v) / lm.sn[0] - SH;  // linha do muro ao longo da Cel. Bruno (esquina obtusa)
    const B = chunkB(...WP(15, 14));
    const AX = [ux, 0, uz], AZ = [vx, 0, vz];
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const gy = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const GREEN = hex('#cfe6a8'), GREEN2 = hex('#c6df9c'), STONEC = hex('#cdbfa9'), STONED = hex('#b3a58f'), CAP = hex('#e6e0cf'), TILE = hex('#c45a3a'), TILE2 = hex('#b44f33');
    const BROWN = hex('#5b3326'), BROWN2 = hex('#4a2a1f'), CREAM = hex('#f6efd8'), CREAM2 = hex('#e8ecc8'), BRICK = hex('#9c4a36'), WHITE = hex('#f3f1ea');
    // garden lawn + patio inside the lot
    const U1 = 24.5, V0 = 4.6, V1 = 24.5, LU = (s, v) => sideU(v) + (U1 - sideU(v)) * s;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {   // (mais fatias em u: o chão nivelado acompanha a calçada ao longo da rua)
      const s0 = i / 12, s1 = (i + 1) / 12, b0 = V0 + (V1 - V0) * j / 6, b1 = V0 + (V1 - V0) * (j + 1) / 6;
      const q = [[s0, b0], [s1, b0], [s1, b1], [s0, b1]].map(([s, v]) => { const p = WP(LU(s, v), v), g = WP(LU(s, v) + (s < 0.01 ? 0.2 : s > 0.99 ? -0.2 : 0), Math.max(v, 4.62)); return [p[0], groundAt(g[0], g[1]) + 0.02, p[1]]; });
      const patio = LU(s0, b0) >= 10 && b1 <= 9.5;
      B.quad(q[0], q[1], q[2], q[3], UP, patio ? hex('#cfc6b4') : (i + j) % 2 ? hex('#6aa64a') : hex('#72ae50'), F_TEX);
    }
    // altura única do muro: 2,3 m acima do ponto mais alto do chão nivelado de dentro (por dentro nunca fica baixo)
    let TOPY = -1e9; for (let u = sideU(8) + 1; u <= 24.3; u += 0.5) for (const v of [5.6, 12, 23.8]) { const p = WP(u, v); TOPY = Math.max(TOPY, groundAt(p[0], p[1])); }
    TOPY += 2.3;
    // ---- muro: painéis verde-claro entre pilares revestidos de pedra ----
    const panel = (u0, v0, u1, v1, h) => {
      const L = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(L / 3.2));
      for (let k = 0; k < m; k++) {
        const ua = u0 + (u1 - u0) * k / m, va = v0 + (v1 - v0) * k / m, ub = u0 + (u1 - u0) * (k + 1) / m, vb = v0 + (v1 - v0) * (k + 1) / m;
        const a = WP(ua, va), b = WP(ub, vb), ya = groundAt(a[0], a[1]), yb = groundAt(b[0], b[1]), yl = Math.min(ya, yb) - 0.5, yt = Math.max(TOPY, Math.max(ya, yb) + 1.9);   // topo numa altura só (onde a rua é mais baixa, o muro fica mais alto por fora)
        const T = frame(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0])), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        box(B, T, 0, l, yl, Math.max(ya, yb) + 0.35, -0.16, 0.16, STONED, STONED);           // rodapé de pedra
        box(B, T, 0, l, Math.max(ya, yb) + 0.35, yt, -0.12, 0.12, CAP, k % 2 ? GREEN : GREEN2);
        box(B, T, -0.02, l + 0.02, yt, yt + 0.08, -0.17, 0.17, CAP, CAP);                    // capa
        box(B, T, -0.28, 0.28, yl, yt + 0.16, -0.24, 0.24, STONEC, STONEC);                  // pilar
        if (k === m - 1) box(B, T, l - 0.28, l + 0.28, yl, yt + 0.16, -0.24, 0.24, STONEC, STONEC);
        mx.beginPath(); mx.lineWidth = 0.5; mx.strokeStyle = '#000'; mx.moveTo(a[0], a[1]); mx.lineTo(b[0], b[1]); mx.stroke();
      }
    };
    const MV = 5.0, H = 2.15;
    panel(sideU(24.5), 24.5, sideU(6.6), 6.6, H);   // lado da Cel. Bruno
    panel(sideU(6.6), 6.6, sideU(MV) + 1.2, MV, H);  // canto chanfrado
    panel(sideU(MV) + 1.2, MV, 11.0, MV, H);         // frente, à esquerda do portão
    panel(18.3, MV, 24.5, MV, H);            // frente, à direita da portaria
    panel(24.5, MV, 24.5, 24.5, H);          // lateral direita (fecha o lote)
    panel(24.5, 24.5, sideU(24.5), 24.5, H); // fundo
    { const yard = { x: WP(0, 0)[0], z: WP(0, 0)[1], u: lm.u, v: lm.v, u0: 8.2, u1: 23.8, v0: 21.7, v1: 24.0, nu0: 0, nu1: 0, nv: -1 };   // Layca no quintal dos fundos
      const p = WP(15, 22.8); DOGS.push({ kind: 'golden', x: p[0], z: p[1], a: Math.random() * 6.28, yard, tx: p[0], tz: p[1], wait: 1, ph: 0, wag: 0, spd: 0 }); }
    // ---- portaria: pilares de pedra, portão de garagem marrom, portinha e telhadinho de barro ----
    const g0 = gy(14.5, MV), G = at(0, 0, g0);
    for (const [a, b] of [[11.0, 11.7], [15.5, 16.4], [17.5, 18.3]]) box(B, G, a, b, -0.5, 2.55, MV - 0.3, MV + 0.3, STONEC, STONEC);
    GATE9 = { T: G, uA: 11.7, uB: 15.5, MV, open: 0, target: 0, BROWN, BROWN2, segs: [] };   // portão da garagem: desenhado a cada quadro (abre em duas folhas)
    box(B, G, 16.4, 17.5, -0.1, 2.3, MV - 0.06, MV + 0.06, BROWN, BROWN);                  // portinha social
    box(B, G, 16.55, 17.35, 1.5, 1.85, MV - 0.09, MV + 0.09, hex('#8e7f6a'), hex('#8e7f6a'));
    box(B, G, 15.75, 16.15, 1.6, 1.85, MV - 0.33, MV - 0.3, hex('#e9e4d6'), hex('#e9e4d6'));   // número
    box(B, G, 10.8, 18.5, 2.55, 2.7, MV - 0.55, MV + 0.55, CAP, CAP);                       // laje
    { const TR = at(14.65, MV, g0 + 2.7); hipRoof(B, TR, 7.7, 1.1, 0.0, 0.55, 0.25, TILE); }
    maskRect(at(0, 0, 0), 11.0, 11.7, MV - 0.3, MV + 0.3); maskRect(at(0, 0, 0), 15.5, 18.3, MV - 0.3, MV + 0.3);   // pilares e portinha (o vão do portão é livre quando aberto)
    { const v = 14, u = sideU(v) + 1.3, p = WP(u, v); SOB9_TAPE = [p[0], p[1], Math.atan2(uz, ux)]; }
    { const T2 = v => { const u = sideU(v) + 1.3, p = WP(u, v); return [p[0], p[1], Math.atan2(uz, ux)]; }; SOB9_TAPE_A = T2(11.3); SOB9_FOTOS = [17.4].map(v => { const u = sideU(v) + 1.5, p = WP(u, v); return [p[0], p[1]]; }); SOB9_FOTOS.push(WP(9, 3.4)); SOB9_FOTOS.push(WP(14, 22.6)); /* [3] quintal dos fundos, onde a Layca fica */ { const v = 8, p = WP(sideU(v) + 1.5, v); SOB9_FOTOS.push([p[0], p[1]]); } }   // + jardim da frente, junto ao muro   // + calçada da frente, à esquerda do portão
    // caixa de correio + medidor no painel da direita
    box(B, G, 19.6, 20.1, 1.0, 1.55, MV - 0.22, MV - 0.12, hex('#7a4a2c'), hex('#6a3f25'));
    box(B, G, 22.3, 22.9, 0.6, 1.1, MV - 0.18, MV - 0.12, hex('#b9b6ad'), hex('#a7a49b'));
    // ---- sobrado ----
    const hu0 = 7.6, hu1 = 24.0, hv0 = 9.0, hv1 = 21.0, hw = hu1 - hu0, hd = hv1 - hv0;
    const HC = at((hu0 + hu1) / 2, (hv0 + hv1) / 2, 0);
    const [hmin, hmax] = cornersH(HC, hw, hd);
    const T = at((hu0 + hu1) / 2, (hv0 + hv1) / 2, hmax + 0.1), u = x => x - (hu0 + hu1) / 2, v = y => y - (hv0 + hv1) / 2;
    box(B, T, -hw / 2, hw / 2, hmin - hmax - 0.5, 0.3, -hd / 2, hd / 2, hex('#c9c5bb'), hex('#c9c5bb'));
    box(B, T, -hw / 2, hw / 2, 0.3, 3.1, v(hv0 + 0.4), hd / 2, CREAM2, CREAM2);              // térreo
    box(B, T, -hw / 2 - 0.1, hw / 2 + 0.1, 3.0, 3.3, v(hv0) - 0.6, hd / 2 + 0.1, CAP, CAP); // laje da varanda
    box(B, T, -hw / 2, hw / 2, 3.3, 6.1, v(hv0 + 1.8), hd / 2, CREAM, CREAM);               // andar de cima recuado
    // beiral de telha entre os andares, lado da Rua Nove A
    { const Ts = { o: P(T, -hw / 2 - 0.5, 3.15, 0), ax: [-AX[0], 0, -AX[2]], ay: [0, 1, 0], az: AZ };
      const q = (a, y, b) => P(Ts, a, y, b); B.quad(q(-0.05, 0.25, -hd / 2), q(-0.05, 0.25, hd / 2), q(0.75, -0.15, hd / 2), q(0.75, -0.15, -hd / 2), UP, TILE2, F_TEX); }
    // varanda de cima: colunas, arcos e balaústre branco trabalhado
    const vf = v(hv0) - 0.45, vw = v(hv0 + 1.8);
    const cols = [];
    for (let k = 0; k <= 5; k++) cols.push(-hw / 2 + 0.3 + (hw - 0.6) * k / 5);
    for (const cu of cols) box(B, T, cu - 0.17, cu + 0.17, 3.3, 5.75, vf - 0.17, vf + 0.17, WHITE, hex('#e8e4d8'));
    box(B, T, -hw / 2, hw / 2, 5.75, 6.15, vf - 0.2, vw, CAP, WHITE);                        // viga
    for (let k = 0; k < cols.length - 1; k++) { const a = cols[k] + 0.17, b = cols[k + 1] - 0.17, m = (a + b) / 2, s = (b - a) / 2;
      for (let j = 0; j < 4; j++) { const t = (j + 1) / 5, h = 5.75 - 0.42 * Math.sqrt(1 - t * t) * 0 - 0.42 * (1 - Math.sqrt(1 - t * t * 0.95)) - 0.08 * j; // arcos
        box(B, T, m - s, m - s * t, h - 0.12, 5.75, vf - 0.13, vf + 0.13, WHITE, WHITE); box(B, T, m + s * t, m + s, h - 0.12, 5.75, vf - 0.13, vf + 0.13, WHITE, WHITE); } }
    for (let k = 0; k < cols.length - 1; k++) { const a = cols[k] + 0.17, b = cols[k + 1] - 0.17;
      box(B, T, a, b, 4.25, 4.35, vf - 0.08, vf + 0.08, WHITE, WHITE); box(B, T, a, b, 3.3, 3.4, vf - 0.06, vf + 0.06, WHITE, WHITE);
      for (let q = a + 0.12; q < b - 0.05; q += 0.3) { box(B, T, q - 0.035, q + 0.035, 3.4, 4.25, vf - 0.03, vf + 0.03, WHITE, WHITE); box(B, T, q - 0.11, q + 0.11, 3.75, 3.9, vf - 0.025, vf + 0.025, WHITE, WHITE); } }
    // portas-janelas em arco, marrom escuro com venezianas
    const archWin = (cu, y0, y1, wv, sg, side) => {
      const F = side ? (a, b, c, d) => sideFeat(B, T, a, b, c, d, wv, sg, BROWN2) : (a, b, c, d) => wallFeat(B, T, a, b, c, d, wv, sg, BROWN2);
      F(cu - 0.6, cu + 0.6, y0, y1 - 0.3); F(cu - 0.45, cu + 0.45, y1 - 0.3, y1 - 0.1); F(cu - 0.25, cu + 0.25, y1 - 0.1, y1);
      const S = side ? (a, b) => sideFeat(B, T, a, b, y0, y1 - 0.3, wv, sg, BROWN) : (a, b) => wallFeat(B, T, a, b, y0, y1 - 0.3, wv, sg, BROWN);
      S(cu - 1.0, cu - 0.65); S(cu + 0.65, cu + 1.0);
    };
    for (let k = 0; k < cols.length - 1; k++) if (k !== 3) archWin((cols[k] + cols[k + 1]) / 2, 3.3, 5.6, vw, -1);
    for (const cu of [-4.5, 0, 4.5]) archWin(cu, 0.6, 2.7, v(hv0 + 0.4), -1);
    for (const cv of [-3.5, 1, 4.5]) { archWin(cv, 3.4, 5.6, -hw / 2, -1, true); archWin(cv, 0.7, 2.7, -hw / 2, -1, true); }
    // colunas de tijolinho
    for (const bu of [cols[3] + 0.9]) { box(B, T, bu - 0.3, bu + 0.3, 3.3, 5.75, vw - 0.05, vw + 0.3, BRICK, BRICK); box(B, T, bu - 0.3, bu + 0.3, 0.3, 3.0, v(hv0 + 0.4) - 0.3, v(hv0 + 0.4), BRICK, BRICK); }
    box(B, T, hw / 2 - 1.6, hw / 2 - 0.9, 4.9, 5.35, vw - 0.25, vw, hex('#e9e9e4'), hex('#d6d6d0'));     // ar-condicionado
    // telhado de barro em quatro águas + chaminé de tijolo
    hipRoof(B, T, hw, hd, 6.15, 2.3, 0.8, TILE);
    box(B, T, 1.6, 2.5, 6.6, 9.1, -1.5, -0.6, BRICK, BRICK); box(B, T, 1.45, 2.65, 9.1, 9.3, -1.65, -0.45, hex('#6c3426'), hex('#6c3426'));
    maskRect(at(0, 0, 0), hu0, hu1, hv0, hv1);
    // coqueiro no canto do jardim, árvore escura ao fundo, plantas junto ao muro
    { const p = WP(8.4, 7.6); tree(chunkB(p[0], p[1]), p[0], p[1], 3, 1.25, true); }
    { const p = WP(sideU(22) + 2.5, 22); tree(chunkB(p[0], p[1]), p[0], p[1], 0, 1.1, true); }
    for (const [pu, pv] of [[19.5, 6.0], [22.5, 6.2], [sideU(12) + 1.2, 12], [sideU(16) + 1.2, 16]]) { const S = at(pu, pv); box(B, S, -0.5, 0.5, 0, 0.8, -0.5, 0.5, hex('#4c8f3d'), hex('#3f7c33'), F_TEX); PROPS.push({ k: 'arbusto', x: S.o[0], z: S.o[2], a: Math.atan2(uz, ux), s: 1.0 }); }
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'as2011') {   // casas 369, 84 e 489 da R. Albert Sabin (Street View 10/2011)
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz], AZ2 = [-vz, 0, vx];
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const atR = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y, p[1]], ax: AZ, ay: [0, 1, 0], az: AZ2 }; };   // girado: eixo ao longo da profundidade
    const B = chunkB(...WP((lm.u0 + lm.u1) / 2, 12)), r = rngFor(lm.x, lm.z, 2011), MV = 4.9, T0 = at(0, 0, 0);
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const gmin = (u0, u1, v0, v1) => Math.min(gp(u0, v0), gp(u1, v0), gp(u0, v1), gp(u1, v1));
    const gmax = (u0, u1, v0, v1) => Math.max(gp(u0, v0), gp(u1, v0), gp(u0, v1), gp(u1, v1));
    const mline = (u0, v0, u1, v1) => { mx.beginPath(); mx.lineWidth = 0.5; const p0 = WP(u0, v0), p1 = WP(u1, v1); mx.moveTo(p0[0], p0[1]); mx.lineTo(p1[0], p1[1]); mx.stroke(); };
    // muro ao longo da rua (u) ou de lado (v), em pedaços que acompanham o terreno
    const wallU = (u0, u1, v, h, c, c2, th = 0.1) => { const n = Math.max(1, Math.ceil((u1 - u0) / 3.5)); for (let k = 0; k < n; k++) { const a = u0 + (u1 - u0) * k / n, b = u0 + (u1 - u0) * (k + 1) / n; box(B, at(0, 0, gmin(a, b, v, v)), a, b, -0.6, h, v - th, v + th, c, c2 || c); } maskRect(T0, u0, u1, v - th - 0.05, v + th + 0.05); mline(u0, v, u1, v); };
    const wallV = (u, v0, v1, h, c, c2, th = 0.1) => { const n = Math.max(1, Math.ceil((v1 - v0) / 3.5)); for (let k = 0; k < n; k++) { const a = v0 + (v1 - v0) * k / n, b = v0 + (v1 - v0) * (k + 1) / n; box(B, at(0, 0, gmin(u, u, a, b)), u - th, u + th, -0.6, h, a, b, c, c2 || c); } maskRect(T0, u - th - 0.05, u + th + 0.05, v0, v1); mline(u, v0, u, v1); };
    const win = (T, u0, u1, y0, y1, v, sg, grille) => {   // janela na face v (sg = lado de fora)
      wallFeat(B, T, u0 - 0.08, u1 + 0.08, y0 - 0.08, y1 + 0.08, v, sg, hex('#f2efe6')); wallFeat(B, T, u0, u1, y0, y1, v + sg * 0.01, sg, hex('#2d3a46'));
      if (grille) for (let gu = u0 + 0.12; gu < u1 - 0.05; gu += 0.16) wallFeat(B, T, gu, gu + 0.035, y0, y1, v + sg * 0.02, sg, hex('#eef0ec'));
      wallFeat(B, T, u0 - 0.12, u1 + 0.12, y0 - 0.14, y0 - 0.06, v + sg * 0.02, sg, hex('#f4f1ea'));
    };
    const winS = (T, v0, v1, y0, y1, u, sg) => { sideFeat(B, T, v0 - 0.08, v1 + 0.08, y0 - 0.08, y1 + 0.08, u, sg, hex('#f2efe6')); sideFeat(B, T, v0, v1, y0, y1, u + sg * 0.01, sg, hex('#2d3a46')); };
    const body = (u0, u1, v0, v1, h, wc) => { const g = gmin(u0, u1, v0, v1), T = at(0, 0, g); box(B, T, u0, u1, -0.6, h + (gmax(u0, u1, v0, v1) - g), v0, v1, wc, wc); maskRect(T0, u0, u1, v0, v1); return { T, g, top: h + (gmax(u0, u1, v0, v1) - g) }; };
    const TILE = hex('#b4573b'), TILE2 = hex('#c0663f');
    if (lm.id === '84') {   // casa térrea comprida na esquina com a Cel. Bruno, muro branco-acinzentado manchado
      const WL = hex('#d3cfc6'), WL2 = hex('#c4c0b6'), GR = hex('#a29e95');
      wallU(-27, -6.6, MV, 1.9, WL, WL2);
      for (let k = 0; k < 9; k++) { const u0 = -26 + r() * 19, y0 = 0.2 + r() * 1.2; wallFeat(B, at(0, 0, gp(u0, MV)), u0, u0 + 0.4 + r() * 1.4, y0, y0 + 0.2 + r() * 0.5, MV - 0.1, -1, r() < 0.5 ? GR : hex('#b9b5ab')); }   // manchas de mofo
      for (let u = -27; u < -6.6; u += 3.5) wallFeat(B, at(0, 0, gp(u, MV)), u, Math.min(-6.6, u + 3.5), 0, 0.3, MV - 0.1, -1, hex('#9a968d'));
      { const g = gp(-6.1, MV), T = at(0, 0, g); box(B, T, -6.6, -5.0, -0.6, 2.15, MV - 0.18, MV + 0.18, hex('#bdbab3'), hex('#b2afa8'));   // pilar da esquina
        box(B, T, -6.3, -5.85, 1.05, 1.6, MV - 0.26, MV - 0.18, hex('#8b8c89'), hex('#7c7d7a')); box(B, T, -5.75, -5.35, 1.2, 1.5, MV - 0.24, MV - 0.18, hex('#6f706d'), hex('#6f706d')); maskRect(T0, -6.6, -5.0, MV - 0.3, MV + 0.2); }
      // lado da Cel. Bruno: um trecho de muro e depois grade marrom sobre mureta, com o jardim de grama
      wallV(-5.1, MV, 6.6, 1.9, WL, WL2);
      { const FE = hex('#6a4a38'), LW = hex('#cbc6bc');
        wallV(-5.1, 6.6, 22, 0.45, LW, LW, 0.12);
        for (let v = 6.6; v < 22; v += 0.16) { const g = gp(-5.1, v), T = at(0, 0, g); box(B, T, -5.13, -5.07, 0.45, 1.75, v, v + 0.035, FE, FE); }
        for (let v = 6.6; v <= 22.01; v += 2.2) { const g = gp(-5.1, v), T = at(0, 0, g); box(B, T, -5.17, -5.03, 0, 1.85, v - 0.07, v + 0.07, FE, FE); }
        for (const y of [0.55, 1.7]) { const g = gmin(-5.1, -5.1, 6.6, 22); box(B, at(0, 0, g), -5.14, -5.06, y, y + 0.05, 6.6, 22, FE, FE); } }
      wallV(-5.1, 22, 24, 1.9, WL, WL2); wallU(-27, -5.1, 24, 1.9, hex('#c9c5bb')); wallV(-27, MV, 24, 1.9, hex('#c9c5bb'));
      // casa: bloco principal + ala virada para a Cel. Bruno, telhado de quatro águas
      const CW = hex('#eadfc2');
      const M = body(-24.5, -11, 9, 18.5, 3.0, CW), Mc = at((-24.5 - 11) / 2, (9 + 18.5) / 2, M.g);
      hipRoof(B, Mc, 13.5, 9.5, M.top, 1.7, 0.7, TILE);
      const E = body(-11, -7.2, 10.5, 18.5, 3.0, CW), Ec = at((-11 - 7.2) / 2, 14.5, E.g);
      hipRoof(B, { o: Ec.o, ax: AZ, ay: [0, 1, 0], az: AZ2 }, 8, 3.8, E.top, 1.3, 0.6, TILE2);
      for (const [a, b] of [[-23, -21.6], [-19.5, -18.1], [-15.5, -14.1]]) win(M.T, a, b, 1.0, 2.2, 9, -1, true);
      wallFeat(B, M.T, -17.4, -16.4, 0, 2.2, 9, -1, hex('#7a4b2a'));                                                // porta
      for (const [a, b] of [[11.5, 12.7], [15, 16.2]]) { winS(E.T, a, b, 0.9, 2.1, -7.2, 1); sideFeat(B, E.T, a + 0.15, b - 0.15, 2.1, 2.35, -7.19, 1, hex('#2d3a46')); sideFeat(B, E.T, a + 0.35, b - 0.35, 2.35, 2.5, -7.19, 1, hex('#2d3a46')); }   // janelas em arco
      // varanda com colunas na frente do bloco principal
      { const g = M.g, T = at(0, 0, g); box(B, T, -22.5, -12.5, 2.75, 2.95, 7.0, 9.0, TILE, TILE); box(B, T, -22.6, -12.4, 2.95, 3.05, 7.6, 9.0, TILE2, TILE2);
        for (const u of [-22.2, -19, -16, -12.8]) box(B, T, u - 0.12, u + 0.12, -0.3, 2.75, 7.1, 7.35, hex('#f3ede0'), hex('#e6dfd0'));
        const q = [[-22.5, 7.0], [-12.5, 7.0], [-12.5, 9], [-22.5, 9]].map(([u, v]) => { const p = WP(u, v); return [p[0], g + 0.06, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#b8a48d'), F_TEX); }
      for (const [u, v] of [[-9, 6.5], [-6.5, 20], [-26, 21]]) { const S = at(u, v); box(B, S, -0.6, 0.6, 0, 0.9, -0.6, 0.6, hex('#4c8f3d'), hex('#3f7c33'), F_TEX); }
    } else if (lm.id === '369') {   // muro de blocos sem reboco, portão azul descascado, casa creme recuada
      const BL = hex('#b4a58f'), BL2 = hex('#a99a84'), PIL = hex('#cbc4b7'), CAP = hex('#a85537');
      const pillar = u => { const g = gp(u, MV), T = at(0, 0, g); box(B, T, u - 0.2, u + 0.2, -0.6, 2.15, MV - 0.18, MV + 0.18, PIL, PIL); box(B, T, u - 0.26, u + 0.26, 2.15, 2.27, MV - 0.24, MV + 0.24, CAP, CAP); };
      wallU(-7, -6.1, MV, 2.0, PIL); pillar(-7);
      { const g = gp(-5.6, MV), T = at(0, 0, g); box(B, T, -6.1, -5.15, -0.6, 2.0, MV - 0.05, MV + 0.05, hex('#5d8fb4'), hex('#4f7fa3')); maskRect(T0, -6.1, -5.15, MV - 0.1, MV + 0.1); }   // portinha azul
      wallU(-5.15, -1.35, MV, 2.0, BL, BL2);
      for (let u = -5.15; u < -1.35; u += 0.4) for (let y = 0.0; y < 2.0; y += 0.2) { const k = Math.round(y / 0.2) % 2; const T = at(0, 0, gp(u, MV)); wallFeat(B, T, u + k * 0.2, Math.min(-1.35, u + k * 0.2 + 0.015), y, y + 0.2, MV - 0.1, -1, hex('#958873')); wallFeat(B, T, u, Math.min(-1.35, u + 0.4), y, y + 0.015, MV - 0.1, -1, hex('#958873')); }
      for (const u of [-5.15, -3.25, -1.35]) pillar(u);
      { const g = gp(0.5, MV), T = at(0, 0, g), BLU = hex('#5f93b6');                     // portão de garagem azul, tinta descascando
        box(B, T, -1.35, 2.45, -0.6, 2.0, MV - 0.06, MV + 0.06, BLU, hex('#4f80a2')); maskRect(T0, -1.35, 2.45, MV - 0.1, MV + 0.1);
        for (let k = 0; k < 14; k++) { const u0 = -1.2 + r() * 3.3, y0 = 0.15 + r() * 1.6; wallFeat(B, T, u0, Math.min(2.4, u0 + 0.1 + r() * 0.35), y0, y0 + 0.08 + r() * 0.3, MV - 0.06, -1, r() < 0.6 ? hex('#a9c8dc') : hex('#8a7a66')); }
        for (let u = -1.1; u < 2.4; u += 0.45) wallFeat(B, T, u, u + 0.03, 0.1, 1.95, MV - 0.065, -1, hex('#4a7896')); }
      pillar(2.45);
      wallV(-7, MV, 26, 2.0, hex('#c9c5bb')); wallV(2.6, MV, 26, 2.0, hex('#c9c5bb')); wallU(-7, 2.6, 26, 2.0, hex('#c9c5bb'));
      // casa creme: corpo com telhado de duas águas paralelo à rua + volume da frente com a empena virada para a rua
      const CW = hex('#efe3c8');
      const M = body(-6, 1.9, 10, 19, 3.0, CW); gableRoof(B, at(-2.05, 14.5, M.g), 7.9, 9, M.top, 1.6, 0.6, TILE, CW);
      const F = body(-6, -1.2, 7.5, 10, 3.0, CW); gableRoof(B, atR(-3.6, 8.75, F.g), 2.5, 4.8, F.top, 1.3, 0.5, TILE2, CW);
      win(F.T, -4.6, -2.6, 1.0, 2.2, 7.5, -1, true); win(M.T, -0.2, 1.4, 1.0, 2.2, 10, -1, true);
      { const q = [[-1.35, MV + 0.1], [2.45, MV + 0.1], [2.45, 10], [-1.35, 10]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[1]) + 0.07, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#aaa79e'), F_TEX); }   // garagem

    } else if (lm.id === '389') {   // fachada do print de 2026: muro bege frisado, número 389, porta recuada com degraus, portão de madeira marrom
      const BG = hex('#dcc89c'), BG2 = hex('#cdb98e'), FR = hex('#b9a57c'), CAPC = hex('#c9b78f'), STAIN = hex('#a99e83'), WD = hex('#5b3a27'), WD2 = hex('#4a2f1f'), WD3 = hex('#6b4630');
      const frisos = (T, u0, u1, y1, v) => { for (let y = 0.35; y < y1 - 0.1; y += 0.36) wallFeat(B, T, u0, u1, y, y + 0.025, v, -1, FR); };
      const seg = (u0, u1, h, th = 0.12) => { const T = at(0, 0, gmin(u0, u1, MV, MV)); box(B, T, u0, u1, -0.6, h, MV - th, MV + th, BG, BG2); maskRect(T0, u0, u1, MV - th - 0.05, MV + th + 0.05); mline(u0, MV, u1, MV); frisos(T, u0, u1, h, MV - th); wallFeat(B, T, u0, u1, 0, 0.3, MV - th - 0.005, -1, STAIN); return T; };
      const cap = (T, u0, u1, y, o = 0.06) => box(B, T, u0 - o, u1 + o, y, y + 0.12, MV - 0.2, MV + 0.16, CAPC, BG2);
      const pilar = (u0, u1, h) => { const T = at(0, 0, gmin(u0, u1, MV, MV)); box(B, T, u0, u1, -0.6, h, MV - 0.2, MV + 0.16, BG, BG2); maskRect(T0, u0, u1, MV - 0.25, MV + 0.2); for (let y = 0.35; y < h - 0.1; y += 0.36) wallFeat(B, T, u0, u1, y, y + 0.025, MV - 0.2, -1, FR); return T; };
      // trecho esquerdo com o número, a caixa de correio preta e a caixinha cinza
      const TA = seg(2.6, 4.75, 2.25); cap(TA, 2.6, 4.75, 2.25, 0.02);
      wallFeat(B, TA, 3.6, 4.4, 1.15, 1.55, MV - 0.12, -1, hex('#2b2d30'));                  // caixa de correio
      wallFeat(B, TA, 3.0, 3.2, 1.25, 1.55, MV - 0.12, -1, hex('#8d8a82'));
      wallFeat(B, TA, 3.05, 3.35, 0.28, 0.48, MV - 0.12, -1, hex('#55524c'));                  // respiro
      { // "389" em relevo escuro, em segmentos
        const D = hex('#6e675a'), x0 = 3.55, y0 = 1.72, w = 0.13, h = 0.24, t = 0.025;
        const segs = { 3: 'abcdg', 8: 'abcdefg', 9: 'abcdfg' };
        [3, 8, 9].forEach((dg, i) => { const ux = x0 + i * (w + 0.06); for (const c of segs[dg]) {
          const r_ = { a: [0, w, h - t, h], b: [w - t, w, h / 2, h], c: [w - t, w, 0, h / 2], d: [0, w, 0, t], e: [0, t, 0, h / 2], f: [0, t, h / 2, h], g: [0, w, h / 2 - t / 2, h / 2 + t / 2] }[c];
          wallFeat(B, TA, ux + r_[0], ux + r_[1], y0 + r_[2], y0 + r_[3], MV - 0.125, -1, D); } }); }
      // porta de madeira recuada, com dois degraus na frente
      { const u0 = 4.75, u1 = 5.85, g = gmin(u0, u1, MV, MV), T = at(0, 0, g);
        box(B, T, u0, u1, 2.15, 2.5, MV - 0.12, MV + 0.12, BG, BG2);                            // verga
        for (const [a, b] of [[u0, u0 + 0.12], [u1 - 0.12, u1]]) box(B, T, a, b, -0.6, 2.15, MV - 0.12, MV + 0.45, BG, BG2);
        GATE489 = { T: at(u0 + 0.12, MV + 0.44, g), L: u1 - u0 - 0.24, open: 0, want: 0, WP, door: true, WD, WD2 };   // porta: desenhada a cada quadro (abre para a Pantufa)
        box(B, T, u0 - 0.1, u1 + 0.1, -0.6, 0.04, MV - 0.45, MV + 0.4, hex('#b9b4a8'), hex('#a9a498'));   // soleira (o terreno já está no nível da calçada: sem degraus)
        maskRect(T0, u0, u0 + 0.12, MV - 0.12, MV + 0.5); maskRect(T0, u1 - 0.12, u1, MV - 0.12, MV + 0.5); }
      // trecho mais alto à direita da porta (frontão), terminando em rampa até o pilar do portão
      const TB = seg(5.85, 8.25, 2.45); cap(TB, 4.75, 7.75, 2.5, 0.02);
      { const T = TB; for (let k = 0; k < 6; k++) { const a = 7.75 + k * 0.083, y = 2.5 - k * 0.06; box(B, T, a, a + 0.09, y - 0.1, y + 0.12, MV - 0.2, MV + 0.16, CAPC, BG2); }   // capa descendo em rampa
        box(B, T, 7.75, 8.25, 2.45, 2.5, MV - 0.12, MV + 0.12, BG, BG2);
        for (let k = 0; k < 7; k++) { const u0 = 6 + r() * 2, y0 = 0.4 + r() * 1.4; wallFeat(B, T, u0, u0 + 0.2 + r() * 0.5, y0, y0 + 0.1 + r() * 0.3, MV - 0.125, -1, r() < 0.5 ? STAIN : hex('#ddd3b8')); } }
      // pilares + viga sobre o portão de madeira de correr (tábuas na diagonal)
      const TP1 = pilar(8.3, 8.85, 2.6), TP2 = pilar(12.45, 13.4, 2.6);
      { const T = at(0, 0, gmin(8.3, 13.4, MV, MV)); box(B, T, 8.2, 13.5, 2.6, 2.87, MV - 0.28, MV + 0.16, CAPC, BG2); }
      { const u0 = 8.85, u1 = 12.45, T = at(0, 0, gmin(u0, u1, MV, MV)), h = 2.55;
        GATE389G = { T, u0, u1, MV, h, open: 0, target: 0, WD, WD2, WD3, seg: null };   // portão basculante da garagem: desenhado a cada quadro (abre em folha para cima e vira cobertura)
        const q = [[u0, MV - 0.4], [u1, MV - 0.4], [u1, 9], [u0, 9]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[1]) + 0.035, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#aaa79e'), F_TEX); }
      for (let u = lm.u0; u < lm.u1 - 0.01; u += 1) for (const [va, vb] of [[MV - 0.4, 12], [12, 19], [19, lm.dep]]) {   // quintal cimentado com piso cerâmico (sem grama), no nível do terreno nivelado
        const q = [[u, va], [Math.min(lm.u1, u + 1), va], [Math.min(lm.u1, u + 1), vb], [u, vb]].map(([a, b]) => { const p = WP(a, b); return [p[0], groundAt(p[0], p[1]) + 0.02, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, (Math.round(u) + Math.round(va)) % 2 ? hex('#b9b1a3') : hex('#c3bbad'), F_TEX); }
      NOGRASS.push({ t: 'r', T: T0, u0: lm.u0 - 0.2, u1: lm.u1 + 0.2, v0: MV - 0.3, v1: lm.dep + 0.3 });   // sem tufos de capim dentro do terreno
      wallV(13.4, MV, 26, 2.0, hex('#c9c5bb')); wallU(2.6, 13.6, 26, 2.0, hex('#c9c5bb'));
      // casa térrea creme, telhado de quatro águas, aparecendo por cima do muro
      { const CW = hex('#eadcbc'); const M = body(3.2, 12.8, 9.5, 19, 3.1, CW); hipRoof(B, at(8.0, 14.25, M.g), 9.6, 9.5, M.top, 1.7, 0.7, TILE);
        const Td = at(0, 0, gp(6.9, 9.3)); win(Td, 4.2, 5.6, 1.0, 2.2, 9.5, -1, true); wallFeat(B, Td, 6.4, 7.4, 0, 2.2, 9.5, -1, hex('#7a4b2a')); }   // porta e janela no nível do chão da frente da casa
      { const p = WP(3.2, 3.4); tree(chunkB(p[0], p[1]), p[0], p[1], 0, 0.85, true); }       // árvore na calçada, à esquerda
    } else if (lm.id === '489') {   // sobrado verde-menta (prints 2022/2024): garagem com quarto aberto em cima à esquerda, varanda elevada, grade branca
      const MT = hex('#b5d1c2'), MT2 = hex('#a6c3b4'), MTD = hex('#94b2a3'), RAIL = hex('#eef0ec'), RAIL2 = hex('#dfe2de'), DK = hex('#33393d');
      const pil = (u, w, h) => { const T = at(0, 0, gp(u, MV)); box(B, T, u - w, u + w, -0.6, h, MV - w, MV + w, MT, MT2); box(B, T, u - w - 0.04, u + w + 0.04, h, h + 0.08, MV - w - 0.04, MV + w + 0.04, MTD, MTD); box(B, T, u - 0.05, u + 0.05, h + 0.08, h + 0.3, MV - 0.05, MV + 0.05, RAIL, RAIL); maskRect(T0, u - w, u + w, MV - w, MV + w); };
      const bars = (u0, u1, y0, y1, step, tips) => { for (let u = u0 + step / 2; u < u1; u += step) { const T = at(0, 0, gp(u, MV)); box(B, T, u - 0.017, u + 0.017, y0, y1, MV - 0.017, MV + 0.017, RAIL, RAIL2); if (tips) box(B, T, u - 0.04, u + 0.04, y1, y1 + 0.12, MV - 0.03, MV + 0.03, RAIL, RAIL2); } };
      const rails = (u0, u1, ys) => { const T = at(0, 0, gmin(u0, u1, MV, MV)); for (const y of ys) box(B, T, u0, u1, y, y + 0.045, MV - 0.025, MV + 0.025, RAIL, RAIL2); };
      // frente: portão de correr da garagem, portãozinho, mureta verde com grade branca
      pil(-6.25, 0.25, 2.1);
      bars(-6.0, -1.55, 0.05, 1.95, 0.14, true); rails(-6.0, -1.55, [0.05, 0.95, 1.85]); maskRect(T0, -6.0, -1.55, MV - 0.05, MV + 0.05);
      { const T = at(0, 0, gp(-3.8, MV)); box(B, T, -3.95, -3.65, 0.9, 1.15, MV - 0.04, MV - 0.02, hex('#f4f4f2'), hex('#f4f4f2')); }   // placa do portão
      pil(-1.35, 0.2, 2.25);
      bars(-1.15, 0.2, 0.05, 1.95, 0.14, true); rails(-1.15, 0.2, [0.05, 0.95, 1.85]); maskRect(T0, -1.15, 0.2, MV - 0.05, MV + 0.05);
      pil(0.4, 0.2, 2.25);
      wallU(0.6, 6.5, MV, 0.55, MT, MT2, 0.14);
      bars(0.6, 6.5, 0.55, 1.85, 0.13, true); rails(0.6, 6.5, [0.6, 1.2, 1.82]);
      for (const u of [3.3, 6.3]) pil(u, 0.17, 1.95);
      wallV(-6.5, MV, 24, 2.2, hex('#d2bfa3'), hex('#c4b195')); wallV(6.5, MV, 24, 2.2, hex('#d2bfa3'), hex('#c4b195')); wallU(-6.5, 6.5, 24, 2.2, hex('#d2bfa3'), hex('#c4b195'));
      for (const [a, b, c, d] of [[-6.5, -6.5, MV, 24], [6.5, 6.5, MV, 24], [-6.5, 6.5, 24, 24]]) { const T = at(0, 0, gmin(a, b, c, d)); box(B, T, Math.min(a, b) - 0.14, Math.max(a, b) + 0.14, 2.2, 2.3, Math.min(c, d) - 0.14, Math.max(c, d) + 0.14, TILE, TILE); }   // muro bege com capa de telha (visto da Cel. Bruno)
      const g0 = gmin(-6.2, 5.2, 5.5, 18.5), T = at(0, 0, g0), FL = 2.75, H1 = FL + 2.75, H2 = H1 + 2.75;   // rua (garagem) / varanda e porta principal / sacada
      // garagem aberta embaixo + quarto de cima com mureta e vão aberto (como no print de 2022)
      { const u0 = -6.0, u1 = -1.5, v0 = 6.0, v1 = 13.0, y0 = 2.75;
        box(B, T, u0, u1, -0.6, 0.06, v0, v1, hex('#b3b0a8'), hex('#b3b0a8'));                                   // piso da garagem
        for (const [cu, cv] of [[u0 + 0.2, v0 + 0.2], [u1 - 0.2, v0 + 0.2]]) { box(B, T, cu - 0.2, cu + 0.2, 0, y0, cv - 0.2, cv + 0.2, MT, MT2); maskRect(T0, cu - 0.2, cu + 0.2, cv - 0.2, cv + 0.2); }
        box(B, T, u0, u0 + 0.2, 0, y0, v0 + 2.5, v1, MT, MT2); maskRect(T0, u0, u0 + 0.2, v0 + 2.5, v1);          // parede lateral do fundo da garagem
        box(B, T, u0, u1, y0, y0 + 0.3, v0, v1, MTD, MT2);                                                      // laje
        box(B, T, u0, u1, y0 + 0.3, y0 + 1.25, v0, v0 + 0.18, MT, MT2);                                          // mureta da frente
        box(B, T, u0, u0 + 0.18, y0 + 0.3, y0 + 1.25, v0, v1, MT, MT2);                                          // mureta da lateral esquerda
        box(B, T, u0 + 0.18, u1, y0 + 0.3, y0 + 2.5, v1 - 0.15, v1, DK, DK);                                     // fundo escuro do quarto aberto
        box(B, T, u0 + 0.18, u1, y0 + 0.3, y0 + 0.32, v0 + 0.18, v1 - 0.15, hex('#9a8f80'), hex('#9a8f80'));
        for (const [cu, cv] of [[u0 + 0.12, v0 + 0.12], [u1 - 0.1, v0 + 0.12], [u0 + 0.12, v1 - 0.3]]) box(B, T, cu - 0.12, cu + 0.12, y0 + 0.3, y0 + 2.5, cv - 0.12, cv + 0.12, MT, MT2);   // pilarzinhos do vão
        box(B, T, u0, u1, y0 + 2.5, y0 + 2.62, v0, v1, MT2, MT2);
        hipRoof(B, at((u0 + u1) / 2, (v0 + v1) / 2, g0), u1 - u0, v1 - v0, y0 + 2.62, 0.9, 0.5, TILE); }
      // corpo principal (térreo elevado + 1º andar), telhado de duas águas com empena virada para a lateral
      { const u0 = -3.2, u1 = 5.0, v0 = 9.5, v1 = 18.0;
        box(B, T, u0, u1, -0.6, H2, v0, v1, MT, MT2); maskRect(T0, u0, u1, v0, v1);
        for (const y of [FL, H1]) box(B, T, u0 - 0.03, u1 + 0.03, y - 0.08, y + 0.06, v0 - 0.03, v1 + 0.03, MTD, MTD);
        gableRoof(B, at((u0 + u1) / 2, (v0 + v1) / 2, g0), u1 - u0, v1 - v0, H2, 1.7, 0.6, TILE, MT);
        wallFeat(B, T, -2.4, -1.2, FL, FL + 2.2, v0, -1, hex('#7a3d2a'));                                     // porta vermelha
        win(T, 0.3, 1.8, FL + 0.9, FL + 2.2, v0, -1, false);
        win(T, -1.9, -0.6, H1 + 0.7, H1 + 1.9, v0, -1, false);                                               // janela do 1º andar
        // sacadinha com porta, telhadinho em dois pilares brancos
        wallFeat(B, T, 2.3, 3.4, H1, H1 + 2.2, v0, -1, hex('#2d4a44'));
        box(B, T, 1.8, 4.0, H1 - 0.05, H1 + 0.1, v0 - 1.0, v0, hex('#e9ebe8'), hex('#d8dad6'));
        box(B, T, 1.8, 4.0, H1 + 0.1, H1 + 0.55, v0 - 1.0, v0 - 0.95, RAIL, RAIL2);
        for (const cu of [1.9, 3.9]) box(B, T, cu - 0.07, cu + 0.07, H1 + 0.1, H1 + 2.45, v0 - 0.97, v0 - 0.83, RAIL, RAIL2);
        box(B, T, 1.6, 4.2, H1 + 2.45, H1 + 2.6, v0 - 1.25, v0, TILE, TILE); box(B, T, 1.7, 4.1, H1 + 2.6, H1 + 2.75, v0 - 0.9, v0, TILE2, TILE2);
        box(B, T, 4.2, 4.65, H1 + 1.6, H1 + 2.0, v0 - 0.25, v0, hex('#eeeeea'), hex('#d9d9d4'));                // ar-condicionado
        // lateral esquerda (vista da Cel. Bruno): janelas com toldo cinza + ar-condicionado
        const awn = (vc, y) => { sideFeat(B, T, vc - 0.6, vc + 0.6, y, y + 1.1, u0, -1, hex('#2d3a46')); box(B, T, u0 - 0.55, u0, y + 1.0, y + 1.35, vc - 0.75, vc + 0.75, hex('#8a8c8a'), hex('#777977')); };
        awn(14.5, H1 + 0.7); awn(16.3, FL + 0.8); sideFeat(B, T, 11, 12, 0.8, 1.8, u0, -1, hex('#2d3a46'));
        box(B, T, u0 - 0.3, u0, H1 + 1.7, H1 + 2.1, 11.2, 11.8, hex('#eeeeea'), hex('#d9d9d4')); }
      // volume térreo na lateral esquerda, com a empena virada para a Cel. Bruno
      { const u0 = -6.0, u1 = -3.2, v0 = 13.0, v1 = 18.0;
        box(B, T, u0, u1, -0.6, 3.2, v0, v1, MT, MT2); maskRect(T0, u0, u1, v0, v1);
        gableRoof(B, at((u0 + u1) / 2, (v0 + v1) / 2, g0), u1 - u0, v1 - v0, 3.2, 1.1, 0.4, TILE, MT); }
      // varanda no nível da porta principal (em cima da garagem), coberta, guarda-corpo branco trabalhado
      { const u0 = -1.5, u1 = 5.0, v0 = 6.9, v1 = 9.5;
        box(B, T, u0, u1, -0.6, FL, v0, v1, MT, MT2); maskRect(T0, u0, u1, v0, v1);                           // parede do porão embaixo da varanda
        box(B, T, u0, u1, FL - 0.05, FL + 0.08, v0 - 0.08, v1, MTD, MTD);
        wallFeat(B, T, 2.0, 2.4, 1.2, 1.6, v0, -1, hex('#e9ebe8'));                                             // caixinha de luz
        for (let u = u0 + 0.15; u < u1 - 0.1; u += 0.22) { box(B, T, u - 0.05, u + 0.05, FL + 0.08, FL + 1.0, v0 + 0.02, v0 + 0.1, RAIL, RAIL2); if (Math.round((u - u0) / 0.22) % 3 === 1) box(B, T, u - 0.09, u + 0.09, FL + 0.35, FL + 0.75, v0 + 0.01, v0 + 0.11, RAIL, RAIL2); }   // balaústres com enfeite
        box(B, T, u0, u1, FL + 1.0, FL + 1.07, v0, v0 + 0.14, RAIL, RAIL);
        for (const cu of [u0 + 0.12, 1.6, 4.85]) box(B, T, cu - 0.12, cu + 0.12, FL, FL + 2.45, v0 + 0.02, v0 + 0.26, MT, MT2);
        box(B, T, u0 - 0.1, u1 + 0.6, FL + 2.45, FL + 2.6, v0 - 0.45, v1, TILE, TILE); box(B, T, u0, u1 + 0.5, FL + 2.6, FL + 2.72, v0 - 0.1, v1, TILE2, TILE2);
        box(B, T, u1 + 0.3, u1 + 0.42, 0.2, FL + 2.5, v0 + 0.1, v0 + 0.22, hex('#d9dbd8'), hex('#d9dbd8'));     // calha
        // escada que sobe da esquerda para a direita, entre a grade e a parede, até a varanda
        const n = 12, s0 = -1.0, s1 = 3.4, sv0 = 5.15, sv1 = 6.9, STEP = hex('#c3c6c1'), STEP2 = hex('#b2b5b0');
        for (let k = 0; k < n; k++) { const a = s0 + (s1 - s0) * k / n, b = s0 + (s1 - s0) * (k + 1) / n; box(B, T, a, b, -0.6, FL * (k + 1) / n, sv0, sv1, STEP, STEP2); }
        box(B, T, s1, u1, -0.6, FL, sv0, sv1, STEP, STEP2);                                                     // patamar
        maskRect(T0, s0, u1, sv0, sv1);
        // corrimão branco acompanhando a escada
        for (let k = 0; k <= n; k += 2) { const u = s0 + (s1 - s0) * k / n, y = FL * k / n; box(B, T, u - 0.03, u + 0.03, y, y + 0.95, sv0 + 0.03, sv0 + 0.09, RAIL, RAIL2); }
        { const p0 = P(T, s0, 0.95, sv0 + 0.06), p1 = P(T, s1, FL + 0.95, sv0 + 0.06); beam(B, p0, p1, 0.04, RAIL); }
        box(B, T, s1, u1, FL + 0.95, FL + 1.0, sv0 + 0.03, sv0 + 0.09, RAIL, RAIL);
        for (let u = s1; u < u1; u += 0.22) box(B, T, u - 0.02, u + 0.02, FL, FL + 0.95, sv0 + 0.04, sv0 + 0.08, RAIL, RAIL2); }
      // grama na calçada, lixeira de cesto no poste, aroeira-salsa na frente
      { const q = [[0.6, 3.6], [6.4, 3.6], [6.4, 4.7], [0.6, 4.7]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[1]) + 0.05, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#6aa64c'), F_TEX); }
      { const p = WP(4.2, 4.1), T2 = at(4.2, 4.1), LX = hex('#3a3d40'); box(B, T2, -0.03, 0.03, 0, 0.95, -0.03, 0.03, LX, LX);
        for (const [a, b] of [[-0.25, -0.22], [0.22, 0.25]]) box(B, T2, a, b, 0.95, 1.3, -0.2, 0.2, LX, LX);
        for (let k = -2; k <= 2; k++) box(B, T2, -0.25, 0.25, 0.95, 1.3, k * 0.09 - 0.01, k * 0.09 + 0.01, LX, LX);
        box(B, T2, -0.25, 0.25, 0.95, 0.98, -0.2, 0.2, LX, LX); maskCircle(p[0], p[1], 0.15); PROPS.push({ k: 'lixeira', x: p[0], z: p[1], a: Math.atan2(uz, ux) }); }
      { const T2 = at(-0.5, 5.6); for (let k = 0; k < 6; k++) { const a = k * 1.05; box(B, T2, Math.cos(a) * 0.2 - 0.05, Math.cos(a) * 0.2 + 0.05, 0, 0.6 + (k % 3) * 0.15, Math.sin(a) * 0.2 - 0.12, Math.sin(a) * 0.2 + 0.12, hex('#5f9443'), hex('#4e7f37')); } }   // plantinha atrás da grade (como no print de 2024)
      { const p = WP(-6.9, 6.5); tree(chunkB(p[0], p[1]), p[0], p[1], 3, 1.3, true); }   // palmeira do vizinho à esquerda
      { const yard = { x: lm.x, z: lm.z, u: lm.u, v: lm.v, u0: -6.0, u1: 6.0, v0: 18.5, v1: 23.6, nu0: 0, nu1: 0, nv: -1 };   // quintal dos fundos: Balu e Zatara
        for (const [kind, du, dv] of [['labrador', -3, 21], ['pastor', 3, 21.5]]) { const p = WP(du, dv); DOGS.push({ kind, x: p[0], z: p[1], a: Math.random() * 6.28, yard, tx: p[0], tz: p[1], wait: Math.random() * 3, ph: Math.random() * 6, wag: 0, spd: 0 }); } }
    }
  }
  { // fim da R. Silvio Mageste da Silva (borda oeste, no alto): árvore grande à direita e o túmulo do Balu
    const r = W.roads.find(r => r.n === 'Rua Silvio Mageste da Silva');
    if (r) { let best = null; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1]; for (let t = 0; t <= 1; t += 0.02) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (z > 0 && x > EX0 + 9 && (!best || x < best.x)) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); best = { x, z, fx: (b[0] - a[0]) / L, fz: (b[1] - a[1]) / L }; } } }
      if (best) { const rx = -best.fz, rz = best.fx, tx = best.x + rx * 7.5, tz = best.z + rz * 7.5;   // direita de quem chega pela rua
        const Bt = chunkB(tx, tz), T = frame(tx, groundAt(tx, tz) - 0.2, tz, 0.4), TR = hex('#5d4128'), L1 = hex('#3f7a2e'), L2 = hex('#4d8c36'), L3 = hex('#356b27');
        box(Bt, T, -0.6, 0.6, 0, 4.2, -0.6, 0.6, TR, TR);
        for (const [a, h] of [[0, 3.6], [2.1, 3.3], [4.2, 3.8]]) { const c = Math.cos(a), s_ = Math.sin(a); beam(Bt, P(T, 0, 3.4, 0), P(T, c * 2.6, h + 1.2, s_ * 2.6), 0.35, TR); }
        box(Bt, T, -5.2, 5.2, 4.2, 6.6, -4.8, 4.8, L1, L3); box(Bt, T, -4.2, 4.6, 6.6, 8.4, -3.8, 4.2, L2, L1); box(Bt, T, -2.8, 2.6, 8.4, 9.6, -2.4, 2.8, L1, L1);
        for (const [u, v] of [[-5.8, 1], [5.6, -1.5], [1, 5.2], [-1.5, -5.4]]) box(Bt, T, u - 1.6, u + 1.6, 4.6, 6.2, v - 1.6, v + 1.6, L2, L3);
        maskCircle(tx, tz, 0.7);
        // túmulo: monte de terra com cruz de galhos amarrados, entre a árvore e a rua
        const gx = tx - rx * 3.2 + best.fx * 0.5, gz = tz - rz * 3.2 + best.fz * 0.5, G = frame(gx, groundAt(gx, gz), gz, Math.atan2(rz, rx)), DIRT = hex('#6b4a2e'), DIRT2 = hex('#5c3f27'), BR = hex('#6e5134');
        box(Bt, G, -0.55, 0.55, -0.2, 0.18, -0.9, 0.9, DIRT, DIRT2); box(Bt, G, -0.4, 0.4, 0.18, 0.32, -0.7, 0.7, DIRT2, DIRT2); box(Bt, G, -0.2, 0.2, 0.32, 0.38, -0.4, 0.4, DIRT, DIRT);
        for (const [u, v] of [[0.3, 0.5], [-0.25, -0.4], [0.1, -0.7]]) box(Bt, G, u - 0.06, u + 0.06, 0.2, 0.3, v - 0.05, v + 0.05, hex('#8a8478'), hex('#7a7468'));   // pedrinhas
        beam(Bt, P(G, 0.48, 0.1, 0.0), P(G, 0.5, 1.05, 0.03), 0.07, BR);                       // galho de pé
        beam(Bt, P(G, 0.49, 0.75, -0.3), P(G, 0.49, 0.78, 0.32), 0.06, BR);                     // travessa
        box(Bt, G, 0.43, 0.56, 0.7, 0.83, -0.05, 0.05, hex('#c9b98a'), hex('#c9b98a'));          // amarração de barbante
        box(Bt, G, 0.32, 0.44, 0.33, 0.4, 0.15, 0.3, hex('#d8c54a'), hex('#c23a2a'));             // florzinhas
        maskCircle(gx, gz, 0.5);
        LATE_NOTES.push({ name: '', style: 'note', x: gx, z: gz, y: groundAt(gx, gz) + 0.9, base: 0, look: 0, t: 0, r: 3.2, says: ['R.I.P. Balu'] });
        window.__grave = [gx, gz]; } }
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'baldio') {   // terreno baldio (Street View 10/2011): terra batida, capim, arvorezinhas secas e a ladeira cortada em degraus
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz], r = rngFor(lm.x, lm.z, 11);
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const U0 = -34, U1 = 46, V0 = 5.6, VS = 44, V1 = 62;
    const DIRT = [hex('#9b6f48'), hex('#a77a50'), hex('#8e6440'), hex('#b0835a')], GR = [hex('#7f9a4a'), hex('#8aa452'), hex('#6f8c40'), hex('#9aa85e')];
    // chão: retalhos de terra batida e capim
    for (let u = U0; u < U1; u += 2) for (let v = V0; v < VS; v += 2) {
      const B = chunkB(...WP(u + 1, v + 1)), n = r(), c = n < 0.55 ? DIRT[Math.floor(r() * 4)] : GR[Math.floor(r() * 4)];
      const q = [[u, v], [u + 2, v], [u + 2, v + 2], [u, v + 2]].map(([a, b]) => { const p = WP(a, b); return [p[0], groundAt(p[0], p[1]) + 0.06, p[1]]; });
      B.quad(q[0], q[1], q[2], q[3], UP, c, F_TEX);
      if (n > 0.55 && r() < 0.6) for (let k = 0; k < 3; k++) { const tu = u + r() * 2, tv = v + r() * 2, T = at(tu, tv); box(B, T, -0.12, 0.12, 0, 0.25 + r() * 0.35, -0.12, 0.12, GR[Math.floor(r() * 4)], GR[2]); }   // tufos de capim
    }
    // barranquinho na beira da calçada (como no Street View)
    for (let u = U0; u < U1; u += 3) { const B = chunkB(...WP(u, V0)), T = at(u + 1.5, V0 + 0.8); box(B, T, -1.5, 1.5, -0.3, 0.2 + r() * 0.25, -0.8, 0.8, DIRT[Math.floor(r() * 4)], hex('#a0714a'), F_TEX); }
    // arvorezinhas secas, galhos finos
    for (const [tu, tv] of [[-6, 9], [4, 12], [-18, 16], [14, 20], [26, 14], [-26, 26], [6, 30]]) { const B = chunkB(...WP(tu, tv)), T = at(tu, tv), BR = hex('#6b5a48'), base = P(T, 0, 0, 0), top = P(T, 0, 2.6 + r(), 0);
      beam(B, base, top, 0.1, BR);
      for (let k = 0; k < 5; k++) { const a = r() * 6.28, y = 1.3 + r() * 1.4, l = 0.7 + r() * 0.8, p0 = P(T, 0, y, 0), p1 = [p0[0] + Math.cos(a) * l, p0[1] + 0.6 + r() * 0.5, p0[2] + Math.sin(a) * l]; beam(B, p0, p1, 0.05, BR); }
      const p = WP(tu, tv); maskCircle(p[0], p[1], 0.15); }
    // lixinho jogado
    for (let k = 0; k < 10; k++) { const tu = U0 + 4 + r() * (U1 - U0 - 8), tv = V0 + 1 + r() * 6, B = chunkB(...WP(tu, tv)), T = at(tu, tv); box(B, T, -0.15, 0.15, 0.04, 0.1, -0.1, 0.1, [hex('#e8e8e2'), hex('#5a8ad0'), hex('#d9d2b0')][k % 3], hex('#cfcfc8')); }
    // ladeira do morro ao fundo, cortada em degraus pela escavadeira (barro vermelho com capim em cima)
    const RED = hex('#b2552e'), RED2 = hex('#9d4826'), RED3 = hex('#c46a3c'), TOPG = hex('#7d9246');
    const steps = 5, sd = (V1 - VS) / steps, sh = 1.6;
    for (let u = U0; u < U1; u += 4) { const B = chunkB(...WP(u + 2, (VS + V1) / 2)), g = Math.min(gp(u, VS), gp(u + 4, VS));
      for (let k = 0; k < steps; k++) { const T = at(0, 0, g), v0 = VS + k * sd, y1 = (k + 1) * sh + (r() - 0.5) * 0.25;
        box(B, T, u, u + 4.02, -1.0, y1, v0, V1, k % 2 ? RED : RED3, RED2);
        { const c = WP(u + 2, (v0 + V1) / 2), o = WP(0, 0); PLATS.push({ ox: c[0], oz: c[1], r2: 16 + (V1 - v0) * (V1 - v0) / 4 + 9, ax: AX, az: AZ, u0: u, u1: u + 4.02, v0, v1: k === steps - 1 ? V1 : v0 + sd, y: g + y1 + 0.02, bx: o[0], bz: o[1] }); }   // dá para subir pulando
        const q = [[u, v0 + 0.05], [u + 4.02, v0 + 0.05], [u + 4.02, v0 + sd * 0.45], [u, v0 + sd * 0.45]].map(([a, b]) => P(T, a, y1 + 0.02, b)); B.quad(q[0], q[1], q[2], q[3], UP, TOPG, F_TEX);   // capinzal no patamar
        for (let j = 0; j < 3; j++) wallFeat(B, T, u + r() * 3.5, u + 0.3 + r() * 3.7, y1 - 0.3 - r() * 1.0, y1 - 0.15 - r() * 0.5, v0, -1, RED2);   // marcas da escavadeira
      }
    }
    // rampinhas de tábua (lado esquerdo de quem olha da rua) e a BMX parada do lado
    const WOOD = hex('#a8834f'), WOOD2 = hex('#8e6c3d'), WOOD3 = hex('#c39a5f'), BLK = hex('#9b968c'), BLK2 = hex('#857f74');
    const ramp = (cu, cv, ang, L, h, w) => {   // sobe ao longo de "ang" (em relação ao eixo v do terreno)
      const p = WP(cu, cv), g = groundAt(p[0], p[1]), B = chunkB(p[0], p[1]);
      const ca = Math.cos(ang), sa = Math.sin(ang), F = [AZ[0] * ca + AX[0] * sa, 0, AZ[2] * ca + AX[2] * sa], S = [AX[0] * ca - AZ[0] * sa, 0, AX[2] * ca - AZ[2] * sa];
      const t = Math.atan2(h, L), Tt = { o: [p[0], g + 0.02, p[1]], ax: S, ay: [-F[0] * Math.sin(t), Math.cos(t), -F[2] * Math.sin(t)], az: [F[0] * Math.cos(t), Math.sin(t), F[2] * Math.cos(t)] };
      const Ll = Math.hypot(L, h);
      for (let k = 0; k < 4; k++) { const a = -w / 2 + k * w / 4; box(B, Tt, a + 0.01, a + w / 4 - 0.01, 0, 0.04, 0, Ll, k % 2 ? WOOD : WOOD3, WOOD2); }   // tábuas
      box(B, Tt, -w / 2 - 0.02, w / 2 + 0.02, 0.04, 0.07, Ll * 0.33, Ll * 0.33 + 0.08, WOOD2, WOOD2); box(B, Tt, -w / 2 - 0.02, w / 2 + 0.02, 0.04, 0.07, Ll * 0.72, Ll * 0.72 + 0.08, WOOD2, WOOD2);
      const Tb = { o: [p[0] + F[0] * (L - 0.25), g, p[1] + F[2] * (L - 0.25)], ax: S, ay: [0, 1, 0], az: F };   // tijolos/blocos embaixo da ponta alta
      box(B, Tb, -w / 2 + 0.05, w / 2 - 0.05, 0, h - 0.02, -0.2, 0.2, BLK, BLK2); for (let y = 0.19; y < h; y += 0.19) box(B, Tb, -w / 2 + 0.04, w / 2 - 0.04, y, y + 0.015, -0.205, 0.205, BLK2, BLK2);
      const q = P(Tb, 0, 0, 0); maskCircle(q[0], q[2], 0.3);
    };
    ramp(30, 16, 0.3, 2.2, 0.55, 1.0); ramp(35, 22, -0.4, 1.8, 0.4, 0.9); ramp(26, 25, 2.9, 2.5, 0.7, 1.1);
    { const p = WP(33, 18.6), g = groundAt(p[0], p[1]), B = chunkB(p[0], p[1]), tl = 0.2, a0 = Math.atan2(AX[2], AX[0]) + 0.5;   // BMX prateada, apoiada inclinada
      const K = { o: [p[0], g, p[1]], ax: [Math.cos(a0), 0, Math.sin(a0)], ay: [-Math.sin(a0) * Math.sin(tl), Math.cos(tl), Math.cos(a0) * Math.sin(tl)], az: [-Math.sin(a0) * Math.cos(tl), -Math.sin(tl), Math.cos(a0) * Math.cos(tl)] };
      const tire = hex('#17181b'), fr = hex('#b9bec6'), chrome = hex('#e3e6ea'), rr = 0.25;   // quadro prateado
      const wheel = cu => { for (let q = 0; q < 12; q++) { const b0 = q / 12 * Math.PI * 2, b1 = (q + 1) / 12 * Math.PI * 2; beam(B, P(K, cu + Math.cos(b0) * rr, rr + Math.sin(b0) * rr, 0), P(K, cu + Math.cos(b1) * rr, rr + Math.sin(b1) * rr, 0), 0.07, tire); } for (let q = 0; q < 6; q++) { const b = q / 6 * Math.PI; beam(B, P(K, cu - Math.cos(b) * rr * 0.9, rr - Math.sin(b) * rr * 0.9, 0), P(K, cu + Math.cos(b) * rr * 0.9, rr + Math.sin(b) * rr * 0.9, 0), 0.012, chrome); } };
      wheel(-0.42); wheel(0.42);
      const rear = P(K, -0.42, rr, 0), crank = P(K, -0.05, 0.27, 0), seat = P(K, -0.22, 0.68, 0), head = P(K, 0.3, 0.72, 0), front = P(K, 0.42, rr, 0);
      beam(B, rear, crank, 0.04, fr); beam(B, rear, seat, 0.04, fr); beam(B, crank, seat, 0.05, fr); beam(B, crank, head, 0.055, fr); beam(B, seat, head, 0.05, fr); beam(B, head, front, 0.04, chrome);
      box(B, K, -0.34, -0.1, 0.72, 0.77, -0.06, 0.06, tire, tire);                                   // selim
      beam(B, head, P(K, 0.26, 0.98, 0), 0.035, chrome); beam(B, P(K, 0.26, 0.98, -0.3), P(K, 0.26, 0.98, 0.3), 0.035, chrome);   // guidão alto
      for (const sv of [-0.3, 0.3]) beam(B, P(K, 0.26, 0.98, sv), P(K, 0.2, 0.98, sv), 0.05, tire);
      for (const sv of [-0.12, 0.12]) box(B, K, -0.1, 0.0, 0.25, 0.29, sv - 0.06, sv + 0.06, hex('#2a2a2a'), hex('#2a2a2a'));   // pedais
      maskCircle(p[0], p[1], 0.5); }
    for (const [u0, u1] of [[U0, U0], [U1, U1]]) { const B = chunkB(...WP(u0, (VS + V1) / 2)), g = gp(u0, VS), T = at(0, 0, g); for (let k = 0; k < steps; k++) { const v0 = VS + k * sd; box(B, T, u0 - 0.01, u0 + 0.01, -1, (k + 1) * sh, v0, V1, RED2, RED2); } }
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'wandir1') {   // casa amarela da R. Wandir de Carvalho (Street View): grade branca sobre mureta cinza, varanda à esquerda, óculo redondo
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz], U = a => -32.5 - a;   // a = metros da esquerda para a direita de quem olha da rua
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const B = chunkB(...WP(U(7), 12)), T0 = at(0, 0, 0);
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const gs = [gp(U(0), 5), gp(U(14), 5), gp(U(0), 19), gp(U(14), 19)], g = Math.max(...gs), LB = Math.min(...gs) - g - 0.6, T = at(0, 0, g);
    const YL = hex('#ece0a2'), YL2 = hex('#ddd192'), WH = hex('#f1f2ef'), WH2 = hex('#dfe0dd'), GT = hex('#6f7884'), GT2 = hex('#626a75'), TILE = hex('#b9573a'), DK = hex('#2a2c2f');
    const MV = 5.15;
    const bx = (a0, a1, y0, y1, v0, v1, c, c2) => box(B, T, U(a1), U(a0), y0, y1, v0, v1, c, c2 || c);
    const wf = (a0, a1, y0, y1, v, c) => wallFeat(B, T, U(a1), U(a0), y0, y1, v, -1, c);
    // muro: pilares brancos, mureta de pastilha cinza-azulada, grade branca com arabescos
    for (const [a0, a1, h] of [[0, 0.3, 2.0], [3.5, 3.75, 2.0], [5.0, 5.25, 2.0], [13.6, 14.0, 2.35]]) { bx(a0, a1, LB, h, MV - 0.15, MV + 0.15, WH, WH2); maskRect(T0, U(a1), U(a0), MV - 0.2, MV + 0.2); }
    bx(5.25, 13.6, LB, 0.95, MV - 0.12, MV + 0.12, GT, GT2); maskRect(T0, U(13.6), U(5.25), MV - 0.17, MV + 0.17);
    for (let y = 0.12; y < 0.95; y += 0.12) wf(5.25, 13.6, y, y + 0.012, MV - 0.12, hex('#58606a'));
    bx(5.25, 13.6, 0.95, 1.0, MV - 0.14, MV + 0.14, WH, WH2);
    const grade = (a0, a1, y0, y1) => { for (let a = a0 + 0.06; a < a1; a += 0.13) { bx(a, a + 0.03, y0, y1, MV - 0.015, MV + 0.015, WH, WH2); bx(a - 0.015, a + 0.045, y1, y1 + 0.1, MV - 0.02, MV + 0.02, WH, WH2); }
      for (const y of [y0 + 0.02, y1 - 0.05]) bx(a0, a1, y, y + 0.04, MV - 0.02, MV + 0.02, WH, WH2);
      for (let a = a0 + 0.1; a < a1 - 0.2; a += 0.26) bx(a, a + 0.18, y0 + 0.12, y0 + 0.2, MV - 0.02, MV + 0.02, WH, WH2); };   // faixa de arabescos
    grade(5.25, 13.6, 1.0, 1.85);
    grade(0.3, 3.5, 0.05, 1.85); maskRect(T0, U(3.5), U(0.3), MV - 0.05, MV + 0.05);   // portão da garagem
    grade(3.75, 5.0, 0.05, 1.85); maskRect(T0, U(5.0), U(3.75), MV - 0.05, MV + 0.05); // portãozinho
    // casa térrea amarela em L (planta do Lucas): fundo largo, frente avançando à direita com a janela; no recuo, óculo e porta
    const vF = 9.0, vR = 12.6, v1 = 21.0, aL = 3.8, aM = 7.0, aR = 11.5, H = 2.9;
    bx(aL, aR, LB, H, vR, v1, YL, YL2); bx(aM, aR, LB, H, vF, vR, YL, YL2); maskRect(T0, U(aR), U(aL), vR, v1); maskRect(T0, U(aR), U(aM), vF, vR);
    bx(aL - 0.3, aR + 0.3, LB, 0.15, vF - 0.3, v1, hex('#b5b0a5'), hex('#a7a297'));   // calçadinha / piso da varanda
    hipRoof(B, at(U((0.35 + aR) / 2), (vF + v1) / 2, g), aR - 0.35, v1 - vF, H + 0.05, 2.2, 0.6, TILE);   // telhado cobre também o recuo (varanda) e a garagem
    bx(aL, aL + 0.25, 0.15, H, vF + 0.05, vF + 0.3, YL, YL2); { const p = P(T, U(aL + 0.12), 0, vF + 0.17); maskCircle(p[0], p[2], 0.2); }   // pilar da varanda
    bx(0.35, aM, H - 0.25, H, vF - 0.1, vF + 0.1, YL, YL2);                                 // viga
    bx(0.35, 0.6, 0.15, H, vF + 0.05, vF + 0.3, YL, YL2); { const p = P(T, U(0.47), 0, vF + 0.17); maskCircle(p[0], p[2], 0.2); }   // pilar da frente da garagem
    bx(0.35, aL, H - 0.25, H, v1 - 0.2, v1, YL, YL2); bx(0.35, 0.6, 0.15, H, v1 - 0.3, v1, YL, YL2);   // fundo da garagem
    // óculo redondo com grade e porta branca, na parede recuada
    { const cA = 4.9, cy = 1.75, R = 0.38; for (let k = 0; k < 10; k++) { const y = cy - R + (k + 0.5) * 2 * R / 10, w = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)); wf(cA - w, cA + w, y - R / 10, y + R / 10, vR, hex('#2f343a')); }
      for (const d of [-0.2, 0, 0.2]) wf(cA + d - 0.02, cA + d + 0.02, cy - 0.35, cy + 0.35, vR - 0.01, WH); wf(cA - 0.36, cA + 0.36, cy - 0.02, cy + 0.02, vR - 0.01, WH); }
    wf(5.9, 6.7, 0.15, 2.25, vR, WH); for (let y = 0.5; y < 2.2; y += 0.28) wf(6.0, 6.6, y, y + 0.16, vR - 0.01, hex('#c9ccc9'));
    // janelão com grade branca na frente que avança
    wf(8.1, 10.4, 0.9, 2.2, vF, hex('#2f343a')); for (let a = 8.15; a < 10.4; a += 0.18) wf(a, a + 0.05, 0.9, 2.2, vF - 0.01, WH);
    for (const y of [0.92, 1.55, 2.15]) wf(8.1, 10.4, y, y + 0.05, vF - 0.01, WH);
    // lateral da parte que avança (vista do recuo): janelinha
    box(B, T, U(aM) - 0.01, U(aM) + 0.01, 1.2, 2.0, 10.2, 11.4, hex('#2f343a'), hex('#2f343a'));
    // garagem à esquerda: piso de concreto até o fundo
    { const q = [[0.3, MV + 0.15], [aL - 0.1, MV + 0.15], [aL - 0.1, v1], [0.3, v1]].map(([a, v]) => { const p = WP(U(a), v); return [p[0], Math.max(g, groundAt(p[0], p[1])) + 0.07, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#a9a69e'), F_TEX); }
    // quintal todo com piso de cerâmica (sem grama, pedido do Lucas): da grade até o muro do fundo, no nível da casa (o terreno não fura o piso)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const a0 = 0.1 + (13.75 * i) / 4, a1 = 0.1 + (13.75 * (i + 1)) / 4, w0 = MV - 0.1 + (22.3 - MV + 0.1) * j / 6, w1 = MV - 0.1 + (22.3 - MV + 0.1) * (j + 1) / 6;
      const q = [[a0, w0], [a1, w0], [a1, w1], [a0, w1]].map(([a, v]) => { const p = WP(U(a), v); return [p[0], Math.max(g, groundAt(p[0], p[1])) + 0.05, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, (i + j) % 2 ? hex('#c7bba4') : hex('#c2b69f'), F_TEX); }
    NOGRASS.push({ t: 'r', T: T0, u0: U(13.6), u1: U(0.3), v0: MV - 0.2, v1: 22.5 });
    // muros laterais e do fundo fechando o lote
    const SW = hex('#e3dcc3'), SW2 = hex('#d4cdb4');
    for (const [a0, a1, va, vb] of [[0.0, 0.3, MV, 22.5], [13.6, 14.0, MV, 22.5], [0.0, 14.0, 22.2, 22.5]]) { const n = Math.max(1, Math.ceil((vb - va) / 4)); for (let k = 0; k < n; k++) { const p0 = va + (vb - va) * k / n, p1 = va + (vb - va) * (k + 1) / n; bx(a0, a1, LB, 2.0, p0, p1, SW, SW2); }
      maskRect(T0, U(a1), U(a0), va, vb); mx.beginPath(); mx.lineWidth = 0.5; const q0 = WP(U((a0 + a1) / 2), va), q1 = WP(U((a0 + a1) / 2), vb); if (vb - va > 1) { mx.moveTo(q0[0], q0[1]); mx.lineTo(q1[0], q1[1]); mx.stroke(); } }
    // cadeiras de plástico brancas na varanda
    for (const a of [4.5, 5.4]) { const c = U(a); box(B, T, c - 0.22, c + 0.22, 0.15, 0.6, 10.4, 10.8, WH, WH2); box(B, T, c - 0.22, c + 0.22, 0.6, 1.05, 10.8, 10.86, WH, WH2); }
    wallFeat(B, T, U(13.9), U(13.65), 1.3, 1.7, MV - 0.15, -1, hex('#c9c9c4'));
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'padoca') {   // Padóca: esquina da Av. Antenor O'Reilly com a R. Wandir de Carvalho (Street View 2024)
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz];
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const B = chunkB(...WP(20, 12)), T0 = at(0, 0, 0), r = rngFor(lm.x, lm.z, 77);
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const gs = [gp(5.3, 5.3), gp(33, 5.3), gp(5.3, 19), gp(33, 19), gp(13, 9), gp(20, 5.3)], g = Math.max(...gs, ...[[13, 9], [33, 9], [20, 5.3]].map(([a, b]) => { const p = WP(a, b); return swLevel(p[0], p[1]); })), LB = Math.min(...gs) - g - 0.6, T = at(0, 0, g);
    const fy = (u, v) => { const p = WP(u, v); return swLevel(p[0], p[1]) + 0.01; };   // nível da calçada (liso, sem acompanhar os degraus do terreno)
    const CR = hex('#e9dcbf'), CR2 = hex('#dccfb1'), STN = hex('#8e9093'), STN2 = hex('#7d7f82'), BRN = hex('#7a5038'), TILE = hex('#c2643f'), BLK = hex('#232426'), WHT = hex('#eeefec'), WHT2 = hex('#dcdedb');
    const stone = (Tt, u0, u1, y0, y1, v, sg) => { wallFeat(B, Tt, u0, u1, y0, y1, v, sg, STN); for (let y = y0 + 0.2; y < y1; y += 0.2) wallFeat(B, Tt, u0, u1, y, y + 0.02, v + sg * 0.005, sg, STN2); for (let y = y0; y < y1; y += 0.2) for (let u = u0 + ((y - y0) / 0.2 % 2 ? 0.2 : 0); u < u1; u += 0.4) wallFeat(B, Tt, u, u + 0.02, y, Math.min(y1, y + 0.2), v + sg * 0.005, sg, STN2); };
    const awning = (Tt, u0, u1, y, v, sg) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI / 2, b = (k + 1) / 5 * Math.PI / 2; const q = [P(Tt, u0, y + Math.sin(a) * 0.45, v + sg * Math.cos(a) * 0.6), P(Tt, u1, y + Math.sin(a) * 0.45, v + sg * Math.cos(a) * 0.6), P(Tt, u1, y + Math.sin(b) * 0.45, v + sg * Math.cos(b) * 0.6), P(Tt, u0, y + Math.sin(b) * 0.45, v + sg * Math.cos(b) * 0.6)]; B.quad(q[0], q[1], q[2], q[3], faceN(q[0], q[1], q[2], true), k % 2 ? hex('#8c5a44') : hex('#9b6a52'), F_PLAIN); } };
    const winB = (Tt, u0, u1, y0, y1, v, sg) => { stone(Tt, u0 - 0.35, u1 + 0.35, y0 - 0.3, y1 + 0.25, v, sg); wallFeat(B, Tt, u0, u1, y0, y1, v + sg * 0.01, sg, BRN); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const a = u0 + 0.08 + k * (u1 - u0 - 0.16) / 3, b = a + (u1 - u0 - 0.16) / 3 - 0.06, c = y0 + 0.08 + j * (y1 - y0 - 0.16) / 2, d = c + (y1 - y0 - 0.16) / 2 - 0.06; wallFeat(B, Tt, a, b, c, d, v + sg * 0.02, sg, hex('#2f3a44')); } awning(Tt, u0 - 0.25, u1 + 0.25, y1 + 0.1, v, sg); };
    // texto em blocos de pixel num quadro: Tt.ax = direção da leitura, -Tt.az = lado de quem lê
    const signText = (Tt, u0, u1, y0, y1, v, lines, cols) => {
      const Wc = 96, Hc = 22, c2 = document.createElement('canvas'); c2.width = Wc; c2.height = Hc; const gx = c2.getContext('2d'); gx.textAlign = 'center'; gx.textBaseline = 'middle';
      lines.forEach((l, k) => { gx.font = "bold " + (lines.length > 1 ? 11 : 19) + "px 'VT323', monospace"; gx.fillStyle = cols[k]; gx.fillText(l, Wc / 2, lines.length > 1 ? 6 + k * 11 : 12); });
      const d = gx.getImageData(0, 0, Wc, Hc).data, px = (u1 - u0) / Wc, py = (y1 - y0) / Hc, nn = [-Tt.az[0], 0, -Tt.az[2]];
      for (let y = 0; y < Hc; y++) { let x0 = -1, col = null; for (let x = 0; x <= Wc; x++) { const i = (y * Wc + x) * 4, on = x < Wc && d[i + 3] > 120, c = on ? [d[i], d[i + 1], d[i + 2]] : null, same = on && col && Math.abs(c[0] - col[0]) + Math.abs(c[1] - col[1]) < 60;
        if (x0 >= 0 && !same) { const a = u1 - x * px, b = u1 - x0 * px, yy = y1 - y * py; const q = [P(Tt, a, yy, v), P(Tt, b, yy, v), P(Tt, b, yy - py, v), P(Tt, a, yy - py, v)]; B.quad(q[0], q[1], q[2], q[3], nn, col, F_GLOW); x0 = -1; col = null; }
        if (on && x0 < 0) { x0 = x; col = c; } } } };
    // sobrado creme: 20 m ao longo da R. Wandir, 2 andares, telhado de 4 águas
    const u0 = 13, u1 = 33, v0 = 9, v1 = 19, H1 = 3.1, H2 = 6.1;
    box(B, T, u0, u1, LB, H2, v0, v1, CR, CR2); maskRect(T0, u0, u1, v0, v1);
    hipRoof(B, at((u0 + u1) / 2, (v0 + v1) / 2, g), u1 - u0, v1 - v0, H2, 2.0, 0.6, TILE);
    stone(T, u0, u1, H1 - 0.35, H1 + 0.3, v0, -1);                                               // faixa de pedra entre os andares
    for (const [a, b] of [[14.2, 16.6], [17.8, 20.2], [26.0, 28.0], [29.4, 31.4]]) winB(T, a, b, H1 + 0.8, H1 + 2.1, v0, -1);
    stone(T, 21.6, 24.2, H1 + 0.3, H2, v0, -1);                                                  // coluna de pedra com duas janelinhas em arco
    for (const a of [22.15, 23.15]) { wallFeat(B, T, a, a + 0.35, H1 + 0.9, H1 + 2.2, v0 - 0.02, -1, BRN); wallFeat(B, T, a + 0.06, a + 0.29, H1 + 0.95, H1 + 2.15, v0 - 0.03, -1, hex('#2f3a44')); wallFeat(B, T, a + 0.08, a + 0.27, H1 + 2.2, H1 + 2.32, v0 - 0.02, -1, BRN); }
    stone(T, 21.6, 24.2, 0, H1 - 0.35, v0, -1);
    for (const [a, b] of [[14.0, 16.4], [17.2, 19.8], [25.0, 27.4], [28.2, 30.4]]) { wallFeat(B, T, a, b, 0, 2.5, v0, -1, hex('#2b2b2d')); for (let u = a + 0.12; u < b; u += 0.18) wallFeat(B, T, u, u + 0.05, 0.1, 2.4, v0 - 0.01, -1, hex('#7d7f82')); }   // portas de grade de enrolar
    wallFeat(B, T, 30.8, 32.8, 0, 2.4, v0, -1, hex('#3a3633'));                                    // garagem
    // fim do sobrado virado para a avenida e o terraço: janelas com toldo
    { const Ts = { o: P(T, u0, 0, 0), ax: [-AZ[0], 0, -AZ[2]], ay: [0, 1, 0], az: AX };   // ax = -v, normal = -u (para a avenida)
      for (const c of [-11.5, -15.8]) winB(Ts, c, c + 1.8, H1 + 0.8, H1 + 2.0, 0, -1);
      wallFeat(B, Ts, -12.0, -10.4, 0, 2.4, 0, -1, hex('#4a2f22')); wallFeat(B, Ts, -16.8, -15.3, 0, 2.4, 0, -1, hex('#4a2f22'));
      wallFeat(B, Ts, -18.9, -9.1, 0, 0.9, 0, -1, hex('#5a3a2c')); wallFeat(B, Ts, -14.6, -13.0, 1.0, 2.2, 0, -1, hex('#2f3a44')); }
    // terraço coberto na esquina: piso de cerâmica, toldo metálico em pilares pretos
    { const tu0 = 5.4, tu1 = 20.5, tv0 = 5.3, tv1 = 19;
      // piso de cerâmica no mesmo nível da calçada (acompanha a descida do terreno)
      for (let u = tu0; u < tu1; u += 0.6) for (let v = tv0; v < tv1; v += 0.6) if (u < u0 || v < v0) { const q = [[u, v], [Math.min(tu1, u + 0.6), v], [Math.min(tu1, u + 0.6), Math.min(tv1, v + 0.6)], [u, Math.min(tv1, v + 0.6)]].map(([a, b]) => { const p = WP(a, b); return [p[0], fy(a, b), p[1]]; });
        B.quad(q[0], q[1], q[2], q[3], UP, (((u - tu0) / 0.6 | 0) + ((v - tv0) / 0.6 | 0)) % 2 ? hex('#adb5be') : hex('#9aa3ad'), F_PLAIN); }
      for (const [a0, b0, a1, b1] of [[tu0, tv0, tu0, tv1], [tu0, tv0, tu1, tv0]]) for (let k = 0; k < 24; k++) { const f0 = k / 24, f1 = (k + 1) / 24, ua = a0 + (a1 - a0) * f0, va = b0 + (b1 - b0) * f0, ub = a0 + (a1 - a0) * f1, vb = b0 + (b1 - b0) * f1, pa = WP(ua, va), pb = WP(ub, vb);   // beirada do piso
        B.quad([pa[0], gp(ua, va) - 0.3, pa[1]], [pb[0], gp(ub, vb) - 0.3, pb[1]], [pb[0], fy(ub, vb), pb[1]], [pa[0], fy(ua, va), pa[1]], [-AX[0] * (a1 === a0 ? 1 : 0) - AZ[0] * (b1 === b0 ? 1 : 0), 0, -AX[2] * (a1 === a0 ? 1 : 0) - AZ[2] * (b1 === b0 ? 1 : 0)], hex('#8c949d'), F_PLAIN); }
      PLATS.push({ ox: WP(13, 12)[0], oz: WP(13, 12)[1], r2: 200, ax: AX, az: AZ, bx: lm.x, bz: lm.z, u0: tu0, u1: tu1, v0: tv0, v1: tv1, dy: 0.18 });
      const roofY = u => 3.35 - (u - tu0) * 0.0;   // telhado quase reto, caindo para as ruas
      const sheet = (a0, a1, b0, b1) => { const q = [P(T, a0, 3.1, b0), P(T, a1, 3.1, b0), P(T, a1, 3.4, b1), P(T, a0, 3.4, b1)]; B.quad(q[0], q[1], q[2], q[3], UP, hex('#d6d9dc'), F_PLAIN); box(B, T, a0, a1, 2.95, 3.1, b0 - 0.05, b0 + 0.1, BLK, BLK); for (let a = a0; a < a1; a += 0.35) box(B, T, a, a + 0.06, 3.1, 3.18, b0 - 0.05, b0 + 0.05, hex('#f2f3f4'), hex('#f2f3f4')); };
      sheet(tu0, u0, tv0, tv1); sheet(u0, tu1, tv0, v0);
      box(B, T, tu0, tu0 + 0.12, 2.95, 3.12, tv0, tv1, BLK, BLK);
      for (const [pu, pv] of [[tu0 + 0.1, tv0 + 0.1], [tu0 + 0.1, 12], [tu0 + 0.1, tv1 - 0.2], [9.5, tv0 + 0.1], [tu1 - 0.1, tv0 + 0.1], [15.5, tv0 + 0.1]]) { box(B, T, pu - 0.06, pu + 0.06, LB, 3.05, pv - 0.06, pv + 0.06, BLK, BLK); const p = P(T, pu, 0, pv); maskCircle(p[0], p[2], 0.12); }
      for (let u = tu0 + 0.8; u < u0; u += 1.6) box(B, T, u - 0.04, u + 0.04, 2.9, 3.05, tv0, tv1, BLK, BLK);   // vigas
      // mesas de madeira com cadeiras pretas dobráveis
      const mesa = (mu, mv) => { const Tm = at(0, 0, fy(mu, mv)); box(B, Tm, mu - 0.45, mu + 0.45, 0.72, 0.77, mv - 0.45, mv + 0.45, hex('#6b4a33'), hex('#5a3d29')); for (const [a, b] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) box(B, Tm, mu + a - 0.03, mu + a + 0.03, 0, 0.72, mv + b - 0.03, mv + b + 0.03, BLK, BLK);
        for (const [du, dv, k] of [[0, -0.75, 0], [0, 0.75, 1], [-0.75, 0, 2], [0.75, 0, 3]]) { if (r() < 0.2) continue; const cu = mu + du, cv = mv + dv; box(B, Tm, cu - 0.2, cu + 0.2, 0.44, 0.48, cv - 0.2, cv + 0.2, BLK, BLK); for (const [a, b] of [[-0.17, -0.17], [0.17, 0.17], [-0.17, 0.17], [0.17, -0.17]]) box(B, Tm, cu + a - 0.02, cu + a + 0.02, 0, 0.44, cv + b - 0.02, cv + b + 0.02, BLK, BLK);
          if (k < 2) box(B, Tm, cu - 0.2, cu + 0.2, 0.48, 0.9, cv + (k ? 0.2 : -0.2) - 0.02, cv + (k ? 0.2 : -0.2) + 0.02, BLK, BLK); else box(B, Tm, cu + (k === 3 ? 0.2 : -0.2) - 0.02, cu + (k === 3 ? 0.2 : -0.2) + 0.02, 0.48, 0.9, cv - 0.2, cv + 0.2, BLK, BLK); }
        if (r() < 0.5) box(B, Tm, mu - 0.08, mu + 0.08, 0.77, 0.86, mv - 0.08, mv + 0.08, hex('#c23a2a'), hex('#a92f22'));   // porta-guardanapo vermelho
        const p = P(Tm, mu, 0, mv); maskCircle(p[0], p[2], 0.55); };
      for (const [mu, mv] of [[7.3, 7.6], [10.3, 7.6], [7.3, 11.2], [10.6, 11.0], [7.6, 15.0], [10.8, 15.4], [14.6, 7.2], [17.8, 7.2]]) mesa(mu, mv);
      { const Tl = at(0, 0, fy(12.2, 6.2)), p = P(Tl, 12.2, 0, 6.2); box(B, Tl, 12.0, 12.4, 0, 0.7, 6.0, 6.4, hex('#f2f2ee'), hex('#e6e6e2')); box(B, Tl, 11.98, 12.42, 0.25, 0.42, 5.98, 6.42, hex('#e7b928'), hex('#e7b928')); maskCircle(p[0], p[2], 0.25); }   // lixeira
      { const Tl = at(0, 0, fy(5.6, 6.7)); for (let k = 0; k < 4; k++) { const vv = 6.0 + k * 0.45; box(B, Tl, 5.6, 5.64, 0, 0.5, vv - 0.18, vv + 0.18, hex('#b7bbbf'), hex('#b7bbbf')); } }   // paraciclo
      // faixa da Padóca: virada para a avenida e para a R. Wandir
      { const Ts = { o: P(T, tu0 - 0.05, 0, 0), ax: [-AZ[0], 0, -AZ[2]], ay: [0, 1, 0], az: AX };
        box(B, Ts, -16.5, -7.5, 3.15, 4.35, -0.06, 0, hex('#1d1712'), hex('#1d1712')); for (const vv of [-16.3, -7.7]) box(B, Ts, vv - 0.04, vv + 0.04, 3.0, 3.2, -0.04, 0.02, BLK, BLK);
        signText(Ts, -16.3, -7.7, 3.25, 4.25, -0.08, ['Padóca'], ['#f0a64a']); }
      { box(B, T, 13.4, 20.2, 3.35, 4.45, tv0 - 0.06, tv0, hex('#1d1712'), hex('#1d1712'));
        signText(T, 13.6, 20.0, 3.45, 4.35, tv0 - 0.08, ['Padóca'], ['#f0a64a']); } }
    // frente na R. Wandir depois do terraço: toldo com treliça branca, grade branca alta e portão de garagem
    { const fu0 = 20.5, fu1 = 29, Tf = at(0, 0, g);
      for (let u = fu0; u < 32.8; u += 0.8) { const ub = Math.min(32.8, u + 0.8), q = [[u, 5.3], [ub, 5.3], [ub, v0], [u, v0]].map(([a, b]) => { const p = WP(a, b); return [p[0], fy(a, b), p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#b9b6ad'), F_PLAIN); }
      PLATS.push({ ox: WP(27, 7)[0], oz: WP(27, 7)[1], r2: 120, ax: AX, az: AZ, bx: lm.x, bz: lm.z, u0: fu0, u1: 32.8, v0: 5.3, v1: v0, dy: 0.18 });
      for (let u = fu0; u < fu1; u += 0.14) box(B, Tf, u, u + 0.04, LB, 2.3, 5.3, 5.36, WHT, WHT2);
      for (const y of [0.25, 1.0, 2.2]) box(B, Tf, fu0, fu1, y, y + 0.05, 5.28, 5.38, WHT, WHT2);
      for (let u = fu0; u <= fu1 + 0.01; u += 1.42) box(B, Tf, u - 0.05, u + 0.05, LB, 2.4, 5.26, 5.4, WHT, WHT2);
      maskRect(T0, fu0, fu1, 5.25, 5.45);
      box(B, Tf, fu0, 31.5, 3.0, 3.06, 5.6, v0, hex('#e5e7e9'), hex('#d4d6d8'));                 // telha de fibrocimento
      box(B, Tf, fu0, 31.5, 2.65, 2.7, 5.6, 5.66, WHT, WHT); box(B, Tf, fu0, 31.5, 2.95, 3.0, 5.6, 5.66, WHT, WHT);
      for (let u = fu0; u < 31.4; u += 0.6) { const p0 = P(Tf, u, 2.68, 5.63), p1 = P(Tf, u + 0.3, 2.97, 5.63), p2 = P(Tf, u + 0.6, 2.68, 5.63); beam(B, p0, p1, 0.04, WHT); beam(B, p1, p2, 0.04, WHT); }   // treliça
      for (const u of [fu0 + 0.05, 25, 31.4]) box(B, Tf, u - 0.05, u + 0.05, LB, 2.7, 5.6, 5.7, WHT, WHT2);
      box(B, Tf, 29.0, 29.35, LB, 2.3, 5.2, 5.5, hex('#d8d2c4'), hex('#ccc6b8')); box(B, Tf, 32.8, 33.15, LB, 2.3, 5.2, 5.5, hex('#d8d2c4'), hex('#ccc6b8'));
      box(B, Tf, 29.35, 32.8, fy(31, 5.3) - g - 0.05, 2.1, 5.3, 5.36, hex('#e3e4e2'), hex('#d3d4d2')); maskRect(T0, 29, 33.15, 5.2, 5.5);   // portão branco
      for (const [a, b] of [[29.4, 31.05], [31.1, 32.75]]) { const q = P(Tf, a, 0.1, 5.29), q2 = P(Tf, b, 2.0, 5.29); beam(B, q, q2, 0.03, hex('#c4c6c4')); beam(B, P(Tf, a, 2.0, 5.29), P(Tf, b, 0.1, 5.29), 0.03, hex('#c4c6c4')); }
      box(B, Tf, 31.6, 32.0, 1.2, 1.55, 5.26, 5.29, hex('#e8e8e8'), hex('#e8e8e8')); box(B, Tf, 31.65, 31.95, 1.3, 1.45, 5.25, 5.26, hex('#c8322a'), hex('#c8322a'));   // placa "garagem"
      { const p0 = P(Tf, 31.5, 0.1, 6.3), p1 = P(Tf, 30.4, 3.0, 8.6); for (let k = 0; k < 6; k++) beam(B, [p0[0] + AZ[0] * k * 0.12, p0[1], p0[2] + AZ[2] * k * 0.12].map((x, i) => i === 1 ? x : x + AX[i] * k * 0.12), [p1[0] + AX[0] * k * 0.12, p1[1], p1[2] + AX[2] * k * 0.12], 0.06, hex('#cfd3d6')); } }   // telha de alumínio encostada
    LATE_NOTES.push({ name: '', style: 'note', x: WP(9, 11)[0], z: WP(9, 11)[1], y: g + 1.4, base: 0, look: 0, t: 0, r: 3, says: ['Padóca'] });
  }

  for (const lm of (W.landmarks || [])) if (lm.type === 'posto') {   // posto de gasolina (Street View 10/2024): pátio de concreto, cobertura sobre pilares, bombas, lojinha e a sorveteria
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz];
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const B = chunkB(...WP(26, 22)), T0 = at(0, 0, 0);
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); }, fy = (u, v) => gp(u, v) + 0.15;   // pátio no nível da calçada
    const ufront = v => 5.8 + 0.326 * v;   // linha da R. Astor (diagonal; o terreno começa depois da calçada dela)
    const gs = [gp(8, 8), gp(38, 8), gp(17, 30), gp(38, 30)], g = Math.max(...gs) + 0.15, LB = Math.min(...gs) - g - 0.6, T = at(0, 0, g);
    const CON = hex('#cfc9bd'), CON2 = hex('#c2bcb0'), CURB = hex('#eeeeea'), WH = hex('#efeee9'), WH2 = hex('#dddcd6'), GR = hex('#9c9fa4'), COL = hex('#76493b'), DK = hex('#2a2c30');
    // pátio de concreto (acompanha o terreno), placas de concreto com juntas
    for (let u = 4; u < 39; u += 1.5) for (let v = 5.5; v < 31; v += 1.5) {
      const ua = Math.max(u, ufront(v)), ub = Math.min(39, u + 1.5), vb = Math.min(31, v + 1.5); if (ub - ua < 0.05) continue;
      const q = [[ua, v], [ub, v], [ub, vb], [Math.max(u, ufront(vb)), vb]].map(([a, b]) => { const p = WP(a, b); return [p[0], fy(a, b), p[1]]; });
      B.quad(q[0], q[1], q[2], q[3], UP, ((u / 1.5 | 0) + (v / 1.5 | 0)) % 3 ? CON : CON2, F_PLAIN); }
    PLATS.push({ ox: WP(22, 18)[0], oz: WP(22, 18)[1], r2: 900, ax: AX, az: AZ, bx: lm.x, bz: lm.z, u0: 4, u1: 39, v0: 5.5, v1: 31, dy: 0.15, cut: ufront });
    const flat = (u, v, w, d, y, c) => { const q = [[u - w, v - d], [u + w, v - d], [u + w, v + d], [u - w, v + d]].map(([a, b]) => { const p = WP(a, b); return [p[0], fy(a, b) + y, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, c, F_PLAIN); };
    for (const [u, v] of [[18, 9], [27, 8.5], [33, 12], [16, 22], [36, 22.5], [15, 15]]) flat(u, v, 0.35, 0.35, 0.012, hex('#4a4a4c'));   // tampas de inspeção
    for (let k = 0; k < 14; k++) { const a = k / 14 * 2.2, u = 21 + Math.cos(a) * 7, v = 9 + Math.sin(a) * 4; flat(u, v, 0.35, 0.09, 0.01, hex('#aaa498')); }   // marcas de pneu
    // canteiro triangular na esquina, com meio-fio pintado de branco e um poste alto
    { const pts = [[ufront(5.8) + 0.3, 5.8], [16, 5.8], [ufront(9) + 0.3, 9]];
      for (let i = 0; i < 3; i++) { const [a0, b0] = pts[i], [a1, b1] = pts[(i + 1) % 3]; const p0 = WP(a0, b0), p1 = WP(a1, b1); beam(B, [p0[0], fy(a0, b0) + 0.1, p0[1]], [p1[0], fy(a1, b1) + 0.1, p1[1]], 0.18, CURB); }
      const q = pts.map(([a, b]) => { const p = WP(a, b); return [p[0], fy(a, b) + 0.14, p[1]]; }); B.quad(q[0], q[1], q[2], q[2], UP, hex('#b7ae9c'), F_PLAIN);
      const pp = WP(ufront(6.6) + 1.2, 6.6); beam(B, [pp[0], fy(ufront(6.6) + 1.2, 6.6), pp[1]], [pp[0], fy(ufront(6.6) + 1.2, 6.6) + 7.5, pp[1]], 0.12, hex('#8d8a84')); }
    // cobertura das bombas: laje fina sobre 6 pilares, platibanda branca frisada
    const cu0 = 15, cu1 = 35, cv0 = 10.5, cv1 = 21.5, CH = 4.7;
    for (const pu of [17.5, 25, 32.5]) for (const pv of [13, 19]) { box(B, T, pu - 0.18, pu + 0.18, LB, CH, pv - 0.18, pv + 0.18, COL, COL); maskRect(T0, pu - 0.25, pu + 0.25, pv - 0.25, pv + 0.25); }
    box(B, T, cu0, cu1, CH, CH + 0.25, cv0, cv1, hex('#b9bbbf'), GR);   // laje (forro cinza)
    box(B, T, cu0 - 0.05, cu1 + 0.05, CH + 0.25, CH + 1.0, cv0 - 0.05, cv1 + 0.05, WH, WH);   // platibanda
    for (let u = cu0 + 0.4; u < cu1; u += 0.6) { wallFeat(B, T, u, u + 0.08, CH + 0.3, CH + 0.95, cv0 - 0.05, -1, hex('#c9cacd')); wallFeat(B, T, u, u + 0.08, CH + 0.3, CH + 0.95, cv1 + 0.05, 1, hex('#c9cacd')); }
    for (let k = 0; k < 5; k++) { const u = cu0 + 2 + k * 4; box(B, T, u - 0.5, u + 0.5, CH - 0.03, CH, 15.6, 16.4, hex('#fbfbf2'), hex('#fbfbf2')); }   // luminárias
    // ilhas com bombas de combustível
    for (const iu of [19.2, 25, 30.8]) {
      const yi = fy(iu, 16) - g;
      box(B, T, iu - 1.6, iu + 1.6, LB, yi + 0.18, 15.3, 16.7, hex('#d9d6cf'), hex('#3a3a3a')); maskRect(T0, iu - 1.6, iu + 1.6, 15.3, 16.7);
      for (const du of [-0.8, 0.8]) { const u = iu + du;
        box(B, T, u - 0.38, u + 0.38, yi + 0.18, yi + 1.95, 15.65, 16.35, hex('#d8dadc'), hex('#c4c7ca'));   // corpo da bomba
        for (const sv of [-1, 1]) { const vf = sv < 0 ? 15.64 : 16.36; wallFeat(B, T, u - 0.28, u + 0.28, yi + 1.2, yi + 1.7, vf, sv, hex('#2b3036')); wallFeat(B, T, u - 0.25, u + 0.25, yi + 0.5, yi + 1.05, vf, sv, hex('#5b6066')); wallFeat(B, T, u - 0.3, u + 0.3, yi + 1.78, yi + 1.9, vf, sv, hex('#3f63b7')); }
        box(B, T, u - 0.3, u + 0.3, yi + 1.95, yi + 2.15, 15.7, 16.3, hex('#3f63b7'), hex('#3f63b7')); }
      box(B, T, iu - 1.75, iu - 1.55, yi + 0.18, yi + 0.95, 15.9, 16.1, hex('#e8c227'), hex('#e8c227')); box(B, T, iu + 1.55, iu + 1.75, yi + 0.18, yi + 0.95, 15.9, 16.1, hex('#e8c227'), hex('#e8c227'));   // protetores amarelos
    }
    // lojinha / escritório nos fundos: térreo branco, porta amarela, portas de enrolar, platibanda
    { const bu0 = 17, bu1 = 38, bv0 = 24, bv1 = 30.5, BH = 3.4;
      box(B, T, bu0, bu1, LB, BH, bv0, bv1, WH, WH2); box(B, T, bu0 - 0.1, bu1 + 0.1, BH, BH + 0.5, bv0 - 0.1, bv1 + 0.1, WH2, WH2); maskRect(T0, bu0, bu1, bv0, bv1);
      wallFeat(B, T, 18.3, 19.4, 0, 2.2, bv0, -1, hex('#e3b73f')); wallFeat(B, T, 20.5, 23.3, 0, 2.6, bv0, -1, hex('#9aa0a6')); wallFeat(B, T, 24.1, 26.9, 0, 2.6, bv0, -1, hex('#9aa0a6'));
      for (let y = 0.2; y < 2.6; y += 0.18) { wallFeat(B, T, 20.5, 23.3, y, y + 0.03, bv0 - 0.01, -1, hex('#7f858b')); wallFeat(B, T, 24.1, 26.9, y, y + 0.03, bv0 - 0.01, -1, hex('#7f858b')); }
      wallFeat(B, T, 28, 32.5, 1.0, 2.3, bv0, -1, hex('#33465c')); wallFeat(B, T, 33.5, 36.5, 0, 2.3, bv0, -1, hex('#33465c'));   // vitrine e porta de vidro
      wallFeat(B, T, 36.9, 37.7, 1.2, 2.2, bv0, -1, hex('#33465c'));
      // muro baixo branco dos fundos e do lado
      box(B, T, 39, 40.4, LB, 2.2, 5.5, 31, WH, WH2); maskRect(T0, 39, 40.4, 5.5, 31); }
    // carros parados (Street View): branco na frente, prata e cinza sob a cobertura, caminhãozinho branco e uma moto
    const car = (u, v, a, c) => { const p = WP(u, v), K = frame(p[0], fy(u, v), p[1], Math.atan2(AX[2], AX[0]) + a); carMesh(B, K, hex(c)); maskRect(T0, u - 2.2, u + 2.2, v - 1.1, v + 1.1); };
    car(22, 9.2, 0.15, '#f1f1ee'); car(28, 18.2, 0, '#b8bcc2'); car(22, 13.8, 0, '#8a8f96'); car(36.3, 14.2, 1.5, '#c63a32');
    { const p = WP(20.5, 22.3), K = frame(p[0], fy(20.5, 22.3), p[1], Math.atan2(AX[2], AX[0]) + 0.05);   // caminhãozinho 3/4 branco com carroceria de madeira (frente em +u)
      const Q_ = (u, y, v) => P(K, u, y, v), nK = (a, b, c) => N(K, a, b, c);
      const WHT = hex('#f1f1ee'), WHT2 = hex('#dcdcd8'), GLS = hex('#2d3f55'), TIRE = hex('#18191c'), RIM = hex('#b9bcc0'), CHS = hex('#26282c'), WOOD = hex('#9a7448'), WOOD2 = hex('#7d5c36'), POST = hex('#3c5f8a');
      // roda: prisma de 12 lados com eixo ao longo de v, aro cinza e cubo
      const wheel = (cu, cv, r, w) => { const n = 12, v0 = cv - w / 2, v1 = cv + w / 2, pt = (k, rr, v) => { const a = k / n * Math.PI * 2; return Q_(cu + Math.cos(a) * rr, r + Math.sin(a) * rr, v); };
        for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; B.quad(pt(k, r, v0), pt(k + 1, r, v0), pt(k + 1, r, v1), pt(k, r, v1), nK(Math.cos(a), Math.sin(a), 0), TIRE, F_PLAIN); }
        for (const [v, sg] of [[v0, -1], [v1, 1]]) { const c = Q_(cu, r, v + sg * 0.005); for (let k = 0; k < n; k++) { B.tri(Q_(cu, r, v), pt(k, r, v), pt(k + 1, r, v), nK(0, 0, sg), TIRE, F_PLAIN); B.tri(c, pt(k, r * 0.62, v + sg * 0.005), pt(k + 1, r * 0.62, v + sg * 0.005), nK(0, 0, sg), RIM, F_PLAIN); }
          box(B, K, cu - 0.08, cu + 0.08, r - 0.08, r + 0.08, v + sg * 0.005, v + sg * 0.04, hex('#8a8d91'), hex('#8a8d91')); } };
      wheel(2.05, -0.92, 0.42, 0.26); wheel(2.05, 0.92, 0.42, 0.26);                                     // dianteiras
      for (const sv of [-1, 1]) { wheel(-2.0, sv * 0.78, 0.42, 0.24); wheel(-2.0, sv * 1.03, 0.42, 0.24); } // traseiras duplas
      box(B, K, -3.35, 2.8, 0.55, 0.72, -0.42, 0.42, CHS, CHS);                                               // chassi
      for (const cu of [2.05, -2.0]) box(B, K, cu - 0.06, cu + 0.06, 0.36, 0.48, -0.9, 0.9, CHS, CHS);        // eixos
      // paralamas
      for (const sv of [-1, 1]) { box(B, K, 1.55, 2.55, 0.86, 0.92, sv * 0.78, sv * 1.08, CHS, CHS); }
      // cabine: parte de baixo (portas e frente), parte de cima com para-brisa inclinado
      box(B, K, 0.95, 2.85, 0.72, 1.55, -1.06, 1.06, WHT, WHT2);
      { const ub = 2.72, ut = 2.42, uB = 1.0, y0 = 1.55, y1 = 2.45, w = 1.04;
        const s0 = [Q_(uB, y0, -w), Q_(ub, y0, -w), Q_(ut, y1, -w), Q_(uB, y1, -w)], s1 = [Q_(uB, y0, w), Q_(ub, y0, w), Q_(ut, y1, w), Q_(uB, y1, w)];
        B.quad(s0[0], s0[1], s0[2], s0[3], nK(0, 0, -1), WHT, F_PLAIN); B.quad(s1[1], s1[0], s1[3], s1[2], nK(0, 0, 1), WHT, F_PLAIN);
        B.quad(s0[3], s0[2], s1[2], s1[3], nK(0, 1, 0), WHT2, F_PLAIN);                                       // teto
        B.quad(s0[0], s0[3], s1[3], s1[0], nK(-1, 0, 0), WHT2, F_PLAIN);                                      // fundo da cabine
        const sl = Math.hypot(ub - ut, y1 - y0), nx = (y1 - y0) / sl, ny = (ub - ut) / sl;
        B.quad(s0[1], s1[1], s1[2], s0[2], nK(nx, ny, 0), WHT, F_PLAIN);                                      // frente inclinada
        const gl = (f0, f1, e0, e1) => { const L = (f, e) => Q_(ub + (ut - ub) * f + nx * 0.012, y0 + (y1 - y0) * f + ny * 0.012, e); B.quad(L(f0, -e1), L(f0, e1), L(f1, e1), L(f1, -e1), nK(nx, ny, 0), GLS, F_PLAIN); };
        gl(0.08, 0.92, 0, 0.92);                                                                              // para-brisa
        for (const sg of [-1, 1]) { const vv = sg * (w + 0.012), q = (u, y) => Q_(u, y, vv);                  // vidros das portas
          B.quad(q(1.65, 1.62), q(2.6, 1.62), q(2.38, 2.36), q(1.65, 2.36), nK(0, 0, sg), GLS, F_PLAIN);
          B.quad(q(1.1, 1.62), q(1.5, 1.62), q(1.5, 2.36), q(1.1, 2.36), nK(0, 0, sg), GLS, F_PLAIN);
          const vd = sg * (1.06 + 0.008), qd = (u, y) => Q_(u, y, vd);                                         // vinco da porta e maçaneta
          B.quad(qd(1.58, 0.8), qd(1.62, 0.8), qd(1.62, 1.55), qd(1.58, 1.55), nK(0, 0, sg), WHT2, F_PLAIN);
          box(B, K, 1.7, 1.86, 1.36, 1.41, sg * 1.06, sg * 1.09, hex('#8a8d91'), hex('#8a8d91'));
          beam(B, Q_(2.55, 2.05, sg * 1.06), Q_(2.62, 2.05, sg * 1.32), 0.03, CHS); box(B, K, 2.55, 2.66, 1.8, 2.2, sg * 1.3, sg * 1.38, CHS, CHS);   // retrovisor
          box(B, K, 1.35, 1.65, 0.62, 0.68, sg * 1.06, sg * 1.18, CHS, CHS); }                                // degrau
      }
      // frente: grade, faróis, setas, para-choque, placa
      { const f = 2.851, q = (y, v) => Q_(f, y, v), nF = nK(1, 0, 0);
        B.quad(q(0.88, -0.55), q(0.88, 0.55), q(1.3, 0.55), q(1.3, -0.55), nF, hex('#2b2d31'), F_PLAIN);
        for (let y = 0.92; y < 1.28; y += 0.08) B.quad(Q_(f + 0.003, y, -0.53), Q_(f + 0.003, y, 0.53), Q_(f + 0.003, y + 0.025, 0.53), Q_(f + 0.003, y + 0.025, -0.53), nF, hex('#7b7f85'), F_PLAIN);
        for (const sv of [-1, 1]) { B.quad(q(0.95, sv * 0.68), q(0.95, sv * 0.95), q(1.22, sv * 0.95), q(1.22, sv * 0.68), nF, [255, 248, 220], F_GLOW); B.quad(q(0.82, sv * 0.75), q(0.82, sv * 0.95), q(0.9, sv * 0.95), q(0.9, sv * 0.75), nF, hex('#f0a020'), F_PLAIN); } }
      box(B, K, 2.85, 3.0, 0.5, 0.78, -1.08, 1.08, hex('#8a8d91'), hex('#7a7d81'));
      box(B, K, 3.0, 3.01, 0.56, 0.7, -0.25, 0.25, hex('#e8e8e2'), hex('#e8e8e2'));
      // tanque de diesel e caixa de bateria
      box(B, K, 0.05, 0.85, 0.5, 0.86, -1.0, -0.7, hex('#c9ccd0'), hex('#b4b7bb')); box(B, K, 0.15, 0.7, 0.5, 0.82, 0.7, 1.0, CHS, CHS);
      // carroceria de madeira: assoalho, guardas laterais em tábuas com fresta, cabeceira alta, tampa traseira, fueiros pintados
      const cu0 = -3.4, cu1 = 0.82, cw = 1.15;
      box(B, K, cu0, cu1, 0.9, 1.02, -cw, cw, WOOD2, WOOD2);
      for (const sv of [-1, 1]) { for (const [y0, y1] of [[1.02, 1.27], [1.32, 1.57], [1.62, 1.85]]) box(B, K, cu0, cu1, y0, y1, sv * cw - 0.03, sv * cw + 0.03, WOOD, WOOD2, F_TABUA);
        for (let u = cu0 + 0.05; u < cu1; u += 1.05) box(B, K, u, u + 0.08, 0.9, 1.9, sv * cw - 0.05, sv * cw + 0.05, POST, POST); }
      for (const [y0, y1] of [[1.02, 1.27], [1.32, 1.57], [1.62, 1.85]]) box(B, K, cu0 - 0.03, cu0 + 0.03, y0, y1, -cw, cw, WOOD, WOOD2, F_TABUA);   // tampa traseira
      box(B, K, cu1 - 0.06, cu1, 1.02, 2.15, -cw, cw, WOOD, WOOD2, F_TABUA);                                                                        // cabeceira (protege a cabine)
      // traseira: lanternas, para-choque e para-barros
      for (const sv of [-1, 1]) { box(B, K, cu0 - 0.06, cu0 - 0.03, 0.66, 0.84, sv * 0.85, sv * 1.05, hex('#c4261f'), hex('#c4261f')); box(B, K, -2.62, -2.6, 0.2, 0.66, sv * 0.7, sv * 1.15, TIRE, TIRE); }
      box(B, K, cu0 - 0.08, cu0, 0.48, 0.6, -1.0, 1.0, CHS, CHS);
      maskRect(T0, 17.0, 23.6, 21.0, 23.6); }
    // ======== detalhes do posto (bandeira própria e inventada: "POSTO COLINA", vinho e creme) ========
    const VIN = hex('#8e1f2b'), VIN2 = hex('#741823'), CRE = hex('#f3ead7'), AMB = [255, 176, 60], LED = [255, 70, 50], DKS = hex('#1c1e22'), YEL = hex('#f0c419');
    const D_ = chunkD(...WP(26, 22));
    // letreiro: texto em pixels (letras viram quadradinhos); o = canto de baixo à esquerda, (rx,rz) = direção da leitura
    const txt = (Bt, o, rx, rz, nx, nz, text, w, h, col, fl, bold) => { const Wc = Math.max(16, text.length * 9 + 6), Hc = 18, c2 = document.createElement('canvas'); c2.width = Wc; c2.height = Hc;
      const gx = c2.getContext('2d'); gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.font = (bold === false ? '' : 'bold ') + "15px 'VT323', monospace"; gx.fillStyle = '#fff'; gx.fillText(text, Wc / 2, 10);
      const d = gx.getImageData(0, 0, Wc, Hc).data, px_ = w / Wc, py_ = h / Hc, nn = [nx, 0, nz], at_ = (x, y) => [o[0] + rx * x * px_, o[1] + h - y * py_, o[2] + rz * x * px_];
      for (let y = 0; y < Hc; y++) { let x0 = -1; for (let x = 0; x <= Wc; x++) { const on = x < Wc && d[(y * Wc + x) * 4 + 3] > 110;
        if (x0 >= 0 && !on) { const a = at_(x0, y), b = at_(x, y), c = at_(x, y + 1), e = at_(x0, y + 1); Bt.quad(a, b, c, e, nn, col, fl); x0 = -1; } if (on && x0 < 0) x0 = x; } } };
    const W3 = (u, v, y) => { const p = WP(u, v); return [p[0], g + y, p[1]]; };   // ponto no sistema do posto (y relativo ao pátio)
    const yP = (u, v) => fy(u, v) - g;                                              // altura do pátio naquele ponto
    // --- cobertura: faixa vinho na platibanda, nome do posto e friso de luz por baixo
    for (const [vf, sg] of [[cv0 - 0.06, -1], [cv1 + 0.06, 1]]) { wallFeat(B, T, cu0 - 0.05, cu1 + 0.05, CH + 0.42, CH + 0.82, vf, sg, VIN); wallFeat(B, T, cu0 - 0.05, cu1 + 0.05, CH + 0.36, CH + 0.42, vf + sg * 0.005, sg, CRE); }
    for (const [uf, sg] of [[cu0 - 0.06, -1], [cu1 + 0.06, 1]]) { const o0 = W3(uf, cv0 - 0.05, CH + 0.42), o1 = W3(uf, cv1 + 0.05, CH + 0.42), o2 = W3(uf, cv1 + 0.05, CH + 0.82), o3 = W3(uf, cv0 - 0.05, CH + 0.82); B.quad(o0, o1, o2, o3, [AX[0] * sg, 0, AX[2] * sg], VIN, F_PLAIN); }
    txt(B, W3(29.5, cv0 - 0.115, CH + 0.44), -AX[0], -AX[2], -AZ[0], -AZ[2], 'POSTO COLINA', 9, 0.36, [255, 246, 228], F_GLOW);   // lado da avenida (lido de fora)
    txt(B, W3(20.5, cv1 + 0.115, CH + 0.44), AX[0], AX[2], AZ[0], AZ[2], 'POSTO COLINA', 9, 0.36, [255, 246, 228], F_GLOW);
    for (const [vf, sg] of [[cv0 + 0.02, -1], [cv1 - 0.02, 1]]) { const a = W3(cu0 + 0.1, vf, CH - 0.02), b = W3(cu1 - 0.1, vf, CH - 0.02), c = W3(cu1 - 0.1, vf + 0.12 * -sg, CH - 0.02), d = W3(cu0 + 0.1, vf + 0.12 * -sg, CH - 0.02); B.quad(a, b, c, d, [0, -1, 0], [255, 250, 235], F_GLOW); }
    for (const lu of [19, 31]) { const q = W3(lu, 16, CH - 0.4); XLIGHTS.push({ x: q[0], z: q[2], q }); }   // a cobertura acende o pátio à noite
    for (let k = 0; k < 5; k++) { const u = cu0 + 2 + k * 4, a = W3(u - 0.45, 15.65, CH - 0.035), b = W3(u + 0.45, 15.65, CH - 0.035), c = W3(u + 0.45, 16.35, CH - 0.035), d = W3(u - 0.45, 16.35, CH - 0.035); B.quad(a, b, c, d, [0, -1, 0], [255, 252, 240], F_GLOW); }
    // extintores vermelhos presos nos pilares (lado da avenida)
    for (const pu of [17.5, 25, 32.5]) { const yb = yP(pu, 12.8); box(B, T, pu - 0.09, pu + 0.09, yb + 0.9, yb + 1.45, 12.62, 12.8, hex('#c8261e'), hex('#b01f18')); box(B, T, pu - 0.03, pu + 0.03, yb + 1.45, yb + 1.55, 12.66, 12.76, DKS, DKS); }
    // --- bombas: mangueiras, bicos, visor aceso, etiqueta de cada combustível; na ilha: lixeira, papel, balde com rodo e o meio-fio listrado
    const PROD = [[hex('#2f8f3a'), 'E'], [hex('#d8312a'), 'G'], [hex('#1d1d1f'), 'D'], [hex('#e0a21a'), 'A']];
    for (const iu of [19.2, 25, 30.8]) { const yi = yP(iu, 16);
      for (let x = iu - 1.6; x < iu + 1.55; x += 0.4) for (const [vf, sg] of [[15.29, -1], [16.71, 1]]) wallFeat(B, T, x, Math.min(iu + 1.6, x + 0.2), yi - 0.02, yi + 0.17, vf, sg, YEL);
      for (const du of [-0.8, 0.8]) { const u = iu + du;
        for (const [vf, sg] of [[15.64, -1], [16.36, 1]]) {
          wallFeat(B, T, u - 0.2, u + 0.2, yi + 1.3, yi + 1.6, vf + sg * 0.012, sg, [120, 255, 150]); // visor (aceso)
          for (const [k, dx] of [[0, -0.27], [1, 0.27]]) { const pr = PROD[(k + (du > 0 ? 2 : 0)) % 4], hu = u + dx;
            wallFeat(B, T, hu - 0.08, hu + 0.08, yi + 1.0, yi + 1.12, vf + sg * 0.012, sg, pr[0]);                       // etiqueta do produto
            box(B, T, hu - 0.05, hu + 0.05, yi + 0.62, yi + 0.98, vf + sg * 0.005, vf + sg * 0.12, DKS, DKS);              // bico no descanso
            const top = W3(hu, vf + sg * 0.02, 1.95 + yi), loop = W3(hu + dx * 0.6, vf + sg * 0.45, 0.55 + yi), nz = W3(hu, vf + sg * 0.1, 0.9 + yi);
            beam(B, top, loop, 0.035, hex('#232326')); beam(B, loop, nz, 0.035, hex('#232326')); } } }
      const yt = yi + 0.18;
      box(B, T, iu - 1.45, iu - 1.15, yt, yt + 0.62, 15.55, 15.85, hex('#6e7277'), hex('#5c6065')); box(B, T, iu - 1.47, iu - 1.13, yt + 0.62, yt + 0.66, 15.53, 15.87, DKS, DKS);   // lixeira
      box(B, T, iu + 1.15, iu + 1.45, yt + 0.75, yt + 1.1, 16.5, 16.62, hex('#e9e7e1'), hex('#d4d2cc'));                                                              // papel toalha (no poste de proteção)
      box(B, T, iu + 1.12, iu + 1.42, yt, yt + 0.28, 15.5, 15.8, hex('#2a63b8'), hex('#2a63b8')); beam(B, W3(iu + 1.27, 15.65, yt + 0.25), W3(iu + 1.05, 15.6, yt + 1.15), 0.025, hex('#d9c08a'));   // balde e rodo
      // expositor de óleo de motor na ponta da ilha
      box(B, T, iu - 1.55, iu - 1.5, yt, yt + 1.0, 16.2, 16.65, hex('#8f9297'), hex('#8f9297'));
      for (const sh of [0.28, 0.62]) { box(B, T, iu - 1.52, iu - 1.22, yt + sh, yt + sh + 0.03, 16.2, 16.65, hex('#8f9297'), hex('#8f9297'));
        for (let k = 0; k < 4; k++) { const v = 16.25 + k * 0.1; box(B, T, iu - 1.48, iu - 1.4, yt + sh + 0.03, yt + sh + 0.24, v, v + 0.07, [hex('#d8b02a'), hex('#2a4fa8'), hex('#c23a2a'), hex('#2f8a3a')][(k + (sh > 0.5 ? 1 : 0)) % 4], hex('#e5e1d6')); } }
    }
    // --- pátio: setas pintadas, grelhas de escoamento, manchas de óleo, bocais coloridos dos tanques subterrâneos
    const arrow = (u, v, dir) => { const a = (dir > 0 ? 1 : -1); flat(u, v, 0.09, 0.9, 0.011, hex('#f2f0e8')); const t0 = W3(u - 0.38, v + a * 0.85, yP(u, v + a * 0.85) + 0.011), t1 = W3(u + 0.38, v + a * 0.85, yP(u, v + a * 0.85) + 0.011), t2 = W3(u, v + a * 1.45, yP(u, v + a * 1.45) + 0.011); B.tri(t0, t1, t2, UP, hex('#f2f0e8'), F_PLAIN); };
    arrow(13.2, 12.5, 1); arrow(36.6, 18.5, -1);
    for (let u = 9.5; u < 38.5; u += 0.8) { flat(u, 10.2, 0.33, 0.12, 0.01, hex('#3a3c3f')); flat(u, 22.6, 0.33, 0.12, 0.01, hex('#3a3c3f')); }   // canaleta com grelha (separa a área das bombas)
    for (const [u, v, r_] of [[19.6, 14.2, 0.5], [25.4, 17.9, 0.42], [30.2, 14.0, 0.35], [24.6, 13.6, 0.3], [31.4, 18.3, 0.45], [36.2, 24.0, 0.38]]) { flat(u, v, r_, r_ * 0.7, 0.009, hex('#a7a194')); flat(u + 0.1, v + 0.05, r_ * 0.55, r_ * 0.4, 0.010, hex('#958f83')); }
    { const caps = [[hex('#d8312a'), 0], [hex('#2f8f3a'), 1], [hex('#e0a21a'), 2], [hex('#1d1d1f'), 3]];
      for (const [c, k] of caps) { const u = 10.6 + k * 1.1, v = 25.2; flat(u, v, 0.42, 0.42, 0.012, hex('#7d8085')); flat(u, v, 0.26, 0.26, 0.016, c); } }
    // --- totem de preços na esquina (no canteiro): base de concreto, placa com o nome e os preços em LED
    { const tu = 12.6, tv = 7.0, yb = yP(tu, tv) + 0.14, H = 6.4;
      box(B, T, tu - 0.75, tu + 0.75, LB, yb + 0.5, tv - 0.3, tv + 0.3, hex('#bdb8ad'), hex('#aaa59a'));
      box(B, T, tu - 0.6, tu + 0.6, yb + 0.5, yb + H, tv - 0.22, tv + 0.22, VIN, VIN2);
      box(B, T, tu - 0.66, tu + 0.66, yb + H, yb + H + 0.12, tv - 0.26, tv + 0.26, CRE, CRE);
      for (const [vf, sg] of [[tv - 0.225, -1], [tv + 0.225, 1]]) {
        const rx = sg < 0 ? -AX[0] : AX[0], rz = sg < 0 ? -AX[2] : AX[2], uL = sg < 0 ? tu + 0.5 : tu - 0.5, vF = vf + sg * 0.056;
        wallFeat(B, T, tu - 0.52, tu + 0.52, yb + H - 1.3, yb + H - 0.12, vf, sg, CRE);   // marca
        txt(B, W3(uL, vF, yb + H - 0.72), rx, rz, AZ[0] * sg, AZ[2] * sg, 'POSTO', 1.0, 0.42, VIN, F_PLAIN);
        txt(B, W3(uL, vF, yb + H - 1.2), rx, rz, AZ[0] * sg, AZ[2] * sg, 'COLINA', 1.0, 0.42, VIN, F_PLAIN);
        wallFeat(B, T, tu - 0.52, tu + 0.52, yb + 1.0, yb + H - 1.45, vf, sg, DKS);         // painel de preços
        const rows = [['GASOLINA', '6,29'], ['ADITIVADA', '6,49'], ['ETANOL', '4,19'], ['DIESEL S10', '6,09']];
        rows.forEach(([n, p], k) => { const y = yb + H - 2.05 - k * 0.92; const rr = (x) => W3(uL + (sg < 0 ? -x : x), vF, y);
          txt(B, rr(0.02), rx, rz, AZ[0] * sg, AZ[2] * sg, n, 0.96, 0.22, [235, 235, 230], F_GLOW, false);
          txt(B, W3(uL + (sg < 0 ? -0.2 : 0.2), vF, y - 0.5), rx, rz, AZ[0] * sg, AZ[2] * sg, p, 0.6, 0.42, LED, F_GLOW); }); } }
    // --- calibrador de pneus (ar e água) perto do muro do lado
    { const cu = 37.7, cv = 8.5, yb = yP(cu, cv);
      box(B, T, cu - 0.6, cu + 0.6, yb, yb + 0.1, cv - 0.5, cv + 0.5, hex('#bdb8ad'), hex('#aaa59a'));
      box(B, T, cu - 0.14, cu + 0.14, yb + 0.1, yb + 1.35, cv - 0.11, cv + 0.11, hex('#d7262b'), hex('#c01f24')); box(B, T, cu - 0.17, cu + 0.17, yb + 1.35, yb + 1.45, cv - 0.14, cv + 0.14, DKS, DKS);
      wallFeat(B, T, cu - 0.1, cu + 0.1, yb + 1.0, yb + 1.25, cv - 0.11, -1, [140, 255, 160]);
      txt(B, W3(cu + 0.12, cv - 0.115, yb + 0.7), -AX[0], -AX[2], -AZ[0], -AZ[2], 'AR', 0.24, 0.2, CRE, F_PLAIN);
      for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2, r_ = 0.2; beam(B, W3(cu + Math.cos(a0) * r_, cv - 0.16, yb + 0.55 + Math.sin(a0) * r_), W3(cu + Math.cos(a1) * r_, cv - 0.16, yb + 0.55 + Math.sin(a1) * r_), 0.03, hex('#1d1d1f')); } }
    // --- gaiola de botijões de gás (bem de posto de bairro) ao lado da lojinha
    { const g0 = 15.4, g1 = 16.9, v0 = 26.4, v1 = 28.6, yb = yP(16, 27.5);
      box(B, T, g0 - 0.05, g1 + 0.05, yb, yb + 0.08, v0 - 0.05, v1 + 0.05, hex('#bdb8ad'), hex('#aaa59a'));
      for (const [a, b] of [[g0, v0], [g1, v0], [g0, v1], [g1, v1]]) box(B, T, a - 0.03, a + 0.03, yb, yb + 1.8, b - 0.03, b + 0.03, hex('#4a4d52'), hex('#4a4d52'));
      box(B, T, g0 - 0.04, g1 + 0.04, yb + 1.8, yb + 1.84, v0 - 0.04, v1 + 0.04, hex('#4a4d52'), hex('#4a4d52'));
      for (let a = g0 + 0.32; a < g1 - 0.1; a += 0.44) for (let b = v0 + 0.32; b < v1 - 0.1; b += 0.5) {
        box(B, T, a - 0.16, a + 0.16, yb + 0.08, yb + 0.62, b - 0.16, b + 0.16, hex('#2d5fb3'), hex('#2a59a8')); box(B, T, a - 0.05, a + 0.05, yb + 0.62, yb + 0.72, b - 0.05, b + 0.05, hex('#9aa0a6'), hex('#9aa0a6')); }
      // tela (grade) nos 4 lados
      const sides = [[[g0, v0], [g1, v0], -AZ[0], -AZ[2]], [[g1, v0], [g1, v1], AX[0], AX[2]], [[g1, v1], [g0, v1], AZ[0], AZ[2]], [[g0, v1], [g0, v0], -AX[0], -AX[2]]];
      for (const [[a0, b0], [a1, b1], nx, nz] of sides) D_.quad(W3(a0, b0, yb + 0.08), W3(a1, b1, yb + 0.08), W3(a1, b1, yb + 1.8), W3(a0, b0, yb + 1.8), [nx, 0, nz], hex('#4a4d52'), F_GRADEQ);
      box(B, T, g0 + 0.2, g1 - 0.2, yb + 1.86, yb + 2.2, v0 - 0.06, v0 - 0.02, hex('#f0c419'), hex('#f0c419'));
      txt(B, W3(g1 - 0.25, v0 - 0.07, yb + 1.9), -AX[0], -AX[2], -AZ[0], -AZ[2], 'GAS', 0.9, 0.28, hex('#1d1d1f'), F_PLAIN);
      maskRect(T0, g0, g1, v0, v1); }
    // --- lojinha de conveniência: marquise, letreiro aceso, freezer de sorvete e mesinhas com cadeiras de plástico
    { const bv0 = 24, BH = 3.4;
      box(B, T, 27.6, 37.9, BH - 0.55, BH - 0.45, bv0 - 1.3, bv0, VIN, VIN2);            // marquise
      wallFeat(B, T, 27.6, 37.9, BH - 0.55, BH - 0.45, bv0 - 1.305, -1, CRE);
      wallFeat(B, T, 27.8, 37.7, BH + 0.03, BH + 0.47, bv0 - 0.11, -1, VIN);
      txt(B, W3(37.4, bv0 - 0.165, BH + 0.07), -AX[0], -AX[2], -AZ[0], -AZ[2], 'CONVENIENCIA 24H', 9.2, 0.36, [255, 246, 228], F_GLOW);
      box(B, T, 28.3, 29.5, 0, 0.9, bv0 - 0.75, bv0 - 0.05, hex('#f2f2f0'), hex('#e1e1de')); wallFeat(B, T, 28.4, 29.4, 0.3, 0.8, bv0 - 0.755, -1, hex('#3e72c4'));   // freezer de sorvete
      txt(B, W3(29.35, bv0 - 0.81, 0.45), -AX[0], -AX[2], -AZ[0], -AZ[2], 'SORVETE', 0.9, 0.2, CRE, F_PLAIN);
      for (const [tu_, tv_] of [[31.2, 22.6], [33.0, 21.6]]) { const yb = yP(tu_, tv_), RED = hex('#c8302a'), RED2 = hex('#ad2621');   // mesa de plástico + 2 cadeiras
        box(B, T, tu_ - 0.35, tu_ + 0.35, yb + 0.7, yb + 0.74, tv_ - 0.35, tv_ + 0.35, RED, RED2); for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) box(B, T, tu_ + a - 0.02, tu_ + a + 0.02, yb, yb + 0.7, tv_ + b - 0.02, tv_ + b + 0.02, RED2, RED2);
        for (const sd of [-1, 1]) { const cu_ = tu_ + sd * 0.62; box(B, T, cu_ - 0.2, cu_ + 0.2, yb + 0.42, yb + 0.46, tv_ - 0.2, tv_ + 0.2, RED, RED2); box(B, T, cu_ + sd * 0.17, cu_ + sd * 0.21, yb + 0.46, yb + 0.85, tv_ - 0.2, tv_ + 0.2, RED, RED2);
          for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(B, T, cu_ + a - 0.015, cu_ + a + 0.015, yb, yb + 0.42, tv_ + b - 0.015, tv_ + b + 0.015, RED2, RED2); } } }
    // sorveteria ao lado: sobrado ocre/laranja com placa vermelha
    { const su0 = ufront(46) + 0.6, su1 = su0 + 13, sv0 = 33.5, sv1 = 46, H1 = 3.3, H2 = 6.4, OC = hex('#e2a157'), OC2 = hex('#d1914a');
      const gs2 = [gp(su0, sv0), gp(su1, sv0), gp(su0, sv1), gp(su1, sv1)], g2 = Math.max(...gs2) + 0.15, T2 = at(0, 0, g2), LB2 = Math.min(...gs2) - g2 - 0.6;
      box(B, T2, su0, su1, LB2, H2, sv0, sv1, OC, OC2); maskRect(T0, su0, su1, sv0, sv1);
      box(B, T2, su0 - 0.1, su1 + 0.1, H1 - 0.1, H1 + 0.15, sv0 - 1.2, sv0, hex('#c9873f'), hex('#c9873f'));   // marquise entre os andares (lado do posto)
      wallFeat(B, T2, su0 + 0.6, su0 + 5.2, 0, 2.6, sv0, -1, hex('#33465c')); wallFeat(B, T2, su0 + 5.8, su0 + 8.2, 0, 2.6, sv0, -1, hex('#2b3a4c')); wallFeat(B, T2, su0 + 8.8, su1 - 0.6, 0.9, 2.6, sv0, -1, hex('#33465c'));
      for (const [a0, a1] of [[su0 + 0.8, su0 + 3.4], [su0 + 4.6, su0 + 7.2], [su0 + 8.6, su0 + 11.2]]) { wallFeat(B, T2, a0, a1, H1 + 0.9, H1 + 2.4, sv0, -1, hex('#3d5675')); wallFeat(B, T2, a0 - 0.1, a1 + 0.1, H1 + 0.8, H1 + 0.9, sv0 - 0.03, -1, hex('#f4f1ea')); }
      for (let a = su0 + 0.2; a < su1 - 0.1; a += 0.22) box(B, T2, a, a + 0.05, H1 + 0.15, H1 + 1.15, sv0 - 1.15, sv0 - 1.1, hex('#5a3a28'), hex('#5a3a28'));   // guarda-corpo da sacada
      box(B, T2, su0, su1, H1 + 1.1, H1 + 1.18, sv0 - 1.18, sv0 - 1.06, hex('#5a3a28'), hex('#5a3a28'));
      hipRoof(B, at((su0 + su1) / 2, (sv0 + sv1) / 2, g2), su1 - su0, sv1 - sv0, H2, 1.8, 0.6, hex('#b9573a'));
      // placa vermelha "SORVETERIA" na fachada da R. Astor
      const p0 = WP(su0, 0), Ts = { o: [p0[0], g2, p0[1]], ax: AZ, ay: [0, 1, 0], az: AX }, bu0 = sv0 + 2.5, bu1 = sv0 + 10.5, by0 = H2 - 1.6, by1 = H2 - 0.4;   // na fachada da R. Astor
      box(B, Ts, bu0, bu1, by0, by1, -0.16, -0.04, hex('#c8322a'), hex('#a82720'));
      const Wc = 96, Hc = 22, c2 = document.createElement('canvas'); c2.width = Wc; c2.height = Hc; const gx = c2.getContext('2d'); gx.textAlign = 'center'; gx.textBaseline = 'middle';
      gx.font = "bold 17px 'VT323', monospace"; gx.fillStyle = '#ffffff'; gx.fillText('SORVETERIA', Wc / 2, 12);
      const d = gx.getImageData(0, 0, Wc, Hc).data, px_ = (bu1 - bu0 - 0.4) / Wc, py_ = (by1 - by0 - 0.2) / Hc, nn = [-AX[0], 0, -AX[2]], vv = -0.17, uL = bu0 + 0.2, yT = by1 - 0.1;
      for (let y = 0; y < Hc; y++) { let x0 = -1; for (let x = 0; x <= Wc; x++) { const on = x < Wc && d[(y * Wc + x) * 4 + 3] > 120;
        if (x0 >= 0 && !on) { const a = uL + x0 * px_, b = uL + x * px_, yy = yT - y * py_; const q = [P(Ts, a, yy, vv), P(Ts, b, yy, vv), P(Ts, b, yy - py_, vv), P(Ts, a, yy - py_, vv)]; B.quad(q[0], q[1], q[2], q[3], nn, [255, 255, 255], F_GLOW); x0 = -1; }
        if (on && x0 < 0) x0 = x; } } }
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'padaria') {   // Padaria do Jorge (no lugar da Padaria Colina da R. Agenor Lopes Siqueira)
    const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz], VF = lm.vf;
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const B = chunkB(...WP(0, 10)), T0 = at(0, 0, 0);
    const gp = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    const swF = (() => { const p = WP(0, VF - 0.3); return swLevel(p[0], p[1]); })();   // calçada em frente
    const g = swF - 0.1, T = at(0, 0, g);   // piso da padaria no nível da calçada
    { // chão cimentado em volta da loja (na vida real não é grama), no nível da calçada
      for (let u = -7; u < 7; u += 0.5) for (let v = VF - 7; v < VF + 12; v += 0.5) { const c = WP(u + 0.25, v + 0.25), rs = roadSurf(c[0], c[1]); if (rs && rs.e <= 0) continue;
        const q = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]].map(([a, b]) => { const p = WP(a, b); return [p[0], swF + 0.005, p[1]]; });
        B.quad(q[0], q[1], q[2], q[3], UP, ((u * 2 + v * 2) | 0) % 2 ? hex('#b9b5ac') : hex('#b2aea5'), F_TEX); }
      NOGRASS.push({ t: 'r', T: at(0, 0, 0), u0: -7, u1: 7, v0: VF - 7, v1: VF + 12 }); }
    const WOOD = hex('#5a3b26'), WOOD2 = hex('#4a3020'), TILE = hex('#c0603e'), WALL = hex('#e7ded0'), WALL2 = hex('#d8cfc0'), PINK = hex('#e2a596');
    const v0 = VF + 0.1, vB = VF + 4.2, v1 = VF + 11;           // frente aberta, parede da loja, fundo
    // piso da varanda (cerâmica) e calçada rebaixada
    box(B, T, -5.5, 5.5, -0.6, 0.12, v0, vB, hex('#a59e94'), hex('#99928a'));
    for (let u = -5.5; u < 5.5; u += 0.5) for (let v = v0; v < vB; v += 0.5) if (((u + v) * 2 | 0) % 2) { const q = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]].map(([a, b]) => P(T, a, 0.125, b)); B.quad(q[0], q[1], q[2], q[3], UP, hex('#b2aba1'), F_PLAIN); }
    // loja: paredes laterais e fundo, porta e vitrine
    box(B, T, -5.5, 5.5, -0.6, 2.7, vB, v1, WALL, WALL2); maskRect(T0, -5.5, 5.5, vB, v1);
    box(B, T, -5.5, -5.3, -0.6, 2.6, v0, vB, PINK, PINK); maskRect(T0, -5.5, -5.3, v0, vB);   // parede da casa rosa ao lado
    wallFeat(B, T, -5.3, 5.5, 0, 0.9, vB, -1, hex('#cfc7b8'));                                    // barrado
    wallFeat(B, T, -4.6, -2.6, 0.9, 2.3, vB, -1, hex('#3d3a36'));                                // grade da janela da cozinha
    for (let u = -4.5; u < -2.6; u += 0.16) wallFeat(B, T, u, u + 0.04, 0.9, 2.3, vB - 0.01, -1, hex('#d9d6cf'));
    wallFeat(B, T, -1.9, -0.6, 0, 2.3, vB, -1, hex('#2f2a26'));                                   // porta da loja
    wallFeat(B, T, 0.2, 4.8, 0.9, 2.3, vB, -1, hex('#3a3633'));                                   // interior escuro com prateleiras
    for (const y of [1.25, 1.65, 2.05]) wallFeat(B, T, 0.3, 4.7, y, y + 0.05, vB - 0.01, -1, hex('#8a6a48'));
    for (let k = 0; k < 18; k++) { const u = 0.4 + (k % 9) * 0.48, y = k < 9 ? 1.3 : 1.7; wallFeat(B, T, u, u + 0.28, y, y + 0.22, vB - 0.02, -1, [hex('#d9a35a'), hex('#c47a3a'), hex('#e8d2a0')][k % 3]); }   // pães
    box(B, T, 0.4, 4.6, 0, 1.0, vB - 0.7, vB, hex('#d4ccbd'), hex('#c5bdae')); box(B, T, 0.4, 4.6, 1.0, 1.08, vB - 0.7, vB, hex('#bfe0ea'), hex('#bfe0ea'));   // balcão com tampo de vidro
    maskRect(T0, 0.4, 4.6, vB - 0.7, vB);
    box(B, T, 4.9, 5.3, 1.2, 1.7, vB - 0.12, vB, hex('#f1f1ee'), hex('#e0e0dc'));                     // quadro de luz
    // pilares de madeira e viga
    const pil = [-5.15, -2.0, 1.4, 5.15];
    for (const u of pil) { box(B, T, u - 0.11, u + 0.11, 0.1, 2.5, v0 + 0.15, v0 + 0.37, WOOD, WOOD2); const p = P(T, u, 0, v0 + 0.26); maskCircle(p[0], p[2], 0.15); }
    box(B, T, -5.5, 5.5, 2.45, 2.62, v0 + 0.12, v0 + 0.4, WOOD, WOOD2);
    for (let u = -5.2; u < 5.4; u += 0.9) box(B, T, u - 0.05, u + 0.05, 2.55, 2.68, v0 + 0.3, vB, WOOD2, WOOD2);   // caibros
    // telhado de barro: água comprida caindo para a rua + platibanda verde atrás
    { const yE = 2.62, yR = 4.3, vR = VF + 6.5, o = 0.5;
      const qa = [P(T, -5.5 - o, yE, v0 - o), P(T, 5.5 + o, yE, v0 - o), P(T, 5.5 + o, yR, vR), P(T, -5.5 - o, yR, vR)];
      B.quad(qa[0], qa[1], qa[2], qa[3], faceN(qa[0], qa[1], qa[2], true), TILE, F_TEX);
      const qb = [P(T, -5.5 - o, yR, vR), P(T, 5.5 + o, yR, vR), P(T, 5.5 + o, 3.0, v1 + o), P(T, -5.5 - o, 3.0, v1 + o)];
      B.quad(qb[0], qb[1], qb[2], qb[3], faceN(qb[0], qb[1], qb[2], true), TILE, F_TEX);
      for (const e of [-1, 1]) { const uE = e * 5.5; B.tri(P(T, uE, 2.62, v0), P(T, uE, yR, vR), P(T, uE, 2.7, v1), N(T, e, 0, 0), WALL, F_PLAIN); }
      for (let k = 0; k < 9; k++) { const t = k / 9, y = yE + (yR - yE) * t, v = v0 - o + (vR - v0 + o) * t; box(B, T, -5.5 - o, 5.5 + o, y - 0.02, y + 0.05, v - 0.04, v + 0.04, hex('#a9502f'), hex('#a9502f')); }   // fiadas de telha
      box(B, T, -1.8, 3.4, 2.7, 5.3, vR + 0.2, vR + 0.5, hex('#aac07a'), hex('#9bb06c')); box(B, T, -1.85, 3.45, 5.3, 5.42, vR + 0.15, vR + 0.55, TILE, TILE); }
    // faixa "Padaria do Jorge" presa na beirada do telhado
    { const bu0 = -0.8, bu1 = 5.6, by0 = 2.75, by1 = 4.1, bv = v0 - 0.35, Tb = T;
      box(B, Tb, bu0, bu1, by0, by1, bv - 0.04, bv, hex('#1f1a17'), hex('#1f1a17'));
      for (const u of [bu0 + 0.15, bu1 - 0.15]) box(B, Tb, u - 0.04, u + 0.04, 2.55, by0, bv - 0.02, bv + 0.05, hex('#3a3a3a'), hex('#3a3a3a'));
      const Wc = 128, Hc = 27, c2 = document.createElement('canvas'); c2.width = Wc; c2.height = Hc; const gx = c2.getContext('2d');
      gx.textAlign = 'center'; gx.textBaseline = 'middle';
      gx.font = "bold 13px 'VT323', monospace"; gx.fillStyle = '#e8892e'; gx.fillText('Padaria', Wc / 2, 7);
      gx.font = "bold 13px 'VT323', monospace"; gx.fillStyle = '#f4f1e8'; gx.fillText('do Jorge', Wc / 2, 19);
      gx.fillStyle = '#e8c35a'; for (const x of [10, 118]) for (let k = 0; k < 5; k++) { gx.fillRect(x - 1, 6 + k * 3, 2, 2); gx.fillRect(x - 4 + (k % 2) * 6, 7 + k * 3, 2, 2); }   // espiguinhas de trigo
      const d = gx.getImageData(0, 0, Wc, Hc).data, px = (bu1 - bu0) / Wc, py = (by1 - by0) / Hc;
      for (let y = 0; y < Hc; y++) { let x0 = -1, col = null; for (let x = 0; x <= Wc; x++) { const i = (y * Wc + x) * 4, on = x < Wc && d[i + 3] > 120, c = on ? [d[i], d[i + 1], d[i + 2]] : null;
        const same = on && col && Math.abs(c[0] - col[0]) + Math.abs(c[1] - col[1]) < 60;
        if (x0 >= 0 && !same) { const a = bu0 + x0 * px, b = bu0 + x * px, yy = by1 - y * py; const q = [P(Tb, a, yy, bv - 0.05), P(Tb, b, yy, bv - 0.05), P(Tb, b, yy - py, bv - 0.05), P(Tb, a, yy - py, bv - 0.05)]; B.quad(q[0], q[1], q[2], q[3], N(Tb, 0, 0, -1), col, F_GLOW); x0 = -1; col = null; }
        if (on && x0 < 0) { x0 = x; col = c; } } } }
    // mesinhas e cadeiras na varanda
    const mesa = (u, v, n) => { const Tm = at(0, 0, g + 0.12), MT = hex('#2b2b2d'), CH = hex('#1d1d1f');
      box(B, Tm, u - 0.35, u + 0.35, 0.72, 0.76, v - 0.35, v + 0.35, hex('#3a3a3c'), MT); box(B, Tm, u - 0.04, u + 0.04, 0, 0.72, v - 0.04, v + 0.04, MT, MT); box(B, Tm, u - 0.25, u + 0.25, 0, 0.03, v - 0.25, v + 0.25, MT, MT);
      const p = P(Tm, u, 0, v); maskCircle(p[0], p[2], 0.4);
      [[0, -0.6, 0], [0, 0.6, 1], [-0.6, 0, 2], [0.6, 0, 3]].slice(0, n).forEach(([du, dv, k]) => { const cu = u + du, cv = v + dv;
        box(B, Tm, cu - 0.2, cu + 0.2, 0.43, 0.47, cv - 0.2, cv + 0.2, CH, CH);
        for (const [lu, lv] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box(B, Tm, cu + lu - 0.02, cu + lu + 0.02, 0, 0.43, cv + lv - 0.02, cv + lv + 0.02, CH, CH);
        const bu = k === 2 ? -0.2 : k === 3 ? 0.2 : 0, bv = k === 0 ? -0.2 : k === 1 ? 0.2 : 0;
        if (k < 2) box(B, Tm, cu - 0.2, cu + 0.2, 0.47, 0.92, cv + bv - 0.02, cv + bv + 0.02, CH, CH); else box(B, Tm, cu + bu - 0.02, cu + bu + 0.02, 0.47, 0.92, cv - 0.2, cv + 0.2, CH, CH); }); };
    mesa(-3.6, VF + 1.6, 3); mesa(-0.4, VF + 2.3, 4); mesa(3.1, VF + 1.5, 2);
    // banner em pé de promoção e lixeira de cesto com sacolas na calçada
    { const Tm = at(0, 0, g + 0.12); box(B, Tm, 4.55, 4.6, 0, 1.9, v0 + 0.5, v0 + 0.55, hex('#333'), hex('#333')); box(B, Tm, 4.2, 4.9, 0.9, 1.85, v0 + 0.46, v0 + 0.5, hex('#d8b23a'), hex('#c49f2c')); box(B, Tm, 4.3, 4.8, 1.0, 1.3, v0 + 0.44, v0 + 0.46, hex('#b5321f'), hex('#b5321f')); }
    { const p = WP(2.2, VF - 1.4), Tl = at(2.2, VF - 1.4), LX = hex('#3a3d40'); box(B, Tl, -0.03, 0.03, 0, 0.95, -0.03, 0.03, LX, LX); box(B, Tl, -0.32, 0.32, 0.95, 1.25, -0.22, 0.22, LX, LX);
      for (const [a, b, c] of [[-0.25, 0, 0], [0.05, 0.3, 0.05], [-0.1, 0.15, -0.1]]) box(B, Tl, a, b, 1.2 + c * 0.5, 1.5 + c, -0.15, 0.15, hex('#9fd6b0'), hex('#86c49b'));
      maskCircle(p[0], p[1], 0.2); PROPS.push({ k: 'lixeira', x: p[0], z: p[1], a: Math.atan2(uz, ux) }); }
    LATE_NOTES.push({ name: '', style: 'note', x: WP(0, VF + 2)[0], z: WP(0, VF + 2)[1], y: g + 1.4, base: 0, look: 0, t: 0, r: 2.6, says: ['Padaria do Jorge: um bom dia começa com um pão quentinho.'] });
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'casa127') { // casa 127 da R. Albert Sabin (Street View 10/2024)
    const [ux, uz] = lm.u, [vx, vz] = lm.v;
    const WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
    const AX = [ux, 0, uz], AZ = [vx, 0, vz];
    const at = (u, v, y) => { const p = WP(u, v); return { o: [p[0], y === undefined ? groundAt(p[0], p[1]) : y, p[1]], ax: AX, ay: [0, 1, 0], az: AZ }; };
    const B = chunkB(...WP(10, 14)), r = rngFor(lm.x, lm.z, 127);
    const PL = hex('#c9c8c1'), PL2 = hex('#b3b2ab'), GRIME = hex('#9d9b93');
    const ST = [hex('#a99d89'), hex('#958b7a'), hex('#b8ae9b'), hex('#8a8172')], MORT = hex('#6f6a61');
    const MV = 4.9, HW = 2.0;
    // pedras irregulares numa face (pilares e faixa do topo)
    const stones = (T, u0, u1, y0, y1, v) => {
      for (let y = y0; y < y1 - 0.05; y += 0.17) for (let u = u0 + (Math.floor(y / 0.17) % 2) * 0.09; u < u1 - 0.05; u += 0.2) {
        const a = Math.min(u1, u + 0.12 + r() * 0.08), b = Math.min(y1, y + 0.1 + r() * 0.06), c = ST[Math.floor(r() * 4)];
        box(B, T, u, a, y, b, v - 0.012, v + 0.012, c, c);
      }
    };
    const g0 = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[1]); };
    // muro de frente: painéis rebocados entre pilares de pedra + faixa de pedra no topo
    const wallRun = (u0, u1, plain, smooth) => {
      const n = Math.max(1, Math.round((u1 - u0) / 3.6));
      for (let k = 0; k < n; k++) {
        const a = u0 + (u1 - u0) * k / n, b = u0 + (u1 - u0) * (k + 1) / n, gy = Math.min(g0(a, MV), g0(b, MV)), T = at(0, 0, gy);
        box(B, T, a, b, -0.6, HW, MV - 0.1, MV + 0.1, PL, PL);
        box(B, T, a, b, -0.6, 0.35, MV - 0.115, MV + 0.115, GRIME, GRIME);          // barra suja embaixo
        if (r() < 0.6) box(B, T, a + 0.4 + r() * (b - a - 1.2), a + 0.9 + r() * (b - a - 1.2), 0.6, HW - 0.3, MV - 0.112, MV - 0.105, PL2, PL2);  // mancha
        if (smooth) { box(B, T, a - 0.15, a + 0.15, -0.6, HW + 0.1, MV - 0.15, MV + 0.15, PL2, PL2); box(B, T, a, b, HW, HW + 0.08, MV - 0.13, MV + 0.13, hex('#bcbab2'), hex('#bcbab2')); }   // muro liso do vizinho
        else {
          if (!plain || k === 0) { box(B, T, a - 0.2, a + 0.2, -0.6, HW + 0.45, MV - 0.18, MV + 0.18, ST[0], ST[1]); stones(T, a - 0.2, a + 0.2, 0, HW, MV - 0.19); }
          box(B, T, a, b, HW, HW + 0.45, MV - 0.16, MV + 0.16, ST[1], ST[0]); stones(T, a, b, HW, HW + 0.45, MV - 0.17);
        }
        mx.beginPath(); mx.lineWidth = 0.5; const p0 = WP(a, MV), p1 = WP(b, MV); mx.moveTo(p0[0], p0[1]); mx.lineTo(p1[0], p1[1]); mx.stroke();
      }
      if (!smooth) { const gy = g0(u1, MV), T = at(0, 0, gy); box(B, T, u1 - 0.2, u1 + 0.2, -0.6, HW + 0.45, MV - 0.18, MV + 0.18, ST[0], ST[1]); stones(T, u1 - 0.2, u1 + 0.2, 0, HW, MV - 0.19); }
    };
    // Street View 10/2024: muro de pedra do quadro de luz até 3 painéis ao norte; ao sul vai até ~2 m depois da portinha, depois muro liso
    wallRun(-6, 3.5); wallRun(11.6, 14.2); wallRun(14.2, 24, true, true);
    // hera cobrindo todo o muro por dentro do terreno: camada verde + tufos de folhas saltados + cachos caindo por cima
    const IVY = [hex('#2f6b2a'), hex('#3d7f31'), hex('#4f9139'), hex('#28592a'), hex('#5c9e3f')];
    const ivy = (Tw, u0, u1, y0, y1, v, sg) => {   // face em v, lado de dentro em sg
      box(B, Tw, u0, u1, y0, y1, v, v + sg * 0.03, IVY[0], IVY[3]);
      for (let y = y0; y < y1 - 0.1; y += 0.26) for (let u = u0 + r() * 0.2; u < u1 - 0.12; u += 0.3 + r() * 0.15) {
        const w = 0.18 + r() * 0.22, h = 0.16 + r() * 0.2, d = 0.04 + r() * 0.07, c = IVY[Math.floor(r() * 5)];
        const a = Math.min(u1, u + w), b = Math.min(y1 + 0.08, y + h), vv = v + sg * 0.03;
        box(B, Tw, u, a, y, b, Math.min(vv, vv + sg * d), Math.max(vv, vv + sg * d), c, c);
      }
      for (let u = u0; u < u1 - 0.2; u += 0.35 + r() * 0.3) { const c = IVY[Math.floor(r() * 5)], a = Math.min(u1, u + 0.25 + r() * 0.25);   // cachos passando por cima do topo
        box(B, Tw, u, a, y1 - 0.05, y1 + 0.07 + r() * 0.08, Math.min(v - sg * 0.12, v + sg * 0.06), Math.max(v - sg * 0.12, v + sg * 0.06), c, c); }
    };
    for (const [u0, u1, top] of [[-6, 3.5, HW + 0.45], [11.6, 14.2, HW + 0.45], [14.2, 24, HW + 0.08]]) {
      const n = Math.max(1, Math.round((u1 - u0) / 3.6));
      for (let k = 0; k < n; k++) { const a = u0 + (u1 - u0) * k / n, b = u0 + (u1 - u0) * (k + 1) / n, gy = Math.min(g0(a, MV), g0(b, MV));
        ivy(at(0, 0, gy), a + (a === -6 ? 0.1 : 0), b, Math.max(g0(a, MV), g0(b, MV)) - gy - 0.05, top, MV + 0.19, 1); }
    }
    // entrada recuada e coberta em trapézio (Street View 10/2024): abertura larga na rua, fundo estreito = só o portão de correr;
    // à esquerda (sul) a parede branca com o 116 em diagonal, à direita (norte) a parede de pedra em diagonal
    { const gy = g0(7.5, MV), T = at(0, 0, gy), D = 2.6, BV = MV + D, HC = 2.6, TOP = 3.2;
      const uN = 3.5, uS = 11.6, fN = uN + 0.65, fS = uS - 0.65;      // jambas externas e cantos internos da abertura
      const gA = 5.2, gB = gA + 3.4;                                   // portão no fundo
      const jamb = (a, b) => { box(B, T, a, b, -0.6, TOP, MV - 0.22, MV + 0.22, ST[0], ST[1]); stones(T, a, b, 0, TOP, MV - 0.23); };
      jamb(uN, fN); jamb(fS, uS);
      const C = P(T, (gA + gB) / 2, 0, MV + 1.2);                       // um ponto dentro do recuo
      const diag = (u0, v0, u1, v1) => {                                // parede diagonal: frame ao longo dela, com o lado de dentro em sg
        const p0 = P(T, u0, 0, v0), p1 = P(T, u1, 0, v1), dx = p1[0] - p0[0], dz = p1[2] - p0[2], L = Math.hypot(dx, dz);
        const Tw = { o: [p0[0], gy, p0[2]], ax: [dx / L, 0, dz / L], ay: [0, 1, 0], az: [-dz / L, 0, dx / L] };
        const sg = Math.sign((C[0] - p0[0]) * Tw.az[0] + (C[2] - p0[2]) * Tw.az[2]) || 1;
        maskRect(Tw, 0, L, -0.15, 0.15); return { Tw, L, sg };
      };
      // parede da esquerda (branca, com 116, caixa de cartas e interfone)
      { const { Tw, L, sg } = diag(fS, MV + 0.05, gB + 0.35, BV);
        box(B, Tw, -0.05, L, -0.6, HC, -0.12, 0.12, hex('#dedbd1'), hex('#d3d0c6'));
        const fv = sg * 0.12;
        for (let k = 0; k < 9; k++) { const u0 = 0.2 + r() * (L - 0.6), y0 = 0.2 + r() * 2.0; wallFeat(B, Tw, u0, u0 + 0.12 + r() * 0.2, y0, y0 + 0.1 + r() * 0.25, fv, sg, hex('#bdbab1')); }
        wallFeat(B, Tw, 0, L, 0.0, 0.5, fv, sg, hex('#a9a69d'));
        // "116": o eixo da parede vai da rua para o portão; quem está na rua lê da esquerda (rua) para a direita
        const D6 = hex('#2a2a2a'), flip = sg > 0 ? 1 : -1, L0 = 0.5, y0 = 1.85;
        const seg = (x0, x1, a, b) => { const A = flip > 0 ? L0 + x0 : L0 + x0, Bq = L0 + x1; wallFeat(B, Tw, sg < 0 ? L - Bq : A, sg < 0 ? L - A : Bq, y0 + a, y0 + b, fv + sg * 0.01, sg, D6); };
        seg(0, 0.04, 0, 0.28); seg(0.12, 0.16, 0, 0.28);
        seg(0.24, 0.28, 0, 0.27); seg(0.24, 0.38, 0, 0.04); seg(0.34, 0.38, 0, 0.14); seg(0.24, 0.38, 0.12, 0.16); seg(0.26, 0.37, 0.25, 0.29);
        const at2 = x => sg > 0 ? L - x : x;
        box(B, Tw, Math.min(at2(1.45), at2(1.8)), Math.max(at2(1.45), at2(1.8)), 1.15, 1.75, fv - 0.03, fv + 0.03 + sg * 0.03, hex('#9b9a94'), hex('#8a8983'));   // caixa de cartas
        box(B, Tw, Math.min(at2(1.05), at2(1.25)), Math.max(at2(1.05), at2(1.25)), 1.5, 1.72, fv - 0.02, fv + 0.02 + sg * 0.03, hex('#e9e7e1'), hex('#d5d3cc'));  // interfone
      }
      // parede da direita (pedra), com o quadro de luz
      { const { Tw, L, sg } = diag(fN, MV + 0.05, gA - 0.2, BV);
        box(B, Tw, -0.05, L, -0.6, HC, -0.14, 0.14, ST[1], ST[0]); stones(Tw, 0, L, 0, HC, sg * 0.15);
        box(B, Tw, L * 0.35, L * 0.35 + 0.35, 1.0, 1.6, sg * 0.15, sg * 0.2, hex('#4a2c22'), hex('#3b231b')); }
      // pilar de pedra entre o portão e a parede branca
      box(B, T, gB, gB + 0.4, -0.6, HC, BV - 0.2, BV + 0.2, ST[0], ST[1]); stones(T, gB, gB + 0.4, 0, HC, BV - 0.21);
      // portão de correr no fundo (lado menor do trapézio)
      // o portão é desenhado a cada quadro (abre rolando para a direita de quem olha da rua); aqui só o trilho e o pilar
      box(B, T, gA - 3.9, gB, HC - 0.12, HC - 0.04, BV - 0.1, BV + 0.1, hex('#7d7b75'), hex('#7d7b75'));
      maskRect(T, gB, gB + 0.4, BV - 0.2, BV + 0.25);
      GATE116 = { T, gA: gA - 0.2, gB, BV, MV, HC, open: 0, target: 0, farT: 0, fired: false, WP, wall: [fN, fS] };
      // bocal de lâmpada vazio pendurado na laje (o Kiko levou a lâmpada)
      { const bu = (gA + gB) / 2 + 0.6, bv = MV + 1.2, Tb = at(bu, bv, gy);
        beam(B, P(Tb, 0, HC, 0), P(Tb, 0, HC - 0.28, 0), 0.012, hex('#1d1d1d'));                                   // fio
        box(B, Tb, -0.045, 0.045, HC - 0.42, HC - 0.28, -0.045, 0.045, hex('#2b2722'), hex('#3a342d'));             // bocal
        box(B, Tb, -0.03, 0.03, HC - 0.45, HC - 0.42, -0.03, 0.03, hex('#8f8a80'), hex('#8f8a80'));                  // rosca vazia
        box(B, Tb, -0.06, 0.06, HC - 0.02, HC, -0.06, 0.06, hex('#d9d6cd'), hex('#d9d6cd'));                         // canopla
        const p = P(Tb, 0, 0, 0);
        LATE_NOTES.push({ name: '', style: 'note', x: p[0], z: p[2], y: gy + 1.25, base: 0, look: 0, t: 0, r: 2.2, says: ['O Kiko roubou a lâmpada do Rimis de novo.'] }); }
      // laje de cobertura + verga de pedra na frente (mais alta que o muro)
      box(B, T, uN, uS, HC, HC + 0.18, MV - 0.25, BV + 0.15, hex('#c4c1b8'), hex('#a9a69e'));
      box(B, T, uN, uS, HC + 0.18, TOP, MV - 0.24, MV + 0.24, ST[1], ST[0]); stones(T, uN, uS, HC, TOP, MV - 0.25);
      box(B, T, fN, fS, HC + 0.18, TOP - 0.1, MV + 0.24, BV + 0.15, hex('#bcb9b0'), hex('#bcb9b0'));
      // piso de concreto em trapézio
      { // piso de concreto do recuo coberto (sem grama): plano, acima do chão mais alto do trapézio, com borda descendo até o terreno
        const Q = [[fN, MV - 0.45], [fS, MV - 0.45], [gB + 0.4, BV + 0.1], [gA - 0.25, BV + 0.1]], PW = Q.map(([u, v]) => WP(u, v));
        let yF = -1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const a = i / 6, b = j / 6, u = (Q[0][0] + (Q[1][0] - Q[0][0]) * a) * (1 - b) + (Q[3][0] + (Q[2][0] - Q[3][0]) * a) * b, v = MV - 0.45 + (BV + 0.55 - MV) * b, p = WP(u, v); yF = Math.max(yF, groundAt(p[0], p[1]), surfAt(p[0], p[1])); }
        yF += 0.04; const q = PW.map(p => [p[0], yF, p[1]]); B.quad(q[0], q[1], q[2], q[3], UP, hex('#aaa79e'), F_TEX);
        for (let k = 0; k < 4; k++) { const a = PW[k], b = PW[(k + 1) % 4]; const A3 = [a[0], yF, a[1]], B3 = [b[0], yF, b[1]], C3 = [b[0], yF - 0.8, b[1]]; B.quad(A3, B3, C3, [a[0], yF - 0.8, a[1]], faceN(A3, B3, C3), hex('#9d9a91'), F_PLAIN); }
        NOGRASS.push({ t: 'r', T: at(0, 0, 0), u0: fN - 0.3, u1: fS + 0.3, v0: MV - 0.5, v1: BV + 0.6 });
        { const o = WP(0, 0), c = WP((fN + fS) / 2, (MV + BV) / 2), v0 = MV - 0.45, v1 = BV + 0.1, uL = v => fN + (gA - 0.25 - fN) * (v - v0) / (v1 - v0), uR = v => fS + (gB + 0.4 - fS) * (v - v0) / (v1 - v0);
          PLATS.push({ ox: c[0], oz: c[1], r2: 60, ax: AX, az: AZ, bx: o[0], bz: o[1], u0: fN, u1: fS, v0, v1, y: yF, ok: (u, v) => u >= uL(v) && u <= uR(v) }); } }   // pisa no piso (não afunda onde o morro embaixo é mais baixo)
      // entrada da garagem em concreto com grama no meio
      for (const [a, b] of [[gA + 0.2, gA + 1.2], [gB - 1.2, gB - 0.2]]) { const q = [[a, 2.6], [b, 2.6], [b, MV - 0.1], [a, MV - 0.1]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[1]) + 0.09, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#b5b2a8'), F_TEX); }
    }
    // caixa de correio no poste + touceira de capim
    { const T = at(12.3, 4.15); box(B, T, -0.035, 0.035, 0, 1.25, -0.035, 0.035, hex('#2e2e2e'), hex('#2e2e2e'));
      box(B, T, -0.32, 0.32, 1.25, 1.27, -0.2, 0.2, hex('#3b3b3b'), hex('#3b3b3b'));
      for (const uu of [-0.3, -0.15, 0, 0.15, 0.3]) box(B, T, uu - 0.015, uu + 0.015, 1.27, 1.55, -0.2, 0.2, hex('#3b3b3b'), hex('#3b3b3b'));
      box(B, T, -0.32, 0.32, 1.53, 1.56, -0.2, 0.2, hex('#d8d6cf'), hex('#3b3b3b')); maskCircle(...WP(12.3, 4.15), 0.15); }
    for (const [cu, cv, s] of [[13.3, 4.4, 1], [2.0, 4.5, 0.7], [18.5, 4.4, 0.6]]) { const T = at(cu, cv);
      for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r() * 0.25 * s, h = (0.5 + r() * 0.6) * s; box(B, frame(T.o[0] + Math.cos(a) * d, T.o[1], T.o[2] + Math.sin(a) * d, r() * 3), -0.05, 0.05, 0, h, -0.22 * s, 0.22 * s, hex('#5f9443'), hex('#4e7f37')); } }
    // muros laterais do lote
    for (const [u0, v0, u1, v1] of [[-6, MV, -6, 29], [24, MV, 24, 29], [-6, 29, 24, 29]]) {
      const n = Math.max(1, Math.round(Math.hypot(u1 - u0, v1 - v0) / 4));
      for (let k = 0; k < n; k++) { const a = [u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n], b = [u0 + (u1 - u0) * (k + 1) / n, v0 + (v1 - v0) * (k + 1) / n];
        const pa = WP(...a), pb = WP(...b), ya = groundAt(pa[0], pa[1]), yb = groundAt(pb[0], pb[1]), Tw = frame(pa[0], 0, pa[1], Math.atan2(pb[1] - pa[1], pb[0] - pa[0])), l = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
        box(B, Tw, 0, l, Math.min(ya, yb) - 0.5, Math.max(ya, yb) + 2.0, -0.1, 0.1, PL2, PL2);
        { const cc = WP(9, 17), sg = Math.sign((cc[0] - pa[0]) * Tw.az[0] + (cc[1] - pa[1]) * Tw.az[2]) || 1;   // hera do lado de dentro
          ivy(Tw, 0.1, l - 0.1, Math.max(ya, yb) - 0.05, Math.max(ya, yb) + 2.0, sg * 0.1, sg); }
        mx.beginPath(); mx.lineWidth = 0.4; mx.moveTo(pa[0], pa[1]); mx.lineTo(pb[0], pb[1]); mx.stroke(); }
    }
    // ---- sobrado 116 (planta desenhada pelo Lucas + Street View): bloco principal comprido, com varanda na lateral nos dois andares
    // (em cima: 3 portas dos quartos; embaixo, varanda elevada: janela da cozinha no fundo, porta de correr e janela da sala na frente),
    // pilares segurando o telhado; na frente, um bloco menor com varanda própria (2 pilares e uma porta) e a janela de grade azul embaixo.
    // Cores de antes: paredes branco encardido, telhado de barro. u cresce para a esquerda de quem olha da rua (sul), v para o fundo.
    const WALL = hex('#e0ded6'), WALL2 = hex('#d2d0c8'), DARK = hex('#3a2c25'), BASE = hex('#bdb9ae'), SLAB = hex('#c9c7bf'), SLAB2 = hex('#b3b1a9'), COL = hex('#ecebe5'), COL2 = hex('#dcdbd4');
    const GL = hex('#3d4f63'), ALU = hex('#c9ccd0'), GRADE = hex('#7fa0b6'), STREAK = hex('#b8b6ad');
    const DU = -6.3, DV = -2.0, M = { u0: 1.4 + DU, u1: 8.5 + DU, uv: 10.4 + DU, v0: 16.0, v1: 27.1 }, S = { u0: 1.4 + DU, u1: 7.13 + DU, uv: 7.13 + DU, v0: 11.0, v1: 16.0 };   // encostada no muro lateral; o bloco menor é inteiro embaixo (varanda só em cima)   // paredes (u0..u1) e varanda (u1..uv)
    const HC = at(5.9, 19, 0), ext = [[M.u0, S.v0], [M.uv, S.v0], [M.uv, M.v1], [M.u0, M.v1]].map(([u, v]) => g0(u, v + DV));
    const gMin = Math.min(...ext), gMax = Math.max(...ext), FL = 0.45, T = at(0, DV, gMax + 0.05);   // um pouco mais para a frente do terreno   // térreo elevado 80 cm
    const U1 = FL + 2.9, U2 = FL + 3.05, TOP = FL + 5.8;
    H116_FL = T.o[1] + FL;                                           // laje entre os andares e beiral
    const wallBox = (Q) => { box(B, T, Q.u0, Q.u1, FL, U1, Q.v0, Q.v1, WALL2, WALL2); box(B, T, Q.u0, Q.u1, U1, TOP, Q.v0, Q.v1, WALL, WALL); };
    const SU1 = 5.56 + DU;   // parede de cima do bloco menor (a varanda de cima fica entre ela e a beira)
    for (const Q of [M, S]) {
      box(B, T, Q.u0 - 0.05, Q.uv + 0.05, gMin - gMax - 0.6, FL, Q.v0 - 0.05, Q.v1 + 0.05, BASE, BASE);        // base (paredes + piso da varanda de baixo)
      if (Q === M) { wallBox(Q); box(B, T, Q.u1, Q.uv, FL - 0.02, FL + 0.03, Q.v0, Q.v1, hex('#b9a48c'), hex('#b9a48c')); }   // piso de cerâmica da varanda de baixo
      else { box(B, T, Q.u0, Q.uv, FL, U1, Q.v0, Q.v1, WALL2, WALL2); box(B, T, Q.u0, SU1, U1, TOP, Q.v0, Q.v1, WALL, WALL); }   // embaixo, parede cheia; em cima, recuada
      const ua = Q === M ? Q.u1 : SU1;
      box(B, T, ua, Q.uv, U1 - 0.05, U2, Q.v0, Q.v1, SLAB, SLAB2);                                             // laje / piso da varanda de cima
      box(B, T, Q.uv - 0.04, Q.uv + 0.02, U1 - 0.3, U2, Q.v0, Q.v1, GRIME, GRIME);                              // borda encardida da laje
      box(B, T, ua, Q.uv, TOP - 0.12, TOP, Q.v0, Q.v1, SLAB, SLAB);                                             // forro da varanda de cima
    }
    // pilares que seguram o telhado (do piso da varanda de baixo até o beiral)
    const pil = (u, v) => box(B, T, u - 0.13, u + 0.13, FL, TOP, v - 0.13, v + 0.13, COL, COL2);
    pil(M.uv - 0.15, 25.36); pil(M.uv - 0.15, 18.85); pil(M.uv - 0.15, M.v0 + 0.15);
    for (const v of [14.8, 11.7]) box(B, T, S.uv - 0.28, S.uv - 0.02, U2, TOP, v - 0.13, v + 0.13, COL, COL2);   // pilares da varanda de cima do bloco menor (em cima da parede de baixo)
    // portas e janelas numa parede de frente para +u (lado da varanda)
    const Fu = u => ({ o: P(T, u, 0, 0), ax: [-AZ[0], 0, -AZ[2]], ay: [0, 1, 0], az: AX });   // frame na parede u: eixo ao longo de -v, normal +u
    const door = (F, v, y0, w, h) => { const a = -v - w / 2, b = -v + w / 2;
      box(B, F, a - 0.08, b + 0.08, y0, y0 + h + 0.08, -0.02, 0.05, COL2, COL2); box(B, F, a, b, y0, y0 + h, 0.0, 0.06, DARK, DARK, F_TABUA); };
    const win = (F, v, y0, w, h, grade) => { const a = -v - w / 2, b = -v + w / 2;
      box(B, F, a - 0.07, b + 0.07, y0 - 0.08, y0 + h + 0.07, -0.02, 0.04, ALU, ALU); box(B, F, a, b, y0, y0 + h, 0.0, 0.05, GL, GL);
      box(B, F, a - 0.12, b + 0.12, y0 - 0.1, y0 - 0.02, 0.0, 0.14, COL, COL);   // peitoril
      box(B, F, (a + b) / 2 - 0.025, (a + b) / 2 + 0.025, y0, y0 + h, 0.05, 0.07, ALU, ALU);
      if (grade) for (let g = a + 0.06; g < b; g += 0.13) box(B, F, g, g + 0.03, y0, y0 + h, 0.1, 0.13, GRADE, GRADE); };
    { const F = Fu(M.u1);
      for (const v of [25.06, 21.14, 17.57]) door(F, v, U2, 0.9, 2.1);                    // as 3 portas dos quartos para a varanda de cima
      win(F, 25.4, FL + 1.1, 1.2, 1.0, true);                                               // cozinha, no fundo
      { const a = -19.9 - 1.0, b = -19.9 + 1.0, y0 = FL + 0.03;                             // porta de correr da sala (duas folhas de vidro)
        box(B, F, a - 0.07, b + 0.07, y0, y0 + 2.2, -0.02, 0.04, ALU, ALU); box(B, F, a, b, y0, y0 + 2.12, 0.0, 0.05, GL, GL);
        for (const x of [a, (a + b) / 2, b]) box(B, F, x - 0.035, x + 0.035, y0, y0 + 2.12, 0.05, 0.08, ALU, ALU); }
      win(F, 17.3, FL + 0.95, 1.4, 1.2, true); }                                            // janela da sala, mais para a frente
    door(Fu(SU1), 13.2, U2, 0.9, 2.1);                                                      // porta da varanda de cima do bloco menor
    win(Fu(S.uv), 13.4, FL + 0.6, 2.6, 1.3, true);                                           // embaixo, na parede cheia: a janela larga de grade azul
    // fachada da rua (blocos lisos e encardidos, como nas fotos) e janelas das outras paredes
    const Fv0 = (v) => ({ o: P(T, 0, 0, v), ax: [-AX[0], 0, -AX[2]], ay: [0, 1, 0], az: [-AZ[0], 0, -AZ[2]] });   // parede v, normal -v (para a rua); eixo ao longo de -u
    { const F = Fv0(S.v0);
      box(B, F, -SU1, -S.u0, TOP - 0.45, TOP - 0.1, -0.02, 0.01, GRIME, GRIME); box(B, F, -S.uv, -S.u0, U1 - 0.25, U1, -0.02, 0.01, GRIME, GRIME);
      for (const su of [1.8, 2.6, 3.9, 4.7].map(x => x + DU)) box(B, F, -su - 0.22, -su, U1 + 0.3 + r() * 0.8, TOP - 0.4, -0.02, 0.012, STREAK, STREAK);
      for (const su of [2.1, 4.2, 6.2].map(x => x + DU)) box(B, F, -su - 0.25, -su, FL + 0.6, U1 - 0.2, -0.02, 0.012, STREAK, STREAK); }
    { const F = Fv0(M.v0); box(B, F, -M.u1, -S.uv, TOP - 0.45, TOP - 0.1, -0.02, 0.01, GRIME, GRIME); }
    for (const sv of [18.5, 21.5, 24.5]) { sideFeat(B, T, sv - 0.5, sv + 0.5, U2 + 0.95, U2 + 1.85, M.u0, -1, DARK); sideFeat(B, T, sv - 0.5, sv + 0.5, FL + 1.0, FL + 2.0, M.u0, -1, DARK); }
    sideFeat(B, T, 12.7, 13.6, U2 + 0.95, U2 + 1.85, S.u0, -1, DARK);
    for (const su of [3.0 + DU, 6.5 + DU]) wallFeat(B, T, su - 0.5, su + 0.5, U2 + 0.95, U2 + 1.85, M.v1, 1, DARK);
    wallFeat(B, T, 4.2 + DU, 5.0 + DU, FL, FL + 2.1, M.v1, 1, DARK);                                    // porta dos fundos
    // telhados de barro: o grande cobre a casa e a varanda inteira (com beiral); o do bloco menor é separado
    { const Tr = { o: P(T, (M.u0 + M.uv) / 2, 0, (M.v0 + M.v1) / 2), ax: AZ, ay: [0, 1, 0], az: [-AX[0], 0, -AX[2]] };
      hipRoof(B, Tr, M.v1 - M.v0, M.uv - M.u0, TOP, 2.0, 0.55, hex('#b8653f')); }
    { const Ts = { o: P(T, (S.u0 + S.uv) / 2, 0, (S.v0 + S.v1) / 2), ax: AX, ay: [0, 1, 0], az: AZ };
      hipRoof(B, Ts, S.uv - S.u0, S.v1 - S.v0 + 0.4, TOP - 0.1, 1.45, 0.5, hex('#ad5c39')); }
    // antena parabólica no telhado
    { const p = P(T, 3.2 + DU, TOP + 1.2, 24.5); const Td = frame(p[0], p[1], p[2], Math.atan2(uz, ux) + 2.4); box(B, Td, -0.03, 0.03, -0.4, 0.2, -0.03, 0.03, hex('#777'), hex('#777')); box(B, Td, -0.06, 0.06, 0.05, 0.75, -0.36, 0.36, hex('#d7d7d2'), hex('#bdbdb7')); }
    maskRect(at(0, DV, 0), M.u0, M.uv, M.v0, M.v1); maskRect(at(0, DV, 0), S.u0, S.uv, S.v0, S.v1);
    // os 4 cachorros do quintal: pitbull, bull terrier e dois yorkshires (um de roupinha com brinquedo)
    { const yard = { x: lm.x, z: lm.z, u: lm.u, v: lm.v, u0: -5.2, u1: 23.2, v0: 5.6, v1: 28.2, nu0: 3.3, nu1: 11.8, nv: 8.0 };
      for (const [kind, du, dv] of [['pitbull', 14, 10], ['bull', 18, 14], ['yorkie', 6, 9], ['yorkieRoupa', 13, 18]]) {
        const p = WP(du, dv); DOGS.push({ kind, x: p[0], z: p[1], a: Math.random() * 6.28, yard, tx: p[0], tz: p[1], wait: Math.random() * 3, ph: Math.random() * 6, wag: 0, spd: 0 }); } }
    // árvores: mangueiras grandes ao sul, coqueiro atrás do muro, arbusto que passa por cima do muro
    for (const [tu, tv, s] of [[17.5, 9.5, 2.1], [19.2, 18.2, 1.6]]) { const p = WP(tu, tv); tree(chunkB(p[0], p[1]), p[0], p[1], 0, s, true); }   // os dois pés de manga: o grande perto do muro da frente e um menor entre ele e o coqueiro
    { const p = WP(21.6, 26.2); tree(chunkB(p[0], p[1]), p[0], p[1], 3, 1.45, true); }   // coqueiro no canto do fundo, perto da fita
    for (const [bu, bv, h] of [[14.4, 7.3, 2.9], [17.4, 7.0, 2.6], [-3.0, 6.6, 2.2]]) box(B, at(bu, bv), -1.1, 1.1, 0, h, -0.9, 0.9, hex('#4f8a3a'), hex('#41772f'), F_TEX);
  }
  for (const lm of (W.landmarks || [])) if (lm.type === 'weedlot') { // terreno baldio: mato alto
    const r = rngFor(lm.x, lm.z, 5), B = chunkB(lm.x, lm.z);
    for (let k = 0; k < 160; k++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 13, x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d;
      if (roadSurf(x, z) && roadSurf(x, z).e < 0.5) continue;
      const s = 0.25 + r() * 0.35, hgt = 0.5 + r() * 0.9, g = jit(hex(r() < 0.3 ? '#a3a85a' : '#6e9a3e'), r, 0.12);
      box(B, frame(x, groundAt(x, z) - 0.05, z, r() * 3), -s, s, 0, hgt, -s, s, g, g, F_TEX); }
  }
}

GLASSIFY = false;
