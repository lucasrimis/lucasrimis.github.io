'use strict';
(async function () {
const LOADY = (p, s) => window.mdcLoad ? window.mdcLoad(p, s) : Promise.resolve();
const W = window.WORLD;
// AEDB (Associação Educacional Dom Bosco), como em 2011–2012 (Street View 09/2011–01/2012 + satélite): terreno entre a R. Cel. José Fernando Bruno
// (oeste), a Estrada Resende–Riachuelo (norte) e a R. Um (leste). u: ao longo da estrada (para leste), b: para dentro do terreno (sul), a partir da grade da calçada.
const AEDB_O = [346.8 - 16 * 0.367, -451.3 - 16 * 0.930], AEDB_ANG = Math.atan2(-0.367, 0.930);
const aedbLoc = (x, z) => { const dx = x - AEDB_O[0], dz = z - AEDB_O[1], c = Math.cos(AEDB_ANG), s = Math.sin(AEDB_ANG); return [dx * c + dz * s, -dx * s + dz * c]; };
const aedbWallU = b => b < 80 ? 198.5 - (b - 27.5) * 0.933 : 149.5 - (b - 80) * 0.882;   // linha do muro do lado da R. Um
const AEDB_H = 6.6;   // o terreno da faculdade é plano (altura em relação à base do DEM)
const aedbWorld = (u, b) => { const c = Math.cos(AEDB_ANG), s = Math.sin(AEDB_ANG); return [AEDB_O[0] + u * c - b * s, AEDB_O[1] + u * s + b * c]; };
// lugares com bola (AEDB, campo do Parque Colina): cada um tem seu referencial local u/b, cestas, gols e bolas
const bolaSite = (ox, oz, ang, extra) => { const c = Math.cos(ang), s = Math.sin(ang); return Object.assign({ loc: (x, z) => { const dx = x - ox, dz = z - oz; return [dx * c + dz * s, -dx * s + dz * c]; }, world: (u, b) => [ox + u * c - b * s, oz + u * s + b * c], dir: v => [v[0] * c + v[1] * s, -v[0] * s + v[1] * c], ang, hoops: [], goals: [] }, extra); };
let VOL = (() => { try { const v = parseFloat(localStorage.getItem('mdc_vol')); return isNaN(v) ? 1 : Math.max(0, Math.min(1, v)); } catch (e) { return 1; } })();   // volume geral do jogo (0..1), na engrenagem
const volGain = () => VOL * VOL;   // curva que soa mais natural no controle deslizante
const BOLA_SITES = [], BOLA_PLACAS = [], BUS_STOPS = [], WIRES = [], NOGRASS = [], MUROS = [];   // MUROS: topo dos muros das casas (corujas pousam à noite)   // NOGRASS: áreas sem tufos de grama (areia, brita, bloquete)   // WIRES: vãos dos fios de poste (as maritacas pousam neles)   // pontos de ônibus do bairro (de onde sai o ônibus para a Serrinha)
let DAMA_MESA = null;   // mesa de dama da praça (Parque Colina): frame, assentos
// placar de recordes em dois postes, de frente para a quadra/campo (f = 1: virado para +b, -1: para -b). cats: 'c' cestas seguidas, 'g' gols seguidos
function placaAdd(S, u, b, f, cats, yb) { const W = 4.6, a = S.ang + (f > 0 ? 0 : Math.PI), [x, z] = S.world(u, b), ax = [Math.cos(a), Math.sin(a)];
  for (const sd of [-1, 1]) maskCircle(x + ax[0] * sd * (W / 2 - 0.25), z + ax[1] * sd * (W / 2 - 0.25), 0.16);
  BOLA_PLACAS.push({ x, z, a, W, cats, yb: yb || 2.2 }); }
{ const inside = (x, z, m) => { const [u, b] = aedbLoc(x, z); if (b < -1 || u < 4) return false;
    return (u < 28 + m && b < 48 + m) || (u > 26 - m && u < 150 && b < 114 + m && u < 150 - (b > 92 ? (b - 92) * 0.9 : 0)); };
  W.houses = W.houses.filter(h => !inside(h[0], h[1], 2));
  W.trees = (W.trees || []).filter(t => !inside(t[0], t[1], 1));
  W.roads = W.roads.filter(r => !(r.t === 'service' && Math.hypot(r.pts[0][0] - 346.8, r.pts[0][1] + 451.3) < 1));   // a "R. 10" do OSM: refeita abaixo no traçado do satélite
  (W.landmarks = W.landmarks || []).push({ type: 'aedb', x: AEDB_O[0], z: AEDB_O[1] }); }
// posto de gasolina na esquina da Av. Antenor O'Reilly com a R. Astor Ornellas (Street View 10/2024) + a sorveteria ao lado
{ const J = [-323.1, -291.1], U_ = [0.9997, -0.024], V_ = [0.024, 0.9997];   // u: ao longo da avenida (para leste), v: para dentro do terreno (sul); a Astor corta na diagonal (u = 0,326·v)
  const loc = (x, z) => { const dx = x - J[0], dz = z - J[1]; return [dx * U_[0] + dz * U_[1], dx * V_[0] + dz * V_[1]]; };
  (W.landmarks = W.landmarks || []).push({ type: 'posto', x: J[0], z: J[1], u: U_, v: V_ });
  const inLot = (u, v) => u > 0.326 * v + 3 && u < 42 && v > 3 && v < 48;
  W.houses = W.houses.filter(h => !inLot(...loc(h[0], h[1])));
  W.trees = (W.trees || []).filter(t => !inLot(...loc(t[0], t[1]))); }
const [BX0, BZ0, BX1, BZ1] = W.bounds;
const EM = 80; // extra margin of the playable extent
const EX0 = BX0 - EM, EZ0 = BZ0 - EM, EX1 = BX1 + EM + 70, EZ1 = BZ1 + EM;   // +70 m a leste: o terreno da AEDB vai até a R. Um

const SUN = (() => { const v = [-0.5, 0.78, -0.38], l = Math.hypot(...v); return v.map(x => x / l); })();
// ---------------- utils ----------------
function rngFor(x, z, k) {
  let a = (Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663) ^ ((k || 0) * 83492791);
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const jit = (c, r, amt) => { const m = 1 + (r() - 0.5) * 2 * amt; return [Math.min(255, c[0] * m), Math.min(255, c[1] * m), Math.min(255, c[2] * m)]; };
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

// vertex flag (stored in colour alpha)
const F_SKYF = 2;   // céu com dissolver (uFade)
const F_PLAIN = 255, F_TEX = 204, F_WATER = 140, F_PAVE = 100, F_FAR = 50, F_UNLIT = 20, F_GLOW = 11, F_SKY = 5;

// ---------------- mesh builder ----------------
let GLASSIFY = false;   // ligado enquanto as casas feitas à mão são montadas
class Builder {
  constructor(cap) { this.cap = cap || 2048; this._alloc(this.cap); this.n = 0; }
  _alloc(cap) {
    const nb = new ArrayBuffer(cap * 20);
    if (this.u) new Uint8Array(nb).set(this.u);
    this.buf = nb; this.f = new Float32Array(nb); this.b = new Int8Array(nb); this.u = new Uint8Array(nb);
  }
  v(p, n, c, fl) {
    if (this.n >= this.cap) { this.cap *= 2; this._alloc(this.cap); }
    const o = this.n * 5, bo = this.n * 20 + 12;
    this.f[o] = p[0]; this.f[o + 1] = p[1]; this.f[o + 2] = p[2];
    this.b[bo] = Math.round(n[0] * 127); this.b[bo + 1] = Math.round(n[1] * 127); this.b[bo + 2] = Math.round(n[2] * 127);
    this.u[bo + 4] = c[0]; this.u[bo + 5] = c[1]; this.u[bo + 6] = c[2]; this.u[bo + 7] = fl;
    this.n++;
  }
  tri(a, b, c, n, col, fl) { this.v(a, n, col, fl); this.v(b, n, col, fl); this.v(c, n, col, fl); }
  quad(a, b, c, d, n, col, fl) {
    if (GLASSIFY && (fl === 255 || fl === undefined) && Math.abs(n[1]) < 0.5 && col[2] >= col[0] + 14 && col[2] >= col[1] - 6 && col[0] + col[1] + col[2] < 330) {   // vidro das casas feitas à mão: reflete o céu e acende à noite
      const cx = (a[0] + c[0]) / 2, cy = (a[1] + c[1]) / 2, cz = (a[2] + c[2]) / 2, h = srand(Math.floor(cx / 1.6) * 7 + Math.floor(cy / 2.2), Math.floor(cz / 1.6) * 13 + 5);
      col = [Math.floor(h * 250), h > 0.93 ? 255 : Math.floor(h * 1000) % 200, Math.floor(h * 7919) % 255]; fl = 238; }
    this.tri(a, b, c, n, col, fl); this.tri(a, c, d, n, col, fl); }
  reset() { this.n = 0; }
}
function faceN(a, b, c, up) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  if (up && ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  return [nx, ny, nz];
}
// local frame: world = o + u*ax + y*ay + v*az
function frame(x, y, z, ang) { const c = Math.cos(ang), s = Math.sin(ang); return { o: [x, y, z], ax: [c, 0, s], ay: [0, 1, 0], az: [-s, 0, c] }; }
// objetos do cenário que podem ser copiados no esconde-esconde (tipo, posição, ângulo, extras)
const PROPS = [];
const LATE_NOTES = [];   // mensagens criadas antes da lista de NPCs existir
const DOGS = [];
const DOG_NAMES = { pitbull: 'Marley', bull: 'Branca', yorkieRoupa: 'Bob', yorkie: 'Junior', beagle: 'Pantufa', labrador: 'Balu', pastor: 'Zatara', golden: 'Layca' };         // cachorros soltos em quintais (andam sozinhos)
// relógio do jogo: 1 hora do jogo = 1 minuto real (o dia inteiro dura 24 minutos), igual para todos os jogadores
const DAY_SEC = 24 * 60;
let CLOCK_OFF = 0;   // diferença para o relógio do servidor quando online: todos veem o mesmo horário e as mesmas animações
function nowMs() { return Date.now() + CLOCK_OFF; }
function srand(a, b) { let h = Math.imul((a | 0) + 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x85ebca6b, 1597334677); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// todos os jogadores que o mundo enxerga (eu + os do online): cães, portões, carros e NPCs reagem ao mais perto
function allPlayers() { const L = [player], o = window.__net && window.__net.othersList && window.__net.othersList(); if (o) for (const p of o) L.push(p); return L; }
function nearestP(x, z) { let b = player, bd = 1e9; for (const p of allPlayers()) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return { p: b, d: bd }; }
let WORLD_PUPPET = false;   // online e outro jogador é o "dono" do mundo: aqui só mostramos o que ele manda
function gameClock() { const sec = nowMs() / 1000 + (window.__timeShift || 0); const day = Math.floor(sec / DAY_SEC); return { day, h: (sec - day * DAY_SEC) / 60, sec, dayStart: day * DAY_SEC }; }
let PEAK_A = -Math.PI / 2;   // direção (a partir do centro do mapa) do pico mais alto da serra: o sol nasce e se põe atrás dele
let PORTELA_PARK = null, GUARITA_TV = null;   // GUARITA_TV: janela e porta da guarita (luz da TV à noite)     // onde a bicicleta do Portela fica parada
let AEDB_GATES = [];          // portões de correr laterais da AEDB
let GATE116 = null, H116_FL = null;   // H116_FL: altura do piso da varanda de baixo da casa 116          // portão de correr da casa 116
let PLATS = [];              // patamares onde dá para subir pulando (degraus do terreno baldio)
let GATE9 = null;            // portão grande do sobrado da esquina: duas folhas que abrem para fora
let SOB9_TAPE = null, SOB9_TAPE_A = null, SOB9_FOTOS = null;        // fita dentro do terreno do sobrado, junto ao muro da esquerda
let GATE489 = null;          // porta de madeira da casa 389 (abre para dentro para a Pantufa)
const angOf = T => Math.atan2(T.ax[2], T.ax[0]);
function P(T, u, y, v) { return [T.o[0] + u * T.ax[0] + y * T.ay[0] + v * T.az[0], T.o[1] + u * T.ax[1] + y * T.ay[1] + v * T.az[1], T.o[2] + u * T.ax[2] + y * T.ay[2] + v * T.az[2]]; }
function N(T, u, y, v) { return [u * T.ax[0] + y * T.ay[0] + v * T.az[0], u * T.ax[1] + y * T.ay[1] + v * T.az[1], u * T.ax[2] + y * T.ay[2] + v * T.az[2]]; }
// child frame rotated around local v axis (swing in the u-y plane) at a pivot
function swing(T, pu, py, pv, phi) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const o = P(T, pu, py, pv);
  const ax = N(T, c, s, 0), ay = N(T, -s, c, 0);
  return { o, ax, ay, az: T.az };
}
function box(B, T, u0, u1, y0, y1, v0, v1, top, side, fl, bottom) {
  fl = fl || F_PLAIN;
  const p = (u, y, v) => P(T, u, y, v);
  B.quad(p(u0, y1, v0), p(u1, y1, v0), p(u1, y1, v1), p(u0, y1, v1), N(T, 0, 1, 0), top, fl);
  B.quad(p(u0, y0, v0), p(u0, y0, v1), p(u0, y1, v1), p(u0, y1, v0), N(T, -1, 0, 0), side, fl);
  B.quad(p(u1, y0, v0), p(u1, y1, v0), p(u1, y1, v1), p(u1, y0, v1), N(T, 1, 0, 0), side, fl);
  B.quad(p(u0, y0, v0), p(u0, y1, v0), p(u1, y1, v0), p(u1, y0, v0), N(T, 0, 0, -1), side, fl);
  B.quad(p(u0, y0, v1), p(u1, y0, v1), p(u1, y1, v1), p(u0, y1, v1), N(T, 0, 0, 1), side, fl);
  if (bottom) B.quad(p(u0, y0, v0), p(u1, y0, v0), p(u1, y0, v1), p(u0, y0, v1), N(T, 0, -1, 0), side, fl);
}
const UP = [0, 1, 0];

// ---------------- triangulation (ear clipping) ----------------
function triangulate(pts) {
  const n = pts.length; if (n < 3) return [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const idx = []; for (let i = 0; i < n; i++) idx.push(i);
  if (area < 0) idx.reverse();
  const out = []; let guard = 0;
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  while (idx.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (cross(a, b, c) <= 0) continue;
      let ok = true;
      for (const j of idx) { if (j === ia || j === ib || j === ic) continue; if (inside(pts[j], a, b, c)) { ok = false; break; } }
      if (!ok) continue;
      out.push([ia, ib, ic]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
function flatPoly(B, pts, y, col, fl) {
  for (const [a, b, c] of triangulate(pts)) B.tri([pts[a][0], y, pts[a][1]], [pts[b][0], y, pts[b][1]], [pts[c][0], y, pts[c][1]], UP, col, fl);
}
function inPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// ---------------- chunks ----------------
const CH = 100;
const chunks = new Map();
function chunkB(x, z) {
  const k = Math.floor(x / CH) + ',' + Math.floor(z / CH);
  let c = chunks.get(k);
  if (!c) { c = { B: new Builder(4096), cx: (Math.floor(x / CH) + 0.5) * CH, cz: (Math.floor(z / CH) + 0.5) * CH }; chunks.set(k, c); }
  return c.B;
}
// detalhes finos (molduras, grades, peitoris, antenas...): pedaços menores, desenhados só perto do jogador e sem sombra
const CHD = 50, chunksD = new Map();
function chunkD(x, z) {
  const k = Math.floor(x / CHD) + ',' + Math.floor(z / CHD);
  let c = chunksD.get(k);
  if (!c) { c = { B: new Builder(4096), cx: (Math.floor(x / CHD) + 0.5) * CHD, cz: (Math.floor(z / CHD) + 0.5) * CHD }; chunksD.set(k, c); }
  return c.B;
}
const ground = new Builder(1 << 14);   // big ground, always drawn
const farB = new Builder(1 << 14);     // mountains & clouds (no shadow pass)

// ---------------- palettes ----------------
const C = {
  grass: hex('#6fa64a'), grass2: hex('#5f9a43'), park: hex('#7db556'), wood: hex('#3f7a37'),
  asphalt: hex('#4a4b55'), asphalt2: hex('#55565f'), dirt: hex('#a77b52'), walk: hex('#bdb6a6'), curb: hex('#d8d3c6'),
  path: hex('#c79e72'), line: hex('#f2efe4'), yline: hex('#f2c94c'), water: hex('#2f78b8'), sand: hex('#d9c48d'),
  pitch: hex('#4ea64b'), plaza: hex('#c9c3b6'), concrete: hex('#b9b4aa'), trunk: hex('#6b4a2f'),
};
const WALLS = ['#f1ece0', '#efe1b8', '#e9c9a7', '#f3d7c9', '#cfe1e6', '#d5e6cf', '#e6e3dc', '#f6e7a8', '#e8bfa1', '#d9d4ec'].map(hex);
const ROOFS = ['#b5532f', '#9a432a', '#6d717b', '#e9e6df'].map(hex);
const LEAF = ['#3d7f35', '#4c8c3a', '#2f6c33', '#5a9a40', '#467a2c'].map(hex);
const IPE = ['#e9c13a', '#d86fa8', '#a46fd0', '#f0d24a'].map(hex);
const CARS = ['#d63b2f', '#f2f2f2', '#2b2f36', '#9aa3ad', '#2e5fa8', '#c8c8c8', '#1d1d22', '#7b2f2f', '#e8e2cf'].map(hex);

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
  return islFlat(x, z, pqFlat(x, z, h1));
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
  const t = L ? clampN(((x - ax) * dx + (z - az) * dz) / L, 0, 1) : 0;
  return [Math.hypot(x - (ax + t * dx), z - (az + t * dz)), ax + t * dx, az + t * dz];
}
function polyEdgeDist(x, z, pts) { let b = 1e9; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; b = Math.min(b, segDistT(x, z, a[0], a[1], c[0], c[1])[0]); } return b; }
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
    const px = a[0] + t * dx, pz = a[1] + t * dz, d = Math.hypot(x - px, z - pz), e = d - sg[2];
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
const creekD = (x, z, C) => { let d = 1e9; for (let k = 0; k < C.length - 1; k++) d = Math.min(d, segDistT(x, z, C[k][0], C[k][1], C[k + 1][0], C[k + 1][1])[0]); return d; };

const TS = 5; // terrain lattice spacing (m)
const LW = Math.ceil((EX1 - EX0) / TS) + 1, LH = Math.ceil((EZ1 - EZ0) / TS) + 1;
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
  W.houses = W.houses.filter(h => !h.skip);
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
function houseLot(h, T0, W2, D2, vFront) {
  const E = 9, EB = 6, VF = D2 + 14, L = (u, v) => { const p = P(T0, u, 0, v); return [p[0], p[2]]; };   // terreno cresce até encontrar o vizinho ou a calçada
  let Pl = [L(-W2 - E, -D2 - EB), L(W2 + E, -D2 - EB), L(W2 + E, VF), L(-W2 - E, VF)], frontHit = false;
  const walk = (x, z) => { const rs = roadSurf(x, z); return !!(rs && rs.e <= 0 && !rs.foot); };
  // calçada: o terreno termina na linha de fora da calçada de cada trecho de rua por perto (reta por trecho; curva vira polígono)
  const cx0 = h[0], cz0 = h[1], seen = new Set(), corners = [L(-W2, -D2), L(W2, -D2), L(W2, D2), L(-W2, D2)], fz = L(0, 1), fo = L(0, 0), fvx = fz[0] - fo[0], fvz = fz[1] - fo[1];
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
  return Pl;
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
await LOADY(10, 'Terraplenando o morro');   // tela de carregamento: atualiza e deixa a tela respirar
for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
  const x = EX0 + i * TS, z = EZ0 + j * TS;
  let h = demRaw(x, z);
  // flatten road beds
  const rs = roadSurf(x, z);
  if (rs && !rs.foot && rs.e < LOT + 10) {   // lotes ao longo das ruas ficam na altura da calçada (casas e muros alinhados com ela)
    const lot = rs.h + SW_Y - 0.02, under = rs.h - 0.22;   // lote no nível da calçada
    h = rs.e < 0.8 ? under : rs.e < LOT ? lot : lot + (h - lot) * sstep(LOT, LOT + 10, rs.e);
  } else if (rs && rs.e < TS + 8) {
    const target = rs.h - (rs.foot ? 0.12 : 0.22), inner = TS + 0.8;
    h = rs.e < inner ? target : target + (h - target) * sstep(inner, TS + 8, rs.e);
  }
  if (PITCH) { const inside = inPoly(x, z, PITCH.pts), d = inside ? 0 : polyEdgeDist(x, z, PITCH.pts); h = h + (PITCH_H - h) * sstep(8, 0, d); }
  if (LAKE) {
    const inside = inPoly(x, z, LAKE.pts), d = polyEdgeDist(x, z, LAKE.pts);
    if (inside) h = LAKE_LEVEL - 1.8 * sstep(0, 6, d);
    else h = Math.max(h, LAKE_LEVEL + 0.25 - Math.max(0, d - 2) * 0.35) + 0 * (h);
  }
  if (CREEK) {
    let d = 1e9; for (let k = 0; k < CREEK.length - 1; k++) d = Math.min(d, segDistT(x, z, CREEK[k][0], CREEK[k][1], CREEK[k + 1][0], CREEK[k + 1][1])[0]);
    if (d < 6) h -= 1.5 * sstep(6, 1.5, d);
  }
  if (CREEK2) { const d = creekD(x, z, CREEK2); if (d < 4.5) h -= 1.1 * sstep(4.5, 1.2, d); }   // valinha da continuação do riacho
  if (rs && rs.e < (rs.foot ? TS + 0.8 : 0.8)) h = Math.min(h, rs.h - (rs.foot ? 0.12 : 0.22));
  if (PARK_FILL && PARK_FILL.inside(x, z, -0.5)) h = PARK_FILL.Y;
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
function groundAt(x, z) {
  if (inSerrinha(x, z)) return serGround(x, z);
  if (PARK_FILL && PARK_FILL.inside(x, z, 0.25)) return PARK_FILL.Y;   // (com folga: a cerca fica exatamente na borda)
  const fx = (x - EX0) / TS, fz = (z - EZ0) / TS;
  if (fx < 0 || fz < 0 || fx >= LW - 1 || fz >= LH - 1) return demFar(x, z);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = LAT[j * LW + i], b = LAT[j * LW + i + 1], c = LAT[(j + 1) * LW + i + 1], d = LAT[(j + 1) * LW + i];
  return u >= v ? a + (b - a) * u + (c - b) * v : a + (d - a) * v + (c - d) * u;
}
function latH(i, j, x, z) { return (i >= 0 && j >= 0 && i < LW && j < LH) ? LAT[j * LW + i] : demFar(x, z); }

// terrain mesh: fine lattice inside the extent, geometric growth outside (no cracks)
{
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
      if (CREEK) { let d = 1e9; for (let k = 0; k < CREEK.length - 1; k++) d = Math.min(d, segDistT(x, z, CREEK[k][0], CREEK[k][1], CREEK[k + 1][0], CREEK[k + 1][1])[0]); if (d < 3.2) return [MUD, F_TEX]; }
      if (CREEK2 && creekD(x, z, CREEK2) < 1.3) return [MUD, F_TEX];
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
    const inner = ix[a] >= 0 && ix[a + 1] >= 0 && iz[b] >= 0 && iz[b + 1] >= 0;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const slope = Math.max(Math.abs(pb[1] - pa[1]) / (x1 - x0), Math.abs(pd[1] - pa[1]) / (z1 - z0));
    const [col, fl] = cellCol(cx, cz, slope, inner);
    const B = inner ? chunkB(cx, cz) : ground;
    B.tri(pa, pb, pc, faceN(pa, pb, pc, true), col, fl);
    B.tri(pa, pc, pd, faceN(pa, pc, pd, true), col, fl);
  }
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
    const ex = x - p.bx, ez = z - p.bz, u = ex * p.ax[0] + ez * p.ax[2], v = ex * p.az[0] + ez * p.az[2]; if (u >= p.u0 && u < p.u1 && v >= p.v0 && v < p.v1 && !(p.cut && u < p.cut(v))) { const y = p.dy !== undefined ? groundAt(x, z) + p.dy : p.y; if (y > best) best = y; } }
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
    if (r.sw > 0) { sidewalkBand(B, pc, r.h, r.h + 0.2, C.curb, F_PLAIN); sidewalkBand(B, pc, r.h + 0.2, r.h + r.sw, C.walk, F_TEX); }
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

// ---- remendo da calçada: toda célula que é calçada (pela conta) e ficou sem piso (cantos de curva, emendas de esquina) ganha piso ----
{ const SWHOLE = window.__swHoles = [], byChunk = new Map();
  for (let gx = Math.floor(SWX0 / RG); gx <= Math.floor((SWX0 + SWNX * SWG) / RG); gx++) for (let gz = Math.floor(SWZ0 / RG); gz <= Math.floor((SWZ0 + SWNZ * SWG) / RG); gz++) { if (!roadGrid.has(gx * 100003 + gz)) continue;
    const i0 = Math.floor((gx * RG - SWX0) / SWG), j0 = Math.floor((gz * RG - SWZ0) / SWG), n = Math.round(RG / SWG);
    for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) { if (i < 0 || j < 0 || i >= SWNX || j >= SWNZ) continue; if (SWCOV[i * SWNZ + j]) { const x = SWX0 + (i + 0.5) * SWG, z = SWZ0 + (j + 0.5) * SWG, g = groundAt(x, z); if (g > roadY(x, z) + SW_Y - 0.004) { const rs = roadSurf(x, z); if (rs && !rs.foot && rs.e < -0.06 && rs.ec > 0.06) { (window.__swPoke = window.__swPoke || []).push([x, z]);   // terreno passando por cima da calçada: piso por cima do terreno ali
        const B = chunkB(x, z), h = SWG / 2, y = g + 0.012; B.quad([x - h, y, z - h], [x + h, y, z - h], [x + h, y, z + h], [x - h, y, z + h], UP, rs.ec < 0.2 ? C.curb : C.walk, rs.ec < 0.2 ? F_PLAIN : F_TEX); } } continue; }
      const x = SWX0 + (i + 0.5) * SWG, z = SWZ0 + (j + 0.5) * SWG, rs = roadSurf(x, z); if (!rs || rs.foot) continue;
      if (rs.e <= 0 && rs.ec <= 0.06) { if (!RDCOV[i * SWNZ + j]) { const k = Math.floor(x / 40) * 1000 + Math.floor(z / 40); let L = byChunk.get(k); if (!L) byChunk.set(k, L = { x, z, walk: [], curb: [], notch: [] }); (L.asph = L.asph || []).push([x, z]); (window.__rdHoles = window.__rdHoles || []).push([x, z]); } continue; }   // buraco no asfalto (emenda de cruzamento)
      if (rs.e >= -0.06 && rs.e < 1.3) {   // "dente" entre duas calçadas (esquina em ângulo fechado): tem calçada dos dois lados, então é calçada também
        const hit = k => { const a = k * Math.PI / 4; for (let d = 0.45; d < 1.5; d += 0.3) { const r2 = roadSurf(x + Math.cos(a) * d, z + Math.sin(a) * d); if (r2 && !r2.foot && r2.e < -0.06) return true; } return false; };
        const H = [0, 1, 2, 3, 4, 5, 6, 7].map(hit); if ([0, 1, 2, 3].some(k => H[k] && H[k + 4])) { SWNOTCH[i * SWNZ + j] = 1; SWHOLE.push([x, z]); const k = Math.floor(x / 40) * 1000 + Math.floor(z / 40); let L = byChunk.get(k); if (!L) byChunk.set(k, L = { x, z, walk: [], curb: [], notch: [] }); (L.notch = L.notch || []).push([x, z]); }
        continue; }
      if (!(rs.e < -0.06) || !(rs.ec > 0.06)) continue;
      if (groundAt(x, z) > roadY(x, z) + SW_Y - 0.004) { const k = Math.floor(x / 40) * 1000 + Math.floor(z / 40); let L = byChunk.get(k); if (!L) byChunk.set(k, L = { x, z, walk: [], curb: [], notch: [] }); (L.notch = L.notch || []).push([x, z]); SWHOLE.push([x, z]); continue; }   // terreno mais alto que a calçada ali: piso por cima do terreno
      SWHOLE.push([x, z]); const k = Math.floor(x / 40) * 1000 + Math.floor(z / 40); let L = byChunk.get(k); if (!L) byChunk.set(k, L = { x, z, walk: [], curb: [] }); (rs.ec < 0.2 ? L.curb : L.walk).push([x - SWG / 2, z - SWG / 2]); } }
  for (const L of byChunk.values()) { const B = chunkB(L.x, L.z); for (const [x, z] of (L.asph || [])) { const h = SWG / 2 + 0.02, Y = (px, pz) => roadY(px, pz) + 0.175; B.quad([x - h, Y(x - h, z - h), z - h], [x + h, Y(x + h, z - h), z - h], [x + h, Y(x + h, z + h), z + h], [x - h, Y(x - h, z + h), z + h], UP, C.asphalt2, F_TEX); }
    for (const [x, z] of (L.notch || [])) { const h = SWG / 2 + 0.02, Y = (px, pz) => Math.max(roadY(px, pz) + SW_Y, groundAt(px, pz) + 0.012); B.quad([x - h, Y(x - h, z - h), z - h], [x + h, Y(x + h, z - h), z - h], [x + h, Y(x + h, z + h), z + h], [x - h, Y(x - h, z + h), z + h], UP, C.walk, F_TEX); }
    if (L.curb.length) sidewalkBand(B, null, 0, 0, C.curb, F_PLAIN, L.curb); if (L.walk.length) sidewalkBand(B, null, 0, 0, C.walk, F_TEX, L.walk); }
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
const CASAS2 = !/casas=antigas/.test(location.search), GATES2 = [];   // ?casas=antigas mostra o gerador antigo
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
function houseV2(h) {
  const [cx, cz, w, d, ang, floors, , , pool, px, pz, pw, pd, face, seed] = h;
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
    qv(B, F0, du - 0.5, du + 0.5, dy0, dy1, 0.02, dc, dk === 0 ? F_TABUA : F_PLAIN);
    if (dk === 1) qv(B, F0, du - 0.3, du + 0.3, dy0 + 1.2, dy1 - 0.2, 0.025, winC(), F_JANELA);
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
  const LOT = condo ? null : houseLot(h, T0, W2, D2, D2 + Math.max(setb, 0.6));
  const loc = p => { const dx = p[0] - T0.o[0], dz = p[1] - T0.o[2]; return [dx * T0.ax[0] + dz * T0.ax[2], dx * T0.az[0] + dz * T0.az[2]]; };
  (window.__lots = window.__lots || []).push({ c: [cx, cz], L: LOT });
  const walkAt = (x, z) => { if (notchAt(x, z)) return true; const rs = roadSurf(x, z); return !!(rs && rs.e <= 0 && !rs.foot); };
  const offWalk = (p, nx, nz) => {   // muro nunca em cima da calçada: se o ponto (ou a face do muro) cai na calçada, procura o lugar mais perto fora dela, de preferência para dentro do terreno
    const free = (x, z) => !walkAt(x, z) && !walkAt(x + nx * 0.13, z + nz * 0.13) && !walkAt(x - nx * 0.13, z - nz * 0.13);
    if (free(p[0], p[1])) return p;
    for (let t = 0.05; t < 6; t += 0.05) { for (const sg of [1, -1]) { const x = p[0] - nx * t * sg, z = p[1] - nz * t * sg; if (free(x, z)) return [x, z]; } }
    return p; };
  // muro de frente para a rua: o ponto vai exatamente para a linha onde a calçada acaba (mais 14 cm para dentro do terreno),
  // seguindo o formato da calçada (reta, curva, esquina arredondada). null = não tem calçada perto
  const curbSnap = (p, nx, nz) => { let x = p[0], z = p[1];
    for (let it = 0; it < 3; it++) { const rs = roadSurf(x, z); if (!rs || rs.foot || rs.e > 3) return null; let dx = x - rs.px, dz = z - rs.pz; const d = Math.hypot(dx, dz); if (d < 0.05) return null; dx /= d; dz /= d;
      if (nx !== undefined && Math.abs(dx * nx + dz * nz) < 0.5) return null;   // a calçada está de lado (é uma divisa encostando na rua): não puxa
      const mv = 0.14 - rs.e; if (Math.abs(mv) < 0.01) break; x += dx * mv; z += dz * mv; }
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
    for (const [iv, ip] of [[ia, (ia - 1 + n) % n === ib ? (ia + 1) % n : (ia - 1 + n) % n], [ib, (ib + 1) % n === ia ? (ib - 1 + n) % n : (ib + 1) % n]]) {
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
        MUROS.push({ x: c[0], z: c[2], y: top, face: Math.atan2(sw[2] - c[2], sw[0] - c[0]), sx: sw[0], sz: sw[2], ax: ax[0], az: ax[2] }); }
    }
    maskRect(Tm, u0, u1, vm - 0.15, vm + 0.15);
    return { y0, hm };
  };
  if (!condo && !noMuro) {
    // muro em pedaços: o que cairia dentro da casa do vizinho não é feito
    const okAt = u => { const p = P(T0, u, 0, OFF(u)); return !inLmLot(p[0], p[2], 0.3) && !inOtherHouse(p[0], p[2], h) && !nearWall(p[0], p[2], h, 0.3, T0.ax[0], T0.ax[2]); };
    // pedaços de 0,5 m; o que cruza o muro do vizinho corta dali para fora (o resto já é terreno dele); o que coincide com um muro existente não se repete
    const muroClip = (a, b, outA) => { const n = Math.max(1, Math.ceil((b - a) / 0.5)), ok = [];
      for (let i = 0; i < n; i++) { const u0 = a + (b - a) * i / n, u1 = a + (b - a) * (i + 1) / n, vo = OFF((u0 + u1) / 2), p = P(T0, u0 - (outA ? 0.15 : 0), 0, vo), q = P(T0, u1 + (outA ? 0 : 0.15), 0, vo);
        ok.push(crossWall(p[0], p[2], q[0], q[2], h) ? -1 : okAt((u0 + u1) / 2) ? 1 : 0); }
      if (outA) { const k = ok.lastIndexOf(-1); for (let i = 0; i <= k; i++) ok[i] = 0; } else { const k = ok.indexOf(-1); if (k >= 0) for (let i = k; i < n; i++) ok[i] = 0; }
      // o muro liga pontos encostados na calçada (segue a curva dela); trechos alinhados viram um pedaço só
      let last = null, run = null; const Qp = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, p = P(T0, u, 0, OFF(u)); const cs = curbSnap([p[0], p[2]], T0.az[0], T0.az[2]); Qp.push(cs || offWalk([p[0], p[2]], T0.az[0], T0.az[2])); }
      const flush = () => { if (!run) return; const [qa, qb] = run, sl = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); run = null; if (sl < 0.2 || walkAt((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2)) return;
        const an = Math.atan2(qb[1] - qa[1], qb[0] - qa[0]), Ts = frame(qa[0], 0, qa[1], an); last = muro(0, sl, 0, Ts, an); addWall({ h, a: qa, b: qb }); padWalk(qa, qb, -Math.sin(an), Math.cos(an)); };
      for (let i = 0; i < n; i++) { const qa = Qp[i], qb = Qp[i + 1]; if (ok[i] !== 1) { flush(); continue; }
        const dx = qb[0] - qa[0], dz = qb[1] - qa[1], dl = Math.hypot(dx, dz) || 1;
        if (run) { const ex = run[1][0] - run[0][0], ez = run[1][1] - run[0][1], el = Math.hypot(ex, ez) || 1; if (el < 3 && Math.abs((ex * dz - ez * dx) / (el * dl)) < 0.03) { run[1] = qb; continue; } flush(); }
        run = [qa, qb]; }
      flush();
      return last; };
    const L = gap0 > mu0 ? muroClip(mu0, gap0, true) : null, R = gap1 < mu1 ? muroClip(gap1, mu1, false) : null;
    // chão no vão do portão: em descida o portão desce até o ponto mais baixo (sem ficar flutuando) e o topo fica no nível do lado mais alto
    let gLo = 1e9, gHi = -1e9;
    for (const u of [gap0, (gap0 + gap1) / 2, gap1]) for (const v of [mv - 0.3, mv, mv + 0.35]) { const p = P(T0, u, 0, v), g = groundAt(p[0], p[2]), sf = surfAt(p[0], p[2]); gLo = Math.min(gLo, g, sf); if (v >= mv) gHi = Math.max(gHi, Math.max(g, sf)); }
    if (h.S !== undefined) gHi = Math.max(gHi, h.S);
    const ga = gHi, gb = gLo - 0.15, gh = ms === 4 ? mh : mh - 0.05;
    GATES2.push({ x: P(T0, dwU, 0, mv)[0], z: P(T0, dwU, 0, mv)[2], drop: gHi - gLo, f: face });
    for (const [u, s] of [[mu0, L], [gap0, L], [gap1, R], [mu1, R]]) if (s && ((u !== mu0 && u !== mu1) || ((q => !inOtherHouse(q[0], q[2], h) && !nearWall(q[0], q[2], h, 0.3))(P(T0, u, 0, OFF(u)))))) pillar(u, Math.min(s.y0, gb), Math.max(s.hm, (u === gap0 || u === gap1) ? ga : -1e9) + mh, (u === gap0 || u === gap1) ? mv : OFF(u));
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
    leaf(gap0 + 0.02, g1);
    if (small) { box(B, T0, g1, g1 + 0.12, gb, ga + gh + 0.05, mv - 0.14, mv + 0.14, capC, pilC); leaf(g1 + 0.12, gap1 - 0.02); }
    maskRect(T0, gap0, gap1, mv - 0.1, mv + 0.1);
    // relógio de luz, campainha e número no pilar do portão
    { const side = R ? 1 : -1, ub = side > 0 ? gap1 + 0.35 : gap0 - 0.85, Fm = Fg, mvF = (ms === 4 ? 0.12 : 0.12);
      slab(D, Fm, ub, ub + 0.5, ga + 1.0, ga + 1.55, mvF, mvF + 0.16, hex('#d9d8d0')); qv(D, Fm, ub + 0.1, ub + 0.4, ga + 1.2, ga + 1.42, mvF + 0.165, hex('#3b4a55'));
      slab(D, Fm, ub + 0.6, ub + 0.75, ga + 1.35, ga + 1.55, mvF, mvF + 0.04, hex('#2b2b2d'));
      if (ch(0.6)) slab(D, Fm, ub + 0.85, ub + 1.15, ga + 1.6, ga + 1.75, mvF, mvF + 0.02, ch(0.5) ? hex('#2d5c8a') : hex('#c9b26a')); }
    // lixeira de grade num poste, na calçada
    if (hf & 16) {
      const lu = (gap1 < W2 - 0.6 ? W2 - 0.8 : -W2 + 0.8), p = P(T0, lu, 0, mv + 0.6), gy = surfAt(p[0], p[2]), TL = frame(p[0], gy, p[2], A);
      box(B, TL, -0.03, 0.03, 0, 1.1, -0.03, 0.03, hex('#55595f'), hex('#55595f'));
      box(B, TL, -0.3, 0.3, 1.1, 1.42, -0.2, 0.2, hex('#4a4038'), hex('#4a4038'), F_GRADEQ, true);
      box(B, TL, -0.3, 0.3, 1.1, 1.13, -0.2, 0.2, hex('#4a4038'), hex('#4a4038'));
      maskCircle(p[0], p[2], 0.15); PROPS.push({ k: 'lixeira', x: p[0], z: p[2], a: A });
    }
  }
  }
  // muros do resto do terreno (laterais e fundo, ou a frente quando a casa é colada na calçada): pedaços de 0,6 m
  if (LOT && LOT.length >= 3) {
    const dcol = ch(0.5) ? CV2.reboco : jit(hex('#d8d4ca'), r, 0.03), dfl = dcol === CV2.reboco ? F_REBOCO : F_PLAIN, dcap = hex('#b9b5ab');
    const mine = [], nearMine = (x, z, ie) => mine.some(w => { if (w[4] === ie) return false; const dx = w[2] - w[0], dz = w[3] - w[1], L2 = dx * dx + dz * dz || 1; let t = ((x - w[0]) * dx + (z - w[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(w[0] + dx * t - x, w[1] + dz * t - z) < 0.35; });
    for (let i = 0; i < LOT.length; i++) { if (i === FE) continue;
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
        const rs = roadSurf(q[0], q[1]); if (k > 0 && rs && !rs.foot && rs.e < 0.14) { let lo = len * (k - 1) / n, hi = len * k / n; const pl = P(Te, lo, 0, 0), rl = roadSurf(pl[0], pl[2]);
          if (!rl || rl.foot || rl.e >= 0.14) { for (let it = 0; it < 10; it++) { const m = (lo + hi) / 2, pm = P(Te, m, 0, 0), rm = roadSurf(pm[0], pm[2]); if (rm && !rm.foot && rm.e < 0.14) hi = m; else lo = m; } const pe = P(Te, lo, 0, 0); Q.push([pe[0], pe[2]]); continue; } }
        if (k === 0 && rs && !rs.foot && rs.e < 0.14) { let lo = 0, hi = len / n; for (let it = 0; it < 10; it++) { const m = (lo + hi) / 2, pm = P(Te, m, 0, 0), rm = roadSurf(pm[0], pm[2]); if (rm && !rm.foot && rm.e < 0.14) lo = m; else hi = m; } const pe = P(Te, hi, 0, 0); Q.push([pe[0], pe[2]]); continue; }
        Q.push(offWalk(q, onx, onz)); }
      const seg = (qa, qb) => { const sl = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]); if (sl < 0.05 || walkAt((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2)) return; const an = Math.atan2(qb[1] - qa[1], qb[0] - qa[0]), Ts = frame(qa[0], 0, qa[1], an), ga = groundAt(qa[0], qa[1]), gb = groundAt(qb[0], qb[1]), top = Math.max(ga, gb) + 1.95;
        box(B, Ts, -0.1, sl + 0.1, Math.min(ga, gb) - 0.6, top, -0.1, 0.1, dcap, dcol, dfl); slab(B, Ts, -0.12, sl + 0.12, top, top + 0.05, -0.13, 0.13, dcap);
        maskRect(Ts, 0, sl, -0.15, 0.15); addWall({ h, a: qa, b: qb }); mine.push([qa[0], qa[1], qb[0], qb[1], i]); if (street) padWalk(qa, qb, -Math.sin(ang) * sgo, Math.cos(ang) * sgo); };
      let run = null;   // junta pedaços seguidos e alinhados num só
      const flush = () => { if (run) seg(run[0], run[1]); run = null; };
      for (let k = 0; k < n; k++) { const qa = Q[k], qb = Q[k + 1], m = [(qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2], rs = roadSurf(m[0], m[1]), lm = loc(m);
        const dx = qb[0] - qa[0], dz = qb[1] - qa[1], dl = Math.hypot(dx, dz) || 1;
        const ok = !inLmLot(m[0], m[1], 0.3) && !(Math.abs(lm[0]) < W2 + 0.15 && Math.abs(lm[1]) < D2 + 0.15) && !(rs && rs.e <= -0.05 && !rs.foot) && !inOtherHouse(m[0], m[1], h) && !nearWall(m[0], m[1], h, 0.3, dx / dl, dz / dl) && !nearMine(m[0], m[1], i) && !crossWall(qa[0], qa[1], qb[0], qb[1], h);
        if (!ok) { flush(); continue; }
        if (run) { const ex = run[1][0] - run[0][0], ez = run[1][1] - run[0][1], el = Math.hypot(ex, ez) || 1; if (el < 3 && Math.abs((ex * dz - ez * dx) / (el * dl)) < 0.02 && Math.hypot(qa[0] - run[1][0], qa[1] - run[1][1]) < 0.01) { run[1] = qb; continue; } flush(); }
        run = [qa, qb]; }
      flush(); }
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
      MUROS.push({ x: c[0], z: c[2], y: Math.max(ha, hb) + mh, face: Math.atan2(sw[2] - c[2], sw[0] - c[0]), sx: sw[0], sz: sw[2], ax: ax[0], az: ax[2] }); }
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

// ---------------- utility poles with wires (Rua Albert Sabin) ----------------
{
  const PL = W.poles || [], wire = hex('#1b1b1b');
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
    const U1 = 24.5, V0 = 4.85, V1 = 24.5, LU = (s, v) => sideU(v) + (U1 - sideU(v)) * s;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const s0 = i / 6, s1 = (i + 1) / 6, b0 = V0 + (V1 - V0) * j / 6, b1 = V0 + (V1 - V0) * (j + 1) / 6;
      const q = [[s0, b0], [s1, b0], [s1, b1], [s0, b1]].map(([s, v]) => { const p = WP(LU(s, v), v); return [p[0], groundAt(p[0], p[1]) + 0.05, p[1]]; });
      const patio = LU(s0, b0) >= 10 && b1 <= 9.5;
      B.quad(q[0], q[1], q[2], q[3], UP, patio ? hex('#cfc6b4') : (i + j) % 2 ? hex('#6aa64a') : hex('#72ae50'), F_TEX);
    }
    // ---- muro: painéis verde-claro entre pilares revestidos de pedra ----
    const panel = (u0, v0, u1, v1, h) => {
      const L = Math.hypot(u1 - u0, v1 - v0), m = Math.max(1, Math.round(L / 3.2));
      for (let k = 0; k < m; k++) {
        const ua = u0 + (u1 - u0) * k / m, va = v0 + (v1 - v0) * k / m, ub = u0 + (u1 - u0) * (k + 1) / m, vb = v0 + (v1 - v0) * (k + 1) / m;
        const a = WP(ua, va), b = WP(ub, vb), ya = groundAt(a[0], a[1]), yb = groundAt(b[0], b[1]), yl = Math.min(ya, yb) - 0.5, yt = Math.max(ya, yb) + h;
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
        box(B, T, u0 - 0.1, u1 + 0.1, -0.6, 0.13, MV - 0.55, MV + 0.4, hex('#b9b4a8'), hex('#a9a498'));   // degraus
        box(B, T, u0 + 0.05, u1 - 0.05, 0.13, 0.25, MV - 0.25, MV + 0.4, hex('#b9b4a8'), hex('#a9a498'));
        maskRect(T0, u0, u0 + 0.12, MV - 0.12, MV + 0.5); maskRect(T0, u1 - 0.12, u1, MV - 0.12, MV + 0.5); }
      // trecho mais alto à direita da porta (frontão), terminando em rampa até o pilar do portão
      const TB = seg(5.85, 8.25, 2.45); cap(TB, 4.75, 7.75, 2.5, 0.02);
      { const T = TB; for (let k = 0; k < 6; k++) { const a = 7.75 + k * 0.083, y = 2.5 - k * 0.06; box(B, T, a, a + 0.09, y - 0.1, y + 0.12, MV - 0.2, MV + 0.16, CAPC, BG2); }   // capa descendo em rampa
        box(B, T, 7.75, 8.25, 2.45, 2.5, MV - 0.12, MV + 0.12, BG, BG2);
        for (let k = 0; k < 7; k++) { const u0 = 6 + r() * 2, y0 = 0.4 + r() * 1.4; wallFeat(B, T, u0, u0 + 0.2 + r() * 0.5, y0, y0 + 0.1 + r() * 0.3, MV - 0.125, -1, r() < 0.5 ? STAIN : hex('#ddd3b8')); } }
      // pilares + viga sobre o portão de madeira de correr (tábuas na diagonal)
      const TP1 = pilar(8.3, 8.85, 2.35), TP2 = pilar(12.45, 13.4, 2.35);
      { const T = at(0, 0, gmin(8.3, 13.4, MV, MV)); box(B, T, 8.2, 13.5, 2.35, 2.62, MV - 0.28, MV + 0.16, CAPC, BG2); }
      { const u0 = 8.85, u1 = 12.45, T = at(0, 0, gmin(u0, u1, MV, MV)), h = 2.3;
        box(B, T, u0, u1, 0.03, h, MV - 0.04, MV + 0.06, WD, WD2); maskRect(T0, u0, u1, MV - 0.1, MV + 0.1);
        box(B, T, u0, u1, h - 0.28, h - 0.24, MV - 0.06, MV - 0.04, WD2, WD2);                    // tábua de cima
        for (let y = 0.05; y < h - 0.3; y += 0.09) for (let k = -12; k < 30; k++) { const a = u0 + k * 0.3 + y * 1.1; if (a < u0 || a + 0.05 > u1) continue; wallFeat(B, T, a, a + 0.05, y, y + 0.09, MV - 0.04, -1, (k % 3) ? WD2 : WD3); }
        const q = [[u0, MV + 0.1], [u1, MV + 0.1], [u1, 9], [u0, 9]].map(([u, v]) => { const p = WP(u, v); return [p[0], groundAt(p[0], p[1]) + 0.07, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#aaa79e'), F_TEX); }
      wallV(13.4, MV, 26, 2.0, hex('#c9c5bb')); wallU(2.6, 13.6, 26, 2.0, hex('#c9c5bb'));
      // casa térrea creme, telhado de quatro águas, aparecendo por cima do muro
      { const CW = hex('#eadcbc'); const M = body(3.2, 12.8, 9.5, 19, 3.1, CW); hipRoof(B, at(8.0, 14.25, M.g), 9.6, 9.5, M.top, 1.7, 0.7, TILE);
        win(M.T, 4.2, 5.6, 1.0, 2.2, 9.5, -1, true); wallFeat(B, M.T, 6.4, 7.4, 0, 2.2, 9.5, -1, hex('#7a4b2a')); }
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
    { const q = [[0.3, MV + 0.15], [aL - 0.1, MV + 0.15], [aL - 0.1, v1], [0.3, v1]].map(([a, v]) => { const p = WP(U(a), v); return [p[0], groundAt(p[0], p[1]) + 0.06, p[1]]; }); B.quad(q[0], q[1], q[2], q[3], UP, hex('#a9a69e'), F_TEX); }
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
    car(22, 9.2, 0.15, '#f1f1ee'); car(28, 18.2, 0, '#b8bcc2'); car(22, 13.8, 0, '#8a8f96'); car(34.5, 22.4, 0.05, '#c63a32');
    { const p = WP(20.5, 22.3), K = frame(p[0], fy(20.5, 22.3), p[1], Math.atan2(AX[2], AX[0]) + 0.05);   // caminhãozinho branco de carroceria
      box(B, K, 1.0, 2.6, 0.35, 2.2, -1.0, 1.0, hex('#f1f1ee'), hex('#e2e2df')); wallFeat(B, K, 1.05, 2.55, 1.35, 2.0, -1.01, -1, hex('#33465c')); wallFeat(B, K, 2.61, 2.62, 1.3, 2.0, -0.9, 1, hex('#33465c'));
      box(B, K, -3.2, 1.0, 0.75, 0.95, -1.05, 1.05, hex('#6d5a46'), hex('#5c4b3a')); for (const sv of [-1, 1]) box(B, K, -3.2, 1.0, 0.95, 1.35, sv * 1.0 - 0.04, sv * 1.0 + 0.04, hex('#8a7a66'), hex('#8a7a66'));
      for (const [wu, wv] of [[1.9, -1], [1.9, 1], [-2.2, -1], [-2.2, 1]]) box(B, K, wu - 0.4, wu + 0.4, 0, 0.75, wv - 0.15, wv + 0.15, hex('#16171a'), hex('#16171a'));
      maskRect(T0, 17.2, 23.2, 21.1, 23.5); }
    { const p = WP(15.2, 21.2), K = frame(p[0], fy(15.2, 21.2), p[1], Math.atan2(AX[2], AX[0]) + 1.2);   // moto
      for (const wu of [-0.65, 0.65]) beam(B, P(K, wu, 0.32, 0), P(K, wu, 0.33, 0.001), 0.62, hex('#16171a'));
      beam(B, P(K, -0.6, 0.5, 0), P(K, 0.6, 0.75, 0), 0.12, hex('#b02a2a')); box(B, K, -0.5, 0.2, 0.75, 0.85, -0.12, 0.12, hex('#16171a'), hex('#16171a')); beam(B, P(K, 0.55, 0.75, 0), P(K, 0.7, 1.05, 0), 0.05, hex('#9aa0a6')); }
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
        LATE_NOTES.push({ name: '', style: 'note', x: p[0], z: p[2], y: gy + 1.25, base: 0, look: 0, t: 0, r: 2.2, says: ['O Kiko roubou a lâmpada de novo.'] }); }
      // laje de cobertura + verga de pedra na frente (mais alta que o muro)
      box(B, T, uN, uS, HC, HC + 0.18, MV - 0.25, BV + 0.15, hex('#c4c1b8'), hex('#a9a69e'));
      box(B, T, uN, uS, HC + 0.18, TOP, MV - 0.24, MV + 0.24, ST[1], ST[0]); stones(T, uN, uS, HC, TOP, MV - 0.25);
      box(B, T, fN, fS, HC + 0.18, TOP - 0.1, MV + 0.24, BV + 0.15, hex('#bcb9b0'), hex('#bcb9b0'));
      // piso de concreto em trapézio
      { // piso de concreto do recuo coberto (sem grama): plano, acima do chão mais alto do trapézio, com borda descendo até o terreno
        const Q = [[fN, MV - 0.25], [fS, MV - 0.25], [gB + 0.4, BV + 0.1], [gA - 0.25, BV + 0.1]], PW = Q.map(([u, v]) => WP(u, v));
        let yF = -1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const a = i / 6, b = j / 6, u = (Q[0][0] + (Q[1][0] - Q[0][0]) * a) * (1 - b) + (Q[3][0] + (Q[2][0] - Q[3][0]) * a) * b, v = MV - 0.25 + (BV + 0.35 - MV) * b, p = WP(u, v); yF = Math.max(yF, groundAt(p[0], p[1]), surfAt(p[0], p[1])); }
        yF += 0.04; const q = PW.map(p => [p[0], yF, p[1]]); B.quad(q[0], q[1], q[2], q[3], UP, hex('#aaa79e'), F_TEX);
        for (let k = 0; k < 4; k++) { const a = PW[k], b = PW[(k + 1) % 4]; const A3 = [a[0], yF, a[1]], B3 = [b[0], yF, b[1]], C3 = [b[0], yF - 0.8, b[1]]; B.quad(A3, B3, C3, [a[0], yF - 0.8, a[1]], faceN(A3, B3, C3), hex('#9d9a91'), F_PLAIN); }
        NOGRASS.push({ t: 'r', T: at(0, 0, 0), u0: fN - 0.3, u1: fS + 0.3, v0: MV - 0.5, v1: BV + 0.6 }); }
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
// ---------------- trees ----------------
function tree(B, x, z, kind, s, castMask) {
  const r = rngFor(x, z, 7);
  const T = frame(x, groundAt(x, z) - 0.2, z, r() * Math.PI);
  const leaf = jit(pick(LEAF, r), r, 0.1), leaf2 = jit(leaf, r, 0.12), trunk = jit(C.trunk, r, 0.1);
  if (kind === 3) {
    const h = 6.5 * s, lean = (r() - 0.5) * 0.8;
    box(B, T, -0.2, 0.2, 0, h * 0.5, -0.2, 0.2, trunk, trunk);
    box(B, T, -0.18 + lean * 0.5, 0.18 + lean * 0.5, h * 0.5, h, -0.18, 0.18, trunk, trunk);
    const top = P(T, lean * 0.5, h, 0);
    const pc = jit(hex('#4f9a3a'), r, 0.1);
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * Math.PI * 2 + r(), L = 3.2 * s, cx = Math.cos(a), cz = Math.sin(a);
      const mid = [top[0] + cx * L * 0.55, top[1] + 0.5, top[2] + cz * L * 0.55], tip = [top[0] + cx * L, top[1] - 1.4 * s, top[2] + cz * L];
      const wx = -cz * 0.45, wz = cx * 0.45;
      B.quad([top[0] - wx * 0.4, top[1], top[2] - wz * 0.4], [mid[0] - wx, mid[1], mid[2] - wz], [mid[0] + wx, mid[1], mid[2] + wz], [top[0] + wx * 0.4, top[1], top[2] + wz * 0.4], UP, pc, F_TEX);
      B.quad([mid[0] - wx, mid[1], mid[2] - wz], [tip[0], tip[1], tip[2]], [tip[0], tip[1], tip[2]], [mid[0] + wx, mid[1], mid[2] + wz], faceN([mid[0] - wx, mid[1], mid[2] - wz], tip, [mid[0] + wx, mid[1], mid[2] + wz], true), pc, F_TEX);
    }
    box(B, T, -0.35 + lean * 0.5, 0.35 + lean * 0.5, h - 0.4, h + 0.2, -0.35, 0.35, hex('#6b5a2a'), hex('#6b5a2a'));
    if (castMask) maskCircle(x, z, 0.3);
    return;
  }
  if (kind === 1) {
    const h = 2.4 * s;
    box(B, T, -0.2 * s, 0.2 * s, 0, h, -0.2 * s, 0.2 * s, trunk, trunk);
    box(B, T, -1.3 * s, 1.3 * s, h * 0.8, h * 0.8 + 1.6 * s, -1.3 * s, 1.3 * s, leaf, leaf);
    box(B, T, -0.95 * s, 0.95 * s, h * 0.8 + 1.6 * s, h * 0.8 + 3.0 * s, -0.95 * s, 0.95 * s, leaf2, leaf2);
    box(B, T, -0.5 * s, 0.5 * s, h * 0.8 + 3.0 * s, h * 0.8 + 3.9 * s, -0.5 * s, 0.5 * s, leaf, leaf);
  } else if (kind === 2) {
    const h = 2.2 * s;
    box(B, T, -0.35 * s, 0.35 * s, 0, h + 0.5, -0.35 * s, 0.35 * s, trunk, trunk);
    box(B, T, -2.6 * s, 2.6 * s, h, h + 1.7 * s, -2.2 * s, 2.2 * s, leaf, leaf);
    const ou = (r() - 0.5) * 1.6 * s, ov = (r() - 0.5) * 1.6 * s;
    box(B, T, ou - 1.6 * s, ou + 1.6 * s, h + 1.7 * s, h + 2.6 * s, ov - 1.4 * s, ov + 1.4 * s, leaf2, leaf2);
  } else {
    const h = 2.0 * s;
    const c1 = kind === 4 ? jit(pick(IPE, r), r, 0.08) : leaf, c2 = kind === 4 ? jit(c1, r, 0.1) : leaf2;
    box(B, T, -0.25 * s, 0.25 * s, 0, h + 0.4, -0.25 * s, 0.25 * s, trunk, trunk);
    box(B, T, -1.7 * s, 1.7 * s, h, h + 2.2 * s, -1.7 * s, 1.7 * s, c1, c1);
    box(B, T, -1.1 * s, 1.1 * s, h + 2.2 * s, h + 3.1 * s, -1.1 * s, 1.1 * s, c2, c2);
    if (r() < 0.5) { const su = (r() < 0.5 ? -1 : 1) * 1.5 * s; box(B, T, su - 0.8 * s, su + 0.8 * s, h + 0.6 * s, h + 1.8 * s, -0.8 * s, 0.8 * s, c2, c2); }
  }
  if (castMask) maskCircle(x, z, 0.35 * s);
}
await LOADY(75, 'Plantando as árvores');   // tela de carregamento: atualiza e deixa a tela respirar
for (const t of W.trees) tree(chunkB(t[0], t[1]), t[0], t[1], t[2], t[3], true);
// praça do alto do bairro (ilha da rotatória): no lugar da árvore, um banco de madeira de dois lados com encosto no meio
let BENCH = null;
for (const a of W.areas) if (a.t === 'island') {
  const [cx, cz] = centroid(a.pts), ba = 0.35, gy = groundAt(cx, cz), T = frame(cx, gy, cz, ba), B = chunkB(cx, cz);
  const WD = hex('#9a6a3e'), WD2 = hex('#86592f'), WD3 = hex('#7a4f2a'), IR = hex('#3a3a3c'), L = 1.15, SY = 0.46;
  for (const u of [-L + 0.15, 0, L - 0.15]) {   // pés de ferro (em A, um de cada lado) + travessa
    box(B, T, u - 0.05, u + 0.05, -0.2, SY - 0.06, -0.5, -0.42, IR, IR); box(B, T, u - 0.05, u + 0.05, -0.2, SY - 0.06, 0.42, 0.5, IR, IR);
    box(B, T, u - 0.05, u + 0.05, SY - 0.1, SY - 0.05, -0.55, 0.55, IR, IR);
    box(B, T, u - 0.04, u + 0.04, SY - 0.05, 0.98, -0.04, 0.04, IR, IR);   // poste do encosto
  }
  for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { const v0 = 0.1 + k * 0.155, c = k % 2 ? WD2 : WD;   // assento: 3 ripas de cada lado
    box(B, T, -L, L, SY - 0.05, SY, Math.min(sg * v0, sg * (v0 + 0.13)), Math.max(sg * v0, sg * (v0 + 0.13)), c, WD3); }
  for (const [y0, c] of [[0.56, WD], [0.72, WD2], [0.88, WD]]) box(B, T, -L, L, y0, y0 + 0.11, -0.045, 0.045, c, WD3);   // encosto no meio, serve dos dois lados
  maskRect(T, -L, L, -0.55, 0.55);
  const spot = (u, v) => P(T, u, 0, v);
  BENCH = { T, a: ba, seatY: gy + SY, spots: [], tape: null };
  for (const u of [-0.55, 0.55]) for (const sg of [-1, 1]) { const p = spot(u, sg * 0.2), st = spot(u, sg * 1.05); BENCH.spots.push({ x: p[0], z: p[2], a: ba + sg * Math.PI / 2, sx: st[0], sz: st[2] }); }
  const tp = spot(L + 1.4, 0); BENCH.tape = [tp[0], tp[2], ba];   // fita ao lado do banco
  // ---- pracinha (como nas fotos da rua): meio-fio de blocos brancos, caminhos de brita com bordas brancas até o banco no meio,
  // caixa de areia com balanço, caixa de areia redonda (anel duplo) com gangorra e escorregador, floreira comprida, base de concreto,
  // pilar branco e azul do relógio de luz com o poste azul alto, palmeirinhas e árvores novas com gaiola de proteção
  {
    const WHT = hex('#eef0ec'), WHT2 = hex('#d9dcd6'), GRV = hex('#8f8b84'), GRV2 = hex('#9c978f'), SAND = hex('#e2d3ae'), SAND2 = hex('#d6c59d'), DIRT = hex('#8e6c4c'), BLU = hex('#2f5fa8');
    const gw = (u, v) => { const p = P(T, u, 0, v); return [p[0], groundAt(p[0], p[2]), p[2]]; };
    const inIsl = (u, v) => { const p = P(T, u, 0, v); return inPoly(p[0], p[2], a.pts) && polyEdgeDist(p[0], p[2], a.pts) > 0.6; };
    const flat = (u0, v0, u1, v1, u2, v2, u3, v3, dy, c) => { const q = (u, v) => { const g = gw(u, v); return [g[0], g[1] + dy, g[2]]; }; B.quad(q(u0, v0), q(u1, v1), q(u2, v2), q(u3, v3), UP, c, F_TEX); };
    // meio-fio de blocos brancos em volta da ilha
    for (let i = 0; i < a.pts.length; i++) { const p0 = a.pts[i], p1 = a.pts[(i + 1) % a.pts.length], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.round(L / 0.9)), ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = p0[0] + (p1[0] - p0[0]) * t, z = p0[1] + (p1[1] - p0[1]) * t, Tb = frame(x, groundAt(x, z), z, ang), l = L / n / 2 - 0.03;
        box(B, Tb, -l, l, -0.1, 0.22, -0.13, 0.13, k % 3 ? WHT : WHT2, WHT2); } }
    // caminhos de brita (sinuosos) com bordinha branca dos dois lados
    const path = (pts, w, fromPlaza) => {
      for (let i = 0; i < pts.length - 1; i++) { { const A = P(T, pts[i][0], 0, pts[i][1]), Bq = P(T, pts[i + 1][0], 0, pts[i + 1][1]); NOGRASS.push({ t: 's', a: [A[0], A[2]], b: [Bq[0], Bq[2]], r: w / 2 + 0.25 }); }
        const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1, nu = -dv / l * w / 2, nv = du / l * w / 2;
        flat(u0 - nu, v0 - nv, u1 - nu, v1 - nv, u1 + nu, v1 + nv, u0 + nu, v0 + nv, 0.05, i % 2 ? GRV : GRV2);
        if (fromPlaza && i === 0) continue;   // o primeiro pedaço entra no largo: sem bordinha (fica a abertura no anel)
        for (const s of [-1, 1]) { const p = gw((u0 + u1) / 2 + s * nu * 1.08, (v0 + v1) / 2 + s * nv * 1.08), Tb = frame(p[0], p[1], p[2], Math.atan2(P(T, u1, 0, v1)[2] - P(T, u0, 0, v0)[2], P(T, u1, 0, v1)[0] - P(T, u0, 0, v0)[0]));
          box(B, Tb, -l / 2 - 0.04, l / 2 + 0.04, -0.05, 0.14, -0.08, 0.08, WHT, WHT2); } } };
    // largo de brita do banco (raio RP) com anel de pedrinhas brancas, aberto onde cada caminho chega; os caminhos saem retos do largo e depois serpenteiam
    { const c0 = P(T, 0, 0, 0); NOGRASS.push({ t: 'c', x: c0[0], z: c0[2], r: 3.2 }); }
    const RP = 2.8, PW = 1.5, PATHS = [[-Math.PI / 2, 1.4, 1], [0.15, 1.1, -1], [Math.PI - 0.2, 1.2, 1], [1.5, 0.7, -1]];
    const wiggle = (ang, amp, sg) => { const out = []; for (let s = RP - 0.35; s < 30; s += 0.9) { const t = Math.max(0, s - RP), off = sg * amp * Math.sin(t * 0.3) * sstep(0, 3, t), u = Math.cos(ang) * s - Math.sin(ang) * off, v = Math.sin(ang) * s + Math.cos(ang) * off;
      out.push([u, v]); if (!inIsl(u, v)) break; } return out; };
    for (let k = 0; k < 20; k++) { const a0 = k / 20 * Math.PI * 2, a1 = (k + 1) / 20 * Math.PI * 2; flat(0, 0, Math.cos(a0) * RP, Math.sin(a0) * RP, Math.cos(a1) * RP, Math.sin(a1) * RP, Math.cos(a1) * 0.01, Math.sin(a1) * 0.01, 0.05, k % 2 ? GRV : GRV2); }
    { const gap = (PW / 2 + 0.22) / RP, n = 40;   // anel de pedra branca em volta do largo, com as aberturas dos caminhos
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
        if (PATHS.some(([ang]) => { let d = Math.abs(am - ang) % (Math.PI * 2); d = Math.min(d, Math.PI * 2 - d); return d < gap; })) continue;
        const r = RP + 0.08, p = gw(Math.cos(am) * r, Math.sin(am) * r), q0 = P(T, Math.cos(a0) * r, 0, Math.sin(a0) * r), q1 = P(T, Math.cos(a1) * r, 0, Math.sin(a1) * r), Tb = frame(p[0], p[1], p[2], Math.atan2(q1[2] - q0[2], q1[0] - q0[0])), l = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) / 2 + 0.02;
        box(B, Tb, -l, l, -0.05, 0.14, -0.08, 0.08, WHT, WHT2); } }
    for (const [ang, amp, sg] of PATHS) path(wiggle(ang, amp, sg), PW, true);
    // caixa de areia retangular (muretinha branca) com o balanço colorido
    const sandRect = (cu, cv, w, d, ang) => { const Ts = { o: P(T, cu, 0, cv), ax: [T.ax[0] * Math.cos(ang) + T.az[0] * Math.sin(ang), 0, T.ax[2] * Math.cos(ang) + T.az[2] * Math.sin(ang)], ay: [0, 1, 0], az: [T.az[0] * Math.cos(ang) - T.ax[0] * Math.sin(ang), 0, T.az[2] * Math.cos(ang) - T.ax[2] * Math.sin(ang)] };
      Ts.o[1] = groundAt(Ts.o[0], Ts.o[2]); box(B, Ts, -w / 2, w / 2, -0.2, 0.12, -d / 2, d / 2, SAND, SAND2); NOGRASS.push({ t: 'r', T: Ts, u0: -w / 2 - 0.3, u1: w / 2 + 0.3, v0: -d / 2 - 0.3, v1: d / 2 + 0.3 });
      for (const [a0, a1, b0, b1] of [[-w / 2 - 0.15, w / 2 + 0.15, -d / 2 - 0.15, -d / 2], [-w / 2 - 0.15, w / 2 + 0.15, d / 2, d / 2 + 0.15], [-w / 2 - 0.15, -w / 2, -d / 2, d / 2], [w / 2, w / 2 + 0.15, -d / 2, d / 2]]) box(B, Ts, a0, a1, -0.2, 0.38, b0, b1, WHT, WHT2);
      return Ts; };
    { const Ts = sandRect(-7.5, 7, 6.5, 4.2, 0.25), legs = [hex('#e3b62a'), hex('#d2402f'), hex('#2f8a3e'), hex('#2f5fa8')];
      pgSwing(B, Ts, 2.4, 2.3, [-1.0, 1.0], legs[0], BLU, hex('#1e1f22')); }
    // caixa de areia redonda (anel duplo, terra entre os anéis) com gangorra e escorregador
    { const cu = 7.5, cv = 6.5, R1 = 2.9, R2 = 3.5, n = 22, C0 = gw(cu, cv), _ng = NOGRASS.push({ t: 'c', x: gw(cu, cv)[0], z: gw(cu, cv)[2], r: R2 + 0.35 }), Tc = { o: [C0[0], C0[1], C0[2]], ax: T.ax, ay: [0, 1, 0], az: T.az };
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, P_ = (r, a, y) => { const q = P(Tc, Math.cos(a) * r, 0, Math.sin(a) * r); return [q[0], groundAt(q[0], q[2]) + y, q[2]]; };   // acompanha o chão (a ilha fica numa encosta)
        B.quad(P_(R1 - 0.15, a0, 0.06), P_(R1 - 0.15, a1, 0.06), P_(0.01, a1, 0.06), P_(0.01, a0, 0.06), UP, k % 2 ? SAND : SAND2, F_TEX);
        B.quad(P_(R1, a0, 0.05), P_(R1, a1, 0.05), P_(R2, a1, 0.05), P_(R2, a0, 0.05), UP, DIRT, F_TEX);
        for (const [r, h] of [[R1, 0.38], [R2 + 0.1, 0.24]]) { const m = (a0 + a1) / 2, Tb = { o: P_(r, m, 0.02), ax: [-Math.sin(m) * T.ax[0] + Math.cos(m) * T.az[0], 0, -Math.sin(m) * T.ax[2] + Math.cos(m) * T.az[2]], ay: [0, 1, 0], az: [Math.cos(m) * T.ax[0] + Math.sin(m) * T.az[0], 0, Math.cos(m) * T.ax[2] + Math.sin(m) * T.az[2]] }, l = r * Math.PI / n + 0.02;
          box(B, Tb, -l, l, -0.35, h, -0.08, 0.08, WHT, WHT2); } }
      // gangorra: base azul e prancha vermelha inclinada com pegadores
      { const gS = gw(cu - 1.2, cv); Tc.o[1] = gS[1]; }
      pgSeesaw(B, yawChild(Tc, -1.2, 0, 0, 0), 2.7, 0.19, [BLU, hex('#c8452f'), hex('#a8382a'), hex('#e3b62a')]);
      // escorregador: escada e plataforma azuis, rampa amarela (a escada fica do lado de fora da caixa de areia)
      { const Fs = yawChild(Tc, 1.6, 0, 0.95, Math.PI); Fs.o[1] = groundAt(Fs.o[0], Fs.o[2]); pgSlide(B, Fs, 1.45, 1.45, [BLU, hex('#9aa0a6'), hex('#f0c52e'), hex('#e3b62a')]); } }
    // floreira comprida de concreto branco (com terra) e base quadrada de concreto
    { const g = gw(-3.5, -9.5), Tf = frame(g[0], g[1], g[2], 0.35 + 0.15); NOGRASS.push({ t: 'r', T: Tf, u0: -2.6, u1: 2.6, v0: -0.6, v1: 0.6 }); box(B, Tf, -2.4, 2.4, -0.1, 0.42, -0.4, 0.4, WHT, WHT2); box(B, Tf, -2.25, 2.25, 0.3, 0.44, -0.26, 0.26, DIRT, DIRT); maskRect(Tf, -2.4, 2.4, -0.4, 0.4); }
    { const g = gw(7.5, -7.5), Tq = frame(g[0], g[1], g[2], 0.35 - 0.2); NOGRASS.push({ t: 'r', T: Tq, u0: -1.4, u1: 1.4, v0: -1.2, v1: 1.2 }); box(B, Tq, -1.2, 1.2, -0.1, 0.16, -1.0, 1.0, WHT, WHT2); box(B, Tq, -0.45, 0.25, 0.16, 0.42, -0.3, 0.3, WHT2, WHT2); box(B, Tq, 0.35, 0.7, 0.16, 0.3, -0.2, 0.2, hex('#4a4d52'), hex('#4a4d52')); }
    // pilar do relógio de luz (branco com a base azul) e o poste azul alto ao lado
    { const g = gw(11, 1.5), Tp = frame(g[0], g[1], g[2], 0.35); box(B, Tp, -0.3, 0.3, -0.1, 0.45, -0.3, 0.3, BLU, BLU); box(B, Tp, -0.28, 0.28, 0.45, 2.1, -0.28, 0.28, WHT, WHT2);
      box(B, Tp, 0.29, 0.31, 1.2, 1.6, -0.15, 0.15, hex('#9aa0a6'), hex('#9aa0a6')); box(B, Tp, 0.29, 0.31, 0.8, 1.0, -0.12, 0.12, hex('#6b6f74'), hex('#6b6f74'));
      box(B, Tp, -0.07, 0.07, 2.1, 7.2, -0.07, 0.07, BLU, BLU); maskRect(Tp, -0.32, 0.32, -0.32, 0.32); }
    // palmeirinhas baixas (folhas em leque) e árvores novas com gaiola de proteção
    const palm = (u, v) => { const g = gw(u, v), C = hex('#5f8f3a'), C2 = hex('#79a54a'), rr = rngFor(u * 7, v * 7, 3); for (let k = 0; k < 9; k++) { const an = k / 9 * Math.PI * 2 + rr(), L = 0.7 + rr() * 0.4; beam(B, [g[0], g[1] + 0.05, g[2]], [g[0] + Math.cos(an) * L, g[1] + 0.55 + rr() * 0.4, g[2] + Math.sin(an) * L], 0.05, k % 2 ? C : C2); } };
    for (const [u, v] of [[-12, -3], [-2, 13], [4, 12], [13, -6], [-9, -13], [0, -15.5], [14, 7], [-15, 4], [5, -12]]) if (inIsl(u, v)) palm(u, v);
    const young = (u, v) => { const g = gw(u, v), Ty = frame(g[0], g[1], g[2], 0), BR = hex('#6b5440'), LF = hex('#8ab35a'), LF2 = hex('#a3c46d');
      box(B, Ty, -0.05, 0.05, 0, 2.6, -0.05, 0.05, BR, BR); for (const [x, y, z, s] of [[0.3, 2.5, 0.1, 0.45], [-0.3, 2.8, -0.2, 0.4], [0.1, 3.1, 0.3, 0.35], [-0.1, 2.3, -0.4, 0.3]]) box(B, Ty, x - s, x + s, y - s * 0.6, y + s * 0.6, z - s, z + s, LF, LF2);
      for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]) box(B, Ty, x - 0.015, x + 0.015, 0, 1.1, z - 0.015, z + 0.015, hex('#8a8d90'), hex('#8a8d90'));
      for (const y of [0.35, 0.75, 1.1]) for (const [x0, z0, x1, z1] of [[-0.22, -0.22, 0.22, -0.22], [0.22, -0.22, 0.22, 0.22], [0.22, 0.22, -0.22, 0.22], [-0.22, 0.22, -0.22, -0.22]]) beam(B, P(Ty, x0, y, z0), P(Ty, x1, y, z1), 0.01, hex('#8a8d90'));
      maskRect(Ty, -0.25, 0.25, -0.25, 0.25); };
    for (const [u, v] of [[3.2, 3.6], [-11, 1.5], [12.5, -2.5]]) if (inIsl(u, v)) young(u, v);
  }
}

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
    const nu = Math.max(1, Math.ceil((u1 - u0) / 3)), nb = Math.max(1, Math.ceil((b1 - b0) / 3));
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
    for (let t = 0; t < L; t += 0.26) {
      if ((gaps || []).some(([g0, g1]) => t > g0 && t < g1)) continue;
      const u = u0 + du * t, b = b0 + db * t, y = G(u, b), Bk = CB(u, b), post = Math.abs(t % 2.6) < 0.26;
      if (post) box(Bk, T, u - 0.06, u + 0.06, y, y + h + 0.1, b - 0.06, b + 0.06, DARKG, DARKG);
      else box(Bk, T, u - 0.02, u + 0.02, y + 0.35, y + h, b - 0.02, b + 0.02, DARKG, DARKG);
    }
    for (let t = 0; t < L; t += 4) { const t1 = Math.min(L, t + 4); if ((gaps || []).some(([g0, g1]) => t1 > g0 && t < g1)) continue;
      const ua = u0 + du * t, ba = b0 + db * t, ub = u0 + du * t1, bb = b0 + db * t1, ya = G(ua, ba), yb = G(ub, bb), Bk = CB(ua, ba), pa = W2(ua, ba), pb = W2(ub, bb);
      beam(Bk, [pa[0], ya + 0.15, pa[1]], [pb[0], yb + 0.15, pb[1]], 0.15, CONC);                                 // mureta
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
  ground(58, 82, 5, 30, 0.14, PAVER, F_PAVE); ground(73.4, 82.2, 0, 5, 0.14, PAVER, F_PAVE);   // praça de bloquetes e a entrada dos carros                    // praça de bloquetes do portão até a rotatória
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
  ground(62, 73.4, 0, 4.6, 0.13, hex('#c9c6bf'));                                                 // calçada até as catracas
  { const y = G(64.6, 2.5); box(CB(64.6, 2.5), TT(0, 0), 64.4, 64.8, y + 0.135, y + 0.145, 0, 8.6, hex('#7f8fa3'), hex('#7f8fa3')); }   // piso tátil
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
  grade(5.4, 0, 62, 0, 2.0); grade(82.2, 0, 186, 0, 2.0);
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
    muroH([[5.4, 19.8], [5.4, 49.5], [25.5, 49.5], [25.5, 114], [aedbWallU(114), 114], ...east, [aedbWallU(30), 30], [186, 30], [186, 0]]); }
  // portões de correr (mesmo estilo da grade): abrem para a esquerda de quem chega de fora
  AEDB_GATES.push({ a: W2(5.4, 19.6), b: W2(5.4, 13.6), y: G(5.4, 16.6), open: 0, segs: [] });                      // ligação com o bairro (R. Cel. José Fernando Bruno)
  AEDB_GATES.push({ a: W2(73.6, 0), b: W2(82.0, 0), y: G(77.8, 0), open: 0, segs: [] });                            // portão de carros, ao lado das catracas
  // pontos de ônibus com cobertura laranja na calçada da estrada (Street View 09/2011)
  for (const u of [18, 44]) { const Bk = CB(u, -2), T = TT(0, 0), y = G(u, -2.2), OR = hex('#d9682a'); { const p = W2(u, -3.4); BUS_STOPS.push({ x: p[0], z: p[1], kind: 'bairro' }); }
    for (const du of [-1.6, 1.6]) box(Bk, T, u + du - 0.06, u + du + 0.06, y, y + 2.4, -2.6, -2.48, OR, OR);
    box(Bk, T, u - 2.1, u + 2.1, y + 2.4, y + 2.55, -3.3, -1.7, OR, OR); box(Bk, T, u - 1.4, u + 1.4, y + 0.45, y + 0.52, -2.9, -2.5, hex('#8a5a32'), hex('#8a5a32')); }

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
    // tabelas de basquete em cima dos gols, nas duas pontas
    for (const [ue, sg] of [[u0, 1], [u1, -1]]) {
      const pu = ue + sg * 0.7, bu = ue + sg * 1.6, hu = ue + sg * 2.05, GR = hex('#6b7280'), OR = hex('#e0682b');
      box(Bk, T, pu - 0.1, pu + 0.1, y, y + 3.6, bm - 0.1, bm + 0.1, GR, GR);                                    // poste
      box(Bk, T, Math.min(pu, bu), Math.max(pu, bu), y + 3.3, y + 3.42, bm - 0.06, bm + 0.06, GR, GR);            // braço
      box(Bk, T, bu - 0.04, bu + 0.04, y + 2.9, y + 3.95, bm - 0.9, bm + 0.9, WHITE, WHITE);                      // tabela
      box(Bk, T, bu + sg * 0.045 - 0.01, bu + sg * 0.045 + 0.01, y + 3.05, y + 3.5, bm - 0.3, bm + 0.3, OR, OR);  // quadradinho
      for (let k = 0; k < 12; k++) { const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2, r = 0.23, A = W2(hu + Math.cos(a0) * r, bm + Math.sin(a0) * r), Z = W2(hu + Math.cos(a1) * r, bm + Math.sin(a1) * r);
        beam(Bk, [A[0], y + 3.05, A[1]], [Z[0], y + 3.05, Z[1]], 0.02, OR);                                       // aro
        const A2 = W2(hu + Math.cos(a0) * r * 0.6, bm + Math.sin(a0) * r * 0.6); if (k % 2 === 0) beam(Bk, [A[0], y + 3.05, A[1]], [A2[0], y + 2.65, A2[1]], 0.008, hex('#f2f2f2')); }   // redinha
      { const A = W2(bu, bm), Z = W2(hu - sg * 0.23, bm); beam(Bk, [A[0], y + 3.05, A[1]], [Z[0], y + 3.05, Z[1]], 0.02, OR); }
      maskRect(T, pu - 0.12, pu + 0.12, bm - 0.12, bm + 0.12); }
  }
  { const yC = G(168.5, 15), yF = G(116, 17);   // geometria do basquete e dos gols para a física das bolas
    window.AEDB_SPORT = { yAt: (u, b) => G(u, b),
      hoops: [{ u: 156 + 2.05, b: 15, y: yC + 3.05, bu: 156 + 1.6 }, { u: 181 - 2.05, b: 15, y: yC + 3.05, bu: 181 - 1.6 }],
      goals: [{ ue: 158, sg: 1, back: 157.05, bm: 15, half: 1.5, h: 2.0, y: yC + 0.15 }, { ue: 179, sg: -1, back: 179.95, bm: 15, half: 1.5, h: 2.0, y: yC + 0.15 },
              { ue: 92.9, sg: 1, back: 91.25, bm: 17, half: 2.56, h: 2.08, y: yF + 0.075 }, { ue: 139.1, sg: -1, back: 140.75, bm: 17, half: 2.56, h: 2.08, y: yF + 0.075 }] };
    BOLA_SITES.push(bolaSite(AEDB_O[0], AEDB_O[1], AEDB_ANG, { hoops: AEDB_SPORT.hoops, goals: AEDB_SPORT.goals, balls: [['bb', 163, 10], ['fs', 168.5, 15], ['fs', 116, 17]], box: [4, 192, -1, 116], near: [-20, 210, -20, 130] }));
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
// ---------------- Serrinha: sítio com piscina natural, casa, churrasqueira e paredão de rocha (só se chega de ônibus) ----------------
// referencial: u = largura (-17..17), v = comprimento (-36 = entrada ... +36 = paredão de rocha). A casa fica em v 0..4,8 (+ cômodo de trás até 8,2) com a frente para o gramado (v < 0).
// O terreno tem um desnível: da parede da piscina (v -24) para a frente ele desce ~1 m (a água escoa para baixo).
let SITIO_DATA = null, FIRE = null;   // FIRE: posição da fogueira (mundo)
const SITIO_COL = [], SITIO_CIRC = [];   // colisão precisa da Serrinha (retângulos em coordenadas locais): o mapa de colisão geral tem células de 0,5 m e as paredes da casa têm 18 cm
const MASK_RECT_G = maskRect;   // (dentro do bloco da Serrinha, maskRect vira a colisão precisa)
await LOADY(77, 'Subindo os muros e portões');   // tela de carregamento: atualiza e deixa a tela respirar
if (SITIO) {
  const maskRect = (TT, u0, u1, v0, v1) => { const ps = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => P(TT, a, 0, b)), xs = ps.map(p => p[0] - SITIO_C[0]), zs = ps.map(p => p[2] - SITIO_C[1]);   // tudo vira retângulo (alinhado) na colisão própria
    SITIO_COL.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); };
  const maskCircle = (x, z, rr) => SITIO_CIRC.push([x - SITIO_C[0], z - SITIO_C[1], rr]);
  const [cx, cz] = SITIO_C, H = groundAt(cx, cz), T = frame(cx, H, cz, 0), Bt = (u, v) => chunkB(cx + u, cz + v);
  const gy = (u, v) => groundAt(cx + u, cz + v) - H;   // chão local (acompanha o desnível)
  const bx = (u0, u1, y0, y1, v0, v1, top, side, fl) => box(Bt((u0 + u1) / 2, (v0 + v1) / 2), T, u0, u1, y0, y1, v0, v1, top, side, fl);
  const bxg = (u0, u1, y0, y1, v0, v1, top, side, fl) => { const g = gy((u0 + u1) / 2, (v0 + v1) / 2); bx(u0, u1, g + y0, g + y1, v0, v1, top, side, fl); };   // apoiado no chão do lugar
  const wall = (u0, u1, v0, v1, h, top, side) => { bxg(u0, u1, -0.2, h, v0, v1, top, side); maskRect(T, u0, u1, v0, v1); };
  const quad = (a, b, c, d, n, col, fl) => Bt((a[0] + c[0]) / 2, (a[2] + c[2]) / 2).quad(P(T, ...a), P(T, ...b), P(T, ...c), P(T, ...d), n, col, fl || F_PLAIN);
  const flat = (u0, u1, v0, v1, y, col, fl) => quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], UP, col, fl);
  const flatG = (u0, u1, v0, v1, dy, col, fl) => quad([u0, gy(u0, v0) + dy, v0], [u1, gy(u1, v0) + dy, v0], [u1, gy(u1, v1) + dy, v1], [u0, gy(u0, v1) + dy, v1], UP, col, fl);   // segue o terreno
  const shd = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))), r = rngFor(cx, cz, 91), jit2 = (c, a) => c.map(x => Math.max(0, Math.min(255, Math.round(x * (1 + (r() - 0.5) * a)))));
  const GRASS = hex('#5f8b3c'), GRASS2 = hex('#557f36'), HEDGE = hex('#3f6f33'), HEDGE2 = hex('#355f2b'), PINK = hex('#c98bb9'), PINK2 = hex('#b06fa3');
  const WAT = hex('#4d7a63'), WAT2 = hex('#3f6a56'), CON = hex('#a9a69d'), CON2 = hex('#8f8c84'), STONE = hex('#7c776c');
  // ---- piscina de formato arredondado (orgânico), cortada reta na parede de concreto do fim (v = -24)
  const PC = [-12.4, -15], PA = 3.3, PB = 9.6, pool = [];
  for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 1 + 0.06 * Math.sin(3 * t + 1) + 0.04 * Math.sin(5 * t), rr = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
    pool.push([PC[0] + PA * e * rr(c, 0.75), Math.max(-24, PC[1] + PB * e * rr(sn, 0.75))]); }
  const inPool = (u, v) => { let ins = false; for (let i = 0, j = pool.length - 1; i < pool.length; j = i++) { const a = pool[i], b = pool[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };
  // ---- riacho sinuoso: desce do fundo (perto da rocha), passa do lado da casa e entra na piscina; depois do ladrão continua, mais baixo, até o muro
  const creekIn = [], creekOut = [];
  for (let v = 32; v >= -5.4; v -= 0.8) creekIn.push([-12.6 + 1.4 * Math.sin(v * 0.33) + 0.55 * Math.sin(v * 0.95 + 1), v]);
  creekIn.push([PC[0] + 0.3, PC[1] + PB * 0.97]);
  for (let v = -24.6; v >= -37.4; v -= 0.6) creekOut.push([-12.4 + 0.9 * Math.sin((v + 24.6) * 0.55) + 0.4 * Math.sin(v * 1.3), v]);
  const nearCreek = (u, v, L, w) => { for (const p of L) if (Math.abs(p[1] - v) < 0.6 && Math.abs(p[0] - u) < w) return true; return false; };
  // gramado (segue o desnível; não cobre a piscina nem o riacho)
  for (let u = -SITIO_W; u < SITIO_W; u += 1) for (let v = -SITIO_L; v < 33; v += 1) { const cu = u + 0.5, cv = v + 0.5;
    if (inPool(cu, cv) || (cv > -24.6 && cv < -23.6 && Math.abs(cu - PC[0]) < 4) || nearCreek(cu, cv, creekIn, 0.9) || nearCreek(cu, cv, creekOut, 0.9)) continue;
    flatG(u, u + 1, v, v + 1, 0.03, (Math.floor(u / 2) + Math.floor(v / 2)) % 2 ? GRASS : GRASS2, F_TEX); }
  // muro vivo (arbustos) em volta, com flores rosadas; entrada na frente
  const hedge = (u0, u1, v0, v1) => { const n = Math.max(1, Math.round(Math.max(u1 - u0, v1 - v0) / 1.6));
    for (let i = 0; i < n; i++) { const a0 = u0 + (u1 - u0) * i / n, a1 = u0 + (u1 - u0) * (i + 1) / n, b0 = v0 + (v1 - v0) * i / n, b1 = v0 + (v1 - v0) * (i + 1) / n, along = u1 - u0 > v1 - v0;
      const h = 2.1 + r() * 0.5, c = jit2(r() < 0.5 ? HEDGE : HEDGE2, 0.15), q0 = along ? a0 : u0, q1 = along ? a1 : u1, w0 = along ? v0 : b0, w1 = along ? v1 : b1, g = gy((q0 + q1) / 2, (w0 + w1) / 2);
      bx(q0, q1, g - 0.3, g + h, w0, w1, c, shd(c, 0.85), F_TEX);
      if (r() < 0.45) { const fu = along ? a0 + r() * (a1 - a0 - 0.6) : u0 - 0.05, fv = along ? v0 - 0.05 : b0 + r() * (b1 - b0 - 0.6); bx(fu, fu + (along ? 0.7 : u1 - u0 + 0.1), g + h - 0.5 - r() * 0.6, g + h + 0.05, fv, fv + (along ? v1 - v0 + 0.1 : 0.7), PINK, PINK2); } }
    maskRect(T, u0, u1, v0, v1); };
  hedge(-SITIO_W - 1.2, -SITIO_W, -SITIO_L, 33); hedge(SITIO_W, SITIO_W + 1.2, -SITIO_L, 33);
  hedge(-SITIO_W, 6, -SITIO_L - 1.2, -SITIO_L); hedge(10, SITIO_W, -SITIO_L - 1.2, -SITIO_L);
  // entrada: telhadinho de telha sobre um portão de madeira (aberto)
  { const TL = hex('#a4523a'), TL2 = hex('#8a4330'), WD = hex('#7a5232'), WD2 = hex('#664328'), g = gy(8, -36);
    for (const [u, v] of [[5.6, -37.2], [10.4, -37.2], [5.6, -34.6], [10.4, -34.6]]) wall(u - 0.09, u + 0.09, v - 0.09, v + 0.09, 2.5, WD, WD2);
    for (let k = 0; k < 6; k++) { const y = g + 2.5 + k * 0.1, a = 0.9 - k * 0.15; bx(5.2 + a * 0.4, 10.8 - a * 0.4, y, y + 0.1, -37.6 + a, -34.2 - a, k % 2 ? TL : TL2, TL2); }
    for (let k = 0; k < 7; k++) bx(10.32, 10.42, g + 0.1, g + 1.3, -37.0 + k * 0.32, -36.84 + k * 0.32, WD, WD2);   // portão aberto encostado
    bx(10.35, 10.45, g + 0.35, g + 0.45, -37.0, -34.9, WD, WD2); bx(10.35, 10.45, g + 1.0, g + 1.1, -37.0, -34.9, WD, WD2); }
  // caminho de lajotas escuras da entrada até a cobertura da casa
  for (let k = 0; k < 16; k++) { const v = -34 + k * 2.1, u = 8 - k * 0.32 + (r() - 0.5) * 0.3, c = jit2(hex('#3b3f44'), 0.2); if (v > -2.6) break; bxg(u - 0.55, u + 0.55, 0.02, 0.07, v - 0.35, v + 0.35, c, shd(c, 0.8)); }
  // ---- água: riacho (faixa sinuosa com pedras nas margens) e piscina
  const creek = (L, w) => { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(dx, dv) || 1, nx = -dv / l * w, nv = dx / l * w, ya = gy(a[0], a[1]) + 0.06, yb = gy(b[0], b[1]) + 0.06;
      quad([a[0] - nx, ya, a[1] - nv], [a[0] + nx, ya, a[1] + nv], [b[0] + nx, yb, b[1] + nv], [b[0] - nx, yb, b[1] - nv], UP, (i % 2 ? WAT : shd(WAT, 1.06)), F_WATER);
      if (i % 2 === 0) for (const sd of [-1, 1]) { const c = jit2(STONE, 0.3), su = a[0] + sd * nx * 1.25, sv = a[1] + sd * nv * 1.25, s_ = 0.14 + r() * 0.12; bxg(su - s_, su + s_, 0, 0.1 + r() * 0.12, sv - s_, sv + s_, c, shd(c, 0.85)); } } };
  creek(creekIn, 0.42); creek(creekOut, 0.38);
  { const WL = 0.22; for (let i = 0; i < pool.length; i++) { const a = pool[i], b = pool[(i + 1) % pool.length]; Bt(PC[0], PC[1]).tri(P(T, PC[0], WL, PC[1]), P(T, a[0], WL, a[1]), P(T, b[0], WL, b[1]), UP, i % 3 ? WAT2 : shd(WAT2, 1.05), F_WATER); }
    for (let i = 0; i < pool.length; i++) { const a = pool[i], b = pool[(i + 1) % pool.length]; if (a[1] <= -23.99 && b[1] <= -23.99) continue;   // borda de pedra e concreto em volta (menos no fim, onde fica a parede)
      const c = jit2(i % 3 ? CON : STONE, 0.12), oa = [a[0] + (a[0] - PC[0]) * 0.06, a[1] + (a[1] - PC[1]) * 0.02], ob = [b[0] + (b[0] - PC[0]) * 0.06, b[1] + (b[1] - PC[1]) * 0.02];
      beam(Bt(a[0], a[1]), P(T, oa[0], 0.17, oa[1]), P(T, ob[0], 0.17, ob[1]), 0.36, c); }
    flat(PC[0] - 0.45, PC[0] + 0.45, PC[1] + PB * 0.92, PC[1] + PB * 1.02, 0.12, WAT, F_WATER);   // onde o riacho entra
    const wu0 = PC[0] - PA * 1.02, wu1 = PC[0] + PA * 1.02, gw = gy(PC[0], -24.8);
    bx(wu0 - 0.3, wu1 + 0.3, gw - 0.2, 0.42, -24.4, -24, CON, CON2);                                         // parede de concreto no fim (do lado de fora fica alta: o terreno desce)
    bx(PC[0] - 0.25, PC[0] + 0.25, gw + 0.05, gw + 0.3, -24.48, -24.38, hex('#1d2226'), hex('#1d2226'));    // ladrão no pé da parede
    quad([PC[0] - 0.2, gw + 0.12, -24.5], [PC[0] + 0.2, gw + 0.12, -24.5], [PC[0] + 0.3, gw + 0.07, -25.2], [PC[0] - 0.3, gw + 0.07, -25.2], UP, hex('#cfe3e8'), F_WATER);   // água saindo
    for (let u = PC[0] - PA; u <= PC[0] + PA; u += 0.7) for (let v = -24; v <= PC[1] + PB; v += 0.7) if (inPool(u, v)) maskCircle(cx + u, cz + v, 0.55);
    maskRect(T, wu0 - 0.3, wu1 + 0.3, -24.4, -24); }
  // ---- jabuticabeira em frente à piscina, um pouco para o lado (fora do caminho da água): vários troncos finos, copa densa, frutinhas roxas no tronco
  { const ju = -8.6, jv = -28.2, g = gy(ju, jv), TR = hex('#6e5a4a'), TR2 = hex('#5d4b3d'), LF = hex('#2f5a2a'), LF2 = hex('#284d24'), FR = hex('#2a1730');
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + r(), lean = 0.6 + r() * 0.5, top = P(T, ju + Math.cos(a) * lean, g + 2.4 + r() * 0.5, jv + Math.sin(a) * lean), base = P(T, ju + Math.cos(a) * 0.15, g, jv + Math.sin(a) * 0.15);
      beam(Bt(ju, jv), base, top, 0.11, k % 2 ? TR : TR2);
      for (let f = 0; f < 7; f++) { const t = 0.15 + r() * 0.7, p = [base[0] + (top[0] - base[0]) * t, base[1] + (top[1] - base[1]) * t, base[2] + (top[2] - base[2]) * t]; box(Bt(ju, jv), frame(p[0], p[1], p[2], r() * 3), -0.05, 0.05, -0.05, 0.05, -0.07, 0.03, FR, FR); } }
    for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, d = r() * 1.6, y = g + 2.3 + r() * 1.4, s_ = 0.7 + r() * 0.6; bx(ju + Math.cos(a) * d - s_, ju + Math.cos(a) * d + s_, y, y + s_ * 1.1, jv + Math.sin(a) * d - s_, jv + Math.sin(a) * d + s_, k % 3 ? LF : LF2, LF2, F_TEX); }
    maskCircle(cx + ju, cz + jv, 0.45); }
  // ---- barracas no gramado (como na foto)
  { const tent = (u, v, a, c1, c2) => { const Tt = frame(cx + u, H + gy(u, v), cz + v, a), Bb = Bt(u, v), w = 1.1, d = 1.05, h = 1.25;
      const A = P(Tt, -w, 0.02, -d), Bq = P(Tt, w, 0.02, -d), C2 = P(Tt, w, 0.02, d), D = P(Tt, -w, 0.02, d), top = P(Tt, 0, h, 0);
      Bb.tri(A, Bq, top, N(Tt, 0, 0.7, -0.7), c1, F_PLAIN); Bb.tri(Bq, C2, top, N(Tt, 0.7, 0.7, 0), shd(c1, 0.9), F_PLAIN); Bb.tri(C2, D, top, N(Tt, 0, 0.7, 0.7), shd(c1, 0.85), F_PLAIN); Bb.tri(D, A, top, N(Tt, -0.7, 0.7, 0), shd(c1, 0.95), F_PLAIN);
      for (const [p, q] of [[A, C2], [Bq, D]]) { beam(Bb, p, top, 0.025, c2); beam(Bb, top, q, 0.025, c2); }
      Bb.quad(P(Tt, -0.45, 0.04, -d - 0.005), P(Tt, 0.45, 0.04, -d - 0.005), P(Tt, 0.2, 0.75, -d * 0.55), P(Tt, -0.2, 0.75, -d * 0.55), N(Tt, 0, 0.5, -1), hex('#1b2230'), F_PLAIN);
      maskRect(Tt, -w, w, -d, d); };
    const FC = [-0.5, -15.2], cols = [[hex('#2f6e6c'), hex('#e8c440')], [hex('#2f5fb0'), hex('#2b55a0')], [hex('#3a5a4a'), hex('#e08a4a')], [hex('#24346a'), hex('#e3e25a')]];
    cols.forEach(([c1, c2], i) => { const th = Math.PI / 4 + i * Math.PI / 2, R0 = 3.4; tent(FC[0] + Math.cos(th) * R0, FC[1] + Math.sin(th) * R0, Math.atan2(-Math.cos(th), Math.sin(th)), c1, c2); });   // em círculo, com as portas para a fogueira
    // fogueirinha no meio: roda de pedras e lenha (as chamas e a fumaça são animadas em sitioFrame)
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, c = jit2(hex('#7d776d'), 0.25), su = FC[0] + Math.cos(a) * 0.5, sv = FC[1] + Math.sin(a) * 0.5; bxg(su - 0.1, su + 0.1, 0, 0.13 + r() * 0.05, sv - 0.09, sv + 0.09, c, shd(c, 0.85)); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4 + 0.3, g0 = gy(FC[0], FC[1]); beam(Bt(FC[0], FC[1]), P(T, FC[0] + Math.cos(a) * 0.35, g0 + 0.05, FC[1] + Math.sin(a) * 0.35), P(T, FC[0] - Math.cos(a) * 0.35, g0 + 0.12, FC[1] - Math.sin(a) * 0.35), 0.07, k % 2 ? hex('#5b3d26') : hex('#4a3020')); }
    flatG(FC[0] - 0.4, FC[0] + 0.4, FC[1] - 0.4, FC[1] + 0.4, 0.035, hex('#2a2522'), F_PLAIN);   // cinzas
    maskCircle(cx + FC[0], cz + FC[1], 0.62); FIRE = P(T, FC[0], gy(FC[0], FC[1]), FC[1]); }
  GLASSIFY = true;
  // ---- casa (pela planta): frente em v = 0. Da esquerda para a direita de quem olha do gramado (u de +8,9 a -8,9):
  // quarto (janela) | sala (porta de entrada, sofá de concreto) | cozinha (janela, geladeira, fogão, bancada com pia) | 2 banheiros + corredor (porta) | sauna (forno com pedras, banco de madeira).
  // Atrás da cozinha, um cômodo a mais (banheiro do fundo). Na frente, cobertura de fora a fora.
  const BR = hex('#8a4b37'), BR2 = hex('#77402f'), WH = hex('#ecebe5'), WH2 = hex('#d6d4cc'), FLR = hex('#b9a58c'), GL = hex('#24384d'), WF = hex('#f4f4f0'), WT = 0.18, HH = 2.7;
  const U0 = 8.9, U1 = -8.92, VB = 4.77, VX = 8.18;   // laterais, fundo da casa, fundo do cômodo de trás
  flat(U1, U0, 0, VB, 0.06, FLR, F_PLAIN); flat(-2.37, 1.54, VB, VX, 0.06, FLR, F_PLAIN);
  const opening = (horiz, c, g0, g1, t, ext) => {   // pedaço de parede em cima (e embaixo, na janela) de uma abertura
    const top = t === 'p' ? 2.1 : 2.15, bot = t === 'p' ? 0 : 1.0, B3 = (a0, a1, y0, y1, col, col2) => horiz ? bx(a0, a1, y0, y1, c - WT / 2, c + WT / 2, col, col2) : bx(c - WT / 2, c + WT / 2, y0, y1, a0, a1, col, col2);
    B3(g0, g1, top, HH, WH, WH2);
    if (t === 'j') { B3(g0, g1, 0, 1.0, ext ? BR : WH, ext ? BR2 : WH2); B3(g0, g1, 1.0, top, GL, GL);
      const fr = (a0, a1, y0, y1) => horiz ? bx(a0, a1, y0, y1, c - WT / 2 - 0.02, c + WT / 2 + 0.02, WF, WF) : bx(c - WT / 2 - 0.02, c + WT / 2 + 0.02, y0, y1, a0, a1, WF, WF);
      fr(g0, g1, bot, bot + 0.06); fr(g0, g1, top - 0.06, top); fr(g0, g0 + 0.06, bot, top); fr(g1 - 0.06, g1, bot, top); fr((g0 + g1) / 2 - 0.03, (g0 + g1) / 2 + 0.03, bot, top);
      horiz ? maskRect(T, g0, g1, c - WT / 2, c + WT / 2) : maskRect(T, c - WT / 2, c + WT / 2, g0, g1); } };
  const run = (horiz, c, a0, a1, gaps, ext) => {   // parede reta com aberturas: gaps = [[ini, fim, 'p'|'j']] (em qualquer ordem)
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1), G = gaps.map(g => [Math.min(g[0], g[1]), Math.max(g[0], g[1]), g[2]]).sort((x, y) => x[0] - y[0]); let a = lo;
    const seg = (s0, s1) => { if (s1 - s0 < 0.01) return; const B3 = (y0, y1, col, col2) => horiz ? bx(s0, s1, y0, y1, c - WT / 2, c + WT / 2, col, col2) : bx(c - WT / 2, c + WT / 2, y0, y1, s0, s1, col, col2);
      if (ext) { B3(0, 1.0, BR, BR2); B3(1.0, HH, WH, WH2); } else B3(0, HH, WH, WH2); horiz ? maskRect(T, s0, s1, c - WT / 2, c + WT / 2) : maskRect(T, c - WT / 2, c + WT / 2, s0, s1); };
    for (const [g0, g1, t] of G) { seg(a, g0); opening(horiz, c, g0, g1, t, ext); a = g1; } seg(a, hi); };
  run(true, 0, U1, U0, [[7.99, 6.4, 'j'], [4.49, 3.31, 'p'], [0.08, -1.01, 'j'], [-4.28, -5.33, 'p']], true);   // frente
  run(true, VB, U1, U0, [[1.25, 0.35, 'p']], true);                                                                // fundo (porta da cozinha para o banheiro de trás)
  run(false, U0, 0, VB, [], true); run(false, U1, 0, VB, [], true);                                               // laterais
  run(false, 1.54, VB, VX, [], true); run(false, -2.37, VB, VX, [], true); run(true, VX, -2.37, 1.54, [[-0.1, -1.05, 'j']], true);   // cômodo de trás
  run(false, 5.47, 0, 3.36, []); run(false, 2.17, 0, 3.41, []);                                                   // quarto | sala | cozinha: meias-paredes, a passagem fica no fundo
  run(false, -2.46, 0, VB, []);                                                                                    // cozinha | banheiros
  run(true, 2.5, -2.46, -6.5, [[-3.1, -3.92, 'p'], [-5.05, -5.87, 'p']]); run(false, -4.3, 2.5, VB, []);          // 2 banheiros no fundo, corredor na frente
  run(false, -6.5, 0, VB, [[0.95, 2.0, 'p']]);                                                                     // porta da sauna
  { const WHT = hex('#f1f1ee'), WHT2 = hex('#dadad6'), INOX = hex('#b9bec4'), INOX2 = hex('#9ea4ab'), DK = hex('#2a2a2c'), SA = hex('#b48a5a'), SA2 = hex('#9c7449'), WOOD = hex('#9a7048'), WOOD2 = hex('#83603d'), GRT = hex('#8f8a80');
    bx(2.27, 2.95, 0, 0.42, 0.5, 2.8, CON, CON2); bx(2.27, 2.45, 0.42, 0.85, 0.5, 2.8, CON, CON2); bx(2.45, 2.9, 0.42, 0.5, 0.6, 2.7, hex('#5a6e8c'), hex('#4b5d78'));   // sofá de concreto da sala
    // quarto: cama encostada na parede lateral, do lado da janela
    bx(6.75, 8.8, 0, 0.32, 0.2, 1.65, hex('#7a5536'), hex('#664629')); bx(6.8, 8.75, 0.32, 0.5, 0.25, 1.6, hex('#e8e2d4'), hex('#d4ccbb'));
    bx(6.8, 7.95, 0.5, 0.56, 0.25, 1.6, hex('#8aa6c4'), hex('#7591ad')); bx(8.2, 8.7, 0.5, 0.66, 0.35, 1.5, WHT, WHT2); bx(8.75, 8.82, 0, 0.95, 0.2, 1.65, hex('#7a5536'), hex('#664629'));   // lençol, travesseiro, cabeceira
    // geladeira branca (frente para a cozinha): porta do congelador em cima, porta principal embaixo, puxadores
    bx(1.15, 1.99, 0.03, 1.75, 2.27, 3.09, WHT, WHT2); bx(1.13, 1.15, 1.24, 1.27, 2.29, 3.07, hex('#9a9a96'), hex('#9a9a96'));
    bx(1.08, 1.13, 1.33, 1.62, 2.36, 2.41, INOX, INOX2); bx(1.08, 1.13, 0.62, 1.15, 2.36, 2.41, INOX, INOX2); bx(1.16, 1.98, 0, 0.03, 2.3, 3.06, DK, DK);
    // fogão de 4 bocas: corpo branco, mesa preta com grades, forno com vidro e puxador, botões, espelho atrás
    bx(1.2, 1.99, 0, 0.08, 1.35, 2.2, DK, DK); bx(1.2, 1.99, 0.08, 0.86, 1.35, 2.2, WHT, WHT2); bx(1.2, 1.99, 0.86, 0.89, 1.35, 2.2, hex('#1c1c1e'), hex('#1c1c1e'));
    bx(1.17, 1.2, 0.22, 0.62, 1.45, 2.1, hex('#1e2a33'), hex('#1e2a33')); bx(1.17, 1.2, 0.62, 0.66, 1.45, 2.1, WHT2, WHT2); bx(1.11, 1.15, 0.68, 0.71, 1.48, 2.07, INOX, INOX2);   // porta do forno e puxador
    for (let k = 0; k < 4; k++) { const v = 1.48 + k * 0.19; bx(1.15, 1.2, 0.76, 0.82, v, v + 0.06, DK, DK); }                                             // botões
    for (const [a, b] of [[1.4, 1.55], [1.4, 2.0], [1.8, 1.55], [1.8, 2.0]]) { bx(a - 0.07, a + 0.07, 0.89, 0.9, b - 0.07, b + 0.07, hex('#4a4a4c'), hex('#4a4a4c')); bx(a - 0.1, a + 0.1, 0.9, 0.915, b - 0.01, b + 0.01, DK, DK); bx(a - 0.01, a + 0.01, 0.9, 0.915, b - 0.1, b + 0.1, DK, DK); }   // bocas e grades
    bx(1.93, 1.99, 0.89, 1.05, 1.35, 2.2, WHT, WHT2);
    const pu = 1.58, pv = 1.77, PI2 = shd(INOX, 0.85); bx(pu - 0.17, pu + 0.17, 0.915, 0.935, pv - 0.17, pv + 0.17, INOX, PI2); bx(pu - 0.17, pu + 0.17, 0.935, 1.12, pv - 0.17, pv - 0.15, INOX, PI2); bx(pu - 0.17, pu + 0.17, 0.935, 1.12, pv + 0.15, pv + 0.17, INOX, PI2); bx(pu - 0.17, pu - 0.15, 0.935, 1.12, pv - 0.15, pv + 0.15, INOX, PI2); bx(pu + 0.15, pu + 0.17, 0.935, 1.12, pv - 0.15, pv + 0.15, INOX, PI2);   // panela (oca)
    bx(pu - 0.32, pu - 0.17, 1.06, 1.09, pv - 0.02, pv + 0.02, DK, DK);   // cabo
    flat(pu - 0.15, pu + 0.15, pv - 0.15, pv + 0.15, 1.08, hex('#c9dfe6'), F_WATER);
    for (const [du, dv, a] of [[-0.06, -0.05, 0.3], [0.05, 0.02, 1.4], [-0.02, 0.08, 2.2], [0.07, -0.08, 0.9]]) { const p = P(T, pu + du, 1.075, pv + dv); box(Bt(pu, pv), frame(p[0], p[1], p[2], a), -0.065, 0.065, -0.012, 0.014, -0.016, 0.016, hex('#c8644a'), hex('#a94f3a')); }   // salsichas
    // bancada com cuba e torneira, portas embaixo; armário do mesmo tamanho na parede, em cima
    const ku0 = -2.37, ku1 = -1.46, kv0 = 0.18, kv1 = 3.59, sv0 = 1.45, sv1 = 2.1, su0 = -2.2, su1 = -1.62;
    bx(ku0, ku1 - 0.03, 0, 0.86, kv0, kv1, WOOD, WOOD2); bx(ku1 - 0.03, ku1, 0, 0.08, kv0, kv1, DK, DK);
    for (let v = kv0; v < kv1 - 0.1; v += (kv1 - kv0) / 6) { bx(ku1 - 0.03, ku1 - 0.01, 0.1, 0.84, v + 0.02, v + (kv1 - kv0) / 6 - 0.02, shd(WOOD, 1.06), WOOD2); bx(ku1 - 0.01, ku1 + 0.02, 0.7, 0.74, v + 0.08, v + 0.2, INOX, INOX2); }   // portas e puxadores
    bx(ku0, ku1 + 0.02, 0.86, 0.9, kv0, sv0, GRT, GRT); bx(ku0, ku1 + 0.02, 0.86, 0.9, sv1, kv1, GRT, GRT); bx(ku0, su0, 0.86, 0.9, sv0, sv1, GRT, GRT); bx(su1, ku1 + 0.02, 0.86, 0.9, sv0, sv1, GRT, GRT);   // tampo de granito com o furo da cuba
    bx(su0, su1, 0.66, 0.68, sv0, sv1, INOX2, INOX2); bx(su0, su1, 0.68, 0.9, sv0, sv0 + 0.02, INOX, INOX); bx(su0, su1, 0.68, 0.9, sv1 - 0.02, sv1, INOX, INOX); bx(su0, su0 + 0.02, 0.68, 0.9, sv0, sv1, INOX, INOX); bx(su1 - 0.02, su1, 0.68, 0.9, sv0, sv1, INOX, INOX);   // cuba
    bx(-2.33, -2.27, 0.9, 1.22, 1.745, 1.805, INOX, INOX2); bx(-2.3, -1.92, 1.18, 1.22, 1.755, 1.795, INOX, INOX2); bx(-1.95, -1.91, 1.09, 1.19, 1.755, 1.795, INOX, INOX2); bx(-2.3, -2.2, 1.24, 1.27, 1.7, 1.86, INOX, INOX2);   // torneira com bica e alavanca
    bx(ku0, -2.02, 1.55, 2.25, kv0, kv1, WHT, WHT2);   // armário de parede
    for (let v = kv0; v < kv1 - 0.1; v += (kv1 - kv0) / 6) { bx(-2.02, -2.0, 1.57, 2.23, v + 0.015, v + (kv1 - kv0) / 6 - 0.015, shd(WHT, 0.97), WHT2); bx(-2.0, -1.97, 1.6, 1.66, v + 0.08, v + 0.2, INOX, INOX2); }
    // vasos sanitários (caixa encostada na parede)
    const toilet = (u, v, a) => { const p = P(T, u, 0, v), Tt = frame(p[0], H, p[2], a), Bb = Bt(u, v); box(Bb, Tt, -0.3, 0.18, 0, 0.4, -0.19, 0.19, WHT, WHT2); box(Bb, Tt, -0.28, 0.16, 0.4, 0.43, -0.17, 0.17, hex('#e8e8e4'), WHT2); box(Bb, Tt, 0.18, 0.34, 0.3, 0.78, -0.2, 0.2, WHT, WHT2); };
    const basin = (u, v, a) => { const p = P(T, u, 0, v), Tt = frame(p[0], H, p[2], a), Bb = Bt(u, v); box(Bb, Tt, -0.1, 0.06, 0, 0.72, -0.08, 0.08, WHT, WHT2); box(Bb, Tt, -0.3, 0.12, 0.72, 0.85, -0.25, 0.25, WHT, WHT2); box(Bb, Tt, -0.26, 0.05, 0.8, 0.851, -0.2, 0.2, hex('#dfe8ec'), hex('#dfe8ec'));
      box(Bb, Tt, 0.03, 0.08, 0.85, 1.0, -0.02, 0.02, INOX, INOX2); box(Bb, Tt, -0.1, 0.08, 0.96, 1.0, -0.02, 0.02, INOX, INOX2); box(Bb, Tt, 0.12, 0.14, 1.15, 1.7, -0.25, 0.25, hex('#c7d6de'), hex('#c7d6de')); };   // pia de coluna, torneira e espelho
    toilet(1.18, 6.7, 0); basin(-2.15, 6.3, Math.PI);   // banheiro do fundo da cozinha: vaso na parede da esquerda, pia na da direita (de quem entra)
    bx(-2.3, -1.2, 0.06, 0.1, 7.1, 8.1, hex('#9fb3c2'), hex('#9fb3c2')); bx(-1.8, -1.7, 1.9, 2.1, 8.0, 8.1, INOX, INOX);   // box com chuveiro no fundo
    toilet(-3.4, 4.32, Math.PI / 2); toilet(-5.4, 4.32, Math.PI / 2);   // os 2 banheiros do lado da sauna: caixa na parede do fundo
    // sauna: forno com pedras no canto e banco de madeira em 2 degraus ao longo da parede (embaixo e em cima)
    bx(-7.6, -6.6, 0, 0.8, 3.64, 4.68, hex('#3a3a3c'), hex('#2e2e30')); for (let k = 0; k < 9; k++) { const c = jit2(hex('#8c8478'), 0.3), a = -7.5 + (k % 3) * 0.3, b = 3.75 + Math.floor(k / 3) * 0.3; bx(a, a + 0.25, 0.8, 0.95 + r() * 0.08, b, b + 0.25, c, c); }
    bx(-8.83, -8.3, 0, 0.95, 0.2, 4.68, SA2, SA2); bx(-8.3, -7.82, 0, 0.47, 0.2, 4.68, SA2, SA2);   // degraus (alto junto à parede, baixo na frente)
    for (let k = 0; k < 4; k++) { bx(-8.83 + k * 0.13, -8.83 + k * 0.13 + 0.11, 0.95, 0.98, 0.2, 4.68, SA, SA2); bx(-8.3 + k * 0.12, -8.3 + k * 0.12 + 0.1, 0.47, 0.5, 0.2, 4.68, SA, SA2); }   // ripas dos assentos
    maskRect(T, -8.83, -7.82, 0.2, 4.68); maskRect(T, -7.6, -6.6, 3.64, 4.68);   // banco e forno da sauna
    maskRect(T, 2.27, 2.95, 0.5, 2.8); maskRect(T, 6.75, 8.8, 0.2, 1.65); maskRect(T, 1.15, 1.99, 1.35, 3.09); maskRect(T, -2.37, -1.46, 0.18, 3.59);   // sofá, cama, geladeira+fogão, bancada
    maskRect(T, 0.9, 1.5, 6.45, 6.95); maskRect(T, -2.3, -1.85, 6.05, 6.55); maskRect(T, -3.6, -3.2, 4.0, 4.7); maskRect(T, -5.6, -5.2, 4.0, 4.7);   // vasos e pia dos banheiros
    flat(-8.82, -6.6, 0.1, 4.7, 0.07, hex('#a47c50'), F_PLAIN); }
  // cobertura de fora a fora na frente da casa (com a mesa amarela de escola e as cadeiras dobráveis em frente à janela da cozinha)
  { const vv0 = -2.2, WD = hex('#6e4b30'), WD2 = hex('#5c3e27'), SL = hex('#4f5650'), SL2 = hex('#444a45'), YE = hex('#e8c235'), YE2 = hex('#c9a62a');
    flat(U1 - 0.2, U0 + 0.2, vv0, 0, 0.05, hex('#7d7a72'), F_PLAIN);
    for (let u = U0; u >= U1 - 0.01; u -= (U0 - U1) / 5) wall(u - 0.1, u + 0.1, vv0 - 0.1, vv0 + 0.1, 2.45, WD, WD2);
    bx(U1 - 0.4, U0 + 0.4, 2.45, 2.6, vv0 - 0.4, 0.1, hex('#9a4d36'), hex('#7e3f2c'));
    { const LW = 0.16; bx(U1 - 0.02, U1 + LW, 0, 1.0, vv0, -0.05, BR, BR2); bx(U1 - 0.02, U1 + LW, 1.0, 2.45, vv0, -0.05, WH, WH2); maskRect(T, U1 - 0.02, U1 + LW, vv0, 0); }   // lateral (ponta da sauna): parede normal
    { const L1 = U1 + (U0 - U1) / 5; bx(U1, L1, 0, 1.2, vv0 - 0.06, vv0 + 0.06, SL, SL2); maskRect(T, U1, L1, vv0 - 0.06, vv0 + 0.06);   // frente, da ponta até o 1º pilar: ardósia embaixo e treliça de madeira em cima
      for (let u = U1 + 0.2; u < L1 - 0.05; u += 0.4) bx(u, u + 0.06, 1.2, 2.45, vv0 - 0.04, vv0 + 0.04, WD, WD2); for (let y = 1.3; y < 2.45; y += 0.3) bx(U1, L1, y, y + 0.05, vv0 - 0.04, vv0 + 0.04, WD, WD2); }
    const tu = -3.0, tv = -1.05; bx(tu - 0.75, tu + 0.75, 0.72, 0.76, tv - 0.42, tv + 0.42, YE, YE2); for (const [a, b] of [[-0.7, -0.37], [0.7, -0.37], [-0.7, 0.37], [0.7, 0.37]]) bx(tu + a - 0.02, tu + a + 0.02, 0, 0.72, tv + b - 0.02, tv + b + 0.02, YE2, YE2);
    const chair = (u, v, a) => { const Tc = frame(cx + u, H, cz + v, a), Bc = Bt(u, v); box(Bc, Tc, -0.22, 0.22, 0.44, 0.48, -0.2, 0.2, YE, YE2); box(Bc, Tc, -0.22, 0.22, 0.5, 0.88, 0.18, 0.21, YE, YE2); for (const sx of [-0.2, 0.2]) { beam(Bc, P(Tc, sx, 0, -0.2), P(Tc, sx, 0.88, 0.2), 0.025, YE2); beam(Bc, P(Tc, sx, 0, 0.2), P(Tc, sx, 0.46, -0.15), 0.025, YE2); } };
    chair(tu - 1.05, tv, Math.PI / 2); chair(tu + 1.05, tv, -Math.PI / 2); chair(tu - 0.4, tv - 0.75, Math.PI); chair(tu + 0.4, tv - 0.75, Math.PI);
    maskRect(T, tu - 0.8, tu + 0.8, tv - 0.45, tv + 0.45);
    // muretinhas baixas na borda da cobertura: da parede da ponta da sauna até o 2º pilar, e de depois da janela da cozinha até o lado da janela do quarto
    const step = (U0 - U1) / 5, low = (a, b) => { bx(Math.min(a, b), Math.max(a, b), 0, 0.55, vv0 - 0.1, vv0 + 0.1, BR, BR2); bx(Math.min(a, b) - 0.02, Math.max(a, b) + 0.02, 0.55, 0.6, vv0 - 0.13, vv0 + 0.13, CON, CON2); maskRect(T, Math.min(a, b), Math.max(a, b), vv0 - 0.1, vv0 + 0.1); };
    low(U1 + step + 0.1, U1 + 2 * step - 0.1); low(0.3, U0 + 0.1);   // uma só abertura, em frente à janela da cozinha
    bx(U0 - 0.1, U0 + 0.1, 0, 0.55, vv0, 0, BR, BR2); bx(U0 - 0.13, U0 + 0.13, 0.55, 0.6, vv0, 0, CON, CON2); maskRect(T, U0 - 0.1, U0 + 0.1, vv0, 0); }   // e dá a volta até a parede do quarto
  const ROOF = { y0: HH, y1: HH + 1.3, u0: U1 - 0.45, u1: U0 + 0.45, v0: -0.3, v1: VB + 0.4, b: { u0: -2.7, u1: 1.9, v1: VX + 0.4 } };
  GLASSIFY = false;
  // ---- área coberta da churrasqueira atrás da casa, mesa de madeira com bancos
  { const v0 = 11, v1 = 16, WD = hex('#6e4b30'), WD2 = hex('#5c3e27'), TB = hex('#8a6440'), TB2 = hex('#76542f');
    flat(-5, 5, v0, v1, 0.05, hex('#8a8478'), F_PLAIN);
    for (const [u, v] of [[-4.8, v0 + 0.1], [4.8, v0 + 0.1], [-4.8, v1 - 0.1], [4.8, v1 - 0.1]]) wall(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 2.6, WD, WD2);
    for (let k = 0; k < 6; k++) { const y = 2.6 + k * 0.12, a = k * 0.32; bx(-5.5 + a * 0.1, 5.5 - a * 0.1, y, y + 0.12, v0 - 0.5 + a, v1 + 0.5 - a, k % 2 ? hex('#a4523a') : hex('#8a4330'), hex('#7e3f2c')); }
    wall(-2.2, 2.2, v1 - 0.8, v1 - 0.1, 0.95, BR, BR2); bx(-2.2, 2.2, 0.95, 1.0, v1 - 0.8, v1 - 0.1, CON, CON2); bx(-1.6, 1.6, 1.0, 1.6, v1 - 0.6, v1 - 0.1, BR, BR2);
    bx(-1.3, 1.3, 1.0, 1.04, v1 - 0.75, v1 - 0.55, hex('#3a3a3a'), hex('#3a3a3a')); bx(-0.4, 0.4, 1.6, 3.6, v1 - 0.5, v1 - 0.1, BR, BR2);
    bx(-1.6, 1.6, 0.74, 0.8, 12.6, 13.6, TB, TB2); for (const a of [-1.3, 1.3]) bx(a - 0.06, a + 0.06, 0, 0.74, 12.7, 13.5, TB2, TB2); maskRect(T, -1.6, 1.6, 12.6, 13.6); maskRect(T, -1.6, 1.6, 12.05, 12.35); maskRect(T, -1.6, 1.6, 13.85, 14.15);
    for (const v of [12.2, 14.0]) { bx(-1.6, 1.6, 0.42, 0.46, v - 0.15, v + 0.15, TB, TB2); for (const a of [-1.3, 1.3]) bx(a - 0.05, a + 0.05, 0, 0.42, v - 0.1, v + 0.1, TB2, TB2); } }
  // ---- vegetação no fundo e paredão de rocha
  for (let k = 0; k < 16; k++) { const u = -15 + r() * 30, v = 19 + r() * 12; if (nearCreek(u, v, creekIn, 1.8)) continue; tree(Bt(u, v), cx + u, cz + v, k % 3 === 0 ? 3 : 1 + (k % 2), 0.8 + r() * 0.5, true); }
  for (let k = 0; k < 22; k++) { const u = -16 + r() * 32, v = 18 + r() * 14, s_ = 0.5 + r() * 0.6; if (nearCreek(u, v, creekIn, 1.4)) continue; bx(u - s_, u + s_, 0, s_ * 1.3, v - s_, v + s_, jit2(HEDGE, 0.2), HEDGE2, F_TEX); }
  for (let u = -22; u < 22; u += 2.2) { const base = 32.5 + r() * 1.5; let y = 0;
    for (let k = 0; k < 5; k++) { const h = 2 + r() * 3.5, ins = k * (0.35 + r() * 0.3), c = jit2(hex('#7d7a74'), 0.18); bx(u - 0.3 + r() * 0.3, u + 2.5 - r() * 0.3, y, y + h, base + ins, 40, c, shd(c, 0.82)); y += h; if (y > 11 + r() * 5) break; } }
  maskRect(T, -24, 24, 32.5, 40);
  // ---- estradinha de terra na frente do sítio e o ponto de ônibus do OUTRO lado da rua (o ônibus passa no sentido -u e para do lado de lá)
  const DIRT = hex('#9b7b57'), DIRT2 = hex('#8c6e4c');
  for (let u = -80; u < 80; u += 2) { const q = [[u, -44.5], [u + 2, -44.5], [u + 2, -38.5], [u, -38.5]].map(([a, b]) => { const p = P(T, a, 0, b); return [p[0], groundAt(p[0], p[2]) + 0.05, p[2]]; }); Bt(u, -41.5).quad(q[0], q[1], q[2], q[3], UP, (u / 2) % 2 ? DIRT : DIRT2, F_TEX); }
  { const OR = hex('#d9682a'), us = 8, vs = -46.0, g = gy(us, vs); for (const du of [-1.4, 1.4]) bx(us + du - 0.06, us + du + 0.06, g - 0.2, g + 2.4, vs - 0.06, vs + 0.06, OR, OR);
    bx(us - 1.9, us + 1.9, g + 2.4, g + 2.55, vs - 0.5, vs + 0.9, OR, OR); bx(us - 1.2, us + 1.2, g + 0.45, g + 0.52, vs - 0.05, vs + 0.35, hex('#8a5a32'), hex('#8a5a32'));
    maskRect(T, us - 1.5, us + 1.5, vs - 0.1, vs + 0.1);
    const sp = P(T, us, 0, -45.3); BUS_STOPS.push({ x: sp[0], z: sp[2], kind: 'serrinha' }); }
  // a Serrinha fica isolada: mata fechada em volta e só se entra/sai de ônibus (a estrada atravessa a mata)
  for (let k = 0; k < 60; k++) { const side = k % 3, t = r(); let u, v;
    if (side === 0) { u = -34 + t * 68; v = -49.5 - r() * 5; if (Math.abs(u - 8) < 4) continue; } else if (side === 1) { u = -21 - r() * 9; v = -48 + t * 82; } else { u = 21 + r() * 9; v = -48 + t * 82; }
    if (v > -47 && v < -37 && Math.abs(u) > 20) continue; tree(Bt(u, v), cx + u, cz + v, 1 + (k % 3), 0.9 + r() * 0.6, false); }
  maskRect(T, -36, 36, -52, -50.5); maskRect(T, -36, -34.5, -52, 41); maskRect(T, 34.5, 36, -52, 41); maskRect(T, -36, 36, 32.5, 41);   // cerca invisível em volta da mata
  // terreno do vale e dos morros em volta (malha própria) e mata nos morros
  { const G1 = hex('#5a8a3a'), G2 = hex('#4f7d33'), F1 = hex('#3a6630'), F2 = hex('#30582a'), RK = hex('#7d7a74');
    const cell = (u0, v0, s_) => { const p = [[u0, v0], [u0 + s_, v0], [u0 + s_, v0 + s_], [u0, v0 + s_]].map(([a, b]) => [cx + a, groundAt(cx + a, cz + b), cz + b]);
      const hgt = (p[0][1] + p[2][1]) / 2 - H, sl = Math.abs(p[2][1] - p[0][1]) / s_, c = hgt > 30 && sl > 0.9 ? RK : hgt > 3 ? ((Math.floor(u0 / s_) + Math.floor(v0 / s_)) % 2 ? F1 : F2) : ((Math.floor(u0 / s_) + Math.floor(v0 / s_)) % 2 ? G1 : G2);
      Bt(u0 + s_ / 2, v0 + s_ / 2).quad(p[0], p[3], p[2], p[1], UP, c, F_TEX); };
    for (let u = -400; u < 400; u += 8) for (let v = -400; v < 400; v += 8) { if (Math.abs(u + 4) < 104 && v + 4 > -64 && v + 4 < 48) { for (let a = 0; a < 8; a += 4) for (let b = 0; b < 8; b += 4) cell(u + a, v + b, 4); } else cell(u, v, 8); }
    for (let k = 0; k < 260; k++) { const a = r() * Math.PI * 2, d = 60 + r() * 220, u = Math.cos(a) * d * 1.2, v = Math.sin(a) * d; if (Math.abs(u) < 100 && v > -60 && v < 45) continue; if (Math.abs(u) > 395 || Math.abs(v) > 395) continue;
      tree(Bt(u, v), cx + u, cz + v, 1 + (k % 3), 1.0 + r() * 0.9, false); } }
  { const TS_ = frame(SITIO_C[0], 0, SITIO_C[1], 0);   // Serrinha: sem tufos na piscina, no riacho, na estrada de terra, na fogueira e na casa
    for (const [u0, u1, v0, v1] of [[-16.2, -8.6, -25.2, -4.8], [-100, 100, -45.5, -37.5], [-9.6, 9.6, -0.6, 8.6], [-4, 6, 9.5, 17]]) NOGRASS.push({ t: 'r', T: TS_, u0, u1, v0, v1 });
    NOGRASS.push({ t: 'c', x: SITIO_C[0] - 0.5, z: SITIO_C[1] - 15.2, r: 1.6 }); }
  SITIO_DATA = { T, H, roof: ROOF, house: [U1, U0, 0, VB, -2.37, 1.54, VX], road: { a: P(T, 80, 0, -42.8), b: P(T, -80, 0, -42.8) } };
}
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

// ---------------- cars ----------------
// 4 modelos (hatch, sedã, SUV e picape), escolhidos pela cor do carro (cada carro mantém sempre o mesmo modelo)
function carKinds() { return carKinds.K || (carKinds.K = [
  { n: 'hatch', L: 1.95, W: 0.86, R: 0.31, b0: 0.3, b1: 0.8, fa: 1.28, ra: -1.25, cab: [[0.9, 0.82], [0.22, 1.42], [-1.42, 1.42], [-1.86, 0.88]] },
  { n: 'seda', L: 2.2, W: 0.87, R: 0.31, b0: 0.3, b1: 0.8, fa: 1.42, ra: -1.4, cab: [[0.95, 0.82], [0.32, 1.41], [-0.9, 1.41], [-1.48, 0.86]], trunk: 1 },
  { n: 'suv', L: 2.15, W: 0.9, R: 0.36, b0: 0.38, b1: 0.95, fa: 1.38, ra: -1.35, cab: [[1.02, 0.97], [0.48, 1.66], [-1.9, 1.66], [-2.06, 1.0]], rails: 1 },
  { n: 'picape', L: 2.22, W: 0.86, R: 0.32, b0: 0.32, b1: 0.8, fa: 1.45, ra: -1.35, cab: [[1.0, 0.82], [0.4, 1.42], [-0.3, 1.42], [-0.38, 0.86]], bed: 1 },
]); }
function carKind(col) { return ((Math.round(col[0]) * 7 + Math.round(col[1]) * 13 + Math.round(col[2]) * 31) >>> 0) % carKinds().length; }
function carMesh(B, T, col, o) {
  o = o || {};
  const K = carKinds()[o.kind != null ? o.kind : carKind(col)], L = K.L, W = K.W, R = K.R, b0 = K.b0, b1 = K.b1;
  const dark = hex('#1b1d22'), trim = hex('#2a2d33'), glass = hex('#2c3d50'), glass2 = hex('#4b6680'), tire = hex('#151619'), tire2 = hex('#222327'), rim = hex('#b9bec4'), rim2 = hex('#8e949b'),
    shd = (c, k) => c.map(x => Math.max(0, Math.min(255, Math.round(x * k)))), col2 = shd(col, 0.86), col3 = shd(col, 0.72), HL = hex('#fff6d0'), TL = hex('#c81e1e'), chrome = hex('#d5d9dd'), plate = hex('#f2f2ee'), arch = hex('#0f1012');
  const sideQ = (pts, v, c, fl) => { const s = Math.sign(v); B.quad(P(T, pts[0][0], pts[0][1], v), P(T, pts[1][0], pts[1][1], v), P(T, pts[2][0], pts[2][1], v), P(T, pts[3][0], pts[3][1], v), N(T, 0, 0, s), c, fl || F_PLAIN); };
  const bandQ = (a, b, v0, v1, c, fl) => { const p0 = P(T, a[0], a[1], v0), p1 = P(T, b[0], b[1], v0), p2 = P(T, b[0], b[1], v1), p3 = P(T, a[0], a[1], v1); B.quad(p0, p1, p2, p3, faceN(p0, p1, p2, true), c, fl || F_PLAIN); };
  // ---- carroceria de baixo (com caixas de roda escuras) e capô/porta-malas
  const ar = R + 0.06, cutU = (u0, u1) => { let s = [[u0, u1]]; for (const [h0, h1] of [[K.fa - ar, K.fa + ar], [K.ra - ar, K.ra + ar]]) { const nx = []; for (const [a, b] of s) { if (h1 <= a || h0 >= b) { nx.push([a, b]); continue; } if (h0 > a) nx.push([a, h0]); if (h1 < b) nx.push([h1, b]); } s = nx; } return s; };
  for (const [a, b] of cutU(-L + 0.08, L - 0.08)) box(B, T, a, b, b0, b1, -W, W, col, col2);
  for (const u of [K.fa, K.ra]) { box(B, T, u - ar, u + ar, R * 2 + 0.02, b1, -W, W, col, col2); box(B, T, u - ar, u + ar, b0, R * 2 + 0.02, -W + 0.26, W - 0.26, arch, arch); }
  box(B, T, -W * 0 - L + 0.08, -L + 0.2, b0 + 0.05, b1 - 0.04, -W + 0.04, W - 0.04, col, col2); box(B, T, L - 0.2, L - 0.08, b0 + 0.05, b1 - 0.04, -W + 0.04, W - 0.04, col, col2);   // cantos arredondados
  for (const sd of [-1, 1]) box(B, T, -L + 0.3, L - 0.3, b0, b0 + 0.07, sd > 0 ? W - 0.02 : -W - 0.01, sd > 0 ? W + 0.01 : -W + 0.02, trim, trim);   // soleira
  const c0 = K.cab[0], c3 = K.cab[3];
  bandQ([L - 0.08, b1], [c0[0], c0[1]], -W + 0.03, W - 0.03, col);           // capô (levemente inclinado)
  for (const sd of [-1, 1]) sideQ([[L - 0.08, b1], [c0[0], c0[1]], [c0[0], b1], [L - 0.08, b1]], sd * (W - 0.03), col2);
  if (K.trunk) { bandQ([c3[0], c3[1]], [-L + 0.08, b1 + 0.04], -W + 0.03, W - 0.03, col); for (const sd of [-1, 1]) sideQ([[c3[0], c3[1]], [-L + 0.08, b1 + 0.04], [-L + 0.08, b1], [c3[0], b1]], sd * (W - 0.03), col2); }
  else if (!K.bed) { const rb = [-L + 0.08, b1]; bandQ([c3[0], c3[1]], rb, -W + 0.05, W - 0.05, col); }
  // ---- cabine: vidros inclinados, colunas e teto
  const cw = W - 0.07, [p0, p1, p2, p3] = K.cab;
  bandQ(p0, p1, -cw, cw, glass); bandQ([p0[0] - 0.02, p0[1] + 0.02], [p0[0] - 0.04, p0[1] + 0.04], -cw, cw, trim);   // para-brisa
  bandQ(p2, p3, -cw, cw, glass);                                                                                        // vidro de trás
  bandQ(p1, p2, -cw, cw, col);                                                                                          // teto
  { const q = 0.18, m = (p0[0] + p1[0]) / 2; bandQ([m + 0.12, (p0[1] + p1[1]) / 2 - 0.08], [m - 0.1, (p0[1] + p1[1]) / 2 + 0.12], -cw + q, cw - q, glass2); }   // reflexo no para-brisa
  for (const sd of [-1, 1]) { const v = sd * cw, v2 = sd * (cw + 0.004);
    sideQ([p0, p1, p2, p3], v, glass);                                                                                  // janelas laterais
    const k = 0.07, lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    sideQ([p0, p1, [p1[0] - k, p1[1]], [p0[0] - k * 1.4, p0[1]]], v2, col);                                           // coluna A
    sideQ([p3, p2, [p2[0] + k, p2[1]], [p3[0] + k * 1.6, p3[1]]], v2, col);                                           // coluna C
    sideQ([[p1[0], p1[1]], [p2[0], p2[1]], [p2[0], p2[1] - 0.06], [p1[0], p1[1] - 0.06]], v2, col);                     // calha do teto
    const bu = K.bed ? null : (p1[0] + p2[0]) / 2 + 0.05; if (bu != null) sideQ([[bu - 0.05, p1[1]], [bu + 0.05, p1[1]], [bu + 0.05, p0[1]], [bu - 0.05, p0[1]]], v2, trim);   // coluna B
    sideQ([[p0[0], p0[1] + 0.005], [p3[0], p3[1] + 0.005], [p3[0], p3[1] - 0.03], [p0[0], p0[1] - 0.03]], v2, trim);   // friso dos vidros
    // portas: linhas e maçanetas
    const dz = sd > 0 ? [W, W + 0.006] : [-W - 0.006, -W];
    const doorsU = K.bed ? [p0[0] + 0.05, p3[0] - 0.02] : [p0[0] + 0.05, bu, p3[0] + (K.trunk ? 0.1 : 0.25)];
    for (const du of doorsU) box(B, T, du - 0.012, du + 0.012, b0 + 0.1, b1 - 0.02, dz[0], dz[1], col3, col3);
    for (let i = 0; i < doorsU.length - 1; i++) { const hu = doorsU[i + 1] + 0.12; box(B, T, hu, hu + 0.14, b1 - 0.12, b1 - 0.08, sd > 0 ? W : -W - 0.02, sd > 0 ? W + 0.02 : -W, chrome, chrome); }
    const mu = p0[0] - 0.12, mv = sd * (W + 0.1); box(B, T, mu - 0.06, mu + 0.06, p0[1] + 0.05, p0[1] + 0.18, Math.min(mv, sd * W), Math.max(mv, sd * W), col, dark);   // retrovisor
  }
  if (K.rails) for (const sd of [-1, 1]) box(B, T, p2[0] + 0.15, p1[0] - 0.1, p1[1], p1[1] + 0.06, sd * (cw - 0.12) - 0.03, sd * (cw - 0.12) + 0.03, dark, dark);   // rack do teto
  // ---- caçamba da picape
  if (K.bed) { const u0 = -L + 0.08, u1 = p3[0] - 0.08, yt = b1 + 0.22;
    box(B, T, u0 + 0.06, u1 - 0.06, b1 + 0.03, b1 + 0.05, -W + 0.06, W - 0.06, hex('#2b2b2e'), dark);   // assoalho um pouco acima do topo da carroceria (no mesmo plano, piscava)
    for (const sd of [-1, 1]) box(B, T, u0, u1, b1, yt, sd > 0 ? W - 0.06 : -W, sd > 0 ? W : -W + 0.06, col, col2);
    box(B, T, u1 - 0.06, u1, b1, yt + 0.02, -W + 0.06, W - 0.06, col, col2); box(B, T, u0, u0 + 0.06, b1, yt - 0.01, -W + 0.06, W - 0.06, col, col2);   // frente e tampa entre as laterais (sem faces sobrepostas)
    box(B, T, -L + 0.06, -L + 0.08, b1 + 0.02, yt - 0.03, -0.3, 0.3, col3, col3); }
  // ---- frente: grade, faróis, para-choque, placa
  const F = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, L - 0.08, L - 0.08 + d, y0, y1, v0, v1, c, c, fl);
  box(B, T, L - 0.12, L + 0.02, b0 - 0.02, b0 + 0.24, -W - 0.02, W + 0.02, trim, trim);   // para-choque
  F(b0 + 0.3, b1 - 0.08, -0.42, 0.42, dark, 0.03); F(b0 + 0.36, b0 + 0.39, -0.4, 0.4, trim, 0.04); F(b0 + 0.3, b0 + 0.33, -0.2, 0.2, chrome, 0.045);   // grade e emblema
  for (const sd of [-1, 1]) { const v = sd * (W - 0.24); F(b1 - 0.2, b1 - 0.05, v - 0.18, v + 0.18, hex('#3b4048'), 0.025); F(b1 - 0.17, b1 - 0.08, v - 0.14, v + 0.12 * sd, HL, 0.035, F_UNLIT); F(b0 + 0.06, b0 + 0.14, v - 0.08, v + 0.08, hex('#e9e6d6'), 0.12, F_UNLIT); }   // faróis e milha
  box(B, T, L + 0.02, L + 0.035, b0 + 0.04, b0 + 0.18, -0.25, 0.25, plate, plate);
  // ---- traseira: lanternas, para-choque, placa
  const Bk = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, -L + 0.08 - d, -L + 0.08, y0, y1, v0, v1, c, c, fl);
  box(B, T, -L - 0.02, -L + 0.12, b0 - 0.02, b0 + 0.22, -W - 0.02, W + 0.02, trim, trim);
  const tl = K.bed ? [b1 - 0.02, b1 + 0.2] : [b1 - 0.14, b1 + 0.02];
  for (const sd of [-1, 1]) { const v = sd * (W - 0.17); Bk(tl[0], tl[1], v - 0.15, v + 0.15, o.brake ? hex('#ff3a2a') : TL, 0.03, F_UNLIT); Bk(tl[0] + 0.02, tl[0] + 0.06, v - 0.13, v + 0.13, hex('#f2f2f2'), 0.035); }
  Bk(b0 + 0.28, b0 + 0.44, -0.25, 0.25, plate, 0.03);
  // ---- rodas: pneu octogonal, aro e cubo
  const wr = -(o.wr || 0);   // sinal: a roda gira para a frente quando o carro anda para a frente
  for (const u of [K.fa, K.ra]) for (const sd of [-1, 1]) {
    const v = sd * (W - 0.11), oo = P(T, u, R, v), th = 0.11;
    for (let k = 0; k < 4; k++) { const a2 = wr + k * Math.PI / 4, c2 = Math.cos(a2), s2 = Math.sin(a2), Tw = { o: oo, ax: [T.ax[0] * c2 + T.ay[0] * s2, T.ax[1] * c2 + T.ay[1] * s2, T.ax[2] * c2 + T.ay[2] * s2], ay: [T.ay[0] * c2 - T.ax[0] * s2, T.ay[1] * c2 - T.ax[1] * s2, T.ay[2] * c2 - T.ax[2] * s2], az: T.az };
      box(B, Tw, -R, R, -R * 0.414, R * 0.414, -th, th, tire, tire2);
      const rr = R * 0.62; box(B, Tw, -rr, rr, -rr * 0.414, rr * 0.414, sd > 0 ? th : -th - 0.012, sd > 0 ? th + 0.012 : -th, rim, rim2);
      if (k < 2) box(B, Tw, -rr * 0.95, rr * 0.95, -0.025, 0.025, sd > 0 ? th + 0.012 : -th - 0.02, sd > 0 ? th + 0.02 : -th - 0.012, rim2, rim2); }   // raios
    box(B, { o: oo, ax: T.ax, ay: T.ay, az: T.az }, -0.05, 0.05, -0.05, 0.05, sd > 0 ? th : -th - 0.03, sd > 0 ? th + 0.03 : -th, dark, dark);
  }
}

// ---------------- objetos "viráveis" (esconde-esconde): mesmo modelo do cenário ----------------
const PROPDEF = {
  lixeira:   { nome: 'lixeira', r: 0.35, h: 1.5 },
  poste:     { nome: 'poste', r: 0.45, h: 9.0 },
  luminaria: { nome: 'poste de luz', r: 0.35, h: 7.0 },
  carro:     { nome: 'carro', r: 1.5, h: 1.7 },
  casinha:   { nome: 'casinha de cachorro', r: 0.7, h: 0.95 },
  bike:      { nome: 'bicicleta', r: 0.7, h: 1.15 },
  mesa:      { nome: 'mesa de xadrez', r: 0.6, h: 0.85 },
  banco:     { nome: 'banquinho', r: 0.3, h: 0.5 },
  quadro:    { nome: 'quadro de luz', r: 0.7, h: 1.7 },
  coco:      { nome: 'pilha de cocô', r: 0.4, h: 0.45 },
  arbusto:   { nome: 'arbusto', r: 0.75, h: 0.9 },
};
function buildProp(B, k, x, z, a, o) {
  o = o || {};
  const y = o.y !== undefined ? o.y : surfAt(x, z), T = frame(x, y, z, a);
  if (k === 'carro') { carMesh(B, groundFrame(x, z, a, 0.0), o.col || hex('#d63b2f')); return; }
  if (k === 'lixeira') {
    box(B, T, -0.03, 0.03, 0, 1.1, -0.03, 0.03, hex('#55595f'), hex('#55595f'));
    box(B, T, -0.28, 0.28, 1.1, 1.45, -0.2, 0.2, hex('#7a7f86'), hex('#8f949a'));
    box(B, T, -0.24, 0.24, 1.44, 1.46, -0.16, 0.16, hex('#2b2d30'), hex('#2b2d30')); return;
  }
  if (k === 'poste') {
    box(B, T, -0.14, 0.14, -0.3, 9, -0.14, 0.14, hex('#b9b6ad'), hex('#a7a49b'));
    box(B, T, -0.07, 0.07, 8.4, 8.55, -0.9, 0.9, hex('#8a8780'), hex('#8a8780'));
    box(B, T, -0.2, 0.2, 6.4, 6.9, -0.2, 0.2, hex('#7e848c'), hex('#6c7279'));
    const arm = [[0.12, 6.0], [0.6, 6.25], [1.1, 6.6], [1.5, 7.05], [1.85, 7.45], [2.2, 7.65], [2.55, 7.7]];
    for (let q = 0; q < arm.length - 1; q++) beam(B, P(T, arm[q][0], arm[q][1], 0), P(T, arm[q + 1][0], arm[q + 1][1], 0), 0.08, hex('#9a9890'));
    box(B, T, 2.35, 3.05, 7.58, 7.74, -0.22, 0.22, hex('#c9cbc6'), hex('#aeb1ad')); box(B, T, 2.42, 2.98, 7.52, 7.58, -0.18, 0.18, hex('#e9e4d0'), hex('#e9e4d0')); return;
  }
  if (k === 'luminaria') {
    const g = hex('#7d838c');
    box(B, T, -0.12, 0.12, -0.3, 7, -0.12, 0.12, g, g);
    box(B, T, 0, 1.8, 6.8, 7.0, -0.08, 0.08, g, g);
    box(B, T, 1.4, 2.1, 6.6, 6.9, -0.25, 0.25, hex('#5c6168'), hex('#fff3c4')); return;
  }
  if (k === 'casinha') {
    const wood = hex('#b07a43'), wood2 = hex('#9a6a39');
    box(B, T, -0.65, 0.65, 0, 0.12, -0.5, 0.5, hex('#8a6a45'), hex('#7a5b3a'));
    box(B, T, -0.55, 0.55, 0.12, 0.85, -0.42, 0.42, wood, wood);
    for (let yy = 0.25; yy < 0.85; yy += 0.16) box(B, T, -0.56, 0.56, yy, yy + 0.03, -0.43, 0.43, wood2, wood2);
    box(B, T, 0.555, 0.565, 0.14, 0.6, -0.18, 0.18, hex('#2a2016'), hex('#2a2016'));
    box(B, T, -0.68, 0.68, 0.85, 0.9, -0.55, 0.55, hex('#a9bccb'), hex('#94a8b8'));
    for (let v = -0.5; v < 0.55; v += 0.12) box(B, T, -0.68, 0.68, 0.9, 0.92, v, v + 0.05, hex('#c4d3de'), hex('#c4d3de')); return;
  }
  if (k === 'bike') {
    const K = T, tire = hex('#17181b'), fr = hex('#2f6a42'), steel = hex('#9aa0a6');
    const wheel = (cu) => { const n = 10, r = 0.33; for (let q = 0; q < n; q++) { const a0 = q / n * Math.PI * 2, a1 = (q + 1) / n * Math.PI * 2; beam(B, P(K, cu + Math.cos(a0) * r, r + Math.sin(a0) * r, 0), P(K, cu + Math.cos(a1) * r, r + Math.sin(a1) * r, 0), 0.06, tire); } };
    wheel(-0.52); wheel(0.52);
    const rear = P(K, -0.52, 0.33, 0), crank = P(K, -0.05, 0.33, 0), seatP = P(K, -0.18, 0.92, 0), head = P(K, 0.42, 0.95, 0), front = P(K, 0.52, 0.33, 0);
    beam(B, rear, crank, 0.04, fr); beam(B, rear, seatP, 0.04, fr); beam(B, crank, seatP, 0.045, fr); beam(B, crank, head, 0.05, fr); beam(B, seatP, head, 0.045, fr); beam(B, head, front, 0.04, fr);
    box(B, K, -0.32, -0.08, 1.0, 1.06, -0.07, 0.07, tire, tire);
    beam(B, P(K, 0.42, 0.95, 0), P(K, 0.38, 1.12, 0), 0.03, steel);
    beam(B, P(K, 0.38, 1.12, -0.28), P(K, 0.38, 1.12, 0.28), 0.03, steel); return;
  }
  if (k === 'mesa') {
    const CON = hex('#bdb8ad'), CON2 = hex('#a9a498');
    box(B, T, -0.18, 0.18, 0, 0.7, -0.18, 0.18, CON2, CON2);
    box(B, T, -0.55, 0.55, 0.7, 0.8, -0.55, 0.55, CON, CON2);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const u0 = -0.4 + i * 0.1, v0 = -0.4 + j * 0.1, c = (i + j) % 2 ? hex('#1f1f22') : hex('#efece4'); B.quad(P(T, u0, 0.805, v0), P(T, u0 + 0.1, 0.805, v0), P(T, u0 + 0.1, 0.805, v0 + 0.1), P(T, u0, 0.805, v0 + 0.1), UP, c, F_PLAIN); }
    return;
  }
  if (k === 'banco') {
    const CON = hex('#bdb8ad'), CON2 = hex('#a9a498');
    box(B, T, -0.12, 0.12, 0, 0.38, -0.12, 0.12, CON2, CON2); box(B, T, -0.22, 0.22, 0.38, 0.46, -0.22, 0.22, CON, CON2); return;
  }
  if (k === 'quadro') {
    box(B, T, -0.65, 0.65, -0.2, 1.55, -0.3, 0.3, hex('#d6e2ea'), hex('#c4d2dc'));
    box(B, T, -0.75, 0.75, 1.55, 1.66, -0.4, 0.42, hex('#a39f95'), hex('#8f8b82'));
    box(B, T, -0.52, -0.12, 0.92, 1.42, 0.3, 0.32, hex('#2f5fb0'), hex('#2f5fb0'));
    box(B, T, 0.0, 0.52, 0.95, 1.42, 0.3, 0.32, hex('#2f5fb0'), hex('#8a5a3a')); return;
  }
  if (k === 'coco') {
    const br = hex('#5b3a1a'), br2 = hex('#6e4722');
    box(B, T, -0.32, 0.32, 0, 0.13, -0.3, 0.3, br, br); box(B, T, -0.24, 0.22, 0.13, 0.25, -0.22, 0.2, br2, br2); box(B, T, -0.15, 0.13, 0.25, 0.35, -0.13, 0.12, br, br); box(B, T, -0.06, 0.04, 0.35, 0.43, -0.05, 0.06, br2, br2); return;
  }
  if (k === 'arbusto') { const h = (o.s || 1) * 0.5; box(B, T, -h, h, 0, 0.8 + (o.s > 1.2 ? 0.1 : 0), -h, h, hex('#4c8f3d'), hex('#3f7c33'), F_TEX); return; }
}
{
  const r = rngFor(5, 5, 5);
  for (const rd of W.roads) {
    if (rd.t !== 'residential' || rd.ring) continue;
    const pts = rd.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 20) continue;
      const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
      let t = 9 + r() * 20;
      while (t < l - 9) {
        if (r() < 0.3) {
          const side = r() < 0.5 ? -1 : 1, off = (rd.h - 0.95) * side;
          const x = a[0] + ux * t - uz * off, z = a[1] + uz * t + ux * off;
          if (x > BX0 && x < BX1 && z > BZ0 && z < BZ1 && !SEGS.some(sg => sg.n !== rd.n && segDist(x, z, sg) < sg.h + 4)) {
            const ang = Math.atan2(uz, ux) + (side < 0 ? Math.PI : 0);
            const pcol = jit(pick(CARS, r), r, 0.05); carMesh(chunkB(x, z), groundFrame(x, z, ang, 0.0), pcol); PROPS.push({ k: 'carro', x, z, a: ang, col: pcol.map(Math.round) });
            maskRect(frame(x, 0, z, ang), -2.1, 2.1, -0.95, 0.95);
          }
        }
        t += 8 + r() * 28;
      }
    }
  }
}

// ---------------- mountains & clouds (far scenery) ----------------
{
  const FOGC = [0.72, 0.82, 0.90];
  const r = rngFor(9, 9, 9), cx = (BX0 + BX1) / 2, cz = (BZ0 + BZ1) / 2;
  // anel de morros baixos e arredondados no horizonte (sem picos)
  const n = 96, R0 = 1250;
  const raw = [];
  for (let i = 0; i < n; i++) raw.push(r());
  const hs = [];
  for (let i = 0; i <= n; i++) {          // ruído suavizado: média de vizinhos para não ter bicos
    let acc = 0, w = 0; for (let k = -4; k <= 4; k++) { const ww = 5 - Math.abs(k); acc += raw[(i + k + n * 2) % n] * ww; w += ww; }
    const a = i / n * Math.PI * 2, nz = acc / w;
    let dn = Math.abs(a - Math.PI * 1.5); dn = Math.min(dn, Math.PI * 2 - dn);            // distância angular do norte
    const k = Math.max(0, Math.min(1, (dn - 0.75) / 0.35)), ks = k * k * (3 - 2 * k);
    hs.push((30 + nz * 20) * (1 - ks) + (45 + nz * 60) * ks);                            // ao norte ficam bem baixos, na frente da serra
  }
  hs[n] = hs[0];
  // faixa contínua: base -> crista -> encosta de trás (sem bicos entre os pedaços)
  const ringP = (k, rr, y) => { const a = k / n * Math.PI * 2; return [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr]; };
  for (let i = 0; i < n; i++) {
    const col = jit(hex('#4f7a54'), r, 0.06), col2 = jit(hex('#5c7d6a'), r, 0.06);
    const b0 = ringP(i, R0, 0), b1 = ringP(i + 1, R0, 0);
    const c0 = ringP(i, R0 + 170, hs[i]), c1 = ringP(i + 1, R0 + 170, hs[i + 1]);
    const k0 = ringP(i, R0 + 420, hs[i] * 0.55), k1 = ringP(i + 1, R0 + 420, hs[i + 1] * 0.55);
    farB.quad(b0, b1, c1, c0, faceN(b0, b1, c1, true), col, F_FAR);
    farB.quad(c0, c1, k1, k0, faceN(c0, c1, k1, true), col2, F_FAR);
  }
  // ---- Serra da Mantiqueira ao norte: silhueta e cores tiradas da foto (malha única, sem luz nem sombra) ----
  {
    const S = {"h":[0.0,0.0,0.001,0.002,0.003,0.005,0.006,0.008,0.01,0.012,0.014,0.015,0.017,0.018,0.019,0.02,0.02,0.041,0.045,0.026,0.047,0.044,0.094,0.103,0.144,0.151,0.142,0.156,0.191,0.201,0.208,0.227,0.22,0.192,0.187,0.185,0.172,0.176,0.205,0.25,0.247,0.272,0.307,0.309,0.335,0.352,0.357,0.372,0.386,0.403,0.413,0.414,0.427,0.436,0.44,0.43,0.432,0.432,0.435,0.458,0.468,0.478,0.499,0.515,0.508,0.521,0.538,0.556,0.599,0.616,0.638,0.652,0.672,0.667,0.694,0.703,0.698,0.684,0.697,0.711,0.732,0.751,0.776,0.813,0.881,0.916,0.945,0.994,0.976,0.963,0.871,0.861,0.889,0.855,0.911,0.9,0.889,0.867,0.848,0.873,0.866,0.876,0.884,0.867,0.862,0.842,0.807,0.814,0.845,0.861,0.863,0.848,0.854,0.829,0.817,0.806,0.778,0.754,0.765,0.728,0.664,0.623,0.608,0.56,0.521,0.503,0.492,0.47,0.468,0.468,0.468,0.469,0.469,0.473,0.483,0.493,0.495,0.478,0.47,0.449,0.438,0.42,0.423,0.395,0.398,0.4,0.386,0.386,0.383,0.385,0.403,0.414,0.431,0.429,0.413,0.402,0.407,0.417,0.42,0.427,0.428,0.434,0.454,0.499,0.534,0.53,0.508,0.508,0.489,0.475,0.454,0.414,0.392,0.379,0.379,0.378,0.382,0.391,0.386,0.4,0.374,0.379,0.373,0.38,0.393,0.407,0.436,0.467,0.487,0.497,0.517,0.533,0.554,0.573,0.576,0.588,0.59,0.601,0.61,0.6,0.577],"c":["405b633357603a59602d535c044e591a505b33555e","405b633357603a59602d535c044e591a505b33555e","385a6134575f39585f3f5960495c614a5d62505f63","385a6134575f39585f3f5960495c614a5d62505f63","014e5d31575f044f5c24515c475c62606667656969","014f5e18505d024f5c044f5c445c61576266666b6b","014f5e18505d024f5c044f5c445c61576266666b6b","014e5e014e5d014f5d034f5d10515c566265606869","014e5e014e5d014f5d034f5d10515c566265606869","014f5e024e5e014f5d034f5c0d4f5c515e63495c63","024f5e054e5d014e5e024f5d094f5c25535e596668","024f5e054e5d014e5e024f5d094f5c25535e596668","014e5e024e5d014e5d024f5c084f5c24535e6b6c6a","014e5e024e5d014e5d024f5c084f5c24535e6b6c6a","014e5e014e5d014e5c034e5c094f5c23535e5d6568","014e5e014d5d024e5c024e5c0a4f5d1f535e3e5b63","014e5e014d5d024e5c024e5c0a4f5d1f535e3e5b63","024e5d0a4e5d024e5d014e5c0d4f5c21535e405b64","024e5d0a4e5d024e5d014e5c0d4f5c21535e405b64","054e5d27535e024e5c014e5d0c4f5c34576259666a","0a4f5d0d4f5d014d5d014e5d0f505d3c5b63465d64","0a4f5d0d4f5d014d5d014e5d0f505d3c5b63465d64","20535f054f5d014d5d014e5c485e642654604e6167","20535f054f5d014d5d014e5c485e642654604e6167","1e535f0e505d004d5c19505c20545f465e6459666b","044d5e104d5d014c5c22525d2e58604d6167566469","044d5e104d5d014c5c22525d2e58604d6167566469","1d535e024b5b1d4f5b26555f3a596154646a526268","1d535e024b5b1d4f5b26555f3a596154646a526268","19525e024b5a28545e24525e13505d4a5e66516069","2452601b525d25545d1b515c3e5b62506268526268","2452601b525d25545d1b515c3e5b62506268526268","024f6010505c20535d27555f4e61674f62685c676c","024f6010505c20535d27555f4e61674f62685c676c","0150610e505c20525c2e575f5163675f696c556569","014f6210515f34585f3a5a605564695a676b5d696c","014f6210515f34585f3a5a605564695a676b5d696c","0150620b506023545e30565e586769606a6c5f6a6d","0150620b506023545e30565e586769606a6c5f6a6d","01506103506116515c2f565e2c5761616a6c636a6e","01506202506112505c395a624761675e696d646c6e","01506202506112505c395a624761675e696d646c6e","0150610350610f4f5c1d545e446066606a6d636c6e","0150610350610f4f5c1d545e446066606a6d636c6e","024f61035061124e5c0c4f5d496167506369616c6e","014e60024f5f2d565f024e5b4c6167536569656d6f","014e60024f5f2d565f024e5b4c6167536569656d6f","365a65034f5f23545f335a625062685a686c5f6b6d","365a65034f5f23545f335a625062685a686c5f6b6d","2d5761024f6019525f435e654e636a54666a5b686b","2b5963024f5f08505f2c57614861684f63685d696d","2b5963024f5f08505f2c57614861684f63685d696d","2b5b64014e5f024f5f15525d47616752656a59696b","2b5b64014e5f024f5f15525d47616752656a59696b","2a5b66014f5f015060355b6344606854666b5e6b6d","205a6504506001506006515f3a5d654f656a53666a","205a6504506001506006515f3a5d654f656a53666a","0f556210526002505e03515e3a5c6351666b5f6b6e","0f556210526002505e03515e3a5c6351666b5f6b6e","235a64325b640d51600f535f0e536059686c4e6469","3e61692d5c66024f5e365c643b5d6557686c55676b","3e61692d5c66024f5e365c643b5d6557686c55676b","4160680953600b505f1f5560355d6551656b57676b","4160680953600b505f1f5560355d6551656b57676b","47636b1155611c5261085360345b644c6469626d6f","356169185761305e660d5460315c64355b63676f70","356169185761305e660d5460315c64355b63676f70","45636b0e53600a55614a646b2f5b64405f66656d70","45636b0e53600a55614a646b2f5b64405f66656d70","40626a0d535f0e55604362694161684462685f6b6f","1c57641d586316576123586347636a52676c4d656c","1c57641d586316576123586347636a52676c4d656c","0c55621f5863145861025461456268596b6e616e70","0c55621f5863145861025461456268596b6e616e70","1e5963275c641558620653614562694863685b6b6f","1b55620953600c54610353613a5d6650676c52686d","1b55620953600c54610353613a5d6650676c52686d","4a636c1958630d55601857623d5f674e656b626e71","4a636c1958630d55601857623d5f674e656b626e71","2f5f671d5863205863095662305b654b656b616e70","265a6402515f2e5b650254621859644c656b596b6e","265a6402515f2e5b650254621859644c656b596b6e","0954610252601054610b54611b59644f676b576b6e","0954610252601054610b54611b59644f676b576b6e","225764025160045361355f681858644a656a5b6c70","08506102505f0855621f586319596449636a54696d","08506102505f0855621f586319596449636a54696d","0f50600b535f15586128596318586448656b51676c","0f50600b535f15586128596318586448656b51676c","2d58651354602c5d652f5f671658643d626b50686d","3a5e6b1e57621157621d5864195763325f684b656c","3a5e6b1e57621157621d5864195763325f684b656c","55686f1f58620253610254611357633d616943636a","55686f1f58620253610254611357633d616943636a","44626a1c58620153600355621d5a6447666d4f686c","2757660a5360035461015462396069516a6f576b6e","2757660a5360035461015462396069516a6f576b6e","41616b1154600854610454623d636a4d696f44656b","41616b1154600854610454623d636a4d696f44656b","52676e0453600353600c576242656b4b686d406169","4b666e04515f04536136616947666c5d707247646a","4b666e04515f04536136616947666c5d707247646a","4c656d1155621e5a642d5e6647666c546c704f676c","4c656d1155621e5a642d5e6647666c546c704f676c","40636b0955612b5d650556613e636a5b6e71416369","3c60680b56620453602e5f6747676d586e71436369","3c60680b56620453602e5f6747676d586e71436369","065262025261095561305e663260695c6f73406167","065262025261095561305e663260695c6f73406167","0250610253620654611759633f646b5e6f723b6167","0e52620454611259642b5d663c626a596d6f3b5f66","0e52620454611259642b5d663c626a596d6f3b5f66","1557620c5661055462325f663b636a50696e4b6569","1557620c5661055462325f663b636a50696e4b6569","0b54611959630153611859623862684e686d54696c","17576203536102536135606643666c4e686c3d5e66","17576203536102536135606643666c4e686c3d5e66","01526001536101546247676a4d696d51696d375c64","01526001536101546247676a4d696d51696d375c64","025160005260015460375e65506a6d43656a385c63","03515f02515f366267165963536c6f4f696b395d64","03515f02515f366267165963536c6f4f696b395d64","3d6167435f663f636743656a536b6e4d6669375c63","3d6167435f663f636743656a536b6e4d6669375c63","355f63396165315e6449676c546d6f4d666b365a62","1c59601357600155601058624d686c4f686b3d5d62","1c59601357600155601058624d686c4f686b3d5d62","22585f08555f0155600e5762235d664d666a3a5a60","22585f08555f0155600e5762235d664d666a3a5a60","15586101535f015560095661235b644262673f5b60","0a545e01535f0254600656601d5a633159603b595e","0a545e01535f0254600656601d5a633159603b595e","02515e01535f0154600856601f5a632b555d37575d","02515e01535f0154600856601f5a632b555d37575d","02525e01535f02546008566120596327535b3c5b60","01525e01535f0254600755601d596235585e4a6062","01525e01535f0254600755601d596235585e4a6062","01525d01535f01535f09555f1d59612a545b3f595f","01525d01535f01535f09555f1d59612a545b3f595f","02515e00525e01535f07555f19586131595e3e595e","02515e02515e01535e08555e1b586033595f445c5f","02515e02515e01535e08555e1b586033595f445c5f","01505d02515e01525e06545e1d5861415e6134545b","01505d02515e01525e06545e1d5861415e6134545b","01505d02515e02525e06545e335c63405d632f525b","01505d01505d02525e08545d3e606448626532545b","01505d01505d02525e08545d3e606448626532545b","01505c02505d02515e2c575e365d63385d6436545b","01505c02505d02515e2c575e365d63385d6436545b","04515c11545c24585e355c62375e63325b6239565e","07515c14545c1a555c2a595f2c5a60325b623a585e","07515c14545c1a555c2a595f2c5a60325b623a585e","07515a0a525b24565e28585e2c595f305a613a5b60","07515a0a525b24565e28585e2c595f305a613a5b60","1c555c08515910545a3a5d633b5d612f5a603b5b61","16535b064f5a1d555d385c6221565e2e5960405b61","16535b064f5a1d555d385c6221565e2e5960405b61","2d5a5f0b515921565c21565d18555c2c59603e5c61","2d5a5f0b515921565c21565d18555c2c59603e5c61","17545a22555b1f555c28585d15545c2a585e3c5c61","155359125259325a5e22555c15545c2b575e3b5a61","155359125259325a5e22555c15545c2b575e3b5a61","07515909515a19565c27565d17535c28565e3a5a62","07515909515a19565c27565d17535c28565e3a5a62","045059054f5813525b1b545c18545c2a565d385960","024f59014f5a0c515906525a19535c2d565e3b5960","024f59014f5a0c515906525a19535c2d565e3b5960","034f5903505905505a03505a1b525b2d555d39585f","034f5903505905505a03505a1b525b2d555d39585f","18535911515a09515a08505a1d525c29555c37565d","26555a13525a034f590550591d515b29545c35545b","26555a13525a034f590550591d515b29545c35545b","0b5158085059024f59044f5919515a2b545c38555b","0b5158085059024f59044f5919515a2b545c38555b","024f59024f58014e58064f5918515a2d545b39565b","014e59014e58024e580b4e5923535b445c5f4e5f61","014e59014e58024e580b4e5923535b445c5f4e5f61","014e58014d58024d57084f5829545a36555d4a5c5f","014e58014d58024d57084f5829545a36555d4a5c5f","034e56014e58004d572050582f545a3f585e4f6061","034e57014d57024c572352582c555a30535b3a585c","034e57014d57024c572352582c555a30535b3a585c","034e57014d57184e5729535838585c3e595d3d595c","034e57014d57184e5729535838585c3e595d3d595c","034d56044d55194e552251572d545938555a475a5d","185357104d54134e551d4e562451582a515933535b","185357104d54134e551d4e562451582a515933535b","184e56064c55184d541c4f571d4f572a515931535b","184e56064c55184d541c4f571d4f572a515931535b","024b55064b56154e561c4f56194f572a51592e5259","024b55134d55114d550f4c56174e562a51592d5259","024b55134d55114d550f4c56174e562a51592d5259","064b540e4d55044b55084c55194e56285058305159","064b540e4d55044b55084c55194e56285058305159","024b54024a55024b55084c551a4e552850572e5158","014a55014a54024a55054b55124e56264f572d5158","014a55014a54024a55054b55124e56264f572d5158","024953024a54024a54044b54154d56244f562c5157","024953024a54024a54044b54154d56244f562c5157","0b4d54054a52034954034a54114c552a50562e5057"]};
    const N_ = S.c.length, ROWS = 7, R = 1850, SPAN = 1.5, HM = 300, BASE = -40;   // silhueta da foto do pôr do sol, pico com o formato da foto aproximada
    const hAt = i => { const e = Math.min(i / 14, (N_ - i) / 14), t = Math.max(0, Math.min(1, e)), f = t * t * (3 - 2 * t); return BASE + (0.06 + (Math.max(0.06, S.h[i]) - 0.06) * f) * (HM - BASE); };   // pontas descem suaves dos dois lados
    { let bi = 0; for (let i = 0; i <= N_; i++) if (S.h[i] > S.h[bi]) bi = i; PEAK_A = -Math.PI / 2 - SPAN / 2 + SPAN * bi / N_; window.__peak = { a: PEAK_A, cx, cz, R }; }
    const vtx = (i, j) => { const a = -Math.PI / 2 - SPAN / 2 + SPAN * i / N_, rr = R - j * 45, t = j / ROWS; return [cx + Math.cos(a) * rr, hAt(i) * (1 - t) + BASE * t, cz + Math.sin(a) * rr]; };
    for (let i = 0; i < N_; i++) for (let j = 0; j < ROWS; j++) {
      const hz = 0.2 + 0.3 * Math.pow(j / (ROWS - 1), 2);   // névoa cresce perto da base
      const c = [0, 2, 4].map((o, q) => Math.round(parseInt(S.c[i].substr(j * 6 + o, 2), 16) * (1 - hz) + FOGC[q] * 255 * hz));
      farB.quad(vtx(i, j), vtx(i + 1, j), vtx(i + 1, j + 1), vtx(i, j + 1), [0, 0, 1], c, F_SKY);
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = cx + (r() - 0.5) * 2400, z = cz + (r() - 0.5) * 2400, y = 160 + r() * 80;
    const T = frame(x, y, z, r() * 0.5), wc = hex('#ffffff'), sc = hex('#e8eef5');
    const k = 2 + Math.floor(r() * 4);
    for (let j = 0; j < k; j++) { const u = (r() - 0.5) * 40, v = (r() - 0.5) * 20, s = 10 + r() * 16; box(farB, T, u - s, u + s, 0, 5 + r() * 6, v - s * 0.6, v + s * 0.6, wc, sc, F_SKY, true); }   // nuvens acompanham a cor do céu
  }
}

// collision bitmap
const MASK = new Uint8Array(MW * MH);
{
  const id = mx.getImageData(0, 0, MW, MH).data;
await LOADY(80, 'Subindo os muros e portões');   // tela de carregamento: atualiza e deixa a tela respirar
  for (let i = 0; i < MW * MH; i++) MASK[i] = id[i * 4 + 3] > 100 ? 1 : 0;
}
function gateBlocks(x, z) {
  for (const G of AEDB_GATES) for (const [ax, az, bx, bz] of G.segs) { const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t - x, qz = az + ez * t - z; if (qx * qx + qz * qz < 0.05) return true; }
  if (GATE9) for (const [ax, az, bx, bz] of GATE9.segs) { const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t - x, qz = az + ez * t - z; if (qx * qx + qz * qz < 0.03) return true; }
  { const G = GATE489; if (G && G.open < 0.4) { const dx = x - G.T.o[0], dz = z - G.T.o[2], u = dx * G.T.ax[0] + dz * G.T.ax[2], v = dx * G.T.az[0] + dz * G.T.az[2]; if (Math.abs(v) < 0.12 && u > -0.05 && u < G.L + 0.05) return true; } }
  const G = GATE116; if (!G) return false;
  const dx = x - G.T.o[0], dz = z - G.T.o[2], u = dx * G.T.ax[0] + dz * G.T.ax[2], v = dx * G.T.az[0] + dz * G.T.az[2];
  const s = G.open * (G.gB - G.gA - 0.15);
  return Math.abs(v - G.BV) < 0.16 && u > G.gA - s - 0.05 && u < G.gB - s + 0.05;
}
function blocked(x, z) {
  if (inSerrinha(x, z)) { const u = x - SITIO_C[0], v = z - SITIO_C[1]; for (const r of SITIO_COL) if (u > r[0] && u < r[1] && v > r[2] && v < r[3]) return true; for (const c of SITIO_CIRC) if ((u - c[0]) ** 2 + (v - c[1]) ** 2 < c[2] * c[2]) return true; return false; }
  if (x < EX0 + 2 || x > EX1 - 2 || z < EZ0 + 2 || z > EZ1 - 2) return true;
  if (gateBlocks(x, z)) return true;
  return MASK[Math.floor((z - EZ0) * MR) * MW + Math.floor((x - EX0) * MR)] === 1;
}
function freeAt(x, z, rad) {
  if (blocked(x, z)) return false;
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (blocked(x + Math.cos(a) * rad, z + Math.sin(a) * rad)) return false; }
  return true;
}

// ---------------- WebGL ----------------
const cv = document.getElementById('c');
const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
if (!gl) { document.getElementById('load').textContent = 'Seu navegador não suporta WebGL.'; return; }
function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;uniform mat4 uVP;uniform mat4 uSVP;
varying vec3 vN;varying vec4 vC;varying vec3 vW;varying vec4 vS;
uniform float uT;uniform vec3 uPl;uniform float uGR;
void main(){vec3 p=aP;if(aC.a>0.965&&aC.a<0.99){float rf=uGR*(0.45+0.55*(1.0-clamp(aN.x*4.0,0.0,1.0)));float k=1.0-smoothstep(rf*0.6,rf,length(aP.xz-uPl.xz));p.y-=(1.0-k)*1.15;
 if(aC.a>0.976){p.x+=sin(uT*2.1+aP.x*0.7+aP.z*0.4)*0.05+sin(uT*3.7+aP.z*1.3)*0.02;p.z+=sin(uT*1.7+aP.z*0.6)*0.04;}}
vN=aN;vC=aC;vW=p;vS=uSVP*vec4(p,1.0);gl_Position=uVP*vec4(p,1.0);}`;
const FS = `precision highp float;varying vec3 vN;varying vec4 vC;varying vec3 vW;varying vec4 vS;
uniform sampler2D uSM;uniform float uGfx;uniform vec3 uL;uniform vec3 uEye;uniform vec3 uFog;uniform vec2 uFogR;uniform float uT;uniform float uLv;uniform float uShadowOn;
uniform vec3 uSunC;uniform vec3 uAmbC;uniform vec3 uTint;uniform float uNight;uniform vec4 uLamp[8];uniform float uFade;uniform float uWin;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}
float shTap(vec2 uv,float z){return z-0.0012>unpack(texture2D(uSM,uv))?0.0:1.0;}
float shBil(vec2 p,float z){vec2 t=p*2048.0-0.5;vec2 f=fract(t);vec2 b=(floor(t)+0.5)/2048.0;float k=1.0/2048.0;
 return mix(mix(shTap(b,z),shTap(b+vec2(k,0.0),z),f.x),mix(shTap(b+vec2(0.0,k),z),shTap(b+vec2(k,k),z),f.x),f.y);}
float b2(vec2 q){return mod(q.x*2.0+q.y*3.0,4.0);}
float bayer(vec2 p){p=floor(mod(p,4.0));return (4.0*b2(mod(p,2.0))+b2(floor(p/2.0)))/16.0;}
void main(){
 vec3 N=normalize(vN);vec3 base=vC.rgb;float fl=vC.a;float emit=0.0;vec3 ec=vec3(0.0);
 if(fl<0.012&&bayer(gl_FragCoord.xy)>=uFade)discard;
 float pid=floor(fl*255.0+0.5);
 if(pid>230.5&&pid<241.5){
  vec2 t2=vec2(-N.z,N.x);float tl=length(t2);t2=tl>0.01?t2/tl:vec2(1.0,0.0);
  float pu=dot(vW.xz,t2),pv=vW.y;if(abs(N.y)>0.92){pu=vW.x;pv=vW.z;}
  float dd=length(vW-uEye),fade=1.0-smoothstep(30.0,75.0,dd);vec3 pb=base;
  if(pid<231.5){vec2 q=vec2(pu/0.24,pv/0.085);q.x+=0.5*mod(floor(q.y),2.0);vec2 f=fract(q);pb=base*(0.84+0.26*h21(floor(q)));if(f.x<0.08||f.y<0.15)pb=vec3(0.80,0.76,0.70);}
  else if(pid<232.5){float rw=floor(pv/0.11);float sc=0.22+0.3*h21(vec2(rw,3.0));float cu=pu/sc+h21(vec2(rw,7.0));pb=base*(0.74+0.46*h21(vec2(floor(cu),rw)));if(fract(pv/0.11)<0.16||fract(cu)<0.05)pb=base*0.55;}
  else if(pid<233.5){vec2 q=vec2(pu+pv,pu-pv)/0.34;vec2 f=fract(q);pb=base*(0.82+0.3*h21(floor(q)));if(f.x<0.08||f.y<0.08)pb=min(base*1.25,vec3(1.0));}
  else if(pid<234.5){float rw=floor(pv/0.12);float cu=pu/0.2;float s=0.5+0.5*sin(cu*6.2832);pb=base*(0.8+0.28*s)*(0.86+0.24*h21(vec2(floor(cu),rw)));if(fract(pv/0.12)<0.2)pb*=0.68;}
  else if(pid<235.5){float f=fract(pv/0.1);pb=base*(f<0.16?0.68:(f>0.84?1.1:1.0));}
  else if(pid<236.5){if(dd>55.0||fract(pu/0.12)>0.26)discard;fade=1.0;}
  else if(pid<237.5){vec2 f=fract(vec2(pu,pv)/0.13);if(dd>55.0||(f.x>0.24&&f.y>0.24))discard;fade=1.0;}
  else if(pid<238.5){float k=fract(pv*0.45+pu*0.17);pb=mix(vec3(0.12,0.17,0.24),vec3(0.38,0.48,0.58),smoothstep(0.4,0.95,k)*0.75);fade=1.0;
   if(vC.r<uWin){emit=smoothstep(0.05,0.45,uNight);ec=vC.g>0.99?vec3(0.36,0.52,0.98)*(0.55+0.45*abs(sin(uT*4.0+vC.b*30.0)))*(0.8+0.2*sin(uT*11.0)):mix(vec3(1.0,0.78,0.45),vec3(0.98,0.95,0.86),vC.b)*(0.8+0.2*vC.b);}}
  else if(pid<239.5){pb=base*(0.9+0.14*h21(floor(vec2(pu,pv)*8.0)))*(0.94+0.06*h21(floor(vec2(pu,pv)*1.3)));}
  else if(pid<240.5){vec2 q=vec2(pu,pv)/0.1;vec2 f=fract(q);pb=base*(0.88+0.18*h21(floor(q)));if(f.x<0.12||f.y<0.12)pb=vec3(0.86,0.86,0.84);}
  else{float cu=pu/0.15;pb=base*(0.84+0.22*h21(vec2(floor(cu),1.0)));if(fract(cu)<0.1)pb*=0.6;}
  base=mix(base,pb,fade);}
 if(fl>0.7&&fl<0.9){vec2 cell=floor(vW.xz*2.0+vec2(vW.y*1.7));base*=0.93+0.14*h21(cell);}
 else if(fl>0.33&&fl<0.47){vec2 q=vW.xz*vec2(4.0,2.0);q.x+=0.5*mod(floor(q.y),2.0);vec2 f=fract(q);base*=0.9+0.16*h21(floor(q));if(f.x<0.12||f.y<0.2)base*=0.72;}
 else if(fl>0.4&&fl<0.7){vec2 cell=floor(vW.xz*1.5);float w=sin(cell.x*0.9+uT*1.7)+sin(cell.y*1.3-uT*1.2)+sin((cell.x+cell.y)*0.5+uT*0.8);
  base=mix(base,vec3(0.5,0.78,0.95),smoothstep(1.0,2.4,w)*0.5);if(w>2.6)base=vec3(0.95,0.98,1.0);}
 float sh=1.0;
 if(uShadowOn>0.5){vec3 s=vS.xyz/vS.w*0.5+0.5;
  if(s.x>0.0&&s.x<1.0&&s.y>0.0&&s.y<1.0&&s.z<1.0){vec2 o=vec2(0.55,0.3)/2048.0;sh=0.5*(shBil(s.xy+o,s.z)+shBil(s.xy-o,s.z));}}   // sombra filtrada: a borda desliza suave em vez de pular de pixel em pixel
 float dif=max(dot(N,uL),0.0)*sh;
 vec3 amb,col;vec3 V=normalize(uEye-vW);
 if(uGfx>0.5){   // gráfico novo: luz do céu azulada na sombra, rebatida quente do chão, 4 faixas de luz e brilho de contorno no fim da tarde
  dif=floor(dif*4.0+0.55)/4.0;
  amb=mix(vec3(0.46,0.40,0.34),vec3(0.52,0.62,0.82),N.y*0.5+0.5);
  amb=mix(amb,amb*vec3(0.8,0.93,1.25),(1.0-sh)*max(dot(N,uL)*1.5,0.4));
  col=base*(amb*0.9*uAmbC+uSunC*vec3(1.07,1.0,0.88)*dif*1.06);
  float rim=pow(1.0-max(dot(N,V),0.0),3.0)*max(dot(-V,uL)*0.6+0.4,0.0)*sh;col+=base*uSunC*rim*0.32;
  float lum=dot(col,vec3(0.299,0.587,0.114));col=max(mix(vec3(lum),col,1.2),0.0);
 } else {
  dif=floor(dif*3.0+0.6)/3.0;
  amb=mix(vec3(0.40,0.38,0.40),vec3(0.56,0.63,0.78),N.y*0.5+0.5);
  col=base*(amb*0.9*uAmbC+uSunC*dif);
 }
 if(uNight>0.01){vec3 lc=vec3(0.0);for(int k=0;k<8;k++){vec4 Lp=uLamp[k];float d=distance(vW,Lp.xyz);lc+=vec3(1.0,0.83,0.52)*Lp.w*(1.0-smoothstep(4.0,13.5,d));}
  col+=base*lc*uNight*(0.75+0.25*max(N.y,0.0));}
 float dist=length(vW-uEye);
 float fog=smoothstep(uFogR.x,uFogR.y,dist);
 if(emit>0.0){col=mix(col,ec,emit);fog*=1.0-0.6*emit;}
 if(fl<0.03){col=base*uTint;fog=0.0;}
 else if(fl<0.06){col=base;fog=0.0;}
 else if(fl<0.1){col=base;fog*=0.5;}
 else if(fl<0.3){fog=0.45+0.1*N.y;}
 vec3 fogC=uFog;if(uGfx>0.5)fogC=mix(uFog,uFog*0.55+uSunC*0.5,pow(max(dot(-V,uL),0.0),6.0)*0.45);   // neblina mais clara e quente na direção do sol
 col=mix(col,fogC,fog);
 col=floor(col*uLv+bayer(gl_FragCoord.xy))/uLv;
 gl_FragColor=vec4(col,1.0);}`;
const SVS = `attribute vec3 aP;uniform mat4 uSVP;varying float vD;void main(){vec4 p=uSVP*vec4(aP,1.0);vD=p.z/p.w*0.5+0.5;gl_Position=p;}`;
const SFS = `precision highp float;varying float vD;vec4 pk(float d){vec4 e=fract(d*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}void main(){gl_FragColor=pk(vD);}`;
const PM = prog(VS, FS), PS = prog(SVS, SFS);
const LOC = { aP: gl.getAttribLocation(PM, 'aP'), aN: gl.getAttribLocation(PM, 'aN'), aC: gl.getAttribLocation(PM, 'aC') };
const SLOC = { aP: gl.getAttribLocation(PS, 'aP') };
const U = {}; ['uGfx', 'uVP', 'uSVP', 'uSM', 'uL', 'uEye', 'uFog', 'uFogR', 'uT', 'uPl', 'uGR', 'uLv', 'uShadowOn', 'uSunC', 'uAmbC', 'uTint', 'uNight', 'uLamp', 'uFade', 'uWin'].forEach(k => U[k] = gl.getUniformLocation(PM, k));
const SU = { uSVP: gl.getUniformLocation(PS, 'uSVP') };

function upload(B, dyn) {
  const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(B.buf, 0, B.n * 20), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  return { vbo, n: B.n };
}
const meshes = [];
let totalV = 0;
await LOADY(84, 'Acendendo os postes');   // tela de carregamento: atualiza e deixa a tela respirar
for (const c of chunks.values()) {
  const f = c.B.f, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < c.B.n; i++) { const o = i * 5; for (let k = 0; k < 3; k++) { const v = f[o + k]; if (v < bb[k]) bb[k] = v; if (v > bb[3 + k]) bb[3 + k] = v; } }
  meshes.push({ m: upload(c.B), cx: c.cx, cz: c.cz, bb }); totalV += c.B.n; c.B = null;
}
for (const c of chunksD.values()) {   // detalhes das casas: só perto (DET_R) e fora da sombra
  if (!c.B.n) continue;
  const f = c.B.f, bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < c.B.n; i++) { const o = i * 5; for (let k = 0; k < 3; k++) { const v = f[o + k]; if (v < bb[k]) bb[k] = v; if (v > bb[3 + k]) bb[3 + k] = v; } }
  meshes.push({ m: upload(c.B), cx: c.cx, cz: c.cz, bb, det: true }); totalV += c.B.n; c.B = null;
}
// frustum test: a box is hidden only if all 8 corners are outside the same clip plane
function boxVisible(M, bb) {
  let out = [0, 0, 0, 0, 0];
  for (let i = 0; i < 8; i++) {
    const x = bb[i & 1 ? 3 : 0], y = bb[i & 2 ? 4 : 1], z = bb[i & 4 ? 5 : 2];
    const cx = M[0] * x + M[4] * y + M[8] * z + M[12], cy = M[1] * x + M[5] * y + M[9] * z + M[13], cw = M[3] * x + M[7] * y + M[11] * z + M[15];
    if (cx < -cw) out[0]++; if (cx > cw) out[1]++; if (cy < -cw) out[2]++; if (cy > cw) out[3]++; if (cw < 0.1) out[4]++;
  }
  return !out.some(n => n === 8);
}
const groundM = upload(ground), farM = upload(farB);
totalV += ground.n + farB.n;
const dynB = new Builder(1 << 14); const dynVBO = gl.createBuffer();
const skyMB = new Builder(1 << 12); const skyMVBO = gl.createBuffer();   // mensagem do criador (sem sombra)

function bindMain(m) {
  gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
  gl.vertexAttribPointer(LOC.aP, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(LOC.aN, 3, gl.BYTE, true, 20, 12);
  gl.vertexAttribPointer(LOC.aC, 4, gl.UNSIGNED_BYTE, true, 20, 16);
}
function bindShadow(m) { gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo); gl.vertexAttribPointer(SLOC.aP, 3, gl.FLOAT, false, 20, 0); }

// shadow map
const SMS = 2048;
const GFX_NOVO = !/[?&]grafico=antigo/.test(location.search);   // gráfico novo (sombra azulada, sol quente, luz rebatida); ?grafico=antigo mostra o de antes
const smTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SMS, SMS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
const smFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, smFB);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smTex, 0);
const smRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, smRB); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SMS, SMS);
gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smRB);
const shadowOK = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

// ---------------- matrices ----------------
function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function ortho(l, r, b, t, n, f) { const o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
function lookAt(e, c, up) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  const o = new Float32Array(16);
  o[0] = xx; o[1] = yx; o[2] = zx; o[4] = xy; o[5] = yy; o[6] = zy; o[8] = xz; o[9] = yz; o[10] = zz;
  o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
  return o;
}
function xform(m, p) { const x = p[0], y = p[1], z = p[2]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; }

// ---------------- game state ----------------

const FOG = [0.72, 0.82, 0.90];
// ---------------- dia e noite ----------------
const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sstepC = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function skyState() {
  const c = gameClock(), h = c.h;
  const f = (h - 6) / 12;                                 // 0 = nascer (06:00), 1 = pôr (18:00)
  const e = -0.14 + Math.sin(Math.PI * f) * 1.38;          // altura do sol: sai de trás do pico e volta para trás dele
  const az = PEAK_A + 0.45 * Math.sin(2 * Math.PI * f);
  const sunDir = [Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)];
  const g = ((h - 18 + 24) % 24) / 12, me = -0.1 + Math.sin(Math.PI * Math.min(1, g)) * 0.95, maz = PEAK_A + Math.PI + 0.3 * Math.sin(2 * Math.PI * g);
  const moonDir = [Math.cos(me) * Math.cos(maz), Math.sin(me), Math.cos(me) * Math.sin(maz)];
  const day = sstepC(-0.12, 0.22, e), gold = (1 - sstepC(0.05, 0.4, e)) * sstepC(-0.16, 0.02, e);   // dia e "hora dourada"
  const night = 1 - day;
  const lightDir = day > 0.35 || me < 0.05 ? (e > 0.04 ? sunDir : [sunDir[0], 0.05, sunDir[2]]) : moonDir;
  const sunC = mixv(mixv([0.72, 0.68, 0.58], [0.72, 0.5, 0.32], gold), [0.17, 0.2, 0.3], night);
  const ambC = mixv(mixv([1, 1, 1], [1.02, 0.86, 0.8], gold), [0.6, 0.66, 0.92], night);
  const fog = mixv(mixv(FOG, [0.94, 0.72, 0.56], gold * 0.9), [0.19, 0.23, 0.36], night);
  const tint = mixv(mixv([1, 1, 1], [0.95, 0.72, 0.62], gold), [0.38, 0.44, 0.62], night);
  return wxSky({ h, e, sunDir, moonDir, lightDir, sunC, ambC, fog, tint, night, gold, shadowK: day > 0.35 ? 1 : (me > 0.1 ? 0.6 : 0) });
}
function drawSky(B, eye, S) {   // sol, lua, estrelas e luz dos postes
  const disc = (dir, dist, r, col, segs) => {
    const c = [eye[0] + dir[0] * dist, eye[1] + dir[1] * dist, eye[2] + dir[2] * dist];
    let rt = [-dir[2], 0, dir[0]]; const rl = Math.hypot(rt[0], rt[2]) || 1; rt = [rt[0] / rl, 0, rt[2] / rl];
    const up = [rt[1] * dir[2] - rt[2] * dir[1], rt[2] * dir[0] - rt[0] * dir[2], rt[0] * dir[1] - rt[1] * dir[0]];
    for (let k = 0; k < segs; k++) {
      const a0 = k / segs * Math.PI * 2, a1 = (k + 1) / segs * Math.PI * 2;
      const p = a => [c[0] + (rt[0] * Math.cos(a) + up[0] * Math.sin(a)) * r, c[1] + (rt[1] * Math.cos(a) + up[1] * Math.sin(a)) * r, c[2] + (rt[2] * Math.cos(a) + up[2] * Math.sin(a)) * r];
      B.tri(c, p(a0), p(a1), [-dir[0], -dir[1], -dir[2]], col, F_GLOW);
    }
  };
  const cl = S.cloud || 0;
  if (S.e > -0.25 && cl < 0.6) disc(S.sunDir, 2250, 62, mixv([255, 246, 205], [255, 170, 80], S.gold).map(Math.round), 12);
  if (S.night > 0.05 && cl < 0.7) {
    const mf = S.night * (1 - cl);
    disc(S.moonDir, 2200, 44, [Math.round(150 + 90 * mf), Math.round(155 + 90 * mf), Math.round(170 + 85 * mf)], 10);
    if (mf > 0.3) { let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 90; k++) { const a = rnd() * Math.PI * 2, el = 0.12 + rnd() * 1.3, d = [Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)], b = Math.round(120 + 135 * mf * (0.5 + 0.5 * rnd())); disc(d, 2150, 4 + rnd() * 3, [b, b, Math.min(255, b + 10)], 4); } }
  }
}
function lampState(S, cx, cz) {   // os 8 postes de luz mais próximos acendem a rua em volta
  const out = new Float32Array(32); if (S.night < 0.01) return out;
  const L = []; for (const p of PROPS) if (p.k === 'luminaria' || p.k === 'poste') L.push(p);
  L.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
  for (let i = 0; i < Math.min(8, L.length); i++) { const p = L[i], T = frame(p.x, surfAt(p.x, p.z), p.z, p.a), q = p.k === 'poste' ? P(T, 2.7, 7.2, 0) : P(T, 1.75, 6.3, 0); out.set([q[0], q[1], q[2], 1.0], i * 4); }
  return out;
}
const player = { x: W.spawn[0], z: W.spawn[1], a: 0, va: 0, walk: 0, speed: 0, car: false, cv: 0, jy: 0, jv: 0, jt: 0, land: 0 };
// volta para onde estava quando saiu do jogo (posição, direção e se estava de bicicleta)
let POS_RESTORED = false;
function restorePos(s) { try {
  if (s && isFinite(s.x) && isFinite(s.z) && (inSerrinha(s.x, s.z) || (s.x > EX0 + 4 && s.x < EX1 - 4 && s.z > EZ0 + 4 && s.z < EZ1 - 4))) {
    let fx = s.x, fz = s.z, ok = freeAt(fx, fz, 0.35);   // se o lugar ficou ocupado (portão fechado, gente sentada...), procura um livre ao lado
    for (let r = 0.6; r < 8 && !ok; r += 0.6) for (let k = 0; k < 12 && !ok; k++) { const t = k / 12 * Math.PI * 2; if (freeAt(s.x + Math.cos(t) * r, s.z + Math.sin(t) * r, 0.35)) { fx = s.x + Math.cos(t) * r; fz = s.z + Math.sin(t) * r; ok = true; } }
    if (ok) {
    player.x = fx; player.z = fz; player.a = isFinite(s.a) ? s.a : 0; POS_RESTORED = true; if (s.car) setTimeout(() => { if (!player.car) toggleCar(); }, 0); } } } catch (e) {} }
restorePos((() => { try { return JSON.parse(localStorage.getItem('mdc_pos') || 'null'); } catch (e) { return null; } })());
window.__posRestore = restorePos;
function savePos() {
  if (window.__hunt && window.__hunt.active && window.__hunt.active()) return;   // no esconde-esconde a posição é da partida, não do passeio
  const x = player.sit ? player.sit.sx : player.x, z = player.sit ? player.sit.sz : player.z;
  if (player.onBus) return;   // no meio da viagem de ônibus não salva
  try { localStorage.setItem('mdc_pos', JSON.stringify({ x: +x.toFixed(2), z: +z.toFixed(2), a: +player.a.toFixed(3), car: player.car ? 1 : 0, t: Date.now() })); } catch (e) {}
}
window.__savePos = () => { const lb = document.getElementById('lobby'); if (!lb || lb.style.display === 'none') savePos(); };
setInterval(() => { const lb = document.getElementById('lobby'); if (!lb || lb.style.display === 'none') savePos(); }, 3000);
addEventListener('pagehide', () => { const lb = document.getElementById('lobby'); if (!lb || lb.style.display === 'none') savePos(); });
document.addEventListener('visibilitychange', () => { const lb = document.getElementById('lobby'); if (document.hidden && (!lb || lb.style.display === 'none')) savePos(); });
// face along the road at spawn
{
  let best = 1e9, ang = 0;
  for (const s of SEGS) { const d = segDist(player.x, player.z, s); if (d < best) { best = d; ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); } }
  if (!POS_RESTORED) player.a = ang;
}
let camY = groundAt(player.x, player.z);
const cam = { yaw: 0, pitch: 0.62, dist: 24, tyaw: 0, follow: 0, fp: false };
// primeira pessoa (V / botão 👁) — vale para todos os modos
function setFP(on) {
  cam.fp = !!on;
  document.body.classList.toggle('fp', cam.fp);
  if (cam.fp) { cam.pitch = 0.05; } else { cam.pitch = Math.max(0.12, cam.pitch); if (document.pointerLockElement) document.exitPointerLock(); }
  const b = document.getElementById('btnView'); if (b) { b.classList.toggle('on', cam.fp); b.innerHTML = cam.fp ? '👁<span>1ª PESSOA</span>' : '👁<span>3ª PESSOA</span>'; }
  try { localStorage.setItem('mdc_fp', cam.fp ? '1' : '0'); } catch (e) {}
}
cam.yaw = Math.atan2(-Math.cos(player.a), -Math.sin(player.a));
let pixel = (() => { try { const v = parseFloat(localStorage.getItem('mdc_px')); if (v) return v; } catch (e) {} return matchMedia('(pointer:coarse)').matches ? 2 : 3; })(), shadowsOn = shadowOK;
// modo leve (celular fraco) e preferências dos controles, guardados no aparelho
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
let LITE = lsGet('mdc_lite', '0') === '1', CTL = parseFloat(lsGet('mdc_ctl', '1')) || 1;
if (LITE) shadowsOn = false;
document.documentElement.style.setProperty('--ctl', CTL); if (lsGet('mdc_jump', '1') === '0') document.body.classList.add('nojump'); if (lsGet('mdc_hud', '1') === '0') document.body.classList.add('nohud');   // celular começa mais nítido
const keys = {};
function segDist(x, z, s) {
  const ax = s.a[0], az = s.a[1], dx = s.b[0] - ax, dz = s.b[1] - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  return Math.hypot(x - (ax + t * dx), z - (az + t * dz));
}

// moving cars: andam pela malha de ruas fazendo circuitos (só em ruas que não são sem saída)
const traffic = [];
const RNET = (() => {
  const nodes = new Map(), key = p => Math.round(p[0]) + ',' + Math.round(p[1]);
  const node = p => { const k = key(p); let n = nodes.get(k); if (!n) { n = { x: p[0], z: p[1], e: [] }; nodes.set(k, n); } return n; };
  for (const r of W.roads) {
    if (!(r.t === 'residential' || r.t === 'secondary' || r.t === 'living_street' || r.t === 'tertiary' || r.t === 'unclassified') || r.dirt) continue;
    for (let i = 0; i < r.pts.length - 1; i++) { const a = node(r.pts[i]), b = node(r.pts[i + 1]); if (a === b || a.e.some(e => e.n === b)) continue; const L = Math.hypot(a.x - b.x, a.z - b.z), h = r.h, t = r.t; a.e.push({ n: b, L, h, t }); b.e.push({ n: a, L, h, t }); }
  }
  // tira as ruas sem saída (núcleo de grau 2): os carros só circulam onde dá para fazer a volta completa
  let changed = true; const live = new Set(nodes.values());
  while (changed) { changed = false; for (const n of live) { const deg = n.e.filter(e => live.has(e.n)).length; if (deg < 2) { live.delete(n); changed = true; } } }
  for (const n of live) n.e = n.e.filter(e => live.has(e.n));
  const arr = [...live]; arr.forEach((n, i) => n.i = i); return arr;
})();
function carChoose(c, rc) {   // qual rua o carro vai pegar no próximo cruzamento (a mesma conta em todos os aparelhos)
  const n = c.b, opts = n.e.filter(e => e.n !== c.a);
  const ain = Math.atan2(c.b.z - c.a.z, c.b.x - c.a.x);
  const w = opts.map(e => { let tr = Math.atan2(e.n.z - n.z, e.n.x - n.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; return Math.abs(tr) < 0.35 ? 3 : Math.abs(tr) < 2.4 ? 1 : 0.05; });
  let sum = w.reduce((p, q) => p + q, 0), k = srand(c.id * 131 + 7, rc) * sum, e = opts[0];
  for (let i = 0; i < opts.length; i++) { k -= w[i]; if (k <= 0) { e = opts[i]; break; } }
  return e || n.e[0];
}
function carNext(c) {   // escolhe a próxima rua no cruzamento (sem voltar pela mesma)
  c.rc = (c.rc | 0) + 1; const n = c.b, e = carChoose(c, c.rc);
  c.a = n; c.b = e.n; c.L = e.L; c.h = e.h; c.t = e.t; c.s = 0;
}
// vez no cruzamento: quem chega primeiro passa; só entram juntos carros que não se cruzam (mesma entrada, ou retos em sentidos opostos);
// e ninguém entra no cruzamento se a rua de saída estiver parada logo depois dele (não fecha o cruzamento)
const XBOX = 7, XAPP = 15;
function xCompat(a, b) { return (a.xf === b.xf) || (a.xf === b.xt && a.xt === b.xf && a.xs && b.xs); }
function trafficJunctions(dt) {
  const Q = new Map();
  for (const c of traffic) {
    if (c.off) { if (c.xn) { c.xn = null; c.xg = false; } continue; }
    if (c.xn && c.xg && !(c.b === c.xn || (c.a === c.xn && c.s < XBOX))) { c.xn = null; c.xg = false; }   // saiu do cruzamento
    if (c.xn && !c.xg && c.b !== c.xn) { c.xn = null; }
    const n = c.b, left = c.L - c.s;
    if (!c.xn && n.e.length >= 3 && left < XAPP) {   // chegando num cruzamento: entra na fila
      const e = carChoose(c, (c.rc | 0) + 1); let tr = Math.atan2(e.n.z - n.z, e.n.x - n.x) - Math.atan2(n.z - c.a.z, n.x - c.a.x); while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI;
      c.xn = n; c.xg = false; c.xf = c.a; c.xt = e.n; c.xs = Math.abs(tr) < 0.45; c.xT = performance.now() + left * 10; c.xe = e; }
    if (c.xn) { let q = Q.get(c.xn); if (!q) Q.set(c.xn, q = []); q.push(c); }
  }
  for (const [n, q] of Q) {
    const hold = q.filter(c => c.xg); q.sort((a, b) => a.xT - b.xT);
    for (const c of q) { if (c.xg) continue;
      if (c.b === n && c.L - c.s < XBOX + 1) { c.xg = true; hold.push(c); continue; }   // já está dentro (chegou de repente): termina de passar
      if (!hold.every(h => xCompat(c, h))) break;   // fila: espera a vez (sem passar na frente de quem chegou antes)
      const jam = traffic.some(o => o !== c && !o.off && o.a === n && o.b === c.xt && o.s < 8 && o.v < 1.5);   // saída entupida: não entra
      if (jam) break;
      c.xg = true; hold.push(c); }
  }
}
{
  const r = rngFor(3, 1, 4);
  if (RNET.length) for (let i = 0, tries = 0; i < 34 && tries < 400; tries++) {
    const a = RNET[Math.floor(r() * RNET.length)], e = a.e[Math.floor(r() * a.e.length)], s0 = r() * e.L, f = s0 / (e.L || 1);
    const px = a.x + (e.n.x - a.x) * f, pz = a.z + (e.n.z - a.z) * f;
    if (traffic.some(c => { const g = Math.min(1, c.s / (c.L || 1)); return Math.hypot(c.a.x + (c.b.x - c.a.x) * g - px, c.a.z + (c.b.z - c.a.z) * g - pz) < 9; })) continue;   // não nasce em cima de outro carro
    traffic.push({ id: i++, rc: 0, a, b: e.n, L: e.L, h: e.h, t: e.t, s: s0, vmax0: e.t === 'secondary' ? 11 + r() * 5 : 6 + r() * 4, v: 0, col: jit(pick(CARS, r), r, 0.05), x: 0, z: 0, a_: 0, ad: null });
  }
}
// quantos carros estão rodando conforme a hora do jogo: cheio de dia, menos à noite, quase nenhum de madrugada
function trafficFrac(h) {
  const pts = [[0, 0.12], [4, 0.08], [5.5, 0.25], [7, 1], [9, 0.85], [17, 0.9], [18.5, 1], [20, 0.6], [22, 0.3], [24, 0.12]];
  for (let i = 1; i < pts.length; i++) if (h <= pts[i][0]) { const [a, fa] = pts[i - 1], [b, fb] = pts[i]; return fa + (fb - fa) * (h - a) / (b - a); }
  return 0.12;
}
function trafficActive(now) {   // cada carro tem a sua "vez" fixa (todos os jogadores veem os mesmos); só some/aparece longe de quem está olhando
  const SK = window.__sky; if (!SK) return; const f = trafficFrac(SK.h);
  for (const c of traffic) { const want = ((c.id * 0.6180339887) % 1) < f;
    if (c.off === undefined) { c.off = !want; continue; }
    if (want === !c.off) continue;
    if (Math.hypot(c.x - player.x, c.z - player.z) > 75) c.off = !want; }
}
function placeCar(c) {
  const ax = c.a.x, az = c.a.z, bx = c.b.x, bz = c.b.z, t = Math.min(1, c.s / (c.L || 1));
  const fx = (bx - ax) / (c.L || 1), fz = (bz - az) / (c.L || 1), off = Math.min(1.7, Math.max(1.1, c.h * 0.42));
  c.x = ax + (bx - ax) * t - fz * off; c.z = az + (bz - az) * t + fx * off;
  const ta = Math.atan2(fz, fx); if (c.ad === null) c.ad = ta;
  let d = ta - c.ad; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; c.ad += d * 0.25;
  c.a_ = c.ad;
}

// ---------------- input ----------------
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (document.getElementById('lobby').style.display !== 'none') return;
  if (typeof VHS !== 'undefined' && VHS.open) return;
  if (typeof PH !== 'undefined' && PH.open) return;
  if (e.code === 'KeyB' && typeof albumToggle !== 'undefined') { albumToggle(); return; }
  if (e.code === 'KeyE' && !e.repeat && typeof bolaKey !== 'undefined') { bolaKey(true); }
  if (e.code === 'KeyQ' && typeof bolaDrop !== 'undefined' && BOLA.held) { bolaDrop(); }
  if (typeof ALBUM !== 'undefined' && ALBUM.open) return;
  if (e.code === 'KeyF' && typeof VHS !== 'undefined' && VHS.near) { vhsOpen(VHS.cur); return; }
  if (e.code === 'KeyF' && typeof PH !== 'undefined' && PH.near) { photoOpen(); return; }
  if (e.code === 'KeyC' && typeof PET !== 'undefined' && PET.target) { petNow(); return; }
  if (e.code === 'KeyX' && SEAT_NEAR) { benchSit(); return; }
  if (e.code === 'KeyX' && BUS.near && !BUS.trip) { busGo(); return; }
  if (e.code === 'Enter' && window.__net && window.__net.online) { e.preventDefault(); window.__net.openChat(); return; }
  if (!e.repeat && window.__hunt && window.__hunt.key(e.code)) { e.preventDefault(); return; }
  keys[e.code] = true;
  if ((e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') && !e.repeat) { doEmote(['acenar', 'rir', 'dancar', 'salve'][+e.code.slice(5) - 1]); return; }
  if (e.code === 'KeyC') toggleCar();
  if (e.code === 'Space' && !e.repeat) { if (player.car) bikeBell(); else playerJump(); }
  if (e.code === 'KeyV') setFP(!cam.fp);
  if (e.code === 'KeyP') { pixel = pixel === 2 ? 3 : pixel === 3 ? 4 : 2; try { localStorage.setItem('mdc_px', String(pixel)); } catch (er) {} resize(); }
  if (e.code === 'KeyM') document.getElementById('mini').classList.toggle('big');
  if (e.code === 'KeyH') document.getElementById('help').classList.toggle('hide');
  if (e.code === 'KeyL') shadowsOn = !shadowsOn && shadowOK && !LITE;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyE' && typeof bolaKey !== 'undefined') bolaKey(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') return; hideHelpSoon();
  if (cam.fp) {
    if (document.pointerLockElement !== cv) { try { cv.requestPointerLock(); } catch (er) {} }
    else if (e.button === 0 && window.__hunt && window.__hunt.active()) window.__hunt.key('Space');
    return;
  }
  drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId);
});
document.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== cv) return;
  cam.yaw -= e.movementX * 0.0035; cam.pitch = Math.max(-1.35, Math.min(1.45, cam.pitch + e.movementY * 0.0035)); cam.follow = 1.5;
});
cv.addEventListener('pointermove', e => { if (!drag) return; cam.yaw -= (e.clientX - drag.x) * 0.006; cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, Math.min(1.45, cam.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; cam.follow = 1.5; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (cam.fp) { if (e.deltaY > 0) { setFP(false); cam.dist = 7.5; } return; } if (e.deltaY < 0 && cam.dist <= 7.05) { cam.zin = (cam.zin || 0) - e.deltaY; if (cam.zin > 120) { cam.zin = 0; setFP(true); } return; } cam.zin = 0; cam.dist = Math.max(7, Math.min(260, cam.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });   // zoom: aproximar ao máximo entra em 1ª pessoa
function toggleCar() {
  if (window.__hunt && window.__hunt.active() && !player.car) return;   // sem bicicleta no esconde-esconde
  if (!player.car && (player.jy > 0 || player.sit)) return;
  if (player.car) { // step out to the side
    const sx = player.x - Math.sin(player.a) * 0.8, sz = player.z + Math.cos(player.a) * 0.8;
    if (freeAt(sx, sz, 0.35) && Math.abs(floorAt(sx, sz) - floorAt(player.x, player.z)) < 0.45) { player.x = sx; player.z = sz; }
    player.car = false; player.cv = 0;
  } else { player.car = true; player.cv = 0; }
  document.getElementById('btnCar').classList.toggle('on', player.car);
}
// touch controls
const joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, look = { id: null, x: 0, y: 0 };
const pinch = {}; window.__touch = { joy, look, pinch }; window.__houses = W.houses; window.__gates2 = GATES2; window.__divisa = DIVISA; window.__lmlots = LM_LOTS;
const jEl = document.getElementById('joy'), jKnob = document.getElementById('knob');
cv.addEventListener('touchstart', e => {
  hideHelpSoon();
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id || t.identifier === look.id || t.identifier === pinch.id2) continue;
    // pinça (zoom) só na metade direita da tela: o dedo que gira a câmera + um segundo dedo, ambos à direita
    if (look.id !== null && t.clientX >= innerWidth * 0.5 && look.x >= innerWidth * 0.5 && pinch.id2 == null) { pinch.d = null; pinch.id2 = t.identifier; pinch.zin = 1; continue; }
    if (t.clientX < innerWidth * 0.45 && joy.id === null) { joy.t0 = performance.now(); joy.id = t.identifier; joy.x = t.clientX; joy.y = t.clientY; joy.dx = joy.dy = 0; jEl.style.left = (t.clientX - 70) + 'px'; jEl.style.top = (t.clientY - 70) + 'px'; jEl.classList.remove('run'); jEl.style.display = 'block'; jKnob.style.transform = 'translate(0px,0px)'; }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }

  }
  e.preventDefault();
}, { passive: false });
cv.addEventListener('touchmove', e => {
  for (const t of e.touches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.x, dy = t.clientY - joy.y; const l = Math.hypot(dx, dy); const R = 60 * CTL; if (l > R) { dx *= R / l; dy *= R / l; } joy.dx = dx / R; joy.dy = dy / R; jKnob.style.transform = `translate(${dx / CTL}px,${dy / CTL}px)`; jEl.classList.toggle('run', Math.hypot(joy.dx, joy.dy) > 0.82); }
    else if (t.identifier === look.id) {
      const t2 = [...e.touches].find(q => q.identifier === pinch.id2);
      if (t2) { const d = Math.hypot(t.clientX - t2.clientX, t.clientY - t2.clientY); if (pinch.d) { if (cam.fp) { if (d < pinch.d * 0.75) { setFP(false); cam.dist = 7.5; pinch.d = d; } } else { const nd = cam.dist * pinch.d / d; if (nd < 7 && cam.dist <= 7.05) { pinch.zin = (pinch.zin || 1) * d / pinch.d; if (pinch.zin > 1.35) { pinch.zin = 1; setFP(true); } } else pinch.zin = 1; cam.dist = Math.max(7, Math.min(260, nd)); } } if (!cam.fp || !pinch.d) pinch.d = d; }
      else { cam.yaw -= (t.clientX - look.x) * 0.008; cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, Math.min(1.45, cam.pitch + (t.clientY - look.y) * 0.006)); cam.follow = 1.5; }
      look.x = t.clientX; look.y = t.clientY;
    }
  }
  e.preventDefault();
}, { passive: false });
cv.addEventListener('touchend', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.dx = joy.dy = 0; jEl.style.display = 'none'; }
    if (t.identifier === look.id) look.id = null;
    if (t.identifier === pinch.id2) pinch.id2 = null;
  }
});
document.getElementById('btnCar').addEventListener('click', toggleCar);
// pulo: baixo (~60 cm), não atravessa muros; não pula dirigindo nem sentado
const JUMP_V = 4.1, JUMP_G = 14;
function playerJump() {
  if (player.car || player.sit || player.jy > 0.001 || player.jv > 0) return;
  player.jv = JUMP_V; player.jt = Date.now() + CLOCK_OFF; if (window.__net) window.__net.force = true;
}
function jumpArc(tSec) { return tSec > 0 && tSec < 2 * JUMP_V / JUMP_G ? JUMP_V * tSec - 0.5 * JUMP_G * tSec * tSec : 0; }
{ const bb = document.getElementById('btnBell'); if (bb) bb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ambInit(); bikeBell(); }); }
{ const be = document.getElementById('btnEmo'), bar = document.getElementById('emoBar');
  if (be && bar) {
    be.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const r = be.getBoundingClientRect(); bar.style.right = Math.round(innerWidth - r.left + 8) + 'px'; bar.style.bottom = Math.round(innerHeight - r.bottom - 6) + 'px'; bar.classList.toggle('on'); });
    bar.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('button'); if (b) doEmote(b.dataset.emo); });
    addEventListener('pointerdown', e => { if (bar.classList.contains('on') && !bar.contains(e.target) && e.target !== be) bar.classList.remove('on'); });
  }
}
{ const bj = document.getElementById('btnJump'); if (bj) bj.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); playerJump(); }); }

try { if (localStorage.getItem('mdc_fp') === '1') setTimeout(() => setFP(true), 0); } catch (e) {}
{ const m = document.getElementById('mini'); m.addEventListener('click', e => { e.stopPropagation(); m.classList.toggle('big'); }); m.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
// engrenagem: configurações (gráfico)
{ const G = document.getElementById('gearPanel'), btn = document.getElementById('btnGear');
  const mark = () => { G.querySelectorAll('[data-px]').forEach(b => b.classList.toggle('sel', +b.dataset.px === pixel));
    G.querySelectorAll('[data-lite]').forEach(b => b.classList.toggle('sel', (b.dataset.lite === '1') === LITE));
    G.querySelectorAll('[data-ctl]').forEach(b => b.classList.toggle('sel', +b.dataset.ctl === CTL));
    G.querySelectorAll('[data-jump]').forEach(b => b.classList.toggle('sel', (b.dataset.jump === '1') !== document.body.classList.contains('nojump')));
    G.querySelectorAll('[data-hud]').forEach(b => b.classList.toggle('sel', (b.dataset.hud === '1') !== document.body.classList.contains('nohud')));
    G.querySelectorAll('[data-grass]').forEach(b => b.classList.toggle('sel', +b.dataset.grass === (window.__grass ? window.__grass.lv() : 2)));
    const vr = document.getElementById('cfgVol'), vv = document.getElementById('volVal'); if (vr) { vr.value = Math.round(VOL * 100); vv.textContent = Math.round(VOL * 100) + '%'; } };
  { const vr = document.getElementById('cfgVol');   // volume geral: muda na hora enquanto arrasta
    if (vr) { vr.addEventListener('input', () => { ambInit(); volSet(+vr.value / 100); document.getElementById('volVal').textContent = vr.value + '%'; });
      vr.addEventListener('keydown', e => e.stopPropagation()); vr.addEventListener('pointerdown', e => e.stopPropagation()); } }
  window.__setLite = v => { LITE = !!v; lsSet('mdc_lite', LITE ? 1 : 0); shadowsOn = shadowOK && !LITE; resize(); mark(); };
  G.querySelectorAll('[data-lite]').forEach(b => b.addEventListener('click', () => window.__setLite(b.dataset.lite === '1')));
  G.querySelectorAll('[data-ctl]').forEach(b => b.addEventListener('click', () => { CTL = +b.dataset.ctl; lsSet('mdc_ctl', CTL); document.documentElement.style.setProperty('--ctl', CTL); mark(); }));
  G.querySelectorAll('[data-hud]').forEach(b => b.addEventListener('click', () => { document.body.classList.toggle('nohud', b.dataset.hud === '0'); lsSet('mdc_hud', b.dataset.hud); mark(); }));
  G.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => { document.body.classList.toggle('nojump', b.dataset.jump === '0'); lsSet('mdc_jump', b.dataset.jump); mark(); }));
  { const box = document.getElementById('cloudBox'), C = () => window.__net && window.__net.cloud;
    if (box) box.addEventListener('click', e => { const b = e.target.closest('[data-cl]'); if (!b || !C()) return; e.stopPropagation(); const k = b.dataset.cl;
      if (k === 'google') C().google(); else if (k === 'new') C().newCode(); else if (k === 'off') C().off();
      else if (k === 'use') { box.classList.toggle('using'); if (box.classList.contains('using')) document.getElementById('cloudCode').focus(); }
      else if (k === 'go') { C().useCode(document.getElementById('cloudCode').value).then(() => { if (C().mode === 'code') box.classList.remove('using'); }); } });
    const ci = document.getElementById('cloudCode'); if (ci) ci.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') box.querySelector('[data-cl=go]').click(); });
  }
  G.querySelectorAll('[data-grass]').forEach(b => b.addEventListener('click', () => { if (window.__grass) window.__grass.set(+b.dataset.grass); mark(); }));
  btn.addEventListener('click', e => { e.stopPropagation(); G.classList.toggle('on'); mark(); if (window.__net && window.__net.cloud) window.__net.cloud.ui(); });
  document.getElementById('gearClose').addEventListener('click', () => G.classList.remove('on'));
  G.querySelectorAll('[data-px]').forEach(b => b.addEventListener('click', () => { pixel = +b.dataset.px; try { localStorage.setItem('mdc_px', String(pixel)); } catch (e) {} resize(); mark(); }));
  for (const el of [btn, G]) el.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
{ if (matchMedia('(pointer:coarse)').matches) document.getElementById('online').appendChild(document.getElementById('btnGear')); }   // celular: engrenagem ao lado do botão ENTRAR
let helpTimer = null;
function hideHelpSoon() { if (helpTimer) return; helpTimer = setTimeout(() => document.getElementById('help').classList.add('hide'), 6000); }

// ---------------- minimap ----------------
const mini = document.getElementById('mini'), mctx = mini.getContext('2d');
const MMW = 1000, MMH = Math.round(1000 * (EZ1 - EZ0) / (EX1 - EX0));
mini.width = MMW; mini.height = MMH;
const mapImg = document.createElement('canvas'); mapImg.width = MMW; mapImg.height = MMH;
{
  const g = mapImg.getContext('2d'), s = MMW / (EX1 - EX0);
  g.fillStyle = '#6fa64a'; g.fillRect(0, 0, MMW, MMH);
  g.setTransform(s, 0, 0, s, -EX0 * s, -EZ0 * s);
  const fillA = (a, c) => { g.fillStyle = c; g.beginPath(); a.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  for (const a of W.areas) fillA(a, { water: '#2f78b8', wood: '#3f7a37', park: '#86bd60', pitch: '#4ea64b', uni: '#c9c3b6', building: '#d9d2c3', grass: '#7db556', island: '#7db556', strip: '#4f8f3e' }[a.t]);
  for (const C of [W.creek, W.creek2]) if (C) { g.strokeStyle = '#3a7fb0'; g.lineWidth = 3; g.beginPath(); C.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  { // hillshade from the real elevation
    const hc = document.createElement('canvas'); hc.width = LW; hc.height = LH;
    const hx = hc.getContext('2d'), im = hx.createImageData(LW, LH);
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const dx = (LAT[j * LW + Math.min(LW - 1, i + 1)] - LAT[j * LW + Math.max(0, i - 1)]) / (2 * TS) * 3;
      const dz = (LAT[Math.min(LH - 1, j + 1) * LW + i] - LAT[Math.max(0, j - 1) * LW + i]) / (2 * TS) * 3;
      const l = Math.hypot(dx, 1, dz), sh = Math.max(0, (dx * 0.6 + 1 * 0.7 + dz * 0.4) / l);
      const hh = (LAT[j * LW + i] - 0) / 46, v = Math.round(255 * Math.min(1, 0.55 + sh * 0.55)) - Math.round((1 - hh) * 20);
      const o = (j * LW + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    hx.putImageData(im, 0, 0);
    g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true;
    g.drawImage(hc, EX0, EZ0, (LW - 1) * TS, (LH - 1) * TS); g.restore();
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const r of W.roads) { g.strokeStyle = r.t === 'footway' ? '#c79e72' : '#e8e4da'; g.lineWidth = (r.h + r.sw) * 2; g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  for (const r of W.roads) { if (r.t === 'footway') continue; g.strokeStyle = r.dirt ? '#a77b52' : (r.t === 'secondary' ? '#f2c94c' : '#4a4b55'); g.lineWidth = r.h * 2; g.beginPath(); r.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  g.fillStyle = '#c4573a';
  for (const h of W.houses) { const T = frame(h[0], 0, h[1], h[4]); const a = P(T, -h[2] / 2, 0, -h[3] / 2), b = P(T, h[2] / 2, 0, -h[3] / 2), c = P(T, h[2] / 2, 0, h[3] / 2), d = P(T, -h[2] / 2, 0, h[3] / 2); g.beginPath(); g.moveTo(a[0], a[2]); g.lineTo(b[0], b[2]); g.lineTo(c[0], c[2]); g.lineTo(d[0], d[2]); g.fill(); }
  g.fillStyle = '#56a8d8';
  for (const h of W.houses) if (h[8]) { g.fillRect(h[9] - 2, h[10] - 2, 4, 4); }
  g.fillStyle = '#2a5a2a';
  for (const t of W.trees) if ((t[0] * 7 + t[1] * 3) % 3 < 1) g.fillRect(t[0] - 1.2, t[1] - 1.2, 2.4, 2.4);
}
function drawMini() {
  mctx.drawImage(mapImg, 0, 0);
  const s = MMW / (EX1 - EX0), x = (player.x - EX0) * s, z = (player.z - EZ0) * s;
  // view cone
  mctx.save(); mctx.translate(x, z);
  mctx.fillStyle = 'rgba(255,255,255,0.25)';
  const fa = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw));
  mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, 90, fa - 0.45, fa + 0.45); mctx.closePath(); mctx.fill();
  mctx.rotate(player.a);
  mctx.fillStyle = '#ffffff'; mctx.strokeStyle = '#000'; mctx.lineWidth = 6;
  mctx.beginPath(); mctx.moveTo(26, 0); mctx.lineTo(-16, 15); mctx.lineTo(-8, 0); mctx.lineTo(-16, -15); mctx.closePath(); mctx.stroke(); mctx.fill();
  mctx.restore();
  if (mini.classList.contains('big')) bigMapOverlay(s);
}
// ---------------- mapa grande: memórias, lugares visitados, amigos online e viagem rápida ----------------
const PLACES = (() => {
  const out = [], lmF = (f, u, v) => { const L = (W.landmarks || []).find(f); return L && L.u ? [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v] : null; }, poi = n => { const p = POIS.find(q => q.n === n); return p ? [p.x, p.z] : null; };
  const add = (n, p) => { if (p) out.push({ n, x: p[0], z: p[1] }); };
  add('Parque Colina', poi('Parque Colina')); add('Campo de futebol', poi('Campo')); add('Igreja', poi('Igreja'));
  add('Padóca', lmF(l => l.type === 'padoca', 20, 2)); add('Casa 116', lmF(l => l.type === 'casa127', 7.5, 1)); add('Casa da Layca', SOB9_FOTOS && SOB9_FOTOS[1]);
  add('Casa da Pantufa', lmF(l => l.id === '389', 8, 2)); add('Portaria (Portela)', poi('Portela')); add('Lago', poi('Lago')); add('Pracinha do alto', [-15.7, 121.9]);
  add('Alto do morro', [-208, 515]); add('AEDB · Dom Bosco', poi('AEDB · Dom Bosco'));
  return out;
})();
const VISIT = { set: (() => { try { return new Set(JSON.parse(lsGet('mdc_visitados', '[]'))); } catch (e) { return new Set(); } })(), t: 0 };
function visitFrame(dt) {   // marca os lugares por onde a pessoa já passou (a viagem rápida só vai para eles)
  if ((VISIT.t += dt) < 1) return; VISIT.t = 0;
  for (const p of PLACES) if (!VISIT.set.has(p.n) && Math.hypot(player.x - p.x, player.z - p.z) < 30) { VISIT.set.add(p.n); lsSet('mdc_visitados', JSON.stringify([...VISIT.set])); if (document.getElementById('mapSide').classList.contains('on')) mapSideRender(); }
}
const jit2 = (k, a) => { const h = Math.sin(k * 91.7 + a * 13.1) * 43758.5; return (h - Math.floor(h)) * 2 - 1; };
function bigMapOverlay(s) {
  const g = mctx, X = x => (x - EX0) * s, Z = z => (z - EZ0) * s, fF = photosFound(), fT = tapesFound();
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const mem = [...PHOTOS.map(o => ({ ok: fF.has(photoId(o)), k: 'f', p: o.pos })), ...VHS.tapes.filter(o => vhsPos(o)).map(o => ({ ok: fT.has(tapeId(o)), k: 'v', p: vhsPos(o) }))];
  mem.forEach(({ ok, k, p }, i) => {
    if (!ok) {   // ainda escondida: um "?" numa região de ~70 m, com o centro deslocado para não entregar o lugar exato
      const cx = X(p[0] + jit2(i, 1) * 22), cz = Z(p[1] + jit2(i, 2) * 22), r = 36 * s;
      g.setLineDash([8, 7]); g.lineWidth = 4; g.strokeStyle = 'rgba(255,216,74,0.9)'; g.fillStyle = 'rgba(255,216,74,0.16)'; g.beginPath(); g.arc(cx, cz, r, 0, Math.PI * 2); g.fill(); g.stroke(); g.setLineDash([]);
      g.font = 'bold 30px monospace'; g.lineWidth = 6; g.strokeStyle = '#0d1018'; g.strokeText('?', cx, cz); g.fillStyle = '#ffd84a'; g.fillText('?', cx, cz); return;
    }
    const x = X(p[0]), z = Z(p[1]);
    if (k === 'f') { g.fillStyle = '#0d1018'; g.fillRect(x - 13, z - 13, 26, 26); g.fillStyle = '#d8b24a'; g.fillRect(x - 10, z - 10, 20, 20); g.fillStyle = '#5a8fc2'; g.fillRect(x - 6, z - 6, 12, 8); g.fillStyle = '#5e9b3b'; g.fillRect(x - 6, z + 2, 12, 4); }
    else { g.fillStyle = '#0d1018'; g.fillRect(x - 15, z - 10, 30, 20); g.fillStyle = '#1b1b1e'; g.fillRect(x - 12, z - 7, 24, 14); g.fillStyle = '#f1ede2'; g.fillRect(x - 10, z - 7, 20, 5); g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(x - 5, z + 3, 3, 0, 7); g.arc(x + 5, z + 3, 3, 0, 7); g.fill(); }
  });
  g.font = 'bold 20px monospace';
  for (const p of PLACES) if (VISIT.set.has(p.n)) { const x = X(p.x), z = Z(p.z); g.fillStyle = '#fff'; g.strokeStyle = '#0d1018'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 7, 0, 7); g.stroke(); g.fill(); g.lineWidth = 5; g.strokeText(p.n, x, z - 20); g.fillText(p.n, x, z - 20); }
  if (window.__net && window.__net.online && window.__net.others) for (const o of window.__net.others.values()) {   // amigos online
    const x = X(o.x), z = Z(o.z); g.fillStyle = '#4fd1ff'; g.strokeStyle = '#0d1018'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 11, 0, 7); g.stroke(); g.fill();
    g.font = 'bold 22px monospace'; g.lineWidth = 6; g.strokeText(o.n || '?', x, z - 24); g.fillStyle = '#bff0ff'; g.fillText(o.n || '?', x, z - 24);
  }
  g.restore();
}
function travelTo(x, z, n) {   // viagem rápida: procura um lugar livre por perto e aparece lá
  for (let r = 1.5; r < 14; r += 1.5) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (freeAt(px, pz, 0.45)) { player.car = false; player.sit = null; player.x = px; player.z = pz; player.speed = 0; mini.classList.remove('big'); const d = document.getElementById('dica'); d.innerHTML = '📍 ' + esc(n); d.classList.add('on'); setTimeout(() => d.classList.remove('on'), 2500); return; } }
}
function mapSideRender() {
  const el = document.getElementById('mapSide'), on = mini.classList.contains('big'); el.classList.toggle('on', on); if (!on) return;
  let h = '<div class="gl">📍 IR PARA</div>';
  PLACES.forEach((p, i) => { const ok = VISIT.set.has(p.n); h += '<button class="tbtn' + (ok ? '' : ' off') + '" data-go="' + i + '">' + (ok ? esc(p.n) : '??? (ainda não visitado)') + '</button>'; });
  if (window.__net && window.__net.online && window.__net.others && window.__net.others.size) { h += '<div class="gl">👥 AMIGOS ONLINE</div>'; for (const [k, o] of window.__net.others) h += '<button class="tbtn" data-friend="' + esc(k) + '">ir até ' + esc(o.n || '?') + '</button>'; }
  const fF = photosFound(), fT = tapesFound();
  h += '<div class="gl">MEMÓRIAS</div><div class="lg">🖼 ' + PHOTOS.filter(o => fF.has(photoId(o))).length + '/' + PHOTOS.length + ' fotos · 📼 ' + VHS.tapes.filter(o => fT.has(tapeId(o))).length + '/' + VHS.tapes.length + ' fitas<br><span style="color:#ffd84a">?</span> = ainda escondida por ali (pista no álbum 📔)</div>';
  el.innerHTML = h;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const p = PLACES[+b.dataset.go]; travelTo(p.x, p.z, p.n); }));
  el.querySelectorAll('[data-friend]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const o = window.__net.others.get(b.dataset.friend); if (o) travelTo(o.x, o.z, 'Perto de ' + (o.n || 'seu amigo')); }));
}
document.getElementById('mapSide').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
new MutationObserver(() => mapSideRender()).observe(mini, { attributes: true, attributeFilter: ['class'] });

// ---------------- labels ----------------
// ================= personagens mais espertos: falas com contexto, memória e reações =================
// Falas: dependem da hora, do tempo, do que o jogador já achou, de quem está por perto, se veio de ônibus ou de bicicleta
// e de quando ele viu a pessoa pela última vez (guardado no aparelho). Reações: respondem aos gestos, à campainha e à bicicleta rápida.
const NPCMEM = (() => { try { return JSON.parse(localStorage.getItem('mdc_npcmem') || '{}') || {}; } catch (e) { return {}; } })();
const npcMemSave = () => { try { localStorage.setItem('mdc_npcmem', JSON.stringify(NPCMEM)); } catch (e) {} };
const nomeDe = p => { const s = p === player ? (player.n || (window.__net && window.__net.nick && window.__net.nick.n) || '') : (p.n && p.n !== '?' ? p.n : ''); return s ? esc(String(s).slice(0, 16)) : ''; };
const pickL = a => a[Math.floor(Math.random() * a.length)];
function npcCtx() {
  const c = gameClock(), h = c.h, nome = nomeDe(player), others = (allPlayers() || []).filter(p => p !== player);
  let fotos = null; try { fotos = albumCounts(); } catch (e) {}
  return { h, day: c.day, nome, rain: WX.rain, wet: WX.wet, cloud: WX.cloud, bike: !!player.car, others,
    bus: player.busArr && performance.now() - player.busArr.t < 90000 ? player.busArr : null, fotos };
}
function saudacao(h) { return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
// primeira fala ao chegar perto (k = 0) e as próximas enquanto o jogador fica ali (k = 1, 2, 3)
function portelaLines(n) {
  const X = npcCtx(), nm = X.nome, vc = nm ? ', ' + nm : '', M = NPCMEM.portela || (NPCMEM.portela = {}), now = Date.now();
  const L = [];
  // 1) cumprimento, que depende da memória
  if (!M.n) L.push(`Opa${vc}! Prazer, eu sou o Portela, tomo conta da entrada do bairro. Qualquer coisa é só chamar!`);
  else if (M.day === X.day) L.push(pickL([`Você de novo por aqui${vc}!`, `Ué${vc}, esqueceu alguma coisa?`, `Tá rodando o bairro todo hoje, hein${vc}!`, `De novo${vc}? Tá gostando do bairro, né?`]));
  else if (now - (M.real || 0) > 3 * 864e5) L.push(`${saudacao(X.h)}${vc}! Sumiu, hein? Tava sentindo sua falta por aqui.`);
  else L.push(pickL([`${saudacao(X.h)}${vc}! Tudo tranquilo?`, `${saudacao(X.h)}${vc}! Como é que tá?`, `Opa, ${saudacao(X.h).toLowerCase()}${vc}!`]));
  M.n = (M.n || 0) + 1; M.day = X.day; M.real = now; npcMemSave();
  // 2) o que está acontecendo agora (mais importante primeiro)
  const C = [];
  if (X.rain > 0.25) C.push(pickL(['Vixe, olha essa chuva! Vem pra debaixo da guarita.', 'Chuva boa pras plantas, ruim pra quem tá na rua, né?']));
  else if (X.wet > 0.3) C.push('Choveu, hein? Cuidado que a rua fica escorregando.');
  else if (X.cloud > 0.45) C.push('Tá com cara de que vai chover, viu?');
  if (X.bus) C.push(X.bus.ser ? 'Indo pra Serrinha? Aproveita que lá é bonito demais!' : 'Voltou da Serrinha? Lá o ar é outro, né?');
  if (X.bike) C.push(pickL(['Olha a bicicleta! Cuidado com os carros na avenida.', 'Essa bike aí tá inteira, hein? Cuida bem dela.']));
  if (X.h >= 5 && X.h < 7) C.push('Cedo assim já na rua? Eu também, o porteiro não dorme!');
  if (X.h >= 7 && X.h < 7.5) C.push('Daqui a pouquinho vou dar minha volta de bicicleta pelo bairro.');
  if (X.h >= 15.8 && X.h < 16.5) C.push('Já já é hora da minha volta de bicicleta da tarde.');
  if (X.h >= 20.5 && X.h < 22) C.push('Daqui a pouco eu entro na guarita pra ver minha novela.');
  if (X.h >= 11.5 && X.h < 13) C.push('Hora do almoço! Já comeu? Dizem que a padaria do Jorge tá com salgado quentinho.');
  if (X.fotos) { const f = X.fotos;
    if (f.ph + f.tp === 0) C.push('Já achou alguma foto da galera? Tem umas escondidas pelo bairro. Procura um brilho dourado no chão!');
    else if (f.ph + f.tp >= f.PH + f.TP) C.push('Achou todas as fotos e fitas? Você conhece o bairro melhor do que eu!');
    else C.push(pickL([`Já achou ${f.ph} foto${f.ph === 1 ? '' : 's'} e ${f.tp} fita${f.tp === 1 ? '' : 's'}? Faltam só ${f.PH + f.TP - f.ph - f.tp}!`, `${f.ph + f.tp} lembranças achadas já! Continua procurando que ainda tem mais.`])); }
  const perto = X.others.filter(p => Math.hypot(p.x - n.x, p.z - n.z) < 30 && nomeDe(p));
  if (perto.length) C.push(`Olha ${perto.length > 1 ? 'a galera' : 'o ' + nomeDe(perto[0])} aí também! Bairro movimentado hoje.`);
  else if (X.others.length >= 2) C.push(`Tem ${X.others.length + 1} pessoas andando pelo bairro agora. Tá movimentado!`);
  if (M.n > 8) C.push(pickL(['Você já é de casa! Daqui a pouco vou te dar a chave da guarita.', 'Já perdi a conta de quantas vezes você passou aqui!']));
  C.push(pickL(['O Caudinho tá procurando o Kiko de novo... vai dar confusão.', 'Cuidado ao atravessar a avenida, hein!', 'O cachorro tá dormindo na casinha, não acorda ele não.', 'Essa bicicleta aí do lado é minha, viu?', 'Aqui no bairro todo mundo se conhece.']));
  return L.concat(C.slice(0, 3));
}
function caudinhoLines(n) {
  const X = npcCtx(), nm = X.nome, L = [];
  if (MY_CHAR === 'kiko') return ['KIKO!! Achei você! Vem cá que eu vou te pegar!', 'Não adianta correr, Kiko, eu conheço o bairro todo!'];
  const kk = X.others.find(p => p.k === 'kiko' || /kiko/i.test(p.n || ''));
  if (kk) L.push('Peraí... o Kiko tá aqui no bairro?! Onde ele tá?');
  L.push(n.says && n.says[0] || 'Sabe onde está o Kiko?');
  if (X.rain > 0.25) L.push('Nem essa chuva vai salvar o Kiko.');
  if (X.h >= 19 || X.h < 5) L.push('De noite esse Kiko some... mas uma hora ele aparece.');
  L.push(pickL([`Se você${nm ? ', ' + nm + ',' : ''} vir o Kiko, me avisa, hein!`, 'Ele roubou a lâmpada de novo, você acredita?', 'Eu tô calmo. Eu tô MUITO calmo.']));
  return L;
}
// ---- Caudinho x Kiko: quem entra no campinho como Kiko é perseguido; dois ou mais Kikos perto dele e ele desmaia de susto ----
const isKiko = p => p === player ? MY_CHAR === 'kiko' : p.k === 'kiko';
function inCampo(n, x, z, m) { const F = n.field, dx = x - F.T.o[0], dz = z - F.T.o[2], u = dx * F.T.ax[0] + dz * F.T.ax[2], v = dx * F.T.az[0] + dz * F.T.az[2]; m = m || 0; return u > F.u0 - m && u < F.u1 + m && v > F.v0 - m && v < F.v1 + m; }
function caudinhoUpdate(n, dt) {
  if (!n.field || !n.home) return;
  const now = performance.now() / 1000, S = n.cs || (n.cs = { st: 'idle', t: 0, cool: 0 }), kikos = allPlayers().filter(p => isKiko(p) && !p.onBus);
  const say = (txt, d) => { n.forceLine = txt; n.forceT = now + (d || 2.5); };
  if (n.forceLine && now > n.forceT) n.forceLine = null;
  const step = (tx, tz, sp) => { const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if (d < 0.15) { n.cspd = 0; return d; }
    const a = Math.atan2(dz, dx); let da = a - n.base; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; n.base += Math.max(-dt * 8, Math.min(dt * 8, da));
    const k = Math.min(sp * dt, d);
    for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {   // desvia de poste, trave e cerca
      const aa = a + off + (off ? (n.side || 0) * 0 : 0), nx = n.x + Math.cos(aa) * k, nz = n.z + Math.sin(aa) * k;
      if (freeAt(nx, nz, 0.2) || Math.hypot(nx - n.home.x, nz - n.home.z) < 0.7 || (off === 0 && (n.stuck || 0) > 1.2)) { n.x = nx; n.z = nz; n.stuck = 0; break; }
      if (off === -1.8) n.stuck = (n.stuck || 0) + dt; }   // preso (cerca, árvore): depois de um tempo passa assim mesmo
    n.y = groundAt(n.x, n.z) + 0.02; n.cspd = sp; n.cph = (n.cph || 0) + k / 0.55 * Math.PI; return d; };
  // desmaio: dois ou mais Kikos perto (online)
  const perto = kikos.filter(p => Math.hypot(p.x - n.x, p.z - n.z) < 6);
  if (S.st !== 'medo' && S.st !== 'caido' && S.st !== 'levanta' && perto.length >= 2 && now > S.cool) { S.st = 'medo'; S.t = now; n.cspd = 0; say(pickL(['D-d-dois Kikos?!', 'NÃO! TEM MAIS DE UM KIKO!', 'Isso... isso não é possível...']), 1.6); }
  if (S.st === 'medo') { n.look = 0; const p = perto[0]; if (p) n.base = Math.atan2(p.z - n.z, p.x - n.x); if (now - S.t > 1.5) { S.st = 'caido'; S.t = now; say('💫 x_x', 7); } return; }
  if (S.st === 'caido') { if (now - S.t > 8) { S.st = 'levanta'; S.t = now; say('Ai... que pesadelo... sonhei com vários Kikos.', 3); } return; }
  if (S.st === 'levanta') { if (now - S.t > 1.0) { S.st = 'volta'; S.cool = now + 25; } return; }
  // perseguição: o Kiko mais perto dentro do campinho
  let alvo = null, ad = 1e9; for (const p of kikos) if (inCampo(n, p.x, p.z, 0.5)) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < ad) { ad = d; alvo = p; } }
  if (alvo && now > (S.chase || 0) && S.st !== 'pegou') {
    if (S.st !== 'corre') { S.st = 'corre'; say(pickL(['KIKOOO! Vem cá!', 'AGORA EU TE PEGO, KIKO!', 'Achei você, Kiko!']), 2.2); }
    const d = step(alvo.x, alvo.z, 6.4);
    if (d < 1.0) { S.st = 'pegou'; S.t = now; n.cspd = 0; say(pickL(['TE PEGUEI, KIKO! Cadê minha lâmpada?!', 'Peguei! Agora você vai ver!', 'Pegueeei!']), 2.6);
      if (alvo === player) { const a = Math.atan2(player.z - n.z, player.x - n.x); for (let k = 0; k < 6; k++) { const nx = player.x + Math.cos(a) * 0.4, nz = player.z + Math.sin(a) * 0.4; if (!freeAt(nx, nz, 0.3)) break; player.x = nx; player.z = nz; } player.jv = 4; } }
    return;
  }
  if (S.st === 'pegou') { n.cspd = 0; if (now - S.t > 2.6) { S.st = 'volta'; S.t = now; S.chase = now + 6; } return; }   // dá uns segundos de vantagem para o Kiko fugir
  if (S.st === 'corre') { S.st = 'volta'; say(pickL(['Volta aqui, covarde!', 'Fugiu de novo! Mas eu te pego, Kiko!', 'Corre, corre... uma hora você cansa!']), 2.6); S.t = now; }
  if (S.st === 'volta') { if (now - S.t < 1.2) { n.cspd = 0; return; } const d = step(n.home.x, n.home.z, 2.2); if (d < 0.2) { S.st = 'idle'; n.x = n.home.x; n.z = n.home.z; } return; }
  // parado: vira devagar para a posição de sempre
  let da = n.home.base - n.base; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; n.base += da * Math.min(1, dt * 2); n.cspd = 0;
}
// reações: o que cada gesto provoca no Portela (e no Caudinho)
const NPC_REACT = {
  acenar: { pose: 'acenar', p: nm => [`Ô${nm ? ', ' + nm : ''}! 👋`, 'Opa, opa! Tchau, tchau! 👋', 'Tô te vendo aí! 👋'], c: () => ['Tá acenando por quê? Viu o Kiko?'] },
  salve: { pose: 'salve', p: nm => [`Salve, salve${nm ? ', ' + nm : ''}! 🖕`, 'Respeito, meu chapa! 🖕', 'Salve! Aqui é tudo família 🖕'], c: () => ['Salve! Mas e o Kiko, cadê? 🖕'] },
  rir: { pose: 'rir', p: () => ['Kkkkk tá rindo de quê?', 'Kkkk você é figura, hein!'], c: () => ['Tá rindo? Eu não tô achando graça nenhuma!'] },
  dancar: { pose: 'dancar', p: () => ['Ihh, olha o pé de valsa! 💃', 'Isso aí, dança mesmo! No meu tempo era forró!'], c: () => ['Dançando enquanto o Kiko tá solto por aí...'] },
  gol: { pose: 'gol', p: () => ['GOOOL! Golaço!', 'Isso que é jogador!'], c: () => ['Gol? Queria era pegar o Kiko!'] },
  cesta2: { pose: 'gol', p: () => ['Cesta bonita!'], c: () => ['Boa cesta.'] },
  cesta3: { pose: 'gol', p: () => ['De três! Que mão!'], c: () => ['De três... bom.'] },
  bike: { pose: null, p: nm => [`Devagar com essa bicicleta${nm ? ', ' + nm : ''}!`, 'Ô, ô! Aqui não é pista de corrida não!'], c: () => ['Opa! Quase me atropela!'] },
  sino: { pose: 'acenar', p: () => ['Tô ouvindo, tô ouvindo! 😄', 'Trim-trim pra você também!'], c: () => ['Que barulho é esse?!'] },
};
function npcReact(n, k, who) {
  const R = NPC_REACT[k]; if (!R) return; const now = performance.now() / 1000;
  if (n.react && now - n.react.t0 < 2.5) return;   // ainda respondendo ao último
  const cau = n.style === 'caudinho', lines = cau ? R.c() : R.p(nomeDe(who));
  n.react = { k, pose: cau || n.walking || n.riding || n.mountK !== undefined ? null : R.pose, t0: now + 0.5, d: 3.4, line: pickL(lines) };
}
// gestos e campainha dos jogadores perto do NPC (inclui quem está online)
function npcWatch(n, dd) {
  if (n.style === 'note' || n.style === 'botico' || n.hidden) return;
  n.emSeen = n.emSeen || new Map();
  for (const p of allPlayers()) {
    const d = Math.hypot(p.x - n.x, p.z - n.z); if (d > 12) continue;
    const E = p.em && EMOTES[p.em] ? p.em : null;
    if (E && p.emT && n.emSeen.get(p) !== p.emT && performance.now() - p.emT < 1500) { n.emSeen.set(p, p.emT); npcReact(n, E, p); }
    if (p === player && player.bellT && n.bellSeen !== player.bellT && performance.now() - player.bellT < 1000) { n.bellSeen = player.bellT; npcReact(n, 'sino', p); }
    if (p.car && (p.speed || 0) > 5.5 && d < 5 && performance.now() - (n.bikeT || 0) > 15000) { n.bikeT = performance.now(); npcReact(n, 'bike', p); }
  }
}
// pose dos braços durante a reação (mesmos gestos do jogador)
function npcReactArms(n, arms) {
  const R = n.react; if (!R || !R.pose) return arms;
  const now = performance.now() / 1000, e = now - R.t0; if (e < 0 || e > R.d) return arms;
  const f = Math.max(0, Math.min(1, e / 0.3, (R.d - e) / 0.3)), E = { k: R.pose, t: e, f }, one = R.pose === 'acenar' || R.pose === 'salve';
  return [-1, 1].map((sd, i) => {
    const a = arms[i]; if (one && sd > 0) return a;
    const [sw, el, erz] = emoteArm(E, sd, a[0], a[1]);
    return [sw, el, (a[2] || 0.06) * (1 - f) + (0.06 + erz * sd) * f, (a[3] || 0) * (1 - f)];
  });
}
// buzina dos carros (dois toques curtos)
function sndHorn(x, z) {
  bxNoise(x, z, 22);
  if (!AMB.ac || !AMB.on) return; const d = Math.hypot(x - player.x, z - player.z); if (d > 70) return;
  const ac = AMB.ac, t = ac.currentTime + 0.02, out = ambAt(d, ambPanOf(x, z, floorAt(x, z) + 0.8), 1.5);
  for (let k = 0; k < 2; k++) { const tt = t + k * 0.26, L = k ? 0.32 : 0.16, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5, tt + 0.015); g.gain.setValueAtTime(0.5, tt + L - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + L);
    for (const f of [415, 520]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(tt); o.stop(tt + L + 0.02); }
    lp.connect(g); g.connect(out); }
}
// textos flutuando sobre as coisas (buzina, latido)
const FLOATS = [];
function floatTxt(x, y, z, txt, dur, cls) { FLOATS.push({ x, y, z, txt, t0: performance.now(), dur: (dur || 1.6) * 1000, cls: cls || '' }); }
const SAYS = ['Opa! Boa tarde! Tudo tranquilo por aqui.', 'Bem-vindo ao Morada da Colina!', 'Cuidado ao atravessar a avenida, hein!', 'Essa bicicleta aí é minha, viu?', 'O cachorro tá dormindo na casinha, não acorda ele não.', 'Vai dar uma volta no bairro? Bom passeio!'];
const bubble = document.createElement('div'); bubble.className = 'bubble'; document.getElementById('labels').appendChild(bubble);
const lblLayer = document.getElementById('labels');
for (const p of POIS) { p.el = document.createElement('div'); p.el.className = 'lbl' + (p.big ? ' big' : ''); p.el.textContent = p.n; lblLayer.appendChild(p.el); }

// ---------------- player mesh ----------------
const SKIN = hex('#c98d62'), HAIR = hex('#2a1d14'), SHIRT = hex('#f2c230'), SHIRT2 = hex('#1f8a4c'), SHORTS = hex('#2a4d8f'), SHOE = hex('#f4f4f4'), PCAR = hex('#e04a2b');
// skins especiais pelo nome do jogador (primeiro nome, sem diferenciar maiúscula/acento)
function skinOf(name) {
  const f = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().split(/\s+/)[0];
  if (f === 'bruno' || f === 'mendes') return 'biblia';
  if (f === 'lucas' || f === 'rimis') return 'lucas';
  if (f === 'camila') return 'camila';
  return ['carlos', 'kiko', 'miguel', 'manoel'].includes(f) ? f : null;
}
// personagens escolhíveis (antes vinham do nome digitado): k = id interno do visual, shirt = usa a cor de camisa escolhida
const CHARS = [{ k: 'morador', n: 'Morador', shirt: true }, { k: 'lucas', n: 'Lucas' }, { k: 'biblia', n: 'Bruno', shirt: true }, { k: 'camila', n: 'Camila' },
  { k: 'carlos', n: 'Carlos', shirt: true }, { k: 'kiko', n: 'Kiko', shirt: true }, { k: 'miguel', n: 'Miguel', shirt: true }, { k: 'manoel', n: 'Manoel' }];
let MY_CHAR = null;   // null = morador
const charOk = k => CHARS.some(c => c.k === k) ? (k === 'morador' ? null : k) : null;
function charOf(p) { return p === player ? MY_CHAR : p.k !== undefined ? p.k : skinOf(p.n); }   // jogadores antigos (sem o campo k) continuam pelo nome
window.__setChar = k => { MY_CHAR = charOk(k); };
const PSC = 0.84;   // escala das pessoas (~1,70 m), proporcional às casas e portas
function scaleT(T, k) { T.ax = T.ax.map(x => x * k); T.ay = T.ay.map(x => x * k); T.az = T.az.map(x => x * k); return T; }
// ================= personagem em voxels articulado (cubinhos de ~6 cm; partes com quadril, joelho, tornozelo, ombro, cotovelo e pescoço) =================
const VX = 1.95 / 31;                                   // tamanho do cubinho antes da escala das pessoas
const VXCACHE = new Map();
function vxPart(key, fill) {   // constrói a parte e junta cubinhos iguais em blocos maiores (poucas caixas por parte)
  let r = VXCACHE.get(key); if (r) return r;
  const V = new Map(), put = (x, y, z, c) => V.set(x + ',' + y + ',' + z, c);
  const b = (x0, x1, y0, y1, z0, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(x, y, z, typeof c === 'function' ? c(x, y, z) : c); };
  fill(b, put);
  const ck = c => c.join(','), rows = new Map();
  for (const [k, c] of V) { const [x, y, z] = k.split(',').map(Number), rk = y + ',' + z; if (!rows.has(rk)) rows.set(rk, []); rows.get(rk).push([x, c]); }
  let runs = [];
  for (const [rk, list] of rows) { const [y, z] = rk.split(',').map(Number); list.sort((p, q) => p[0] - q[0]); let s0 = null;
    for (const [x, c] of list) { if (s0 && s0.x1 === x - 1 && ck(s0.c) === ck(c)) s0.x1 = x; else { if (s0) runs.push(s0); s0 = { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, c }; } } if (s0) runs.push(s0); }
  const mergeAxis = (A0, A1, keyf) => { const g = new Map(); for (const q of runs) { const k = keyf(q); if (!g.has(k)) g.set(k, []); g.get(k).push(q); } const out = [];
    for (const list of g.values()) { list.sort((p, q) => p[A0] - q[A0]); let cur = null; for (const q of list) { if (cur && cur[A1] === q[A0] - 1) cur[A1] = q[A1]; else { if (cur) out.push(cur); cur = { ...q }; } } if (cur) out.push(cur); } runs = out; };
  mergeAxis('y0', 'y1', q => [q.x0, q.x1, q.z0, q.z1, ck(q.c)].join('|'));
  mergeAxis('z0', 'z1', q => [q.x0, q.x1, q.y0, q.y1, ck(q.c)].join('|'));
  VXCACHE.set(key, runs); return runs;
}
const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
const vRx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };   // + leva o que está abaixo do eixo para a frente (z+)
const vRy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const vRz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const vMM = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));
const vMV = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const vX = (P_, t, R) => ({ R: vMM(P_.R, R), t: vMV(P_.R, t).map((x, i) => x + P_.t[i]) });
function vxDraw(B, Tb, parts) {   // espaço do modelo: x = esquerda do personagem, y = cima, z = frente  →  frame do jogo: u = z, y, v = -x
  const W = (x, y, z) => [Tb.ax[0] * z + Tb.ay[0] * y - Tb.az[0] * x, Tb.ax[1] * z + Tb.ay[1] * y - Tb.az[1] * x, Tb.ax[2] * z + Tb.ay[2] * y - Tb.az[2] * x];
  for (const [runs, M] of parts) {
    const cx = [M.R[0], M.R[3], M.R[6]], cy = [M.R[1], M.R[4], M.R[7]], cz = [M.R[2], M.R[5], M.R[8]], o = W(...M.t.map(v => v * VX));
    const T = { o: [Tb.o[0] + o[0], Tb.o[1] + o[1], Tb.o[2] + o[2]], ax: W(...cz).map(v => v * VX), ay: W(...cy).map(v => v * VX), az: W(...cx).map(v => -v * VX) };
    for (const q of runs) box(B, T, q.z0 - 0.5, q.z1 + 0.5, q.y0, q.y1 + 1, -q.x1 - 0.5, -q.x0 + 0.5, q.c, q.c);
  }
}
// ---------------- bichos (prévia): pombo, pardal, canário-da-terra, bem-te-vi, coruja-buraqueira, morcego, saruê ----------------
// modelos em cubinhos (cada bicho com o tamanho de cubinho dele); espaço do modelo: x = esquerda, y = cima, z = frente
const vxI = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function vxEll(put, cx, cy, cz, rx, ry, rz, c) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++)
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1) put(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
}
const hn3 = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const bxM = (R, t) => ({ R: R || vxI, t });
function bichoDraw(B, x, y, z, a, s, parts) { vxDraw(B, scaleT(frame(x, y, z, a), s / VX), parts); }
// passarinho genérico (pardal, canário, bem-te-vi): corpo, cabeça, asas, cauda e perninhas
const PASS = {
  pardal: { s: 0.0115, beak: '#2a2622', leg: '#b89a86',
    body: (x, y, z) => { const n = hn3(x, y, z); if (z >= 2 && y >= 4 && Math.abs(x) <= 1) return '#1d1a18'; if (y >= 6 || (y >= 5 && z < -1)) return n < 0.33 ? '#2f2219' : n < 0.7 ? '#8a5a35' : '#6b4a2e'; return y < 4 ? '#d3cdc0' : '#b9b4a8'; },
    head: (x, y, z) => { if (y >= 2.6) return '#7d7b78'; if (Math.abs(x) >= 1.6 && y >= 1.4 && z <= 1.2) return '#8b4a24'; if (y < 1 && z >= 1 && Math.abs(x) <= 1) return '#1d1a18'; return '#dcd7cd'; },
    wing: (y, z) => { const n = hn3(y, z, 3); if (y === -1 && z >= -2 && z <= 0) return '#ece5d3'; return n < 0.35 ? '#33241a' : '#8a5a35'; }, tail: '#4a3524' },
  canario: { s: 0.011, beak: '#b9a08a', leg: '#c8a790',
    body: (x, y, z) => { const n = hn3(x, y, z); if (y >= 6) return n < 0.3 ? '#7d7426' : '#c2b12c'; return y < 4 ? '#f6d832' : '#f2cf1d'; },
    head: (x, y, z) => (y >= 2 && z >= 1) ? '#f0820f' : y >= 2.6 ? '#e9b41a' : '#f3d22a',
    wing: (y, z) => { const n = hn3(y, z, 5); if (y === 0) return '#d8c22e'; return n < 0.35 ? '#4c4a20' : '#8e8a2c'; }, tail: '#7a7428' },
  bemtevi: { s: 0.0145, beak: '#151515', leg: '#1d1d1d', long: 1, up: 0.5,
    body: (x, y, z) => { if (y >= 6 || (y >= 5 && z < -1)) return hn3(x, y, z) < 0.3 ? '#665a3a' : '#7a6a45'; return '#f5d21c'; },
    head: (x, y, z) => { if (y >= 2.6) return (x === 0 && y >= 3.6 && z >= 0 && z <= 1) ? '#f5c21c' : '#151515'; if (y >= 1.6) return '#f4f4f0'; if (y >= 0.5 && Math.abs(x) >= 1.2) return '#151515'; return '#f4f4f0'; },
    wing: (y, z) => (y === -2 || z <= -4) ? '#b2662c' : hn3(y, z, 7) < 0.3 ? '#4a3a28' : '#5d4a32', tail: '#6a4a2e' },
};
function passaroParts(k, o) {
  const D = PASS[k], C = c => typeof c === 'string' ? hex(c) : c;
  const body = vxPart('bx_' + k + '_b', (b, put) => { vxEll(put, 0, 5, 0, 2.6, 2.8, 4.2, (x, y, z) => hex(D.body(x, y, z))); for (const sd of [-1, 1]) { b(sd, sd, 0, 2, 0, 0, hex(D.leg)); b(sd, sd, 0, 0, 1, 2, hex(D.leg)); } });
  const head = vxPart('bx_' + k + '_h', (b, put) => { vxEll(put, 0, 1.5, 1, 2.3, 2.3, 2.4, (x, y, z) => hex(D.head(x, y, z)));
    for (const sd of [-2, 2]) { put(sd, 2, 2, hex('#101010')); put(sd, 2, 1, D.long ? hex('#151515') : hex(D.head(sd, 2, 1))); }
    put(0, 1, 4, hex(D.beak)); put(0, 0, 4, hex(D.beak)); if (D.long) { put(0, 1, 5, hex(D.beak)); put(0, 1, 6, hex(D.beak)); put(0, 0, 5, hex(D.beak)); } else put(0, 1, 5, hex(D.beak)); });
  const wing = sd => vxPart('bx_' + k + '_w' + sd, (b, put) => { for (let y = -3; y <= 0; y++) for (let z = -6; z <= 0; z++) if (!(y === -3 && z > -2) && !(y === 0 && z < -5)) put(0, y, z, hex(D.wing(y, z))); });
  const tail = vxPart('bx_' + k + '_t', (b, put) => { b(-1, 1, 0, 0, -5, 0, hex(D.tail)); put(0, 0, -6, hex(D.tail)); });
  const up = (D.up || 0) + (o.up || 0), fl = o.flap || 0;
  const root = { R: vRx(up), t: [0, o.hop || 0, 0] }, P_ = (t, R) => vX(root, t, R || vxI);
  return [[body, root], [head, P_([0, 7, 3], vMM(vRx(-(o.peck || 0) - up * 0.8), vRy(o.look || 0)))],
    [wing(1), P_([2.7, 6.6, 1.2], vRz(-fl))], [wing(-1), P_([-2.7, 6.6, 1.2], vRz(fl))], [tail, P_([0, 5.6, -3.6], vRx(-0.25 + up * 0.6))]];
}
function pomboParts(o) {
  const body = vxPart('bx_pombo_b', (b, put) => {
    vxEll(put, 0, 6, 0, 3.6, 3.4, 6, (x, y, z) => hex(y >= 7 ? '#8c93a0' : z < -3 ? '#b7bcc5' : '#a3a9b4'));
    vxEll(put, 0, 8.6, 4.4, 2.4, 2.7, 2.4, (x, y, z) => hex((x + y + z) % 2 ? '#3f8a6a' : '#6e4a86'));   // pescoço furta-cor
    for (const sd of [-1.2, 1.2]) { b(Math.round(sd), Math.round(sd), 0, 3, 1, 1, hex('#cf6f78')); b(Math.round(sd), Math.round(sd), 0, 0, 2, 3, hex('#cf6f78')); } });
  const head = vxPart('bx_pombo_h', (b, put) => { vxEll(put, 0, 0.6, 0.8, 1.8, 1.9, 2.1, hex('#6d7484')); for (const sd of [-2, 2]) { put(sd, 1, 1, hex('#e8701a')); put(sd, 1, 2, hex('#6d7484')); }
    put(0, 0, 3, hex('#2c2a2a')); put(0, 0, 4, hex('#2c2a2a')); put(0, 1, 3, hex('#e6e3df')); });
  const wing = sd => vxPart('bx_pombo_w' + sd, (b, put) => { for (let y = -4; y <= 0; y++) for (let z = -9; z <= 1; z++) { if (y === -4 && z > -3) continue; put(0, y, z, hex(z <= -8 ? '#2a2b30' : ((z === -3 || z === -5) && y >= -3) ? '#2a2b30' : y === 0 ? '#8c93a0' : '#9aa1ad')); } });
  const tail = vxPart('bx_pombo_t', (b, put) => { b(-2, 2, 0, 0, -5, 0, hex('#8c93a0')); b(-2, 2, 0, 0, -6, -5, hex('#2a2b30')); });
  const w = o.walk || 0, bob = Math.sin(w * 2) > 0 ? 1 : 0, fl = o.flap || 0;
  return [[body, bxM(vxI, [0, 0, 0])], [head, bxM(vMM(vRx(-(o.peck || 0)), vRy(o.look || 0)), [0, 10.4, 5.4 + bob])],
    [wing(1), bxM(vRz(-fl), [3.5, 7.4, 1.5])], [wing(-1), bxM(vRz(fl), [-3.5, 7.4, 1.5])], [tail, bxM(vRx(-0.12), [0, 6.6, -5.5])]];
}
function corujaParts(o) {
  const SP = (x, y, z) => hn3(x, y, z) > 0.8 ? '#efe6d2' : hn3(z, x, y) < 0.3 ? '#6f5034' : '#8a6440';
  const body = vxPart('bx_coruja_b', (b, put) => {
    vxEll(put, 0, 8, 0, 3.6, 4.8, 3.2, (x, y, z) => hex(z >= 1.5 && y < 10 ? ((y % 2 === 0 && hn3(x, y, z) < 0.55) ? '#9c7448' : '#ebe0c6') : SP(x, y, z)));
    for (const sd of [-1, 1]) { b(sd * 1, sd * 1, 0, 4, 0, 0, hex('#d3c8aa')); b(sd * 1, sd * 1, 0, 0, 1, 2, hex('#8a8170')); b(sd * 2, sd * 2, 0, 0, 1, 1, hex('#8a8170')); } });
  const head = vxPart('bx_coruja_h', (b, put) => {
    vxEll(put, 0, 1.8, 0, 3.4, 2.8, 3.0, (x, y, z) => hex(z >= 2 ? (y < 0.8 ? '#f2ede2' : y >= 2.6 && y <= 3.4 && Math.abs(x) >= 0.6 ? '#f6f1e6' : '#c9a878') : SP(x, y, z)));
    for (const sd of [-1, 1]) { put(sd, 2, 3, hex('#141414')); put(sd * 2, 2, 3, hex('#f2d21a')); put(sd, 1, 3, hex('#f2d21a')); put(sd * 2, 1, 3, hex('#f2d21a')); }
    put(0, 1, 3, hex('#c9c08a')); put(0, 0, 4, hex('#c9c08a')); });
  const wing = sd => vxPart('bx_coruja_w' + sd, (b, put) => { for (let y = -6; y <= 0; y++) for (let z = -3; z <= 1; z++) if (!(y <= -5 && z > -1)) put(0, y, z, hex(SP(sd, y, z))); });
  const mound = vxPart('bx_coruja_toca', (b, put) => { for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { const r = Math.hypot(x, z); if (r > 9) continue; const h = r < 3.2 ? -1 : Math.max(0, Math.round(2.2 - Math.abs(r - 5) * 0.7));
      if (r < 3.2) put(x, 0, z, hex('#1d140d')); else for (let y = 0; y <= h; y++) put(x, y, z, hex(hn3(x, y, z) < 0.4 ? '#8d6b49' : '#a57f57')); } });
  const bob = o.bob || 0;
  return [...(o.toca ? [[mound, bxM(vxI, [0, -1, -8])]] : []), [body, bxM(vxI, [0, bob, 0])], [head, bxM(vRy(o.look || 0), [0, 12.4 + bob * 1.2, 0])], [wing(1), bxM(vRz(-(o.flap || 0)), [3.4, 10.6 + bob, -0.5])], [wing(-1), bxM(vRz(o.flap || 0), [-3.4, 10.6 + bob, -0.5])]];
}
function morcegoParts(o) {
  const body = vxPart('bx_morcego_b', (b, put) => { vxEll(put, 0, 0, 0, 1.6, 1.6, 3, hex('#3b2e26'));
    vxEll(put, 0, 0.3, 3.2, 1.4, 1.4, 1.5, hex('#4a3a30')); for (const sd of [-1, 1]) { put(sd, 2, 3, hex('#2a201a')); put(sd, 3, 3, hex('#2a201a')); put(sd, 1, 4, hex('#0c0c0c')); } put(0, 0, 5, hex('#5a463a')); });
  const wing = sd => vxPart('bx_morcego_w' + sd, (b, put) => { for (let x = 0; x <= 14; x++) { const z0 = -2 - Math.round(x * 0.35) + (x > 9 ? x - 9 : 0), z1 = 1 - Math.round(x * 0.08);
      for (let z = z0; z <= z1; z++) { const bone = z === z1 || (x % 5 === 4); put(sd * x, 0, z, hex(bone ? '#1f1712' : '#4b3a31')); } } });
  const fl = o.flap || 0;
  return [[body, bxM(vxI, [0, 0, 0])], [wing(1), bxM(vRz(-fl), [1.4, 0.3, 0.5])], [wing(-1), bxM(vRz(fl), [-1.4, 0.3, 0.5])]];
}
function sarueParts(o) {
  const body = vxPart('bx_sarue_b', (b, put) => vxEll(put, 0, 6.4, 0, 3.6, 3.6, 6.5, (x, y, z) => { const n = hn3(x, y, z); return hex(y < 4 ? '#cfc8b8' : n < 0.38 ? '#ebe8e1' : n < 0.75 ? '#77726c' : '#4a4744'); }));
  const head = vxPart('bx_sarue_h', (b, put) => {
    vxEll(put, 0, 0, 1.4, 2.6, 2.4, 2.8, (x, y, z) => hex(x === 0 && y >= 1 && z <= 3 ? '#3a3634' : (Math.abs(x) >= 1 && y >= 0 && y <= 1 && z >= 1 && z <= 3) ? '#1a1716' : '#efece4'));
    for (let z = 4; z <= 6; z++) { const r = z === 6 ? 0 : 1; b(-r, r, -1, z === 6 ? -1 : 0, z, z, hex('#ece6dc')); } put(0, -1, 7, hex('#e39aa4'));
    for (const sd of [-1, 1]) { put(sd * 2, 1, 3, hex('#0d0d0d')); b(sd * 2, sd * 3, 2, 4, 0, 0, hex('#f0ece6')); put(sd * 2, 3, 0, hex('#e8c4c0')); } });
  const tongue = vxPart('bx_sarue_lg', (b, put) => { put(0, -2, 6, hex('#e0727f')); put(0, -3, 6, hex('#e0727f')); put(1, -3, 5, hex('#d9606f')); });
  const leg = vxPart('bx_sarue_l', (b, put) => { b(-1, 0, -4, 0, -1, 0, hex('#1e1c1b')); b(-1, 0, -4, -4, 1, 1, hex('#e5b5b5')); });
  const tail = vxPart('bx_sarue_t', (b, put) => { let x = 0, y = 0, z = 0, a = 0;
    for (let i = 0; i < 18; i++) { const c = i < 3 ? '#77726c' : i < 9 ? '#2a2626' : '#eadcd4'; put(Math.round(x), Math.round(y), Math.round(z), hex(c)); if (i < 4) put(Math.round(x), Math.round(y) + 1, Math.round(z), hex(c));
      a += i > 11 ? 0.42 : 0.04; z -= Math.cos(a); y -= Math.sin(a) * 0.55 - (i < 6 ? 0.05 : 0); x += i > 11 ? 0.15 : 0; } });
  const w = o.walk || 0, sw = k => Math.sin(w + k) * 0.5;
  const HM = bxM(vMM(vRx(o.sniff || 0), vRy(o.look || 0)), [0, 7.6, 6.6]);
  return [...(o.dead ? [[tongue, HM]] : []), [body, bxM(vxI, [0, 0, 0])], [head, HM], [tail, bxM(vRy(Math.sin(w * 0.5) * 0.2), [0, 6.4, -6.2])],
    [leg, bxM(vRx(sw(0)), [2.2, 4.2, 3.6])], [leg, bxM(vRx(sw(Math.PI)), [-1.2, 4.2, 3.6])], [leg, bxM(vRx(sw(Math.PI)), [2.2, 4.2, -3.6])], [leg, bxM(vRx(sw(0)), [-1.2, 4.2, -3.6])]];
}
const BICHOS = { pombo: { s: 0.02, nome: 'pombo' }, pardal: { s: PASS.pardal.s, nome: 'pardal' }, canario: { s: PASS.canario.s, nome: 'canário-da-terra' }, bemtevi: { s: PASS.bemtevi.s, nome: 'bem-te-vi' },
  coruja: { s: 0.016, nome: 'coruja-buraqueira' }, morcego: { s: 0.012, nome: 'morcego' }, sarue: { s: 0.02, nome: 'saruê' } };
function bichoMesh(B, k, x, y, z, a, o) {
  o = o || {}; const s = (o.sc || 1) * BICHOS[k].s;
  let parts = k === 'rato' ? ratParts(o) : k === 'maritaca' ? maritacaParts(o) : k === 'pombo' ? pomboParts(o) : k === 'coruja' ? corujaParts(o) : k === 'morcego' ? morcegoParts(o) : k === 'sarue' ? sarueParts(o) : passaroParts(k, o);
  if (o.pitch) { const root = { R: vRx(o.pitch), t: [0, 0, 0] }; parts = parts.map(([r, M]) => [r, vX(root, M.t, M.R)]); }   // corpo inteiro inclinado (saruê subindo na árvore)
  if (o.roll) { const root = { R: vRz(o.roll), t: [0, 3.6 * Math.min(1, o.roll / 1.45), 0] }; parts = parts.map(([r, M]) => [r, vX(root, M.t, M.R)]); }   // deitado de lado (saruê fingindo de morto)
  bichoDraw(B, x, y, z, a, s, parts);
}
// prévia: ?previa=bichos coloca os bichos enfileirados num gramado, cada um com a sua animação
const BICHO_SHOW = [];
const PREV_BICHOS = /previa=bichos/.test(location.search);
function bichosFrame(B, t) {
  if (PREV_BICHOS && !BICHO_SHOW.length && SITIO_DATA && document.getElementById('lobby').style.display === 'none') {   // no gramado da Serrinha, enfileirados na frente do jogador
    const cx = SITIO_C[0], cz = SITIO_C[1] - 28, ks = ['pombo', 'pardal', 'canario', 'bemtevi', 'coruja', 'morcego', 'sarue'];
    ks.forEach((k, i) => BICHO_SHOW.push({ k, x: cx + (i - 3) * 1.4, z: cz, a: -Math.PI / 2, perch: k === 'bemtevi' ? 1.1 : 0 }));
    player.x = cx; player.z = cz - 4.5; player.a = Math.PI / 2; cam.yaw = Math.atan2(-Math.cos(player.a), -Math.sin(player.a)); cam.dist = 6; cam.pitch = 0.35;
  }
  for (const o of BICHO_SHOW) {
    const g = surfAt(o.x, o.z), k = o.k, st = {}, ph = t + o.x * 0.37;
    if (k === 'pardal' || k === 'canario') { const c = ph % 3; st.hop = c < 0.3 ? Math.sin(c / 0.3 * Math.PI) * 3 : 0; st.peck = c > 1.2 && c < 1.8 ? 0.8 * Math.sin((c - 1.2) / 0.6 * Math.PI) : 0; st.look = c > 2 ? Math.sin(ph * 3) * 0.6 : 0; }
    if (k === 'bemtevi') { st.look = Math.sin(ph * 0.9) * 0.9; st.flap = (ph % 5) < 0.4 ? 0.9 : 0; }
    if (k === 'pombo') { st.walk = ph * 4; st.peck = (ph % 4) > 3.2 ? 0.9 : 0; }
    if (k === 'coruja') { st.toca = 1; st.look = Math.max(-1.6, Math.min(1.6, Math.sin(ph * 0.5) * 2.2)); st.bob = (ph % 4) < 0.5 ? Math.abs(Math.sin((ph % 4) / 0.5 * Math.PI)) * 1.5 : 0; }
    if (k === 'sarue') { st.walk = ph * 5; st.sniff = Math.sin(ph * 6) * 0.08; st.look = Math.sin(ph * 0.7) * 0.3; }
    if (k === 'morcego') { st.flap = Math.sin(ph * 14) * 0.9; const r = 1.6, an = ph * 1.3; bichoMesh(B, k, o.x + Math.cos(an) * r, g + 1.6 + Math.sin(ph * 2) * 0.2, o.z + Math.sin(an) * r, an + Math.PI / 2, st); continue; }
    const yb = o.perch ? g + o.perch : g;
    if (o.perch) { const T = frame(o.x, g, o.z, 0); box(B, T, -0.04, 0.04, 0, o.perch, -0.04, 0.04, hex('#6d5236'), hex('#5a4330')); box(B, T, -0.18, 0.18, o.perch - 0.03, o.perch, -0.025, 0.025, hex('#6d5236'), hex('#5a4330')); }
    bichoMesh(B, k, o.x, yb, o.z, o.a, st);
  }
}
window.__bichos = { BICHO_SHOW, BICHOS };
// ================= população de bichos no bairro e na Serrinha =================
// cada grupo (bando de pombos, de pardais, de canários; um bem-te-vi; uma coruja; um saruê) tem alguns lugares possíveis.
// O "parado" de cada um (andar, ciscar, olhar) é calculado pelo relógio do servidor, então todo mundo vê igual; quando alguém
// chega perto, o bando voa para outro lugar (ou o saruê corre para uma árvore e some) e isso vai para o Firebase (bichos/{id}).
const BX = { ents: [], bats: [], ref: null, init: false, tk: 0 };
const bxNow = () => { const N = window.__net; return Date.now() + ((N && N.offset) || 0); };
const bxH = (a, b) => { const s = Math.sin(a * 91.17 + b * 47.53) * 43758.5453; return s - Math.floor(s); };
const bxShared = () => { const N = window.__net; return !!(N && N.online && !N.base && N.db); };
function bichosInit() {
  BX.init = true; const r = rngFor(3, 7, 99), ents = BX.ents;
  const free = (x, z) => freeAt(x, z, 0.3) && !SEGS.some(sg => sg.t !== 'footway' && segDist(x, z, sg) < sg.h - 0.2);
  // pontos de calçada (perto das ruas do bairro)
  const side = []; const segs = SEGS.filter(sg => sg.t !== 'footway' && sg.t !== 'secondary' && Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]) > 6);
  for (let i = 0; i < 2500 && side.length < 700; i++) { const sg = segs[Math.floor(r() * segs.length)]; if (!sg) break; const t = r(), dx = sg.b[0] - sg.a[0], dz = sg.b[1] - sg.a[1], l = Math.hypot(dx, dz), sd = r() < 0.5 ? -1 : 1, off = sg.h + 0.7 + r() * 0.5;
    const x = sg.a[0] + dx * t - dz / l * off * sd, z = sg.a[1] + dz * t + dx / l * off * sd; if (Math.abs(x) < 400 && Math.abs(z) < 500 && freeAt(x, z, 0.35)) side.push([x, z]); }
  const near = (p, n, dmin, dmax) => { const c = side.filter(q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d > dmin && d < dmax; }); const out = []; for (let i = 0; i < n && c.length; i++) out.push(c.splice(Math.floor(r() * c.length), 1)[0]); return out; };
  const around = (cx, cz, n, rad) => { const out = []; for (let i = 0; i < 80 && out.length < n; i++) { const a = r() * 6.283, d = rad * (0.3 + 0.7 * r()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (free(x, z)) out.push([x, z]); } return out; };
  const add = (k, n, spots, extra) => { if (!spots.length) return; ents.push(Object.assign({ id: 'x' + ents.length, k, n, spots: spots.map(p => [p[0], p[1], p[2] || 0]), st: { s: 0, f: 0, t: 0 }, ph: r() * 100, off: Array.from({ length: n }, () => [(r() - 0.5) * 1.6, (r() - 0.5) * 1.6, r() * 100]) }, extra || {})); };
  const LM = t => (W.landmarks || []).find(l => l.type === t);
  // ---- pombos: praça (Parque Colina), padaria, padoca e calçadas
  const praca = DAMA_MESA ? [DAMA_MESA.K.o[0], DAMA_MESA.K.o[2]] : null;
  if (praca) { add('pombo', 5, around(praca[0], praca[1], 4, 9)); add('pombo', 4, around(praca[0] + 6, praca[1] - 5, 3, 8).concat(near(praca, 1, 10, 40))); }
  for (const t of ['padaria', 'padoca']) { const L = LM(t); if (L) { const h = near([L.x, L.z], 1, 0, 25)[0]; if (h) add('pombo', 3 + Math.floor(r() * 3), [h, ...near(h, 3, 10, 35)]); } }
  for (let i = 0; i < 4; i++) { const h = side[Math.floor(r() * side.length)]; add('pombo', 3 + Math.floor(r() * 3), [h, ...near(h, 3, 12, 40)]); }
  // ---- pardais: calçadas e praça; um bando na varanda da Serrinha
  for (let i = 0; i < 10; i++) { const h = side[Math.floor(r() * side.length)]; add('pardal', 3 + Math.floor(r() * 3), [h, ...near(h, 3, 8, 30)]); }
  if (praca) add('pardal', 4, around(praca[0] - 4, praca[1] + 4, 4, 10));
  // ---- canários-da-terra: praça, terreno baldio e gramados; dois bandos na Serrinha
  if (praca) add('canario', 3, around(praca[0], praca[1], 4, 14));
  { const L = LM('baldio'); if (L) { const WP = (u, v) => [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; add('canario', 4, [WP(-10, 20), WP(5, 30), WP(-20, 12), WP(12, 10)].filter(p => free(...p))); } }
  for (const a of (W.areas || []).filter(a => (a.t === 'grass' || a.t === 'pitch' || a.t === 'park') && a.pts && a.pts.length > 2).slice(0, 4)) { const cx = a.pts.reduce((s, p) => s + p[0], 0) / a.pts.length, cz = a.pts.reduce((s, p) => s + p[1], 0) / a.pts.length; add('canario', 2 + Math.floor(r() * 3), around(cx, cz, 4, 12)); }
  if (SITIO) { const S = (u, v) => [SITIO_C[0] + u, SITIO_C[1] + v]; add('canario', 4, [S(6, -26), S(9, -12), S(-4, -27), S(12, -30)]); add('canario', 3, [S(3, -33), S(-8, -34), S(13, -20), S(5, -9)]); add('pardal', 4, [S(-6, -3.4), S(4, -4), S(10, -6), S(-1, -8)]); }
  // ---- bem-te-vis: no alto dos postes (voam de poste em poste)
  const PL = (W.poles || []).filter(p => Math.abs(p[0]) < 400 && Math.abs(p[1]) < 500);
  for (let i = 0; i < 24 && PL.length; i++) { const p = PL[Math.floor(r() * PL.length)], ns = PL.map(q => [q, Math.hypot(q[0] - p[0], q[1] - p[1])]).filter(q => q[1] > 15 && q[1] < 70).sort((a, b) => a[1] - b[1]).slice(0, 3).map(q => q[0]);
    add('bemtevi', 1, [p, ...ns].map(q => [q[0], q[1], surfAt(q[0], q[1]) + 9.0]), { perch: 1 }); }
  // ---- corujas-buraqueiras: no morro do terreno baldio (onde fica a BMX), em tocas nos patamares
  { const L = LM('baldio'); if (L) { const WP = (u, v) => [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v], toc = [];
      for (const [u, k] of [[14, 0], [24, 1], [33, 0], [19, 2], [38, 1], [28, 3], [9, 1], [42, 2]]) { const p = WP(u, 44 + k * 3.6 + 1.2); toc.push([p[0], p[1]]); }
      BX.tocas = toc.map(p => [p[0] + 0.45, p[1] + 0.2]);
      add('coruja', 1, [toc[0], toc[1], toc[4], toc[6]], { owl: 1 }); add('coruja', 1, [toc[2], toc[3], toc[5], toc[7]], { owl: 1 }); add('coruja', 1, [toc[1], toc[5], toc[0], toc[3]], { owl: 1 }); } }
  // ---- saruês (à noite): perto de árvores; fogem para a árvore mais perto, sobem e somem
  const TR = (W.trees || []).filter(t => Math.abs(t[0]) < 380 && Math.abs(t[1]) < 480);
  for (let i = 0; i < 8 && TR.length; i++) { const t = TR[Math.floor(r() * TR.length)], trees = TR.map(q => [q, Math.hypot(q[0] - t[0], q[1] - t[1])]).filter(q => q[1] < 40).sort((a, b) => a[1] - b[1]).slice(0, 5).map(q => [q[0][0], q[0][1]]);
    const sp = []; for (const q of trees) sp.push(...around(q[0], q[1], 1, 6)); add('sarue', 1, sp.slice(0, 4), { trees }); }
  if (SITIO) { const S = (u, v) => [SITIO_C[0] + u, SITIO_C[1] + v]; add('sarue', 1, [S(10, -26), S(-6, -31), S(13, -8), S(4, -35)], { trees: [S(-8.6, -28.2), S(16.2, -30), S(-16.2, -6), S(16.2, -2)] }); }
  // ---- morcegos (à noite): em volta de postes de luz e de algumas árvores (só animação, iguais para todos pelo relógio)
  for (const [x, z, a] of (W.lamps || [])) if (r() < 0.45) BX.bats.push({ x: x + Math.cos(a) * 1.75, z: z + Math.sin(a) * 1.75, y: surfAt(x, z) + 6.6, n: 1 + Math.floor(r() * 3), ph: r() * 100, R: 1.4 + r() });
  for (let i = 0; i < 14 && TR.length; i++) { const t = TR[Math.floor(r() * TR.length)]; BX.bats.push({ x: t[0], z: t[1], y: groundAt(t[0], t[1]) + 4 + t[3] * 1.5, n: 1 + Math.floor(r() * 2), ph: r() * 100, R: 2 + r() * 1.5 }); }
  if (SITIO) BX.bats.push({ x: SITIO_C[0] - 8.6, z: SITIO_C[1] - 28.2, y: SITIO_H + 4.5, n: 2, ph: 3, R: 2.5 }, { x: SITIO_C[0] + 2, z: SITIO_C[1] + 13, y: SITIO_H + 4, n: 1, ph: 7, R: 2 });
  for (const e of ents) e.spots.forEach(p => { if (!p[2]) p[2] = 0; });
}
// voo: duração e altura
const bxFly = (e, d) => e.k === 'coruja' ? Math.max(1.4, d / 5) : Math.min(7, Math.max(2.2, d / 7));
const bxEase = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
function bxSpot(e, i, m) { const s = e.spots[i] || e.spots[0], o = e.off[m] || [0, 0]; return e.perch ? [s[0], s[1], s[2]] : [s[0] + o[0], s[1] + o[1], 0]; }
// posição "parada" de um membro do bando num lugar, no tempo t (segundos do servidor)
function bxIdle(e, m, si, t) {
  const p = bxSpot(e, si, m), o = e.off[m] || [0, 0, 0], ph = o[2] + e.ph, st = {};
  let x = p[0], z = p[1], a = ph, y = 0;
  if (e.k === 'pombo') { const T = t / 3 + ph, sg = Math.floor(T), fr = T - sg, A = ph * 2 + sg * 0.6 + 0.6 * Math.min(1, fr * 2), R = 0.7;
    x += Math.cos(A) * R; z += Math.sin(A) * R; a = A + Math.PI / 2; st.walk = fr < 0.5 ? t * 7 : 0; st.peck = fr > 0.6 && fr < 0.8 ? 0.9 : 0; }
  else if (e.k === 'pardal' || e.k === 'canario') { const T = t / 2 + ph, sg = Math.floor(T), fr = T - sg, P0 = [bxH(sg, ph) - 0.5, bxH(ph, sg) - 0.5], P1 = [bxH(sg + 1, ph) - 0.5, bxH(ph, sg + 1) - 0.5], k = Math.min(1, fr / 0.15);
    x += (P0[0] + (P1[0] - P0[0]) * k) * 1.2; z += (P0[1] + (P1[1] - P0[1]) * k) * 1.2; a = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]); st.hop = fr < 0.15 ? Math.sin(k * Math.PI) * 3 : 0; st.peck = fr > 0.35 && fr < 0.55 ? 0.8 * Math.sin((fr - 0.35) / 0.2 * Math.PI) : 0; st.look = fr > 0.7 ? Math.sin(t * 3 + ph) * 0.6 : 0; }
  else if (e.k === 'bemtevi') { a = ph + Math.floor(t / 7 + ph) * 1.3; st.look = Math.sin(t * 0.9 + ph) * 0.9; st.flap = ((t + ph) % 9) < 0.35 ? 0.9 : 0; y = 0; }
  else if (e.k === 'coruja') { const c = (t + ph) % 4; a = ph; st.look = Math.max(-1.6, Math.min(1.6, Math.sin(t * 0.5 + ph) * 2.2)); st.bob = c < 0.5 ? Math.abs(Math.sin(c / 0.5 * Math.PI)) * 1.5 : 0; }
  else if (e.k === 'sarue') { const T = t / 6 + ph, sg = Math.floor(T), fr = T - sg, A = ph + sg * 0.9 + 0.9 * Math.min(1, fr * 1.4), R = 2.2; x += Math.cos(A) * R; z += Math.sin(A) * R; a = A + Math.PI / 2; st.walk = fr < 0.72 ? t * 5 : 0; st.sniff = Math.sin(t * 6) * 0.08; st.look = fr >= 0.72 ? Math.sin(t * 1.5) * 0.5 : 0; }
  return { x, z, y, a, st };
}
// estado atual de cada membro (posição no mundo, ângulo, animação, visível)
function bxMember(e, m, t) {
  const S = e.st, ts = S.t / 1000;
  if (e.k === 'sarue') {
    const dt = t - ts;
    if (S.t && dt >= 0 && dt < 75) { const from = bxIdle(e, 0, S.p || 0, ts), tr = (e.trees || [])[S.f] || [from.x, from.z], d = Math.hypot(tr[0] - from.x, tr[1] - from.z), run = d / 4.2;
      const a = Math.atan2(tr[1] - from.z, tr[0] - from.x);
      if (dt < run) { const k = dt / run; return { x: from.x + (tr[0] - from.x) * k - Math.cos(a) * 0.4 * k, z: from.z + (tr[1] - from.z) * k - Math.sin(a) * 0.4 * k, y: 0, a, st: { walk: t * 14 }, vis: 1 }; }
      const c = (dt - run) / 1.6; if (c < 1) return { x: tr[0] - Math.cos(a) * 0.4, z: tr[1] - Math.sin(a) * 0.4, y: c * 3.2, a, st: { walk: t * 10, pitch: 1.35 }, vis: 1 };
      return { vis: 0 }; }
    const I = bxIdle(e, 0, S.s, t); I.vis = 1; return I;
  }
  const dl = m * 0.12, D = (() => { const a = bxSpot(e, S.f, m), b = bxSpot(e, S.s, m); return bxFly(e, Math.hypot(b[0] - a[0], b[1] - a[1])); })(), dt = t - ts - dl;
  if (S.t && dt < D + 0.05 && dt > -dl - 0.05) {
    if (dt < 0) { const I = bxIdle(e, m, S.f, ts); I.vis = 1; return I; }
    const A = bxIdle(e, m, S.f, ts), Bp = bxSpot(e, S.s, m), k = Math.min(1, dt / D), ek = bxEase(k), d = Math.hypot(Bp[0] - A.x, Bp[1] - A.z);
    const H = e.k === 'coruja' ? 1.2 : e.perch ? 2 + d * 0.05 : 5 + d * 0.12, ya = (e.perch ? e.spots[S.f][2] : 0), yb = (e.perch ? e.spots[S.s][2] : 0);
    const gA = e.perch ? 0 : floorAt(A.x, A.z), gB = e.perch ? 0 : floorAt(Bp[0], Bp[1]);
    return { x: A.x + (Bp[0] - A.x) * ek, z: A.z + (Bp[1] - A.z) * ek, abs: 1, yy: (e.perch ? ya + (yb - ya) * ek : gA + (gB - gA) * ek) + Math.sin(k * Math.PI) * H, a: Math.atan2(Bp[1] - A.z, Bp[0] - A.x), st: { flap: Math.sin(t * 38 + m) * 1.1, up: -0.15 }, vis: 1, fly: 1 };
  }
  const I = bxIdle(e, m, S.s, t); I.vis = 1; return I;
}
// eventos pequenos que todo mundo vê igual: pombos mansos com alguém (g = id do jogador) e saruê fingindo de morto (d = hora em que deitou)
const bxMyId = () => { const N = window.__net; return (N && N.online && N.uid) || 'eu'; };
function bxPlayer(id) { if (!id) return null; if (id === bxMyId()) return player; const N = window.__net; return (N && N.online && N.others && N.others.get(id)) || null; }
function bxEvent(e, patch) {
  const st = Object.assign({}, e.st, patch); e.st = st;
  if (bxShared() && BX.ref) { const o = { s: st.s, f: st.f | 0, p: st.p | 0, t: st.t || 0 }; if (st.g) o.g = st.g; if (st.d) o.d = st.d; BX.ref.child(e.id).set(o).catch(() => {}); }
}
function bxFlee(e, t) {   // alguém chegou perto: escolhe o próximo lugar e avisa todo mundo
  const n = e.spots.length, S = e.st, t0 = Math.round(bxNow());
  let st;
  if (e.k === 'sarue') { const I = bxIdle(e, 0, S.s, t0 / 1000); let f = 0, bd = 1e9; (e.trees || []).forEach((q, i) => { const d = Math.hypot(q[0] - I.x, q[1] - I.z); if (d < bd) { bd = d; f = i; } });
    st = { s: (S.s + 1 + Math.floor(bxH(t0 % 9973, n) * (n - 1))) % n, p: S.s, f, t: t0 }; }
  else { let s = (S.s + 1 + Math.floor(bxH(t0 % 9973, n) * (n - 1))) % n; if (s === S.s) s = (s + 1) % n; st = { s, f: S.s, t: t0 }; }
  e.st = st; e.sndF = 1;
  if (bxShared() && BX.ref) BX.ref.child(e.id).transaction(cur => (cur && typeof cur.t === 'number' && t0 - cur.t < 2500 && cur.t !== t0) ? undefined : st).catch(() => {});
}
function bxListen() {
  const on = bxShared();
  if (on && !BX.ref) { BX.ref = window.__net.db.ref('bichos'); BX.ref.on('value', s => { const v = s.val() || {}; for (const e of BX.ents) { const q = v[e.id]; if (q && typeof q.t === 'number' && typeof q.s === 'number' && q.t >= (e.st.t || 0) && q.s < e.spots.length) { if (q.t !== e.st.t) e.sndF = 1; e.st = { s: q.s, f: q.f | 0, p: q.p | 0, t: q.t }; if (typeof q.g === 'string') e.st.g = q.g.slice(0, 40); if (typeof q.d === 'number') e.st.d = q.d; } } }, () => {}); }
  if (!on && BX.ref) { BX.ref.off(); BX.ref = null; }
}
function bxToca(B, x, z) {   // toca da coruja: buraco escuro com um montinho de terra
  const g = floorAt(x, z), T = frame(x, g, z, 0), D1 = hex('#8d6b49'), D2 = hex('#a57f57'), BL = hex('#1d140d');
  box(B, T, -0.13, 0.13, 0.0, 0.03, -0.13, 0.13, BL, BL);
  for (const [u, v, h, w] of [[0.24, 0, 0.09, 0.12], [-0.22, 0.06, 0.07, 0.11], [0.04, 0.24, 0.08, 0.12], [-0.05, -0.23, 0.06, 0.12], [0.2, 0.2, 0.05, 0.09], [-0.2, -0.18, 0.05, 0.09]]) box(B, T, u - w, u + w, -0.02, h, v - w, v + w, h > 0.07 ? D2 : D1, D1);
}
// saruê: se alguém chega devagar, às vezes finge de morto (tanatose: deita de lado, língua de fora, e só levanta quando a pessoa vai embora);
// à noite, se o farol de um carro bate nele, congela olhando para a luz até o carro passar
function sarueMind(e, near, spd, runP, t) {
  const now = performance.now(), I = () => { const q = bxIdle(e, 0, e.st.s, t); return q; };
  // fingindo de morto: começa quando alguém chega devagar (avisado para todos) e dura enquanto tiver gente a menos de 9 m (mínimo 6 s, no máximo 40 s)
  const D0 = e.st.d, tn = bxNow();
  if (D0 && D0 !== e.deadEnd && tn - D0 < 40000) {
    const q = bxIdle(e, 0, e.st.s, D0 / 1000), anyNear = allPlayers().some(p => Math.hypot(p.x - q.x, p.z - q.z) < 9);
    if (tn - D0 < 6000 || anyNear) { if (!e.dead) e.dead = { x: q.x, z: q.z, a: q.a, t0: now - Math.min(400, Math.max(0, tn - D0)) }; return; }
    e.deadEnd = D0; e.dead = null; e.lock = now; return;
  }
  if (e.dead) { e.dead = null; e.lock = now; }
  if (!e.st.t || t - e.st.t / 1000 > 76) {
    if (near < 6 && !runP && spd < 2.6 && now - (e.deadNx || 0) > 60000) { e.deadNx = now; if (bxH(Math.floor(now / 1000), e.ph) < 0.45) { const D1 = Math.round(bxNow()), q = bxIdle(e, 0, e.st.s, D1 / 1000); bxEvent(e, { d: D1 }); e.dead = { x: q.x, z: q.z, a: q.a, t0: now }; return; } }
    const car = traffic.find(c => !c.off && (c.v || 0) > 1 && Math.hypot(c.x - e.cx, c.z - e.cz) < 16 && Math.cos(Math.atan2(e.cz - c.z, e.cx - c.x) - c.a_) > 0.88);
    if (car && !e.frz) { const q = I(); e.frz = { x: q.x, z: q.z, a: q.a, look: 0, until: now + 1500 }; }
    if (e.frz) { if (car) { e.frz.until = now + 1500; let rel = Math.atan2(car.z - e.frz.z, car.x - e.frz.x) - e.frz.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI; e.frz.look = Math.max(-1.2, Math.min(1.2, -rel)); }
      else if (now > e.frz.until) e.frz = null; }
  } else e.frz = null;
}
// barulho forte (buzina, campainha, latido): o bando todo voa de uma vez (os mais medrosos primeiro) e fica desconfiado por um tempo
function bxNoise(x, z, rad) {
  if (!BX.init) return; const t = bxNow() / 1000;
  for (const e of BX.ents) {
    if (!e.day || e.fly || e.dead || (e.dist || 1e9) > 140) continue;
    const d = Math.hypot((e.cx || 0) - x, (e.cz || 0) - z), r = e.k === 'coruja' ? rad * 0.5 : e.perch ? rad * 0.7 : rad;
    if (d > r || t - e.st.t / 1000 < 2.5 || performance.now() - (e.lock || 0) < 1500) continue;
    e.lock = performance.now(); e.calm = 0; e.wary = 1; bxFlee(e, t);
  }
}
function bichosPop(B, dt) {
  if (!BX.init) { if (!W || !SEGS.length) return; bichosInit(); }
  bxListen();
  const t = bxNow() / 1000, SK = window.__sky || {}, night = (SK.night || 0) > 0.55, pl = player, inLob = document.getElementById('lobby').style.display !== 'none';
  const canFlee = !inLob && !pl.onBus && !pl.busAnim;
  for (const p of (BX.tocas || [])) if (Math.abs(p[0] - pl.x) < 70 && Math.abs(p[1] - pl.z) < 70) bxToca(B, p[0], p[1]);
  for (const e of BX.ents) {
    const HR = SK.h != null ? SK.h : 12, day = e.k === 'sarue' ? night : e.k === 'coruja' ? !OWL_HUNT_ON(HR) : BIRD_DAY(HR);   // passarinhos param antes do pôr do sol; corujas à noite saem para caçar; saruê só de noite
    const s0 = e.spots[e.st.s] || e.spots[0], dd = Math.hypot(s0[0] - pl.x, s0[1] - pl.z);
    if (dd > 140) continue;
    let near = 1e9, cx = 0, cz = 0, cn = 0, flying = false, seen = false;
    const spd = pl.speed || 0, runP = pl.car ? spd > 3 : spd > 6, small = e.k === 'pombo' || e.k === 'pardal' || e.k === 'canario';
    // costume: quem chega devagar e fica quieto perto vai deixando o bando tranquilo; quem corre assusta e eles desconfiam por um tempo
    if (small) { const slow = !pl.car && spd < 2.2, prox = e.dist !== undefined && e.dist < 10;
      if (pl.sit && prox) e.calm = Math.min(1, (e.calm || 0) + dt / 3);
      else if (prox && slow && !e.fly) e.calm = Math.min(1, (e.calm || 0) + dt / (e.k === 'pombo' ? 6 : 11));
      else if (runP && e.dist < 16) e.calm = 0;
      else e.calm = Math.max(0, (e.calm || 0) - dt / 30); }
    e.wary = Math.max(0, (e.wary || 0) - dt / 40);
    let GP = null;
    if (e.k === 'pombo') {   // pombos mansos: o bando fica com quem acalmou eles (avisado para todos), enquanto essa pessoa estiver perto e não sair correndo
      const s1 = e.spots[e.st.s] || e.spots[0];
      if (day && !e.fly && ((e.calm || 0) > 0.55 || (pl.sit && e.dist < 14)) && e.st.g !== bxMyId() && performance.now() - (e.gW || 0) > 3000) {
        const cur = bxPlayer(e.st.g); if (!cur || Math.hypot(cur.x - s1[0], cur.z - s1[1]) > 14) { e.gW = performance.now(); bxEvent(e, { g: bxMyId() }); } }
      GP = bxPlayer(e.st.g);
      const on = GP && day && !e.fly && Math.hypot(GP.x - s1[0], GP.z - s1[1]) < 14 && !((GP.car ? (GP.speed || 0) > 3 : (GP.speed || 0) > 6));
      const g = on ? (GP.sit ? 1 : 0.8) : 0; e.gth = (e.gth || 0) + (g - (e.gth || 0)) * Math.min(1, dt / 2.5); }
    for (let m = 0; m < e.n; m++) {
      const q = bxMember(e, m, t); if (!q.vis) continue;
      if (e.k === 'pombo' && e.gth > 0.01 && GP && !q.fly) {   // pombos mansos chegam perto (e ciscam em volta de quem está sentado no banco)
        const o = e.off[m], an = o[2] * 7 + t * 0.06 * (m % 2 ? 1 : -1), rr = 0.85 + (m % 3) * 0.4 + Math.sin(t * 0.7 + o[2]) * 0.15, k = e.gth * 0.75;
        const tx = GP.x + Math.cos(an) * rr, tz = GP.z + Math.sin(an) * rr; q.x += (tx - q.x) * k; q.z += (tz - q.z) * k;
        if (k > 0.45) { q.a = Math.atan2(GP.z - q.z, GP.x - q.x) + Math.sin(t * 0.8 + o[2] * 5) * 1.2; q.st.peck = ((t + o[2] * 3) % 1.6) < 0.35 ? 0.9 : 0; q.st.walk = 0; } }
      if (e.k === 'coruja' && !q.fly && day) {   // vira a cabeça e acompanha quem passa perto da toca
        const dp = Math.hypot(pl.x - q.x, pl.z - q.z); if (dp < 22) { let rel = Math.atan2(pl.z - q.z, pl.x - q.x) - q.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
          const w = Math.min(1, (22 - dp) / 6); q.st.look = (q.st.look || 0) * (1 - w) + Math.max(-2.4, Math.min(2.4, -rel)) * w; if (dp < 7) q.st.bob = Math.abs(Math.sin(t * 5)) * 1.6; } }
      if (e.k === 'sarue' && day && !q.fly) {
        if (e.dead) { const k = Math.min(1, (performance.now() - e.dead.t0) / 400); q.x = e.dead.x; q.z = e.dead.z; q.a = e.dead.a; q.st = { roll: 1.45 * k, sniff: 0.4 * k, dead: 1 }; }   // fingindo de morto
        else if (e.frz) { q.x = e.frz.x; q.z = e.frz.z; q.a = e.frz.a; q.st = { look: e.frz.look, sniff: 0 }; } }
      const d = Math.hypot(q.x - pl.x, q.z - pl.z); if (d < near) { near = d; let rel = Math.atan2(pl.z - q.z, pl.x - q.x) - q.a; seen = Math.cos(rel) > -0.35; } cx += q.x; cz += q.z; cn++; if (q.fly) flying = true;
      if (!day || d > (e.k === 'pardal' || e.k === 'canario' ? 35 : e.k === 'coruja' ? 40 : 50)) continue;   // bicho pequeno longe não aparece (economiza no celular)
      const y = q.abs ? q.yy : (e.perch ? (e.spots[e.st.s] || s0)[2] : floorAt(q.x, q.z)) + (q.y || 0);
      bichoMesh(B, e.k, q.x, y, q.z, q.a, q.st);
    }
    e.cx = cn ? cx / cn : s0[0]; e.cz = cn ? cz / cn : s0[1]; e.dist = near; e.fly = flying; e.day = day;
    // chegou perto: voa / foge (bem-te-vi no poste só se chegar bem embaixo). O raio depende de como a pessoa chega:
    // correndo assusta de longe; devagar e quieto deixa chegar bem perto; por trás (fora da vista) só percebe mais tarde; desconfiado depois de um susto
    let R = e.k === 'sarue' ? 6 : e.k === 'coruja' ? (runP ? 5 : spd < 2.2 ? 2.2 : 3.6) : e.perch ? (runP ? 3.3 : 2.2) : e.k === 'pombo' ? 2.8 : 3.4;
    if (small) R = Math.max(e.gth > 0.3 ? 0.45 : 0.7, R * (runP ? 2 : 1) * (1 - 0.8 * (e.calm || 0)) * (1 + (e.wary || 0)) * (seen || runP ? 1 : 0.55));
    const since = t - e.st.t / 1000;
    if (e.k === 'sarue' && day) sarueMind(e, near, spd, runP, t);
    if (e.k === 'sarue' && (e.dead || e.frz)) { /* parado: fingindo de morto ou congelado no farol */ }
    else if (canFlee && day && near < R && !flying && since > (e.k === 'sarue' ? 76 : 2.5) && performance.now() - (e.lock || 0) > 1500) { e.lock = performance.now(); e.calm = 0; e.wary = Math.min(1, (e.wary || 0) + 0.6); bxFlee(e, t); }
    else if (canFlee && day && cn && !flying && !e.perch && e.k !== 'coruja' && since > 2.5 && performance.now() - (e.lock || 0) > 1500) {   // carro passando ou cachorro solto chegando: voam também
      const thr = traffic.some(c => !c.off && (c.v || 0) > 2 && Math.hypot(c.x - e.cx, c.z - e.cz) < (e.k === 'sarue' ? 4 : 5.5)) || (BEAGLE.d && Math.hypot(BEAGLE.d.x - e.cx, BEAGLE.d.z - e.cz) < 3.2);
      if (thr) { e.lock = performance.now(); bxFlee(e, t); } }
  }
  // morcegos: voando em volta dos postes de luz e das árvores, à noite
  if (night) for (const b of BX.bats) { if (Math.abs(b.x - pl.x) > 80 || Math.abs(b.z - pl.z) > 80) continue;
    for (let i = 0; i < b.n; i++) { const ph = t * (1.2 + i * 0.17) + b.ph + i * 2.1, an = ph + Math.sin(ph * 2.3) * 0.5, R = b.R * (1 + 0.25 * Math.sin(ph * 1.7));
      bichoMesh(B, 'morcego', b.x + Math.cos(an) * R, b.y + Math.sin(ph * 2.9) * 0.5 + i * 0.3, b.z + Math.sin(an) * R, an + Math.PI / 2, { flap: Math.sin(t * 16 + i * 3) * 0.9 }); } }
  maritFrame(B, t, SK.h != null ? SK.h : 12);
  owlHunt(B, t, SK.h != null ? SK.h : 12); ratsFrame(B, t, SK.h != null ? SK.h : 12);
  bichosSnd(dt, t, night);
}
// ---- sons dos bichos (vêm do lugar onde o bicho está) ----
function bichosSnd(dt, t, night) {
  if (!AMB.ac || !AMB.on || !AMB.bus) return; BX.tk -= dt; if (BX.tk > 0) return; BX.tk = 0.25;
  const now = AMB.ac.currentTime, pl = player, SK = window.__sky || {}, rain = (window.__wx && window.__wx.rain) || 0;
  // som que vem do bicho: some de vez depois do alcance R e vai ficando mais fraco com a distância (forte de perto, bem baixinho na borda)
  const at = (x, z, vol, R, y) => { const d = Math.hypot(x - pl.x, z - pl.z); R = R || 40; const g = ambAt(d, ambPanOf(x, z, y !== undefined ? y : floorAt(x, z) + 0.5), 1); g.gain.value = vol * 1.6 * Math.pow(Math.max(0, 1 - d / R), 1.8); return g; };
  const RANGE = { pombo: 28, pardal: 26, canario: 30, bemtevi: 48, coruja: 35, sarue: 22 };
  for (const e of BX.ents) {
    const RR = RANGE[e.k] || 30;
    if (!e.day || e.dist > RR) { e.sndF = 0; continue; }
    if (e.sndF) { e.sndF = 0; { const o = at(e.cx, e.cz, 0.7, RR, e.perch ? (e.spots[e.st.s] || e.spots[0])[2] : undefined); if (e.k === 'sarue') BIRDS.sarue(now, o); else { BIRDS.asas(now, o, e.k === 'pombo' ? 1 : e.k === 'coruja' ? 0.6 : 0.4, e.n); if (e.k === 'coruja') BIRDS.buraqueiraAlarme(now + 0.1, o); if (e.k === 'bemtevi') BIRDS.bemtevi(now + 0.3, o, 1); } } continue; }
    if (e.fly || rain > 0.4) continue;
    e.nx = e.nx || now + Math.random() * 8;
    if (now < e.nx) continue;
    const o = at(e.cx, e.cz, 0.55, RR, e.perch ? (e.spots[e.st.s] || e.spots[0])[2] : undefined);
    if (e.k === 'pombo') { BIRDS.pombo(now, o); e.nx = now + 6 + Math.random() * 10; }
    else if (e.k === 'pardal') { BIRDS.pardal(now, o); e.nx = now + 3 + Math.random() * 6; }
    else if (e.k === 'canario') { BIRDS.canario(now, o); e.nx = now + 6 + Math.random() * 10; }
    else if (e.k === 'bemtevi') { const d = BIRDS.bemtevi(now, o); if (d < 1.2 && Math.random() < 0.5) BIRDS.bemtevi(now + d + 0.6, o); e.nx = now + 8 + Math.random() * 14; }
    else if (e.k === 'coruja') { BIRDS.buraqueira(now, o); e.nx = now + 10 + Math.random() * 15; }
    else if (e.k === 'sarue') { e.nx = now + 30; }
  }
  if (BIRD_DAY(SK.h) && rain < 0.4) maritSnd(now, at);
  for (const O of OWLN) { const d = Math.hypot(O.x - pl.x, O.z - pl.z); if (d > 40) continue; O.e.nxN = O.e.nxN || now + 3; if (O.dive && !O.e.dv) { O.e.dv = 1; BIRDS.buraqueiraAlarme(now, at(O.x, O.z, 0.8, 40, O.y)); } if (!O.dive) O.e.dv = 0; if (now > O.e.nxN && !O.fly) { BIRDS.buraqueira(now, at(O.x, O.z, 0.6, 40, O.y)); O.e.nxN = now + 9 + Math.random() * 10; } }
  if (night) for (const b of BX.bats) { const d = Math.hypot(b.x - pl.x, b.z - pl.z); if (d > 15) continue; b.nx = b.nx || now + Math.random() * 4; if (now < b.nx) continue; BIRDS.morcego(now, at(b.x, b.z, 0.35, 15, b.y)); b.nx = now + 2 + Math.random() * 5; }
}
// ---- maritacas (periquitão): bandos que vão de árvore em árvore e pousam nos fios dos postes.
// O caminho de cada bando segue o relógio do servidor (um lugar a cada ~1 min), então todo mundo vê o mesmo bando no mesmo lugar.
function maritacaParts(o) {
  const body = vxPart('bx_marit_b', (b, put) => { vxEll(put, 0, 5, 0, 2.8, 3.0, 4.4, (x, y, z) => hex(y >= 6 ? (hn3(x, y, z) < 0.3 ? '#2a7428' : '#2f7f2b') : y < 4 ? '#5bb043' : '#47a23a'));
    for (const sd of [-1, 1]) { b(sd, sd, 0, 2, 0, 0, hex('#7b7d80')); b(sd, sd, 0, 0, 1, 2, hex('#6d6f72')); } });
  const head = vxPart('bx_marit_h', (b, put) => { vxEll(put, 0, 1.5, 1, 2.4, 2.4, 2.4, (x, y, z) => hex(Math.abs(x) >= 1.5 && hn3(x, y, z) > 0.8 ? '#d8342b' : y >= 3 ? '#3a9533' : '#45a23a'));
    for (const sd of [-2, 2]) { put(sd, 2, 2, hex('#141414')); put(sd, 2, 1, hex('#f0eee8')); put(sd, 3, 2, hex('#f0eee8')); put(sd, 1, 2, hex('#f0eee8')); }
    for (const [x, y, z] of [[0, 1, 4], [0, 2, 4], [0, 1, 5], [0, 0, 5], [0, 2, 5], [0, -1, 5]]) put(x, y, z, hex(y < 1 ? '#cdbf9c' : '#e9dcc0')); });
  const wing = sd => vxPart('bx_marit_w' + sd, (b, put) => { for (let y = -3; y <= 0; y++) for (let z = -7; z <= 1; z++) if (!(y === -3 && z > -1) && !(y <= -2 && z < -6)) put(0, y, z, hex(z <= -5 ? '#24602a' : y === -3 ? '#e2c23a' : '#2f8a2c')); });
  const tail = vxPart('bx_marit_t', (b, put) => { for (let z = -10; z <= 0; z++) { const w = z > -5 ? 1 : 0; b(-w, w, 0, 0, z, z, hex(z < -7 ? '#6aa83e' : '#3c8f33')); } });
  const fl = o.flap || 0, up = o.up || 0, root = { R: vRx(up), t: [0, 0, 0] }, P_ = (t, R) => vX(root, t, R || vxI);
  return [[body, root], [head, P_([0, 7.2, 3.2], vMM(vRx(-(o.peck || 0)), vRy(o.look || 0)))], [wing(1), P_([2.8, 6.6, 1.2], vRz(-fl))], [wing(-1), P_([-2.8, 6.6, 1.2], vRz(fl))], [tail, P_([0, 5.2, -3.8], vRx(-0.2 + (o.tail || 0)))]];
}
BICHOS.maritaca = { s: 0.017, nome: 'maritaca' };
const MARIT = [];
function maritInit() {
  const r = rngFor(5, 11, 77), TR = (W.trees || []).filter(t => t[2] !== 3 && Math.abs(t[0]) < 380 && Math.abs(t[1]) < 480);
  // lugar para pousar numa árvore: no alto da copa (cada tipo de árvore tem a copa numa altura)
  const treePts = (t, n) => { const [x, z, kind, s] = t, rr = rngFor(x, z, 7), rot = rr() * Math.PI, g = groundAt(x, z) - 0.2, c = Math.cos(rot), sn = Math.sin(rot), out = [];
    const W_ = (u, v) => [x + u * c - v * sn, z + u * sn + v * c];
    for (let m = 0; m < n; m++) { const q = r(); let u, v, y;
      if (kind === 1) { const top = m < 3; y = top ? 2.4 * s * 0.8 + 3.9 * s : 2.4 * s * 0.8 + 3.0 * s; const a = r() * 6.283, d = top ? r() * 0.45 * s : (0.6 + 0.3 * q) * s; u = Math.cos(a) * d; v = Math.sin(a) * d; }
      else if (kind === 2) { y = 2.2 * s + 1.7 * s; u = (m % 2 ? 1 : -1) * 2.48 * s; v = (r() - 0.5) * 3 * s; }
      else { const top = m < 4; y = top ? 2.0 * s + 3.1 * s : 2.0 * s + 2.2 * s; if (top) { u = (r() - 0.5) * 2 * s; v = (r() - 0.5) * 2 * s; } else { const a = r() * 6.283; u = Math.cos(a) * 1.4 * s; v = Math.sin(a) * 1.4 * s; } }
      const p = W_(u, v); out.push([p[0], g + y, p[1], r() * 6.283]); }
    return out; };
  // lugar para pousar num fio: em fila, todos virados para o mesmo lado
  const wirePts = (w, n) => { const t0 = 0.15 + r() * (0.7 - n * 0.3 / w.L), out = [], a = Math.atan2(w.b[2] - w.a[2], w.b[0] - w.a[0]) + (r() < 0.5 ? 1 : -1) * Math.PI / 2;
    for (let m = 0; m < n; m++) { const t = Math.min(0.92, t0 + m * 0.3 / w.L), sag = Math.sin(t * Math.PI) * 0.55; out.push([w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t - sag + 0.02, w.a[2] + (w.b[2] - w.a[2]) * t, a]); }
    return out; };
  const flock = (c, R, n, nt, nw) => {   // um bando rodando entre árvores e fios num raio R em volta de c
    const spots = [];
    const tr = TR.filter(t => Math.hypot(t[0] - c[0], t[1] - c[1]) < R).sort(() => r() - 0.5).slice(0, nt);
    const ws = WIRES.filter(w => w.L > n * 0.3 + 4 && Math.hypot((w.a[0] + w.b[0]) / 2 - c[0], (w.a[2] + w.b[2]) / 2 - c[1]) < R).sort(() => r() - 0.5).slice(0, nw);
    for (const t of tr) spots.push({ x: t[0], z: t[1], pts: treePts(t, n) });
    for (const w of ws) spots.push({ x: (w.a[0] + w.b[0]) / 2, z: (w.a[2] + w.b[2]) / 2, pts: wirePts(w, n), fio: 1 });
    if (spots.length < 2) return;
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }   // ordem da volta
    MARIT.push({ n, spots, P: 45 + r() * 30, ph: r() * 1000, off: Array.from({ length: n }, () => [r(), r(), r()]) });
  };
  // bandos onde o pessoal mais anda: Rua Darci de Carvalho (onde o jogo começa), Rua Albert Sabin, praça e ponto de ônibus
  const segMid = nm => { const L = SEGS.filter(sg => sg.n === nm); if (!L.length) return null; const sg = L[Math.floor(L.length / 2)]; return [(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2]; };
  const sp0 = W.spawn ? [W.spawn[0], W.spawn[1]] : segMid('Rua Darci de Carvalho'), sab = segMid('Rua Albert Sabin'), pr = DAMA_MESA ? [DAMA_MESA.K.o[0], DAMA_MESA.K.o[2]] : null, bs = BUS_STOPS.find(b => b.kind === 'bairro');
  if (sp0) flock(sp0, 90, 8, 4, 3);
  if (sab) flock(sab, 100, 7, 3, 4);
  if (pr) flock(bs ? [(pr[0] + bs.x) / 2, (pr[1] + bs.z) / 2] : pr, 110, 9, 4, 3);
  // e mais alguns espalhados pelo bairro
  for (let f = 0; f < 4 && TR.length; f++) flock(TR[Math.floor(r() * TR.length)], 130, 5 + Math.floor(r() * 6), 4, 3);
}
function maritAt(F, m, t) {   // posição de uma maritaca do bando no tempo t (segundos do servidor)
  // a líder (0) sai primeiro e as outras vão atrás; antes de pousar o bando dá uma volta indeciso em cima do lugar; no fio, às vezes duas brigam por espaço
  const k = Math.floor((t + F.ph) / F.P), loc = (t + F.ph) - k * F.P, n = F.spots.length, A = F.spots[((k - 1) % n + n) % n], B_ = F.spots[(k % n + n) % n];
  const a = A.pts[m], b = B_.pts[m], o = F.off[m], HV = 2.2, a0 = (F.ph * 3.1) % 6.283, rr = 3.2 + o[1] * 1.2;
  const c0 = [b[0] + Math.cos(a0) * rr, b[1] + 1.8 + o[1], b[2] + Math.sin(a0) * rr];   // começo da volta de indecisão
  const d = Math.hypot(c0[0] - a[0], c0[2] - a[2]), D = Math.min(10, Math.max(3, d / 10)), dl = m === 0 ? 0 : 0.35 + o[0] * 0.5 + m * 0.06, ft = loc - dl;
  if (ft >= 0 && ft < D) { const q = ft / D, e = bxEase(q), H = 5 + d * 0.08 + o[1] * 2, wob = Math.sin(t * 2 + o[2] * 9) * 0.6;
    const dx = c0[0] - a[0], dz = c0[2] - a[2], l = d || 1;
    return { x: a[0] + dx * e - dz / l * wob * Math.sin(q * Math.PI), y: a[1] + (c0[1] - a[1]) * e + Math.sin(q * Math.PI) * H, z: a[2] + dz * e + dx / l * wob * Math.sin(q * Math.PI), a: Math.atan2(dz, dx), st: { flap: Math.sin(t * 22 + o[2] * 7) * 1.0, up: -0.1, tail: 0.15 }, fly: 1 }; }
  if (ft >= D && ft < D + HV) { const h = (ft - D) / HV, eh = bxEase(h), an = a0 + eh * Math.PI * 1.4 * (m % 2 ? 1 : 1), r = rr * (1 - eh);
    const x = b[0] + Math.cos(an) * r, z = b[2] + Math.sin(an) * r, y = b[1] + (1.8 + o[1]) * Math.pow(1 - h, 1.6) + Math.sin(h * Math.PI * 3 + o[2] * 5) * 0.25 * (1 - h);
    return { x, y, z, a: h > 0.85 ? b[3] : an + Math.PI / 2, st: { flap: Math.sin(t * 26 + o[2] * 7) * (h > 0.9 ? 0.6 : 1.0), up: -0.25 * (1 - h), tail: 0.3 }, fly: 1 }; }
  const p = ft < 0 ? a : b, tt = t + o[2] * 10, onWire = ft < 0 ? A.fio : B_.fio;
  const st = { look: Math.sin(tt * 1.1) * 0.8, peck: (tt % 7) < 0.5 ? 0.5 : 0, flap: (tt % 13) < 0.4 ? 0.8 : 0 };
  let y = p[1], ang = p[3] + Math.sin(tt * 0.3) * (onWire ? 0.05 : 0.6);
  if (onWire && ft >= D + HV) {   // briga no fio
    const w = Math.floor((t + F.ph) / 19), lt = (t + F.ph) - w * 19, i = Math.floor(bxH(F.ph, w) * (F.n - 1));
    if (bxH(w, F.ph) < 0.55 && lt < 2.6 && (m === i || m === i + 1)) { const f = Math.sin(lt / 2.6 * Math.PI);
      ang = p[3] + (m === i ? 1 : -1) * 1.1 * f; st.flap = Math.abs(Math.sin(t * 30)) * 1.1 * f; st.peck = (lt * 5 % 1) < 0.4 ? 0.7 : 0; st.look = 0;
      if (m === i + 1) y += Math.abs(Math.sin(lt * Math.PI / 0.65)) * 0.35 * f; }
  }
  return { x: p[0], y, z: p[2], a: ang, st, fly: 0 };
}
function maritFrame(B, t, hr) {
  if (!MARIT.length) { if (MARIT.init) return; MARIT.init = true; maritInit(); }
  if (!BIRD_DAY(hr)) return;   // ativas de dia, recolhem um pouco antes do pôr do sol (passam gritando no fim da tarde, indo dormir)
  const pl = player;
  for (const F of MARIT) {
    let cx = 0, cz = 0, fly = 0, near = 1e9;
    for (let m = 0; m < F.n; m++) { const q = maritAt(F, m, t), d = Math.hypot(q.x - pl.x, q.z - pl.z); cx += q.x; cz += q.z; if (q.fly) fly++; near = Math.min(near, d);
      if (d < 90) bichoMesh(B, 'maritaca', q.x, q.y, q.z, q.a, q.st); }
    F.cx = cx / F.n; F.cz = cz / F.n; F.fly = fly; F.dist = near;
  }
}
function maritSnd(now, at) {   // gritaria do bando (gravação real; sem o arquivo fica em silêncio). Maritaca é barulhenta: ouve-se de longe
  if (!AMB.marBuf) return;
  for (const F of MARIT) { const MR = F.fly ? 90 : 60; if (F.dist > MR) continue; F.nx = F.nx || now + Math.random() * 1.5; if (now < F.nx) continue;
    const buf = AMB.marBuf, k = F.fly ? 2 + Math.floor(Math.random() * 3) : 1 + (Math.random() < 0.5 ? 1 : 0);
    AMB.marN = (AMB.marN || 0) + 1;
    for (let i = 0; i < k; i++) { const d = 0.7 + Math.random() * 1.3, off = Math.random() * Math.max(0, buf.duration - d); recPlay(buf, now + i * 0.22 + Math.random() * 0.2, at(F.cx, F.cz, F.fly ? 1.4 : 1.0, MR), off, d, 1); }
    F.nx = now + (F.fly ? 0.6 + Math.random() * 0.7 : 2.5 + Math.random() * 3.5); }
}
// ================= grama (tufos de capim perto do jogador) =================
// Só aparece num raio em volta do jogador (mais rala na borda) e só onde é grama de verdade: fora de ruas, calçadas, pisos,
// construções, água e das áreas marcadas em NOGRASS (areia, brita, bloquete). Cada tufo tem 3 folhas; a ponta balança com o vento
// no próprio desenho (vértice com marca 250). O monte de tufos é refeito só quando o jogador anda alguns metros.
let GRASS_LV = Math.max(0, Math.min(2, parseInt(lsGet('mdc_grass', '2'), 10) || 0));   // 0 desligada, 1 perto (24 m), 2 longe (40 m)
const grassR = () => LITE ? 14 : GRASS_LV === 1 ? 24 : 40;
const GR = { cells: new Map(), B: new Builder(1 << 15), vbo: null, n: 0, cx: 1e9, cz: 1e9, t: 0 };
const GRASS_CELL = 4;
function noGrass(x, z) {
  for (const q of NOGRASS) {
    if (q.t === 'c') { if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r) return true; }
    else if (q.t === 's') { if (segDistT(x, z, q.a[0], q.a[1], q.b[0], q.b[1])[0] < q.r) return true; }
    else if (q.t === 'r') { const dx = x - q.T.o[0], dz = z - q.T.o[2], u = dx * q.T.ax[0] + dz * q.T.ax[2], v = dx * q.T.az[0] + dz * q.T.az[2]; if (u > q.u0 && u < q.u1 && v > q.v0 && v < q.v1) return true; }
  }
  return false;
}
const BALDIO_LM = (W.landmarks || []).find(l => l.type === 'baldio');
function grassKind(x, z) {   // 0 grama baixa, 1 capim alto e seco (terreno baldio / morro da BMX)
  if (BALDIO_LM) { const L = BALDIO_LM, dx = x - L.x, dz = z - L.z, u = dx * L.u[0] + dz * L.u[1], v = dx * L.v[0] + dz * L.v[1]; if (u > -32 && u < 52 && v > -2 && v < 70) return 1; }
  return 0;
}
function grassCell(ci, cj) {   // tufos de uma célula de 4 m (calculados uma vez e guardados)
  const key = ci + ',' + cj; let c = GR.cells.get(key); if (c) return c;
  c = []; const r = rngFor(ci * 13.1, cj * 7.7, 41), n = 15;
  for (let k = 0; k < n; k++) {
    const x = (ci + r()) * GRASS_CELL, z = (cj + r()) * GRASS_CELL, rot = r() * Math.PI, hv = r(), fl = r(), th = r();
    if (noGrass(x, z)) continue;
    const rs = roadSurf(x, z); if (rs && rs.e < 0.5) continue;                               // rua e calçada
    if (!freeAt(x, z, 0.12)) continue;                                                     // casas, muros, cercas, troncos...
    const g = groundAt(x, z); if (floorAt(x, z) > g + 0.03) continue;                       // pisos, decks, quadras
    if (LAKE && inPoly(x, z, LAKE.pts)) continue;
    if (CREEK && creekD(x, z, CREEK) < 2.2) continue;
    if (PITCH && inPoly(x, z, PITCH.pts) && th < 0.5) continue;                             // campo: grama mais rala
    c.push([x, g, z, rot, hv, fl, th, grassKind(x, z)]);
  }
  if (GR.cells.size > 6000) GR.cells.clear();
  GR.cells.set(key, c); return c;
}
const GCOL = [[hex('#3f7a2c'), hex('#7db04a'), hex('#5f9a3a')], [hex('#7d7a3c'), hex('#c7b56a'), hex('#a39550')]];
function grassBuild() {
  const B = GR.B; B.reset();
  const RV = grassR(), R = RV + 4, px = player.x, pz = player.z,   // monta além do raio visível: na borda os tufos estão dentro da terra e vão saindo conforme o jogador chega
    ci0 = Math.floor((px - R) / GRASS_CELL), ci1 = Math.floor((px + R) / GRASS_CELL), cj0 = Math.floor((pz - R) / GRASS_CELL), cj1 = Math.floor((pz + R) / GRASS_CELL);
  for (let ci = ci0; ci <= ci1; ci++) for (let cj = cj0; cj <= cj1; cj++) {
    for (const [x, y, z, rot, hv, fl, th, kind] of grassCell(ci, cj)) {
      const d = Math.hypot(x - px, z - pz), rf = RV * (0.45 + 0.55 * (1 - th)); if (d > rf + 4) continue;   // rf: até onde esse tufo aparece (de longe, só alguns)
      const tall = kind === 1, H = (tall ? 0.55 + hv * 0.45 : 0.22 + hv * 0.2), wdt = tall ? 0.09 : 0.07, C = GCOL[kind];
      const base = jit(C[0], () => hv, 0.06), tip = jit(C[1], () => fl, 0.08), N = [th * 0.25, 0.97, 0];   // normal quase para cima; o x leva o sorteio do tufo para o shader
      for (let b = 0; b < 3; b++) {
        const a = rot + b * 2.094, ca = Math.cos(a), sa = Math.sin(a), lean = 0.08 + hv * 0.1, ox = Math.cos(a + 1.57) * 0.07 * (b - 1), oz = Math.sin(a + 1.57) * 0.07 * (b - 1);
        const bx = x + ox, bz = z + oz;
        B.v([bx - ca * wdt, y, bz - sa * wdt], N, base, 248); B.v([bx + ca * wdt, y, bz + sa * wdt], N, base, 248);
        B.v([bx + Math.cos(a + 1.57) * lean, y + H * (1 - b * 0.12), bz + Math.sin(a + 1.57) * lean], N, tip, 250);   // ponta (balança)
      }
      if (!tall && fl > 0.955) { const fc = fl > 0.98 ? hex('#f4f0e6') : hex('#f2d03a'), fy = y + H + 0.03;   // florzinha
        B.tri([x - 0.05, fy, z], [x + 0.05, fy, z], [x, fy + 0.02, z + 0.06], N, fc, 250); B.tri([x - 0.05, fy, z], [x + 0.05, fy, z], [x, fy + 0.02, z - 0.06], N, fc, 250); }
    }
  }
  if (!GR.vbo) GR.vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, GR.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(B.buf, 0, B.n * 20), gl.STATIC_DRAW);
  GR.n = B.n; GR.cx = px; GR.cz = pz;
}
function grassFrame() {   // chamado antes de desenhar: refaz quando o jogador andou ~3 m
  if (!GRASS_LV) return null;
  if (Math.hypot(player.x - GR.cx, player.z - GR.cz) > 3 || GR.lite !== LITE || GR.lv !== GRASS_LV) { GR.lite = LITE; GR.lv = GRASS_LV; grassBuild(); }
  return GR.n ? { vbo: GR.vbo, n: GR.n } : null;
}
window.__grass = { set: v => { GRASS_LV = Math.max(0, Math.min(2, +v || 0)); lsSet('mdc_grass', GRASS_LV); GR.cx = 1e9; }, GR, lv: () => GRASS_LV };
// ================= noite: ratos e corujas-buraqueiras caçando =================
// As corujas passam o dia nas tocas do morro do terreno baldio. Das 18h36 às 5h24 elas saem: voam até o muro de uma casa,
// ficam vigiando a calçada, um rato aparece correndo, a coruja mergulha, pega o rato e volta voando para a toca com ele.
// Tudo calculado pelo relógio do servidor (todo mundo vê a mesma caçada). Alguns ratos também andam pelas calçadas à noite.
const OWL_HUNT_ON = h => h >= 18.6 || h < 5.4;
const BIRD_DAY = h => h > 6.2 && h < 17.4;   // passarinhos e maritacas: param um pouco antes do pôr do sol (18h)
function ratParts(o) {
  const body = vxPart('rato_b', (b, put) => { vxEll(put, 0, 2.2, 0, 1.8, 1.7, 3.2, (x, y, z) => hex(y < 1.3 ? '#8b8178' : hn3(x, y, z) < 0.4 ? '#5c5149' : '#6c6157'));
    vxEll(put, 0, 2.2, 3.6, 1.3, 1.3, 1.6, hex('#6c6157')); put(0, 2, 5, hex('#d9a0a0')); for (const s of [-1, 1]) { put(s, 3, 4, hex('#101010')); put(s, 4, 3, hex('#d9a0a0')); put(s * 2, 4, 3, hex('#d9a0a0')); } });
  const tail = vxPart('rato_t', (b, put) => { for (let i = 0; i < 9; i++) put(Math.round(Math.sin(i * 0.6) * 0.8), Math.max(0, 1.5 - i * 0.25), -i, hex('#c99a92')); });
  const leg = vxPart('rato_l', b => b(0, 0, -1, 0, 0, 0, hex('#c99a92')));
  const w = o.walk || 0, s = k => Math.sin(w + k) * 0.7;
  return [[body, bxM(vxI, [0, 0, 0])], [tail, bxM(vRy(Math.sin(w * 0.7) * 0.3), [0, 1.6, -3])], [leg, bxM(vRx(s(0)), [1.2, 1, 2])], [leg, bxM(vRx(s(Math.PI)), [-1.2, 1, 2])], [leg, bxM(vRx(s(Math.PI)), [1.2, 1, -2])], [leg, bxM(vRx(s(0)), [-1.2, 1, -2])]];
}
BICHOS.rato = { s: 0.011, nome: 'rato' };
// rato num caminho de bueiro a bueiro: sai da grelha, corre pela beira com duas paradas para cheirar e entra no próximo bueiro
function ratPath(L, d) { d = Math.max(0, Math.min(L.L, d)); let i = 1; while (i < L.acc.length - 1 && L.acc[i] < d) i++; const a = L.pts[i - 1], b = L.pts[i], l = (L.acc[i] - L.acc[i - 1]) || 1, q = (d - L.acc[i - 1]) / l; return { x: a[0] + (b[0] - a[0]) * q, z: a[1] + (b[1] - a[1]) * q, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
const RAT_V = 2.8, RAT_STOP = 1.6;
function ratRun(L) { return L.L / RAT_V + 2 * RAT_STOP; }
function ratOnLink(L, loc, t) {   // loc = segundos desde que começou a sair do bueiro A
  if (loc < 0) return null;
  const run = ratRun(L), T0 = 1.2;
  if (loc < T0) { const p = ratPath(L, 0), q = loc / T0; return { x: p.x, z: p.z, dy: -0.14 * (1 - q), a: p.a + Math.sin(t * 3) * 0.6 * (1 - q), walk: 0 }; }   // focinho saindo da grelha
  let tm = loc - T0;
  if (tm < run) { const s1 = L.L * 0.36 / RAT_V, s2 = L.L * 0.72 / RAT_V; let d, walk = true;
    if (tm < s1) d = tm * RAT_V; else if (tm < s1 + RAT_STOP) { d = L.L * 0.36; walk = false; } else if (tm < s2 + RAT_STOP) d = (tm - RAT_STOP) * RAT_V; else if (tm < s2 + 2 * RAT_STOP) { d = L.L * 0.72; walk = false; } else d = (tm - 2 * RAT_STOP) * RAT_V;
    const p = ratPath(L, d); return { x: p.x, z: p.z, dy: 0, a: p.a + (walk ? 0 : Math.sin(t * 2.5 + L.id) * 0.5), walk: walk ? t * 30 : 0, d }; }
  tm -= run; if (tm < 0.6) { const p = ratPath(L, L.L); return { x: p.x, z: p.z, dy: -0.16 * tm / 0.6, a: p.a, walk: t * 30 }; }   // entrando no outro bueiro
  return null;
}
const OWLN = [];   // corujas caçando agora (para o som)
window.__owln = OWLN; window.__muros = MUROS;
function owlHunt(B, t, h) {
  OWLN.length = 0; for (const L of RLINKS) L.hunt = null;
  if (!OWL_HUNT_ON(h) || !MUROS.length || !RLINKS.length) return;
  const owls = BX.ents.filter(e => e.k === 'coruja');
  owls.forEach((e, oi) => {
    const toca = e.spots[0], TY = floorAt(toca[0], toca[1]);
    if (!e.links) {   // caminhos de rato perto da toca que têm um muro por perto para a coruja esperar em cima
      e.links = [];
      for (const L of RLINKS) { if (Math.hypot(L.mx - toca[0], L.mz - toca[1]) > 260 || L.L < 10) continue;
        let best = null, bd = 22; for (const m of MUROS) { const d = Math.hypot(m.x - L.mx, m.z - L.mz); if (d < bd) { bd = d; best = m; } }
        if (best) e.links.push({ L, m: best }); }
      e.links = e.links.filter((x, i) => (i + oi) % 2 === 0).slice(0, 40);
    }
    if (!e.links.length) return;
    const P = 110, ph = oi * 37.3, k = Math.floor((t + ph) / P), loc = (t + ph) - k * P, hs = Math.sin(k * 91.7 + oi * 13.1) * 43758.5, { L, m } = e.links[Math.floor((hs - Math.floor(hs)) * e.links.length)];
    const d = Math.hypot(m.x - toca[0], m.z - toca[1]), fd = Math.max(5, Math.min(22, d / 10));
    const RS = 44, tc = Math.min(18, 1.2 + (ratRun(L)) * 0.55), T1 = fd, T2 = RS + tc, T3 = T2 + 2.2, T4 = T3 + fd + 1;   // chega no muro, espera, rato sai do bueiro, mergulha, pega, volta para a toca
    if (loc > RS - 4 && loc < T4) L.hunt = e;
    const RC = ratOnLink(L, tc, t) || ratPath(L, L.L * 0.5), RY = floorAt(RC.x, RC.z);
    const fly = (ax, ay, az, bx, by, bz, q, hgt) => { const e2 = q * q * (3 - 2 * q); return { x: ax + (bx - ax) * e2, y: ay + (by - ay) * e2 + Math.sin(q * Math.PI) * hgt, z: az + (bz - az) * e2, a: Math.atan2(bz - az, bx - ax) }; };
    let O = null, rat = null, carry = false;
    if (loc < T1) { const q = loc / T1; O = fly(toca[0], TY, toca[1], m.x, m.y, m.z, q, 6 + d * 0.04); O.st = { flap: Math.sin(t * 16) * 1.2 }; }
    else if (loc < T2) { O = { x: m.x, y: m.y, z: m.z, a: m.face, st: { look: Math.sin(t * 0.6 + oi) * 1.3, bob: (loc % 5) < 0.5 ? 1 : 0 } };
      if (loc > RS) { rat = ratOnLink(L, loc - RS, t);
        if (rat) { let rel = Math.atan2(rat.z - m.z, rat.x - m.x) - m.face; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI; O.st.look = Math.max(-2.2, Math.min(2.2, -rel)); } } }
    else if (loc < T3) { const q = (loc - T2) / (T3 - T2), e2 = q * q; O = { x: m.x + (RC.x - m.x) * e2, y: m.y + (RY + 0.05 - m.y) * Math.min(1, q * 1.3), z: m.z + (RC.z - m.z) * e2, a: Math.atan2(RC.z - m.z, RC.x - m.x), st: { flap: q < 0.7 ? 0.3 : Math.sin(t * 20) * 1.3, up: 0.4 } };
      rat = { x: RC.x, z: RC.z, dy: 0, a: RC.a, walk: 0 }; if (q > 0.85) { carry = true; rat = null; } }   // o rato congela de medo
    else if (loc < T4) { const q = (loc - T3) / (T4 - T3); O = fly(RC.x, RY + 0.05, RC.z, toca[0], TY, toca[1], q, 5 + d * 0.04); O.st = { flap: Math.sin(t * 16) * 1.2 }; carry = q < 0.97; }
    if (O) { if (Math.hypot(O.x - player.x, O.z - player.z) < 90) { bichoMesh(B, 'coruja', O.x, O.y, O.z, O.a, O.st);
        if (carry) bichoMesh(B, 'rato', O.x, O.y - 0.1, O.z, O.a + 1.2, { walk: t * 8 }); }
      OWLN.push({ x: O.x, z: O.z, y: O.y, fly: !!(O.st && O.st.flap), dive: loc >= T2 && loc < T3, e }); }
    if (rat && Math.hypot(rat.x - player.x, rat.z - player.z) < 60) bichoMesh(B, 'rato', rat.x, floorAt(rat.x, rat.z) + rat.dy, rat.z, rat.a, { walk: rat.walk });
  });
}
// ratos à noite: cada caminho entre dois bueiros tem o seu rato, que sai, corre pela beira da rua e entra no próximo
function ratNow(L, t) {   // vai e volta: num ciclo do bueiro A para o B, no seguinte do B para o A
  const P = Math.max(38, ratRun(L) + 14), ph = L.id * 13.7, loc = (t + ph) % P, rev = Math.floor((t + ph) / P) % 2 === 1;
  return ratOnLink(rev ? L.rev || (L.rev = { ...L, pts: L.pts.slice().reverse(), acc: L.acc.map(a => L.L - a).reverse() }) : L, loc, t);
}
window.__ratNow = L => ratNow(L, bxNow() / 1000);
function ratsFrame(B, t, h) {
  if (!(h >= 18.8 || h < 5.2)) return;
  for (const L of RLINKS) {
    if (L.hunt || Math.abs(L.mx - player.x) > 60 + L.L / 2 || Math.abs(L.mz - player.z) > 60 + L.L / 2) continue;
    const R = ratNow(L, t); if (!R) continue;
    if (Math.hypot(R.x - player.x, R.z - player.z) > 55) continue;
    bichoMesh(B, 'rato', R.x, floorAt(R.x, R.z) + R.dy, R.z, R.a, { walk: R.walk });
  }
}
window.__bx = BX; window.__marit = MARIT; window.__maritAt = (F, m) => maritAt(F, m, bxNow() / 1000); window.__bxNoise = bxNoise; window.__traffic = traffic;
// ---- emotes rápidos: acenar, rir, dançar ----
const EMOTES = { acenar: { ic: '👋', d: 3.2 }, salve: { ic: '🖕', d: 3.0 }, rir: { ic: '😂 kkkk', d: 2.8 }, dancar: { ic: '💃🎶', d: 5.5 }, cesta2: { ic: '🏀 +2', d: 2.2 }, cesta3: { ic: '🏀 +3!', d: 2.6 }, gol: { ic: '⚽ GOOOL!', d: 2.8 } };
function emoteOf(p) {
  if (p.bp && !p.car && !p.sit && !(p.em && EMOTES[p.em] && performance.now() - (p.emT || 0) < EMOTES[p.em].d * 1000)) return { k: 'bp_' + p.bp, t: performance.now() / 1000, f: 1, ph: p.bph };   // segurando a bola de basquete
  if (!p.em || !EMOTES[p.em] || p.car || p.sit) return null;
  const t = (performance.now() - (p.emT || 0)) / 1000, d = EMOTES[p.em].d;
  if (t < 0 || t > d || (p.speed || 0) > 1.2) return null;
  return { k: p.em, t, f: Math.max(0, Math.min(1, t * 5, (d - t) * 4)) };
}
function emoteRoot(E, root) {
  if (!E) return; const t = E.t, f = E.f;
  if (E.k === 'dancar') { root.R = vMM(root.R, vMM(vRy(Math.sin(t * 4) * 0.55 * f), vRz(Math.sin(t * 8) * 0.08 * f))); root.t[1] += Math.abs(Math.sin(t * 8)) * 0.9 * f; root.t[0] += Math.sin(t * 4) * 0.5 * f; }
  if (E.k === 'rir') { root.R = vMM(root.R, vRx((0.2 + 0.07 * Math.sin(t * 28)) * f)); root.t[1] += Math.abs(Math.sin(t * 14)) * 0.25 * f; }
}
function emoteArm(E, sd, sw, el) {   // devolve [sw, el, rz extra]
  if (!E) return [sw, el, 0]; const t = E.t, f = E.f, L = (a, b) => a + (b - a) * f;
  if (E.k === 'acenar') return sd < 0 ? [L(sw, 2.75), L(el, 0.35 + 0.45 * Math.sin(t * 11)), sd * 0.35 * f] : [sw, el, 0];
  if (E.k === 'salve') return sd < 0 ? [L(sw, 1.3 + 0.06 * Math.sin(t * 7)), L(el, 1.55), sd * 0.5 * f] : [sw, el, 0];   // braço para a frente, antebraço em pé, dedo do meio levantado
  if (E.k === 'rir') return [L(sw, 0.55), L(el, 1.75), -sd * 0.1 * f];
  if (E.k === 'dancar') return [L(sw, 2.3 + 0.6 * Math.sin(t * 8 + (sd > 0 ? Math.PI : 0))), L(el, 0.9), sd * 0.4 * f];
  if (E.k === 'gol' || E.k === 'cesta2' || E.k === 'cesta3') return [L(sw, 2.85 + 0.15 * Math.sin(t * 9 + sd)), L(el, 0.25), sd * 0.3 * f];   // braços para cima comemorando
  if (E.k === 'bp_d') return sd < 0 ? [0.55 + 0.1 * (E.ph ?? 1), 0.55 + 0.6 * (E.ph ?? Math.abs(Math.sin(t * 7))), 0] : [sw, el, 0];      // quicando a bola
  if (E.k === 'bp_h') return [2.7, 1.5, -sd * 0.15];                                                         // bola acima da cabeça, pronto para arremessar
  return [sw, el, 0];
}
// mão do gesto SALVE (como na foto): costas da mão para a frente, dedo do meio em pé, indicador e anelar dobrados (nós aparecendo),
// mindinho dobrado mais baixo e o polegar aberto para fora. Cubinhos com metade do tamanho, presos no fim do antebraço.
function salveHand(out, FA, SK) {
  const S2 = shade(SK, 0.85), NAIL = [Math.min(255, SK[0] + 30), Math.min(255, SK[1] + 18), Math.min(255, SK[2] + 18)];
  const part = vxPart('salve' + SK.join('.'), b => {
    b(-1, 2, -3, -1, -1, 0, SK);                        // palma / costas da mão
    b(0, 0, -8, -4, -1, -1, SK); b(0, 0, -8, -8, 0, 0, NAIL); b(0, 0, -7, -4, 0, 0, S2);   // dedo do meio em pé
    b(-1, -1, -4, -4, -1, 0, S2); b(1, 1, -4, -4, -1, 0, S2); b(2, 2, -4, -4, 0, 0, S2);   // indicador, anelar e mindinho dobrados
    b(-2, -2, -2, -1, -1, 0, SK); b(-3, -3, -3, -2, -1, -1, SK); b(-4, -4, -3, -3, -1, -1, SK);   // polegar aberto para fora, levemente para cima
  });
  const R = vMM(FA.R, vRy(0)).map(v => v * 0.5), t = vMV(FA.R, [-0.25, -4.1, -0.25]).map((x, i) => x + FA.t[i]);   // gira a mão: costas viradas para a frente
  out.push([part, { R, t }]);
}
function vxHash(s) { let h = 7; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function buildPlayerVox(B, p, look, sk, SKN) {
  const SH = look.shirt, SH2 = shade(SH, 0.8), JE = SHORTS, JE2 = shade(SHORTS, 0.82), SK2 = shade(SKN, 0.85), HR = HAIR, WH = hex('#ffffff'), PU = hex('#1a1a1a'), BR = shade(HAIR, 0.8), MO = hex('#6a3424');
  const style = sk === 'carlos' || sk === 'kiko' ? 0 : vxHash(p === player ? player.n : p.n) % 3, F = sk === 'kiko' ? 4 : 0, kS = SKN.join('.') + '|' + SH.join('.');
  const LS = hex('#cf9c78'), LS2 = hex('#b9876a'), LSH = hex('#3d4148'), LSH2 = hex('#2c2f35'), INK = hex('#4a4440'), INK2 = hex('#665c55');   // Lucas: pele, short cinza-chumbo, tinta das tatuagens
  if (sk === 'lucas') return buildLucasVox(B, p, SKN, LS, LS2, LSH, LSH2, INK, INK2);
  if (sk === 'camila') return buildCamilaVox(B, p);
  const pelvis = vxPart('pel' + (sk === 'manoel' ? 'M' : ''), (b, put) => { b(-3, 3, 0, 1, -1, 1, JE); b(-3, 3, 2, 2, -1, 1, x => x === 0 ? hex('#c9b46a') : hex('#3b2a1e'));
    if (sk === 'manoel') { b(0, 0, 0, 0, 2, 3, hex('#efe6d2')); b(-1, 1, -1, 1, 4, 4, hex('#d23a2e')); b(-1, 1, 0, 0, 5, 5, hex('#d23a2e')); put(-1, 1, 5, WH); put(1, -1, 5, WH); put(0, 0, 5, WH); } });
  const torso = sk === 'manoel' ? vxPart('torManoel' + SKN.join('.'), (b, put) => { const BK = hex('#1c1c1f'), BK2 = hex('#141416'), LF = hex('#3fae3a'), LF2 = hex('#2f8a2c');
    b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? BK2 : BK); b(-1, 1, 6, 6, 1, 1, SKN); put(0, 5, 1, SKN); b(-1, 1, 7, 7, -1, 1, SKN);
    const leaf = ['...X...', 'X.XXX.X', '.XXXXX.', '..XXX..', '...X...'];   // folha estampada no peito
    leaf.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === 'X') put(j - 3, 5 - i, 1, i === 4 ? LF2 : LF); }));
  }) : vxPart('tor' + kS, (b, put) => { b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? SH2 : SH); b(-1, 1, 6, 6, 1, 1, SKN); put(0, 5, 1, SKN); b(-1, 1, 7, 7, -1, 1, SKN); });
  const head = sk === 'biblia' ? vxPart('hdBruno3', (b, put) => {   // Bruno: pele morena, cabelo escuro bagunçado com franja, bigode fino e cavanhaque no queixo, lábios grossos entreabertos
    const BS = hex('#b98563'), BS2 = hex('#a3714f'), BD = hex('#3a2a20'), HB = hex('#221a14'), HB2 = hex('#33271e');
    b(-3, 3, 0, 7, -3, 3, BS); b(-4, -4, 1, 4, -2, 2, BS); b(4, 4, 1, 4, -2, 2, BS); b(-2, 2, -1, -1, -2, 2, BS);   // rosto arredondado
    b(-1, 1, -2, -2, 0, 2, BS);   // cavanhaque no queixo
                         // bigode fino caindo nos cantos
    b(-1, 1, 1, 1, 3, 3, hex('#a8665d')); b(-1, 1, 0, 0, 3, 3, hex('#b97c70')); put(0, 0, 4, hex('#c48a7e')); put(0, 1, 3, hex('#5a3029'));   // lábios grossos entreabertos
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#2a1a12')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#eadfd4')); b(ex, ex + 1, 5, 5, 3, 3, BS2); b(ex, ex + 1, 6, 6, 3, 3, HB2); }   // olhos escuros com pálpebra pesada
    b(-1, 1, 3, 3, 4, 4, BS); put(0, 4, 4, BS); put(-1, 3, 5, BS2); put(1, 3, 5, BS2);   // nariz largo
    // cabelo escuro volumoso e bagunçado, franja grossa caindo na testa, laterais por cima das orelhas
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 4; z++) for (let y = 6; y <= 11; y++) { const d = x * x / 26 + (z + 0.5) * (z + 0.5) / 22 + (y - 7.5) * (y - 7.5) / 9; if (d < 1.05 && !(z >= 3 && y < 7) && ((x * 5 + y * 7 + z * 3) % 6 !== 0 || d < 0.75)) put(x, y, z, (x + y + z) % 3 ? HB : HB2); }
    b(-4, -4, 2, 6, -4, 1, HB); b(4, 4, 2, 6, -4, 1, HB); b(-3, 3, 1, 6, -4, -4, HB);
    for (const [x, y] of [[-3, 6], [-2, 6], [-1, 6], [1, 6], [2, 6], [3, 6], [-2, 5], [2, 5], [3, 5]]) put(x, y, 4, HB);   // franja
    }) : sk === 'manoel' ? vxPart('hdManoel', (b, put) => {   // Manoel: rosto largo, olhos apertados de sorriso, sorrisão com dentes, barba rala, cabelo curto penteado para trás
    const MS = hex('#d8ab92'), MS2 = hex('#c39479'), BEARD = hex('#8a6e5e'), HB = hex('#2b211b'), HB2 = hex('#3d3027');
    b(-3, 3, 0, 7, -3, 3, MS); b(-4, -4, 0, 5, -2, 2, MS); b(4, 4, 0, 5, -2, 2, MS);    // rosto largo
    b(-3, 3, -1, -1, -2, 2, MS); b(-5, -5, 2, 4, -1, 0, MS2); b(5, 5, 2, 4, -1, 0, MS2);
    b(-3, 3, -1, -1, 1, 3, BEARD); b(-4, -4, -1, 1, 0, 2, BEARD); b(4, 4, -1, 1, 0, 2, BEARD); b(-2, 2, 0, 0, 3, 3, BEARD); put(-1, 2, 3, BEARD); put(1, 2, 3, BEARD);   // barba rala
    for (const ex of [-2, 1]) { b(ex, ex + 1, 4, 4, 3, 3, hex('#3a2a22')); b(ex, ex + 1, 3, 3, 3, 3, MS2); b(ex - (ex < 0 ? 1 : 0), ex + 1 + (ex > 0 ? 1 : 0), 5, 5, 3, 3, HB); }   // olhos apertados + sobrancelhas grossas
    b(-1, 1, 3, 3, 4, 4, MS); put(0, 4, 4, MS); b(-1, 1, 2, 2, 4, 4, MS2);               // nariz largo
    b(-2, 2, 1, 1, 3, 3, hex('#f0ebe0')); put(-3, 1, 3, hex('#b77a6d')); put(3, 2, 3, hex('#b77a6d')); b(-2, 2, 2, 2, 3, 3, hex('#b77a6d'));   // sorrisão com dentes (um canto mais alto)
    // cabelo curto penteado para trás, entradas nas têmporas
    b(-3, 3, 8, 8, -3, 3, HB); b(-2, 2, 9, 9, -3, 2, HB2); b(-1, 3, 7, 7, 3, 3, HB); b(-2, 3, 8, 8, 4, 4, HB);
    b(-4, -4, 5, 8, -3, 0, HB); b(4, 4, 5, 8, -3, 0, HB); b(-3, 3, 3, 8, -4, -4, HB);
  }) : sk === 'miguel' ? vxPart('hdMiguel', (b, put) => {   // Miguel: rosto largo, barba rala, sobrancelhas grossas, olhos claros com o esquerdo (da foto) caído, cabelo curto degradê
    const MS = hex('#c99878'), MS2 = hex('#b48467'), BEARD = hex('#8f6d58'), HB = hex('#2a201a'), HB2 = hex('#4a3a30'), EY = hex('#2a1a12');
    b(-3, 3, 0, 7, -3, 3, MS); b(-4, -4, 1, 4, -2, 2, MS); b(4, 4, 1, 4, -2, 2, MS);    // rosto largo, bochechas cheias
    b(-3, 3, -1, -1, -2, 2, MS); b(-5, -5, 2, 4, -1, 0, MS2); b(5, 5, 2, 4, -1, 0, MS2);   // queixo largo + orelhas
    b(-3, 3, -1, 0, 3, 3, BEARD); b(-4, -4, 0, 2, 1, 2, BEARD); b(4, 4, 0, 2, 1, 2, BEARD); b(-3, 3, -1, -1, 1, 2, BEARD);   // barba rala no queixo e mandíbula
    b(-1, 1, 2, 2, 3, 3, BEARD);                                                          // bigode ralo
    // olhos: o da direita de quem olha (lado esquerdo dele) mais caído e meio fechado
    put(-2, 4, 3, hex('#efe6dc')); put(-1, 4, 3, EY); b(-2, -1, 5, 5, 3, 3, MS2);
    put(1, 3, 3, EY); put(2, 3, 3, hex('#efe6dc')); b(1, 2, 4, 5, 3, 3, MS2);
    b(-3, -1, 6, 6, 3, 3, HB); b(1, 3, 6, 6, 3, 3, HB);                                   // sobrancelhas grossas
    b(-1, 1, 3, 3, 4, 4, MS); put(0, 4, 4, MS); b(-1, 1, 2, 2, 4, 4, MS2);               // nariz largo
    b(-1, 1, 1, 1, 3, 3, hex('#a8706a'));                                                 // lábios cheios fechados
    // cabelo curto: um pouco mais alto em cima, degradê nas laterais
    // cabelo crespo curtinho em cima (bolinhas de cacho), degradê baixo nas laterais e nuca, contorno reto na testa
    const FADE = hex('#7a6252'), FADE2 = hex('#5a463a');
    b(-3, 3, 8, 8, -3, 3, HB); b(-3, 3, 7, 7, 3, 3, HB);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if ((x * 5 + z * 3 + 7) % 3) put(x, 9, z, (x + z) % 2 ? HB : hex('#1d1612'));   // textura de cachos
    for (const [x, z] of [[-2, -2], [0, 1], [2, -1], [-1, 3], [1, -3], [3, 2]]) put(x, 10, z, HB);
    b(-4, -4, 7, 8, -3, 2, HB); b(4, 4, 7, 8, -3, 2, HB); b(-3, 3, 7, 8, -4, -4, HB);
    b(-4, -4, 5, 6, -3, 1, FADE2); b(4, 4, 5, 6, -3, 1, FADE2); b(-3, 3, 5, 6, -4, -4, FADE2);   // degradê
    b(-4, -4, 3, 4, -3, 0, FADE); b(4, 4, 3, 4, -3, 0, FADE); b(-3, 3, 2, 4, -4, -4, FADE);
  }) : sk === 'carlos' ? vxPart('hdCarlos', (b, put) => {   // Carlos: rosto redondo e cheio, orelhas de abano, olhos meio fechados, sobrancelhas grossas, franja bagunçada caída na testa
    const CS = hex('#d9a684'), CS2 = hex('#c48f6d'), EAR = hex('#d98a72'), HB = hex('#3b2a20'), HB2 = hex('#4e3828');
    b(-3, 3, 0, 7, -3, 3, CS); b(-4, -4, 1, 4, -2, 2, CS); b(4, 4, 1, 4, -2, 2, CS);   // bochechas cheias
    b(-2, 2, -1, -1, -2, 2, CS);                                                        // queixo redondo
    b(-5, -5, 2, 5, -1, 0, EAR); b(5, 5, 2, 5, -1, 0, EAR); put(-5, 3, 1, EAR); put(5, 3, 1, EAR);   // orelhas de abano
    for (const ex of [-2, 1]) { b(ex, ex + 1, 4, 4, 3, 3, CS2); put(ex + (ex < 0 ? 0 : 1), 3, 3, PU); put(ex + (ex < 0 ? 1 : 0), 3, 3, hex('#f1e7dc'));   // olhos meio fechados (pálpebra pesada)
      b(ex - (ex < 0 ? 1 : 0), ex + 1 + (ex > 0 ? 1 : 0), 5, 5, 3, 3, HB); }              // sobrancelhas grossas e retas
    b(-1, 1, 2, 2, 4, 4, CS2); put(0, 3, 4, CS); put(-1, 2, 3, CS2); put(1, 2, 3, CS2); // nariz largo
    b(-1, 1, 1, 1, 3, 3, hex('#b97568')); put(2, 1, 3, CS2);                           // lábios fechados, sorrisinho de lado
    // cabelo castanho-escuro bagunçado com franja caindo de lado na testa
    b(-4, 4, 7, 9, -4, 3, (x, y, z) => (x * 3 + y + z * 2) % 4 ? HB : HB2);
    b(-4, -4, 3, 6, -4, 1, HB); b(4, 4, 4, 6, -4, 1, HB); b(-3, 3, 2, 6, -4, -4, HB);
    for (const [x0, x1, y] of [[-3, 2, 6], [-1, 3, 5.5], [0, 2, 5]]) b(x0, x1, Math.floor(y), Math.floor(y), 3, 4, HB);   // franja
    for (const [x, y, z] of [[-3, 10, 0], [-1, 10, 1], [2, 10, -1], [3, 9, 3], [-4, 9, 2], [1, 10, -3]]) put(x, y, z, HB2);   // fios soltos
  }) : sk === 'kiko' ? vxPart('hdKiko', (b, put) => {   // Kiko: testa alta enrugada, olhos arregalados, nariz marcado, boca aberta mostrando os dentes, cabelo escuro volumoso
    const KS = hex('#d6a17c'), KS2 = hex('#c08a66'), KS3 = hex('#b07a58');
    b(-3, 3, 0, 9, -3, 3, KS); b(-2, 2, -1, -1, -2, 2, KS);                    // cabeça alongada + queixo fino
    b(-4, -4, 2, 4, -1, 0, KS2); b(4, 4, 2, 4, -1, 0, KS2);                     // orelhas
    for (const y of [7, 8]) b(-2, 2, y, y, 3, 3, (x) => (x + y) % 2 ? KS3 : KS2);   // rugas da testa
    for (const ex of [-3, 1]) { b(ex, ex + 1, 3, 4, 3, 3, WH); put(ex + (ex < 0 ? 1 : 0), 3, 4, hex('#5d6a74')); put(ex + (ex < 0 ? 1 : 0), 4, 4, PU);   // olhos arregalados (branco em volta da íris)
      b(ex, ex + 1, 6, 6, 3, 3, BR); }                                           // sobrancelhas levantadas
    b(0, 0, 2, 3, 4, 4, KS2); put(0, 1, 5, KS3);                                // nariz
    b(-1, 1, 0, 0, 3, 3, hex('#7a3a2e')); b(-1, 1, 1, 1, 3, 3, hex('#f2efe6')); put(-2, 1, 3, hex('#7a3a2e')); put(2, 1, 3, hex('#7a3a2e'));   // boca aberta com os dentes
    b(-1, 1, -1, -1, 3, 3, hex('#b8786a'));                                     // lábio de baixo
    // cabelo: volume bagunçado em cima, laterais curtas
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) for (let y = 9; y <= 12; y++) { const d = x * x / 18 + (z + 0.5) * (z + 0.5) / 15 + (y - 9.5) * (y - 9.5) / 6; if (d < 1.1 && !(z === 3 && y < 10) && ((x * 5 + y * 7 + z * 3) % 5 !== 0 || d < 0.7)) put(x, y, z, (x + y * 2 + z) % 3 ? HR : shade(HR, 1.3)); }
    b(-4, -4, 5, 9, -3, 1, HR); b(4, 4, 5, 9, -3, 1, HR); b(-3, 3, 3, 9, -4, -4, HR);
  }) : vxPart('hd' + style + sk + SKN.join('.'), (b, put) => {
    b(-3, 3, 0, 6 + F, -3, 3, SKN); b(-4, -4, 2, 3, -1, 0, SK2); b(4, 4, 2, 3, -1, 0, SK2);
    for (const ex of [-2, 1]) { const droop = sk === 'miguel' && ex < 0 ? 1 : 0; put(ex, 3 - droop, 3, WH); put(ex + 1, 3 - droop, 3, PU); b(ex, ex + 1, 4, 4, 3, 3, droop ? SK2 : BR); }
    put(0, 2, 4, SK2); b(-1, 1, 1, 1, 3, 3, MO);
    if (F) b(-2, 2, 6, 6, 3, 3, shade(SKN, 0.9));
    const y = F;
    if (style === 0) { b(-3, 3, 6 + y, 7 + y, -3, 3, HR); b(-3, 3, 4 + y, 5 + y, -3, -3, HR); b(-4, -4, 4 + y, 6 + y, -3, 2, HR); b(4, 4, 4 + y, 6 + y, -3, 2, HR); b(-3, 3, 5 + y, 5 + y, 3, 3, HR); }
    if (style === 1) { const CP = hex('#c23a2a'); b(-4, 4, 6, 8, -4, 3, CP); b(-3, 3, 6, 6, 4, 6, CP); b(-4, -4, 3, 5, -3, 1, HR); b(4, 4, 3, 5, -3, 1, HR); put(0, 8, -1, WH); }
    if (style === 2) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) for (let yy = 5; yy <= 9; yy++) { const d = x * x / 20 + (z + 0.5) * (z + 0.5) / 16 + (yy - 6) * (yy - 6) / 10; if (d < 1.15 && !(z === 3 && yy < 6) && ((x * 7 + yy * 3 + z * 5) % 4 !== 0 || d < 0.8)) put(x, yy, z, (x + yy + z) % 3 ? HR : shade(HR, 1.25)); }
  });
  const uArm = vxPart('ua' + (sk === 'manoel' ? 'M' : '') + kS, b => { b(-1, 0, -2, 0, -1, 1, sk === 'manoel' ? hex('#141416') : SH2); b(-1, 0, -4, -3, -1, 1, SKN); });
  const fArm = vxPart('fa' + SKN.join('.'), b => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2); });
  const fArmGun = vxPart('fg' + SKN.join('.'), b => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const fArmBib = vxPart('fb' + SKN.join('.'), (b, put) => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2);
    b(-3, 1, -9, -4, 1, 1, hex('#1c1714')); b(-3, 1, -9, -4, 2, 2, hex('#f1ead6')); b(-3, 1, -9, -4, 3, 3, hex('#1c1714')); b(-1, -1, -8, -5, 4, 4, hex('#d8b24a')); b(-2, 0, -7, -7, 4, 4, hex('#d8b24a')); put(-2, -3, 2, hex('#a3262a')); });
  const thigh = vxPart('th', b => b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? JE2 : JE));
  const shin = vxPart('sh', b => b(-1, 1, -3, -1, -1, 1, (x, y) => y === -3 ? JE2 : JE));
  const foot = vxPart('ft', b => { b(-1, 1, -3, -3, -2, 3, hex('#3a3a3a')); b(-1, 1, -2, -1, -1, 3, (x, y, z) => z === 3 && y === -1 ? hex('#c8c8c8') : SHOE); });
  // animação
  const t = performance.now() / 1000, w = p.sit ? 0 : Math.min(1, (p.speed || 0) / 3), ph = p.walk || 0, s_ = Math.sin(ph), c_ = Math.cos(ph), br = Math.sin(t * 1.8 + (p.x || 0)) * (1 - w);
  // corrida (como a do Caudinho): corpo inclinado para a frente, joelho sobe alto, calcanhar quase no bumbum na volta, braços dobrados balançando forte e um pulinho a cada passada
  const rn = p.sit || p.car ? 0 : Math.max(0, Math.min(1, ((p.speed || 0) - 5) / 5));
  const bob = w * (-0.55 + 0.55 * Math.abs(c_)) * (1 - rn) + rn * (-0.2 + 1.1 * Math.abs(c_)) + br * 0.08 - (p.land > 0 ? Math.sin(p.land / 0.2 * Math.PI) * 1.1 : 0);   // amortece a queda
  const BK = p.car ? bikeRig(p) : null;
  const root = BK ? { R: vRy(0), t: [0, BK.y, BK.z] } : { R: vMM(vRy(w * s_ * 0.12), vRz(w * c_ * 0.035)), t: [0, 12 + bob, 0] };
  const EM = BK ? null : emoteOf(p); emoteRoot(EM, root);
  const out = [[pelvis, root]];
  const tor = vX(root, [0, 3, 0], BK ? vRx(-BK.lean) : vMM(vRy(-w * s_ * (0.22 + 0.1 * rn)), vRx(-0.06 * w + 0.3 * rn + br * 0.015)));
  out.push([torso, tor]);
  const hd = vX(tor, [0, 8, 0], vMM(vRy(w * s_ * 0.12 * (1 - rn * 0.5)), vRx(0.04 * w * Math.abs(c_) - 0.22 * rn - br * 0.02)));
  if (sk === 'carlos') hd.R = hd.R.map(v => v * 2);
  out.push([head, hd]);
  for (const sd of [-1, 1]) {   // sd = +1: lado esquerdo do personagem (x+)
    const q = sd < 0 ? ph : ph + Math.PI, ls = Math.sin(q);
    let hip, knee, ank;
    if (BK) [hip, knee, ank] = BK.legs[sd < 0 ? 0 : 1];
    else if (p.sit) { hip = Math.PI / 2; knee = Math.PI / 2; ank = 0; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); hip = (0.55 + (sd < 0 ? 0.25 : -0.05)) * k; knee = 1.15 * k; ank = 0.35 * k; }   // no ar: encolhe as pernas
    else { hip = w * ls * 0.48; knee = w * (0.08 + 0.75 * Math.max(0, -Math.sin(q - 0.5)) ** 1.4) + (1 - w) * 0.03; ank = knee - hip + w * 0.18 * Math.max(0, Math.cos(q));
      if (rn > 0) {   // passada de corrida
        const hR = 0.15 + ls * 0.8 + 0.25 * Math.max(0, Math.cos(q)), kR = 0.25 + 1.55 * Math.max(0, -Math.sin(q - 0.9)) ** 1.2 + 0.5 * Math.max(0, ls), aR = kR - hR - 0.15;
        hip = hip * (1 - rn) + hR * rn; knee = knee * (1 - rn) + kR * rn; ank = ank * (1 - rn) + aR * rn; } }
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), shn = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(shn, [0, -3, 0], vRx(p.sit ? 0 : ank));
    out.push([thigh, th], [shin, shn], [foot, ft]);
    const armed = p.gun !== undefined && sd < 0, bib = sk === 'biblia' && sd > 0;
    let sw = -w * ls * 0.5 + br * 0.03 * sd, el = 0.18 + w * (0.25 + 0.3 * Math.max(0, -ls));
    if (rn > 0) { sw = sw * (1 - rn) + (-ls * 0.95 + 0.15) * rn; el = el * (1 - rn) + (1.35 + 0.25 * Math.max(0, ls)) * rn; }   // correndo: braços dobrados, balançando forte
    if (p.sit) { sw = 0.35; el = 0.6; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); sw = sw * (1 - k) - 0.55 * k; el = el * (1 - k) + 0.9 * k; }   // braços sobem no ar
    if (BK) { sw = BK.sw; el = BK.el; }
    let erz = 0; if (!armed && !bib) [sw, el, erz] = emoteArm(EM, sd, sw, el);
    if (sk === 'carlos' && EM && EM.k === 'bp_h' && !armed && !bib) { sw = 1.35; el = 0.45; erz = -sd * 0.3; }   // Carlos segura a bola na frente do peito (não acima do cabeção)
    else if (sk === 'carlos' && sw > 0.8) {   // cabeção do Carlos: braço erguido abre para o lado, por fora da cabeça, e o antebraço não dobra para dentro dela
      const k = Math.min(1, (sw - 0.8) / 1.2); erz += sd * 1.05 * k; el = Math.min(el, 1.5 - 0.9 * k); }
    if (armed) { sw = Math.PI / 2 + p.gun; el = 0; }
    if (bib) { sw = 0.45 + br * 0.02; el = 1.25; }
    const ua = vX(tor, [sd * 4.5, 6, 0], vMM(vRx(sw), vRz(sd * (armed ? 0 : 0.06 + 0.02 * br) + erz)));
    const fa = vX(ua, [0, -4.5, 0], vRx(el));
    const off = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
    out.push([uArm, off(ua)], [armed ? fArmGun : bib ? fArmBib : fArm, off(fa)]);
    if (EM && EM.k === 'salve' && sd < 0 && !armed && !bib && EM.f > 0.6) salveHand(out, off(fa), SKN);
  }
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.755 * PSC : floorAt(p.x, p.z) + 0.02 + (p.car ? 0 : (p.jy || 0) + (p.climbY || 0) + (p.by || 0)), p.z, p.a), PSC);
  vxDraw(B, T, out);
}
// ================= Lucas / Rimis: musculoso, sem camisa, short e chinelo; cabeça raspada, bigodão, barba rala, brinco, tatuagens =================
function buildLucasVox(B, p, SKN, LS, LS2, LSH, LSH2, INK, INK2) {
  const HB = hex('#1e1813'), STB = hex('#8f6f5a'), STB2 = hex('#a07c64'), WH = hex('#f2ece4');
  const pelvis = vxPart('pelL', (b, put) => { b(-3, 3, 0, 1, -1, 1, LSH); b(-3, 3, 2, 2, -1, 1, LSH2); put(0, 2, 2, hex('#d9d4cc')); put(-1, 1, 2, hex('#d9d4cc')); });   // short cinza com cordão
  const torso = vxPart('torL', (b, put) => {   // tronco em V: cintura estreita, peito largo, peitoral e abdômen marcados
    b(-3, 3, 0, 2, -1, 1, LS); b(-4, 4, 3, 6, -2, 1, LS); b(-3, 3, 7, 7, -2, 1, LS);   // cintura, peito/costas, trapézio
    b(-4, -1, 4, 6, 2, 2, LS); b(1, 4, 4, 6, 2, 2, LS); b(-4, 4, 3, 3, 2, 2, LS2);   // peitorais (com sombra embaixo)
    put(-2, 4, 3, LS2); put(2, 4, 3, LS2);   // mamilos
    for (const y of [0, 1, 2]) { put(-1, y, 2, LS); put(1, y, 2, LS); put(0, y, 2, LS2); }   // gomos do abdômen com a linha no meio
    put(0, 0, 2, hex('#8a6450'));   // umbigo
    b(-1, 1, 8, 8, -1, 1, LS);   // pescoço
    // tatuagem: crânio de dinossauro desenhado no peitoral direito
    const tat = ['.XXXX', 'X.X.X', 'XXXXX', 'X.X..'];
    tat.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === 'X') put(-5 + j, 6 - i, 2, i % 2 ? INK2 : INK); }));
  });
  const head = vxPart('hdLucas9', (b, put) => {   // rosto da foto: cabeça raspada, óculos retangulares, sobrancelhas grossas, bigodão, barba rala grisalha, brinco
    const ST = hex('#8a7466'), ST2 = hex('#a48d7d'), MU = hex('#2b211c'), MU2 = hex('#3d3029'), GL = hex('#6a5248'), SC = hex('#a07a64');
    b(-3, 3, 0, 7, -3, 3, LS); b(-2, 2, -1, -1, -2, 2, LS); b(-2, 2, 8, 8, -2, 2, LS);   // rosto oval, testa alta, topo arredondado
    b(-4, -4, 2, 4, -1, 0, LS2); b(4, 4, 2, 4, -1, 0, LS2);   // orelhas
    put(5, 1, 0, hex('#b9bcc2')); put(5, 0, 0, hex('#8d9096'));   // argola prateada
    // cabelo raspado bem baixinho (máquina zero): só a cor do cabelo rente na pele, sem volume; testa alta livre
    const HA = hex('#3e332c'), HA2 = hex('#56463b'), HA3 = hex('#6d5646');
    for (let x = -3; x <= 3; x++) for (let y = 4; y <= 8; y++) for (let z = -3; z <= 3; z++) {
      const shell = y === 8 ? Math.abs(x) <= 2 && Math.abs(z) <= 2 : (Math.abs(x) === 3 || z === -3 || y === 7);
      if (!shell) continue;
      if (y < 8 && z >= 2) continue;   // testa e têmporas na frente
      if (Math.abs(x) === 3 && y < 6 && z >= 0) continue;   // costeleta curta acima da orelha
      put(x, y, z, [HA, HA2, HA, HA3][(x * 7 + y * 3 + z * 5 + 99) % 4]);
    }
    b(-2, 2, 2, 6, -3, -3, HA); for (let x = -2; x <= 2; x++) put(x, 3, -3, HA2);   // nuca
    // barba rala grisalha no maxilar, queixo e bochecha de baixo
    for (let x = -3; x <= 3; x++) for (let y = -1; y <= 3; y++) for (let z = -2; z <= 3; z++) {
      const out = Math.abs(x) === 3 || z === 3 || y === -1 || (y === 0 && z >= 1);
      if (!out) continue;
      if (z === 3 && y >= 1 && Math.abs(x) <= 2) continue;   // boca e bigode
      if (y >= 2 && Math.abs(x) < 3) continue;
      if (Math.abs(x) === 3 && y === 3 && z < 1) continue;
      put(x, y, z, [ST, ST2, LS2][(x * 5 + y * 3 + z + 30) % 3]);
    }
    b(-3, 3, 2, 2, 3, 3, MU); b(-1, 1, 2, 2, 4, 4, MU2); put(-3, 1, 3, MU); put(3, 1, 3, MU); put(-3, 0, 3, MU2); put(3, 0, 3, MU2);   // bigodão largo descendo nos cantos
    b(-2, 2, 1, 1, 3, 3, hex('#c08378')); put(0, 1, 4, hex('#cf958a'));   // lábios rosados
    b(-1, 1, 3, 3, 4, 4, LS); put(0, 3, 5, LS2); put(0, 2, 4, LS2);   // nariz
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#4a3020')); put(ex + (ex < 0 ? 0 : 1), 4, 3, WH); }   // olhos castanhos
       // sobrancelhas grossas
  });
  const glasses = vxPart('glL2', b => {   // óculos em meia escala: armação retangular fina (meio cubinho)
    const G = hex('#3b2e29');
    for (const sg of [-1, 1]) { b(sg < 0 ? -7 : 1, sg < 0 ? -1 : 7, 7, 7, 8, 8, G); b(sg < 0 ? -7 : 1, sg < 0 ? -1 : 7, 10, 10, 8, 8, G); b(sg * 7, sg * 7, 8, 9, 8, 8, G); b(sg, sg, 8, 9, 8, 8, G);   // aro
      b(sg * 8, sg * 8, 10, 10, 0, 8, G); }   // hastes até a orelha
    b(0, 0, 9, 9, 8, 8, G);   // ponte
    const SB = hex('#2b211c'); b(-7, -2, 11, 11, 7, 7, SB); b(-6, -3, 12, 12, 7, 7, SB); b(2, 7, 11, 11, 7, 7, SB); b(3, 6, 12, 12, 7, 7, SB);   // sobrancelhas grossas logo acima da armação
  });
  const uArm = vxPart('uaL', b => b(-1, 1, -4, 0, -1, 1, (x, y) => y === 0 ? LS2 : LS));   // braço grosso, ombro redondo
  const fArmR = vxPart('faLr', b => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2); });
  const fArmL = vxPart('faLl', (b, put) => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2);   // antebraço esquerdo tatuado: lua e pinheiros
    put(0, -1, 0, INK2); put(-1, -3, 0, INK); put(-1, -4, 0, INK2); put(0, -4, -1, INK); put(-1, -2, -1, INK2); });
  const fArmGun = vxPart('fgL', b => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const thigh = vxPart('thL', b => { b(-1, 1, -3, -1, -1, 1, LSH); b(-1, 1, -4, -4, -1, 1, LSH2); b(-1, 1, -6, -5, -1, 1, LS); });   // short até o meio da coxa
  const shin = vxPart('shL', b => b(-1, 1, -3, -1, -1, 1, (x, y, z) => z === 1 && y === -1 ? LS2 : LS));
  const foot = vxPart('ftL', (b, put) => { b(-1, 1, -3, -3, -2, 3, hex('#1d1d20')); b(-1, 1, -2, -2, -1, 3, LS); put(0, -2, 2, hex('#1d1d20')); b(-1, 1, -2, -2, 1, 1, hex('#1d1d20')); b(-1, 1, -1, -1, -1, 0, LS2); });   // chinelo de dedo
  rigVox(B, p, { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL, fArmR, fArmGun, skin: LS }, 5.5);
}
// esqueleto animado comum dos personagens em cubinhos com peças próprias (Lucas, Camila...)
function rigVox(B, p, Pt, shX) {
  const { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL, fArmR, fArmGun } = Pt;
  const t = performance.now() / 1000, w = p.sit ? 0 : Math.min(1, (p.speed || 0) / 3), ph = p.walk || 0, s_ = Math.sin(ph), c_ = Math.cos(ph), br = Math.sin(t * 1.8 + (p.x || 0)) * (1 - w);
  const rn = p.sit || p.car ? 0 : Math.max(0, Math.min(1, ((p.speed || 0) - 5) / 5));   // corrida
  const bob = w * (-0.55 + 0.55 * Math.abs(c_)) * (1 - rn) + rn * (-0.2 + 1.1 * Math.abs(c_)) + br * 0.08 - (p.land > 0 ? Math.sin(p.land / 0.2 * Math.PI) * 1.1 : 0);   // amortece a queda
  const BK = p.car ? bikeRig(p) : null;
  const root = BK ? { R: vRy(0), t: [0, BK.y, BK.z] } : { R: vMM(vRy(w * s_ * 0.12), vRz(w * c_ * 0.035)), t: [0, 12 + bob, 0] };
  const EM = BK ? null : emoteOf(p); emoteRoot(EM, root);
  const out = [[pelvis, root]];
  const tor = vX(root, [0, 3, 0], BK ? vRx(-BK.lean) : vMM(vRy(-w * s_ * (0.22 + 0.1 * rn)), vRx(-0.06 * w + 0.3 * rn + br * 0.02)));
  out.push([torso, tor]);
  const hdM = vX(tor, [0, 9, 0], vMM(vRy(w * s_ * 0.12 * (1 - rn * 0.5)), vRx(0.04 * w * Math.abs(c_) - 0.22 * rn - br * 0.02)));   // correndo: cabeça olha para a frente
  out.push([head, hdM]); if (glasses) out.push([glasses, { R: hdM.R.map(v => v * 0.5), t: hdM.t }]);
  if (Pt.extraTor) out.push([Pt.extraTor, tor]);
  for (const sd of [-1, 1]) {
    const q = sd < 0 ? ph : ph + Math.PI, ls = Math.sin(q);
    let hip, knee, ank;
    if (BK) [hip, knee, ank] = BK.legs[sd < 0 ? 0 : 1];
    else if (p.sit) { hip = Math.PI / 2; knee = Math.PI / 2; ank = 0; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); hip = (0.55 + (sd < 0 ? 0.25 : -0.05)) * k; knee = 1.15 * k; ank = 0.35 * k; }   // no ar: encolhe as pernas
    else { hip = w * ls * 0.48; knee = w * (0.08 + 0.75 * Math.max(0, -Math.sin(q - 0.5)) ** 1.4) + (1 - w) * 0.03; ank = knee - hip + w * 0.18 * Math.max(0, Math.cos(q));
      if (rn > 0) { const hR = 0.15 + ls * 0.8 + 0.25 * Math.max(0, Math.cos(q)), kR = 0.25 + 1.55 * Math.max(0, -Math.sin(q - 0.9)) ** 1.2 + 0.5 * Math.max(0, ls), aR = kR - hR - 0.15;
        hip = hip * (1 - rn) + hR * rn; knee = knee * (1 - rn) + kR * rn; ank = ank * (1 - rn) + aR * rn; } }
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), shn = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(shn, [0, -3, 0], vRx(p.sit ? 0 : ank));
    out.push([thigh, th], [shin, shn], [foot, ft]); if (Pt.coat) out.push([Pt.coat, th]);
    const armed = p.gun !== undefined && sd < 0;
    let sw = -w * ls * 0.5 + br * 0.03 * sd, el = 0.22 + w * (0.25 + 0.3 * Math.max(0, -ls));
    if (rn > 0) { sw = sw * (1 - rn) + (-ls * 0.95 + 0.15) * rn; el = el * (1 - rn) + (1.35 + 0.25 * Math.max(0, ls)) * rn; }   // braços dobrados, balançando forte
    if (p.sit) { sw = 0.35; el = 0.6; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); sw = sw * (1 - k) - 0.55 * k; el = el * (1 - k) + 0.9 * k; }   // braços sobem no ar
    if (BK) { sw = BK.sw; el = BK.el; }
    let erz = 0; if (!armed) [sw, el, erz] = emoteArm(EM, sd, sw, el);
    if (armed) { sw = Math.PI / 2 + p.gun; el = 0; }
    const ua = vX(tor, [sd * shX, 6, 0], vMM(vRx(sw), vRz(sd * (armed ? 0 : (shX > 5 ? 0.14 : 0.06) + 0.02 * br) + erz)));
    const fa = vX(ua, [0, -4.5, 0], vRx(el));
    const off = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
    out.push([uArm, off(ua)], [armed ? fArmGun : sd > 0 ? fArmL : fArmR, off(fa)]);
    if (EM && EM.k === 'salve' && sd < 0 && !armed && EM.f > 0.6) salveHand(out, off(fa), Pt.skin || hex('#c9946f'));
  }
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.755 * PSC : floorAt(p.x, p.z) + 0.02 + (p.car ? 0 : (p.jy || 0) + (p.climbY || 0) + (p.by || 0)), p.z, p.a), PSC);
  vxDraw(B, T, out);
}

// ================= Camila: jaleco branco, estetoscópio no pescoço, cabelo comprido escuro, óculos, sorriso largo e lábios carnudos =================
function buildCamilaVox(B, p) {
  const S = hex('#d9a587'), S2 = hex('#c48f72'), HB = hex('#2e1d14'), HB2 = hex('#45291b'), WH = hex('#f7f7f4'), WH2 = hex('#e4e6e8'), SC = hex('#5b8fbf'), SC2 = hex('#4a7aa8'), TUB = hex('#2a2c31'), MET = hex('#c9ccd2'), PN = hex('#30415c'), PN2 = hex('#26354d');
  const pelvis = vxPart('pelCam', b => { b(-3, 3, 0, 2, -1, 1, WH); b(-1, 1, 0, 2, 2, 2, WH2); });
  const torso = vxPart('torCam', (b, put) => {   // jaleco aberto em V mostrando a blusa azul, bolsos, botões; estetoscópio pendurado no pescoço
    b(-3, 3, 0, 6, -1, 1, WH); b(-3, 3, 0, 6, 2, 2, WH);
    b(-1, 1, 3, 6, 2, 2, SC); put(0, 2, 2, SC2); put(0, 6, 2, S); put(0, 7, 1, S);   // decote em V com a blusa azul
    b(-2, -2, 4, 6, 2, 2, WH2); b(2, 2, 4, 6, 2, 2, WH2);   // lapelas
    b(-3, -2, 0, 1, 3, 3, WH2); b(2, 3, 0, 1, 3, 3, WH2); b(-3, -2, 4, 4, 3, 3, WH2);   // bolsos
    for (const y of [1, 3]) put(-1, y, 3, hex('#bfc3c9'));   // botões
    b(-1, 1, 7, 7, -1, 1, S);   // pescoço
    // estetoscópio: tubo por trás do pescoço, descendo pelos dois lados do peito; auscultador prateado na ponta
    b(-2, 2, 7, 7, -2, -2, TUB); put(-2, 7, -1, TUB); put(2, 7, -1, TUB); put(-2, 7, 0, TUB); put(2, 7, 0, TUB); put(-2, 7, 1, TUB); put(2, 7, 1, TUB);
    for (let y = 3; y <= 6; y++) { put(-2, y, 3, TUB); put(2, y, 3, TUB); }
    put(2, 2, 3, MET); put(2, 1, 3, MET); put(-2, 2, 3, MET); put(-2, 2, 4, MET);
  });
  const head = vxPart('hdCam', (b, put) => {
    b(-3, 3, 0, 7, -3, 3, S); b(-2, 2, -1, -1, -2, 2, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    put(-3, 2, 3, hex('#e2a68f')); put(3, 2, 3, hex('#e2a68f'));   // bochechas do sorriso
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#2a1810')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#3b2418')); }   // olhos escuros, apertadinhos do sorriso
    b(-1, 1, 3, 3, 4, 4, S); put(0, 3, 5, S2);   // nariz
    // sorriso largo com dentes e lábios carnudos
    b(-2, 2, 2, 2, 3, 3, hex('#c0605f')); b(-1, 1, 2, 2, 4, 4, hex('#c86a68')); put(-3, 2, 3, hex('#b45a58')); put(3, 2, 3, hex('#b45a58'));
    b(-2, 2, 1, 1, 3, 3, hex('#f5f2ec'));
    b(-2, 2, 0, 0, 3, 3, hex('#c56f6d')); b(-1, 1, 0, 0, 4, 4, hex('#d27d7a')); put(0, -1, 4, hex('#c56f6d'));
    // cabelo castanho-escuro, liso e comprido, repartido de lado, caindo pelos ombros
    b(-4, 4, 7, 8, -4, 2, HB); b(-3, 3, 9, 9, -3, 1, HB2); b(-3, 3, 7, 7, 3, 3, HB);
    for (const [x, y] of [[-3, 6], [-2, 6], [-3, 5], [2, 6], [3, 6], [3, 5]]) put(x, y, 3, HB);   // franja aberta de lado
    put(-1, 9, 1, S2);   // risca
    b(-4, -4, -4, 6, -4, 1, HB); b(4, 4, -4, 6, -4, 1, HB); b(-5, -5, -5, 5, -3, 1, HB2); b(5, 5, -5, 5, -3, 1, HB2);   // laterais compridas
    b(-4, 4, -6, 7, -4, -4, HB); b(-3, 3, -7, -5, -5, -5, HB2);   // costas: cabelo até abaixo dos ombros
    b(-5, -4, -6, -1, 2, 3, HB); b(4, 5, -6, -1, 2, 3, HB);   // mechas na frente dos ombros
  });
  const glasses = vxPart('glCam', b => {   // óculos meio-aro: barra de cima escura, aro de baixo fino prateado
    const G = hex('#2a2626'), G2 = hex('#a9adb3');
    for (const sg of [-1, 1]) { const a = sg < 0 ? -7 : 1, c = sg < 0 ? -1 : 7; b(a, c, 10, 11, 8, 8, G); b(a, c, 7, 7, 8, 8, G2); b(sg * 7, sg * 7, 8, 9, 8, 8, G2); b(sg * 8, sg * 8, 10, 10, 0, 8, G); }
    b(0, 0, 10, 10, 8, 8, G2);
    const SB = hex('#3a2418'); b(-6, -2, 12, 12, 7, 7, SB); b(2, 6, 12, 12, 7, 7, SB);   // sobrancelhas
  });
  const uArm = vxPart('uaCam', b => b(-1, 0, -4, 0, -1, 1, (x, y) => y === 0 ? WH2 : WH));
  const fArm = vxPart('faCam', b => { b(-1, 0, -4, -1, -1, 0, WH); b(-1, 0, -4, -4, -1, 0, WH2); b(-1, 0, -5, -5, -1, 0, S); });
  const fArmGun = vxPart('fgCam', b => { b(-1, 0, -4, -1, -1, 0, WH); b(-1, 0, -5, -5, -1, 0, S); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const thigh = vxPart('thCam', b => b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? PN2 : PN));   // calça azul-marinho
  const coat = vxPart('coCam', b => { b(-2, 2, -4, -1, -2, 2, WH); b(-2, 2, -4, -4, -2, 2, WH2); });   // jaleco comprido até o meio da coxa
  const shin = vxPart('shCam', b => b(-1, 1, -3, -1, -1, 1, (x, y) => y === -3 ? PN2 : PN));
  const foot = vxPart('ftCam', b => { b(-1, 1, -3, -3, -2, 3, hex('#d7d9dc')); b(-1, 1, -2, -1, -1, 3, WH); b(-1, 1, -2, -2, 3, 3, hex('#d7d9dc')); });   // tênis branco
  rigVox(B, p, { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL: fArm, fArmR: fArm, fArmGun, coat, skin: S }, 4.5);
}

// ================= bicicleta do jogador (BMX prateada) + pose de quem pedala =================
function firstName(n) { return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().split(/\s+/)[0]; }
// bike de cada um: o Bruno anda de BMX prateada; os outros numa bicicleta comum igual à do Portela, da cor da camisa
const BIKE_PSC = PSC / 0.95;   // a do Portela, na escala do jogador
const BIKES = {
  bmx: { seat: [-0.22, 0.72], hip: [-0.22, 0.72 + 0.6 * VX * PSC], ped: [-0.05, 0.27], pr: 0.1, bar: [0.26, 0.98, 0.3], lean: 0.32, ank: 3.1, wr: 0.25 },
  city: { hip: [-0.2 * BIKE_PSC, 0.86 * BIKE_PSC], ped: [-0.05 * BIKE_PSC, 0.33 * BIKE_PSC], pr: 0.17 * BIKE_PSC, bar: [0.38 * BIKE_PSC, 1.12 * BIKE_PSC, 0.28 * BIKE_PSC], lean: 0.42, ank: 3.1, wr: 0.33 * BIKE_PSC }
};
function bikeKind(p) { return charOf(p) === 'biblia' ? 'bmx' : 'city'; }
function bikeColor(p, look) {   // cor da camisa que aparece no personagem
  const sk = charOf(p);
  return sk === 'lucas' ? hex('#3d4148') : sk === 'camila' ? hex('#f7f7f4') : sk === 'manoel' ? hex('#141416') : (look && look.shirt) || SHIRT;
}
function bikeMesh(B, p, look) {
  const kind = bikeKind(p), S = BIKES[kind], ped = p.ped || 0, wr = p.wr || 0, tire = hex('#17181b'), chrome = hex('#e3e6ea');
  const K = frame(p.x, floorAt(p.x, p.z) + 0.02, p.z, p.a);
  const pedals = (cx, cy, pr, sw, fr) => { for (const sd of [-1, 1]) { const a = ped + (sd > 0 ? 0 : Math.PI), px = cx + Math.cos(a) * pr, py = cy - Math.sin(a) * pr;
    beam(B, P(K, cx, cy, sd * sw), P(K, px, py, sd * sw), 0.025, chrome); box(B, K, px - 0.06, px + 0.06, py - 0.015, py + 0.015, sd * sw + (sd > 0 ? 0 : -0.1), sd * sw + (sd > 0 ? 0.1 : 0), hex('#2a2a2a'), hex('#2a2a2a')); } };
  if (kind === 'bmx') {   // BMX prateada do Bruno
    const rr = 0.25, fr = hex('#b9bec6');
    const wheel = cu => { for (let q = 0; q < 12; q++) { const b0 = q / 12 * Math.PI * 2, b1 = (q + 1) / 12 * Math.PI * 2; beam(B, P(K, cu + Math.cos(b0) * rr, rr + Math.sin(b0) * rr, 0), P(K, cu + Math.cos(b1) * rr, rr + Math.sin(b1) * rr, 0), 0.07, tire); }
      for (let q = 0; q < 4; q++) { const b = q / 4 * Math.PI - wr; beam(B, P(K, cu - Math.cos(b) * rr * 0.9, rr - Math.sin(b) * rr * 0.9, 0), P(K, cu + Math.cos(b) * rr * 0.9, rr + Math.sin(b) * rr * 0.9, 0), 0.014, chrome); } };
    wheel(-0.42); wheel(0.42);
    const rear = P(K, -0.42, rr, 0), crank = P(K, S.ped[0], S.ped[1], 0), seat = P(K, S.seat[0], S.seat[1] - 0.06, 0), head = P(K, 0.3, 0.72, 0), front = P(K, 0.42, rr, 0);
    beam(B, rear, crank, 0.04, fr); beam(B, rear, seat, 0.04, fr); beam(B, crank, seat, 0.05, fr); beam(B, crank, head, 0.055, fr); beam(B, seat, head, 0.05, fr); beam(B, head, front, 0.04, chrome);
    box(B, K, S.seat[0] - 0.12, S.seat[0] + 0.12, S.seat[1] - 0.06, S.seat[1] - 0.01, -0.06, 0.06, tire, tire);
    beam(B, head, P(K, S.bar[0], S.bar[1], 0), 0.035, chrome); beam(B, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.035, chrome);
    for (const sv of [-S.bar[2], S.bar[2]]) beam(B, P(K, S.bar[0], S.bar[1], sv), P(K, S.bar[0] - 0.06, S.bar[1], sv), 0.05, tire);
    pedals(S.ped[0], S.ped[1], S.pr, 0.07);
    return;
  }
  // bicicleta comum (como a do Portela), quadro da cor da camisa
  const k = BIKE_PSC, rr = 0.33 * k, fr = bikeColor(p, look), steel = hex('#9aa0a6');
  const wheel = cu => { for (let q = 0; q < 12; q++) { const a0 = q / 12 * Math.PI * 2, a1 = (q + 1) / 12 * Math.PI * 2; beam(B, P(K, cu + Math.cos(a0) * rr, rr + Math.sin(a0) * rr, 0), P(K, cu + Math.cos(a1) * rr, rr + Math.sin(a1) * rr, 0), 0.055, tire); }
    for (let q = 0; q < 4; q++) { const b = q / 4 * Math.PI - wr; beam(B, P(K, cu - Math.cos(b) * rr * 0.92, rr - Math.sin(b) * rr * 0.92, 0), P(K, cu + Math.cos(b) * rr * 0.92, rr + Math.sin(b) * rr * 0.92, 0), 0.012, steel); } };
  wheel(-0.52 * k); wheel(0.52 * k);
  const rear = P(K, -0.52 * k, rr, 0), crank = P(K, S.ped[0], S.ped[1], 0), seatP = P(K, -0.18 * k, 0.92 * k, 0), head = P(K, 0.42 * k, 0.95 * k, 0), front = P(K, 0.52 * k, rr, 0);
  beam(B, rear, crank, 0.04, fr); beam(B, rear, seatP, 0.04, fr); beam(B, crank, seatP, 0.045, fr); beam(B, crank, head, 0.05, fr); beam(B, seatP, head, 0.045, fr); beam(B, head, front, 0.04, fr);
  box(B, K, -0.32 * k, -0.08 * k, 1.0 * k, 1.06 * k, -0.07, 0.07, tire, tire);
  beam(B, P(K, 0.42 * k, 0.95 * k, 0), P(K, S.bar[0], S.bar[1], 0), 0.03, steel);
  beam(B, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.03, steel);
  for (const sv of [-S.bar[2], S.bar[2]]) beam(B, P(K, S.bar[0], S.bar[1], sv), P(K, S.bar[0] - 0.06, S.bar[1], sv), 0.045, tire);
  pedals(S.ped[0], S.ped[1], S.pr, 0.08);
}
function bikeRig(p) {   // em cubinhos (escala PSC): quadril no selim, bola do pé no pedal (ponta do pé desce no fundo da pedalada), mãos no guidão
  const kind = bikeKind(p), S = BIKES[kind], u = 1 / (VX * PSC), hipZ = S.hip[0] * u, lean = S.lean, ped = p.ped || 0, FB = 1.5, REACH = 6 + 3 - 0.25;
  const ankAt = a => { const ph = 0.12 + 0.38 * Math.max(0, Math.sin(a)), c = Math.cos(ph), s = Math.sin(ph);   // ph: ponta do pé para baixo
    const pz = (S.ped[0] + Math.cos(a) * S.pr) * u, py = (S.ped[1] - Math.sin(a) * S.pr) * u;   // onde está o pedal
    return [pz - (FB * c - S.ank * s), py + (FB * s + S.ank * c), ph]; };
  if (S.hipY === undefined) {   // abaixa o quadril o necessário para o pé alcançar o pedal lá embaixo
    let hy = S.hip[1] * u;
    for (let k = 0; k < 40; k++) { let mx = 0; for (let q = 0; q < 24; q++) { const [z, y] = ankAt(q / 24 * Math.PI * 2); mx = Math.max(mx, Math.hypot(z - hipZ, y - hy)); } if (mx <= REACH) break; hy -= 0.1; }
    S.hipY = hy;
  }
  const hipY = S.hipY;
  const legs = [-1, 1].map(sd => { const a = ped + (sd > 0 ? Math.PI : 0), [az, ay, ph] = ankAt(a);   // o lado +x do boneco fica no lado -v da bicicleta (vxDraw): perna esquerda = pedal de fase ped+π
    const [th, al, kb] = ik2(6, 3, az - hipZ, ay - hipY); return [th + al, kb, kb - (th + al) - ph]; });
  const sy = hipY + 3 + 6 * Math.cos(lean), sz = hipZ + 6 * Math.sin(lean), [ath, aal, akb] = ik2(4.5, 5, S.bar[0] * u - sz, S.bar[1] * u - sy);
  return { y: hipY, z: hipZ, lean, legs, sw: ath - aal + lean, el: akb };
}
function buildPlayer(B, p, look) {
  p = p || player; look = look || { shirt: SHIRT, car: PCAR };
  let SHIRT_ = look.shirt; const CAR_ = look.car;
  if (p.car) bikeMesh(B, p, look);   // de bicicleta: desenha a bike e o personagem pedalando
  const sk = charOf(p), SKN = sk === 'miguel' ? hex('#c99878') : sk === 'kiko' ? hex('#d6a17c') : sk === 'carlos' ? hex('#d9a684') : sk === 'manoel' ? hex('#d8ab92') : sk === 'biblia' ? hex('#b98563') : sk === 'lucas' ? hex('#cf9c78') : sk === 'camila' ? hex('#d9a587') : SKIN;
  if (p === player || Math.hypot(p.x - player.x, p.z - player.z) < 45) { buildPlayerVox(B, p, look, sk, SKN); return; }   // perto: modelo detalhado; longe: o simples
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.75 * PSC : floorAt(p.x, p.z) + 0.02 + (p.jy || 0) + (p.climbY || 0) + (p.by || 0), p.z, p.a), PSC);
  const sw = p.sit ? 0 : Math.sin(p.walk) * 0.7 * Math.min(1, p.speed / 3);
  const bob = Math.abs(Math.cos(p.walk)) * 0.06 * Math.min(1, p.speed / 3);
  const Tb = { o: [T.o[0], T.o[1] + bob, T.o[2]], ax: T.ax, ay: T.ay, az: T.az };
  // legs
  if (p.sit) for (const v of [-0.17, 0.17]) {   // sentado: coxa para a frente, canela para baixo
    box(B, Tb, -0.12, 0.42, 0.75, 0.97, v - 0.11, v + 0.11, SHORTS, SHORTS);
    box(B, Tb, 0.26, 0.48, 0.38, 0.86, v - 0.11, v + 0.11, SHORTS, SHORTS);
    box(B, Tb, 0.255, 0.485, 0.38, 0.46, v - 0.115, v + 0.115, hex('#1f3a6e'), hex('#1f3a6e'));
    box(B, Tb, 0.25, 0.6, 0.28, 0.4, v - 0.12, v + 0.12, SHOE, SHOE);
  } else
  for (const [v, ph] of [[-0.17, sw], [0.17, -sw]]) {
    const L = swing(Tb, 0, 0.85, v, ph);
    if (sk === 'lucas') { box(B, L, -0.13, 0.13, -0.3, 0.02, -0.12, 0.12, hex('#3d4148'), hex('#3d4148')); box(B, L, -0.11, 0.11, -0.84, -0.3, -0.1, 0.1, SKN, SKN); box(B, L, -0.12, 0.24, -0.88, -0.84, -0.11, 0.11, hex('#1d1d20'), hex('#1d1d20')); continue; }   // short, perna de fora, chinelo
    box(B, L, -0.12, 0.12, -0.78, 0.02, -0.11, 0.11, SHORTS, SHORTS);      // calça até o tornozelo
    box(B, L, -0.125, 0.125, -0.78, -0.7, -0.115, 0.115, hex('#1f3a6e'), hex('#1f3a6e')); // barra da calça
    box(B, L, -0.13, 0.22, -0.88, -0.76, -0.12, 0.12, SHOE, SHOE);
  }
  if (sk === 'lucas') SHIRT_ = SKN;   // sem camisa
  if (sk === 'camila') SHIRT_ = hex('#f7f7f4');   // jaleco
  box(B, Tb, -0.18, 0.18, 0.8, 1.45, -0.3, 0.3, SHIRT_, SHIRT_);
  if (sk !== 'lucas') box(B, Tb, 0.181, 0.19, 1.05, 1.3, -0.12, 0.12, SHIRT2, SHIRT2);
  for (const [v, ph] of [[-0.39, -sw], [0.39, sw]]) {
    const armed = p.gun !== undefined && v > 0;   // pegador: braço direito aponta para a mira com a arma
    const bib = sk === 'biblia' && v < 0;   // Bruno / Mendes: bíblia na mão esquerda, junto ao peito
    const A = swing(Tb, 0, 1.42, v, armed ? Math.PI / 2 + p.gun : bib ? 0.85 + ph * 0.1 : ph * 0.9);
    box(B, A, -0.09, 0.09, -0.3, 0.03, -0.09, 0.09, sk === 'lucas' ? SKN : SHIRT_, sk === 'lucas' ? SKN : SHIRT_);
    box(B, A, -0.08, 0.08, -0.62, -0.3, -0.08, 0.08, SKN, SKN);
    if (bib) {
      const BK = hex('#1c1714'), BK2 = hex('#2a211c'), PG = hex('#f1ead6'), GD = hex('#d8b24a');
      box(B, A, -0.04, 0.26, -0.78, -0.42, 0.06, 0.15, BK, BK2);                 // capa
      box(B, A, -0.03, 0.25, -0.77, -0.43, 0.075, 0.135, PG, PG);                 // folhas
      box(B, A, 0.255, 0.265, -0.75, -0.45, 0.065, 0.145, BK, BK);
      box(B, A, 0.08, 0.14, -0.7, -0.5, 0.151, 0.156, GD, GD); box(B, A, 0.03, 0.19, -0.58, -0.55, 0.151, 0.156, GD, GD);   // cruz dourada
      box(B, A, 0.1, 0.12, -0.42, -0.36, 0.1, 0.11, hex('#a3262a'), hex('#a3262a'));   // marcador de fita
    }
    if (armed) {
      const G = hex('#26282c'), G2 = hex('#3a3d42');
      box(B, A, -0.06, 0.06, -0.98, -0.58, -0.045, 0.045, G, G2);      // cano/ferrolho
      box(B, A, -0.24, -0.04, -0.72, -0.6, -0.04, 0.04, G2, G);        // cabo
      box(B, A, -0.1, -0.05, -0.8, -0.74, -0.015, 0.015, G, G);        // gatilho
      box(B, A, 0.06, 0.08, -0.95, -0.9, -0.012, 0.012, hex('#e8e4d6'), hex('#e8e4d6')); // mira
    }
  }
  // cabeça (medidas a partir do pescoço, y = 1.47)
  const hs = sk === 'carlos' ? 2 : 1, Th = { o: P(Tb, 0, 1.47, 0), ax: Tb.ax.map(v => v * hs), ay: Tb.ay.map(v => v * hs), az: Tb.az.map(v => v * hs) };
  const fh = sk === 'kiko' ? 0.26 : 0;   // Kiko: testa grande
  box(B, Th, -0.2, 0.2, 0, 0.4 + fh, -0.2, 0.2, SKN, SKN);
  box(B, Th, -0.23, 0.17 - fh * 0.6, 0.33 + fh, 0.48 + fh, -0.22, 0.22, HAIR, HAIR);
  box(B, Th, -0.23, -0.1, 0.08, 0.38 + fh, -0.22, 0.22, HAIR, HAIR);
  box(B, Th, 0.2, 0.21, 0.19, 0.25, -0.12, -0.05, HAIR, HAIR); // olhos
  if (sk === 'miguel') { box(B, Th, 0.2, 0.21, 0.135, 0.18, 0.05, 0.12, HAIR, HAIR); box(B, Th, 0.2, 0.212, 0.18, 0.205, 0.04, 0.13, SKN, hex('#5a3622')); }   // olho direito caído, com pálpebra pesada
  else box(B, Th, 0.2, 0.21, 0.19, 0.25, 0.05, 0.12, HAIR, HAIR);
  if (sk === 'kiko') box(B, Th, 0.2, 0.205, 0.33, 0.36, -0.14, 0.14, hex('#c99a74'), hex('#c99a74'));   // ruguinha da testa
  if (sk === 'manoel') {   // cogumelo saindo da calça
    box(B, Tb, 0.11, 0.25, 0.79, 0.85, -0.035, 0.035, hex('#efe6d2'), hex('#ded3bb'));            // talo
    box(B, Tb, 0.23, 0.33, 0.73, 0.91, -0.1, 0.1, hex('#d23a2e'), hex('#b52f25'));                 // chapéu vermelho
    box(B, Tb, 0.25, 0.31, 0.76, 0.88, -0.11, 0.11, hex('#d23a2e'), hex('#b52f25'));
    for (const [y, v] of [[0.86, -0.05], [0.78, 0.04], [0.83, 0.07], [0.76, -0.07]]) box(B, Tb, 0.332, 0.336, y - 0.02, y + 0.02, v - 0.02, v + 0.02, hex('#ffffff'), hex('#ffffff'));   // bolinhas brancas
  }
}

const P_SKIN = hex('#a8754f'), P_SHIRT = hex('#5f6d80'), P_PANTS = hex('#30343c'), P_CAP = hex('#24365e'), P_HAIR = hex('#b9b4ac'), P_SHOE = hex('#2a2420');
const C_SKIN = hex('#b07a50'), C_SHORTS = hex('#1d4f9c'), C_HAIR = hex('#17110c'), C_SLIP = hex('#f2f2f2'), C_DARK = hex('#120d0a');
// ================= NPCs em cubinhos (mesmo esqueleto dos jogadores) =================
const VOFF = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
function ik2(a, b, dz, dy) {   // perna/braço de dois segmentos: ângulo do 1º (a partir de "para baixo", + = para a frente) e dobra do 2º
  const L = Math.min(a + b - 0.01, Math.hypot(dz, dy)), th = Math.atan2(dz, -dy), al = Math.acos(Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L))));
  return [th, al, Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - L * L) / (2 * a * b))))];
}
function npcParts(key, o) {   // o: pele, roupa de cima (null = sem camisa), manga, calça/short, perna de fora?, sapato, cinto
  const SK = o.skin, SK2 = shade(SK, 0.86), PA = o.pants, PA2 = shade(PA, 0.82);
  return {
    pelvis: vxPart('npel' + key, (b, put) => { b(-3, 3, 0, 1, -1, 1, PA); b(-3, 3, 2, 2, -1, 1, o.belt); if (o.buckle) put(0, 2, 2, o.buckle); }),
    torso: vxPart('ntor' + key, (b, put) => {
      if (o.shirt) { b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? shade(o.shirt, 0.85) : o.shirt); b(-1, 1, 6, 6, 1, 1, SK); put(0, 5, 1, SK); if (o.pocket) b(-3, -2, 4, 5, 2, 2, shade(o.shirt, 0.88)); }
      else { b(-3, 3, 0, 6, -1, 1, SK); b(-3, -1, 4, 5, 2, 2, SK); b(1, 3, 4, 5, 2, 2, SK); put(-2, 4, 2, SK2); put(2, 4, 2, SK2); put(0, 1, 2, SK2); if (o.belly) b(-2, 2, 0, 2, 2, 2, SK); }
      b(-1, 1, 7, 7, -1, 1, SK);
    }),
    uArm: vxPart('nua' + key, b => { b(-1, 0, -2, 0, -1, 1, o.sleeve || SK); b(-1, 0, -4, -3, -1, 1, SK); }),
    fArm: vxPart('nfa' + key, b => { b(-1, 0, -4, -1, -1, 0, SK); b(-1, 0, -5, -5, -1, 0, SK2); }),
    thigh: vxPart('nth' + key, b => { if (o.shorts) { b(-1, 1, -3, -1, -1, 1, PA); b(-1, 1, -4, -4, -1, 1, PA2); b(-1, 1, -6, -5, -1, 1, SK); } else b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? PA2 : PA); }),
    shin: vxPart('nsh' + key, b => b(-1, 1, -3, -1, -1, 1, o.shorts ? SK : (x, y) => y === -3 ? PA2 : PA)),
    foot: vxPart('nft' + key, (b, put) => { if (o.slipper) { b(-1, 1, -3, -3, -2, 3, o.shoe); b(-1, 1, -2, -2, -1, 3, SK); put(0, -2, 2, o.shoe); b(-1, 1, -2, -2, 1, 1, o.shoe); }
      else { b(-1, 1, -3, -3, -2, 3, shade(o.shoe, 0.7)); b(-1, 1, -2, -1, -1, 3, o.shoe); } }),
  };
}
function npcPose(B, T, Pt, head, pose) {   // pose: y, lean, legs [[hip,knee,ank],..] (sd -1, +1), arms [[sw,el,rz,er],..], hy (cabeça), hp, extra [[parte, f(tor)]]
  const root = { R: vRy(pose.twist || 0), t: [0, pose.y === undefined ? 12 : pose.y, pose.z || 0] };
  const out = [[Pt.pelvis, root]];
  const tor = vX(root, [0, 3, 0], vRx(-(pose.lean || 0)));
  out.push([Pt.torso, tor]);
  const hdM = vX(tor, [0, 8, 0], vMM(vRy(pose.hy || 0), vRx(pose.hp || 0)));
  out.push([head, hdM]);
  if (pose.halo) {   // auréola dourada flutuando sobre a cabeça (como a dos cães)
    const q = vMV(hdM.R, [0, 14, 0]).map((v, i) => v + hdM.t[i]), c = [0, 1, 2].map(i => T.o[i] + (T.ax[i] * q[2] + T.ay[i] * q[1] - T.az[i] * q[0]) * VX);
    const tt = nowMs() / 1000; c[1] += Math.sin(tt * 2.4) * 0.03;
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, R = 0.19;
      beam(B, [c[0] + Math.cos(a0) * R, c[1], c[2] + Math.sin(a0) * R], [c[0] + Math.cos(a1) * R, c[1], c[2] + Math.sin(a1) * R], 0.022, [255, 214, 90], F_GLOW); }
  }
  [-1, 1].forEach((sd, i) => {
    const [hip, knee, ank] = pose.legs[i];
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), sh = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(sh, [0, -3, 0], vRx(ank));
    out.push([Pt.thigh, th], [Pt.shin, sh], [Pt.foot, ft]);
    const a = pose.arms[i]; if (!a) return;
    const ua = vX(tor, [sd * 4.5, 6, 0], vMM(vRx(a[0]), vRz(sd * (a[2] || 0.06))));
    const fa = vX(ua, [0, -4.5, 0], vMM(vRx(a[1]), vRz(-sd * (a[3] || 0))));
    out.push([Pt.uArm, VOFF(ua)], [Pt.fArm, VOFF(fa)]);
    if (pose.salve && sd < 0) salveHand(out, VOFF(fa), pose.salve);
  });
  if (pose.extra) for (const [part, f] of pose.extra) out.push([part, f(tor)]);
  vxDraw(B, T, out);
}
function buildCaudinho(B, n, t) {   // sem camisa, short azul de elástico branco, chinelo, braços cruzados, cara de bravo
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), br = Math.sin(t * 2.2);   // respirando forte, irritado
  const Pt = npcParts('caud', { skin: C_SKIN, pants: C_SHORTS, belt: hex('#f2f2f2'), shorts: true, shoe: C_SLIP, slipper: true, belly: true });
  const head = vxPart('hdCaud', (b, put) => {
    const S = C_SKIN, S2 = shade(C_SKIN, 0.85), H = C_HAIR, D = C_DARK, M = hex('#5a2a1e');
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    b(-3, 3, 8, 8, -3, 2, H); b(-3, 3, 7, 7, -3, -3, H); b(-3, 3, 3, 7, -4, -4, H); b(-4, -4, 5, 7, -3, 1, H); b(4, 4, 5, 7, -3, 1, H); b(-3, 3, 7, 7, 3, 3, H);   // cabelo curto
    for (const sd of [-1, 1]) { put(sd * 2, 6, 3, D); put(sd * 1, 5, 3, D); put(sd * 3, 6, 3, D);   // sobrancelhas franzidas, descendo para o meio
      put(sd * 2, 4, 3, D); put(sd > 0 ? 1 : -1, 4, 3, hex('#e9e2d8')); }   // olhos apertados
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-1, 1, 1, 1, 3, 3, M); put(-2, 0, 3, M); put(2, 0, 3, M);   // boca virada para baixo
  });
  const cross = vxPart('crossCaud', b => { b(-4, 3, 3, 3, 2, 3, C_SKIN); b(-3, 4, 4, 4, 2, 3, shade(C_SKIN, 0.93)); b(-5, -5, 3, 4, 2, 3, shade(C_SKIN, 0.86)); b(5, 5, 4, 5, 2, 3, shade(C_SKIN, 0.86)); });   // antebraços cruzados no peito
  const up = vxPart('nuaCaudX', b => b(-1, 0, -4, 0, -1, 1, C_SKIN));
  const S = n.cs, st = S ? S.st : 'idle', now = performance.now() / 1000;
  if (st === 'caido' || st === 'medo' || st === 'levanta') {   // treme de medo, cai de costas, desmaiado; depois levanta
    const e = now - S.t, fall = st === 'caido' ? Math.min(1, e / 0.45) : st === 'levanta' ? 1 - Math.min(1, e / 1.0) : 0, sh = st === 'medo' ? Math.sin(e * 60) * 0.04 : 0;
    const a = fall * Math.PI / 2 * 0.97, c = Math.cos(a), s_ = Math.sin(a), F = frame(n.x, n.y, n.z, n.base);
    const T2 = scaleT({ o: [F.o[0] - F.az[0] * s_ * 0.05, F.o[1] + (fall > 0.9 ? 0.12 : 0), F.o[2] - F.az[2] * s_ * 0.05], ax: F.ax, ay: F.ay.map((v, i) => v * c - F.az[i] * s_), az: F.az.map((v, i) => v * c + F.ay[i] * s_) }, PSC);
    const arms = st === 'medo' ? [[2.6 + sh * 5, 0.4, 0.3], [2.6 - sh * 5, 0.4, 0.3]] : [[0.3 + fall * 2.4, 0.2, 0.9 * fall], [0.3 + fall * 2.4, 0.2, 0.9 * fall]];
    npcPose(B, T2, Pt, head, { y: 12, twist: sh, lean: st === 'medo' ? 0.12 : 0, hp: st === 'medo' ? -0.25 : 0.1 * fall, legs: [[0.15 * fall, 0.3 * fall, 0.1], [-0.1 * fall, 0.15 * fall, 0.1]], arms });
    if (st === 'caido' && Math.floor(now * 2) % 2 === 0) { const hp = P(F, 0, 0.35, -1.1 * PSC / 0.75); for (let k = 0; k < 3; k++) { const aa = now * 3 + k * 2.1; box(B, frame(hp[0] + Math.cos(aa) * 0.25, hp[1] + 0.1, hp[2] + Math.sin(aa) * 0.25, 0), -0.04, 0.04, 0, 0.08, -0.04, 0.04, [255, 225, 70], [255, 225, 70], F_GLOW); } }   // estrelinhas girando
    return;
  }
  if (n.cspd > 0 || st === 'pegou') {   // correndo atrás do Kiko (braços balançando, punho fechado); comemora quando pega
    const q = n.cph || 0, sw = Math.sin(q), run = Math.min(1, (n.cspd || 0) / 3), bob = Math.abs(Math.cos(q)) * 0.5 * run;
    const arms = st === 'pegou' ? [[2.85 + 0.15 * Math.sin(now * 9), 0.25, 0.3], [2.85 + 0.15 * Math.sin(now * 9 + 1), 0.25, 0.3]] : [[-sw * 0.8 * run, 1.2, 0.1], [sw * 0.8 * run, 1.2, 0.1]];
    npcPose(B, T, Pt, head, { y: 12 + bob, lean: 0.18 * run, hy: 0, legs: [[sw * 0.7 * run, 0.15 + Math.max(0, -sw) * 1.1 * run, 0.1], [-sw * 0.7 * run, 0.15 + Math.max(0, sw) * 1.1 * run, 0.1]], arms });
    return;
  }
  npcPose(B, T, Pt, head, { y: 12 + br * 0.12, lean: -0.04 - br * 0.02, hy: -(n.look || 0), hp: -0.08, legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]], arms: [null, null],
    extra: [[up, tor => VOFF(vX(tor, [-4.5, 6, 0], vMM(vRx(0.35), vRz(-0.12))))], [up, tor => VOFF(vX(tor, [4.5, 6, 0], vMM(vRx(0.35), vRz(0.12))))], [cross, tor => tor]] });
}
// ---------------- morador de rua das colinas ("Onde está o botico?") ----------------
// Aparece depois de 15 s andando pelo alto das colinas (sul do bairro, acima de ~428 m), vem andando até o jogador,
// pergunta pelo botico e vai embora quando o jogador desce das colinas. Só existe para quem está jogando (não sincroniza).
const BOT_SKIN = hex('#4a2f20'), BOT_SHIRT = hex('#7d6c4f'), BOT_PANTS = hex('#3f3a34'), BOT_SACK = hex('#b49a6a');
function buildBotico(B, n, t) {
  if (!n.active) return;
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), w = Math.min(1, (n.spd || 0) / 0.8), ph = n.ph || 0, sw = Math.sin(ph) * 0.5 * w;
  const Pt = npcParts('botico', { skin: BOT_SKIN, shirt: BOT_SHIRT, sleeve: BOT_SHIRT, pants: BOT_PANTS, belt: hex('#2c2620'), shoe: hex('#26211c'), slipper: true, pocket: true });
  const head = vxPart('hdBotico', (b, put) => {
    const S = BOT_SKIN, S2 = shade(BOT_SKIN, 0.82), H = hex('#17120e'), G = hex('#8d8780'), D = hex('#0e0b09');
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);   // cabeça e orelhas
    b(-3, 3, 8, 8, -3, 2, H); b(-3, 3, 7, 7, -3, -3, H); b(-3, 3, 3, 7, -4, -4, H); b(-4, -4, 5, 7, -3, 1, H); b(4, 4, 5, 7, -3, 1, H); b(-3, 3, 7, 7, 3, 3, H);   // cabelo curtinho
    put(-2, 8, 0, G); put(1, 8, -1, G); put(3, 7, 1, G);   // fios grisalhos
    for (const sd of [-1, 1]) { put(sd * 2, 5, 3, D); put(sd * 2, 4, 3, D); put(sd > 0 ? 1 : -1, 4, 3, hex('#e6ddd0')); }   // olhos
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-3, 3, 0, 1, 3, 3, G); b(-3, -3, 2, 3, 3, 3, G); b(3, 3, 2, 3, 3, 3, G); b(-2, 2, -1, -1, 1, 3, G);   // barba grisalha
    b(-1, 1, 1, 1, 3, 3, hex('#5a2a22'));   // boca
  });
  // saco de estopa nas costas, preso pela mão no ombro direito
  const sack = vxPart('sackBotico', (b, put) => { const S1 = BOT_SACK, S2 = shade(BOT_SACK, 0.84), S3 = shade(BOT_SACK, 0.7);
    b(-3, 3, -7, 1, -3, 3, (x, y, z) => (x + y + z) % 3 === 0 ? S2 : S1); b(-2, 2, 2, 2, -2, 2, S1); b(-1, 1, 3, 4, -1, 1, S3);   // bojo, boca amarrada e nó
    put(-2, -3, 4, S3); put(1, -5, 4, S3); });   // remendos
  npcPose(B, T, Pt, head, { y: 12 + Math.abs(Math.sin(ph)) * 0.25 * w, lean: 0.08, hy: -(n.look || 0), hp: 0.05,
    legs: [[sw, 0.05 + Math.max(0, -sw) * 0.8, 0.03], [-sw, 0.05 + Math.max(0, sw) * 0.8, 0.03]],
    arms: [[-sw * 0.8 + 0.05, 0.3, 0.06], [-2.75, -1.9, 0.15, 0]],   // braço esquerdo balança; o direito segura o saco por cima do ombro
    extra: [[sack, tor => ({ R: tor.R, t: vMV(tor.R, [4, 8, -5]).map((v, i) => v + tor.t[i]) })]] });
}
const BOTICO_MORRO = [-210, 515], BOTICO_R = 120;   // centro do morro: foto do alto do morro e a fita entre as árvores
const BOTICO = { n: null, inT: 0, hills: false, st: 'off', tx: 0, tz: 0 };
function boticoAlt(x, z) { return (DEM ? DEM.base : 0) + groundAt(x, z); }
function boticoStep(n, tx, tz, sp, dt) {   // anda em direção ao alvo, desviando de casas e muros
  const base = Math.atan2(tz - n.z, tx - n.x);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const a = base + da, nx = n.x + Math.cos(a) * sp * dt, nz = n.z + Math.sin(a) * sp * dt;
    if (!freeAt(nx, nz, 0.3)) continue;
    let tr = a - n.base; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; n.base += tr * Math.min(1, dt * 6);
    n.x = nx; n.z = nz; n.y = floorAt(nx, nz) + 0.02; n.spd = sp; n.ph = (n.ph || 0) + dt * sp * 4.2; return true;
  }
  n.spd = 0; return false;
}
function boticoFrame(dt) {   // online: só o dono do mundo roda isto, e o mendigo segue o jogador mais perto que estiver no morro
  const R = BOTICO; if (!R.n) return;
  const n = R.n, inH = (p, was) => { const a = boticoAlt(p.x, p.z), dm = Math.hypot(p.x - BOTICO_MORRO[0], p.z - BOTICO_MORRO[1]); return was ? !(a < 424 || dm > BOTICO_R + 15) : a >= 428 && dm < BOTICO_R; };   // só no morro atrás do bairro (foto e fita), com folga na borda
  R.inSet = R.inSet || new Set(); const now = new Set(); let tgt = null, td = 1e9;
  for (const p of allPlayers()) { if (p.stale) continue; const was = R.inSet.has(p); if (inH(p, was)) { now.add(p); const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < td) { td = d; tgt = p; } } }
  R.inSet = now; R.hills = now.size > 0;
  R.inT = R.hills ? R.inT + dt : 0;
  const player = tgt || window.__game.player, cam = { yaw: player === window.__game.player ? window.__game.cam.yaw : Math.atan2(-Math.cos(player.a || 0), -Math.sin(player.a || 0)) };   // alvo (o código abaixo segue "player")
  if (R.hills && R.inT >= 15 && (R.st === 'off' || R.st === 'leave')) {
    if (R.st === 'off') {   // surge a ~30 m, de preferência atrás da câmera, num lugar livre do alto
      const back = Math.atan2(Math.cos(cam.yaw), Math.sin(cam.yaw)); let ok = false;
      for (let k = 0; k < 16 && !ok; k++) { const ang = back + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, d = 30, x = player.x + Math.cos(ang) * d, z = player.z + Math.sin(ang) * d;
        if (freeAt(x, z, 0.4) && boticoAlt(x, z) >= 422) { n.x = x; n.z = z; ok = true; } }
      if (!ok) { n.x = player.x + 30; n.z = player.z; }
      n.y = floorAt(n.x, n.z) + 0.02; n.base = Math.atan2(player.z - n.z, player.x - n.x); n.k = 0; n.near = false;
    }
    R.st = 'come'; n.active = true; n.r = 4;
  }
  if ((R.st === 'come' || R.st === 'stay') && !R.hills) {   // desceu das colinas: ele vai embora, para longe do jogador
    const ang = Math.atan2(n.z - player.z, n.x - player.x); R.tx = n.x + Math.cos(ang) * 60; R.tz = n.z + Math.sin(ang) * 60; R.st = 'leave'; n.r = 0.01;   // (n.r || 6) trataria 0 como 6
  }
  if (R.st === 'come' || R.st === 'stay') {
    const d = Math.hypot(player.x - n.x, player.z - n.z);
    if (d > 2.0) { R.st = 'come'; boticoStep(n, player.x, player.z, d > 12 ? 1.6 : 1.2, dt); }
    else { R.st = 'stay'; n.spd = 0; let tr = Math.atan2(player.z - n.z, player.x - n.x) - n.base; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; n.base += tr * Math.min(1, dt * 3); }
  } else if (R.st === 'leave') {
    const moved = boticoStep(n, R.tx, R.tz, 1.3, dt), d = Math.hypot(player.x - n.x, player.z - n.z);
    if (d > 45 || Math.hypot(R.tx - n.x, R.tz - n.z) < 1 || !moved) { R.st = 'off'; n.active = false; n.x = n.z = 1e6; n.spd = 0; }
  }
}
// ---------------- cachorros ----------------
const DOGDEF = {
  pitbull:     { L: 0.78, W: 0.34, lh: 0.32, bh: 0.3, s: 1.0, body: '#c08a52', dark: '#a8743f', spd: 1.5 },
  bull:        { L: 0.74, W: 0.3, lh: 0.33, bh: 0.28, s: 1.0, body: '#f1ece4', dark: '#e2dbd0', spd: 1.4 },
  yorkie:      { L: 0.44, W: 0.2, lh: 0.14, bh: 0.19, s: 1.0, body: '#1f1c1e', dark: '#141214', spd: 1.9 },
  yorkieRoupa: { L: 0.44, W: 0.21, lh: 0.14, bh: 0.2, s: 1.0, body: '#cfe6f0', dark: '#b9d6e2', spd: 1.7 },
  beagle:      { L: 0.62, W: 0.27, lh: 0.24, bh: 0.26, s: 1.0, body: '#f3eee6', dark: '#e4ddd1', spd: 1.1 },
  golden:      { L: 0.82, W: 0.34, lh: 0.33, bh: 0.31, s: 1.0, body: '#d9a04e', dark: '#c48a3c', spd: 1.3 },
  labrador:    { L: 0.8, W: 0.33, lh: 0.33, bh: 0.3, s: 1.0, body: '#ecd7a8', dark: '#dcc490', spd: 1.3 },
  pastor:      { L: 0.86, W: 0.32, lh: 0.36, bh: 0.3, s: 1.0, body: '#b9783a', dark: '#a5682f', spd: 1.5 },
};
// cães em cubinhos (~3,5 cm), no mesmo estilo dos personagens: as partes são montadas em metros e viram voxels
const DS = 0.035;
function dogVox(key, fill) {   // fill(m, put): m(u0,u1,y0,y1,v0,v1,cor) em metros (u frente, y cima, v lado) → cubinhos
  return vxPart('dog' + key, (b, put) => {
    const r = (a, c) => { let i0 = Math.round(a / DS), i1 = Math.round(c / DS) - 1; if (i1 < i0) i0 = i1 = Math.floor((a + c) / 2 / DS); return [i0, i1]; };
    const m = (u0, u1, y0, y1, v0, v1, c) => { const [z0, z1] = r(u0, u1), [y0_, y1_] = r(y0, y1), [x0, x1] = r(-v1, -v0); b(x0, x1, y0_, y1_, z0, z1, c); };
    fill(m, put);
  });
}
function buildDog(B, d, t) {
  const D = DOGDEF[d.kind], y0 = surfAt(d.x, d.z) + 0.02, T = frame(d.x, y0, d.z, d.a), Tv = scaleT(frame(d.x, y0, d.z, d.a), DS / VX);
  const { L, W, lh, bh } = D, BODY = hex(D.body), DARK = hex(D.dark), k = d.kind;
  const walk = Math.min(1, d.spd / 0.6), sw = Math.sin(d.ph) * 0.55 * walk;
  const TAN = hex('#b5702c'), TAN2 = hex('#a3612a'), WHITE = hex('#f3efe8'), PINK = hex('#e8a2a8'), NOSE = hex('#151313'), EYE = hex('#1a1414'), SHINE = hex('#f6f2ea');
  const yb = lh + (d.sit ? -lh * 0.4 : 0);
  const at = (u, y, v, R) => ({ R, t: vMV(R, [0.5, 0, 0.5]).map((x, i) => x + [-v / DS, y / DS, u / DS][i]) });   // posição em metros → transformação da parte
  const out = [];
  // pernas
  const legC = front => k === 'pitbull' ? [front ? WHITE : BODY, WHITE] : (k === 'bull' || k === 'beagle' || k === 'labrador' || k === 'golden') ? [BODY, shade(BODY, 0.9)] : [TAN, TAN2];
  const lw = W * 0.17;
  const legP = front => dogVox(k + 'leg' + (front ? 'F' : 'B'), m => { const [c1, c2] = legC(front); m(-lw, lw, -lh, 0, -lw, lw, c1); m(-lw * 1.1, lw * 1.3, -lh, -lh * 0.72, -lw * 1.1, lw * 1.1, c2); });
  for (const [lu, lv, ph] of [[L * 0.36, -W * 0.3, sw], [L * 0.36, W * 0.3, -sw], [-L * 0.36, -W * 0.3, -sw], [-L * 0.36, W * 0.3, sw]]) {
    const thump = d.thump && lu < 0 && lv > 0;   // beagle: pata de trás batendo no chão
    out.push([legP(lu > 0), at(lu, lh, lv, vRx(thump ? -0.5 + Math.sin(t * 32) * 0.55 : ph))]);
  }
  // corpo (com a barriga mais escura e as marcas de cada raça)
  out.push([dogVox(k + 'body', m => {
    m(-L / 2, L / 2, 0, bh, -W / 2, W / 2, BODY); m(-L / 2, L / 2, 0, DS, -W / 2, W / 2, DARK); m(-L / 2, L / 2 - DS, bh - DS, bh, -W / 2 + DS, W / 2 - DS, shade(BODY, 1.05));
    if (k === 'pitbull') { m(L * 0.1, L / 2 + 0.01, -0.01, bh * 0.75, -W * 0.3, W * 0.3, WHITE); m(-L * 0.2, L * 0.2, -0.012, 0.03, -W * 0.35, W * 0.35, WHITE); }
    if (k === 'bull') for (const [pu, pv, py] of [[0.1, W / 2, 0.15], [-0.18, -W / 2, 0.1], [0.22, W / 2, 0.06]]) m(pu - 0.04, pu + 0.03, py, py + 0.05, pv - 0.035, pv, PINK);
    if (k === 'yorkie') { m(-L / 2, L / 2, -0.07, 0.02, -W / 2 - 0.02, W / 2 + 0.02, DARK); m(L * 0.25, L / 2 + 0.02, -0.04, bh * 0.8, -W / 2 - 0.01, W / 2 + 0.01, TAN); }   // pelo comprido e peito caramelo
    if (k === 'pastor') m(-L * 0.45, L * 0.32, bh * 0.45, bh + 0.02, -W / 2 - 0.01, W / 2 + 0.01, hex('#1e1b19'));   // capa preta nas costas
    if (k === 'beagle') { m(-L * 0.42, L * 0.3, bh * 0.35, bh + 0.02, -W / 2 - 0.01, W / 2 + 0.01, hex('#7a4a2a')); m(-L * 0.5 - 0.01, -L * 0.3, bh * 0.4, bh * 0.9, -W / 2 + 0.03, W / 2 - 0.03, hex('#b9773d')); }   // manta marrom, traseiro caramelo
    if (k === 'yorkieRoupa') {   // roupinha azul com estampas rosa e cinza; traseiro marrom
      for (const [pu, pv, c] of [[0.1, W / 2, '#e2a6c4'], [-0.1, W / 2, '#9a9aa4'], [0.05, -W / 2, '#9a9aa4'], [-0.14, -W / 2, '#e2a6c4']]) m(pu - 0.04, pu + 0.04, 0.07, 0.14, pv < 0 ? pv : pv - 0.035, pv < 0 ? pv + 0.035 : pv, hex(c));
      m(-L * 0.2, L * 0.1, bh, bh + 0.03, -0.04, 0.04, hex('#e2a6c4'));
      m(-L / 2 - 0.01, -L * 0.3, -0.04, bh * 0.7, -W / 2 - 0.01, W / 2 + 0.01, TAN2);
    }
  }), at(0, yb, 0, vRx(0))]);
  // rabo (abana)
  { const wg = Math.sin(t * 14 + d.ph) * 0.6 * d.wag, up = k === 'pitbull' || k === 'bull' ? 0.5 : 1.1;
    const tl = k.startsWith('yorkie') ? 0.13 : 0.24, tw = k.startsWith('yorkie') ? 0.035 : 0.025, tc = k === 'yorkie' ? BODY : k === 'yorkieRoupa' ? TAN2 : k === 'beagle' ? hex('#7a4a2a') : k === 'pastor' ? hex('#3a2a1e') : BODY;
    out.push([dogVox(k + 'tail', m => { m(-tl, 0, -tw, tw, -tw, tw, tc);
      if (k === 'golden') m(-tl * 0.9, -0.03, -tw * 2.4, tw * 2.4, -tw * 2.2, tw * 2.2, hex('#e6b56a'));   // rabo peludo
      if (k === 'beagle') m(-tl * 1.1, -tl * 0.72, -tw * 1.2, tw * 1.2, -tw * 1.2, tw * 1.2, WHITE); }),   // ponta branca
      at(-L / 2 + 0.02, yb + bh * 0.8, 0, vMM(vRy(wg), vRx(-up)))]); }
  // cabeça (vira um pouco para quem olha)
  const sn = d.sniff ? 0.2 + Math.sin(t * 9) * 0.025 : 0;   // cheirando: cabeça baixa, focinho mexendo
  const hu = L / 2 - 0.02 + sn * 0.3, hy = yb + bh * 0.55 - sn;
  const H = { o: P(T, hu, hy, 0), ax: [0, 0, 0], ay: [0, 1, 0], az: [0, 0, 0] };
  { const ha = d.a + (d.look || 0); H.ax = [Math.cos(ha), 0, Math.sin(ha)]; H.az = [-Math.sin(ha), 0, Math.cos(ha)]; }
  { // auréola dourada flutuando em cima da cabeça
    const small = k.startsWith('yorkie'), up = { beagle: 0.36, pitbull: 0.46, bull: 0.46, labrador: 0.42, pastor: 0.5, golden: 0.43 }[k] || 0.38, R = small ? 0.085 : 0.12, GOLD = [255, 214, 90];
    const c = P(H, small ? 0.06 : 0.1, up + Math.sin(t * 2.4 + d.x) * 0.02, 0); d.hy = c[1]; d.hc = c;
    for (let i = 0; i < 14; i++) { const a0 = i / 14 * Math.PI * 2, a1 = (i + 1) / 14 * Math.PI * 2, p0 = [c[0] + Math.cos(a0) * R, c[1], c[2] + Math.sin(a0) * R], p1 = [c[0] + Math.cos(a1) * R, c[1], c[2] + Math.sin(a1) * R];
      beam(B, p0, p1, 0.016, GOLD, F_GLOW); }
  }
  const eyes = (m, u, y, vs) => { for (const sv of [-1, 1]) { m(u - 0.03, u, y, y + 0.035, sv * vs - 0.018, sv * vs + 0.018, EYE); m(u - 0.03, u, y + 0.035, y + 0.045, sv * vs - 0.005 - (sv < 0 ? 0.012 : 0), sv * vs + 0.005 - (sv < 0 ? 0.012 : 0), SHINE); } };
  const smile = k === 'yorkieRoupa' && d.smile;
  const head = dogVox(k + 'head' + (smile ? 'S' : ''), m => {
    if (k === 'beagle') {
      const CAR = hex('#c98a4a');
      m(-0.01, 0.17, 0.02, 0.22, -0.1, 0.1, CAR);                      // cabeça caramelo
      m(0.17, 0.3, 0.02, 0.12, -0.065, 0.065, WHITE);                  // focinho branco
      m(0.1, 0.18, 0.1, 0.22, -0.02, 0.02, WHITE);                     // listra branca na testa
      m(0.28, 0.315, 0.08, 0.125, -0.03, 0.03, NOSE);
      eyes(m, 0.18, 0.13, 0.055);
      for (const sv of [-1, 1]) m(-0.02, 0.09, -0.12, 0.19, sv > 0 ? 0.1 : -0.135, sv > 0 ? 0.135 : -0.1, hex('#8a5229'));   // orelhas compridas caídas
    } else if (k === 'labrador' || k === 'golden') {
      m(-0.01, 0.2, 0.02, 0.26, -0.12, 0.12, BODY);                    // cabeça larga
      m(0.2, 0.36, 0.02, 0.16, -0.085, 0.085, BODY);                   // focinho
      m(0.34, 0.385, 0.1, 0.16, -0.045, 0.045, hex('#5a3d2b'));        // nariz marrom
      m(0.24, 0.34, 0.0, 0.04, -0.06, 0.06, PINK);
      eyes(m, 0.21, 0.16, 0.065);
      for (const sv of [-1, 1]) m(0.0, 0.1, 0.05, 0.24, sv > 0 ? 0.12 : -0.155, sv > 0 ? 0.155 : -0.12, DARK);   // orelhas caídas
    } else if (k === 'pastor') {
      const BK = hex('#1e1b19');
      m(-0.01, 0.18, 0.03, 0.25, -0.1, 0.1, BODY);
      m(0.18, 0.4, 0.03, 0.15, -0.07, 0.07, BK);                       // focinho comprido escuro
      m(0.39, 0.425, 0.09, 0.15, -0.035, 0.035, NOSE);
      m(0.08, 0.19, 0.2, 0.26, -0.06, 0.06, BK);                       // máscara
      eyes(m, 0.19, 0.16, 0.06);
      for (const sv of [-1, 1]) { m(0.0, 0.09, 0.25, 0.44, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.28, 0.41, sv * 0.07 - 0.015, sv * 0.07 + 0.015, BK); }   // orelhas em pé
    } else if (k === 'pitbull') {
      m(0, 0.26, 0.02, 0.3, -0.15, 0.15, BODY);                        // cabeça larga
      m(0.24, 0.38, 0.03, 0.17, -0.11, 0.11, WHITE);                   // focinho branco
      m(0.1, 0.27, 0.17, 0.3, -0.04, 0.04, WHITE);                     // faixa branca na testa
      m(0.24, 0.36, 0.0, 0.06, -0.12, 0.12, PINK);                     // beiço rosado
      m(0.36, 0.395, 0.12, 0.18, -0.045, 0.045, NOSE);
      eyes(m, 0.27, 0.19, 0.075);
      for (const sv of [-1, 1]) m(0.04, 0.14, 0.24, 0.32, sv > 0 ? 0.12 : -0.19, sv > 0 ? 0.19 : -0.12, hex('#9a6534'));   // orelhas dobradas
    } else if (k === 'bull') {
      m(0, 0.2, 0.04, 0.27, -0.11, 0.11, BODY);                        // cabeça em ovo, longa
      m(0.2, 0.34, 0.03, 0.22, -0.085, 0.085, BODY);
      m(0.34, 0.42, 0.03, 0.15, -0.065, 0.065, BODY);
      m(0.41, 0.445, 0.08, 0.14, -0.035, 0.035, NOSE);
      m(0.3, 0.4, 0.0, 0.04, -0.07, 0.07, PINK);                       // boca aberta
      eyes(m, 0.24, 0.17, 0.07);
      for (const sv of [-1, 1]) { m(0.02, 0.09, 0.27, 0.42, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.29, 0.4, sv * 0.07 - 0.015, sv * 0.07 + 0.015, PINK); }   // orelhas em pé, rosadas por dentro
    } else {   // yorkshires: cabeça caramelo peluda, topete, orelhinhas, barba
      const HC = k === 'yorkie' ? TAN : TAN2;
      m(-0.02, 0.16, 0.02, 0.2, -0.09, 0.09, HC);
      m(0.0, 0.17, 0.17, 0.25, -0.1, 0.1, hex(k === 'yorkie' ? '#c27d3a' : '#b06c33'));   // topete
      m(0.14, 0.24, -0.02, 0.11, -0.055, 0.055, HC);                   // focinho com barba
      m(0.22, 0.255, 0.07, 0.11, -0.025, 0.025, NOSE);
      eyes(m, 0.17, 0.12, 0.045);
      for (const sv of [-1, 1]) m(0.0, 0.05, 0.22, 0.31, sv * 0.06 - 0.025, sv * 0.06 + 0.025, HC);
      if (k === 'yorkieRoupa' && smile) {   // sorriso: larga o brinquedo, boca em U com a linguinha de fora (alinhado aos cubinhos de 3,5 cm)
        const MTH = hex('#3a1e1e'), TNG = hex('#f07a8a');
        m(0.21, 0.245, 0.0, 0.035, -0.035, 0.07, MTH);                   // boca
        m(0.21, 0.245, 0.035, 0.07, 0.035, 0.07, MTH); m(0.21, 0.245, 0.035, 0.07, -0.035, 0.0, MTH);   // cantos levantados
        m(0.21, 0.28, -0.035, 0.0, 0.0, 0.035, TNG);                     // linguinha
      } else if (k === 'yorkieRoupa') m(0.2, 0.31, -0.03, 0.06, -0.06, 0.06, hex('#3fae5f'));   // brinquedo verde na boca
    }
  });
  out.push([head, at(hu, hy, 0, vRy(-(d.look || 0)))]);
  vxDraw(B, Tv, out);
}
// ---------------- portão da casa 116 + fuga dos yorkshires ----------------
function gateFrame(B, dt) {
  const G = GATE116; if (!G) return;
  const c = G.WP((G.gA + G.gB) / 2, G.BV), pd = nearestP(c[0], c[1]).d;
  if (WORLD_PUPPET) G.target = G.open;   // posição vem do dono do mundo
  else if (pd < 3.4) { G.target = 1; G.farT = 0; }
  else if (G.target === 1) {
    G.farT += dt;
    const dogInGate = DOGS.some(d => { const dx = d.x - G.T.o[0], dz = d.z - G.T.o[2], v = dx * G.T.az[0] + dz * G.T.az[2]; return Math.abs(v - G.BV) < 1.6 && (d.mode === 'escape' || d.mode === 'enter'); });
    if (G.farT > 5 && pd > 5 && !dogInGate) G.target = 0;
  }
  if (!WORLD_PUPPET) G.open += Math.max(-dt * 0.55, Math.min(dt * 0.55, G.target - G.open));
  if (!WORLD_PUPPET && !G.fired && G.open > 0.55) { G.fired = true; yorkieEscape(); }
  gateMotor('116', c[0], c[1], G.T.o[1] + 0.6, G.open, 'correr');
  // painel do portão
  const T = G.T, s = G.open * (G.gB - G.gA - 0.15), a = G.gA - s, b = G.gB - s, BV = G.BV, HC = G.HC;
  box(B, T, a, b, -0.1, HC - 0.13, BV - 0.06, BV + 0.06, hex('#d8d6ce'), hex('#cfcdc5'));
  for (let u = a + 0.08; u < b - 0.04; u += 0.14) box(B, T, u, u + 0.04, 0.05, HC - 0.18, BV - 0.085, BV - 0.06, hex('#bfbdb5'), hex('#bfbdb5'));
  box(B, T, a, b, -0.1, 0.45, BV - 0.09, BV - 0.06, hex('#a3a199'), hex('#a3a199'));
  // puxador do lado esquerdo (de quem olha da rua)
  beam(B, P(T, b - 0.3, 1.0, BV - 0.13), P(T, b - 0.3, 1.45, BV - 0.13), 0.035, hex('#5f5f5f'));
  for (const y of [1.0, 1.45]) beam(B, P(T, b - 0.3, y, BV - 0.13), P(T, b - 0.3, y, BV - 0.06), 0.03, hex('#5f5f5f'));
  box(B, T, a + 0.05, a + 0.2, -0.1, 0.0, BV - 0.04, BV + 0.04, hex('#3a3a3a'), hex('#3a3a3a'));   // rodinha
  box(B, T, b - 0.2, b - 0.05, -0.1, 0.0, BV - 0.04, BV + 0.04, hex('#3a3a3a'), hex('#3a3a3a'));
}
function blockLoop(G) {   // volta no quarteirão pelas calçadas, mantendo o quarteirão da casa sempre do mesmo lado
  const Gr = roadGraph(), out = G.WP((G.gA + G.gB) / 2, G.MV - 2.5), H = G.WP((G.gA + G.gB) / 2, G.BV + 8);
  let A = null, bd = 1e9; for (const n of Gr) { const d = Math.hypot(n.x - out[0], n.z - out[1]); if (d < bd && n.e.length) { bd = d; A = n; } }
  if (!A) return [];
  const crs = (ax, az, bx, bz) => ax * bz - az * bx;
  let first = null, sideSign = 1;
  for (const e of A.e) { const cr = crs(e.n.x - A.x, e.n.z - A.z, H[0] - A.x, H[1] - A.z); if (!first || Math.abs(cr) > Math.abs(first.cr)) first = { e, cr }; }
  sideSign = Math.sign(first.cr) || 1;
  const nodes = [A]; let prev = A, cur = first.e.n, len = first.e.L;
  for (let it = 0; it < 80 && cur !== A && len < 1600; it++) {
    nodes.push(cur);
    const ain = Math.atan2(cur.z - prev.z, cur.x - prev.x);
    let best = null;
    for (const e of cur.e) {
      if (e.n === prev && cur.e.length > 1) continue;
      let tr = Math.atan2(e.n.z - cur.z, e.n.x - cur.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr <= -Math.PI) tr += 2 * Math.PI;
      const sc = tr * sideSign; if (!best || sc > best.sc) best = { e, sc };
    }
    prev = cur; cur = best.e.n; len += best.e.L;
  }
  if (cur !== A) {   // não fechou a volta: vai e volta pela rua
    const half = nodes.slice(0, Math.min(nodes.length, 6)); nodes.length = 0; nodes.push(...half, ...half.slice(0, -1).reverse());
  } else nodes.push(A);
  const pts = [];
  for (let i = 0; i < nodes.length; i++) {   // pela calçada do lado do quarteirão
    const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l * sideSign, nz = dx / l * sideSign;   // normal apontando para o quarteirão
    pts.push([nodes[i].x + nx * 4.2, nodes[i].z + nz * 4.2]);
  }
  return pts;
}
function yorkieEscape() {
  const G = GATE116, loop = blockLoop(G);
  const cu = (G.gA + G.gB) / 2, inside = G.WP(cu, G.BV + 1.6), gate = G.WP(cu, G.BV), mouth = G.WP(cu, G.MV + 0.2), out = G.WP(cu, G.MV - 2.2);
  let k = 0;
  for (const d of DOGS) {
    if (!d.kind.startsWith('yorkie')) continue;
    const lag = k++ * 1.1, front = G.WP(cu + (k === 1 ? -0.6 : 0.6), G.MV - 1.2);
    d.mode = 'escape'; d.pi = 0; d.delay = 0.3 + lag * 0.5; d.sit = false;
    d.path = [[inside[0], inside[1]], [gate[0], gate[1]], [mouth[0], mouth[1]], [out[0], out[1]], ...loop, [out[0], out[1]], [front[0], front[1]]];
    d.front = front;
  }
}
function dogRun(d, dt, spd) {   // segue d.path; devolve true ao terminar
  if (d.delay > 0) { d.delay -= dt; d.spd = 0; d.wag = 1; return false; }
  const tg = d.path[d.pi]; if (!tg) return true;
  const dx = tg[0] - d.x, dz = tg[1] - d.z, dist = Math.hypot(dx, dz);
  if (dist < 0.35) { d.pi++; return d.pi >= d.path.length; }
  let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
  d.a += Math.max(-dt * 7, Math.min(dt * 7, ta));
  const st = Math.min(dist, spd * dt * (Math.abs(ta) > 1.2 ? 0.4 : 1));
  d.x += Math.cos(d.a) * st; d.z += Math.sin(d.a) * st; d.spd = spd; d.ph += dt * spd * 22; d.wag = 1;
  return false;
}
// ---------------- fita VHS flutuando na calçada do terreno vazio ao lado da casa 116 ----------------
// fitas VHS: posições no sistema (u, v) do lote da casa 116
const VHS = { open: false, near: false, vis: false, cur: null, tapes: [
  { video: 'm_XQgDBdaG8', u: 19, v: 3.3 },     // calçada em frente ao terreno vazio (muro liso com as mangueiras)
  { video: 'IQjjz3oMf1w', u: 22.6, v: 27.6 },  // dentro do quintal, canto do fundo à esquerda (olhando da rua)
  { video: 'HL8Ucpfu4Fg', start: 174, pos: [-212, 515, 0] },   // no meio da colina, entre as árvores (sul do mapa)
  { video: 'GZI6GsWwDmE', pos: [-392.6, -315.8, 0.18] },   // calçada da Av. Darcy Ribeiro (principal), entrada oeste do bairro
  { video: 'IQjjz3oMf1w', start: 47, pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'baldio'); if (!L) return null; const u = -16, v = 14; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v, Math.atan2(L.u[1], L.u[0])]; })() },   // terreno baldio, lado direito
  { video: 'FfL2Yv2F4mo', start: 60, pos: BENCH && BENCH.tape },   // ao lado do banco da praça da rotatória
  { video: 'iRpbKtXmeks', pos: SOB9_TAPE },
  { video: 'adz-ePj0Oy8', pos: SOB9_TAPE_A },   // um pouco à esquerda da anterior, junto ao mesmo muro   // sobrado da esquina: dentro do terreno, junto ao muro da esquerda
  { video: '437DR4XdGjU', more: ['YVNCtyXO51Q', '4gY35lBxOII'], u: 9, v: 28.15 },
  { video: 'eOd-EM8J2TE', pos: [SITIO_C[0] - 0.5 + Math.cos(0.75) * 6.3, SITIO_C[1] - 15.2 + Math.sin(0.75) * 6.3, 0] },    // Serrinha: perto das barracas, por fora da roda (lado da casa)
  { video: 'AtPTA7naqmg', pos: [SITIO_C[0] - 0.5 + Math.cos(-2.4) * 6.3, SITIO_C[1] - 15.2 + Math.sin(-2.4) * 6.3, 0] },   // Serrinha: perto das barracas, do outro lado (lado da piscina e da entrada)   // lista: toca um depois do outro    // no muro do fundo, do lado de dentro, junto da hera
  { video: 'muw1bvAnaeo', pos: [SITIO_C[0] + 2.62, SITIO_C[1] + 1.65, 0] },   // Serrinha: flutuando em cima do sofá de concreto da sala
].map(o => Object.assign(o, { pos: o.pos || null, sx: -1e4, sy: -1e4, vis: false, near: false })) };
['na calçada em frente ao terreno vazio, ao lado da casa 116', 'no fundo do quintal da casa 116', 'no meio da colina do sul, entre as árvores', 'na calçada da Av. Darcy Ribeiro, na entrada oeste do bairro',
 'no terreno baldio', 'ao lado do banco da praça da rotatória', 'no terreno do sobrado da Layca, junto ao muro', 'colada na outra fita, no mesmo muro da Layca', 'no muro do fundo da casa 116, junto da hera',
 'na Serrinha, perto das barracas, do lado da casa', 'na Serrinha, perto das barracas, do lado da piscina', 'na Serrinha, em cima do sofá de concreto da sala']
  .forEach((h, i) => { if (VHS.tapes[i]) VHS.tapes[i].hint = h; });
function vhsPos(o = VHS.tapes[0]) {
  if (o.pos) return o.pos;
  const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null;
  const u = o.u, v = o.v;
  return o.pos = [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v, Math.atan2(L.u[1], L.u[0])];
}
function vhsFrame(B, t) {
  VHS.near = false;
  for (const o of VHS.tapes) vhsTape(B, t, o);
  if (!VHS.near) VHS.cur = null;
  const btn = document.getElementById('btnVhs'); if (btn) btn.style.display = VHS.near && !VHS.open ? '' : 'none';
}
function vhsTape(B, t, o) {
  const p = vhsPos(o); if (!p) return;
  const [x, z] = p, g = surfAt(x, z), y = g + 1.25 + Math.sin(t * 2) * 0.1, a = t * 0.9;
  if (Math.abs(x - player.x) > 200 || Math.abs(z - player.z) > 200) return;
  const T = frame(x, y, z, a), BLK = hex('#1b1b1e'), BLK2 = hex('#2a2a2e'), WIN = hex('#5a5f66'), SC = 1.45;
  // em pé, deitada na horizontal: comprimento na horizontal, a etiqueta virada para os lados, girando em volta do eixo vertical
  T.ay = [Math.sin(a), 0, -Math.cos(a)]; T.az = [0, 1, 0];
  for (const k of ['ax', 'ay', 'az']) T[k] = T[k].map(v => v * SC);
  box(B, T, -0.235, 0.235, -0.032, 0.032, -0.13, 0.13, BLK2, BLK);                     // corpo da fita (2,5x o tamanho real)
  box(B, T, -0.2, 0.2, 0.032, 0.036, -0.1, 0.02, hex('#f1ede2'), hex('#f1ede2'));        // etiqueta branca
  box(B, T, -0.18, 0.18, 0.036, 0.04, -0.085, -0.06, hex('#d6402f'), hex('#d6402f'));   // faixa vermelha da etiqueta
  for (const u of [-0.11, 0.11]) box(B, T, u - 0.045, u + 0.045, 0.032, 0.036, 0.04, 0.115, WIN, WIN);   // janelinhas dos carretéis
  box(B, T, -0.07, 0.07, 0.032, 0.035, 0.06, 0.1, hex('#3a2a22'), hex('#3a2a22'));      // fita marrom aparecendo
  box(B, T, -0.235, 0.235, -0.03, 0.03, 0.125, 0.135, hex('#111113'), hex('#111113')); // tampa da frente
  box(B, T, -0.2, 0.2, -0.036, -0.032, -0.1, 0.02, hex('#f1ede2'), hex('#f1ede2')); box(B, T, -0.18, 0.18, -0.04, -0.036, -0.085, -0.06, hex('#d6402f'), hex('#d6402f'));   // etiqueta do outro lado
  // brilho no chão pulsando, para chamar atenção (aparece de dia e de noite)
  const k = 0.55 + 0.45 * Math.sin(t * 3), c = [Math.round(90 + 80 * k), Math.round(170 + 70 * k), 255];
  const R0 = 0.7 + 0.08 * k, gy = g + 0.04;
  for (let i = 0; i < 16; i++) {
    const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2;
    const P0 = (r, aa) => [x + Math.cos(aa) * r, gy, z + Math.sin(aa) * r];
    B.quad(P0(R0, a0), P0(R0, a1), P0(R0 - 0.07, a1), P0(R0 - 0.07, a0), UP, c, F_GLOW);
  }
  o.near = Math.hypot(player.x - x, player.z - z) < 2.8;
  if (o.near) { VHS.near = true; VHS.cur = o; }
}
window.__vhsProj = VP => {   // posição da fita na tela, para o clique/toque
  for (const o of VHS.tapes) {
    const p = vhsPos(o); if (!p) continue;
    const q = xform(VP, [p[0], surfAt(p[0], p[1]) + 1.25, p[1]]);
    o.vis = q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1 && Math.hypot(p[0] - player.x, p[1] - player.z) < 25;
    o.sx = (q[0] * 0.5 + 0.5) * innerWidth; o.sy = (-q[1] * 0.5 + 0.5) * innerHeight;
  }
  VHS.vis = VHS.tapes.some(o => o.vis);
};
// conquista: fitas encontradas (guardadas no navegador)
const TAPE_KEY = 'mdc_fitas', tapeId = o => o.video + '@' + (o.pos ? Math.round(o.pos[0]) + ',' + Math.round(o.pos[1]) : '');
function tapesFound() { try { return new Set(JSON.parse(localStorage.getItem(TAPE_KEY) || '[]')); } catch (e) { return new Set(VHS.found || []); } }
function tapeFound(o) {
  const f = tapesFound(), id = tapeId(o); if (f.has(id)) return;
  f.add(id); VHS.found = [...f]; try { localStorage.setItem(TAPE_KEY, JSON.stringify(VHS.found)); } catch (e) {}
  const ids = new Set(VHS.tapes.map(tapeId)), x = [...f].filter(k => ids.has(k)).length, y = ids.size;
  const el = document.getElementById('achv'); if (!el) return;
  const ic = document.getElementById('achvIc'); if (ic) ic.textContent = '📼';
  el.querySelector('.t').textContent = x === y ? 'Todas as fitas encontradas!' : 'Fita encontrada!';
  el.querySelector('.n').textContent = x + '/' + y + ' fitas';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(VHS.achT); VHS.achT = setTimeout(() => el.classList.remove('on'), 5000);
}
function vhsOpen(o) {
  o = o || VHS.cur || VHS.tapes[0];
  if (VHS.open) return;
  tapeFound(o);
  if (document.pointerLockElement) document.exitPointerLock();
  VHS.open = true; for (const k in keys) keys[k] = false;
  const ov = document.getElementById('vhsOv'), box_ = document.getElementById('vhsTv'), noise = document.getElementById('vhsNoise');
  ov.style.display = 'flex'; box_.innerHTML = ''; noise.style.display = 'block';
  // chiado de TV antiga por meio segundo, depois o vídeo
  const nc = noise.getContext('2d'), img = nc.createImageData(160, 90); let n = 0;
  const tick = () => { if (!VHS.open || n++ > 18) { noise.style.display = 'none'; return; } for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } nc.putImageData(img, 0, 0); requestAnimationFrame(tick); };
  tick();
  setTimeout(() => { if (!VHS.open) return; const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + o.video + '?autoplay=1&rel=0&playsinline=1' + (o.start ? '&start=' + o.start : '') + (o.more ? '&playlist=' + [o.video, ...o.more].join(',') : '');
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Fita VHS';
    box_.appendChild(f); }, 550);
}

// ---------------- porta-retratos flutuantes: ao chegar perto, dá para abrir a foto ----------------
const FOTO_MOLECADA = 'fotos/molecada.jpg';
const FOTO_MORRO = 'fotos/morro.jpg';
const FOTO_PRACA = 'fotos/praca.jpg';
const FOTO_SOBRADO = 'fotos/sobrado-layca.jpg';
const FOTO_CARRO = 'fotos/carro.jpg';
const FOTO_PAOQ = 'fotos/pao-de-queijo.jpg';
const FOTO_116 = 'fotos/calcada-116.jpg';
const FOTO_PADOCA = 'fotos/padoca.jpg';
const FOTO_116B = 'fotos/quintal-116.jpg';
const FOTO_PANTUFA = 'fotos/pantufa-1.jpg';
const FOTO_PANTUFA2 = 'fotos/pantufa-2.jpg';
const FOTO_LAYCA_FUNDOS = 'fotos/layca-fundos.jpg';
const FOTO_AEDB_TIME = 'fotos/aedb-time.jpg', FOTO_AEDB_TURMA = 'fotos/aedb-turma.jpg', FOTO_AEDB_9ANO = 'fotos/aedb-9ano-2010.jpg';
const PHOTOS = [
  { pos: [47.7, 56.15], src: FOTO_MOLECADA, caption: 'Neste local aconteceu o último pique‑esconde da molecada.' },   // calçada da R. João Manoel M. Guedes Maneco, em frente à grade verde
  { pos: [-208.2, 515.2], src: FOTO_MORRO, caption: '' },   // no alto do morro, ao lado da fita entre as árvores
  { pos: [-17.18, 131.03], src: FOTO_PRACA, caption: '' },   // praça redonda do alto do bairro, junto da gangorra (caixa de areia redonda)
  { pos: SOB9_FOTOS && SOB9_FOTOS[0], src: FOTO_SOBRADO, caption: '' },   // terreno do sobrado da Layca, junto ao muro perto das fitas
  { pos: SOB9_FOTOS && SOB9_FOTOS[1], src: FOTO_CARRO, caption: '' },   // calçada da frente do mesmo sobrado
  { pos: SOB9_FOTOS && SOB9_FOTOS[2], src: FOTO_PAOQ, back: 'verso-paodequeijo.jpg.jpg', caption: '' },   // porta-retrato de dois lados: dá para girar   // dentro do terreno, no jardim da frente perto das fitas
  { pos: SOB9_FOTOS && SOB9_FOTOS[3], src: FOTO_LAYCA_FUNDOS, caption: '' },   // quintal dos fundos do sobrado da Layca
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; const u = 1.5, v = 3.3; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_116, caption: '' },   // calçada da casa 116, um pouco à direita do portão (olhando da rua)
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'padoca'); if (!L) return null; const u = 6, v = 3; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PADOCA, caption: '' },   // calçada da Padóca, do lado direito (olhando da rua), em frente às mesinhas perto da esquina
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; const u = 2.75, v = 20.65; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_116B, caption: '', ay: H116_FL !== null ? H116_FL + 1.3 : undefined },   // varanda de baixo da casa 116, entre a janela da cozinha e a porta de correr da sala
  { pos: (() => { const L = (W.landmarks || []).find(l => l.id === '389'); if (!L) return null; const u = 12, v = 8.6; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PANTUFA, caption: '' },   // quintal da frente da casa 389 (casa da Pantufa), logo depois do portão de madeira, longe do cantinho onde ela dorme
  { pos: (() => { const L = (W.landmarks || []).find(l => l.id === '389'); if (!L) return null; const u = 8.2, v = 8.6; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PANTUFA2, caption: '' },   // segunda foto no quintal da frente da casa 389, no meio, entre a porta e o portão
  // AEDB: na frente das colunas do pórtico (o 9º ano de 2010 foi tirado bem ali)
  { pos: aedbWorld(66.5, 35.4), src: FOTO_AEDB_TIME, caption: '' },
  { pos: aedbWorld(74, 35.4), src: FOTO_AEDB_9ANO, caption: '' },
  { pos: aedbWorld(81.5, 35.4), src: FOTO_AEDB_TURMA, caption: '' },
  // Serrinha: na roda das barracas, nos espaços entre elas (a fogueira fica no meio)
  ...[['fotos/serrinha-barraca-azul.jpg', 0], ['fotos/serrinha-barraca-dupla.jpg', Math.PI / 2], ['fotos/serrinha-fogueira.jpg', Math.PI], ['fotos/serrinha-marshmallow.jpg', -Math.PI / 2]].map(([src, a]) => ({ pos: [SITIO_C[0] - 0.5 + Math.cos(a) * 4.4, SITIO_C[1] - 15.2 + Math.sin(a) * 4.4], src, caption: '' })),
  { pos: [SITIO_C[0] - 0.5 + Math.cos(-0.78) * 6.0, SITIO_C[1] - 15.2 + Math.sin(-0.78) * 6.0], src: 'fotos/serrinha-roda-fogueira.jpg', caption: '' },   // por fora da roda, atrás da barraca do lado da entrada
  { pos: [SITIO_C[0] - 3.0, SITIO_C[1] - 1.05], src: 'fotos/serrinha-mesa-amarela.jpg', caption: '', dy: 1.24 },   // em cima da mesa amarela, na cobertura
  { pos: [SITIO_C[0] + 3.2, SITIO_C[1] + 14.4], src: 'fotos/serrinha-churrasqueira.jpg', caption: '' },   // na área da churrasqueira, atrás da casa
].filter(o => o.pos).map(o => Object.assign(o, { near: false, px: null }));
// pistas do álbum para cada foto ainda escondida
{ const H = { 'molecada.jpg': 'onde foi o último pique-esconde: na calçada, em frente a uma grade verde', 'morro.jpg': 'lá no alto do morro, no sul do bairro, entre as árvores',
    'praca.jpg': 'na pracinha redonda do alto do bairro, junto da gangorra', 'sobrado-layca.jpg': 'no terreno do sobrado da Layca, perto das fitas', 'carro.jpg': 'na calçada da frente da casa da Layca',
    'pao-de-queijo.jpg': 'no jardim da frente do sobrado da Layca (dá para girar!)', 'layca-fundos.jpg': 'no quintal dos fundos, onde a Layca passeia', 'calcada-116.jpg': 'na calçada da casa 116, à direita do portão',
    'padoca.jpg': 'na calçada da Padóca, perto das mesinhas da esquina', 'quintal-116.jpg': 'na varanda de baixo da casa 116, entre a janela da cozinha e a porta da sala', 'pantufa-1.jpg': 'no quintal da frente da casa da Pantufa, perto do muro',
    'pantufa-2.jpg': 'também na casa da Pantufa, entre a porta e o portão',
    'aedb-time.jpg': 'na AEDB, em frente às colunas do prédio principal', 'aedb-9ano-2010.jpg': 'na AEDB, bem no meio do pórtico de colunas', 'aedb-turma.jpg': 'na AEDB, ao lado do pórtico de colunas',
    'serrinha-barraca-azul.jpg': 'na Serrinha, na roda das barracas, do lado oposto à piscina', 'serrinha-barraca-dupla.jpg': 'na Serrinha, entre as barracas, do lado da casa', 'serrinha-fogueira.jpg': 'na Serrinha, entre as barracas, do lado da piscina', 'serrinha-marshmallow.jpg': 'na Serrinha, entre as barracas, do lado da entrada', 'serrinha-mesa-amarela.jpg': 'na Serrinha, em cima da mesa amarela, na varanda da casa', 'serrinha-churrasqueira.jpg': 'na Serrinha, na churrasqueira atrás da casa', 'serrinha-roda-fogueira.jpg': 'na Serrinha, por fora da roda das barracas, do lado da entrada' };
  for (const o of PHOTOS) o.hint = H[String(o.src).split('/').pop()] || ''; }
const PH = { open: false, cur: null };
const thumb = (src, cb) => { const im = new Image(); im.onload = () => { const land = im.width > im.height, w = land ? 16 : 12, h = land ? 12 : 16, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, px = { w, h, c: [] }; for (let i = 0; i < w * h; i++) px.c.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => Math.min(255, v * 1.6 + 20))); cb(px); }; im.src = src; };
for (const o of PHOTOS) if (o.backText) {   // verso só com texto: um cartão escrito à mão
  const c = document.createElement('canvas'); c.width = 600; c.height = 900; const g = c.getContext('2d');
  g.fillStyle = '#f3ead6'; g.fillRect(0, 0, 600, 900); g.strokeStyle = '#c9b48a'; g.lineWidth = 14; g.strokeRect(20, 20, 560, 860);
  g.fillStyle = '#3a2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "bold 58px 'VT323', monospace";
  const words = o.backText.split(' '), lines = []; let ln = ''; for (const w of words) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > 480) { lines.push(ln); ln = w; } else ln = t; } lines.push(ln);
  lines.forEach((l, k) => g.fillText(l, 300, 450 + (k - (lines.length - 1) / 2) * 70));
  o.back = c.toDataURL('image/png'); }
function photoLoadBack(o) { if (o.back && !o.loadingB) { o.loadingB = true; thumb(o.back, px => { o.pxB = px; }); } }   // verso (também só de perto)
// as fotos são arquivos separados (pasta fotos/): cada uma só é baixada quando a pessoa chega perto (ou abre no álbum)
function photoLoad(o) { if (o.loading) return; o.loading = true; const im = new Image(); im.onload = () => {   // miniatura em pixels para mostrar no porta-retrato
  const land = im.width > im.height, w = land ? 16 : 12, h = land ? 12 : 16, c = document.createElement('canvas'); o.land = land; c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; o.px = { w, h, c: [] }; for (let i = 0; i < w * h; i++) o.px.c.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => Math.min(255, v * 1.6 + 20))); }; im.onerror = () => { setTimeout(() => { o.loading = false; }, 15000); }; im.src = o.src; }
function photoFrame(B, t) {
  PH.near = false;
  for (const o of PHOTOS) {
    const [x, z] = o.pos; if (Math.abs(x - player.x) > 200 || Math.abs(z - player.z) > 200) continue;
    if (!o.loading) photoLoad(o); if (o.back && !o.loadingB) photoLoadBack(o);
    const g = surfAt(x, z), y = (o.ay !== undefined ? o.ay : g + (o.dy || 1.3)) + Math.sin(t * 2 + 1) * (o.dy ? 0.03 : 0.1), a = t * 0.9;   // ay: altura absoluta (ex.: em cima do piso de uma varanda)   // dy: altura (ex.: em cima de uma mesa)
    const T = { o: [x, y, z], ax: [Math.cos(a), 0, Math.sin(a)], ay: [0, 1, 0], az: [-Math.sin(a), 0, Math.cos(a)] };
    const WD = hex('#8a5a32'), WD2 = hex('#6e4524'), GLD = hex('#d8b24a'), W_ = o.land ? 0.46 : 0.36, H_ = o.land ? 0.35 : 0.46;   // moldura deitada ou em pé conforme a foto
    box(B, T, -W_ - 0.06, W_ + 0.06, -H_ - 0.06, H_ + 0.06, -0.03, 0.03, WD, WD2);   // moldura de madeira
    box(B, T, -W_ - 0.02, W_ + 0.02, -H_ - 0.02, H_ + 0.02, -0.035, 0.035, GLD, GLD);   // filete dourado
    for (const sd of [-1, 1]) {   // a foto dos dois lados
      const PX = sd < 0 && o.back ? o.pxB : o.px;
      if (!PX) { box(B, T, -W_, W_, -H_, H_, sd * 0.04 - 0.003, sd * 0.04 + 0.003, hex('#2a2a30'), hex('#2a2a30')); continue; }
      const { w, h, c } = PX, cw = 2 * W_ / w, ch = 2 * H_ / h;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u0 = sd > 0 ? -W_ + i * cw : W_ - (i + 1) * cw, y0 = H_ - (j + 1) * ch, v = sd * 0.04;
        const q = [P(T, u0, y0, v), P(T, u0 + cw, y0, v), P(T, u0 + cw, y0 + ch, v), P(T, u0, y0 + ch, v)]; B.quad(q[0], q[1], q[2], q[3], [T.az[0] * sd, 0, T.az[2] * sd], c[j * w + i], F_GLOW); }
    }
    // brilho no chão, igual ao das fitas
    const k = 0.55 + 0.45 * Math.sin(t * 3), col = [255, Math.round(190 + 50 * k), Math.round(90 + 60 * k)], R0 = 0.7 + 0.08 * k, gy = g + 0.04;
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, P0 = (r, aa) => [x + Math.cos(aa) * r, gy, z + Math.sin(aa) * r]; B.quad(P0(R0, a0), P0(R0, a1), P0(R0 - 0.07, a1), P0(R0 - 0.07, a0), UP, col, F_GLOW); }
    o.near = Math.hypot(player.x - x, player.z - z) < 2.8; if (o.near) { PH.near = true; PH.cur = o; }
  }
  const btn = document.getElementById('btnFoto'); if (btn) btn.style.display = PH.near && !PH.open && !(VHS && VHS.near) ? '' : 'none';
}
function photoOpen(o) {
  o = o || PH.cur; if (!o || PH.open) return;
  photoFound(o);
  if (document.pointerLockElement) document.exitPointerLock();
  PH.open = true; for (const k in keys) keys[k] = false;
  document.getElementById('fotoImg').src = o.src; document.getElementById('fotoImgB').src = o.back || ''; document.getElementById('fotoCard').classList.remove('flip');
  document.getElementById('fotoGirar').style.display = o.back ? '' : 'none'; document.getElementById('fotoCap').textContent = o.caption; document.getElementById('fotoCap').style.display = o.caption ? '' : 'none';
  document.getElementById('fotoOv').style.display = 'flex';
}
function photoClose() { PH.open = false; document.getElementById('fotoOv').style.display = 'none'; }
document.getElementById('fotoClose').addEventListener('click', photoClose);
document.getElementById('fotoGirar').addEventListener('click', e => { e.stopPropagation(); document.getElementById('fotoCard').classList.toggle('flip'); });   // gira o porta-retrato
document.getElementById('fotoOv').addEventListener('click', e => { if (e.target.id === 'fotoOv') photoClose(); });
document.getElementById('btnFoto').addEventListener('click', e => { e.stopPropagation(); photoOpen(); });
document.getElementById('btnFoto').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && PH.open) photoClose(); });
// ---------------- álbum de memórias: fotos e fitas já encontradas (guardadas no navegador) ----------------
const FOTO_KEY = 'mdc_fotos', photoId = o => 'f@' + Math.round(o.pos[0]) + ',' + Math.round(o.pos[1]);
function photosFound() { try { return new Set(JSON.parse(localStorage.getItem(FOTO_KEY) || '[]')); } catch (e) { return new Set(PH.found || []); } }
function photoFound(o) {
  const f = photosFound(), id = photoId(o); if (f.has(id)) return;
  f.add(id); PH.found = [...f]; try { localStorage.setItem(FOTO_KEY, JSON.stringify(PH.found)); } catch (e) {}
  const ids = new Set(PHOTOS.map(photoId)), x = [...f].filter(k => ids.has(k)).length, y = ids.size;
  const el = document.getElementById('achv'); if (!el) return;
  const ic = document.getElementById('achvIc'); if (ic) ic.textContent = '🖼';
  el.querySelector('.t').textContent = x === y ? 'Todas as fotos encontradas!' : 'Foto nova no álbum!';
  el.querySelector('.n').textContent = x + '/' + y + ' fotos';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(VHS.achT); VHS.achT = setTimeout(() => el.classList.remove('on'), 5000);
  if (ALBUM.open) albumRender();
}
const ALBUM = { open: false, tab: 'fotos' };
window.__cloudApplied = d => {   // progresso que veio da nuvem: atualiza o que está na memória e na tela
  PH.found = d.f.slice(); VHS.found = d.v.slice(); for (const n of d.l) VISIT.set.add(n);
  if (d.b) for (const k in d.b) BOLA.rec[k] = Math.max(BOLA.rec[k] || 0, d.b[k] || 0);   // recordes das bolas
  if (ALBUM.open) albumRender(); if (typeof mapSideRender === 'function') try { mapSideRender(); } catch (e) {}
};
function albumCounts() {
  const fF = photosFound(), fT = tapesFound();
  const ph = PHOTOS.filter(o => fF.has(photoId(o))).length, tp = VHS.tapes.filter(o => fT.has(tapeId(o))).length;
  return { ph, tp, PH: PHOTOS.length, TP: VHS.tapes.length };
}
function albumRender() {
  const c = albumCounts(), g = document.getElementById('albumGrid'), fF = photosFound(), fT = tapesFound();
  document.getElementById('albumSub').textContent = (c.ph + c.tp) + ' de ' + (c.PH + c.TP) + ' memórias encontradas pelo bairro';
  document.getElementById('albumTF').textContent = '🖼 FOTOS ' + c.ph + '/' + c.PH;
  document.getElementById('albumTV').textContent = '📼 VÍDEOS ' + c.tp + '/' + c.TP;
  document.querySelectorAll('#albumTabs .tbtn').forEach(b => b.classList.toggle('on', b.dataset.t === ALBUM.tab));
  g.innerHTML = '';
  if (ALBUM.tab === 'fotos') PHOTOS.forEach((o, i) => {
    const ok = fF.has(photoId(o)), d = document.createElement('div'), rot = ((i * 37) % 9 - 4) * 0.8;
    d.className = 'pola' + (ok ? '' : ' locked'); d.style.transform = 'rotate(' + rot + 'deg)';
    d.innerHTML = '<span class="tp"></span>' + (ok ? '<img alt="Foto ' + (i + 1) + '">' : '<div class="lk">?</div>') + '<div class="nm">' + (ok ? '' : '💡 ' + (o.hint || 'ainda não encontrada')) + '</div>';
    if (ok) { d.querySelector('img').src = o.src; d.addEventListener('click', () => photoOpen(o)); }
    g.appendChild(d);
  });
  else VHS.tapes.forEach((o, i) => {
    const ok = fT.has(tapeId(o)), d = document.createElement('div');
    d.className = 'fita' + (ok ? '' : ' locked');
    d.innerHTML = (ok ? '<img alt="Fita ' + (i + 1) + '">' : '<div class="lk">?</div>') + '<div class="lb">' + (ok ? 'FITA ' + String(i + 1).padStart(2, '0') : '💡 ' + (o.hint || 'ainda não encontrada')) + '</div><div class="rl"><i></i><i></i></div>';
    if (ok) { const im = d.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; im.src = 'https://i.ytimg.com/vi/' + o.video + '/mqdefault.jpg'; d.addEventListener('click', () => vhsOpen(o)); }
    g.appendChild(d);
  });
}
function albumToggle(v) {
  ALBUM.open = v === undefined ? !ALBUM.open : v;
  if (ALBUM.open) { if (document.pointerLockElement) document.exitPointerLock(); for (const k in keys) keys[k] = false; albumRender(); }
  document.getElementById('albumOv').style.display = ALBUM.open ? 'flex' : 'none';
}
document.getElementById('btnAlbum').addEventListener('click', e => { e.stopPropagation(); albumToggle(); });
document.getElementById('btnAlbum').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
document.getElementById('albumClose').addEventListener('click', e => { e.stopPropagation(); albumToggle(false); });
document.getElementById('albumOv').addEventListener('click', e => { if (e.target.id === 'albumOv') albumToggle(false); });
document.getElementById('albumOv').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
document.querySelectorAll('#albumTabs .tbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ALBUM.tab = b.dataset.t; albumRender(); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && ALBUM.open && !PH.open && !VHS.open) albumToggle(false); }, true);   // captura: roda antes do Esc da foto/fita, então fechar a foto não fecha o álbum junto
function vhsClose() { VHS.open = false; document.getElementById('vhsOv').style.display = 'none'; document.getElementById('vhsTv').innerHTML = ''; }
document.getElementById('vhsClose').addEventListener('click', vhsClose);
document.getElementById('btnVhs').addEventListener('click', e => { e.stopPropagation(); vhsOpen(VHS.cur); });
document.getElementById('btnVhs').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && VHS.open) vhsClose(); });
{ let down = null;   // clique/toque em cima da fita
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }, true);
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const cx = document.pointerLockElement === cv ? innerWidth / 2 : e.clientX, cy = document.pointerLockElement === cv ? innerHeight / 2 : e.clientY;
    for (const o of VHS.tapes) if (o.vis && Math.hypot(cx - o.sx, cy - o.sy) < 55) { vhsOpen(o); break; }
  }, true);
}
// ---------------- beagle passeando em volta do quarteirão (Albert Sabin / Darci / Carlos F. Pinto / Cel. Bruno) ----------------
const BEAGLE = { d: null, path: null, cum: null, len: 0, s: 0, stop: 0, sniffs: [], nextSniff: 0, hearts: [], scratch: 0, after: 0 };
function beagleRoute() {
  const nodes = new Map(), key = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
  const node = p => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, x: p[0], z: p[1], e: [] }); return nodes.get(k); };
  for (const r of W.roads) { if (r.t === 'footway' || r.dirt) continue; for (let i = 0; i < r.pts.length - 1; i++) { const a = node(r.pts[i]), b = node(r.pts[i + 1]); if (a === b) continue; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L, nm: r.n }); b.e.push({ n: a, L, nm: r.n }); } }
  const want = ['Rua Albert Sabin', 'Rua Darci de Carvalho', 'Rua Coronel José Fernando Bruno'];
  for (const A of nodes.values()) for (const e0 of A.e) {
    if (e0.nm !== 'Rua Albert Sabin') continue;
    const path = [A], names = new Set([e0.nm]); let prev = A, cur = e0.n, len = e0.L, ok = false;
    for (let it = 0; it < 200 && len < 2500; it++) {
      path.push(cur);
      const ain = Math.atan2(cur.z - prev.z, cur.x - prev.x); let best = null;
      for (const e of cur.e) { if (e.n === prev && cur.e.length > 1) continue; let tr = Math.atan2(e.n.z - cur.z, e.n.x - cur.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr <= -Math.PI) tr += 2 * Math.PI; if (!best || tr > best.tr) best = { e, tr }; }
      if (!best) break; prev = cur; cur = best.e.n; len += best.e.L; names.add(best.e.nm);
      if (prev === A && cur === e0.n) { ok = true; break; }
    }
    if (!ok || names.size !== 3 || !want.every(w => names.has(w)) || len > 900) continue;
    path.pop();   // A repetido no fim
    let cx = 0, cz = 0; for (const p of path) { cx += p.x; cz += p.z; } cx /= path.length; cz /= path.length;
    let votes = 0; const segs = [];
    for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; votes += Math.sign((-dz / l) * (cx - (a.x + b.x) / 2) + (dx / l) * (cz - (a.z + b.z) / 2)); }
    const sg = votes >= 0 ? 1 : -1, pts = [];
    for (let i = 0; i <= path.length; i++) {   // calçada do lado de dentro do quarteirão
      const a = path[(i - 1 + path.length) % path.length], c = path[i % path.length], b = path[(i + 1) % path.length];
      const d1 = [c.x - a.x, c.z - a.z], d2 = [b.x - c.x, b.z - c.z], l1 = Math.hypot(...d1) || 1, l2 = Math.hypot(...d2) || 1;
      const nx = (-d1[1] / l1 - d2[1] / l2) / 2, nz = (d1[0] / l1 + d2[0] / l2) / 2, nl = Math.hypot(nx, nz) || 1;
      pts.push([c.x + nx / nl * 4.2 * sg, c.z + nz / nl * 4.2 * sg]);
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  return null;
}
function beagleAt(s) { const R = BEAGLE; s = ((s % R.len) + R.len) % R.len; let i = 1; while (i < R.cum.length - 1 && R.cum[i] < s) i++; const a = R.path[i - 1], b = R.path[i], f = (s - R.cum[i - 1]) / Math.max(1e-6, R.cum[i] - R.cum[i - 1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
function gate9Frame(B, dt) {   // portão grande do sobrado: abre em duas folhas para fora quando alguém chega perto
  const G = GATE9; if (!G) return;
  const c = P(G.T, (G.uA + G.uB) / 2, 0, G.MV);
  if (!WORLD_PUPPET) { G.target = nearestP(c[0], c[2]).d < 5 ? 1 : 0; G.open += Math.max(-dt * 0.55, Math.min(dt * 0.55, G.target - G.open)); }
  gateMotor('9', c[0], c[2], groundAt(c[0], c[2]) + 0.6, G.open, 'abrir');
  const W2 = (G.uB - G.uA) / 2, ang = (1 - Math.cos(G.open * Math.PI)) / 2 * 1.5;   // até ~86°, com aceleração suave
  G.segs = [];
  for (const sd of [-1, 1]) {   // -1: folha da esquerda (dobradiça em uA), +1: da direita (dobradiça em uB)
    const H = yawChild(G.T, sd < 0 ? G.uA : G.uB, 0, G.MV, sd < 0 ? -ang : ang), u0 = sd < 0 ? 0 : -W2, u1 = sd < 0 ? W2 : 0;
    box(B, H, u0 + 0.02, u1 - 0.02, -0.1, 2.35, -0.06, 0.06, G.BROWN, G.BROWN);
    for (let k = 1; k < 9; k++) box(B, H, u0 + 0.06, u1 - 0.06, k * 0.26, k * 0.26 + 0.03, -0.09, 0.09, G.BROWN2, G.BROWN2);
    box(B, H, u0 + 0.35, u1 - 0.35, 1.5, 1.8, -0.1, 0.1, hex('#8e7f6a'), hex('#8e7f6a'));
    box(B, H, sd < 0 ? u1 - 0.12 : u0 + 0.06, sd < 0 ? u1 - 0.06 : u0 + 0.12, 1.0, 1.25, -0.13, 0.13, hex('#2a2420'), hex('#2a2420'));   // puxador
    const a = P(H, u0, 0, 0), b = P(H, u1, 0, 0); G.segs.push([a[0], a[2], b[0], b[2]]);
  }
}
function aedbGatesFrame(B, dt) {   // portões da AEDB: correm para a esquerda (de quem vem de fora) quando alguém chega perto
  for (const G of AEDB_GATES) {
    const cx = (G.a[0] + G.b[0]) / 2, cz = (G.a[1] + G.b[1]) / 2, dx = G.b[0] - G.a[0], dz = G.b[1] - G.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    G.target = nearestP(cx, cz).d < 7 ? 1 : 0; G.open += Math.max(-dt * 0.7, Math.min(dt * 0.7, G.target - G.open));
    gateMotor(G, G.a[0], G.a[1], G.y + 0.5, G.open, 'correr');
    const e = (1 - Math.cos(G.open * Math.PI)) / 2 * (L - 0.3), nx = -uz * 0.35, nz = ux * 0.35;   // corre por trás da grade/muro
    const sx = G.a[0] + ux * e + nx * Math.min(1, G.open * 4), sz = G.a[1] + uz * e + nz * Math.min(1, G.open * 4), T = frame(sx, 0, sz, Math.atan2(uz, ux)), DG = hex('#3a404b');
    box(B, T, 0, L, G.y + 0.12, G.y + 0.22, -0.04, 0.04, DG, DG); box(B, T, 0, L, G.y + 1.85, G.y + 1.95, -0.04, 0.04, DG, DG); box(B, T, 0, L, G.y + 0.45, G.y + 0.52, -0.04, 0.04, DG, DG);
    for (let t = 0.05; t < L; t += 0.26) box(B, T, t - 0.02, t + 0.02, G.y + 0.12, G.y + 2.0, -0.03, 0.03, DG, DG);
    for (let t = 0.6; t < L; t += 1.4) box(B, T, t - 0.06, t + 0.06, G.y + 0.02, G.y + 0.14, -0.06, 0.06, hex('#202328'), hex('#202328'));   // rodinhas no trilho
    G.segs = [[sx, sz, sx + ux * L, sz + uz * L]];
  }
}
function gate489Frame(B, dt) {
  const G = GATE489; if (!G) return;
  if (!WORLD_PUPPET) G.open += Math.max(-dt * 0.7, Math.min(dt * 0.7, G.want - G.open));
  const a = G.open * 1.45, H = yawChild(G.T, 0, 0, 0, a);   // gira para dentro do lote, dobradiça do lado esquerdo
  box(B, H, 0, G.L, 0.25, 2.15, -0.04, 0.04, G.WD, G.WD2);
  box(B, H, 0.08, G.L - 0.08, 1.2, 2.0, -0.06, -0.04, hex('#6a2a26'), hex('#6a2a26'));   // pano vermelho atrás do vidro
  box(B, H, G.L - 0.15, G.L - 0.1, 1.0, 1.15, -0.08, -0.04, hex('#c9c3b2'), hex('#c9c3b2'));   // maçaneta
}
// rotina da Pantufa: no fim do dia vai para a casa 489; sai de novo às 10 h
function beagleHome(R, d, dt) {
  const G = GATE489; if (!G) return false;
  const h = gameClock().h, night = h >= 18 || h < 10;
  const out = G.WP(5.3, 3.4), ins = G.WP(5.3, 6.3), spot = G.WP(5.6, 7.6);
  if (R.sH === undefined) {   // ponto do passeio mais perto da casa + caminho pela calçada da Albert Sabin até a porta
    let b = 1e9; for (let s = 0; s < R.len; s += 1) { const p = beagleAt(s), dd = Math.hypot(p[0] - out[0], p[1] - out[1]); if (dd < b) { b = dd; R.sH = s; } }
    const st = beagleAt(R.sH), rd = W.roads.find(r => r.n === 'Rua Albert Sabin'), nv = [G.T.az[0], G.T.az[2]], ex = [G.T.ax[0], G.T.ax[2]];
    const proj = p => (p[0] - out[0]) * ex[0] + (p[1] - out[1]) * ex[1], uS = proj(st), side = (p, d) => { const q = [p[0] - out[0], p[1] - out[1]]; return q[0] * nv[0] + q[1] * nv[1]; };
    const mid = [];
    if (rd) for (let i = 0; i < rd.pts.length - 1; i++) { const a = rd.pts[i], c = rd.pts[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = 0; t < L; t += 4) { const p = [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L], u = proj(p);
      if ((u > 0.5 && u < uS - 2) || (u < -0.5 && u > uS + 2)) { const nx = -(c[1] - a[1]) / L, nz = (c[0] - a[0]) / L, sg = (nx * nv[0] + nz * nv[1]) > 0 ? 1 : -1; mid.push([p[0] + nx * sg * (rd.h + 1.2), p[1] + nz * sg * (rd.h + 1.2), u]); } } }
    mid.sort((p, q) => Math.abs(q[2]) - Math.abs(p[2]));
    R.toHome = [[st[0], st[1]], ...mid.map(p => [p[0], p[1]]), out];
  }
  if (!R.home) { R.home = night ? 'in' : 'out'; if (R.home === 'in') { d.x = spot[0]; d.z = spot[1]; d.a = Math.atan2(out[1] - spot[1], out[0] - spot[0]); } }
  const walk = spd => { d.spd = spd; return dogRun(d, dt, spd); };
  if (R.home === 'out') { if (night) R.home = 'going'; return false; }
  if (R.home === 'going') {   // segue o passeio até o ponto em frente à casa, depois atravessa
    const sm = ((R.s % R.len) + R.len) % R.len; if (Math.abs(sm - R.sH) > 1.2 || R.scratch > 0) return false;
    R.home = 'enter'; d.path = [...R.toHome, ins, spot]; d.pi = 0; d.delay = 0; R.stop = 0; d.sniff = false;
  }
  if (R.home === 'enter') { const atDoor = Math.hypot(d.x - out[0], d.z - out[1]) < 2.5; if (atDoor) G.want = 1; if (G.open < 0.8 && Math.hypot(d.x - out[0], d.z - out[1]) < 0.6) { d.spd = 0; d.wag = 1; return true; }
    if (walk(1.3)) { R.home = 'in'; R.closeT = 1.5; } return true; }
  if (R.home === 'in') {
    if (R.closeT > 0) { R.closeT -= dt; if (R.closeT <= 0) G.want = 0; }
    d.spd = 0; d.sit = true; d.wag = nearestP(d.x, d.z).d < 6 ? 1 : 0.2; d.sniff = false;
    if (!night) { R.home = 'leave'; G.want = 1; d.path = [ins, out, ...R.toHome.slice(0, -1).reverse()]; d.pi = 0; d.sit = false; R.closeAt = 2; }
    return true;
  }
  if (R.home === 'leave') { d.sit = false; if (G.open < 0.8 && d.pi === 0) { d.spd = 0; d.wag = 1; return true; }
    if (d.pi >= 2) G.want = 0;
    if (walk(1.3)) { R.home = 'out'; R.s = R.sH; G.want = 0; } return true; }
  return false;
}
function beagleFrame(B, dt, t) {
  const R = BEAGLE;
  if (!R.path) { const r = beagleRoute(); if (!r) { R.path = []; return; } R.path = r.pts; R.cum = r.cum; R.len = r.len;
    // lixeiras e árvores perto do caminho: lugares para cheirar
    const cand = PROPS.filter(p => p.k === 'lixeira').map(p => [p.x, p.z]).concat(W.trees.map(q => [q[0], q[1]]));
    for (let s = 0; s < R.len; s += 2) { const [x, z] = beagleAt(s); for (const c of cand) if (Math.hypot(c[0] - x, c[1] - z) < 2.6 && !R.sniffs.some(q => Math.abs(q.s - s) < 12)) R.sniffs.push({ s, x: c[0], z: c[1] }); }
    R.s = R.len * 0.3; const [x, z, a] = beagleAt(R.s);
    R.d = { kind: 'beagle', x, z, a, ph: 0, wag: 0.5, spd: 0, look: 0 };
  }
  if (!R.path.length) return;
  const d = R.d, pd = WORLD_PUPPET ? 99 : nearestP(d.x, d.z).d, myd = Math.hypot(player.x - d.x, player.z - d.z);
  // coçar o bumbum
  R.near = myd < 2.4 && !player.car && R.scratch <= 0 && !d.thump; R.myd = myd;   // o botão de carinho é decidido em petFrame (Pantufa + cachorros dos quintais)
  if (WORLD_PUPPET) {   // só mostra o que o dono do mundo manda; coraçõezinhos enquanto alguém coça
    if (d.thump && Math.random() < dt * 5) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + 0.75, life: 0 });
  } else if (R.scratch > 0) {
    R.scratch -= dt; d.thump = true; d.sniff = false; d.wag = 1; d.spd = 0; d.sit = false;
    if (Math.random() < dt * 5) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + 0.75, life: 0 });
    if (R.scratch <= 0) { d.thump = false; R.after = 2.5; }
  } else if (beagleHome(R, d, dt)) {   // indo para casa / dentro da casa 489 / saindo de manhã
  } else if (R.stop > 0 || R.after > 0 || pd < 2.4) {   // parado cheirando, ou esperando a pessoa
    if (R.stop > 0) R.stop -= dt; else { d.sniff = false; }
    if (R.after > 0) R.after -= dt;
    d.spd = 0; d.wag = pd < 4 ? 1 : 0.4;
    if (R.stop <= 0) d.sniff = false;
  } else {
    R.s += 1.1 * dt; const [x, z, a] = beagleAt(R.s);
    let da = a - d.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    d.x = x; d.z = z; d.a += da * Math.min(1, dt * 6); d.spd = 1.1; d.ph += dt * 13; d.wag = 0.5; d.sniff = false;
    const sm = ((R.s % R.len) + R.len) % R.len;
    for (const q of R.sniffs) if (sm > q.s && sm - q.s < 0.5 && R.nextSniff !== q) { R.nextSniff = q; if (Math.random() < 0.6) { R.stop = 2.5 + Math.random() * 3; d.sniff = true; d.a = Math.atan2(q.z - d.z, q.x - d.x); } }
  }
  d.look = d.look || 0;
  if (Math.abs(d.x - player.x) < 160 && Math.abs(d.z - player.z) < 160) buildDog(B, d, t);
  // coraçõezinhos subindo
  R.hearts = R.hearts.filter(h => (h.life += dt) < 1.6);
  for (const h of R.hearts) {
    const y = h.y + h.life * 0.5, s_ = 0.05 * (1 - h.life / 1.6 * 0.4), c = [235, 60, 90], Th = frame(h.x + Math.sin(h.life * 6) * 0.05, y, h.z, cam.yaw);
    box(B, Th, -s_ * 1.4, -s_ * 0.1, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW); box(B, Th, s_ * 0.1, s_ * 1.4, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW);
    box(B, Th, -s_ * 0.9, s_ * 0.9, -s_ * 1.0, 0.02, -0.005, 0.005, c, c, F_GLOW); box(B, Th, -s_ * 0.4, s_ * 0.4, -s_ * 1.5, -s_ * 0.9, -0.005, 0.005, c, c, F_GLOW);
  }
}
let SEAT_NEAR = null;
function benchFrame() {
  const btn = document.getElementById('btnSit'); if (!btn) return;
  let best = null, bd = 2.2;
  const all = (BENCH ? BENCH.spots : []).concat(DAMA_MESA ? DAMA_MESA.seats : []);
  if (!player.sit && !player.car) for (const s_ of all) { const d = Math.hypot(player.x - s_.x, player.z - s_.z); if (d < (s_.dama ? 1.7 : bd)) { bd = d; best = s_; } }
  if (best !== SEAT_NEAR) { const k = best ? (best.dama ? (best.dama === 'w' || damaSeatTaken(best.dama) ? 'w' : 'p') : 'b') : ''; if (btn.dataset.k !== k) { btn.dataset.k = k;
      btn.innerHTML = k === 'p' ? '♟️ JOGAR DAMA <span class="k">(X)</span>' : k === 'w' ? '👀 ASSISTIR A DAMA <span class="k">(X)</span>' : '🪑 SENTAR <span class="k">(X)</span>'; } }
  SEAT_NEAR = best; if (BENCH) BENCH.near = best; btn.style.display = best ? '' : 'none';
}
function standUp() {   // levanta do banco num lugar livre (procura em volta do ponto de levantar, se ele estiver preso)
  const S = player.sit; if (!S) return; let px = S.sx, pz = S.sz;
  if (!freeAt(px, pz, 0.45)) { const a0 = Math.atan2(S.sz - S.z, S.sx - S.x); let ok = false;
    for (let r = 0.3; r <= 2.4 && !ok; r += 0.3) for (let k = 0; k < 16 && !ok; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = S.sx + Math.cos(a) * r, z = S.sz + Math.sin(a) * r; if (freeAt(x, z, 0.45)) { px = x; pz = z; ok = true; } } }
  player.x = px; player.z = pz; const dm = S.dama; player.sit = null; if (dm) damaStand();
}
function benchSit() { const s_ = SEAT_NEAR; if (!s_) return; player.sit = { x: s_.x, z: s_.z, a: s_.a, sx: s_.sx, sz: s_.sz, y: s_.y !== undefined ? s_.y : BENCH.seatY, dama: s_.dama }; player.speed = 0; SEAT_NEAR = null; if (BENCH) BENCH.near = null; if (s_.dama) damaSit(s_.dama); }
document.getElementById('btnSit').addEventListener('click', e => { e.stopPropagation(); benchSit(); });
document.getElementById('btnSit').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
// ---------------- mensagem do criador no céu: duas nuvens 3D se abrem e um pergaminho desenrola ----------------
let SKYMSG = null;
function skyMsgAnchor(S) { const gy = surfAt(player.x, player.z); return [player.x + S.fx * 42, gy + 26, player.z + S.fz * 42]; }
function skyMsgPt(S, u, y, v = 0) { const c = skyMsgAnchor(S), rx = -S.fz, rz = S.fx; return [c[0] + rx * u - S.fx * v, c[1] + y, c[2] + rz * u - S.fz * v]; }   // u = direita de quem olha, v > 0 = mais perto do jogador
// texto em pixels de verdade (3D, atrás das árvores): desenha num canvas pequeno e vira faixas de blocos
function skyMsgRuns(m) {   // texto (com emojis coloridos) desenhado em alta resolução e convertido em faixas de pixels 3D
  const SC = 3, Wc = 184 * SC, Hc = 96 * SC, PX = 0.1 / SC, cv2 = document.createElement('canvas'); cv2.width = Wc; cv2.height = Hc; const g = cv2.getContext('2d');
  const FONT = s_ => "bold " + s_ + "px 'Trebuchet MS', 'Segoe UI', Roboto, Arial, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  const words = m.split(/\s+/); let lines = [], size = 44 * SC;
  for (; size >= 10 * SC; size -= SC) {
    g.font = FONT(size); lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= Wc - 8 * SC || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (lines.length * size * 1.1 <= Hc - 6 * SC && lines.every(l => g.measureText(l).width <= Wc - 4 * SC)) break;
  }
  g.font = FONT(size); g.fillStyle = '#3a200b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = size * 1.1, y0 = Hc / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((l, k) => g.fillText(l, Wc / 2, y0 + k * lh));
  const d = g.getImageData(0, 0, Wc, Hc).data, runs = [];
  const col = i => { const a = d[i + 3] / 255; return [Math.round(d[i] * a + 244 * (1 - a)), Math.round(d[i + 1] * a + 226 * (1 - a)), Math.round(d[i + 2] * a + 180 * (1 - a))]; };   // mistura com a cor do papel
  for (let y = 0; y < Hc; y++) { let x0 = -1, c0 = null;
    for (let x = 0; x <= Wc; x++) { const i = (y * Wc + x) * 4, on = x < Wc && d[i + 3] > 70, c = on ? col(i) : null, same = on && c0 && Math.abs(c[0] - c0[0]) + Math.abs(c[1] - c0[1]) + Math.abs(c[2] - c0[2]) < 40;
      if (x0 >= 0 && !same) { runs.push([(x0 - Wc / 2) * PX, (x - Wc / 2) * PX, (Hc / 2 - y) * PX, c0]); x0 = -1; c0 = null; }
      if (on && x0 < 0) { x0 = x; c0 = c; } } }
  runs.px = PX;
  return runs;
}
function skyMsgFrame(B, t) {
  const S = SKYMSG; if (!S) return;
  if (!S.runs) S.runs = skyMsgRuns(S.m);
  const now = performance.now(), el = S.seen ? (now - S.seen) / 1000 : 0, L = S.life / 1000;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  let part = ease(el / 2.8), unroll = ease((el - 1.6) / 2.2), fade = 0;
  if (S.seen && el > L) { unroll = 1 - ease((el - L) / 2.2); part = 1 - ease((el - L - 1.4) / 2.6); fade = ease((el - L - 4.0) / 2.8); }   // enrola, nuvens se fecham, somem devagar
  S.fade = fade; S.h = 0.6 + 10.4 * unroll;
  const c = skyMsgAnchor(S), a = Math.atan2(S.fx, -S.fz), T = frame(c[0], c[1], c[2], a);   // ax = (-fz, fx) = direita de quem olha
  T.az = [-S.fx, 0, -S.fz];
  const h = S.h / 2, PAP = [244, 226, 180], PAP2 = [222, 196, 140], ROD = [122, 77, 34], ROD2 = [90, 54, 22], KNOB = [70, 40, 14], INK = [74, 42, 14];
  if (fade < 0.05) {
    if (unroll > 0.02) {
      box(B, T, -9.6, 9.6, -h + 0.3, h - 0.3, -0.08, 0.08, PAP, PAP2, F_GLOW);
      const lim = h - 0.4, n = [-S.fx, 0, -S.fz];
      const px = S.runs.px || 0.1; for (const [u0, u1, y, c] of S.runs) if (Math.abs(y) < lim) { const q = (u, yy) => skyMsgPt(S, u, yy, 0.1); B.quad(q(u0, y), q(u1, y), q(u1, y - px), q(u0, y - px), n, c || INK, F_GLOW); }
    }
    for (const sg of [-1, 1]) {
      box(B, T, -10.2, 10.2, sg * h - 0.38, sg * h + 0.38, -0.38, 0.38, ROD, ROD2, F_GLOW);
      for (const e of [-1, 1]) box(B, T, e * 10.2 - 0.35, e * 10.2 + 0.35, sg * h - 0.55, sg * h + 0.55, -0.55, 0.55, KNOB, KNOB, F_GLOW);
    }
  }
  // nuvens 3D na frente do pergaminho
  const off = 6 + part * 20, WC = hex('#ffffff'), SC = hex('#e8eef5'), r = rngFor(7, 7, 99), lumps = [];
  for (let j = 0; j < 6; j++) lumps.push([(r() - 0.5) * 11, (r() - 0.5) * 4, 3.2 + r() * 4, 2.6 + r() * 3]);
  for (const sg of [-1, 1]) for (const [u, y, sz, hy] of lumps) { const uu = sg * off + u * sg; box(B, T, uu - sz, uu + sz, y - hy, y + hy, 2.5 - sz * 0.6, 2.5 + sz * 0.6, WC, SC, F_SKYF, true); }
  if (S.seen && el > L + 6.9) SKYMSG = null;
}
function beaglePetAt(x, z) { const R = BEAGLE; if (!R.d || R.scratch > 0) return; R.scratch = 3.5; R.d.a = Math.atan2(R.d.z - z, R.d.x - x); }
function beaglePet() { if (!BEAGLE.near || BEAGLE.scratch > 0 || (BEAGLE.d && BEAGLE.d.thump)) return;
  if (WORLD_PUPPET && window.__net && window.__net.worldEvent) window.__net.worldEvent({ k: 'pet', x: +player.x.toFixed(2), z: +player.z.toFixed(2) });   // pede ao dono do mundo
  else beaglePetAt(player.x, player.z); }
// ---------------- carinho nos cachorros dos quintais (a Pantufa tem o dela, com a patinha) ----------------
const PET = { target: null, hearts: [], label: '' };
function dogPetAt(i, x, z) { const d = DOGS[i]; if (!d || d.mode === 'escape' || d.mode === 'enter' || d.petT > 0) return; d.petT = 3.5; d.pet = true; d.petA = Math.atan2(z - d.z, x - d.x); d.folT = 22; d.chaseT = 0; }
function petFrame(B, dt) {
  // quem está mais perto: a Pantufa ou um cachorro de quintal
  let best = null, bd = 2.4;
  if (!player.car && !player.sit) {
    if (BEAGLE.near && BEAGLE.myd < bd) { bd = BEAGLE.myd; best = { beagle: true }; }
    DOGS.forEach((d, i) => { if (d.pet || d.mode === 'escape' || d.mode === 'enter') return; const dd = Math.hypot(player.x - d.x, player.z - d.z); if (dd < bd) { bd = dd; best = { i }; } });
  }
  PET.target = best;
  const btn = document.getElementById('btnPet');
  if (btn) {
    btn.style.display = best ? '' : 'none';
    const lab = best ? (best.beagle ? '🐾 COÇAR O BUMBUM' : '🐾 FAZER CARINHO NO ' + (DOG_NAMES[DOGS[best.i].kind] || 'CACHORRO').toUpperCase()) : '';
    if (lab && lab !== PET.label) { PET.label = lab; btn.innerHTML = lab + ' <span class="k">(C)</span>'; }
  }
  // coraçõezinhos subindo de quem está ganhando carinho (vale para o dono do mundo e para quem só assiste)
  for (const d of DOGS) if (d.pet && Math.random() < dt * 5) { const D = DOGDEF[d.kind]; PET.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + (D.lh + D.bh) * 1.6 + 0.25, life: 0 }); }
  drawHearts(B, PET, dt);
}
function drawHearts(B, R, dt) {
  R.hearts = R.hearts.filter(h => (h.life += dt) < 1.6);
  for (const h of R.hearts) {
    const y = h.y + h.life * 0.5, s_ = 0.05 * (1 - h.life / 1.6 * 0.4), c = [235, 60, 90], Th = frame(h.x + Math.sin(h.life * 6) * 0.05, y, h.z, cam.yaw);
    box(B, Th, -s_ * 1.4, -s_ * 0.1, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW); box(B, Th, s_ * 0.1, s_ * 1.4, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW);
    box(B, Th, -s_ * 0.9, s_ * 0.9, -s_ * 1.0, 0.02, -0.005, 0.005, c, c, F_GLOW); box(B, Th, -s_ * 0.4, s_ * 0.4, -s_ * 1.5, -s_ * 0.9, -0.005, 0.005, c, c, F_GLOW);
  }
}
function petNow() {
  const T = PET.target; if (!T) return;
  if (T.beagle) { beaglePet(); return; }
  if (WORLD_PUPPET && window.__net && window.__net.worldEvent) window.__net.worldEvent({ k: 'pet', i: T.i, x: +player.x.toFixed(2), z: +player.z.toFixed(2) });   // pede ao dono do mundo
  else dogPetAt(T.i, player.x, player.z);
}
document.getElementById('btnPet').addEventListener('click', e => { e.stopPropagation(); petNow(); });
document.getElementById('btnPet').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
function drawDog(B, d, t) { if (Math.abs(d.x - player.x) < 160 && Math.abs(d.z - player.z) < 160) buildDog(B, d, t); }
function dogsFrame(B, dt, t) {
  for (const d of DOGS) {
    const Y = d.yard, D = DOGDEF[d.kind];
    const loc = (x, z) => { const dx = x - Y.x, dz = z - Y.z; return [dx * Y.u[0] + dz * Y.u[1], dx * Y.v[0] + dz * Y.v[1]]; };
    const inside = (x, z) => { const [u, v] = loc(x, z); return u > Y.u0 && u < Y.u1 && v > Y.v0 && v < Y.v1 && !(u > Y.nu0 && u < Y.nu1 && v < Y.nv) && freeAt(x, z, 0.25); };
    const NP = nearestP(d.x, d.z), pd = NP.d, PP = NP.p;
    let want = 0;
    const goTo = (tx, tz, sp) => {   // corre até um ponto de dentro do quintal
      const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz); if (dist < 0.45) { d.spd = 0; return false; }
      let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
      d.a += Math.max(-dt * 6, Math.min(dt * 6, ta));
      const s = sp * (Math.abs(ta) > 1 ? 0.4 : 1) * Math.min(1, dist / 0.8), nx = d.x + Math.cos(d.a) * s * dt, nz = d.z + Math.sin(d.a) * s * dt;
      if (inside(nx, nz)) { d.x = nx; d.z = nz; d.spd = s; d.ph += dt * s * (d.kind.startsWith('yorkie') ? 22 : 12); d.sit = false; return true; }
      d.spd = 0; return false; };
    const nearIn = (x, z) => { let [u, v] = loc(x, z); u = Math.max(Y.u0 + 0.5, Math.min(Y.u1 - 0.5, u)); v = Math.max(Y.v0 + 0.5, Math.min(Y.v1 - 0.5, v)); return [Y.x + Y.u[0] * u + Y.v[0] * v, Y.z + Y.u[1] * u + Y.v[1] * v]; };
    const lookAt = (x, z) => { let rel = Math.atan2(z - d.z, x - d.x) - d.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI; d.look = (d.look || 0) + (Math.max(-0.8, Math.min(0.8, rel)) - (d.look || 0)) * Math.min(1, dt * 5); };
    // bicicleta passando (ou carro, às vezes): corre junto pelo lado de dentro do muro, latindo
    if (!(d.petT > 0)) {
      const bk = allPlayers().find(p => p.car && (p.speed || 0) > 2 && !p.onBus && Math.hypot(p.x - d.x, p.z - d.z) < 16);
      if (bk) { d.chaseT = 2.2; d.chaseP = bk; }
      else if (!(d.chaseT > 0) && performance.now() > (d.carNx || 0)) { const car = traffic.find(c => !c.off && (c.v || 0) > 3 && Math.abs(c.x - d.x) < 12 && Math.abs(c.z - d.z) < 12);
        if (car) { d.carNx = performance.now() + 25000 + Math.random() * 20000; if (Math.random() < 0.55) { d.chaseT = 2.6; d.chaseP = car; d.chaseCar = true; } } }
    }
    if (d.chaseT > 0) {
      d.chaseT -= dt; const Q = d.chaseP, qa = Q.a_ !== undefined ? Q.a_ : (Q.a || 0), lead = Q.a_ !== undefined ? 2.5 : 1.2;
      const [tx, tz] = nearIn(Q.x + Math.cos(qa) * lead, Q.z + Math.sin(qa) * lead); goTo(tx, tz, D.spd * 2.8); d.wag = 1; d.excite = true; lookAt(Q.x, Q.z);
      if (d.chaseT <= 0) { d.excite = false; d.chaseCar = false; d.wait = 1.2; d.tx = d.x; d.tz = d.z; }
      drawDog(B, d, t); continue;
    }
    d.excite = false;
    // depois do carinho: acompanha a pessoa pelo lado de dentro do quintal por um tempo
    if (d.folT > 0 && !(d.petT > 0)) {
      d.folT -= dt;
      if (pd < 18) { const [tx, tz] = nearIn(PP.x, PP.z), far = Math.hypot(tx - d.x, tz - d.z);
        if (far > 0.9) { goTo(tx, tz, D.spd * 1.7); d.wag = 1; lookAt(PP.x, PP.z); drawDog(B, d, t); continue; } }
      else d.folT = 0;
    }
    if (d.mode === 'escape') { if (dogRun(d, dt, 4.2)) { d.mode = 'wait'; d.spd = 0; } d.look = 0; drawDog(B, d, t); continue; }
    if (d.mode === 'wait') {   // esperando na frente do portão
      d.spd = 0; d.sit = !(pd < 7); d.wag = pd < 7 ? 1 : 0.4;
      let rel = Math.atan2(GATE116.WP(0, 9)[1] - d.z, GATE116.WP(0, 9)[0] - d.x);
      if (pd < 7) rel = Math.atan2(PP.z - d.z, PP.x - d.x);
      let tr = rel - d.a; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; d.a += Math.max(-dt * 3, Math.min(dt * 3, tr));
      if (GATE116.open > 0.9) { const G = GATE116, cu = (G.gA + G.gB) / 2, g = G.WP(cu, G.BV), m = G.WP(cu, G.MV + 0.2), ins = G.WP(cu + (d.kind === 'yorkie' ? -1 : 1), G.BV + 2.4);
        d.mode = 'enter'; d.pi = 0; d.delay = d.kind === 'yorkie' ? 0 : 0.6; d.path = [[m[0], m[1]], [g[0], g[1]], [ins[0], ins[1]]]; d.sit = false; }
      drawDog(B, d, t); continue;
    }
    if (d.mode === 'enter') { if (dogRun(d, dt, 2.6)) { d.mode = null; d.tx = d.x; d.tz = d.z; d.wait = 1.5; } drawDog(B, d, t); continue; }
    // o Bob (yorkshire de roupinha) sorri quando alguém chega perto dele dentro do quintal da 116
    if (d.kind === 'yorkieRoupa') { const [pu, pv] = loc(PP.x, PP.z); d.smile = pd < 4 && pu > Y.u0 - 0.5 && pu < Y.u1 + 0.5 && pv > Y.v0 - 0.5 && pv < Y.v1 + 0.5 && !(pu > Y.nu0 && pu < Y.nu1 && pv < Y.nv); }
    if (d.petT > 0) {        // ganhando carinho: fica parado, olhando para quem faz carinho, abanando o rabo sem parar
      d.petT -= dt; d.pet = d.petT > 0; d.spd = 0; d.sit = false; d.wag = 1; d.wait = Math.max(d.wait, 2);
      if (d.petA !== undefined) { let tr = d.petA - d.a; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; d.a += Math.max(-dt * 4, Math.min(dt * 4, tr)); }
      d.look = (d.look || 0) * (1 - Math.min(1, dt * 5)); drawDog(B, d, t); continue;
    }
    if (pd < 7) {            // alguém chegou perto: para, olha e abana o rabo
      d.wait = Math.max(d.wait, 0.5); d.spd = 0;
      let rel = Math.atan2(PP.z - d.z, PP.x - d.x) - d.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
      if (Math.abs(rel) > 0.9) d.a += Math.sign(rel) * Math.min(Math.abs(rel) - 0.9, dt * 3);
      want = Math.max(-0.8, Math.min(0.8, rel)); d.wag = Math.min(1, d.wag + dt * 3); d.sit = false;
    } else if (d.wait > 0) {
      d.wait -= dt; d.spd = 0; d.wag = Math.max(0.15, d.wag - dt * 0.5);
    } else {
      const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz);
      if (dist < 0.3) { d.wait = 1 + Math.random() * 4; d.sit = Math.random() < 0.3; for (let k = 0; k < 12; k++) { const u = Y.u0 + Math.random() * (Y.u1 - Y.u0), v = Y.v0 + Math.random() * (Y.v1 - Y.v0), x = Y.x + Y.u[0] * u + Y.v[0] * v, z = Y.z + Y.u[1] * u + Y.v[1] * v; if (inside(x, z)) { d.tx = x; d.tz = z; break; } } }
      else {
        let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
        d.a += Math.max(-dt * 4, Math.min(dt * 4, ta));
        const sp = D.spd * (Math.abs(ta) > 1 ? 0.3 : 1), nx = d.x + Math.cos(d.a) * sp * dt, nz = d.z + Math.sin(d.a) * sp * dt;
        if (inside(nx, nz)) { d.x = nx; d.z = nz; d.spd = sp; d.ph += dt * sp * (d.kind.startsWith('yorkie') ? 22 : 12); d.sit = false; d.wag = 0.35; }
        else { d.tx = d.x; d.tz = d.z; }
      }
    }
    d.look = (d.look || 0) + (want - (d.look || 0)) * Math.min(1, dt * 5);
    drawDog(B, d, t);
  }
}
// ---------------- mundo sincronizado no online ----------------
// Um jogador online é o "dono do mundo": ele simula cães, Pantufa, portões e carros e manda o estado ~4x por segundo.
// Os outros mostram esse estado (com interpolação) — assim todos veem as mesmas coisas ao mesmo tempo.
const WSYNC = { buf: [], delay: 320 };
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
function worldEncDogs() {
  const dog = d => [r2(d.x), r2(d.z), r2(d.a), r1(d.spd || 0), (d.sit ? 1 : 0) | (d.sniff ? 2 : 0) | (d.thump ? 4 : 0) | (d.pet ? 8 : 0) | (d.smile ? 16 : 0), r1(d.wag || 0), r2(d.look || 0)];
  const R = BEAGLE, b = R.d ? dog(R.d).concat([r1(R.s || 0), ['out', 'going', 'enter', 'in', 'leave'].indexOf(R.home)]) : null;
  const bn = BOTICO.n, m = bn && bn.active ? [r2(bn.x), r2(bn.z), r2(bn.base), r1(bn.spd || 0), r2(bn.y), bn.r > 1 ? 1 : 0] : 0;   // mendigo do morro
  return JSON.stringify({ m, d: DOGS.map(dog), b, g: [r2(GATE116 ? GATE116.open : 0), r2(GATE489 ? GATE489.open : 0), GATE116 && GATE116.fired ? 1 : 0, r2(GATE9 ? GATE9.open : 0)] });
}
function worldRecvDogs(ts, str) {
  let v; try { v = JSON.parse(str); } catch (e) { return; }
  if (!v || !Array.isArray(v.d)) return;
  WSYNC.buf.push({ ts, v }); WSYNC.buf.sort((a, b) => a.ts - b.ts); while (WSYNC.buf.length > 12) WSYNC.buf.shift();
}
function worldPuppetApply(dt) {
  const B_ = WSYNC.buf; if (!B_.length) return;
  const rt = nowMs() - WSYNC.delay; let s0 = B_[0], s1 = B_[0];
  for (let i = 0; i < B_.length; i++) { if (B_[i].ts <= rt) s0 = B_[i]; if (B_[i].ts >= rt) { s1 = B_[i]; break; } s1 = B_[i]; }
  const k = s1.ts > s0.ts ? Math.max(0, Math.min(1, (rt - s0.ts) / (s1.ts - s0.ts))) : 1;
  const la = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const put = (d, a, b) => { if (!a || !b) return;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 6) a = b;   // teleporte (ex.: entrou em casa): não arrasta
    d.x = a[0] + (b[0] - a[0]) * k; d.z = a[1] + (b[1] - a[1]) * k; d.a = la(a[2], b[2]); d.spd = a[3] + (b[3] - a[3]) * k;
    d.sit = !!(b[4] & 1); d.sniff = !!(b[4] & 2); d.thump = !!(b[4] & 4); d.pet = !!(b[4] & 8); d.smile = !!(b[4] & 16); d.wag = b[5]; d.look = a[6] + (b[6] - a[6]) * k;
    d.ph = (d.ph || 0) + dt * d.spd * (d.kind && d.kind.startsWith('yorkie') ? 22 : d.spd > 2 ? 22 : 12); };
  DOGS.forEach((d, i) => put(d, s0.v.d[i], s1.v.d[i]));
  const R = BEAGLE; if (R.d && s1.v.b) { put(R.d, s0.v.b || s1.v.b, s1.v.b); R.s = s1.v.b[7]; const hm = ['out', 'going', 'enter', 'in', 'leave'][s1.v.b[8]]; R.home = hm; R.scratch = 0; }
  { const n = BOTICO.n, m0 = s0.v.m, m1 = s1.v.m; if (n) { if (!m1) { n.active = false; n.x = n.z = 1e6; n.spd = 0; n.r = 0.01; }
      else { const a = m0 && Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) < 6 ? m0 : m1; if (!n.active) { n.k = 0; n.near = false; } n.active = true;
        n.x = a[0] + (m1[0] - a[0]) * k; n.z = a[1] + (m1[1] - a[1]) * k; n.y = a[4] + (m1[4] - a[4]) * k; let db = m1[2] - a[2]; while (db > Math.PI) db -= 2 * Math.PI; while (db < -Math.PI) db += 2 * Math.PI; n.base = a[2] + db * k; n.spd = m1[3]; n.r = m1[5] ? 4 : 0.01; } } }
  const g0 = s0.v.g || [0, 0, 0], g1 = s1.v.g || g0;
  if (GATE116) { GATE116.open = g0[0] + (g1[0] - g0[0]) * k; GATE116.target = GATE116.open; if (g1[2]) GATE116.fired = true; }
  if (GATE489) { GATE489.open = g0[1] + (g1[1] - g0[1]) * k; GATE489.want = GATE489.open; }
  if (GATE9 && g1[3] !== undefined) GATE9.open = (g0[3] || 0) + (g1[3] - (g0[3] || 0)) * k;
}
function worldPuppetFrame(B, dt, t) { for (const d of DOGS) drawDog(B, d, t); }
function worldEncCars() { return JSON.stringify(traffic.map(c => [c.a.i, c.b.i, r1(c.s), r1(c.v), c.rc | 0])); }
function worldRecvCars(ts, str) {
  let v; try { v = JSON.parse(str); } catch (e) { return; }
  if (!Array.isArray(v)) return;
  const lag = Math.max(0, Math.min(2, (nowMs() - ts) / 1000));
  traffic.forEach((c, i) => { const q = v[i]; if (!q) return; const A = RNET[q[0]], Bn = RNET[q[1]]; if (!A || !Bn) return;
    const sp = q[2] + q[3] * lag, e = A.e.find(e => e.n === Bn); if (!e) return;
    // quanto este carro está à frente (-) ou atrás (+) do carro de quem cuida do mundo, mesmo que um dos dois já tenha virado a esquina
    let diff = null;
    if (c.a === A && c.b === Bn) diff = sp - c.s;
    else if (c.a === Bn) diff = sp - (e.L + c.s);        // eu já passei do cruzamento, ele ainda não
    else if (c.b === A) diff = (c.L - c.s) + sp;         // ele já passou do cruzamento, eu ainda não
    if (diff !== null && Math.abs(diff) < 12) {           // perto: ajusta suave, sem nunca andar para trás
      if (diff >= 0) { c.corr = diff; c.hold = 0; } else { c.hold = -diff; c.corr = 0; }
      c.v = q[3]; if (c.a === A && c.b === Bn) c.rc = q[4]; return;
    }
    c.a = A; c.b = Bn; c.L = e.L; c.h = e.h; c.t = e.t; c.s = Math.min(sp, e.L - 0.01); c.v = q[3]; c.rc = q[4]; c.corr = 0; c.hold = 0; c.ad = null;
    let g = 0; while (c.s >= c.L && g++ < 4) { const over = c.s - c.L; carNext(c); c.s = over; }
  });
}
function worldSetPuppet(on) {
  if (on === WORLD_PUPPET) return;
  WORLD_PUPPET = on;
  if (!on) {   // virei o dono do mundo: continua a partir do que estava vendo
    for (const d of DOGS) { if (d.mode === 'escape' || d.mode === 'enter') continue; d.tx = d.x; d.tz = d.z; d.wait = 1; d.mode = d.mode || null; d.thump = false; d.petT = 0; d.pet = false; }
    const R = BEAGLE; if (R.d) { R.stop = 0; R.after = 0; R.scratch = 0; R.d.thump = false; if (R.home === 'enter' || R.home === 'leave' || R.home === 'going') R.home = undefined; }
    WSYNC.buf.length = 0;
  }
}
window.__world = { encDogs: worldEncDogs, recvDogs: worldRecvDogs, encCars: worldEncCars, recvCars: worldRecvCars, puppet: worldSetPuppet, pet: (x, z, i) => typeof i === 'number' ? dogPetAt(i, x, z) : beaglePetAt(x, z), setClock: off => { CLOCK_OFF = off || 0; } };
// ---------------- Portela: volta de bicicleta pelo bairro, 2x por dia (07:30 e 16:30 do jogo) ----------------
const MOUNT_ON = 6, MOUNT_OFF = 5.5, RIDE_TA = 2.5, RIDE_TD = 3;   // segundos: subir na bike, descer, acelerar, frear
function rideTimes(L) { const v = RIDE_SPEED, cr = Math.max(0, L - v * RIDE_TA / 2 - v * RIDE_TD / 2); return { end: RIDE_TA + cr / v + RIDE_TD, cr }; }
function rideDist(t, L) { const v = RIDE_SPEED, T = rideTimes(L), a = v / RIDE_TA, d = v / RIDE_TD; if (t <= 0) return 0; if (t < RIDE_TA) return 0.5 * a * t * t;
  const t2 = t - RIDE_TA, cT = T.cr / v; if (t2 < cT) return v * RIDE_TA / 2 + v * t2; const t3 = Math.min(RIDE_TD, t2 - cT); return v * RIDE_TA / 2 + T.cr + v * t3 - 0.5 * d * t3 * t3; }
function rideSpeed(t, L) { const v = RIDE_SPEED, T = rideTimes(L); if (t < RIDE_TA) return v * t / RIDE_TA; if (t > T.end - RIDE_TD) return Math.max(0, v * (T.end - t) / RIDE_TD); return v; }
const RIDE_TIMES = [7.5, 16.5], RIDE_SPEED = 5.2, RIDE_SAYS = ['Opa! Tô dando minha volta de bicicleta!', 'Bom dia! Já já eu volto pra guarita.', 'Olha a bicicleta passando, hein!', 'Hoje o bairro tá tranquilo, viu?'];
let ROAD_G = null;
function roadGraph() {   // grafo das ruas (sem calçadas/trilhas)
  if (ROAD_G) return ROAD_G;
  const key = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2), nodes = new Map();
  const node = p => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, x: p[0], z: p[1], e: [] }); return nodes.get(k); };
  for (const r of W.roads) {
    if (r.t === 'footway' || r.dirt) continue;
    for (let i = 0; i < r.pts.length - 1; i++) { const a = node(r.pts[i]), b = node(r.pts[i + 1]); if (a === b) continue; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L }); b.e.push({ n: a, L }); }
  }
  // liga as ruas que terminam no meio de outra (cruzamento em T): divide o trecho da outra rua ali e junta
  const link = (a, b) => { if (a === b || a.e.some(e => e.n === b)) return; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L }); b.e.push({ n: a, L }); };
  const unlink = (a, b) => { a.e = a.e.filter(e => e.n !== b); b.e = b.e.filter(e => e.n !== a); };
  const splitAt = (x, z, maxD, skip) => {   // ponto mais perto numa rua (a menos de maxD): devolve um nó ali (novo, dividindo o trecho, ou um que já existe)
    let best = null;
    for (const a of nodes.values()) for (const e of a.e) { const b = e.n; if (skip && (a === skip || b === skip || skip.e.some(f => f.n === a || f.n === b))) continue;
      const [d, px, pz] = segDistT(x, z, a.x, a.z, b.x, b.z); if (d < maxD && (!best || d < best.d)) best = { d, a, b, px, pz }; }
    if (!best) return null;
    const { a, b, px, pz } = best;
    if (Math.hypot(px - a.x, pz - a.z) < 1) return a; if (Math.hypot(px - b.x, pz - b.z) < 1) return b;
    const m = node([px, pz]); unlink(a, b); link(a, m); link(m, b); return m;
  };
  for (const n of [...nodes.values()]) if (n.e.length === 1) { const m = splitAt(n.x, n.z, 3, n); if (m) link(n, m); }
  ROAD_G = [...nodes.values()]; ROAD_G.splitAt = splitAt; return ROAD_G;
}
function rideRoute(seed) {   // sai da guarita, passeia ~1 km pelas ruas (mesmo trajeto para todo mundo) e volta pelo caminho mais curto
  // usa a mesma rede de ruas dos carros (toda ligada nos cruzamentos): nunca corta caminho por praça, campo ou casa
  const G = roadGraph(), park = PORTELA_PARK; if (!park || !G.length) return null;
  let st = G[0], bd = 1e9; for (const n of G) { const d = Math.hypot(n.x - park.x, n.z - park.z); if (d < bd && n.e.length) { bd = d; st = n; } }
  if (bd > 4) { const m = G.splitAt(park.x, park.z, 60, null); if (m) { st = m; if (!G.includes(m)) G.push(m); } }   // começa na rua em frente à guarita (não num cruzamento longe)
  let rs = seed * 9301 + 49297; const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
  const path = [st], seen = new Set([st]); let cur = st, prev = null, len = 0;
  for (let it = 0; it < 400 && len < 520; it++) {
    let opts = cur.e.filter(e => e.n !== prev); if (!opts.length) opts = cur.e;
    const fresh = opts.filter(e => !seen.has(e.n)), pick = (fresh.length ? fresh : opts)[Math.floor(rnd() * (fresh.length ? fresh : opts).length)];
    prev = cur; cur = pick.n; len += pick.L; path.push(cur); seen.add(cur);
  }
  // volta: caminho mais curto pelas ruas até o ponto de partida (se por algum motivo não achar, volta pelo mesmo caminho da ida)
  const dist = new Map([[cur, 0]]), from = new Map(), todo = new Set([cur]);
  while (todo.size) {
    let u = null, du = 1e18; for (const n of todo) { const d = dist.get(n); if (d < du) { du = d; u = n; } }
    todo.delete(u); if (u === st) break;
    for (const e of u.e) { const nd = du + e.L; if (nd < (dist.has(e.n) ? dist.get(e.n) : 1e18)) { dist.set(e.n, nd); from.set(e.n, u); todo.add(e.n); } }
  }
  let back = [];
  if (dist.has(st)) { for (let n = st; n && n !== cur; n = from.get(n)) back.push(n); back.reverse(); }
  else back = path.slice(0, -1).reverse();
  const nodes = [{ x: park.x, z: park.z }, ...path, ...back, st, { x: park.x, z: park.z }].filter((n, i, A) => i === 0 || n !== A[i - 1]);   // (antes pulava um cruzamento na volta e cortava em linha reta)
  // pedala pela direita da rua
  const pts = [];
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const off = i === 0 || i === nodes.length - 1 ? 0 : 1.6;
    pts.push([nodes[i].x - dz / l * off, nodes[i].z + dx / l * off]);
  }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
const RIDES = new Map(); window.__rideRoute = s => rideRoute(s); window.__roadSurf = (x, z) => roadSurf(x, z);
// Portela subindo (on: 0..MOUNT_ON s) ou descendo (off: 0..MOUNT_OFF s) da bicicleta parada no canto da guarita
function portelaMount(n, on, off) {
  const K = PORTELA_PARK, H = n.home, a = K.a, side = { x: K.x + Math.sin(a) * 0.5 - Math.cos(a) * 0.1, z: K.z - Math.cos(a) * 0.5 - Math.sin(a) * 0.1 };   // em pé do lado de fora da bike (longe da parede), perto do selim
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lerpA = (a0, a1, k) => { let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a0 + d * k; };
  const aTo = (p, q) => Math.atan2(q.z - p.z, q.x - p.x);
  // caminho entre o lugar dele e o lado da bike contornando a roda (sem atravessar a bicicleta)
  const fx = Math.cos(a), fz = Math.sin(a), sx = Math.sin(a), sz = -Math.cos(a), ends = [1, -1].map(e => ({ x: K.x + fx * 1.2 * e + sx * 0.25, z: K.z + fz * 1.2 * e + sz * 0.25 }));
  const wp = ends.reduce((b, q) => Math.hypot(q.x - H.x, q.z - H.z) < Math.hypot(b.x - H.x, b.z - H.z) ? q : b);
  const walkTo = (p, q, k) => { const L1 = Math.hypot(wp.x - p.x, wp.z - p.z), L2 = Math.hypot(q.x - wp.x, q.z - wp.z), d = (L1 + L2) * k;
    if (d < L1) { const f = d / L1; n.x = p.x + (wp.x - p.x) * f; n.z = p.z + (wp.z - p.z) * f; n.base = aTo(p, wp); } else { const f = (d - L1) / Math.max(1e-6, L2); n.x = wp.x + (q.x - wp.x) * f; n.z = wp.z + (q.z - wp.z) * f; n.base = aTo(wp, q); }
    n.walking = k > 0 && k < 1; n.wdist = d; };
  n.riding = false; n.hidden = false; n.walking = false; n.y = H.y; n.hd = a; n.ped = 0;
  if (on !== null) {
    if (on < 0.4) { n.x = H.x; n.z = H.z; n.base = lerpA(H.base, aTo(H, wp), sm(on / 0.4)); }
    else if (on < 2.8) walkTo(H, side, sm((on - 0.4) / 2.4));                                   // anda até a bicicleta
    else if (on < 3.4) { n.x = side.x; n.z = side.z; n.base = lerpA(aTo(wp, side), a, sm((on - 2.8) / 0.6)); n.mountK = 0; n.mountG = sm((on - 2.8) / 0.6); }   // vira e pega o guidão
    else if (on < 4.9) { n.mountK = sm((on - 3.4) / 1.5); n.mountSw = Math.sin(Math.PI * Math.min(1, (on - 3.4) / 1.3)); n.mountG = 1; }   // passa a perna por cima e senta
    else { n.mountK = 1; n.mountG = 1; n.mountPush = sm((on - 4.9) / 1.1); }                     // põe o pé no pedal
    if (n.mountK !== undefined) { n.x = side.x + (K.x - side.x) * n.mountK; n.z = side.z + (K.z - side.z) * n.mountK; n.base = a; }
  } else {
    if (off < 0.5) { n.mountK = 1; n.mountG = 1; n.mountPush = 1 - sm(off / 0.5); }               // parou: pé no chão
    else if (off < 2.0) { n.mountK = 1 - sm((off - 0.5) / 1.5); n.mountSw = Math.sin(Math.PI * Math.min(1, (off - 0.5) / 1.3)); n.mountG = 1; }   // tira a perna e desce
    else if (off < 2.4) { n.mountK = 0; n.mountG = 1 - sm((off - 2.0) / 0.4); }                  // solta o guidão
    else if (off < 4.9) walkTo(side, H, sm((off - 2.4) / 2.5));                                   // volta para o lugar dele
    else { n.x = H.x; n.z = H.z; n.base = lerpA(aTo(wp, H), H.base, sm((off - 4.9) / 0.6)); }
    if (n.mountK !== undefined) { n.x = side.x + (K.x - side.x) * n.mountK; n.z = side.z + (K.z - side.z) * n.mountK; n.base = a; }
  }
}
window.__gameH = () => gameClock().h;
window.__rideEnd = k => { const c = gameClock(), id = c.day * 2 + k; if (!RIDES.has(id)) RIDES.set(id, rideRoute(id)); const R = RIDES.get(id); return R ? rideTimes(R.len).end : 0; };
function portelaUpdate(n) {
  const c = gameClock(); let ride = null;
  for (let k = 0; k < RIDE_TIMES.length; k++) {
    const t0 = c.dayStart + RIDE_TIMES[k] * 60, id = c.day * 2 + k;
    if (c.sec < t0) continue;
    if (!RIDES.has(id)) { RIDES.set(id, rideRoute(id)); if (RIDES.size > 6) RIDES.delete(RIDES.keys().next().value); }
    const R = RIDES.get(id); if (!R) continue;
    const rel = c.sec - t0, T = rideTimes(R.len), sd = rideDist(rel, R.len);
    if (rel < T.end) ride = { R, sd, v: rideSpeed(rel, R.len) }; else if (rel < T.end + MOUNT_OFF) ride = { R, off: rel - T.end };
  }
  { // montar na bicicleta: 6 s antes da saída
    for (let k = 0; k < RIDE_TIMES.length; k++) { const t0 = c.dayStart + RIDE_TIMES[k] * 60, rel = c.sec - t0; if (rel >= -MOUNT_ON && rel < 0 && !ride) ride = { on: rel + MOUNT_ON }; } }
  n.mountK = undefined; n.mountSw = 0;
  if (ride && (ride.on !== undefined || ride.off !== undefined)) { portelaMount(n, ride.on !== undefined ? ride.on : null, ride.off !== undefined ? ride.off : null); return; }
  if (!ride) { if (n.riding) { Object.assign(n, { x: n.home.x, z: n.home.z, y: n.home.y, base: n.home.base, riding: false, says: undefined, near: false }); }
    // à noite fica dentro da guarita. 22h: vira, anda até a porta, a porta de enrolar sobe, ele entra e a porta desce.
    // 7h23: a porta sobe, ele sai, a porta desce e ele volta para o lugar dele (às 7h30 sai de bicicleta)
    const h = ((c.sec - c.dayStart) / 60 % 24 + 24) % 24, G = GUARITA_TV; n.hidden = false; n.walking = false; if (G) G.open = 0;
    if (G) {
      const ss = x => Math.max(0, Math.min(1, x)), sm = x => { x = ss(x); return x * x * (3 - 2 * x); }, lerpA = (a0, a1, k) => { let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a0 + d * k; };
      const H = n.home, O = G.dout, I = G.din, aTo = (p, q) => Math.atan2(q.z - p.z, q.x - p.x), aIn = aTo(O, I);
      const go = (p, q, k) => { n.x = p.x + (q.x - p.x) * k; n.z = p.z + (q.z - p.z) * k; n.walking = k > 0 && k < 1; n.wd = (n.wd || 0); };
      const at = (p) => { n.x = p.x; n.z = p.z; };
      const D = 0.12;   // 0,12 h de jogo ≈ 7 s
      if (h >= 22 && h < 22 + D) { const s_ = (h - 22) / D;
        if (s_ < 0.12) { at(H); n.base = lerpA(H.base, aTo(H, O), sm(s_ / 0.12)); }
        else if (s_ < 0.45) { const k = sm((s_ - 0.12) / 0.33); go(H, O, k); n.base = aTo(H, O); n.wdist = Math.hypot(O.x - H.x, O.z - H.z) * k; }
        else if (s_ < 0.55) { at(O); n.base = lerpA(aTo(H, O), aIn, sm((s_ - 0.45) / 0.1)); }
        else if (s_ < 0.75) { const k = (s_ - 0.55) / 0.2; go(O, I, k); n.base = aIn; n.wdist = 3 + Math.hypot(I.x - O.x, I.z - O.z) * k; if (k > 0.75) n.hidden = true; }
        else { at(I); n.hidden = true; }
        G.open = s_ < 0.3 ? 0 : s_ < 0.5 ? sm((s_ - 0.3) / 0.2) : s_ < 0.78 ? 1 : 1 - sm((s_ - 0.78) / 0.2); }
      else if (h >= 22 + D || h < 7.38 - D) { n.hidden = true; at(I); }
      else if (h >= 7.38 - D && h < 7.38) { const s_ = (h - (7.38 - D)) / D, aOut = aTo(I, O);
        if (s_ < 0.22) { at(I); n.hidden = true; n.base = aOut; }
        else if (s_ < 0.42) { const k = (s_ - 0.22) / 0.2; go(I, O, k); n.base = aOut; n.hidden = k < 0.25; n.wdist = Math.hypot(I.x - O.x, I.z - O.z) * k; }
        else if (s_ < 0.75) { const k = sm((s_ - 0.42) / 0.33); go(O, H, k); n.base = aTo(O, H); n.wdist = 2 + Math.hypot(H.x - O.x, H.z - O.z) * k; }
        else { at(H); n.base = lerpA(aTo(O, H), H.base, sm((s_ - 0.75) / 0.2)); }
        G.open = s_ < 0.02 ? 0 : s_ < 0.2 ? sm((s_ - 0.02) / 0.18) : s_ < 0.5 ? 1 : 1 - sm((s_ - 0.5) / 0.2); }
      else if (n.x !== H.x || n.z !== H.z) { at(H); n.base = H.base; }
    }
    return; }
  const { R, sd } = ride; let i = 1; while (i < R.cum.length - 1 && R.cum[i] < sd) i++;
  const a = R.pts[i - 1], b = R.pts[i], f = (sd - R.cum[i - 1]) / Math.max(1e-6, R.cum[i] - R.cum[i - 1]);
  n.x = a[0] + (b[0] - a[0]) * f; n.z = a[1] + (b[1] - a[1]) * f; n.y = surfAt(n.x, n.z);
  const hd = Math.atan2(b[1] - a[1], b[0] - a[0]); let dh = hd - (n.hd === undefined ? hd : n.hd); while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  n.hd = (n.hd === undefined ? hd : n.hd) + dh * 0.15; n.ped = sd / 0.9; n.mountK = undefined; n.riding = true; n.says = RIDE_SAYS;
}
const PORTELA_O = { skin: P_SKIN, shirt: P_SHIRT, sleeve: P_SHIRT, pants: P_PANTS, belt: hex('#2a2a2a'), buckle: hex('#c9b46a'), shoe: P_SHOE, pocket: true };
function portelaHead() {   // cabelo grisalho, bigode grisalho, boné azul-marinho com botão amarelo
  return vxPart('hdPortela2', (b, put) => {
    const S = P_SKIN, S2 = shade(P_SKIN, 0.85), G = P_HAIR, C = P_CAP;
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    b(-4, -4, 3, 6, -3, 0, G); b(4, 4, 3, 6, -3, 0, G); b(-3, 3, 2, 6, -4, -4, G);   // grisalho dos lados e na nuca
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#1c1410')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#efe8dc')); b(ex, ex + 1, 5, 5, 3, 3, hex('#8a8580')); }
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-2, 2, 2, 2, 3, 3, hex('#cfc9bf')); put(-2, 1, 3, hex('#cfc9bf')); put(2, 1, 3, hex('#cfc9bf'));   // bigode grisalho
    b(-1, 1, 1, 1, 3, 3, hex('#7a4a3a'));
    b(-4, 4, 7, 8, -4, 3, C); b(-3, 3, 9, 9, -3, 2, C); b(-3, 3, 7, 7, 4, 6, C); put(0, 10, 0, hex('#f2c230'));   // boné, aba e botão
    b(-1, 1, 8, 8, 4, 4, hex('#f2c230'));   // escudo na frente
  });
}
function buildRider(B, n, t) {   // Portela pedalando, de boné
  buildProp(B, 'bike', n.x, n.z, n.hd, {});
  const SC = 0.95, T = scaleT(frame(n.x, n.y, n.z, n.hd), SC), u = 1 / (VX * SC), ph = n.ped;   // u: metros → cubinhos
  const hipY = 0.86 * u, hipZ = -0.2 * u, lean = 0.42;
  const legs = [-1, 1].map(sd => {
    const pa = ph + (sd > 0 ? 0 : Math.PI), py = (0.33 - Math.sin(pa) * 0.17) * u + 2.6, pz = (-0.05 + Math.cos(pa) * 0.17) * u - 0.5;   // tornozelo em cima do pedal
    const [th, al, kb] = ik2(6, 3, pz - hipZ, py - hipY);
    return [th + al, kb, kb - (th + al) - 0.1];
  });
  const sy = hipY + 3 + 6 * Math.cos(lean), sz = hipZ + 6 * Math.sin(lean), hy = 1.12 * u, hz = 0.38 * u;   // ombro → guidão
  const [ath, aal, akb] = ik2(4.5, 5, hz - sz, hy - sy);
  const arm = [ath - aal + lean, akb, 0.02, 0];
  npcPose(B, T, npcParts('portela', PORTELA_O), portelaHead(), { y: hipY - 3 * 0, z: hipZ, lean, hp: -lean * 0.8, legs, arms: [arm, arm], halo: true });
}
function buildMount(B, n, t) {
  const K = PORTELA_PARK; buildProp(B, 'bike', K.x, K.z, K.a, { y: K.y });
  const k = n.mountK, sw = n.mountSw || 0, gr = n.mountG || 0, push = n.mountPush || 0, SC = 0.95, u = 1 / (VX * SC);
  const T = scaleT(frame(n.x, K.y, n.z, K.a), SC);
  // sentado (como em buildRider, pedal parado com o pé direito em cima)
  const hipY = 0.86 * u, hipZ = -0.2 * u, lean = 0.42 * k;
  const seat = [-1, 1].map(sd => { const pa = sd > 0 ? -0.6 : Math.PI - 0.6, py = (0.33 - Math.sin(pa) * 0.17) * u + 2.6, pz = (-0.05 + Math.cos(pa) * 0.17) * u - 0.5; const [th, al, kb] = ik2(6, 3, pz - hipZ, py - hipY); return [th + al, kb, kb - (th + al) - 0.1]; });
  { const FG = 1; seat[FG] = [seat[FG][0] * (1 - push) + 0.1 * push, seat[FG][1] * (1 - push) + 0.15 * push, 0.05]; }   // o outro pé fica no chão antes de sair / ao parar
  const stand = [[0, 0.03, 0.03], [0, 0.03, 0.03]], legs = [0, 1].map(i => stand[i].map((v, j) => v + (seat[i][j] - v) * k));
  const LG = 0;   // perna do lado da bike (direita: ele fica do lado de fora, com a bike à direita)
  if (sw > 0) legs[LG] = [legs[LG][0] - 1.55 * sw, legs[LG][1] + 1.2 * sw, legs[LG][2] + 0.3 * sw];   // a perna do lado da bike passa por cima, por trás do selim
  const sy = hipY + 3 + 6 * Math.cos(0.42), sz = hipZ + 6 * Math.sin(0.42), hy = 1.12 * u, hz = 0.38 * u, [ath, aal, akb] = ik2(4.5, 5, hz - sz, hy - sy), armR = [ath - aal + 0.42, akb, 0.02, 0];
  const idle = [0.1, 0.35, 0.06, 0], arm = idle.map((v, j) => v + (armR[j] - v) * gr);
  const y = 12 * PSC / SC + (hipY - 12 * PSC / SC) * k + sw * 0.8;
  npcPose(B, T, npcParts('portela', PORTELA_O), portelaHead(), { y, z: hipZ * k, lean: lean + 0.15 * sw, hp: -lean * 0.8, legs, arms: [arm, arm], halo: true });
}
function buildNPC(B, n, t) {
  if (n.style === 'caudinho') return buildCaudinho(B, n, t);
  if (n.style === 'botico') return buildBotico(B, n, t);
  if (n.style === 'note') return;
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), br = Math.sin(t * 1.6), g = Math.sin(t * 0.7) * 0.15;
  // Portela parado na guarita: uma mão na cintura, a outra gesticulando devagar; a cabeça vira para quem chega
  if (n.walking) {   // andando: passadas (fase pela distância percorrida), braços balançando, corpo sobe e desce
    const q = (n.wdist || 0) / 0.62 * Math.PI, sw = Math.sin(q), bob = Math.abs(Math.cos(q)) * 0.35;
    npcPose(B, T, npcParts('portela', PORTELA_O), portelaHead(), { y: 12 + bob, lean: 0.06, hy: 0,
      legs: [[sw * 0.45, 0.1 + Math.max(0, -sw) * 0.7, 0.1], [-sw * 0.45, 0.1 + Math.max(0, sw) * 0.7, 0.1]],
      arms: [[-sw * 0.4, 0.3, 0.06], [sw * 0.4, 0.3, 0.06]], halo: true });
    return; }
  const R = n.react, re = R ? performance.now() / 1000 - R.t0 : -1, act = R && R.pose && re > 0 && re < R.d;
  const dz = act && R.pose === 'dancar' ? Math.sin(re * 8) * 0.25 : 0, lau = act && R.pose === 'rir' ? Math.abs(Math.sin(re * 14)) * 0.12 : 0;
  npcPose(B, T, npcParts('portela', PORTELA_O), portelaHead(), { y: 12 + br * 0.08 + Math.abs(dz) * 0.6, hy: -(n.look || 0), lean: -lau, twist: dz, legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]],
    arms: npcReactArms(n, [[0.15 + g, 0.5 + g, 0.06], [-0.15, 1.9, 0.7, 1.2]]), halo: true, salve: act && R.pose === 'salve' && re > 0.2 ? PORTELA_O.skin : null });
}
// ---------------- resize ----------------
function resize() {
  // HD (pixel = 1): um pixel do jogo por ponto físico da tela (celular e monitor de alta densidade), até 2,5x
  const px = LITE ? Math.max(pixel, 3) : pixel === 1 ? 1 / Math.min(devicePixelRatio || 1, 2.5) : pixel;   // modo leve: imagem nunca mais fina que o NORMAL
  cv.width = Math.max(160, Math.floor(innerWidth / px));
  cv.height = Math.max(120, Math.floor(innerHeight / px));
}
addEventListener('resize', resize); resize();

// ---------------- HUD ----------------
const hudStreet = document.getElementById('street'), hudMode = document.getElementById('mode');
let hudT = 0, lastStreet = '';
function updateHUD() {
  let best = 1e9, name = '';
  for (const s of SEGS) { if (!s.n) continue; const d = segDist(player.x, player.z, s) - s.h; if (d < best) { best = d; name = s.n; } }
  const inSer = inSerrinha(player.x, player.z); { const mi = document.getElementById('mini'); if (mi && (mi.dataset.ser === '1') !== inSer) { mi.dataset.ser = inSer ? '1' : ''; mi.style.visibility = inSer ? 'hidden' : ''; } }   // a Serrinha não tem ruas do mapa: mostra o nome do lugar
  const txt = inSer ? 'Serrinha' : best < 18 ? name : (inPoly(player.x, player.z, (W.areas.find(a => a.t === 'wood') || { pts: [[0, 0]] }).pts) ? 'Mata' : 'Morada da Colina');
  if (txt !== lastStreet) { hudStreet.textContent = txt; lastStreet = txt; }
  const v = player.car ? Math.abs(player.cv) : player.speed;
  const gc = gameClock(), hh = Math.floor(gc.h), mm = Math.floor((gc.h - hh) * 60), isDay = gc.h >= 6 && gc.h < 18;
  hudMode.textContent = (player.car ? 'BICICLETA ' : (player.running ? 'CORRENDO ' : 'A PÉ ')) + Math.round(v * 3.6) + ' km/h · alt. ' + Math.round((DEM ? DEM.base : 0) + groundAt(player.x, player.z)) + ' m · ' + (isDay ? '☀ ' : '☾ ') + String(hh).padStart(2, '0') + ':' + String(mm - mm % 10).padStart(2, '0');
}

// ---------------- modo online (Firebase Realtime Database) ----------------
const LOOKS = [
  { shirt: hex('#f2c230'), car: hex('#e04a2b') }, { shirt: hex('#2f7fd6'), car: hex('#2f5fb0') }, { shirt: hex('#d9493a'), car: hex('#b33a2d') },
  { shirt: hex('#3fa85a'), car: hex('#2e7d46') }, { shirt: hex('#9b5cc8'), car: hex('#6b3fa0') }, { shirt: hex('#f08a2a'), car: hex('#e9e6df') },
  { shirt: hex('#f2f2f2'), car: hex('#1d1d22') }, { shirt: hex('#1f2a3a'), car: hex('#9aa3ad') },
];
const LOOK_CSS = ['#f2c230', '#2f7fd6', '#d9493a', '#3fa85a', '#9b5cc8', '#f08a2a', '#f2f2f2', '#1f2a3a'];
let MY_LOOK = LOOKS[0];
window.__net = (function () {
  const N = { online: false, others: new Map(), uid: null, name: '', look: 0, db: null, offset: 0 };
  const $ = id => document.getElementById(id);
  const lobby = $('lobby'), nameIn = $('lobbyName'), sw = $('lobbySwatches'), msgEl = $('lobbyMsg');
  try { if (sessionStorage.getItem('mdc_kick')) { sessionStorage.removeItem('mdc_kick'); setTimeout(() => { msgEl.textContent = 'Você entrou com a sua conta em outro aparelho. Seu progresso e sua posição foram salvos.'; }, 300); } } catch (e) {}
  const chatBox = $('chatBox'), chatIn = $('chatIn'), chatLog = $('chatLog'), onl = $('online'), onlTxt = $('onlineTxt');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('mdc_profile') || '{}'); } catch (e) {}
  nameIn.value = saved.n || ''; N.look = saved.c || 0;
  N.char = saved.k ? (charOk(saved.k) || 'morador') : (skinOf(saved.n) || 'morador');   // quem já jogava com o nome de um personagem continua com ele
  { const cp = $('charPick'), sw2 = $('shirtWrap');
    const mark = () => { [...cp.children].forEach(x => x.classList.toggle('on', x.dataset.k === N.char)); const c = CHARS.find(c => c.k === N.char); if (sw2) sw2.style.display = c && c.shirt ? '' : 'none'; };
    for (const c of CHARS) { const b = document.createElement('button'); b.className = 'ch'; b.dataset.k = c.k; b.innerHTML = '<div class="spr" style="background-image:url(personagens/' + c.k + '.png)"></div><span>' + c.n + '</span>';
      b.onclick = () => { N.char = c.k; mark(); }; cp.appendChild(b); }
    mark(); }
  LOOK_CSS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw' + (i === N.look ? ' on' : ''); b.style.background = c; b.onclick = () => { N.look = i; [...sw.children].forEach((x, k) => x.classList.toggle('on', k === i)); }; sw.appendChild(b); });
  const CFG = window.FIREBASE_CONFIG;
  if (!CFG) { $('btnOnline').disabled = true; msgEl.textContent = 'O modo online ainda não foi configurado.'; }
  const start = n => { MY_LOOK = LOOKS[N.look]; MY_CHAR = charOk(N.char); player.n = n; lobby.style.display = 'none';
    try { const p = { n: N.nick && N.nick.isAcc() ? n : '', c: N.look, k: N.char }; saved = p; localStorage.setItem('mdc_profile', JSON.stringify(p)); } catch (e) {} };
  // nome de quem vai jogar: com conta Google é o apelido fixo (reserva na primeira vez); sem conta é o nome digitado (visitante)
  N.lobbyName = async need => {
    const NK = N.nick;
    if (NK && NK.isAcc() && (NK.editing || !NK.n)) {
      const v = nameIn.value.trim(); if (!v) { msgEl.textContent = 'Escolha um apelido para a sua conta.'; nameIn.focus(); return null; }
      msgEl.textContent = 'Reservando o apelido…';
      try { await NK.claim(v); msgEl.textContent = ''; } catch (e) { console.error(e); msgEl.textContent = e.message || String(e); nameIn.focus(); return null; } }
    if (NK && NK.isAcc() && NK.n) return NK.n;
    return '';   // visitante: o nome é dado na hora de entrar (Morador N)
  };
  const offPill = () => { onlTxt.textContent = '○ offline'; $('btnLeave').textContent = 'ENTRAR'; $('btnLeave').classList.add('join'); onl.style.display = 'flex'; };
  $('btnSolo').onclick = async () => { const n = await N.lobbyName(false); if (n === null) return; if (N.sess && !(await N.sess.claim())) return; start(n || 'Morador'); if (CFG && !N.online) offPill(); };
  $('btnOnline').onclick = async () => {
    const n = await N.lobbyName(true); if (n === null) return; if (N.sess && !(await N.sess.claim())) return;
    msgEl.textContent = 'Conectando…'; $('btnOnline').disabled = true;
    try { await connect(n); start(N.name); }
    catch (e) { console.error(e); msgEl.textContent = 'Não consegui conectar (' + (e.code || e.message || e) + '). Tente de novo ou jogue sozinho.'; $('btnOnline').disabled = false; }
  };
  const load = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('falha ao carregar ' + src)); document.head.appendChild(s); });
  N.ready = async () => {
    const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    if (!window.firebase) { await load(V + 'firebase-app-compat.js'); await load(V + 'firebase-auth-compat.js'); await load(V + 'firebase-database-compat.js'); }
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(CFG);
    if (!N.uid) {   // reaproveita quem já entrou (conta Google ou anônima); só cria anônimo se não houver ninguém
      const A = firebase.auth(), cur = await new Promise(ok => { const off = A.onAuthStateChanged(u => { off(); ok(u); }); });
      N.uid = cur ? cur.uid : (await A.signInAnonymously()).user.uid; }
    if (!N.db) { N.db = firebase.database(); N.db.ref('.info/serverTimeOffset').on('value', s => { N.offset = s.val() || 0; if (N.online && window.__world) window.__world.setClock(N.offset); }); }
  };
  async function connect(name, base) {
    MY_LOOK = LOOKS[N.look]; MY_CHAR = charOk(N.char);   // antes de publicar o jogador: os outros precisam receber o personagem escolhido
    await N.ready();
    if (name && N.badName(name)) throw { message: 'Esse nome é reservado. Escolha outro.' };
    if (!name) {   // visitante (sem conta Google): recebe "Morador N", o menor número livre entre quem está jogando agora
      const used = new Set(); try { (await N.db.ref((base || '') + 'players').once('value')).forEach(c => { const v = c.val() || {}, m = /^Morador (\d+)$/.exec(String(v.n || '')); if (m && c.key !== N.uid) used.add(+m[1]); }); } catch (e) {}
      let k = 1; while (used.has(k)) k++; name = 'Morador ' + k; }
    N.name = name; N.base = base || ''; N.sid = Math.random().toString(36).slice(2, 10); N.awaySent = false; N.leftSent = false;   // id desta sessão: o aviso de saída do Telegram usa para não repetir e para saber se a pessoa voltou
    N.tg({ t: 'join', n: name, mode: base ? 'sala' : 'online', r: base ? base.split('/')[1] : '' });
    N.crStart();
    const me = N.db.ref(N.base + 'players/' + N.uid);
    N.full = () => Object.assign({ n: N.name, c: N.look, k: MY_CHAR || 'morador', x: +player.x.toFixed(2), z: +player.z.toFixed(2), a: +player.a.toFixed(3), car: player.car ? 1 : 0, s: N.sid, t: firebase.database.ServerValue.TIMESTAMP }, H.fields());
    me.onDisconnect().remove();
    await me.set(N.full());
    // se a conexão cair (celular troca de rede, app vai pro fundo), o servidor apaga players/uid pelo onDisconnect.
    // Ao reconectar: rearma o onDisconnect e grava o registro completo de novo, senão os outros não te veem mais.
    let wasDown = false;
    N.connRef = N.db.ref('.info/connected');
    N.connRef.on('value', s => {
      if (!s.val()) { wasDown = true; if (N.online) setTimeout(() => { if (wasDown) N.dropped = true; }, 8000); return; }
      if (!wasDown || !N.online) return;
      wasDown = false; me.onDisconnect().remove(); me.set(N.full()).catch(e => console.error(e));
      if (N.dropped) { N.dropped = false; N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); }   // voltou depois de ter caído
    });
    const players = N.db.ref(N.base + 'players');
    const upsert = s => {
      if (s.key === N.uid) return; const v = s.val(); if (!v || typeof v.x !== 'number') return;
      let o = N.others.get(s.key);
      if (!o) { o = { x: v.x, z: v.z, a: v.a || 0, walk: 0, speed: 0, car: false, el: document.createElement('div') }; o.el.className = 'lbl player'; lblLayer.appendChild(o.el); N.others.set(s.key, o); if (N.online) sys((v.n || '?') + (N.base ? ' entrou na sala' : ' entrou no bairro')); }
      if (o.tt !== undefined && v.tt && v.tt !== o.tt) H.onTaunt(s.key, o);
      o.ap = typeof v.ap === 'number' ? v.ap : 0;
      if (o.sh !== undefined && v.sh && v.sh !== o.sh) H.onShot(s.key, o, v.sh);
      o.sh = v.sh || '';
      o.pr = v.pr || ''; o.pa = typeof v.pa === 'number' ? v.pa : 0; o.pc = typeof v.pc === 'string' && v.pc ? v.pc.split(',').map(Number) : null; o.ps = v.ps || 1; o.hp = typeof v.hp === 'number' ? v.hp : undefined; o.tt = v.tt || 0; o.s = typeof v.s === 'string' ? v.s : '';
      if (o.et !== undefined && v.et && v.et !== o.et && typeof v.em === 'string' && EMOTES[v.em]) { o.em = v.em; o.emT = performance.now(); }
      o.et = typeof v.et === 'number' ? v.et : 0;
      o.bp = v.bp === 'd' || v.bp === 'h' ? v.bp : ''; o.bl = Array.isArray(v.bl) && v.bl.length === 4 && v.bl.every(n => typeof n === 'number' && isFinite(n)) ? v.bl : null; if (!o.bl) o.blP = null;
      o.sit = typeof v.si === 'number' && v.si ? { y: v.si } : null; o.ob = !!v.ob; o.tx = v.x; o.tz = v.z; o.ta = v.a || 0;
      if (typeof v.ts === 'number') { const Bf = o.buf || (o.buf = []), last = Bf[Bf.length - 1];   // posições com hora: o desenho interpola entre elas
        if (!last || v.ts > last.ts) { const rt = Date.now() + N.offset - N.IDELAY, b4 = Bf.length ? N.interp(Bf, rt, o.a) : null;
          Bf.push({ ts: v.ts, x: v.x, z: v.z, a: v.a || 0, vx: typeof v.vx === 'number' ? v.vx : 0, vz: typeof v.vz === 'number' ? v.vz : 0 }); while (Bf.length > 30) Bf.shift();
          if (b4) { const af = N.interp(Bf, rt, o.a), ex = b4[0] - af[0], ez = b4[1] - af[1]; if (Math.hypot(ex, ez) < 3) { o.ofx = (o.ofx || 0) + ex; o.ofz = (o.ofz || 0) + ez; } } } }   // a previsão errou: desfaz a diferença deslizando
      else o.buf = null; o.jt = typeof v.jt === 'number' ? v.jt : 0; o.car = !!v.car; o.n = String(v.n || '?').slice(0, 16); o.k = typeof v.k === 'string' ? charOk(v.k) : undefined; o.look = LOOKS[(v.c | 0) % LOOKS.length] || LOOKS[0]; o.t = v.t || 0;
      o.el.textContent = o.n; o.el.style.borderColor = LOOK_CSS[(v.c | 0) % LOOK_CSS.length];
    };
    players.on('child_added', upsert); players.on('child_changed', upsert);
    players.on('child_removed', s => { const o = N.others.get(s.key), v = s.val() || {};
      // quem saiu sem avisar (fechou o app, a conexão caiu): um dos que ficaram manda o aviso — o de menor id, para não repetir
      if (o && !v.bye && N.online) { const ids = [N.uid, ...[...N.others.keys()].filter(k => k !== s.key)].sort(); if (ids[0] === N.uid) N.tg({ t: 'leave', n: o.n, r: N.base ? N.base.split('/')[1] : '', why: 'sumiu', sid: o.s || '' }); }
      if (o) { sys(o.n + ' saiu'); o.el.remove(); if (o.bub) o.bub.remove(); N.others.delete(s.key); } });
    const since = Date.now() + N.offset - 2000;
    // mensagens anteriores à sua entrada vão só para o histórico
    try {
      const old = await N.db.ref(N.base + 'chat').orderByChild('t').endAt(since - 1).limitToLast(40).once('value');
      const prev = []; old.forEach(c => { const v = c.val(); if (v && typeof v.m === 'string') prev.push({ who: v.u === N.uid ? N.name : v.n || '?', m: v.m, mine: v.u === N.uid, t: (v.t || 0) - N.offset }); });
      prev.sort((a, b) => a.t - b.t); HIST.unshift(...prev);
    } catch (e) { console.error(e); }
    N.chatQ = N.db.ref(N.base + 'chat').orderByChild('t').startAt(since); N.players = players; N.me = me;
    N.chatQ.on('child_added', s => {
      const v = s.val(); if (!v || typeof v.m !== 'string') return;
      const who = v.u === N.uid ? N.name : (N.others.get(v.u) || {}).n || v.n || '?';
      addLog(who, v.m, v.u === N.uid, typeof v.t === 'number' ? v.t - N.offset : 0);
      const target = v.u === N.uid ? N.meBub : N.others.get(v.u);
      say(v.u === N.uid ? null : target, v.m, v.u);
    });
    N.online = true; N.crJoinMs = Date.now(); N.crSince = null; setTimeout(() => crPoll(), 300);   // marca a entrada e já confere as mensagens
    try { N.worldStart(); } catch (e) { console.error(e); } onl.style.display = 'flex'; $('btnLeave').textContent = 'SAIR'; $('btnLeave').classList.remove('join'); $('btnChat').style.display = '';
    if (!N.base) sys('Você está online. Aperte Enter (ou CHAT) para falar.');
  }
  // sair do online: volta ao modo sozinho no mesmo lugar
  N.leave = async () => {
    if (!N.online) return;
    N.tg({ t: 'leave', n: N.name, r: N.base ? N.base.split('/')[1] : '' });
    N.online = false; N.crJoinMs = 0; N.crSince = null; N.worldStop();
    try { N.players.off(); N.chatQ.off(); N.connRef.off(); N.me.onDisconnect().cancel(); await N.me.update({ bye: 1 }).catch(() => {}); await N.me.remove(); } catch (e) { console.error(e); }
    for (const o of N.others.values()) { o.el.remove(); if (o.bub) o.bub.remove(); }
    N.others.clear();
    offPill(); $('btnChat').style.display = 'none'; chatBox.style.display = 'none';
    const wasRoom = !!H.code; H.exit();
    sys(wasRoom ? 'Você saiu da sala.' : 'Você saiu do online. Agora está jogando sozinho.');
    $('btnOnline').disabled = false; msgEl.textContent = '';
    if (wasRoom) { lobby.style.display = ''; showPick(true); }
  };
  $('btnLeave').onclick = () => {
    if (!N.online) { lobby.style.display = ''; msgEl.textContent = ''; $('btnOnline').disabled = false; showPick(false); return; }
    if ($('btnLeave').dataset.sure) { delete $('btnLeave').dataset.sure; $('btnLeave').textContent = 'SAIR'; N.leave(); return; }
    $('btnLeave').dataset.sure = '1'; $('btnLeave').textContent = 'CONFIRMAR?';
    setTimeout(() => { if ($('btnLeave').dataset.sure) { delete $('btnLeave').dataset.sure; $('btnLeave').textContent = 'SAIR'; } }, 3000);
  };
  // chat
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // histórico de mensagens (toque nas mensagens, ou no ☰ da caixa de chat, para abrir)
  const HIST = [], histEl = $('chatHist'), histList = $('chatHistList');
  const hhmm = t => { const d = new Date(t || Date.now()); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const histRow = h => '<div' + (h.sys ? ' class="sys"' : '') + '><i>' + hhmm(h.t) + '</i> ' + (h.sys ? esc(h.m) : '<b' + (h.cr ? ' class="cr"' : h.mine ? ' class="me"' : '') + '>' + esc(h.who) + ':</b> ' + esc(h.m)) + '</div>';
  const renderHist = () => { histList.innerHTML = HIST.length ? HIST.map(histRow).join('') : '<div class="sys">Nenhuma mensagem ainda.</div>'; histList.scrollTop = histList.scrollHeight; };
  const pushHist = h => { HIST.push(h); if (HIST.length > 300) HIST.shift(); if (histEl.style.display === 'flex') { const atEnd = histList.scrollHeight - histList.scrollTop - histList.clientHeight < 40; histList.insertAdjacentHTML('beforeend', histRow(h)); if (atEnd) histList.scrollTop = histList.scrollHeight; } };
  N.openHist = () => { renderHist(); histEl.style.display = 'flex'; chatLog.style.visibility = 'hidden'; histList.scrollTop = histList.scrollHeight; };
  N.closeHist = () => { histEl.style.display = 'none'; chatLog.style.visibility = ''; };
  $('chatHistClose').onclick = N.closeHist; $('chatHistBtn').onclick = e => { e.preventDefault(); N.openHist(); };
  chatLog.addEventListener('click', e => { if (e.target.closest('#chatLog div:not(.old)')) N.openHist(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && histEl.style.display === 'flex') N.closeHist(); });
  function addLog(who, m, mine, t) { pushHist({ who, m, mine, t: t || Date.now() }); const d = document.createElement('div'); d.innerHTML = '<b' + (mine ? ' class="me"' : '') + '>' + esc(who) + ':</b> ' + esc(m); chatLog.appendChild(d); while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 12000); }
  function sys(m) { pushHist({ sys: true, m, t: Date.now() }); const d = document.createElement('div'); d.className = 'sys'; d.textContent = m; chatLog.appendChild(d); while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 8000); }
  // ---- Telegram: avisos para o criador (quem entrou + chat) e mensagens do CRIADOR no céu ----
  const TG = 'https://morada-da-colina.pages.dev/mdc-tg/';
  N.tg = o => { try { fetch(TG + 'notify', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ sid: N.sid || '' }, o)), keepalive: true }).catch(() => {}); } catch (e) {} };
  const beacon = o => { const b = JSON.stringify(Object.assign({ sid: N.sid || '' }, o)); try { if (navigator.sendBeacon && navigator.sendBeacon(TG + 'notify', new Blob([b], { type: 'text/plain' }))) return; } catch (e) {} N.tg(o); };
  // fechou a aba / o app estando online: avisa que saiu (só uma vez)
  addEventListener('pagehide', () => { if (!N.online || N.leftSent) return; N.leftSent = true; try { N.me && N.me.update({ bye: 1 }); } catch (e) {} beacon({ t: 'leave', n: N.name, r: N.base ? N.base.split('/')[1] : '', why: 'fechou' }); });
  addEventListener('pageshow', e => { if (e.persisted && N.online && N.leftSent) { N.leftSent = false; try { N.me && N.me.update({ bye: null }); } catch (e) {} N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); } });
  // celular: ir para a tela inicial, trocar de app, bloquear a tela ou fechar pelo multitarefa quase nunca dispara o pagehide
  // (o app é congelado e depois morto sem aviso). O visibilitychange 'hidden' sempre dispara: manda 'away' e o servidor
  // espera ~25 s; se a pessoa não voltar nesse tempo, ele mesmo avisa que ela saiu — funciona mesmo sem mais ninguém online.
  addEventListener('visibilitychange', () => {
    if (!N.online) return;
    if (document.visibilityState === 'hidden') { if (!N.awaySent && !N.leftSent) { N.awaySent = true; beacon({ t: 'away', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); } }
    else if (N.awaySent) { N.awaySent = false; N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); }
  });
  N.badName = n => /^\s*(criador|visitante|morador(\s*\d*)?|anonimo)\s*$/i.test(String(n).normalize('NFD').replace(/[̀-ͯ]/g, ''));   // Morador N é dos visitantes
  function creatorChat(m) {
    pushHist({ who: 'CRIADOR', m, cr: true, t: Date.now() });
    const d = document.createElement('div'); d.className = 'cr'; d.innerHTML = '<b class="cr">CRIADOR:</b> ' + esc(m); chatLog.appendChild(d);
    while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 20000);
  }
  function creatorMsg(m) {
    // primeiro só o aviso; a mensagem fica no céu (direção para onde a câmera olhava), escondida entre duas nuvens 3D
    if (SKYMSG && !SKYMSG.chat) creatorChat(SKYMSG.m);
    $('skyNote').classList.add('on');
    SKYMSG = { m, fx: -Math.sin(cam.yaw), fz: -Math.cos(cam.yaw), seen: 0, born: performance.now(), chat: false, life: 24000 + m.length * 120 };
  }
  window.__skyProj = VP => {
    const S = SKYMSG; if (!S) return;
    const now = performance.now(), note = $('skyNote');
    if (!S.seen && now - S.born > 60000) { note.classList.remove('on'); if (!S.chat) { S.chat = true; creatorChat(S.m); } SKYMSG = null; return; }   // ninguém olhou: vai para o chat
    const q = xform(VP, skyMsgAnchor(S));
    if (!S.seen && q[3] > 0 && Math.abs(q[0]) < 0.7 && Math.abs(q[1]) < 0.7) { S.seen = now; note.classList.remove('on'); }
    if (S.seen && !S.chat && now - S.seen > 4500) { S.chat = true; creatorChat(S.m); }
  };
  N.creatorMsg = creatorMsg;
  // mensagens do criador: só as mandadas DEPOIS que a pessoa entrou no online (a cada entrada conta de novo).
  // O momento da entrada é convertido para o relógio do servidor (j.now), então não depende do relógio do celular.
  const crSeen = new Set();
  async function crPoll() {
    try {
      const t0 = Date.now(), r = await fetch(TG + 'criador', { cache: 'no-store' }); if (!r.ok) return; const j = await r.json();
      const rtt = (Date.now() - t0) / 2000;
      if (N.online && N.crJoinMs && N.crSince == null) N.crSince = j.now - rtt - (Date.now() - N.crJoinMs) / 1000 - 1;   // hora do servidor em que entrou
      for (const x of j.msgs || []) {
        if (crSeen.has(x.id)) continue;
        if (!N.online || N.crSince == null || x.d < N.crSince) { crSeen.add(x.id); continue; }   // mandada antes de entrar: ignora de vez
        crSeen.add(x.id); creatorMsg(Array.from(String(x.m)).slice(0, 200).join(''));
      }
    } catch (e) {}
  }
  N.crStart = () => { if (N.crOn) return; N.crOn = true; crPoll(); setInterval(() => { if (!document.hidden && N.online) crPoll(); }, 10000); };
  const myBubble = document.createElement('div'); myBubble.className = 'bubble'; lblLayer.appendChild(myBubble);
  function say(o, m, uid) {
    if (uid === N.uid) { myBubble.textContent = m; myBubble.style.display = 'block'; clearTimeout(N.myT); N.myT = setTimeout(() => myBubble.style.display = 'none', 6000); return; }
    if (!o) return; if (!o.bub) { o.bub = document.createElement('div'); o.bub.className = 'bubble'; lblLayer.appendChild(o.bub); }
    o.bub.textContent = m; o.bubUntil = performance.now() + 6000; o.bubTaunt = false;
  }
  N.openChat = () => { if (!N.online) return; if (document.pointerLockElement) document.exitPointerLock(); chatBox.style.display = 'flex'; chatIn.value = ''; chatIn.focus(); for (const k in keys) keys[k] = false; };
  const send = () => {
    const m = chatIn.value.trim().slice(0, 120); chatBox.style.display = 'none'; chatIn.blur();
    if (m && N.db) { N.db.ref(N.base + 'chat').push({ u: N.uid, n: N.name, m, t: firebase.database.ServerValue.TIMESTAMP }); N.tg({ t: 'chat', n: N.name, m, r: N.base ? N.base.split('/')[1] : '' }); }
  };
  chatIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } if (e.key === 'Escape') { chatBox.style.display = 'none'; chatIn.blur(); } });
  $('chatSend').onclick = send;
  $('btnChat').onclick = () => N.openChat();
  // sync my position ~8x per second
  let lastSend = 0, lastSent = null;
  N.IDELAY = 150;   // ms de atraso de desenho dos outros jogadores (dá tempo da próxima posição chegar)
  N.interp = (Bf, rt, a0) => {   // posição de um jogador na hora rt: curva entre as posições recebidas (usando as velocidades); depois da última, prevê por até 0,2 s
    let i = Bf.length - 1; while (i > 0 && Bf[i].ts > rt) i--;
    const s0 = Bf[i], s1 = Bf[i + 1], wa = (x, y, f) => { let d = y - x; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return x + d * f; };
    if (rt <= s0.ts) return [s0.x, s0.z, s0.a, 0];
    if (s1 && Math.hypot(s1.x - s0.x, s1.z - s0.z) < 8) {
      const T = (s1.ts - s0.ts) / 1000, f = (rt - s0.ts) / (s1.ts - s0.ts), f2 = f * f, f3 = f2 * f, h00 = 2 * f3 - 3 * f2 + 1, h10 = f3 - 2 * f2 + f, h01 = -2 * f3 + 3 * f2, h11 = f3 - f2;
      return [h00 * s0.x + h10 * T * s0.vx + h01 * s1.x + h11 * T * s1.vx, h00 * s0.z + h10 * T * s0.vz + h01 * s1.z + h11 * T * s1.vz, wa(s0.a, s1.a, f), 1]; }
    const s = s1 || s0, e = Math.min(0.2, Math.max(0, (rt - s.ts) / 1000)); return [s.x + s.vx * e, s.z + s.vz * e, s.a, 0];
  };
  N.frame = (B, dt) => {
    const now = performance.now();
    { const fdt = Math.max(dt, 1e-3), dx = player.x - (N.lpx ?? player.x), dz = player.z - (N.lpz ?? player.z), ivx = dx / fdt, ivz = dz / fdt, kk = Math.min(1, dt * 20), tele = Math.hypot(ivx, ivz) > 40, still = Math.hypot(dx, dz) < 1e-4;
      if (still || tele) { N.pvx = 0; N.pvz = 0; } else { N.pvx = (N.pvx || 0) + (ivx - (N.pvx || 0)) * kk; N.pvz = (N.pvz || 0) + (ivz - (N.pvz || 0)) * kk; }   // parou: zera na hora (sem "escorregar" para os outros)
      N.lpx = player.x; N.lpz = player.z; }
    const mvx = Math.hypot(N.pvx, N.pvz) < 0.15 || player.sit ? 0 : +N.pvx.toFixed(2), mvz = mvx === 0 ? 0 : +N.pvz.toFixed(2);
    if (N.online && (now - lastSend > 100 || (lastSent && (lastSent.vx || lastSent.vz) && !mvx && !mvz))) {
      const st = Object.assign({ vx: mvx, vz: mvz, ts: Math.round(Date.now() + N.offset), x: +player.x.toFixed(2), z: +player.z.toFixed(2), a: +player.a.toFixed(3), car: player.car ? 1 : 0, jt: player.jt || 0, em: player.em || '', et: player.emN || 0, bp: player.bp || '', bl: typeof bolaNet === 'function' ? bolaNet() : 0, si: player.sit ? +player.sit.y.toFixed(3) : 0, ob: player.onBus ? 1 : 0 }, H.fields());
      const hk = JSON.stringify(H.fields());
      const moved = N.force || !lastSent || (st.vx !== lastSent.vx && (!st.vx || !lastSent.vx)) || Math.abs(st.x - lastSent.x) > 0.02 || Math.abs(st.z - lastSent.z) > 0.02 || Math.abs(st.a - lastSent.a) > 0.02 || st.car !== lastSent.car || st.jt !== lastSent.jt || st.et !== lastSent.et || st.bp !== lastSent.bp || st.si !== lastSent.si || st.ob !== lastSent.ob || String(st.bl) !== String(lastSent.bl) || hk !== lastSent.hk;
      if (moved || now - lastSend > 5000) { N.force = false; const path = N.base + 'players/' + N.uid; st.t = firebase.database.ServerValue.TIMESTAMP; N.db.ref(path).update(st).catch(() => N.online && N.db.ref(path).set(N.full())); lastSent = Object.assign({ hk }, st); lastSend = now; }
    }
    const serverNow = Date.now() + N.offset;
    H.tick(dt);
    for (const [uid, o] of N.others) {
      o.stale = o.t && serverNow - o.t > 60000;
      if (o.stale) continue;
      const k = Math.min(1, dt * 10), px = o.x, pz = o.z, Bf = o.buf;
      if (Bf && Bf.length) {   // interpolação com um pequeno atraso (curva usando as velocidades); se faltar posição nova, prevê um pouco
        const rt = serverNow - N.IDELAY, q = N.interp(Bf, rt, o.a), dk = Math.exp(-dt * 9);
        if (o.ofx) { o.ofx *= dk; o.ofz *= dk; if (Math.hypot(o.ofx, o.ofz) < 0.003) o.ofx = o.ofz = 0; }
        o.x = q[0] + (o.ofx || 0); o.z = q[1] + (o.ofz || 0); o.a = q[3] ? q[2] : (() => { let d = q[2] - o.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return o.a + d * k; })();
        while (Bf.length > 2 && Bf[1].ts < rt - 1000) Bf.shift();
      } else {   // jogador com versão antiga: persegue a última posição
        o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
        let da = o.ta - o.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; o.a += da * k; }
      const v = Math.hypot(o.x - px, o.z - pz) / Math.max(dt, 1e-3);
      o.speed += (v - o.speed) * Math.min(1, dt * 6); o.walk += dt * o.speed * 2.3 / (1 + 0.09 * Math.max(0, o.speed - 4.2));
      if (o.car) { o.ped = (o.ped || 0) + dt * o.speed / 0.25 / 2.2; o.wr = (o.wr || 0) + dt * o.speed / 0.29; }   // de bicicleta: pedais e rodas giram
      { const tj = (serverNow - (o.jt || 0)) / 1000, was = o.jy || 0; o.jy = jumpArc(tj); if (was > 0 && o.jy === 0 && tj < 1.2) o.land = 0.2; if (o.land > 0) o.land -= dt; }
      const vis = H.vis(uid, o);
      o.gun = H.code && H.role(uid) === 'seeker' && H.phase() === 'seek' ? o.ap : undefined;
      if (vis === 'prop') buildProp(B, o.pr, o.x, o.z, o.pa, { col: o.pc, s: o.ps });
      else if (vis === 'person') { if (o.ob) busMesh(B, o.x, o.z, o.a, ''); else buildPlayer(B, o, o.look); }
    }
    H.draw(B);
    if (N.online) onlTxt.textContent = '● ' + (1 + [...N.others.values()].filter(o => !o.stale).length) + (N.base ? ' na sala' : ' online');
  };
  N.labels = VP => {
    const now = performance.now();
    const place = (el, x, y, z, up) => { const q = xform(VP, [x, y, z]); if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { el.style.display = 'block'; el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,${up})`; } else el.style.display = 'none'; };
    for (const [uid, o] of N.others) {
      const lb = H.label(uid, o), vis = H.vis(uid, o);
      const y = surfAt(o.x, o.z) + (vis === 'prop' ? (PROPDEF[o.pr] || { h: 1.5 }).h + 0.45 : o.car ? 2.3 : 2.25), far = Math.hypot(o.x - player.x, o.z - player.z) > 220;
      if (o.stale || far || vis === 'none') { o.el.style.display = 'none'; if (o.bub) o.bub.style.display = 'none'; continue; }
      if (lb === null) o.el.style.display = 'none';
      else { if (o.el.textContent !== lb) o.el.textContent = lb; o.el.classList.toggle('seeker', !!H.code && uid === (H.meta || {}).seeker && H.phase() !== 'lobby'); place(o.el, o.x, y, o.z, '-100%'); }
      if (o.bub) { if (now < o.bubUntil && (lb !== null || o.bubTaunt)) place(o.bub, o.x, y + (lb === null ? 0.2 : 0.9), o.z, '-115%'); else o.bub.style.display = 'none'; }
    }
    if (myBubble.style.display === 'block') { const q = xform(VP, [player.x, surfAt(player.x, player.z) + 3.1, player.z]); myBubble.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-115%)`; }
  };
  // ======================= ESCONDE-ESCONDE (prop hunt) =======================
  const H = { code: null, meta: null, caught: {}, myProp: null, locked: false, hp: 100, tt: 0, round: -1, lastShot: 0, lastTauntAt: 0, tracer: null, ending: -1, refs: [], hostT: 0, uiT: 0 };
  N.hunt = H;
  const TS = () => firebase.database.ServerValue.TIMESTAMP;
  const sNow = () => Date.now() + N.offset;
  const nameOf = uid => uid === N.uid ? N.name : ((N.others.get(uid) || {}).n || '?');
  const toastEl = $('toast');
  let toastT = null;
  function toast(m, ms) { toastEl.textContent = m; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => toastEl.style.display = 'none', ms || 2600); }
  H.present = () => [N.uid, ...[...N.others].filter(([, o]) => !o.stale).map(([u]) => u)];
  H.phase = () => {
    const m = H.meta; if (!H.code || !m) return 'lobby';
    if (m.phase === 'play') return sNow() - (m.t0 || 0) < (m.hide || 45) * 1000 ? 'hide' : 'seek';
    return m.phase === 'end' ? 'end' : 'lobby';
  };
  H.role = uid => {
    const m = H.meta, ph = H.phase(); if (ph === 'lobby' || !m) return 'lobby';
    if (!m.parts || !m.parts[uid]) return 'spec';
    if (uid === m.seeker) return 'seeker';
    return H.caught[uid] ? 'out' : 'hider';
  };
  H.fields = () => H.code ? { pr: H.myProp ? H.myProp.k : '', pa: H.myProp ? +(player.a + H.myProp.off).toFixed(3) : 0, pc: H.myProp && H.myProp.col ? H.myProp.col.join(',') : '', ps: H.myProp && H.myProp.s || 1, hp: H.hp, tt: H.tt, ap: +(player.gun || 0).toFixed(2), sh: H.shot || '' } : {};
  H.vis = (uid, o) => {
    if (!H.code) return 'person';
    const ph = H.phase(); if (ph === 'lobby' || ph === 'end') return 'person';
    const r = H.role(uid);
    if (r === 'spec' || r === 'out') return 'none';
    if (r === 'hider' && o.pr && PROPDEF[o.pr]) return 'prop';
    return 'person';
  };
  H.label = (uid, o) => {
    if (!H.code) return o.n;
    const ph = H.phase(); if (ph === 'lobby' || ph === 'end') return (uid === (H.meta || {}).host ? '👑 ' : '') + o.n;
    const r = H.role(uid), me = H.role(N.uid);
    if (r === 'spec' || r === 'out') return null;
    if (r === 'seeker') return '🎯 ' + o.n;
    return me === 'seeker' ? null : o.n;   // pegador não vê o nome de quem está escondido
  };
  // ---- desenha meu disfarce, tiro e área ----
  N.drawMe = B => {
    if (H.code && H.myProp && H.role(N.uid) === 'hider' && (H.phase() === 'hide' || H.phase() === 'seek')) { buildProp(B, H.myProp.k, player.x, player.z, player.a + H.myProp.off, H.myProp); return true; }
    return false;
  };
  H.tracers = [];
  function fpGun() { // referencial da arma na tela em primeira pessoa
    const e = H.eye, d = [H.tgt[0] - e[0], H.tgt[1] - e[1], H.tgt[2] - e[2]], L = Math.hypot(...d); d[0] /= L; d[1] /= L; d[2] /= L;
    let r = [-d[2], 0, d[0]]; const rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
    const u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    const o = [e[0] + d[0] * 0.55 + r[0] * 0.2 - u[0] * 0.2, e[1] + d[1] * 0.55 + r[1] * 0.2 - u[1] * 0.2, e[2] + d[2] * 0.55 + r[2] * 0.2 - u[2] * 0.2];
    return { o, ax: d, ay: u, az: r };
  }
  const muzzle = (p, a, ap) => {
    if (p === player && cam.fp && H.eye) return P(fpGun(), 0.4, 0, 0); const c = Math.cos(a), s_ = Math.sin(a), y = surfAt(p.x, p.z) + 0.02 + 1.42 * PSC, sx = p.x - s_ * 0.39 * PSC, sz = p.z + c * 0.39 * PSCC, f = Math.cos(ap) * 1.0; return [sx + c * f, y + Math.sin(ap) * 1.0, sz + s_ * f]; };
  H.draw = B => {
    const now = performance.now();
    if (cam.fp && player.gun !== undefined && H.eye) { // arma em primeira pessoa
      const T = fpGun(), G = hex('#26282c'), G2 = hex('#3a3d42');
      box(B, T, -0.05, 0.38, -0.035, 0.035, -0.03, 0.03, G2, G);       // ferrolho/cano
      box(B, T, -0.04, 0.05, -0.17, -0.03, -0.028, 0.028, G, G2);      // cabo
      box(B, T, -0.06, 0.06, -0.2, -0.13, -0.045, 0.045, SKIN, SKIN);  // mão
      box(B, T, 0.34, 0.37, 0.035, 0.05, -0.006, 0.006, hex('#e8e4d6'), hex('#e8e4d6'));
    }
    H.tracers = H.tracers.filter(t => now < t.until);
    for (const t of H.tracers) {
      const k = Math.min(1, (t.until - now) / 260);
      beam(B, t.a, t.b, t.small ? 0.012 + 0.012 * k : 0.035 + 0.04 * k, hex('#ffe066'), F_UNLIT);
      const fs = t.small ? 0.035 : 0.12;
      if (k > 0.55) box(B, frame(t.a[0], t.a[1] - fs, t.a[2], 0), -fs, fs, 0, fs * 2, -fs, fs, hex('#fff6c8'), hex('#ffb347'), F_UNLIT);   // clarão no cano
      box(B, frame(t.b[0], t.b[1] - 0.12, t.b[2], now * 0.02), -0.12, 0.12, 0, 0.24, -0.12, 0.12, t.hit ? hex('#ff5a3c') : hex('#d8d2c0'), t.hit ? hex('#ffb347') : hex('#a8a294'), F_UNLIT);   // impacto
    }
  };
  H.onShot = (uid, o, sh) => {
    const q = sh.split(',').map(Number); if (q.length < 5 || q.some(isNaN)) return;
    H.tracers.push({ a: muzzle(o, o.a, o.ap || 0), b: [q[1], q[2], q[3]], hit: !!q[4], until: performance.now() + (window.__trLife || 260) });
    const d = Math.hypot(o.x - player.x, o.z - player.z); const v = Math.max(0, 1 - d / 120);
    tone(220, 60, 0.14, 0.25 * v, 'square'); tone(1600, 400, 0.05, 0.12 * v, 'sawtooth');
  };
  N.setCam = (eye, tgt) => { H.eye = eye; H.tgt = tgt; };
  N.eyeH = () => (H.code && H.myProp && H.role(N.uid) === 'hider' && (H.phase() === 'hide' || H.phase() === 'seek')) ? Math.max(0.45, Math.min(1.7, PROPDEF[H.myProp.k].h * 0.85)) : 0;
  // ---- som (WebAudio) ----
  let AC = null;
  const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  addEventListener('pointerdown', audio, { passive: true }); addEventListener('keydown', audio);
  function tone(f0, f1, dur, vol, type, delay) {
    vol *= volGain(); const ac = audio(); if (!ac || vol <= 0.002) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sndTaunt = v => { tone(880, 1320, 0.16, v, 'triangle'); tone(1320, 990, 0.16, v, 'triangle', 0.18); tone(990, 1760, 0.22, v, 'triangle', 0.36); };
  const sndShot = () => { tone(220, 60, 0.14, 0.25, 'square'); tone(1600, 400, 0.05, 0.12, 'sawtooth'); };
  const sndHit = () => { tone(660, 660, 0.1, 0.25, 'square'); tone(990, 990, 0.18, 0.25, 'square', 0.1); };
  // ---- interface ----
  const roomEl = $('room'), hud = $('huntHud'), blind = $('blind'), cross = $('cross'), resEl = $('result');
  const bAct = $('btnAct'), bLock = $('btnLock'), bTaunt = $('btnTaunt'), bCar = $('btnCar');
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function roomUI() {
    if (!H.code) { roomEl.style.display = 'none'; return; }
    const m = H.meta || {}, ph = H.phase(), pres = H.present(), host = m.host === N.uid, sc = m.score || {};
    roomEl.style.display = ph === 'lobby' ? 'block' : 'none';
    $('roomCode').textContent = H.code;
    const rows = pres.map(u => { const o = u === N.uid ? { n: N.name } : N.others.get(u) || {}; return { u, n: o.n || '?', css: u === N.uid ? LOOK_CSS[N.look] : (o.el ? o.el.style.borderColor : '#888'), pts: sc[u] || 0 }; }).sort((a, b) => b.pts - a.pts);
    const html = rows.map(r => `<div><span class="dot" style="background:${r.css}"></span>${r.u === m.host ? '👑 ' : ''}${esc(r.n)}${r.u === N.uid ? ' (você)' : ''}<span class="pts">${r.pts} pts</span></div>`).join('');
    if ($('roomList').innerHTML !== html) $('roomList').innerHTML = html;
    $('cfgHide').disabled = $('cfgSeek').disabled = !host;
    if (!host && m.hide) { $('cfgHide').value = String(m.hide); $('cfgSeek').value = String(m.seek); }
    $('roomStart').style.display = host ? '' : 'none';
    $('roomStart').disabled = pres.length < 2;
    $('roomMsg').textContent = host ? (pres.length < 2 ? 'Mande o código para os amigos. Precisa de 2 jogadores ou mais.' : 'Tudo pronto! O pegador será sorteado.') : 'Aguardando ' + nameOf(m.host) + ' começar a partida…';
  }
  function hudUI() {
    const ph = H.phase(), on = !!H.code && (ph === 'hide' || ph === 'seek'), m = H.meta || {}, me = H.role(N.uid);
    hud.style.display = on ? 'block' : 'none';
    document.body.classList.toggle('hunting', on); document.body.classList.toggle('inroom', !!H.code && ph === 'lobby');
    blind.style.display = on && me === 'seeker' && ph === 'hide' ? 'flex' : 'none';
    cross.style.display = on && me === 'seeker' && ph === 'seek' ? 'block' : 'none';
    document.body.classList.toggle('aim', on && me === 'seeker' && ph === 'seek');
    bCar.style.display = H.code ? 'none' : '';
    const el = (sNow() - (m.t0 || 0)) / 1000;
    if (on) {
      const alive = Object.keys(m.parts || {}).filter(u => u !== m.seeker && !H.caught[u] && H.present().includes(u)).length;
      const left = ph === 'hide' ? m.hide - el : m.hide + m.seek - el;
      $('hhTime').textContent = fmt(left);
      if (me === 'seeker') { $('hhPhase').textContent = ph === 'hide' ? 'ESPERE…' : 'PROCURE!'; $('hhInfo').textContent = `Escondidos: ${alive} · Vida ${H.hp}`; $('blindT').textContent = Math.max(0, Math.ceil(m.hide - el)); }
      else if (me === 'hider') { $('hhPhase').textContent = ph === 'hide' ? 'ESCONDA-SE!' : 'NÃO SE MEXA…'; $('hhInfo').textContent = (H.myProp ? 'Você é: ' + PROPDEF[H.myProp.k].nome : 'Chegue perto de um objeto e toque em VIRAR') + ` · 🎯 ${nameOf(m.seeker)}`; }
      else { $('hhPhase').textContent = me === 'out' ? 'VOCÊ FOI ACHADO' : 'ASSISTINDO'; $('hhInfo').textContent = `Escondidos: ${alive} · 🎯 ${nameOf(m.seeker)}`; }
      $('hhKeys').textContent = me === 'seeker' ? (ph === 'seek' ? 'Espaço: atirar · arraste o mouse para mirar' : '') : me === 'hider' ? 'Espaço: virar objeto · T: travar' + (ph === 'seek' ? ' · G: provocar' : '') : '';
      $('hpBar').style.display = me === 'seeker' ? 'block' : 'none'; $('hpBar').firstChild.style.width = H.hp + '%';
    }
    const hider = on && me === 'hider', seeker = on && me === 'seeker' && ph === 'seek';
    bAct.style.display = hider || seeker ? '' : 'none';
    bAct.classList.toggle('shoot', seeker); bAct.innerHTML = seeker ? '🎯<span>ATIRAR</span>' : '🎭<span>VIRAR</span>';
    bLock.style.display = hider && H.myProp ? '' : 'none'; bLock.classList.toggle('on', H.locked); bLock.innerHTML = H.locked ? '🔒<span>TRAVADO</span>' : '🔓<span>TRAVAR</span>';
    bTaunt.style.display = hider && ph === 'seek' ? '' : 'none';
  }
  // ---- ações ----
  H.virar = () => {
    let best = null, bd = 5;
    for (const p of PROPS) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
    if (!best) { toast('Chegue perto de um objeto: lixeira, poste, carro, arbusto, banquinho…', 3000); return; }
    H.myProp = { k: best.k, off: best.a - player.a, col: best.col, s: best.s }; H.locked = false; N.force = true;
    toast('Você virou: ' + PROPDEF[best.k].nome + '!');
  };
  H.lock = () => { if (!H.myProp) return toast('Vire um objeto primeiro'); H.locked = !H.locked; toast(H.locked ? '🔒 Travado. Não dá para andar.' : '🔓 Destravado', 1500); };
  H.taunt = auto => {
    if (performance.now() - H.lastTauntAt < 4000 && !auto) return;
    H.tt++; H.lastTauntAt = performance.now(); H.lastTauntS = sNow(); N.force = true; sndTaunt(0.18);
    toast(auto ? '📣 Provocação automática! O pegador ouviu.' : '📣 Provocou!', 1800);
  };
  H.onTaunt = (uid, o) => {
    const d = Math.hypot(o.x - player.x, o.z - player.z);
    sndTaunt(Math.max(0, 1 - d / 80) * 0.3);   // só o som: nada aparece em cima de quem provocou, o pegador tem que achar pelo ouvido
  };
  H.shoot = () => {
    const now = performance.now(); if (now - H.lastShot < 700 || !H.eye) return; H.lastShot = now;
    const m = H.meta, ox = H.tgt[0], oy = H.tgt[1], oz = H.tgt[2];
    let dx = H.tgt[0] - H.eye[0], dy = H.tgt[1] - H.eye[1], dz = H.tgt[2] - H.eye[2]; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
    const hl = Math.hypot(dx, dz) || 1e-6; let hit = null, ht = 45;
    for (const [uid, o] of N.others) {
      if (o.stale || H.role(uid) !== 'hider') continue;
      const def = o.pr && PROPDEF[o.pr] ? PROPDEF[o.pr] : { r: 0.45, h: 1.85 }, base = surfAt(o.x, o.z);
      // raio contra cilindro vertical
      const rx = o.x - ox, rz = o.z - oz, tc = (rx * dx + rz * dz) / (hl * hl);
      const cx = dx * tc - rx, cz = dz * tc - rz, dist = Math.hypot(cx, cz), R = def.r + 0.2;
      if (dist > R) continue;
      const half = Math.sqrt(R * R - dist * dist) / hl;
      for (const t of [tc - half, tc, tc + half]) { if (t < 0 || t > ht) continue; const y = oy + dy * t; if (y >= base - 0.25 && y <= base + def.h + 0.25) { hit = uid; ht = t; break; } }
    }
    const end = hit ? [ox + dx * ht, oy + dy * ht, oz + dz * ht] : (() => { let t = 0.5; while (t < 40) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < groundAt(x, z) || !freeAt(x, z, 0.05)) break; t += 0.5; } return [ox + dx * t, oy + dy * t, oz + dz * t]; })();
    H.tracers.push({ a: muzzle(player, player.a, player.gun || 0), b: end, hit: !!hit, small: cam.fp, until: now + (window.__trLife || 260) });
    H.nShot = (H.nShot || 0) + 1; H.shot = [H.nShot, ...end.map(v => +v.toFixed(2)), hit ? 1 : 0].join(','); N.force = true;
    sndShot();
    if (hit) { sndHit(); N.db.ref(N.base + 'caught/' + hit).set(TS()); toast('🎯 ACERTOU! Era ' + nameOf(hit) + '!'); }
    else { H.hp = Math.max(0, H.hp - 10); N.force = true; toast(H.hp > 0 ? 'Errou! −10 de vida' : 'Sua vida acabou!', 1400); }
  };
  H.act = () => { const r = H.role(N.uid), ph = H.phase(); if (r === 'hider' && (ph === 'hide' || ph === 'seek')) H.virar(); else if (r === 'seeker' && ph === 'seek') H.shoot(); };
  bAct.onclick = () => H.act(); bLock.onclick = () => H.lock(); bTaunt.onclick = () => H.taunt(false);
  for (const b of [bAct, bLock, bTaunt]) b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  window.__hunt = {
    active: () => !!H.code,
    frozen: () => !!H.code && ((H.role(N.uid) === 'seeker' && H.phase() === 'hide') || (H.locked && !!H.myProp && H.role(N.uid) === 'hider')),
    shoulder: () => !!H.code && H.role(N.uid) === 'seeker' && H.phase() === 'seek',
    key: code => {
      if (!H.code) return false;
      if (code === 'Space') { H.act(); return true; }
      if (code === 'KeyT' && H.role(N.uid) === 'hider') { H.lock(); return true; }
      if (code === 'KeyG' && H.role(N.uid) === 'hider' && H.phase() === 'seek') { H.taunt(false); return true; }
      return false;
    },
  };
  // ---- rodadas ----
  function startRound(m) {
    H.myProp = null; H.locked = false; H.hp = 100; H.tt = 0; H.lastTauntS = sNow(); H.ending = -1; resEl.style.display = 'none';
    const me = H.role(N.uid);
    if (m.parts && m.parts[N.uid]) {   // todos começam juntos no ponto de partida
      player.car = false; player.cv = 0;
      let px = m.sx, pz = m.sz;
      if (me !== 'seeker') for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 4, x = m.sx + Math.cos(a) * r, z = m.sz + Math.sin(a) * r; if (freeAt(x, z, 0.4)) { px = x; pz = z; break; } }
      player.x = px; player.z = pz;
    }
    sys(`🎯 Rodada ${m.round}: ${nameOf(m.seeker)} é o pegador!`);
    if (me === 'hider') toast(`Esconda-se! ${nameOf(m.seeker)} é o pegador`, 3000);
    else if (me !== 'seeker') toast('Rodada em andamento: você vai assistir', 3000);
    N.force = true;
  }
  function showResult(m) {
    const sc = m.score || {}, surv = m.surv || {};
    const t = { seeker: `🎯 ${nameOf(m.seeker)} achou todo mundo!`, hiders: '🎭 Os escondidos venceram! O tempo acabou.', hiders_hp: '🎭 Os escondidos venceram! O pegador ficou sem vida.', abort: 'Rodada cancelada: o pegador saiu.' }[m.win] || 'Fim da rodada';
    $('resTitle').textContent = t;
    const ids = Object.keys(m.parts || {});
    $('resBody').innerHTML = ids.map(u => `<div>${u === m.seeker ? '🎯' : surv[u] ? '🎭' : '❌'} ${esc(nameOf(u))}<span class="pts">${sc[u] || 0} pts</span></div>`).join('');
    resEl.style.display = 'block';
    H.myProp = null; H.locked = false; N.force = true;
  }
  function onMeta(m) {
    const prev = H.meta; H.meta = m;
    if (!m) return;
    if (prev && prev.host && m.host && prev.host !== m.host) sys('👑 ' + nameOf(m.host) + ' agora é o dono da sala.');
    if (m.phase === 'play' && m.round !== H.round) { H.round = m.round; startRound(m); }
    if (m.phase === 'end' && (!prev || prev.phase !== 'end')) showResult(m);
    if (m.phase === 'lobby') { resEl.style.display = 'none'; H.myProp = null; H.locked = false; H.hp = 100; }
    if (H.round === -1) H.round = m.round;   // entrou com a partida rolando: espera a próxima
    roomUI();
  }
  function onCaught(c) {
    for (const u in c) if (!H.caught[u]) {
      sys(`🎯 ${nameOf((H.meta || {}).seeker)} achou ${nameOf(u)}!`);
      if (u === N.uid) { H.myProp = null; H.locked = false; N.force = true; toast('Você foi achado! Agora está assistindo.', 3000); }
    }
    H.caught = c;
  }
  H.tick = dt => {
    player.gun = undefined;
    if (!H.code) return;
    if (window.__hunt.shoulder() && H.eye) { const dx = H.tgt[0] - H.eye[0], dy = H.tgt[1] - H.eye[1], dz = H.tgt[2] - H.eye[2]; player.gun = Math.max(-1.2, Math.min(1.0, Math.atan2(dy, Math.hypot(dx, dz)))); }
    const now = performance.now();
    if (now - H.uiT > 200) { H.uiT = now; hudUI(); roomUI(); }
    const m = H.meta; if (!m) return;
    const ph = H.phase(), me = H.role(N.uid);
    // área do jogo: 200 m em volta do ponto de partida
    if ((ph === 'hide' || ph === 'seek') && (me === 'hider' || me === 'seeker')) {
      const dx = player.x - m.sx, dz = player.z - m.sz, d = Math.hypot(dx, dz), R = 200;
      if (d > R) { player.x = m.sx + dx / d * R; player.z = m.sz + dz / d * R; if (now - (H.areaT || 0) > 3000) { H.areaT = now; toast('Fique dentro da área do jogo (200 m)'); } }
    }
    // provocação automática a cada 60 s
    if (ph === 'seek' && me === 'hider' && sNow() - (H.lastTauntS || 0) > 60000) H.taunt(true);
    // dono da sala: migração e controle da rodada
    if (now - H.hostT < 500) return; H.hostT = now;
    const pres = H.present(), metaRef = N.db.ref(N.base + 'meta');
    if (m.host && !pres.includes(m.host) && pres.slice().sort()[0] === N.uid) { metaRef.child('host').set(N.uid); return; }
    if (m.host !== N.uid) return;
    if (m.phase === 'play' && H.ending !== m.round) {
      const hiders = Object.keys(m.parts || {}).filter(u => u !== m.seeker);
      const alive = hiders.filter(u => pres.includes(u) && !H.caught[u]);
      const shp = m.seeker === N.uid ? H.hp : (N.others.get(m.seeker) || {}).hp;
      const el = sNow() - m.t0;
      let win = null;
      if (!pres.includes(m.seeker)) win = 'abort';
      else if (el > m.hide * 1000 && alive.length === 0) win = 'seeker';
      else if (typeof shp === 'number' && shp <= 0) win = 'hiders_hp';
      else if (el > (m.hide + m.seek) * 1000) win = 'hiders';
      if (win) {
        H.ending = m.round;
        const sc = Object.assign({}, m.score || {}), nCaught = hiders.filter(u => H.caught[u]).length, surv = {};
        if (win !== 'abort') {
          sc[m.seeker] = (sc[m.seeker] || 0) + nCaught + (win === 'seeker' ? 2 : 0);
          for (const u of alive) { sc[u] = (sc[u] || 0) + 3; surv[u] = 1; }
        }
        metaRef.update({ phase: 'end', win, te: TS(), score: sc, surv });
      }
    } else if (m.phase === 'end' && sNow() - (m.te || 0) > 9000) metaRef.update({ phase: 'lobby' });
  };
  $('roomStart').onclick = () => {
    const m = H.meta || {}, pres = H.present(); if (m.host !== N.uid || pres.length < 2) return;
    let pool = pres.filter(u => u !== m.last); if (pool.length === 0 || pres.length === 2) pool = pres;
    const seeker = pool[Math.floor(Math.random() * pool.length)], parts = {}; pres.forEach(u => parts[u] = true);
    N.db.ref(N.base + 'caught').remove();
    N.db.ref(N.base + 'meta').update({ phase: 'play', seeker, last: seeker, parts, round: (m.round || 0) + 1, t0: TS(), hide: +$('cfgHide').value, seek: +$('cfgSeek').value, sx: +player.x.toFixed(2), sz: +player.z.toFixed(2), win: null, surv: null, te: null });
  };
  $('roomLeave').onclick = () => N.leave();
  $('roomMin').onclick = () => { roomEl.classList.toggle('min'); $('roomMin').textContent = roomEl.classList.contains('min') ? '+' : '–'; };
  $('roomCopy').onclick = () => { const t = H.code; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Código ' + t + ' copiado!'), () => toast('Código: ' + t)); };
  H.enter = code => {
    H.code = code; H.caught = {}; H.round = -1; H.meta = null; H.myProp = null; H.hp = 100;
    const mr = N.db.ref(N.base + 'meta'), cr = N.db.ref(N.base + 'caught');
    mr.on('value', s => onMeta(s.val())); cr.on('value', s => onCaught(s.val() || {}));
    H.refs = [mr, cr];
    sys(`Você entrou na sala ${code}. Mande o código para os amigos!`);
    roomUI(); hudUI();
  };
  H.exit = () => {
    for (const r of H.refs) r.off(); H.refs = [];
    H.code = null; H.meta = null; H.myProp = null; H.locked = false; H.caught = {};
    for (const el of [roomEl, hud, blind, cross, resEl, bAct, bLock, bTaunt]) el.style.display = 'none';
    bCar.style.display = ''; document.body.classList.remove('hunting', 'inroom');
  };
  // ---- tela inicial: criar / entrar ----
  function showPick(v) { $('lobbyMain').style.display = v ? 'none' : ''; $('huntPick').style.display = v ? '' : 'none'; msgEl.textContent = ''; }
  $('btnHunt').onclick = () => showPick(true);
  $('btnBack').onclick = () => showPick(false);
  if (!CFG) $('btnHunt').disabled = true;
  const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  async function enterRoom(code, create) {
    const n = await N.lobbyName(true); if (n === null) return; if (N.sess && !(await N.sess.claim())) return;
    for (const b of ['btnCreate', 'btnJoin']) $(b).disabled = true;
    msgEl.textContent = create ? 'Criando sala…' : 'Entrando…';
    try {
      await N.ready();
      if (create) {
        for (let k = 0; k < 8; k++) {
          code = Array.from({ length: 6 }, () => LET[Math.floor(Math.random() * LET.length)]).join('');
          const ps = await N.db.ref('rooms/' + code + '/players').once('value');
          if (!ps.exists()) break;
        }
        await N.db.ref('rooms/' + code + '/meta').set({ host: N.uid, phase: 'lobby', round: 0, hide: 45, seek: 300, score: {}, t0: 0 });
        await Promise.all([N.db.ref('rooms/' + code + '/chat').remove(), N.db.ref('rooms/' + code + '/caught').remove()]);
      } else {
        const ms = await N.db.ref('rooms/' + code + '/meta').once('value');
        if (!ms.exists()) throw { message: 'Sala ' + code + ' não encontrada. Confira o código.' };
      }
      await connect(n, 'rooms/' + code + '/');
      H.enter(code); start(N.name); showPick(false);
    } catch (e) { console.error(e); msgEl.textContent = e && e.message && e.message.startsWith('Sala') ? e.message : 'Não consegui ' + (create ? 'criar' : 'entrar') + ' (' + (e.code || e.message || e) + ').'; }
    for (const b of ['btnCreate', 'btnJoin']) $(b).disabled = false;
  }
  $('btnCreate').onclick = () => enterRoom(null, true);
  $('btnJoin').onclick = () => { const c = $('roomIn').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 6) { msgEl.textContent = 'O código tem 6 letras.'; return; } enterRoom(c, false); };
  $('roomIn').addEventListener('input', () => { const i = $('roomIn'), v = i.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6); if (i.value !== v) i.value = v; });
  $('roomIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
  // ---- mundo compartilhado: um "dono" simula e manda o estado; os outros mostram ----
  N.othersList = () => N.online ? [...N.others.values()] : null;
  N.worldStart = () => {
    const W = N.db.ref('rooms/_mundo/meta'), sNow = () => Date.now() + N.offset, STALE = 5000; N.W = W; N.isHost = false; N.wh = null; N.evT = sNow();
    window.__world.setClock(N.offset);
    W.child('host').set('-').catch(() => {});   // as regras de rooms/* liberam escrita quando o 'host' da sala não está nela
    const setHost = me => { if (me === N.isHost) return; N.isHost = me;
      if (me) W.child('h').onDisconnect().remove(); else W.child('h').onDisconnect().cancel();
      window.__world.puppet(!me); };
    W.child('h').on('value', s => { N.wh = s.val(); setHost(!!(N.wh && N.wh.u === N.uid)); if (N.wh && N.wh.u !== N.uid) window.__world.puppet(true); });
    W.child('d').on('value', s => { const v = s.val(); if (v && !N.isHost && typeof v.v === 'string' && typeof v.s === 'number') window.__world.recvDogs(v.s, v.v); });
    W.child('c').on('value', s => { const v = s.val(); if (v && !N.isHost && typeof v.v === 'string' && typeof v.s === 'number') window.__world.recvCars(v.s, v.v); });
    W.child('e').on('value', s => { const v = s.val(); if (!v || typeof v.t !== 'number' || v.t <= N.evT) return; N.evT = v.t;
      if (N.isHost && v.k === 'pet' && typeof v.x === 'number') window.__world.pet(v.x, v.z, typeof v.i === 'number' ? v.i : undefined); });
    let k = 0;
    N.wTimer = setInterval(() => {
      if (!N.online) return; k++;
      const stale = !N.wh || sNow() - (N.wh.t || 0) > STALE;
      if (N.isHost && document.hidden) { /* aba escondida: o navegador pausa a animação e os carros param; deixo de cuidar do mundo para outro assumir */ }
      else if (N.isHost) {
        W.child('d').set({ s: sNow(), v: window.__world.encDogs() }).catch(() => {});
        if (k % 4 === 0) { W.child('c').set({ s: sNow(), v: window.__world.encCars() }).catch(() => {}); W.child('h').set({ u: N.uid, t: sNow() }).catch(() => {}); }
      } else if (stale && !document.hidden) {   // ninguém cuidando do mundo (ou o dono sumiu / está com a aba em segundo plano): assumo
        W.child('h').transaction(cur => (!cur || cur.u === N.uid || sNow() - (cur.t || 0) > STALE) ? { u: N.uid, t: sNow() } : undefined).catch(() => {});
      }
    }, 250);
  };
  N.worldStop = () => {
    clearInterval(N.wTimer); const W = N.W; if (!W) return;
    try { W.child('h').off(); W.child('d').off(); W.child('c').off(); W.child('e').off(); if (N.isHost) { W.child('h').onDisconnect().cancel(); W.child('h').remove(); } } catch (e) { console.error(e); }
    N.isHost = false; N.W = null; window.__world.puppet(false); window.__world.setClock(0);
  };
  // ---------------- progresso salvo na nuvem: conta Google ou código de recuperação ----------------
  // o que é salvo: fotos e fitas encontradas, lugares visitados e o perfil (nome e boneco). Configurações ficam em cada aparelho.
  const CL = N.cloud = { mode: null, code: '', last: '', busy: false };
  try { const s = JSON.parse(localStorage.getItem('mdc_cloud') || 'null'); if (s && (s.m === 'google' || (s.m === 'code' && /^[2-9A-HJ-NP-Z]{12}$/.test(s.c)))) { CL.mode = s.m; CL.code = s.c || ''; } } catch (e) {}
  const clSave = () => { try { localStorage.setItem('mdc_cloud', JSON.stringify(CL.mode ? { m: CL.mode, c: CL.code } : null)); } catch (e) {} };
  const jget = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const localData = () => { let p = {}; try { p = JSON.parse(localStorage.getItem('mdc_profile') || '{}') || {}; } catch (e) {}
    let b = {}; try { b = JSON.parse(localStorage.getItem('mdc_bola') || '{}') || {}; } catch (e) {}
    return { f: jget('mdc_fotos').sort(), v: jget('mdc_fitas').sort(), l: jget('mdc_visitados').sort(), p, b, q: CL.q || null }; };
  const posNow = () => { try { const q = JSON.parse(localStorage.getItem('mdc_pos') || 'null'); return q && isFinite(q.x) && isFinite(q.z) ? { x: q.x, z: q.z, a: q.a || 0, t: q.t || 0 } : null; } catch (e) { return null; } };
  CL.q = posNow(); setInterval(() => { CL.q = posNow(); }, 30000);   // a posição vai para a conta a cada 30 s (e ao sair do jogo)
  const posFlush = () => { if (!CL.mode || !N.db) return; CL.q = posNow(); const d = localData(); CL.last = JSON.stringify(d); ref().set(pack(d)).catch(() => {}); };
  addEventListener('pagehide', () => setTimeout(posFlush, 0)); document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(posFlush, 0); });
  CL.flush = posFlush;
  const pack = d => ({ f: JSON.stringify(d.f), v: JSON.stringify(d.v), l: JSON.stringify(d.l), p: JSON.stringify({ n: (d.p.n || '').slice(0, 16), c: d.p.c, k: d.p.k }), b: JSON.stringify(d.b || {}), q: JSON.stringify(d.q || null), t: firebase.database.ServerValue.TIMESTAMP });
  const unpack = o => { const j = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
    return o ? { f: j(o.f, []), v: j(o.v, []), l: j(o.l, []), p: j(o.p, {}), b: j(o.b, {}), q: j(o.q, null) } : null; };
  function applyLocal(d) {   // grava no aparelho e atualiza o que está na tela
    try { localStorage.setItem('mdc_fotos', JSON.stringify(d.f)); localStorage.setItem('mdc_fitas', JSON.stringify(d.v)); localStorage.setItem('mdc_visitados', JSON.stringify(d.l)); if (d.b) localStorage.setItem('mdc_bola', JSON.stringify(d.b));
      if (d.p && d.p.n) { const cur = JSON.parse(localStorage.getItem('mdc_profile') || '{}') || {}; if (!cur.n) localStorage.setItem('mdc_profile', JSON.stringify(Object.assign(cur, d.p))); } } catch (e) {}
    if (d.q && isFinite(d.q.x)) { const lq = posNow(); if (!lq || (d.q.t || 0) > (lq.t || 0) + 1000) {   // a conta tem uma posição mais nova (de outro aparelho): vale ela
        try { localStorage.setItem('mdc_pos', JSON.stringify(Object.assign({ car: 0 }, d.q))); } catch (e) {} CL.q = d.q;
        const lb = document.getElementById('lobby'); if (lb && lb.style.display !== 'none' && window.__posRestore) window.__posRestore(d.q); } }
    if (window.__cloudApplied) window.__cloudApplied(d);
  }
  const merge = (a, b) => { const u = (x, y) => [...new Set([...(x || []), ...(y || [])])].sort(); return { f: u(a.f, b.f), v: u(a.v, b.v), l: u(a.l, b.l), p: a.p && a.p.n ? a.p : (b.p || {}), q: (a.q && b.q) ? ((a.q.t || 0) >= (b.q.t || 0) ? a.q : b.q) : (a.q || b.q || null), b: (() => { const r = {}; for (const k of ['s', 'c', 'p', 'g', 'gs']) { const v = Math.max(+(a.b || {})[k] || 0, +(b.b || {})[k] || 0); if (v) r[k] = v; } return r; })() }; };
  const ref = () => CL.mode === 'google' ? N.db.ref('saves/' + N.uid) : N.db.ref('recov/' + CL.code);
  async function sync() {   // junta o que está na nuvem com o que está aqui (nada se perde) e grava dos dois lados
    if (!CL.mode || !CFG) return;
    await N.ready(); if (CL.mode === 'google' && !(firebase.auth().currentUser && !firebase.auth().currentUser.isAnonymous)) { CL.mode = null; clSave(); clUi(); return; }
    const snap = await ref().once('value'), m = merge(localData(), unpack(snap.val()) || { f: [], v: [], l: [], p: {} });
    applyLocal(m); await ref().set(pack(m)); CL.last = JSON.stringify(m); clUi();
  }
  CL.sync = () => sync().catch(e => { console.error(e); clUi('Não consegui sincronizar agora (' + (e.code || e.message || e) + ').'); });
  setInterval(() => {   // achou algo novo? sobe sozinho (a cada 5 s, só se mudou)
    if (!CL.mode || !N.db || CL.busy) return; const d = localData(), s = JSON.stringify(d); if (s === CL.last) return;
    CL.last = s; ref().set(pack(d)).catch(e => { CL.last = ''; console.error(e); });
  }, 5000);
  const ALPH = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', codeFmt = c => c.replace(/(.{4})(?=.)/g, '$1-');
  CL.google = async () => {
    if (!CFG) return; CL.busy = true; clUi('Abrindo o login do Google…');
    try {
      await N.ready(); const A = firebase.auth(), prov = new firebase.auth.GoogleAuthProvider(), before = N.uid;
      try { await A.currentUser.linkWithPopup(prov); }   // mesma pessoa de antes, agora com conta
      catch (e) { if (e.code === 'auth/credential-already-in-use' && e.credential) await A.signInWithCredential(e.credential);   // já entrou com essa conta em outro aparelho
                  else if (e.code === 'auth/provider-already-linked') {} else throw e; }
      N.uid = A.currentUser.uid; CL.mode = 'google'; CL.code = ''; clSave(); CL.busy = false; await sync(); await NK.load();
      clUi('Pronto! Seu progresso agora fica salvo na sua conta Google.');
      if (N.online && before !== N.uid) setTimeout(() => location.reload(), 1500);   // trocou de identidade no meio do online: recarrega para entrar com a nova
    } catch (e) { CL.busy = false; console.error(e);
      const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent);
      clUi(e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' ? 'Login cancelado.'
        : inApp || e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment' || e.code === 'auth/web-storage-unsupported'
        ? 'Este navegador não deixa entrar com o Google. Abra o jogo no Chrome ou no Safari, ou use um código de recuperação.'
        : e.code === 'auth/unauthorized-domain' ? 'O endereço ' + location.hostname + ' ainda não está autorizado no login do jogo. Por enquanto, use um código de recuperação. (auth/unauthorized-domain)'
        : e.code === 'auth/operation-not-allowed' ? 'O login com Google ainda não foi ativado no jogo. Por enquanto, use um código de recuperação. (auth/operation-not-allowed)'
        : 'Não consegui entrar (' + (e.code || e.message || e) + ').'); }
  };
  CL.newCode = async () => {
    if (!CFG) return; clUi('Criando código…');
    try { await N.ready(); const r = new Uint32Array(12); crypto.getRandomValues(r); CL.code = [...r].map(x => ALPH[x % 32]).join(''); CL.mode = 'code'; clSave(); await sync(); clUi('Anote o código e guarde. É com ele que você recupera o progresso em outro aparelho.'); }
    catch (e) { console.error(e); CL.mode = null; CL.code = ''; clSave(); clUi('Não consegui criar o código (' + (e.code || e.message || e) + ').'); }
  };
  CL.useCode = async raw => {
    const c = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[I1]/g, 'L');
    if (!/^[2-9A-HJ-NP-Z]{12}$/.test(c)) { clUi('Esse código não parece certo: são 12 letras e números, como ' + codeFmt('K7QM2XPA9RTD') + '.'); return; }
    clUi('Procurando…');
    try { await N.ready(); const s = await N.db.ref('recov/' + c).once('value'); if (!s.exists()) { clUi('Não achei esse código. Confira as letras.'); return; }
      CL.mode = 'code'; CL.code = c; clSave(); await sync(); clUi('Progresso recuperado! O álbum e o mapa já estão com o que você tinha encontrado.'); }
    catch (e) { console.error(e); clUi('Não consegui buscar o código (' + (e.code || e.message || e) + ').'); }
  };
  CL.off = async () => {   // para de sincronizar; o que já está no aparelho continua
    const wasG = CL.mode === 'google'; CL.mode = null; CL.code = ''; clSave(); NK.n = ''; NK.k = ''; NK.uid = ''; NK.editing = false; nkSave(); NK.ui();
    if (wasG && window.firebase && firebase.auth) { try { await firebase.auth().signOut(); N.uid = null; if (N.online) setTimeout(() => location.reload(), 800); } catch (e) {} }
    clUi('Pronto. O progresso continua neste aparelho, mas não é mais salvo na nuvem.');
  };
  function clUi(msg) {
    const box = document.getElementById('cloudBox'); if (!box) return;
    if (!CFG) { box.style.display = 'none'; const gl = document.getElementById('cloudGl'); if (gl) gl.style.display = 'none'; return; }
    const st = box.querySelector('.cst'), u = window.firebase && firebase.auth && firebase.auth().currentUser;
    st.innerHTML = CL.mode === 'google' ? '☁️ Salvo na sua conta Google' + (u && u.email ? ' <small>(' + esc(u.email) + ')</small>' : '') + ' — sincroniza sozinho.'
      : CL.mode === 'code' ? '☁️ Salvo com o código <b class="ccode">' + codeFmt(CL.code) + '</b> — sincroniza sozinho.'
      : 'Seu progresso (fotos, fitas e lugares) está salvo só neste aparelho.';
    box.querySelector('[data-cl=google]').style.display = CL.mode ? 'none' : '';
    box.querySelector('[data-cl=new]').style.display = CL.mode ? 'none' : '';
    box.querySelector('[data-cl=use]').style.display = CL.mode === 'google' ? 'none' : '';
    box.querySelector('[data-cl=off]').style.display = CL.mode ? '' : 'none';
    box.querySelector('[data-cl=off]').textContent = CL.mode === 'google' ? 'SAIR DA CONTA' : 'PARAR DE USAR O CÓDIGO';
    const m = box.querySelector('.cmsg'); if (msg !== undefined) m.textContent = msg;
    const lb = document.getElementById('lobbyCloud');   // a mesma coisa na tela inicial
    if (lb) { lb.style.display = '';
      lb.querySelector('.lst').innerHTML = CL.mode === 'google' ? '☁️ <b>Conquistas salvas</b> na sua conta Google' + (u && u.email ? ' (' + esc(u.email) + ')' : '') + '. Pode jogar em qualquer aparelho.'
        : CL.mode === 'code' ? '☁️ <b>Conquistas salvas</b> com o código <b>' + codeFmt(CL.code) + '</b>.'
        : '☁️ <b>Entre com o Google</b> para suas conquistas (fotos, fitas e lugares) ficarem salvas e você continuar de qualquer celular ou computador.';
      lb.querySelector('.lbtns').style.display = CL.mode ? 'none' : '';
      if (CL.mode) lb.classList.remove('using');
      if (msg !== undefined) lb.querySelector('.lmsg').textContent = msg; }
  }
  CL.ui = clUi;
  // ---- conta Google em um aparelho por vez: sessoes/{uid} = { s: id deste aparelho }. Entrar em outro aparelho assume a conta; este salva e volta para o início
  const SS = N.sess = { sid: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), on: false, ref: null };
  SS.claim = async () => {
    if (CL.mode !== 'google' || !CFG) return true;
    try { await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) return true;
      const r = SS.ref = N.db.ref('sessoes/' + u.uid), cur = (await r.once('value')).val();
      if (cur && cur.s && cur.s !== SS.sid && !confirm('Sua conta está aberta em outro aparelho. Jogar aqui? (o outro aparelho salva e volta para o início)')) return false;
      await r.set({ s: SS.sid, t: firebase.database.ServerValue.TIMESTAMP, d: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computador' });
      r.onDisconnect().remove(); SS.on = true;
      r.on('value', sn => { const v = sn.val(); if (!SS.on) return;
        if (!v) { r.set({ s: SS.sid, t: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); r.onDisconnect().remove(); return; }   // a conexão caiu e voltou: continua sendo este aparelho
        if (v.s !== SS.sid) SS.kicked(); });
      return true;
    } catch (e) { console.warn('sessão', e); return true; } };   // sem conexão: deixa jogar (a trava volta quando a conexão voltar)
  SS.kicked = () => { SS.on = false; try { SS.ref.onDisconnect().cancel(); SS.ref.off(); } catch (e) {}
    try { window.__savePos && window.__savePos(); } catch (e) {} if (CL.flush) CL.flush();
    try { sessionStorage.setItem('mdc_kick', '1'); } catch (e) {} setTimeout(() => location.reload(), 1200); };
  // ---- apelido fixo da conta Google: único no jogo (nickIdx/{chave} = uid) e lido de nicks/{uid} pelo placar de recordes ----
  const NK = N.nick = { n: '', k: '', uid: '', editing: false, names: {} };
  try { const c = JSON.parse(localStorage.getItem('mdc_nick') || 'null'); if (c && c.n) { NK.n = c.n; NK.k = c.k || ''; NK.uid = c.u || ''; } } catch (e) {}
  const nkSave = () => { try { localStorage.setItem('mdc_nick', JSON.stringify(NK.n ? { n: NK.n, k: NK.k, u: NK.uid } : null)); } catch (e) {} };
  NK.key = n => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 16);
  NK.isAcc = () => CL.mode === 'google';
  NK.ui = () => {
    const lbl = document.getElementById('lobbyNameLbl'), inp = document.getElementById('lobbyName'), ed = document.getElementById('nickEdit'), note = document.getElementById('nickNote'); if (!inp) return;
    if (NK.isAcc()) {
      const fixed = NK.n && !NK.editing; lbl.textContent = 'SEU APELIDO'; inp.readOnly = !!fixed; ed.style.display = fixed ? '' : 'none';
      if (fixed || (inp.dataset.acc !== '1' && NK.n)) inp.value = NK.n;
      inp.placeholder = 'Escolha seu apelido'; inp.dataset.acc = '1';
      note.textContent = fixed ? 'Fixo na sua conta: é com ele que você aparece para os outros e no placar de recordes.' : 'Escolha uma vez: o apelido fica preso à sua conta e ninguém mais pode usar.';
    } else {
      inp.dataset.acc = ''; inp.value = ''; lbl.textContent = 'SEU NOME'; inp.readOnly = true; ed.style.display = 'none'; inp.placeholder = 'Morador (visitante)';
      note.textContent = CFG ? 'Sem conta você entra como Morador 1, Morador 2… Entre com o Google (abaixo) para escolher seu apelido, que fica salvo para sempre, e aparecer no placar de recordes.' : '';
    } };
  { const ed = document.getElementById('nickEdit'); if (ed) ed.onclick = () => { NK.editing = true; NK.ui(); const i = document.getElementById('lobbyName'); i.focus(); i.select(); }; }
  NK.load = async () => {   // busca o apelido da conta (outro aparelho pode ter trocado)
    if (!NK.isAcc() || !CFG) { NK.ui(); return; }
    try { await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) return;
      const v = (await N.db.ref('nicks/' + u.uid).once('value')).val(); NK.uid = u.uid; NK.n = v && v.n ? String(v.n) : ''; NK.k = v && v.k || ''; nkSave(); } catch (e) { console.warn('apelido', e && e.code); }
    NK.ui(); };
  NK.claim = async raw => {
    const n = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 16), k = NK.key(n);
    if (k.length < 3) throw { message: 'O apelido precisa ter pelo menos 3 letras ou números.' };
    if (N.badName(n)) throw { message: 'Esse apelido é reservado. Escolha outro.' };
    await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) throw { message: 'Entre com o Google para ter um apelido fixo.' };
    await u.getIdToken(true);
    const cur = (await N.db.ref('nicks/' + u.uid).once('value')).val() || {};
    if (cur.n !== n || cur.k !== k) {
      const own = (await N.db.ref('nickIdx/' + k).once('value')).val(); if (own && own !== u.uid) throw { message: 'O apelido "' + n + '" já é de outra pessoa. Escolha outro.' };
      const up = {}; up['nickIdx/' + k] = u.uid; up['nicks/' + u.uid] = { n, k, t: firebase.database.ServerValue.TIMESTAMP }; if (cur.k && cur.k !== k) up['nickIdx/' + cur.k] = null;
      try { await N.db.ref().update(up); } catch (e) { throw { message: /permission/i.test(e.code + e.message) ? 'Não consegui reservar esse apelido (pode já ser de outra pessoa).' : 'Não consegui salvar o apelido (' + (e.code || e.message) + ').' }; } }
    NK.uid = u.uid; NK.n = n; NK.k = k; NK.editing = false; NK.names[u.uid] = n; nkSave(); NK.ui(); };
  NK.nameOf = uid => {   // apelido atual de quem tem um recorde (busca uma vez e guarda)
    if (!uid) return ''; if (NK.names[uid] !== undefined) return NK.names[uid]; NK.names[uid] = '';
    if (N.db) N.db.ref('nicks/' + uid + '/n').once('value').then(s => { NK.names[uid] = s.val() ? String(s.val()) : ''; }).catch(() => {});
    return ''; };
  { const lb = document.getElementById('lobbyCloud');
    if (lb) { lb.addEventListener('click', e => { const b = e.target.closest('[data-cl]'); if (!b) return; const k = b.dataset.cl;
        if (k === 'google') CL.google(); else if (k === 'use') { lb.classList.toggle('using'); if (lb.classList.contains('using')) lb.querySelector('.lcode').focus(); }
        else if (k === 'go') CL.useCode(lb.querySelector('.lcode').value); });
      lb.querySelector('.lcode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') CL.useCode(e.target.value); }); } }
  { const go = () => { clUi(); NK.ui(); if (CL.mode) setTimeout(CL.sync, 1500); if (CL.mode === 'google') setTimeout(NK.load, 1200); }; if (document.readyState === 'complete') setTimeout(go, 0); else window.addEventListener('load', go); }   // o motor roda depois do load
  N.worldEvent = ev => { if (N.W) N.W.child('e').set(Object.assign({ u: N.uid, t: Date.now() + N.offset }, ev)).catch(() => {}); };
  return N;
})();

// ---------------- loop ----------------
let last = performance.now(), T0 = last, frames = 0, fpsT = 0, fps = 0;
function step(dt) {
  // input vector
  let ix = 0, iy = 0;
  if (keys.KeyW || keys.ArrowUp) iy += 1;
  if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (joy.id !== null) { ix += joy.dx; iy -= joy.dy; }
  if (window.__hunt && window.__hunt.frozen()) { ix = 0; iy = 0; }
  const bolaKeys = !!(BOLA.held || bolaNear());   // com a bola (ou perto dela), E arremessa/chuta e Q solta: não giram a câmera
  if (keys.KeyQ && !bolaKeys) cam.yaw += dt * 1.8;
  if (keys.KeyE && !bolaKeys) cam.yaw -= dt * 1.8;
  if (keys.KeyR) cam.pitch = Math.min(1.45, cam.pitch + dt);
  if (keys.KeyF) cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, cam.pitch - dt);
  if (keys.Equal || keys.NumpadAdd) cam.dist = Math.max(7, cam.dist * (1 - dt));
  if (keys.Minus || keys.NumpadSubtract) cam.dist = Math.min(260, cam.dist * (1 + dt));
  const jl = joy.id !== null ? Math.min(1, Math.hypot(joy.dx, joy.dy)) : 0;
  const run = keys.ShiftLeft || keys.ShiftRight || jl > 0.82;
  player.running = run && (jl > 0.05 || ix || iy);
  if (player.onBus || player.busAnim) { ix = iy = 0; }
  if (player.sit) {   // sentado no banco: mexer levanta
    if (ix || iy || jl > 0.3 || player.car) { standUp(); }
    else { player.x = player.sit.x; player.z = player.sit.z; player.a = player.sit.a; player.speed = 0; ix = iy = 0; }
  }
  if (!player.car) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let mx_ = fx * iy + rx * ix, mz_ = fz * iy + rz * ix;
    const l = Math.hypot(mx_, mz_);
    const target = l <= 0.05 ? 0 : joy.id !== null ? (jl <= 0.82 ? 4.2 * Math.min(1, jl / 0.6) : 4.2 + 8.3 * (jl - 0.82) / 0.18) : (run ? 12.5 : 4.2);
    player.speed += (target - player.speed) * Math.min(1, dt * 10);
    if (l > 0.05) {
      mx_ /= l; mz_ /= l;
      const ta = Math.atan2(mz_, mx_);
      let da = ta - player.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      player.a += da * Math.min(1, dt * 12);
      const dist = player.speed * dt, nsub = Math.max(1, Math.ceil(dist / 0.2));
      const feet = floorAt(player.x, player.z) + player.jy;
      const ok = (x, z) => {   // livre e sem degrau alto à frente (degrau alto: só subindo no pulo)
        if (!freeAt(x, z, 0.35)) return false;
        if (!PLATS.length) return true;
        const f = Math.max(floorAt(x, z), floorAt(x + mx_ * 0.3, z + mz_ * 0.3));
        if (f <= feet + 0.45) return true;
        if ((player.jv > 0 || player.jy > 0.05) && f <= feet + 1.35 && !player.car) {   // agarra a beirada e sobe
          const tx = x + mx_ * 0.5, tz = z + mz_ * 0.5, ft = floorAt(tx, tz);
          if (freeAt(tx, tz, 0.35) && ft <= feet + 1.35) { player.climbY = feet - ft; player.x = tx; player.z = tz; player.jy = 0; player.jv = 0; player.climbed = true; }
        }
        return false;
      };
      for (let k = 0; k < nsub && !player.climbed; k++) { // sub-steps so fast running can't pass through thin walls
        const nx = player.x + mx_ * dist / nsub, nz = player.z + mz_ * dist / nsub;
        if (ok(nx, nz)) { player.x = nx; player.z = nz; }
        else if (player.climbed) break;
        else if (ok(nx, player.z)) player.x = nx;
        else if (ok(player.x, nz)) player.z = nz;
        else break;
      }
      player.climbed = false;
      { const fN = floorAt(player.x, player.z);   // mantém a altura dos pés ao passar de um chão para outro; saiu da beirada: cai
        if (player.jy > 0 || player.jv) { player.jy = Math.max(0, feet - fN); if (player.jy === 0 && player.jv < 0) { player.jv = 0; player.land = 0.2; } }
        else if (fN < feet - 0.3) player.jy = feet - fN; }
      player.walk += dt * player.speed * 2.3 / (1 + 0.09 * Math.max(0, player.speed - 4.2));   // correndo: passadas mais longas, não só mais rápidas
    }
    if (cam.fp || (window.__hunt && window.__hunt.shoulder())) player.a = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw));   // pegador olha para a mira
  } else {
    const thr = joy.id !== null ? Math.max(-1, Math.min(1, iy)) : Math.sign(iy);   // bicicleta: pedala, freia, anda devagar de ré
    const acc = thr > 0.05 ? (run && player.cv > 7 ? 3.5 : 4.5) * Math.min(1, thr / 0.6) : thr < -0.05 ? (player.cv > 0.5 ? -9 : -2) * Math.min(1, -thr / 0.6) : -Math.sign(player.cv) * 1.2;
    player.cv += acc * dt;
    const vmax = run ? 70 / 3.6 : 7.5;   // máxima 70 km/h (correndo)
    player.cv = Math.max(-1.5, Math.min(vmax, player.cv));
    if (iy === 0 && Math.abs(player.cv) < 0.2) player.cv = 0;
    const steer = ix * Math.min(1, Math.abs(player.cv) / 2) * 2.4 * Math.sign(player.cv);
    player.a += steer * dt;
    const fx = Math.cos(player.a), fz = Math.sin(player.a);
    const nx = player.x + fx * player.cv * dt, nz = player.z + fz * player.cv * dt;
    const f0 = floorAt(player.x, player.z), ok = freeAt(nx, nz, 0.35) && freeAt(nx + fx * 0.7, nz + fz * 0.7, 0.3) && freeAt(nx - fx * 0.6, nz - fz * 0.6, 0.3) && floorAt(nx + fx * 0.7, nz + fz * 0.7) <= f0 + 0.45;
    if (ok) { player.x = nx; player.z = nz; } else player.cv *= -0.2;
    player.wr = (player.wr || 0) + player.cv * dt / BIKES[bikeKind(player)].wr; player.ped = (player.ped || 0) + player.cv * dt / 0.25 / 2.2;   // rodas e pedais giram com a velocidade
    // camera auto-follow behind the car
    cam.follow = Math.max(0, cam.follow - dt);
    if (cam.follow <= 0 && Math.abs(player.cv) > 1) {
      const ty = Math.atan2(-Math.cos(player.a), -Math.sin(player.a));
      let d = ty - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      cam.yaw += d * Math.min(1, dt * 2.5);
    }
  }
  if (player.jv || player.jy > 0) {   // pulo / queda
    player.jv -= JUMP_G * dt; player.jy += player.jv * dt;
    if (player.jy <= 0) { player.jy = 0; player.jv = 0; player.land = 0.2; }
  }
  if (player.climbY) { player.climbY *= Math.max(0, 1 - dt * 9); if (Math.abs(player.climbY) < 0.01) player.climbY = 0; }   // subindo na beirada: o corpo acompanha suave
  if (player.land > 0) player.land -= dt;
  { const bj = document.getElementById('btnJump'); if (bj) bj.style.display = player.car || player.sit ? 'none' : ''; const bb = document.getElementById('btnBell'); if (bb) bb.style.display = player.car ? '' : 'none'; }
  // traffic
  trafficActive(); trafficJunctions(dt);
  for (const c of traffic) {
    placeCar(c);
    if (c.off) continue;   // guardado (fora de circulação nesta hora)
    let block = false;   // só para se alguém (qualquer jogador) estiver na frente dele, dentro da faixa, no leito da rua (quem está na calçada não conta)
    { const fx = Math.cos(c.a_), fz = Math.sin(c.a_), reach = 4 + Math.max(0, c.v) * 0.9;
      for (const p of allPlayers()) { const dx = p.x - c.x, dz = p.z - c.z, along = dx * fx + dz * fz;
        if (along <= 0 || along > reach || Math.abs(dx * fz - dz * fx) > 1.4) continue;
        const rs = roadSurf(p.x, p.z); if (!rs || rs.e > 0 || rs.foot || rs.ec > 0) continue;
        block = true; break; } }
    if (block) { c.blkT = (c.blkT || 0) + dt; if (c.blkT > 1.5 && performance.now() > (c.honkT || 0)) { c.honkT = performance.now() + 3500 + Math.random() * 1500; sndHorn(c.x, c.z); floatTxt(c.x, floorAt(c.x, c.z) + 2.1, c.z, 'BI-BI! 📯', 1.4, 'horn'); } }   // alguém parado na frente: buzina
    else c.blkT = 0;
    if (c.corr) { const k = Math.min(1, dt * 3), m = c.corr * k; c.s += m; c.corr -= m; if (Math.abs(c.corr) < 0.01) c.corr = 0; let g2 = 0; while (c.s >= c.L && g2++ < 4) { const over = c.s - c.L; carNext(c); c.s = over; } }
    const vmax = c.t === 'secondary' ? c.vmax0 : Math.min(c.vmax0, 10);
    // não entra no carro da frente: mantém distância de quem está na mesma faixa (ou atravessando logo à frente)
    let gapV = vmax, queue = false; const fx = Math.cos(c.a_), fz = Math.sin(c.a_);
    for (const o of traffic) { if (o === c || o.off) continue;
      if (c.ghost > 0 && Math.cos(o.a_ - c.a_) <= 0.3) continue;
      const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 225) continue;
      const along = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (along <= 0.3) continue;
      const same = Math.cos(o.a_ - c.a_) > 0.3;
      if (same) { if (lat < 1.95 + 2.3 * Math.abs(Math.sin(o.a_ - c.a_)) && along < 14) { const g = Math.max(0, (along - 6.2) * 1.3); if (g < gapV) { gapV = g; queue = true; } } continue; }
      if (c.xg && o.xn === c.xn && !o.xg) continue;   // tenho a vez: quem está esperando a vez está parado antes do cruzamento
      // cruzamento: prevê os próximos 2 s; quem chega depois (o outro está mais à sua frente) espera
      const ov = Math.max(o.v, 0.5), cv_ = Math.max(c.v, 2), ofx = Math.cos(o.a_), ofz = Math.sin(o.a_);
      let md = 1e9; for (let tt = 0; tt <= 2; tt += 0.25) { const ex = dx + (ofx * ov - fx * cv_) * tt, ez = dz + (ofz * ov - fz * cv_) * tt; md = Math.min(md, Math.hypot(ex, ez)); }
      if (md < 3.6 || (lat < 2 && along < 6.5)) { const back = -dx * ofx - dz * ofz;   // eu visto do outro
        if (along > back + 0.5 || (Math.abs(along - back) <= 0.5 && c.id < o.id)) gapV = Math.min(gapV, Math.max(0, (along - 4.5) * 1.2)); } }
    if (c.xn && !c.xg && c.b === c.xn) gapV = Math.min(gapV, Math.max(0, (c.L - c.s - XBOX - 0.5) * 1.2));   // esperando a vez: para antes do cruzamento
    if (c.xg) { /* tem a vez: os que esperam a vez não contam como obstáculo de cruzamento */ }
    c.waitCar = gapV < 0.3 ? (c.waitCar || 0) + dt : 0;
    if (c.waitCar > 40 && !queue && !c.xn) { c.ghost = 2.5; c.waitCar = 0; }   // último recurso, quase nunca: libera e segue
    if (c.ghost > 0) c.ghost -= dt;
    const tv = block ? 0 : Math.min(vmax, gapV);
    c.v += (tv - c.v) * Math.min(1, dt * (tv < c.v ? 4 : 1));
    if (c.v > gapV) c.v = gapV;   // freia de verdade atrás de outro carro (sem encostar)
    let ds = c.v * dt; if (c.hold > 0) { const tk = Math.min(c.hold, ds * 0.65); ds -= tk; c.hold -= tk; }   // adiantado: anda mais devagar até o outro alcançar
    c.s += ds;
    let guard = 0; while (c.s >= c.L && guard++ < 8) { const over = c.s - c.L; carNext(c); c.s = over; }
  }
}
// jogo lento (média abaixo de 24 quadros/s por ~15 s, depois de começar a jogar): oferece o modo leve, uma vez só
const LITEQ = { n: 0, t: 0, asked: lsGet('mdc_lite_asked', '0') === '1' };
function liteWatch(now) {
  if (LITE || LITEQ.asked || document.hidden || document.getElementById('lobby').style.display !== 'none') { LITEQ.n = 0; LITEQ.t = now; return; }
  LITEQ.n++; if (now - LITEQ.t < 15000) return;
  const fps = LITEQ.n * 1000 / (now - LITEQ.t); LITEQ.n = 0; LITEQ.t = now;
  if (fps < 24) { LITEQ.asked = true; lsSet('mdc_lite_asked', 1); document.getElementById('liteAsk').classList.add('on'); }
}
document.getElementById('liteYes').addEventListener('click', e => { e.stopPropagation(); window.__setLite && window.__setLite(true); document.getElementById('liteAsk').classList.remove('on'); });
document.getElementById('liteNo').addEventListener('click', e => { e.stopPropagation(); document.getElementById('liteAsk').classList.remove('on'); });
for (const id of ['liteYes', 'liteNo']) document.getElementById(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
// ---------------- chegada guiada (primeira vez) e dicas no lugar certo ----------------
const TOUCH = matchMedia('(pointer:coarse)').matches;
const GUIDE = window.__guide = { tour: lsGet('mdc_tour', '0') === '1', step: -1, done: (() => { try { return new Set(JSON.parse(lsGet('mdc_dicas', '[]'))); } catch (e) { return new Set(); } })(),
  playT: 0, walk: 0, lx: null, lz: null, camYaw: null, camMoved: false, showing: null, hideAt: 0, nextT: 0, shownN: {} };
{ // rostinho do Portela em pixel (12×12): boné azul de porteiro, pele, bigode
  const g = document.getElementById('tourFace').getContext('2d'), P_ = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  P_(0, 0, 12, 12, '#8fb8d8'); P_(2, 1, 8, 3, '#1f3f7a'); P_(1, 3, 10, 1, '#1f3f7a'); P_(5, 2, 2, 1, '#ffd84a'); P_(3, 4, 6, 6, '#c68b5e'); P_(4, 6, 1, 1, '#1a1210'); P_(7, 6, 1, 1, '#1a1210'); P_(4, 8, 4, 1, '#3a2418'); P_(2, 10, 8, 2, '#2f4f8f'); }
const TOUR = () => [
  `E aí${player.n ? ', ' + esc(player.n) : ''}! Sou o Portela, o porteiro. Bem-vindo à Morada da Colina! ` + (TOUCH ? 'Para andar, arraste o dedo no <b>lado esquerdo</b> da tela (empurre até o fim para correr). Para girar a câmera, arraste no <b>lado direito</b>.' : 'Para andar, use <b>WASD</b> ou as <b>setas</b> (<b>Shift</b> corre). Para girar a câmera, <b>arraste o mouse</b>.'),
  'Pelo bairro tem <b>fotos e fitas VHS</b> da galera escondidas. Procure um <b>brilho dourado no chão</b> e chegue perto para ver.',
  'Tudo o que você achar vai para o <b>álbum 📔</b> lá em cima' + (TOUCH ? '' : ' (ou tecla <b>B</b>)') + '. O <b>mapa grande</b> abre ' + (TOUCH ? 'tocando no mapinha' : 'no mapinha ou com <b>M</b>') + '.' + (tourCloud() ? '' : ' Boa volta pelo bairro!'),
  ...(tourCloud() ? ['Ah, uma coisa: por enquanto o que você acha fica guardado <b>só neste aparelho</b>. Para não perder nada e continuar de outro celular ou computador, entre com o <b>Google</b> na <b>⚙</b> (ou crie um <b>código</b> para anotar). Boa volta pelo bairro!<br><button class="tbtn" id="tourGoogle" style="margin-top:8px;background:#fff;color:#1a1f2e">ENTRAR COM GOOGLE</button>'] : [])];
function tourCloud() { const N = window.__net; return !!(window.FIREBASE_CONFIG && N && N.cloud && !N.cloud.mode); }   // passo extra só para quem ainda não salva na nuvem
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); }
function tourShow(i) {
  GUIDE.step = i; const el = document.getElementById('tour'), steps = TOUR();
  document.getElementById('btnAlbum').classList.toggle('pulse', i === 2);
  { const g = document.getElementById('btnGear'); if (g) g.classList.toggle('pulse', i === 3 && i < steps.length); }
  if (i >= steps.length) { el.classList.remove('on'); GUIDE.tour = true; lsSet('mdc_tour', 1); GUIDE.nextT = GUIDE.playT + 25; return; }
  document.getElementById('tourTxt').innerHTML = steps[i]; document.getElementById('tourDots').textContent = (i + 1) + ' / ' + steps.length;
  document.getElementById('tourNext').textContent = i === steps.length - 1 ? 'VALEU! ✓' : 'PRÓXIMO ▸'; el.classList.add('on');
  document.getElementById('help').classList.add('hide');   // o Portela já explica os controles
  if (i === 0) { GUIDE.tourWalk0 = GUIDE.walk; }
}
document.getElementById('tourNext').addEventListener('click', e => { e.stopPropagation(); tourShow(GUIDE.step + 1); });
document.getElementById('tour').addEventListener('click', e => { if (e.target.id !== 'tourGoogle') return; e.stopPropagation(); const N = window.__net;
  if (N && N.cloud) { N.cloud.google().then(() => { if (N.cloud.mode) tourShow(GUIDE.step + 1); else { const g = document.getElementById('btnGear'); if (g) g.click(); } }); } });
document.getElementById('tourSkip').addEventListener('click', e => { e.stopPropagation(); tourShow(99); });
for (const id of ['tourNext', 'tourSkip', 'tour']) document.getElementById(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
// dicas: aparecem uma vez quando servem e somem de vez quando a pessoa usa
const DICAS = [
  { k: 'correr', when: G => G.playT > 25 && G.walk > 60 && !player.car, used: () => player.running, t: () => TOUCH ? 'Dica: empurre o joystick <b>até o fim</b> para correr' : 'Dica: segure <b>Shift</b> para correr' },
  { k: 'bike', when: G => G.playT > 45 && G.walk > 120, used: () => player.car, t: () => TOUCH ? 'Dica: toque no <b>🚲</b> para andar de bicicleta' : 'Dica: aperte <b>C</b> para andar de bicicleta' },
  { k: 'camera', when: G => !TOUCH && G.playT > 35 && !G.camMoved, used: G => G.camMoved, t: () => 'Dica: <b>arraste o mouse</b> (ou <b>Q</b>/<b>E</b>) para girar a câmera' },
  { k: 'mapa', when: G => G.playT > 80, used: () => document.getElementById('mini').classList.contains('big'), t: () => TOUCH ? 'Dica: toque no <b>mapinha</b> para abrir o mapa grande' : 'Dica: aperte <b>M</b> para abrir o mapa grande' },
  { k: 'conta', when: G => G.playT > 240 && tourCloud() && (() => { try { return JSON.parse(localStorage.getItem('mdc_fotos') || '[]').length + JSON.parse(localStorage.getItem('mdc_fitas') || '[]').length > 0; } catch (e) { return false; } })(), used: () => !tourCloud(), t: () => 'Dica: entre com o <b>Google</b> na <b>⚙</b> para suas conquistas ficarem salvas e não se perderem' },
  { k: 'album', when: () => { try { return JSON.parse(localStorage.getItem('mdc_fotos') || '[]').length + JSON.parse(localStorage.getItem('mdc_fitas') || '[]').length > 0; } catch (e) { return false; } }, used: () => typeof ALBUM !== 'undefined' && ALBUM.open, t: () => 'Sua memória foi para o <b>álbum 📔</b>' + (TOUCH ? ' — toque nele lá em cima' : ' — abra com <b>B</b>') },
  { k: 'emote', when: G => G.playT > 150, used: () => !!player.emN, t: () => TOUCH ? 'Dica: toque no <b>😀</b> para acenar, rir, dançar ou mandar um salve' : 'Dica: aperte <b>1</b>, <b>2</b>, <b>3</b> ou <b>4</b> para acenar, rir ou dançar' },
  { k: 'online', when: G => G.playT > 240 && !(window.__net && window.__net.online), used: () => !!(window.__net && window.__net.online), t: () => 'Dica: toque em <b>ENTRAR</b> para jogar online com a galera' },
];
function guideFrame(dt) {
  if (document.getElementById('lobby').style.display !== 'none') return;
  const G = GUIDE, nowR = performance.now(); G.playT += Math.min(1, (nowR - (G.lastR || nowR)) / 1000); G.lastR = nowR;   // tempo real (não o do jogo, que anda devagar em aparelho lento)
  if (G.lx !== null && !player.car) G.walk += Math.min(5, Math.hypot(player.x - G.lx, player.z - G.lz)); G.lx = player.x; G.lz = player.z;
  if (G.camYaw === null) G.camYaw = cam.yaw; else if (Math.abs(cam.yaw - G.camYaw) > 0.6) G.camMoved = true;
  if (!G.tour && G.step < 0 && G.playT > 1.2) tourShow(0);
  if (G.step === 0 && G.walk - (G.tourWalk0 || 0) > 12) tourShow(1);   // já andou: passa sozinho para o próximo
  // marca como feitas as dicas cujo gesto a pessoa já usou (mesmo antes de aparecerem)
  for (const d of DICAS) if (!G.done.has(d.k) && d.used(G)) { G.done.add(d.k); lsSet('mdc_dicas', JSON.stringify([...G.done])); if (G.showing === d.k) G.hideAt = 0; }
  const el = document.getElementById('dica');
  if (G.showing && (G.playT > G.hideAt || G.done.has(G.showing))) { el.classList.remove('on'); G.showing = null; G.nextT = G.playT + 20; }
  if (!G.tour || G.showing || G.playT < G.nextT || document.getElementById('tour').classList.contains('on')) return;
  for (const d of DICAS) {
    if (G.done.has(d.k) || (G.shownN[d.k] || 0) >= 2 || !d.when(G)) continue;
    G.shownN[d.k] = (G.shownN[d.k] || 0) + 1; G.showing = d.k; G.hideAt = G.playT + 7; el.innerHTML = '💡 ' + d.t(); el.classList.add('on'); break;
  }
}
// ---------------- tempo: dia nublado e chuva fina de vez em quando (igual para todo mundo: sai do relógio) ----------------
const WX = { cloud: 0, rain: 0, wet: 0, puddles: null };
const wxHash = x => { x = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
function wxTarget() {
  if (typeof window.__rain === 'number') return { cloud: Math.min(1, window.__rain * 1.5), rain: window.__rain };
  const B = 12 * 60, s = nowMs() / 1000, blk = Math.floor(s / B), f = s / B - blk;   // blocos de 12 min (meio dia do jogo); ~1 em 4 tem chuva
  if (wxHash(blk) > 0.1) return { cloud: 0, rain: 0 };   // ~1 em cada 10 blocos de 12 min tem chuva
  const k = 0.5 + 0.5 * wxHash(blk * 7 + 3);
  return { cloud: sstepC(0.04, 0.18, f) * (1 - sstepC(0.82, 0.96, f)), rain: k * sstepC(0.16, 0.3, f) * (1 - sstepC(0.72, 0.86, f)) };
}
function wxFrame(dt) {
  const T = wxTarget(), a = Math.min(1, dt * 0.4);
  WX.cloud += (T.cloud - WX.cloud) * a; WX.rain += (T.rain - WX.rain) * a;
  WX.wet = Math.max(0, Math.min(1, WX.wet + (WX.rain > 0.08 ? dt * WX.rain / 35 : -dt / 160)));   // poças enchem com a chuva e secam devagar depois
}
function wxSky(S) {
  const r = WX.cloud; S.cloud = r; if (r < 0.002) return S;
  const gr = mixv([0.6, 0.63, 0.67], [0.14, 0.16, 0.21], S.night);
  S.fog = mixv(S.fog, gr, r * 0.85);
  S.sunC = S.sunC.map(v => v * (1 - 0.72 * r));
  S.ambC = mixv(S.ambC, [0.84, 0.88, 0.96], r * 0.7);
  S.tint = mixv(S.tint, mixv([0.74, 0.77, 0.82], [0.36, 0.4, 0.52], S.night), r * 0.7);
  S.gold *= 1 - r; if (r > 0.55) S.shadowK = 0;
  return S;
}
function wxPuddles() {   // poças nas ruas: posições fixas, sorteadas uma vez
  const out = []; let i = 0;
  for (const s of SEGS) {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = Math.hypot(dx, dz); if (l < 4) continue;
    const nx = -dz / l, nz = dx / l, cnt = Math.floor(l / 8 + wxHash(++i * 13));
    for (let k = 0; k < cnt; k++) {
      const t = wxHash(++i * 17), side = (wxHash(++i * 19) - 0.5) * 2.6, cx = s.a[0] + dx * t + nx * side, cz = s.a[1] + dz * t + nz * side;
      const r = 0.5 + wxHash(++i * 23) * 0.8, cy = surfAt(cx, cz), vs = []; let ok = true;
      for (let j = 0; j < 8; j++) { const ang = j / 8 * Math.PI * 2, rr = r * (0.7 + 0.5 * wxHash(++i * 29)) * (j % 2 ? 1 : 1.25), vx = cx + Math.cos(ang) * rr, vz = cz + Math.sin(ang) * rr * 0.7, vy = surfAt(vx, vz);
        const rs = roadSurf(vx, vz); if (!rs || rs.e > 0 || rs.foot || rs.ec > -0.1 || Math.abs(vy - cy) > 0.05 + 0.18 * rr) { ok = false; break; } vs.push([vx, vy, vz]); }
      if (ok) out.push({ x: cx, y: cy, z: cz, vs, th: wxHash(++i * 31) * 0.6 });
    }
  }
  return out;
}
function wxDraw(B, S) {
  if (WX.wet > 0.03) {
    if (!WX.puddles) WX.puddles = wxPuddles();
    const col = S.night > 0.5 ? [40, 48, 66] : [64, 76, 98];
    for (const p of WX.puddles) {
      if (Math.abs(p.x - player.x) > 50 || Math.abs(p.z - player.z) > 50) continue;
      const s = Math.min(1, Math.max(0, (WX.wet - p.th * 0.5) * 2)); if (s < 0.05) continue;
      const v = p.vs.map(q => [p.x + (q[0] - p.x) * s, p.y + (q[1] - p.y) * s + 0.035, p.z + (q[2] - p.z) * s]), c = [p.x, p.y + 0.035, p.z];
      for (let j = 0; j < 8; j++) B.tri(c, v[j], v[(j + 1) % 8], UP, col, F_WATER);
    }
  }
  const r = WX.rain; if (r < 0.03) return;
  const n = Math.round((LITE ? 170 : 460) * r), R = 20, Hh = 15, t = performance.now() / 1000, gy = groundAt(player.x, player.z);
  const sx = Math.cos(cam.yaw), sz = -Math.sin(cam.yaw), w = 0.045, L = 0.8, wind = 0.12;
  const col = mixv([196, 204, 218], [96, 106, 128], S.night).map(Math.round), up = [0, 1, 0];
  const md = (a, m) => a - Math.floor(a / m) * m;
  for (let k = 0; k < n; k++) {
    const x = player.x - R + md(wxHash(k * 3 + 1) * 977 - player.x - R, 2 * R) , z = player.z - R + md(wxHash(k * 3 + 2) * 977 - player.z - R, 2 * R);
    const y = gy - 3 + md(wxHash(k * 3 + 3) * Hh - t * 12, Hh);
    B.quad([x - sx * w, y, z - sz * w], [x + sx * w, y, z + sz * w], [x + sx * w + wind, y + L, z + sz * w], [x - sx * w + wind, y + L, z - sz * w], up, col, F_UNLIT);
  }
}
// ---------------- sons do bairro (WebAudio): carros de verdade passando, pássaros, passos, bicicleta, cachorro, cigarra, grilo, sino, chuva ----------------
// Os sons com textura (passos, chuva, catraca) são gerados uma vez em buffers; os carros seguem os carros do jogo, com distância, lado e efeito Doppler.
const AMB = { ac: null, on: true,   // sons do bairro sempre ligados (o volume fica na barra da engrenagem)
  m: null, bus: null, rev: null, nx: {}, hour: -1, tick: 0, cars: [], step: -1, land: 0, cv: 0 };
function bqf(type, f, Q, sr) {   // biquad (RBJ) para gerar os buffers
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q), a0 = 1 + al;
  let b0, b1, b2; if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
  const A1 = -2 * c / a0, A2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = b0 * x + b1 * x1 + b2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function mkBuf(sec, ch, fill) {
  const ac = AMB.ac, sr = ac.sampleRate, n = Math.floor(sec * sr), b = ac.createBuffer(ch, n, sr);
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); fill(d, sr, c); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > 0) for (let i = 0; i < n; i++) d[i] /= pk; }
  return b;
}
const rnd = () => Math.random() * 2 - 1;
function grains(d, sr, t0, t1, n, f0, f1, len, amp) {   // n grãozinhos (pedrinhas, pingos, folhas) entre t0 e t1
  for (let k = 0; k < n; k++) {
    const st = Math.floor((t0 + Math.random() * (t1 - t0)) * sr), L = Math.floor(len * (0.5 + Math.random()) * sr), f = bqf('bp', f0 + Math.random() * (f1 - f0), 1.5, sr), a = amp * (0.3 + Math.random());
    for (let i = 0; i < L && st + i < d.length; i++) d[st + i] += f(rnd()) * a * Math.exp(-5 * i / L);
  }
}
function thud(d, sr, t0, f, dec, amp) { const lp = bqf('lp', f, 0.9, sr), st = Math.floor(t0 * sr); for (let i = 0; st + i < d.length && i < dec * 6 * sr; i++) d[st + i] += lp(rnd()) * amp * Math.exp(-i / (dec * sr)) * Math.min(1, i / (0.002 * sr)); }
function mkSteps(kind) {   // reserva sintética (macia) até as gravações carregarem; 'agua' é sempre sintética
  return [0, 1, 2, 3].map(() => mkBuf(0.3, 1, (d, sr) => {
    const toe = 0.04 + Math.random() * 0.02, lp = bqf('lp', kind === 'agua' ? 1800 : 900, 0.7, sr);
    if (kind === 'agua') { thud(d, sr, 0, 220, 0.02, 0.6); for (let i = 0; i < 0.16 * sr; i++) d[i] += lp(rnd()) * 0.35 * Math.exp(-i / (0.05 * sr)) * Math.min(1, i / (0.01 * sr)); }
    else if (kind === 'grama') { thud(d, sr, 0, 140, 0.03, 0.6); for (let i = 0; i < 0.2 * sr; i++) d[i] += lp(rnd()) * 0.25 * Math.exp(-i / (0.06 * sr)) * Math.min(1, i / (0.02 * sr)); }
    else { thud(d, sr, 0, kind === 'madeira' ? 180 : 200, 0.018, 0.9); thud(d, sr, toe, 240, 0.014, 0.5); }
  }));
}
const BTV_SEGS = [[0.0, 0.8], [1.1, 0.87], [2.27, 0.78], [3.35, 3.54], [7.19, 3.4], [10.89, 3.15]];
const DOG_SEGS = { med: [[0.0, 0.3], [0.5, 0.32], [1.02, 0.32], [1.54, 0.47]], big: [[2.21, 0.36], [2.77, 0.68], [3.65, 0.36], [4.21, 0.36], [4.77, 0.38], [5.35, 0.36], [5.91, 0.68], [6.79, 0.88], [7.87, 0.64], [8.71, 0.68]], serie: [[9.59, 1.62]], far: [[11.41, 0.55]], rosna: [[12.16, 1.22]], fareja: [[13.58, 4.8]] };
function dogPlay(g, t, out, rate, vol, dur) {   // toca um pedaço da gravação dos cachorros (rate: mais agudo para cachorro pequeno)
  const S = DOG_SEGS[g], [o, d] = S[Math.floor(Math.random() * S.length)], ac = AMB.ac, src = ac.createBufferSource(), gn = ac.createGain(), L = Math.min(d, dur || d);
  src.buffer = AMB.dogBuf; src.playbackRate.value = rate; gn.gain.setValueAtTime(vol, t); gn.gain.setValueAtTime(vol, t + L / rate - 0.05); gn.gain.linearRampToValueAtTime(0, t + L / rate);
  src.connect(gn); gn.connect(out); src.start(t, o, L + 0.02); return L / rate;
}
const PARDAL_SEGS = [[0.0, 4.0], [4.3, 1.4], [6.0, 1.6], [7.9, 2.1], [10.3, 2.5], [13.1, 2.0], [15.4, 1.5], [17.2, 3.1], [20.6, 1.5], [22.4, 2.5]];
function recLoad(url, done) {   // baixa e decodifica uma gravação; se vier algo que não é áudio (resposta velha guardada no cache), tenta de novo direto da internet
  const get = opt => fetch(url, opt).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no)));
  return get().catch(() => get({ cache: 'reload' })).catch(() => get({ cache: 'no-store' })).then(done).catch(e => { AMB.recErr = url.replace('sons/', '').replace('.mp3', '') + ': ' + ((e && (e.message || e.name)) || 'não carregou'); });
}
function recPlay(buf, t, out, off, dur, vol) {   // toca um trecho de uma gravação (com entrada/saída suaves) e devolve a duração
  const ac = AMB.ac, src = ac.createBufferSource(), g = ac.createGain(), d = Math.min(dur, buf.duration - off);
  src.buffer = buf; src.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(g); g.connect(out); src.start(t, off, d + 0.02); return d;
}
function loadSprite(url, n, done) {   // um arquivo com vários sons separados por silêncio → lista de buffers
  fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no))).then(buf => {
    const d = buf.getChannelData(0), sr = buf.sampleRate, seg = []; let st = -1, quiet = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]);
      if (st < 0) { if (a > 0.01) { st = Math.max(0, i - 30); quiet = 0; } }
      else if (a < 0.003) { if (++quiet > 0.09 * sr) { seg.push([st, i - quiet]); st = -1; } } else quiet = 0; }
    if (st >= 0) seg.push([st, d.length]);
    if (seg.length !== n) return;
    done(seg.map(([a, b]) => { const o = AMB.ac.createBuffer(1, b - a, sr); o.getChannelData(0).set(d.subarray(a, b)); return o; }));
  }).catch(() => {});
}
function loadSteps() {   // passos gravados de verdade (domínio público, CC0)
  loadSprite('sons/passos-v1.mp3', 19, B => { const con = B.slice(0, 5); Object.assign(AMB.steps, { asfalto: con, calcada: con, grama: B.slice(5, 10), madeira: B.slice(10, 15), terra: B.slice(15, 19) }); AMB.realSteps = true; });
  loadSprite('sons/passos-chuva-v1.mp3', 9, B => { AMB.wetSteps = { wet: B.slice(0, 3), splash: B.slice(3, 5), mud: B.slice(5, 9) }; });   // chão molhado, poça e lama
}
function stepLayers(k) {   // que sons tocar numa pisada: [lista de buffers, volume]
  const W = AMB.wetSteps, wet = WX.wet > 0.35;
  if (W && k === 'agua') return [[W.splash, 0.2], [W.wet, 0.16]];
  if (W && wet && (k === 'asfalto' || k === 'calcada')) return [[W.wet, 0.24]];
  if (W && wet && (k === 'grama' || k === 'terra')) return [[AMB.steps[k], 0.16], [W.mud, 0.1 * WX.wet]];
  if (k === 'agua') k = 'asfalto';
  return [[AMB.steps[k], k === 'grama' ? 0.22 : k === 'madeira' ? 0.16 : 0.2]];
}
function loadBike() {   // gravação do pneu da bicicleta (enviada pelo Lucas); tocada em grãos sorteados para nunca soar repetida
  fetch('sons/bike-v1.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no))).then(buf => { AMB.bikeBuf = buf; }).catch(() => {});
}
function bikeGrains(now, v, k) {
  const ac = AMB.ac, B = AMB.bikeBuf; if (!B || !player.car || v < 0.35) { AMB.bgT = 0; return; }
  const sp = Math.min(1, v / 9), wet = WX.wet > 0.3, rate = 0.78 + 0.5 * sp;
  const surf = { asfalto: [5200, 0.8], calcada: [7500, 1], madeira: [4500, 0.9], terra: [2600, 1.2], grama: [2000, 1.1], agua: [12000, 1.3] }[k] || [5200, 0.8];
  AMB.bikeF.frequency.setTargetAtTime(wet ? Math.max(surf[0], 9000) : surf[0], now, 0.15);
  const vol = (0.2 + 0.9 * sp) * surf[1] * (wet ? 1.3 : 1);
  if (AMB.bgT < now) AMB.bgT = now + 0.01;
  while (AMB.bgT < now + 0.12) {   // agenda um pouquinho à frente: grãos de 0,22–0,34 s que se sobrepõem
    const t = AMB.bgT, len = 0.22 + Math.random() * 0.12, r = rate * (0.94 + Math.random() * 0.12), s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = B; s.playbackRate.value = r;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (0.75 + Math.random() * 0.5), t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g); g.connect(AMB.bikeF); s.start(t, Math.random() * Math.max(0.01, B.duration - len * r - 0.02)); s.stop(t + len + 0.02);
    AMB.bgT += len * (0.38 + Math.random() * 0.12);
  }
}
function bikeBell() {   // campainha da bicicleta: trim-trim
  if (!AMB.ac || !AMB.on) return; const t = AMB.ac.currentTime + 0.01, f = 2650;
  for (let k = 0; k < 2; k++) { const tt = t + k * 0.16; for (const [m, a, dd] of [[1, 0.5, 0.9], [1.52, 0.25, 0.5], [2.02, 0.2, 0.4], [2.76, 0.12, 0.25]]) tone(tt, dd, [f * m * 1.002, f * m], a * 0.35, AMB.bus, { at: 0.002 }); }
  const N = window.__net; if (N && N.online && N.bell) N.bell();
  player.bellT = performance.now(); bxNoise(player.x, player.z, 13);
}
function ambInit() {
  if (AMB.ac) { if (AMB.ac.state === "suspended" && !document.hidden && AMB.ac.resume) AMB.ac.resume().catch(() => {}); return; }
  try { AMB.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const ac = AMB.ac, sr = ac.sampleRate;
  AMB.m = ac.createGain(); AMB.m.gain.value = AMB.on ? volGain() : 0;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -8; comp.knee.value = 4; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2; AMB.m.connect(comp); comp.connect(ac.destination);
  AMB.bus = ac.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(AMB.m);
  // reverberação de rua (casas, muros, morro): som de longe fica com cauda
  AMB.rev = ac.createConvolver(); AMB.rev.buffer = mkBuf(1.8, 2, (d, sr_) => { const lp = bqf('lp', 3500, 0.7, sr_); for (let i = 0; i < d.length; i++) d[i] = lp(rnd()) * Math.exp(-i / (0.38 * sr_)) * (i < 0.012 * sr_ ? 0 : 1); for (const e of [0.021, 0.034, 0.047, 0.071]) d[Math.floor(e * sr_ * (0.8 + Math.random() * 0.4))] += 2.5; });
  const rg = ac.createGain(); rg.gain.value = 0.55; AMB.rev.connect(rg); rg.connect(AMB.bus);
  // buffers de textura
  AMB.noise = mkBuf(3, 1, d => { for (let i = 0; i < d.length; i++) d[i] = rnd(); });
  AMB.brown = mkBuf(4, 1, d => { let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.02 * rnd()) / 1.02; d[i] = b; } });
  AMB.steps = { asfalto: mkSteps('asfalto'), calcada: mkSteps('calcada'), grama: mkSteps('grama'), terra: mkSteps('terra'), madeira: mkSteps('madeira'), agua: mkSteps('agua') }; loadSteps(); loadBike();
  AMB.tick = 0; AMB.tickBuf = mkBuf(0.02, 1, (d, sr_) => { const bp = bqf('bp', 3000, 2, sr_); for (let i = 0; i < d.length; i++) d[i] = (Math.sin(2 * Math.PI * 3300 * i / sr_) * 0.35 + Math.sin(2 * Math.PI * 1850 * i / sr_) * 0.3 * Math.exp(-i / (0.004 * sr_)) + bp(rnd()) * 0.5) * Math.exp(-i / (0.0022 * sr_)); });   // catraca do cubo: lingueta batendo + ressonância do cubo
  const loop = (buf, filt, f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = filt; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AMB.bus); s.start(0, Math.random() * 2); return { g, fl }; };
  AMB.hwy = loop(AMB.brown, 'lowpass', 220);     // a Dutra lá embaixo: um ronco grave e contínuo
  AMB.wind = loop(AMB.noise, 'bandpass', 1400, 0.4);   // vento nas folhas
  // chuva: duas gravações reais em loop (domínio público, CC0), tocadas com emenda suave; debaixo de telhado fica abafada
  AMB.rainG = ac.createGain(); AMB.rainG.gain.value = 0; AMB.rainF = ac.createBiquadFilter(); AMB.rainF.type = 'lowpass'; AMB.rainF.frequency.value = 9000; AMB.rainF.Q.value = 0.5;
  AMB.rainG.connect(AMB.rainF); AMB.rainF.connect(AMB.bus); AMB.rainP = [];
  loadSprite('sons/chuva-v1.mp3', 2, B => { AMB.rainBufs = B; });
  recLoad('sons/coruja-buraqueira-v1.mp3', buf => { AMB.owlBuf = buf; });   // coruja-buraqueira real: chiado + "quic-quic" de alarme
  recLoad('sons/pardal-v1.mp3', buf => { AMB.parBuf = buf; });   // pardal real: 10 trechos de piados
  recLoad('sons/bem-te-vi-v1.mp3', buf => { AMB.btvBuf = buf; });   // bem-te-vi real: 3 "bem-te-vi" + 3 sequências
  recLoad('sons/maritaca-v2.mp3', buf => { AMB.marBuf = buf; });   // maritacas: gravação real (se o arquivo existir)
  recLoad('sons/cachorros-v1.mp3', buf => { AMB.dogBuf = buf; });   // latidos reais (pequeno/médio, grande, de longe), rosnado e farejada
  recLoad('sons/canario-da-terra-v1.mp3', buf => {   // canto real do canário-da-terra: 5 frases
    const d = buf.getChannelData(0), sr = buf.sampleRate;
    AMB.canBufs = [[0.0, 4.7], [5.1, 4.45], [9.95, 2.5], [12.85, 3.2], [16.45, 1.7]].map(([o, l]) => { const a = Math.floor(o * sr), n = Math.min(d.length - a, Math.floor((l + 0.08) * sr)), x = AMB.ac.createBuffer(1, n, sr); x.getChannelData(0).set(d.subarray(a, a + n)); return x; });
  });
  // bicicleta do jogador
  AMB.tire = loop(AMB.brown, 'bandpass', 500, 0.6); AMB.tireHi = loop(AMB.noise, 'bandpass', 1800, 0.7); AMB.chain = loop(AMB.noise, 'bandpass', 2300, 1.4); AMB.bwind = loop(AMB.brown, 'lowpass', 350);
  AMB.bikeF = ac.createBiquadFilter(); AMB.bikeF.type = 'lowpass'; AMB.bikeF.frequency.value = 6000; AMB.bikeF.Q.value = 0.5; AMB.bikeF.connect(AMB.bus);
  // vozes para os carros mais próximos
  const re = new Float32Array(17), im = new Float32Array(17); [1, 0.85, 0.5, 0.7, 0.3, 0.42, 0.18, 0.26, 0.1, 0.14, 0.06, 0.09, 0.04, 0.05, 0.02, 0.03].forEach((a, i) => im[i + 1] = a);
  const wave = ac.createPeriodicWave(re, im);
  for (let k = 0; k < 4; k++) {
    const out = ac.createGain(); out.gain.value = 0; const air = ac.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 8000;
    const pan = ambPanner(ac), snd = ac.createGain(); snd.gain.value = 0.2;
    out.connect(air); if (pan) { air.connect(pan); pan.connect(AMB.bus); } else air.connect(AMB.bus); air.connect(snd); snd.connect(AMB.rev);
    const osc = ac.createOscillator(); osc.setPeriodicWave(wave); const eLP = ac.createBiquadFilter(); eLP.type = 'lowpass'; eLP.Q.value = 3; const eG = ac.createGain(); eG.gain.value = 0.5; osc.connect(eLP); eLP.connect(eG); eG.connect(out);
    const ns = ac.createBufferSource(); ns.buffer = AMB.noise; ns.loop = true; const nBP = ac.createBiquadFilter(); nBP.type = 'bandpass'; nBP.Q.value = 1.2; const am = ac.createGain(); am.gain.value = 0;
    const mod = ac.createOscillator(); const mg = ac.createGain(); mg.gain.value = 0.35; mod.connect(mg); mg.connect(am.gain); ns.connect(nBP); nBP.connect(am); am.connect(out);
    const ts = ac.createBufferSource(); ts.buffer = AMB.noise; ts.loop = true; const tBP = ac.createBiquadFilter(); tBP.type = 'bandpass'; tBP.frequency.value = 800; tBP.Q.value = 0.6; const tG = ac.createGain(); tG.gain.value = 0; ts.connect(tBP); tBP.connect(tG); tG.connect(out);
    osc.start(); mod.start(); ns.start(0, Math.random() * 2); ts.start(0, Math.random() * 2);
    AMB.cars.push({ out, air, pan, osc, eLP, eG, nBP, am, mod, tBP, tG, car: null, d: 0, v: 0 });
  }
  { // ônibus: motor diesel grave (6 cilindros), batida de válvula e pneu largo
    const re2 = new Float32Array(25), im2 = new Float32Array(25); [1, 0.9, 0.75, 0.6, 0.7, 0.45, 0.35, 0.5, 0.25, 0.2, 0.3, 0.15, 0.12, 0.18, 0.08, 0.06, 0.1, 0.05, 0.04, 0.06, 0.03, 0.02, 0.03, 0.02].forEach((a, i) => im2[i + 1] = a);
    const out = ac.createGain(); out.gain.value = 0; const air = ac.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 6000;
    const pan = ambPanner(ac), snd = ac.createGain(); snd.gain.value = 0.25;
    out.connect(air); if (pan) { air.connect(pan); pan.connect(AMB.bus); } else air.connect(AMB.bus); air.connect(snd); snd.connect(AMB.rev);
    const osc = ac.createOscillator(); osc.setPeriodicWave(ac.createPeriodicWave(re2, im2)); const eLP = ac.createBiquadFilter(); eLP.type = 'lowpass'; eLP.Q.value = 2; const eG = ac.createGain(); eG.gain.value = 0.6; osc.connect(eLP); eLP.connect(eG); eG.connect(out);
    const ns = ac.createBufferSource(); ns.buffer = AMB.noise; ns.loop = true; const nBP = ac.createBiquadFilter(); nBP.type = 'bandpass'; nBP.Q.value = 1.6; const am = ac.createGain(); am.gain.value = 0;
    const mod = ac.createOscillator(); const mg = ac.createGain(); mg.gain.value = 0.5; mod.connect(mg); mg.connect(am.gain); ns.connect(nBP); nBP.connect(am); am.connect(out);
    const ts = ac.createBufferSource(); ts.buffer = AMB.brown || AMB.noise; ts.loop = true; const tBP = ac.createBiquadFilter(); tBP.type = 'bandpass'; tBP.frequency.value = 450; tBP.Q.value = 0.7; const tG = ac.createGain(); tG.gain.value = 0; ts.connect(tBP); tBP.connect(tG); tG.connect(out);
    osc.start(); mod.start(); ns.start(0, Math.random() * 2); ts.start(0, Math.random() * 2);
    AMB.busV = { out, air, pan, osc, eLP, eG, nBP, am, mod, tBP, tG, rpm: 650, d: 0, v: 0 };
  }
  const now = ac.currentTime; AMB.nx = { dog: now + 8 + Math.random() * 15, cig: now + 3, cri: [now + 1, now + 1.7, now + 2.6, now + 3.1], bird: now + 1, owl: now + 30, frog: now + 5, flock: now + 40 + Math.random() * 60 };
}
window.__wx = WX; window.__amb = AMB;
addEventListener('pointerdown', ambInit, { passive: true }); addEventListener('keydown', ambInit);
document.addEventListener('visibilitychange', () => { if (!AMB.ac) return; if (document.hidden) AMB.ac.suspend(); else AMB.ac.resume(); });
function ambSet(on) { AMB.on = !!on; lsSet('mdc_amb', on ? 1 : 0); if (AMB.m) AMB.m.gain.setTargetAtTime(on ? volGain() : 0, AMB.ac.currentTime, 0.1); }
function volSet(v) { VOL = Math.max(0, Math.min(1, v)); lsSet('mdc_vol', VOL); if (AMB.m) AMB.m.gain.setTargetAtTime(AMB.on ? volGain() : 0, AMB.ac.currentTime, 0.05); }
// saída de um som num lugar do mundo (distância → volume, abafado, mais eco; lado → esquerda/direita)
// ---- som 3D: cada som sai de um ponto do mundo (HRTF: dá para saber se vem da esquerda, da direita, da frente ou de trás) ----
const LIS = { x: 0, y: 0, z: 0 };
function ambPanner(ac) {
  const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0;   // a distância já é tratada no volume e no filtro
  p.coneInnerAngle = 360; p.coneOuterAngle = 360; return p;
}
// ---- motor de portão automático: estalo do relé ao ligar, zumbido do motor com a engrenagem chiando e a corrente/cremalheira
//      batendo enquanto o portão anda; desacelera e dá a batida do fim de curso quando para
const GMOT = new Map(); window.__gmot = GMOT;
let GMOT_NOISE = null;
function gateMotor(key, x, z, y, open, kind) {
  let S = GMOT.get(key); if (!S) { GMOT.set(key, S = { last: open, nd: null, still: 0 }); return; }
  const moving = Math.abs(open - S.last) > 2e-5; S.last = open;
  const ac = AMB.ac; if (!ac || !AMB.bus) return;
  const now = ac.currentTime, dist = Math.hypot(x - LIS.x, z - LIS.z), vol = 0.55 * 14 / (14 + dist);
  if (moving && !S.nd && dist < 60) {
    if (!GMOT_NOISE) { GMOT_NOISE = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = GMOT_NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const sw = kind === 'abrir', f0 = sw ? 58 : 72;   // portão de abrir (pivotante) tem motor mais grave e sem corrente
    const out = ac.createGain(), lp = ac.createBiquadFilter(), p = ambPanner(ac), rs = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 5200 / (1 + dist / 30)); out.gain.value = 0.0001;
    out.connect(lp); lp.connect(p); p.connect(AMB.bus); lp.connect(rs); rs.gain.value = Math.min(0.5, 0.1 + dist / 120); rs.connect(AMB.rev); panSet(p, x, y, z);
    const mk = (type, f, g) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * 0.7, now); o.frequency.exponentialRampToValueAtTime(f, now + 0.45); gg.gain.value = g; o.connect(gg); gg.connect(out); o.start(now); return o; };
    const oscs = [mk('sawtooth', f0, 0.32), mk('square', f0 * 2, 0.08), mk('triangle', sw ? 380 : 610, 0.05)];
    { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6.5; lg.gain.value = sw ? 8 : 14; l.connect(lg); lg.connect(oscs[2].frequency); l.start(now); oscs.push(l); }   // engrenagem chiando
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(), am = ac.createOscillator(), amg = ac.createGain();
    n.buffer = GMOT_NOISE; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = sw ? 900 : 2300; bp.Q.value = 1.4; ng.gain.value = sw ? 0.05 : 0.12;
    am.frequency.value = sw ? 9 : 17; amg.gain.value = ng.gain.value * 0.8; am.connect(amg); amg.connect(ng.gain);   // dentes da cremalheira / corrente
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(now); am.start(now); oscs.push(n, am);
    out.gain.setValueAtTime(0.0001, now + 0.06); out.gain.exponentialRampToValueAtTime(vol, now + 0.35);
    tone(now, 0.018, [2400, 1800], 0.12 * vol / 0.55 + 0.01, p, { type: 'square' });   // estalo do relé
    S.nd = { out, p, lp, rs, oscs }; S.still = 0;
  }
  if (!S.nd) return;
  panSet(S.nd.p, x, y, z, now);
  if (moving) { S.still = 0; S.nd.out.gain.setTargetAtTime(vol, now, 0.1); S.nd.lp.frequency.setTargetAtTime(Math.max(900, 5200 / (1 + dist / 30)), now, 0.1); return; }
  if ((S.still += 1) < 4) return;   // alguns quadros parado: desliga
  const nd = S.nd; S.nd = null;
  nd.out.gain.cancelScheduledValues(now); nd.out.gain.setValueAtTime(Math.max(0.0001, nd.out.gain.value), now); nd.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  for (const o of nd.oscs) { if (o.frequency) o.frequency.setTargetAtTime(o.frequency.value * 0.6, now, 0.12); try { o.stop(now + 0.35); } catch (e) {} }
  if (open < 0.02 || open > 0.98) tone(now + 0.02, 0.14, [95, 60], 0.35 * vol / 0.55 + 0.02, nd.p, { type: 'sine' });   // batida do fim de curso
  setTimeout(() => { try { nd.out.disconnect(); nd.rs.disconnect(); } catch (e) {} }, 800);
}
function panSet(p, x, y, z, now) {
  if (p.positionX) { if (now !== undefined) { p.positionX.setTargetAtTime(x, now, 0.03); p.positionY.setTargetAtTime(y, now, 0.03); p.positionZ.setTargetAtTime(z, now, 0.03); } else { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } }
  else p.setPosition(x, y, z);
}
let CAM_EYE = null;
function ambListener(now) {   // o "ouvido" fica no jogador (altura da cabeça), virado para onde a câmera olha
  const ac = AMB.ac, L = ac.listener, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  if (CAM_EYE) { LIS.x = CAM_EYE[0]; LIS.z = CAM_EYE[2]; LIS.y = CAM_EYE[1]; }   // o ouvido fica na câmera: o som vem de onde a coisa aparece na tela
  else { LIS.x = player.x; LIS.z = player.z; LIS.y = floorAt(player.x, player.z) + 1.6; }
  if (L.positionX) { L.positionX.setTargetAtTime(LIS.x, now, 0.02); L.positionY.setTargetAtTime(LIS.y, now, 0.02); L.positionZ.setTargetAtTime(LIS.z, now, 0.02);
    L.forwardX.setTargetAtTime(fx, now, 0.02); L.forwardY.setTargetAtTime(0, now, 0.02); L.forwardZ.setTargetAtTime(fz, now, 0.02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(LIS.x, LIS.y, LIS.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
}
// pan: número (-1 esquerda .. 1 direita, para sons sem lugar certo) ou ponto do mundo {x, z, y?} (ambPanOf)
function ambAt(dist, pan, vol) {
  const ac = AMB.ac, g = ac.createGain(), lp = ac.createBiquadFilter(), s = ac.createGain();
  g.gain.value = vol * 14 / (14 + dist); lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 16000 / (1 + dist / 35)); s.gain.value = Math.min(0.9, 0.15 + dist / 120);
  g.connect(lp);
  let px, py, pz;
  if (pan && typeof pan === 'object') { px = pan.x; pz = pan.z; py = pan.y !== undefined ? pan.y : LIS.y; }
  else {   // sem lugar: um ponto na direção indicada (esquerda/direita), às vezes atrás
    const sd = Math.max(-1, Math.min(1, pan || 0)), back = Math.random() < 0.35 ? -1 : 1, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = -fz, rz = fx, d = Math.max(3, dist), fw = Math.sqrt(Math.max(0, 1 - sd * sd)) * back;
    px = LIS.x + (rx * sd + fx * fw) * d; pz = LIS.z + (rz * sd + fz * fw) * d; py = LIS.y + 1; }
  const p = ambPanner(ac); panSet(p, px, py, pz); lp.connect(p); p.connect(AMB.bus);
  lp.connect(s); s.connect(AMB.rev); g._pan = p; g._rev = s; return g;
}
function ambRand(dmin, dmax, vol) { return ambAt(dmin + Math.random() * (dmax - dmin), Math.random() * 1.8 - 0.9, vol); }
function ambPanOf(x, z, y) { return { x, z, y }; }
// tom com contorno de frequência (pássaros, grilos, sino)
function tone(t, dur, fs, vol, out, o) {
  o = o || {}; const ac = AMB.ac, osc = ac.createOscillator(), g = ac.createGain(); osc.type = o.type || 'sine';
  if (fs.length === 1) osc.frequency.setValueAtTime(fs[0], t); else { osc.frequency.setValueAtTime(fs[0], t); for (let i = 1; i < fs.length; i++) osc.frequency.linearRampToValueAtTime(fs[i], t + dur * i / (fs.length - 1)); }
  const at = o.at || 0.008; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); if (o.hold) g.gain.setValueAtTime(vol, t + dur * o.hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  if (o.fm) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.fm[0]; lg.gain.value = o.fm[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + dur + 0.05);
  if (o.h2) { const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.frequency.setValueAtTime(fs[0] * 2, t); for (let i = 1; i < fs.length; i++) o2.frequency.linearRampToValueAtTime(fs[i] * 2, t + dur * i / (fs.length - 1)); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(vol * o.h2, t + at); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + dur + 0.05); }
}
function play(buf, t, vol, out, rate) { const ac = AMB.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(out || AMB.bus); s.start(t); }
// ---- pássaros do bairro ----
const BIRDS = {
  bemtevi(t, out, agit) {   // "bem-te-viiii": gravação real (o canto clássico; às vezes uma sequência; agitado ao voar)
    if (AMB.btvBuf) { const S = BTV_SEGS, i = agit ? 3 + Math.floor(Math.random() * 3) : Math.random() < 0.8 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2); return recPlay(AMB.btvBuf, t, out, S[i][0], S[i][1], 0.95); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  sabia(t, out) {   // sabiá-laranjeira: frases de flauta, cada vez um pouco diferente
    const sc = [1750, 1960, 2200, 2470, 2620, 2940, 3300], n = 4 + Math.floor(Math.random() * 5); let tt = t;
    for (let i = 0; i < n; i++) { const f = sc[Math.floor(Math.random() * sc.length)], d = 0.08 + Math.random() * 0.17, gl = (Math.random() - 0.5) * 500;
      tone(tt, d, [f, f + gl * 0.4, f + gl], 0.35 + Math.random() * 0.2, out, { h2: 0.07, vib: [28, 25], at: 0.015, hold: 0.5 }); tt += d + 0.03 + Math.random() * 0.08; }
    return tt - t;
  },
  rolinha(t, out) {   // rolinha: "fogo-pagou" grave e macio
    const f = 480 + Math.random() * 80;
    for (let k = 0; k < 3; k++) { const b = t + k * 1.1; tone(b, 0.22, [f * 0.95, f, f * 0.96], 0.5, out, { at: 0.06, h2: 0.05 }); tone(b + 0.3, 0.16, [f * 0.9, f * 0.92], 0.4, out, { at: 0.04 }); tone(b + 0.52, 0.32, [f * 1.02, f, f * 0.9], 0.45, out, { at: 0.06 }); }
    return 3.3;
  },
  pardal(t, out) {   // pardal: gravação real (um dos 10 trechos de piados, sorteado)
    if (AMB.parBuf) { const [o, d] = PARDAL_SEGS[Math.floor(Math.random() * PARDAL_SEGS.length)]; return recPlay(AMB.parBuf, t, out, o, d, 0.9); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  corruira(t, out) {   // corruíra: trinado rápido e alegre
    let tt = t; const f = 3800 + Math.random() * 1200, n = 10 + Math.floor(Math.random() * 10);
    for (let i = 0; i < n; i++) { const ff = f * (1 - i * 0.012); tone(tt, 0.035, [ff * 1.2, ff * 0.8], 0.28, out, { at: 0.003 }); tt += 0.05; }
    tone(tt + 0.05, 0.18, [f * 0.7, f * 0.95, f * 0.75], 0.3, out, { at: 0.01 });
    return tt - t + 0.25;
  },
  queroquero(t, out) {   // quero-quero no campo
    const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(t + i * 0.2, 0.13, [3000, 2700, 2500], 0.45, out, { h2: 0.5, fm: [180, 220], at: 0.005 });
    return n * 0.2;
  },
  pombo(t, out) {   // pombo: arrulho grave "rru-ru-ruuu"
    const f = 330 + Math.random() * 40;
    tone(t, 0.22, [f * 0.9, f, f * 0.95], 0.5, out, { at: 0.05, fm: [32, 25], h2: 0.25 });
    tone(t + 0.3, 0.14, [f * 1.05, f * 0.98], 0.4, out, { at: 0.03, fm: [32, 20], h2: 0.2 });
    tone(t + 0.5, 0.6, [f * 0.92, f * 1.08, f * 1.0, f * 0.85], 0.55, out, { at: 0.08, fm: [30, 30], h2: 0.25, hold: 0.5 });
    return 1.2;
  },
  canario(t, out) {   // canário-da-terra: gravação real (uma das frases, sorteada)
    if (AMB.canBufs && AMB.canBufs.length) { const buf = AMB.canBufs[Math.floor(Math.random() * AMB.canBufs.length)], src = AMB.ac.createBufferSource(), g = AMB.ac.createGain();
      src.buffer = buf; src.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = 0.9; src.connect(g); g.connect(out); src.start(t); return buf.duration; }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  buraqueira(t, out) {   // coruja-buraqueira: gravação real (o chiado, alguns "quic" ou os dois)
    if (AMB.owlBuf) { const [o, d] = [[0.05, 0.6], [0.67, 0.75], [0.05, 1.45]][Math.floor(Math.random() * 3)]; return recPlay(AMB.owlBuf, t, out, o, d, 0.95); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  buraqueiraAlarme(t, out) {   // alarme quando foge: "quic-quic-quic" agitado (gravação real)
    if (AMB.owlBuf) return recPlay(AMB.owlBuf, t, out, 0.67, 2.2 + Math.random() * 1.2, 1);
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  morcego(t, out) {   // morcego: chiadinhos agudos bem baixinhos
    const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(t + i * 0.07, 0.025, [11500, 9000], 0.12, out, { at: 0.002 }); return n * 0.07;
  },
  sarue(t, out) {   // saruê assustado: chiado (bufo) e o farfalhar correndo
    const ac = AMB.ac; for (const [d, f, v, q] of [[0, 2600, 0.5, 1.5], [0.35, 2200, 0.35, 1.2]]) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3); s.connect(bp); bp.connect(g); g.connect(out); s.start(t + d, Math.random()); s.stop(t + d + 0.35); }
    for (let i = 0; i < 10; i++) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), tt = t + 0.6 + i * 0.09 + Math.random() * 0.04; s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1500 + Math.random() * 1500; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.18, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07); s.connect(bp); bp.connect(g); g.connect(out); s.start(tt, Math.random()); s.stop(tt + 0.08); }
    return 1.5;
  },
  asas(t, out, big, n) {   // bater de asas ao levantar voo (pombo: palmas fortes das asas; passarinho: frrr curtinho)
    const ac = AMB.ac, k = Math.min(4, n || 1);
    for (let b = 0; b < k; b++) { const t0 = t + b * 0.12 + Math.random() * 0.05, beats = big > 0.8 ? 9 : 6, per = big > 0.8 ? 0.085 : 0.05;
      for (let i = 0; i < beats; i++) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), tt = t0 + i * per; s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = big > 0.8 ? 900 : 2200; bp.Q.value = 0.9;
        const v = (big > 0.8 ? 0.45 : 0.22) * (1 - i / beats * 0.6) * (i < 2 && big > 0.8 ? 1.5 : 1); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + per * 0.8);
        s.connect(bp); bp.connect(g); g.connect(out); s.start(tt, Math.random() * 2); s.stop(tt + per); } }
    return 1;
  },
  maritaca(t, out) { tone(t, 0.18 + Math.random() * 0.1, [2600, 2900, 2300], 0.4, out, { type: 'sawtooth', fm: [520 + Math.random() * 200, 900], at: 0.01 }); return 0.3; },
  coruja(t, out) { tone(t, 0.18, [380, 410], 0.5, out, { at: 0.04 }); tone(t + 0.35, 0.5, [400, 430, 360], 0.55, out, { at: 0.06, hold: 0.5 }); return 0.9; },
};
function birdFlock(t) {   // bando de maritacas passando por cima, de um lado para o outro
  const ac = AMB.ac, dir = Math.random() < 0.5 ? 1 : -1, dur = 5 + Math.random() * 3, n = 14 + Math.floor(Math.random() * 12);
  for (let i = 0; i < n; i++) { const u = Math.random(), tt = t + u * dur, out = ambAt(25 + Math.abs(u - 0.5) * 80, dir * (u * 2 - 1), 0.5); BIRDS.maritaca(tt, out); }
}
function ambCampo() { const c = PLACES.find(p => p.n === 'Campo de futebol'); return c ? Math.hypot(c.x - player.x, c.z - player.z) : 999; }
const DOG_VOZ = { yorkie: [880, 0.09, 1.6], yorkieRoupa: [940, 0.09, 1.6], beagle: [560, 0.14, 1.2], pitbull: [400, 0.15, 1.0], bull: [430, 0.15, 1.0], labrador: [340, 0.17, 0.9], golden: [360, 0.17, 0.9], pastor: [310, 0.18, 0.85] };   // altura, duração do "au", tamanho do formante
function sndDog(t, o) {   // latido: de um cachorro do bairro (o) ou, sem ele, de algum cachorro longe
  o = o || {};
  if (AMB.dogBuf) {   // gravação real
    const n = o.n || 1 + Math.floor(Math.random() * 3), out = o.out || ambAt(o.d !== undefined ? o.d : 50 + Math.random() * 120, Math.random() * 1.8 - 0.9, 1.6);
    const V = o.v, size = !V ? 'far' : V[0] > 700 ? 'p' : V[0] > 380 ? 'm' : 'g', base = size === 'p' ? 1.5 + Math.random() * 0.12 : size === 'm' ? 0.98 + Math.random() * 0.1 : size === 'g' ? 0.95 + Math.random() * 0.08 : 0.9 + Math.random() * 0.2;
    if (size === 'm' && n >= 3 && Math.random() < 0.4) { dogPlay('serie', t, out, base, 1); return; }
    let tt = t; for (let i = 0; i < n; i++) { const r = base * (0.97 + Math.random() * 0.06); tt += dogPlay(size === 'g' ? 'big' : size === 'far' ? 'far' : 'med', tt, out, r, size === 'p' ? 0.8 : 1) + 0.08 + Math.random() * (size === 'g' ? 0.35 : 0.2); }
    return; }
  const ac = AMB.ac, d = o.d !== undefined ? o.d : 50 + Math.random() * 120, out = o.out || ambAt(d, Math.random() * 1.8 - 0.9, 1.4), n = o.n || 1 + Math.floor(Math.random() * 4), V = o.v || [380 + Math.random() * 250, 0.15, 1], f = V[0] * (0.95 + Math.random() * 0.1), L = V[1], fm = V[2];
  for (let i = 0; i < n; i++) {
    const tt = t + i * (L * 1.6 + 0.04 + Math.random() * 0.15), o = ac.createOscillator(), src = ac.createGain(), F1 = ac.createBiquadFilter(), F2 = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.25, tt); o.frequency.exponentialRampToValueAtTime(f * 0.7, tt + L * 0.85);
    F1.type = 'bandpass'; F1.frequency.value = (650 + Math.random() * 200) * fm; F1.Q.value = 3; F2.type = 'bandpass'; F2.frequency.value = (1500 + Math.random() * 400) * fm; F2.Q.value = 4;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(1, tt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tt + L);
    o.connect(src); src.connect(F1); src.connect(F2); F1.connect(g); F2.connect(g); g.connect(out); o.start(tt); o.stop(tt + L + 0.05);
    const ns = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); ns.buffer = AMB.noise; nf.type = 'bandpass'; nf.frequency.value = 1100; nf.Q.value = 1;
    ng.gain.setValueAtTime(0.0001, tt); ng.gain.exponentialRampToValueAtTime(0.25, tt + 0.006); ng.gain.exponentialRampToValueAtTime(0.0001, tt + 0.1); ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(tt, Math.random() * 2); ns.stop(tt + 0.12);
  }
}
function sndGanido(t, out, V) {   // chorinho feliz / ofegante quando ganha carinho
  const ac = AMB.ac, f = V[0] * 1.6;
  for (let i = 0; i < 2; i++) { const tt = t + i * 0.35, o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter(); o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.3, tt); o.frequency.linearRampToValueAtTime(f * 1.6, tt + 0.12); o.frequency.exponentialRampToValueAtTime(f, tt + 0.3); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3); o.connect(bp); bp.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.32); }
  for (let i = 0; i < 4; i++) { const tt = t + 0.8 + i * 0.22, ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); ns.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;   // ofegante
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.18, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.15); ns.connect(bp); bp.connect(g); g.connect(out); ns.start(tt, Math.random() * 2); ns.stop(tt + 0.17); }
}
// cachorros do bairro: latem quando alguém chega perto do quintal, de vez em quando sozinhos, e choram de alegria no carinho
// boca do cachorro (um pouco à frente do corpo, na altura da cabeça) e um som que fica preso a ela
function dogMouth(d) { const small = /yorkie/.test(d.kind || ''), big = /pastor|pitbull|bull|labrador/.test(d.kind || ''), f = small ? 0.22 : big ? 0.45 : 0.35, a = d.a + (d.look || 0) * 0.5;
  return { x: d.x + Math.cos(a) * f, z: d.z + Math.sin(a) * f, y: floorAt(d.x, d.z) + (small ? 0.25 : big ? 0.55 : 0.42) }; }
function dogOut(d, now, dist, vol) { const o = ambAt(dist, dogMouth(d), vol); if (o._pan) { (d.pans || (d.pans = [])).push({ p: o._pan, t: now + 3.5 }); if (o._rev) o._rev.gain.value *= 0.6; } return o; }
function dogsSnd(now) {
  const list = BEAGLE.d && !DOGS.includes(BEAGLE.d) ? DOGS.concat([BEAGLE.d]) : DOGS;   // inclui a Pantufa (beagle que passeia)
  const t0 = AMB.ac.currentTime;
  for (const d of list) {
    if (d.pans && d.pans.length) { const m = dogMouth(d); d.pans = d.pans.filter(q => q.t > now); for (const q of d.pans) panSet(q.p, m.x, m.y, m.z, t0); }   // o som acompanha a boca enquanto ele late e corre
    const dist = Math.hypot(d.x - player.x, d.z - player.z); if (dist > 60) { d.nearP = false; continue; }
    const V = DOG_VOZ[d.kind || (d === BEAGLE.d ? 'beagle' : '')] || DOG_VOZ.labrador, pos = ambPanOf(d.x, d.z, floorAt(d.x, d.z) + 0.5), vol = 1.3 * Math.max(0, 1 - dist / 60);
    const close = dist < 7 && !player.onBus;
    if (d.thump) { if (now > (d.nxW || 0)) { if (AMB.dogBuf) { dogPlay('fareja', now, dogOut(d, now, dist, vol * 2.2), V[0] > 700 ? 1.3 : 1, 1, 2.2); d.nxW = now + 2.6 + Math.random() * 1.5; } else { sndGanido(now, dogOut(d, now, dist, vol), V); d.nxW = now + 2.5 + Math.random() * 2; } } d.nearP = close; continue; }
    if (AMB.dogBuf && d.sniff && dist < 15 && now > (d.nxS || 0)) { dogPlay('fareja', now, dogOut(d, now, dist, vol * 2), 1.1, 1, 1.6); d.nxS = now + 3 + Math.random() * 3; }   // farejando o chão
    if (AMB.dogBuf && dist < 2.6 && !player.onBus && /pitbull|bull|pastor/.test(d.kind || '') && now > (d.nxR || 0)) { dogPlay('rosna', now, dogOut(d, now, dist, vol), d.kind === 'pastor' ? 0.92 : 1, 1); d.nxR = now + 6 + Math.random() * 6; d.nxB = Math.max(d.nxB || 0, now + 1.5); }   // chegou muito perto: rosna antes de latir
    if (d.excite && dist < 45 && now > (d.nxB || 0)) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 2 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 1.3 + Math.random() * 0.9; if (dist < 30) floatTxt(d.x, floorAt(d.x, d.z) + 1.0, d.z, 'AU! AU!', 1.0, 'au'); bxNoise(d.x, d.z, 11); d.nearP = close; continue; }   // correndo atrás da bicicleta / do carro
    if (close && !d.nearP && now > (d.nxB || 0)) { sndDog(now + Math.random() * 0.3, { d: dist, out: dogOut(d, now, dist, vol), n: 3 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 6 + Math.random() * 6; }   // chegou perto: late
    else if (close && now > (d.nxB || 0) && Math.random() < 0.3) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 1 + Math.floor(Math.random() * 2), v: V }); d.nxB = now + 4 + Math.random() * 6; }
    else if (!close && now > (d.nxB || 0) && Math.random() < 0.004) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 1 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 15 + Math.random() * 25; }   // late sozinho de vez em quando
    d.nearP = close;
  }
}
function sndCigarra(t) {   // cigarra: chiado pulsado que cresce e morre descendo
  const ac = AMB.ac, dur = 6 + Math.random() * 5, out = ambRand(20, 60, 0.4), ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), bp2 = ac.createBiquadFilter(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
  const f = 4300 + Math.random() * 1200; ns.buffer = AMB.noise; ns.loop = true; bp.type = 'bandpass'; bp.Q.value = 9; bp2.type = 'bandpass'; bp2.Q.value = 9;
  bp.frequency.setValueAtTime(f * 0.9, t); bp.frequency.linearRampToValueAtTime(f, t + dur * 0.4); bp.frequency.setValueAtTime(f, t + dur * 0.8); bp.frequency.linearRampToValueAtTime(f * 0.7, t + dur);
  bp2.frequency.value = f; lfo.type = 'square'; lfo.frequency.setValueAtTime(140, t); lfo.frequency.linearRampToValueAtTime(220, t + dur * 0.5); lfo.frequency.linearRampToValueAtTime(90, t + dur);
  lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 2); g.gain.exponentialRampToValueAtTime(1, t + dur * 0.6); g.gain.setValueAtTime(1, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  ns.connect(bp); bp.connect(bp2); bp2.connect(am); am.connect(g); g.connect(out); ns.start(t, Math.random() * 2); lfo.start(t); ns.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
}
function sndGrilo(t, i) { const out = ambAt(6 + i * 7, [-0.8, -0.2, 0.5, 0.9][i], 0.12), f = 4300 + i * 260; for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) tone(t + c * (0.5 + Math.random() * 0.1) + k * 0.045, 0.028, [f], 0.5, out, { at: 0.004 }); }
function sndSapo(t) { const ac = AMB.ac, lk = LAKE ? LAKE.pts.reduce((a, p) => [a[0] + p[0] / LAKE.pts.length, a[1] + p[1] / LAKE.pts.length], [0, 0]) : null; if (!lk) return; const d = Math.hypot(lk[0] - player.x, lk[1] - player.z); if (d > 220) return;
  const out = ambAt(d + 5, ambPanOf(lk[0], lk[1]), 0.6), n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) { const tt = t + i * 0.45, o = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 140 + Math.random() * 60; bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 2; l.type = 'square'; l.frequency.value = 18 + Math.random() * 8; lg.gain.value = 0.5; g.gain.value = 0; l.connect(lg); lg.connect(g.gain);
    const e = ac.createGain(); e.gain.setValueAtTime(0.0001, tt); e.gain.exponentialRampToValueAtTime(1, tt + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3);
    o.connect(bp); bp.connect(g); g.connect(e); e.connect(out); o.start(tt); l.start(tt); o.stop(tt + 0.35); l.stop(tt + 0.35); } }
function sndSino(t, vol, n) {   // sino de bronze: batida metálica + parciais desafinadas com cauda longa
  const ig = PLACES.find(p => p.n === 'Igreja'), d = ig ? Math.hypot(ig.x - player.x, ig.z - player.z) : 300, out = ambAt(d, ig ? ambPanOf(ig.x, ig.z) : 0, vol);
  const P = [[0.5, 0.9, 6], [1, 0.7, 4.5], [1.19, 0.5, 3], [1.5, 0.35, 2.4], [2, 0.35, 2], [2.52, 0.2, 1.4], [2.98, 0.15, 1.1], [4.1, 0.08, 0.7]], f = 236;
  for (let k = 0; k < n; k++) { const tt = t + k * 2.6; for (const [m, a, dd] of P) tone(tt, dd, [f * m * 1.003, f * m], a, out, { at: 0.004 }); grains_live(tt, out); }
}
function grains_live(t, out) { const ac = AMB.ac, s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; hp.type = 'highpass'; hp.frequency.value = 3000; g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); s.connect(hp); hp.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.05); }
// ---- chão embaixo do pé ----
function surfKind(x, z) {
  if (WX.wet > 0.35 && WX.puddles) for (const p of WX.puddles) if (Math.abs(p.x - x) < 1.2 && Math.abs(p.z - z) < 1.2) return 'agua';
  const s = surfAt(x, z), f = floorAt(x, z); if (f > s + 0.08) return 'madeira';
  const r = roadSurf(x, z); if (r && r.e <= 0) return r.foot ? 'terra' : r.ec <= 0 ? 'asfalto' : 'calcada';
  return 'grama';
}
function ambSteps(now, dt) {
  const ac = AMB.ac;
  if (!player.car && !player.sit) {
    const idx = Math.floor(((player.walk || 0) - Math.PI / 2) / Math.PI);   // pé no chão quando a perna está mais à frente
    if (idx !== AMB.step) { if (AMB.step >= 0 && player.speed > 0.6 && !(player.jy > 0)) { const k = surfKind(player.x, player.z), run = player.speed > 6, L = AMB.steps[k];
        for (const [Ls, v] of stepLayers(k)) play(Ls[Math.floor(Math.random() * Ls.length)], now, v * (run ? 1.45 : 1), AMB.bus, (run ? 1.04 : 0.94) + Math.random() * 0.1); }
      AMB.step = idx; }
    if ((player.land || 0) > AMB.land + 0.05) { const k = surfKind(player.x, player.z); for (const [Ls, v] of stepLayers(k)) { play(Ls[0], now, v * 1.7, AMB.bus, 0.85); play(Ls[Ls.length - 1], now + 0.03, v * 1.2, AMB.bus, 0.9); } }
  }
  AMB.land = player.land || 0;
  // bicicleta: zumbido do pneu, vento nos ouvidos, corrente ao pedalar, catraca na banguela, freio, tranco no meio-fio
  const v = player.car ? Math.abs(player.cv) : 0, dv = (v - AMB.cv) / Math.max(dt, 0.001); AMB.cv = v;
  const k = player.car ? surfKind(player.x, player.z) : 'asfalto', rough = k === 'grama' || k === 'terra';
  const sp = Math.min(1, v / 9);
  AMB.tire.fl.frequency.setTargetAtTime(rough ? 700 : 250 + v * 35, now, 0.1);
  AMB.tire.g.gain.setTargetAtTime(player.car ? sp * (rough ? 0.5 : 0.32) * (AMB.bikeBuf ? 0.45 : 1) : 0, now, 0.08);
  AMB.tireHi.fl.frequency.setTargetAtTime(rough ? 2600 : 1200 + v * 80, now, 0.1);
  AMB.tireHi.g.gain.setTargetAtTime(player.car && !AMB.bikeBuf ? Math.pow(sp, 1.5) * (rough ? 0.09 : (WX.wet > 0.3 ? 0.08 : 0.025)) : 0, now, 0.08);
  bikeGrains(now, v, k);
  AMB.bwind.g.gain.setTargetAtTime(player.car ? Math.min(0.25, Math.pow(v / 16, 2) * 0.25) : 0, now, 0.15);
  const ped = player.car && dv > 0.2 && v > 0.5, pc = Math.abs(Math.sin(player.ped || 0));
  AMB.chain.g.gain.setTargetAtTime(ped ? (0.006 + v * 0.0015) * (0.5 + 0.5 * pc) : 0, now, 0.04);
  if (player.car && !ped && v > 0.8) { AMB.tick += dt * v / 2.1 * 24; while (AMB.tick >= 1) { AMB.tick -= 1; play(AMB.tickBuf, now + Math.random() * dt, 0.035 + Math.random() * 0.015, AMB.bus, 0.96 + Math.random() * 0.08); } } else AMB.tick = 0;
  if (player.car && dv < -4 && v > 2.5 && !AMB.brake) { AMB.brake = 1; tone(now, 0.45, [2350, 2450, 2300], 0.02, AMB.bus, { vib: [9, 30], at: 0.06 }); setTimeout(() => AMB.brake = 0, 700); }
  const fl = floorAt(player.x, player.z);
  if (player.car && v > 1.2 && AMB.fl !== undefined && Math.abs(fl - AMB.fl) > 0.09 && AMB.steps.madeira) { play(AMB.steps.madeira[0], now, 0.35, AMB.bus, 0.7); ambNoiseHit(now + 0.01, 0.06); }   // meio-fio / degrau
  AMB.fl = fl;
}
function ambNoiseHit(t, vol) { const ac = AMB.ac, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); s.connect(bp); bp.connect(g); g.connect(AMB.bus); s.start(t, Math.random() * 2); s.stop(t + 0.15); }
// ---- carros do jogo: motor com marcha, pneu no asfalto, Doppler, distância ----
function ambCars(now, dt) {
  const near = traffic.filter(c => !c.off).map(c => ({ c, d: Math.hypot(c.x - player.x, c.z - player.z) })).filter(o => o.d < 90).sort((a, b) => a.d - b.d).slice(0, AMB.cars.length);
  for (const V of AMB.cars) if (V.car && !near.some(o => o.c === V.car)) { V.car = null; V.out.gain.setTargetAtTime(0, now, 0.25); }
  for (const o of near) { let V = AMB.cars.find(V => V.car === o.c); if (!V) { V = AMB.cars.find(V => !V.car); if (!V) continue; V.car = o.c; V.d = o.d; V.v = o.c.v; V.rpm = 900; }
    const c = o.c, vr = (o.d - V.d) / Math.max(dt, 0.001), dop = Math.max(0.8, Math.min(1.25, 343 / (343 + vr))), acc = (c.v - V.v) / Math.max(dt, 0.001); V.d = o.d; V.v = c.v;
    const G = [0, 4.5, 9, 14, 30], v = Math.max(0, c.v); let gi = 0; while (gi < 3 && v > G[gi + 1]) gi++;
    const rpmT = v < 0.4 ? 850 : 1100 + 2300 * (v - G[gi]) / (G[gi + 1] - G[gi]); V.rpm += (rpmT - V.rpm) * Math.min(1, dt * 4);
    const f = V.rpm / 30 * dop, load = Math.max(0.35, Math.min(1, 0.55 + acc * 0.25));
    V.osc.frequency.setTargetAtTime(f, now, 0.05); V.mod.frequency.setTargetAtTime(f, now, 0.05);
    V.eLP.frequency.setTargetAtTime(f * (3 + 5 * load), now, 0.05); V.nBP.frequency.setTargetAtTime(f * 5, now, 0.05);
    V.eG.gain.setTargetAtTime((0.35 + 0.4 * load) * (v < 0.4 ? 0.45 : 1), now, 0.08);   // parado no cruzamento: só o ronco baixinho V.am.gain.setTargetAtTime(0.15 + 0.25 * load, now, 0.08);
    V.tBP.frequency.setTargetAtTime((WX.wet > 0.3 ? 2600 : 900) * dop, now, 0.1); V.tG.gain.setTargetAtTime(Math.min(0.9, Math.pow(v / 10, 1.5)) * (WX.wet > 0.3 ? 0.8 : 0.5), now, 0.08);
    V.out.gain.setTargetAtTime(0.5 * 6 / (6 + o.d * o.d / 8), now, 0.1);
    V.air.frequency.setTargetAtTime(Math.max(700, 14000 / (1 + o.d / 12)), now, 0.1);
    panSet(V.pan, c.x, floorAt(c.x, c.z) + 0.6, c.z, now);
  }
}
// ---- ônibus: ronco do diesel (marchas longas), pneu, mais abafado quando o jogador está dentro ----
function ambBus(now, dt) {
  const V = AMB.busV; if (!V) return;
  const Tr = BUS.trip;
  if (!Tr || !Tr.pos) { V.out.gain.setTargetAtTime(0, now, 0.3); return; }
  const inside = player.onBus, d = inside ? 0 : Math.hypot(Tr.pos[0] - player.x, Tr.pos[1] - player.z), v = Math.max(0, Tr.v || 0), acc = (v - V.v) / Math.max(dt, 0.001); V.v = v;
  const G = [0, 3, 7, 12, 20], gi = v < G[1] ? 0 : v < G[2] ? 1 : v < G[3] ? 2 : 3;
  const rpmT = v < 0.3 ? 620 : 800 + 1100 * Math.min(1, (v - G[gi]) / (G[gi + 1] - G[gi])); V.rpm += (rpmT - V.rpm) * Math.min(1, dt * 3);
  const f = V.rpm / 60 * 3, load = Math.max(0.3, Math.min(1, 0.55 + acc * 0.35));   // 6 cilindros: 3 explosões por volta
  V.osc.frequency.setTargetAtTime(f, now, 0.06); V.mod.frequency.setTargetAtTime(f, now, 0.06);
  V.eLP.frequency.setTargetAtTime(f * (4 + 6 * load), now, 0.06); V.nBP.frequency.setTargetAtTime(f * 9, now, 0.06);
  V.eG.gain.setTargetAtTime(0.55 + 0.35 * load, now, 0.08); V.am.gain.setTargetAtTime(0.2 + 0.25 * load, now, 0.08);
  V.tBP.frequency.setTargetAtTime(WX.wet > 0.3 ? 1800 : 450, now, 0.1); V.tG.gain.setTargetAtTime(Math.min(0.8, Math.pow(v / 9, 1.4)) * (WX.wet > 0.3 ? 0.9 : 0.6), now, 0.1);
  if (inside) { V.out.gain.setTargetAtTime(0.32, now, 0.2); V.air.frequency.setTargetAtTime(900, now, 0.2); panSet(V.pan, LIS.x, LIS.y - 0.5, LIS.z, now); }
  else { V.out.gain.setTargetAtTime(0.9 * 10 / (10 + d * d / 10), now, 0.1); V.air.frequency.setTargetAtTime(Math.max(600, 12000 / (1 + d / 14)), now, 0.1);
    panSet(V.pan, Tr.pos[0], floorAt(Tr.pos[0], Tr.pos[1]) + 1.2, Tr.pos[1], now); }
}
function busHiss(x, z, kind) {   // 'freio': psssh do freio a ar; 'porta': chiado da porta pneumática
  const ac = AMB.ac; if (!ac || !AMB.noise || !AMB.on) return;
  const now = ac.currentTime, d = player.onBus ? 2 : Math.hypot(x - player.x, z - player.z); if (d > 70) return;
  const out = ambAt(d, player.onBus ? 0 : ambPanOf(x, z, floorAt(x, z) + 1), kind === 'freio' ? 0.9 : 0.6), s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(), L = kind === 'freio' ? 0.9 : 0.55;
  s.buffer = AMB.noise; hp.type = 'highpass'; hp.frequency.value = kind === 'freio' ? 2500 : 3500;
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.5, now + 0.03); g.gain.exponentialRampToValueAtTime(0.18, now + L * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, now + L);
  s.connect(hp); hp.connect(g); g.connect(out); s.start(now, Math.random()); s.stop(now + L + 0.05);
}
function ambFrame(dt, S) {
  const ac = AMB.ac; if (!ac || ac.state !== 'running' || ac.length) return;   // (ac.length: contexto offline dos testes)
  const now = ac.currentTime, lobby = document.getElementById('lobby').style.display !== 'none';
  ambListener(now);
  AMB.bus.gain.setTargetAtTime(lobby ? 0 : 1, now, 0.3);
  if (lobby || !AMB.on) return;
  const r = WX.rain, inside = floorAt(player.x, player.z) > surfAt(player.x, player.z) + 0.08;
  AMB.rainG.gain.setTargetAtTime(r * (inside ? 0.55 : 0.45), now, 0.6); AMB.rainF.frequency.setTargetAtTime(inside ? 1100 : 7000 + 4000 * r, now, 0.6);
  if (AMB.rainBufs && r > 0.01) AMB.rainBufs.forEach((buf, i) => {   // cada gravação recomeça um pouco antes de acabar, com fade cruzado de 0,5 s (sem estalo na emenda)
    const P_ = AMB.rainP[i] || (AMB.rainP[i] = { next: now + 0.05 }); if (now < P_.next - 0.6) return;
    const t = Math.max(now + 0.02, P_.next), s = ac.createBufferSource(), g = ac.createGain(), L = buf.duration, off = Math.random() * 0.5, F = 0.5;
    s.buffer = buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? 0.6 : 1, t + F); g.gain.setValueAtTime(i ? 0.6 : 1, t + L - off - F); g.gain.linearRampToValueAtTime(0, t + L - off);
    s.connect(g); g.connect(AMB.rainG); s.start(t, off); s.stop(t + L - off + 0.05); P_.next = t + L - off - F; });
  const h = S.h, day = h > 6 && h < 22;
  AMB.hwy.g.gain.setTargetAtTime((day ? 0.03 : 0.015) * (0.8 + 0.4 * Math.sin(now * 0.07)), now, 1);
  AMB.wind.g.gain.setTargetAtTime((0.006 + 0.008 * (0.5 + 0.5 * Math.sin(now * 0.13) * Math.sin(now * 0.31))) * (1 + r * 2), now, 0.8);
  ambSteps(now, dt); ambCars(now, dt); ambBus(now, dt); dogsSnd(now);
  AMB.tk = (AMB.tk || 0) - dt; if (AMB.tk > 0) return; AMB.tk = 0.2;
  const N = AMB.nx;
  if (now > N.dog) { if (r < 0.5) sndDog(now); N.dog = now + 25 + Math.random() * 50; }
  if (now > N.cig) { if (h > 11 && h < 18 && S.cloud < 0.4) sndCigarra(now); N.cig = now + 12 + Math.random() * 25; }
  if (S.night > 0.6 && r < 0.6) for (let i = 0; i < 4; i++) if (now > N.cri[i]) { sndGrilo(now, i); N.cri[i] = now + 2 + Math.random() * 2.5; }
  if (S.night > 0.6 && now > N.frog) { if (r < 0.7) sndSapo(now); N.frog = now + 3 + Math.random() * 6; }
  // pássaros: só os bichos que estão no mapa cantam (bichosSnd), cada um do seu lugar e só quando o jogador está perto
  const hh = Math.floor(h);
  if (AMB.hour >= 0 && hh !== AMB.hour && hh >= 6 && hh <= 21) sndSino(now + 0.1, 1, hh % 6 === 0 ? 3 : 1);   // sino na hora cheia (o dia do jogo dura 24 min): 1 badalada, 3 às 6h, 12h e 18h
  AMB.hour = hh;
}
window.__snd = { stepLayers, roadSurf, traffic, ambCars, ambSteps, bikeBell, play, BIRDS, sndDog, sndCigarra, sndGrilo, sndSino, sndSapo, birdFlock, ambRand };
function doEmote(k) {
  if (!EMOTES[k] || player.sit) return;
  const N = window.__net; if (N && N.hunt && N.hunt.myProp) return;   // escondido no esconde-esconde: nada de se entregar
  if (player.car) toggleCar();
  player.em = k; player.emT = performance.now(); player.emN = (player.emN || 0) + 1;
  const bar = document.getElementById('emoBar'); if (bar) bar.classList.remove('on');
}
function emoteLabels(VP) {
  const put = (p, y) => {
    const E0 = emoteOf(p), E = E0 && EMOTES[E0.k] ? E0 : null;   // a pose de segurar a bola não tem balão
    if (!E) { if (p.emEl) p.emEl.style.display = 'none'; return; }
    if (!p.emEl) { p.emEl = document.createElement('div'); p.emEl.className = 'lbl emo'; document.getElementById('labels').appendChild(p.emEl); }
    const ic = EMOTES[E.k].ic; if (p.emEl.textContent !== ic) p.emEl.textContent = ic;
    const q = xform(VP, [p.x, y + 0.15 * Math.abs(Math.sin(E.t * 6)), p.z]);
    if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { p.emEl.style.display = 'block'; p.emEl.style.opacity = Math.min(1, E.f * 1.5); p.emEl.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else p.emEl.style.display = 'none';
  };
  if (!cam.fp) put(player, surfAt(player.x, player.z) + 2.75);
  const N = window.__net; if (!N || !N.others) return;
  for (const [uid, o] of N.others) {
    const vis = N.hunt && N.hunt.vis ? N.hunt.vis(uid, o) : 'person';
    if (o.stale || vis !== 'person' || Math.hypot(o.x - player.x, o.z - player.z) > 120) { if (o.emEl) o.emEl.style.display = 'none'; continue; }
    put(o, surfAt(o.x, o.z) + 2.9);
  }
}
// ---------------- bolas na AEDB: basquete (arremessar na cesta) e futsal/futebol (chutar no gol) ----------------
// física simples no referencial local da AEDB (u ao longo da estrada, b para dentro do terreno, y altura). Mira automática; o jogador controla a força.
const BOLA = { balls: [], held: null, charge: -1, chT: 0, streak: 0, gstreak: 0, rec: (() => { try { return JSON.parse(localStorage.getItem('mdc_bola') || '{}') || {}; } catch (e) { return {}; } })(), fx: [], last: 0 };
function bolaInit() {
  if (BOLA.balls.length) return;
  for (const S of BOLA_SITES) for (const [k, u, b] of S.balls) { const o = { S, k, home: [u, b], u, b, y: 0, vu: 0, vb: 0, vy: 0, r: k === 'bb' ? 0.12 : 0.11, spin: 0, idle: 0, shot: false }; o.y = bolaFloor(o); BOLA.balls.push(o); }
}
function bolaFloor(o) { const p = o.S.world(o.u, o.b); return floorAt(p[0], p[1]) + o.r; }
function bolaSnd(kind, o, v) {   // sons curtos, mais baixos quanto mais longe
  if (!AMB.ac || !AMB.on || !AMB.bus) return; const p = o.S.world(o.u, o.b), d = Math.hypot(p[0] - player.x, p[1] - player.z), vol = Math.min(1, v) / (1 + d / 6); if (vol < 0.01) return;
  const t = AMB.ac.currentTime, out = AMB.bus;
  if (kind === 'quica') { tone(t, 0.14, o.k === 'bb' ? [120, 78] : [95, 60], 0.35 * vol, out, { at: 0.003 }); ambNoiseHit(t, 0.05 * vol); }
  else if (kind === 'aro') { tone(t, 0.35, [620, 600], 0.08 * vol, out, { at: 0.002 }); tone(t, 0.25, [1460, 1420], 0.04 * vol, out, { at: 0.002 }); }
  else if (kind === 'tabela') tone(t, 0.12, [210, 160], 0.3 * vol, out, { at: 0.002 });
  else if (kind === 'chute') { tone(t, 0.1, [150, 70], 0.4 * vol, out, { at: 0.002 }); ambNoiseHit(t, 0.08 * vol); }
  else if (kind === 'rede') { const s = AMB.ac.createBufferSource(), f = AMB.ac.createBiquadFilter(), g = AMB.ac.createGain(); s.buffer = AMB.noise; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 * vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.4); }
}
// recordes: s = cestas seguidas, c = cestas no total, p = pontos, g = gols no total, gs = gols seguidos (ficam no aparelho e vão junto no save da conta)
function bolaSaveRec() { try { localStorage.setItem('mdc_bola', JSON.stringify(BOLA.rec)); } catch (e) {} }
function bolaScore(o, txt, pts, emo) {
  let novo = false;
  if (o.k === 'bb') { BOLA.streak++; if (BOLA.streak > (BOLA.rec.s || 0)) { novo = BOLA.streak > 1; BOLA.rec.s = BOLA.streak; } BOLA.rec.c = (BOLA.rec.c || 0) + 1; BOLA.rec.p = (BOLA.rec.p || 0) + pts; }
  else { BOLA.gstreak++; if (BOLA.gstreak > (BOLA.rec.gs || 0)) { novo = BOLA.gstreak > 1; BOLA.rec.gs = BOLA.gstreak; } BOLA.rec.g = (BOLA.rec.g || 0) + 1; }
  BOLA.fx.push({ txt, t: performance.now(), k: o.k, novo });
  bolaSaveRec(); netRecPush();
  if (o.mine) { player.em = emo; player.emT = performance.now(); player.emN = (player.emN || 0) + 1; }   // comemora (os outros veem no online)
  bolaSnd('rede', o, 1);
}
function bolaMiss(o) {   // o lance acabou sem cesta / sem gol: zera a sequência
  o.shot = false; if (!o.mine) return;
  if (o.k === 'bb') { if (BOLA.streak > 0) BOLA.fx.push({ txt: 'ERROU!', t: performance.now(), k: o.k, miss: true, lost: BOLA.streak }); BOLA.streak = 0; }
  else { if (BOLA.gstreak > 0) BOLA.fx.push({ txt: 'PRA FORA!', t: performance.now(), k: o.k, miss: true, lost: BOLA.gstreak }); BOLA.gstreak = 0; }
}
function bolaPhys(o, dt) {
  const S = o.S, g = 9.8, py = o.y, pu = o.u, pb = o.b;
  o.vy -= g * dt;
  let nu = o.u + o.vu * dt, nb = o.b + o.vb * dt; o.y += o.vy * dt;
  // grade, muro, traves (máscara de colisão), só quando a bola está baixa
  const fl0 = bolaFloor(o);
  if (o.y - fl0 < 2.3) { const W1 = o.S.world(nu, nb);
    if (!freeAt(W1[0], W1[1], o.r * 0.8)) { const inNet = S.goals.some(G => Math.abs(nb - G.bm) < G.half + 0.3 && (nu - G.ue) * G.sg < 0.2 && (nu - G.back) * G.sg > -0.3), e = inNet ? 0.12 : 0.45;
      const Wu = o.S.world(nu, o.b), Wb = o.S.world(o.u, nb);
      if (!freeAt(Wu[0], Wu[1], o.r * 0.8)) { o.vu = -o.vu * e; nu = o.u; } if (!freeAt(Wb[0], Wb[1], o.r * 0.8)) { o.vb = -o.vb * e; nb = o.b; } if (nu !== o.u && nb !== o.b) { o.vu = -o.vu * e; o.vb = -o.vb * e; nu = o.u; nb = o.b; }
      if (Math.hypot(o.vu, o.vb) > 2) bolaSnd('quica', o, 0.4); } }
  o.u = nu; o.b = nb;
  // aros e tabelas
  for (const H of S.hoops) {
    const du = o.u - H.u, db = o.b - H.b, dh = Math.hypot(du, db) || 1e-4, qu = H.u + du / dh * 0.23, qb = H.b + db / dh * 0.23;
    const nx = o.u - qu, ny = o.y - H.y, nz = o.b - qb, nd = Math.hypot(nx, ny, nz);
    if (nd < o.r && nd > 1e-4) { const n = [nx / nd, ny / nd, nz / nd], vn = o.vu * n[0] + o.vy * n[1] + o.vb * n[2]; o.u += n[0] * (o.r - nd); o.y += n[1] * (o.r - nd); o.b += n[2] * (o.r - nd);
      if (vn < 0) { o.vu -= 1.55 * vn * n[0]; o.vy -= 1.55 * vn * n[1]; o.vb -= 1.55 * vn * n[2]; if (-vn > 0.8) bolaSnd('aro', o, -vn / 4); } }
    const cu = Math.max(H.bu - 0.04, Math.min(H.bu + 0.04, o.u)), cy = Math.max(H.y - 0.15, Math.min(H.y + 0.9, o.y)), cb = Math.max(H.b - 0.9, Math.min(H.b + 0.9, o.b));   // tabela
    const tx = o.u - cu, ty = o.y - cy, tz = o.b - cb, td = Math.hypot(tx, ty, tz);
    if (td < o.r && td > 1e-4) { const n = [tx / td, ty / td, tz / td], vn = o.vu * n[0] + o.vy * n[1] + o.vb * n[2]; o.u += n[0] * (o.r - td); o.y += n[1] * (o.r - td); o.b += n[2] * (o.r - td);
      if (vn < 0) { o.vu -= 1.6 * vn * n[0]; o.vy -= 1.6 * vn * n[1]; o.vb -= 1.6 * vn * n[2]; if (-vn > 0.8) bolaSnd('tabela', o, -vn / 4); } }
    if (o.k === 'bb' && py > H.y && o.y <= H.y && o.vy < 0 && Math.hypot(o.u - H.u, o.b - H.b) < 0.2) {   // passou por dentro do aro: cesta!
      o.vu *= 0.3; o.vb *= 0.3; o.vy *= 0.6;
      if (o.shot) { const three = o.from > 6.0; bolaScore(o, three ? 'CESTA DE 3!' : '+2', three ? 3 : 2, three ? 'cesta3' : 'cesta2'); o.shot = false; } }
  }
  // gols (quadra e campo): cruzou a linha do gol entre as traves e abaixo do travessão
  for (const G of S.goals) {
    if (o.k === 'fs' && (pu - G.ue) * G.sg > 0 && (o.u - G.ue) * G.sg <= 0 && Math.abs(o.b - G.bm) < G.half - o.r && o.y - G.y < G.h - o.r) {
      if (o.shot === true) { bolaScore(o, 'GOOOL!', 1, 'gol'); o.shot = 'gol'; } }
    if ((o.u - G.ue) * G.sg < 0 && (o.u - G.back) * G.sg > 0 && Math.abs(o.b - G.bm) < G.half && o.y - G.y < G.h) { const k = Math.exp(-5 * dt); o.vu *= k; o.vb *= k; }   // a rede segura a bola
    if ((o.u - G.back) * G.sg <= o.r && (o.u - G.back) * G.sg > -0.6 && (o.u - G.ue) * G.sg < 0 && Math.abs(o.b - G.bm) < G.half + 0.2 && o.y - G.y < G.h) { o.u = G.back + G.sg * o.r; if (o.vu * G.sg < 0) { o.vu *= -0.15; o.vb *= 0.4; o.vy *= 0.5; } }   // fundo da rede
    for (const sb of [G.bm - G.half, G.bm + G.half]) { const du = o.u - G.ue, db = o.b - sb, d = Math.hypot(du, db); if (d < o.r + 0.06 && o.y - G.y < G.h + 0.06 && d > 1e-4) { const nu2 = du / d, nb2 = db / d, vn = o.vu * nu2 + o.vb * nb2; o.u = G.ue + nu2 * (o.r + 0.06); o.b = sb + nb2 * (o.r + 0.06); if (vn < 0) { o.vu -= 1.6 * vn * nu2; o.vb -= 1.6 * vn * nb2; bolaSnd('aro', o, -vn / 6); } } }   // traves
    { const du = o.u - G.ue, dy = o.y - (G.y + G.h), d = Math.hypot(du, dy); if (Math.abs(o.b - G.bm) < G.half && d < o.r + 0.06 && d > 1e-4) { const nu2 = du / d, ny2 = dy / d, vn = o.vu * nu2 + o.vy * ny2; if (vn < 0) { o.vu -= 1.6 * vn * nu2; o.vy -= 1.6 * vn * ny2; bolaSnd('aro', o, -vn / 6); } } }   // travessão
  }
  // chão
  const fl = bolaFloor(o);
  if (o.y < fl) { o.y = fl; if (o.vy < 0) { const imp = -o.vy; o.vy = imp * (o.k === 'bb' ? 0.78 : 0.55); if (o.vy < 0.7) o.vy = 0; if (imp > 1) bolaSnd('quica', o, imp / 5);
      if (o.shot === true && o.k === 'bb') bolaMiss(o); } }
  if (o.y <= fl + 0.002 && o.vy === 0) { const p = o.S.world(o.u, o.b), ground = groundAt(p[0], p[1]), grass = fl - o.r - ground < 0.1, k = Math.exp(-(o.k === 'bb' ? 0.7 : grass ? 1.3 : 0.8) * dt); o.vu *= k; o.vb *= k; }
  o.spin += Math.hypot(o.vu, o.vb) * dt / o.r;
}
// ---- bolas compartilhadas (online no bairro): todos veem as mesmas bolas. Quem pega fica dono; ao arremessar/chutar manda
// uma mensagem com ponto de partida e velocidade e cada jogo simula o mesmo voo; quando a bola para, o dono manda a posição final ----
const bolaShared = () => { const N = window.__net; return !!(N && N.online && !N.base && N.db); };
const bolaId = o => 'b' + BOLA.balls.indexOf(o), r3 = x => +(+x || 0).toFixed(3);
const bolaAlive = uid => { const N = window.__net; if (!uid || !N) return false; if (uid === N.uid) return true; const o = N.others.get(uid); return !!(o && !o.stale); };
function bolaListen() {
  const on = bolaShared();
  if (on && !BOLA.ref) { BOLA.ref = window.__net.db.ref('bolas'); BOLA.ref.on('value', s => bolaRecv(s.val() || {}), e => console.warn('bolas', e && e.code)); }
  if (!on && BOLA.ref) { BOLA.ref.off(); BOLA.ref = null; for (const o of BOLA.balls) o.rh = null; }
}
function bolaRecv(all) {
  const N = window.__net, me = N.uid, sNow = Date.now() + (N.offset || 0);
  BOLA.balls.forEach((o, i) => { const v = all['b' + i]; if (!v || typeof v.u !== 'number') return;
    if (v.h && v.h !== me) {   // outra pessoa está com ela (se era eu, roubaram)
      if (BOLA.held === o) { BOLA.held = null; BOLA.charge = -1; player.bp = ''; BOLA.fx.push({ txt: 'ROUBARAM A BOLA!', t: performance.now(), k: o.k, miss: true, lost: 0 }); }
      if (o.rh !== v.h) o.rhT = performance.now(); o.rh = v.h; o.shot = false; o.mine = false; o.seq = v.s || 0; return; }
    o.rh = null;
    if (v.h === me || (v.s || 0) <= (o.seq || 0)) return;   // eu seguro, ou já tenho esse estado (inclusive o que eu mesmo mandei)
    o.seq = v.s || 0; if (BOLA.held === o) { BOLA.held = null; BOLA.charge = -1; }
    const ou = o.u, ob = o.b, oy = o.y;
    o.u = v.u; o.b = v.b; o.y = v.y; o.vu = v.vu || 0; o.vb = v.vb || 0; o.vy = v.vy || 0; o.mine = v.o === me; if (o.shot === true && !o.mine) o.shot = false; o.idle = 0; o.rest = false;
    o.t0 = typeof v.t === 'number' ? Math.max(v.t, sNow - 6000) : sNow; o.ks = 0;
    const K = Math.floor((nowMs() - o.t0) / BOLA_STEP); let it = 0; while (o.ks < K && it++ < 720) { bolaPhys(o, BOLA_STEP / 1000); o.ks++; }   // alcança agora o ponto em que a bola do dono está
    const du = ou - o.u, db = ob - o.b, dy = oy - o.y; if (isFinite(du) && Math.hypot(du, db, dy) < 2.5) { o.du = (o.du || 0) + du; o.db = (o.db || 0) + db; o.dy = (o.dy || 0) + dy; } else o.du = o.db = o.dy = 0;   // desliza até a posição certa em vez de pular
  });
}
// física em passos fixos de 1/120 s contados a partir de um instante do relógio do servidor (t0): com o mesmo estado de partida,
// todos os jogos calculam exatamente a mesma trajetória, sem depender do ritmo de quadros de cada um
const BOLA_STEP = 1000 / 120;
function bolaAnchor(o) { for (const k of ['u', 'b', 'y', 'vu', 'vb', 'vy']) o[k] = r3(o[k]); o.t0 = nowMs(); o.ks = 0; }
function bolaSend(o) {   // publica o estado desta bola (solta) — quem mandou vira o dono
  bolaAnchor(o); if (!bolaShared()) return; const N = window.__net; o.seq = (o.seq || 0) + 1; o.rest = Math.hypot(o.vu, o.vb, o.vy) < 0.05;
  N.db.ref('bolas/' + bolaId(o)).set({ u: o.u, b: o.b, y: o.y, vu: o.vu, vb: o.vb, vy: o.vy, h: '', o: N.uid, s: o.seq, t: Math.round(o.t0) }).catch(() => {});
}
function bolaStream(o) {   // dono: manda a posição real enquanto a bola anda (os outros corrigem para ela) — sem reancorar
  if (!bolaShared()) return; const N = window.__net; o.seq = (o.seq || 0) + 1; o.stT = performance.now();
  N.db.ref('bolas/' + bolaId(o)).set({ u: r3(o.u), b: r3(o.b), y: r3(o.y), vu: r3(o.vu), vb: r3(o.vb), vy: r3(o.vy), h: '', o: N.uid, s: o.seq, t: Math.round(o.t0 + o.ks * BOLA_STEP) }).catch(() => {});
}
function bolaClaim(o) {   // pegar (ou roubar): transação — só vale se ninguém vivo estiver com ela, ou se for roubo
  if (!bolaShared()) return; const N = window.__net, me = N.uid, steal = !!o.rh, id = bolaId(o);
  N.db.ref('bolas/' + id).transaction(cur => { cur = cur || {}; if (cur.h && cur.h !== me && bolaAlive(cur.h) && !steal) return;
    return { u: r3(o.u), b: r3(o.b), y: r3(o.y), vu: 0, vb: 0, vy: 0, h: me, o: me, s: (cur.s || 0) + 1, t: firebase.database.ServerValue.TIMESTAMP }; })
    .then(r => { if (r.committed) o.seq = (r.snapshot.val() || {}).s || o.seq; else if (BOLA.held === o) { BOLA.held = null; BOLA.charge = -1; } }).catch(() => { if (BOLA.held === o) BOLA.held = null; });
}
function bolaNear() {   // bola mais perto do jogador (para pegar ou, online, roubar de quem está com ela)
  let best = null, bd = 1.5; const N = window.__net, now = performance.now();
  for (const o of BOLA.balls) { if (o === BOLA.held) continue;
    if (o.rh) { const h = N && N.others.get(o.rh); if (!h || !h.bl || h.stale || now - (o.rhT || 0) < 1200) continue; const d = Math.hypot(h.bl[0] - player.x, h.bl[2] - player.z); if (d < 1.2 && d < bd) { bd = d; best = o; } continue; }
    const [pu, pb] = o.S.loc(player.x, player.z), d = Math.hypot(o.u - pu, o.b - pb); if (d < bd && o.y - bolaFloor(o) < 1.2) { bd = d; best = o; } }
  return best;
}
function bolaPick() { const o = bolaNear(); if (!o || player.car || player.sit) return; if (o.shot === true) bolaMiss(o);
  if (o.rh) { const h = window.__net.others.get(o.rh); if (h && h.bl) { const q = o.S.loc(h.bl[0], h.bl[2]); o.u = q[0]; o.b = q[1]; o.y = h.bl[1]; } }   // roubando: pega de onde ela está
  BOLA.held = o; o.vu = o.vb = o.vy = 0; o.shot = false; o.mine = true; bolaClaim(o); o.rh = null; }
function bolaDrop() { const o = BOLA.held; if (!o) return; BOLA.held = null; BOLA.charge = -1; const f = [Math.cos(player.a), Math.sin(player.a)], fl = o.S.dir(f); o.vu = fl[0] * 1.5; o.vb = fl[1] * 1.5; o.vy = 0.5; bolaSend(o); }
const aedbDir = v => { const c = Math.cos(AEDB_ANG), s = Math.sin(AEDB_ANG); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]; };   // direção do mundo → local
function bolaShoot(p) {
  const o = BOLA.held; if (!o) return; const S = o.S; BOLA.held = null; BOLA.charge = -1;
  const [pu, pb] = S.loc(player.x, player.z), fw = S.dir([Math.cos(player.a), Math.sin(player.a)]), g = 9.8, sweet = 1 - Math.min(1, Math.abs(p - 0.72) / 0.28);
  o.shot = true; o.mine = true; o.shotT = performance.now();
  if (o.k === 'bb') {
    let H = null, hd = 14; for (const h of S.hoops) { const d = Math.hypot(h.u - pu, h.b - pb); if (d < hd) { hd = d; H = h; } }
    o.u = pu + fw[0] * 0.3; o.b = pb + fw[1] * 0.3; o.y = bolaFloor(o) + 1.95;
    if (!H) { o.vu = fw[0] * (4 + 5 * p); o.vb = fw[1] * (4 + 5 * p); o.vy = 3 + 3 * p; o.shot = false; bolaSend(o); return; }   // sem cesta perto: só passa a bola
    const du = H.u - o.u, db = H.b - o.b, d = Math.hypot(du, db), h = H.y + 0.05 - o.y; let th = 1.02 + 0.1 * Math.max(0, 1 - d / 4); while (d * Math.tan(th) - h <= 0.1) th += 0.05;   // arco alto: a bola entra mais de cima no aro
    let v = Math.sqrt(g * d * d / (2 * Math.cos(th) ** 2 * (d * Math.tan(th) - h)));
    v *= 1 + (p - 0.72) * 0.16 + (Math.random() - 0.5) * 0.012 * (d / 4); const ang = Math.atan2(db, du) + (Math.random() - 0.5) * (0.012 + 0.05 * (1 - sweet)) * Math.min(1.5, d / 5);
    o.vu = Math.cos(ang) * Math.cos(th) * v; o.vb = Math.sin(ang) * Math.cos(th) * v; o.vy = Math.sin(th) * v; o.from = d; bolaSend(o);
  } else {
    let G = null, gd = 32; for (const gl of S.goals) { const d = Math.hypot(gl.ue - pu, gl.bm - pb); if (d < gd && (pu - gl.ue) * gl.sg > 0) { gd = d; G = gl; } }
    const v = 6 + 15 * p; o.u = pu + fw[0] * 0.5; o.b = pb + fw[1] * 0.5; o.y = bolaFloor(o);
    let ang = Math.atan2(fw[1], fw[0]), th = 0.12 + 0.25 * p;
    if (G) { const tb = G.bm + (Math.random() - 0.5) * (G.half * 1.2), du = G.ue - o.u, db = tb - o.b, d = Math.hypot(du, db), aim = Math.atan2(db, du);
      let diff = Math.atan2(Math.sin(aim - ang), Math.cos(aim - ang)); if (Math.abs(diff) < 1.1) { ang = aim + (Math.random() - 0.5) * (0.03 + 0.25 * (1 - sweet)); const hy = 0.3 + Math.random() * 1.2, disc = v ** 4 - g * (g * d * d + 2 * hy * v * v); th = disc > 0 ? Math.atan((v * v - Math.sqrt(disc)) / (g * d)) : 0.25; th += (1 - sweet) * (Math.random() - 0.3) * 0.25; } }
    o.vu = Math.cos(ang) * Math.cos(th) * v; o.vb = Math.sin(ang) * Math.cos(th) * v; o.vy = Math.sin(th) * v; bolaSnd('chute', o, 1); if (!G) o.shot = false; bolaSend(o);   // sem gol na frente: só um passe, não conta
  }
}
function drawBall(B, x, y, z, k, spin, r) {
  const T = frame(x, 0, z, spin), a = r * 0.82, C1 = k === 'bb' ? hex('#d8662a') : hex('#f2f2ee'), C2 = k === 'bb' ? hex('#2a1a12') : hex('#22262c');
  box(B, T, -a, a, y - r, y + r, -a, a, C1, C1); box(B, T, -r, r, y - a, y + a, -a, a, C1, C1); box(B, T, -a, a, y - a, y + a, -r, r, C1, C1);
  if (k === 'bb') { box(B, T, -r - 0.004, r + 0.004, y - 0.008, y + 0.008, -a, a, C2, C2); box(B, T, -0.008, 0.008, y - a, y + a, -r - 0.004, r + 0.004, C2, C2); }
  else { for (const [du, dy, db] of [[r, 0, 0], [-r, 0, 0], [0, 0, r], [0, 0, -r], [0, r, 0], [0, -r, 0]]) box(B, T, du - (du ? 0.006 : 0.04) + du * 0.02, du + (du ? 0.006 : 0.04) + du * 0.02, y + dy - (dy ? 0.006 : 0.04) + dy * 0.02, y + dy + (dy ? 0.006 : 0.04) + dy * 0.02, db - (db ? 0.006 : 0.04) + db * 0.02, db + (db ? 0.006 : 0.04) + db * 0.02, C2, C2); }
}
function bolaFrame(B, dt) {
  if (!BOLA_SITES.length) return; bolaInit(); bolaListen();
  const now = performance.now(), shared = bolaShared(), N0 = window.__net;
  for (const o of BOLA.balls) if (o.rh && !bolaAlive(o.rh)) { const h = N0 && N0.others.get(o.rh); if (h && h.bl) { const q = o.S.loc(h.bl[0], h.bl[2]); o.u = q[0]; o.b = q[1]; o.y = h.bl[1]; } o.rh = null; o.vu = o.vb = 0; o.vy = 0; }   // quem estava com ela sumiu: fica onde estava
  if (BOLA.held) { const S = BOLA.held.S, [pu, pb] = S.loc(player.x, player.z), nb = S.near; if (player.car || player.sit || pu < nb[0] || pu > nb[1] || pb < nb[2] || pb > nb[3]) bolaDrop(); }
  const H = BOLA.held;
  if (H) {   // na mão (basquete, quicando) ou nos pés (futsal/futebol, conduzindo)
    const [pu, pb] = H.S.loc(player.x, player.z), fw = H.S.dir([Math.cos(player.a), Math.sin(player.a)]), sd = [-fw[1], fw[0]], t = now / 1000, mv = Math.min(1, (player.speed || 0) / 4);
    if (H.k === 'bb') { if (BOLA.charge >= 0) { const cb = charOf(player) === 'carlos', f = cb ? 0.62 : 0.25; H.u = pu + fw[0] * f; H.b = pb + fw[1] * f; H.y = bolaFloor(H) + (cb ? 1.02 : 2.05); }
      else { const ph = Math.abs(Math.sin(t * (6 + 3 * mv))); player.bph = ph; H.u = pu + fw[0] * (0.35 + 0.2 * mv) + sd[0] * 0.28; H.b = pb + fw[1] * (0.35 + 0.2 * mv) + sd[1] * 0.28; const ny = bolaFloor(H) + ph * 0.85;
        if (ny < H.y - 0.3 && ph < 0.15 && !H.dq) { H.dq = 1; bolaSnd('quica', H, 0.35); } if (ph > 0.5) H.dq = 0; H.y = ny; } }
    else { const lead = 0.5 + 0.25 * mv * (0.5 + 0.5 * Math.sin(t * 5)); H.u = pu + fw[0] * lead; H.b = pb + fw[1] * lead; H.y = bolaFloor(H); H.spin += (player.speed || 0) * dt / H.r; }
    H.vu = H.vb = H.vy = 0; player.bp = H.k === 'bb' ? (BOLA.charge >= 0 ? 'h' : 'd') : '';
  } else player.bp = '';
  const tNow = nowMs();
  for (const o of BOLA.balls) { if (o === H || o.rh) continue;
    if (o.t0 === undefined) { o.t0 = tNow; o.ks = 0; }
    const K = Math.floor((tNow - o.t0) / BOLA_STEP); let it = 0;
    while (o.ks < K && it++ < 720) { if (Math.hypot(o.vu, o.vb, o.vy) < 1e-6 && o.y - bolaFloor(o) < 1e-4) { o.ks = K; break; } bolaPhys(o, BOLA_STEP / 1000); o.ks++; }   // parada: nada a calcular
    if (o.ks < K) o.ks = K;
    const away = Math.hypot(o.u - o.home[0], o.b - o.home[1]), still = Math.hypot(o.vu, o.vb, o.vy) < 0.05;
    o.idle = still && away > 4 ? o.idle + dt : 0;
    if (o.shot === true && o.k !== 'bb' && (now - o.shotT > 6000 || (now - o.shotT > 400 && Math.hypot(o.vu, o.vb) < 0.6 && o.y - bolaFloor(o) < 0.05))) bolaMiss(o);   // chute parou sem entrar
    if (o.shot === true && o.k === 'bb' && now - o.shotT > 8000) bolaMiss(o);
    const bx = o.S.box; if ((o.u < bx[0] || o.u > bx[1] || o.b < bx[2] || o.b > bx[3]) && o.shot === true) bolaMiss(o);
    if ((o.u < bx[0] || o.u > bx[1] || o.b < bx[2] || o.b > bx[3] || o.idle > 90 || !isFinite(o.y)) && (!shared || (N0 && N0.isHost && (o.mine || still)))) { o.u = o.home[0]; o.b = o.home[1]; o.y = bolaFloor(o) + 0.5; o.vu = o.vb = o.vy = 0; o.idle = 0; o.mine = false; bolaSend(o); }   // online: só o dono do mundo devolve a bola ao lugar
    if (shared && o.mine && !o.rest && still && o.y - bolaFloor(o) < 0.02) bolaSend(o);   // parou: manda a posição final para todos
    else if (shared && o.mine && !still && now - (o.stT || 0) > 140) bolaStream(o);   // andando: manda a posição real ~7x por segundo
    if (o.du) { const k = Math.exp(-dt * 10); o.du *= k; o.db *= k; o.dy *= k; if (Math.hypot(o.du, o.db, o.dy) < 0.002) o.du = o.db = o.dy = 0; } }
  for (const o of BOLA.balls) { if (o.rh) continue; const p = o.S.world(o.u + (o.du || 0), o.b + (o.db || 0)), d = Math.hypot(p[0] - player.x, p[1] - player.z); if (d > 140) continue; drawBall(B, p[0], o.y + (o.dy || 0), p[1], o.k, o.spin, o.r);
    const fl = bolaFloor(o) - o.r, sh = Math.max(0.05, o.r * (1.2 - Math.min(1, (o.y - fl) / 4))); box(B, frame(p[0], 0, p[1], 0), -sh, sh, fl + 0.012, fl + 0.016, -sh, sh, hex('#3d5a33'), hex('#3d5a33')); }   // sombrinha
  // bolas dos outros jogadores (online)
  const N = window.__net; if (N && N.others) for (const o of N.others.values()) { if (!o.bl || o.stale) continue; const q = o.blP || (o.blP = o.bl.slice()); for (let i = 0; i < 3; i++) q[i] += (o.bl[i] - q[i]) * Math.min(1, dt * 12); drawBall(B, q[0], q[1], q[2], o.bl[3] ? 'bb' : 'fs', now / 300, o.bl[3] ? 0.12 : 0.11); }
  placaFrame(B); bolaUi(now);
}
// ---------------- ônibus para a Serrinha ----------------
// nos pontos do bairro: "Ir para a Serrinha" — o ônibus chega, você embarca, ele sai pelas ruas (câmera acompanhando), escurece
// e você chega pela estradinha de terra no ponto em frente ao sítio. No ponto da Serrinha: "Voltar para o bairro" (o caminho inverso)
const BUS = { trip: null, near: null };
// medidas do ônibus (u: para a frente, v: para a direita = lado da calçada e das portas, y: altura)
const BUSG = { L: 6.0, W: 1.27, Y0: 0.36, FA: 3.55, RA: -3.15, WR: 0.52, AR: 0.68, D1: [4.35, 5.5], D2: [-0.95, 0.3], DT: 2.7, S1: 0.4, S2: 0.68, FLR: 0.96 };
function busMesh(B, x, z, a, sign, st) {   // ônibus urbano (12 m), piso alto, porta da frente para embarcar e porta do meio para descer
  st = st || {};
  const G = BUSG, L = G.L, W = G.W, Y0 = G.Y0, YB = 1.2, YT = 2.66, YR = 3.08, y = floorAt(x, z), T = frame(x, y, z, a);
  const WH = hex('#f3f3ee'), WH2 = hex('#dadbd4'), BL = hex('#1d5aa6'), BL2 = hex('#174a8a'), OR = hex('#f08a24'), GL = hex('#1b2833'), GL2 = hex('#33495a'), TY = hex('#151515'), TY2 = hex('#222222'),
    RIM = hex('#c8ccd1'), RIM2 = hex('#9ea3a9'), DK = hex('#2a2c2f'), IN = hex('#cfd2cc'), FLc = hex('#4c5257'), SEAT = hex('#2b4d86'), POLE = hex('#f2c230'), RED = hex('#d1261e'), AMB = hex('#ffa21f');
  // corta [u0,u1] tirando os buracos (caixas de roda e portas)
  const cut = (u0, u1, holes) => { let segs = [[u0, u1]]; for (const [h0, h1] of holes) { const nx = []; for (const [s0, s1] of segs) { if (h1 <= s0 || h0 >= s1) { nx.push([s0, s1]); continue; } if (h0 > s0) nx.push([s0, h0]); if (h1 < s1) nx.push([h1, s1]); } segs = nx; } return segs.filter(s => s[1] - s[0] > 0.01); };
  const arches = [[G.FA - G.AR, G.FA + G.AR], [G.RA - G.AR, G.RA + G.AR]], doors = [G.D1, G.D2];
  // ---- casca: núcleo sólido entre as portas, piso/teto/parede esquerda nas portas (dá para ver o interior pela porta aberta)
  for (const [u0, u1] of cut(-L, L, doors)) {
    for (const [s0, s1] of cut(u0, u1, arches)) box(B, T, s0, s1, Y0, YB, -W, W, WH, WH2);
    for (const [h0, h1] of arches) { const s0 = Math.max(u0, h0), s1 = Math.min(u1, h1); if (s1 > s0) { box(B, T, s0, s1, 1.12, YB, -W, W, WH, WH2); box(B, T, s0, s1, Y0, 1.12, -W + 0.34, W - 0.34, DK, DK); } }   // em cima da roda + caixa escura por dentro
    box(B, T, u0, u1, YB, YR, -W, W, WH, IN);
  }
  for (const [d0, d1] of doors) {
    box(B, T, d0, d1, Y0, G.FLR, -W, W - 0.72, FLc, IN);                    // piso do salão
    box(B, T, d0, d1, Y0, G.S2, W - 0.72, W - 0.36, FLc, IN);               // degrau de cima
    box(B, T, d0, d1, 0.2, G.S1, W - 0.36, W - 0.04, FLc, IN);              // degrau de baixo
    box(B, T, d0, d1, G.FLR, YR, -W, -W + 0.07, IN, IN);                     // parede do lado esquerdo (por dentro)
    box(B, T, d0, d1, G.DT, YR, -W + 0.07, W, IN, WH);                       // em cima da porta e teto
    box(B, T, d0, d1, 2.6, G.DT, -W + 0.07, W - 0.05, hex('#e9ebe6'), IN);  // forro
    const pu = (d0 + d1) / 2; box(B, T, pu - 0.025, pu + 0.025, G.S2, G.DT, W - 0.42, W - 0.37, POLE, POLE);   // balaústre amarelo no meio da porta
    for (const pu2 of [d0 + 0.05, d1 - 0.05]) box(B, T, pu2 - 0.02, pu2 + 0.02, 0.9, 1.9, W - 0.2, W - 0.16, POLE, POLE);   // corrimãos dos lados
  }
  { const [d0, d1] = G.D1;   // motorista (à esquerda da porta da frente) e catraca
    box(B, T, d0 + 0.35, d1 - 0.15, G.FLR, G.FLR + 0.45, -W + 0.15, -W + 0.7, DK, DK); box(B, T, d0 + 0.3, d0 + 0.42, G.FLR + 0.45, G.FLR + 1.15, -W + 0.15, -W + 0.7, DK, DK);
    box(B, T, d1 - 0.12, d1, G.FLR, G.FLR + 0.95, -W + 0.07, -W + 0.95, hex('#3a3d42'), DK);   // painel
    box(B, T, d0 + 0.05, d0 + 0.35, G.FLR, G.FLR + 0.95, -0.25, 0.1, hex('#9aa0a6'), hex('#7b8187'));   // catraca
    for (const k of [0, 2.1, 4.2]) { const c = Math.cos(k), s = Math.sin(k); box(B, T, d0 + 0.2, d0 + 0.24, G.FLR + 0.9 + s * 0.02, G.FLR + 0.94 + s * 0.02, 0.1 + c * 0.02, 0.1 + c * 0.02 + 0.42, hex('#c9ced3'), hex('#c9ced3')); } }
  { const [d0, d1] = G.D2; for (const u of [d0 + 0.15, d0 + 0.75]) { box(B, T, u, u + 0.45, G.FLR, G.FLR + 0.45, -W + 0.12, -W + 0.92, SEAT, SEAT); box(B, T, u, u + 0.08, G.FLR + 0.45, G.FLR + 1.15, -W + 0.12, -W + 0.92, SEAT, SEAT); } }   // bancos azuis
  // ---- teto: borda arredondada e o ar-condicionado
  box(B, T, -L + 0.05, L - 0.05, YR, YR + 0.06, -W + 0.1, W - 0.1, WH, WH2); box(B, T, -1.6, 1.4, YR + 0.06, YR + 0.3, -0.85, 0.85, hex('#e4e5e0'), hex('#c4c6c0'));
  for (const u of [-1.3, -0.5, 0.3, 1.1]) box(B, T, u - 0.28, u + 0.28, YR + 0.3, YR + 0.31, -0.6, 0.6, hex('#8e9399'), hex('#8e9399'));
  // ---- lados: faixas da pintura e janelas com colunas
  const side = (u0, u1, y0, y1, c, holes, sds, out = 0.012) => { for (const sd of sds) for (const [s0, s1] of cut(u0, u1, holes)) box(B, T, s0, s1, y0, y1, sd > 0 ? W : -W - out, sd > 0 ? W + out : -W, c, c); };
  side(-L + 0.02, L - 0.02, 0.55, 0.98, BL, [...arches, ...doors], [1]); side(-L + 0.02, L - 0.02, 0.55, 0.98, BL, arches, [-1]);
  side(-L + 0.02, L - 0.02, 0.98, 1.08, OR, [...arches, ...doors], [1]); side(-L + 0.02, L - 0.02, 0.98, 1.08, OR, arches, [-1]);
  side(-L + 0.02, L - 0.02, YT + 0.08, YT + 0.2, BL, doors, [1]); side(-L + 0.02, L - 0.02, YT + 0.08, YT + 0.2, BL, [], [-1]);
  const panes = (sd, u0, u1) => { const n = Math.max(1, Math.round((u1 - u0) / 1.45)), w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) { const a0 = u0 + i * w + 0.06, a1 = u0 + (i + 1) * w - 0.06; side(a0, a1, 1.3, YT - 0.02, GL, [], [sd], 0.02); side(a0 + 0.08, a1 - 0.3, YT - 0.42, YT - 0.1, GL2, [], [sd], 0.024); side(a0, a1, 1.86, 1.9, hex('#11181f'), [], [sd], 0.026); } };   // vidro, reflexo e a divisória da janela de correr
  for (const [u0, u1] of cut(-L + 0.35, L - 0.25, doors)) panes(1, u0, u1);
  panes(-1, -L + 0.35, G.FA - 0.2); panes(-1, G.FA - 0.2 + 0.1, L - 0.25);
  // ---- frente: para-brisa em duas partes, letreiro, faróis, para-choque, retrovisores
  const fr = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, L, L + d, y0, y1, v0, v1, c, c, fl);
  fr(1.18, 2.74, -W + 0.1, -0.03, GL, 0.025); fr(1.18, 2.74, 0.03, W - 0.1, GL, 0.025); fr(2.2, 2.7, -W + 0.2, -0.4, GL2, 0.03); fr(2.2, 2.7, 0.15, W - 0.5, GL2, 0.03);
  box(B, T, L + 0.02, L + 0.05, 1.22, 1.26, -0.9, -0.1, DK, DK); box(B, T, L + 0.02, L + 0.05, 1.22, 1.26, 0.1, 0.9, DK, DK);   // limpadores
  fr(2.77, 3.04, -W + 0.12, W - 0.12, hex('#0d0d0d'), 0.03);
  if (sign) { const px = 0.045, n = sign.length, u0 = -n * 4 * px / 2; for (let i = 0; i < n; i++) { const g = FONT5[sign[i]]; if (!g) continue;
      for (let q = 0; q < 15; q++) if (g[q] === '1') { const c = u0 + (i * 4 + q % 3) * px, yy = 2.98 - Math.floor(q / 3) * px; B.quad(P(T, L + 0.035, yy - px * 0.9, -c), P(T, L + 0.035, yy - px * 0.9, -c - px * 0.9), P(T, L + 0.035, yy, -c - px * 0.9), P(T, L + 0.035, yy, -c), N(T, 1, 0, 0), hex('#ffb13b'), F_GLOW); } } }
  fr(Y0, 0.66, -W - 0.02, W + 0.02, DK, 0.1); fr(0.44, 0.6, -0.28, 0.28, hex('#f4f4f0'), 0.12);   // para-choque e placa
  fr(0.72, 1.1, -0.55, 0.55, hex('#3b3f44'), 0.03); for (let k = 0; k < 4; k++) fr(0.76 + k * 0.085, 0.79 + k * 0.085, -0.5, 0.5, hex('#24272b'), 0.04);   // grade
  for (const sd of [-1, 1]) { const v = sd * 0.92; fr(0.74, 0.92, v - 0.25, v + 0.25, hex('#2b2f33'), 0.03); fr(0.77, 0.89, v - 0.22, v - 0.02, hex('#fff6cc'), 0.04, F_GLOW); fr(0.77, 0.89, v + 0.02, v + 0.22, hex('#fff6cc'), 0.04, F_GLOW);
    const on = st.blink && sd > 0 && Math.floor(performance.now() / 380) % 2 === 0; fr(0.94, 1.02, v - 0.22, v + 0.22, on ? AMB : hex('#b26a12'), 0.035, on ? F_GLOW : 0);
    const ms = sd * (W + 0.32); box(B, T, L - 0.1, L + 0.42, 2.58, 2.63, Math.min(sd * W, ms), Math.max(sd * W, ms), DK, DK); box(B, T, L + 0.36, L + 0.44, 2.0, 2.6, ms - 0.04, ms + 0.04, DK, DK); box(B, T, L + 0.3, L + 0.42, 1.72, 2.15, ms - 0.13, ms + 0.13, hex('#1f2124'), hex('#1f2124')); }   // retrovisores
  // ---- traseira: vidro, lanternas, grade do motor, para-choque
  const bk = (y0, y1, v0, v1, c, d = 0.02, fl) => box(B, T, -L - d, -L, y0, y1, v0, v1, c, c, fl);
  bk(1.75, 2.65, -W + 0.2, W - 0.2, GL, 0.02); bk(2.82, 3.0, -0.5, 0.5, hex('#0d0d0d'), 0.02);
  bk(0.62, 1.32, -0.85, 0.85, hex('#3b3f44'), 0.02); for (let k = 0; k < 6; k++) bk(0.68 + k * 0.1, 0.72 + k * 0.1, -0.8, 0.8, hex('#1e2124'), 0.03);
  bk(Y0, 0.6, -W - 0.02, W + 0.02, DK, 0.08); bk(0.4, 0.55, -0.28, 0.28, hex('#f4f4f0'), 0.1);
  for (const sd of [-1, 1]) { const v = sd * (W - 0.16); bk(0.7, 1.55, v - 0.1, v + 0.1, st.brake ? hex('#ff3b2f') : RED, 0.04, st.brake ? F_GLOW : 0); const on = st.blink && sd > 0 && Math.floor(performance.now() / 380) % 2 === 0; bk(1.58, 1.75, v - 0.1, v + 0.1, on ? AMB : hex('#b26a12'), 0.04, on ? F_GLOW : 0); }
  // ---- portas de vidro (duas folhas cada, abrem para fora)
  const door = (d, k) => { const [d0, d1] = d, w = (d1 - d0) / 2, th = k * 1.45;
    for (const [hu, dir] of [[d0, 1], [d1, -1]]) { const c = Math.cos(th), s = Math.sin(th), ax = [T.ax[0] * c * dir + T.az[0] * s, 0, T.ax[2] * c * dir + T.az[2] * s], az = [-ax[2], 0, ax[0]];
      const Tl = { o: P(T, hu, 0, W + 0.02), ax, ay: [0, 1, 0], az };
      box(B, Tl, 0, w, 0.42, G.DT - 0.04, -0.025, 0.025, DK, DK); box(B, Tl, 0.06, w - 0.06, 0.55, G.DT - 0.12, -0.032, 0.032, GL, GL); box(B, Tl, 0.06, w - 0.06, 1.3, 1.36, -0.036, 0.036, DK, DK); } };
  door(G.D1, st.door1 || 0); door(G.D2, st.door2 || 0);
  // ---- rodas: pneu octogonal, aro prateado e parafusos (giram)
  const wr = -(st.wr || 0);   // sinal: a roda gira para a frente quando o ônibus anda para a frente
  for (const [u, dbl] of [[G.FA, 0], [G.RA, 1]]) for (const sd of [-1, 1]) {
    const v = sd * (W - 0.2), c = Math.cos(wr), s = Math.sin(wr), o = P(T, u, G.WR, v), th = dbl ? 0.2 : 0.15;
    for (let k = 0; k < 4; k++) { const a2 = wr + k * Math.PI / 4, c2 = Math.cos(a2), s2 = Math.sin(a2), Tw = { o, ax: [T.ax[0] * c2 + 0 * s2, s2, T.ax[2] * c2], ay: [-T.ax[0] * s2, c2, -T.ax[2] * s2], az: T.az };
      box(B, Tw, -G.WR, G.WR, -G.WR * 0.414, G.WR * 0.414, -th, th, TY, TY2);
      box(B, Tw, -0.31, 0.31, -0.31 * 0.414, 0.31 * 0.414, sd > 0 ? th : -th - 0.015, sd > 0 ? th + 0.015 : -th, RIM, RIM2); }
    const Tw = { o, ax: [T.ax[0] * c, s, T.ax[2] * c], ay: [-T.ax[0] * s, c, -T.ax[2] * s], az: T.az };
    box(B, Tw, -0.09, 0.09, -0.09, 0.09, sd > 0 ? th : -th - 0.04, sd > 0 ? th + 0.04 : -th, hex('#7c8288'), hex('#6a7076'));   // cubo
    for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, cu = Math.cos(q) * 0.17, cy = Math.sin(q) * 0.17; box(B, Tw, cu - 0.025, cu + 0.025, cy - 0.025, cy + 0.025, sd > 0 ? th : -th - 0.03, sd > 0 ? th + 0.03 : -th, hex('#5d6268'), hex('#5d6268')); }   // parafusos
  }
}
function busPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; }
function busAt(P_, s) { const { pts, cum } = P_; s = Math.max(0, Math.min(P_.len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
  const a = pts[i - 1], b = pts[i], f = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
function busRoute(stop) {   // rota pelas ruas: vem de ~70 m antes, para no ponto (com o ponto à direita do ônibus) e segue reto ~420 m
  const G = roadGraph(); let best = null;
  for (const n of G) for (const e of n.e) { const dx = e.n.x - n.x, dz = e.n.z - n.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((stop.x - n.x) * dx + (stop.z - n.z) * dz) / l2)), px = n.x + dx * t, pz = n.z + dz * t, d = Math.hypot(stop.x - px, stop.z - pz);
    if (!best || d < best.d) { const fx = dx / Math.sqrt(l2), fz = dz / Math.sqrt(l2), right = (stop.x - px) * -fz + (stop.z - pz) * fx;   // lado direito de quem anda de n para e.n
      best = right >= 0 ? { d, a: n, b: e.n, px, pz } : { d, a: e.n, b: n, px, pz }; } }
  if (!best) return null;
  const walk = (from, prev, len) => { const out = []; let cur = from, pv = prev, L = 0, seen = new Set([from]);
    while (L < len) { const ain = Math.atan2(cur.z - pv.z, cur.x - pv.x); let pick = null, pt = 9;
      for (const e of cur.e) { if (e.n === pv || seen.has(e.n)) continue; let tr = Math.atan2(e.n.z - cur.z, e.n.x - cur.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; if (Math.abs(tr) < pt) { pt = Math.abs(tr); pick = e; } }
      if (!pick) break; L += pick.L; pv = cur; cur = pick.n; seen.add(cur); out.push(cur); }
    return out; };
  const fwd = walk(best.b, best.a, 420), back = walk(best.a, best.b, 70).reverse();
  const nodes = [...back.map(n => [n.x, n.z]), [best.a.x, best.a.z], [best.px, best.pz], [best.b.x, best.b.z], ...fwd.map(n => [n.x, n.z])].filter((p, i, A) => !i || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 0.3);
  const pts = nodes.map((p, i) => { const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * 1.9, p[1] + dx / l * 1.9]; });   // pela direita da rua
  const P_ = busPath(pts); let sStop = 0, bd = 1e9; for (let s = 0; s < P_.len; s += 0.5) { const q = busAt(P_, s), d = Math.hypot(q[0] - stop.x, q[1] - stop.z); if (d < bd) { bd = d; sStop = s; } }
  P_.stop = sStop; return P_;
}
function busSerrinhaRoute() { const R = SITIO_DATA.road, P_ = busPath([[R.a[0], R.a[2]], [R.b[0], R.b[2]]]), st = BUS_STOPS.find(s => s.kind === 'serrinha'); let sStop = 0, bd = 1e9;
  for (let s = 0; s < P_.len; s += 0.5) { const q = busAt(P_, s), d = Math.hypot(q[0] - st.x, q[1] - st.z); if (d < bd) { bd = d; sStop = s; } } P_.stop = sStop; return P_; }
function busGo() {   // começa a viagem a partir do ponto em que o jogador está
  const st = BUS.near; if (!st || BUS.trip || player.car || player.sit) return; if (BOLA.held) bolaDrop();
  const toSer = st.kind === 'bairro', P_ = toSer ? busRoute(st) : busSerrinhaRoute(); if (!P_) return;
  const bai = BUS_STOPS.filter(s => s.kind === 'bairro'), dest = toSer ? BUS_STOPS.find(s => s.kind === 'serrinha') : bai[bai.length - 1] || bai[0];   // volta para o ponto em frente à entrada da AEDB
  BUS.trip = { ph: 'vem', P: P_, s: Math.max(0, P_.stop - 70), toSer, dest, t: 0, sign: toSer ? 'SERRINHA' : 'BAIRRO', camDist: cam.dist };
  const sk = document.getElementById('busSkip'); if (sk) sk.style.display = 'none';
}
// mapa em pixel art da viagem (Resende → Penedo → Serrinha), com o ônibus andando pela estrada
const TRIP = [[-22.4874, -44.4770, 'Morada da Colina'], [-22.4800, -44.4790], [-22.4720, -44.4950], [-22.4640, -44.5170], [-22.4560, -44.5260], [-22.4430, -44.5270, 'Penedo'], [-22.4300, -44.5210], [-22.4180, -44.5110], [-22.4058, -44.5048, 'Pórtico'], [-22.3990, -44.5200], [-22.3925, -44.5350], [-22.3890, -44.5480], [-22.3875, -44.5583, 'Serrinha']];
function tripAnim(dir, done) {
  const cv = document.getElementById('busCv'), busOv = document.getElementById('busOv'), g = cv.getContext('2d'), Wc = 320, Hc = 180; cv.width = Wc; cv.height = Hc;
  const lon0 = -44.575, lon1 = -44.455, lat0 = -22.380, lat1 = -22.497;
  const X = lon => 14 + (lon - lon0) / (lon1 - lon0) * (Wc - 28), Y = lat => 26 + (lat - lat0) / (lat1 - lat0) * (Hc - 44);
  const pts = TRIP.map(p => [X(p[1]), Y(p[0]), p[2]]); if (dir < 0) pts.reverse();
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1], DUR = 6500, t0 = performance.now(), rnd = k => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };
  busOv.style.display = 'flex'; document.getElementById('busCap').textContent = dir > 0 ? 'MORADA DA COLINA  →  SERRINHA' : 'SERRINHA  →  MORADA DA COLINA';
  const at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; };
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / DUR), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, now = performance.now() / 1000;
    // chão: verde em blocos, serra ao norte (mais escura e alta), rio Paraíba embaixo
    for (let y = 0; y < Hc; y += 4) for (let x = 0; x < Wc; x += 4) { const n = rnd(x * 0.37 + y * 1.91), hgt = 1 - y / Hc; g.fillStyle = hgt > 0.62 ? (n < 0.5 ? '#2f5a33' : '#36653a') : hgt > 0.4 ? (n < 0.5 ? '#4f8a45' : '#58934b') : (n < 0.5 ? '#6fa64a' : '#79ad50'); g.fillRect(x, y, 4, 4); }
    for (let x = 0; x < Wc; x += 4) { const top = 6 + Math.round((Math.sin(x * 0.05) * 6 + Math.sin(x * 0.13 + 1) * 3 + 10) / 2) * 2; g.fillStyle = '#5c6f80'; g.fillRect(x, 0, 4, top); g.fillStyle = '#e8eef3'; if (x > 40 && x < 110) g.fillRect(x, 0, 4, Math.max(0, top - 10)); }   // Agulhas Negras no fundo
    g.fillStyle = '#2f78b8'; for (let x = 0; x < Wc; x += 4) g.fillRect(x, Hc - 16 + Math.round(Math.sin(x * 0.04) * 3), 4, 6);   // rio Paraíba do Sul
    g.fillStyle = '#5a5b62'; for (let x = 0; x < Wc; x += 2) g.fillRect(x, Hc - 26 + Math.round(Math.sin(x * 0.04 + 0.5) * 2), 2, 3);   // Via Dutra
    // estrada da viagem
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let j = 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; g.fillStyle = '#c79e72'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); } }
    // rastro já percorrido
    const sNow = e * L; for (let s = 0; s < sNow; s += 5) { const [x, y] = at(s); g.fillStyle = '#ffd84a'; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
    // lugares
    for (const p of TRIP) if (p[2]) { const x = Math.round(X(p[1])), y = Math.round(Y(p[0])), big = p[2] === 'Morada da Colina' || p[2] === 'Serrinha';
      g.fillStyle = '#b5532f'; g.fillRect(x - 4, y - 7, 8, 3); g.fillStyle = '#f1ece0'; g.fillRect(x - 3, y - 4, 6, 5); if (big) { g.fillStyle = '#b5532f'; g.fillRect(x + 3, y - 4, 6, 2); g.fillStyle = '#efe1b8'; g.fillRect(x + 4, y - 2, 4, 3); }
      g.font = '8px monospace'; g.fillStyle = '#10140f'; g.fillText(p[2], x - g.measureText(p[2]).width / 2 + 1, y + 11); g.fillStyle = '#ffffff'; g.fillText(p[2], x - g.measureText(p[2]).width / 2, y + 10); }
    // cachoeira perto da Serrinha
    { const x = Math.round(X(-44.5744)), y = Math.round(Y(-22.3846)); g.fillStyle = '#e6f6fa'; g.fillRect(x, y - 8, 2, 8); g.fillStyle = '#2fa8a6'; g.fillRect(x - 3, y, 8, 3); }
    // nuvens
    for (let i = 0; i < 4; i++) { const x = ((i * 97 + now * 8) % (Wc + 60)) - 40, y = 30 + i * 21; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(Math.round(x), y, 22, 5); g.fillRect(Math.round(x) + 5, y - 3, 12, 3); }
    // ônibus (vista de cima, pixelado) + poeirinha
    const [bx, by, ba] = at(sNow), c = Math.cos(ba), sn = Math.sin(ba), px = (u, v, col) => { g.fillStyle = col; g.fillRect(Math.round(bx + c * u - sn * v), Math.round(by + sn * u + c * v), 2, 2); };
    for (let u = -6; u <= 6; u += 1.5) for (let v = -2; v <= 2; v += 1.5) px(u, v, Math.abs(v) > 1.4 ? '#1f8a4c' : '#f3f1ea');
    px(6, 0, '#23384a'); px(-7, 0, '#d63b2f');
    for (let k2 = 1; k2 < 5; k2++) { const [dx, dy] = at(Math.max(0, sNow - k2 * 4)); g.fillStyle = 'rgba(214,190,150,' + (0.6 - k2 * 0.12) + ')'; g.fillRect(Math.round(dx), Math.round(dy), 3, 3); }
    if (k < 1) requestAnimationFrame(tick); else setTimeout(done, 350);
  };
  tick();
}
function busFade(on, txt) { const f = document.getElementById('busFade'); if (!f) return; if (txt !== undefined) f.querySelector('b').textContent = txt; f.style.opacity = on ? '1' : '0'; f.style.pointerEvents = on ? 'auto' : 'none'; }
// subir/descer do ônibus: caminho do personagem (anda até a porta, vira, sobe os dois degraus e entra; ou o contrário pela porta do meio)
function busBoardAnim(q, arrive) {
  const G = BUSG, a = q[2], ax = [Math.cos(a), Math.sin(a)], az = [-Math.sin(a), Math.cos(a)], d = arrive ? G.D2 : G.D1, um = (d[0] + d[1]) / 2;
  const W = (u, v) => [q[0] + ax[0] * u + az[0] * v, q[1] + ax[1] * u + az[1] * v];
  const out = W(um, G.W + 0.6), s1 = W(um, G.W - 0.2), s2 = W(um, G.W - 0.54), fl = W(um, G.W - 0.95), deep = W(um - (arrive ? -0.5 : 0.55), G.W - 1.45), aIn = a - Math.PI / 2, aOut = a + Math.PI / 2;
  const segs = [];
  const walk = (p0, p1, y0, y1, dur, sp, fa) => segs.push({ p0, p1, y0, y1, dur, sp, fa });
  if (!arrive) {
    const S = [player.x, player.z], dd = Math.hypot(out[0] - S[0], out[1] - S[1]);
    walk(S, S, 0, 0, 0.35, 0, null);                                   // espera a porta abrir
    if (dd > 0.05) walk(S, out, 0, 0, Math.max(0.3, dd / 2.1), 4.2, null);   // anda até a porta
    walk(out, out, 0, 0, 0.25, 0, aIn);                                // vira para a porta
    walk(out, s1, 0, G.S1, 0.42, 2.2, aIn, 1); walk(s1, s2, G.S1, G.S2, 0.42, 2.2, aIn, 1); walk(s2, fl, G.S2, G.FLR, 0.42, 2.2, aIn, 1);   // degraus
    walk(fl, deep, G.FLR, G.FLR, 0.45, 2.6, null);                     // entra e vai para o corredor
    return { segs, t0: 0, dur: segs.reduce((t, g) => t + g.dur, 0) };
  }
  let E = W(um, 2.3); if (!freeAt(E[0], E[1], 0.35)) E = W(um, 2.0);
  walk(deep, fl, G.FLR, G.FLR, 0.4, 2.6, null);                        // vem do corredor
  walk(fl, fl, G.FLR, G.FLR, 0.2, 0, aOut);
  walk(fl, s2, G.FLR, G.S2, 0.42, 2.2, aOut); walk(s2, s1, G.S2, G.S1, 0.42, 2.2, aOut); walk(s1, out, G.S1, 0, 0.42, 2.2, aOut);   // desce os degraus
  walk(out, E, 0, 0, 0.55, 3.0, aOut);                                 // sai da frente da porta
  return { segs, t0: 0.6, dur: segs.reduce((t, g) => t + g.dur, 0) };
}
function busAnimAt(segs, t) {
  if (t < 0) return null; let g = segs[segs.length - 1], f = 1;
  for (const s of segs) { if (t <= s.dur) { g = s; f = s.dur ? t / s.dur : 1; break; } t -= s.dur; }
  const x = g.p0[0] + (g.p1[0] - g.p0[0]) * f, z = g.p0[1] + (g.p1[1] - g.p0[1]) * f, dx = g.p1[0] - g.p0[0], dz = g.p1[1] - g.p0[1];
  let a = g.fa != null ? g.fa : Math.hypot(dx, dz) > 0.01 ? Math.atan2(dz, dx) : player.a;
  if (g.fa != null && g.sp === 0) { let da = g.fa - player.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; a = player.a + da * Math.min(1, f * 1.6 + 0.15); }
  // degrau: o pé sobe/desce rápido no começo do passo e o corpo dá um impulsinho
  const k = Math.min(1, f * 1.7), e = k * k * (3 - 2 * k), y = g.y0 + (g.y1 - g.y0) * e + (g.y1 !== g.y0 ? Math.sin(Math.min(1, f * 1.7) * Math.PI) * 0.06 : 0);
  return { x, z, y, a, sp: f < 1 ? g.sp : 0 };
}
function busFrame(B, dt) {
  const btn = document.getElementById('btnBus'), Tr = BUS.trip;
  // botão no ponto
  let near = null; if (!Tr && !player.car && !player.sit) for (const s of BUS_STOPS) if (Math.hypot(player.x - s.x, player.z - s.z) < 3.2) near = s;
  BUS.near = near;
  if (btn) { const k = near ? near.kind : ''; if (btn.dataset.k !== k) { btn.dataset.k = k; btn.innerHTML = k === 'bairro' ? '🚌 IR PARA A SERRINHA <span class="k">(X)</span>' : '🚌 VOLTAR PARA O BAIRRO <span class="k">(X)</span>'; } btn.style.display = near && !SEAT_NEAR ? '' : 'none'; }
  if (!Tr) return;
  Tr.t += dt; const P_ = Tr.P, skip = document.getElementById('busSkip');
  const drive = (target, vmax, acc) => { const rem = target - Tr.s, v = Math.min(vmax, Math.sqrt(Math.max(0, 2 * acc * Math.max(0, rem))) + 0.3, (Tr.v || 0) + acc * dt * 1.6); Tr.v = Math.max(0, Math.min(v, rem / Math.max(dt, 1e-3))); Tr.s += Tr.v * dt; return rem - Tr.v * dt < 0.05; };
  if (Tr.ph === 'vem') { if (drive(P_.stop, 11, 2.5)) { Tr.ph = 'para'; Tr.t = 0; Tr.v = 0; Tr.hissO = Tr.hissC = 0; if (Tr.pos) busHiss(Tr.pos[0], Tr.pos[1], 'freio'); } }
  else if (Tr.ph === 'para') {   // parado no ponto: abre a porta, o personagem sobe (porta da frente) ou desce (porta do meio), fecha a porta
    const q = busAt(P_, P_.stop);
    if (!Tr.anim) Tr.anim = busBoardAnim(q, Tr.arrive);
    const A = Tr.anim, tt = Tr.t, dk = Tr.arrive ? 'door2' : 'door1';
    if (!Tr.hissO && tt > 0.15 && Tr.pos) { Tr.hissO = 1; busHiss(Tr.pos[0], Tr.pos[1], 'porta'); }   // porta abrindo
    if (A.closeAt && !Tr.hissC && tt > A.closeAt && Tr.pos) { Tr.hissC = 1; busHiss(Tr.pos[0], Tr.pos[1], 'porta'); }   // porta fechando
    Tr[dk] = Math.max(0, Math.min(1, (tt - 0.15) / 0.7)) * (A.closeAt ? Math.max(0, 1 - (tt - A.closeAt) / 0.7) : 1);
    const r = A.closeAt ? null : busAnimAt(A.segs, tt - A.t0);
    if (r) {
      if (Tr.arrive && player.onBus && tt >= A.t0) { player.onBus = false; }
      player.busAnim = true; player.x = r.x; player.z = r.z; player.a = r.a; player.by = r.y; player.speed = r.sp; player.walk = (player.walk || 0) + dt * r.sp * 2.3;
      if (!Tr.arrive && cam.dist < 9) cam.dist += (9 - cam.dist) * Math.min(1, dt * 3);
    }
    if (!A.closeAt && tt - A.t0 >= A.dur) {   // terminou de subir/descer
      A.closeAt = tt + (Tr.arrive ? 0.2 : 0.35);
      if (Tr.arrive) { player.busAnim = false; player.by = 0; player.speed = 0; cam.dist = Tr.camDist; player.busArr = { t: performance.now(), ser: !!inSerrinha(player.x, player.z) }; }
      else { player.onBus = true; player.busAnim = false; player.by = 0; cam.dist = Math.max(cam.dist, 16); }
    }
    if (A.closeAt && tt > A.closeAt + 0.9) { Tr.ph = 'vai'; Tr.t = 0; Tr[dk] = 0; Tr.anim = null; if (!Tr.arrive && skip) skip.style.display = ''; } }
  else if (Tr.ph === 'vai') { Tr.v = Math.min(Tr.arrive ? 10 : 13, (Tr.v || 0) + 2.6 * dt); Tr.s += Tr.v * dt;
    if (!Tr.arrive && (Tr.t > 11 || Tr.s >= P_.len - 1 || Tr.skip)) { Tr.ph = 'mapa'; Tr.t = 0; if (skip) skip.style.display = 'none'; tripAnim(Tr.toSer ? 1 : -1, () => { Tr.mapDone = true; }); }   // mapinha da viagem, de ponta a ponta
    if (Tr.arrive && (Tr.t > 6 || Tr.s >= P_.len - 1)) { BUS.trip = null; return; } }
  else if (Tr.ph === 'mapa') { if (Tr.mapDone) { Tr.ph = 'escuro'; Tr.t = 1.4; busFade(true, ''); const ov = document.getElementById('busOv'); if (ov) ov.style.display = 'none'; } }
  else if (Tr.ph === 'escuro' && Tr.t > 1.4) {   // chega no destino: o ônibus vem pela rua de lá e para no ponto
    const toSer = Tr.toSer, P2 = toSer ? busSerrinhaRoute() : busRoute(Tr.dest); if (!P2) { BUS.trip = null; player.onBus = false; busFade(false); return; }
    BUS.trip = { ph: 'vem', P: P2, s: Math.max(0, P2.stop - 55), arrive: true, toSer, sign: toSer ? 'SERRINHA' : 'BAIRRO', t: 0, camDist: Tr.camDist, v: 9 };
    const q = busAt(P2, P2.stop - 55); player.x = q[0]; player.z = q[1]; setTimeout(() => busFade(false), 250); return; }
  const q = busAt(P_, Tr.s); if (player.onBus) { player.x = q[0]; player.z = q[1]; player.a = q[2]; player.speed = 0; }
  Tr.wr = (Tr.wr || 0) + (Tr.v || 0) * dt / BUSG.WR;
  Tr.pos = [q[0], q[1]];
  busMesh(B, q[0], q[1], q[2], Tr.sign, { door1: Tr.door1, door2: Tr.door2, wr: Tr.wr, brake: Tr.ph === 'para' || (Tr.ph === 'vem' && P_.stop - Tr.s < 25), blink: Tr.ph === 'para' || (Tr.ph === 'vem' && P_.stop - Tr.s < 40) });
}
{ const b = document.getElementById('btnBus'); if (b) { b.addEventListener('click', e => { e.stopPropagation(); busGo(); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
  const k = document.getElementById('busSkip'); if (k) { k.addEventListener('click', e => { e.stopPropagation(); if (BUS.trip) BUS.trip.skip = true; }); k.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); } }
window.__bus = { BUS, BUS_STOPS, busGo, busRoute };
// prévia do sítio: telhado da casa (some com o personagem dentro) e começo do passeio na entrada
function sitioFrame(B) {
  const S = SITIO_DATA, T = S.T, R = S.roof, lob = document.getElementById('lobby');
  if (FIRE && Math.hypot(player.x - FIRE[0], player.z - FIRE[2]) < 120) {   // fogueira: chamas tremulando e fumaça subindo e se espalhando com o vento
    const t = performance.now() / 1000, [fx, fy, fz] = FIRE, FL = [hex('#ffcf3a'), hex('#ff9a2a'), hex('#f05a1e')];
    for (let k = 0; k < 7; k++) { const a = k * 2.4 + t * (1.5 + k * 0.2), r_ = 0.12 * Math.sin(k * 1.7) , h = 0.25 + 0.2 * Math.abs(Math.sin(t * 7 + k * 1.3)), w = 0.07 + 0.03 * Math.sin(t * 9 + k);
      box(B, frame(fx + Math.cos(a) * r_, fy + 0.12, fz + Math.sin(a) * r_, a), -w, w, 0, h * (k < 3 ? 1.3 : 0.9), -w, w, FL[k % 3], FL[(k + 1) % 3], F_GLOW); }
    box(B, frame(fx, fy + 0.1, fz, t), -0.16, 0.16, 0, 0.06, -0.16, 0.16, hex('#ff7a22'), hex('#c84a14'), F_GLOW);   // brasas
    for (let k = 0; k < 14; k++) { const ph = ((t * 0.32 + k / 14) % 1), y = fy + 0.5 + ph * 3.6, drift = ph * ph * 1.6, sz = 0.07 + ph * 0.28 * (1 - ph * 0.55), g = Math.round(150 + ph * 70);
      if (ph > 0.92) continue; box(B, frame(fx + drift + Math.sin(t * 1.3 + k) * 0.12 * ph, y, fz + drift * 0.4 + Math.cos(t + k * 2) * 0.1 * ph, k), -sz, sz, -sz, sz, -sz, sz, [g, g, g], [g - 15, g - 15, g - 15]); } }
  const lx = player.x - T.o[0], lz = player.z - T.o[2], [u0, u1, v0, v1, bu0, bu1, bv1] = S.house; if ((lx > u0 && lx < u1 && lz > v0 && lz < v1) || (lx > bu0 && lx < bu1 && lz > v1 - 0.1 && lz < bv1)) return;
  const TL = hex('#a4523a'), TL2 = hex('#8f4632'), ym = (R.v0 + R.v1) / 2;
  if (R.b) { const b = R.b, um = (b.u0 + b.u1) / 2, yt = R.y0 + 1.0;   // telhado do cômodo de trás (duas águas ao longo de v)
    for (let k = 0; k < 6; k++) { const f0 = k / 6, f1 = (k + 1) / 6, c = k % 2 ? TL : TL2, y0 = R.y0 + (yt - R.y0) * f0, y1 = R.y0 + (yt - R.y0) * f1;
      const a0 = b.u0 + (um - b.u0) * f0, a1 = b.u0 + (um - b.u0) * f1; B.quad(P(T, a0, y0, b.v1), P(T, a0, y0, R.v1 - 0.6), P(T, a1, y1, R.v1 - 0.6), P(T, a1, y1, b.v1), N(T, -0.6, 0.8, 0), c, F_PLAIN);
      const c0 = b.u1 - (b.u1 - um) * f0, c1 = b.u1 - (b.u1 - um) * f1; B.quad(P(T, c1, y1, b.v1), P(T, c1, y1, R.v1 - 0.6), P(T, c0, y0, R.v1 - 0.6), P(T, c0, y0, b.v1), N(T, 0.6, 0.8, 0), c, F_PLAIN); }
    B.tri(P(T, b.u0, R.y0, b.v1), P(T, b.u1, R.y0, b.v1), P(T, um, yt, b.v1), N(T, 0, 0, 1), hex('#ecebe5'), F_PLAIN); }
  for (let k = 0; k < 8; k++) { const f0 = k / 8, f1 = (k + 1) / 8, c = k % 2 ? TL : TL2;
    const a0 = R.v0 + (ym - R.v0) * f0, a1 = R.v0 + (ym - R.v0) * f1, y0 = R.y0 + (R.y1 - R.y0) * f0, y1 = R.y0 + (R.y1 - R.y0) * f1;
    B.quad(P(T, R.u0, y0, a0), P(T, R.u1, y0, a0), P(T, R.u1, y1, a1), P(T, R.u0, y1, a1), N(T, 0, 0.8, -0.6), c, F_PLAIN);
    const b0 = R.v1 - (R.v1 - ym) * f0, b1 = R.v1 - (R.v1 - ym) * f1;
    B.quad(P(T, R.u0, y1, b1), P(T, R.u1, y1, b1), P(T, R.u1, y0, b0), P(T, R.u0, y0, b0), N(T, 0, 0.8, 0.6), c, F_PLAIN); }
  for (const u of [R.u0, R.u1]) B.tri(P(T, u, R.y0, R.v0), P(T, u, R.y0, R.v1), P(T, u, R.y1, ym), N(T, u < 0 ? -1 : 1, 0, 0), hex('#ecebe5'), F_PLAIN);   // oitões
}
// ---- placares: recorde do bairro (online, quem tem a maior sequência) e o seu recorde ----
const FONT5 = (() => { const F = {}, D = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111',
  J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  ':': '000010000010000', '-': '000000111000000', '.': '000000000000010', '?': '110001010000010' };
  for (const k in D) F[k] = D[k]; return F; })();
const NETREC = { c: null, g: null, on: false, err: false };
const recClean = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim();
const recAcc = () => { const NK = window.__net && window.__net.nick; return NK && NK.isAcc() && NK.n ? NK : null; };
const recName = () => { const NK = recAcc(); if (NK) return recClean(NK.n) || 'JOGADOR'; const n = String(player.n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim(); return n || 'ANONIMO'; };
function netRecInit() {   // liga o placar online na primeira vez que alguém chega perto de uma placa
  const N = window.__net; if (NETREC.on || !N || !N.ready || !window.FIREBASE_CONFIG) return; NETREC.on = true;
  N.ready().then(() => N.db.ref('recordes').on('value', sn => { const v = sn.val() || {}; for (const k of ['c', 'g']) NETREC[k] = v[k] && typeof v[k].v === 'number' ? v[k] : null; NETREC.ok = true; netRecPush(); },
    e => { NETREC.err = true; console.warn('recordes', e && e.code); })).catch(e => { NETREC.err = true; });
}
function netRecPush() {   // meu recorde é maior que o do bairro? sobe (a regra do banco só aceita se for maior mesmo)
  const N = window.__net, NK = recAcc(); if (!NETREC.on || NETREC.err || !N || !N.db || !N.uid || !NK || NK.uid !== N.uid) return;   // só quem tem conta (apelido fixo) entra no placar do bairro
  for (const [k, mine] of [['c', BOLA.rec.s || 0], ['g', BOLA.rec.gs || 0]]) {
    const cur = NETREC[k]; if (!mine || (cur && cur.v >= mine) || NETREC['busy' + k]) continue; NETREC['busy' + k] = true;
    N.db.ref('recordes/' + k).set({ v: mine, n: String(NK.n).slice(0, 16), u: N.uid, t: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}).finally(() => { NETREC['busy' + k] = false; }); }
}
function placaFrame(B) {
  const CYA = hex('#7fd6ff'), YEL = hex('#ffd84a'), WHT = hex('#f2f4f6'), GRN = hex('#7be38a'), PANEL = hex('#14181f'), RIM = hex('#3b4350'), POST = hex('#5b636e');
  for (const P0 of BOLA_PLACAS) {
    const d = Math.hypot(P0.x - player.x, P0.z - player.z); if (d > 90) continue; netRecInit();
    const rows = [], name = r => { const NK = window.__net && window.__net.nick, live = NK && r && r.u ? NK.nameOf(r.u) : ''; return r ? recClean(live || r.n || '?').slice(0, 10) : ''; };
    for (const k of P0.cats) { const mine = k === 'c' ? BOLA.rec.s || 0 : BOLA.rec.gs || 0, on = NETREC.ok && !NETREC.err;
      const best = on ? (NETREC[k] && (!mine || NETREC[k].v >= mine) || !recAcc() ? NETREC[k] : { v: mine, n: recName() }) : null;   // meu recorde ainda subindo: já mostra
      rows.push([k === 'c' ? 'CESTAS SEGUIDAS' : 'GOLS SEGUIDOS', YEL]);
      rows.push([best ? best.v + '  ' + name(best) : on ? 'SEM RECORDE' : '--', WHT]); }
    const px = 0.07, lh = 7.5 * px, Hh = rows.length * lh + 0.3, W = P0.W, y0 = surfAt(P0.x, P0.z), yb = y0 + P0.yb, T = frame(P0.x, 0, P0.z, P0.a);
    for (const sd of [-1, 1]) box(B, T, sd * (W / 2 - 0.25) - 0.07, sd * (W / 2 - 0.25) + 0.07, y0 - 0.3, yb + 0.1, -0.12, 0.02, POST, POST);
    const HB = 0.5, hp = 0.055, BAND = hex('#1d3f7a');   // faixa de cima: "PLACAR DE RECORDES"
    box(B, T, -W / 2 - 0.06, W / 2 + 0.06, yb - 0.06, yb + Hh + HB + 0.06, -0.1, -0.02, RIM, RIM); box(B, T, -W / 2, W / 2, yb, yb + Hh, -0.02, 0.0, PANEL, PANEL);
    box(B, T, -W / 2, W / 2, yb + Hh, yb + Hh + HB, -0.02, 0.0, BAND, BAND);
    if (d > 45) continue;   // de longe só a placa
    [['PLACAR DE RECORDES', WHT, hp, yb + Hh + HB / 2 + 2.5 * hp]].concat(rows.map(([t, c], ri) => [t, c, px, yb + Hh - 0.15 - ri * lh])).forEach(([txt, col, px, yt]) => { const n = txt.length, u0 = -n * 4 * px / 2 + px / 2;
      for (let i = 0; i < n; i++) { const g = FONT5[txt[i]]; if (!g) continue;
        for (let q = 0; q < 15; q++) if (g[q] === '1') { const cx = u0 + (i * 4 + q % 3) * px, cy = yt - Math.floor(q / 3) * px;
          B.quad(P(T, cx, cy - px * 0.9, 0.005), P(T, cx + px * 0.9, cy - px * 0.9, 0.005), P(T, cx + px * 0.9, cy, 0.005), P(T, cx, cy, 0.005), N(T, 0, 0, 1), col, F_PLAIN); } } });
  }
}
// ---------------- DAMA (regras brasileiras): tabuleiro 8x8, 12 peças cada, captura obrigatória com lei da maioria,
// peão anda para frente e captura para frente e para trás, dama voadora; só promove se TERMINAR o lance na última fileira.
// Tabuleiro: string de 64 casas, linha 0 em cima. 'w'/'W' = brancas (jogador 1, embaixo, sobem), 'b'/'B' = vermelhas (jogador 2), '.' vazia.
const DAMA_INI = (() => { let s = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) s += (r + c) % 2 ? (r < 3 ? 'b' : r > 4 ? 'w' : '.') : '.'; return s; })();
const damaSide = ch => ch === 'w' || ch === 'W' ? 1 : ch === 'b' || ch === 'B' ? 2 : 0;
function damaMoves(b, side) {   // lances legais do lado: [{ f, path: [casas], caps: [casas capturadas] }]
  const own = side, en = side === 1 ? 2 : 1, fwd = side === 1 ? -1 : 1, D = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ok = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const caps = [], quiet = [];
  for (let i = 0; i < 64; i++) {
    const ch = b[i]; if (damaSide(ch) !== own) continue; const king = ch === 'W' || ch === 'B', r0 = i >> 3, c0 = i & 7;
    const at = (r, c, from) => { const k = r * 8 + c; return k === from ? '.' : b[k]; };   // a casa de saída conta como vazia durante a captura
    const dfs = (r, c, taken, path) => {
      let more = false;
      for (const [dr, dc] of D) {
        if (!king) {
          const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if (!ok(r2, c2)) continue;
          const k1 = r1 * 8 + c1; if (damaSide(at(r1, c1, i)) !== en || taken.includes(k1) || at(r2, c2, i) !== '.') continue;
          more = true; dfs(r2, c2, taken.concat(k1), path.concat(r2 * 8 + c2));
        } else {
          let r1 = r + dr, c1 = c + dc; while (ok(r1, c1) && at(r1, c1, i) === '.') { r1 += dr; c1 += dc; }
          if (!ok(r1, c1)) continue; const k1 = r1 * 8 + c1; if (damaSide(at(r1, c1, i)) !== en || taken.includes(k1)) continue;
          let r2 = r1 + dr, c2 = c1 + dc; while (ok(r2, c2) && at(r2, c2, i) === '.') { more = true; dfs(r2, c2, taken.concat(k1), path.concat(r2 * 8 + c2)); r2 += dr; c2 += dc; }
        }
      }
      if (!more && taken.length) caps.push({ f: i, path, caps: taken });
    };
    dfs(r0, c0, [], []);
    if (!caps.length) for (const [dr, dc] of D) {
      if (!king && dr !== fwd) continue;
      let r = r0 + dr, c = c0 + dc; while (ok(r, c) && b[r * 8 + c] === '.') { quiet.push({ f: i, path: [r * 8 + c], caps: [] }); if (!king) break; r += dr; c += dc; }
    }
  }
  if (caps.length) { const mx = Math.max(...caps.map(m => m.caps.length)); return caps.filter(m => m.caps.length === mx); }
  return quiet;
}
function damaApply(b, m) {   // devolve o tabuleiro depois do lance (peças capturadas saem no fim; promove se parar na última fileira)
  const a = b.split(''), ch = a[m.f], to = m.path[m.path.length - 1], r = to >> 3;
  a[m.f] = '.'; for (const k of m.caps) a[k] = '.';
  a[to] = ch === 'w' && r === 0 ? 'W' : ch === 'b' && r === 7 ? 'B' : ch;
  return a.join('');
}

// ---- partida: online (bairro) fica em /dama no banco, igual para todos; sozinho (ou em sala) é contra o computador ----
// estado: { p1, n1, p2, n2: quem está sentado; b: tabuleiro; tu: de quem é a vez (1/2); w: 0 em jogo, 1/2 venceu, 3 empate; why; nc: lances sem captura nem peão; lm: último lance "f-a-b-c" }
const DAMA = { st: null, seat: 0, watch: false, sel: -1, ref: null, cpu: false, cpuT: 0, busy: false, hint: '' };
const damaOnline = () => { const N = window.__net; return !!(N && N.online && !N.base && N.db); };
const damaAlive = uid => { const N = window.__net; if (!uid || !N) return false; if (uid === N.uid) return true; const o = N.others.get(uid); return !!(o && !o.stale); };
function damaSeatTaken(role) { if (role !== 1 && role !== 2) return false; const st = DAMA.st; if (!damaOnline() || !st) return false; const u = st['p' + role]; return !!u && u !== window.__net.uid && damaAlive(u); }
const damaFresh = (st, n1, n2) => ({ p1: st ? st.p1 || '' : '', n1: st ? st.n1 || '' : '', p2: st ? st.p2 || '' : '', n2: st ? st.n2 || '' : '', b: DAMA_INI, tu: 1, w: 0, why: '', nc: 0, lm: '', mv: 0 });
function damaListen(on) {   // só escuta o banco perto da mesa
  const N = window.__net;
  if (on && !DAMA.ref && damaOnline()) { DAMA.ref = N.db.ref('dama'); DAMA.ref.on('value', s => { if (DAMA.cpu) return; DAMA.st = s.val(); damaNote(); damaUi(); }, e => console.warn('dama', e && e.code)); }
  if ((!on || !damaOnline()) && DAMA.ref) { DAMA.ref.off(); DAMA.ref = null; if (!DAMA.cpu) DAMA.st = null; }
}
function damaTx(fn) {   // transação no estado da mesa (online)
  const N = window.__net; if (!damaOnline()) return Promise.resolve(false);
  return N.db.ref('dama').transaction(cur => fn(cur ? Object.assign({}, cur) : null)).then(r => r.committed).catch(e => { console.warn('dama tx', e && e.code); DAMA.hint = 'Não consegui falar com o servidor da dama.'; damaUi(); return false; });
}
function damaSit(role) {
  DAMA.sel = -1; DAMA.hint = ''; damaListen(true);
  const ui = document.getElementById('damaUi'); if (ui) ui.style.display = '';
  if (role === 'w') { DAMA.watch = true; DAMA.seat = 0; damaUi(); return; }
  if (!damaOnline()) {   // sozinho: contra o computador (ele joga com as vermelhas)
    DAMA.cpu = true; DAMA.watch = false; DAMA.seat = 1; DAMA.st = Object.assign(damaFresh(null), { p1: 'eu', n1: player.n || 'Você', p2: 'cpu', n2: 'Computador' }); damaUi(); return; }
  const N = window.__net, me = N.uid, nm = String(N.name || player.n || '?').slice(0, 16);
  DAMA.seat = role; DAMA.watch = false; damaUi();
  damaTx(cur => {
    const st = cur || damaFresh(null), k = 'p' + role;
    if (st[k] && st[k] !== me && damaAlive(st[k])) return;   // alguém chegou antes: aborta (vira espectador)
    if (st.p1 === me && role === 2) { st.p1 = ''; st.n1 = ''; } if (st.p2 === me && role === 1) { st.p2 = ''; st.n2 = ''; }
    st[k] = me; st['n' + role] = nm;
    const other = st['p' + (3 - role)];
    if (!st.b || st.w || !(other && damaAlive(other)) && st.mv) Object.assign(st, damaFresh(st));   // partida nova quando não há uma em andamento
    st.t = firebase.database.ServerValue.TIMESTAMP; return st;
  }).then(ok => {
    if (ok) { N.db.ref('dama/p' + role).onDisconnect().set(''); }
    else if (player.sit && player.sit.dama) { DAMA.seat = 0; DAMA.watch = true; DAMA.hint = 'Esse lugar já está ocupado — você está assistindo.'; damaUi(); }
  });
}
function damaStand() {
  const ui = document.getElementById('damaUi'); if (ui) ui.style.display = 'none';
  const role = DAMA.seat; DAMA.seat = 0; DAMA.watch = false; DAMA.sel = -1;
  if (DAMA.cpu) { DAMA.cpu = false; DAMA.st = null; return; }
  if (!role || !damaOnline()) return; const N = window.__net, me = N.uid;
  N.db.ref('dama/p' + role).onDisconnect().cancel();
  damaTx(cur => { if (!cur || cur['p' + role] !== me) return;
    if (cur.b && !cur.w && cur.mv > 0 && cur['p' + (3 - role)]) { cur.w = 3 - role; cur.why = (cur['n' + role] || '?') + ' levantou da mesa'; }   // largou a partida no meio
    cur['p' + role] = ''; cur['n' + role] = ''; cur.t = firebase.database.ServerValue.TIMESTAMP; return cur; });
}
function damaPlay(m, asSide) {
  const st = DAMA.st, me = asSide || DAMA.seat; if (!st || st.w || st.tu !== me) return;
  if (!DAMA.cpu && !(st['p' + (3 - DAMA.seat)] && damaAlive(st['p' + (3 - DAMA.seat)]))) { DAMA.hint = 'Espere alguém sentar do outro lado.'; damaUi(); return; }
  const apply = cur => { const side = cur.tu, nb = damaApply(cur.b, m), man = cur.b[m.f] === 'w' || cur.b[m.f] === 'b';
    cur.b = nb; cur.lm = [m.f].concat(m.path).join('-'); cur.mv = (cur.mv || 0) + 1; cur.nc = m.caps.length || man ? 0 : (cur.nc || 0) + 1; cur.tu = 3 - side;
    if (!damaMoves(nb, cur.tu).length) { cur.w = side; cur.why = 'sem lances para o adversário'; } else if (cur.nc >= 40) { cur.w = 3; cur.why = '20 lances de cada lado só com damas'; }
    return cur; };
  DAMA.sel = -1;
  if (DAMA.cpu) { apply(st); if (me === 1) DAMA.cpuT = performance.now() + 700 + 260 * m.path.length; damaUi(); return; }
  const prev = st.b; apply(st); damaUi();   // mostra já; o banco confirma
  damaTx(cur => { if (!cur || cur.b !== prev || cur.tu !== DAMA.seat || cur.w || cur['p' + DAMA.seat] !== window.__net.uid) return; return apply(cur); }).then(ok => { if (!ok) DAMA.hint = 'O lance não valeu (a partida mudou).'; });
}
function damaNew() {
  if (DAMA.cpu) { Object.assign(DAMA.st, damaFresh(DAMA.st)); DAMA.sel = -1; damaUi(); return; }
  damaTx(cur => { if (!cur || !(cur.p1 && cur.p2) || (cur.b && !cur.w && cur.mv)) return; Object.assign(cur, damaFresh(cur)); cur.t = firebase.database.ServerValue.TIMESTAMP; return cur; });
}
// animação: a peça desliza casa a casa pelo caminho do lance; as capturadas somem quando ela passa por cima
const DAMA_SEG = 0.26;   // segundos por trecho
function damaNote() {   // chamado sempre que o estado muda: se veio um lance novo, anima a partir do tabuleiro anterior
  const st = DAMA.st, sh = DAMA.shown; if (!st || !st.b) { DAMA.shown = null; DAMA.anim = null; return; }
  if (sh && sh.b === st.b) return;
  if (sh && st.lm && (st.mv || 0) === (sh.mv || 0) + 1) { const path = st.lm.split('-').map(Number); if (path.length > 1 && sh.b[path[0]] !== '.') DAMA.anim = { prev: sh.b, path, t0: performance.now(), dur: DAMA_SEG * 1000 * (path.length - 1) }; }
  else DAMA.anim = null;
  DAMA.shown = { b: st.b, mv: st.mv || 0 };
}
function damaPieces() {   // peças a desenhar agora: [{ r, c (podem ser fracionários), ch }]
  const st = DAMA.st, A = DAMA.anim, out = []; if (!st || !st.b) return out;
  const now = performance.now();
  if (!A || now - A.t0 >= A.dur) { DAMA.anim = null; for (let i = 0; i < 64; i++) if (st.b[i] !== '.') out.push({ r: i >> 3, c: i & 7, ch: st.b[i], i }); return out; }
  const p = (now - A.t0) / (DAMA_SEG * 1000), k = Math.min(A.path.length - 2, Math.floor(p)), f = p - k, e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
  const a = A.path[k], b = A.path[k + 1], dr = Math.sign((b >> 3) - (a >> 3)), dc = Math.sign((b & 7) - (a & 7));
  const gone = new Set();   // capturadas já ultrapassadas
  for (let j = 0; j <= k; j++) { const s0 = A.path[j], s1 = A.path[j + 1], er = Math.sign((s1 >> 3) - (s0 >> 3)), ec = Math.sign((s1 & 7) - (s0 & 7));
    for (let r = (s0 >> 3) + er, c = (s0 & 7) + ec; r !== (s1 >> 3); r += er, c += ec) { const q = r * 8 + c; if (A.prev[q] !== '.' && (j < k || ((r - (s0 >> 3)) / ((s1 >> 3) - (s0 >> 3))) < e)) gone.add(q); } }
  for (let i = 0; i < 64; i++) if (A.prev[i] !== '.' && i !== A.path[0] && !gone.has(i)) out.push({ r: i >> 3, c: i & 7, ch: A.prev[i], i });
  out.push({ r: (a >> 3) + ((b >> 3) - (a >> 3)) * e, c: (a & 7) + ((b & 7) - (a & 7)) * e, ch: A.prev[A.path[0]], mov: true, lift: Math.sin(Math.PI * f) });
  return out;
}
function damaFrame(B, dt) {
  const M = DAMA_MESA; if (!M) return;
  const d = Math.hypot(player.x - M.K.o[0], player.z - M.K.o[2]);
  damaListen(d < 70 || !!(player.sit && player.sit.dama));
  const st = DAMA.st, now = performance.now();
  // computador joga (lances legais aleatórios, preferindo os que não entregam peça)
  if (DAMA.cpu && st && !st.w && st.tu === 2 && now > DAMA.cpuT) {
    const ms = damaMoves(st.b, 2); if (ms.length) { const safe = ms.filter(m => { const nb = damaApply(st.b, m); return !damaMoves(nb, 1).some(x => x.caps.length); });
      const pick = (safe.length ? safe : ms)[Math.floor(Math.random() * (safe.length ? safe : ms).length)]; DAMA.cpuT = Infinity; damaPlay(pick, 2); } }
  // online: quem ficou sem adversário (o outro sumiu) ganha a partida
  if (!DAMA.cpu && st && damaOnline() && !st.w && st.mv && DAMA.seat && st['p' + DAMA.seat] === window.__net.uid) {
    const o = st['p' + (3 - DAMA.seat)]; if ((!o || !damaAlive(o)) && !DAMA.busy) { DAMA.busy = true; const role = DAMA.seat;
      damaTx(cur => { if (!cur || cur.w || cur['p' + role] !== window.__net.uid) return; const oo = cur['p' + (3 - role)]; if (oo && damaAlive(oo)) return; cur.w = role; cur.why = 'o adversário saiu'; cur['p' + (3 - role)] = ''; cur['n' + (3 - role)] = ''; return cur; }).finally(() => { DAMA.busy = false; }); } }
  if (DAMA.anim || now - (DAMA.uiT || 0) > 1000) { DAMA.uiT = now; damaUi(); }   // atualiza quem está na mesa
  // peças na mesa (todo mundo vê de perto)
  if (!st || !st.b || d > 40) return;
  const K = M.K, y = 0.805, WP = hex('#f3efe4'), WP2 = hex('#d9d3c4'), RP = hex('#c8352b'), RP2 = hex('#9e271f'), GOLD = hex('#e8c04a');
  for (const pc of damaPieces()) { const ch = pc.ch, u = -0.35 + (7 - pc.r) * 0.1, v = -0.35 + (7 - pc.c) * 0.1, wht = ch === 'w' || ch === 'W', king = ch === 'W' || ch === 'B', y1 = y + (pc.lift || 0) * 0.04;
    const T = { o: P(K, u, 0, v), ax: K.ax, ay: K.ay, az: K.az }, h = king ? 0.034 : 0.017;
    box(B, T, -0.036, 0.036, y1, y1 + h, -0.036, 0.036, wht ? WP : RP, wht ? WP2 : RP2); if (king) box(B, T, -0.014, 0.014, y1 + h, y1 + h + 0.004, -0.014, 0.014, GOLD, GOLD); }
}
// ---- tela do mini game ----
function damaUi() {
  damaNote(); const ui = document.getElementById('damaUi'); if (!ui || ui.style.display === 'none') return;
  const st = DAMA.st, cv = document.getElementById('damaCv'), g = cv.getContext('2d'), S = cv.width / 8, flip = DAMA.seat === 2, N = window.__net;
  const me = DAMA.seat, legal = st && !st.w && me && st.tu === me ? damaMoves(st.b, me) : [], lm = st && st.lm ? st.lm.split('-').map(Number) : [];
  const xy = i => { let r = i >> 3, c = i & 7; if (flip) { r = 7 - r; c = 7 - c; } return [c * S, r * S]; };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#2b2b30' : '#ece7da'; g.fillRect(c * S, r * S, S, S); }
  if (!DAMA.anim) for (const k of lm) { const [x, y] = xy(k); g.fillStyle = 'rgba(255,216,74,.28)'; g.fillRect(x, y, S, S); }
  if (DAMA.sel >= 0) { const [x, y] = xy(DAMA.sel); g.fillStyle = 'rgba(80,200,120,.55)'; g.fillRect(x, y, S, S); }
  const movers = new Set(legal.map(m => m.f));
  const pcs = damaPieces(), anim = !!DAMA.anim; pcs.sort((a, b) => (a.mov ? 1 : 0) - (b.mov ? 1 : 0));
  for (const pc of pcs) { const ch = pc.ch, rr = flip ? 7 - pc.r : pc.r, cc = flip ? 7 - pc.c : pc.c, L = (pc.lift || 0) * S * 0.12, x = cc * S, y = rr * S - L, i = pc.i, w = ch === 'w' || ch === 'W', king = ch === 'W' || ch === 'B';
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + S / 2 + 1.5 + L * 0.4, y + L + S / 2 + 2.5 + L * 0.4, S * 0.38, 0, 7); g.fill();
    g.fillStyle = w ? '#f6f2e6' : '#cf3a2e'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.38, 0, 7); g.fill();
    g.strokeStyle = w ? '#b9b2a0' : '#8e221b'; g.lineWidth = S * 0.06; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.27, 0, 7); g.stroke();
    if (king) { g.fillStyle = '#e8c04a'; g.font = 'bold ' + Math.round(S * 0.42) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♛', x + S / 2, y + S / 2 + 1); }
    if (!anim && i !== undefined && movers.has(i) && DAMA.sel < 0) { g.strokeStyle = '#7be38a'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, S - 4, S - 4); } }
  if (DAMA.sel >= 0) for (const m of legal) if (m.f === DAMA.sel) { const [x, y] = xy(m.path[m.path.length - 1]); g.fillStyle = '#7be38a'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.16, 0, 7); g.fill(); }
  // nomes e situação
  const nm = k => st && st['n' + k] && (DAMA.cpu || damaAlive(st['p' + k])) ? esc(st['n' + k]) : '<i>lugar vazio</i>';
  const top = flip ? 1 : 2, bot = flip ? 2 : 1, dot = k => k === 1 ? '⚪' : '🔴';
  document.getElementById('damaTop').innerHTML = dot(top) + ' ' + nm(top) + (st && !st.w && st.tu === top ? ' <b>◀ vez</b>' : '');
  document.getElementById('damaBot').innerHTML = dot(bot) + ' ' + nm(bot) + (me === bot ? ' (você)' : '') + (st && !st.w && st.tu === bot ? ' <b>◀ vez</b>' : '');
  let msg = '';
  if (!st || !st.b) msg = damaOnline() || DAMA.cpu ? 'Carregando…' : 'Entre no modo online para assistir.';
  else if (st.w) msg = (st.w === 3 ? 'Empate' : (st.w === me ? 'Você venceu! 🎉' : (st['n' + st.w] || (st.w === 1 ? 'Brancas' : 'Vermelhas')) + ' venceu')) + (st.why ? ' — ' + esc(st.why) : '');
  else if (DAMA.watch || !me) msg = 'Assistindo a partida';
  else if (!DAMA.cpu && !(st['p' + (3 - me)] && damaAlive(st['p' + (3 - me)]))) msg = 'Esperando alguém sentar do outro lado…';
  else if (st.tu === me) msg = legal.length && legal[0].caps.length ? 'Sua vez — captura obrigatória (' + legal[0].caps.length + ')' : 'Sua vez';
  else msg = 'Vez de ' + esc(st['n' + st.tu] || '…');
  document.getElementById('damaMsg').innerHTML = msg + (DAMA.hint ? '<small>' + esc(DAMA.hint) + '</small>' : '');
  const canNew = st && me && (st.w || !st.mv) && (DAMA.cpu || (st.p1 && st.p2 && damaAlive(st.p1) && damaAlive(st.p2)));
  document.getElementById('damaNew').style.display = canNew && st.w ? '' : 'none';
}
{ const cv = document.getElementById('damaCv');
  if (cv) {
    const stop = e => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel']) document.getElementById('damaUi').addEventListener(ev, stop, { passive: ev !== 'wheel' && ev.startsWith('touch') });
    cv.addEventListener('pointerdown', e => {
      const st = DAMA.st, me = DAMA.seat; if (!st || st.w || !me || st.tu !== me || DAMA.anim) return;
      const r0 = cv.getBoundingClientRect(), S = r0.width / 8; let c = Math.floor((e.clientX - r0.left) / S), r = Math.floor((e.clientY - r0.top) / S); if (me === 2) { r = 7 - r; c = 7 - c; }
      if (r < 0 || r > 7 || c < 0 || c > 7) return; const i = r * 8 + c, legal = damaMoves(st.b, me);
      if (DAMA.sel >= 0) { const m = legal.find(m => m.f === DAMA.sel && m.path[m.path.length - 1] === i); if (m) { damaPlay(m); return; } }
      DAMA.sel = legal.some(m => m.f === i) ? i : -1; DAMA.hint = ''; damaUi();
    });
    document.getElementById('damaUp').onclick = () => { if (player.sit && player.sit.dama) standUp(); };
    document.getElementById('damaNew').onclick = () => damaNew();
  } }
window.__dama = { DAMA, damaMoves, damaApply, damaSit, damaStand, damaPlay, DAMA_INI, mesa: () => DAMA_MESA };
function bolaNet() {   // o que vai para o online: a bola que eu estou usando (na mão ou voando depois do meu chute)
  const o = BOLA.held || (bolaShared() ? null : BOLA.balls.find(b => b.mine && Math.hypot(b.vu, b.vb, b.vy) > 0.05)); if (!o) return 0;   // compartilhadas: o voo cada um simula
  const p = o.S.world(o.u, o.b); return [+p[0].toFixed(2), +o.y.toFixed(2), +p[1].toFixed(2), o.k === 'bb' ? 1 : 0];
}
function bolaUi(now) {
  const btn = document.getElementById('btnBola'), bar = document.getElementById('shotBar'), drop = document.getElementById('btnBolaDrop'), fx = document.getElementById('bolaFx');
  if (!btn) return; const near = !BOLA.held && !player.car ? bolaNear() : null, H = BOLA.held;
  if (H) { btn.style.display = ''; btn.innerHTML = (H.k === 'bb' ? '🏀 ARREMESSAR' : '⚽ CHUTAR') + ' <span class="k">(segure E)</span>'; drop.style.display = ''; }
  else if (near) { btn.style.display = ''; btn.innerHTML = (near.k === 'bb' ? '🏀' : '⚽') + (near.rh ? ' ROUBAR A BOLA' : ' PEGAR A BOLA') + ' <span class="k">(E)</span>'; drop.style.display = 'none'; }
  else { btn.style.display = 'none'; drop.style.display = 'none'; }
  if (BOLA.charge >= 0) { const t = (now - BOLA.chT) / 1300, p = 1 - Math.abs((t % 2) - 1); BOLA.charge = p; bar.style.display = 'block'; bar.querySelector('i').style.width = (p * 100).toFixed(1) + '%'; }
  else bar.style.display = 'none';
  const f = BOLA.fx[BOLA.fx.length - 1], R = BOLA.rec;
  if (f && now - f.t < 1600) { fx.style.display = 'block'; if (fx.dataset.t !== String(f.t)) { fx.dataset.t = f.t; fx.className = f.miss ? 'miss' : '';
      const sub = f.miss ? 'sequência de ' + f.lost + ' zerada' : f.k === 'bb' ? 'cestas seguidas: ' + BOLA.streak + ' · recorde: ' + (R.s || 0) : 'gols seguidos: ' + BOLA.gstreak + ' · recorde: ' + (R.gs || 0);
      fx.innerHTML = esc(f.txt) + '<small>' + (f.novo ? '★ NOVO RECORDE! ★ ' : '') + sub + '</small>'; }
    fx.style.opacity = Math.min(1, (1600 - (now - f.t)) / 400); fx.style.transform = `translate(-50%,${-20 * (now - f.t) / 1600}px) scale(${1 + 0.25 * Math.max(0, 1 - (now - f.t) / 200)})`;
  }
  else fx.style.display = 'none';
  const rc = document.getElementById('bolaRec'), cur = H || near;   // placar fixo enquanto está com a bola (ou perto dela)
  if (rc) { if (cur) { const h = cur.k === 'bb' ? '🏀 seguidas <b>' + BOLA.streak + '</b> · recorde <b>' + (R.s || 0) + '</b> · ' + (R.c || 0) + ' cestas' : '⚽ seguidos <b>' + BOLA.gstreak + '</b> · recorde <b>' + (R.gs || 0) + '</b> · ' + (R.g || 0) + ' gols';
      if (rc.dataset.h !== h) { rc.dataset.h = h; rc.innerHTML = h; } rc.style.display = 'block'; } else rc.style.display = 'none'; }
}
{ const b = document.getElementById('btnBola'), d = document.getElementById('btnBolaDrop');
  if (b) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} bolaKey(true); });
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); bolaKey(false); });
    b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
  if (d) { d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bolaDrop(); }); d.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); } }
window.__bola = { BOLA, bolaPick, bolaShoot, bolaPhys, bolaFloor, aedbWorld, BOLA_SITES, LOOKS };
function bolaKey(down) {
  if (down) { if (BOLA.held) { if (BOLA.charge < 0) { BOLA.charge = 0; BOLA.chT = performance.now(); } } else bolaPick(); }
  else if (BOLA.held && BOLA.charge >= 0) { const t = (performance.now() - BOLA.chT) / 1300; BOLA.lastP = 1 - Math.abs((t % 2) - 1); bolaShoot(BOLA.lastP); }
}
function frame_() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  liteWatch(now); wxFrame(dt); guideFrame(dt); visitFrame(dt);
  step(dt);
  const t = (nowMs() / 1000) % 3600;   // tempo das animações vem do relógio compartilhado
  // dynamic mesh
  dynB.reset();
  if (!cam.fp && !player.onBus && !(window.__net && window.__net.drawMe && window.__net.drawMe(dynB))) buildPlayer(dynB, player, MY_LOOK);
  if (cam.fp && player.car) { const K = frame(player.x, floorAt(player.x, player.z) + 0.02, player.z, player.a), c = hex('#e3e6ea');   // guidão em primeira pessoa
    const S = BIKES[bikeKind(player)]; beam(dynB, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.035, c); }
  if (window.__net) window.__net.frame(dynB, dt);
  for (const f of FLY_SPOTS) for (let k = 0; k < 7; k++) {
    const ph = t * (2.2 + k * 0.37) + k * 1.9, r = 0.25 + 0.18 * Math.sin(t * 1.3 + k);
    const fx = f.x + Math.cos(ph) * r, fz = f.z + Math.sin(ph * 1.1) * r, fy = f.y + 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3.1 + k * 2.3));
    box(dynB, frame(fx, fy, fz, ph), -0.035, 0.035, 0, 0.04, -0.03, 0.03, hex('#101010'), hex('#101010'), F_UNLIT);
  }
  if (!BOTICO.n) BOTICO.n = NPCS.find(n => n.style === 'botico');
  if (!WORLD_PUPPET) boticoFrame(dt); else if (BOTICO.n && BOTICO.n.spd) BOTICO.n.ph = (BOTICO.n.ph || 0) + dt * BOTICO.n.spd * 4.2;
  for (const n of NPCS) {
    if (n.home && n.style !== 'caudinho') {   // Portela
      portelaUpdate(n);
      const poi = POIS.find(p => p.n === 'Portela'), px_ = n.hidden ? 1e6 : n.x; if (poi && (poi.x !== px_ || poi.z !== n.z)) { poi.x = px_; poi.z = n.z; poi.gy = undefined; }   // dentro da guarita: sem o nome flutuando
      if (!n.riding && n.mountK === undefined && PORTELA_PARK) buildProp(dynB, 'bike', PORTELA_PARK.x, PORTELA_PARK.z, PORTELA_PARK.a, { y: PORTELA_PARK.y });
      { const G = GUARITA_TV; if (G && Math.hypot(player.x - G.door.x, player.z - G.door.z) < 90) {   // porta de abrir (dobradiça do lado da janela), abre para fora
          const T = G.T, z = G.wf + 0.01, o = G.open || 0, q = (u0, u1, y0, y1, c, dz) => dynB.quad(P(T, u0, y0, z + (dz || 0)), P(T, u1, y0, z + (dz || 0)), P(T, u1, y1, z + (dz || 0)), P(T, u0, y1, z + (dz || 0)), N(T, 0, 0, 1), c, F_PLAIN);
          if (o > 0.01) { q(0.3, 1.3, 0.25, 2.3, hex('#1e1b17')); q(0.38, 1.22, 0.25, 0.95, hex('#3a2f22'), 0.002); q(0.45, 0.7, 1.0, 1.55, hex('#4a3d2a'), 0.003); }   // vão escuro com um pouco da luz de dentro
          const an = o * 1.75, ca = Math.cos(an), sa = Math.sin(an), ax = [T.ax[0] * ca + T.az[0] * sa, 0, T.ax[2] * ca + T.az[2] * sa], az = [-T.ax[0] * sa + T.az[0] * ca, 0, -T.ax[2] * sa + T.az[2] * ca];
          const D = { o: P(T, 0.3, 0.25, z + 0.03), ax, ay: [0, 1, 0], az }, ST = hex('#6c7d95'), ST2 = hex('#5a6a80'), DK = hex('#3c4657');
          box(dynB, D, 0.02, 1.0, 0, 2.05, -0.03, 0.03, ST, ST2);                                       // folha da porta
          for (const [y0, y1] of [[0.15, 0.95], [1.1, 1.9]]) for (const sd of [-1, 1]) box(dynB, D, 0.12, 0.9, y0, y1, sd * 0.03 - 0.006, sd * 0.03 + 0.006, ST2, ST2);   // almofadas (dos dois lados)
          for (const sd of [-1, 1]) { box(dynB, D, 0.82, 0.88, 0.95, 1.0, sd * 0.04 - 0.012, sd * 0.04 + 0.012, hex('#c9ccd1'), hex('#c9ccd1')); box(dynB, D, 0.84, 0.86, 0.85, 0.92, sd * 0.035 - 0.008, sd * 0.035 + 0.008, DK, DK); }   // maçaneta e fechadura
          for (const y of [0.25, 1.8]) box(dynB, D, -0.01, 0.04, y, y + 0.12, -0.04, 0.04, DK, DK); } }   // dobradiças
      { const h = window.__sky ? window.__sky.h : 12, G = GUARITA_TV;   // 22h–23h30: luz da TV piscando pela janela
        if (G && h >= 22.1 && h < 23.5 && Math.hypot(player.x - G.door.x, player.z - G.door.z) < 45) {
          const sc = Math.floor(t / 2.7), cut = Math.floor(t * 3.1), r1 = Math.sin(sc * 12.9898) * 43758.5, r2 = Math.sin(cut * 78.233 + sc) * 12345.6, a = r1 - Math.floor(r1), b = r2 - Math.floor(r2);
          const base = [[150, 190, 255], [225, 235, 255], [170, 230, 190], [255, 220, 170], [195, 175, 255]][Math.floor(a * 5)], k = 0.75 + 0.25 * b, col = base.map(v => Math.min(255, Math.round(v * k)));
          const T = G.T, wf = G.wf + 0.012, q = (u0, u1, y0, y1, c) => dynB.quad(P(T, u0, y0, wf), P(T, u1, y0, wf), P(T, u1, y1, wf), P(T, u0, y1, wf), N(T, 0, 0, 1), c, F_GLOW);
          q(-1.38, -0.22, 0.97, 1.98, col.map(v => Math.round(v * 0.7)));
          q(-1.1, -0.45, 1.15, 1.7, col);   // brilho mais forte no meio (a tela lá dentro)
          for (const u of [-1.0, -0.6]) q(u - 0.025, u + 0.025, 0.97, 1.98, [40, 44, 52]);   // grades continuam escuras na frente da luz
          q(-1.38, -0.22, 1.45, 1.5, [40, 44, 52]);
          const pa = P(T, -1.5, 0.03, G.wf + 0.1), pb = P(T, -0.1, 0.03, G.wf + 0.1), pc = P(T, 0.1, 0.03, G.wf + 1.6), pd = P(T, -1.7, 0.03, G.wf + 1.6);   // reflexo fraco no chão em frente à janela
          dynB.quad(pa, pb, pc, pd, UP, col.map(v => Math.round(v * 0.22 + 25)), F_GLOW); } }
    }
    const dx = player.x - n.x, dz = player.z - n.z, dd = Math.hypot(dx, dz), NPn = nearestP(n.x, n.z);
    let want = 0;
    if (NPn.d < 14) { want = Math.atan2(NPn.p.z - n.z, NPn.p.x - n.x) - n.base; while (want > Math.PI) want -= 2 * Math.PI; while (want < -Math.PI) want += 2 * Math.PI; want = Math.max(-1.3, Math.min(1.3, want)); }
    if (n.walking || n.cspd > 0 || (n.cs && n.cs.st !== 'idle')) want = 0;
    n.look += (want - n.look) * Math.min(1, dt * 4);
    if (n.hidden) { n.show = false; n.near = false; continue; }
    if (n.style === 'caudinho') caudinhoUpdate(n, dt);
    npcWatch(n, dd);
    if (n.mountK !== undefined) buildMount(dynB, n, t); else if (n.riding) buildRider(dynB, n, t); else buildNPC(dynB, n, t);
    // fala: ao chegar perto, uma fala com contexto (hora, tempo, memória...); quem fica por ali ouve mais algumas, uma a cada ~5 s
    const smart = !n.riding && (n.name === 'Portela' || n.style === 'caudinho'), nowS = performance.now() / 1000;
    if (dd < (n.r || 6) && !n.near) { n.near = true;
      if (smart) { n.lines = n.style === 'caudinho' ? caudinhoLines(n) : portelaLines(n); n.lk = 0; n.line = n.lines[0]; n.lineT = nowS; }
      else { const L = n.says || SAYS; n.line = L[(n.k = ((n.k || 0) + 1)) % L.length]; } }
    else if (smart && n.near && n.lines && nowS - n.lineT > 5.5 && n.lk < n.lines.length - 1) { n.lk++; n.line = n.lines[n.lk]; n.lineT = nowS; }
    if (dd > (n.r || 6) + 2) n.near = false;
    n.show = dd < (n.r || 6);
    if (n.react) { const e = nowS - n.react.t0; if (e > n.react.d) n.react = null; else if (e > 0 && dd < 14) { n.show = true; n.rline = n.react.line; } }
    if (!n.react) n.rline = null;
    if (n.forceLine) { n.rline = n.forceLine; n.show = dd < 35; }
  }
  if (WORLD_PUPPET) worldPuppetApply(dt);
  gateFrame(dynB, dt);
  vhsFrame(dynB, t); photoFrame(dynB, t);
  gate489Frame(dynB, dt); gate9Frame(dynB, dt); aedbGatesFrame(dynB, dt); bolaFrame(dynB, dt); damaFrame(dynB, dt); if (SITIO_DATA) sitioFrame(dynB); busFrame(dynB, dt); bichosFrame(dynB, now / 1000); bichosPop(dynB, dt);
  beagleFrame(dynB, dt, t);
  benchFrame();
  if (WORLD_PUPPET) worldPuppetFrame(dynB, dt, t); else dogsFrame(dynB, dt, t);
  petFrame(dynB, dt);
  { const SKY = window.__sky = skyState();
    if (SKY.night > 0.05) for (const p of PROPS) if ((p.k === 'luminaria' || p.k === 'poste') && Math.abs(p.x - player.x) < 300 && Math.abs(p.z - player.z) < 300) {   // lâmpadas acesas
      const T = frame(p.x, surfAt(p.x, p.z), p.z, p.a), g = Math.round(150 + 105 * SKY.night), c = [g, Math.round(g * 0.86), Math.round(g * 0.6)];
      if (p.k === 'luminaria') box(dynB, T, 1.42, 2.08, 6.52, 6.6, -0.22, 0.22, c, c, F_GLOW);
      else { box(dynB, T, 2.4, 3.0, 7.48, 7.57, -0.19, 0.19, c, c, F_GLOW); box(dynB, T, 2.47, 2.93, 7.42, 7.48, -0.14, 0.14, c, c, F_GLOW); }
    }
    drawSky(dynB, [player.x, groundAt(player.x, player.z) + 2, player.z], SKY); wxDraw(dynB, SKY); ambFrame(dt, SKY); }
  for (const c of traffic) { if (c.off) continue; c.wr = ((c.wr || 0) + (c.v || 0) * dt / 0.31) % 6.2832; const br = (c.v || 0) < (c.vp || 0) - 0.02 * 60 * dt || (c.v || 0) < 0.3; c.vp = c.v || 0; carMesh(dynB, groundFrame(c.x, c.z, c.a_, 0.0), c.col, { wr: c.wr, brake: br }); }
  skyMB.reset(); skyMsgFrame(skyMB, t);
  if (skyMB.n) { gl.bindBuffer(gl.ARRAY_BUFFER, skyMVBO); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(skyMB.buf, 0, skyMB.n * 20), gl.DYNAMIC_DRAW); }
  gl.bindBuffer(gl.ARRAY_BUFFER, dynVBO);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(dynB.buf, 0, dynB.n * 20), gl.DYNAMIC_DRAW);
  const dynM = { vbo: dynVBO, n: dynB.n };

  // camera
  const gy = floorAt(player.x, player.z) + (player.jy || 0) * 0.7 + (player.climbY || 0) + (player.by || 0);
  camY += (gy - camY) * Math.min(1, dt * 8);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  let eye, tgt;
  if (cam.fp) { // primeira pessoa: olhos na altura da cabeça (ou do objeto, no esconde-esconde)
    const eh = (window.__net && window.__net.eyeH && window.__net.eyeH()) || (player.car ? 1.6 * PSC : 1.68 * PSC);
    const fx = Math.cos(player.a), fz = Math.sin(player.a);
    eye = player.car ? [player.x + fx * 0.15 - fz * 0.38, camY + eh, player.z + fz * 0.15 + fx * 0.38] : [player.x + fx * 0.12, camY + eh, player.z + fz * 0.12];
    tgt = [eye[0] - Math.sin(cam.yaw) * cp, eye[1] - sp, eye[2] - Math.cos(cam.yaw) * cp];
  } else {
    tgt = [player.x, camY + (player.car ? 1.2 : 1.3 * PSC), player.z];
    if (window.__hunt && window.__hunt.shoulder()) { tgt[0] += Math.cos(cam.yaw) * 0.9; tgt[2] -= Math.sin(cam.yaw) * 0.9; tgt[1] += 0.35; }   // mira por cima do ombro
    // olhando para cima: a câmera para de descer (fica baixa, atrás do jogador, mais perto) e só o olhar sobe
    const PL = 0.14, up = Math.max(0, PL - cam.pitch), pe = Math.max(cam.pitch, PL), de = cam.dist * (1 - 0.55 * Math.min(1, up / 0.7));
    eye = [tgt[0] + Math.sin(cam.yaw) * Math.cos(pe) * de, tgt[1] + Math.sin(pe) * de, tgt[2] + Math.cos(cam.yaw) * Math.cos(pe) * de];
    eye[1] = Math.max(eye[1], groundAt(eye[0], eye[2]) + 1.5);
    if (up > 0) { const L = Math.hypot(tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]); tgt = [eye[0] - Math.sin(cam.yaw) * cp * L, eye[1] - sp * L, eye[2] - Math.cos(cam.yaw) * cp * L]; }
  }
  if (window.__camOv) { eye = window.__camOv.eye; tgt = window.__camOv.tgt; }   // câmera livre (prévias e testes)
  CAM_EYE = eye;
  if (window.__net && window.__net.setCam) window.__net.setCam(eye, tgt);
  const proj = persp(cam.fp ? 0.95 : cam.dist > 60 ? 0.6 : 0.75, cv.width / cv.height, window.__camOv ? 0.03 : cam.fp ? 0.3 : 1.0, 2600);
  const VP = mul(proj, lookAt(eye, tgt, [0, 1, 0]));
  if (window.__vhsProj) window.__vhsProj(VP);
  if (window.__skyProj) window.__skyProj(VP);
  let fogR = cam.fp ? [220, 760] : [Math.max(220, cam.dist * 3), Math.max(760, cam.dist * 6)];
  if (LITE) fogR = [fogR[0] * 0.55, fogR[1] * 0.55];
  if (WX.rain > 0.02) fogR = [fogR[0] * (1 - 0.45 * WX.rain), fogR[1] * (1 - 0.3 * WX.rain)];   // chuva: tudo mais enevoado   // modo leve: neblina mais perto = muito menos coisa desenhada

  // shadow pass
  const SR = Math.min(170, 70 + cam.dist * 1.2);
  const sc = [player.x - Math.sin(cam.yaw) * SR * 0.35, gy, player.z - Math.cos(cam.yaw) * SR * 0.35];
  const SKY = window.__sky || skyState(), LD = SKY.lightDir;
  const sEye = [sc[0] + LD[0] * 400, gy + LD[1] * 400, sc[2] + LD[2] * 400];
  const sProj = ortho(-SR, SR, -SR, SR, 50, 800);
  let SVP = mul(sProj, lookAt(sEye, sc, [0, 1, 0]));
  { // texel snapping to avoid shimmering
    const o = xform(SVP, [0, 0, 0]); const hs = SMS / 2;
    const ox = (Math.round(o[0] * hs) - o[0] * hs) / hs, oy = (Math.round(o[1] * hs) - o[1] * hs) / hs;
    SVP[12] += ox; SVP[13] += oy;
  }
  if (shadowsOn) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, smFB); gl.viewport(0, 0, SMS, SMS);
    gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.useProgram(PS); gl.uniformMatrix4fv(SU.uSVP, false, SVP);
    gl.enableVertexAttribArray(SLOC.aP);
    const lim = SR * 1.45 + 75;
    for (const c of meshes) { if (c.det || Math.abs(c.cx - sc[0]) > lim || Math.abs(c.cz - sc[2]) > lim) continue; bindShadow(c.m); gl.drawArrays(gl.TRIANGLES, 0, c.m.n); }
    bindShadow(dynM); gl.drawArrays(gl.TRIANGLES, 0, dynM.n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // main pass
  gl.viewport(0, 0, cv.width, cv.height);
  const PORT = window.__portrait;   // só para gerar as prévias dos personagens (fundo magenta, sem cenário)
  if (PORT) gl.clearColor(1, 0, 1, 1); else gl.clearColor(SKY.fog[0], SKY.fog[1], SKY.fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  gl.useProgram(PM);
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniformMatrix4fv(U.uSVP, false, SVP);
  gl.uniform3fv(U.uL, LD); gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uFog, SKY.fog); gl.uniform2fv(U.uFogR, fogR);
  gl.uniform1f(U.uGfx, GFX_NOVO ? 1 : 0); gl.uniform1f(U.uT, t); gl.uniform3f(U.uPl, player.x, 0, player.z); gl.uniform1f(U.uGR, grassR()); gl.uniform1f(U.uLv, 22); gl.uniform1f(U.uShadowOn, shadowsOn && SKY.shadowK > 0 ? 1 : 0);
  gl.uniform3fv(U.uSunC, SKY.sunC); gl.uniform3fv(U.uAmbC, SKY.ambC); gl.uniform3fv(U.uTint, SKY.tint); gl.uniform1f(U.uNight, SKY.night); gl.uniform1f(U.uWin, winFrac(SKY.h != null ? SKY.h : 12));
  gl.uniform4fv(U.uLamp, lampState(SKY, tgt[0], tgt[2]));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, smTex); gl.uniform1i(U.uSM, 0);
  gl.enableVertexAttribArray(LOC.aP); gl.enableVertexAttribArray(LOC.aN); gl.enableVertexAttribArray(LOC.aC);
  const SER = inSerrinha(player.x, player.z);   // na Serrinha não se desenha o chão grande nem as montanhas do bairro
  if (!PORT && !SER) { bindMain(groundM); gl.drawArrays(gl.TRIANGLES, 0, groundM.n); }
  const vis = fogR[1] + 80;
  const fwx = -Math.sin(cam.yaw), fwz = -Math.cos(cam.yaw);
  if (!PORT) for (const c of meshes) {
    const b = c.bb, nx = Math.max(b[0], Math.min(eye[0], b[3])), nz = Math.max(b[2], Math.min(eye[2], b[5]));
    if (Math.hypot(nx - eye[0], nz - eye[2]) > (c.det ? (LITE ? 45 : 75) : vis)) continue;
    if (!boxVisible(VP, b)) continue;
    bindMain(c.m); gl.drawArrays(gl.TRIANGLES, 0, c.m.n);
  }
  bindMain(dynM); gl.drawArrays(gl.TRIANGLES, 0, dynM.n);
  if (!PORT) { const gm = grassFrame(); if (gm) { bindMain(gm); gl.drawArrays(gl.TRIANGLES, 0, gm.n); } }
  if (skyMB.n && !PORT) { gl.uniform1f(U.uFade, SKYMSG ? 1 - (SKYMSG.fade || 0) : 1); bindMain({ vbo: skyMVBO, n: skyMB.n }); gl.drawArrays(gl.TRIANGLES, 0, skyMB.n); }
  if (!PORT && !SER) { bindMain(farM); gl.drawArrays(gl.TRIANGLES, 0, farM.n); }

  // labels
  for (const p of POIS) {
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (p.gy === undefined) p.gy = groundAt(p.x, p.z);
    const q = xform(VP, [p.x, p.y + p.gy, p.z]);
    const show = q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1 && (p.big ? d < 420 : p.npc ? (d < 45 && d > 6) : d < 260) && (p.big ? cam.dist > 30 || d > 60 : true);
    if (show) { p.el.style.display = 'block'; p.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else p.el.style.display = 'none';
  }
  for (const n of NPCS) {
    const q = xform(VP, [n.x, n.y + (n.style === 'note' ? 0.9 : 2.45), n.z]);
    if (!n.el) { n.el = document.createElement('div'); n.el.className = 'bubble' + (n.style === 'caudinho' ? ' mad' : n.style === 'note' ? ' note' : ''); document.getElementById('labels').appendChild(n.el); }
    if (n.show && q[3] > 0) { n.el.style.display = 'block'; { const ln = n.rline || n.line; if (n.el.dataset.l !== ln) { n.el.dataset.l = ln; n.el.innerHTML = (n.name ? '<b>' + n.name + ':</b> ' : '') + ln; } } n.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-115%)`; }
    else n.el.style.display = 'none';
  }
  for (let i = FLOATS.length - 1; i >= 0; i--) {   // textos flutuando (buzina, latido)
    const f = FLOATS[i], a = (performance.now() - f.t0) / f.dur;
    if (a > 1 || FLOATS.length > 12 && i === 0) { if (f.el) f.el.remove(); FLOATS.splice(i, 1); continue; }
    if (!f.el) { f.el = document.createElement('div'); f.el.className = 'lbl emo ' + f.cls; f.el.textContent = f.txt; document.getElementById('labels').appendChild(f.el); }
    const q = xform(VP, [f.x, f.y + a * 0.6, f.z]);
    if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { f.el.style.display = 'block'; f.el.style.opacity = 1 - a * a; f.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else f.el.style.display = 'none';
  }
  for (const d of DOGS.concat(BEAGLE.d ? [BEAGLE.d] : [])) {   // nome dos cães quando o jogador chega perto
    const nm = DOG_NAMES[d.kind]; if (!nm) continue;
    if (!d.el) { d.el = document.createElement('div'); d.el.className = 'lbl dog'; d.el.textContent = '🐾 ' + nm; lblLayer.appendChild(d.el); }
    const dd = Math.hypot(d.x - player.x, d.z - player.z), q = xform(VP, d.hc ? [d.hc[0], d.hc[1] + 0.08, d.hc[2]] : [d.x, surfAt(d.x, d.z) + 0.7, d.z]);
    if (dd < 7 && q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1) { d.el.style.display = 'block'; d.el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else d.el.style.display = 'none';
  }
  if (window.__net) window.__net.labels(VP);
  emoteLabels(VP);
  hudT += dt; if (hudT > 0.2) { hudT = 0; updateHUD(); drawMini(); }
  frames++; fpsT += dt; if (fpsT > 1) { fps = frames / fpsT; frames = 0; fpsT = 0; document.getElementById('fps').textContent = Math.round(fps) + ' fps'; }
  requestAnimationFrame(frame_);
}
if (window.mdcLoadDone) window.mdcLoadDone(); else document.getElementById('load').style.display = 'none';
updateHUD(); drawMini();
requestAnimationFrame(frame_);
window.__game = { aedbGates: () => AEDB_GATES, botico: () => BOTICO, floorAt: (x, z) => floorAt(x, z), player, cam, totalV, NPCS, DOGS, PROPS, gate: () => GATE116, beagle: () => BEAGLE, gate489: () => GATE489, gate9: () => GATE9, bench: () => BENCH, skymsg: () => SKYMSG, vhs: () => ({ pos: vhsPos(), near: VHS.near, vis: VHS.vis, sx: VHS.tapes[0].sx, sy: VHS.tapes[0].sy, open: VHS.open, tapes: VHS.tapes, cur: VHS.cur && VHS.cur.video }), PROPDEF, freeAt, groundAt, demRaw, SEGS, setPixel: p => { pixel = p; resize(); }, traffic, stats: () => ({ totalV, chunks: meshes.length, houses: W.houses.length, trees: W.trees.length, traffic: traffic.length, shadowOK }) };
})();
