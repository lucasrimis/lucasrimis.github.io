// ================= CÂMERA do celular: traseira, selfie e MINHAS FOTOS =================
// A tela inteira vira o visor. Traseira: a vista sai do celular, na frente do personagem. Selfie: o celular fica no braço esticado, olhando para o rosto;
// o visor aparece espelhado (CSS no canvas), mas a foto é salva do lado certo, para dar para ler placas e camisas.
// As fotos ficam só neste aparelho (IndexedDB mdc_minhas), até FOTO_MAX. Nada vai para o online, só a pose (fo = 2).
const FOTO = { on: false, sel: false, z: 1, zs: 1, C: null, c: null, r: 1, ult: 0, antes: null, salvando: false, asent: 0 }, FOTO_MAX = 60, MF = { open: false, L: [], i: 0, urls: [] };
const fotoAviso = (m, ms) => (CARA.toast || (() => {}))(m, ms || 3000);
const fotoSinal = () => FOTO.on && FOTO.sel ? -1 : 1;   // no visor espelhado, arrastar também vale ao contrário
const fotoPode = () => !player.car && !player.onBus && !player.busAnim && !VIAGEM.on && !(window.__hunt && window.__hunt.active());
const fotoYaw = a => Math.atan2(-Math.cos(a), -Math.sin(a));   // câmera olhando para onde o personagem olha
function fotoAbre() {
  if (FOTO.on) return; foneFecha();
  if (!fotoPode()) { fotoAviso(player.car ? '📷 Desça da bicicleta para usar a câmera.' : '📷 Agora não dá para usar a câmera.'); return; }
  if (CARA.tela) caraTela(false); if (document.pointerLockElement) document.exitPointerLock();
  FOTO.antes = { fp: cam.fp, pitch: cam.pitch, dist: cam.dist }; cam.fp = false; document.body.classList.remove('fp'); for (const k in keys) keys[k] = false;
  FOTO.on = true; FOTO.sel = false; FOTO.z = FOTO.zs = 1; FOTO.c = null; cam.yaw = fotoYaw(player.a); cam.pitch = 0.03; document.body.classList.add('fotoon'); fotoUI(); fotoMini(); }
function fotoFecha() {
  if (!FOTO.on) return; const A = FOTO.antes; if (FOTO.sel) cam.yaw += Math.PI; FOTO.on = FOTO.sel = false; cam.pitch = A.pitch; cam.dist = A.dist; cam.fp = A.fp; document.body.classList.toggle('fp', cam.fp);
  document.body.classList.remove('fotoon'); cv.classList.remove('espelho'); joy.id = null; joy.dx = joy.dy = 0; jEl.style.display = 'none'; for (const k in keys) keys[k] = false; }
function fotoTroca() {
  FOTO.sel = !FOTO.sel; FOTO.z = FOTO.zs = 1; FOTO.c = null; for (const k in keys) keys[k] = false; joy.id = null; joy.dx = joy.dy = 0; jEl.style.display = 'none';
  if (FOTO.sel) { if (!player.sit) caraVira(); cam.yaw = fotoYaw(player.a) + Math.PI - 0.25; cam.pitch = 0.12; } else { cam.yaw = fotoYaw(player.a); cam.pitch = 0.03; }
  cv.classList.toggle('espelho', FOTO.sel); fotoUI(); }
function fotoZoom(k) { FOTO.z = Math.max(FOTO.sel ? 0.75 : 1, Math.min(FOTO.sel ? 1.6 : 4, FOTO.z * k)); fotoUI(); }
function fotoUI() { foneEl('fotoZ').textContent = FOTO.z.toFixed(1).replace('.', ',') + 'x'; foneEl('fotoTit').textContent = FOTO.sel ? 'SELFIE' : 'CÂMERA'; }
function fotoTecla(e) {   // verdadeiro = a câmera usou (ou segurou) a tecla
  if (!FOTO.on) return false; const c = e.code;
  if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (!e.repeat) fotoTira(); return true; }
  if (c === 'KeyV' && !e.repeat) { fotoTroca(); return true; } if (c === 'Escape' || c === 'KeyC' || c === 'KeyK') { fotoFecha(); return true; }
  if (c === 'Equal' || c === 'NumpadAdd') { fotoZoom(1.15); return true; } if (c === 'Minus' || c === 'NumpadSubtract') { fotoZoom(1 / 1.15); return true; }
  return !/^(Key[WASDQERF]|Arrow|Shift)/.test(c); }
function fotoFrame() {   // antes de montar o personagem: ele acompanha a mira
  if (!FOTO.on) return; if (!fotoPode()) { fotoFecha(); return; }
  cam.dist = 7; cam.follow = 1.5; if (FOTO.sel) cam.pitch = Math.max(-0.45, Math.min(0.85, cam.pitch));
  if (player.sit) { if (FOTO.sel) { const b = fotoYaw(player.a) + Math.PI - 0.25, d = Math.atan2(Math.sin(cam.yaw - b), Math.cos(cam.yaw - b)); cam.yaw = b + Math.max(-0.7, Math.min(0.7, d)); } }
  else player.a = FOTO.sel ? Math.atan2(Math.cos(cam.yaw), Math.sin(cam.yaw)) - 0.25 : Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw)); }
// centro e altura da cabeça do jogador no mundo (o boneco acabou de ser montado)
function fotoCabVox(p, T, hd) {
  if (!FOTO.on || p !== player) return; const l = vMV(hd.R, [0, 4.2, 0]), m = [0, 1, 2].map(i => (hd.t[i] + l[i]) * VX), u = vMV(hd.R, [0, 8.5 * VX, 0]), e = Math.hypot(...T.ay);
  FOTO.C = { c: [0, 1, 2].map(i => T.o[i] + T.ax[i] * m[2] + T.ay[i] * m[1] - T.az[i] * m[0]), h: Math.hypot(...u) * e }; }
function fotoCab3d(p, M, o, ax, ay, az, f) {
  if (!FOTO.on || p !== player) return; const F = cara3dRosto(M), j = F ? F.j : M.id('Head'), D = M.D[j], J = M.J[j], b = M.bp[j], q = vMV(D, F ? [F.tcx - b[0], F.tcy - b[1], 0] : [0, 0.1, 0]), X = J[0] + q[0], Y = J[1] + q[1], Z = J[2] + q[2];
  FOTO.C = { c: [0, 1, 2].map(i => o[i] + (ax[i] * Z + ay[i] * Y - az[i] * X) * f), h: (F ? F.th * 1.35 : 0.27) * f * Math.hypot(...ay) }; }
function fotoCam(asp, dt) {   // para o 25: [olho, alvo, abertura]
  if (!FOTO.on) return null; FOTO.zs += (FOTO.z - FOTO.zs) * Math.min(1, dt * 10); const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (!FOTO.sel) { const y = player.sit ? player.sit.y + 0.72 * PSC : camY + 1.45 * PSC, e = [player.x - sy * 0.22, y, player.z - cy * 0.22];
    return [e, [e[0] - sy * cp, e[1] - sp, e[2] - cy * cp], 2 * Math.atan(Math.max(0.5, 0.3 / asp) / FOTO.zs)]; }
  const F = FOTO.C || { c: [player.x, camY + 1.6 * PSC, player.z], h: 0.5 }; if (!FOTO.c) FOTO.c = F.c.slice(); const k = Math.min(1, dt * 7); for (let i = 0; i < 3; i++) FOTO.c[i] += (F.c[i] - FOTO.c[i]) * k;
  const C = FOTO.c, D = F.h * 2.5 / FOTO.zs; let L = D; for (let d = 0.2; d <= D + 0.15; d += 0.08) if (!freeAt(player.x + sy * cp * d, player.z + cy * cp * d, 0.24)) { L = Math.max(F.h * 0.9, d - 0.15); break; }   // o celular não entra na parede
  FOTO.r += (L / D - FOTO.r) * Math.min(1, dt * 8); const R = D * Math.min(1, FOTO.r), e = [C[0] + sy * cp * R, C[1] + sp * R, C[2] + cy * cp * R]; e[1] = Math.max(e[1], floorAt(e[0], e[2]) + 0.15);
  return [e, [C[0], C[1] - F.h * 0.04, C[2]], 2 * Math.atan(Math.max(0.54, 0.42 / asp))]; }
// ---- tirar e guardar ----
const mfDB = (modo, fn) => new Promise(res => { try { const rq = indexedDB.open('mdc_minhas', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('f', { keyPath: 't' }); rq.onerror = () => res(null);
  rq.onsuccess = () => { const db = rq.result; try { const tx = db.transaction('f', modo), r = fn(tx.objectStore('f')); tx.oncomplete = () => { res({ r: r.result }); db.close(); }; tx.onerror = tx.onabort = () => { res(null); db.close(); }; } catch (e) { res(null); db.close(); } }; } catch (e) { res(null); } });
function fotoSom() {
  if (!AMB.ac || AMB.ac.state !== 'running' || !AMB.on) return; const t = AMB.ac.currentTime + 0.01; ambNoiseHit(t, 0.35); ambNoiseHit(t + 0.09, 0.25); }
async function fotoTira() {
  const ag = performance.now(); if (!FOTO.on || FOTO.salvando || ag - FOTO.ult < 500) return; FOTO.ult = ag; FOTO.salvando = true;
  try {
    const n = await mfDB('readonly', s => s.count()); if (!n) { fotoAviso('📷 Este navegador não deixou guardar a foto (janela anônima?).'); return; }
    if (n.r >= FOTO_MAX) { fotoAviso('📷 O álbum está cheio (' + FOTO_MAX + ' fotos). Apague alguma em MINHAS FOTOS.', 4500); return; }
    const w = cv.width, h = cv.height, G = Math.max(w, h), px = G < Math.max(innerWidth, innerHeight) * 0.9, k = px ? Math.max(1, Math.round(1280 / G)) : Math.min(1, 1600 / G), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.fillStyle = '#0b0d12'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = !px; x.drawImage(cv, 0, 0, c.width, c.height);   // o buraco do telão (vídeo do YouTube) não pode ser copiado: sai escuro
    const f = foneEl('fotoFl'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); fotoSom();
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)), ok = b && await mfDB('readwrite', s => s.put({ t: Date.now(), b, l: String(hudStreet.textContent || 'Morada da Colina').slice(0, 60), s: FOTO.sel ? 1 : 0 }));
    if (!ok) fotoAviso('📷 Não deu para guardar a foto: o aparelho pode estar sem espaço.', 4500); else if (n.r + 1 >= FOTO_MAX - 5) fotoAviso('📷 Foto ' + (n.r + 1) + ' de ' + FOTO_MAX + '.'); fotoMini(); if (ALBUM.open && ALBUM.tab === 'minhas') { mfConta(); mfGrade(); }   // abriu o álbum antes de a foto terminar de ser guardada
  } finally { FOTO.salvando = false; } }
async function fotoMini() {   // miniatura da última foto no canto do visor
  const q = await mfDB('readonly', s => s.getAllKeys()), b = foneEl('fotoAlb'), t = q && q.r.length ? q.r[q.r.length - 1] : null, d = t && await mfDB('readonly', s => s.get(t)); if (MF.mini) URL.revokeObjectURL(MF.mini); MF.mini = d && d.r ? URL.createObjectURL(d.r.b) : null;
  b.style.backgroundImage = MF.mini ? 'url(' + MF.mini + ')' : ''; b.textContent = MF.mini ? '' : '🖼'; }
// ---- aba MINHAS FOTOS do álbum ----
const mfData = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
async function mfConta() { const n = await mfDB('readonly', s => s.count()); foneEl('albumTM').textContent = '📷 MINHAS FOTOS ' + (n ? n.r : 0) + '/' + FOTO_MAX; }
async function mfGrade() {
  const q = await mfDB('readonly', s => s.getAll()); if (!ALBUM.open || ALBUM.tab !== 'minhas') return; const g = foneEl('albumGrid'); MF.urls.forEach(u => URL.revokeObjectURL(u)); MF.L = q ? q.r.reverse() : []; MF.urls = MF.L.map(f => URL.createObjectURL(f.b)); g.textContent = '';
  foneEl('albumSub').textContent = 'As fotos que você tirou ficam guardadas só neste aparelho';
  if (!MF.L.length) g.append(foneNo('div', 'vazio', 'Nenhuma foto ainda. Abra a CÂMERA no celular (tecla K) e tire a primeira!'));
  MF.L.forEach((f, i) => { const d = foneNo('div', 'pola minha'), im = foneNo('img'); im.alt = 'Foto de ' + mfData(f.t); im.src = MF.urls[i]; d.style.transform = 'rotate(' + ((i * 37) % 9 - 4) * 0.5 + 'deg)'; d.append(foneNo('span', 'tp'), im, foneNo('div', 'nm', f.l + ' · ' + mfData(f.t).slice(0, 10))); d.onclick = () => mfVe(i); g.append(d); }); }
function mfVe(i) {
  const f = MF.L[i]; if (!f) { mfFecha(); return; } MF.open = true; MF.i = i; foneEl('mfOv').classList.add('on'); foneEl('mfIm').src = MF.urls[i]; foneEl('mfTx').textContent = f.l + ' · ' + mfData(f.t);
  const a = foneEl('mfBaixa'); a.href = MF.urls[i]; a.download = 'morada-da-colina-' + new Date(f.t - new Date(f.t).getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.jpg';
  foneEl('mfApaga').textContent = '🗑 APAGAR'; delete foneEl('mfApaga').dataset.sure; foneEl('mfAnt').style.visibility = i > 0 ? '' : 'hidden'; foneEl('mfProx').style.visibility = i < MF.L.length - 1 ? '' : 'hidden'; }
function mfFecha() { MF.open = false; foneEl('mfOv').classList.remove('on'); foneEl('mfIm').removeAttribute('src'); }
foneEl('mfX').onclick = mfFecha; foneEl('mfAnt').onclick = () => mfVe(MF.i - 1); foneEl('mfProx').onclick = () => mfVe(MF.i + 1); foneEl('mfOv').addEventListener('click', e => { if (e.target.id === 'mfOv') mfFecha(); });
foneEl('mfApaga').onclick = async () => { const b = foneEl('mfApaga'), i = MF.i, f = MF.L[i]; if (!f) return; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'APAGAR MESMO?'; return; }
  if (!await mfDB('readwrite', s => s.delete(f.t))) { fotoAviso('Não deu para apagar a foto.'); return; } await mfGrade(); mfConta(); if (MF.L.length) mfVe(Math.min(i, MF.L.length - 1)); else mfFecha(); };
addEventListener('keydown', e => { if (!MF.open) return; if (e.key === 'Escape') mfFecha(); else if (e.key === 'ArrowLeft' && MF.i > 0) mfVe(MF.i - 1); else if (e.key === 'ArrowRight' && MF.i < MF.L.length - 1) mfVe(MF.i + 1); });
// ---- botões do visor ----
const fotoBts = { fotoX: fotoFecha, fotoVira: fotoTroca, fotoBt: fotoTira, fotoMais: () => fotoZoom(1.25), fotoMenos: () => fotoZoom(0.8), fotoAlb: () => { fotoFecha(); ALBUM.tab = 'minhas'; albumToggle(true); } };
for (const id in fotoBts) foneEl(id).addEventListener('click', e => { e.stopPropagation(); foneEl(id).blur(); fotoBts[id](); });
for (const id of ['foto', 'mfOv']) foneEl(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
window.__foto = { FOTO, MF, abre: fotoAbre, fecha: fotoFecha, troca: fotoTroca, tira: fotoTira, db: mfDB };
