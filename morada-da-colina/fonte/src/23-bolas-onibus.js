// ---------------- bolas na AEDB: basquete (arremessar na cesta) e futsal/futebol (chutar no gol) ----------------
// física simples no referencial local da AEDB (u ao longo da estrada, b para dentro do terreno, y altura). Mira automática; o jogador controla a força.
const BOLA = { balls: [], held: null, kick: /** @type {any} */ (null), charge: -1, chT: 0, streak: 0, gstreak: 0, rec: (() => { try { return JSON.parse(localStorage.getItem('mdc_bola') || '{}') || {}; } catch (e) { return {}; } })(), fx: [], last: 0 };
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
function bolaShoot(p, jaChutou) {
  const o = BOLA.held; if (!o) return;
  if (!jaChutou) {   // 3D com animação de chute/arremesso: começa a animação e a bola só sai quando o pé bate nela / a mão solta
    const Mk = M3D[charOf(player)], em = o.k === 'bb' ? 'arremesso' : 'chute', ck = Mk && Mk.M && Mk.M.anim && Mk.M.anim.C[em];
    if (ck) { BOLA.charge = -1; if (BOLA.kick) return; player.em = em; player.emT = performance.now(); player.emN = (player.emN || 0) + 1; BOLA.kick = { p, o, t: player.emT + (ck.toque || ck.solta || 0) / 30 * 1000 }; return; } }
  const S = o.S; BOLA.held = null; BOLA.charge = -1;
  const [pu, pb] = S.loc(player.x, player.z), fw = S.dir([Math.cos(player.a), Math.sin(player.a)]), g = 9.8, sweet = 1 - Math.min(1, Math.abs(p - 0.72) / 0.28);
  o.shot = true; o.mine = true; o.shotT = performance.now();
  if (o.k === 'bb') {
    let H = null, hd = 14; for (const h of S.hoops) { const d = Math.hypot(h.u - pu, h.b - pb); if (d < hd) { hd = d; H = h; } }
    if (!(jaChutou && o.l3)) { o.u = pu + fw[0] * 0.3; o.b = pb + fw[1] * 0.3; o.y = bolaFloor(o) + 1.95; } o.l3 = 0;   // 3D: sai de onde estão as mãos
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
  if (BOLA.kick && (BOLA.held !== BOLA.kick.o || now >= BOLA.kick.t)) { const K = BOLA.kick; BOLA.kick = null; if (BOLA.held === K.o) bolaShoot(K.p, true); }   // o pé chegou na bola
  const H = BOLA.held;
  if (H) {   // na mão (basquete, quicando) ou nos pés (futsal/futebol, conduzindo)
    const [pu, pb] = H.S.loc(player.x, player.z), fw = H.S.dir([Math.cos(player.a), Math.sin(player.a)]), sd = [-fw[1], fw[0]], t = now / 1000, mv = Math.min(1, (player.speed || 0) / 4);
    const q3 = (() => { const Mk = M3D[charOf(player)]; return !!(Mk && Mk.M && Mk.M.anim && Mk.M.anim.C.quicar); })();   // 3D que quica: na barra de arremesso continua quicando (o arremesso é a animação)
    if (H.k === 'bb') { if (BOLA.charge >= 0 && !q3) { const cb = (BASE_OF_3D[charOf(player)] || charOf(player)) === 'carlos', f = cb ? 0.62 : 0.25; H.u = pu + fw[0] * f; H.b = pb + fw[1] * f; H.y = bolaFloor(H) + (cb ? 1.02 : 2.05); }
      else if (BOLA.kick && BOLA.kick.o === H && player.l3h && player.l3h.c.n === 'arremesso' && now - player.l3h.t < 250) {   // arremesso do 3D: a bola entre as mãos (um pouco à frente)
        const L = player.l3h, [hu, hb] = H.S.loc(L.x + Math.cos(player.a) * H.r * 0.8, L.z + Math.sin(player.a) * H.r * 0.8); H.u = hu; H.b = hb; H.y = L.y; H.l3 = 1; }
      else if (player.l3h && now - player.l3h.t < 250 && player.l3h.c.n !== 'arremesso') {   // 3D quicando: a bola acompanha a mão da animação (encosta na palma de cima até embaixo, solta, bate no chão e volta para a mão)
        const L = player.l3h, c = L.c, f = L.fr, [hu, hb] = H.S.loc(L.x, L.z), top = L.y - 0.03 - H.r, fl = bolaFloor(H);
        let s = -1, e = 0; for (const x of c.solta) { const d = (f - x + c.f) % c.f; if (s < 0 || d < (f - s + c.f) % c.f) s = x; }
        e = c.pega.reduce((m, x) => { const d = (x - s + c.f) % c.f || c.f; return d < m.d ? { x, d } : m; }, { x: s, d: c.f }).d;
        const u = ((f - s + c.f) % c.f) / e; let y = top;
        if (u < 1) { y = fl + (Math.max(fl, top) - fl) * Math.abs(1 - 2 * u) ** 0.8; if (u > 0.5 && !H.dq) { H.dq = 1; bolaSnd('quica', H, 0.35); } if (u < 0.5) H.dq = 0; }
        H.u = hu; H.b = hb; H.y = y; player.bph = 1 - Math.abs(1 - 2 * Math.min(1, u)); }
      else { const ph = Math.abs(Math.sin(t * (6 + 3 * mv))); player.bph = ph; H.u = pu + fw[0] * (0.35 + 0.2 * mv) + sd[0] * 0.28; H.b = pb + fw[1] * (0.35 + 0.2 * mv) + sd[1] * 0.28; const ny = bolaFloor(H) + ph * 0.85;
        if (ny < H.y - 0.3 && ph < 0.15 && !H.dq) { H.dq = 1; bolaSnd('quica', H, 0.35); } if (ph > 0.5) H.dq = 0; H.y = ny; } }
    else { const lead = 0.5 + 0.25 * mv * (0.5 + 0.5 * Math.sin(t * 5)); H.u = pu + fw[0] * lead; H.b = pb + fw[1] * lead; H.y = bolaFloor(H); H.spin += (player.speed || 0) * dt / H.r; }
    H.vu = H.vb = H.vy = 0; player.bp = H.k === 'bb' ? (BOLA.charge >= 0 && !q3 ? 'h' : 'd') : '';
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
const BUS = { trip: null, near: null, bu: '', fant: null };   // bu: o que publico no online; fant: ônibus de outro grupo mais perto (23b)
// medidas do ônibus (u: para a frente, v: para a direita = lado da calçada e das portas, y: altura)
function busMesh(B, x, z, a, sign, st) {   // ônibus urbano (12 m), piso alto, porta da frente para embarcar e porta do meio para descer
  st = st || {};
  const G = BUSG, L = G.L, W = G.W, Y0 = G.Y0, YB = 1.2, YT = 2.66, YR = 3.08, y = floorAt(x, z), T = frame(x, y, z, a);
  const LV = st.liv || {}, WH = LV.wh || hex('#f3f3ee'), WH2 = LV.wh2 || hex('#dadbd4'), BL = LV.bl || hex('#1d5aa6'), BL2 = LV.bl2 || hex('#174a8a'), OR = LV.or || hex('#f08a24'), GL = hex('#1b2833'), GL2 = hex('#33495a'), TY = hex('#151515'), TY2 = hex('#222222'),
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
  const st = BUS.near; if (!st || BUS.trip || BJ.c || BJ.a || player.car || player.sit) return; if (BOLA.held) bolaDrop();
  if (bjNet()) bjChama(st); else BUS.trip = busNova(st);   // online: convida quem está no ponto (23b)
}
function busNova(st) {
  const toSer = st.kind === 'bairro', P_ = toSer ? busRoute(st) : busSerrinhaRoute(); if (!P_) return null; const sk = document.getElementById('busSkip'); if (sk) sk.style.display = 'none';
  const bai = BUS_STOPS.filter(s => s.kind === 'bairro'), dest = toSer ? BUS_STOPS.find(s => s.kind === 'serrinha') : bai.find(s => s.main) || bai[0];   // volta para o ponto em frente à entrada da AEDB
  return { ph: 'vem', P: P_, s: Math.max(0, P_.stop - 70), toSer, dest, t: 0, sign: toSer ? 'SERRINHA' : 'BAIRRO', camDist: cam.dist };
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
function busBoardAnim(q, arrive, max, lug) {   // max: tempo máximo andando até a porta; lug: vez da pessoa no grupo (23b)
  const G = BUSG, a = q[2], ax = [Math.cos(a), Math.sin(a)], az = [-Math.sin(a), Math.cos(a)], d = arrive ? G.D2 : G.D1, um = (d[0] + d[1]) / 2;
  const W = (u, v) => [q[0] + ax[0] * u + az[0] * v, q[1] + ax[1] * u + az[1] * v];
  const out = W(um, G.W + 0.6), s1 = W(um, G.W - 0.2), s2 = W(um, G.W - 0.54), fl = W(um, G.W - 0.95), deep = W(um - (arrive ? -0.5 : 0.55), G.W - 1.45), aIn = a - Math.PI / 2, aOut = a + Math.PI / 2;
  const segs = [];
  const walk = (p0, p1, y0, y1, dur, sp, fa) => segs.push({ p0, p1, y0, y1, dur, sp, fa });
  if (!arrive) {
    const S = [player.x, player.z], dd = Math.hypot(out[0] - S[0], out[1] - S[1]);
    walk(S, S, 0, 0, 0.35, 0, null);                                   // espera a porta abrir
    if (dd > 0.05) walk(S, out, 0, 0, Math.min(max || 1e9, Math.max(0.3, dd / 2.1)), 4.2, null);   // anda até a porta
    walk(out, out, 0, 0, 0.25, 0, aIn);                                // vira para a porta
    walk(out, s1, 0, G.S1, 0.42, 2.2, aIn); walk(s1, s2, G.S1, G.S2, 0.42, 2.2, aIn); walk(s2, fl, G.S2, G.FLR, 0.42, 2.2, aIn);   // degraus
    walk(fl, deep, G.FLR, G.FLR, 0.45, 2.6, null);                     // entra e vai para o corredor
    return { segs, t0: 0, dur: segs.reduce((t, g) => t + g.dur, 0) };
  }
  let E = W(um, 2.3); if (!freeAt(E[0], E[1], 0.35)) E = W(um, 2.0);
  if (lug) { const D = W(um + (lug % 2 ? 1 : -1) * Math.ceil(lug / 2) * 0.9, 2.3); if (freeAt(D[0], D[1], 0.35)) E = D; }   // em grupo: cada um para num lugar da calçada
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
function busAnda(V, target, vmax, acc, dt) { const rem = target - V.s, v = Math.min(vmax, Math.sqrt(Math.max(0, 2 * acc * Math.max(0, rem))) + 0.3, (V.v || 0) + acc * dt * 1.6); V.v = Math.max(0, Math.min(v, rem / Math.max(dt, 1e-3))); V.s += V.v * dt; return rem - V.v * dt < 0.05; }
function busFrame(B, dt) {
  bjFrame(B);
  const btn = document.getElementById('btnBus'), Tr = BUS.trip;
  // botão no ponto
  let near = null; if (!Tr && !player.car && !player.sit) for (const s of BUS_STOPS) if (Math.hypot(player.x - s.x, player.z - s.z) < 3.2) near = s;
  BUS.near = near;
  if (btn) { const jt = near && bjBotao(near), k = near ? near.kind : '', kk = k + (jt || ''); if (btn.dataset.k !== kk) { btn.dataset.k = kk; if (jt) btn.textContent = jt; else btn.innerHTML = k === 'bairro' ? '🚌 IR PARA A SERRINHA <span class="k">(X)</span>' : '🚌 VOLTAR PARA O BAIRRO <span class="k">(X)</span>'; } btn.style.display = near && !SEAT_NEAR && !BJ.ui ? '' : 'none'; }
  if (!Tr) return;
  if (Tr.g) bjTempo(Tr, d => { busPasso(Tr, d); return BUS.trip === Tr; }); else busPasso(Tr, dt);
  if (BUS.trip !== Tr) return; const P_ = Tr.P;
  const q = busAt(P_, Tr.s); if (player.onBus) { player.x = q[0]; player.z = q[1]; player.a = q[2]; player.speed = 0; }
  Tr.pos = [q[0], q[1]];
  busMesh(B, q[0], q[1], q[2], Tr.sign, { door1: Tr.door1, door2: Tr.door2, wr: Tr.wr, brake: Tr.ph === 'para' || (Tr.ph === 'vem' && P_.stop - Tr.s < 25), blink: Tr.ph === 'para' || (Tr.ph === 'vem' && P_.stop - Tr.s < 40) });
}
function busPasso(Tr, dt) {   // um passo da viagem (em grupo, dado pela hora do servidor)
  Tr.t += dt; const P_ = Tr.P, skip = document.getElementById('busSkip');
  if (Tr.ph === 'vem') { if (busAnda(Tr, P_.stop, 11, 2.5, dt)) { Tr.ph = 'para'; Tr.t = 0; Tr.v = 0; Tr.hissO = Tr.hissC = 0; if (Tr.pos) busHiss(Tr.pos[0], Tr.pos[1], 'freio'); } }
  else if (Tr.ph === 'para') {   // parado no ponto: abre a porta, o personagem sobe (porta da frente) ou desce (porta do meio), fecha a porta
    const q = busAt(P_, P_.stop);
    if (!Tr.anim) { const g = Tr.g;
      if (g && !Tr.arrive) { if (g.h !== bjMeu() && Math.hypot(player.x - q[0], player.z - q[1]) > 18) { BUS.trip = null; if (CARA.toast) CARA.toast('O ônibus saiu sem você.', 3500); return; } if (player.sit) standUp(); player.car = false; player.cv = 0; document.getElementById('btnCar').classList.remove('on'); }
      const L = g ? bjGrupo(g.h, g.id) : null, lug = L ? Math.max(0, L.indexOf(bjMeu())) : 0;
      Tr.anim = busBoardAnim(q, Tr.arrive, L ? (L.length > 1 ? 2.2 : 1) : 0, lug); if (L) { Tr.anim.t0 += lug * 0.9; Tr.anim.closeAt = bjFecha(L.length, Tr.arrive); } }   // em grupo: um de cada vez, e a porta fecha na mesma hora para todos
    const A = Tr.anim, tt = Tr.t, dk = Tr.arrive ? 'door2' : 'door1';
    if (!Tr.hissO && tt > 0.15 && Tr.pos) { Tr.hissO = 1; busHiss(Tr.pos[0], Tr.pos[1], 'porta'); }   // porta abrindo
    if (A.closeAt && !Tr.hissC && tt > A.closeAt && Tr.pos) { Tr.hissC = 1; busHiss(Tr.pos[0], Tr.pos[1], 'porta'); }   // porta fechando
    Tr[dk] = Math.max(0, Math.min(1, (tt - 0.15) / 0.7)) * (A.closeAt ? Math.max(0, 1 - (tt - A.closeAt) / 0.7) : 1);
    const r = A.fim ? null : busAnimAt(A.segs, tt - A.t0); if (!r && !A.fim && !Tr.arrive) { player.busAnim = true; player.speed = 0; }   // esperando a vez de subir
    if (r) {
      if (Tr.arrive && player.onBus && tt >= A.t0) { player.onBus = false; }
      player.busAnim = true; player.x = r.x; player.z = r.z; player.a = r.a; player.by = r.y; player.speed = r.sp; player.walk = (player.walk || 0) + dt * r.sp * 2.3;
      if (!Tr.arrive && cam.dist < 9) cam.dist += (9 - cam.dist) * Math.min(1, dt * 3);
    }
    if (!A.fim && tt - A.t0 >= A.dur) {   // terminou de subir/descer
      A.fim = true; if (!A.closeAt) A.closeAt = tt + (Tr.arrive ? 0.2 : 0.35);
      if (Tr.arrive) { player.busAnim = false; player.by = 0; player.speed = 0; cam.dist = Tr.camDist; player.busArr = { t: performance.now(), ser: !!inSerrinha(player.x, player.z) }; }
      else { player.onBus = true; player.busAnim = false; player.by = 0; cam.dist = Math.max(cam.dist, 16); }
    }
    if (A.closeAt && tt > A.closeAt + 0.9) { Tr.ph = 'vai'; Tr.t = 0; Tr[dk] = 0; Tr.anim = null; if (!Tr.arrive && skip && (!Tr.g || Tr.g.h === bjMeu())) skip.style.display = ''; } }
  else if (Tr.ph === 'vai') { Tr.v = Math.min(Tr.arrive ? 10 : 13, (Tr.v || 0) + 2.6 * dt); Tr.s += Tr.v * dt;
    if (!Tr.arrive && (Tr.t > 11 || Tr.s >= P_.len - 1 || Tr.skip)) { Tr.ph = 'mapa'; Tr.t = 0; if (skip) skip.style.display = 'none'; tripAnim(Tr.toSer ? 1 : -1, () => { Tr.mapDone = true; }); }   // mapinha da viagem, de ponta a ponta
    if (Tr.arrive && (Tr.t > 6 || Tr.s >= P_.len - 1)) { BUS.trip = null; return; } }
  else if (Tr.ph === 'mapa') { if (Tr.mapDone) { Tr.ph = 'escuro'; Tr.t = 1.4; busFade(true, ''); const ov = document.getElementById('busOv'); if (ov) ov.style.display = 'none'; } }
  else if (Tr.ph === 'escuro' && Tr.t > 1.4) {   // chega no destino: o ônibus vem pela rua de lá e para no ponto
    const toSer = Tr.toSer, P2 = toSer ? busSerrinhaRoute() : busRoute(Tr.dest); if (!P2) { BUS.trip = null; player.onBus = false; busFade(false); return; }
    BUS.trip = { ph: 'vem', P: P2, s: Math.max(0, P2.stop - 55), arrive: true, toSer, sign: toSer ? 'SERRINHA' : 'BAIRRO', t: 0, camDist: Tr.camDist, v: 9 };
    if (Tr.g) { const T0 = Math.round(bjAgora()); BUS.trip.g = { h: Tr.g.h, id: Tr.g.id, T0 }; BUS.trip.clk = 0; if (Tr.g.h === bjMeu()) bjPoe('h|' + BUS_STOPS.indexOf(Tr.dest) + '|' + Tr.g.id + '|' + T0); }
    const q = busAt(P2, P2.stop - 55); player.x = q[0]; player.z = q[1]; setTimeout(() => busFade(false), 250); return; }
  Tr.wr = (Tr.wr || 0) + (Tr.v || 0) * dt / BUSG.WR;
}
{ const b = document.getElementById('btnBus'); if (b) { b.addEventListener('click', e => { e.stopPropagation(); busGo(); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
  const k = document.getElementById('busSkip'); if (k) { k.addEventListener('click', e => { e.stopPropagation(); if (BUS.trip) { BUS.trip.skip = true; if (BUS.trip.g && /^g/.test(BUS.bu) && !/s$/.test(BUS.bu)) bjPoe(BUS.bu + '|s'); } }); k.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); } }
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
