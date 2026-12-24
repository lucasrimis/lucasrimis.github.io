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
function moonPhase() { if (window.__moonPh !== undefined) return window.__moonPh; const d = Date.now() / 86400000 - 10962.7597; return ((d / 29.530588853) % 1 + 1) % 1; }
window.__skyState = () => skyState();
// mapa da lua (lado visível): mares escuros nos lugares de verdade, crateras e as raias de Tycho; visto do hemisfério sul (de cabeça para baixo em relação à Europa)
const MOON_N = 40, MOON_ALB = (() => { const N = MOON_N, A = new Float32Array(N * N);
  const maria = [[-0.30, 0.45, 0.27, 0.27], [0.18, 0.42, 0.16, 0.15], [0.36, 0.14, 0.2, 0.17], [0.69, 0.30, 0.12, 0.09], [0.62, -0.15, 0.13, 0.17], [0.42, -0.30, 0.09, 0.08],
    [-0.62, 0.08, 0.22, 0.36], [-0.45, 0.28, 0.2, 0.15], [-0.15, -0.38, 0.17, 0.13], [-0.48, -0.40, 0.09, 0.09], [0.05, 0.12, 0.09, 0.07], [0.0, 0.78, 0.42, 0.06], [0.2, -0.05, 0.08, 0.1]];
  let rs = 11; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, craters = []; for (let k = 0; k < 26; k++) craters.push([rnd() * 2 - 1, rnd() * 2 - 1, 0.03 + rnd() * 0.06]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let u = (i + 0.5) / N * 2 - 1, v = 1 - (j + 0.5) / N * 2; u = -u; v = -v;   // gira 180° (hemisfério sul)
    let a = 0.86 + 0.08 * Math.sin(u * 13.1 + v * 7.7) * Math.sin(v * 11.3 - u * 5.1);
    for (const [mx, my, rx, ry] of maria) { const d = Math.hypot((u - mx) / rx, (v - my) / ry); if (d < 1.25) a -= 0.30 * (1 - Math.max(0, d - 0.75) / 0.5); }
    for (const [cx, cy, r] of craters) { const d = Math.hypot(u - cx, v - cy) / r; if (d < 1) a -= 0.07 * (1 - d); else if (d < 1.4) a += 0.04; }
    const ty = Math.hypot(u + 0.15, v + 0.75); if (ty < 0.07) a = 1.02; else if (ty < 0.55) a += 0.05 * Math.max(0, Math.cos(Math.atan2(v + 0.75, u + 0.15) * 7)) * (1 - ty / 0.55);   // Tycho e as raias
    const co = Math.hypot(u + 0.3, v - 0.2); if (co < 0.05) a = 0.98;   // Copérnico
    A[j * N + i] = Math.max(0.45, Math.min(1.02, a)); }
  return A; })();
function skyState() {
  const c = gameClock(), h = natalCeuH(c.h);   // (anoitece na partida do Papai Noel, 24c)
  const f = (h - 6) / 12;                                 // 0 = nascer (06:00), 1 = pôr (18:00)
  const e = -0.14 + Math.sin(Math.PI * f) * 1.38;          // altura do sol: sai de trás do pico e volta para trás dele
  const az = PEAK_A + 0.45 * Math.sin(2 * Math.PI * f);
  const sunDir = [Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)];
  // lua de verdade: fase do dia de hoje (mês sinódico); ela nasce ~50 min mais tarde a cada dia (cheia nasce no pôr do sol, nova anda junto com o sol)
  const ph = moonPhase(), mh = ((h - ph * 24.84) % 24 + 24) % 24, fm = (mh - 6) / 12, me = -0.14 + Math.sin(Math.PI * fm) * 1.25, maz = PEAK_A + 0.45 * Math.sin(2 * Math.PI * fm);
  const moonDir = [Math.cos(me) * Math.cos(maz), Math.sin(me), Math.cos(me) * Math.sin(maz)];
  const day = sstepC(-0.12, 0.22, e), gold = (1 - sstepC(0.05, 0.4, e)) * sstepC(-0.16, 0.02, e);   // dia e "hora dourada"
  const night = 1 - day;
  const lightDir = day > 0.35 || me < 0.05 ? (e > 0.04 ? sunDir : [sunDir[0], 0.05, sunDir[2]]) : moonDir;
  const sunC = mixv(mixv([0.72, 0.68, 0.58], [0.72, 0.5, 0.32], gold), [0.17, 0.2, 0.3], night);
  const ambC = mixv(mixv([1, 1, 1], [1.02, 0.86, 0.8], gold), [0.6, 0.66, 0.92], night);
  const fog = mixv(mixv(FOG, [0.94, 0.72, 0.56], gold * 0.9), [0.19, 0.23, 0.36], night);
  const tint = mixv(mixv([1, 1, 1], [0.95, 0.72, 0.62], gold), [0.38, 0.44, 0.62], night);
  const ill = (1 - Math.cos(ph * Math.PI * 2)) / 2;   // quanto da lua está iluminada (0 = nova, 1 = cheia)
  return wxSky({ h, e, sunDir, moonDir, lightDir, sunC, ambC, fog, tint, night, gold, moonPh: ph, moonIll: ill, moonE: me, shadowK: day > 0.35 ? 1 : (me > 0.1 ? 0.6 * Math.sqrt(ill) : 0) });
}
// lua "pixelada" de verdade: mapa com os mares, fase certa do dia (a parte acesa aponta para o sol) e borda um pouco mais escura
function drawMoon(B, eye, S, mf) {
  const dir = S.moonDir; if (S.moonE < -0.03) return;
  const dist = 2200, R = 82, N = MOON_N, c = [eye[0] + dir[0] * dist, eye[1] + dir[1] * dist, eye[2] + dir[2] * dist];
  let rt = [-dir[2], 0, dir[0]]; const rl = Math.hypot(rt[0], rt[2]) || 1; rt = [rt[0] / rl, 0, rt[2] / rl];
  const up = [rt[1] * dir[2] - rt[2] * dir[1], rt[2] * dir[0] - rt[0] * dir[2], rt[0] * dir[1] - rt[1] * dir[0]];
  let sx = S.sunDir[0] * rt[0] + S.sunDir[1] * rt[1] + S.sunDir[2] * rt[2], sy = S.sunDir[0] * up[0] + S.sunDir[1] * up[1] + S.sunDir[2] * up[2]; const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
  const phi = S.moonPh * Math.PI * 2, Lx = sx * Math.sin(phi), Ly = sy * Math.sin(phi), Lz = -Math.cos(phi);
  const day = 1 - S.night, nn = [-dir[0], -dir[1], -dir[2]], px = 2 * R / N;
  const P_ = (a, b) => [c[0] + rt[0] * a + up[0] * b, c[1] + rt[1] * a + up[1] * b, c[2] + rt[2] * a + up[2] * b];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 2 - 1, v = 1 - (j + 0.5) / N * 2, r2 = u * u + v * v; if (r2 > 1) continue;
    const nz = Math.sqrt(1 - r2), lam = u * Lx + v * Ly + nz * Lz, lit = Math.max(0, Math.min(1, (lam + 0.03) / 0.16)); if (lit < 0.05) continue;
    const a = MOON_ALB[j * N + i] * lit * (0.8 + 0.2 * nz), k = 0.55 + 0.45 * mf;
    const col = day > 0.5 ? [Math.round(150 + 80 * a), Math.round(165 + 72 * a), Math.round(190 + 55 * a)]   // de dia: pálida, puxando para o azul do céu
                          : [Math.round(Math.min(255, 255 * a * k + 18)), Math.round(Math.min(255, 250 * a * k + 18)), Math.round(Math.min(255, 238 * a * k + 26))];
    const x0 = -R + i * px, y0 = R - (j + 1) * px; B.tri(P_(x0, y0), P_(x0 + px, y0), P_(x0 + px, y0 + px), nn, col, F_GLOW); B.tri(P_(x0, y0), P_(x0 + px, y0 + px), P_(x0, y0 + px), nn, col, F_GLOW); }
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
  if (cl < 0.7) drawMoon(B, eye, S, S.night * (1 - cl));   // (de dia também aparece, clarinha, quando está acima do horizonte)
  if (S.night > 0.05 && cl < 0.7) {
    const mf = S.night * (1 - cl);
    if (mf > 0.3) { let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 90; k++) { const a = rnd() * Math.PI * 2, el = 0.12 + rnd() * 1.3, d = [Math.cos(el) * Math.cos(a), Math.sin(el), Math.cos(el) * Math.sin(a)], b = Math.round(120 + 135 * mf * (0.5 + 0.5 * rnd())); disc(d, 2150, 4 + rnd() * 3, [b, b, Math.min(255, b + 10)], 4); } }
  }
}
function lampState(S, cx, cz) {   // os 8 postes de luz mais próximos acendem a rua em volta
  const out = new Float32Array(32); if (S.night < 0.01) return out;
  const L = []; for (const p of PROPS) if (p.k === 'luminaria' || p.k === 'poste') L.push(p); for (const p of XLIGHTS) L.push(p); if (NATAL.on) L.push(...NATAL.luz); if (FESTA.id && FESTA.D) L.push(...FESTA.D.luz);
  L.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
  for (let i = 0; i < Math.min(8, L.length); i++) { const p = L[i], T = p.q ? null : frame(p.x, surfAt(p.x, p.z), p.z, p.a), q = p.q ? p.q : p.k === 'poste' ? P(T, 2.7, 7.2, 0) : P(T, 1.75, 6.3, 0); out.set([q[0], q[1], q[2], p.w || 1.0], i * 4); }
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

