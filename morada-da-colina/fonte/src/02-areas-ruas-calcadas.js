// ---------------- areas ----------------
const POIS = [];
for (const a of W.areas) {
  const [cx, cz] = centroid(a.pts);
  const B = chunkB(cx, cz);
  if (a.t === 'water') {
    flatPoly(B, a.pts, LAKE_LEVEL, C.water, F_WATER);
    POIS.push({ n: 'Lago', x: cx, z: cz, y: 4 });
  } else if (a.t === 'park') POIS.push({ n: a.n, x: cx, z: cz, y: 6 });
  else if (a.t === 'uni') {}   // o rótulo da AEDB fica no pórtico (landmark mais abaixo)
  else if (a.t === 'grass') {
    for (const [i0, i1, i2] of triangulate(a.pts)) { const q = [a.pts[i0], a.pts[i1], a.pts[i2]].map(p => [p[0], roadY(p[0], p[1]) + 0.26, p[1]]); B.tri(q[0], q[1], q[2], UP, C.park, F_TEX); }
    for (let i = 0; i < a.pts.length; i++) { const p0 = a.pts[i], p1 = a.pts[(i + 1) % a.pts.length]; const y0 = roadY(p0[0], p0[1]) + 0.26, y1 = roadY(p1[0], p1[1]) + 0.26; B.quad([p0[0], y0, p0[1]], [p1[0], y1, p1[1]], [p1[0], y1 - 0.4, p1[1]], [p0[0], y0 - 0.4, p0[1]], faceN([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p0[0], 1, p0[1]]), C.curb, F_PLAIN); }
  }
  else if (a.t === 'pitch') {
    const y = PITCH_H + 0.06;
    const p = a.pts; const L = (q0, q1, w) => {
      const dx = q1[0] - q0[0], dz = q1[1] - q0[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w;
      B.quad([q0[0] - nx, y, q0[1] - nz], [q1[0] - nx, y, q1[1] - nz], [q1[0] + nx, y, q1[1] + nz], [q0[0] + nx, y, q0[1] + nz], UP, C.line, F_PLAIN);
    };
    const ins = p.map(q => [q[0] + (cx - q[0]) * 0.06, q[1] + (cz - q[1]) * 0.06]);
    for (let i = 0; i < 4; i++) L(ins[i], ins[(i + 1) % 4], 0.15);
    const d01 = Math.hypot(ins[1][0] - ins[0][0], ins[1][1] - ins[0][1]), d12 = Math.hypot(ins[2][0] - ins[1][0], ins[2][1] - ins[1][1]);
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (d01 > d12) L(m(ins[0], ins[1]), m(ins[2], ins[3]), 0.15); else L(m(ins[1], ins[2]), m(ins[3], ins[0]), 0.15);
    for (let i = 0; i < 24; i++) { const a0 = i / 24 * Math.PI * 2, a1 = (i + 1) / 24 * Math.PI * 2; L([cx + Math.cos(a0) * 6, cz + Math.sin(a0) * 6], [cx + Math.cos(a1) * 6, cz + Math.sin(a1) * 6], 0.13); }
    const goal = (q0, q1) => { const g = m(q0, q1), A = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]) + Math.PI / 2, G = frame(g[0], PITCH_H + 0.02, g[1], A), dir = ((g[0] - cx) * G.ax[0] + (g[1] - cz) * G.ax[2]) > 0 ? 1 : -1;   // gol igual ao da praça
      socGoal(B, G, dir, false); PITCH_GOALS.push([G, dir]); };
    if (d01 > d12) { goal(ins[1], ins[2]); goal(ins[3], ins[0]); } else { goal(ins[0], ins[1]); goal(ins[2], ins[3]); }
    POIS.push({ n: a.n || 'Campo', x: cx, z: cz, y: 5 });
  } else if (a.t === 'building') {
    const r = rngFor(cx, cz, 9);
    const pts = a.pts, hs = pts.map(p => groundAt(p[0], p[1])), y0 = Math.min(...hs) - 0.5, y1 = Math.max(...hs) + 4.2;
    flatPoly(B, pts, y1, hex('#d9d2c3'), F_TEX);
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
      const n = faceN([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [p0[0], 1, p0[1]]);
      B.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], n, jit(hex('#e7e1d2'), r, 0.03), F_PLAIN);
    }
  }
}
POIS.push({ n: 'Morada da Colina', x: W.label[0], z: W.label[1], y: 26, big: true });

// gol de society (5 m × 2,2 m) igual em todos os campos: traves e travessão brancos de seção quadrada, cantoneiras de fundo no chão,
// suportes inclinados atrás e rede de malha (teto, fundo e laterais). G: moldura no meio da linha do gol (x para trás quando dir = 1, z na largura)
function socGoal(B, G, dir, mask) {
  const W2 = hex('#f4f4f1'), SH = hex('#c9ccc8'), NT = hex('#e6e9ea'), GH = 2.2, HW = 2.5, DT = 0.8, DB = 1.8, HB = 1.35;
  const Q = (x, y, z) => P(G, dir * x, y, z), BAR = (a, b, w, c) => beam(B, a, b, w || 0.018, c || NT);
  for (const z of [-HW, HW]) { box(B, G, -0.06, 0.06, 0, GH, z - 0.06 + (z > 0 ? 0.06 : -0.06), z + 0.06 + (z > 0 ? 0.06 : -0.06), W2, SH); }   // traves (por fora da linha da meta)
  box(B, G, -0.06, 0.06, GH - 0.12, GH, -HW - 0.12, HW + 0.12, W2, SH);                                                                         // travessão
  for (const z of [-HW - 0.06, HW + 0.06]) {
    BAR(Q(0, GH - 0.06, z), Q(DT, GH - 0.25, z), 0.035, W2);                 // braço do teto
    BAR(Q(DT, GH - 0.25, z), Q(DB, 0.04, z), 0.035, W2);                     // suporte inclinado até o chão
    BAR(Q(0.02, 0.03, z), Q(DB, 0.03, z), 0.035, W2); }                       // cantoneira do chão
  BAR(Q(DB, 0.03, -HW - 0.06), Q(DB, 0.03, HW + 0.06), 0.035, W2);           // barra do fundo no chão
  BAR(Q(DT, GH - 0.25, -HW - 0.06), Q(DT, GH - 0.25, HW + 0.06), 0.03, W2);   // barra do fundo no alto
  // rede: malha de ~25 cm
  const nz = 20; for (let k = 0; k <= nz; k++) { const z = -HW + 2 * HW * k / nz; BAR(Q(0.04, GH - 0.1, z), Q(DT, GH - 0.25, z)); BAR(Q(DT, GH - 0.25, z), Q(DB, 0.05, z)); }   // fios do teto e do fundo (de frente para trás)
  const back = (t) => [DT + (DB - DT) * t, GH - 0.25 - (GH - 0.3) * t];        // ponto do fundo inclinado (t=0 alto, 1 chão)
  for (let k = 1; k < 4; k++) { const x = 0.04 + (DT - 0.04) * k / 4, y = GH - 0.1 - 0.15 * k / 4; BAR(Q(x, y, -HW), Q(x, y, HW)); }                                       // fios transversais do teto
  for (let k = 1; k < 8; k++) { const [x, y] = back(k / 8); BAR(Q(x, y, -HW), Q(x, y, HW)); }                                                                                 // fios transversais do fundo
  for (const z of [-HW, HW]) {   // laterais: malha triangular entre trave, teto e fundo
    for (let k = 1; k < 9; k++) { const y = GH * k / 9, t = Math.max(0, Math.min(1, (GH - 0.25 - y) / (GH - 0.3))), xb = y > GH - 0.25 ? DT * (GH - y) / 0.25 : back(t)[0]; BAR(Q(0.04, y, z), Q(Math.max(0.05, xb), y, z)); }
    for (let k = 1; k < 7; k++) { const x = DB * k / 7, yt = x < DT ? GH - 0.1 - 0.15 * x / DT : GH - 0.25 - (GH - 0.3) * (x - DT) / (DB - DT); BAR(Q(x, 0.05, z), Q(x, yt, z)); } }
  if (mask) socGoalMask(G, dir);
                                                                     // nem o fundo
}
function socGoalMask(G, dir) {   // não atravessa as laterais nem o fundo
  const HW = 2.5, DB = 1.8;
  for (const z of [-HW - 0.06, HW + 0.06]) maskRect(G, Math.min(0, dir * DB) - 0.08, Math.max(0, dir * DB) + 0.08, z - 0.1, z + 0.1);
  maskRect(G, dir * DB - 0.1, dir * DB + 0.1, -HW - 0.1, HW + 0.1);
}

// ---------------- roads (draped on the terrain) ----------------
const SEGS = [];
let RDCOV = null;   // cobertura do asfalto (mesma grade da calçada), para remendar buracos nos cruzamentos
const rdMark = (a, b, c) => { if (!RDCOV) return; const save = SWCOV_T.t; SWCOV_T.t = RDCOV; swMarkTri([a[0], a[2]], [b[0], b[2]], [c[0], c[2]]); SWCOV_T.t = save; };
const SWCOV_T = { t: null };
function strip(B, pts, half, off, col, fl, lat, hf, skirt, ends) {
  lat = Math.max(lat || 1, Math.ceil(2 * half / 2.5)); hf = hf || roadY;   // largura dividida em pedaços de ~2,5 m (acompanha a altura nos cruzamentos)
  const cutT = (L, a, ux, uz, nx, nz, o) => { const sx = a[0] + nx * o, sz = a[1] + nz * o, den = ux * L.d[1] - uz * L.d[0]; if (Math.abs(den) < 0.15) return null; return ((L.p[0] - sx) * L.d[1] - (L.p[1] - sz) * L.d[0]) / den; };   // onde a borda lateral cruza a linha de corte
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.01) continue;
    const ux = dx / l, uz = dz / l, nx = -uz, nz = ux, n = Math.max(1, Math.ceil(l / 2.5));
    const c0 = ends && ends.cut[0] && i === 0 ? ends.cut[0] : null, c1 = ends && ends.cut[1] && i === pts.length - 2 ? ends.cut[1] : null;
    for (let k = 0; k < n; k++) {
      const t0 = l * k / n, t1 = l * (k + 1) / n;
      for (let q = 0; q < lat; q++) {
        const o0 = -half + 2 * half * q / lat, o1 = -half + 2 * half * (q + 1) / lat;
        const V = (t, o) => { if (k === 0 && t === t0 && c0) { const tc = cutT(c0, a, ux, uz, nx, nz, o); if (tc !== null) t = Math.max(-half, Math.min(l * 0.9, tc)); }
          if (k === n - 1 && t === t1 && c1) { const tc = cutT(c1, a, ux, uz, nx, nz, o); if (tc !== null) t = Math.min(l + half, Math.max(l * 0.1, tc)); }
          const x = a[0] + ux * t + nx * o, z = a[1] + uz * t + nz * o; return [x, hf(x, z) + off, z]; };
        { const A = V(t0, o1), Bq = V(t1, o1), Cq = V(t1, o0), D = V(t0, o0); B.quad(A, Bq, Cq, D, UP, col, fl); rdMark(A, Bq, Cq); rdMark(A, Cq, D); }
      }
      if (skirt) for (const sgn of [-1, 1]) {
        const o = sgn * half, x0 = a[0] + ux * t0 + nx * o, z0 = a[1] + uz * t0 + nz * o, x1 = a[0] + ux * t1 + nx * o, z1 = a[1] + uz * t1 + nz * o;
        const y0 = hf(x0, z0) + off, y1 = hf(x1, z1) + off;
        B.quad([x0, y0, z0], [x1, y1, z1], [x1, y1 - skirt, z1], [x0, y0 - skirt, z0], [nx * sgn, 0, nz * sgn], C.curb, F_PLAIN);
      }
    }
  }
  for (let i = 0; i < pts.length; i++) {
    if (ends && ((i === 0 && !ends.cap[0]) || (i === pts.length - 1 && !ends.cap[1]))) continue;
    const [x, z] = pts[i], seg = 12, c = [x, hf(x, z) + off, z], rings = Math.max(1, Math.ceil(half / 2.5));
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2;
      const p0x = x + Math.cos(a0) * half, p0z = z + Math.sin(a0) * half, p1x = x + Math.cos(a1) * half, p1z = z + Math.sin(a1) * half;
      const q0 = [p0x, hf(p0x, p0z) + off, p0z], q1 = [p1x, hf(p1x, p1z) + off, p1z];
      const RP = (a, r) => { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return [px, hf(px, pz) + off, pz]; };   // ponta arredondada em anéis (acompanha a altura)
      B.tri(c, RP(a0, half / rings), RP(a1, half / rings), UP, col, fl); rdMark(c, RP(a0, half), RP(a1, half));
      for (let q = 1; q < rings; q++) { const r0 = half * q / rings, r1 = half * (q + 1) / rings; B.quad(RP(a0, r0), RP(a0, r1), RP(a1, r1), RP(a1, r0), UP, col, fl); }
      if (skirt) B.quad(q0, q1, [q1[0], q1[1] - skirt, q1[2]], [q0[0], q0[1] - skirt, q0[2]], [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], C.curb, F_PLAIN);
    }
  }
}
// ---- calçada elevada: 15 cm acima do asfalto, com meio-fio. Cada pedaço só é desenhado onde a superfície é calçada
// (a mesma conta que o jogo usa para a altura do chão), então nos cruzamentos a calçada para onde começa o asfalto da outra rua.
function swLevel(x, z) { const r = roadSurf(x, z); return r && !r.foot ? r.h + SW_Y : groundAt(x, z) + 0.18; }   // altura da calçada da rua mais perto (lisa, acompanha a rua)
function walkW(x, z) { const s = roadSurf(x, z); if (!s || s.foot) return -1; return Math.min(-s.e, s.ec); }   // > 0 na calçada; < 0 no asfalto ou fora da rua
function isWalk(x, z) { return walkW(x, z) > 0; }
function isCarr(x, z) { const s = roadSurf(x, z); return !!(s && s.e <= 0 && s.ec <= 0); }
// mapa de cobertura da calçada (grade de 0,5 m): onde já tem piso desenhado. Depois das ruas, o que for calçada e não tiver piso é remendado
const SWG = 0.5, SWX0 = EX0 - 10, SWZ0 = EZ0 - 10, SWNX = Math.ceil((EX1 - EX0 + 20) / SWG), SWNZ = Math.ceil((EZ1 - EZ0 + 20) / SWG), SWCOV = new Uint8Array(SWNX * SWNZ), SWNOTCH = new Uint8Array(SWNX * SWNZ);
RDCOV = new Uint8Array(SWNX * SWNZ);
window.__notchAt = (x, z) => notchAt(x, z);
const notchAt = (x, z) => { const i = Math.floor((x - SWX0) / SWG), j = Math.floor((z - SWZ0) / SWG); return i >= 0 && j >= 0 && i < SWNX && j < SWNZ && SWNOTCH[i * SWNZ + j] === 1; };
function swMarkTri(a, b, c) {
  const x0 = Math.floor((Math.min(a[0], b[0], c[0]) - SWX0) / SWG), x1 = Math.floor((Math.max(a[0], b[0], c[0]) - SWX0) / SWG), z0 = Math.floor((Math.min(a[1], b[1], c[1]) - SWZ0) / SWG), z1 = Math.floor((Math.max(a[1], b[1], c[1]) - SWZ0) / SWG);
  const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9) return;
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { if (i < 0 || j < 0 || i >= SWNX || j >= SWNZ) continue; const px = SWX0 + (i + 0.5) * SWG, pz = SWZ0 + (j + 0.5) * SWG;
    const w0 = (b[0] - px) * (c[1] - pz) - (b[1] - pz) * (c[0] - px), w1 = (c[0] - px) * (a[1] - pz) - (c[1] - pz) * (a[0] - px), w2 = (a[0] - px) * (b[1] - pz) - (a[1] - pz) * (b[0] - px);
    if ((w0 >= -1e-6 && w1 >= -1e-6 && w2 >= -1e-6) || (w0 <= 1e-6 && w1 <= 1e-6 && w2 <= 1e-6)) (SWCOV_T.t || SWCOV)[i * SWNZ + j] = 1; } }
function sidewalkBand(B, pts, o0, o1, col, fl, patches) {
  const Y = (x, z) => roadY(x, z) + SW_Y, V3 = p => [p[0], Y(p[0], p[1]), p[1]];
  const face = (pa, pb, ox, oz, toAs) => {   // parede vertical numa borda (meio-fio para o asfalto ou saia para o terreno)
    const ya = Y(pa[0], pa[1]), yb = Y(pb[0], pb[1]);
    B.quad([pa[0], ya, pa[1]], [pb[0], yb, pb[1]], [pb[0], toAs ? roadY(pb[0], pb[1]) + AS_Y - 0.01 : yb - 0.7, pb[1]], [pa[0], toAs ? roadY(pa[0], pa[1]) + AS_Y - 0.01 : ya - 0.7, pa[1]], [ox, 0, oz], C.curb, F_PLAIN); };
  const edgeFace = (pa, pb, c) => {   // decide o que fica do outro lado da borda
    const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2, ex = pb[0] - pa[0], ez = pb[1] - pa[1], el = Math.hypot(ex, ez); if (el < 0.02) return;
    let nx = ez / el, nz = -ex / el; if ((c[0] - mx) * nx + (c[1] - mz) * nz > 0) { nx = -nx; nz = -nz; }
    const bx = mx + nx * 0.15, bz = mz + nz * 0.15; if (isWalk(bx, bz)) return;
    face(pa, pb, nx, nz, isCarr(bx, bz)); };
  const cell = (M, t0, t1, a0, a1, fine) => {   // M(t, o) -> [x, z]
    const q = [M(t0, a0), M(t1, a0), M(t1, a1), M(t0, a1)], c = M((t0 + t1) / 2, (a0 + a1) / 2);
    const w = q.map(p => walkW(p[0], p[1]));
    if (!fine) {
      if (w.every(v => v > 0) && walkW(c[0], c[1]) > 0) { B.quad(V3(q[0]), V3(q[1]), V3(q[2]), V3(q[3]), UP, col, fl); swMarkTri(q[0], q[1], q[2]); swMarkTri(q[0], q[2], q[3]); for (let k = 0; k < 4; k++) edgeFace(q[k], q[(k + 1) % 4], c); return; }
      if (w.every(v => v < -1.5)) return;
      const nt = Math.max(1, Math.round((t1 - t0) / 0.6)), na = Math.max(1, Math.round(Math.abs(a1 - a0) / 0.5));
      for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) cell(M, t0 + (t1 - t0) * i / nt, t0 + (t1 - t0) * (i + 1) / nt, a0 + (a1 - a0) * j / na, a0 + (a1 - a0) * (j + 1) / na, true);
      return;
    }
    // célula fina: recorta o quadrado pela linha onde a calçada acaba (interpolando), para a borda ficar reta e não em degraus
    if (w.every(v => v <= 0)) return;
    const poly = [], cut = [];
    for (let k = 0; k < 4; k++) { const A = q[k], Bq = q[(k + 1) % 4], wa = w[k], wb = w[(k + 1) % 4];
      if (wa > 0) poly.push({ p: A, orig: k });
      if ((wa > 0) !== (wb > 0)) { const f = wa / (wa - wb), X = [A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f]; poly.push({ p: X, cut: true }); cut.push(X); } }
    if (poly.length < 3) return;
    const cc = [poly.reduce((s_, v) => s_ + v.p[0], 0) / poly.length, poly.reduce((s_, v) => s_ + v.p[1], 0) / poly.length];
    for (let k = 1; k + 1 < poly.length; k++) { B.tri(V3(poly[0].p), V3(poly[k].p), V3(poly[k + 1].p), UP, col, fl); swMarkTri(poly[0].p, poly[k].p, poly[k + 1].p); }
    for (let k = 0; k < poly.length; k++) { const A = poly[k], Bq = poly[(k + 1) % poly.length];
      if (A.cut && Bq.cut) { const mx = (A.p[0] + Bq.p[0]) / 2, mz = (A.p[1] + Bq.p[1]) / 2, ex = Bq.p[0] - A.p[0], ez = Bq.p[1] - A.p[1], el = Math.hypot(ex, ez); if (el < 0.02) continue;
        let nx = ez / el, nz = -ex / el; if ((cc[0] - mx) * nx + (cc[1] - mz) * nz > 0) { nx = -nx; nz = -nz; } face(A.p, Bq.p, nx, nz, isCarr(mx + nx * 0.2, mz + nz * 0.2)); }
      else edgeFace(A.p, Bq.p, cc); }
  };
  if (patches) { const M = (t, o) => [t, o]; for (const [x0, z0] of patches) cell(M, x0, x0 + SWG, z0, z0 + SWG, true); return; }   // remendos (x, z do canto da célula)
  for (const sd of [-1, 1]) for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.01) continue;
    const ux = dx / l, uz = dz / l, nx = -uz * sd, nz = ux * sd, n = Math.max(1, Math.ceil(l / 2.5));
    const M = (t, o) => [a[0] + ux * t + nx * o, a[1] + uz * t + nz * o];
    for (let k = 0; k < n; k++) cell(M, l * k / n, l * (k + 1) / n, o0, o1, false);
  }
  for (const e of [pts[0], pts[pts.length - 1]]) {   // pontas: anel em volta do fim da rua (só onde for calçada)
    const seg = 16; for (let k = 0; k < seg; k++) { const M = (t, o) => [e[0] + Math.cos(t) * o, e[1] + Math.sin(t) * o]; cell(M, k / seg * Math.PI * 2, (k + 1) / seg * Math.PI * 2, o0, o1, false); }
  }
}
function dashed(B, pts, off, y, w, dash, gap, col) {
  if (gap === 0) { dash = 2.5; }
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    if (l < 0.01) continue;
    const ux = dx / l, uz = dz / l, nx = -uz, nz = ux;
    let t = carry;
    while (t < l) {
      const t1 = Math.min(l, t + dash);
      const V = (tt, o) => { const x = a[0] + ux * tt + nx * (off + o), z = a[1] + uz * tt + nz * (off + o); return [x, roadY(x, z) + y, z]; };
      B.quad(V(t, w), V(t1, w), V(t1, -w), V(t, -w), UP, col, F_PLAIN);
      t += dash + gap;
    }
    carry = t - l;
  }
}
function trim(pts, d0, d1) {
  let L = 0; const cum = [0];
  for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(L); }
  if (L < d0 + d1 + 2) return null;
  const at = s => { for (let i = 1; i < pts.length; i++) if (cum[i] >= s) { const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; } return pts[pts.length - 1]; };
  const out = [at(d0)];
  for (let i = 1; i < pts.length - 1; i++) if (cum[i] > d0 && cum[i] < L - d1) out.push(pts[i]);
  out.push(at(L - d1));
  return out;
}
const ROUTES = [];
// pedaços de rua (≤70 m; ruas reais ≤15 m) e se cada um é de paralelepípedo
const PIECES = new Map();
for (const r of W.roads) {
  const pts = r.pts, pieces = [[pts[0]]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    pieces[pieces.length - 1].push(pts[i]);
    if ((acc > 70 || (r.real && acc > 15)) && i < pts.length - 1) { pieces.push([pts[i]]); acc = 0; }
  }
  PIECES.set(r, pieces.map(pc => { const [cx, cz] = centroid(pc); return { pts: pc, cx, cz, pv: r.t !== 'footway' && !r.dirt && !!(r.pave || (r.real && (W.paveZones || []).some(([zx, zz, zr]) => Math.hypot(cx - zx, cz - zz) < zr))), ends: null }; }));
}
// junções asfalto × paralelepípedo: quem passa direto manda; quem chega é cortado reto na borda dele, sem o "disco" da ponta, com uma faixa de concreto na emenda
const JOINT_BANDS = [];
{
  const key = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), at = new Map();
  for (const [r, P] of PIECES) { if (r.t === 'footway' || r.dirt) continue;
    P.forEach(pc => pc.pts.forEach((p, i) => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push({ r, pc, i, end: i === 0 ? 0 : i === pc.pts.length - 1 ? 1 : -1 }); })); }
  const dirAt = (pc, i) => { const P = pc.pts, a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const outDir = e => { const P = e.pc.pts, a = P[e.i], b = P[e.end === 0 ? 1 : P.length - 2], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const E_ = pc => pc.ends || (pc.ends = { cap: [true, true], cut: [null, null] });
  for (const L of at.values()) {
    if (!(L.some(e => e.pc.pv) && L.some(e => !e.pc.pv))) continue;
    const J = L[0].pc.pts[L[0].i], by = new Map();
    for (const e of L) { if (!by.has(e.r)) by.set(e.r, []); by.get(e.r).push(e); }
    const thruR = [...by.keys()].filter(r => by.get(r).some(e => e.end === -1) || by.get(r).length >= 2);   // ruas que passam direto por aqui
    // 1) a própria rua troca de piso aqui: emenda reta, perpendicular, sem discos
    for (const r of thruR) { const es = by.get(r).filter(e => e.end !== -1); if (es.length < 2 || !(es.some(e => e.pc.pv) && es.some(e => !e.pc.pv))) continue;
      const o = outDir(es.find(e => e.pc.pv)), nrm = [-o[1], o[0]];
      for (const e of es) { E_(e.pc).cap[e.end] = false; e.pc.ends.cut[e.end] = { p: J, d: nrm }; JOINT_BANDS.push({ p: J, d: nrm, o: outDir(e), h: r.h, side: true }); } }
    // 2) uma rua que chega numa rua de outro piso que passa direto: corta reto na borda dela
    const main = thruR.filter(r => { const es = by.get(r); return es.every(e => e.pc.pv === es[0].pc.pv); }).sort((a, b) => b.h - a.h)[0]
      || (thruR.length ? null : [...by.keys()].find(r => by.get(r).some(e => !e.pc.pv)));   // ninguém passa direto: o asfalto manda
    if (!main) continue;
    const mE = by.get(main), mSurf = mE[0].pc.pv, hD = main.h;
    let dD; { const f = mE.find(e => e.end === -1); if (f) dD = dirAt(f.pc, f.i); else if (mE.length >= 2) { const a = outDir(mE[0]), b = outDir(mE[1]), x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; dD = [x / l, z / l]; } else { const a = outDir(mE[0]); dD = a; } }
    const nD = [-dD[1], dD[0]];
    for (const [r, es] of by) { if (r === main || thruR.includes(r)) continue;
      for (const e of es) { if (e.end === -1 || e.pc.pv === mSurf) continue;
        const o = outDir(e), sg = Math.sign(o[0] * nD[0] + o[1] * nD[1]) || 1;
        if (Math.abs(o[0] * nD[0] + o[1] * nD[1]) < 0.3) continue;   // chega quase paralelo: deixa como está
        E_(e.pc).cap[e.end] = false; e.pc.ends.cut[e.end] = { p: [J[0] + nD[0] * sg * (hD - 0.02), J[1] + nD[1] * sg * (hD - 0.02)], d: dD };
        JOINT_BANDS.push({ p: [J[0] + nD[0] * sg * hD, J[1] + nD[1] * sg * hD], d: dD, o, h: r.h, hD, cross: true }); } }
  }
}
await LOADY(34, 'Asfaltando as ruas');   // tela de carregamento: atualiza e deixa a tela respirar
for (const r of W.roads) {
  const pts = r.pts;
  for (const pc0 of PIECES.get(r)) {
    const pc = pc0.pts, cx = pc0.cx, cz = pc0.cz;
    const B = chunkB(cx, cz);
    if (r.t === 'footway') { strip(B, pc, r.h, 0.03, C.path, F_TEX, 1, null, 0.5); continue; }
    // (calçadas: desenhadas todas juntas depois, a partir do mapa de distância das ruas — ver 'calçada única' abaixo)
    const pv = pc0.pv;
    strip(B, pc, r.h, pv ? 0.165 : 0.18, pv ? hex('#8f8c84') : r.dirt ? C.dirt : (r.t === 'secondary' ? C.asphalt : r.real ? hex('#5a5b62') : C.asphalt2), pv ? F_PAVE : F_TEX, 1, null, r.sw > 0 ? 0 : 0.9, pc0.ends);
  }
  if (r.cl && !r.dirt) { const tp = trim(pts, 7, 7); if (tp) { const [cx, cz] = centroid(tp); dashed(chunkB(cx, cz), tp, 0, 0.24, 0.08, 1e9, 0, C.yline); } }
  if (!r.dirt && !r.ring && !r.pave && !r.real) {
    const tp = trim(pts, 7, 7);
    if (tp) {
      const [cx, cz] = centroid(tp); const B = chunkB(cx, cz);
      if (r.t === 'secondary' && r.h > 4) { dashed(B, tp, 0, 0.24, 0.12, 1e9, 0, C.yline); }
      else if (r.t === 'secondary') { dashed(B, tp, 0, 0.24, 0.1, 4, 4, C.line); dashed(B, tp, r.h - 0.5, 0.24, 0.08, 1e9, 0, C.line); dashed(B, tp, -(r.h - 0.5), 0.24, 0.08, 1e9, 0, C.line); }
      else if (r.t === 'residential') dashed(B, tp, 0, 0.24, 0.08, 2.5, 3, C.yline);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) SEGS.push({ a: pts[i], b: pts[i + 1], n: r.n, t: r.t, h: r.h });
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if ((r.t === 'residential' || r.t === 'secondary' || r.t === 'living_street') && len > 60 && !r.ring) ROUTES.push({ pts, len, h: r.h, t: r.t });
}

// ---- calçada única e quadras ----
// Um mapa de distância das ruas (grade de 0,5 m): E = distância até a borda de fora da calçada (negativo = rua/calçada), C = distância até o meio-fio.
// A calçada é desenhada de uma vez só por "marching squares" sobre esse mapa: sem emendas entre ruas, sem buracos, a borda segue a curva certinha.
// As quadras são as linhas onde E = 0 (o alinhamento dos terrenos); os lotes das casas são recortados delas, então muro e calçada saem da mesma linha.
const FG_NX = SWNX + 1, FG_NZ = SWNZ + 1, FG_TX = (FG_NX >> 5) + 1, FG_TZ = (FG_NZ >> 5) + 1, FG_T = new Uint8Array(FG_TX * FG_TZ), FG_E = new Int16Array(FG_NX * FG_NZ).fill(32767), FG_C = new Int16Array(FG_NX * FG_NZ).fill(32767), FG_F = new Uint8Array(FG_NX * FG_NZ), FQ = 64;
// Cada rua primeiro só com ela mesma (mínimo exato: as curvas da própria rua não incham); depois junta com as outras por um
// "mínimo suave" (raio ~1,2 m): no cruzamento o meio-fio faz a curva arredondada de esquina e não sobra lasca nem dente entre duas calçadas.
{ const STAMP = new Uint16Array(FG_NX * FG_NZ), TE = new Int16Array(FG_NX * FG_NZ), TC = new Int16Array(FG_NX * FG_NZ); let LST = new Int32Array(1 << 16), nl = 0, rid = 0;
  const KS = 1.2 * FQ, smin = (a, b) => { const h = KS - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * KS) : Math.min(a, b); };
  const GRP = new Map(); for (const r of W.roads) { const key = (r.n ? r.n : '#' + GRP.size) + '|' + r.h + '|' + r.sw + '|' + (r.t === 'footway'); (GRP.get(key) || GRP.set(key, []).get(key)).push(r); }   // a mesma rua partida em vários pedaços conta como uma só
  for (const G of GRP.values()) { const r0 = G[0], reach = r0.h + r0.sw, foot = r0.t === "footway" ? 1 : 0, m = reach + 1.6; rid++; nl = 0;
    for (const r of G) for (let s_ = 0; s_ < r.pts.length - 1; s_++) { const a = r.pts[s_], b = r.pts[s_ + 1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - SWX0) / SWG)), i1 = Math.min(FG_NX - 1, Math.ceil((Math.max(a[0], b[0]) + m - SWX0) / SWG)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - SWZ0) / SWG)), j1 = Math.min(FG_NZ - 1, Math.ceil((Math.max(a[1], b[1]) + m - SWZ0) / SWG));
      for (let i = i0; i <= i1; i++) { const x = SWX0 + i * SWG; for (let j = j0; j <= j1; j++) { const z = SWZ0 + j * SWG; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / LL; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex_ = x - a[0] - dx * t, ez_ = z - a[1] - dz * t, d = Math.sqrt(ex_ * ex_ + ez_ * ez_), e = Math.max(-32000, Math.min(32000, Math.round((d - reach) * FQ))), c = Math.max(-32000, Math.min(32000, Math.round((d - r.h) * FQ))), k = i * FG_NZ + j;
        if (STAMP[k] !== rid) { STAMP[k] = rid; TE[k] = e; TC[k] = c; if (nl >= LST.length) { const L2 = new Int32Array(LST.length * 2); L2.set(LST); LST = L2; } LST[nl++] = k; }
        else { if (e < TE[k]) TE[k] = e; if (c < TC[k]) TC[k] = c; } } } }
    for (let q = 0; q < nl; q++) { const k = LST[q], e = TE[k], c = TC[k], i = (k / FG_NZ) | 0, j = k - i * FG_NZ;
      if (foot) { if (e < FG_E[k]) { FG_E[k] = e; FG_F[k] = 1; } if (e <= 0) FG_T[(i >> 5) * FG_TZ + (j >> 5)] = 1; continue; }
      const ne = FG_E[k] === 32767 ? e : Math.max(-32000, Math.round(smin(FG_E[k], e))); if (ne < FG_E[k]) { FG_E[k] = ne; FG_F[k] = 0; }
      FG_C[k] = FG_C[k] === 32767 ? c : Math.max(-32000, Math.round(smin(FG_C[k], c))); if (FG_E[k] <= 0) FG_T[(i >> 5) * FG_TZ + (j >> 5)] = 1; } } }
const FGE = k => FG_F[k] ? 999 : FG_E[k] / FQ, FGC = k => FG_C[k] / FQ;
const fieldEC = (x, z) => { const fi = (x - SWX0) / SWG, fj = (z - SWZ0) / SWG, i = Math.floor(fi), j = Math.floor(fj); if (i < 0 || j < 0 || i >= FG_NX - 1 || j >= FG_NZ - 1) return null; const u = fi - i, v = fj - j, k0 = i * FG_NZ + j, k1 = k0 + FG_NZ, bl = A_ => (A_[k0] * (1 - u) * (1 - v) + A_[k1] * u * (1 - v) + A_[k1 + 1] * u * v + A_[k0 + 1] * (1 - u) * v) / FQ; return FG_F[k0] && FG_F[k1] ? null : [bl(FG_E), bl(FG_C)]; };
window.__fieldEC = fieldEC; window.__roadY = (x, z) => roadY(x, z); window.__groundAt = groundAt; window.__demRaw = (x, z) => demRaw(x, z);
const fieldE = (x, z) => { const f = fieldEC(x, z); return f ? f[0] : 99; };
// leva o ponto para a linha que fica 14 cm para dentro do terreno a partir da borda da calçada (mapa de distância, igual ao desenho da calçada)
const fieldSnap = (x, z, nx, nz) => { for (let it = 0; it < 5; it++) { const e = fieldE(x, z); if (e > 3) return null; let gx = fieldE(x + 0.2, z) - fieldE(x - 0.2, z), gz = fieldE(x, z + 0.2) - fieldE(x, z - 0.2); const gl = Math.hypot(gx, gz); if (gl < 0.12 || gl > 2) return null; gx /= gl; gz /= gl;
    if (nx !== undefined && Math.abs(gx * nx + gz * nz) < 0.5) return null; const mv = 0.14 - e; if (Math.abs(mv) < 0.004) break; x += gx * mv; z += gz * mv; } return [x, z]; };
const fgCells = (fn, border) => { for (let ti = 0; ti < FG_TX; ti++) for (let tj = 0; tj < FG_TZ; tj++) { const act = FG_T[ti * FG_TZ + tj] || (ti + 1 < FG_TX && FG_T[(ti + 1) * FG_TZ + tj]) || (tj + 1 < FG_TZ && FG_T[ti * FG_TZ + tj + 1]) || (ti + 1 < FG_TX && tj + 1 < FG_TZ && FG_T[(ti + 1) * FG_TZ + tj + 1]);
  const bd = border && (ti === 0 || tj === 0 || ti >= FG_TX - 2 || tj >= FG_TZ - 2); if (!act && !bd) continue;
  for (let i = ti * 32, i1 = Math.min(FG_NX - 1, ti * 32 + 32); i < i1; i++) for (let j = tj * 32, j1 = Math.min(FG_NZ - 1, tj * 32 + 32); j < j1; j++) fn(i, j); } };
{ // desenho da calçada (piso com textura) e do meio-fio (faixa de 20 cm), com as paredes: meio-fio até o asfalto e "saia" até o terreno
  const Yc = (x, z) => roadY(x, z) + SW_Y;
  const fA = k => { const e = FGE(k); return e > 900 ? -1 : Math.min(-e, FGC(k)); };
  const sideOf = (x, z) => { const fi = (x - SWX0) / SWG, fj = (z - SWZ0) / SWG, i = Math.floor(fi), j = Math.floor(fj); if (i < 0 || j < 0 || i >= FG_NX - 1 || j >= FG_NZ - 1) return 'terra';
    const u = fi - i, v = fj - j, k0 = i * FG_NZ + j, k1 = k0 + FG_NZ, bl = A_ => A_[k0] * (1 - u) * (1 - v) + A_[k1] * u * (1 - v) + A_[k1 + 1] * u * v + A_[k0 + 1] * (1 - u) * v;
    if (FG_F[u < 0.5 ? (v < 0.5 ? k0 : k0 + 1) : (v < 0.5 ? k1 : k1 + 1)]) return 'terra'; return bl(FG_E) > 0 ? 'terra' : bl(FG_C) <= 0 ? 'asfalto' : 'calcada'; };
  const CBC = new Map();
  fgCells((i, j) => {
    const k0 = i * FG_NZ + j, k1 = k0 + FG_NZ;
    if ((FG_E[k0] > 0 || FG_F[k0]) && (FG_E[k1] > 0 || FG_F[k1]) && (FG_E[k1 + 1] > 0 || FG_F[k1 + 1]) && (FG_E[k0 + 1] > 0 || FG_F[k0 + 1])) return;
    if (FG_C[k0] <= 0 && FG_C[k1] <= 0 && FG_C[k1 + 1] <= 0 && FG_C[k0 + 1] <= 0) return;   // pista (asfalto) inteira
    if (i < SWNX && j < SWNZ) SWCOV[i * SWNZ + j] = 1;   // (o remendo levanta o piso onde o terreno fura)
    const X0 = SWX0 + i * SWG, Z0 = SWZ0 + j * SWG, cB = () => { const ck = Math.floor((X0 + SWG / 2) / CH) * 100003 + Math.floor((Z0 + SWG / 2) / CH); let b_ = CBC.get(ck); if (!b_) CBC.set(ck, b_ = chunkB(X0 + SWG / 2, Z0 + SWG / 2)); return b_; };
    if (!FG_F[k0] && !FG_F[k1] && !FG_F[k1 + 1] && !FG_F[k0 + 1] && FG_E[k0] < 0 && FG_E[k1] < 0 && FG_E[k1 + 1] < 0 && FG_E[k0 + 1] < 0) {   // célula inteira dentro: um quadrado só
      const c0 = FG_C[k0], c1 = FG_C[k1], c2 = FG_C[k1 + 1], c3 = FG_C[k0 + 1], CW = 0.2 * FQ;
      if ((c0 > CW && c1 > CW && c2 > CW && c3 > CW) || (c0 > 0 && c1 > 0 && c2 > 0 && c3 > 0 && c0 < CW && c1 < CW && c2 < CW && c3 < CW)) { const X1 = X0 + SWG, Z1 = Z0 + SWG, w_ = c0 > CW;
        cB().quad([X0, Yc(X0, Z0), Z0], [X1, Yc(X1, Z0), Z0], [X1, Yc(X1, Z1), Z1], [X0, Yc(X0, Z1), Z1], UP, w_ ? C.walk : C.curb, w_ ? F_TEX : F_PLAIN); return; } }
    const ks = [k0, k1, k1 + 1, k0 + 1];
    const X = [SWX0 + i * SWG, SWX0 + (i + 1) * SWG, SWX0 + (i + 1) * SWG, SWX0 + i * SWG], Z = [SWZ0 + j * SWG, SWZ0 + j * SWG, SWZ0 + (j + 1) * SWG, SWZ0 + (j + 1) * SWG];
    let B = null;
    { const w = ks.map(fA); if (w.every(v => v <= 0)) return;
      const cv = ks.map(FGC), bil = (x, z) => { const u = (x - X[0]) / SWG, v = (z - Z[0]) / SWG; return cv[0] * (1 - u) * (1 - v) + cv[1] * u * (1 - v) + cv[2] * u * v + cv[3] * (1 - u) * v; };
      const poly = []; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4, wa = w[k], wb = w[k2];
        if (wa > 0) poly.push({ x: X[k], z: Z[k] });
        if ((wa > 0) !== (wb > 0)) { const f = wa / (wa - wb); poly.push({ x: X[k] + (X[k2] - X[k]) * f, z: Z[k] + (Z[k2] - Z[k]) * f, cut: true }); } }
      if (poly.length < 3) return; B = cB();
      const V = p => [p.x, Yc(p.x, p.z), p.z];
      // divide o polígono na linha do meio-fio (20 cm da borda do asfalto): dentro = meio-fio liso, fora = calçada com textura
      const g = poly.map(p => bil(p.x, p.z) - 0.2), inC = [], inW = [];
      for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], gp = g[k], gq = g[(k + 1) % poly.length];
        (gp > 0 ? inW : inC).push(p);
        if ((gp > 0) !== (gq > 0)) { const f = gp / (gp - gq), m = { x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, cut: !!(p.cut && q.cut) }; inW.push(m); inC.push(m); } }
      for (const [P_, col, fl] of [[inW, C.walk, F_TEX], [inC, C.curb, F_PLAIN]]) if (P_.length >= 3) for (let k = 1; k + 1 < P_.length; k++) B.tri(V(P_[0]), V(P_[k]), V(P_[k + 1]), UP, col, fl);
      const cx_ = poly.reduce((a_, p) => a_ + p.x, 0) / poly.length, cz_ = poly.reduce((a_, p) => a_ + p.z, 0) / poly.length;
      for (let k = 0; k < poly.length; k++) { const A = poly[k], Bp = poly[(k + 1) % poly.length]; if (!(A.cut && Bp.cut)) continue;
        const mx = (A.x + Bp.x) / 2, mz = (A.z + Bp.z) / 2, ex = Bp.x - A.x, ez = Bp.z - A.z, el = Math.hypot(ex, ez); if (el < 0.02) continue;
        let nx = ez / el, nz = -ex / el; if ((cx_ - mx) * nx + (cz_ - mz) * nz > 0) { nx = -nx; nz = -nz; }
        const sd = sideOf(mx + nx * 0.12, mz + nz * 0.12); if (sd === 'calcada') continue;
        const ya = Yc(A.x, A.z), yb = Yc(Bp.x, Bp.z), lo = (x, z, y) => sd === 'asfalto' ? roadY(x, z) + AS_Y - 0.01 : y - 2.5;
        B.quad([A.x, ya, A.z], [Bp.x, yb, Bp.z], [Bp.x, lo(Bp.x, Bp.z, yb), Bp.z], [A.x, lo(A.x, A.z, ya), A.z], [nx, 0, nz], C.curb, F_PLAIN);
        if (sd === 'asfalto') { const W_ = 0.6, ay = (x, z) => roadY(x, z) + 0.172, ax = A.x + nx * W_, az = A.z + nz * W_, bx = Bp.x + nx * W_, bz = Bp.z + nz * W_;   // beirada de asfalto junto do meio-fio (tapa a fresta da curva da esquina)
          B.quad([A.x, ay(A.x, A.z), A.z], [ax, ay(ax, az), az], [bx, ay(bx, bz), bz], [Bp.x, ay(Bp.x, Bp.z), Bp.z], UP, C.asphalt2, F_TEX); } } } });
}
// quadras: contornos onde E = 0 (marching squares, ligados em voltas fechadas e simplificados)
const BLOCKS = [];
{ const NZ1 = FG_NZ, P = k => { const i = (k / NZ1) | 0, j = k - i * NZ1; return (i === 0 || j === 0 || i === FG_NX - 1 || j === NZ1 - 1) ? -1 : FGE(k); }, segs = new Map(), addS = (a, b, pa, pb) => { (segs.get(a) || segs.set(a, []).get(a)).push([b, pb, pa]); (segs.get(b) || segs.set(b, []).get(b)).push([a, pa, pb]); };
  const ept = (i, j, horiz) => { const k0 = i * NZ1 + j, k1 = horiz ? (i + 1) * NZ1 + j : i * NZ1 + j + 1, a = P(k0), b = P(k1), f = a / (a - b), x = SWX0 + i * SWG, z = SWZ0 + j * SWG; return horiz ? [x + SWG * f, z] : [x, z + SWG * f]; };
  const eid = (i, j, horiz) => (i * NZ1 + j) * 2 + (horiz ? 0 : 1);
  fgCells((i, j) => {
    { const k0 = i * NZ1 + j, k1 = k0 + NZ1; if (i > 0 && j > 0 && i < FG_NX - 2 && j < NZ1 - 2) { const s0 = FG_E[k0] > 0 || FG_F[k0]; if (s0 === (FG_E[k1] > 0 || FG_F[k1]) && s0 === (FG_E[k1 + 1] > 0 || FG_F[k1 + 1]) && s0 === (FG_E[k0 + 1] > 0 || FG_F[k0 + 1])) return; } }
    const v = [P(i * NZ1 + j), P((i + 1) * NZ1 + j), P((i + 1) * NZ1 + j + 1), P(i * NZ1 + j + 1)], pos = v.map(x => x > 0); if (pos[0] === pos[1] && pos[1] === pos[2] && pos[2] === pos[3]) return;
    const E4 = [[i, j, true], [i + 1, j, false], [i, j + 1, true], [i, j, false]], cr = [];   // arestas: baixo, direita, cima, esquerda
    for (let k = 0; k < 4; k++) { const a = k, b = (k + 1) % 4; if (pos[a] !== pos[b]) cr.push(k); }
    if (cr.length === 2) { const [p, q] = cr; addS(eid(...E4[p]), eid(...E4[q]), ept(...E4[p]), ept(...E4[q])); }
    else if (cr.length === 4) { const c = (v[0] + v[1] + v[2] + v[3]) / 4 > 0; const pairs = (c === pos[0]) ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]]; for (const [p, q] of pairs) addS(eid(...E4[p]), eid(...E4[q]), ept(...E4[p]), ept(...E4[q])); } }, true);
  const used = new Set();
  const dp = (pts, tol) => { if (pts.length < 3) return pts; let md = 0, mi = 0; const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
    for (let k = 1; k < pts.length - 1; k++) { const d = Math.abs((b[0] - a[0]) * (a[1] - pts[k][1]) - (a[0] - pts[k][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = k; } }
    if (md <= tol) return [a, b]; const l = dp(pts.slice(0, mi + 1), tol), r = dp(pts.slice(mi), tol); return l.slice(0, -1).concat(r); };
  for (const [start, lst] of segs) { if (used.has(start)) continue; const loop = []; let cur = start, prev = -1, guard = 0;
    while (guard++ < 200000) { used.add(cur); const L = segs.get(cur); let nxt = null; for (const [o, po, pc] of L) { if (o !== prev && !used.has(o)) { nxt = [o, po, pc]; break; } } if (loop.length === 0) loop.push(L[0][2]); if (!nxt) break; loop.push(nxt[1]); prev = cur; cur = nxt[0]; }
    if (loop.length < 8) continue; const half_ = Math.floor(loop.length / 2), pts = dp(loop.slice(0, half_ + 1), 0.04).slice(0, -1).concat(dp(loop.slice(half_).concat([loop[0]]), 0.04).slice(0, -1));
    let ar = 0, mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mnz = Math.min(mnz, p[1]); mxz = Math.max(mxz, p[1]); }
    BLOCKS.push({ pts, area: Math.abs(ar / 2), mnx, mxx, mnz, mxz }); } }
window.__blocks = BLOCKS; window.__blockAt = (x, z) => blockAt(x, z);
function blockAt(x, z) { let best = null; for (const b of BLOCKS) { if (x < b.mnx || x > b.mxx || z < b.mnz || z > b.mxz || (best && b.area >= best.area)) continue; let ins = false; const P_ = b.pts;
  for (let i = 0, j = P_.length - 1; i < P_.length; j = i++) { if ((P_[i][1] > z) !== (P_[j][1] > z) && x < (P_[j][0] - P_[i][0]) * (z - P_[i][1]) / (P_[j][1] - P_[i][1]) + P_[i][0]) ins = !ins; } if (ins) best = b; } return best; }
// ---- remendo: onde o terreno fura o piso da calçada, o piso sobe por cima; onde falta asfalto (emendas de cruzamento), asfalto por baixo ----
{ const byChunk = new Map(), CK = (x, z) => { const k = Math.floor(x / 40) * 1000 + Math.floor(z / 40); let L = byChunk.get(k); if (!L) byChunk.set(k, L = { x, z, asph: [] }); return L; };
  fgCells((i, j) => { if (i >= SWNX || j >= SWNZ) return; const k0 = i * FG_NZ + j, k1 = k0 + FG_NZ; if (FG_F[k0] || FG_F[k1] || FG_F[k0 + 1] || FG_F[k1 + 1]) return;
    const fe = (FG_E[k0] + FG_E[k1] + FG_E[k0 + 1] + FG_E[k1 + 1]) / 4, fc = (FG_C[k0] + FG_C[k1] + FG_C[k0 + 1] + FG_C[k1 + 1]) / 4, idx = i * SWNZ + j, x = SWX0 + (i + 0.5) * SWG, z = SWZ0 + (j + 0.5) * SWG;
    if (fe < 0 && fc > 0) SWNOTCH[idx] = 1;   // calçada pela conta do mapa (os muros usam isso para nunca ficar em cima)
    if (SWCOV[idx] && fe < -0.06 * FQ && fc > 0.06 * FQ) { const g = groundAt(x, z); if (g > roadY(x, z) + SW_Y - 0.004) { (window.__swPoke = window.__swPoke || []).push([x, z]);
      const B = chunkB(x, z), h = SWG / 2, y = g + 0.012, cb = fc < 0.2 * FQ; B.quad([x - h, y, z - h], [x + h, y, z - h], [x + h, y, z + h], [x - h, y, z + h], UP, cb ? C.curb : C.walk, cb ? F_PLAIN : F_TEX); } }
    if (fc <= 0.06 * FQ && Math.max(FG_E[k0], FG_E[k1], FG_E[k0 + 1], FG_E[k1 + 1]) <= 0 && !RDCOV[idx]) { CK(x, z).asph.push([x, z]); (window.__rdHoles = window.__rdHoles || []).push([x, z]); } });
  for (const L of byChunk.values()) { const B = chunkB(L.x, L.z); for (const [x, z] of L.asph) { const h = SWG / 2 + 0.02, Y = (px, pz) => roadY(px, pz) + 0.175; B.quad([x - h, Y(x - h, z - h), z - h], [x + h, Y(x + h, z - h), z - h], [x + h, Y(x + h, z + h), z + h], [x - h, Y(x - h, z + h), z + h], UP, C.asphalt2, F_TEX); } }
}
// faixa de concreto na emenda asfalto × paralelepípedo (como a guia que fica entre os dois pisos)
for (const j of JOINT_BANDS) {
  const B = chunkB(j.p[0], j.p[1]), d = j.d, o = j.o, CON = hex('#b7b2a6'), CON2 = hex('#aba69a');
  let n = [-d[1], d[0]]; if (o[0] * n[0] + o[1] * n[1] < 0) n = [-n[0], -n[1]];   // n aponta para o lado da rua que chega
  const den = Math.max(0.3, o[0] * n[0] + o[1] * n[1]), m = (o[0] * d[0] + o[1] * d[1]) / den, half = j.h / den, sc = j.cross ? m * j.hD : 0;
  const W0 = 0, W1 = j.cross ? 0.32 : 0.16;
  const Q = (s, w) => { const x = j.p[0] + d[0] * (sc + s + m * w) + n[0] * w, z = j.p[1] + d[1] * (sc + s + m * w) + n[1] * w; return [x, roadY(x, z) + 0.19, z]; };
  for (let k = 0; k < 6; k++) { const s0 = -half + 2 * half * k / 6, s1 = -half + 2 * half * (k + 1) / 6;
    B.quad(Q(s0, W0), Q(s1, W0), Q(s1, W1), Q(s0, W1), UP, k % 2 ? CON : CON2, F_TEX); }
}
// ---------------- creek (riacho) ----------------
if (CREEK) {
  const cp = trim(CREEK, 22, 22);
  if (cp) {
    for (let i = 0; i < cp.length - 1; i += 6) {
      const piece = cp.slice(i, i + 7);
      if (piece.length < 2) continue;
      const [cx, cz] = centroid(piece), B = chunkB(cx, cz);
      strip(B, piece, 1.3, 0.45, hex('#3a7fb0'), F_WATER, 2, groundAt);
      const r = rngFor(cx, cz, 11);
      for (let k = 0; k < piece.length - 1; k++) {
        const a = piece[k], b = piece[k + 1];
        for (let j = 0; j < 3; j++) {
          if (r() < 0.5) continue;
          const t = r(), side = r() < 0.5 ? -1 : 1, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
          const x = a[0] + dx * t - dz / l * side * (1.8 + r() * 1.2), z = a[1] + dz * t + dx / l * side * (1.8 + r() * 1.2);
          const s = 0.25 + r() * 0.4, g = jit(hex('#8a8a82'), r, 0.12);
          box(B, frame(x, groundAt(x, z) - 0.1, z, r() * 3), -s, s, 0, s * 0.9, -s * 0.8, s * 0.8, g, g);
        }
      }
    }
    POIS.push({ n: 'Riacho', x: centroid(cp)[0], z: centroid(cp)[1], y: 3 });
  }
}
// continuação do riacho na faixa entre a R. Carlos Ferreira Pinto e a R. Eurycliders (passa por tubos de cimento)
if (CREEK2) {
  const cp = CREEK2;
  for (let i = 0; i < cp.length - 1; i += 5) {
    const piece = cp.slice(i, i + 6); if (piece.length < 2) continue;
    const [cx, cz] = centroid(piece), B = chunkB(cx, cz), r = rngFor(cx, cz, 12);
    strip(B, piece, 0.9, 0.45, hex('#3a7fb0'), F_WATER, 2, groundAt);
    for (let k = 0; k < piece.length - 1; k++) {
      const a = piece[k], b = piece[k + 1];
      for (let j = 0; j < 2; j++) {
        if (r() < 0.45) continue;
        const t = r(), side = r() < 0.5 ? -1 : 1, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = 1.25 + r() * 0.8;
        const x = a[0] + dx * t - dz / l * side * o, z = a[1] + dz * t + dx / l * side * o, sz = 0.2 + r() * 0.3, g = jit(hex('#8a8a82'), r, 0.12);
        box(B, frame(x, groundAt(x, z) - 0.1, z, r() * 3), -sz, sz, 0, sz * 0.9, -sz * 0.8, sz * 0.8, g, g);
      }
    }
  }
}
{ const cp = CREEK3;   // riozinho no terreno de árvores ao lado da casa 116
  const [cx, cz] = centroid(cp), B = chunkB(cx, cz), r = rngFor(cx, cz, 13);
  strip(B, cp, 0.85, 0.45, hex('#3a7fb0'), F_WATER, 2, groundAt);
  for (let k = 0; k < cp.length - 1; k++) { const a = cp[k], b = cp[k + 1];
    for (let j = 0; j < 2; j++) { if (r() < 0.4) continue; const t = r(), side = r() < 0.5 ? -1 : 1, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = 1.2 + r() * 0.8;
      const x = a[0] + dx * t - dz / l * side * o, z = a[1] + dz * t + dx / l * side * o, sz = 0.2 + r() * 0.3, g = jit(hex('#8a8a82'), r, 0.12);
      box(B, frame(x, groundAt(x, z) - 0.1, z, r() * 3), -sz, sz, 0, sz * 0.9, -sz * 0.8, sz * 0.8, g, g); } } }
// tubos de cimento (manilhas) com cabeceira de concreto
for (const c of (W.culverts || [])) {
  const B = chunkB(c.x, c.z), g = groundAt(c.x, c.z), yc = g + 0.55, T = frame(c.x, 0, c.z, c.a);
  const CON = hex('#a9a69d'), CON2 = hex('#8f8c84'), DARK = hex('#1c1f22'), n = 10, R0 = 0.62, R1 = 0.47, U0 = -0.35, U1 = 2.2;
  const ring = (k, r, u) => { const a = k / n * Math.PI * 2; return P(T, u, yc + Math.sin(a) * r, Math.cos(a) * r); };
  for (let k = 0; k < n; k++) {
    const a0 = ring(k, R0, U0), a1 = ring(k + 1, R0, U0), b1 = ring(k + 1, R0, U1), b0 = ring(k, R0, U1);
    B.quad(a0, a1, b1, b0, faceN(a0, a1, b1), k % 2 ? CON : CON2, F_PLAIN);                      // casca externa
    const i0 = ring(k, R1, U0), i1 = ring(k + 1, R1, U0), j1 = ring(k + 1, R1, U1), j0 = ring(k, R1, U1);
    B.quad(i0, i1, j1, j0, faceN(j0, j1, i1), DARK, F_PLAIN);                                       // interior escuro
    B.quad(a0, a1, i1, i0, N(T, -1, 0, 0), CON, F_PLAIN);                                           // borda da boca
  }
  { const cc = P(T, U1 - 0.05, yc, 0); for (let k = 0; k < n; k++) B.tri(cc, ring(k, R1, U1 - 0.05), ring(k + 1, R1, U1 - 0.05), N(T, -1, 0, 0), DARK, F_PLAIN); }
  B.quad(P(T, U0, yc - 0.3, -0.36), P(T, U1, yc - 0.3, -0.36), P(T, U1, yc - 0.3, 0.36), P(T, U0, yc - 0.3, 0.36), UP, hex('#2d5c7a'), F_PLAIN);  // fio d'água dentro
  // cabeceira de concreto em volta da boca
  const top = yc + 1.0, bot = g - 0.6;
  box(B, T, 0.15, 0.5, bot, top, -1.6, -R0, CON, CON2); box(B, T, 0.15, 0.5, bot, top, R0, 1.6, CON, CON2);
  box(B, T, 0.15, 0.5, yc + R0 - 0.05, top, -R0, R0, CON, CON2); box(B, T, 0.15, 0.5, bot, yc - R0 + 0.05, -R0, R0, CON, CON2);
  box(B, T, 0.1, 0.55, top, top + 0.12, -1.7, 1.7, hex('#bdb9ae'), CON2);
}

