// ---------------- mundo sincronizado no online ----------------
// Um jogador online é o "dono do mundo": ele simula cães, Pantufa, portões e carros e manda o estado ~4x por segundo.
// Os outros mostram esse estado (com interpolação) — assim todos veem as mesmas coisas ao mesmo tempo.
const WSYNC = { buf: [], delay: 320 };
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
function worldEncDogs() {
  const dog = d => [r2(d.x), r2(d.z), r2(d.a), r1(d.spd || 0), (d.sit ? 1 : 0) | (d.sniff ? 2 : 0) | (d.thump ? 4 : 0) | (d.pet ? 8 : 0) | (d.smile ? 16 : 0), r1(d.wag || 0), r2(d.look || 0)];
  const R = BEAGLE, b = R.d ? dog(R.d).concat([r1(R.s || 0), ['out', 'going', 'enter', 'in', 'leave'].indexOf(R.home)]) : null;
  const bn = BOTICO.n, m = bn && bn.active ? [r2(bn.x), r2(bn.z), r2(bn.base), r1(bn.spd || 0), r2(bn.y), bn.r > 1 ? 1 : 0] : 0;   // mendigo do morro
  return JSON.stringify({ m, d: DOGS.map(dog), b, g: [r2(GATE116 ? GATE116.open : 0), r2(GATE489 ? GATE489.open : 0), GATE116 && GATE116.fired ? 1 : 0, r2(GATE9 ? GATE9.open : 0), r2(GATE389G ? GATE389G.open : 0)] });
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
  if (GATE389G && g1[4] !== undefined) GATE389G.open = (g0[4] || 0) + (g1[4] - (g0[4] || 0)) * k;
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
// ---------------- Portela: volta de bicicleta pelo bairro, uma por hora, das 7h30 às 20h30 (hora de verdade) ----------------
const MOUNT_ON = 6, MOUNT_OFF = 5.5, RIDE_TA = 2.5, RIDE_TD = 3;   // segundos: subir na bike, descer, acelerar, frear
function rideTimes(L) { const v = RIDE_SPEED, cr = Math.max(0, L - v * RIDE_TA / 2 - v * RIDE_TD / 2); return { end: RIDE_TA + cr / v + RIDE_TD, cr }; }
function rideDist(t, L) { const v = RIDE_SPEED, T = rideTimes(L), a = v / RIDE_TA, d = v / RIDE_TD; if (t <= 0) return 0; if (t < RIDE_TA) return 0.5 * a * t * t;
  const t2 = t - RIDE_TA, cT = T.cr / v; if (t2 < cT) return v * RIDE_TA / 2 + v * t2; const t3 = Math.min(RIDE_TD, t2 - cT); return v * RIDE_TA / 2 + T.cr + v * t3 - 0.5 * d * t3 * t3; }
function rideSpeed(t, L) { const v = RIDE_SPEED, T = rideTimes(L); if (t < RIDE_TA) return v * t / RIDE_TA; if (t > T.end - RIDE_TD) return Math.max(0, v * (T.end - t) / RIDE_TD); return v; }
const RIDE_TIMES = Array.from({ length: 14 }, (_, k) => 7.5 + k), rideId = (day, k) => day * 14 + k, RIDE_SPEED = 5.2, RIDE_SAYS = ['Opa! Tô dando minha volta de bicicleta!', 'Já já eu volto pra guarita!', 'Olha a bicicleta passando, hein!', 'Hoje o bairro tá tranquilo, viu?'];
let ROAD_G = null;
function roadGraph() {   // grafo das ruas (sem calçadas/trilhas)
  if (ROAD_G) return ROAD_G;
  const key = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2), nodes = new Map();
  const node = p => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, x: p[0], z: p[1], e: [] }); return nodes.get(k); };
  for (const r of W.roads) {
    if (r.t === 'footway' || r.dirt) continue;
    for (let i = 0; i < r.pts.length - 1; i++) { const a = node(r.pts[i]), b = node(r.pts[i + 1]); if (a === b) continue; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L, t: r.t }); b.e.push({ n: a, L, t: r.t }); }
  }
  // liga as ruas que terminam no meio de outra (cruzamento em T): divide o trecho da outra rua ali e junta
  const link = (a, b, t) => { if (a === b || a.e.some(e => e.n === b)) return; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L, t }); b.e.push({ n: a, L, t }); };   // t: tipo da rua (residential, secondary...)
  const unlink = (a, b) => { a.e = a.e.filter(e => e.n !== b); b.e = b.e.filter(e => e.n !== a); };
  const splitAt = (x, z, maxD, skip) => {   // ponto mais perto numa rua (a menos de maxD): devolve um nó ali (novo, dividindo o trecho, ou um que já existe)
    let best = null;
    for (const a of nodes.values()) for (const e of a.e) { const b = e.n; if (skip && (a === skip || b === skip || skip.e.some(f => f.n === a || f.n === b))) continue;
      const [d, px, pz] = segDistT(x, z, a.x, a.z, b.x, b.z); if (d < maxD && (!best || d < best.d)) best = { d, a, b, px, pz }; }
    if (!best) return null;
    const { a, b, px, pz } = best;
    if (Math.hypot(px - a.x, pz - a.z) < 1) return a; if (Math.hypot(px - b.x, pz - b.z) < 1) return b;
    const t = (a.e.find(e => e.n === b) || {}).t, m = node([px, pz]); unlink(a, b); link(a, m, t); link(m, b, t); return m;
  };
  for (const n of [...nodes.values()]) if (n.e.length === 1) { const m = splitAt(n.x, n.z, 3, n); if (m) link(n, m); }
  ROAD_G = [...nodes.values()]; ROAD_G.splitAt = splitAt; return ROAD_G;
}
function rideRoute(seed) {   // sai da guarita, passeia ~1 km pelas ruas (mesmo trajeto para todo mundo) e volta pelo caminho mais curto
  // usa a mesma rede de ruas dos carros (toda ligada nos cruzamentos): nunca corta caminho por praça, campo ou casa
  const G = roadGraph(), park = PORTELA_PARK; if (!park || !G.length) return null;
  let st = G[0], bd = 1e9; for (const n of G) { const d = Math.hypot(n.x - park.x, n.z - park.z); if (d < bd && n.e.length) { bd = d; st = n; } }
  if (bd > 4) { const m = G.splitAt(park.x, park.z, 60, null); if (m) { st = m; if (!G.includes(m)) G.push(m); } }   // começa na rua em frente à guarita (não num cruzamento longe)
  // só dentro do bairro: ruas residenciais (nada de Av. Darcy Ribeiro, acessos, ruas de serviço ou as vias do outro lado) e com casas em volta
  // (pelo menos 3 casas a menos de 60 m: corta o pedaço da Av. Antenor O'Reilly que sai para oeste e as ruas do outro lado da avenida)
  const inB = n => { if (n.inB === undefined) { let c = 0; for (const h of W.houses) if (Math.abs(h[0] - n.x) < 60 && Math.abs(h[1] - n.z) < 60 && Math.hypot(h[0] - n.x, h[1] - n.z) < 60 && ++c >= 3) break; n.inB = c >= 3; } return n.inB; };
  const okE = (a, e) => (e.t === undefined || e.t === 'residential') && inB(a) && inB(e.n), E_ = n => n.e.filter(e => okE(n, e));
  let rs = seed * 9301 + 49297; const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
  const path = [st], seen = new Set([st]); let cur = st, prev = null, len = 0;
  for (let it = 0; it < 400 && len < 520; it++) {
    let opts = E_(cur).filter(e => e.n !== prev); if (!opts.length) opts = E_(cur); if (!opts.length) break;
    const fresh = opts.filter(e => !seen.has(e.n)), pick = (fresh.length ? fresh : opts)[Math.floor(rnd() * (fresh.length ? fresh : opts).length)];
    prev = cur; cur = pick.n; len += pick.L; path.push(cur); seen.add(cur);
  }
  // volta: caminho mais curto pelas ruas até o ponto de partida (se por algum motivo não achar, volta pelo mesmo caminho da ida)
  const dist = new Map([[cur, 0]]), from = new Map(), todo = new Set([cur]);
  while (todo.size) {
    let u = null, du = 1e18; for (const n of todo) { const d = dist.get(n); if (d < du) { du = d; u = n; } }
    todo.delete(u); if (u === st) break;
    for (const e of E_(u)) { const nd = du + e.L; if (nd < (dist.has(e.n) ? dist.get(e.n) : 1e18)) { dist.set(e.n, nd); from.set(e.n, u); todo.add(e.n); } }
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
window.__rideEnd = k => { const c = gameClock(), id = rideId(c.day, k); if (!RIDES.has(id)) RIDES.set(id, rideRoute(id)); const R = RIDES.get(id); return R ? rideTimes(R.len).end : 0; };
// capa de chuva do Portela: quando a chuva começa ele entra na guarita e sai de capa; quando para, entra e volta à roupa normal.
// Tudo pelo relógio (mesmos blocos de 12 min do wxTarget). Troca perto da volta de bicicleta: veste antes de montar; se a chuva
// começar/parar durante a volta, troca quando voltar. À noite (dentro da guarita) troca sem aparecer.
const CAPA_D = 14, CAPA_EV = new Map();
function rideEndAt(id) { if (!RIDES.has(id)) { RIDES.set(id, rideRoute(id)); if (RIDES.size > 8) RIDES.delete(RIDES.keys().next().value); } const R = RIDES.get(id); return R ? rideTimes(R.len).end : 0; }
function capaAdj(t, on) {
  const ds = diaIni(t), day = Math.floor((t - FUSO_S) / DAY_SEC);
  for (let k = 0; k < RIDE_TIMES.length; k++) { const t0 = ds + RIDE_TIMES[k] * HORA_S, a = t0 - MOUNT_ON; if (t < a - CAPA_D || t > t0 + 3000) continue; const b = t0 + rideEndAt(rideId(day, k)) + MOUNT_OFF + 1;
    if (on && t >= a - CAPA_D && t < a) { t = a - CAPA_D; break; }
    if (t >= a - CAPA_D && t < b) { t = b; break; } }
  for (const d of [ds - DAY_SEC, ds]) if (t >= d + 22 * HORA_S - CAPA_D && t < d + DAY_SEC + 7.38 * HORA_S) return { t, on, mudo: true };
  return { t, on };
}
function capaEventos(blk) {
  let E = CAPA_EV.get(blk); if (E) return E;
  const B = 12 * 60; E = wxHash(blk) > 0.1 ? [] : [capaAdj(blk * B + 0.17 * B, true), capaAdj(blk * B + 0.86 * B, false)];
  CAPA_EV.set(blk, E); if (CAPA_EV.size > 24) CAPA_EV.delete(CAPA_EV.keys().next().value); return E;
}
function portelaCapa(sec) {   // { capa: está de capa, troca: { s: 0..1, on } durante a troca }
  if (typeof window.__rain === 'number') return { capa: window.__rain > 0.15, troca: null };
  const blk = Math.floor(sec / 720), L = [];
  for (let b = blk - 2; b <= blk + 1; b++) for (const e of capaEventos(b)) L.push(e);
  L.sort((a, b) => a.t - b.t);
  for (let i = 0; i < L.length - 1; i++) if (L[i].on !== L[i + 1].on && L[i + 1].t - L[i].t < CAPA_D) { L.splice(i, 2); i--; }   // começou e parou durante a volta: nem troca
  let capa = false, troca = null;
  for (const e of L) { if (e.t > sec) break;
    if (e.mudo || sec >= e.t + CAPA_D) { capa = e.on; troca = null; }
    else { const s_ = (sec - e.t) / CAPA_D; troca = { s: s_, on: e.on }; capa = s_ < 0.6 ? !e.on : e.on; } }
  return { capa, troca };
}
window.__portelaCapa = (blk0, n) => { const o = []; for (let b = blk0; b < blk0 + n; b++) for (const e of capaEventos(b)) o.push(e); return o; };
function portelaUpdate(n) {
  const c = gameClock(); let ride = null; const CP = portelaCapa(c.sec); n.capa = CP.capa;
  for (let k = 0; k < RIDE_TIMES.length; k++) {
    const t0 = c.dayStart + RIDE_TIMES[k] * HORA_S, id = rideId(c.day, k);
    if (c.sec < t0 || c.sec > t0 + 3000) continue;
    if (!RIDES.has(id)) { RIDES.set(id, rideRoute(id)); if (RIDES.size > 8) RIDES.delete(RIDES.keys().next().value); }
    const R = RIDES.get(id); if (!R) continue;
    const rel = c.sec - t0, T = rideTimes(R.len), sd = rideDist(rel, R.len);
    if (rel < T.end) ride = { R, sd, v: rideSpeed(rel, R.len) }; else if (rel < T.end + MOUNT_OFF) ride = { R, off: rel - T.end };
  }
  { // montar na bicicleta: 6 s antes da saída
    for (let k = 0; k < RIDE_TIMES.length; k++) { const t0 = c.dayStart + RIDE_TIMES[k] * HORA_S, rel = c.sec - t0; if (rel >= -MOUNT_ON && rel < 0 && !ride) ride = { on: rel + MOUNT_ON }; } }
  n.mountK = undefined; n.mountSw = 0;
  if (ride && (ride.on !== undefined || ride.off !== undefined)) { portelaMount(n, ride.on !== undefined ? ride.on : null, ride.off !== undefined ? ride.off : null); return; }
  if (!ride) { if (n.riding) { Object.assign(n, { x: n.home.x, z: n.home.z, y: n.home.y, base: n.home.base, riding: false, says: undefined, near: false }); }
    // à noite fica dentro da guarita. 22h: vira, anda até a porta, a porta de enrolar sobe, ele entra e a porta desce.
    // 7h23: a porta sobe, ele sai, a porta desce e ele volta para o lugar dele (às 7h30 sai de bicicleta)
    const h = c.h, G = GUARITA_TV; n.hidden = false; n.walking = false; if (G) G.open = 0;
    if (G) {
      const ss = x => Math.max(0, Math.min(1, x)), sm = x => { x = ss(x); return x * x * (3 - 2 * x); }, lerpA = (a0, a1, k) => { let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a0 + d * k; };
      const H = n.home, O = G.dout, I = G.din, aTo = (p, q) => Math.atan2(q.z - p.z, q.x - p.x), aIn = aTo(O, I);
      const go = (p, q, k) => { n.x = p.x + (q.x - p.x) * k; n.z = p.z + (q.z - p.z) * k; n.walking = k > 0 && k < 1; n.wd = (n.wd || 0); };
      const at = (p) => { n.x = p.x; n.z = p.z; };
      const D = 7.2 / HORA_S;   // 7 segundos, em horas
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
      else if (CP.troca) { const s_ = CP.troca.s, aOut = aTo(I, O);   // troca de roupa: vai até a porta, a porta sobe, entra, troca, sai
        if (s_ < 0.08) { at(H); n.base = lerpA(H.base, aTo(H, O), sm(s_ / 0.08)); }
        else if (s_ < 0.28) { const k = sm((s_ - 0.08) / 0.2); go(H, O, k); n.base = aTo(H, O); n.wdist = Math.hypot(O.x - H.x, O.z - H.z) * k; }
        else if (s_ < 0.36) { at(O); n.base = lerpA(aTo(H, O), aIn, sm((s_ - 0.28) / 0.08)); }
        else if (s_ < 0.46) { const k = (s_ - 0.36) / 0.1; go(O, I, k); n.base = aIn; n.wdist = 3 + Math.hypot(I.x - O.x, I.z - O.z) * k; if (k > 0.75) n.hidden = true; }
        else if (s_ < 0.68) { at(I); n.hidden = true; n.base = aOut; }
        else if (s_ < 0.78) { const k = (s_ - 0.68) / 0.1; go(I, O, k); n.base = aOut; n.hidden = k < 0.25; n.wdist = Math.hypot(I.x - O.x, I.z - O.z) * k; }
        else if (s_ < 0.94) { const k = sm((s_ - 0.78) / 0.16); go(O, H, k); n.base = aTo(O, H); n.wdist = 2 + Math.hypot(H.x - O.x, H.z - O.z) * k; }
        else { at(H); n.base = lerpA(aTo(O, H), H.base, sm((s_ - 0.94) / 0.06)); }
        G.open = s_ < 0.24 ? 0 : s_ < 0.34 ? sm((s_ - 0.24) / 0.1) : s_ < 0.48 ? 1 : s_ < 0.54 ? 1 - sm((s_ - 0.48) / 0.06) : s_ < 0.62 ? 0 : s_ < 0.68 ? sm((s_ - 0.62) / 0.06) : s_ < 0.8 ? 1 : 1 - sm((s_ - 0.8) / 0.08); }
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
function portelaHead(capa) { const c = portelaCabeca(capa); if (!capa) NATAL.cabecas.add(c); return c; }   // (no Natal, gorro por cima do boné)
function portelaCabeca(capa) {   // cabelo grisalho, bigode grisalho, boné azul-marinho com botão amarelo (com a capa: capuz por cima)
  return vxPart(capa ? 'hdPortelaC' : 'hdPortela2', (b, put) => {
    const S = P_SKIN, S2 = shade(P_SKIN, 0.85), G = P_HAIR, C = P_CAP;
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    b(-4, -4, 3, 6, -3, 0, G); b(4, 4, 3, 6, -3, 0, G); b(-3, 3, 2, 6, -4, -4, G);   // grisalho dos lados e na nuca
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#1c1410')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#efe8dc')); b(ex, ex + 1, 5, 5, 3, 3, hex('#8a8580')); }
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-2, 2, 2, 2, 3, 3, hex('#cfc9bf')); put(-2, 1, 3, hex('#cfc9bf')); put(2, 1, 3, hex('#cfc9bf'));   // bigode grisalho
    b(-1, 1, 1, 1, 3, 3, hex('#7a4a3a'));
    b(-4, 4, 7, 8, -4, 3, C); b(-3, 3, 9, 9, -3, 2, C); b(-3, 3, 7, 7, 4, 6, C); put(0, 10, 0, hex('#f2c230'));   // boné, aba e botão
    b(-1, 1, 8, 8, 4, 4, hex('#f2c230'));   // escudo na frente
    if (capa) { const C = CAPA_C, C2 = shade(C, 0.8); b(-5, -5, 1, 9, -4, 2, C); b(5, 5, 1, 9, -4, 2, C); b(-5, 5, 1, 9, -5, -5, C); b(-5, 5, 10, 10, -5, 2, C); b(-5, 5, 10, 10, 3, 3, C2); b(-5, -5, 1, 9, 3, 3, C2); b(5, 5, 1, 9, 3, 3, C2); }   // capuz da capa
  });
}
const CAPA_C = hex('#e6b91e'), PORTELA_CAPA = { skin: P_SKIN, shirt: CAPA_C, sleeve: CAPA_C, pants: P_PANTS, belt: CAPA_C, shoe: P_SHOE };
function portelaParts(n) {   // roupa normal ou capa de chuva amarela (até o meio da coxa, manga comprida, botões)
  if (!n.capa) return npcParts('portela', PORTELA_O);
  const C = CAPA_C, C2 = shade(C, 0.82), C3 = shade(C, 0.68), SK = P_SKIN, SK2 = shade(P_SKIN, 0.86), BT = hex('#3b3326');
  return Object.assign({}, npcParts('portelaC', PORTELA_CAPA), {
    pelvis: vxPart('npelPC', (b, put) => { b(-3, 3, 0, 2, -1, 1, C); put(0, 1, 2, C2); }),
    torso: vxPart('ntorPC', (b, put) => { b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? C2 : C); b(0, 0, 0, 6, 2, 2, C2); for (const y of [1, 3, 5]) put(1, y, 2, BT);
      b(-2, -2, 6, 7, -1, 1, C3); b(2, 2, 6, 7, -1, 1, C3); b(-1, 1, 7, 7, -2, -2, C3); b(-1, 1, 7, 7, -1, 1, SK); }),   // gola levantada
    uArm: vxPart('nuaPC', b => b(-1, 0, -4, 0, -1, 1, C)),
    fArm: vxPart('nfaPC', b => { b(-1, 0, -3, -1, -1, 0, C); b(-1, 0, -3, -3, -1, 0, C2); b(-1, 0, -4, -4, -1, 0, SK); b(-1, 0, -5, -5, -1, 0, SK2); }),
    thigh: vxPart('nthPC', b => { b(-1, 1, -3, -1, -1, 1, C); b(-1, 1, -4, -4, -1, 1, C2); b(-1, 1, -6, -5, -1, 1, P_PANTS); }),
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
  npcPose(B, T, portelaParts(n), portelaHead(n.capa), { y: hipY - 3 * 0, z: hipZ, lean, hp: -lean * 0.8, legs, arms: [arm, arm], halo: true });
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
  npcPose(B, T, portelaParts(n), portelaHead(n.capa), { y, z: hipZ * k, lean: lean + 0.15 * sw, hp: -lean * 0.8, legs, arms: [arm, arm], halo: true });
}
function buildNPC(B, n, t) {
  if (n.style === 'caudinho') { if (n.guarda) guardaChuva(B, n.x, n.y, n.z, n.base, hex('#1f3a6e'), 1.06); return buildCaudinho(B, n, t); }
  if (n.style === 'botico') return buildBotico(B, n, t);
  if (n.style === 'note') return;
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), br = Math.sin(t * 1.6), g = Math.sin(t * 0.7) * 0.15;
  if (Math.hypot(n.x - player.x, n.z - player.z) < 40) for (const v of [-0.17, 0.17]) { const q = P(T, 0.05, 0, v); footMark(q[0], n.y, q[2], n.y); }
  // Portela parado na guarita: uma mão na cintura, a outra gesticulando devagar; a cabeça vira para quem chega
  if (n.walking) {   // andando: passadas (fase pela distância percorrida), braços balançando, corpo sobe e desce
    const q = (n.wdist || 0) / 0.62 * Math.PI, sw = Math.sin(q), bob = Math.abs(Math.cos(q)) * 0.35;
    npcPose(B, T, portelaParts(n), portelaHead(n.capa), { y: 12 + bob, lean: 0.06, hy: 0,
      legs: [[sw * 0.45, 0.1 + Math.max(0, -sw) * 0.7, 0.1], [-sw * 0.45, 0.1 + Math.max(0, sw) * 0.7, 0.1]],
      arms: [[-sw * 0.4, 0.3, 0.06], [sw * 0.4, 0.3, 0.06]], halo: true });
    return; }
  const R = n.react, re = R ? performance.now() / 1000 - R.t0 : -1, act = R && R.pose && re > 0 && re < R.d;
  const dz = act && R.pose === 'dancar' ? Math.sin(re * 8) * 0.25 : 0, lau = act && R.pose === 'rir' ? Math.abs(Math.sin(re * 14)) * 0.12 : 0;
  npcPose(B, T, portelaParts(n), portelaHead(n.capa), { y: 12 + br * 0.08 + Math.abs(dz) * 0.6, hy: -(n.look || 0), lean: -lau, twist: dz, legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]],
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
  const gc = gameClock(); gc.h = natalCeuH(gc.h); foneHora(gc.h); const hh = Math.floor(gc.h), mm = Math.floor((gc.h - hh) * 60), isDay = !window.__sky || window.__sky.e > -0.0145;
  hudMode.textContent = (player.car ? 'BICICLETA ' : (player.running ? 'CORRENDO ' : 'A PÉ ')) + Math.round(v * 3.6) + ' km/h · alt. ' + Math.round((DEM ? DEM.base : 0) + groundAt(player.x, player.z)) + ' m · ' + (isDay ? '☀ ' : '☾ ') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

