// ---------------- câmera ligada: o personagem 3D fica com o rosto liso e sem óculos, para o vídeo aparecer limpo por cima ----------------
// Uma segunda malha por modelo (M.liso), feita na primeira vez: dentro da caixa do rosto (F.fe) cada vértice vai, só em z, para uma curva
// suave ajustada à própria cabeça — x e y não mudam, então o vídeo cai no mesmo lugar e o ajuste fino continua valendo. Desligou a câmera, volta a malha normal.
// Hastes dos óculos: caixa no repouso, medida a partir do centro do rosto em larguras do rosto (CARA_ROSTO) — [|x| mínimo, y0, y1, z0, z1, z a partir do qual troca a cor (antes disso é cabelo)]
const LISO_HASTE = { lucas3d: [[0.38, 0.04, 0.19, -0.03, 0.7], [0.38, -0.06, 0.12, -0.26, -0.1]], camila3d: [[0.34, 0.17, 0.29, 0.26, 0.9, 0.44]], manoel3d: [[0.34, 0.1, 0.25, 0.02, 0.7, 0.28]] };
function rostoLiso(M) {
  if (M.liso !== undefined) return M.liso; const F = cara3dRosto(M), RT = CARA_ROSTO[M.key]; if (!F || !RT) return (M.liso = null);
  const { nV, nT, IX, P, JI, JW, COL, UV } = M, [cx, cy, w] = RT, fe = F.fe, rr = (x, y) => ((x - fe[0]) * fe[2]) ** 2 + ((y - fe[1]) * fe[3]) ** 2;
  const cab = new Uint8Array(nV); for (let v = 0; v < nV; v++) { let s = 0; for (let i = 0; i < 4; i++) if (/Head|Eye/i.test(M.names[JI[v * 4 + i]])) s += JW[v * 4 + i]; cab[v] = s >= 128 ? 1 : 0; }
  // 1) relevo visto de frente, numa grade
  const NX = 26, NY = 32, gx = i => fe[0] + ((i + 0.5) / NX * 2 - 1) / fe[2], gy = j => fe[1] + ((j + 0.5) / NY * 2 - 1) / fe[3], H = new Float32Array(NX * NY).fill(-1e9);
  for (let t = 0; t < nT; t++) { const a = IX[t * 3], b = IX[t * 3 + 1], c = IX[t * 3 + 2]; if (!cab[a] || !cab[b] || !cab[c]) continue;
    const ax = P[a * 3], ay = P[a * 3 + 1], bx = P[b * 3], by = P[b * 3 + 1], qx = P[c * 3], qy = P[c * 3 + 1], D = (bx - ax) * (qy - ay) - (qx - ax) * (by - ay); if (D <= 1e-12) continue;   // só os virados para a frente
    const I = x => ((x - fe[0]) * fe[2] + 1) / 2 * NX - 0.5, J = y => ((y - fe[1]) * fe[3] + 1) / 2 * NY - 0.5;
    for (let j = Math.max(0, Math.ceil(J(Math.min(ay, by, qy)))); j <= Math.min(NY - 1, J(Math.max(ay, by, qy))); j++) for (let i = Math.max(0, Math.ceil(I(Math.min(ax, bx, qx)))); i <= Math.min(NX - 1, I(Math.max(ax, bx, qx))); i++) {
      const x = gx(i), y = gy(j), u = ((x - ax) * (qy - ay) - (qx - ax) * (y - ay)) / D, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D; if (u < 0 || v < 0 || u + v > 1) continue;
      H[j * NX + i] = Math.max(H[j * NX + i], P[a * 3 + 2] * (1 - u - v) + P[b * 3 + 2] * u + P[c * 3 + 2] * v); } }
  // 2) curva suave e simétrica que melhor acompanha a pele (nariz, óculos, cabelo e olhos pesam pouco)
  const base = (x, y) => { const a = (x - fe[0]) / w * 2, b = (y - cy) / w * 2, q = a * a; return [1, q, q * q, b, b * b, q * b, b * b * b]; }, A = [];
  let zm = -1e9; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (rr(gx(i), gy(j)) < 0.9 && H[j * NX + i] > -1e8) zm = Math.max(zm, H[j * NX + i]);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const z = H[j * NX + i], x = gx(i), y = gy(j); if (z > zm - 0.75 * w && rr(x, y) < 0.9) A.push([base(x, y), z / w]); }
  const N = 7; let K = new Float64Array(N); const val = (b, k) => { let s = 0; for (let i = 0; i < N; i++) s += b[i] * k[i]; return s; };
  for (let it = 0; it < 24; it++) { const G = Array.from({ length: N }, () => new Float64Array(N + 1));
    for (const [b, z] of A) { const e = z - val(b, K), p = it ? (e > 0 ? 0.42 : 0.58) / Math.max(0.01, Math.abs(e)) : 1; for (let r = 0; r < N; r++) { for (let c = 0; c < N; c++) G[r][c] += p * b[r] * b[c]; G[r][N] += p * b[r] * z; } }
    for (let r = 0; r < N; r++) G[r][r] += 1e-4 * A.length;
    for (let r = 0; r < N; r++) { let m = r; for (let q = r + 1; q < N; q++) if (Math.abs(G[q][r]) > Math.abs(G[m][r])) m = q; [G[r], G[m]] = [G[m], G[r]]; for (let q = 0; q < N; q++) if (q !== r) { const f = G[q][r] / G[r][r]; for (let c = r; c <= N; c++) G[q][c] -= f * G[r][c]; } }
    K = G.map((l, r) => l[N] / l[r]); }
  const S = (x, y) => val(base(x, y), K) * w;
  // 3) achata: sobra 4% do relevo, só para as camadas não brigarem; na borda do rosto volta à forma normal
  const P2 = P.slice(), NV = new Float32Array(nV * 4), mov = new Float32Array(nV), caixas = LISO_HASTE[M.key] || [], zo = caixas.length ? (caixas[0][4] - 0.22) * w : 1e9, el = w * 0.01;
  const escura = t => COL[t * 3] * 0.3 + COL[t * 3 + 1] * 0.59 + COL[t * 3 + 2] * 0.11 < 88;
  for (let v = 0; v < nV; v++) { if (!cab[v]) continue; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], r = rr(x, y); if (r > 1.1) continue; const s = S(x, y), d = z - s; if (d < -0.3 * w) continue;
    const oc = z > zo && d > 0.035 * w && Math.abs(y - cy - 0.1 * w) < 0.24 * w && Math.abs(x - cx) > 0.2 * w, k = oc ? 1 : (1 - sm01((r - 0.6) / 0.42)) * (1 - sm01((d / w - 0.2) / 0.15));   // muito à frente da curva = franja ou orelha: fica como está
     if (k <= 0) continue;
    P2[v * 3 + 2] = z + (s + d * 0.04 - z) * k; mov[v] = Math.abs(d) * k; const nx = -(S(x + el, y) - S(x - el, y)) / (2 * el), ny = -(S(x, y + el) - S(x, y - el)) / (2 * el), l = Math.hypot(nx, ny, 1); NV.set([nx / l, ny / l, 1 / l, k], v * 4); }
  // 4) hastes: os vértices soltos da pele vão para a média dos vizinhos, e o tubo some dentro da cabeça
  const na = v => { const X = (P[v * 3] - cx) / w, Y = (P[v * 3 + 1] - cy) / w, Z = P[v * 3 + 2] / w; return caixas.some(q => Math.abs(X) > q[0] && Y > q[1] && Y < q[2] && Z > q[3] && Z < q[4]); };
  const livre = new Uint8Array(nV); if (caixas.length) { for (let v = 0; v < nV; v++) livre[v] = cab[v] && na(v) && !(NV[v * 4 + 3] > 0.5) ? 1 : 0; for (let t = 0; t < nT; t++) if (!escura(t)) for (let r = 0; r < 3; r++) livre[IX[t * 3 + r]] = 0;
    const viz = new Map(); for (let t = 0; t < nT; t++) for (let r = 0; r < 3; r++) { const v = IX[t * 3 + r]; if (livre[v]) { if (!viz.has(v)) viz.set(v, new Set()); viz.get(v).add(IX[t * 3 + (r + 1) % 3]).add(IX[t * 3 + (r + 2) % 3]); } }
    for (let it = 0; it < 400; it++) for (const [v, L] of viz) for (let c = 0; c < 3; c++) { let s = 0; for (const u of L) s += P2[u * 3 + c]; P2[v * 3 + c] = c ? s / L.size : cx + (s / L.size - cx) * 0.97; } }
  // 5) cor: o que era óculos fica com a cor da pele mais perto
  let UV2 = UV; const C2 = COL.slice(); if (caixas.length) { const tro = [], pele = [], cen = t => [0, 1, 2].map(c => (P2[IX[t * 3] * 3 + c] + P2[IX[t * 3 + 1] * 3 + c] + P2[IX[t * 3 + 2] * 3 + c]) / 3);
    for (let t = 0; t < nT; t++) { const a = IX[t * 3], b = IX[t * 3 + 1], c = IX[t * 3 + 2]; if (!cab[a] || caixas[0][5] && (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3 < caixas[0][5] * w) continue; const y = (P[a * 3 + 1] - cy) / w, faixa = Math.abs(y - 0.1) < 0.26 && Math.min(P[a * 3 + 2], P[b * 3 + 2], P[c * 3 + 2]) > zo - 0.1 * w;
      if (livre[a] || livre[b] || livre[c] || escura(t) && (na(a) || na(b) || na(c)) || faixa && Math.max(mov[a], mov[b], mov[c]) > 0.035 * w) tro.push(t); else if (!escura(t) && Math.abs(y) < 0.5 && P[a * 3 + 2] > 0) pele.push([cen(t), t]); }
    if (UV) UV2 = UV.slice(); for (const t of tro) { const q = cen(t); let m = 1e9, k = -1; for (const [z, u] of pele) { const d = (q[0] - z[0]) ** 2 + (q[1] - z[1]) ** 2 + (q[2] - z[2]) ** 2; if (d < m) { m = d; k = u; } } if (k < 0) continue;
      for (let c = 0; c < 3; c++) C2[t * 3 + c] = COL[k * 3 + c]; if (UV) for (let c = 0; c < 2; c++) { const g = Math.round((UV[k * 6 + c] + UV[k * 6 + 2 + c] + UV[k * 6 + 4 + c]) / 3); UV2[t * 6 + c] = UV2[t * 6 + 2 + c] = UV2[t * 6 + 4 + c] = g; } } }
  // oval (sem vaga de textura na placa): encosta na curva lisa em vez de flutuar na frente do nariz
  const zl = F.zc.map((_, i) => { const x = F.cx + F.w * (i / F.n - 0.5); return S(x, cy) + 0.05 * w; });
  return (M.liso = Object.assign({}, M, { P: P2, UV: UV2, COL: C2, NV, zl, gpu: null }));
}
