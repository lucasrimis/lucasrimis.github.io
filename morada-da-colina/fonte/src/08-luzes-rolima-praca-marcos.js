// ---------------- lamps ----------------
for (const [x, z, a] of W.lamps) {
  const B = chunkB(x, z), T = frame(x, surfAt(x, z), z, a), g = hex('#7d838c');
  box(B, T, -0.12, 0.12, -0.3, 7, -0.12, 0.12, g, g);
  box(B, T, 0, 1.8, 6.8, 7.0, -0.08, 0.08, g, g);
  box(B, T, 1.4, 2.1, 6.6, 6.9, -0.25, 0.25, hex('#5c6168'), hex('#fff3c4'));
  maskCircle(x, z, 0.2); PROPS.push({ k: 'luminaria', x, z, a });
}

// ---------------- carrinhos de rolimã + marcas de drift (rua que desce para o norte em frente à rotatória) ----------------
function rolima(B, T) {   // T: ax = comprimento da prancha (traseira -> bico), ay = espessura, az = largura
  const WOOD = hex('#9a4b33'), WOOD2 = hex('#86402b'), AXLE = hex('#b97d48'), MET = hex('#a7adb3'), DARK = hex('#2f2f31');
  box(B, T, 0, 0.62, 0, 0.025, -0.18, 0.18, WOOD, WOOD2);                         // prancha (parte larga)
  for (let k = 0; k < 4; k++) { const u0 = 0.62 + k * 0.08, w = 0.18 - (k + 1) * 0.035; box(B, T, u0, u0 + 0.08, 0, 0.025, -w, w, WOOD, WOOD2); }   // bico afinando
  box(B, T, 0.86, 0.94, -0.065, -0.005, -0.32, 0.32, AXLE, AXLE);                  // eixo dianteiro de madeira
  for (const v of [-0.34, 0.34]) box(B, T, 0.86, 0.94, -0.075, 0.005, v - 0.03, v + 0.03, MET, DARK);   // rolamentos da frente
  for (const v of [-0.15, 0.15]) box(B, T, 0.03, 0.11, -0.07, 0.0, v - 0.025, v + 0.025, MET, DARK);    // rolamentos de trás
  for (const v of [-1, 1]) { box(B, T, 0.12, 0.17, 0.025, 0.06, v * 0.12 - 0.02, v * 0.12 + 0.02, WOOD2, WOOD2); box(B, T, 0.12, 0.17, 0.045, 0.065, v * 0.12, v * 0.27, WOOD2, WOOD2); }   // apoios dos pés
  box(B, T, 0.9, 0.92, 0.025, 0.035, -0.012, 0.012, DARK, DARK);                   // parafuso do eixo
}
{
  const st = W.roads.find(r => !r.n && r.t === 'residential' && r.pts.length === 2 && Math.abs(r.pts[0][0] + 6.8) < 1 && Math.abs(r.pts[0][1] - 107.1) < 1);
  if (st) {
    const [A, Bp] = st.pts, L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), d = [(Bp[0] - A[0]) / L, (Bp[1] - A[1]) / L], n = [-d[1], d[0]];
    const at = (u, v) => [A[0] + d[0] * u + n[0] * v, A[1] + d[1] * u + n[1] * v];
    // dois carrinhos em pé, encostados do lado de fora do muro lateral direito da casa da esquina (voltado para a rua)
    let wallA = [-13.63, 98.13], wallB = [-13.96, 94.14];
    { // encosta no muro que existe de verdade ali (os muros dos terrenos são gerados): o trecho mais perto, voltado para a rua
      let best = null, bd = 1e9; for (const w of DIVISA) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); if (L < 3.2) continue; const mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[1] + w.b[1]) / 2, d = Math.hypot(mx + 7.5, mz - 97); if (d < bd) { bd = d; best = w; } }   // muro lateral da casa da esquina, do lado da rua que desce
      if (best && bd < 6) { const mx = (best.a[0] + best.b[0]) / 2, mz = (best.a[1] + best.b[1]) / 2, L = Math.hypot(best.b[0] - best.a[0], best.b[1] - best.a[1]), ex = (best.b[0] - best.a[0]) / L, ez = (best.b[1] - best.a[1]) / L;
        let A2 = [mx - ex * 1.8, mz - ez * 1.8], B2 = [mx + ex * 1.8, mz + ez * 1.8]; const nx = -(B2[1] - A2[1]), nz = B2[0] - A2[0], rs1 = roadSurf(mx + nx * 0.3, mz + nz * 0.3), rs2 = roadSurf(mx - nx * 0.3, mz - nz * 0.3);
        if ((rs2 ? rs2.e : 99) < (rs1 ? rs1.e : 99)) [A2, B2] = [B2, A2];   // a normal (para fora) aponta para a rua
        wallA = A2; wallB = B2; } }
    const wL = Math.hypot(wallB[0] - wallA[0], wallB[1] - wallA[1]);
    const wd = [(wallB[0] - wallA[0]) / wL, (wallB[1] - wallA[1]) / wL]; // direção ao longo do muro lateral direito
    const wn = [-wd[1], wd[0]]; // normal apontando para fora do muro (lado da rua)
    for (const [s, tilt] of [[1.3, 0.30], [2.3, 0.25]]) {
      // linha do muro bem nesse ponto (o muro pode ter pequenos degraus): o trecho mais perto
      let qx = wallA[0] + wd[0] * s, qz = wallA[1] + wd[1] * s, bdd = 1e9, cx_ = qx, cz_ = qz;
      for (const w of DIVISA) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L2 = dx * dx + dz * dz || 1; let t = ((qx - w.a[0]) * dx + (qz - w.a[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const x = w.a[0] + dx * t, z = w.a[1] + dz * t, dd = Math.hypot(x - qx, z - qz); if (dd < bdd) { bdd = dd; cx_ = x; cz_ = z; } }
      if (bdd < 1.5) { qx = cx_; qz = cz_; }
      // prancha quase em pé, inclinada para trás (-wn): o topo (com o eixo da frente) encosta na face do muro sem entrar nele
      const reachTop = Math.sin(tilt) * 0.94 + Math.cos(tilt) * 0.08, off = 0.14 + reachTop + 0.02;
      const px = qx + wn[0] * off, pz = qz + wn[1] * off;
      const g = Math.max(groundAt(px, pz), swLevel(px, pz));   // em pé na calçada
      const up = [-wn[0] * Math.sin(tilt), Math.cos(tilt), -wn[1] * Math.sin(tilt)];
      const out = [wn[0] * Math.cos(tilt), Math.sin(tilt), wn[1] * Math.cos(tilt)];
      const T = { o: [px, g + 0.02, pz], ax: up, ay: out, az: [wd[0], 0, wd[1]] };
      rolima(chunkB(px, pz), T);
      maskCircle(px - wn[0] * 0.1, pz - wn[1] * 0.1, 0.25);
    }
    {
      const midS = 1.8;
      const mx = wallA[0] + wd[0] * midS + wn[0] * 0.35;
      const mz = wallA[1] + wd[1] * midS + wn[1] * 0.35;
      LATE_NOTES.push({ name: '', style: 'note', x: mx, z: mz, y: groundAt(mx, mz) + 0.35, base: 0, look: 0, t: 0, r: 3.0, says: ['Lucas e Bruno estiveram aqui.'] });
    }
    // marcas pretas dos rolamentos: descem a rua e no fim fazem a curva do "drift"
    const MARK = [30, 30, 33];
    const track = (vOff, spread, side, seed) => {
      let rs = seed; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
      const pts = [], u0 = 12 + rnd() * 6, uT = L - 6.5 - rnd() * 1.5;
      for (let u = u0; u <= uT; u += 0.8) pts.push(at(u, vOff + Math.sin(u * 0.17 + seed) * 0.12));
      // arco do drift: vira para o lado e escorrega
      const R = 4.2 + rnd() * 1.2, end = pts[pts.length - 1], TH = 1.0 + rnd() * 0.25;
      for (let k = 1; k <= 14; k++) {
        const th = k / 14 * TH, du = Math.sin(th) * R, dv = (1 - Math.cos(th)) * R * side + side * spread * k / 14;
        pts.push([end[0] + d[0] * du + n[0] * dv, end[1] + d[1] * du + n[1] * dv]);
      }
      return pts;
    };
    let sd = 11;
    for (const [base, side] of [[-0.9, 1], [0.8, -1]]) {   // dois carrinhos, cada um com a trilha das rodas da frente e de trás
      for (const [off, spread] of [[-0.34, 0], [0.34, 0], [-0.15, 0.9], [0.15, 0.9]]) {
        const pts = track(base + off, spread, side, sd++);
        const [cx, cz] = centroid(pts);
        const Bm = chunkB(cx, cz);
        for (let i = 0; i < pts.length - 1; i++) {   // faixa contínua seguindo o asfalto
          const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.045, nz = dx / l * 0.045;
          const V = (x, z) => [x, roadY(x, z) + 0.23, z];
          Bm.quad(V(p[0] + nx, p[1] + nz), V(q[0] + nx, q[1] + nz), V(q[0] - nx, q[1] - nz), V(p[0] - nx, p[1] - nz), UP, MARK, F_PLAIN);
        }
      }
    }
  }
}
// ---------------- landmark: guarita "SEGURANÇA" + Portela ----------------
function beam(B, a, b, t, col, fl) { // box between two 3D points
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
  const ax = [dx / L, dy / L, dz / L];
  let up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let az = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]];
  const l2 = Math.hypot(...az); az = az.map(v => v / l2);
  const ay = [az[1] * ax[2] - az[2] * ax[1], az[2] * ax[0] - az[0] * ax[2], az[0] * ax[1] - az[1] * ax[0]];
  box(B, { o: a, ax, ay, az }, 0, L, -t / 2, t / 2, -t / 2, t / 2, col, col, fl);
}
// ---- brinquedos de parquinho (feitos de tubo de ferro pintado, como os de praça de bairro) ----
function tube(B, a, b, r, col) {   // tubo: dois perfis quadrados girados 45° (parece redondo de longe)
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, ax = [dx / L, dy / L, dz / L];
  const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let az = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]]; const l2 = Math.hypot(...az); az = az.map(v => v / l2);
  const ay = [az[1] * ax[2] - az[2] * ax[1], az[2] * ax[0] - az[0] * ax[2], az[0] * ax[1] - az[1] * ax[0]], k = Math.SQRT1_2;
  const t = r * 0.86;
  box(B, { o: a, ax, ay, az }, 0, L, -t, t, -t, t, col, col);
  box(B, { o: a, ax, ay: ay.map((v, i) => (v + az[i]) * k), az: az.map((v, i) => (v - ay[i]) * k) }, 0, L, -t, t, -t, t, col, col);
}
function pgFoot(B, F, u, v) { box(B, F, u - 0.16, u + 0.16, -0.25, 0.05, v - 0.16, v + 0.16, hex('#a9a59c'), hex('#8f8b83')); }   // sapata de concreto aparecendo no chão
function pgChain(B, a, b, col) {   // corrente: elos alternados (um de frente, um de lado)
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.09));
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, a[2] + (b[2] - a[2]) * t0], q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, a[2] + (b[2] - a[2]) * t1];
    beam(B, p, q, i % 2 ? 0.026 : 0.014, col); }
}
// balanço: cavalete em A nas pontas, travessa de cima, ganchos, correntes e assento de borracha (curvado)
function pgSwing(B, F, half, H, seats, legCol, barCol, seatCol) {
  const chain = hex('#8f969c'), hook = hex('#5d6268');
  for (const s of [-1, 1]) { const u = s * half;
    for (const v of [-1.05, 1.05]) { tube(B, P(F, u, -0.05, v), P(F, u, H, 0), 0.055, legCol); pgFoot(B, F, u, v); }
    tube(B, P(F, u, H * 0.32, -0.72), P(F, u, H * 0.32, 0.72), 0.035, legCol);   // travessa das pernas
    box(B, F, u - 0.09, u + 0.09, H - 0.12, H + 0.1, -0.12, 0.12, legCol, legCol); }   // encaixe no topo
  tube(B, P(F, -half - 0.12, H, 0), P(F, half + 0.12, H, 0), 0.065, barCol);
  for (const s of [-1, 1]) box(B, F, s * (half + 0.12) - 0.01, s * (half + 0.12) + 0.01, H - 0.07, H + 0.07, -0.07, 0.07, hook, hook);   // tampa do tubo
  for (const u of seats) {   // as duas correntes ficam lado a lado ao longo da barra; o assento é comprido nessa direção e balança para a frente e para trás
    for (const du of [-0.24, 0.24]) { box(B, F, u + du - 0.03, u + du + 0.03, H - 0.12, H - 0.04, -0.03, 0.03, hook, hook);   // gancho
      pgChain(B, P(F, u + du, H - 0.1, 0), P(F, u + du, 0.62, 0), chain); }
    const sy = 0.55;   // assento de borracha preta curvado (mais baixo no meio)
    box(B, F, u - 0.13, u + 0.13, sy - 0.05, sy, -0.12, 0.12, seatCol, seatCol);
    for (const s of [-1, 1]) box(B, F, u + s * 0.13 - (s > 0 ? 0 : 0.14), u + s * 0.13 + (s > 0 ? 0.14 : 0), sy - 0.02, sy + 0.035, -0.12, 0.12, seatCol, seatCol);
    for (const du of [-0.26, 0.26]) box(B, F, u + du - 0.02, u + du + 0.02, sy, 0.66, -0.035, 0.035, hook, hook);   // presilhas da corrente
  }
  maskRect(F, -half - 0.25, half + 0.25, -1.25, 1.25);
}
// escorregador: escada de tubo com degraus, plataforma com guarda-corpo em U, rampa de chapa com bordas, saída reta e pés de apoio
function pgSlide(B, F, Hp, L, cols) {   // F: u = da escada para a saída, origem no pé da escada
  const [rail, step, chute, edge] = cols, w = 0.25, x0 = 0.55, x1 = 1.15;
  for (const v of [-w - 0.08, w + 0.08]) { tube(B, P(F, 0, -0.05, v), P(F, x0, Hp + 0.85, v), 0.04, rail); pgFoot(B, F, 0, v); }   // corrimãos da escada
  for (let k = 1; k * 0.28 < Hp; k++) { const t = k * 0.28 / (Hp + 0.85), u = x0 * t, y = k * 0.28; box(B, F, u - 0.06, u + 0.06, y - 0.025, y + 0.02, -w - 0.06, w + 0.06, step, step); }   // degraus (chapa)
  for (const [u, v] of [[x0, -w - 0.08], [x0, w + 0.08], [x1, -w - 0.08], [x1, w + 0.08]]) { tube(B, P(F, u, -0.05, v), P(F, u, Hp + 0.85, v), 0.045, rail); pgFoot(B, F, u, v); }
  box(B, F, x0 - 0.05, x1 + 0.05, Hp - 0.05, Hp, -w - 0.1, w + 0.1, step, step);   // piso da plataforma
  for (const v of [-w - 0.08, w + 0.08]) { tube(B, P(F, x0, Hp + 0.85, v), P(F, x1, Hp + 0.85, v), 0.035, rail); tube(B, P(F, x0, Hp + 0.45, v), P(F, x1, Hp + 0.45, v), 0.03, rail); }
  tube(B, P(F, x0, Hp + 0.85, -w - 0.08), P(F, x0, Hp + 0.85, w + 0.08), 0.03, rail);   // barra de trás (de onde se senta)
  // rampa: chapa com a borda levantada dos dois lados, curvinha no fim e saída quase reta
  const xs = x1, xe = x1 + L, yEnd = 0.32, pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8, sm = t * t * (3 - 2 * t); pts.push([xs + (xe - xs) * t, Hp - (Hp - yEnd) * (t < 0.85 ? Math.min(1, t / 0.85 * 1.05) : 1) * (0.15 + 0.85 * sm) / 1]); }
  for (let k = 0; k < 8; k++) { const [ua, ya] = pts[k], [ub, yb] = pts[k + 1], Ts = { o: P(F, ua, ya, 0), ax: N(F, ub - ua, yb - ya, 0), ay: null, az: F.az }; const l = Math.hypot(ub - ua, yb - ya); Ts.ax = [ (P(F, ub, yb, 0)[0] - Ts.o[0]) / l, (P(F, ub, yb, 0)[1] - Ts.o[1]) / l, (P(F, ub, yb, 0)[2] - Ts.o[2]) / l ];
    Ts.ay = [Ts.az[1] * Ts.ax[2] - Ts.az[2] * Ts.ax[1], Ts.az[2] * Ts.ax[0] - Ts.az[0] * Ts.ax[2], Ts.az[0] * Ts.ax[1] - Ts.az[1] * Ts.ax[0]];
    box(B, Ts, 0, l + 0.01, -0.03, 0.0, -w, w, chute, chute); for (const s of [-1, 1]) box(B, Ts, 0, l + 0.01, -0.03, 0.17, s * w - 0.03 * (s < 0 ? 1 : 0) - (s > 0 ? 0 : 0), s * w + 0.03 * (s > 0 ? 1 : 0), edge, edge); }
  box(B, F, xe, xe + 0.42, yEnd - 0.03, yEnd, -w, w, chute, chute); for (const s of [-1, 1]) box(B, F, xe, xe + 0.42, yEnd - 0.03, yEnd + 0.1, s * w - 0.03, s * w + 0.03, edge, edge);   // saída
  for (const u of [x1 + L * 0.55, xe + 0.3]) { const y = u > xe ? yEnd : pts[Math.min(8, Math.round((u - xs) / L * 8))][1]; for (const v of [-w + 0.05, w - 0.05]) { tube(B, P(F, u, -0.05, v), P(F, u, y - 0.03, v), 0.035, rail); pgFoot(B, F, u, v); } }
  maskRect(F, -0.15, x1 + 0.1, -w - 0.2, w + 0.2); maskRect(F, x1 + L * 0.5, xe + 0.45, -w - 0.05, w + 0.05);
}
// gangorra: cavalete de tubo com eixo, prancha de madeira com pegadores em T e pneu velho meio enterrado embaixo de cada ponta
function pgSeesaw(B, F, len, tilt, cols) {   // F: u = comprimento da prancha
  const [stand, plank, plank2, grip] = cols, hy = 0.55, half = len / 2, tire = hex('#2a2a2c'), tire2 = hex('#3a3a3d');
  for (const v of [-0.22, 0.22]) { tube(B, P(F, -0.35, -0.05, v), P(F, 0, hy, v), 0.045, stand); tube(B, P(F, 0.35, -0.05, v), P(F, 0, hy, v), 0.045, stand); pgFoot(B, F, -0.35, v); pgFoot(B, F, 0.35, v); }
  tube(B, P(F, 0, hy, -0.3), P(F, 0, hy, 0.3), 0.04, hex('#6b6f74'));   // eixo
  const c = Math.cos(tilt), sn = Math.sin(tilt), Tp = { o: P(F, 0, hy + 0.06, 0), ax: [F.ax[0] * c, sn, F.ax[2] * c], ay: [-F.ax[0] * sn, c, -F.ax[2] * sn], az: F.az };
  box(B, Tp, -half, half, 0, 0.06, -0.16, 0.16, plank, plank2);
  box(B, Tp, -0.18, 0.18, -0.08, 0.0, -0.18, 0.18, stand, stand);   // mancal sob a prancha
  for (const s of [-1, 1]) { const u = s * (half - 0.45); tube(B, P(Tp, u, 0.06, 0), P(Tp, u, 0.36, 0), 0.03, grip); tube(B, P(Tp, u, 0.36, -0.17), P(Tp, u, 0.36, 0.17), 0.028, grip);   // pegador em T
    box(B, Tp, s * half - s * 0.3 - 0.15, s * half - s * 0.3 + 0.15, 0.06, 0.09, -0.15, 0.15, plank2, plank2); }   // assento
  for (const s of [-1, 1]) { const e = P(F, s * (half - 0.15) * c, 0, 0), Tt = { o: [e[0], F.o[1], e[2]], ax: F.ax, ay: [0, 1, 0], az: F.az };   // pneu meio enterrado
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * Math.PI, a1 = (k + 1) / 8 * Math.PI; beam(B, P(Tt, Math.cos(a0) * 0.28, Math.sin(a0) * 0.2 - 0.06, 0), P(Tt, Math.cos(a1) * 0.28, Math.sin(a1) * 0.2 - 0.06, 0), 0.14, k % 2 ? tire : tire2); } }
  maskRect(F, -half, half, -0.35, 0.35);
}
function yawChild(T, pu, py, pv, a) { const c = Math.cos(a), s = Math.sin(a); return { o: P(T, pu, py, pv), ax: N(T, c, 0, s), ay: T.ay, az: N(T, -s, 0, c) }; }
const GLYPH = {
  S: ['111', '100', '111', '001', '111'], E: ['111', '100', '111', '100', '111'], G: ['111', '100', '101', '101', '111'],
  U: ['101', '101', '101', '101', '111'], R: ['110', '101', '110', '101', '101'], A: ['010', '101', '111', '101', '101'],
  N: ['101', '111', '111', '101', '101'], 'Ç': ['111', '100', '100', '100', '111', '010'],
};
function pixelText(B, T, text, u0, y0, vf, px, col) { // text on the wall plane v = vf, facing +v
  let u = u0;
  for (const ch of text) {
    const g = GLYPH[ch]; if (!g) { u += px * 4; continue; }
    g.forEach((row, ri) => { for (let k = 0; k < 3; k++) if (row[k] === '1') {
      const a = u + k * px, y = y0 - ri * px;
      B.quad(P(T, a, y - px, vf), P(T, a + px, y - px, vf), P(T, a + px, y, vf), P(T, a, y, vf), N(T, 0, 0, 1), col, F_PLAIN);
    } });
    u += px * 4;
  }
}
const NPCS = [];
NPCS.push(...LATE_NOTES);
NPCS.push({ name: '', style: 'botico', x: 1e6, z: 1e6, y: 0, base: 0, look: 0, t: 0, r: 0.01, active: false, says: ['Onde está o botico?'] });
const FLY_SPOTS = [];
for (const lm of (W.landmarks || [])) {
  if (lm.type !== 'guarita') continue;
  const ang = lm.front - Math.PI / 2;
  const T0 = frame(lm.x, 0, lm.z, ang);
  const w = 3.6, d = 3.0, H = 2.7;
  const [hmin, hmax] = cornersH(T0, w + 1, d + 6);
  const y0 = hmax + 0.12;
  const T = frame(lm.x, y0, lm.z, ang);
  const B = chunkB(lm.x, lm.z);
  const YEL = hex('#e9b93c'), YEL2 = hex('#d9a92f'), ROOF = hex('#b7532f'), BASE = hex('#7c776c');
  // concrete pad (wider towards the street, like the photo) + base
  box(B, T, -2.1, 2.1, hmin - y0 - 0.3, 0, -d / 2 - 0.3, d / 2 + 0.3, hex('#c9c4b8'), BASE);
  const padY = 0.02, pa = P(T, -1.9, padY, d / 2), pb = P(T, 1.9, padY, d / 2), pc = P(T, 2.5, padY, d / 2 + 3.0), pd = P(T, -2.5, padY, d / 2 + 3.0);
  for (const p of [pc, pd]) p[1] = Math.max(groundAt(p[0], p[2]) + 0.1, p[1] - 0.25);
  B.quad(pa, pb, pc, pd, UP, hex('#cfcac0'), F_TEX);
  box(B, T, -2.5, 2.5, Math.min(pc[1], pd[1]) - y0 - 0.4, Math.min(pc[1], pd[1]) - y0 - 0.02, d / 2, d / 2 + 3.0, hex('#cfcac0'), BASE);
  // walls
  box(B, T, -w / 2, w / 2, 0, 0.25, -d / 2 - 0.03, d / 2 + 0.03, hex('#8f7a3a'), hex('#8f7a3a'));
  box(B, T, -w / 2, w / 2, 0.25, H, -d / 2, d / 2, YEL, YEL);
  // gable roof with the triangle facing the street
  const T2 = { o: T.o, ax: T.az, ay: T.ay, az: [-T.ax[0], 0, -T.ax[2]] };
  gableRoof(B, T2, d, w, H, 0.85, 0.35, ROOF, YEL2);
  box(B, T, -w / 2 - 0.35, w / 2 + 0.35, H - 0.12, H, d / 2 + 0.3, d / 2 + 0.38, hex('#8e3f24'), hex('#8e3f24')); // fascia
  const vf = d / 2;
  // window with frame & bars
  wallFeat(B, T, -1.45, -0.15, 0.9, 2.05, vf, 1, hex('#e6e0d2'));
  const wf = vf + 0.05;   // à frente da moldura (wallFeat fica em vf + 0.04), para não piscar
  B.quad(P(T, -1.38, 0.97, wf + 0.01), P(T, -0.22, 0.97, wf + 0.01), P(T, -0.22, 1.98, wf + 0.01), P(T, -1.38, 1.98, wf + 0.01), N(T, 0, 0, 1), hex('#2b3644'), F_PLAIN);
  for (const u of [-1.0, -0.6]) B.quad(P(T, u - 0.025, 0.97, wf + 0.02), P(T, u + 0.025, 0.97, wf + 0.02), P(T, u + 0.025, 1.98, wf + 0.02), P(T, u - 0.025, 1.98, wf + 0.02), N(T, 0, 0, 1), hex('#e6e0d2'), F_PLAIN);
  B.quad(P(T, -1.38, 1.45, wf + 0.02), P(T, -0.22, 1.45, wf + 0.02), P(T, -0.22, 1.5, wf + 0.02), P(T, -1.38, 1.5, wf + 0.02), N(T, 0, 0, 1), hex('#e6e0d2'), F_PLAIN);
  // roll-up steel door with ribs
  wallFeat(B, T, 0.3, 1.3, 0.25, 2.3, vf, 1, hex('#6c7d95'));   // moldura; a porta de enrolar é desenhada a cada quadro (abre quando o Portela entra/sai)
  // "SEGURANÇA" sign and the little plaque
  pixelText(B, T, 'SEGURANÇA', -1.55, 2.5, wf + 0.02, 0.045, hex('#1d2740'));
  wallFeat(B, T, 0.45, 1.05, 2.33, 2.55, vf + 0.01, 1, hex('#2a3446'));
  maskRect(T, -w / 2, w / 2, -d / 2, d / 2);
  // doghouse on a pallet, with corrugated roof
  {
    const D = yawChild(T, -1.55, 0, d / 2 + 1.1, 0.15), wood = hex('#b07a43'), wood2 = hex('#9a6a39');
    box(B, D, -0.65, 0.65, 0, 0.12, -0.5, 0.5, hex('#8a6a45'), hex('#7a5b3a'));
    box(B, D, -0.55, 0.55, 0.12, 0.85, -0.42, 0.42, wood, wood);
    for (let y = 0.25; y < 0.85; y += 0.16) box(B, D, -0.56, 0.56, y, y + 0.03, -0.43, 0.43, wood2, wood2);
    box(B, D, 0.555, 0.565, 0.14, 0.6, -0.18, 0.18, hex('#2a2016'), hex('#2a2016'));
    box(B, D, -0.68, 0.68, 0.85, 0.9, -0.55, 0.55, hex('#a9bccb'), hex('#94a8b8'));
    for (let v = -0.5; v < 0.55; v += 0.12) box(B, D, -0.68, 0.68, 0.9, 0.92, v, v + 0.05, hex('#c4d3de'), hex('#c4d3de'));
    const p = P(D, 0, 0, 0); maskRect(D, -0.65, 0.65, -0.5, 0.5); PROPS.push({ k: 'casinha', x: p[0], z: p[2], a: angOf(D) });
  }
  // blue water bowl
  { const Bw = yawChild(T, 0.05, 0, d / 2 + 0.55, 0); box(B, Bw, -0.13, 0.13, 0, 0.1, -0.13, 0.13, hex('#2f6fd6'), hex('#2559b0')); box(B, Bw, -0.09, 0.09, 0.1, 0.105, -0.09, 0.09, hex('#5aa8e6'), hex('#5aa8e6'), F_WATER); }
  // bicicleta do Portela: desenhada a cada quadro (some quando ele sai para a volta no bairro)
  { const K = yawChild(T, 2.75, 0, d / 2 + 0.2, 1.45), p = P(K, 0, 0, 0);   // encostada no canto da guarita, longe da porta
    PORTELA_PARK = { x: p[0], z: p[2], y: p[1], a: angOf(K) }; window.__ppark = PORTELA_PARK;   // y = piso da guarita (não o chão em volta)
    maskRect(K, -0.9, 0.9, -0.2, 0.2); PROPS.push({ k: 'bike', x: p[0], z: p[2], a: angOf(K) }); }
  // the two trees framing the booth (tall one on the left, mangueira on the right)
  { const a = P(T, -4.6, 0, 0.6); tree(chunkB(a[0], a[2]), a[0], a[2], 0, 1.55, true); const b = P(T, 4.7, 0, 0.9); tree(chunkB(b[0], b[2]), b[0], b[2], 2, 1.35, true); }
  // Portela, standing by the door
  const np = P(T, 1.55, 0, d / 2 + 0.95);
  NPCS.push({ name: 'Portela', x: np[0], z: np[2], y: y0 + 0.02, base: lm.front + 0.9, look: 0, t: 0, home: { x: np[0], z: np[2], y: y0 + 0.02, base: lm.front + 0.9 } });
  { const dp0 = P(T, 0.8, 0, d / 2 + 0.25); window.__gdoor = { x: dp0[0], z: dp0[2], nx: T.az[0], nz: T.az[2], ux: T.ax[0], uz: T.ax[2] }; }
  { const dp = P(T, 0.8, 0, d / 2 + 0.25), dout = P(T, 0.8, 0, d / 2 + 0.55), din = P(T, 0.8, 0, d / 2 - 0.7); GUARITA_TV = { T, wf, door: { x: dp[0], z: dp[2] }, dout: { x: dout[0], z: dout[2] }, din: { x: din[0], z: din[2] }, base: lm.front, open: 0 }; }
  maskCircle(np[0], np[2], 0.35);
  POIS.push({ n: 'Portela', x: np[0], z: np[2], y: 2.5, npc: true });
}

// ---------------- landmark: Parque Colina + igreja ----------------
Object.assign(GLYPH, {
  P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '111', '011'], C: ['111', '100', '100', '100', '111'],
  O: ['111', '101', '101', '101', '111'], F: ['111', '100', '110', '100', '100'], M: ['101', '111', '101', '101', '101'], L: ['100', '100', '100', '100', '111'], I: ['111', '010', '010', '010', '111'],
});
for (const lm of (W.landmarks || [])) {
  if (lm.type !== 'parque') continue;
  const FE = lm.W - 6.8; // fence line on the Agenor Lopes Siqueira side
  const T0 = frame(lm.x, 0, lm.z, lm.ang);
  const WP = (u, v) => P(T0, u, 0, v);
  const gA = (u, v) => { const p = WP(u, v); return groundAt(p[0], p[2]); };
  const B = chunkB(...(() => { const p = WP(30, 25); return [p[0], p[2]]; })());
  // draped rectangle in park coordinates
  function drape(u0, u1, v0, v1, off, col, fl, step) {
    step = step || 2.5;
    const nu = Math.max(1, Math.ceil((u1 - u0) / step)), nv = Math.max(1, Math.ceil((v1 - v0) / step));
    const V = (u, v) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[2]) + off, p[2]]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, b0 = v0 + (v1 - v0) * j / nv, b1 = v0 + (v1 - v0) * (j + 1) / nv;
      B.quad(V(a0, b0), V(a1, b0), V(a1, b1), V(a0, b1), UP, typeof col === 'function' ? col(a0, b0) : col, fl);
    }
  }
  const lineU = (u0, u1, v, w, off, col) => drape(u0, u1, v - w, v + w, off, col, F_PLAIN, 2);
  const lineV = (v0, v1, u, w, off, col) => drape(u - w, u + w, v0, v1, off, col, F_PLAIN, 2);
  // local frame standing on the ground at (u, v)
  const at = (u, v, a, lift) => { const p = WP(u, v); return { o: [p[0], groundAt(p[0], p[2]) + (lift || 0), p[2]], ax: N(T0, Math.cos(a || 0), 0, Math.sin(a || 0)), ay: [0, 1, 0], az: N(T0, -Math.sin(a || 0), 0, Math.cos(a || 0)) }; };
  const lab = (n, u, v, y) => { const p = WP(u, v); POIS.push({ n, x: p[0], z: p[2], y }); };
  const POST = hex('#2f63a8'), RED = hex('#c0392b'), WIRE = hex('#8d979f'), SANDC = hex('#d8c39a'), SAND2 = hex('#cdb48a');

  // ---- ground surfaces ----
  const hsh = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  drape(8.5, 49.5, 27.4, FE - 0.6, 0.06, (u, v) => { const r = hsh(Math.floor(u / 4), Math.floor(v / 4)); return r < 0.18 ? hex('#a59a63') : r < 0.5 ? hex('#6da047') : hex('#78a84d'); }, F_TEX); // worn football pitch
  drape(7, 30.5, 7, 26, 0.06, SANDC, F_TEX);                                         // beach volleyball sand
  drape(30.5, 50.5, 7, 26, 0.06, (u, v) => hsh(Math.floor(u / 3), Math.floor(v / 3)) < 0.3 ? SAND2 : SANDC, F_TEX); // playground sand
  drape(44.5, 50.5, 5.6, 14, 0.09, hex('#b3aea5'), F_TEX, 1.5);                      // paver path from the entrance
  for (const [u0, u1, v0, v1] of [[7, 30.5, 7, 26], [30.5, 50.5, 7, 26], [44.5, 50.5, 5.6, 14]]) NOGRASS.push({ t: 'r', T: T0, u0: u0 - 0.3, u1: u1 + 0.3, v0: v0 - 0.3, v1: v1 + 0.3 });   // areia e bloquete: sem tufos de grama
  // pitch lines
  const LC = hex('#e9ecdf');
  lineU(9.5, 48.5, 28.5, 0.08, 0.1, LC); lineU(9.5, 48.5, FE - 1.8, 0.08, 0.1, LC);
  const VC = (28.5 + FE - 1.8) / 2;
  lineV(28.5, FE - 1.8, 9.5, 0.08, 0.1, LC); lineV(28.5, FE - 1.8, 48.5, 0.08, 0.1, LC); lineV(28.5, FE - 1.8, 29, 0.08, 0.1, LC);
  for (let k = 0; k < 20; k++) { const a0 = k / 20 * Math.PI * 2, a1 = (k + 1) / 20 * Math.PI * 2; const c = (a) => [29 + Math.cos(a) * 4, VC + Math.sin(a) * 4]; const p0 = c(a0), p1 = c(a1); beamFlat(WP(...p0), WP(...p1), gA(...p0) + 0.1, gA(...p1) + 0.1); }
  function beamFlat(q0, q1, y0, y1) { const dx = q1[0] - q0[0], dz = q1[2] - q0[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.08, nz = dx / l * 0.08; B.quad([q0[0] - nx, y0, q0[2] - nz], [q1[0] - nx, y1, q1[2] - nz], [q1[0] + nx, y1, q1[2] + nz], [q0[0] + nx, y0, q0[2] + nz], UP, LC, F_PLAIN); }
  for (const [uL, uB] of [[9.5, 15], [48.5, 43]]) { lineU(Math.min(uL, uB), Math.max(uL, uB), VC - 5.5, 0.08, 0.1, LC); lineU(Math.min(uL, uB), Math.max(uL, uB), VC + 5.5, 0.08, 0.1, LC); lineV(VC - 5.5, VC + 5.5, uB, 0.08, 0.1, LC); }
  // gols de society (5 m × 2,2 m): traves e travessão brancos de seção quadrada, cantoneiras de fundo no chão,
  // suportes inclinados atrás e rede de malha (teto, fundo e laterais) presa na armação
  const PGOALS = [];
  for (const [u, dir] of [[9.5, -1], [48.5, 1]]) {
    const G = at(u, VC, 0, 0), DB = 1.8, HW = 2.5, GH = 2.2;
    socGoal(B, G, dir, true);
    PGOALS.push({ ue: u, sg: -dir, back: u + dir * (DB - 0.15), bm: VC, half: HW + 0.06, h: GH - 0.12, y: gA(u, VC) });
  }
  BOLA_SITES.push(bolaSite(lm.x, lm.z, lm.ang, { goals: PGOALS, balls: [['fs', 29, VC + 1.5]], box: [7.5, 50.5, 7.4, FE - 0.4], near: [-6, 60, -6, FE + 10] }));
  placaAdd(BOLA_SITES[BOLA_SITES.length - 1], 21, 27.4, 1, ['g']);
  // volleyball court: rope lines + net
  const RC = hex('#2a5fb0');
  lineV(9, 25, 14.75, 0.05, 0.1, RC); lineV(9, 25, 22.75, 0.05, 0.1, RC); lineU(14.75, 22.75, 9, 0.05, 0.1, RC); lineU(14.75, 22.75, 25, 0.05, 0.1, RC);
  {
    const Nt = at(18.75, 17, Math.PI / 2, 0), dark = hex('#1d2028');
    box(B, Nt, -0.07, 0.07, 0, 2.6, -4.95, -4.8, RED, RED); box(B, Nt, -0.07, 0.07, 0, 2.6, 4.8, 4.95, RED, RED);
    box(B, Nt, -0.02, 0.02, 2.36, 2.43, -4.8, 4.8, hex('#f4f4f4'), hex('#f4f4f4'));
    for (let y = 1.62; y < 2.36; y += 0.12) box(B, Nt, -0.01, 0.01, y, y + 0.02, -4.8, 4.8, dark, dark);
    for (let v = -4.8; v <= 4.8; v += 0.3) box(B, Nt, -0.01, 0.01, 1.62, 2.36, v, v + 0.02, dark, dark);
  }
  // ---- fences (posts + rails + wires): perimeter, divider, playground ----
  // cerca: os trechos entre as aberturas são divididos em vãos de ~2,8 m, então sempre há mourão dos dois lados de cada abertura
  const EARTH = hex('#a58c64'), EARTH2 = hex('#97805a');
  function fence(u0, v0, u1, v1, h, postCol, gaps, gates) {
    const L = Math.hypot(u1 - u0, v1 - v0), du = (u1 - u0) / L, dv = (v1 - v0) / L, G = (gaps || []).slice().sort((a, b) => a[0] - b[0]);
    const runs = []; let t = 0; for (const [g0, g1] of G) { if (g0 > t) runs.push([t, g0]); t = g1; } if (t < L) runs.push([t, L]);
    for (const [r0, r1] of runs) {
      const n = Math.max(1, Math.round((r1 - r0) / 2.8));
      for (let k = 0; k < n; k++) {
        const t0 = r0 + (r1 - r0) * k / n, t1 = r0 + (r1 - r0) * (k + 1) / n;
        const a = [u0 + du * t0, v0 + dv * t0], b = [u0 + du * t1, v0 + dv * t1], pa = WP(...a), pb = WP(...b), ya = gA(...a), yb = gA(...b);
        beam(B, [pa[0], ya - 0.3, pa[2]], [pa[0], ya + h, pa[2]], 0.09, postCol);
        if (k === n - 1) beam(B, [pb[0], yb - 0.3, pb[2]], [pb[0], yb + h, pb[2]], 0.09, postCol);
        for (const hh of [0.12, h * 0.5, h - 0.04]) beam(B, [pa[0], ya + hh, pa[2]], [pb[0], yb + hh, pb[2]], hh === h - 0.04 ? 0.06 : 0.025, hh === h - 0.04 ? postCol : WIRE);
        for (let y = 0.3; y < h - 0.1; y += 0.3) beam(B, [pa[0], ya + y, pa[2]], [pb[0], yb + y, pb[2]], 0.012, WIRE);
        mx.beginPath(); mx.lineWidth = 0.35; mx.strokeStyle = '#000'; mx.moveTo(pa[0], pa[2]); mx.lineTo(pb[0], pb[2]); mx.stroke();
      }
    }
    // entradas: mourões reforçados com travessa no alto, portãozinho de tela aberto e trilha de terra batida atravessando
    G.forEach(([g0, g1], gi) => {
      const opt = (gates || [])[gi] || {}, a = [u0 + du * g0, v0 + dv * g0], b = [u0 + du * g1, v0 + dv * g1], pa = WP(...a), pb = WP(...b), ya = gA(...a), yb = gA(...b);
      for (const [p, y] of [[pa, ya], [pb, yb]]) { beam(B, [p[0], y - 0.3, p[2]], [p[0], y + h + 0.15, p[2]], 0.13, postCol); box(B, frame(p[0], y + h + 0.15, p[2], 0), -0.11, 0.11, 0, 0.08, -0.11, 0.11, postCol, postCol); }
      if (!opt.noTop) beam(B, [pa[0], ya + h + 0.1, pa[2]], [pb[0], yb + h + 0.1, pb[2]], 0.06, postCol);
      if (opt.path !== false) {   // trilha gasta no chão, de um lado ao outro
        const nu = -dv, nv = du, w = (g1 - g0) * 0.36, ext = opt.ext || 2.6, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const ins = opt.inside ? (Math.sign(nu * (29 - mid[0]) + nv * (32 - mid[1])) || 1) : 0;   // só do lado de dentro (não pinta a calçada)
        for (let k = ins < 0 ? -4 : ins > 0 ? 0 : -4; k < (ins < 0 ? 0 : 4); k++) { const c0 = [mid[0] + nu * ext * k / 4, mid[1] + nv * ext * k / 4], c1 = [mid[0] + nu * ext * (k + 1) / 4, mid[1] + nv * ext * (k + 1) / 4], ww = w * (1 - Math.abs(k + 0.5) / 5.5);
          const q = [[c0[0] - du * ww, c0[1] - dv * ww], [c0[0] + du * ww, c0[1] + dv * ww], [c1[0] + du * ww, c1[1] + dv * ww], [c1[0] - du * ww, c1[1] - dv * ww]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[2]) + 0.075, p[2]]; });
          B.quad(q[0], q[1], q[2], q[3], UP, k % 2 ? EARTH : EARTH2, F_TEX); }
      }
      if (opt.leaf !== false) {   // folha do portão aberta para dentro, encostada na cerca
        let side = opt.side || 1; const gw = Math.min(1.6, (g1 - g0) * 0.9), hinge = pa, hy = ya, open = opt.openAng || 1.75;
        if (opt.inside) { const tipOf = sd => [a[0] + (Math.cos(open) * du - Math.sin(open) * (-dv) * sd) * gw, a[1] + (Math.cos(open) * dv - Math.sin(open) * du * sd) * gw], d = sd => { const t = tipOf(sd); return Math.hypot(t[0] - 29, t[1] - 32); }; side = d(1) < d(-1) ? 1 : -1; }   // abre para dentro do parque
        const lu = Math.cos(open) * du - Math.sin(open) * (-dv) * side, lv = Math.cos(open) * dv - Math.sin(open) * du * side;
        const tip = WP(a[0] + lu * gw, a[1] + lv * gw), ty = gA(a[0] + lu * gw, a[1] + lv * gw);
        for (const y of [0.12, h - 0.2]) beam(B, [hinge[0], hy + y, hinge[2]], [tip[0], ty + y, tip[2]], 0.04, postCol);
        beam(B, [tip[0], ty + 0.1, tip[2]], [tip[0], ty + h - 0.2, tip[2]], 0.04, postCol); beam(B, [hinge[0], hy + 0.12, hinge[2]], [tip[0], ty + h - 0.2, tip[2]], 0.025, postCol);
        for (let y = 0.35; y < h - 0.25; y += 0.3) beam(B, [hinge[0], hy + y, hinge[2]], [tip[0], ty + y, tip[2]], 0.012, WIRE);
        mx.beginPath(); mx.lineWidth = 0.3; mx.strokeStyle = '#000'; mx.moveTo(hinge[0], hinge[2]); mx.lineTo(tip[0], tip[2]); mx.stroke();
      }
    });
  }
  const FU0 = 6.9, FU1 = 51, FV0 = 6.9, FV1 = FE;
  window.__pqF = { WP, FU0, FU1, FV0, FV1, gA }; window.__walkW = walkW;
  // cerca de fora na beira da calçada (o lado da igreja não tem rua): cantos medidos até onde a calçada começa
  const [cSW, cSE, cNE, cNW] = PARK_FILL.poly;
  {   // gramado cobrindo todo o chão de dentro da cerca (no nível da calçada)
    const n = 14, BL = (a, b) => { const p0 = [cSW[0] + (cSE[0] - cSW[0]) * a, cSW[1] + (cSE[1] - cSW[1]) * a], p1 = [cNW[0] + (cNE[0] - cNW[0]) * a, cNW[1] + (cNE[1] - cNW[1]) * a]; const u = p0[0] + (p1[0] - p0[0]) * b, v = p0[1] + (p1[1] - p0[1]) * b, p = WP(u, v); return [p[0], PARK_FILL.Y + 0.035, p[2]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) B.quad(BL(i / n, j / n), BL((i + 1) / n, j / n), BL((i + 1) / n, (j + 1) / n), BL(i / n, (j + 1) / n), UP, (i + j) % 2 ? hex('#6a9c45') : hex('#64963f'), F_TEX);
  }
  const uW = v => cSW[0] + (cNW[0] - cSW[0]) * (v - cSW[1]) / (cNW[1] - cSW[1]), vS_ = u => cSW[1] + (cSE[1] - cSW[1]) * (u - cSW[0]) / (cSE[0] - cSW[0]);
  const LS = Math.hypot(cSE[0] - cSW[0], cSE[1] - cSW[1]), LW = Math.hypot(cNW[0] - cSW[0], cNW[1] - cSW[1]);
  fence(cSW[0], cSW[1], cSE[0], cSE[1], 2.4, POST, [[45.3 - cSW[0], 49.7 - cSW[0]]], [{ leaf: false, noTop: true, path: false }]);   // Anália Franco: entrada principal (arco PARQUE COLINA)
  fence(cSW[0], cSW[1], cNW[0], cNW[1], 2.4, POST, [[LW - 4.4 - 1.83, LW - 1.0 - 1.83]], [{ inside: true, ext: 3.4, openAng: 1.45 }]);   // Rua Quatro-A: entrada do campo pela esquina (portão abre para dentro)
  fence(cNW[0], cNW[1], cNE[0], cNE[1], 2.4, POST);                          // Agenor Lopes Siqueira side
  fence(cSE[0], cSE[1], cNE[0], cNE[1], 2.4, POST);                          // church side
  fence(uW(26.6), 26.6, FU1, 26.6, 3.0, RED, [[32.2 + FU0 - uW(26.6), 35.8 + FU0 - uW(26.6)]], [{ side: 1, ext: 3.2 }]);   // divisa campo | parquinho: passagem larga com portão aberto
  fence(30.7, vS_(30.7), 30.7, 26.6, 2.2, RED, [[7.4 + FV0 - vS_(30.7), 10.4 + FV0 - vS_(30.7)]], [{ side: 1, ext: 2.4 }]);   // vôlei | parquinho
  // ---- entrance arch "PARQUE COLINA" ----
  {
    const uc = 47.5, vS = vS_(47.5);
    for (const du of [-2.1, 2.1]) { // lattice towers
      const Tw = at(uc + du, vS, 0, 0);
      for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]]) box(B, Tw, a - 0.04, a + 0.04, 0, 4.2, b - 0.04, b + 0.04, POST, POST);
      for (let y = 0.4; y < 4.2; y += 0.6) { box(B, Tw, -0.25, 0.25, y, y + 0.05, -0.27, -0.23, POST, POST); box(B, Tw, -0.25, 0.25, y, y + 0.05, 0.23, 0.27, POST, POST); box(B, Tw, -0.27, -0.23, y, y + 0.05, -0.25, 0.25, POST, POST); box(B, Tw, 0.23, 0.27, y, y + 0.05, -0.25, 0.25, POST, POST); }
      box(B, Tw, -0.1, 0.1, 4.2, 4.6, -0.1, 0.1, hex('#e9eef2'), hex('#e9eef2'), F_UNLIT);
    }
    const Ts = at(uc, vS, 0, 0), sy = 3.0, sh = 1.2;
    box(B, Ts, -1.95, 1.95, sy, sy + sh, -0.08, 0.08, hex('#f4f6f8'), hex('#f4f6f8'));
    box(B, Ts, -1.95, 1.95, sy, sy + 0.16, -0.09, 0.09, hex('#2f63a8'), hex('#2f63a8'));
    box(B, Ts, 1.3, 1.95, sy + 0.16, sy + sh, -0.09, 0.09, hex('#1f4d8f'), hex('#1f4d8f'));
    box(B, Ts, 1.45, 1.8, sy + 0.5, sy + 0.85, -0.1, 0.1, hex('#e9eef2'), hex('#e9eef2')); // little emblem
    // 5x7 pixel font for the sign
    const F57 = {
      P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
      R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
      U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
      C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
      L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
      N: ['10001', '11001', '10101', '10101', '10011', '10001', '10001'],
    };
    const text57 = (T, s, uc, yTop, vf, px, col) => {
      const w = s.length * 6 * px - px; let u = uc - w / 2;
      for (const ch of s) { F57[ch].forEach((row, ri) => { for (let k = 0; k < 5; k++) if (row[k] === '1') { const a = u + k * px, y = yTop - ri * px; B.quad(P(T, a, y - px, vf), P(T, a + px, y - px, vf), P(T, a + px, y, vf), P(T, a, y, vf), N(T, 0, 0, 1), col, F_PLAIN); } }); u += 6 * px; }
    };
    // both faces; the text block is centred on the white part (left of the blue logo panel)
    const faceOut = { o: Ts.o, ax: [-Ts.ax[0], 0, -Ts.ax[2]], ay: [0, 1, 0], az: [-Ts.az[0], 0, -Ts.az[2]] };
    for (const [F, c] of [[faceOut, 0.325], [Ts, -0.325]]) {
      text57(F, 'PARQUE', c, sy + sh - 0.07, 0.1, 0.042, hex('#2f63a8'));
      text57(F, 'COLINA', c, sy + 0.78, 0.1, 0.078, hex('#1f4d8f'));
    }
  }
  // ---- playground ----
  {
    // covered shelter with blue roof
    const K = at(46.5, 17.2, 0, 0);
    for (const [a, b] of [[-1.6, -1.5], [1.6, -1.5], [1.6, 1.5], [-1.6, 1.5]]) box(B, K, a - 0.06, a + 0.06, 0, 2.5, b - 0.06, b + 0.06, POST, POST);
    box(B, K, -1.9, 1.9, 2.5, 2.62, -1.8, 1.8, hex('#4c78b8'), hex('#3b64a0'));
    // mesa de cimento quadrada com tabuleiro de xadrez/dama + 4 bancos de cimento
    const CON = hex('#bdb8ad'), CON2 = hex('#a9a498');
    box(B, K, -0.18, 0.18, 0, 0.7, -0.18, 0.18, CON2, CON2);                       // pé central
    box(B, K, -0.55, 0.55, 0.7, 0.8, -0.55, 0.55, CON, CON2);                       // tampo
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const u0 = -0.4 + i * 0.1, v0 = -0.4 + j * 0.1, c = (i + j) % 2 ? hex('#1f1f22') : hex('#efece4');
      B.quad(P(K, u0, 0.805, v0), P(K, u0 + 0.1, 0.805, v0), P(K, u0 + 0.1, 0.805, v0 + 0.1), P(K, u0, 0.805, v0 + 0.1), UP, c, F_PLAIN);
    }
    box(B, K, -0.44, 0.44, 0.8, 0.803, -0.44, 0.44, hex('#6b6458'), hex('#6b6458'));    // borda do tabuleiro
    for (const [su, sv] of [[1.0, 0], [-1.0, 0], [0, 1.0], [0, -1.0]]) {         // bancos
      box(B, K, su - 0.12, su + 0.12, 0, 0.38, sv - 0.12, sv + 0.12, CON2, CON2);
      box(B, K, su - 0.22, su + 0.22, 0.38, 0.46, sv - 0.22, sv + 0.22, CON, CON2);
    }
    maskRect(K, -1.25, 1.25, -1.25, 1.25);
    { const gy = K.o[1], seat = (su, sv, role) => { const q = P(K, su, 0, sv), st = P(K, su * 2.05, 0, sv * 2.05); return { x: q[0], z: q[2], a: Math.atan2(-(sv ? sv * K.az[2] : su * K.ax[2]), -(sv ? sv * K.az[0] : su * K.ax[0])), sx: st[0], sz: st[2], y: gy + 0.46, dama: role }; };
      DAMA_MESA = { K, y: gy + 0.805, seats: [seat(-1, 0, 1), seat(1, 0, 2), seat(0, -1, 'w'), seat(0, 1, 'w')] }; }   // jogador 1 (brancas) em u=-1, jogador 2 em u=+1; os outros dois bancos são de quem assiste
    { const p = P(K, 0, 0, 0); PROPS.push({ k: 'mesa', x: p[0], z: p[2], a: angOf(K) }); for (const [su, sv] of [[1.0, 0], [-1.0, 0], [0, 1.0], [0, -1.0]]) { const q = P(K, su, 0, sv); PROPS.push({ k: 'banco', x: q[0], z: q[2], a: angOf(K) }); } }
    // swings (balanço)
    const S = at(35.5, 13.5, 0, 0), sc = hex('#d9493a');
    pgSwing(B, yawChild(S, 0, 0, 0, Math.PI / 2), 2.2, 2.6, [-1.0, 1.0], POST, POST, hex('#1e1f22'));
    // slide (escorregador): red ladder, platform, blue chute
    const Sl = at(33.4, 22.2, -Math.PI / 2, 0), blue = hex('#2f7fd6');
    pgSlide(B, yawChild(Sl, -1.0, 0, 0, 0), 1.6, 1.9, [RED, hex('#e2b13c'), blue, hex('#2468b8')]);
    // exercise bars (barras): three heights
    const Bx = at(28.6, 19.0, Math.PI / 2, 0), steel = hex('#9aa0a6');
    [[0, 1.4], [1.3, 1.9], [2.6, 2.4]].forEach(([du, h]) => { box(B, Bx, du - 0.06, du + 0.06, 0, h, -0.9, -0.78, POST, POST); box(B, Bx, du - 0.06, du + 0.06, 0, h, 0.78, 0.9, POST, POST); beam(B, P(Bx, du, h - 0.05, -0.85), P(Bx, du, h - 0.05, 0.85), 0.05, steel); });
    // parallel bars
    const Pb = at(28.6, 23.6, Math.PI / 2, 0);
    for (const vv of [-0.3, 0.3]) { for (const uu of [-0.9, 0.9]) box(B, Pb, uu - 0.05, uu + 0.05, 0, 1.15, vv - 0.05, vv + 0.05, POST, POST); beam(B, P(Pb, -1.1, 1.15, vv), P(Pb, 1.1, 1.15, vv), 0.06, steel); }
    // seesaw
    const Gg = at(36, 18.3, 0, 0);
    pgSeesaw(B, Gg, 3.2, 0.17, [POST, hex('#e2b13c'), hex('#c99a2c'), hex('#9aa0a6')]);
    // red benches
    for (const [u, v, a] of [[33, 8.2, 0], [49.3, 15, Math.PI / 2], [10.2, 17, Math.PI / 2], [27.3, 17, Math.PI / 2], [38, 25.2, 0]]) {
      const Bn = at(u, v, a, 0); box(B, Bn, -0.9, 0.9, 0.42, 0.5, -0.22, 0.22, RED, RED); box(B, Bn, -0.8, -0.7, 0, 0.42, -0.15, 0.15, hex('#6b6b6b'), hex('#6b6b6b')); box(B, Bn, 0.7, 0.8, 0, 0.42, -0.15, 0.15, hex('#6b6b6b'), hex('#6b6b6b'));
    }
  }
  // floodlight poles + electrical cabinet
  for (const [u, v] of [[8, 27.4], [50, 27.4], [8, FE - 0.8], [50, FE - 0.8], [29, 27.4], [29, FE - 0.8], [19, 7.6]]) {
    const Lp = at(u, v, 0, 0);
    box(B, Lp, -0.11, 0.11, -0.3, 8.5, -0.11, 0.11, POST, POST);
    box(B, Lp, -0.6, 0.6, 8.3, 8.42, -0.06, 0.06, steel_(), steel_());
    for (const du of [-0.45, 0.45]) box(B, Lp, du - 0.22, du + 0.22, 8.42, 8.75, -0.2, 0.2, hex('#5d636b'), hex('#fff7d6'), F_UNLIT);
    maskCircle(...(() => { const p = WP(u, v); return [p[0], p[2], 0.2]; })());
  }
  function steel_() { return hex('#9aa0a6'); }
  { const Cb = at(45, 26.6 - 0.45, 0, 0); box(B, Cb, -0.45, 0.45, 0, 1.5, -0.3, 0.3, hex('#c5ccd3'), hex('#aeb6bf')); box(B, Cb, -0.3, 0.3, 0.9, 1.2, 0.3, 0.31, hex('#56606b'), hex('#56606b')); }
  // big trees (sombra no parquinho e na areia)
  for (const [u, v, k, s] of [[32.5, 24.6, 2, 1.55], [8.4, 8.3, 2, 1.6], [29.5, 8.0, 0, 1.45], [9.0, 25.0, 0, 1.3], [24.5, 7.8, 1, 1.2]]) {
    const p = WP(u, v); tree(chunkB(p[0], p[2]), p[0], p[2], k, s, true);
  }
  // Caudinho in the shade of the big tree by the divider fence (tree at u 32.5, v 24.6), on the pitch side
  {
    const tu = 32.5, tv = 24.6;
    const sl = Math.hypot(SUN[0], SUN[2]), sx = -SUN[0] / sl, sz = -SUN[2] / sl;
    const du = sx * T0.ax[0] + sz * T0.ax[2], dv = sx * T0.az[0] + sz * T0.az[2];
    // walk along the shadow until we're on the pitch, clear of the fence and the floodlight pole
    let cu = tu, cv = tv;
    for (let k = 0; k < 40; k++) { cu += du * 0.25; cv += dv * 0.25; if (cv > 28.6) break; }
    cu += 2.0; cv += 0.6; // centre of the canopy's shadow
    if (Math.hypot(cu - 29, cv - 27.4) < 1.2) cu += 1.2;
    const cp = WP(cu, cv), yC = groundAt(cp[0], cp[2]) + 0.02;
    const cen = WP(29, VC);
    NPCS.push({ name: 'Caudinho', style: 'caudinho', x: cp[0], z: cp[2], y: yC, base: Math.atan2(cen[2] - cp[2], cen[0] - cp[0]), look: 0, t: 0, says: ['Sabe onde está o Kiko? Quero quebrar ele na porrada!'],
      home: { x: cp[0], z: cp[2], base: Math.atan2(cen[2] - cp[2], cen[0] - cp[0]) }, field: { T: T0, u0: 8.5, u1: 49.5, v0: 27.4, v1: FE - 0.6 } });
    maskCircle(cp[0], cp[2], 0.35);
    POIS.push({ n: 'Caudinho', x: cp[0], z: cp[2], y: 2.4, npc: true });
    window.__caud = [cu, cv];
  }
  // ---- quadro de luz (medidor) ao lado do poste do meio, lado da Rua Agenor Lopes Siqueira ----
  {
    const Q = at(30.35, FE - 0.5, 0, 0), wall = hex('#d6e2ea'), wall2 = hex('#c4d2dc'), blue = hex('#2f5fb0'), slab = hex('#a39f95');
    box(B, Q, -0.65, 0.65, -0.2, 1.55, -0.3, 0.3, wall, wall2);
    box(B, Q, -0.75, 0.75, 1.55, 1.66, -0.4, 0.42, slab, hex('#8f8b82'));
    const fv = 0.305, fq = (u0, u1, y0, y1, col, e) => B.quad(P(Q, u0, y0, fv + (e || 0)), P(Q, u1, y0, fv + (e || 0)), P(Q, u1, y1, fv + (e || 0)), P(Q, u0, y1, fv + (e || 0)), N(Q, 0, 0, 1), col, F_PLAIN);
    // left: blue meter door with a round window
    fq(-0.52, -0.12, 0.92, 1.42, blue); fq(-0.47, -0.17, 0.97, 1.37, hex('#3a6fc4'), 0.005);
    for (let k = 0; k < 10; k++) { const a0 = k / 10 * Math.PI * 2, a1 = (k + 1) / 10 * Math.PI * 2, cx = -0.32, cy = 1.25, r = 0.06; B.tri(P(Q, cx, cy, fv + 0.01), P(Q, cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, fv + 0.01), P(Q, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, fv + 0.01), N(Q, 0, 0, 1), hex('#e8e4d6'), F_PLAIN); }
    // right: blue frame with rusty panel and grid
    fq(0.0, 0.52, 0.95, 1.42, blue); fq(0.05, 0.47, 1.0, 1.37, hex('#8a5a3a'), 0.005);
    for (const u of [0.15, 0.26, 0.37]) fq(u - 0.012, u + 0.012, 1.0, 1.37, blue, 0.01);
    for (const y of [1.12, 1.25]) fq(0.05, 0.47, y - 0.012, y + 0.012, blue, 0.01);
    // weathered stains
    fq(-0.55, 0.2, 0.42, 0.62, hex('#a9b8b0'), 0.004); fq(-0.2, 0.45, 0.25, 0.38, hex('#b7c3bc'), 0.004);
    // conduit from the floodlight pole into the box
    const pole = WP(29, FE - 0.8), py = gA(29, FE - 0.8);
    beam(B, [pole[0], py + 2.6, pole[2]], [pole[0], py + 1.45, pole[2]], 0.06, hex('#2a2a2a'));
    beam(B, [pole[0], py + 1.45, pole[2]], P(Q, -0.66, 1.3, 0), 0.06, hex('#2a2a2a'));
    maskRect(Q, -0.75, 0.75, -0.4, 0.42); { const p = P(Q, 0, 0, 0); PROPS.push({ k: 'quadro', x: p[0], z: p[2], a: angOf(Q) }); }
  }
  // ---- banheiro do parquinho (canto igreja / cerca do campo) ----
  {
    const U0 = 48.0, U1 = 50.7, V0 = 20.4, V1 = 25.6, VM = 23.0, US = 46.3; // body, divider, screen-wall line
    const hs = [[US - 0.3, V0], [U1, V0], [U1, V1], [US - 0.3, V1]].map(([u, v]) => gA(u, v));
    const base = Math.max(...hs) + 0.12, low = Math.min(...hs) - 0.4;
    const Tb = { o: [WP(0, 0)[0], base, WP(0, 0)[2]], ax: T0.ax, ay: T0.ay, az: T0.az };
    const BLUE = hex('#3f72b8'), BLUE2 = hex('#355f9c'), WHT = hex('#e9ebe6'), WHT2 = hex('#d9dcd6'), FIB = hex('#c9c8c0'), FIB2 = hex('#b5b4ac'), FLOOR = hex('#b9b5ab');
    // floor slab (vestibules included)
    box(B, Tb, US - 0.35, U1 + 0.1, low - base, 0, V0 - 0.1, V1 + 0.1, FLOOR, hex('#a29d92'));
    // main body: blue lower half, white upper half
    box(B, Tb, U0, U1, 0, 1.3, V0, V1, BLUE, BLUE);
    box(B, Tb, U0, U1, 1.3, 2.75, V0, V1, WHT, WHT);
    box(B, Tb, U0 - 0.02, U1 + 0.02, 1.27, 1.33, V0 - 0.02, V1 + 0.02, BLUE2, BLUE2);
    // corrugated fibre-cement roof sloping to the back, with overhang
    const ry0 = 3.15, ry1 = 2.7, ou0 = US - 0.5, ou1 = U1 + 0.45;
    for (let k = 0, n = 18; k < n; k++) {
      const v0 = V0 - 0.4 + (V1 - V0 + 0.8) * k / n, v1 = V0 - 0.4 + (V1 - V0 + 0.8) * (k + 1) / n, lift = k % 2 ? 0.05 : 0;
      const a = P(Tb, ou0, ry0 + lift, v0), b = P(Tb, ou1, ry1 + lift, v0), c = P(Tb, ou1, ry1 + lift, v1), d = P(Tb, ou0, ry0 + lift, v1);
      B.quad(a, b, c, d, faceN(a, b, c, true), k % 2 ? FIB : FIB2, F_TEX);
    }
    // gable fill between walls and roof
    for (const [vv, sg] of [[V0, -1], [V1, 1]]) {
      const a = P(Tb, U0, 2.75, vv), b = P(Tb, U1, 2.75, vv), c = P(Tb, U1, ry1, vv), d = P(Tb, U0, ry0 - (ry0 - ry1) * (U0 - ou0) / (ou1 - ou0), vv);
      B.quad(a, b, c, d, N(T0, 0, 0, sg), WHT, F_PLAIN);
    }
    { const yF = ry0 - (ry0 - ry1) * (U0 - ou0) / (ou1 - ou0); B.quad(P(Tb, U0 - 0.01, 2.75, V0), P(Tb, U0 - 0.01, 2.75, V1), P(Tb, U0 - 0.01, yF, V1), P(Tb, U0 - 0.01, yF, V0), N(T0, -1, 0, 0), WHT, F_PLAIN); }
    // roof posts at the front of the vestibules
    for (const vv of [V0 - 0.25, V1 + 0.25]) box(B, Tb, US - 0.3, US - 0.15, 0, ry0, vv - 0.08, vv + 0.08, POST, POST);
    // small high windows (back and sides)
    for (const vv of [V0 + 1.1, VM, V1 - 1.1]) B.quad(P(Tb, U1 + 0.02, 1.9, vv - 0.35), P(Tb, U1 + 0.02, 1.9, vv + 0.35), P(Tb, U1 + 0.02, 2.4, vv + 0.35), P(Tb, U1 + 0.02, 2.4, vv - 0.35), N(T0, 1, 0, 0), hex('#3a4656'), F_PLAIN);
    for (const [vv, sg] of [[V0 - 0.02, -1], [V1 + 0.02, 1]]) B.quad(P(Tb, U0 + 0.8, 1.9, vv), P(Tb, U0 + 1.9, 1.9, vv), P(Tb, U0 + 1.9, 2.4, vv), P(Tb, U0 + 0.8, 2.4, vv), N(T0, 0, 0, sg), hex('#3a4656'), F_PLAIN);
    // façade: doors (left = feminino, right = masculino for someone facing the building)
    const fq = (v0, v1, y0, y1, col, e) => B.quad(P(Tb, U0 - (e || 0.03), y0, v0), P(Tb, U0 - (e || 0.03), y0, v1), P(Tb, U0 - (e || 0.03), y1, v1), P(Tb, U0 - (e || 0.03), y1, v0), N(T0, -1, 0, 0), col, F_PLAIN);
    const DF = [21.25, 22.25], DM = [23.75, 24.75];
    for (const [d0, d1] of [DF, DM]) { fq(d0 - 0.08, d1 + 0.08, 0, 2.18, WHT2); fq(d0, d1, 0.02, 2.1, hex('#5a6f8f'), 0.04); fq(d1 - 0.22, d1 - 0.12, 1.0, 1.08, hex('#d8d8d8'), 0.05); }
    // door signs
    const Fr = (v) => ({ o: P(Tb, U0 - 0.06, 0, v), ax: T0.az, ay: [0, 1, 0], az: [-T0.ax[0], 0, -T0.ax[2]] });
    const plaque = (vc, col) => fq(vc - 0.3, vc + 0.3, 2.22, 2.62, col, 0.05);
    plaque((DF[0] + DF[1]) / 2, hex('#e06aa8')); plaque((DM[0] + DM[1]) / 2, hex('#3a86e0'));
    pixelText(B, Fr((DF[0] + DF[1]) / 2), 'F', -0.08, 2.54, 0.0, 0.055, hex('#ffffff'));
    pixelText(B, Fr((DM[0] + DM[1]) / 2), 'M', -0.08, 2.54, 0.0, 0.055, hex('#ffffff'));
    // privacy walls in front of the doors: centre divider + screen wall, entrances from the outer sides
    const wallSeg = (u0, u1, v0, v1) => { box(B, Tb, u0, u1, 0, 0.9, v0, v1, BLUE, BLUE); box(B, Tb, u0, u1, 0.9, 2.2, v0, v1, WHT, WHT); box(B, Tb, u0 - 0.02, u1 + 0.02, 2.2, 2.28, v0 - 0.02, v1 + 0.02, WHT2, WHT2); maskRect(Tb, u0 - 0.05, u1 + 0.05, v0 - 0.05, v1 + 0.05); };
    wallSeg(US, U0, VM - 0.08, VM + 0.08);              // divider between the two vestibules
    wallSeg(US - 0.16, US, 21.5, 24.5);                 // screen wall (openings at both ends)
    maskRect(Tb, U0, U1 + 0.05, V0, V1);
    // poop pile with flies in the men's vestibule
    { const pu = 47.25, pv = 24.15, Tp = { o: P(Tb, pu, 0, pv), ax: T0.ax, ay: [0, 1, 0], az: T0.az }, br = hex('#5b3a1a'), br2 = hex('#6e4722');
      box(B, Tp, -0.32, 0.32, 0, 0.13, -0.3, 0.3, br, br); box(B, Tp, -0.24, 0.22, 0.13, 0.25, -0.22, 0.2, br2, br2); box(B, Tp, -0.15, 0.13, 0.25, 0.35, -0.13, 0.12, br, br); box(B, Tp, -0.06, 0.04, 0.35, 0.43, -0.05, 0.06, br2, br2);
      box(B, Tp, 0.28, 0.42, 0, 0.08, 0.2, 0.34, br, br);
      const pp = P(Tb, pu, 0, pv); FLY_SPOTS.push({ x: pp[0], y: base + 0.35, z: pp[2] });
      maskCircle(pp[0], pp[2], 0.3); PROPS.push({ k: 'coco', x: pp[0], z: pp[2], a: angOf(Tp) });
      NPCS.push({ name: '', style: 'note', x: pp[0], z: pp[2], y: base, base: 0, look: 0, t: 0, r: 2.6, says: ['Você não acreditaria que essa obra saiu de uma criança que pesava 20 quilos.'] }); }
    lab('Banheiro', (U0 + U1) / 2, (V0 + V1) / 2, 4);
  }
  // ---- igreja (Paróquia Santa Teresinha do Menino Jesus), como nas fotos da rua ----
  // lote: u 52..79,5 (u maior = rua lateral), v 5,6..58,2 (v maior = rua da frente, ao lado do campo; v menor = Av. Antenor O'Reilly).
  // Muro baixo bege com grade preta em cima, curvo nas duas esquinas; gramado com caminhos de bloquete; cruz preta grande na esquina da frente;
  // bloco de dois andares na frente (faixa de vidro em cima, entrada com colunas), torre redonda (caixa d'água) ao lado,
  // nave comprida com a parede da rua lateral em curva, beiral de metal curvo, óculo redondo e janelões; casinha de telha perto da avenida.
  {
    // muro reto, encostado na calçada: mede onde a calçada começa em cada lado com rua (frente, rua lateral, avenida)
    const walkUV = (u, v) => { const p = WP(u, v), r = roadSurf(p[0], p[2]); return !!(r && r.e <= 0 && !r.foot); };
    const edgeAt = (pts, du, dv, def) => { let best = null; for (const [u, v] of pts) for (let t = 0; t < 10; t += 0.05) if (walkUV(u + du * t, v + dv * t)) { const e = du ? u + du * t : v + dv * t; best = best === null ? e : (du + dv > 0 ? Math.min(best, e) : Math.max(best, e)); break; }
      return best === null || Math.abs(best - def) > 3 ? def : best - (du + dv) * 0.13; };
    const LU0 = 52, RC = 5, LV1 = edgeAt([[56, 52], [66, 52], [75, 52]], 0, 1, 58.2), LU1 = edgeAt([[73, 12], [73, 32], [73, 50]], 1, 0, 79.5), LV0 = edgeAt([[56, 11], [66, 11], [75, 11]], 0, -1, 5.6);
    // altura do muro: uma superfície lisa entre os 4 cantos do lote (o topo fica reto, sem ondular com o terreno)
    const yC = [[LU0, LV0], [LU1, LV0], [LU1, LV1], [LU0, LV1]].map(([u, v]) => gA(u, v)), ySm = (u, v) => { const a = (u - LU0) / (LU1 - LU0), b = (v - LV0) / (LV1 - LV0); return (yC[0] * (1 - a) + yC[1] * a) * (1 - b) + (yC[3] * (1 - a) + yC[2] * a) * b; };
    const atS = (u, v, ang) => at(u, v, ang, ySm(u, v) - gA(u, v));
    const corner = [[56, 14], [78, 14], [78, 56], [56, 56]].map(([u, v]) => gA(u, v));
    const base = Math.max(...corner) + 0.12, low = Math.min(...corner) - 0.6;
    const Tc = { o: [WP(0, 0)[0], base, WP(0, 0)[2]], ax: T0.ax, ay: T0.ay, az: T0.az };
    const R = (u, y, v) => P(Tc, u, y, v);
    const BEI = hex('#dccbaa'), BEI2 = hex('#cdbb98'), TRIM = hex('#eadfc8'), GLASS = hex('#2f6b63'), GLASS2 = hex('#3d8277'), FRAME = hex('#2b3133'), MET = hex('#9aa3a8'), MET2 = hex('#7f888d'), BLK = hex('#1c1d1f'), GRASS = hex('#5fa043'), GRASS2 = hex('#6aab4b'), PAV = hex('#9d9a94'), PAV2 = hex('#8e8b85');
    // chão: gramado e caminhos de bloquete
    drape(LU0, LU1, LV0, LV1, 0.05, (u, v) => hsh(Math.floor(u / 3), Math.floor(v / 3)) < 0.5 ? GRASS : GRASS2, F_TEX);
    drape(62.5, 67.5, 55, LV1, 0.07, PAV, F_TEX, 1.2);            // da porta da frente até o portão
    drape(LU0 + 0.5, 61, 45.5, 48, 0.07, PAV2, F_TEX, 1.2);       // calçadinha em volta da torre
    drape(72, LU1, 16, 22, 0.07, PAV, F_TEX, 1.2);                // entrada de carro pelo portão da rua lateral
    drape(62, 72, 9, 16, 0.07, PAV2, F_TEX, 1.2);                 // pátio da casinha
    for (const [u0, u1, v0, v1] of [[62.5, 67.5, 55, LV1], [LU0, 61, 45.5, 48], [72, LU1, 16, 22], [62, 72, 9, 16]]) NOGRASS.push({ t: 'r', T: T0, u0: u0 - 0.2, u1: u1 + 0.2, v0: v0 - 0.2, v1: v1 + 0.2 });
    // ---- muro + grade (segue o chão), com os pilares dos portões ----
    const path = [];   // contorno do muro: frente -> esquina curva -> lateral -> esquina curva -> avenida
    path.push([LU0, LV1]); for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 - k / 8 * Math.PI / 2; path.push([LU1 - RC + Math.cos(a) * RC, LV1 - RC + Math.sin(a) * RC]); }
    for (let k = 0; k <= 8; k++) { const a = -k / 8 * Math.PI / 2; path.push([LU1 - RC + Math.cos(a) * RC, LV0 + RC + Math.sin(a) * RC]); } path.push([LU0, LV0]);
    const gates = [{ c: [65, LV1], w: 4.2 }, { c: [LU1, 19], w: 4.4 }];   // portão da frente (com o ST) e o da entrada de carro
    const inGate = (u, v) => gates.find(g => Math.hypot(u - g.c[0], v - g.c[1]) < g.w / 2);
    const BARS = [];
    for (let i = 0; i < path.length - 1; i++) {
      const [a0, b0] = path[i], [a1, b1] = path[i + 1], len = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(len / 0.6));
      for (let k = 0; k < n; k++) {
        const s0 = k / n, s1 = (k + 1) / n, ua = a0 + (a1 - a0) * s0, va = b0 + (b1 - b0) * s0, ub = a0 + (a1 - a0) * s1, vb = b0 + (b1 - b0) * s1, um = (ua + ub) / 2, vm = (va + vb) / 2;
        if (inGate(um, vm)) continue;
        const Ts = atS(um, vm, Math.atan2(vb - va, ub - ua)), l = len / n / 2 + 0.01;
        box(B, Ts, -l, l, -0.9, 1.15, -0.11, 0.11, BEI, BEI2); box(B, Ts, -l - 0.005, l + 0.005, 1.15, 1.2, -0.13, 0.13, TRIM, TRIM);   // muro e capa
        BARS.push([Ts, l]); maskRect(Ts, -l, l, -0.15, 0.15);
      }
    }
    for (const [Ts, l] of BARS) {   // grade preta: barras finas e dois corrimãos (montantes mais grossos de vez em quando)
      box(B, Ts, -l, l, 2.28, 2.34, -0.025, 0.025, BLK, BLK); box(B, Ts, -l, l, 1.38, 1.43, -0.025, 0.025, BLK, BLK);
      for (let x = -l + 0.075; x < l; x += 0.15) box(B, Ts, x - 0.012, x + 0.012, 1.2, 2.42, -0.012, 0.012, BLK, BLK);
    }
    for (const [Ts, l] of BARS.filter((_, i) => i % 4 === 0)) box(B, Ts, -l - 0.04, -l + 0.04, 1.2, 2.5, -0.04, 0.04, BLK, BLK);
    for (const g of gates) {   // pilares bege e portão preto de barras com arabescos; o da frente tem o medalhão "ST"
      const front = g.c[1] === LV1, ang = front ? 0 : Math.PI / 2, Tg = atS(g.c[0], g.c[1], ang), h = g.w / 2;
      for (const s of [-1, 1]) { box(B, Tg, s * h - 0.25, s * h + 0.25, -0.35, 2.55, -0.25, 0.25, BEI, BEI2); box(B, Tg, s * h - 0.29, s * h + 0.29, 2.55, 2.65, -0.29, 0.29, TRIM, TRIM); maskRect(Tg, s * h - 0.25, s * h + 0.25, -0.25, 0.25); }
      box(B, Tg, -h + 0.25, h - 0.25, 0.05, 0.12, -0.03, 0.03, BLK, BLK); box(B, Tg, -h + 0.25, h - 0.25, 1.95, 2.02, -0.03, 0.03, BLK, BLK); box(B, Tg, -h + 0.25, h - 0.25, 1.0, 1.05, -0.03, 0.03, BLK, BLK);
      for (let x = -h + 0.35; x < h - 0.25; x += 0.13) box(B, Tg, x - 0.012, x + 0.012, 0.05, 2.0, -0.012, 0.012, BLK, BLK);
      for (let k = 0; k < 14; k++) { const a0 = Math.PI * k / 14, a1 = Math.PI * (k + 1) / 14, r = h - 0.3; beam(B, P(Tg, Math.cos(a0) * r, 2.0 + Math.sin(a0) * 0.45, 0), P(Tg, Math.cos(a1) * r, 2.0 + Math.sin(a1) * 0.45, 0), 0.02, BLK); }   // arco de arabesco
      if (front) { for (let k = 0; k < 16; k++) { const a0 = k / 16 * Math.PI * 2, a1 = (k + 1) / 16 * Math.PI * 2; beam(B, P(Tg, Math.cos(a0) * 0.42, 1.25 + Math.sin(a0) * 0.42, 0.03), P(Tg, Math.cos(a1) * 0.42, 1.25 + Math.sin(a1) * 0.42, 0.03), 0.025, BLK); }
        for (const [x0, y0, x1, y1] of [[-0.2, 1.45, 0.05, 1.45], [-0.2, 1.45, -0.2, 1.25], [-0.2, 1.25, 0.05, 1.25], [0.05, 1.25, 0.05, 1.05], [0.05, 1.05, -0.2, 1.05], [0.1, 1.45, 0.3, 1.45], [0.2, 1.45, 0.2, 1.05]]) beam(B, P(Tg, x0, y0, 0.03), P(Tg, x1, y1, 0.03), 0.02, BLK); }   // "ST"
    }
    // ---- cruz preta grande no gramado, perto da esquina da frente ----
    { const Tx = at(73.5, 51.5, 0.6); box(B, Tx, -0.11, 0.11, 0, 5.6, -0.11, 0.11, BLK, BLK); box(B, Tx, -0.11, 0.11, 3.85, 4.07, -0.95, 0.95, BLK, BLK); maskRect(Tx, -0.15, 0.15, -0.15, 0.15); }
    // ---- base (piso) dos prédios ----
    box(B, Tc, 55.4, 79.0, low - base, 0.12, 13.4, 55.8, hex('#b4ab9c'), hex('#a39a8b'));
    const wallQ = (a, b, y0, y1, c, out) => { const p0 = R(a[0], y0, a[1]), p1 = R(b[0], y0, b[1]), p2 = R(b[0], y1, b[1]), p3 = R(a[0], y1, a[1]); B.quad(p0, p1, p2, p3, out || faceN(p0, p1, p2, true), c, F_PLAIN); };
    const sideN = (a, b, cx, cv) => { const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1; let nu = dv / l, nv = -du / l; const mu = (a[0] + b[0]) / 2 - cx, mv = (a[1] + b[1]) / 2 - cv; if (nu * mu + nv * mv < 0) { nu = -nu; nv = -nv; } return [nu, nv]; };
    const panel = (a, b, y0, y1, c, cx, cv, d) => { const [nu, nv] = sideN(a, b, cx, cv), e = d || 0.03; wallQ([a[0] + nu * e, a[1] + nv * e], [b[0] + nu * e, b[1] + nv * e], y0, y1, c, N(T0, nu, 0, nv)); };
    // ---- nave: parede oeste reta, parede da rua lateral em curva (arco), teto de metal levemente inclinado ----
    const NV0 = 14, NV1 = 44, NU0 = 61, NU1 = 73.5, BUL = 4.6, NH = 8.2;
    const arc = []; for (let k = 0; k <= 14; k++) { const t = k / 14, v = NV1 - (NV1 - NV0) * t; arc.push([NU1 + Math.sin(t * Math.PI) * BUL, v]); }
    const poly = [[NU0, NV0], [NU0, NV1], ...arc];   // contorno da nave
    const cu = (NU0 + NU1) / 2, cv = (NV0 + NV1) / 2;
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], [nu, nv] = sideN(a, b, cu, cv); wallQ(a, b, 0.12, NH, i % 2 ? BEI : BEI2, N(T0, nu, 0, nv)); }
    for (let i = 1; i < arc.length - 1; i += 2) { const [nu, nv] = sideN(arc[i - 1], arc[i + 1], cu, cv), p = arc[i]; box(B, at(p[0] + nu * 0.08, p[1] + nv * 0.08, Math.atan2(nv, nu), 0), -0.12, 0.12, 0, NH - 0.1, -0.22, 0.22, BEI2, BEI2); }   // pilastras na curva
    { const ctr = R(cu + 1.5, NH + 0.9, cv); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p0 = R(a[0], NH, a[1]), p1 = R(b[0], NH, b[1]); B.tri(p0, p1, ctr, faceN(p0, p1, ctr, true), i % 3 ? MET : MET2, F_TEX); } }   // teto de metal
    for (let i = 0; i < arc.length - 1; i++) {   // beiral curvo de metal ondulado em volta da curva
      const a = arc[i], b = arc[i + 1], [nu, nv] = sideN(a, b, cu, cv), o = 0.55;
      const p0 = R(a[0] + nu * o, NH - 0.75, a[1] + nv * o), p1 = R(b[0] + nu * o, NH - 0.75, b[1] + nv * o), p2 = R(b[0] + nu * o, NH + 0.35, b[1] + nv * o), p3 = R(a[0] + nu * o, NH + 0.35, a[1] + nv * o);
      B.quad(p0, p1, p2, p3, N(T0, nu, 0, nv), i % 2 ? MET : MET2, F_TEX);
      B.quad(R(a[0], NH - 0.75, a[1]), R(b[0], NH - 0.75, b[1]), p1, p0, [0, -1, 0], hex('#5d6569'), F_PLAIN);
      B.quad(R(a[0], NH + 0.35, a[1]), R(b[0], NH + 0.35, b[1]), p2, p3, [0, 1, 0], MET, F_PLAIN); }
    for (let i = 2; i < arc.length - 3; i++) if (i !== 6) panel(arc[i], arc[i + 1], 0.75, 3.4, i % 2 ? GLASS : GLASS2, cu, cv, 0.04);   // janelões de vidro embaixo da curva
    for (let i = 2; i < arc.length - 3; i++) if (i !== 6) panel(arc[i], arc[i + 1], 0.75, 0.85, FRAME, cu, cv, 0.05);
    { const p = arc[3], q = arc[4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [nu, nv] = sideN(p, q, cu, cv), cy = 6.1;   // óculo redondo (vitral azul) perto da ponta da curva
      for (let k = 0; k < 18; k++) { const a0 = k / 18 * Math.PI * 2, a1 = (k + 1) / 18 * Math.PI * 2, tu = -nv, tv = nu, r = 0.95, e = 0.06;
        const P0 = R(m[0] + nu * e, cy, m[1] + nv * e), P1 = R(m[0] + nu * e + tu * Math.cos(a0) * r, cy + Math.sin(a0) * r, m[1] + nv * e + tv * Math.cos(a0) * r), P2 = R(m[0] + nu * e + tu * Math.cos(a1) * r, cy + Math.sin(a1) * r, m[1] + nv * e + tv * Math.cos(a1) * r);
        B.tri(P0, P1, P2, N(T0, nu, 0, nv), k % 2 ? hex('#3b5f8a') : hex('#4c74a3'), F_PLAIN);
        beam(B, P1, P2, 0.05, FRAME); if (k % 3 === 0) beam(B, P0, P1, 0.02, FRAME); } }
    panel([NU0, NV0 + 3], [NU0, NV1 - 6], 2.3, 3.0, GLASS, cu, cv); panel([NU0 + 1, NV0], [NU1 - 1, NV0], 2.3, 3.0, GLASS, cu, cv);   // faixas de janela baixas (lado do campo e da avenida)
    maskRect(Tc, NU0, NU1 + BUL, NV0, NV1);
    // ---- bloco da frente (dois andares): térreo com faixa de vidro, entrada com colunas, andar de cima com faixa de vidro grande ----
    { const U0 = 57, U1 = 72.5, V0 = 44, V1 = 54, H1 = 3.6, H2 = 7.2, EU0 = 61.8, EU1 = 68.2;
      box(B, Tc, U0, U1, 0.12, H1, V0, V1 - 1.6, BEI, BEI2);                         // térreo (recuado na entrada)
      box(B, Tc, U0, EU0, 0.12, H1, V1 - 1.6, V1, BEI, BEI2); box(B, Tc, EU1, U1, 0.12, H1, V1 - 1.6, V1, BEI, BEI2);
      box(B, Tc, U0 + 1.5, U1, H1, H2, V0 + 1, V1 - 0.8, BEI, BEI2);                // andar de cima
      box(B, Tc, EU0 - 0.4, EU1 + 0.4, H1 - 0.2, H2 + 0.4, V1 - 1.2, V1 + 0.3, BEI, BEI2);   // volume da frente (avança sobre a entrada)
      for (const u of [EU0 + 0.3, EU1 - 0.3]) box(B, Tc, u - 0.22, u + 0.22, 0.12, H1 - 0.2, V1 - 0.1, V1 + 0.3, TRIM, TRIM);   // colunas
      const fz = V1 + 0.31; const FQ = (u0, u1, y0, y1, c, z) => B.quad(R(u0, y0, z || fz), R(u1, y0, z || fz), R(u1, y1, z || fz), R(u0, y1, z || fz), N(T0, 0, 0, 1), c, F_PLAIN);
      FQ(EU0 + 0.1, EU1 - 0.1, H1 + 0.6, H2 - 0.2, GLASS); for (let u = EU0 + 0.1; u <= EU1; u += 1.6) FQ(u - 0.04, u + 0.04, H1 + 0.6, H2 - 0.2, FRAME, fz + 0.01);   // faixa de vidro de cima
      FQ(EU0 + 0.6, EU1 - 0.6, 0.12, 2.6, GLASS, V1 - 1.58); FQ(EU0 + 0.6, EU1 - 0.6, 2.6, 2.75, FRAME, V1 - 1.57); for (const u of [63.6, 65, 66.4]) FQ(u - 0.04, u + 0.04, 0.12, 2.6, FRAME, V1 - 1.57);   // portas de vidro
      FQ(EU0 + 1.2, EU1 - 1.2, H1 - 0.05, H1 + 0.35, hex('#e8e2d2'), V1 + 0.32);   // placa com o nome
      for (const [a, b] of [[U0 + 0.6, EU0 - 0.8], [EU1 + 0.8, U1 - 0.6]]) { FQ(a, b, 1.2, 2.5, GLASS, V1 + 0.01); FQ(a, b, 2.5, 2.6, FRAME, V1 + 0.02); }   // faixa de vidro do térreo
      for (const u of [65.8, 68.4, 71]) { FQ(u - 1, u + 1, 4.3, 6.4, GLASS, V1 - 0.79); }   // janelas de cima (lado direito)
      // telhado de fibrocimento em uma água com beiral (cobertura cinza clara)
      const rf = (u0, u1, v0, v1, y0, y1) => { const a = R(u0, y0, v1), b = R(u1, y0, v1), c = R(u1, y1, v0), d = R(u0, y1, v0); B.quad(a, b, c, d, faceN(a, b, c, true), hex('#c2c4c0'), F_TEX); B.quad(a, b, R(u1, y0 - 0.12, v1), R(u0, y0 - 0.12, v1), N(T0, 0, 0, 1), hex('#a9aba7'), F_PLAIN); };
      rf(U0 + 1.1, U1 + 0.5, V0 + 0.5, V1 - 0.3, H2 + 0.05, H2 + 0.9); rf(EU0 - 0.8, EU1 + 0.8, V1 - 1.6, V1 + 1.0, H2 + 0.45, H2 + 1.1); rf(U0 - 0.4, U0 + 1.6, V0 - 0.4, V1 + 0.5, H1 + 0.05, H1 + 0.35);
      for (const u of [58.5, 60.5, 69.5]) box(B, Tc, u - 0.45, u + 0.45, H2 + 0.6, H2 + 1.25, V0 + 1.3, V0 + 1.9, hex('#ececea'), hex('#d4d4d2'));   // ar-condicionado no telhado
      maskRect(Tc, U0, U1, V0, V1 + 0.3); }
    // ---- torre redonda (caixa d'água) com tampa arredondada, entre o bloco e o campo ----
    { const tu = 56.4, tv = 41.6, r = 2.2, n = 18, h = 8.4;
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, p0 = R(tu + Math.cos(a0) * r, low - base, tv + Math.sin(a0) * r), p1 = R(tu + Math.cos(a1) * r, low - base, tv + Math.sin(a1) * r);
        const q0 = R(tu + Math.cos(a0) * r, h, tv + Math.sin(a0) * r), q1 = R(tu + Math.cos(a1) * r, h, tv + Math.sin(a1) * r), am = (a0 + a1) / 2;
        B.quad(p0, p1, q1, q0, N(T0, Math.cos(am), 0, Math.sin(am)), k % 2 ? BEI : BEI2, F_PLAIN);
        const c0 = R(tu + Math.cos(a0) * r * 0.75, h + 0.45, tv + Math.sin(a0) * r * 0.75), c1 = R(tu + Math.cos(a1) * r * 0.75, h + 0.45, tv + Math.sin(a1) * r * 0.75), top = R(tu, h + 0.7, tv);
        B.quad(q0, q1, c1, c0, faceN(q0, q1, c1, true), hex('#d9d6cf'), F_PLAIN); B.tri(c0, c1, top, faceN(c0, c1, top, true), hex('#e2dfd8'), F_PLAIN); }
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; beam(B, R(tu + Math.cos(a) * (r + 0.05), h - 0.1, tv + Math.sin(a) * (r + 0.05)), R(tu + Math.cos(a + 0.39) * (r + 0.05), h - 0.1, tv + Math.sin(a + 0.39) * (r + 0.05)), 0.04, TRIM); }
      const p = R(tu, 0, tv); maskCircle(p[0], p[2], r); }
    // ---- casinha de telha (secretaria/salão) perto da avenida ----
    { const hu = 69, hv = 9.6, Th = at(hu, hv, 0, 0), y0 = gA(hu, hv);
      box(B, Th, -5, 5, -0.4, 2.9, -3, 3, BEI, BEI2); hipRoof(B, Th, 10, 6, 2.9, 1.3, 0.55, hex('#b4553b'));
      for (const [a, b, c] of [[-3.6, -2.4, hex('#7a3f2b')], [-0.8, 0.8, GLASS], [2.4, 3.6, hex('#7a3f2b')]]) box(B, Th, a, b, 0, c === GLASS ? 2.2 : 2.3, 3.0, 3.04, c, c);
      box(B, Th, -5.1, 5.1, 2.6, 2.9, 3.0, 3.6, BEI2, BEI2); for (const u of [-4.8, 4.8]) box(B, Th, u - 0.12, u + 0.12, 0, 2.6, 3.4, 3.6, TRIM, TRIM);   // varandinha
      maskRect(Th, -5, 5, -3, 3); }
  }
  lab('Parque Colina', 47.5, 6.9, 6); lab('Igreja', 66, 24.5, 14); lab('Campo', 29, (28.5 + lm.W - 8.6) / 2, 3); lab('Vôlei de areia', 18.75, 17, 3.5);
}

