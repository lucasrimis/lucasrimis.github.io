// ================= controle de videogame (Xbox, PlayStation, Switch Pro, genéricos; Bluetooth ou fio) =================
// Gamepad API do navegador (mapeamento "standard"). O navegador só mostra o controle depois do 1º botão apertado nele.
// Analógico esquerdo = andar (analógico: empurrar pouco anda devagar, até o fim corre, como o joystick da tela); direito = câmera.
// Os botões viram as mesmas teclas do teclado (eventos de tecla sintéticos), então tudo o que a tecla faz o controle faz igual:
// A ✕ = pular/campainha (Espaço) · B ○ = bicicleta (C) · Y △ = usar o que está perto (F: telão, fita, foto; X: banco, ônibus; C: carinho)
// X □ = bola (E) · LB = soltar a bola (Q) · RT/R2 = correr (Shift) · RB = 1ª pessoa (V) · direcional = emotes (↑ acenar, → rir, ↓ dançar, ← salve)
// R3 = virar 3D (T) · Select/Back = álbum (B) · Start = mapa grande (M).
const GPAD = { on: false, lx: 0, ly: 0, run: false, prev: [], idx: -1, nome: '' };
const gpTecla = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
const gpZona = (v, z) => Math.abs(v) < z ? 0 : (v - Math.sign(v) * z) / (1 - z);   // zona morta (controle parado não anda sozinho)
function gpUsar(down) {   // Y/△: escolhe a tecla do que estiver perto
  const f = (typeof VHS !== 'undefined' && VHS.near) || TELAO.near || (typeof PH !== 'undefined' && PH.near);
  const x = SEAT_NEAR || (BJ.ui && BJ.ui.fs) || (BUS.near && !BUS.trip), c = typeof PET !== 'undefined' && PET.target;
  const code = f ? 'KeyF' : x ? 'KeyX' : c ? 'KeyC' : null; if (code) gpTecla(code, down);
}
const GP_TECLAS = { 0: 'Space', 1: 'KeyC', 2: 'KeyE', 4: 'KeyQ', 5: 'KeyV', 8: 'KeyB', 9: 'KeyM', 11: 'KeyT', 12: 'Digit1', 15: 'Digit2', 13: 'Digit3', 14: 'Digit4' };
addEventListener('gamepadconnected', e => { GPAD.idx = e.gamepad.index; GPAD.nome = e.gamepad.id;
  try { (CARA.toast || (() => {}))('🎮 Controle conectado: analógicos andam e giram a câmera · A pula · B bicicleta · Y usa · direcional = emotes · R2 corre · Start = mapa', 6000); } catch (er) {} });
addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === GPAD.idx) { GPAD.idx = -1; GPAD.on = false; GPAD.lx = GPAD.ly = 0; GPAD.run = false; if (keys.ShiftLeft) gpTecla('ShiftLeft', false); } });
function gpadFrame(dt) {
  if (!navigator.getGamepads) return;
  let g = null; const L = navigator.getGamepads(); for (const p of L) if (p && p.connected && (p.index === GPAD.idx || !g)) { g = p; if (p.index === GPAD.idx) break; }
  if (!g) { GPAD.on = false; return; }
  const ax = g.axes || [], bt = g.buttons || [], pr = b => !!(bt[b] && (bt[b].pressed || bt[b].value > 0.5));
  const lx = gpZona(ax[0] || 0, 0.18), ly = gpZona(ax[1] || 0, 0.18), rx = gpZona(ax[2] || 0, 0.16), ry = gpZona(ax[3] || 0, 0.16);
  const usando = document.getElementById('lobby').style.display === 'none' && !(typeof VHS !== 'undefined' && VHS.open) && !(typeof ALBUM !== 'undefined' && ALBUM.open && false);
  GPAD.on = !!(lx || ly) && usando; GPAD.lx = lx; GPAD.ly = ly;
  if (usando && (rx || ry)) { cam.yaw -= rx * dt * 2.6 * fotoSinal(); cam.pitch = Math.max(cam.fp ? -1.35 : -1.1, Math.min(1.45, cam.pitch + ry * dt * 1.8)); cam.follow = 1.5; }
  const run = pr(7) || pr(10); if (run !== GPAD.run) { GPAD.run = run; gpTecla('ShiftLeft', run); }
  for (let b = 0; b < bt.length; b++) { const now = pr(b), was = !!GPAD.prev[b]; if (now === was) continue; GPAD.prev[b] = now;
    if (b === 3) { gpUsar(now); continue; }
    const code = GP_TECLAS[b]; if (code) gpTecla(code, now); }
}
window.__gpad = GPAD;
