// ---------------- collision mask ----------------
const MR = 2;
const MW = Math.ceil((EX1 - EX0) * MR), MH = Math.ceil((EZ1 - EZ0) * MR);
const mcv = document.createElement('canvas'); mcv.width = MW; mcv.height = MH;
const mx = mcv.getContext('2d');
mx.setTransform(MR, 0, 0, MR, -EX0 * MR, -EZ0 * MR);
mx.fillStyle = '#000';
function maskRect(T, u0, u1, v0, v1) {
  const a = P(T, u0, 0, v0), b = P(T, u1, 0, v0), c = P(T, u1, 0, v1), d = P(T, u0, 0, v1);
  mx.beginPath(); mx.moveTo(a[0], a[2]); mx.lineTo(b[0], b[2]); mx.lineTo(c[0], c[2]); mx.lineTo(d[0], d[2]); mx.closePath(); mx.fill();
}
window.__pitchGoals = PITCH_GOALS; for (const [G, dir] of PITCH_GOALS) socGoalMask(G, dir);   // colisão dos gols do campo da ciclovia (desenhados antes da máscara existir)
function maskCircle(x, z, r) { mx.beginPath(); mx.arc(x, z, r, 0, Math.PI * 2); mx.fill(); }
for (const a of W.areas) if (a.t === 'water' || a.t === 'building') { mx.beginPath(); a.pts.forEach((p, i) => i ? mx.lineTo(p[0], p[1]) : mx.moveTo(p[0], p[1])); mx.closePath(); mx.fill(); }

// ---------------- houses ----------------
const isBarro = c => c[0] > c[1] + 35 && c[0] > c[2] + 45;   // cor de telha de barro
function roofTrim(T, W2o, D2o, yE, ridgeY, rr, col, hip) {   // testeira nas beiradas e cumeeira (só detalhe, perto do jogador), na cor do telhado escurecida
  const D = chunkD(T.o[0], T.o[2]), k = col.map(c => Math.round(c * 0.72)), kr = col.map(c => Math.round(c * 0.82));
  for (const s of [-1, 1]) box(D, T, -W2o, W2o, yE - 0.16, yE + 0.02, s * D2o - 0.035, s * D2o + 0.035, k, k);
  if (hip) for (const s of [-1, 1]) box(D, T, s * W2o - 0.035, s * W2o + 0.035, yE - 0.16, yE + 0.02, -D2o, D2o, k, k);
  box(D, T, -rr - 0.04, rr + 0.04, ridgeY - 0.03, ridgeY + 0.09, -0.09, 0.09, kr, kr);
  if (hip) for (const su of [-1, 1]) for (const sv of [-1, 1]) beam(D, P(T, su * W2o, yE + 0.02, sv * D2o), P(T, su * rr, ridgeY + 0.02, 0), 0.08, kr);
}
function gableRoof(B, T, w, d, H, rh, o, col, wallCol, rfl) {
  if (!rfl && isBarro(col)) { rfl = F_TELHA; roofTrim(T, w / 2 + o, d / 2 + o, H - o * rh / (d / 2), H + rh, w / 2 + o, col, false); }
  rfl = rfl || F_TEX;
  const p = (u, y, v) => P(T, u, y, v);
  const a = p(-w / 2 - o, H - o * rh / (d / 2), -d / 2 - o), b = p(w / 2 + o, H - o * rh / (d / 2), -d / 2 - o), c = p(w / 2 + o, H + rh, 0), dd = p(-w / 2 - o, H + rh, 0);
  B.quad(a, b, c, dd, faceN(a, b, c, true), col, rfl);
  const e = p(-w / 2 - o, H - o * rh / (d / 2), d / 2 + o), f = p(w / 2 + o, H - o * rh / (d / 2), d / 2 + o);
  B.quad(e, f, c, dd, faceN(e, f, c, true), col, rfl);
  B.tri(p(-w / 2, H, -d / 2), p(-w / 2, H, d / 2), p(-w / 2, H + rh, 0), N(T, -1, 0, 0), wallCol, F_PLAIN);
  B.tri(p(w / 2, H, -d / 2), p(w / 2, H + rh, 0), p(w / 2, H, d / 2), N(T, 1, 0, 0), wallCol, F_PLAIN);
}
function hipRoof(B, T, w, d, H, rh, o, col, rfl) {
  if (!rfl && isBarro(col)) { rfl = F_TELHA; const W2 = w / 2 + o, D2 = d / 2 + o; roofTrim(T, W2, D2, H - 0.15, H + rh, Math.max(0, W2 - D2), col, true); }
  rfl = rfl || F_TEX;
  const p = (u, y, v) => P(T, u, y, v);
  const W2 = w / 2 + o, D2 = d / 2 + o, rr = Math.max(0, W2 - D2), y0 = H - 0.15;
  const r0 = p(-rr, H + rh, 0), r1 = p(rr, H + rh, 0);
  const c00 = p(-W2, y0, -D2), c10 = p(W2, y0, -D2), c11 = p(W2, y0, D2), c01 = p(-W2, y0, D2);
  B.quad(c00, c10, r1, r0, faceN(c00, c10, r1, true), col, rfl);
  B.quad(c11, c01, r0, r1, faceN(c11, c01, r0, true), col, rfl);
  B.tri(c10, c11, r1, faceN(c10, c11, r1, true), col, rfl);
  B.tri(c01, c00, r0, faceN(c01, c00, r0, true), col, rfl);
}
function wallFeat(B, T, u0, u1, y0, y1, vf, sg, col) {
  const e = 0.04 * sg;
  B.quad(P(T, u0, y0, vf + e), P(T, u1, y0, vf + e), P(T, u1, y1, vf + e), P(T, u0, y1, vf + e), N(T, 0, 0, sg), col, F_PLAIN);
}
function sideFeat(B, T, v0, v1, y0, y1, uf, sg, col) {
  const e = 0.04 * sg;
  B.quad(P(T, uf + e, y0, v0), P(T, uf + e, y0, v1), P(T, uf + e, y1, v1), P(T, uf + e, y1, v0), N(T, sg, 0, 0), col, F_PLAIN);
}
const GLASS = hex('#2c3f58'), GLASS2 = hex('#3d5675'), SILL = hex('#f4f1ea'), DOOR = hex('#7a4b2a'), GARAGE = hex('#8d939b'), WALLGRAY = hex('#c9c5bb'), STONE = hex('#9b968b');
function cornersH(T, w, d) { const hs = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]].map(([u, v]) => { const p = P(T, u, 0, v); return groundAt(p[0], p[2]); }); return [Math.min(...hs), Math.max(...hs)]; }
// ================= bueiros: grelha de ferro na sarjeta e boca de lobo com tampa de concreto (como nas fotos) =================
// Ficam na beira das ruas, alternando os lados, longe dos cruzamentos. À noite os ratos saem de um bueiro e correm até o próximo.
const BUEIROS = [], RLINKS = [];
{
  const roadArc = r => { const c = [0]; for (let i = 1; i < r.pts.length; i++) c.push(c[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1])); return c; };
  const atS = (r, C, s) => { let i = 1; while (i < C.length - 1 && C[i] < s) i++; const a = r.pts[i - 1], b = r.pts[i], L = C[i] - C[i - 1] || 1, q = Math.max(0, Math.min(1, (s - C[i - 1]) / L)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return { x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, ux, uz }; };
  const onOther = (r, x, z) => {   // perto de outra rua (cruzamento): não põe bueiro
    const L = roadGrid.get(Math.floor(x / RG) * 100003 + Math.floor(z / RG)) || [];
    for (const [a, b, reach] of L) { if (r.pts.includes(a) || r.pts.includes(b)) continue; const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); if (Math.hypot(x - a[0] - dx * q, z - a[1] - dz * q) < reach + 6) return true; }
    return false; };
  const IRON = hex('#4a3d33'), HOLE = hex('#0d0c0b'), LID = hex('#e6e3da'), LID2 = hex('#d2cec4');
  let ri = 0;
  for (const r of W.roads) {
    ri++; if (r.t === 'footway' || r.dirt || !(r.sw > 0)) continue;
    const C = roadArc(r), Ltot = C[C.length - 1]; if (Ltot < 30) continue;
    const list = [];
    for (let s = 12 + (ri * 7.3) % 20, k = 0; s < Ltot - 12; s += 48 + ((ri * 13 + k * 7) % 17), k++) {
      const p = atS(r, C, s), side = (k + ri) % 2 ? 1 : -1, nx = -p.uz * side, nz = p.ux * side;   // n: aponta da rua para a calçada
      const gx = p.x + nx * (r.h - 0.3), gz = p.z + nz * (r.h - 0.3);
      if (onOther(r, gx, gz)) continue;
      const type = srand(Math.floor(gx), Math.floor(gz)) < 0.55 ? 'grelha' : 'boca', B = chunkB(gx, gz), y = roadY(gx, gz);
      const T = { o: type === 'boca' ? [gx - nx * 0.0, y, gz - nz * 0.0] : [gx, y, gz], ax: [p.ux, 0, p.uz], ay: [0, 1, 0], az: [nx, 0, nz] };   // u ao longo da rua, v para a calçada
      if (type === 'grelha') {
        const yy = 0.186; B.quad(P(T, -0.5, yy, -0.24), P(T, 0.5, yy, -0.24), P(T, 0.5, yy, 0.24), P(T, -0.5, yy, 0.24), UP, HOLE, F_PLAIN);
        for (let i = 0; i <= 6; i++) { const v = -0.24 + i * 0.08; B.quad(P(T, -0.5, yy + 0.004, v - 0.018), P(T, 0.5, yy + 0.004, v - 0.018), P(T, 0.5, yy + 0.004, v + 0.018), P(T, -0.5, yy + 0.004, v + 0.018), UP, IRON, F_PLAIN); }
        for (const u of [-0.5, -0.02, 0.46]) B.quad(P(T, u, yy + 0.006, -0.26), P(T, u + 0.05, yy + 0.006, -0.26), P(T, u + 0.05, yy + 0.006, 0.26), P(T, u, yy + 0.006, 0.26), UP, IRON, F_PLAIN);
      } else {   // boca de lobo: fenda escura na beira e tampa branca de concreto na calçada
        const v0 = 0.3, yS = SW_Y;   // a fenda fica no meio-fio (entre o asfalto e a calçada) e a tampa em cima da calçada
        B.quad(P(T, -0.65, AS_Y + 0.005, v0 - 0.01), P(T, 0.65, AS_Y + 0.005, v0 - 0.01), P(T, 0.65, SW_Y - 0.01, v0 - 0.01), P(T, -0.65, SW_Y - 0.01, v0 - 0.01), [-nx, 0, -nz], HOLE, F_PLAIN);
        box(B, T, -0.68, 0.68, yS - 0.02, yS + 0.1, v0 + 0.02, v0 + 0.9, LID, LID);
        box(B, T, -0.62, 0.62, yS + 0.1, yS + 0.13, v0 + 0.36, v0 + 0.46, LID2, LID2);
      }
      const b = { x: gx, z: gz, s, side, ux: p.ux, uz: p.uz, nx, nz, type, r };
      list.push(b); BUEIROS.push(b);
    }
    for (let i = 0; i + 1 < list.length; i++) {   // ratos andam de um bueiro ao próximo da mesma rua, pela beira (às vezes atravessando)
      const A = list[i], Bb = list[i + 1]; if (Bb.s - A.s > 75) continue;
      RLINKS.push({ A, B: Bb, r, C, len: Bb.s - A.s, id: RLINKS.length });
    }
  }
  // caminho do rato: segue a rua pela beira, do lado do bueiro de saída, e no fim vai até o bueiro de chegada
  for (const L of RLINKS) {
    const pts = [], n = Math.max(2, Math.ceil(L.len / 3));
    for (let k = 0; k <= n; k++) { const s = L.A.s + (L.B.s - L.A.s) * k / n, p = atS(L.r, L.C, s), side = k === n ? L.B.side : L.A.side, off = L.r.h - 0.3;
      pts.push([p.x - p.uz * side * off, p.z + p.ux * side * off]); }
    if (L.A.side !== L.B.side) { const last = pts[pts.length - 1], p = atS(L.r, L.C, L.B.s - 4); pts.splice(pts.length - 1, 0, [p.x - p.uz * L.A.side * (L.r.h - 0.3), p.z + p.ux * L.A.side * (L.r.h - 0.3)], [p.x - p.uz * L.B.side * (L.r.h - 0.3), p.z + p.ux * L.B.side * (L.r.h - 0.3)]); }
    const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    L.pts = pts; L.acc = acc; L.L = acc[acc.length - 1]; L.mx = (L.A.x + L.B.x) / 2; L.mz = (L.A.z + L.B.z) / 2;
    delete L.C;
  }
}
window.__bueiros = BUEIROS; window.__rlinks = RLINKS;
// ================= casas v2: geradas por regras (perfis, peças e "pedreiro") =================
// Cada casa sai sempre igual (semente da casa), para todo mundo. Perfis: 0 casa antiga, 1 sobrado, 2 moderna, 3 autoconstrução.
// Texturas (tijolo, pedra, losango, telha, lâminas, grade, pastilha, tábuas) são desenhadas no shader: quase não somam geometria.
// O que é fino (molduras, grades, peitoris, antenas, relógio de luz) vai para chunkD, que só aparece perto do jogador.
const ESTILO_REF = !/[?&]estilo=classico/.test(location.search) && (() => { try { return localStorage.getItem('mdc_estilo') !== 'classico'; } catch (e) { return true; } })();   // estilo refinado (contornos, cantos escurecidos, cores mais coesas) é o padrão
const CASAS2 = !/casas=antigas/.test(location.search), GATES2 = [], HOUSE_WALLS = [];   // ?casas=antigas mostra o gerador antigo
const F_TIJOLO = 231, F_PEDRA = 232, F_LOSANGO = 233, F_TELHA = 234, F_LAMINA = 235, F_GRADE = 236, F_GRADEQ = 237, F_JANELA = 238, F_REBOCO = 239, F_PASTILHA = 240, F_TABUA = 241;
function winFrac(h) {   // parte das janelas com luz acesa conforme a hora
  if (h >= 17.3 && h < 19) return 0.55 * (h - 17.3) / 1.7;
  if (h >= 19 && h < 22) return 0.55;
  if (h >= 22) return 0.55 - 0.3 * (h - 22) / 2;
  if (h < 5) return 0.25 - 0.13 * h / 5;
  if (h < 6.5) return 0.3 * (1 - (h - 5) / 1.5);
  return 0;
}
const HX = a => a.map(hex);
const CV2 = {
  wall: [HX(['#f3e3ad', '#f2cf7e', '#efe6d3', '#ecc4a3', '#d8e6cc', '#f4f1ea', '#e7d6e2', '#cfe2ea', '#f0d9a0']),
         HX(['#f2ede2', '#eadcc2', '#f6f3ec', '#e8d3b0', '#dcc8a6', '#d2dcd8', '#f0e0c8', '#e9e2cf']),
         HX(['#f4f4f1', '#dedcd6', '#c9cbca', '#8d9296', '#ece5d8', '#686d72', '#f1ebe0']),
         HX(['#cdc8bc', '#e8e2d2', '#d9cfb4', '#cfd6c9', '#e6d8c0', '#bdb8ac'])],
  roof: HX(['#b5532f', '#a4492b', '#c0643a', '#93412a', '#b8603e']),
  metal: HX(['#4a3a30', '#8a8f96', '#2b2d30', '#f2f2ee', '#3c4a3e', '#6b4428']),
  wood: HX(['#7a4a2a', '#6a3f24', '#8a5a36', '#5a3a22']),
  muroCor: HX(['#4f8a45', '#b5674a', '#5b7fa6', '#9a9d9f', '#e3c35a', '#3f6d4a']),
  pedra: HX(['#9c9a94', '#b9a98a', '#a39d90', '#8d8a84']),
  losango: HX(['#c79f76', '#b98d68', '#cdb08e']),
  pastilha: HX(['#b8c4c8', '#c8b9a8', '#9fb3bd', '#d1c6b4']),
  tijolo: hex('#b5643f'), reboco: hex('#a9a69d'), sill: hex('#f1eee6'), white: hex('#f4f2ec'), dark: hex('#2a2b2e'), concrete: hex('#bdb8ad'),
  blue: hex('#2f6fb4'), blue2: hex('#4386cc'), leaf: HX(['#3d7f35', '#4c8c3a', '#5a9a40', '#2f6c33']), ceram: hex('#a3523a'),
};
// ---- muro contínuo ("maleável"): uma faixa só que segue a linha do terreno ponto a ponto (cantos em esquadro calculado,
// textura e pingadeira contínuas). Em ladeira o topo desce/sobe em degraus, com um pilar em cada degrau.
// pts: linha do muro [[x,z]...]; pTop/pBot: topo e base desejados de cada trecho (pts[j]→pts[j+1]). Devolve os degraus.
function wallSteps(pts, pTop, pBot) {
  const steps = []; let cur = null, acc = 0;
  for (let j = 0; j < pts.length - 1; j++) { const L = Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]);
    if (cur && (Math.abs(pTop[j] - cur.ref) > 0.85 || (Math.abs(pTop[j] - cur.ref) > 0.3 && acc >= 1.5))) { steps.push(cur); cur = null; }
    if (!cur) { cur = { j0: j, j1: j, ref: pTop[j], top: pTop[j], bot: pBot[j] }; acc = 0; }
    cur.j1 = j; cur.top = Math.max(cur.top, pTop[j]); cur.bot = Math.min(cur.bot, pBot[j]); acc += L; }
  if (cur) steps.push(cur);
  for (const st of steps) st.top = Math.ceil(st.top * 20) / 20;
  return steps;
}
function wallRibbon(B, pts0, pTop, pBot, o) {
  // limpa pontos repetidos (mantendo os valores do trecho seguinte)
  const pts = [pts0[0]], T_ = [], B_ = []; for (let j = 0; j < pts0.length - 1; j++) { const q = pts0[j + 1], p = pts[pts.length - 1]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue; pts.push(q); T_.push(pTop[j]); B_.push(pBot[j]); }
  if (pts.length < 2) return null;
  const n = pts.length - 1, ext = o.ext === undefined ? 0.1 : o.ext;
  { const a = pts[0], b = pts[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); pts[0] = [a[0] - (b[0] - a[0]) / l * ext, a[1] - (b[1] - a[1]) / l * ext];
    const c = pts[n], d = pts[n - 1], m = Math.hypot(c[0] - d[0], c[1] - d[1]); pts[n] = [c[0] + (c[0] - d[0]) / m * ext, c[1] + (c[1] - d[1]) / m * ext]; }
  const dir = [], nor = []; for (let j = 0; j < n; j++) { const dx = pts[j + 1][0] - pts[j][0], dz = pts[j + 1][1] - pts[j][1], l = Math.hypot(dx, dz) || 1; dir.push([dx / l, dz / l]); nor.push([-dz / l, dx / l]); }
  const mit = []; for (let k = 0; k <= n; k++) { const n1 = nor[Math.max(0, k - 1)], n2 = nor[Math.min(n - 1, k)]; let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz);
    if (ml < 1e-3) { mit.push(n2); continue; } mx /= ml; mz /= ml; const c = mx * n2[0] + mz * n2[1], sc = 1 / Math.max(0.5, c); mit.push([mx * sc, mz * sc]); }
  const steps = wallSteps(pts, T_, B_), half = o.half || 0.1, ch = 0.13, col = o.col, fl = o.fl, cap = o.cap;
  const at = (k, w) => [pts[k][0] + mit[k][0] * w, pts[k][1] + mit[k][1] * w];
  // pontos no meio de um trecho reto não precisam de quadro próprio (menos peças, mesmo desenho)
  const keep = new Uint8Array(n + 1).fill(1); for (let k = 1; k < n; k++) { const d1 = dir[k - 1], d2 = dir[k]; if (Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) < 0.004 && d1[0] * d2[0] + d1[1] * d2[1] > 0) keep[k] = 0; }
  for (const st of steps) { keep[st.j0] = 1; keep[st.j1 + 1] = 1; }
  for (const st of steps) { const t = st.top, b = st.bot, ks = []; for (let k = st.j0; k <= st.j1 + 1; k++) if (keep[k]) ks.push(k);
    for (let q = 0; q < ks.length - 1; q++) { const k0 = ks[q], k1 = ks[q + 1], nn = nor[k0], L0 = at(k0, half), L1 = at(k1, half), R0 = at(k0, -half), R1 = at(k1, -half);
      B.quad([L0[0], b, L0[1]], [L1[0], b, L1[1]], [L1[0], t, L1[1]], [L0[0], t, L0[1]], [nn[0], 0, nn[1]], col, fl);
      B.quad([R1[0], b, R1[1]], [R0[0], b, R0[1]], [R0[0], t, R0[1]], [R1[0], t, R1[1]], [-nn[0], 0, -nn[1]], col, fl);
      if (o.band) { const sd = o.band.side, w = half + 0.012, P0 = at(k0, sd * w), P1 = at(k1, sd * w); B.quad([P0[0], t - 0.32, P0[1]], [P1[0], t - 0.32, P1[1]], [P1[0], t - 0.16, P1[1]], [P0[0], t - 0.16, P0[1]], [sd * nn[0], 0, sd * nn[1]], o.band.col, F_PLAIN); }
      // pingadeira (um pouco mais larga, por cima)
      const cL0 = at(k0, ch), cL1 = at(k1, ch), cR0 = at(k0, -ch), cR1 = at(k1, -ch), t2 = t + 0.05;
      B.quad([cL0[0], t2, cL0[1]], [cL1[0], t2, cL1[1]], [cR1[0], t2, cR1[1]], [cR0[0], t2, cR0[1]], UP, cap, F_PLAIN);
      B.quad([cL0[0], t, cL0[1]], [cL1[0], t, cL1[1]], [cL1[0], t2, cL1[1]], [cL0[0], t2, cL0[1]], [nn[0], 0, nn[1]], cap, F_PLAIN);
      B.quad([cR1[0], t, cR1[1]], [cR0[0], t, cR0[1]], [cR0[0], t2, cR0[1]], [cR1[0], t2, cR1[1]], [-nn[0], 0, -nn[1]], cap, F_PLAIN);
      B.quad([cL0[0], t - 0.002, cL0[1]], [cR0[0], t - 0.002, cR0[1]], [cR1[0], t - 0.002, cR1[1]], [cL1[0], t - 0.002, cL1[1]], [0, -1, 0], cap, F_PLAIN); }
    // pontas do degrau: tampa de lado (atrás do pilar ou no fim do muro)
    for (const [k, sg] of [[st.j0, -1], [st.j1 + 1, 1]]) { const d = dir[Math.min(n - 1, Math.max(0, k - (sg > 0 ? 1 : 0)))], A = at(k, ch), Bq = at(k, -ch), Ah = at(k, half), Bh = at(k, -half);
      B.quad([Ah[0], b, Ah[1]], [Bh[0], b, Bh[1]], [Bh[0], t, Bh[1]], [Ah[0], t, Ah[1]], [sg * d[0], 0, sg * d[1]], col, fl);
      B.quad([A[0], t, A[1]], [Bq[0], t, Bq[1]], [Bq[0], t + 0.05, Bq[1]], [A[0], t + 0.05, A[1]], [sg * d[0], 0, sg * d[1]], cap, F_PLAIN); } }
  // pilar em cada troca de degrau
  for (let s_ = 1; s_ < steps.length; s_++) { const A = steps[s_ - 1], Bs = steps[s_], k = Bs.j0, d = dir[Math.min(n - 1, k)], an = Math.atan2(d[1], d[0]), T = frame(pts[k][0], 0, pts[k][1], an), top = Math.max(A.top, Bs.top) + 0.12, bot = Math.min(A.bot, Bs.bot);
    box(B, T, -0.18, 0.18, bot, top, -0.18, 0.18, cap, o.pil || col, o.pilFl || fl); box(B, T, -0.21, 0.21, top, top + 0.06, -0.21, 0.21, cap, cap); }
  return { steps, pts };
}
function houseV2(h) {
  let HW_GATE = null, HW_FS = null;
  const [cx, cz, w, d, ang, floors, , , pool, px, pz, pw, pd, face, seed] = h;
  const CAUD = Math.hypot(cx - 198.4, cz + 284.6) < 1.5;   // casa do Caudinho: portãozinho e porta da frente são desenhados a cada quadro (abrem quando ele entra/sai)
  const hf = h[15] || 0, setb0 = h[16] || 3, condo = (hf & 32) !== 0;
  const r = rngFor(cx, cz, seed * 3 + 11), pick = a => a[Math.floor(r() * a.length) % a.length], ch = p => r() < p;
  const B = chunkB(cx, cz), D = chunkD(cx, cz);
  const Ta = frame(cx, 0, cz, ang), [hmin, hmax0] = cornersH(Ta, w, d), hmax = h.S !== undefined ? h.S : hmax0;
  const sg0 = (Math.cos(face) * Ta.az[0] + Math.sin(face) * Ta.az[2]) > 0 ? 1 : -1, A = sg0 > 0 ? ang : ang + Math.PI;
  const T0 = frame(cx, 0, cz, A), T = frame(cx, hmax + 0.05, cz, A), W2 = w / 2, D2 = d / 2, T0_ = T0;   // frente sempre em +v
  // recuo de verdade: mede da frente da casa até onde começa a calçada (o dado do mapa às vezes passa da calçada e o muro ia parar na rua)
  let setb = setb0;
  { let eff = 1e9; for (const uu of [-W2 * 0.85, 0, W2 * 0.85]) for (let t = -0.2; t < setb0 + 2; t += 0.1) { const p = P(T0, uu, 0, D2 + t), rs = roadSurf(p[0], p[2]); if (rs && rs.e <= 0 && !rs.foot) { eff = Math.min(eff, t); break; } }
    if (eff < setb0 + 0.15) { setb = Math.max(0.5, eff - 0.2); (window.__clamp = window.__clamp || []).push([cx, cz, +setb0.toFixed(1), +setb.toFixed(1)]); } }
  let effD = 1e9; for (const uu of [-W2 * 0.85, 0, W2 * 0.85]) for (let t = -0.2; t < 14; t += 0.1) { const p = P(T0, uu, 0, D2 + t), rs = roadSurf(p[0], p[2]); if (rs && rs.e <= 0 && !rs.foot) { effD = Math.min(effD, t); break; } }
  const noMuro = effD < 0.9;   // casa colada na calçada de verdade: sem muro na frente
  const fl2 = floors >= 2, H = floors * 3.0;
  // ---- perfil (com um pouco de "cara de rua": casas vizinhas tendem ao mesmo tipo)
  const zr = srand(Math.floor(cx / 70) + 400, Math.floor(cz / 70) + 800), q = r();
  const prof = condo ? (zr < 0.5 ? 1 : 2) : !fl2 ? (q < 0.45 + zr * 0.25 ? 0 : q < 0.78 ? 3 : 2) : (q < 0.46 ? 1 : q < 0.72 ? 2 : 3);
  const wall = jit(pick(CV2.wall[prof]), r, 0.025), rcol = jit(pick(CV2.roof), r, 0.05);
  const gcol = pick(CV2.metal), fcol = prof === 2 ? CV2.dark : prof === 0 ? (ch(0.6) ? pick(CV2.wood) : CV2.white) : prof === 3 ? hex('#a4a8ad') : CV2.white;
  const accent = prof === 2 ? (ch(0.5) ? hex('#3b3f44') : pick(CV2.wood)) : wall;
  const raw = prof === 3 && ch(0.35);   // reboco sem pintura
  const wallC = raw ? CV2.reboco : wall, wallF = raw ? F_REBOCO : F_PLAIN;
  // ---- faces: frame com u ao longo da parede, v para fora, y a partir do chão da casa
  const FF = k => { const a = A + [0, Math.PI, -Math.PI / 2, Math.PI / 2][k], o = k === 0 ? P(T, 0, 0, D2) : k === 1 ? P(T, 0, 0, -D2) : k === 2 ? P(T, W2, 0, 0) : P(T, -W2, 0, 0); const F = frame(o[0], o[1], o[2], a); return F; };
  const half = k => k < 2 ? W2 : D2;
  const qv = (Bt, F, u0, u1, y0, y1, v, col, fl) => Bt.quad(P(F, u0, y0, v), P(F, u1, y0, v), P(F, u1, y1, v), P(F, u0, y1, v), N(F, 0, 0, 1), col, fl || F_PLAIN);
  const slab = (Bt, F, u0, u1, y0, y1, v0, v1, col, col2, fl) => {   // caixa sem fundo e sem costas (encostada na parede)
    fl = fl || F_PLAIN; col2 = col2 || col; const p = (u, y, v) => P(F, u, y, v);
    Bt.quad(p(u0, y1, v0), p(u1, y1, v0), p(u1, y1, v1), p(u0, y1, v1), N(F, 0, 1, 0), col, fl);
    Bt.quad(p(u0, y0, v1), p(u1, y0, v1), p(u1, y1, v1), p(u0, y1, v1), N(F, 0, 0, 1), col2, fl);
    Bt.quad(p(u0, y0, v0), p(u0, y0, v1), p(u0, y1, v1), p(u0, y1, v0), N(F, -1, 0, 0), col2, fl);
    Bt.quad(p(u1, y0, v0), p(u1, y1, v0), p(u1, y1, v1), p(u1, y0, v1), N(F, 1, 0, 0), col2, fl);
  };
  const winC = tv => [Math.floor(r() * 250), tv ? 255 : Math.floor(r() * 200), Math.floor(r() * 255)];
  // ---- base, barrado e corpo
  box(B, T, -W2 - 0.15, W2 + 0.15, hmin - hmax - 0.6, 0, -D2 - 0.15, D2 + 0.15, STONE, STONE);
  const pl = prof === 3 ? [hex('#8f8c85'), F_PLAIN] : ch(0.45) ? [pick(CV2.pedra), F_PEDRA] : prof === 1 && ch(0.4) ? [pick(CV2.pastilha), F_PASTILHA] : [jit(wall, r, 0.0).map(c => Math.round(c * 0.8)), F_PLAIN];
  const plH = 0.35 + (prof === 3 ? 0.25 : r() * 0.5);
  box(B, T, -W2 - 0.03, W2 + 0.03, 0, plH, -D2 - 0.03, D2 + 0.03, pl[0], pl[0], pl[1]);
  if (prof === 3 && fl2) { box(B, T, -W2, W2, plH, 3.0, -D2, D2, wallC, wallC, wallF); box(B, T, -W2, W2, 3.0, H, -D2, D2, CV2.tijolo, CV2.tijolo, F_TIJOLO); }
  else box(B, T, -W2, W2, plH, H, -D2, D2, wallC, wallC, wallF);
  if (fl2 && prof !== 3 && ch(0.55)) box(B, T, -W2 - 0.06, W2 + 0.06, 2.88, 3.08, -D2 - 0.06, D2 + 0.06, prof === 2 ? accent : CV2.sill, prof === 2 ? accent : CV2.sill);   // faixa entre os andares
  // ---- telhado
  const rotT = Tq => ({ o: Tq.o, ax: Tq.az, ay: Tq.ay, az: [-Tq.ax[0], 0, -Tq.ax[2]] });
  let topY = H;
  if (prof <= 1) {
    const gable = prof === 1 ? ch(0.55) : ch(0.25), [Tr, ww, dd] = w >= d ? [T, w, d] : [rotT(T), d, w], rh = dd * (gable ? 0.3 : 0.27);
    let o = 0.65 + r() * 0.25;   // beiral: encurta se encostaria na casa do vizinho
    const eaveHits = oo => { for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) { const q = P(T, su * (W2 + oo), 0, sv * (D2 + oo)); if (inOtherHouse(q[0], q[2], h, true)) return true; } return false; };
    while (o > 0.12 && eaveHits(o)) o -= 0.08;
    if (gable) gableRoof(B, Tr, ww, dd, H, rh, o, rcol, wallC, F_TELHA); else hipRoof(B, Tr, ww, dd, H, rh, o, rcol, F_TELHA);
    topY = H + rh;
    const tc = ch(0.6) ? CV2.white : pick(CV2.wood), W2o = ww / 2 + o, D2o = dd / 2 + o, yE = gable ? H - o * rh / (dd / 2) : H - 0.15;
    for (const s of [-1, 1]) box(D, Tr, -W2o, W2o, yE - 0.2, yE + 0.02, s * D2o - 0.04, s * D2o + 0.04, tc, tc);   // testeira
    if (!gable) for (const s of [-1, 1]) box(D, Tr, s * W2o - 0.04, s * W2o + 0.04, yE - 0.2, yE + 0.02, -D2o, D2o, tc, tc);
    const rk = rcol.map(c => Math.round(c * 0.8)), rr = gable ? W2o : Math.max(0, W2o - D2o);
    box(D, Tr, -rr - (gable ? 0 : 0.05), rr + (gable ? 0 : 0.05), H + rh - 0.04, H + rh + 0.1, -0.1, 0.1, rk, rk);   // cumeeira
    if (!gable) for (const su of [-1, 1]) for (const sv of [-1, 1]) beam(D, P(Tr, su * W2o, yE + 0.02, sv * D2o), P(Tr, su * rr, H + rh + 0.02, 0), 0.09, rk);   // espigões
    if (ch(0.3)) { const au = (r() - 0.5) * ww * 0.6, b0 = P(Tr, au, H + rh, 0); beam(D, b0, [b0[0], b0[1] + 1.7, b0[2]], 0.035, hex('#9a9da1')); for (let k = 0; k < 3; k++) { const y = b0[1] + 1.0 + k * 0.3, l = 0.55 - k * 0.12; beam(D, P(Tr, au - l, H + rh + 1.0 + k * 0.3, 0), P(Tr, au + l, H + rh + 1.0 + k * 0.3, 0), 0.025, hex('#9a9da1')); } }   // antena
    if (hf & 1) {   // placas solares numa água
      const yv = v => H + rh * (1 - Math.abs(v) / (dd / 2)) + 0.08, v0 = -dd / 2 + 0.8, v1 = -0.7, uh = ww * (gable ? 0.32 : 0.2), n = Math.max(2, Math.round(uh * 2 / 1.05));
      for (let k = 0; k < n; k++) { const a = -uh + 2 * uh * k / n + 0.04, b = -uh + 2 * uh * (k + 1) / n - 0.04, p0 = P(Tr, a, yv(v0), v0), p1 = P(Tr, b, yv(v0), v0), p2 = P(Tr, b, yv(v1), v1), p3 = P(Tr, a, yv(v1), v1); B.quad(p0, p1, p2, p3, faceN(p0, p1, p2, true), hex('#1f2f4f'), F_PLAIN); }
    }
  } else if (prof === 2) {   // platibanda escondendo o telhado
    const pH = 0.7 + r() * 0.5, cap = jit(CV2.white, r, 0.02);
    box(B, T, -W2 - 0.06, W2 + 0.06, H, H + pH, -D2 - 0.06, D2 + 0.06, hex('#a7a49c'), wallC);
    slab(B, T, -W2 - 0.1, W2 + 0.1, H + pH - 0.06, H + pH + 0.02, D2 - 0.1, D2 + 0.1, cap, cap);
    topY = H + pH;
    if (ch(0.7)) { const tu = (r() - 0.5) * (w - 3), tv = -D2 + 1.2 + r() * (d - 3); box(B, T, tu - 0.6, tu + 0.6, H + pH - 0.4, H + pH + 0.6, tv - 0.6, tv + 0.6, CV2.blue, CV2.blue); box(B, T, tu - 0.66, tu + 0.66, H + pH + 0.6, H + pH + 0.7, tv - 0.66, tv + 0.66, CV2.blue2, CV2.blue2); }
  } else {   // laje (autoconstrução): ferro de espera, caixa d'água azul, às vezes um quartinho ou um telhado de fibrocimento
    box(B, T, -W2 - 0.1, W2 + 0.1, H, H + 0.2, -D2 - 0.1, D2 + 0.1, hex('#9a978f'), hex('#a9a69d'), F_REBOCO);
    box(B, T, -W2, W2, H + 0.2, H + 0.55, -D2, -D2 + 0.12, wallC, wallC, wallF); box(B, T, -W2, W2, H + 0.2, H + 0.55, D2 - 0.12, D2, wallC, wallC, wallF);   // murinho da laje
    box(B, T, -W2, -W2 + 0.12, H + 0.2, H + 0.55, -D2, D2, wallC, wallC, wallF); box(B, T, W2 - 0.12, W2, H + 0.2, H + 0.55, -D2, D2, wallC, wallC, wallF);
    for (const [u, v] of [[-W2 + 0.1, -D2 + 0.1], [W2 - 0.1, -D2 + 0.1], [-W2 + 0.1, D2 - 0.1], [W2 - 0.1, D2 - 0.1]]) beam(D, P(T, u, H + 0.5, v), P(T, u + 0.05, H + 1.3, v), 0.03, hex('#6b4a3a'));
    const tu = (r() - 0.5) * (w - 3), tv = -D2 + 1.0 + r() * 1.5;
    box(B, T, tu - 0.55, tu + 0.55, H + 0.2, H + 1.15, tv - 0.55, tv + 0.55, CV2.blue, CV2.blue); box(B, T, tu - 0.62, tu + 0.62, H + 1.15, H + 1.25, tv - 0.62, tv + 0.62, CV2.blue2, CV2.blue2);
    topY = H + 1.25;
    if (!fl2 && ch(0.4)) {   // quartinho de tijolo em cima da laje
      const qw = Math.min(4, w * 0.45), qu = (tu > 0 ? -1 : 1) * (W2 - qw / 2 - 0.2), qd = Math.min(3.5, d * 0.4), qv0 = -D2 + 0.2;
      box(B, T, qu - qw / 2, qu + qw / 2, H + 0.2, H + 2.6, qv0, qv0 + qd, hex('#8f8c85'), CV2.tijolo, F_TIJOLO);
      const Fq = frame(...P(T, qu, 0, qv0 + qd), A); Fq.o = P(T, qu, 0, qv0 + qd);
      qv(B, Fq, -0.4, 0.4, H + 0.2, H + 2.25, 0.02, hex('#7d8288'));
      topY = H + 2.6;
    } else if (ch(0.35)) {   // telha de fibrocimento numa água sobre parte da laje
      const y0 = H + 2.2, y1 = H + 1.6, v0 = -D2 - 0.2, v1 = Math.min(D2 + 0.2, v0 + d * 0.6);
      const a = P(T, -W2 - 0.2, y0, v0), b = P(T, W2 + 0.2, y0, v0), c = P(T, W2 + 0.2, y1, v1), e = P(T, -W2 - 0.2, y1, v1);
      B.quad(a, b, c, e, faceN(a, b, c, true), hex('#9fa3a3'), F_LAMINA);
      for (const u of [-W2 + 0.2, W2 - 0.2]) for (const v of [v0 + 0.3, v1 - 0.3]) box(B, T, u - 0.1, u + 0.1, H + 0.2, y0 + (y1 - y0) * (v - v0) / (v1 - v0), v - 0.1, v + 0.1, hex('#8f8c85'), hex('#8f8c85'));
      topY = y0;
    }
  }
  // ---- fachada: garagem, porta, janelas, varanda, alpendre
  const F0 = FF(0);
  const garage = !condo && w >= 9.5 && ch(0.62);
  const gu = garage ? (ch(0.5) ? -1 : 1) * (W2 - 1.9) : 0;
  let du = garage ? -Math.sign(gu) * Math.min(W2 - 1.1, 0.8 + r() * 1.6) : (r() - 0.5) * Math.max(0, w - 3.5);
  const alp = prof === 0 && !fl2 && setb >= 2.6 && ch(0.6);
  let aw = 0, au = 0;
  if (alp) { aw = Math.min(w - 0.6, w * (0.5 + r() * 0.35)); au = garage ? -Math.sign(gu) * (W2 - aw / 2 - 0.3) : (r() - 0.5) * (w - aw); du = au + (r() - 0.5) * Math.max(0, aw - 2.4); }
  const st = { // estilo de janela por perfil
    vene: prof === 0 && ch(0.55), arch: prof === 1 && ch(0.35), mull: prof !== 2, big: prof === 2,
    grade: prof === 3 ? ch(0.85) : prof === 2 ? ch(0.25) : ch(0.65), toldo: prof !== 2 && ch(0.15),
  };
  const venC = pick(CV2.wood).map(c => Math.min(255, c + (prof === 0 && ch(0.4) ? 60 : 0)));
  const toldoC = pick(HX(['#2f6f9e', '#b03a2e', '#3f7a3c', '#7d7f82']));
  function janela(F, Bt, u, y0, y1, hw, o) {   // o: { grade, frame, arch, vene, mull, simple, tv }
    const wc0 = winC(o.tv); qv(B, F, u - hw, u + hw, y0, y1, 0.02, wc0, F_JANELA);
    if (o.arch) { const n = 6, c = P(F, u, y1, 0.02); for (let k = 0; k < n; k++) { const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n; B.tri(c, P(F, u + Math.cos(a0) * hw, y1 + Math.sin(a0) * hw, 0.02), P(F, u + Math.cos(a1) * hw, y1 + Math.sin(a1) * hw, 0.02), N(F, 0, 0, 1), wc0, F_JANELA); }
      for (let k = 0; k < n; k++) { const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n; beam(D, P(F, u + Math.cos(a0) * (hw + 0.04), y1 + Math.sin(a0) * (hw + 0.04), 0.05), P(F, u + Math.cos(a1) * (hw + 0.04), y1 + Math.sin(a1) * (hw + 0.04), 0.05), 0.07, o.frame); } }
    slab(D, F, u - hw - 0.13, u + hw + 0.13, y0 - 0.08, y0, 0, 0.13, CV2.sill, CV2.sill);   // peitoril
    if (o.simple) return;
    const fc = o.frame, e = 0.07;
    if (!o.arch) qv(D, F, u - hw - e, u + hw + e, y1, y1 + e, 0.05, fc);
    qv(D, F, u - hw - e, u - hw, y0, y1, 0.05, fc); qv(D, F, u + hw, u + hw + e, y0, y1, 0.05, fc);
    if (o.mull) { qv(D, F, u - 0.025, u + 0.025, y0, y1, 0.04, fc); if (y1 - y0 > 1.1) qv(D, F, u - hw, u + hw, y0 + (y1 - y0) * 0.62, y0 + (y1 - y0) * 0.62 + 0.04, 0.04, fc); }
    if (o.vene) for (const s of [-1, 1]) { const a = u + s * (hw + e), b = u + s * (2 * hw + e); box(B, F, Math.min(a, b), Math.max(a, b), y0, y1, 0.0, 0.045, venC, venC, F_LAMINA); }
    if (o.grade) { const gv = 0.12; qv(D, F, u - hw - 0.03, u + hw + 0.03, y0, y1 + (o.arch ? hw : 0), gv, gcol, F_GRADE); slab(D, F, u - hw - 0.05, u + hw + 0.05, y0, y0 + 0.04, 0.02, gv + 0.02, gcol); slab(D, F, u - hw - 0.05, u + hw + 0.05, y1 - 0.02 + (o.arch ? hw : 0), y1 + 0.02 + (o.arch ? hw : 0), 0.02, gv + 0.02, gcol); }
    if (o.toldo) { const a = P(F, u - hw - 0.2, y1 + 0.35, 0), b = P(F, u + hw + 0.2, y1 + 0.35, 0), c = P(F, u + hw + 0.2, y1 - 0.05, 0.75), dd = P(F, u - hw - 0.2, y1 - 0.05, 0.75); B.quad(a, b, c, dd, faceN(a, b, c, true), toldoC, F_LAMINA); }
  }
  const wopt = (ground, extra) => Object.assign({ frame: fcol, grade: ground && st.grade, vene: st.vene, mull: st.mull, arch: false, toldo: st.toldo && ch(0.5), tv: ch(0.12) }, extra || {});
  // porta da frente
  { const dy0 = plH, dy1 = plH + 2.15, dk = prof === 0 ? 0 : prof === 2 ? (ch(0.5) ? 0 : 2) : pick([0, 1, 2]);
    const dc = dk === 0 ? pick(CV2.wood) : dk === 1 ? CV2.white : accent;
    if (CAUD) CASA_CAUD.door = { F: F0, du, y0: dy0, y1: dy1, c: dc, fl: dk === 0 ? F_TABUA : F_PLAIN, vid: dk === 1 ? winC() : null };
    else { qv(B, F0, du - 0.5, du + 0.5, dy0, dy1, 0.02, dc, dk === 0 ? F_TABUA : F_PLAIN);
    if (dk === 1) qv(B, F0, du - 0.3, du + 0.3, dy0 + 1.2, dy1 - 0.2, 0.025, winC(), F_JANELA); }
    qv(D, F0, du - 0.58, du - 0.5, dy0, dy1 + 0.08, 0.05, fcol); qv(D, F0, du + 0.5, du + 0.58, dy0, dy1 + 0.08, 0.05, fcol); qv(D, F0, du - 0.58, du + 0.58, dy1, dy1 + 0.08, 0.05, fcol);
    slab(D, F0, du + 0.32, du + 0.4, dy0 + 1.0, dy0 + 1.08, 0.02, 0.09, hex('#c9b26a'));   // maçaneta
    if (!alp) slab(B, F0, du - 0.85, du + 0.85, dy1 + 0.25, dy1 + 0.37, 0, 0.85, CV2.concrete, CV2.concrete);   // marquise
    slab(B, F0, du - 0.7, du + 0.7, -0.2, Math.min(plH, 0.3), 0, 0.45, hex('#a8a39a'), hex('#a8a39a'));   // degrau
  }
  // garagem na casa: abrigo aberto (escuro) ou portão basculante
  if (garage) {
    const y1 = plH + 2.3;
    if (ch(0.5)) { qv(B, F0, gu - 1.35, gu + 1.35, 0, y1, 0.02, hex('#3a3733')); slab(D, F0, gu - 1.45, gu + 1.45, y1, y1 + 0.18, 0, 0.12, wallC); }
    else { qv(B, F0, gu - 1.35, gu + 1.35, 0.02, y1, 0.03, ch(0.5) ? pick(CV2.metal) : pick(CV2.wood), ch(0.5) ? F_LAMINA : F_TABUA); qv(D, F0, gu - 1.43, gu + 1.43, y1, y1 + 0.08, 0.05, fcol); }
  }
  // varanda do 1º andar (sobrado / moderna)
  let vbu = 0, vbw = 0;
  if (fl2 && prof !== 3 && ((hf & 8) || ch(prof === 1 ? 0.5 : 0.35)) && setb > 2.2) {
    vbw = Math.min(w - 1.2, w * (0.45 + r() * 0.3)); vbu = (r() - 0.5) * (w - vbw - 1); const bd = Math.min(1.3, setb - 0.9), y = 2.95;
    box(B, F0, vbu - vbw / 2, vbu + vbw / 2, y - 0.16, y, 0, bd, hex('#d8d4ca'), hex('#e9e5dc'));
    const gk = prof === 2 ? pick(['vidro', 'alv', 'madeira']) : pick(['grade', 'alv', 'grade', 'madeira']);
    const ends = [[vbu - vbw / 2, vbu + vbw / 2, bd - 0.06, bd], [vbu - vbw / 2, vbu - vbw / 2 + 0.06, 0, bd], [vbu + vbw / 2 - 0.06, vbu + vbw / 2, 0, bd]];
    for (const [u0, u1, v0, v1] of ends) {
      if (gk === 'alv') box(B, F0, u0, u1, y, y + 1.0, v0 - 0.05, v1, CV2.sill, wallC);
      else if (gk === 'grade') { box(B, F0, u0, u1, y + 0.95, y + 1.02, v0, v1, gcol, gcol); const F = u1 - u0 > 0.1 ? F0 : null; if (F) qv(D, F0, u0, u1, y, y + 0.95, (v0 + v1) / 2, gcol, F_GRADE); }
      else if (gk === 'madeira') { const wc = pick(CV2.wood); for (const yy of [y + 0.3, y + 0.6, y + 0.9]) box(B, F0, u0, u1, yy, yy + 0.12, v0, v1, wc, wc); }
      else { box(B, F0, u0, u1, y, y + 0.95, v0 + 0.02, v1 - 0.02, hex('#b9d0d6'), hex('#b9d0d6')); box(B, F0, u0, u1, y + 0.95, y + 1.0, v0, v1, hex('#9aa0a6'), hex('#9aa0a6')); }
    }
    if (gk === 'grade') { const sides = [[vbu - vbw / 2 + 0.03, 1], [vbu + vbw / 2 - 0.03, -1]]; for (const [u0] of sides) { const Fs = frame(...P(F0, u0, 0, bd / 2), A - Math.PI / 2); Fs.o = P(F0, u0, 0, bd / 2); qv(D, Fs, -bd / 2, bd / 2, y, y + 0.95, 0, gcol, F_GRADE); } }
    janela(F0, B, vbu, y + 0.1, y + 2.25, 0.75, wopt(false, { vene: false, toldo: false, mull: true }));   // porta-janela da varanda
    if (ch(0.55)) { const pc = ch(0.4) ? CV2.tijolo : wallC, pf = pc === CV2.tijolo ? F_TIJOLO : F_PLAIN; for (const u of [vbu - vbw / 2 + 0.15, vbu + vbw / 2 - 0.15]) { box(B, F0, u - 0.14, u + 0.14, -0.6, y - 0.16, bd - 0.3, bd - 0.02, pc, pc, pf); } }   // pilares
  }
  // alpendre com telhado de barro e pilares (casa antiga)
  if (alp) {
    const adp = Math.min(2.4, setb - 0.5), yw = plH + 2.55, ye = plH + 2.2, pc = ch(0.5) ? CV2.white : ch(0.5) ? wallC : pick(CV2.wood);
    const a = P(F0, au - aw / 2 - 0.25, yw, 0), b = P(F0, au + aw / 2 + 0.25, yw, 0), c = P(F0, au + aw / 2 + 0.25, ye, adp + 0.35), e = P(F0, au - aw / 2 - 0.25, ye, adp + 0.35);
    B.quad(a, b, c, e, faceN(a, b, c, true), rcol, F_TELHA);
    box(B, F0, au - aw / 2, au + aw / 2, ye - 0.22, ye + 0.02, adp - 0.08, adp + 0.08, pc, pc);
    const n = Math.max(2, Math.round(aw / 2.6) + 1);
    for (let k = 0; k < n; k++) { const u = au - aw / 2 + 0.12 + (aw - 0.24) * k / (n - 1); box(B, F0, u - 0.11, u + 0.11, -0.4, ye - 0.2, adp - 0.11, adp + 0.11, pc, pc); }
    box(B, F0, au - aw / 2, au + aw / 2, -0.4, 0.12, 0, adp, CV2.ceram, hex('#8f8c85'));   // piso da varanda
  }
  // janelas da frente (térreo e 1º andar), evitando porta, garagem e varanda
  for (let f = 0; f < floors; f++) {
    const y0 = f === 0 ? plH + 0.75 : 3.0 + 0.95, y1 = y0 + (st.big ? 1.45 : 1.2), hw = st.big ? 0.95 : 0.62;
    const n = Math.max(1, Math.floor((w - 1.6) / (st.big ? 3.2 : 2.6)));
    for (let k = 0; k < n; k++) {
      const u = -W2 + 0.8 + (k + 0.5) * (w - 1.6) / n;
      if (f === 0 && (Math.abs(u - du) < hw + 0.85 || (garage && Math.abs(u - gu) < 1.45 + hw + 0.25))) continue;
      if (f === 1 && vbw && Math.abs(u - vbu) < vbw / 2 + hw + 0.2) continue;
      janela(F0, B, u, y0, y1, hw, wopt(f === 0, { arch: st.arch && f === 1 }));
    }
  }
  // fundos e laterais: janelas simples + basculantes de banheiro + ar-condicionado
  for (const k of [1, 2, 3]) {
    const F = FF(k), hl = half(k), n = Math.max(1, Math.floor((hl * 2 - 2) / 3.2));
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      if (k > 1 && !ch(0.7)) continue;
      const u = -hl + 1.2 + (i + 0.5) * (hl * 2 - 2.4) / n, y0 = f * 3 + plH * (f ? 0 : 1) + 0.9;
      if (ch(0.25)) janela(F, B, u, y0 + 0.8, y0 + 1.25, 0.32, { simple: false, frame: fcol, mull: true });   // basculante
      else janela(F, B, u, y0, y0 + 1.15, 0.6, { simple: k === 1, frame: fcol, grade: f === 0 && st.grade && k > 1, mull: true, tv: ch(0.1) });
    }
    if (k > 1 && ch(0.35)) { const u = (r() - 0.5) * (hl * 2 - 2), y = fl2 && ch(0.5) ? 4.9 : 2.2; slab(D, F, u - 0.42, u + 0.42, y, y + 0.32, 0, 0.24, hex('#eeeeea'), hex('#e2e2dd')); qv(D, F, u - 0.36, u + 0.1, y + 0.06, y + 0.26, 0.245, hex('#9a9c9e')); }
  }
  // ---- terreno com muro em volta: frente alinhada com a calçada (portão nela), divisas compartilhadas com os vizinhos
  const LOT = condo ? null : lotPrep(h);
  const loc = p => { const dx = p[0] - T0.o[0], dz = p[1] - T0.o[2]; return [dx * T0.ax[0] + dz * T0.ax[2], dx * T0.az[0] + dz * T0.az[2]]; };
  (window.__lots = window.__lots || []).push({ c: [cx, cz], L: LOT });
  const walkAt = (x, z) => { const f = fieldEC(x, z); if (f) return f[0] <= 0; const rs = roadSurf(x, z); return !!(rs && rs.e <= 0 && !rs.foot); };
  const offWalk = (p, nx, nz) => {   // muro nunca em cima da calçada: se o ponto (ou a face do muro) cai na calçada, procura o lugar mais perto fora dela, de preferência para dentro do terreno
    const free = (x, z) => !walkAt(x, z) && !walkAt(x + nx * 0.13, z + nz * 0.13) && !walkAt(x - nx * 0.13, z - nz * 0.13);
    if (free(p[0], p[1])) return p;
    for (let t = 0.05; t < 6; t += 0.05) { for (const sg of [1, -1]) { const x = p[0] - nx * t * sg, z = p[1] - nz * t * sg; if (free(x, z)) return [x, z]; } }
    return p; };
  // muro de frente para a rua: o ponto vai exatamente para a linha onde a calçada acaba (mais 14 cm para dentro do terreno),
  // seguindo o formato da calçada (reta, curva, esquina arredondada). null = não tem calçada perto
  const curbSnap = (p, nx, nz) => { const fs = fieldSnap(p[0], p[1], nx, nz); if (!fs) return null; const x = fs[0], z = fs[1];   // (de lado = divisa encostando na rua: não puxa)
    return notchAt(x, z) || notchAt(x + (nx || 0) * 0.13, z + (nz || 0) * 0.13) ? offWalk([x, z], nx || 0, nz || 0) : [x, z]; };
  // calçada "colada" no muro: do pé do muro até o meio-fio, para não sobrar fresta de terra/grama entre os dois (esquinas, curvas)
  const padWalk = (qa, qb, nx, nz) => { const L = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]), n = Math.max(1, Math.ceil(L / 0.6));
    const reach = (x, z) => { const rs = roadSurf(x, z); if (!rs || rs.foot || rs.ec > 3.5 || rs.ec < 0) return null; const dd = Math.hypot(rs.px - x, rs.pz - z) || 1, cosn = Math.abs(((rs.px - x) * nx + (rs.pz - z) * nz) / dd); return cosn < 0.5 ? null : rs.ec / cosn - 0.22; };   // distância até o asfalto (uma consulta só)
    const pt = (x, z, t) => { const px = x + nx * t, pz = z + nz * t; return [px, roadY(px, pz) + SW_Y + 0.006, pz]; };
    let wPrev = reach(qa[0], qa[1]);
    for (let k = 0; k < n; k++) { const x0 = qa[0] + (qb[0] - qa[0]) * k / n, z0 = qa[1] + (qb[1] - qa[1]) * k / n, x1 = qa[0] + (qb[0] - qa[0]) * (k + 1) / n, z1 = qa[1] + (qb[1] - qa[1]) * (k + 1) / n;
      const w0 = wPrev, w1 = reach(x1, z1); wPrev = w1; if (w0 === null || w1 === null || w0 < 0.15 || w1 < 0.15) continue;
      B.quad(pt(x0, z0, 0.1), pt(x1, z1, 0.1), pt(x1, z1, w1), pt(x0, z0, w0), [0, 1, 0], C.walk, F_TEX); } };
  let FE = -1; if (LOT && LOT.length >= 3) { let bv = -1e9; for (let i = 0; i < LOT.length; i++) { const a = loc(LOT[i]), b = loc(LOT[(i + 1) % LOT.length]); if (Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]) || Math.hypot(b[0] - a[0], b[1] - a[1]) < 2) continue; const vm = (a[1] + b[1]) / 2; if (vm > bv && vm > D2 + 0.3) { bv = vm; FE = i; } } }
  let TF = T0, AF = A, fU0 = -W2 - 0.4, fU1 = W2 + 0.4, fMv = D2 + setb, fV0 = 0, fV1 = 0;
  if (FE >= 0) { let a = LOT[FE], b = LOT[(FE + 1) % LOT.length]; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const mx = (a[0] + b[0]) / 2 - cx, mz = (a[1] + b[1]) / 2 - cz;
    if (-Math.sin(ang) * mx + Math.cos(ang) * mz < 0) { [a, b] = [b, a]; ang += Math.PI; }
    const ex = Math.cos(ang), ez = Math.sin(ang), tc = (cx - a[0]) * ex + (cz - a[1]) * ez, ox = a[0] + ex * tc, oz = a[1] + ez * tc;
    TF = frame(ox, 0, oz, ang); AF = ang; fMv = 0;
    // cantos da frente: escorregam pela linha da divisa até a calçada (o vizinho chega ao mesmo ponto)
    const n = LOT.length, ia = LOT.indexOf(a), ib = LOT.indexOf(b);
    if (!LOT.blk) for (const [iv, ip] of [[ia, (ia - 1 + n) % n === ib ? (ia + 1) % n : (ia - 1 + n) % n], [ib, (ib + 1) % n === ia ? (ib - 1 + n) % n : (ib + 1) % n]]) {   // (terreno da quadra já termina certinho na calçada)
      const V = LOT[iv], Q = LOT[ip]; let dx = V[0] - Q[0], dz = V[1] - Q[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      for (let t = -2.5; t < 4; t += 0.25) { if (walkAt(V[0] + dx * t, V[1] + dz * t)) { let lo = t - 0.25, hi = t; for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (walkAt(V[0] + dx * m, V[1] + dz * m)) hi = m; else lo = m; } LOT[iv] = [V[0] + dx * (lo - 0.03), V[1] + dz * (lo - 0.03)]; break; } } }
    const pu = p => (p[0] - ox) * ex + (p[1] - oz) * ez, pv = p => -(p[0] - ox) * ez + (p[1] - oz) * ex; fU0 = pu(LOT[ia]); fU1 = pu(LOT[ib]); fV0 = pv(LOT[ia]); fV1 = pv(LOT[ib]); }
  const curbOff = u => { for (let t = -2.5; t < 4; t += 0.04) { const p = P(TF, u, 0, t); if (walkAt(p[0], p[2])) return t - 0.13; } return 0; };
  const regWF = (Tf, u0, v0, u1, v1) => { const a = P(Tf, u0, 0, v0), b = P(Tf, u1, 0, v1); addWall({ h, a: [a[0], a[2]], b: [b[0], b[2]] }); };
  { const T0 = TF, A = AF;
  const mh = prof === 2 ? 2.15 : 1.9, gradil = (hf & 2) !== 0;
  const uG = (() => { const p = P(TF, 0, 0, 0), q = P(T0_, garage ? gu : du, 0, D2); return (q[0] - p[0]) * TF.ax[0] + (q[2] - p[2]) * TF.ax[2]; })();
  const dwU = Math.max(fU0 + 2.1, Math.min(fU1 - 2.1, uG)), gap0 = dwU - 1.7, gap1 = dwU + 1.7, mu0 = fU0, mu1 = fU1;
  const OFF = u => FE >= 0 ? fV0 + (fV1 - fV0) * (u - fU0) / ((fU1 - fU0) || 1) - 0.08 : fMv;
  // portão na mesma linha onde o muro encosta na calçada (média das duas pontas do vão)
  const mv = (() => { if (FE < 0) return fMv; let sv = 0, nn = 0; for (const u of [dwU - 1.7, dwU, dwU + 1.7]) { const p = P(TF, u, 0, OFF(u)), c = curbSnap([p[0], p[2]], TF.az[0], TF.az[2]); if (c) { sv += (c[0] - TF.o[0]) * TF.az[0] + (c[1] - TF.o[2]) * TF.az[2]; nn++; } } return nn ? Math.min(sv / nn, OFF(dwU) + 3) : OFF(dwU); })();
  const ms = gradil ? 4 : pick(prof === 0 ? [0, 0, 2, 6] : prof === 1 ? [2, 3, 0, 1, 3] : prof === 2 ? [0, 1, 0, 2] : [5, 5, 0]);
  const MS = {
    0: () => [ch(0.6) ? wallC : pick(HX(['#f2f0ea', '#d9d6cf', '#e8dcc0'])), wallF],
    1: () => [pick(CV2.muroCor), F_PLAIN], 2: () => [pick(CV2.pedra), F_PEDRA], 3: () => [pick(CV2.losango), F_LOSANGO],
    5: () => [CV2.reboco, F_REBOCO], 6: () => [pick(CV2.pastilha), F_PASTILHA],
    4: () => pick([[wallC, wallF], [pick(CV2.pastilha), F_PASTILHA], [pick(CV2.pedra), F_PEDRA]]),
  };
  const [mcol, mfl] = MS[ms](), capC = ms === 5 ? hex('#9a978f') : jit(CV2.sill, r, 0.02), pilC = ms === 1 ? CV2.white : mcol;
  const mur = 0.75 + r() * 0.3, flor = gradil && ch(0.45);
  HW_FS = { col: mcol, fl: mfl, cap: capC, pil: pilC, pilFl: ms === 1 ? F_PLAIN : mfl, ms, mh, mur, gcol, band: ms === 1 ? CV2.white : null };
  const pillar = (u, y0, y1, vm) => (vm = vm === undefined ? mv : vm, box(B, T0, u - 0.2, u + 0.2, y0, y1 + 0.12, vm - 0.2, vm + 0.2, capC, pilC, ms === 1 ? F_PLAIN : mfl));
  const muro = (u0, u1, vm, Tm, Am) => { Tm = Tm || T0; Am = Am === undefined ? A : Am;
    const pa = P(Tm, u0, 0, vm), pb = P(Tm, u1, 0, vm);
    let ha = groundAt(pa[0], pa[2]), hb = groundAt(pb[0], pb[2]);
    const lo = Math.min(ha, hb); if (h.S !== undefined) { ha = hb = h.S; }
    const y0 = Math.min(lo, ha) - 0.6, hm = Math.max(ha, hb), top = hm + mh;
    if (ms === 4) {
      const yb = hm + mur;
      box(B, Tm, u0, u1, y0, yb, vm - 0.12, vm + 0.12, capC, mcol, mfl);
      slab(B, Tm, u0, u1, yb, yb + 0.05, vm - 0.15, vm + 0.15, capC);
      const Fm = frame(...P(Tm, 0, 0, vm), Am); Fm.o = P(Tm, 0, 0, vm);
      qv(D, Fm, u0, u1, yb, top, 0, gcol, F_GRADE);
      box(B, Tm, u0, u1, top - 0.06, top, vm - 0.03, vm + 0.03, gcol, gcol);
      for (let u = u0 + 2.2; u < u1 - 1; u += 2.2) box(B, Tm, u - 0.04, u + 0.04, yb, top, vm - 0.04, vm + 0.04, gcol, gcol);
      if (flor) {   // floreira atrás da grade
        box(B, Tm, u0 + 0.3, u1 - 0.3, hm - 0.1, hm + 0.5, vm - 0.8, vm - 0.2, CV2.concrete, CV2.concrete);
        for (let u = u0 + 0.5; u < u1 - 0.4; u += 0.45 + r() * 0.3) { const c = P(Tm, u, hm + 0.45, vm - 0.5), hh = 0.4 + r() * 0.6, lc = pick(CV2.leaf), a = r() * 3;
          for (const s of [0, 1.57]) { const dx = Math.cos(a + s) * 0.3, dz = Math.sin(a + s) * 0.3; B.quad([c[0] - dx, c[1], c[2] - dz], [c[0] + dx, c[1], c[2] + dz], [c[0] + dx * 1.3, c[1] + hh, c[2] + dz * 1.3], [c[0] - dx * 1.3, c[1] + hh, c[2] - dz * 1.3], [dz, 0, -dx], lc, F_PLAIN); } }
      }
    } else {
      box(B, Tm, u0, u1, y0, top, vm - 0.12, vm + 0.12, capC, mcol, mfl);
      slab(B, Tm, u0 - 0.02, u1 + 0.02, top, top + 0.06, vm - 0.17, vm + 0.17, capC);   // pingadeira
      if (ms === 1) {   // muro colorido com faixa e cantoneiras brancas (como na Albert Sabin)
        box(B, Tm, u0, u1, top - 0.32, top - 0.16, vm + 0.12, vm + 0.135, CV2.white, CV2.white);
        for (let u = u0 + 1.3; u < u1 - 0.6; u += 2.6) for (let j = 0, y = y0 + 0.6; y < top - 0.4; j++, y += 0.3) { const ww = j % 2 ? 0.16 : 0.26; slab(D, Tm, u - ww, u + ww, y + 0.03, y + 0.27, vm + 0.12, vm + 0.14, CV2.white); }
      }
      if (mh >= 1.5 && u1 - u0 > 2) { const um = (u0 + u1) / 2, c = P(Tm, um, 0, vm), sw = P(Tm, um, 0, vm + 1.3), ax = Tm.ax;   // topo do muro (coruja) e calçada em frente (rato)
        MUROS.push({ x: c[0], z: c[2], y: top, face: Math.atan2(sw[2] - c[2], sw[0] - c[0]), sx: sw[0], sz: sw[2], ax: ax[0], az: ax[2], L: u1 - u0 }); }
    }
    maskRect(Tm, u0, u1, vm - 0.15, vm + 0.15);
    return { y0, hm };
  };
  // portão no meio do trecho reto mais comprido da frente do terreno, alinhado com esse trecho (nunca na curva nem na quina)
  const GPL = (!condo && !noMuro && LOT && LOT.length >= 3) ? (() => {
    const n = LOT.length, isSt = k => { const a = LOT[k], b = LOT[(k + 1) % n], f = fieldE((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return Math.abs(f) < 0.3 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.05; };
    let k0 = -1; for (let k = 0; k < n; k++) if (!isSt(k)) { k0 = k; break; } if (k0 < 0) k0 = 0;
    const runs = []; let cur = null;
    for (let q = 1; q <= n; q++) { const k = (k0 + q) % n; if (!isSt(k)) { cur = null; continue; } const a = LOT[k], b = LOT[(k + 1) % n], d = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (cur) { let dd = d - cur.d; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); if (Math.abs(dd) < 0.14) { cur.pts.push(b); cur.len += L; continue; } }
      cur = { d, pts: [a, b], len: L }; runs.push(cur); }
    const best = runs.filter(r_ => r_.len >= 4.6).sort((p, q) => q.len - p.len)[0]; if (!best) return null;
    // meio do trecho (pelo comprimento) e direção pela corda
    let acc = 0, mid = null; for (let k = 0; k < best.pts.length - 1 && !mid; k++) { const a = best.pts[k], b = best.pts[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= best.len / 2) { const t = (best.len / 2 - acc) / L; mid = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } acc += L; }
    const p0 = best.pts[0], p1 = best.pts[best.pts.length - 1]; let ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const c = fieldSnap(mid[0], mid[1]) || mid; let T = frame(c[0], 0, c[1], ang);
    if (fieldE(c[0] + T.az[0] * 0.6, c[1] + T.az[2] * 0.6) > fieldE(c[0] - T.az[0] * 0.6, c[1] - T.az[2] * 0.6)) { ang += Math.PI; T = frame(c[0], 0, c[1], ang); }
    return { T, A: ang }; })() : null;
  const G_ = { T0, A, dwU, gap0, gap1, mv, mu0, mu1 };
  if (!condo && !noMuro) {
    const T0 = GPL ? GPL.T : G_.T0, A = GPL ? GPL.A : G_.A, dwU = GPL ? 0 : G_.dwU, gap0 = dwU - 1.7, gap1 = dwU + 1.7, mv = GPL ? 0 : G_.mv, mu0 = GPL ? -1e9 : G_.mu0, mu1 = GPL ? 1e9 : G_.mu1;
    const pillar = (u, y0, y1, vm) => box(B, T0, u - 0.2, u + 0.2, y0, y1 + 0.12, vm - 0.2, vm + 0.2, capC, pilC, ms === 1 ? F_PLAIN : mfl);
    // muro em pedaços: o que cairia dentro da casa do vizinho não é feito
    const okAt = u => { const p = P(T0, u, 0, OFF(u)); return !inLmLot(p[0], p[2], 0.3) && !inOtherHouse(p[0], p[2], h) && !nearWall(p[0], p[2], h, 0.3, T0.ax[0], T0.ax[2]); };
    // pedaços de 0,5 m; o que cruza o muro do vizinho corta dali para fora (o resto já é terreno dele); o que coincide com um muro existente não se repete
    const muroClip = (a, b, outA) => { const n = Math.max(1, Math.ceil((b - a) / 0.5)), ok = [];
      for (let i = 0; i < n; i++) { const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, vo = OFF((u0 + u1) / 2), p = P(T0, u0 - (outA ? 0.15 : 0), 0, vo), q = P(T0, u1 + (outA ? 0 : 0.15), 0, vo);
        ok.push(crossWall(p[0], p[2], q[0], q[2], h) ? -1 : okAt((u0 + u1) / 2) ? 1 : 0); }
      if (outA) { const k = ok.lastIndexOf(-1); for (let i = 0; i <= k; i++) ok[i] = 0; } else { const k = ok.indexOf(-1); if (k >= 0) for (let i = k; i < n; i++) ok[i] = 0; }
      // o muro liga pontos encostados na calçada (segue a curva dela); trechos alinhados viram um pedaço só
      let last = null, run = null; const Qp = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, p = P(T0, u, 0, OFF(u)); const cs = curbSnap([p[0], p[2]], T0.az[0], T0.az[2]); Qp.push(cs || offWalk([p[0], p[2]], T0.az[0], T0.az[2])); }
      if (ms === 4) {   // muro baixo com grade: continua em painéis retos
        const flush = () => { if (!run) return; const [qa, qb] = run, sl = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); run = null; if (sl < 0.2 || walkAt((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2)) return;
          const an = Math.atan2(qb[1] - qa[1], qb[0] - qa[0]), Ts = frame(qa[0], 0, qa[1], an); last = muro(0, sl, 0, Ts, an); addWall({ h, a: qa, b: qb }); padWalk(qa, qb, -Math.sin(an), Math.cos(an)); };
        for (let i = 0; i < n; i++) { const qa = Qp[i], qb = Qp[i + 1]; if (ok[i] !== 1) { flush(); continue; }
          const dx = qb[0] - qa[0], dz = qb[1] - qa[1], dl = Math.hypot(dx, dz) || 1;
          if (run) { const ex = run[1][0] - run[0][0], ez = run[1][1] - run[0][1], el = Math.hypot(ex, ez) || 1; if (el < 3 && Math.abs((ex * dz - ez * dx) / (el * dl)) < 0.03) { run[1] = qb; continue; } flush(); }
          run = [qa, qb]; }
        flush();
        return last; }
      // muro contínuo: segue a calçada ponto a ponto; em ladeira, degraus com pilar
      const sideLv = q => { const x = q[0] + T0.az[0] * 0.45, z = q[1] + T0.az[2] * 0.45; return fieldE(x, z) <= 0 ? roadY(x, z) + SW_Y : groundAt(x, z); };
      const chains = []; let C = null;
      for (let i = 0; i < n; i++) { const qa = Qp[i], qb = Qp[i + 1], sl = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
        if (ok[i] !== 1 || sl < 0.03 || walkAt((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2)) { C = null; continue; }
        const inL = h.S !== undefined ? h.S : groundAt((qa[0] + qb[0]) / 2 - T0.az[0] * 0.4, (qa[1] + qb[1]) / 2 - T0.az[2] * 0.4), oa = sideLv(qa), ob = sideLv(qb);
        const top = Math.max(inL, (oa + ob) / 2) + mh, bot = Math.min(inL, oa, ob) - 0.6;
        if (!C) { C = { pts: [qa], top: [], bot: [] }; chains.push(C); }
        C.pts.push(qb); C.top.push(top); C.bot.push(bot);
        addWall({ h, a: qa, b: qb }); padWalk(qa, qb, -Math.sin(Math.atan2(qb[1] - qa[1], qb[0] - qa[0])), Math.cos(Math.atan2(qb[1] - qa[1], qb[0] - qa[0])));
        const an = Math.atan2(qb[1] - qa[1], qb[0] - qa[0]); maskRect(frame(qa[0], 0, qa[1], an), 0, sl, -0.15, 0.15); }
      // de que lado fica a rua (para a faixa branca do muro colorido)
      for (const Ch of chains) { if (Ch.pts.length < 2) continue; const p = Ch.pts[0], q = Ch.pts[1], nx = -(q[1] - p[1]), nz = q[0] - p[0], sd = (nx * T0.az[0] + nz * T0.az[2]) > 0 ? 1 : -1;
        const R = wallRibbon(B, Ch.pts, Ch.top, Ch.bot, { col: mcol, fl: mfl, cap: capC, pil: pilC, pilFl: ms === 1 ? F_PLAIN : mfl, band: ms === 1 ? { col: CV2.white, side: sd } : null });
        if (!R) continue; const st = outA ? R.steps[R.steps.length - 1] : R.steps[0]; last = { y0: st.bot, hm: st.top - mh };
        if (mh >= 1.5) for (const S_ of R.steps) { const j = Math.floor((S_.j0 + S_.j1 + 1) / 2), A = R.pts[j], Bq = R.pts[Math.min(R.pts.length - 1, j + 1)], len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) || 1;
          let sl = 0; for (let k = S_.j0; k <= S_.j1; k++) sl += Math.hypot(R.pts[k + 1][0] - R.pts[k][0], R.pts[k + 1][1] - R.pts[k][1]); if (sl < 2) continue;
          const c = [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2], sw = [c[0] + T0.az[0] * 1.3, c[1] + T0.az[2] * 1.3];
          MUROS.push({ x: c[0], z: c[1], y: S_.top, face: Math.atan2(sw[1] - c[1], sw[0] - c[0]), sx: sw[0], sz: sw[1], ax: (Bq[0] - A[0]) / len, az: (Bq[1] - A[1]) / len, pts: R.pts.slice(S_.j0, S_.j1 + 2) }); } }
      return last; };
    const L = gap0 > mu0 + 0.3, R = gap1 < mu1 - 0.3;   // (os muros em si são feitos depois, todos juntos: ver 'muros de todos os terrenos')
    // chão no vão do portão: em descida o portão desce até o ponto mais baixo (sem ficar flutuando) e o topo fica no nível do lado mais alto
    let gLo = 1e9, gHi = -1e9;
    for (const u of [gap0, (gap0 + gap1) / 2, gap1]) for (const v of [mv - 0.3, mv, mv + 0.35]) { const p = P(T0, u, 0, v), g = groundAt(p[0], p[2]), sf = surfAt(p[0], p[2]); gLo = Math.min(gLo, g, sf); if (v >= mv) gHi = Math.max(gHi, Math.max(g, sf)); }
    if (h.S !== undefined) gHi = Math.max(gHi, h.S);
    const ga = gHi, gb = gLo - 0.15, gh = ms === 4 ? mh : mh - 0.05;
    GATES2.push({ x: P(T0, dwU, 0, mv)[0], z: P(T0, dwU, 0, mv)[2], drop: gHi - gLo, f: face });
    HW_GATE = { x: P(T0, dwU, 0, mv)[0], z: P(T0, dwU, 0, mv)[2], ax: T0.ax[0], az: T0.ax[2], nx: T0.az[0], nz: T0.az[2], half: 1.88 };
    for (const u of [gap0, gap1]) pillar(u, gb, ga + mh, mv);
    // portão: de carro + portãozinho
    const gk = prof === 2 ? pick(['lam', 'lam', 'chapa', 'mad']) : prof === 3 ? pick(['chapa', 'grade']) : prof === 0 ? pick(['grade', 'chapa', 'grade']) : pick(['chapa', 'mad', 'grade', 'lam']);
    const gc = gk === 'mad' ? pick(CV2.wood) : gk === 'lam' ? (ch(0.6) ? CV2.white : CV2.dark) : gcol;
    const small = ch(0.6), g1 = small ? gap1 - 0.95 : gap1 - 0.02;
    const Fg = frame(...P(T0, 0, 0, mv), A); Fg.o = P(T0, 0, 0, mv);
    const leaf = (u0, u1) => {
      if (gk === 'grade') { box(B, T0, u0, u1, gb, ga + 0.55, mv - 0.03, mv + 0.03, gc, gc, F_LAMINA); qv(D, Fg, u0, u1, ga + 0.55, ga + gh - 0.05, 0, gc, F_GRADE);
        box(B, T0, u0, u1, ga + gh - 0.06, ga + gh, mv - 0.03, mv + 0.03, gc, gc); for (const u of [u0, u1]) box(B, T0, u - 0.03, u + 0.03, gb, ga + gh, mv - 0.03, mv + 0.03, gc, gc); }
      else box(B, T0, u0, u1, gb, ga + gh, mv - 0.04, mv + 0.04, gc, gc, gk === 'mad' ? F_TABUA : gk === 'lam' ? F_LAMINA : ch(0.5) ? F_LAMINA : F_PLAIN);
    };
    if (CAUD) { CASA_CAUD.gate = { T: T0, u0: small ? g1 + 0.12 : gap0 + 0.02, u1: gap1 - 0.02, y0: gb, y1: ga + gh, mv, gk, c: gc }; CASA_CAUD.T0 = T0; CASA_CAUD.D2 = D2; }
    if (!CAUD || small) leaf(gap0 + 0.02, g1);
    if (small) { box(B, T0, g1, g1 + 0.12, gb, ga + gh + 0.05, mv - 0.14, mv + 0.14, capC, pilC); if (!CAUD) leaf(g1 + 0.12, gap1 - 0.02); }
    maskRect(T0, gap0, gap1, mv - 0.1, mv + 0.1);
    // relógio de luz, campainha e número no pilar do portão
    { const side = R ? 1 : -1, ub = side > 0 ? gap1 + 0.35 : gap0 - 0.85, Fm = Fg, mvF = (ms === 4 ? 0.12 : 0.12);
      slab(D, Fm, ub, ub + 0.5, ga + 1.0, ga + 1.55, mvF, mvF + 0.16, hex('#d9d8d0')); qv(D, Fm, ub + 0.1, ub + 0.4, ga + 1.2, ga + 1.42, mvF + 0.165, hex('#3b4a55'));
      slab(D, Fm, ub + 0.6, ub + 0.75, ga + 1.35, ga + 1.55, mvF, mvF + 0.04, hex('#2b2b2d'));
      if (ch(0.6)) slab(D, Fm, ub + 0.85, ub + 1.15, ga + 1.6, ga + 1.75, mvF, mvF + 0.02, ch(0.5) ? hex('#2d5c8a') : hex('#c9b26a')); }
    // lixeira de grade num poste, na calçada
    if (hf & 16) {
      const lu = GPL ? gap1 + 1.4 : (gap1 < W2 - 0.6 ? W2 - 0.8 : -W2 + 0.8), p = P(T0, lu, 0, mv + 0.6), gy = surfAt(p[0], p[2]), TL = frame(p[0], gy, p[2], A);
      box(B, TL, -0.03, 0.03, 0, 1.1, -0.03, 0.03, hex('#55595f'), hex('#55595f'));
      box(B, TL, -0.3, 0.3, 1.1, 1.42, -0.2, 0.2, hex('#4a4038'), hex('#4a4038'), F_GRADEQ, true);
      box(B, TL, -0.3, 0.3, 1.1, 1.13, -0.2, 0.2, hex('#4a4038'), hex('#4a4038'));
      maskCircle(p[0], p[2], 0.15); PROPS.push({ k: 'lixeira', x: p[0], z: p[2], a: A });
    }
  }
  }
  // muros: só guarda o estilo desta casa; todos os muros do bairro são feitos juntos no fim (uma linha contínua por divisa, sem frestas)
  if (LOT && LOT.length >= 3) { const dcol = ch(0.5) ? CV2.reboco : jit(hex('#d8d4ca'), r, 0.03);
    HOUSE_WALLS.push({ h, L: LOT, S: h.S, gate: HW_GATE, noMuro: noMuro || condo, ds: { col: dcol, fl: dcol === CV2.reboco ? F_REBOCO : F_PLAIN, cap: hex('#b9b5ab') },
      fs: HW_FS || { col: dcol, fl: F_PLAIN, cap: hex('#b9b5ab'), pil: dcol, pilFl: F_PLAIN, ms: 0, mh: 1.9, mur: 0.9, gcol, band: null } }); }
  if (false) {
    const dcol = ch(0.5) ? CV2.reboco : jit(hex('#d8d4ca'), r, 0.03), dfl = dcol === CV2.reboco ? F_REBOCO : F_PLAIN, dcap = hex('#b9b5ab');
    const mine = [], nearMine = (x, z, ie) => mine.some(w => { if (w[4] === ie) return false; const dx = w[2] - w[0], dz = w[3] - w[1], L2 = dx * dx + dz * dz || 1; let t = ((x - w[0]) * dx + (z - w[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(w[0] + dx * t - x, w[1] + dz * t - z) < 0.35; });
    const chains = [], endChain = () => { const C = chains[chains.length - 1]; if (C) C.open = false; };
    for (let i = 0; i < LOT.length; i++) { if (i === FE) { endChain(); continue; }
      const a = LOT[i], b = LOT[(i + 1) % LOT.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.3) continue;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), Te = frame(a[0], 0, a[1], ang), n = Math.max(1, Math.ceil(len / 1.0));
      // lado de fora do muro (longe da casa): se a calçada está logo ali, o muro encosta nela
      const mx0 = (a[0] + b[0]) / 2 - cx, mz0 = (a[1] + b[1]) / 2 - cz, sgo = (-Math.sin(ang) * mx0 + Math.cos(ang) * mz0) > 0 ? 1 : -1;
      const offE = sm => { let pv = null; for (let t = -4; t < 1.2; t += 0.04) { const p = P(Te, sm, 0, sgo * t); if (!walkAt(p[0], p[2])) pv = t; else if (pv !== null) return sgo * (pv - 0.09); } return null; };   // encosta na calçada (para dentro ou para fora; rua curva)
      // pontos ao longo da borda, cada um encostado na calçada quando ela está perto; o muro liga os pontos (segue a curva da calçada)
      const onx = -Math.sin(ang) * sgo, onz = Math.cos(ang) * sgo;   // normal para fora do terreno
      let sh = 0; for (const f of [0.2, 0.5, 0.8]) { const p = P(Te, len * f, 0, 0); if (curbSnap([p[0], p[2]], onx, onz)) sh++; } const street = sh >= 2;   // borda de rua (a calçada está do lado de fora dela)
      const Q = []; for (let k = 0; k <= n; k++) { const p = P(Te, len * k / n, 0, 0), q = [p[0], p[2]];
        if (street) { const cs = curbSnap(q, onx, onz); Q.push(cs || offWalk(q, onx, onz)); continue; }
        // divisa: se a ponta entra na calçada, termina exatamente onde a calçada começa
        const eq = fieldE(q[0], q[1]); if (k > 0 && eq < 0.14) { let lo = len * (k - 1) / n, hi = len * k / n; const pl = P(Te, lo, 0, 0);
          if (fieldE(pl[0], pl[2]) >= 0.14) { for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2, pm = P(Te, m, 0, 0); if (fieldE(pm[0], pm[2]) < 0.14) hi = m; else lo = m; } const pe = P(Te, lo, 0, 0); Q.push([pe[0], pe[2]]); continue; } }
        if (k === 0 && eq < 0.14) { let lo = 0, hi = len / n; for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2, pm = P(Te, m, 0, 0); if (fieldE(pm[0], pm[2]) < 0.14) lo = m; else hi = m; } const pe = P(Te, hi, 0, 0); Q.push([pe[0], pe[2]]); continue; }
        Q.push(offWalk(q, onx, onz)); }
      // cada pedaço aceito entra numa corrente contínua (o muro é desenhado inteiro no fim, como uma peça só)
      const oL = (q) => { const x = q[0] + onx * 0.4, z = q[1] + onz * 0.4; return fieldE(x, z) <= 0 ? roadY(x, z) + SW_Y : groundAt(x, z); };
      const take = (qa, qb) => { const sl = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); if (sl < 0.05 || walkAt((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2)) { endChain(); return; }
        // muro de divisa/fundo: vai do lado mais baixo (vizinho, calçada ou o próprio lote) até 1,95 m acima do lado mais alto
        const inL = h.S !== undefined ? h.S : groundAt((qa[0] + qb[0]) / 2 - onx * 0.4, (qa[1] + qb[1]) / 2 - onz * 0.4), oa = oL(qa), ob = oL(qb);
        const top = Math.max(inL, (oa + ob) / 2) + 1.95, bot = Math.min(inL, oa, ob) - 0.6;
        let C = chains[chains.length - 1]; const lp = C && C.open ? C.pts[C.pts.length - 1] : null;
        if (!lp || Math.hypot(lp[0] - qa[0], lp[1] - qa[1]) > 0.35) { C = { pts: [qa], top: [], bot: [], open: true }; chains.push(C); }
        else if (Math.hypot(lp[0] - qa[0], lp[1] - qa[1]) > 0.02) { C.pts.push(qa); C.top.push(top); C.bot.push(bot); }
        C.pts.push(qb); C.top.push(top); C.bot.push(bot);
        const an = Math.atan2(qb[1] - qa[1], qb[0] - qa[0]), Ts = frame(qa[0], 0, qa[1], an);
        maskRect(Ts, 0, sl, -0.15, 0.15); addWall({ h, a: qa, b: qb }); mine.push([qa[0], qa[1], qb[0], qb[1], i]); if (street) padWalk(qa, qb, -Math.sin(ang) * sgo, Math.cos(ang) * sgo); };
      for (let k = 0; k < n; k++) { const qa = Q[k], qb = Q[k + 1], m = [(qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2], em = fieldE(m[0], m[1]), lm = loc(m);
        const dx = qb[0] - qa[0], dz = qb[1] - qa[1], dl = Math.hypot(dx, dz) || 1;
        const ok = !inLmLot(m[0], m[1], 0.3) && !(Math.abs(lm[0]) < W2 + 0.15 && Math.abs(lm[1]) < D2 + 0.15) && !(em <= -0.05) && !inOtherHouse(m[0], m[1], h) && !nearWall(m[0], m[1], h, 0.3, dx / dl, dz / dl) && !nearMine(m[0], m[1], i) && !crossWall(qa[0], qa[1], qb[0], qb[1], h);
        if (!ok) { endChain(); continue; }
        take(qa, qb); }
      }
    // a corrente que termina no último canto e a que começa no primeiro viram uma só (o muro dá a volta no canto sem emenda)
    if (chains.length > 1) { const F = chains[0], Lc = chains[chains.length - 1], e = Lc.pts[Lc.pts.length - 1], st = F.pts[0];
      if (Lc.open && Math.hypot(e[0] - st[0], e[1] - st[1]) < 0.35) { if (Math.hypot(e[0] - st[0], e[1] - st[1]) > 0.02) { Lc.top.push(F.top[0]); Lc.bot.push(F.bot[0]); Lc.pts.push(st); } Lc.pts.push(...F.pts.slice(1)); Lc.top.push(...F.top); Lc.bot.push(...F.bot); chains.shift(); } }
    for (const C of chains) if (C.pts.length >= 2) wallRibbon(B, C.pts, C.top, C.bot, { col: dcol, fl: dfl, cap: dcap });
  }
  maskRect(T, -W2, W2, -D2, D2);
  if (pool) {
    const P0 = frame(px, 0, pz, ang), [pmin, pmax] = cornersH(P0, pd + 2, pw + 2), PT = frame(px, pmax + 0.06, pz, ang);
    box(B, PT, -pd / 2 - 1, pd / 2 + 1, pmin - pmax - 0.5, 0, -pw / 2 - 1, pw / 2 + 1, hex('#e7dcc3'), STONE);
    const pq = (u, v, y) => P(PT, u, y, v);
    B.quad(pq(-pd / 2, -pw / 2, 0.03), pq(pd / 2, -pw / 2, 0.03), pq(pd / 2, pw / 2, 0.03), pq(-pd / 2, pw / 2, 0.03), UP, hex('#3fb4e0'), F_WATER);
    maskRect(PT, -pd / 2, pd / 2, -pw / 2, pw / 2);
  }
}
// terreno de cada casa calculado antes de tudo (o mesmo que a casa usa), para nivelar os lotes juntos
function lotPrep(h) {
  if (h.LOTc !== undefined) return h.LOTc;
  const [cx, cz, w, d, ang, , , , , , , , , face] = h, hf = h[15] || 0, setb0 = h[16] || 3;
  if ((hf & 32) !== 0) return (h.LOTc = null);
  const Ta = frame(cx, 0, cz, ang), sg0 = (Math.cos(face) * Ta.az[0] + Math.sin(face) * Ta.az[2]) > 0 ? 1 : -1, A = sg0 > 0 ? ang : ang + Math.PI;
  const T0 = frame(cx, 0, cz, A), W2 = w / 2, D2 = d / 2;
  let setb = setb0;
  { let eff = 1e9; for (const uu of [-W2 * 0.85, 0, W2 * 0.85]) for (let t = -0.2; t < setb0 + 2; t += 0.1) { const p = P(T0, uu, 0, D2 + t), rs = roadSurf(p[0], p[2]); if (rs && rs.e <= 0 && !rs.foot) { eff = Math.min(eff, t); break; } }
    if (eff < setb0 + 0.15) setb = Math.max(0.5, eff - 0.2); }
  return (h.LOTc = houseLot(h, T0, W2, D2, D2 + Math.max(setb, 0.6)));
}
// ---- terrenos nivelados (como na vida real em rua de ladeira): o lote inteiro vira um platô plano na altura da calçada em frente à casa.
// Onde o morro é mais alto, ele é cortado (muro de arrimo atrás/do lado); onde é mais baixo, o lote é aterrado (muro de arrimo segurando o aterro).
if (CASAS2) {
  for (const h of W.houses) { if (h.S === undefined) continue; const L = lotPrep(h); if (!L || L.length < 3) continue;
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; for (const p of L) { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mnz = Math.min(mnz, p[1]); mxz = Math.max(mxz, p[1]); }
    const pl = { poly: L, S: h.S, h, mnx, mxx, mnz, mxz, blk: !!L.blk }; PLOTS.push(pl);
    for (let gx = Math.floor(mnx / PLG_S); gx <= Math.floor(mxx / PLG_S); gx++) for (let gz = Math.floor(mnz / PLG_S); gz <= Math.floor(mxz / PLG_S); gz++) { const k = gx * 100003 + gz; (PLG.get(k) || PLG.set(k, []).get(k)).push(pl); } }
  // corte: o morro (malha de 5 m) desce até abaixo do platô em toda célula que encosta no lote, para não furar o chão do terreno
  // pátio plano da AEDB (quadra, campo, prédios) não é rebaixado pelo lote do vizinho
  const keepFlat = (x, z) => { const [u, b] = aedbLoc(x, z); return u > 6 && u < 185 && b > -15 && b < 113; };
  for (const pl of PLOTS) { const cut = (x, z) => { const i = Math.floor((x - EX0) / TS), j = Math.floor((z - EZ0) / TS); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= LW || jj >= LH) continue; const k = jj * LW + ii; if (LAT[k] > pl.S - 0.08 && !keepFlat(EX0 + ii * TS, EZ0 + jj * TS)) LAT[k] = pl.S - 0.08; } };
    const Q = pl.poly; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.0); for (let k = 0; k <= n; k++) cut(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); }
    for (let x = Math.floor(pl.mnx) + 0.5; x < pl.mxx; x += 1.5) for (let z = Math.floor(pl.mnz) + 0.5; z < pl.mxz; z += 1.5) { let ins = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > z) !== (Q[j][1] > z) && x < (Q[j][0] - Q[i][0]) * (z - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) ins = !ins; if (ins) cut(x, z); } }
  window.__plots = PLOTS.length;
}
// morro furando o asfalto (cruzamentos onde as ruas se juntam em curva): o terreno desce por baixo da pista
{ let nLow = 0; fgCells((i, j) => { if ((i & 1) || (j & 1)) return; const k0 = i * FG_NZ + j, k1 = k0 + FG_NZ; if (FG_F[k0]) return;
    if (Math.max(FG_E[k0], FG_E[k1], FG_E[k0 + 1], FG_E[k1 + 1]) > 0) return;
    const walk = FG_C[k0] + FG_C[k1] + FG_C[k0 + 1] + FG_C[k1 + 1] > 0.3 * FQ * 4;   // calçada: o morro não pode aparecer em cima do piso dela
    const x = SWX0 + (i + 0.5) * SWG, z = SWZ0 + (j + 0.5) * SWG, ry = roadY(x, z) + (walk ? SW_Y - 0.12 : 0); if (groundAt(x, z) <= ry + (walk ? 0.08 : 0.1)) return;
    const li = Math.floor((x - EX0) / TS), lj = Math.floor((z - EZ0) / TS);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const ii = li + a, jj = lj + b; if (ii < 0 || jj < 0 || ii >= LW || jj >= LH) continue; const k = jj * LW + ii; if (LAT[k] > ry - 0.2) { LAT[k] = ry - 0.2; nLow++; } } });
  window.__roadLow = nLow; }
LOT389();   // de novo depois dos cortes dos vizinhos
await buildTerrainMesh();
function insetPoly(Q, d, ccw) {   // polígono recuado d metros para dentro (canto em esquadro, sem passar de 3d)
  const n = Q.length, out = [], sg = ccw ? 1 : -1;
  for (let i = 0; i < n; i++) { const p = Q[(i + n - 1) % n], c = Q[i], q = Q[(i + 1) % n];
    const l1 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, l2 = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1;
    const n1 = [-(c[1] - p[1]) / l1 * sg, (c[0] - p[0]) / l1 * sg], n2 = [-(q[1] - c[1]) / l2 * sg, (q[0] - c[0]) / l2 * sg];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz); if (ml < 1e-4) { mx = n2[0]; mz = n2[1]; } else { mx /= ml; mz /= ml; }
    const k = Math.min(3, 1 / Math.max(0.2, mx * n2[0] + mz * n2[1])); out.push([c[0] + mx * d * k, c[1] + mz * d * k]); }
  return out;
}
function clipBox(P, x0, z0, x1, z1) {   // recorta um polígono qualquer por um retângulo (Sutherland–Hodgman)
  let R = P; for (const [ax, v, keep] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const I = R; R = []; if (!I.length) break;
    for (let i = 0; i < I.length; i++) { const a = I[i], b = I[(i + 1) % I.length], ia = (a[ax] - v) * keep >= 0, ib = (b[ax] - v) * keep >= 0;
      if (ia) R.push(a); if (ia !== ib) { const t = (v - a[ax]) / (b[ax] - a[ax]); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } }
  return R;
}
if (CASAS2) {   // chão de cada lote e as paredes de arrimo nas bordas onde o vizinho/morro/calçada está mais alto ou mais baixo
  const GR = [hex('#6fa64a'), hex('#63a044'), hex('#79ad50')], ARR = hex('#b3aea3'), ARR2 = hex('#a6a196');
  const outLv = (x, z) => fieldE(x, z) <= 0 ? roadY(x, z) + SW_Y : groundAt(x, z);
  for (const pl of PLOTS) { const Q = pl.poly, S = pl.S, c = GR[Math.floor(srand(Math.floor(pl.mnx), Math.floor(pl.mnz)) * 3) % 3];
    let ar = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; ar += a[0] * b[1] - b[0] * a[1]; } const ccw = ar > 0;
    const B = chunkB((pl.mnx + pl.mxx) / 2, (pl.mnz + pl.mxz) / 2);
    // chão um pouco para dentro da divisa: o muro fica numa grade de 25 cm e o chão não pode sair pela frente dele (risco de grama no muro)
    const QI = insetPoly(Q, 0.25, ccw);
    if (pl.blk) for (const [i0, i1, i2] of triangulate(QI)) B.tri([QI[i0][0], S, QI[i0][1]], [QI[i1][0], S, QI[i1][1]], [QI[i2][0], S, QI[i2][1]], UP, c, F_TEX);
    else { const g = 0.5; for (let x = Math.floor(pl.mnx / g) * g; x < pl.mxx; x += g) for (let z = Math.floor(pl.mnz / g) * g; z < pl.mxz; z += g) {   // terreno antigo: chão só fora da rua/calçada
      const cx_ = x + g / 2, cz_ = z + g / 2; let ins = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > cz_) !== (Q[j][1] > cz_) && cx_ < (Q[j][0] - Q[i][0]) * (cz_ - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) ins = !ins;
      if (!ins || fieldE(cx_, cz_) < 0.15) continue;
      const sq = [[x, z], [x + g, z], [x + g, z + g], [x, z + g]];
      if (sq.every(([px, pz]) => inPoly(px, pz, QI))) { B.quad([x, S, z], [x + g, S, z], [x + g, S, z + g], [x, S, z + g], UP, c, F_TEX); continue; }
      const P_ = clipBox(QI, x, z, x + g, z + g); if (P_.length >= 3) for (const [i0, i1, i2] of triangulate(P_)) B.tri([P_[i0][0], S, P_[i0][1]], [P_[i1][0], S, P_[i1][1]], [P_[i2][0], S, P_[i2][1]], UP, c, F_TEX); } }
    for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
      let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if (!ccw) { nx = -nx; nz = -nz; }   // normal para fora do lote
      { const mx = (a[0] + b[0]) / 2 + nx * 0.05, mz = (a[1] + b[1]) / 2 + nz * 0.05; if (plotAt(mx, mz) === pl) { nx = -nx; nz = -nz; } }
      const n = Math.max(1, Math.ceil(L / 2));
      for (let k = 0; k < n; k++) { const x0 = a[0] + (b[0] - a[0]) * k / n, z0 = a[1] + (b[1] - a[1]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, z1 = a[1] + (b[1] - a[1]) * (k + 1) / n;
        if (fieldE((x0 + x1) / 2, (z0 + z1) / 2) < 0.1) continue;   // borda que cai na rua: sem parede de arrimo
        const o0 = outLv(x0 + nx * 0.3, z0 + nz * 0.3), o1 = outLv(x1 + nx * 0.3, z1 + nz * 0.3);
        if (Math.abs(o0 - S) < 0.04 && Math.abs(o1 - S) < 0.04) continue;
        const lo0 = Math.min(S, o0) - 0.25, lo1 = Math.min(S, o1) - 0.25, hi0 = Math.max(S, o0) + 0.005, hi1 = Math.max(S, o1) + 0.005;
        B.quad([x0, hi0, z0], [x1, hi1, z1], [x1, lo1, z1], [x0, lo0, z0], [nx, 0, nz], ARR, F_PLAIN);       // visto de fora (aterro mais alto que o vizinho)
        B.quad([x1, hi1, z1], [x0, hi0, z0], [x0, lo0, z0], [x1, lo1, z1], [-nx, 0, -nz], ARR2, F_PLAIN); } } }   // visto de dentro (corte no morro)
}
await LOADY(59, 'Levantando as paredes');   // tela de carregamento: atualiza e deixa a tela respirar
for (const h of W.houses) {
  if (CASAS2) { houseV2(h); continue; }
  const [cx, cz, w, d, ang, floors, wc, rc, pool, px, pz, pw, pd, face, seed] = h;
  const hf = h[15] || 0, setb = h[16] || 0, real = (hf & 4) !== 0;
  const r = rngFor(cx, cz, seed);
  const B = chunkB(cx, cz);
  const T0 = frame(cx, 0, cz, ang);
  const [hmin, hmax0] = cornersH(T0, w, d), hmax = h.S !== undefined ? h.S : hmax0;   // base na altura da calçada
  const T = frame(cx, hmax + 0.05, cz, ang);
  const wall = jit(WALLS[(wc + seed) % WALLS.length], r, 0.04);
  const H = floors * 3.0;
  const sg = (Math.cos(face) * T.az[0] + Math.sin(face) * T.az[2]) > 0 ? 1 : -1;
  const vf = sg * d / 2;
  // foundation / retaining base on slopes (arrimo)
  box(B, T, -w / 2 - 0.15, w / 2 + 0.15, hmin - hmax - 0.6, 0.0, -d / 2 - 0.15, d / 2 + 0.15, STONE, STONE);
  box(B, T, -w / 2, w / 2, 0, 0.35, -d / 2 - 0.05, d / 2 + 0.05, WALLGRAY, WALLGRAY);
  box(B, T, -w / 2, w / 2, 0.35, H, -d / 2, d / 2, wall, wall);
  if (floors === 2 && r() < 0.5) box(B, T, -w / 2 - 0.05, w / 2 + 0.05, 2.9, 3.1, -d / 2 - 0.05, d / 2 + 0.05, SILL, SILL);
  const roofType = rc === 3 ? 'flat' : (r() < 0.5 ? 'gable' : 'hip');
  const rcol = jit(ROOFS[rc], r, 0.06);
  if (roofType === 'flat') {
    box(B, T, -w / 2 - 0.1, w / 2 + 0.1, H, H + 0.6, -d / 2 - 0.1, d / 2 + 0.1, hex('#d8d4cb'), wall);
    if (r() < 0.8) { const tu = (r() - 0.5) * (w - 3), tv = (r() - 0.5) * (d - 3); box(B, T, tu - 0.8, tu + 0.8, H + 0.6, H + 1.9, tv - 0.8, tv + 0.8, hex('#3b78c4'), hex('#2f66ad')); }
  } else {
    const rh = Math.min(w, d) * (roofType === 'gable' ? 0.32 : 0.3);
    if (w >= d) (roofType === 'gable' ? gableRoof(B, T, w, d, H, rh, 0.55, rcol, wall) : hipRoof(B, T, w, d, H, rh, 0.55, rcol));
    else {
      const T2 = { o: T.o, ax: T.az, ay: T.ay, az: [-T.ax[0], 0, -T.ax[2]] };
      (roofType === 'gable' ? gableRoof(B, T2, d, w, H, rh, 0.55, rcol, wall) : hipRoof(B, T2, d, w, H, rh, 0.55, rcol));
    }
    if (hf & 1) { // placas solares on one slope
      const [Tr, wr, dr] = w >= d ? [T, w, d] : [{ o: T.o, ax: T.az, ay: T.ay, az: [-T.ax[0], 0, -T.ax[2]] }, d, w];
      const yv = v => H + rh * (1 - Math.abs(v) / (dr / 2)) + 0.07;
      const v0 = -dr / 2 + 0.8, v1 = -0.7, uh = wr * (roofType === 'hip' ? 0.22 : 0.32);
      const n = Math.max(2, Math.round(uh * 2 / 1.05));
      for (let k = 0; k < n; k++) { const a = -uh + 2 * uh * k / n + 0.04, b = -uh + 2 * uh * (k + 1) / n - 0.04;
        const p0 = P(Tr, a, yv(v0), v0), p1 = P(Tr, b, yv(v0), v0), p2 = P(Tr, b, yv(v1), v1), p3 = P(Tr, a, yv(v1), v1);
        B.quad(p0, p1, p2, p3, faceN(p0, p1, p2, true), hex('#1f2f4f'), F_PLAIN); }
    }
  }
  const garage = w >= 10 && r() < 0.75;
  const gu = garage ? (r() < 0.5 ? -1 : 1) * (w / 2 - 2.1) : 0;
  const du = garage ? -gu * 0.35 : (r() - 0.5) * (w - 4);
  if (garage) wallFeat(B, T, gu - 1.5, gu + 1.5, 0.05, 2.5, vf, sg, GARAGE);
  wallFeat(B, T, du - 0.55, du + 0.55, 0.35, 2.4, vf, sg, DOOR);
  for (let f = 0; f < floors; f++) {
    const y0 = f * 3 + 1.0, y1 = f * 3 + 2.3;
    const nwin = Math.max(1, Math.floor((w - 2) / 3.2));
    for (let k = 0; k < nwin; k++) {
      const u = -w / 2 + 1.6 + (k + 0.5) * (w - 3.2) / nwin;
      const front = !(f === 0 && (Math.abs(u - du) < 1.4 || (garage && Math.abs(u - gu) < 2.2)));
      if (front) { wallFeat(B, T, u - 0.6, u + 0.6, y0, y1, vf, sg, k % 2 ? GLASS : GLASS2); wallFeat(B, T, u - 0.75, u + 0.75, y0 - 0.18, y0, vf, sg, SILL); }
      wallFeat(B, T, u - 0.6, u + 0.6, y0, y1, -vf, -sg, GLASS);
    }
    const nside = Math.max(1, Math.floor((d - 2) / 3.5));
    for (let k = 0; k < nside; k++) {
      const v = -d / 2 + 1.5 + (k + 0.5) * (d - 3) / nside;
      if (r() < 0.7) sideFeat(B, T, v - 0.5, v + 0.5, y0, y1, w / 2, 1, GLASS);
      if (r() < 0.7) sideFeat(B, T, v - 0.5, v + 0.5, y0, y1, -w / 2, -1, GLASS);
    }
  }
  // driveway draped on the ground
  const dwU = garage ? gu : du;
  const nDrive = real ? Math.ceil((setb + 1.6) / 2) : 5;
  for (let k = 0; k < nDrive; k++) {
    const va = vf + sg * 2 * k, vb = vf + sg * 2 * (k + 1);
    const D = (u, v) => { const p = P(T0, u, 0, v); return [p[0], Math.max(groundAt(p[0], p[2]), k === 0 ? 0 : -1e9) + 0.09, p[2]]; };
    B.quad(D(dwU - 1.5, va), D(dwU + 1.5, va), D(dwU + 1.5, vb), D(dwU - 1.5, vb), UP, C.concrete, F_TEX);
  }
  // front wall (muro) with a gap at the driveway
  const mv = vf + sg * (real ? setb : 2.4), mh = real ? 1.9 : r() < 0.3 ? 1.0 : 1.7, mcol = r() < 0.5 ? wall : jit(WALLGRAY, r, 0.05);
  const gap0 = dwU - 1.7, gap1 = dwU + 1.7, mu0 = real ? -w / 2 - 0.4 : -w / 2 - 1.2, mu1 = real ? w / 2 + 0.4 : w / 2 + 1.2;
  const GRAD = [hex('#f2f2ee'), hex('#1e1f22'), hex('#6b4428'), hex('#2f4a36'), hex('#8a8f96')];
  const gcol = GRAD[seed % GRAD.length];
  const muro = (u0, u1) => {
    const pa = P(T0, u0, 0, mv), pb = P(T0, u1, 0, mv);
    let ha = groundAt(pa[0], pa[2]), hb = groundAt(pb[0], pb[2]);
    const lo = Math.min(ha, hb); if (h.S !== undefined) { ha = hb = h.S; }
    if (real && (hf & 2)) { // gradil: low wall + iron bars + pillars
      const y0 = Math.min(lo, ha) - 0.6, yb = Math.max(ha, hb) + 0.7, yt = Math.max(ha, hb) + mh;
      box(B, T0, u0, u1, y0, yb, mv - 0.12, mv + 0.12, hex('#e2ddd2'), mcol);
      box(B, T0, u0, u1, yt - 0.06, yt, mv - 0.03, mv + 0.03, gcol, gcol);
      for (let u = u0 + 0.12; u < u1 - 0.05; u += 0.22) box(B, T0, u - 0.025, u + 0.025, yb, yt, mv - 0.025, mv + 0.025, gcol, gcol);
      for (const u of [u0, u1]) box(B, T0, u - 0.18, u + 0.18, y0, yt + 0.12, mv - 0.18, mv + 0.18, mcol, mcol);
    } else box(B, T0, u0, u1, Math.min(lo, ha) - 0.6, Math.max(ha, hb) + mh, mv - 0.12, mv + 0.12, hex('#e2ddd2'), mcol);
    if (!(real && (hf & 2)) && mh >= 1.5 && u1 - u0 > 2) { const um = (u0 + u1) / 2, c = P(T0, um, 0, mv), sw = P(T0, um, 0, mv + sg * 1.3), ax = T0.ax;   // topo do muro (coruja) e calçada em frente (rato)
      MUROS.push({ x: c[0], z: c[2], y: Math.max(ha, hb) + mh, face: Math.atan2(sw[2] - c[2], sw[0] - c[0]), sx: sw[0], sz: sw[2], ax: ax[0], az: ax[2], L: u1 - u0 }); }
    maskRect(T0, u0, u1, mv - 0.15, mv + 0.15);
  };
  const condo = (hf & 32) !== 0;
  if (!condo && (real || r() < 0.85)) { if (gap0 > mu0) muro(mu0, gap0); if (gap1 < mu1) muro(gap1, mu1); }
  if (real && !condo) {
    // gate in the driveway gap (portão)
    const pa = P(T0, gap0, 0, mv), ga = h.S !== undefined ? h.S : groundAt(pa[0], pa[2]);
    box(B, T0, gap0, gap1, ga, ga + 2.0, mv - 0.05, mv + 0.05, gcol === GRAD[0] ? hex('#c9ccd0') : gcol, gcol);
    for (let u = gap0 + 0.2; u < gap1; u += 0.4) box(B, T0, u - 0.02, u + 0.02, ga + 0.1, ga + 1.9, mv - 0.07, mv + 0.07, hex('#00000000'.slice(0, 7)), hex('#2a2a2a'));
    maskRect(T0, gap0, gap1, mv - 0.1, mv + 0.1);
    // side walls between neighbouring lots, from the property line to the house
    for (const su of [-w / 2 - 0.4, w / 2 + 0.4]) { const pa2 = P(T0, su, 0, mv), g2r = groundAt(pa2[0], pa2[2]), g2 = h.S !== undefined ? h.S : g2r; const v0 = Math.min(mv, vf), v1 = Math.max(mv, vf); box(B, T0, su - 0.1, su + 0.1, Math.min(g2, g2r) - 0.6, g2 + 1.9, v0, v1, hex('#e2ddd2'), mcol); }
    // sacada (balcony) on sobrados
    if ((hf & 8) && floors === 2) {
      const bw = w * 0.55, bu = (r() - 0.5) * (w - bw - 1), y = 3.0;
      const vb0 = vf, vb1 = vf + sg * 1.3, lo = Math.min(vb0, vb1), hi = Math.max(vb0, vb1);
      box(B, T, bu - bw / 2, bu + bw / 2, y - 0.15, y, lo, hi, hex('#e9e5dc'), hex('#d8d3c8'));
      box(B, T, bu - bw / 2, bu + bw / 2, y + 0.95, y + 1.02, vb1 - 0.04, vb1 + 0.04, gcol, gcol);
      for (let u = bu - bw / 2 + 0.1; u < bu + bw / 2; u += 0.2) box(B, T, u - 0.02, u + 0.02, y, y + 0.95, vb1 - 0.02, vb1 + 0.02, gcol, gcol);
      for (const su of [bu - bw / 2, bu + bw / 2]) box(B, T, su - 0.02, su + 0.02, y + 0.95, y + 1.02, lo, hi, gcol, gcol);
      wallFeat(B, T, bu - 0.6, bu + 0.6, y, y + 2.2, vf, sg, hex('#5a3b26'));
    }
    // lixeira (trash basket on a pole) on the sidewalk
    if (hf & 16) {
      const lu = (gap1 < w / 2 - 0.6 ? w / 2 - 0.8 : -w / 2 + 0.8), lv = mv + sg * 0.6, p = P(T0, lu, 0, lv), gy = surfAt(p[0], p[2]);
      const TL = frame(p[0], gy, p[2], ang);
      box(B, TL, -0.03, 0.03, 0, 1.1, -0.03, 0.03, hex('#55595f'), hex('#55595f'));
      box(B, TL, -0.28, 0.28, 1.1, 1.45, -0.2, 0.2, hex('#7a7f86'), hex('#8f949a'));
      box(B, TL, -0.24, 0.24, 1.44, 1.46, -0.16, 0.16, hex('#2b2d30'), hex('#2b2d30'));
      maskCircle(p[0], p[2], 0.15); PROPS.push({ k: 'lixeira', x: p[0], z: p[2], a: ang });
    }
  }
  maskRect(T0, -w / 2, w / 2, -d / 2, d / 2);
  if (pool) {
    const P0 = frame(px, 0, pz, ang);
    const [pmin, pmax] = cornersH(P0, pd + 2, pw + 2);
    const PT = frame(px, pmax + 0.06, pz, ang);
    box(B, PT, -pd / 2 - 1, pd / 2 + 1, pmin - pmax - 0.5, 0, -pw / 2 - 1, pw / 2 + 1, hex('#e7dcc3'), STONE);
    const pq = (u, v, y) => P(PT, u, y, v);
    B.quad(pq(-pd / 2, -pw / 2, 0.03), pq(pd / 2, -pw / 2, 0.03), pq(pd / 2, pw / 2, 0.03), pq(-pd / 2, pw / 2, 0.03), UP, hex('#3fb4e0'), F_WATER);
    maskRect(PT, -pd / 2, pd / 2, -pw / 2, pw / 2);
  }
}

// ---------------- muros de todos os terrenos, feitos juntos ----------------
// Pinta cada terreno numa grade fina (25 cm). Os muros nascem das bordas entre áreas diferentes (terreno × terreno, terreno × calçada,
// terreno × terreno vazio). Cada divisa é uma linha só, compartilhada pelos dois vizinhos: não tem como sobrar fresta entre dois muros.
// Depois cada linha vira um muro contínuo (wallRibbon): segue curvas, e em ladeira desce em degraus com pilar.
if (CASAS2 && HOUSE_WALLS.length) {
  const G = 0.25, TB = 64, TL = new Map(), X0 = SWX0, Z0 = SWZ0;
  const tk = (i, j) => (i >> 6) * 100003 + (j >> 6);
  const getL = (i, j) => { const t = TL.get(tk(i, j)); return t ? t[(i & 63) * 64 + (j & 63)] : 0; };
  const setL = (i, j, v) => { const k = tk(i, j); let t = TL.get(k); if (!t) TL.set(k, t = new Int16Array(4096)); t[(i & 63) * 64 + (j & 63)] = v; };
  const raster = (Q, fn) => { let mnz = 1e9, mxz = -1e9; for (const p of Q) { mnz = Math.min(mnz, p[1]); mxz = Math.max(mxz, p[1]); }
    for (let j = Math.ceil((mnz - Z0) / G - 0.5); (j + 0.5) * G + Z0 <= mxz; j++) { const z = Z0 + (j + 0.5) * G, xs = [];
      for (let k = 0, m = Q.length - 1; k < Q.length; m = k++) { const a = Q[m], b = Q[k]; if ((a[1] > z) !== (b[1] > z)) xs.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.ceil((xs[k] - X0) / G - 0.5); X0 + (i + 0.5) * G < xs[k + 1]; i++) fn(i, j); } };
  // terrenos das casas: id = índice + 1; a beirinha de 14 cm junto da calçada fica de fora (é onde a frente do muro passa)
  HOUSE_WALLS.forEach((hw, n) => raster(hw.L, (i, j) => { const x = X0 + (i + 0.5) * G, z = Z0 + (j + 0.5) * G; setL(i, j, fieldE(x, z) < 0.45 ? -1 : n + 1); }));   // (faixa larga: a linha exata da frente é acertada depois)
  // fresta fina (até 50 cm) entre dois terrenos vira parte de um deles: a divisa fica uma linha só
  for (const [k, t] of TL) { const ti = Math.floor(k / 100003 + 1e-9), tj = k - ti * 100003;
    for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) { const c = a * 64 + b; if (t[c] !== 0) continue; const i = ti * 64 + a, j = tj * 64 + b;
      const pL = a > 0 ? t[c - 64] : getL(i - 1, j); if (pL > 0) { const q1 = a < 63 ? t[c + 64] : getL(i + 1, j); if (q1 > 0 || (q1 === 0 && getL(i + 2, j) > 0)) { t[c] = pL; continue; } }
      const pU = b > 0 ? t[c - 1] : getL(i, j - 1); if (pU > 0) { const q1 = b < 63 ? t[c + 1] : getL(i, j + 1); if (q1 > 0 || (q1 === 0 && getL(i, j + 2) > 0)) t[c] = pU; } } }
  // lugares feitos à mão têm os muros deles: as bordas com eles não ganham muro novo
  for (const Q of LM_LOTS) if (!Q.mato) raster(Q, (i, j) => setL(i, j, -2));
  // bordas entre células de rótulos diferentes (ao menos um lado é terreno de casa)
  const segs = new Map(); let nSeg = 0;   // vértice da grade -> lista de [vértice vizinho, chave do par]
  const vk = (i, j) => i * 100003 + j, addE = (a, b, key) => { const ea = [b, key, 0], eb = [a, key, 0]; ea[3] = eb; eb[3] = ea; (segs.get(a) || segs.set(a, []).get(a)).push(ea); (segs.get(b) || segs.set(b, []).get(b)).push(eb); nSeg++; };
  const pairK = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
  const edge = (L0, L1, va, vb) => { if (L0 === L1 || (L0 <= 0 && L1 <= 0) || L0 === -2 || L1 === -2) return; addE(va, vb, pairK(L0 + 2, L1 + 2)); };
  for (const [k, t] of TL) { const ti = Math.floor(k / 100003 + 1e-9), tj = k - ti * 100003, noW = !TL.has(tk((ti - 1) * 64, tj * 64)), noN = !TL.has(tk(ti * 64, (tj - 1) * 64));
    for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) { const c = a * 64 + b, L0 = t[c], i = ti * 64 + a, j = tj * 64 + b;
      const R_ = a < 63 ? t[c + 64] : getL(i + 1, j); if (R_ !== L0) edge(L0, R_, vk(i + 1, j), vk(i + 1, j + 1));
      const D_ = b < 63 ? t[c + 1] : getL(i, j + 1); if (D_ !== L0) edge(L0, D_, vk(i, j + 1), vk(i + 1, j + 1));
      if (a === 0 && noW && L0 !== 0) edge(L0, 0, vk(i, j), vk(i, j + 1));
      if (b === 0 && noN && L0 !== 0) edge(L0, 0, vk(i, j), vk(i + 1, j)); } }
  // liga as arestas em linhas (cada linha separa sempre o mesmo par de áreas; quebra onde três áreas se encontram)
  const lines = [], use = e => { e[2] = 1; e[3][2] = 1; };
  const vxz = v => { const i = Math.floor(v / 100003 + 1e-9), j = v - i * 100003; return [X0 + i * G, Z0 + j * G]; };
  const isNode = v => { const L = segs.get(v); if (L.length !== 2) return true; return L[0][1] !== L[1][1]; };
  const walk = (start, first) => { const pts = [start]; let cur = first[0]; const key = first[1]; use(first);
    while (true) { pts.push(cur); if (cur === start || isNode(cur)) break; const nx = segs.get(cur).find(e => !e[2] && e[1] === key); if (!nx) break; use(nx); cur = nx[0]; }
    return { pts: pts.map(vxz), key }; };
  for (const [v, L] of segs) if (isNode(v)) for (const e of L) if (!e[2]) lines.push(walk(v, e));
  for (const [v, L] of segs) for (const e of L) if (!e[2]) lines.push(walk(v, e));   // voltas fechadas
  // escada da grade -> linha reta/curva (Douglas-Peucker)
  const dpS = (P_, tol) => { if (P_.length < 3) return P_; let md = 0, mi = 0; const a = P_[0], b = P_[P_.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 1; k < P_.length - 1; k++) { const d = L < 1e-6 ? Math.hypot(P_[k][0] - a[0], P_[k][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - P_[k][1]) - (a[0] - P_[k][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = k; } }
    if (md <= tol) return [a, b]; return dpS(P_.slice(0, mi + 1), tol).slice(0, -1).concat(dpS(P_.slice(mi), tol)); };
  const inHouseAny = (x, z) => { for (const hw of HOUSE_WALLS) { const h = hw.h; if (Math.abs(x - h[0]) > 14 || Math.abs(z - h[1]) > 14) continue;
      if (hw.cs === undefined) { hw.cs = Math.cos(h[4]); hw.sn = Math.sin(h[4]); } const c = hw.cs, s_ = hw.sn, dx = x - h[0], dz = z - h[1], u = dx * c + dz * s_, v = -dx * s_ + dz * c; if (Math.abs(u) < h[2] / 2 + 0.12 && Math.abs(v) < h[3] / 2 + 0.12) return true; } return false; };
  const lvAt = (x, z) => fieldE(x, z) <= 0 ? roadY(x, z) + SW_Y : groundAt(x, z);
  let nWall = 0;
  for (const ln of lines) { const la = Math.floor(ln.key / 65536) - 2, lb = (ln.key % 65536) - 2;
    let P_ = ln.pts; const closed = Math.hypot(P_[0][0] - P_[P_.length - 1][0], P_[0][1] - P_[P_.length - 1][1]) < 1e-6;
    // dono do muro e tipo: frente (terreno × calçada), divisa (terreno × terreno) ou fundo/lado para terreno vazio
    const street = la === -1 || lb === -1, own = la > 0 && lb > 0 ? Math.min(la, lb) : Math.max(la, lb), hw = HOUSE_WALLS[own - 1]; if (!hw) continue;
    // a escadinha da grade volta para a linha exata da divisa (a borda de verdade do terreno de um dos dois lados)
    if (!street) { const polys = [la, lb].filter(o => o > 0).map(o => HOUSE_WALLS[o - 1].L);
      P_ = P_.map(p => { let best = null, bd = 0.45; for (const Q of polys) for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], [d, px, pz] = segDistT(p[0], p[1], a[0], a[1], b[0], b[1]); if (d < bd) { bd = d; best = [px, pz]; } } return best || p; }); }
    if (closed && P_.length > 4) { const h_ = Math.floor(P_.length / 2); P_ = dpS(P_.slice(0, h_ + 1), 0.04).slice(0, -1).concat(dpS(P_.slice(h_), 0.04)); } else P_ = dpS(P_, street ? 0.17 : 0.04);
    if (street && hw.noMuro) continue;
    // frente: cada ponto vai exatamente para a linha 14 cm para dentro da calçada (a escadinha da grade some)
    if (street) P_ = P_.map(p => fieldSnap(p[0], p[1]) || p);
    else if (P_.length >= 2) for (const end of [0, 1]) {   // divisa que chega na frente: estica até encostar no muro da frente (14 cm da calçada)
      const e = end ? P_[P_.length - 1] : P_[0], o = end ? P_[P_.length - 2] : P_[1]; if (fieldE(e[0], e[1]) > 0.7) continue;
      const dx = e[0] - o[0], dz = e[1] - o[1], l = Math.hypot(dx, dz) || 1; let lo = 0, hi = 1.0; if (fieldE(e[0] + dx / l * hi, e[1] + dz / l * hi) > 0.14) continue;
      for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (fieldE(e[0] + dx / l * m, e[1] + dz / l * m) > 0.14) lo = m; else hi = m; }
      const q = [e[0] + dx / l * lo, e[1] + dz / l * lo]; if (end) P_[P_.length - 1] = q; else P_[0] = q; }
    // curva suave da calçada: onde a reta entre dois pontos passaria por cima dela, o muro ganha pontos a cada 0,5 m e acompanha a curva (antes o pedaço sumia e ficava um buraco)
    if (street) P_ = P_.flatMap((a, k) => { const b = P_[k + 1]; if (!b) return [a]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5), em = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], L = [...Array(Math.max(0, n - 1))].map((_, i) => em((i + 1) / n));
      return L.some(p => fieldE(p[0], p[1]) < 0.04) ? [a, ...L.map(p => fieldSnap(p[0], p[1]) || p)] : [a]; });
    // corta em pedaços de até 0,5 m e tira o que cai dentro de casa ou no vão do portão
    const pieces = []; for (let k = 0; k < P_.length - 1; k++) { const a = P_[k], b = P_[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5));
      for (let q = 0; q < n; q++) pieces.push([[a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n], [a[0] + (b[0] - a[0]) * (q + 1) / n, a[1] + (b[1] - a[1]) * (q + 1) / n]]); }
    const gates = []; for (const o of [la, lb]) if (o > 0 && HOUSE_WALLS[o - 1].gate) gates.push(HOUSE_WALLS[o - 1].gate);
    const okP = ([a, b]) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inHouseAny(m[0], m[1])) return false; if (fieldE(m[0], m[1]) < 0.02) return false;
      for (const g of gates) { const dx = m[0] - g.x, dz = m[1] - g.z; if (Math.abs(dx * g.ax + dz * g.az) < g.half && Math.abs(dx * g.nx + dz * g.nz) < 1.2) return false; } return true; };
    const runs = []; let cur = null; for (const pc of pieces) { if (!okP(pc)) { cur = null; continue; } if (!cur) { cur = [pc[0]]; runs.push(cur); } cur.push(pc[1]); }
    const st = street ? hw.fs : hw.ds, H = street ? hw.fs.mh : 1.95;
    for (const run of runs) { if (run.length < 2) continue; const R = dpS(run, 0.01); if (R.length < 2) continue; let tl = 0; for (let k = 0; k < R.length - 1; k++) tl += Math.hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]); if (tl < 0.3) continue;
      const pTop = [], pBot = [], grade = street && hw.fs.ms === 4;
      for (let k = 0; k < R.length - 1; k++) { const a = R[k], b = R[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const l1 = lvAt(m[0] + nx * 0.4, m[1] + nz * 0.4), l2 = lvAt(m[0] - nx * 0.4, m[1] - nz * 0.4), la_ = lvAt(a[0] + nx * 0.4, a[1] + nz * 0.4), lb_ = lvAt(b[0] - nx * 0.4, b[1] - nz * 0.4);
        pTop.push(Math.max(l1, l2) + (grade ? hw.fs.mur : H)); pBot.push(Math.min(l1, l2, la_, lb_) - 0.6);
        const an = Math.atan2(dz, dx); maskRect(frame(a[0], 0, a[1], an), 0, l, -0.15, 0.15); addWall({ h: hw.h, a, b }); }
      const cx = R[0][0], cz = R[0][1], B = chunkB(cx, cz);
      let sd = 1; if (street) { const a = R[0], b = R[1], nx = -(b[1] - a[1]), nz = b[0] - a[0], q = [(a[0] + b[0]) / 2 + nx * 0.1, (a[1] + b[1]) / 2 + nz * 0.1]; sd = fieldE(q[0], q[1]) < fieldE((a[0] + b[0]) / 2 - nx * 0.1, (a[1] + b[1]) / 2 - nz * 0.1) ? 1 : -1; }
      const RB = wallRibbon(B, R, pTop, pBot, { col: st.col, fl: st.fl, cap: st.cap, pil: st.pil, pilFl: st.pilFl, band: street && st.band ? { col: st.band, side: sd } : null }); if (!RB) continue; nWall++;
      if (grade) { const D = chunkD(cx, cz);   // grade em cima do muro baixo: painéis acompanhando a linha, com montantes
        for (const S_ of RB.steps) { const yb = S_.top, yt = S_.top - hw.fs.mur + hw.fs.mh; let acc = 0;
          for (let k = S_.j0; k <= S_.j1; k++) { const a = RB.pts[k], b = RB.pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) continue; const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
            D.quad([a[0], yb + 0.05, a[1]], [b[0], yb + 0.05, b[1]], [b[0], yt, b[1]], [a[0], yt, a[1]], [nx, 0, nz], hw.fs.gcol, F_GRADE);
            const T = frame(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); box(B, T, 0, l, yt - 0.06, yt, -0.03, 0.03, hw.fs.gcol, hw.fs.gcol);
            for (let u = (2.2 - acc % 2.2) % 2.2; u < l; u += 2.2) box(B, T, u - 0.04, u + 0.04, yb, yt, -0.04, 0.04, hw.fs.gcol, hw.fs.gcol); acc += l; } } }
      else if (street && hw.fs.mh >= 1.5) for (const S_ of RB.steps) { let sl = 0; for (let k = S_.j0; k <= S_.j1; k++) sl += Math.hypot(RB.pts[k + 1][0] - RB.pts[k][0], RB.pts[k + 1][1] - RB.pts[k][1]); if (sl < 2) continue;
        const j = Math.floor((S_.j0 + S_.j1 + 1) / 2), A = RB.pts[j], Bq = RB.pts[Math.min(RB.pts.length - 1, j + 1)], len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) || 1, c = [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2];
        let nx = -(Bq[1] - A[1]) / len, nz = (Bq[0] - A[0]) / len; if (fieldE(c[0] + nx * 0.5, c[1] + nz * 0.5) > fieldE(c[0] - nx * 0.5, c[1] - nz * 0.5)) { nx = -nx; nz = -nz; }
        const sw = [c[0] + nx * 1.3, c[1] + nz * 1.3]; MUROS.push({ x: c[0], z: c[1], y: S_.top, face: Math.atan2(sw[1] - c[1], sw[0] - c[0]), sx: sw[0], sz: sw[1], ax: (Bq[0] - A[0]) / len, az: (Bq[1] - A[1]) / len, pts: RB.pts.slice(S_.j0, S_.j1 + 2) }); } } }
  window.__wallLines = [lines.length, nWall, nSeg];
}

