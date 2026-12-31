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
    const HR = SK.hb != null ? SK.hb : 12, day = e.k === 'sarue' ? night : e.k === 'coruja' ? !OWL_HUNT_ON(HR) : BIRD_DAY(HR);   // passarinhos param antes do pôr do sol; corujas à noite saem para caçar; saruê só de noite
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
  maritFrame(B, t, SK.hb != null ? SK.hb : 12);
  owlHunt(B, t, SK.hb != null ? SK.hb : 12); ratsFrame(B, t, SK.hb != null ? SK.hb : 12);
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
  if (BIRD_DAY(SK.hb) && rain < 0.4) maritSnd(now, at);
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
    else if (q.t === 's') { if (segD(x, z, q.a[0], q.a[1], q.b[0], q.b[1]) < q.r) return true; }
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
const BIRD_DAY = h => h > 6.2 && h < 17.4;   // passarinhos e maritacas: param um pouco antes do pôr do sol (hora solar: 6 = nascer e 18 = pôr de verdade, em qualquer época)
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
