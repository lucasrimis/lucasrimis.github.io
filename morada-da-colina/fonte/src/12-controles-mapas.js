// ---------------- input ----------------
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (document.getElementById('lobby').style.display !== 'none') return;
  if (VIAGEM.on) { if (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); viagemFim(); } return; }   // viajando pelo mapa (21b)
  if (MF.open) return; if (fotoTecla(e)) return;   // câmera do celular (20c)
  if (typeof VHS !== 'undefined' && VHS.open) return;
  if (typeof PH !== 'undefined' && PH.open) return;
  if (e.code === 'KeyB' && typeof albumToggle !== 'undefined') { albumToggle(); return; }
  if (e.code === 'KeyE' && !e.repeat && typeof bolaKey !== 'undefined') { bolaKey(true); }
  if (e.code === 'KeyQ' && typeof bolaDrop !== 'undefined' && BOLA.held) { bolaDrop(); }
  if (typeof ALBUM !== 'undefined' && ALBUM.open) return;
  if (e.code === 'KeyF' && typeof VHS !== 'undefined' && VHS.near) { vhsOpen(VHS.cur); return; }
  if (e.code === 'KeyF' && TELAO.near && !TELAO.dlg) { telaoDialogo(); return; }   // notebook da mesa de projeção do palco
  if (e.code === 'KeyF' && typeof PH !== 'undefined' && PH.near) { photoOpen(); return; }
  if (e.code === 'KeyC' && typeof PET !== 'undefined' && PET.target) { petNow(); return; }
  if (e.code === 'KeyX' && !e.repeat && bjTecla()) return;   // convite do ônibus (23b)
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
  if (e.code === 'KeyM' && !e.repeat) foneMapa();   // mapa no celular (20b)
  if (e.code === 'KeyK' && !e.repeat) { if (FONE.on) foneFecha(); else foneAbre('casa'); }
  if (e.code === 'KeyH') document.getElementById('help').classList.toggle('hide');
  if (e.code === 'KeyT' && !e.repeat && tfToggle()) return;   // Lucas <-> Lucas 3D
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
cv.addEventListener('pointermove', e => { if (!drag) return; cam.yaw -= (e.clientX - drag.x) * 0.006 * fotoSinal(); cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, Math.min(1.45, cam.pitch + (e.clientY - drag.y) * 0.005)); drag = { x: e.clientX, y: e.clientY }; cam.follow = 1.5; });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); if (FOTO.on) { fotoZoom(Math.exp(-e.deltaY * 0.0012)); return; } if (cam.fp) { if (e.deltaY > 0) { setFP(false); cam.dist = 7.5; } return; } if (e.deltaY < 0 && cam.dist <= 7.05) { cam.zin = (cam.zin || 0) - e.deltaY; if (cam.zin > 120) { cam.zin = 0; setFP(true); } return; } cam.zin = 0; cam.dist = Math.max(7, Math.min(260, cam.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });   // zoom: aproximar ao máximo entra em 1ª pessoa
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
    if (t.clientX < innerWidth * 0.45 && joy.id === null && !(FOTO.on && FOTO.sel)) { joy.t0 = performance.now(); joy.id = t.identifier; joy.x = t.clientX; joy.y = t.clientY; joy.dx = joy.dy = 0; jEl.style.left = (t.clientX - 70) + 'px'; jEl.style.top = (t.clientY - 70) + 'px'; jEl.classList.remove('run'); jEl.style.display = 'block'; jKnob.style.transform = 'translate(0px,0px)'; }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }

  }
  e.preventDefault();
}, { passive: false });
cv.addEventListener('touchmove', e => {
  for (const t of e.touches) {
    if (t.identifier === joy.id) { let dx = t.clientX - joy.x, dy = t.clientY - joy.y; const l = Math.hypot(dx, dy); const R = 60 * CTL; if (l > R) { dx *= R / l; dy *= R / l; } joy.dx = dx / R; joy.dy = dy / R; jKnob.style.transform = `translate(${dx / CTL}px,${dy / CTL}px)`; jEl.classList.toggle('run', Math.hypot(joy.dx, joy.dy) > 0.82); }
    else if (t.identifier === look.id) {
      const t2 = [...e.touches].find(q => q.identifier === pinch.id2);
      if (t2) { const d = Math.hypot(t.clientX - t2.clientX, t.clientY - t2.clientY); if (pinch.d) { if (FOTO.on) { fotoZoom(d / pinch.d); pinch.d = d; } else if (cam.fp) { if (d < pinch.d * 0.75) { setFP(false); cam.dist = 7.5; pinch.d = d; } } else { const nd = cam.dist * pinch.d / d; if (nd < 7 && cam.dist <= 7.05) { pinch.zin = (pinch.zin || 1) * d / pinch.d; if (pinch.zin > 1.35) { pinch.zin = 1; setFP(true); } } else pinch.zin = 1; cam.dist = Math.max(7, Math.min(260, nd)); } } if (!cam.fp || !pinch.d) pinch.d = d; }
      else { cam.yaw -= (t.clientX - look.x) * 0.008 * fotoSinal(); cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, Math.min(1.45, cam.pitch + (t.clientY - look.y) * 0.006)); cam.follow = 1.5; }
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
    be.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const r = be.getBoundingClientRect(); bar.style.right = Math.round(innerWidth - r.left + 8) + 'px'; bar.style.bottom = Math.round(innerHeight - r.bottom - 6) + 'px';
      const tb = document.getElementById('emoTf'); if (tb) { tb.style.display = TO_3D[MY_CHAR] || BASE_OF_3D[MY_CHAR] ? '' : 'none'; tb.querySelector('span').textContent = BASE_OF_3D[MY_CHAR] ? 'VOLTAR' : 'VIRAR 3D'; }   // transformação: só quem tem versão 3D (Lucas, Kiko, Manoel, Carlos, Bruno, Camila, Miguel)
      bar.classList.toggle('on'); });
    bar.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('button'); if (b) doEmote(b.dataset.emo); });
    addEventListener('pointerdown', e => { if (bar.classList.contains('on') && !bar.contains(e.target) && e.target !== be) bar.classList.remove('on'); });
  }
}
{ const bj = document.getElementById('btnJump'); if (bj) bj.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); playerJump(); }); }

try { if (localStorage.getItem('mdc_fp') === '1') setTimeout(() => setFP(true), 0); } catch (e) {}

// configurações do jogo: ficam no aplicativo AJUSTES do celular (20b)
{ const G = document.getElementById('gearPanel');
  const mark = () => { G.querySelectorAll('[data-px]').forEach(b => b.classList.toggle('sel', +b.dataset.px === pixel));
    G.querySelectorAll('[data-lite]').forEach(b => b.classList.toggle('sel', (b.dataset.lite === '1') === LITE));
    G.querySelectorAll('[data-ctl]').forEach(b => b.classList.toggle('sel', +b.dataset.ctl === CTL));
    G.querySelectorAll('[data-jump]').forEach(b => b.classList.toggle('sel', (b.dataset.jump === '1') !== document.body.classList.contains('nojump')));
    G.querySelectorAll('[data-hud]').forEach(b => b.classList.toggle('sel', (b.dataset.hud === '1') !== document.body.classList.contains('nohud')));
    G.querySelectorAll('[data-ceu]').forEach(b => b.classList.toggle('sel', +b.dataset.ceu === window.__ceu.lin()));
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
  G.querySelectorAll('[data-ceu]').forEach(b => b.addEventListener('click', () => { window.__ceu.set(+b.dataset.ceu); mark(); }));
  G.querySelectorAll('[data-grass]').forEach(b => b.addEventListener('click', () => { if (window.__grass) window.__grass.set(+b.dataset.grass); mark(); }));
  window.__cfgMark = mark;
  G.querySelectorAll('[data-px]').forEach(b => b.addEventListener('click', () => { pixel = +b.dataset.px; try { localStorage.setItem('mdc_px', String(pixel)); } catch (e) {} resize(); mark(); })); }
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
function drawMini() {   // o mapa fica no celular (20b): só é desenhado com ele aberto
  if (!mini.classList.contains('big')) return; foneMapaPos();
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
  bigMapOverlay(s);
}
// ---------------- mapa grande: memórias, lugares visitados, amigos online e viagem rápida ----------------
const PLACES = (() => {
  const out = [], lmF = (f, u, v) => { const L = (W.landmarks || []).find(f); return L && L.u ? [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v] : null; }, poi = n => { const p = POIS.find(q => q.n === n); return p ? [p.x, p.z] : null; };
  const add = (n, p, k) => { if (p) out.push({ n, k: k || n, x: p[0], z: p[1] }); };   // k: nome guardado nas visitas (no aparelho e na conta); se mudar o nome na tela, mantenha o k antigo
  add('Parque Colina', poi('Parque Colina')); add('Campo de futebol', poi('Campo')); add('Igreja', poi('Igreja'));
  add('Padóca', lmF(l => l.type === 'padoca', 20, 2)); add('Casa do Rimis', lmF(l => l.type === 'casa127', 7.5, 1), 'Casa 116'); add('Casa do Kiko', SOB9_FOTOS && SOB9_FOTOS[1], 'Casa da Layca');
  add('Casa da Camila', lmF(l => l.id === '389', 8, 2), 'Casa da Pantufa'); add('Casa do Bruno', lmF(l => l.id === '489', 0, 2)); add('Portaria (Portela)', poi('Portela')); add('Lago', poi('Lago')); add('Pracinha do alto', [-15.7, 121.9]);
  add('Alto do morro', [-208, 515]); add('AEDB · Dom Bosco', poi('AEDB · Dom Bosco')); { const b = BUS_STOPS.find(q => q.kind === 'serrinha'); add('Serrinha', b && [b.x, b.z]); }   // aparece depois da 1ª ida de ônibus
  if (TELAO.c) { let d = 15; const [x, , z] = TELAO.c, [a, , b] = TELAO.nrm; while (d < 60 && !freeAt(x + a * d, z + b * d, 0.6)) d += 0.5; add('Parque de Exposições', [x, z]); out[out.length - 1].go = [x + a * d, z + b * d]; }   // chega no meio do público, de frente para o telão
  { const p = out.find(q => q.n === 'Lago'); if (p) { let d = 5; while (d < 80 && !freeAt(p.x + 0.934 * d, p.z + 0.358 * d, 0.45)) d += 0.5; p.go = [p.x + 0.934 * (d + 2), p.z + 0.358 * (d + 2)]; } }   // o ponto do Lago é o meio da água: a viagem chega na margem leste (plana), de frente para ele
  return out;
})();
const VISIT = { set: (() => { try { return new Set(JSON.parse(lsGet('mdc_visitados', '[]'))); } catch (e) { return new Set(); } })(), t: 0 };
function visitFrame(dt) {   // marca os lugares por onde a pessoa já passou (a viagem rápida só vai para eles)
  if ((VISIT.t += dt) < 1) return; VISIT.t = 0;
  for (const p of PLACES) if (!VISIT.set.has(p.k) && (Math.hypot(player.x - p.x, player.z - p.z) < 30 || (p.go && Math.hypot(player.x - p.go[0], player.z - p.go[1]) < 30))) { VISIT.set.add(p.k); lsSet('mdc_visitados', JSON.stringify([...VISIT.set])); if (document.getElementById('mapSide').classList.contains('on')) mapSideRender(); }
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
  for (const p of PLACES) if (VISIT.set.has(p.k)) { const x = X(p.x), z = Z(p.z); g.fillStyle = '#fff'; g.strokeStyle = '#0d1018'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 7, 0, 7); g.stroke(); g.fill(); g.lineWidth = 5; g.strokeText(p.n, x, z - 20); g.fillText(p.n, x, z - 20); }
  if (window.__net && window.__net.online && window.__net.others && !(window.__hunt && window.__hunt.active())) for (const o of window.__net.others.values()) {   // amigos online
    const x = X(o.x), z = Z(o.z); g.fillStyle = '#4fd1ff'; g.strokeStyle = '#0d1018'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 11, 0, 7); g.stroke(); g.fill();
    g.font = 'bold 22px monospace'; g.lineWidth = 6; g.strokeText(o.n || '?', x, z - 24); g.fillStyle = '#bff0ff'; g.fillText(o.n || '?', x, z - 24);
  }
  g.restore();
}
function travelTo(x, z, n, olha) {   // viagem rápida: procura um lugar livre por perto e vai até lá pelo alto (21b)
  for (let r = 1.5; r < 14; r += 1.5) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (freeAt(px, pz, 0.45)) { viagemVai(px, pz, n, olha); return; } }
}
function mapSideRender() {
  const el = document.getElementById('mapSide'), on = mini.classList.contains('big'); el.classList.toggle('on', on); if (!on) return;
  let h = '<div class="gl">📍 IR PARA</div>';
  PLACES.forEach((p, i) => { const ok = VISIT.set.has(p.k); h += '<button class="tbtn' + (ok ? '' : ' off') + '" data-go="' + i + '">' + (ok ? esc(p.n) : '??? (ainda não visitado)') + '</button>'; });
  if (window.__net && window.__net.online && window.__net.others && window.__net.others.size && !(window.__hunt && window.__hunt.active())) { h += '<div class="gl">👥 AMIGOS ONLINE</div>'; for (const [k, o] of window.__net.others) h += '<button class="tbtn" data-friend="' + esc(k) + '">ir até ' + esc(o.n || '?') + '</button>'; }
  const fF = photosFound(), fT = tapesFound();
  h += '<div class="gl">MEMÓRIAS</div><div class="lg">🖼 ' + PHOTOS.filter(o => fF.has(photoId(o))).length + '/' + PHOTOS.length + ' fotos · 📼 ' + VHS.tapes.filter(o => fT.has(tapeId(o))).length + '/' + VHS.tapes.length + ' fitas<br><span style="color:#ffd84a">?</span> = ainda escondida por ali (pista no álbum 📔)</div>';
  el.innerHTML = h;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const p = PLACES[+b.dataset.go]; if (p.go) travelTo(p.go[0], p.go[1], p.n, [p.x, p.z]); else travelTo(p.x, p.z, p.n); }));
  el.querySelectorAll('[data-friend]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const o = window.__net.others.get(b.dataset.friend); if (o) travelTo(o.x, o.z, 'Perto de ' + (o.n || 'seu amigo')); }));
}
document.getElementById('mapSide').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
new MutationObserver(() => mapSideRender()).observe(mini, { attributes: true, attributeFilter: ['class'] });

