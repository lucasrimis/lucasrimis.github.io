// ---------------- loop ----------------
let last = performance.now(), T0 = last, frames = 0, fpsT = 0, fps = 0;
function step(dt) {
  // input vector
  let ix = 0, iy = 0; gpadFrame(dt);   // controle de videogame (12b)
  if (keys.KeyW || keys.ArrowUp) iy += 1;
  if (keys.KeyS || keys.ArrowDown) iy -= 1;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1;
  if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (joy.id !== null) { ix += joy.dx; iy -= joy.dy; }
  if (GPAD.on) { ix += GPAD.lx; iy -= GPAD.ly; }
  if (window.__hunt && window.__hunt.frozen()) { ix = 0; iy = 0; }
  const bolaKeys = !!(BOLA.held || bolaNear());   // com a bola (ou perto dela), E arremessa/chuta e Q solta: não giram a câmera
  if (keys.KeyQ && !bolaKeys) cam.yaw += dt * 1.8;
  if (keys.KeyE && !bolaKeys) cam.yaw -= dt * 1.8;
  if (keys.KeyR) cam.pitch = Math.min(1.45, cam.pitch + dt);
  if (keys.KeyF) cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, cam.pitch - dt);
  if (keys.Equal || keys.NumpadAdd) cam.dist = Math.max(7, cam.dist * (1 - dt));
  if (keys.Minus || keys.NumpadSubtract) cam.dist = Math.min(260, cam.dist * (1 + dt));
  const jl = Math.max(joy.id !== null ? Math.min(1, Math.hypot(joy.dx, joy.dy)) : 0, GPAD.on ? Math.min(1, Math.hypot(GPAD.lx, GPAD.ly)) : 0);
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
    { const tot = player.cv * dt, ns = Math.max(1, Math.ceil(Math.abs(tot) / 0.2));   // em passinhos de 20 cm: rápido não atravessa muro fino
      for (let k = 0; k < ns; k++) { const nx = player.x + fx * tot / ns, nz = player.z + fz * tot / ns;
        const f0 = floorAt(player.x, player.z), ok = freeAt(nx, nz, 0.35) && freeAt(nx + fx * 0.7, nz + fz * 0.7, 0.3) && freeAt(nx - fx * 0.6, nz - fz * 0.6, 0.3) && floorAt(nx + fx * 0.7, nz + fz * 0.7) <= f0 + 0.45;
        if (ok) { player.x = nx; player.z = nz; } else { player.cv *= -0.2; break; } } }
    player.wr = (player.wr || 0) + player.cv * dt / BIKES[bikeKind(player)].wr; player.ped = (player.ped || 0) + player.cv * dt / 0.25 / 2.2;   // rodas e pedais giram com a velocidade
    // camera auto-follow behind the car
    cam.follow = Math.max(0, cam.follow - dt);
    if (cam.follow <= 0 && Math.abs(player.cv) > 1) {
      const ty = Math.atan2(-Math.cos(player.a), -Math.sin(player.a));
      let d = ty - cam.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      cam.yaw += d * Math.min(1, dt * 2.5);
    }
  }
  // ninguém atravessa ninguém: empurra o jogador para fora de outros jogadores, moradores e cavalos soltos (sem entrar em parede)
  if (!player.sit && player.jy < 0.8) {
    const push = (ox, oz, r) => { const dx = player.x - ox, dz = player.z - oz, d = Math.sqrt(dx * dx + dz * dz); if (d >= r) return; const ux = d > 1e-3 ? dx / d : Math.cos(player.a + Math.PI), uz = d > 1e-3 ? dz / d : Math.sin(player.a + Math.PI), k = r - d, nx = player.x + ux * k, nz = player.z + uz * k; if (freeAt(nx, nz, 0.25)) { player.x = nx; player.z = nz; } };
    const rMe = player.car ? 0.9 : 0.45;
    for (const p of allPlayers()) if (p !== player && !p.sit && typeof p.x === 'number') push(p.x, p.z, rMe + (p.car ? 0.9 : 0.45));
    for (const n of NPCS) if (!n.hidden && n.style !== 'note' && n.x < 1e5 && Math.abs(n.x - player.x) < 3 && Math.abs(n.z - player.z) < 3) push(n.x, n.z, rMe + 0.4);
    if (NATAL.on || FESTA.id) for (const c of FESTA.id ? FESTA.D.col.concat(FESTA.mov) : NATAL.col.concat(NTP.mov)) if (Math.abs(c[0] - player.x) < 4 && Math.abs(c[1] - player.z) < 4) push(c[0], c[1], c[2] + (player.car ? 0.6 : 0.25));   // árvore, mesa, presépio, renas e trenó
    for (const b of EXPO_BICHOS) if (b.modo === 1 && Math.abs(b.x - player.x) < 4 && Math.abs(b.z - player.z) < 4) { const c = Math.cos(b.ang || 0), s_ = Math.sin(b.ang || 0); for (const f of [-0.7, 0, 0.7]) push(b.x + c * f, b.z + s_ * f, rMe + 0.45); }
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
  'Tudo o que você achar vai para o <b>álbum 📔</b> lá em cima' + (TOUCH ? '' : ' (ou tecla <b>B</b>)') + '. O <b>mapa</b> e as <b>mensagens</b> ficam no seu <b>celular 📱</b>, no canto de baixo' + (TOUCH ? '' : ' (ou tecla <b>K</b>)') + '.' + (tourCloud() ? '' : ' Boa volta pelo bairro!'),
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
  { k: 'mapa', when: G => G.playT > 80, used: () => document.getElementById('mini').classList.contains('big'), t: () => TOUCH ? 'Dica: toque no <b>celular 📱</b> para ver o mapa' : 'Dica: aperte <b>M</b> para ver o mapa no celular' },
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
