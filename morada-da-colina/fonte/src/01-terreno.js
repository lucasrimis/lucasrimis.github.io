// ---------------- terrain (real elevation, SRTM 30 m) ----------------
const DEM = W.dem, PJ = W.proj;
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;
const sstep = (a, b, x) => { const t = clampN((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ---- Serrinha: sítio que só se alcança de ônibus (fica cercado; ver BUS) ----
// fica longe do bairro (~10 km nas coordenadas do mundo): um lugar nunca aparece no outro; o jogo só desenha o lugar onde você está
const SITIO = true, SITIO_C = [7000, 7000], SITIO_W = 17, SITIO_L = 36, SITIO_Z = 420;   // centro, meia largura, meio comprimento, raio da "zona" da Serrinha
const inSerrinha = (x, z) => SITIO && Math.abs(x - SITIO_C[0]) < SITIO_Z && Math.abs(z - SITIO_C[1]) < SITIO_Z;
let SITIO_H = 120;   // altura do chão do vale (o painel mostra a altitude somando a base do mapa)
function serGround(x, z) {   // terreno próprio da Serrinha: vale plano (com o degrau da piscina) entre morros cobertos de mata; atrás do paredão, a serra sobe
  const u = x - SITIO_C[0], v = z - SITIO_C[1], du = Math.max(Math.abs(u) - 95, 0), dvf = Math.max(-56 - v, 0), dvb = Math.max(v - 42, 0), d = Math.hypot(du, Math.max(dvf, dvb));
  const step = -1.0 * sstep(-23.2, -27.5, v);
  return SITIO_H + step + 38 * sstep(0, 150, d) + 6 * Math.sin(u * 0.045 + 1.3) * Math.cos(v * 0.037) * sstep(0, 50, d) + 1.1 * dvb * sstep(0, 25, dvb);
}
function demRaw(x, z) {
  if (!DEM) return 0;
  const h = demRaw0(x, z), [u, b] = aedbLoc(x, z);   // AEDB: terreno plano, com uma rampa suave de 22 m em volta
  const du = Math.max(5.4 - u, 0, u - (b < 30 ? 186 : aedbWallU(Math.min(b, 114)))), db = Math.max(-b - 16, 0, b - 114), d = Math.hypot(du, db);   // na frente, o plano vai até depois da avenida (16 m): a avenida e a calçada ficam na mesma altura do terreno
  const h1 = d >= 22 ? h : h + (AEDB_H - h) * (1 - sstep(0, 22, d));
  return expoFlat(x, z, islFlat(x, z, pqFlat(x, z, h1)));
}
// Parque de Exposições: terreno plano dentro do muro (e até o outro lado da rua da frente), rampa suave de 22 m até o relevo de fora
function expoFlat(x, z, h) {
  if (x < -222 || x > 144 || z < -837 || z > -400) return h;
  if (EXPO_H === null) { let t = 0, n = 0; for (let a = -180; a <= 100; a += 20) for (let b = -790; b <= -520; b += 20) if (inPoly(a, b, EXPO_MURO)) { t += demRaw0(a, b); n++; } EXPO_H = n ? t / n : h; }
  if (inPoly(x, z, EXPO_MURO)) return EXPO_H;
  const d = polyEdgeDist(x, z, EXPO_MURO); if (d >= 30) return h;
  return h + (EXPO_H - h) * (1 - sstep(8, 30, d));
}
// quadra do Parque Colina + igreja e as ruas em volta: na vida real é tudo plano. Nivela na altura média do parque,
// com uma rampa suave de 35 m até o terreno original
// pracinha do alto (ilha da rotatória) e a rua em volta: nivela numa altura só, com rampa suave até o terreno de fora
const ISL = (() => { const a = (W.areas || []).find(a => a.t === 'island'); if (!a) return null; let x = 0, z = 0; for (const p of a.pts) { x += p[0]; z += p[1]; } x /= a.pts.length; z /= a.pts.length;
  let r = 0; for (const p of a.pts) r = Math.max(r, Math.hypot(p[0] - x, p[1] - z)); return { x, z, r, h: null }; })();
function islFlat(x, z, h) {
  if (!ISL) return h;
  const d = Math.hypot(x - ISL.x, z - ISL.z), R0 = ISL.r + 9, R1 = R0 + 40;   // plano até a calçada do outro lado da rua da rotatória; rampa de 40 m
  if (d >= R1) return h;
  if (ISL.h === null) { let t = 0, n = 0; for (let k = 0; k < 24; k++) for (const f of [0, 0.5, 0.95]) { const a = k / 24 * Math.PI * 2; t += demRaw0(ISL.x + Math.cos(a) * ISL.r * f, ISL.z + Math.sin(a) * ISL.r * f); n++; } ISL.h = t / n; }
  return h + (ISL.h - h) * (1 - sstep(R0, R1, d));
}
const PQ = (W.landmarks || []).find(l => l.type === 'parque');
let PQ_H = null;
function pqFlat(x, z, h) {
  if (!PQ) return h;
  const c = Math.cos(PQ.ang), s = Math.sin(PQ.ang), dx = x - PQ.x, dz = z - PQ.z, u = dx * c + dz * s, v = -dx * s + dz * c;
  const du = Math.max(-10 - u, 0, u - (PQ.L + 14)), dv = Math.max(-14 - v, 0, v - (PQ.W + 14)), d = Math.hypot(du, dv);
  if (d >= 35) return h;
  if (PQ_H === null) { let t = 0, n = 0; for (let a = 4; a < PQ.L - 4; a += 6) for (let b = 4; b < PQ.W - 4; b += 6) { t += demRaw0(PQ.x + a * c - b * s, PQ.z + a * s + b * c); n++; } PQ_H = n ? t / n : h; }
  return h + (PQ_H - h) * (1 - sstep(0, 35, d));
}
function demRaw0(x, z) {
  if (!DEM) return 0;
  const lon = x / PJ.KX + PJ.lon0, lat = -z / PJ.KZ + PJ.lat0;
  const c = clampN((lon - DEM.lon0) / DEM.step - 0.5, 0, DEM.cols - 1.0001), r = clampN((DEM.lat0 - lat) / DEM.step - 0.5, 0, DEM.rows - 1.0001);
  const i = Math.floor(r), j = Math.floor(c), fr = r - i, fc = c - j;
  const g = (ii, jj) => DEM.data[clampN(ii, 0, DEM.rows - 1) * DEM.cols + clampN(jj, 0, DEM.cols - 1)] / 10;
  const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const row = k => cr(g(i + k, j - 1), g(i + k, j), g(i + k, j + 1), g(i + k, j + 2), fc);
  return cr(row(-1), row(0), row(1), row(2), fr);
}
let DEM_MEAN = 0; if (DEM) { let s = 0; for (const v of DEM.data) s += v / 10; DEM_MEAN = s / DEM.data.length; }
function demFar(x, z) { // outside the playable extent: fade towards the mean
  const cx = clampN(x, EX0, EX1), cz = clampN(z, EZ0, EZ1), d = Math.hypot(x - cx, z - cz);
  return demRaw(x, z) * (1 - sstep(500, 900, d)) + DEM_MEAN * sstep(500, 900, d);
}
function segDistT(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? clampN(((x - ax) * dx + (z - az) * dz) / L, 0, 1) : 0, ex = x - (ax + t * dx), ez = z - (az + t * dz);
  return [Math.sqrt(ex * ex + ez * ez), ax + t * dx, az + t * dz];
}
// só a distância (sem criar array): para os laços quentes da abertura
function segD(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x - (ax + t * dx), ez = z - (az + t * dz); return Math.sqrt(ex * ex + ez * ez);
}
function polyEdgeDist(x, z, pts) { let b = 1e9; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; b = Math.min(b, segD(x, z, a[0], a[1], c[0], c[1])); } return b; }
function centroid(pts) { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; }

// road segments grid (for flattening the road beds)
const SW_Y = 0.33, AS_Y = 0.18;   // altura da calçada e do asfalto acima da linha da rua
const RG = 30, roadGrid = new Map();
for (const r of W.roads) {
  const reach = r.h + r.sw;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const a = r.pts[i], b = r.pts[i + 1], m = reach + 16;
    for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / RG); gx <= Math.floor((Math.max(a[0], b[0]) + m) / RG); gx++)
      for (let gz = Math.floor((Math.min(a[1], b[1]) - m) / RG); gz <= Math.floor((Math.max(a[1], b[1]) + m) / RG); gz++) {
        const k = gx * 100003 + gz; if (!roadGrid.has(k)) roadGrid.set(k, []); roadGrid.get(k).push([a, b, reach, r.h, r.t === 'footway']);
      }
  }
}
// single road-surface field: height of the nearest road centreline (constant across the road width)
class RSurf { constructor(e, ec, px, pz, foot, x, z) { this.e = e; this.ec = ec; this.px = px; this.pz = pz; this.foot = foot; this._x = x; this._z = z; this._h = undefined; } get h() { return this._h === undefined ? (this._h = roadH(this._x, this._z)) : this._h; } set h(v) { this._h = v; } }
function roadSurf(x, z) {
  const L = roadGrid.get(Math.floor(x / RG) * 100003 + Math.floor(z / RG)); if (!L) return null;
  let be = 1e9, bd = 0, bh = 0, bpx = 0, bpz = 0, bf = false, any = false;
  for (let k = 0; k < L.length; k++) { const sg = L[k], a = sg[0], b = sg[1], dx = b[0] - a[0], dz = b[1] - a[1], LL = dx * dx + dz * dz;
    let t = LL ? ((x - a[0]) * dx + (z - a[1]) * dz) / LL : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = a[0] + t * dx, pz = a[1] + t * dz, ex = x - px, ez = z - pz, d = Math.sqrt(ex * ex + ez * ez), e = d - sg[2];
    if (!any || e < be) { any = true; be = e; bd = d; bh = sg[3]; bpx = px; bpz = pz; bf = sg[4]; } }
  return any ? new RSurf(be, bd - bh, bpx, bpz, bf, x, z) : null;   // altura (cara) só quando alguém pede
}
// altura da superfície das ruas: cada rua usa a altura do terreno no MEIO dela (sobe e desce com o terreno, mas não tomba para os lados);
// perto de um cruzamento, as alturas das ruas que se encontram se misturam suavemente (sem degrau)
// altura das ruas: conta exata só nos nós de uma grade de 1 m (guardados), e no meio mistura os 4 nós vizinhos
function roadHx(x, z) {
  let sw = 0, sh = 0, fb = null, fd = 1e9;
  for (const [a, b, reach, half, foot] of roadGrid.get(Math.floor(x / RG) * 100003 + Math.floor(z / RG)) || []) {
    const [d, px, pz] = segDistT(x, z, a[0], a[1], b[0], b[1]), e = Math.max(0, d - half);
    if (foot) { if (d < fd) { fd = d; fb = [px, pz]; } continue; }
    if (e > 14) continue;
    const w = 1 / Math.pow(e + 1.5, 2); sw += w; sh += w * demRaw(px, pz);   // peso suave: a mistura nos cruzamentos não faz ondas
  }
  return sw > 0 ? sh / sw : fb ? demRaw(fb[0], fb[1]) : demRaw(x, z);
}
const RHG_X0 = Math.floor(EX0) - 2, RHG_Z0 = Math.floor(EZ0) - 2, RHG_W = Math.ceil(EX1 - EX0) + 5, RHG_H = Math.ceil(EZ1 - EZ0) + 5;
let RHG = new Float32Array(RHG_W * RHG_H).fill(NaN), RHG_NEW = 0; window.__rhg = () => RHG;
{ const C = window.MDC_CACHED; if (C && C.w === RHG_W && C.h === RHG_H && C.i && C.v) { const I = C.i, V = C.v; for (let k = 0; k < I.length; k++) RHG[I[k]] = V[k]; } }
// depois de abrir, guarda os nós novos para a próxima vez
setTimeout(() => { if ((RHG_NEW < 2000 && window.MDC_CACHED && window.MDC_CACHED.hp) || !window.mdcIDB) return; let n = 0; for (let k = 0; k < RHG.length; k++) if (RHG[k] === RHG[k]) n++;
  const I = new Int32Array(n), V = new Float32Array(n); for (let k = 0, m = 0; k < RHG.length; k++) if (RHG[k] === RHG[k]) { I[m] = k; V[m++] = RHG[k]; }
  RHG_NEW = 0; mdcIDB('readwrite', st => st.put({ k: window.MDC_CACHE_KEY, w: RHG_W, h: RHG_H, i: I, v: V, hp: window.MDC_HP }, 'rhg')); }, 8000);
const rhNode = (i, j) => { if (i < 0 || j < 0 || i >= RHG_W || j >= RHG_H) return roadHx(RHG_X0 + i, RHG_Z0 + j); const k = j * RHG_W + i; let v = RHG[k]; if (v !== v) { v = RHG[k] = roadHx(RHG_X0 + i, RHG_Z0 + j); RHG_NEW++; } return v; };
function roadH(x, z) {
  const fx = x - RHG_X0, fz = z - RHG_Z0, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = rhNode(i, j), b = rhNode(i + 1, j), c = rhNode(i, j + 1), d = rhNode(i + 1, j + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
function roadY(x, z) { return roadH(x, z); }
const LAKE = W.areas.find(a => a.t === 'water');
const LAKE_LEVEL = LAKE ? Math.min(...LAKE.pts.map(p => demRaw(p[0], p[1]))) - 0.3 : 0;
const PITCH = W.areas.find(a => a.t === 'pitch'), PITCH_GOALS = [];
const PITCH_H = PITCH ? PITCH.pts.reduce((s, p) => s + demRaw(p[0], p[1]), 0) / PITCH.pts.length : 0;
const CREEK = W.creek || null, CREEK2 = W.creek2 || null;
// terreno de árvores ao lado da casa 116 (satélite + Lucas): não tem casa; o riozinho atravessa a R. Albert Sabin por manilha e segue pelo mato até os fundos, rumo ao lago
const MATO116 = [[[-130.7, -149.7], [-124.1, -133.5], [-144.1, -124], [-151.7, -140]], [[-124.1, -133.5], [-117.2, -119.6], [-135.5, -110.9], [-142.2, -125]],
  [[-135.5, -110.9], [-134.5, -103.2], [-141, -87.7], [-151, -98.9]], [[-142.2, -125], [-135.5, -110.9], [-151, -98.9], [-157.2, -115]]];
const MATO116_OUT = [[-130.3, -126], [-135.3, -133.4]];   // as duas casas que o mapa punha aqui
const CREEK3 = [[-130.1, -142.4], [-130.9, -140.2], [-131.4, -138.2], [-133.6, -134.5], [-134.9, -130.1], [-137.3, -126.4], [-138.6, -121.8], [-141.2, -117.9], [-142.3, -113.4], [-144.6, -109.5], [-145.3, -105], [-146.6, -100.6]];
const creekD = (x, z, C) => { let d = 1e9; for (let k = 0; k < C.length - 1; k++) d = Math.min(d, segD(x, z, C[k][0], C[k][1], C[k + 1][0], C[k + 1][1])); return d; };

const TS = 2.5; // terrain lattice spacing (m) — malha fina; perto do jogador desenha nela, longe desenha a cada 2 nós (5 m)
const LW = Math.ceil((EX1 - EX0) / TS) + 1, LH = Math.ceil((EZ1 - EZ0) / TS) + 1;
// terrenos nivelados (platôs): cada lote é um chão plano na altura da casa; groundAt devolve essa altura dentro dele
const PLOTS = [], PLG = new Map(), PLG_S = 10;
function plotAt(x, z) { const L = PLG.get(Math.floor(x / PLG_S) * 100003 + Math.floor(z / PLG_S)); if (!L) return null;
  for (const p of L) { if (x < p.mnx || x > p.mxx || z < p.mnz || z > p.mxz) continue; let ins = false; const Q = p.poly; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > z) !== (Q[j][1] > z) && x < (Q[j][0] - Q[i][0]) * (z - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) ins = !ins; if (ins && (p.blk || fieldE(x, z) >= 0)) return p; }   // (terreno antigo que avança na rua: a rua continua sendo rua)
  return null; }
const LAT = new Float32Array(LW * LH), LOT = 26;   // profundidade dos lotes nivelados com a calçada (m)
const HOUSE_FP = [];
// ---- arruma as casas do mapa antes de construir: nenhuma entra na calçada/rua e nenhuma atravessa outra ----
{
  const fr = h => { const c = Math.cos(h[4]), s = Math.sin(h[4]); return { ax: [c, s], az: [-s, c] }; };
  const onRoad = (x, z) => { const r = roadSurf(x, z); return !!(r && r.e <= 0 && !r.foot); };
  const HC = window.MDC_CACHED && window.MDC_CACHED.hp && window.MDC_CACHED.hp.length === W.houses.length * 5 ? window.MDC_CACHED.hp : null;   // resultado guardado no aparelho
  if (HC) W.houses.forEach((h, i) => { h[0] = HC[i * 5]; h[1] = HC[i * 5 + 1]; h[2] = HC[i * 5 + 2]; h[3] = HC[i * 5 + 3]; if (HC[i * 5 + 4]) h.skip = true; });
  // 1) frente e lados: se o corpo da casa encosta/entra na calçada, a casa encolhe daquele lado
  if (!HC) for (const h of W.houses) {
    for (let pass = 0; pass < 2; pass++) for (const [ia, sgn] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {   // ia=1: lados em v (frente/fundo), ia=0: lados em u
      const F = fr(h), W2 = h[2] / 2, D2 = h[3] / 2, half = ia ? D2 : W2, span = ia ? W2 : D2, n = ia ? F.az : F.ax, t_ = ia ? F.ax : F.az;
      let eff = 1e9;
      for (const k of [-0.85, 0, 0.85]) { const at = t => onRoad(h[0] + n[0] * sgn * (half + t) + t_[0] * span * k, h[1] + n[1] * sgn * (half + t) + t_[1] * span * k); let t0 = 0.95;   // passo largo de dentro para fora e depois afina
        for (let t = -half; t < 1.0; t += 0.5) if (at(t)) { t0 = t; break; } if (t0 !== 0.95 || at(0.95)) { let t = Math.max(-half, t0 - 0.5); while (t < t0 && !at(t)) t += 0.1; eff = Math.min(eff, t); } }
      if (eff >= 0.35) continue;
      const cut = 0.35 - eff; if (cut > half * 1.2) { h.skip = true; break; }
      if (ia) h[3] -= cut; else h[2] -= cut;
      h[0] -= n[0] * sgn * cut / 2; h[1] -= n[1] * sgn * cut / 2;
      if (h[2] < 3.5 || h[3] < 3.5) { h.skip = true; break; }
    }
  }
  // 2) casas que se atravessam: a maior fica; a menor encolhe até não encostar (ou sai, se precisar encolher demais)
  const poly = (h, k, m) => { m = m === undefined ? 0.6 : m; const F = fr(h), W2 = h[2] * k / 2 + m, D2 = h[3] * k / 2 + m; return [[-W2, -D2], [W2, -D2], [W2, D2], [-W2, D2]].map(([u, v]) => [h[0] + F.ax[0] * u + F.az[0] * v, h[1] + F.ax[1] * u + F.az[1] * v]); };
  const sat = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % 4], nx = z2 - z1, nz = x1 - x2;
      let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18; for (const [x, z] of A) { const d = nx * x + nz * z; a0 = Math.min(a0, d); a1 = Math.max(a1, d); } for (const [x, z] of B) { const d = nx * x + nz * z; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      if (a1 <= b0 || b1 <= a0) return false; } return true; };
  const order = HC ? [] : W.houses.filter(h => !h.skip).sort((a, b) => b[2] * b[3] - a[2] * a[3]), kept = [];
  for (const h of order) {
    const near = kept.filter(o => Math.abs(o.h[0] - h[0]) < 30 && Math.abs(o.h[1] - h[1]) < 30);
    let k = 1, m = 0.6; while (k >= 0.62 && near.some(o => sat(poly(h, k, m), o.p))) k -= 0.04;   // de preferência com espaço entre as casas (beirais não se tocam)
    if (k < 0.62) { m = 0.1; k = 1; while (k >= 0.5 && near.some(o => sat(poly(h, k, m), o.q))) k -= 0.04; }   // aperto: só não pode atravessar
    if (k < 0.5) { h.skip = true; continue; }
    if (k < 1) { h[2] *= k; h[3] *= k; }
    kept.push({ h, p: poly(h, 1.0), q: poly(h, 1.0, 0.1) });
  }
  { const hp = new Float32Array(W.houses.length * 5); W.houses.forEach((h, i) => { hp[i * 5] = h[0]; hp[i * 5 + 1] = h[1]; hp[i * 5 + 2] = h[2]; hp[i * 5 + 3] = h[3]; hp[i * 5 + 4] = h.skip ? 1 : 0; }); window.MDC_HP = hp; }
  W.houses = W.houses.filter(h => !h.skip && !MATO116_OUT.some(o => Math.hypot(h[0] - o[0], h[1] - o[1]) < 3));
  for (const h of W.houses) HOUSE_FP.push({ h, p: poly(h, 1, 0.25), pr: poly(h, 1, 1.0), r0: poly(h, 1, 0) });
}
// ponto dentro de outra casa (com folga): para muros e grades não atravessarem a casa do vizinho
// terrenos das casas feitas à mão: as casas geradas não podem pôr muro dentro deles (a divisa fica do lado de fora)
const LM_LOTS = [];
for (const lm of (W.landmarks || [])) if (lm.type === 'sobrado9') {   // sobrado da Layca
  const [ux, uz] = lm.u, [vx, vz] = lm.v, SH = -3, WP = (u, v) => [lm.x + ux * (u + SH) + vx * v, lm.z + uz * (u + SH) + vz * v], sideU = v => (5.5 - lm.sn[1] * v) / lm.sn[0] - SH;
  LM_LOTS.push([WP(sideU(0), 0), WP(24.7, 0), WP(24.7, 24.7), WP(sideU(24.7), 24.7)]);
}
for (const lm of (W.landmarks || [])) {   // demais lugares feitos à mão: u ao longo da rua, v para dentro do terreno (0 = rua)
  const R = lm.type === 'padaria' ? [-7, 7, 0, (lm.vf || 5) + 12] : lm.type === 'padoca' ? [5, 33.5, 0, 20] : lm.type === 'wandir1' ? [-46.5, -32.5, 0, 21] : lm.type === 'as2011' ? [lm.u0, lm.u1, 0, lm.dep] : lm.type === 'baldio' ? [-34, 46, 0, 62] : null;
  if (!R || !lm.u || !lm.v) continue; const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
  LM_LOTS.push([WP(R[0], R[2]), WP(R[1], R[2]), WP(R[1], R[3]), WP(R[0], R[3])]);
}
for (const lm of (W.landmarks || [])) if (lm.type === 'casa127') {   // casa 116: lote u -6..24, do muro da frente (com a entrada recuada) até o muro do fundo (v 29)
  const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
  LM_LOTS.push([WP(-6.1, 0), WP(24.1, 0), WP(24.1, 29.1), WP(-6.1, 29.1)]);
}
for (const Q of MATO116) { const q = Q.map(p => p.slice()); q.mato = true; LM_LOTS.push(q); }
// posto de gasolina + sorveteria: o terreno do vizinho para na divisa (o muro é do vizinho; o pátio do posto é aberto)
for (const lm of (W.landmarks || [])) if (lm.type === 'posto') { const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * u + vx * v, lm.z + uz * u + vz * v];
  for (const q of [[WP(0, 0), WP(39, 0), WP(39, 32), WP(0.326 * 32, 32)],              // pátio, cobertura e lojinha (até o fim do pátio, u 39)
                   [WP(0.326 * 32, 32), WP(34.6, 32), WP(34.6, 45.3), WP(0.326 * 45.3, 45.3)]]) { q.mato = true; LM_LOTS.push(q); } }   // sorveteria   // os vizinhos não avançam o terreno deles para dentro do mato
{ const inM = (x, z) => MATO116.some(Q => { let pos = 0, neg = 0; for (let i = 0; i < 4; i++) { const [x1, z1] = Q[i], [x2, z2] = Q[(i + 1) % 4], c = (x2 - x1) * (z - z1) - (z2 - z1) * (x - x1); if (c > 0) pos++; if (c < 0) neg++; } return pos === 4 || neg === 4; });
  W.trees = (W.trees || []).filter(t => !inM(t[0], t[1]));
  const r = rngFor(-137, -120, 116); let n = 0;
  for (let it = 0; it < 900 && n < 38; it++) { const x = -158 + r() * 42, z = -150 + r() * 63; if (!inM(x, z) || creekD(x, z, CREEK3) < 2.2) continue;
    // não encosta em outra árvore nem no muro de quem está do lado
    if (W.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 3.1)) continue;
    let edge = 1e9; for (const Q of MATO116) for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; if (MATO116.some(Q2 => Q2 !== Q && Q2.some(p => Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.2) && Q2.some(p => Math.hypot(p[0] - b[0], p[1] - b[1]) < 0.2))) continue; edge = Math.min(edge, segDistT(x, z, a[0], a[1], b[0], b[1])[0]); }
    if (edge < 1.6) continue;
    W.trees.push([+x.toFixed(1), +z.toFixed(1), r() < 0.12 ? 3 : r() < 0.55 ? 1 : 2, +(0.95 + r() * 0.45).toFixed(2)]); n++; }
  (W.culverts = W.culverts || []).push({ x: -129.8, z: -143.5, a: -1.35 }, { x: -146.9, z: -99.2, a: 1.98 }); }
function inLmLot(x, z, m) { for (const Q of LM_LOTS) { let pos = 0, neg = 0; for (let i = 0; i < 4; i++) { const [x1, z1] = Q[i], [x2, z2] = Q[(i + 1) % 4], l = Math.hypot(x2 - x1, z2 - z1) || 1, c = ((x2 - x1) * (z - z1) - (z2 - z1) * (x - x1)) / l; if (c > -(m || 0)) pos++; if (c < (m || 0)) neg++; } if (pos === 4 || neg === 4) return true; } return false; }
// muros já construídos (divisas e frentes), para que vizinhos compartilhem a mesma parede em vez de fazer duas
const DIVISA = [], DGRID = new Map(), DG = 8;
function addWall(w) { DIVISA.push(w); const x0 = Math.floor(Math.min(w.a[0], w.b[0]) / DG) - 1, x1 = Math.floor(Math.max(w.a[0], w.b[0]) / DG) + 1, z0 = Math.floor(Math.min(w.a[1], w.b[1]) / DG) - 1, z1 = Math.floor(Math.max(w.a[1], w.b[1]) / DG) + 1;
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100003 + j; let c = DGRID.get(k); if (!c) DGRID.set(k, c = []); c.push(w); } }
const wallsNear = (x, z) => DGRID.get(Math.floor(x / DG) * 100003 + Math.floor(z / DG)) || [];
function nearWall(x, z, self, tol, ux, uz) { for (const w of wallsNear(x, z)) { if (w.h === self) continue; if (ux !== undefined) { const wx = w.b[0] - w.a[0], wz = w.b[1] - w.a[1], wl = Math.hypot(wx, wz) || 1; if (Math.abs((wx * ux + wz * uz) / wl) < 0.9) continue; } const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / L2; if (ux !== undefined && (t < 0.01 || t > 0.99)) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = w.a[0] + dx * t - x, ez = w.a[1] + dz * t - z; if (ex * ex + ez * ez < tol * tol) return true; } return false; }
crossWall.st = 0;
function crossWall(ax, az, bx, bz, self) { const o = (p0, p1, q0, q1, r0, r1) => (q0 - p0) * (r1 - p1) - (q1 - p1) * (r0 - p0); const cand = []; const stamp = ++crossWall.st; const sl = Math.hypot(bx - ax, bz - az), ns = Math.max(1, Math.ceil(sl / DG)); for (let k = 0; k <= ns; k++) for (const w of wallsNear(ax + (bx - ax) * k / ns, az + (bz - az) * k / ns)) if (w._st !== stamp) { w._st = stamp; cand.push(w); } for (const w of cand) { if (w.h === self || Math.abs(w.a[0] - ax) > 30 || Math.abs(w.a[1] - az) > 30) continue;
  if (o(ax, az, bx, bz, w.a[0], w.a[1]) * o(ax, az, bx, bz, w.b[0], w.b[1]) < 0 && o(w.a[0], w.a[1], w.b[0], w.b[1], ax, az) * o(w.a[0], w.a[1], w.b[0], w.b[1], bx, bz) < 0) return true; } return false; }
// ---- terreno (lote) de cada casa: começa num retângulo em volta da casa e é cortado
//  * pela calçada (frente, e laterais/fundo de esquina) — o muro fica alinhado com a calçada, mesmo na diagonal;
//  * pela linha do meio entre esta casa e cada vizinha (a mesma linha para as duas: a divisa é uma parede só).
function clipHalf(Pl, nx, nz, c) { const out = []; for (let i = 0; i < Pl.length; i++) { const a = Pl[i], b = Pl[(i + 1) % Pl.length], da = a[0] * nx + a[1] * nz - c, db = b[0] * nx + b[1] * nz - c;
  if (da <= 0) out.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }
function sepLine(A, B) {   // eixo com a maior folga entre dois retângulos; linha no meio da folga (simétrico: A,B ou B,A dão a mesma linha)
  let best = null; for (const Pp of [A, B]) for (let i = 0; i < 4; i++) { const p = Pp[i], q = Pp[(i + 1) % 4]; let nx = q[1] - p[1], nz = p[0] - q[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const pa = A.map(v => v[0] * nx + v[1] * nz), pb = B.map(v => v[0] * nx + v[1] * nz), aMax = Math.max(...pa), aMin = Math.min(...pa), bMax = Math.max(...pb), bMin = Math.min(...pb);
    let g, c, sx = nx, sz = nz; if (bMin - aMax >= aMin - bMax) { g = bMin - aMax; c = (bMin + aMax) / 2; } else { g = aMin - bMax; c = -(aMin + bMax) / 2; sx = -nx; sz = -nz; }
    if (!best || g > best.g + 1e-6) best = { g, nx: sx, nz: sz, c }; }
  return best; }   // A fica do lado n·p <= c
// tira "espinhos" do terreno (bico da quadra entrando no dente entre duas calçadas): vértice com ângulo bem fechado e lado curto
function deSpike(Q) {  for (let pass = 0; pass < 6 && Q.length > 3; pass++) { let ch_ = false; for (let i = 0; i < Q.length && Q.length > 3; i++) { const p = Q[(i + Q.length - 1) % Q.length], c = Q[i], n_ = Q[(i + 1) % Q.length];
      const ax_ = p[0] - c[0], az_ = p[1] - c[1], bx_ = n_[0] - c[0], bz_ = n_[1] - c[1], la = Math.hypot(ax_, az_), lb = Math.hypot(bx_, bz_);
      if (la < 0.02 || lb < 0.02 || (ax_ * bx_ + az_ * bz_) / (la * lb) > 0.995 || ((ax_ * bx_ + az_ * bz_) / (la * lb) > Math.cos(0.9) && Math.min(la, lb) < 3)) { Q.splice(i, 1); i--; ch_ = true; } } if (!ch_) break; }
  return Q; }
function houseLot(h, T0, W2, D2, vFront) {
  const E = 9, EB = 6, VF = D2 + 14, L = (u, v) => { const p = P(T0, u, 0, v); return [p[0], p[2]]; };   // terreno cresce até encontrar o vizinho ou a calçada
  let Pl = [L(-W2 - E, -D2 - EB), L(W2 + E, -D2 - EB), L(W2 + E, VF), L(-W2 - E, VF)], frontHit = false;
  const walk = (x, z) => { const rs = roadSurf(x, z); return !!(rs && rs.e <= 0 && !rs.foot); };
  // calçada: o terreno termina na linha de fora da calçada de cada trecho de rua por perto (reta por trecho; curva vira polígono)
  const cx0 = h[0], cz0 = h[1], seen = new Set(), corners = [L(-W2, -D2), L(W2, -D2), L(W2, D2), L(-W2, D2)], fz = L(0, 1), fo = L(0, 0), fvx = fz[0] - fo[0], fvz = fz[1] - fo[1];
  // jeito novo: o terreno é o pedaço da QUADRA (contorno exato da calçada) que cabe no retângulo em volta da casa
  const blk = BLOCKS.length ? blockAt(cx0, cz0) : null; let fromBlk = false;
  if (blk && corners.every(p => { let ins = false; const P_ = blk.pts; for (let i = 0, j = P_.length - 1; i < P_.length; j = i++) if ((P_[i][1] > p[1]) !== (P_[j][1] > p[1]) && p[0] < (P_[j][0] - P_[i][0]) * (p[1] - P_[i][1]) / (P_[j][1] - P_[i][1]) + P_[i][0]) ins = !ins; return ins; })) {
    const R = Pl, rcx = R.reduce((a_, p) => a_ + p[0], 0) / 4, rcz = R.reduce((a_, p) => a_ + p[1], 0) / 4; let Q = blk.pts.slice();
    for (let i = 0; i < 4 && Q.length > 2; i++) { const a_ = R[i], b_ = R[(i + 1) % 4]; let nx = b_[1] - a_[1], nz = -(b_[0] - a_[0]); if ((rcx - a_[0]) * nx + (rcz - a_[1]) * nz > 0) { nx = -nx; nz = -nz; } Q = clipHalf(Q, nx, nz, a_[0] * nx + a_[1] * nz); }
    // quadra côncava: o recorte pode deixar pedaços ligados por arestas de ida-e-volta; fica só com a volta que contém a casa (limpa pontos repetidos)
    Q = Q.filter((p, i) => { const q = Q[(i + 1) % Q.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01; });
    // recorte de quadra côncava pode virar dois pedaços ligados por uma "ponte" de ida e volta: aí usa o jeito antigo
    const simple = Q => { const n = Q.length, cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n]; for (let j = i + 1; j < n; j++) { if (j === i || (j + 1) % n === i || j === (i + 1) % n) continue; const c = Q[j], d = Q[(j + 1) % n];
        const d1 = cr(c, d, a), d2 = cr(c, d, b), d3 = cr(a, b, c), d4 = cr(a, b, d);
        if (((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) && ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6))) return false;
        if (Math.abs(d1) < 1e-3 && Math.abs(d2) < 1e-3) { const ux = b[0] - a[0], uz = b[1] - a[1], L2 = ux * ux + uz * uz || 1, t1 = ((c[0] - a[0]) * ux + (c[1] - a[1]) * uz) / L2, t2 = ((d[0] - a[0]) * ux + (d[1] - a[1]) * uz) / L2; if (Math.max(t1, t2) > 0.01 && Math.min(t1, t2) < 0.99) return false; } } } return true; };
    if (Q.length > 2 && simple(Q)) { Pl = Q; fromBlk = true;
      for (let i = 0; i < Pl.length; i++) { const a_ = Pl[i], b_ = Pl[(i + 1) % Pl.length], mx = (a_[0] + b_[0]) / 2, mz = (a_[1] + b_[1]) / 2, rs = roadSurf(mx, mz); if (!rs || rs.foot || Math.abs(rs.e) > 0.2) continue;
        let nx = b_[1] - a_[1], nz = -(b_[0] - a_[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if ((cx0 - mx) * nx + (cz0 - mz) * nz > 0) { nx = -nx; nz = -nz; } if (nx * fvx + nz * fvz > 0.6) frontHit = true; }
      window.__blkLots = (window.__blkLots || 0) + 1; }
  } else
  for (let gx = Math.floor((cx0 - 32) / RG); gx <= Math.floor((cx0 + 32) / RG); gx++) for (let gz = Math.floor((cz0 - 32) / RG); gz <= Math.floor((cz0 + 32) / RG); gz++)
    for (const sgm of roadGrid.get(gx * 100003 + gz) || []) { if (seen.has(sgm)) continue; seen.add(sgm); const [a, b, reach, , foot] = sgm; if (foot) continue;
      let dx = b[0] - a[0], dz = b[1] - a[1]; const len = Math.hypot(dx, dz); if (len < 0.05) continue; dx /= len; dz /= len;
      let nx = -dz, nz = dx; const sd = corners.map(p => (p[0] - a[0]) * nx + (p[1] - a[1]) * nz);
      if (sd.every(v => v < 0)) { nx = -nx; nz = -nz; for (let k = 0; k < 4; k++) sd[k] = -sd[k]; } else if (!sd.every(v => v > 0)) continue;
      if (Math.min(...sd) < reach + 0.15) continue;   // a casa já encosta (ou passa) da calçada: não corta
      const tc = (cx0 - a[0]) * dx + (cz0 - a[1]) * dz; if (tc < -5 || tc > len + 5) continue;   // trecho longe (ao lado) da casa
      if (Math.min(...sd) > reach + 22) continue;
      // fica do lado da casa: (p-a)·n >= reach  ->  (-n)·p <= -(reach + a·n)
      Pl = clipHalf(Pl, -nx, -nz, -(reach + 0.02 + a[0] * nx + a[1] * nz));
      if (-nx * fvx - nz * fvz > 0.6) frontHit = true; }
  if (!frontHit) { const a = L(0, vFront), o = L(0, 0); let nx = a[0] - o[0], nz = a[1] - o[1]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; Pl = clipHalf(Pl, nx, nz, a[0] * nx + a[1] * nz); }
  const me = HOUSE_FP.find(o => o.h === h), cx = h[0], cz = h[1];
  if (me) for (const Q of LM_LOTS) { const c = Q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); if (Math.hypot(c[0] - cx, c[1] - cz) > 45) continue; const sl = sepLine(me.r0, Q); if (sl.g < -0.5) continue; Pl = clipHalf(Pl, sl.nx, sl.nz, sl.g > 0 ? sl.c + sl.g / 2 : sl.c); }   // o terreno vai até o muro da casa feita à mão (o muro é o dela)
  if (me) for (const o of HOUSE_FP) { if (o.h === h || Math.abs(o.h[0] - cx) > 30 || Math.abs(o.h[1] - cz) > 30) continue; const sl = sepLine(me.r0, o.r0); if (sl.g > 2 * E + 4) continue; Pl = clipHalf(Pl, sl.nx, sl.nz, sl.c); }
  const out_ = deSpike(Pl); if (fromBlk) out_.blk = true; return out_;
}
let HFG = null; const hfNear = (x, z) => { if (!HFG) { HFG = new Map(); for (const o of HOUSE_FP) { const i0 = Math.floor((o.h[0] - 22) / 20), i1 = Math.floor((o.h[0] + 22) / 20), j0 = Math.floor((o.h[1] - 22) / 20), j1 = Math.floor((o.h[1] + 22) / 20); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 100003 + j; let c = HFG.get(k); if (!c) HFG.set(k, c = []); c.push(o); } } } return HFG.get(Math.floor(x / 20) * 100003 + Math.floor(z / 20)) || []; };
function inOtherHouse(x, z, self, roof) { for (const o of hfNear(x, z)) { if (o.h === self || Math.abs(o.h[0] - x) > 20 || Math.abs(o.h[1] - z) > 20) continue; const P = roof ? o.pr : o.p; let pos = 0, neg = 0; for (let i = 0; i < 4; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % 4], c = (x2 - x1) * (z - z1) - (z2 - z1) * (x - x1); if (c > 0) pos++; else neg++; } if (pos === 4 || neg === 4) return true; } return false; }
// Parque Colina: o chão de dentro da cerca fica plano, no nível da calçada em volta (a cerca fica encostada e no nível)
const PARK_FILL = (() => {
  if (!PQ) return null;
  const FE = PQ.W - 6.8, c = Math.cos(PQ.ang), s = Math.sin(PQ.ang), WPq = (u, v) => [PQ.x + u * c - v * s, PQ.z + u * s + v * c];
  const poly = [[6.9 - 1.68, 6.9 - 1.86], [51, 6.9 - 1.81], [51, FE + 2.17], [6.9 - 0.95, FE + 1.83]];   // SW, SE, NE, NW (u, v)
  const sp = WPq(30, poly[0][1] - 0.8), Y = roadY(sp[0], sp[1]) + SW_Y - 0.02;
  const loc = (x, z) => { const dx = x - PQ.x, dz = z - PQ.z; return [dx * c + dz * s, -dx * s + dz * c]; };
  const inside = (x, z, m) => { const [u, v] = loc(x, z); m = m || 0; const uw = poly[0][0] + (poly[3][0] - poly[0][0]) * (v - poly[0][1]) / (poly[3][1] - poly[0][1]), vs = poly[0][1] + (poly[1][1] - poly[0][1]) * (u - poly[0][0]) / (poly[1][0] - poly[0][0]), vn = poly[3][1] + (poly[2][1] - poly[3][1]) * (u - poly[3][0]) / (poly[2][0] - poly[3][0]);
    return u > uw - m && u < 51 + m && v > vs - m && v < vn + m; };
  return { poly, Y, inside, WPq, at: (x, z) => inside(x, z) ? Y : null };
})();
let CT_H = null;   // altura do piso da quadra da AEDB
// caixas em volta do lago, do campo e dos riachos (com folga): fora delas o terreno nem testa (a malha fina tem 4x mais pontos)
const BBX = (() => { const bb = (pts, m) => { if (!pts) return [1e9, 1e9, -1e9, -1e9]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a - m, b - m, c + m, d + m]; };
  return { pitch: bb(PITCH && PITCH.pts, 9), lake: bb(LAKE && LAKE.pts, 60), creek: bb(CREEK, 7), creek2: bb(CREEK2, 5), creek3: bb(CREEK3, 5) }; })();
await LOADY(10, 'Terraplenando o morro');   // tela de carregamento: atualiza e deixa a tela respirar
for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
  const x = EX0 + i * TS, z = EZ0 + j * TS;
  let h = demRaw(x, z);
  // flatten road beds
  const rs = roadSurf(x, z);
  if (rs && !rs.foot && rs.e < LOT + 10) {   // lotes ao longo das ruas ficam na altura da calçada (casas e muros alinhados com ela)
    const lot = rs.h + SW_Y - 0.02, under = rs.h - 0.22;   // lote no nível da calçada
    h = rs.e < 0.8 ? under : rs.e < LOT ? lot : lot + (h - lot) * sstep(LOT, LOT + 10, rs.e);
  } else if (rs && rs.e < 5 + 8) {
    const target = rs.h - (rs.foot ? 0.12 : 0.22), inner = 5 + 0.8;
    h = rs.e < inner ? target : target + (h - target) * sstep(inner, 5 + 8, rs.e);
  }
  if (PITCH && x > BBX.pitch[0] && x < BBX.pitch[2] && z > BBX.pitch[1] && z < BBX.pitch[3]) { const inside = inPoly(x, z, PITCH.pts), d = inside ? 0 : polyEdgeDist(x, z, PITCH.pts); h = h + (PITCH_H - h) * sstep(8, 0, d); }
  if (LAKE && x > BBX.lake[0] && x < BBX.lake[2] && z > BBX.lake[1] && z < BBX.lake[3]) {
    const inside = inPoly(x, z, LAKE.pts), d = polyEdgeDist(x, z, LAKE.pts);
    if (inside) h = LAKE_LEVEL - 1.8 * sstep(0, 6, d);
    else h = Math.max(h, LAKE_LEVEL + 0.25 - Math.max(0, d - 2) * 0.35) + 0 * (h);
  }
  if (CREEK && x > BBX.creek[0] && x < BBX.creek[2] && z > BBX.creek[1] && z < BBX.creek[3]) {
    let d = 1e9; for (let k = 0; k < CREEK.length - 1; k++) d = Math.min(d, segD(x, z, CREEK[k][0], CREEK[k][1], CREEK[k + 1][0], CREEK[k + 1][1]));
    if (d < 6) h -= 1.5 * sstep(6, 1.5, d);
  }
  if (CREEK2 && x > BBX.creek2[0] && x < BBX.creek2[2] && z > BBX.creek2[1] && z < BBX.creek2[3]) { const d = creekD(x, z, CREEK2); if (d < 4.5) h -= 1.1 * sstep(4.5, 1.2, d); }   // valinha da continuação do riacho
  if (x > BBX.creek3[0] && x < BBX.creek3[2] && z > BBX.creek3[1] && z < BBX.creek3[3]) { const d = creekD(x, z, CREEK3); if (d < 4.5) h -= 1.0 * sstep(4.5, 1.2, d); }
  if (rs && rs.e < (rs.foot ? 5 + 0.8 : 0.8)) h = Math.min(h, rs.h - (rs.foot ? 0.12 : 0.22));
  if (PARK_FILL && PARK_FILL.inside(x, z, -0.5)) h = PARK_FILL.Y;
  { const [u, b] = aedbLoc(x, z), du = Math.max(155 - u, 0, u - 182), db = Math.max(5 - b, 0, b - 25), d = Math.hypot(du, db);   // quadra da AEDB: piso plano
    if (d < 7 && !(rs && rs.e < 0.8)) { if (CT_H === null) { let t = 0, n = 0; const c_ = Math.cos(AEDB_ANG), s_ = Math.sin(AEDB_ANG);
        for (const [a, bb] of [[157, 7], [180, 7], [157, 23], [180, 23], [168.5, 15]]) { const px = AEDB_O[0] + a * c_ - bb * s_, pz = AEDB_O[1] + a * s_ + bb * c_, r2 = roadSurf(px, pz); t += r2 && r2.e < LOT ? r2.h + SW_Y - 0.02 : demRaw(px, pz); n++; } CT_H = t / n; }
      h = h + (CT_H - h) * (1 - sstep(0, 7, d)); } }
  LAT[j * LW + i] = h;
}
// cada casa fica na altura da calçada da sua rua; o terreno em volta é rebaixado para não atravessar paredes
for (const h of W.houses) {
  const [cx, cz, w, d, ang, , , , , , , , , face] = h, setb = h[16] || 0, real = ((h[15] || 0) & 4) !== 0;
  const T0 = frame(cx, 0, cz, ang), sg = (Math.cos(face) * T0.az[0] + Math.sin(face) * T0.az[2]) > 0 ? 1 : -1;
  let S = null;
  for (let k = 0; k < 14 && S === null; k++) { const p = P(T0, 0, 0, sg * (d / 2 + (real ? setb : 2.4) + 0.5 + k)); const rs = roadSurf(p[0], p[2]); if (rs && !rs.foot && rs.e <= 0.5) S = rs.h + SW_Y - 0.02; }
  if (S === null) continue;
  h.S = S;
  const M = 7.2, u0 = -w / 2 - M, u1 = w / 2 + M, v0 = -d / 2 - M, v1 = d / 2 + M, mvv = sg * (d / 2 + (real ? setb : 2.4));
  const ext = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(T0, u, 0, v));
  const xi0 = Math.max(0, Math.floor((Math.min(...ext.map(p => p[0])) - EX0) / TS)), xi1 = Math.min(LW - 1, Math.ceil((Math.max(...ext.map(p => p[0])) - EX0) / TS));
  const zi0 = Math.max(0, Math.floor((Math.min(...ext.map(p => p[2])) - EZ0) / TS)), zi1 = Math.min(LH - 1, Math.ceil((Math.max(...ext.map(p => p[2])) - EZ0) / TS));
  for (let j = zi0; j <= zi1; j++) for (let i = xi0; i <= xi1; i++) {
    const x = EX0 + i * TS - cx, z = EZ0 + j * TS - cz, u = x * T0.ax[0] + z * T0.ax[2], v = x * T0.az[0] + z * T0.az[2];
    if (u < u0 || u > u1 || v < v0 || v > v1) continue;
    const k = j * LW + i; LAT[k] = Math.min(LAT[k], S - 0.02);
  }
}
// terrenos feitos à mão no nível da calçada da frente (casa 389 da Pantufa e sobrado da Layca): o chão de dentro é um plano que acompanha
// a calçada ao longo da rua (u) e é reto para dentro (v), um pouco acima dela, como na vida real. groundAt devolve esse plano lá dentro;
// o morro embaixo só desce (fica escondido pelo gramado/piso que cada casa desenha por cima).
var LOTFLAT = [];   // var: groundAt pode ser chamado antes desta linha
for (const lm of (W.landmarks || [])) {
  let e = null;
  if (lm.type === 'as2011' && lm.id === '389') e = { SH: 0, MV: 4.9, u0: () => lm.u0, u1: lm.u1, v1: lm.dep, raise: 0 };
  if (lm.type === 'sobrado9') e = { SH: -3, MV: 5.0, u0: v => (5.5 - lm.sn[1] * v) / lm.sn[0] + 3, u1: 24.5, v1: 24.5, raise: 0 };
  if (!e) continue;
  const [ux, uz] = lm.u, [vx, vz] = lm.v, WP = (u, v) => [lm.x + ux * (u + e.SH) + vx * v, lm.z + uz * (u + e.SH) + vz * v];
  const ua = Math.min(e.u0(e.MV), e.u0(e.v1)) - 1, tab = []; for (let u = ua; u <= e.u1 + 1.01; u += 0.25) { const p = WP(Math.max(e.u0(e.MV), Math.min(e.u1, u)), e.MV - 0.5), rs = roadSurf(p[0], p[1]); tab.push(rs ? Math.max(rs.h, roadY(p[0], p[1])) + SW_Y + e.raise : null); }   // calçada colada no muro (a malha da calçada usa roadY)
  for (let k = 0; k < tab.length; k++) if (tab[k] === null) tab[k] = tab.find(x => x !== null);
  e.loc = (x, z) => { const dx = x - lm.x, dz = z - lm.z; return [dx * ux + dz * uz - e.SH, dx * vx + dz * vz]; };
  e.y = u => { const f = Math.max(0, Math.min(tab.length - 1.001, (u - ua) / 0.25)), k = Math.floor(f); return tab[k] + (tab[k + 1] - tab[k]) * (f - k); };
  e.inside = (x, z, m) => { const [u, v] = e.loc(x, z); m = m || 0; return v >= e.MV - 0.45 - m && v <= e.v1 + m && u >= e.u0(v) - m && u <= e.u1 + m; };
  e.WP = WP; e.lm = lm; LOTFLAT.push(e);
}
window.__LOTFLAT = LOTFLAT;
function lotFlatAt(x, z) { for (const e of LOTFLAT) if (e.inside(x, z)) return e.y(e.loc(x, z)[0]); return null; }
const LOT389 = () => { for (const e of LOTFLAT) {   // morro desce para baixo do plano (com folga em volta) e nunca fica por cima do piso
  const pts = [e.WP(e.u0(e.MV), e.MV), e.WP(e.u1, e.MV), e.WP(e.u1, e.v1), e.WP(e.u0(e.v1), e.v1)];
  const i0 = Math.max(0, Math.floor((Math.min(...pts.map(p => p[0])) - EX0) / TS) - 2), i1 = Math.min(LW - 1, Math.ceil((Math.max(...pts.map(p => p[0])) - EX0) / TS) + 2);
  const j0 = Math.max(0, Math.floor((Math.min(...pts.map(p => p[1])) - EZ0) / TS) - 2), j1 = Math.min(LH - 1, Math.ceil((Math.max(...pts.map(p => p[1])) - EZ0) / TS) + 2);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = EX0 + i * TS, z = EZ0 + j * TS; if (!e.inside(x, z, TS)) continue; const y = e.y(e.loc(x, z)[0]) - 0.06, k = j * LW + i; if (LAT[k] > y) LAT[k] = y; } } };
LOT389();
function groundAt(x, z) {
  if (inSerrinha(x, z)) return serGround(x, z);
  if (PARK_FILL && PARK_FILL.inside(x, z, 0.25)) return PARK_FILL.Y;   // (com folga: a cerca fica exatamente na borda)
  if (LOTFLAT && LOTFLAT.length) { const y = lotFlatAt(x, z); if (y !== null) return y; }   // terrenos nivelados (casa da Pantufa, sobrado da Layca)
  if (PLOTS.length) { const pl = plotAt(x, z); if (pl) return pl.S; }
  const fx = (x - EX0) / TS, fz = (z - EZ0) / TS;
  if (fx < 0 || fz < 0 || fx >= LW - 1 || fz >= LH - 1) return demFar(x, z);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = LAT[j * LW + i], b = LAT[j * LW + i + 1], c = LAT[(j + 1) * LW + i + 1], d = LAT[(j + 1) * LW + i];
  return u >= v ? a + (b - a) * u + (c - b) * v : a + (d - a) * v + (c - d) * u;
}
function latH(i, j, x, z) { return (i >= 0 && j >= 0 && i < LW && j < LH) ? LAT[j * LW + i] : demFar(x, z); }

// terrain mesh: fine lattice inside the extent, geometric growth outside (no cracks)
// (montada depois dos terrenos nivelados, que rebaixam o morro onde a casa corta o terreno)
async function buildTerrainMesh() {
  const xs = [], zs = [];
  const grow = (lo, hi, step0, sign, arr) => { let s = step0, v = sign > 0 ? hi : lo; const out = []; for (let k = 0; k < 14; k++) { s *= 1.7; v += sign * s; out.push(v); } return out; };
  const R = 1700, cxm = (BX0 + BX1) / 2, czm = (BZ0 + BZ1) / 2;
  const leftX = []; { let s = TS, v = EX0; while (v > cxm - R) { s = Math.min(s * 1.6, 160); v -= s; leftX.unshift(v); } }
  const rightX = []; { let s = TS, v = EX0 + (LW - 1) * TS; while (v < cxm + R) { s = Math.min(s * 1.6, 160); v += s; rightX.push(v); } }
  const topZ = []; { let s = TS, v = EZ0; while (v > czm - R) { s = Math.min(s * 1.6, 160); v -= s; topZ.unshift(v); } }
  const botZ = []; { let s = TS, v = EZ0 + (LH - 1) * TS; while (v < czm + R) { s = Math.min(s * 1.6, 160); v += s; botZ.push(v); } }
  const ix = [], iz = [];
  for (const v of leftX) { xs.push(v); ix.push(-1); }
  for (let i = 0; i < LW; i++) { xs.push(EX0 + i * TS); ix.push(i); }
  for (const v of rightX) { xs.push(v); ix.push(-1); }
  for (const v of topZ) { zs.push(v); iz.push(-1); }
  for (let j = 0; j < LH; j++) { zs.push(EZ0 + j * TS); iz.push(j); }
  for (const v of botZ) { zs.push(v); iz.push(-1); }
  const HV = new Float32Array(xs.length * zs.length);
  for (let b = 0; b < zs.length; b++) for (let a = 0; a < xs.length; a++)
    HV[b * xs.length + a] = (ix[a] >= 0 && iz[b] >= 0) ? LAT[iz[b] * LW + ix[a]] : demFar(xs[a], zs[b]);
  const wood = W.areas.filter(a => a.t === 'wood'), parks = W.areas.filter(a => a.t === 'park' || a.t === 'island'), strips = W.areas.filter(a => a.t === 'strip'), unis = W.areas.filter(a => a.t === 'uni');
  const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const G1 = hex('#6fa64a'), G2 = hex('#63a044'), G3 = hex('#79ad50'), DRY = hex('#9aa556'), SAND = C.sand, MUD = hex('#6e5a3a');
  function cellCol(x, z, slope, inner) {
    if (inner) {
      if (LAKE && (inPoly(x, z, LAKE.pts) || polyEdgeDist(x, z, LAKE.pts) < 3)) return [SAND, F_TEX];
      if (CREEK) { let d = 1e9; for (let k = 0; k < CREEK.length - 1; k++) d = Math.min(d, segD(x, z, CREEK[k][0], CREEK[k][1], CREEK[k + 1][0], CREEK[k + 1][1])); if (d < 3.2) return [MUD, F_TEX]; }
      if (CREEK2 && creekD(x, z, CREEK2) < 1.3) return [MUD, F_TEX];
      if (creekD(x, z, CREEK3) < 1.3) return [MUD, F_TEX];
      if (PITCH && inPoly(x, z, PITCH.pts)) return [C.pitch, F_TEX];
      for (const a of strips) if (inPoly(x, z, a.pts)) return [hex('#4f8f3e'), F_TEX];
      for (const a of wood) if (inPoly(x, z, a.pts)) return [jit(C.wood, () => h2(x, z), 0.05), F_TEX];
      for (const a of unis) if (inPoly(x, z, a.pts)) return [C.plaza, F_TEX];
      for (const a of parks) if (inPoly(x, z, a.pts)) return [C.park, F_TEX];
    }
    const n = h2(Math.floor(x / 23), Math.floor(z / 23));
    let c = n < 0.33 ? G1 : n < 0.66 ? G2 : G3;
    if (slope > 0.12) c = [c[0] + (DRY[0] - c[0]) * 0.35, c[1] + (DRY[1] - c[1]) * 0.35, c[2] + (DRY[2] - c[2]) * 0.35];
    return [c, F_TEX];
  }
  const NX = xs.length;
await LOADY(22, 'Terraplenando o morro');   // tela de carregamento: atualiza e deixa a tela respirar
  for (let b = 0; b < zs.length - 1; b++) for (let a = 0; a < NX - 1; a++) {
    const x0 = xs[a], x1 = xs[a + 1], z0 = zs[b], z1 = zs[b + 1];
    const pa = [x0, HV[b * NX + a], z0], pb = [x1, HV[b * NX + a + 1], z0], pc = [x1, HV[(b + 1) * NX + a + 1], z1], pd = [x0, HV[(b + 1) * NX + a], z1];
    const inner = ix[a] >= 0 && ix[a + 1] >= 0 && iz[b] >= 0 && iz[b + 1] >= 0; if (inner) continue;   // (a parte de dentro é feita abaixo, com cores misturadas)
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const slope = Math.max(Math.abs(pb[1] - pa[1]) / (x1 - x0), Math.abs(pd[1] - pa[1]) / (z1 - z0));
    const [col, fl] = cellCol(cx, cz, slope, inner);
    const B = inner ? chunkB(cx, cz) : ground;
    B.tri(pa, pb, pc, faceN(pa, pb, pc, true), col, fl);
    B.tri(pa, pc, pd, faceN(pa, pc, pd, true), col, fl);
  }
  // ---- dentro do bairro: malha fina (2,5 m) com cor por vértice — grama variando aos poucos, terra nos barrancos,
  // grama gasta na beira das ruas, lama na beira dos riachos; áreas (mata, praça, campo) se misturam nas bordas.
  // Duas versões por pedaço de 100 m: fina (perto do jogador) e a cada 2 nós (longe); saias nas bordas tapam frestas entre as duas.
  { const SOIL = hex('#a2714a'), WORN = hex('#9a9a62');
    // classe de cada célula de 5 m (área especial ou grama), como antes, e a cor dela
    const CW = Math.ceil((LW - 1) / 2), CHh = Math.ceil((LH - 1) / 2), cellC = new Array(CW * CHh);
    for (let cj = 0; cj < CHh; cj++) for (let ci = 0; ci < CW; ci++) { const x = EX0 + (ci + 0.5) * TS * 2, z = EZ0 + (cj + 0.5) * TS * 2; const c = cellCol(x, z, 0, true); cellC[cj * CW + ci] = (c[0] === G1 || c[0] === G2 || c[0] === G3) ? null : c[0]; }
    const vn = (x, z, s) => { const xi = Math.floor(x / s), zi = Math.floor(z / s), fx = x / s - xi, fz = z / s - zi, sm = t => t * t * (3 - 2 * t), u = sm(fx), v = sm(fz);
      const a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const NC = new Uint8Array(LW * LH * 3), NN = new Int8Array(LW * LH * 3);
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const x = EX0 + i * TS, z = EZ0 + j * TS, k = j * LW + i;
      const hx = (LAT[j * LW + Math.min(LW - 1, i + 1)] - LAT[j * LW + Math.max(0, i - 1)]) / (TS * ((i > 0 && i < LW - 1) ? 2 : 1)), hz = (LAT[Math.min(LH - 1, j + 1) * LW + i] - LAT[Math.max(0, j - 1) * LW + i]) / (TS * ((j > 0 && j < LH - 1) ? 2 : 1));
      const nl = Math.hypot(hx, 1, hz), ny = 1 / nl; NN[k * 3] = Math.round(-hx / nl * 127); NN[k * 3 + 1] = Math.round(ny * 127); NN[k * 3 + 2] = Math.round(-hz / nl * 127);
      // grama: duas escalas de ruído suave
      const n1 = vn(x, z, 19), n2 = vn(x + 300, z - 170, 7);
      let c = mix(mix(G2, G3, n1), G1, n2 * 0.55);
      // áreas especiais: mistura das 4 células de 5 m em volta (borda suave)
      const fx = (x - EX0) / (TS * 2) - 0.5, fz = (z - EZ0) / (TS * 2) - 0.5, ci = Math.floor(fx), cj = Math.floor(fz), u = fx - ci, v = fz - cj;
      let acc = [0, 0, 0], wsum = 0, any = false;
      for (const [di, dj, w] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) { const a = Math.min(CW - 1, Math.max(0, ci + di)), b = Math.min(CHh - 1, Math.max(0, cj + dj)), cc = cellC[b * CW + a]; const col = cc || c; if (cc) any = true; acc[0] += col[0] * w; acc[1] += col[1] * w; acc[2] += col[2] * w; wsum += w; }
      if (any) c = [acc[0] / wsum, acc[1] / wsum, acc[2] / wsum];
      // barranco: grama seca e depois terra conforme a inclinação
      const sl = Math.hypot(hx, hz); c = mix(c, DRY, sstep(0.10, 0.28, sl) * 0.55); c = mix(c, SOIL, sstep(0.24, 0.55, sl) * 0.85);
      // beira de rua: grama gasta (só fora da calçada)
      const fe = fieldE(x, z); if (fe > 0 && fe < 1.8) c = mix(c, WORN, (1 - fe / 1.8) * (1 - fe / 1.8) * 0.45);
      // beira de riacho: lama
      let dc = 1e9; if (CREEK2 && x > BBX.creek2[0] && x < BBX.creek2[2] && z > BBX.creek2[1] && z < BBX.creek2[3]) dc = Math.min(dc, creekD(x, z, CREEK2));
      if (x > BBX.creek3[0] && x < BBX.creek3[2] && z > BBX.creek3[1] && z < BBX.creek3[3]) dc = Math.min(dc, creekD(x, z, CREEK3));
      if (dc < 3) c = mix(c, MUD, sstep(3, 0.9, dc));
      NC[k * 3] = Math.max(0, Math.min(255, c[0])); NC[k * 3 + 1] = Math.max(0, Math.min(255, c[1])); NC[k * 3 + 2] = Math.max(0, Math.min(255, c[2])); }
    const TB = new Map(), tB = (x, z, lod) => { const key = Math.floor(x / CH) * 1000 + Math.floor(z / CH) + lod * 1e7; let c = TB.get(key); if (!c) TB.set(key, c = { B: new Builder(8192), cx: (Math.floor(x / CH) + 0.5) * CH, cz: (Math.floor(z / CH) + 0.5) * CH, lod }); return c.B; };
    const V = (B, i, j) => { const k = j * LW + i; B.v([EX0 + i * TS, LAT[k], EZ0 + j * TS], [NN[k * 3] / 127, NN[k * 3 + 1] / 127, NN[k * 3 + 2] / 127], [NC[k * 3], NC[k * 3 + 1], NC[k * 3 + 2]], F_TEX); };
    for (const [st, lod] of [[1, 1], [2, 2]]) {
      for (let j = 0; j < LH - 1; j += st) for (let i = 0; i < LW - 1; i += st) { const i1 = Math.min(LW - 1, i + st), j1 = Math.min(LH - 1, j + st), cx = EX0 + (i + i1) / 2 * TS, cz = EZ0 + (j + j1) / 2 * TS, B = tB(cx, cz, lod);
        V(B, i, j); V(B, i1, j); V(B, i1, j1); V(B, i, j); V(B, i1, j1); V(B, i, j1); }
      // saias: em cada borda de pedaço de 100 m (e na borda da malha), uma faixa vertical de 1,5 m para baixo
      const skirt = (i0, j0, i1, j1, lod_, cx, cz) => { const B = tB(cx, cz, lod_), k0 = j0 * LW + i0, k1 = j1 * LW + i1, p0 = [EX0 + i0 * TS, LAT[k0], EZ0 + j0 * TS], p1 = [EX0 + i1 * TS, LAT[k1], EZ0 + j1 * TS];
        const c0 = [NC[k0 * 3] * 0.8, NC[k0 * 3 + 1] * 0.8, NC[k0 * 3 + 2] * 0.8], nn = [0, 0.3, 0];
        B.v(p0, nn, c0, F_TEX); B.v(p1, nn, c0, F_TEX); B.v([p1[0], p1[1] - 1.5, p1[2]], nn, c0, F_TEX); B.v(p0, nn, c0, F_TEX); B.v([p1[0], p1[1] - 1.5, p1[2]], nn, c0, F_TEX); B.v([p0[0], p0[1] - 1.5, p0[2]], nn, c0, F_TEX); };
      const isB = (v, lo) => Math.abs(((v - lo) / CH) - Math.round((v - lo) / CH)) < 1e-6;
      for (let i = 0; i < LW - 1; i += st) { const i1 = Math.min(LW - 1, i + st), x = EX0 + (i + i1) / 2 * TS;
        for (let j = 0; j < LH; j += st) { const z = EZ0 + j * TS; if (j !== 0 && j < LH - 1 - st && Math.floor((z - 0.01) / CH) === Math.floor((z + 0.01) / CH)) continue; for (const dz of [-0.6, 0.6]) skirt(i, j, i1, j, lod, x, z + dz); } }
      for (let j = 0; j < LH - 1; j += st) { const j1 = Math.min(LH - 1, j + st), z = EZ0 + (j + j1) / 2 * TS;
        for (let i = 0; i < LW; i += st) { const x = EX0 + i * TS; if (i !== 0 && i < LW - 1 - st && Math.floor((x - 0.01) / CH) === Math.floor((x + 0.01) / CH)) continue; for (const dx of [-0.6, 0.6]) skirt(i, j, i, j1, lod, x + dx, z); } } }
    TERRAIN_CH.push(...TB.values()); }
  // backstop plane far below (hides any seam)
  ground.quad([cxm - 2500, -6, czm - 2500], [cxm + 2500, -6, czm - 2500], [cxm + 2500, -6, czm + 2500], [cxm - 2500, -6, czm + 2500], UP, C.grass, F_TEX);
}
// draped flat polygon (small polygons only)
function flatPolyD(B, pts, off, col, fl) {
  for (const [a, b, c] of triangulate(pts)) B.tri([pts[a][0], groundAt(pts[a][0], pts[a][1]) + off, pts[a][1]], [pts[b][0], groundAt(pts[b][0], pts[b][1]) + off, pts[b][1]], [pts[c][0], groundAt(pts[c][0], pts[c][1]) + off, pts[c][1]], UP, col, fl);
}
// chão onde os pés ficam: terreno/rua ou o topo de um patamar
function platAt(x, z) {
  let best = -Infinity;
  for (const p of PLATS) { const dx = x - p.ox, dz = z - p.oz; if (dx * dx + dz * dz > p.r2) continue;
    const ex = x - p.bx, ez = z - p.bz, u = ex * p.ax[0] + ez * p.ax[2], v = ex * p.az[0] + ez * p.az[2]; if (u >= p.u0 && u < p.u1 && v >= p.v0 && v < p.v1 && !(p.cut && u < p.cut(v)) && !(p.ok && !p.ok(u, v))) { const y = p.dy !== undefined ? groundAt(x, z) + p.dy : p.y; if (y > best) best = y; } }
  return best;
}
function floorAt(x, z) { const s = surfAt(x, z), p = PLATS.length ? platAt(x, z) : -Infinity; return p > s ? p : s; }
function surfAt(x, z) {
  const r = roadSurf(x, z);
  if (r && r.e <= 0) return r.h + (r.foot ? 0.03 : r.ec <= 0 ? 0.18 : SW_Y);
  return groundAt(x, z);
}
// tilted frame that follows the ground along the heading (cars)
function groundFrame(x, z, ang, lift, len) {
  const c = Math.cos(ang), s = Math.sin(ang), L = len || 1.8;
  const hf = surfAt(x + c * L, z + s * L), hb = surfAt(x - c * L, z - s * L), hl = surfAt(x + s * 0.8, z - c * 0.8), hr = surfAt(x - s * 0.8, z + c * 0.8);
  const p = Math.atan2(hf - hb, 2 * L), cp = Math.cos(p), sp = Math.sin(p);
  const ax = [c * cp, sp, s * cp], az = [-s, 0, c];
  const ay = [az[1] * ax[2] - az[2] * ax[1], az[2] * ax[0] - az[0] * ax[2], az[0] * ax[1] - az[1] * ax[0]];
  return { o: [x, Math.max((hf + hb) / 2, (hl + hr) / 2) + (lift || 0), z], ax, ay, az };
}

