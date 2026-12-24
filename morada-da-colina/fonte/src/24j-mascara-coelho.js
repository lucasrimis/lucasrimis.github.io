// ================= máscara de coelho: prêmio de quem acha os 28 ovos da Páscoa (20 coloridos + 8 dourados); vale até a Páscoa acabar =================
// Em cubinhos nos personagens cúbicos, realista nos 3D, na medida do rosto de cada um. Os outros jogadores veem (campo "mo" do jogador, 0 ou 1).
// Com a câmera ligada ela sai, para o rosto aparecer. Para ver sem achar os ovos: ?festa=mascara
const pqFalta = () => !PSQ.ovos || !PSQ.achou ? 99 : PSQ.ovos.length + OVOS_D - PSQ.achou.size;
const mascaraMinha = () => FESTA.id === 'pascoa' && (FESTA_URL === 'mascara' || pqFalta() <= 0);
function mascaraDe(p) { return FESTA.id === 'pascoa' && (p === player ? mascaraMinha() : p.mo === 1) && !caraKey(p); }

// ---- cúbicos: placa em meios-cubinhos na frente do rosto; o que salta para a frente (nariz, óculos, bigode) fica guardado atrás dela ----
const MASC_MED = new Map();
function mascaraMedida(head, sk) {
  let G = MASC_MED.get(head); if (G) return G; const yT = NT_GORRO_Y[sk] || 6, f = (x, y) => { let z = -99; for (const q of head) if (q.x0 <= x && q.x1 >= x && q.y0 <= y && q.y1 >= y) z = Math.max(z, q.z1); return z; };
  const L = []; for (let x = -2; x <= 2; x++) for (let y = 1; y < yT; y++) L.push(f(x, y)); L.sort((a, b) => a - b); const zs = L[Math.floor(L.length * 0.4)], frente = x => { let n = 0; for (let y = 0; y < yT; y++) if (f(x, y) >= zs - 1) n++; return n > yT * 0.5; };
  let x0 = -2, x1 = 2, y0 = 0; while (x0 > -9 && frente(x0 - 1)) x0--; while (x1 < 9 && frente(x1 + 1)) x1++; while (y0 > -4 && f(0, y0 - 1) >= zs - 1) y0--;
  const corte = []; for (const q of head) { if (q.z1 <= zs || q.y0 >= yT) corte.push(q); else if (q.z0 <= zs) corte.push(Object.assign({}, q, { z1: zs })); }
  MASC_MED.set(head, G = { corte, zs, x0, x1, y0, yT }); return G;
}
function mascaraPeca(X0, X1, H) {   // X em meios-cubinhos; y = 0 no queixo
  return vxPart('pqMasc' + [X0, X1, H].join('_'), b => {
    const m = (X0 + X1) / 2, W = (X1 - X0) / 2, ESC = hex('#241a22'), RS = hex('#f3a6b8'), RS2 = hex('#e8829c'), e0 = Math.max(2, Math.round(W * 0.3)), e1 = Math.max(e0 + 1, Math.round(W * 0.64)), y0 = Math.round(H * 0.5), y1 = Math.round(H * 0.76), s = Math.max(2, Math.round(W * 0.42)), sy = Math.round(H * 0.42);
    const canto = (x, y) => { const d = W + 1 - Math.abs(x - m), a = y + 1, c = H - y; return d + a < 2 || d + c < 2; }, pelo = (x, y) => (x * 5 + y * 3 + 90) % 7 ? NT_BRANCO : hex('#e6e0d6');
    const face = (x, y) => { const u = Math.abs(x - m); if (u > W || y < 0 || y > H - 1) return NT_OURO; if (u >= e0 && u <= e1 && y >= y0 && y <= y1) return y === y1 && u <= e0 + 0.5 ? NT_BRANCO : ESC; if (u > W * 0.62 && y >= y0 - 3 && y < y0 - 1) return RS; return pelo(x, y); };
    for (let x = X0 - 1; x <= X1 + 1; x++) for (let y = -1; y <= H; y++) if (!canto(x, y)) { b(x, x, y, y, 1, 2, face(x, y)); if (Math.abs(x - m) > W || y < 0) b(x, x, y, y, -1, 0, hex('#d9a93a')); }
    const c0 = Math.ceil(m - s), c1 = Math.floor(m + s), n0 = Math.ceil(m - 1), n1 = Math.floor(m + 1); b(c0, c1, 2, sy, 3, 3, pelo); b(c0 + 1, c1 - 1, 3, sy - 1, 4, 4, pelo);   // focinho, nariz, boca e dentes
    b(n0, n1, sy - 1, sy, 5, 5, RS2); b(c0 + 1, c1 - 1, 2, 2, 3, 3, ESC); b(n0, n1, 0, 2, 3, 3, hex('#fffdf4')); if (c1 - c0 > 4) b(Math.round(m), Math.round(m), 3, sy - 2, 4, 4, RS);
    for (const [k, l] of [[-1, 3], [1, 3]]) for (const y of [Math.round(H * 0.2), Math.round(H * 0.33)]) { const a = k < 0 ? c0 - l : c1 + 1; b(a, a + l - 1, y, y, 3, 3, hex('#8d8790')); }   // bigodes
  });
}
function mascaraVox(out, head, hd, sk) {
  const G = mascaraMedida(head, sk), i = out.findIndex(q => q[0] === head); if (i >= 0) out[i] = [G.corte, hd];
  const M = vX(hd, [0, G.y0, G.zs], [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5]); M.fundo = true; out.push([mascaraPeca(G.x0 * 2 - 1, G.x1 * 2 + 1, (G.yT - G.y0) * 2), M]); return G.corte;
}
function mascaraLonge(B, Th, fh) {   // boneco simples de quem está longe
  box(B, Th, 0.2, 0.25, 0, 0.36 + fh * 0.6, -0.22, 0.22, NT_BRANCO, NT_BRANCO); box(B, Th, 0.25, 0.3, 0.04, 0.16, -0.09, 0.09, NT_BRANCO, NT_BRANCO); box(B, Th, 0.3, 0.32, 0.13, 0.17, -0.03, 0.03, FT_ROSA, FT_ROSA); for (const s of [-0.11, 0.11]) box(B, Th, 0.25, 0.262, 0.19, 0.28, s - 0.045, s + 0.045, FT_PRETO, FT_PRETO);
}

// ---- 3D: casca lisa, pintada, com borda dourada; a curva passa por fora de tudo o que há no rosto do modelo (nariz, óculos, bigode) ----
function mascaraMolde(o) {   // V: vértices da cabeça em repouso; RT: medidas do rosto (CARA_ROSTO)
  const { grade, tufo, nv, V, RT } = o, f = nv > 1, [cx, cy, w, h] = RT, yo = RT[4] || cy + h * 0.1, yb = RT[5] || cy - h * 0.24, hw = w * 0.57, hh = h * 0.53, ym = cy + h * 0.0, TAU = Math.PI * 2;
  const ve = (yo - ym) / hh, vb = (yb - ym) / hh, vn = vb + (ve - vb) * 0.42, forma = (u, v) => -w * (0.4 * u * u + 0.1 * v * v) + w * 0.2 * Math.exp(-((u / 0.34) ** 2) - ((v - vn + 0.08) / 0.34) ** 2);
  let A = -1e9; for (const q of V) { const u = (q[0] - cx) / hw, v = (q[1] - ym) / hh; if (u * u + v * v < 0.92) A = Math.max(A, q[2] - forma(u, v)); } A += w * 0.025;
  const NU = f ? 88 : nv ? 44 : 20, NW = f ? 40 : nv ? 20 : 8, at = (u, v, d) => [cx + u * hw, ym + v * hh, A + forma(u, v) + d];
  const tinta = q => { const u = q.u, v = q.v, a = Math.abs(u); if (q.s > 0.94) return [222, 170, 58]; const e = ((a - 0.41) / 0.175) ** 2 + ((v - ve) / 0.2) ** 2;
    if (((a - 0.35) / 0.045) ** 2 + ((v - ve - 0.09) / 0.05) ** 2 < 1) return [250, 250, 250]; if (e < 1) return [30, 20, 28]; if (e < 1.55) return [236, 150, 174];
    if ((a / 0.13) ** 2 + ((v - vn) / 0.075) ** 2 < 1) return [228, 104, 138]; const y = vn - v; if (a < 0.022 && y > 0 && y < 0.2) return [150, 90, 104];
    if (a < 0.105 && y > 0.23 && y < 0.42) return a < 0.012 ? [190, 180, 170] : [255, 253, 244]; if (a < 0.3 && Math.abs(y - 0.2 + 0.5 * (a - 0.15) ** 2 * 4 - 0.03) < 0.025) return [150, 90, 104];
    const c = Math.exp(-(((a - 0.62) / 0.17) ** 2) - ((v - vn) / 0.17) ** 2) * 0.75, k = 0.96 + (ntR(Math.round(u * 40) * 31 + Math.round(v * 40) * 17 + 5000) - 0.5) * 0.05; return [246, 242, 235].map((x, i) => (x + ([242, 158, 180][i] - x) * c) * k); };
  grade(NU, NW + 3, (i, j) => { const a = i / NU * TAU, s = Math.max(0.004, Math.min(1, j / NW)), r = s * (1 + 0.05 * Math.cos(4 * a + Math.PI)), u = Math.sin(a) * r * (1 - 0.1 * Math.cos(a) * s), v = Math.cos(a) * r, k = Math.max(0, j - NW), g = k ? 1 + 0.03 * Math.sin(k / 3 * Math.PI) : 1; return { p: at(u * g, v * g, -w * 0.045 * k), c: [cx, ym, A - w], u, v, s: k ? 1 : s, g: 0 }; }, tinta);
  if (!nv) return;
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const P0 = [sd * 0.24, vn - 0.1 - k * 0.07], P1 = [sd * 0.98, vn + 0.1 - k * 0.17], n = f ? 10 : 5, ei = t => at(P0[0] + (P1[0] - P0[0]) * t, P0[1] + (P1[1] - P0[1]) * t - 0.05 * Math.sin(t * Math.PI), w * 0.09 * t); grade(4, n, (i, j) => { const t = j / n, c = ei(t), a = i / 4 * TAU, r = w * 0.006 * (1 - t * 0.7); return { p: [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r], c, g: 0 }; }, () => [120, 112, 118]); }
  if (f) for (let k = 0; k < 420; k++) { const a = ntR(k + 60) * TAU, s = 0.72 + ntR(k + 700) * 0.2, u = Math.sin(a) * s, v = Math.cos(a) * s; if (((Math.abs(u) - 0.41) / 0.26) ** 2 + ((v - ve) / 0.3) ** 2 < 1) continue; const n = [u * 0.7, v * 0.5, 0.75], l = Math.hypot(...n); tufo(at(u, v, 0), n.map(x => x / l), w * 0.035, 0, k); }   // pelinhos na testa e nas bochechas
}
