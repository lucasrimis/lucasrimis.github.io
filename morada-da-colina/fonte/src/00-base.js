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
let VOL = (() => { try { const v = parseFloat(localStorage.getItem('mdc_vol')); return isNaN(v) ? 1 : Math.max(0, Math.min(1, v)); } catch (e) { return 1; } })();   // volume geral do jogo (0..1), nos ajustes do celular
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
// Parque de Exposições (Exapicor), do outro lado da Av. Darcy Ribeiro: medido no satélite e no Street View (2026). Eixos próprios:
// u ao longo dos galpões (para leste, subindo um pouco para o norte), v para o sul. [x, z, comprimento u, largura v, tipo]
const EXPO_A = -0.288, EXPO_C = Math.cos(EXPO_A), EXPO_S = Math.sin(EXPO_A);
const EXPO_R = [
  [-144, -695, 48, 12, 'baia'], [-136, -671, 58, 22, 'baia'], [-135, -640, 75, 15, 'baia'], [-130, -610, 95, 16, 'baia'], [-120, -580, 110, 18, 'baia'], [-112.5, -550, 105, 20, 'baia'],
  [-112.5, -517.5, 90, 16, 'cobertura'], [-47.4, -622.8, 40, 16, 'secretaria'], [45, -615, 66, 34, 'galpao'], [92.5, -630, 10, 36, 'estreito'], [50, -568, 20, 9, 'lua'], [-111, -759, 28, 14, 'casinha'],
  [-70, -699, 54, 92, 'arena'],
];
const BUSG = { L: 6.0, W: 1.27, Y0: 0.36, FA: 3.55, RA: -3.15, WR: 0.52, AR: 0.68, D1: [4.35, 5.5], D2: [-0.95, 0.3], DT: 2.7, S1: 0.4, S2: 0.68, FLR: 0.96 };   // medidas do ônibus (u: para a frente, v: para a direita, y: altura); aqui porque o parque de exposições desenha ônibus antes do 23
// muro branco em volta do terreno do parque (Street View): na frente acompanha a Av. Prof. Cel. Antônio Esteves 6 m para dentro; portão onde entra a EXPO_RUA
const EXPO_MURO = (() => { const R = [[-190, -439], [-127, -455], [-107, -458], [-81, -467], [-15, -491], [-5, -494], [54, -519], [74, -526], [84, -530], [88, -531], [112, -540]];
  const S = R.map((p, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [p[0] + dz / l * 6, p[1] - dx / l * 6]; });
  return [...S, [112, -805], [-190, -805]]; })();
let EXPO_H = null;
const TELAO = { cn: null, c: null, mesa: null, near: false, vis: false, nrm: null, st: null, key: '', box: null, ifr: null, som: false, volT: 0, off: 0, net: null, dlg: null };   // telão do palco (18c)
const EXPO_BICHOS = [];   // cavalos, bois e vacas nas baias do parque (desenhados a cada quadro em 17b)   // altura do terreno nivelado do parque (média do relevo lá dentro)
const EXPO_LOTE = [[-55, -790], [85, -790], [85, -640], [-22, -640]];   // pátio de cascalho ao norte (onde param os ônibus)
const EXPO_RUA = [[-56, -800], [-30, -700], [-14, -600], [-15.5, -540], [-17.6, -505], [-15, -491]];   // rua de dentro: continua reto a rua que vem da avenida (chega em -15, -491 na Av. Prof. Cel. Antônio Esteves), passa pelo portão e vai até o pátio
function expoLoc(r, x, z) { const dx = x - r[0], dz = z - r[1]; return [dx * EXPO_C + dz * EXPO_S, -dx * EXPO_S + dz * EXPO_C]; }
function expoIn(x, z, m) { for (const r of EXPO_R) { const [u, v] = expoLoc(r, x, z); if (Math.abs(u) < r[2] / 2 + m && Math.abs(v) < r[3] / 2 + m) return r; } return null; }
function expoRuaD(x, z) { let d = 1e9; for (let i = 0; i < EXPO_RUA.length - 1; i++) { const [ax, az] = EXPO_RUA[i], [bx, bz] = EXPO_RUA[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return d; }
W.trees = (W.trees || []).filter(t => !expoIn(t[0], t[1], 2.5) && !inPoly(t[0], t[1], EXPO_LOTE) && expoRuaD(t[0], t[1]) > 6 && polyEdgeDist(t[0], t[1], EXPO_MURO) > 2.5);
W.roads = W.roads.filter(r => !(r.t === 'service' && Math.hypot(r.pts[0][0] - 82, r.pts[0][1] + 634) < 2));   // a volta do OSM passava por dentro da arena: a rua de dentro é a EXPO_RUA
const [BX0, BZ0, BX1, BZ1] = W.bounds;
// ruas que terminam na beira do mapa continuam reto por mais 150 m: dá a ilusão de que a rua segue (sem a calçada fechando a ponta).
// A parede invisível do limite continua no mesmo lugar.
{ const near = (p, q) => Math.abs(p[0] - q[0]) < 0.6 && Math.abs(p[1] - q[1]) < 0.6, all = [];
  for (const r of W.roads) for (const p of r.pts) all.push([p, r]);
  for (const r of W.roads) { if (r.t === 'footway' || r.pts.length < 2) continue;
    for (const end of [0, 1]) { const P_ = r.pts, e = end ? P_[P_.length - 1] : P_[0], o = end ? P_[P_.length - 2] : P_[1];
      if (all.some(([q, rr]) => (rr !== r || (q !== e)) && near(q, e))) continue;   // ponta ligada a outra rua (ou à própria)
      if (!(e[0] < BX0 + 30 || e[0] > BX1 - 30 || e[1] < BZ0 + 30 || e[1] > BZ1 - 30)) continue;   // só na beira do mapa
      const dx = e[0] - o[0], dz = e[1] - o[1], l = Math.hypot(dx, dz) || 1, ext = [];
      for (let k = 1; k <= 6; k++) ext.push([e[0] + dx / l * 25 * k, e[1] + dz / l * 25 * k]);
      if (end) P_.push(...ext); else P_.unshift(...ext.reverse()); } } }
const EM = 80; // extra margin of the playable extent
const EX0 = BX0 - EM, EZ0 = BZ0 - EM - 230, EX1 = BX1 + EM + 70, EZ1 = BZ1 + EM;   // +70 m a leste: o terreno da AEDB vai até a R. Um; +230 m ao norte: o Parque de Exposições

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
const F_PLAIN = 255, F_SKIN = 242, F_TEX = 204, F_WATER = 140, F_PAVE = 100, F_FAR = 50, F_UNLIT = 20, F_GLOW = 11, F_SKY = 5;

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
// ponto de ônibus (abrigo): u ao longo da rua, v para longe dela (v = 0 é a beira do abrigo do lado da rua); cobertura laranja como os da cidade
function busShelter(x, y, z, ax, az, kind, main) {
  const T = { o: [x, y, z], ax: [ax[0], 0, ax[2]], ay: [0, 1, 0], az: [az[0], 0, az[2]] }, Bk = chunkB(x, z);
  const OR = hex('#d9682a'), OR2 = hex('#b8551f'), MT = hex('#3b4048'), MT2 = hex('#2c3036'), GL = hex('#a9cdd6'), GL2 = hex('#93bcc7'), WD = hex('#9a6436'), WD2 = hex('#7d4f2a');
  const BL = hex('#1f5fae'), WH = hex('#f4f2ea'), CO = hex('#c9c3b6');
  box(Bk, T, -2.3, 2.3, 0, 0.04, -0.1, 1.45, CO, CO);                                            // piso de concreto
  for (const u of [-1.85, 1.85]) box(Bk, T, u - 0.05, u + 0.05, 0, 2.5, 1.12, 1.22, MT, MT2);     // colunas de trás
  box(Bk, T, -2.25, 2.25, 2.5, 2.6, -0.3, 1.4, OR, OR2);                                          // cobertura
  box(Bk, T, -2.25, 2.25, 2.38, 2.5, -0.3, -0.22, OR2, OR2);                                       // aba da frente
  box(Bk, T, -2.3, 2.3, 2.6, 2.64, -0.34, 1.44, MT, MT);                                          // borda de metal em cima
  for (const [y0, y1] of [[0.32, 0.38], [2.22, 2.28]]) box(Bk, T, -1.8, 1.8, y0, y1, 1.15, 1.2, MT, MT);   // trilhos do vidro de trás
  box(Bk, T, -1.8, 1.8, 0.38, 2.22, 1.16, 1.18, GL, GL2);                                          // vidro de trás
  for (const [u, w] of [[-0.55, 0.16], [-0.25, 0.06], [0.9, 0.12]]) box(Bk, T, u, u + w, 0.5, 2.1, 1.155, 1.16, hex('#e4f2f4'), hex('#e4f2f4'));   // reflexos no vidro
  box(Bk, T, -1.78, -0.95, 0.95, 2.05, 1.12, 1.16, WH, MT);                                        // quadro com as linhas (cores inventadas)
  [hex('#e0a630'), hex('#3d8a4a'), hex('#c84a3a'), hex('#4a6fb5')].forEach((c, i) => box(Bk, T, -1.7, -1.03, 1.85 - i * 0.24, 1.95 - i * 0.24, 1.11, 1.12, c, c));
  box(Bk, T, 1.8, 1.9, 0.38, 2.22, 0.25, 1.15, GL, GL2); box(Bk, T, 1.79, 1.91, 0.32, 0.38, 0.2, 1.15, MT, MT);   // vidro do lado
  box(Bk, T, -1.35, 1.35, 0.44, 0.5, 0.72, 1.1, WD, WD2);                                         // banco
  box(Bk, T, -1.35, 1.35, 0.55, 0.85, 1.08, 1.13, WD, WD2);                                       // encosto
  for (const u of [-1.15, 1.15]) box(Bk, T, u - 0.04, u + 0.04, 0, 0.44, 0.85, 1.0, MT, MT2);   // pés do banco
  box(Bk, T, 2.62, 2.68, 0, 2.95, 0.12, 0.18, MT, MT2);                                            // poste da placa
  box(Bk, T, 2.35, 2.95, 2.35, 2.92, 0.13, 0.17, BL, BL);                                          // placa azul
  box(Bk, T, 2.45, 2.85, 2.48, 2.72, 0.12, 0.18, WH, WH); box(Bk, T, 2.48, 2.82, 2.6, 2.68, 0.115, 0.185, BL, BL);   // ônibus branco (janelas azuis)
  for (const u of [2.52, 2.78]) box(Bk, T, u - 0.03, u + 0.03, 2.43, 2.49, 0.115, 0.185, MT2, MT2);   // rodas
  const q = P(T, 0, 2.45, 0.6); XLIGHTS.push({ x: q[0], z: q[2], q });                             // luz embaixo da cobertura à noite
  const s = P(T, 0, 0, -0.1); BUS_STOPS.push({ x: s[0], z: s[2], kind, main: !!main });
}
function frame(x, y, z, ang) { const c = Math.cos(ang), s = Math.sin(ang); return { o: [x, y, z], ax: [c, 0, s], ay: [0, 1, 0], az: [-s, 0, c] }; }
// objetos do cenário que podem ser copiados no esconde-esconde (tipo, posição, ângulo, extras)
const PROPS = [];
const LATE_NOTES = [];
const XLIGHTS = [];   // luzes fixas extras que acendem o chão à noite (cobertura do posto...)   // mensagens criadas antes da lista de NPCs existir
const DOGS = [];
const DOG_NAMES = { pitbull: 'Marley', bull: 'Branca', yorkieRoupa: 'Bob', yorkie: 'Junior', beagle: 'Pantufa', labrador: 'Balu', pastor: 'Zatara', golden: 'Layca' };         // cachorros soltos em quintais (andam sozinhos)
// relógio do jogo: a hora de verdade de Resende (horário de Brasília, UTC-3, sem horário de verão), igual para todos os jogadores
const DAY_SEC = 86400, HORA_S = 3600, FUSO_S = 3 * 3600;
const diaIni = sec => Math.floor((sec - FUSO_S) / DAY_SEC) * DAY_SEC + FUSO_S, horaDe = sec => (sec - diaIni(sec)) / HORA_S;   // sec: segundos desde 1970 (UTC) → 0h daquele dia em Resende, e a hora (0 a 24)
{ // para testar outra hora ou data (só o céu e as rotinas mudam; as festas têm os endereços delas): ?hora=21:30 e ?data=2027-06-21
  const q = location.search, h = /[?&]hora=(\d{1,2})(?:[:h](\d{2}))?/.exec(q), d = /[?&]data=(\d{4})-(\d{2})-(\d{2})/.exec(q), s = Date.now() / 1000;
  if (h || d) { const dia = d ? Date.UTC(+d[1], +d[2] - 1, +d[3]) / 1000 + FUSO_S : diaIni(s), hr = h ? +h[1] + (+h[2] || 0) / 60 : horaDe(s), alvo = dia + hr * HORA_S - s; if (isFinite(alvo)) window.__timeShift = (window.__timeShift || 0) + alvo; } }
let CLOCK_OFF = 0;   // diferença para o relógio do servidor quando online: todos veem o mesmo horário e as mesmas animações
function nowMs() { return Date.now() + CLOCK_OFF; }
function srand(a, b) { let h = Math.imul((a | 0) + 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x85ebca6b, 1597334677); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// todos os jogadores que o mundo enxerga (eu + os do online): cães, portões, carros e NPCs reagem ao mais perto
function allPlayers() { const L = [player], o = window.__net && window.__net.othersList && window.__net.othersList(); if (o) for (const p of o) L.push(p); return L; }
function nearestP(x, z) { let b = player, bd = 1e9; for (const p of allPlayers()) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return { p: b, d: bd }; }
const NATAL = { on: false, feito: false, pedacos: new Map(), malhas: [], gente: [], luz: [], col: [], cabecas: new Set(), tri: 0, ms: 0, h: 12, oi: false, estouro: 0, compasso: -1, fxT: 0, igreja: null, vent: null, saco: null };   // Natal brasileiro, 24 e 25/12 (24b)
const FESTA = { id: '', D: null, dados: {}, mov: [], ant: null, oi: false, t0: 0 };   // Ano-Novo, Carnaval e Páscoa (24f)
let WORLD_PUPPET = false;   // online e outro jogador é o "dono" do mundo: aqui só mostramos o que ele manda
function gameClock() { const sec = nowMs() / 1000 + (window.__timeShift || 0), dayStart = diaIni(sec); return { day: Math.floor((sec - FUSO_S) / DAY_SEC), h: (sec - dayStart) / HORA_S, sec, dayStart }; }
let PEAK_A = -Math.PI / 2;   // direção (a partir do centro do mapa) do pico mais alto da serra
let PORTELA_PARK = null, GUARITA_TV = null;   // GUARITA_TV: janela e porta da guarita (luz da TV à noite)     // onde a bicicleta do Portela fica parada
let AEDB_GATES = [], AEDB_FB_END = 0;          // portões de correr laterais da AEDB
let GATE116 = null, H116_FL = null;   // H116_FL: altura do piso da varanda de baixo da casa 116          // portão de correr da casa 116
let PLATS = [];              // patamares onde dá para subir pulando (degraus do terreno baldio)
const CASA_CAUD = {}; window.__casaCaud = CASA_CAUD;   // casa do Caudinho (perto do Parque Colina): portão e porta animados, preenchido pelo houseV2
let GATE9 = null;            // portão grande do sobrado da esquina: duas folhas que abrem para fora
let SOB9_TAPE = null, SOB9_TAPE_A = null, SOB9_FOTOS = null;        // fita dentro do terreno do sobrado, junto ao muro da esquerda
let GATE489 = null, GATE389G = null;   // GATE389G: portão basculante da garagem da casa 389
let GATE489_ = null;          // porta de madeira da casa 389 (abre para dentro para a Pantufa)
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
    const P_ = poly[i], Q_ = poly[j], xi = P_[0], zi = P_[1], xj = Q_[0], zj = Q_[1];   // sem desestruturar: esta função roda milhões de vezes na abertura
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// ---------------- chunks ----------------
const CH = 100;
const chunks = new Map(), TERRAIN_CH = [];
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

