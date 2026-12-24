// ================= gorro de Papai Noel dos jogadores (só no Natal): em cubinhos nos personagens cúbicos, realista nos 3D =================
// ---- cúbicos: meios-cubinhos, na medida da cabeça de cada um; o cabelo que ficaria dentro do gorro é cortado para não atravessar ----
const NT_GORRO_Y = { kiko: 9, lucas: 7, camila: 7, manoel: 7, miguel: 7, carlos: 7, biblia: 7 };   // altura da barra em cubinhos, logo acima das sobrancelhas (o Morador: 6)
const NT_GORRO_MED = new Map();   // peça da cabeça -> { corte, medida }
function natalCorteCabeca(head, yb) {   // contorno da cabeça na altura da barra e a cabeça sem o cabelo dali para cima
  let G = NT_GORRO_MED.get(head);
  if (!G) { const e = [9, -9, 9, -9]; for (const q of head) if (q.y0 <= yb - 1 && q.y1 >= yb - 1) { e[0] = Math.min(e[0], q.x0); e[1] = Math.max(e[1], q.x1); e[2] = Math.min(e[2], q.z0); e[3] = Math.max(e[3], q.z1); }
    NT_GORRO_MED.set(head, G = { corte: head.filter(q => q.y0 < yb).map(q => q.y1 < yb ? q : Object.assign({}, q, { y1: yb - 1 })), e }); }
  return G;
}
function natalGorroVox(out, head, hd, sk, p) {
  if (FESTA.id) return festaChapeuVox(out, head, hd, sk, p); const yb = NT_GORRO_Y[sk] || 6, G = natalCorteCabeca(head, yb);
  const [x0, x1, z0, z1] = G.e, X0 = x0 * 2 - 2, X1 = x1 * 2 + 2, Z0 = z0 * 2 - 2, Z1 = z1 * 2 + 2, id = [X0, X1, Z0, Z1].join('_'), V2 = shade(NT_VERM, 0.86), V3 = shade(NT_VERM, 0.94), S2 = hex('#e2ded2'), S3 = hex('#eeeadf');
  const pano = (x, y, z) => { const r = (x * 7 + y * 5 + z * 11 + 900) % 9; return r === 0 ? V2 : r < 3 ? V3 : NT_VERM; }, pelo = (x, y, z) => { const r = (x * 5 + y * 3 + z * 7 + 900) % 7; return r === 0 ? S2 : r < 3 ? S3 : NT_BRANCO; };
  const base = vxPart('ntGorroB' + id, b => {
    const cam = (i, y0, y1, f) => { b(X0 + i, X1 - i, y0, y1, Z0 + i + 1, Z1 - i - 1, f); b(X0 + i + 1, X1 - i - 1, y0, y1, Z0 + i, Z1 - i, f); };
    cam(0, -1, 3, pelo); for (let k = 0; k < 6; k++) cam(1 + Math.round(k * 1.25), 4 + k * 2, 5 + k * 2, pano); });
  const meio = vxPart('ntGorroM', b => { b(-3, 3, -1, 2, -2, 2, pano); b(-2, 2, -1, 2, -3, 3, pano); b(-2, 2, 3, 7, -2, 2, pano); }), fim = vxPart('ntGorroF', b => { b(-2, 2, -1, 2, -1, 1, pano); b(-1, 1, -1, 5, -2, 2, pano); b(-1, 1, 6, 7, -1, 1, V2); });
  const pom = vxPart('ntGorroP', b => { b(-2, 2, -2, 2, -2, 2, pelo); b(-3, 3, -1, 1, -1, 1, pelo); b(-1, 1, -1, 1, -3, 3, pelo); b(-1, 1, -3, 3, -1, 1, pelo); });
  const i = out.findIndex(q => q[0] === head); if (i >= 0) out[i] = [G.corte, hd];
  const t = performance.now() / 1000, w = Math.min(1, (p.speed || 0) / 4), bal = Math.sin((p.walk || 0) * 2 + 0.6) * 0.16 * w + Math.sin(t * 1.9 + (p.x || 0)) * 0.03 - Math.min(0.7, (p.jy || 0) * 0.8);
  const M = vX(hd, [0, yb, 0], [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5]), cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, J1 = vX(M, [cx + 0.5, 14.5, cz], vRz(-1.05 - bal * 0.5)), J2 = vX(J1, [0, 6.5, 0], vMM(vRz(-1.15 - bal), vRx(bal * 0.5)));
  M.fundo = J1.fundo = J2.fundo = true; out.push([base, M], [meio, J1], [fim, J2], [pom, { fundo: true, R: vMM(M.R, vRz(-bal)), t: vX(J2, [0, 8.5, 0], NT_I).t }]);   // pompom sempre de pé
  return G.corte;
}
function natalGorroLonge(B, Th, fh, p) {   // boneco simples de quem está longe
  if (FESTA.id) { festaChapeuLonge(B, Th, fh, p); return; } const V = NT_VERM, W_ = NT_BRANCO; box(B, Th, -0.26, 0.25, 0.32 + fh, 0.45 + fh, -0.25, 0.25, W_, W_); box(B, Th, -0.23, 0.2, 0.45 + fh, 0.56 + fh, -0.22, 0.22, V, V); box(B, Th, -0.16, 0.13, 0.56 + fh, 0.68 + fh, -0.18, 0.13, V, V); box(B, Th, -0.09, 0.07, 0.58 + fh, 0.68 + fh, -0.31, -0.18, V, V); box(B, Th, -0.09, 0.07, 0.43 + fh, 0.58 + fh, -0.4, -0.26, W_, W_);
}
// ---- 3D: tecido com dobras, barra e pompom de pelúcia. A forma sai da malha de cada modelo (em repouso), por isso serve justo em cada cabeça e cabelo ----
// y: altura da barra na testa (fração do rosto, a partir do queixo); inc: quanto desce até a nuca; m: folga
const NT_G3D = { lucas3d: { y: 0.86 }, kiko3d: { y: 0.93 }, camila3d: { y: 0.93 }, carlos3d: { y: 0.93 }, miguel3d: { y: 0.9 }, manoel3d: { y: 0.93 }, biblia3d: { y: 0.93 } };
function natalGorro3dMalha(M, nv, masc) {   // nv: 2 = de pertinho, 1 = a alguns metros, 0 = longe
  const fino = nv > 1, med = nv === 1;
  const hj = M.id('Head'), RT = CARA_ROSTO[M.key]; if (hj < 0 || !RT) return null;
  const dentro = new Set(M.names.map((n, j) => /Head|Eye/i.test(n) ? j : -1).filter(j => j >= 0)), cfg = Object.assign({ y: 0.93, inc: 0.2, m: 0.035 }, NT_G3D[M.key]), yf = RT[1] - RT[3] / 2 + RT[3] * cfg.y, V = [];
  for (let v = 0; v < M.nV; v++) { let bw = 0, bj = -1; for (let i = 0; i < 4; i++) if (M.JW[v * 4 + i] > bw) { bw = M.JW[v * 4 + i]; bj = M.JI[v * 4 + i]; } if (dentro.has(bj)) V.push([M.P[v * 3], M.P[v * 3 + 1], M.P[v * 3 + 2]]); }
  let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; for (const q of V) if (q[1] > yf - RT[3] * 0.08) { xa = Math.min(xa, q[0]); xb = Math.max(xb, q[0]); za = Math.min(za, q[2]); zb = Math.max(zb, q[2]); }
  const cx = (xa + xb) / 2, cz = (za + zb) / 2, plano = z => yf - cfg.inc * (zb - z), NA = 36, NL = 14; let alto = 0; for (const q of V) alto = Math.max(alto, q[1] - plano(q[2]));
  // contorno da cabeça: raio por direção e altura (o maior dali para cima, para o tecido nunca entrar no cabelo)
  const raio = Array.from({ length: NL + 1 }, () => new Float32Array(NA)); for (const q of V) { const h = q[1] - plano(q[2]); if (h < -alto * 0.06) continue; const x = q[0] - cx, z = q[2] - cz, r = Math.hypot(x, z), a = Math.round((Math.atan2(x, z) / (2 * Math.PI) + 1) * NA) % NA, k = Math.max(0, Math.min(NL, Math.ceil(h / alto * NL))); raio[k][a] = Math.max(raio[k][a], r); }
  for (let k = NL - 1; k >= 0; k--) for (let a = 0; a < NA; a++) raio[k][a] = Math.max(raio[k][a], raio[k + 1][a]);
  for (const L of raio) for (let it = 0; it < 3; it++) { const c = L.slice(); for (let a = 0; a < NA; a++) { const p = c[(a + NA - 1) % NA], n = c[(a + 1) % NA]; L[a] = it ? Math.max(c[a], (p + 2 * c[a] + n) / 4) : Math.max(c[a], Math.min(p, n)); } }
  const R = raio[0].reduce((s, v) => s + v, 0) / NA, m = R * cfg.m * 2, rd = (k, ang) => { const f = ((ang / (2 * Math.PI) * NA) % NA + NA) % NA, i = Math.floor(f), g = f - i, L = raio[k]; return L[i] * (1 - g) + L[(i + 1) % NA] * g; };
  const pos = [], nor = [], cor = [], pes = [], ix = [], lim = (v, a, b) => Math.max(a, Math.min(b, v)), VM = hex('#b5171d'), PL = hex('#f1ede4');
  const v = (p, n, c, g) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); cor.push(lim(c[0], 0, 255), lim(c[1], 0, 255), lim(c[2], 0, 255)); pes.push(g); return pes.length - 1; };
  const grade = (NU, NW, f, tinta) => {   // superfície fechada em volta (NU) com normais lisas
    const G = []; for (let j = 0; j <= NW; j++) for (let i = 0; i < NU; i++) G.push(f(i, j));
    const at = (i, j) => G[lim(j, 0, NW) * NU + ((i % NU) + NU) % NU], b0 = pes.length;
    for (let j = 0; j <= NW; j++) for (let i = 0; i < NU; i++) { const a = at(i - 1, j).p, b = at(i + 1, j).p, c = at(i, j - 1).p, d = at(i, j + 1).p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = at(i, j); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(x => x / l);
      if (n[0] * (q.p[0] - q.c[0]) + n[1] * (q.p[1] - q.c[1]) + n[2] * (q.p[2] - q.c[2]) < 0) n = n.map(x => -x); v(q.p, n, tinta(q, i, j), q.g || 0); }
    for (let j = 0; j < NW; j++) for (let i = 0; i < NU; i++) { const a = b0 + j * NU + i, b = b0 + j * NU + (i + 1) % NU; ix.push(a, b, b + NU, a, b + NU, a + NU); } };
  // pelúcia: volume com ondulação miúda e tufos espetados para fora
  const tufo = (p, n, t, g, i) => { const a = ntR(i + 7) * 6.283, l = Math.hypot(n[0], n[2]) || 1, u = [n[2] / l, 0, -n[0] / l], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], c = PL.map(x => x * (0.86 + ntR(i + 3) * 0.16)), b = [0, 1, 2].map(k => u[k] * Math.cos(a) + w[k] * Math.sin(a)), q = [0, 1, 2].map(k => -u[k] * Math.sin(a) + w[k] * Math.cos(a));
    const f = s => [0, 1, 2].map(k => p[k] - n[k] * t * 0.25 + b[k] * t * 0.38 * s); ix.push(v(f(-1), n, c.map(x => x * 0.93), g), v(f(1), n, c.map(x => x * 0.93), g), v([0, 1, 2].map(k => p[k] + n[k] * t * 0.62 + q[k] * t * 0.75), n, c, g)); };
  const fim = () => ({ j: hj, R, n: pes.length, pos: new Float32Array(pos), nor: new Float32Array(nor), cor: new Uint8Array(cor.map(Math.round)), pes: new Float32Array(pes), ix: new Uint16Array(ix), S: new Float32Array(pes.length * 3), N: new Int8Array(pes.length * 3) });
  if (FESTA.id) { festaMolde({ grade, tufo, rd, plano, cx, cz, R, m, alto, NL, nv, sm: sm01, masc, V, RT }); return fim(); }   // chapéu das outras festas (24f)
  // tecido: sobe rente à cabeça, afina, dobra para o lado esquerdo e cai
  const T1 = alto + R * 0.16, nu = fino ? 36 : med ? 24 : 14, n1 = fino ? 12 : med ? 8 : 5, n2 = fino ? 20 : med ? 14 : 8, P0 = [cx, plano(cz) + T1, cz], esp = [];
  { let x = P0[0], y = P0[1], z = P0[2]; const N = 60, L = R * 2.35; for (let k = 0; k <= N; k++) { const s = k / N, a = 0.25 + 2.65 * sm01(s * 1.25); esp.push({ p: [x, y, z], d: [Math.sin(a), Math.cos(a), -0.1 * s], s }); x += Math.sin(a) * L / N * (a > 1.9 ? 0.75 : 1.12); y += Math.cos(a) * L / N; z -= 0.12 * L / N * s; } }
  const r1 = ang => Math.max(rd(NL, ang) + m, rd(0, ang) * 0.5);
  grade(nu, n1 + n2, (i, j) => { const ang = i / nu * 2 * Math.PI, sx = Math.sin(ang), cz_ = Math.cos(ang);
    if (j <= n1) { const s = j / n1, h = T1 * s, k = lim(Math.floor(h / alto * NL), 0, NL), base = rd(0, ang) + m, r = Math.max((h > alto ? 0 : rd(k, ang) + m), base + (Math.min(base, R * 0.62) - base) * s * s) + R * 0.016 * s * Math.sin(ang * 3 + s * 9), x = sx * r, z = cz_ * r; return { p: [cx + x, plano(cz + z * (1 - s)) + h, cz + z], c: [cx, plano(cz) + h * 0.6, cz], d: 0.5 + 0.5 * Math.sin(ang * 3 + s * 9), g: 0 }; }
    const s = (j - n1) / n2, e = esp[Math.round(s * 60)], r = R * (0.62 * (1 - s) ** 0.85 + 0.085) * (1 + 0.085 * Math.sin(s * 30 + ang * 2) * (1 - s * 0.6)), D = Math.hypot(e.d[0], e.d[1]), ux = e.d[1] / D, uy = -e.d[0] / D;   // anel perpendicular ao caminho
    return { p: [e.p[0] + ux * sx * r, e.p[1] + uy * sx * r, e.p[2] + cz_ * r], c: e.p, d: 0.5 + 0.5 * Math.sin(s * 30 + ang * 2), g: s * s }; },
  (q, i, j) => { const k = 0.8 + 0.2 * q.d + (ntR(i * 31 + j * 7) - 0.5) * 0.07; return VM.map(c => c * k); });
  const hb = R * 0.2, eb = R * 0.13, barra = (ang, w, k) => { const r = rd(0, ang) + m * 0.6 + eb * 0.15 + Math.cos(w) * eb * k, x = Math.sin(ang) * r, z = Math.cos(ang) * r; return [cx + x, plano(cz + z) + hb * 0.45 + Math.sin(w) * hb * k, cz + z]; };
  const nb = fino ? 72 : med ? 36 : 18, nw = fino ? 8 : med ? 6 : 4;
  grade(nb, nw, (i, j) => { const ang = i / nb * 2 * Math.PI, w = j / nw * 2 * Math.PI, k = 1 + (ntR(i * 13 + (j % nw) * 101) - 0.5) * (fino ? 0.2 : 0.08); return { p: barra(ang, w, k), c: barra(ang, w, 0), d: k, g: 0 }; }, (q, i, j) => { const k = 0.9 + (q.d - 1) * 0.5 + 0.05 * Math.sin(j / nw * 6.283); return PL.map(c => c * k); });
  const pc = esp[60].p, rp = R * 0.27, np = fino ? 18 : med ? 12 : 7, mp = fino ? 12 : med ? 8 : 5, pomo = (a, b, k) => [pc[0] + Math.sin(a) * Math.sin(b) * rp * k, pc[1] - rp * 0.55 + Math.cos(b) * rp * k, pc[2] + Math.cos(a) * Math.sin(b) * rp * k];
  grade(np, mp, (i, j) => { const k = 1 + (ntR(i * 17 + j * 57 + 900) - 0.5) * (j % mp ? 0.16 : 0); return { p: pomo(i / np * 6.283, j / mp * Math.PI, k), c: pomo(0, 0, 0), d: k, g: 1 }; }, q => PL.map(c => c * (0.92 + (q.d - 1) * 0.5)));
  if (nv) { const tt = fino ? 1 : 1.5; for (let i = 0; i < (fino ? 800 : 220); i++) { const a = ntR(i + 2000) * 6.283, w = -1.9 + ntR(i + 4000) * 3.8, p = barra(a, w, 1), c = barra(a, w, 0), l = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) || 1; tufo(p, [0, 1, 2].map(k => (p[k] - c[k]) / l), R * 0.075 * tt, 0, i); }
    for (let i = 0; i < (fino ? 260 : 70); i++) { const a = ntR(i + 6000) * 6.283, b = Math.acos(1 - 2 * ntR(i + 7000)), p = pomo(a, b, 1), c = pomo(a, b, 0); tufo(p, [0, 1, 2].map(k => (p[k] - c[k]) / rp), R * 0.085 * tt, 1, i + 900); } }
  return fim();
}
// malha do gorro na placa de vídeo, uma vez por modelo: pele com 2 ossos (0 = cabeça, 1 = ponta que balança), no mesmo formato do skinUpload
function natalGorroGpu(G) {
  const n = G.ix.length, buf = new ArrayBuffer(n * 20), F = new Float32Array(buf), Bb = new Int8Array(buf), U = new Uint8Array(buf), J = new Uint8Array(n * 8);
  for (let q = 0; q < n; q++) { const i = G.ix[q], k = i * 3, a = q * 5, c = q * 20 + 12, w = Math.round(G.pes[i] * 255);
    for (let r = 0; r < 3; r++) { F[a + r] = G.pos[k + r]; Bb[c + r] = Math.round(G.nor[k + r] * 126); U[c + 4 + r] = G.cor[k + r]; } U[c + 7] = F_PLAIN; J[q * 8 + 1] = 1; J[q * 8 + 4] = 255 - w; J[q * 8 + 5] = w; }
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW);
  const jvbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, jvbo); gl.bufferData(gl.ARRAY_BUFFER, J, gl.STATIC_DRAW); return { vbo, jvbo, n };
}
function natalGorro3d(B, M, p, o, ax, ay, az, f, gpuSk) {   // chamado no l3dDraw, com os ossos deste quadro prontos: segue o osso da cabeça
  const ce = CAM_EYE || [player.x, 0, player.z], d = Math.hypot(o[0] - ce[0], o[2] - ce[2]), nv = d < (gpuSk ? 8 : 4) && !LITE ? 2 : d < 14 ? 1 : 0, masc = mascaraDe(p), ch = 'gorro' + nv + FESTA.id + (masc ? 'M' : ''); if (M[ch] === undefined) M[ch] = natalGorro3dMalha(M, nv, masc); const G = M[ch]; if (!G) return;
  const D = M.D[G.j] || [1, 0, 0, 0, 1, 0, 0, 0, 1], J = M.J[G.j] || M.bp[G.j], b = M.bp[G.j], t = performance.now() / 1000, w = Math.min(1, (p.speed || 0) / 4), sx = G.R * (Math.sin((p.walk || 0) * 2) * 0.13 * w + Math.sin(t * 1.8) * 0.02), sz = G.R * (-0.3 * w + Math.cos((p.walk || 0) * 2) * 0.06 * w), sy = G.R * Math.min(0.8, (p.jy || 0) * 0.7);
  const L = Math.hypot(ax[0], ax[1], ax[2]) || 1, mat = [0, 1, 2].map(r => [0, 1, 2].map(c => -az[r] * D[c] + ay[r] * D[3 + c] + ax[r] * D[6 + c])), org = [0, 1, 2].map(r => o[r] + (-az[r] * J[0] + ay[r] * J[1] + ax[r] * J[2]) * f), { pos, nor, cor, pes, ix, S, N } = G;
  if (gpuSk) { if (!G.gpu) G.gpu = natalGorroGpu(G); const Q = p.gG || (p.gG = new Float32Array(24));
    for (let s = 0; s < 2; s++) for (let r = 0; r < 3; r++) { const m = mat[r], k = s * 12 + r * 4; Q[k] = m[0] * f; Q[k + 1] = m[1] * f; Q[k + 2] = m[2] * f; Q[k + 3] = org[r] + (m[0] * (s * sx - b[0]) + m[1] * (s * sy - b[1]) + m[2] * (s * sz - b[2])) * f; }
    SKINQ.push({ M: G, B: Q, f: 0 }); return; }
  for (let i = 0; i < G.n; i++) { const g = pes[i], k = i * 3, x = pos[k] - b[0] + sx * g, y = pos[k + 1] - b[1] + sy * g, z = pos[k + 2] - b[2] + sz * g; for (let r = 0; r < 3; r++) { const m = mat[r]; S[k + r] = org[r] + (m[0] * x + m[1] * y + m[2] * z) * f; N[k + r] = Math.round((m[0] * nor[k] + m[1] * nor[k + 1] + m[2] * nor[k + 2]) / L * 126); } }
  while (B.n + ix.length > B.cap) { B.cap *= 2; B._alloc(B.cap); }
  const F = B.f, Bb = B.b, U = B.u; for (let q = 0; q < ix.length; q++) { const k = ix[q] * 3, n = B.n++, a = n * 5, c = n * 20 + 12; F[a] = S[k]; F[a + 1] = S[k + 1]; F[a + 2] = S[k + 2]; Bb[c] = N[k]; Bb[c + 1] = N[k + 1]; Bb[c + 2] = N[k + 2]; U[c + 4] = cor[k]; U[c + 5] = cor[k + 1]; U[c + 6] = cor[k + 2]; U[c + 7] = F_PLAIN; }
}
