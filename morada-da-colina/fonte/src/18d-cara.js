// ================= Minha cara: a câmera do celular/webcam vira o rosto do personagem =================
// Botão 📷 (só com conta Google): abre a câmera, acha o rosto (MediaPipe FaceDetector, carregado do jsDelivr na primeira vez;
// sem ele, usa o meio da imagem) e recorta num quadro de CARA_W x CARA_H. Esse quadro é desenhado num oval na frente da cabeça
// (faceMark, chamado pelo 16 quando monta o boneco) e vai ao vivo para os outros jogadores logados por WebRTC (um para um, só
// o quadrinho do rosto, ~150 kbps). Sinalização pelo Firebase: cara/<uid> = quem está com a câmera ligada; sinal/<para>/<de>/v
// (pedido de quem quer ver, com a oferta) e sinal/<para>/<de>/b (resposta de quem transmite). Ninguém grava nada.
const CARA = { on: false, st: null, vid: null, cv: null, cx: null, out: null, det: null, detLoad: false, detErr: false, detT: 0, box: null, seen: 0,
  faces: new Map(), pcs: new Map(), live: new Set(), net: null, N: null, tick: 0, q: new Map(), slots: [] };
const CARA_VE = 0.344, CARA_VM = 0.749, CARA_W = 128, CARA_H = 160, CARA_SLOTS = 8, CARA_PERTO = 60, CARA_LONGE = 80;
const CARA_ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] };
// TURN (retransmissão quando a conexão direta não passa): credenciais do Cloudflare pela função mdc-turn (Cloudflare Pages); sem ela, só STUN
let CARA_ICEP = null, CARA_ICET = 0;
function caraIceCfg() {
  if (CARA_ICEP && Date.now() - CARA_ICET < 6 * 3600e3) return CARA_ICEP; CARA_ICET = Date.now();
  CARA_ICEP = Promise.race([fetch('https://morada-da-colina.pages.dev/mdc-turn/').then(r => r.json()), new Promise(res => setTimeout(() => res(null), 3500))])
    .then(d => { const ok = d && Array.isArray(d.iceServers) && d.iceServers.length; CARA.turn = ok ? 'sim' : 'não (' + ((d && d.error) || 'sem resposta') + ')'; if (!ok) CARA_ICET = Date.now() - 6 * 3600e3 + 60e3;
      return ok ? { iceServers: [...CARA_ICE.iceServers, ...d.iceServers] } : CARA_ICE; })
    .catch(e => { CARA.turn = 'não (' + (e.message || e) + ')'; CARA_ICET = Date.now() - 6 * 3600e3 + 60e3; return CARA_ICE; });
  return CARA_ICEP;
}
const CARA_MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
function caraSlot(key) { let i = CARA.slots.indexOf(key); if (i >= 0) return i; i = CARA.slots.findIndex(k => !k); if (i < 0 && CARA.slots.length < CARA_SLOTS) i = CARA.slots.length; if (i < 0) return -1; CARA.slots[i] = key; return i; }
function caraSolta(key) { const f = CARA.faces.get(key); if (f) { if (f.vid) { f.vid.srcObject = null; f.vid.remove(); } CARA.faces.delete(key); } const i = CARA.slots.indexOf(key); if (i >= 0) CARA.slots[i] = null; }
const caraAviso = m => { try { if (CARA.toast) CARA.toast(m, 5000); else console.log(m); } catch (e) { console.log(m); } };
// ---- câmera e recorte ----
let CARA_LIB = null;
const caraLib = () => CARA_LIB || (CARA_LIB = (async () => { const mp = await import(CARA_MP + '/vision_bundle.mjs'); return { mp, fs: await mp.FilesetResolver.forVisionTasks(CARA_MP + '/wasm') }; })());
async function caraDetector() {
  if (CARA.det || CARA.detLoad) return; CARA.detLoad = true;
  try {
    const { mp, fs } = await caraLib();
    const opt = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
    try { CARA.det = await mp.FaceDetector.createFromOptions(fs, opt('GPU')); } catch (e) { CARA.det = await mp.FaceDetector.createFromOptions(fs, opt('CPU')); }
  } catch (e) { console.warn('detector de rosto', e); CARA.detErr = true; caraAviso('📷 Não consegui carregar o detector de rosto: deixe o rosto no meio da câmera.'); }
}
async function caraLiga() {
  if (CARA.on || !CONTA_OK) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { caraAviso('📷 Este navegador não deixa usar a câmera.'); return; }
  try { CARA.st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); }
  catch (e) { caraAviso('📷 Não consegui abrir a câmera (' + (e.name === 'NotAllowedError' ? 'permissão negada' : e.name || e) + ').'); return; }
  const v = CARA.vid = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', '');
  v.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0'; document.body.appendChild(v);
  v.srcObject = CARA.st; v.play().catch(() => {});
  if (!CARA.cv) { CARA.cv = document.createElement('canvas'); CARA.cv.width = CARA_W; CARA.cv.height = CARA_H; CARA.cx = CARA.cv.getContext('2d'); }
  CARA.cx.fillStyle = '#000'; CARA.cx.fillRect(0, 0, CARA_W, CARA_H);
  CARA.out = CARA.cv.captureStream ? CARA.cv.captureStream(15) : null;
  CARA.on = true; CARA.box = null; CARA.faces.set('me', { src: CARA.cv, slot: caraSlot('me') });
  for (const t of CARA.st.getVideoTracks()) t.onended = () => caraDesliga();
  caraDetector(); if (CARA.net) CARA.net.pres(true); caraBtn();
  caraAviso('📷 Câmera ligada: seu rosto aparece no personagem' + (CARA.net ? ' e ao vivo para quem está logado por perto.' : '. Entre no online para os amigos verem.'));
}
function caraDesliga() {
  if (!CARA.on) return; CARA.on = false;
  if (CARA.st) for (const t of CARA.st.getTracks()) t.stop(); CARA.st = null;
  if (CARA.out) for (const t of CARA.out.getTracks()) t.stop(); CARA.out = null;
  if (CARA.vid) { CARA.vid.srcObject = null; CARA.vid.remove(); CARA.vid = null; }
  for (const k of [...CARA.pcs.keys()]) if (k.startsWith('b:')) caraFecha(k);
  caraSolta('me'); if (CARA.net) CARA.net.pres(false); caraBtn();
}
function caraRecorta() {
  const v = CARA.vid; if (!v || v.readyState < 2 || !v.videoWidth) return;
  const vw = v.videoWidth, vh = v.videoHeight, now = performance.now();
  let alvo = null;
  if (CARA.det && now - CARA.detT > 66) { CARA.detT = now;
    try { const r = CARA.det.detectForVideo(v, now), d = r && r.detections && r.detections[0];
      const kp = d && d.keypoints;
      if (kp && kp.length >= 4 && kp[3].y > (kp[0].y + kp[1].y) / 2) {   // pelos olhos e pela boca: olhos em CARA_VE e boca em CARA_VM do recorte
        const ex = (kp[0].x + kp[1].x) / 2 * vw, ey = (kp[0].y + kp[1].y) / 2 * vh, my = kp[3].y * vh, H = (my - ey) / (CARA_VM - CARA_VE) / CARA.zoom;
        alvo = [ex, ey - CARA_VE * H + H / 2, H]; CARA.seen = now; }
      else if (d && d.boundingBox) { const b = d.boundingBox, s = Math.max(b.height, b.width * 1.05) * 1.1 / CARA.zoom; alvo = [b.originX + b.width / 2, b.originY + b.height * 0.45, s]; CARA.seen = now; } } catch (e) {} }   // só do queixo até a testa (a caixa do detector vai das sobrancelhas ao queixo)
  if (!alvo && (!CARA.det || now - CARA.seen > 1500) && (!CARA.box || !CARA.det)) alvo = [vw / 2, vh * 0.45, Math.min(vw * 0.45, vh * 0.38) / CARA.zoom];   // sem detector (ou perdeu o rosto): meio da imagem
  if (alvo) CARA.box = CARA.box ? CARA.box.map((x, i) => x + (alvo[i] - x) * 0.35) : alvo;
  if (!CARA.box) return;
  const [cx, cy, s] = CARA.box, h = Math.min(s, vh, vw * CARA_H / CARA_W), w = h * CARA_W / CARA_H;
  CARA.cx.drawImage(v, cx - w / 2, cy - h / 2, w, h, 0, 0, CARA_W, CARA_H);
}
// ---- onde o rosto vai: chamado ao montar o boneco (Tb = frame do personagem, runs = peça da cabeça, M = transformação dela) ----
function caraKey(p) { const k = p === player ? 'me' : p.uid; return k && CARA.faces.has(k) ? k : null; }
function faceMark(p, Tb, runs, M, s3) {
  const key = caraKey(p); if (!key) return;
  let bb = runs && runs.__bb;
  if (runs && !bb && runs.length) { bb = runs.__bb = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const q of runs) { bb[0] = Math.min(bb[0], q.x0 - 0.5); bb[1] = Math.max(bb[1], q.x1 + 0.5); bb[2] = Math.min(bb[2], q.y0); bb[3] = Math.max(bb[3], q.y1 + 1); bb[4] = Math.min(bb[4], q.z0 - 0.5); bb[5] = Math.max(bb[5], q.z1 + 0.5); }
    let zf = -1e9; const y0 = bb[2] + (bb[3] - bb[2]) * 0.2, y1 = bb[2] + (bb[3] - bb[2]) * 0.6;   // frente do rosto: o mais à frente na altura dos olhos e da boca (sem a aba do boné)
    for (const q of runs) if (q.y1 + 1 > y0 && q.y0 < y1) zf = Math.max(zf, q.z1 + 0.5); bb[6] = zf > -1e9 ? zf : bb[5]; }
  if (!bb || s3) bb = [-3.5, 3.5, 0, 8.5, -3.5, 3.6, 3.6];
  const hh = bb[3] - bb[2], w = Math.min(8, (bb[1] - bb[0]) * 0.94, hh * 0.85), h = Math.min(w * CARA_H / CARA_W, hh * 1.04), cx = (bb[0] + bb[1]) / 2, cy = bb[2] + hh * 0.5, zf = bb[6] + 0.2;
  const K = s3 || 1, W = (x, y, z) => [Tb.ax[0] * z + Tb.ay[0] * y - Tb.az[0] * x, Tb.ax[1] * z + Tb.ay[1] * y - Tb.az[1] * x, Tb.ax[2] * z + Tb.ay[2] * y - Tb.az[2] * x];
  const P = (x, y, zz = zf) => { const l = vMV(M.R, [x, y, zz]), m = [(M.t[0] + l[0]) * VX, (M.t[1] + l[1]) * VX, (M.t[2] + l[2]) * VX], o = W(...m); return [Tb.o[0] + o[0] * K, Tb.o[1] + o[1] * K, Tb.o[2] + o[2] * K]; };
  if (CARA.modo !== 'oval') {   // de cubinhos: a frente do cubo do rosto inteira (como uma TV), recorte do vídeo no formato dela
    const rw = bb[1] - bb[0] - 0.1, rh = (bb[3] - bb[2]) * 0.78, y0 = bb[2] + 0.05, x0 = bb[0] + 0.05, z = bb[6] + 0.12, ar = rw / rh, av = CARA_W / CARA_H;
    const uv = ar > av ? [0, 0.5 - 0.5 * av / ar, 1, 0.5 + 0.5 * av / ar] : [0.5 - 0.5 * ar / av, 0, 0.5 + 0.5 * ar / av, 1];
    CARA.q.set(key, { n: 1, rect: true, uv, top: [P(x0, y0 + rh, z), P(x0 + rw, y0 + rh, z)], bot: [P(x0, y0, z), P(x0 + rw, y0, z)] }); return; }
  // canto de cima à esquerda da imagem = lado direito do personagem (x−): quem olha de frente vê a pessoa como a câmera vê
  CARA.q.set(key, { n: 1, top: [P(cx - w / 2, cy + h / 2), P(cx + w / 2, cy + h / 2)], bot: [P(cx - w / 2, cy - h / 2), P(cx + w / 2, cy - h / 2)] });
}
// 3D: o retângulo do rosto sai da própria malha, uma vez por modelo (repouso em pose T, olhando para +z): vértices presos no osso da
// cabeça (e nos de dentro dela, olhos/topo); largura e altura pelo contorno, e o plano na ponta do nariz (o mais à frente na faixa
// entre o queixo e as sobrancelhas, perto do meio). A cada quadro os cantos seguem o osso da cabeça (J + D·(c − repouso)).
// rosto de cada 3D medido na malha + textura (só os triângulos de pele virados para a frente presos na cabeça; queixo com barba entra;
// careca: altura no máximo 1,3x a largura) — [centro x, centro y, largura, altura, linha dos olhos, linha da boca] no repouso.
// O recorte da câmera vai do queixo à testa da pessoa (pelos olhos e boca do detector: testa = olhos − 0,85·d, queixo = boca + 0,62·d,
// d = olhos→boca; olhos em CARA_VE e boca em CARA_VM do recorte) e cai inteiro na caixa queixo→testa do personagem (largura do rosto dele).
// O Lucas 3D ficou como estava (pedido do Lucas). Olhos/boca de cada personagem ficam guardados na tabela (não usados agora). Ver CLAUDE.md (como refazer).
const CARA_ROSTO = { lucas3d: [0.0019, 1.5968, 0.2094, 0.2616], kiko3d: [-0.0003, 0.8728, 0.1236, 0.1521, 0.8808, 0.8345], camila3d: [-0.0028, 0.8883, 0.1113, 0.1438, 0.9024, 0.8631], carlos3d: [0.0155, 1.3946, 0.5935, 0.5827, 1.4252, 1.2009], miguel3d: [0.0011, 0.8475, 0.1328, 0.1408, 0.8633, 0.8169], manoel3d: [-0.0005, 0.8797, 0.1367, 0.1356, 0.8958, 0.8536], biblia3d: [0.0008, 0.8422, 0.1446, 0.1526, 0.8678, 0.8128] };
// ajuste fino do rosto pintado, por personagem 3D: s = tamanho, w = largura, dy = desce (fração da altura). Padrões acertados pelos prints
// do Lucas; o − / + da prévia guarda o de cada personagem no aparelho (mdc_cara_aj) e vale para esse personagem de todo mundo que você vê.
const CARA_AJ0 = { kiko3d: { s: 1.14, w: 1.04, dy: 0.08 }, miguel3d: { s: 1.18, w: 1.08, dy: 0.03 }, camila3d: { s: 0.86, w: 0.88, dy: 0 } };
CARA.aj = (() => { try { return JSON.parse(localStorage.getItem('mdc_cara_aj') || '{}') || {}; } catch (e) { return {}; } })();
function caraAj(k) { const a = CARA.aj[k] || CARA_AJ0[k] || {}; return { s: a.s || 1, w: a.w || 1, dy: a.dy || 0 }; }
function caraAjMuda(k, campo, d) { const a = caraAj(k); a[campo] = Math.round((a[campo] + d) * 100) / 100; a.s = Math.max(0.5, Math.min(2, a.s)); a.w = Math.max(0.6, Math.min(1.6, a.w)); a.dy = Math.max(-0.4, Math.min(0.4, a.dy));
  CARA.aj[k] = a; try { localStorage.setItem('mdc_cara_aj', JSON.stringify(CARA.aj)); } catch (e) {} }
function cara3dRosto(M) {
  if (M.face !== undefined) return M.face;
  const hj = M.id('Head'); if (hj < 0 || !M.P || !M.JI) return (M.face = null);
  const dentro = new Set(M.names.map((n, j) => /Head|Eye/i.test(n) ? j : -1).filter(j => j >= 0)); dentro.add(hj);
  const V = []; for (let v = 0; v < M.nV; v++) { let bw = 0, bj = -1; for (let i = 0; i < 4; i++) { const w = M.JW[v * 4 + i]; if (w > bw) { bw = w; bj = M.JI[v * 4 + i]; } } if (bw >= 128 && dentro.has(bj)) V.push(v); }
  if (V.length < 20) return (M.face = null);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const v of V) { const x = M.P[v * 3], y = M.P[v * 3 + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // só a parte da frente da cabeça (rosto, testa, franja): cabelo comprido caído atrás não conta na altura
  let zm = -1e9; for (const v of V) zm = Math.max(zm, M.P[v * 3 + 2]);
  const zc = zm - (x1 - x0) * 0.45; y0 = 1e9; y1 = -1e9; for (const v of V) if (M.P[v * 3 + 2] > zc) { const y = M.P[v * 3 + 1]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const hh = y1 - y0, cx = (x0 + x1) / 2, ya = y0 + hh * 0.1, yb = y0 + hh * 0.7; let zf = -1e9;
  for (const v of V) { const x = M.P[v * 3], y = M.P[v * 3 + 1], z = M.P[v * 3 + 2]; if (y > ya && y < yb && Math.abs(x - cx) < (x1 - x0) * 0.3) zf = Math.max(zf, z); }
  if (zf < -1e8 || !(hh > 0)) return (M.face = null);
  const RT = CARA_ROSTO[M.key]; let w = Math.min((x1 - x0) * 0.86, hh * 0.82), h = Math.min(w * CARA_H / CARA_W, hh * 1.02);
  if (RT) { w = RT[2] * 1.04; h = RT[3] * 1.04; }   // medido: o oval cobre o rosto todo
  // curva: as laterais vão para trás, mas nunca para dentro do que está na frente da cabeça naquela coluna (hastes dos óculos, orelhas)
  const F = { j: hj, cx: RT ? RT[0] : cx, cy: RT ? RT[1] : y0 + hh * 0.47, w, h, z: zf + hh * 0.025, n: 8, zc: [] }, mg = hh * 0.03;
  for (let i = 0; i <= F.n; i++) { const u = i / F.n, x = F.cx - w / 2 + w * u, e = 2 * u - 1, hv = h / 2 * Math.sqrt(Math.max(0, 1 - e * e)) + h * 0.06;
    let zp = -1e9; for (const v of V) { const vx = M.P[v * 3], vy = M.P[v * 3 + 1]; if (Math.abs(vx - x) < w / F.n && Math.abs(vy - F.cy) < hv) zp = Math.max(zp, M.P[v * 3 + 2]); }
    F.zp = F.zp || []; F.zp.push(zp + mg); }
  // a curva fica sempre (30% da largura para trás nas pontas); se algo do rosto passaria na frente dela (lentes dos óculos), o oval todo vai
  // um pouco para a frente e cresce junto, para continuar cobrindo o rosto visto de frente
  let dz = 0; for (let i = 0; i <= F.n; i++) { const e = 2 * i / F.n - 1; if (F.zp[i] > -1e8) dz = Math.max(dz, F.zp[i] - (F.z - 0.3 * w * e * e)); }
  dz = Math.min(dz, hh * 0.3); const g = 1 + dz / Math.max(1e-6, hh) * 0.6; F.w *= g; F.h *= g; F.z += dz;
  for (let i = 0; i <= F.n; i++) { const e = 2 * i / F.n - 1; F.zc.push(F.z - 0.3 * F.w * e * e); }
  F.tz = zf; F.tw = Math.min((x1 - x0) * 0.8, hh * 0.85); F.th = F.tw * CARA_H / CARA_W; F.tcy = y0 + hh * 0.46; F.tcx = cx; F.tb = (x1 - x0) * 0.6;
  if (RT) { F.tw = RT[2] * 1.12; F.th = RT[3] * 1.12; F.tcy = RT[1]; F.tcx = RT[0]; }
  F.fe = [F.tcx, F.tcy, 2 / F.tw, 2 / F.th];   // elipse do rosto (onde o vídeo aparece inteiro; some na borda)
  if (RT && RT.length >= 6) { F.tw = RT[2]; F.th = RT[3]; F.tcy = RT[1]; F.tcx = RT[0]; F.fe = [RT[0], RT[1], 2 / (RT[2] * 1.14), 2 / (RT[3] * 1.14)]; }   // do queixo à testa do personagem = do queixo à testa no recorte   // pintado: caixa 12% maior que o rosto; a borda some de 84% a 100% do raio   // modo textura: caixa do rosto inteiro
  return (M.face = F);
}
function faceMark3d(p, M, o, ax, ay, az, f, gpu) {
  const key = caraKey(p); if (!key) return null; const F = cara3dRosto(M); if (!F) return null;
  const fa = CARA.faces.get(key);
  if (gpu && CARA_UNIT >= 0 && CARA.modo !== 'oval') { if (!fa || !fa.ok || fa.slot < 0) return null;   // pintado na malha: o shader projeta de frente (repouso) na caixa do rosto
    const A = caraAj(M.key), tw = F.tw * A.s * A.w, th = F.th * A.s, tcy = F.tcy - A.dy * F.th, k = A.s;   // ajuste fino por personagem (− / + na prévia)
    const fe = [F.fe[0], F.fe[1] - A.dy * F.th, F.fe[2] / (k * A.w), F.fe[3] / k];
    return { fc: [F.tcx - tw / 2, tcy + th / 2, tw, th], fz: [F.tz, F.tb, fa.slot], fe }; }
  const D = M.D[F.j] || [1, 0, 0, 0, 1, 0, 0, 0, 1], J = M.J[F.j] || M.bp[F.j], b = M.bp[F.j];
  const P = (x, y, zz) => { const dx = x - b[0], dy = y - b[1], dz = zz - b[2];
    const X = J[0] + D[0] * dx + D[1] * dy + D[2] * dz, Y = J[1] + D[3] * dx + D[4] * dy + D[5] * dz, Z = J[2] + D[6] * dx + D[7] * dy + D[8] * dz;
    return [o[0] + (ax[0] * Z + ay[0] * Y - az[0] * X) * f, o[1] + (ax[1] * Z + ay[1] * Y - az[1] * X) * f, o[2] + (ax[2] * Z + ay[2] * Y - az[2] * X) * f]; };
  const n = F.n, top = [], bot = [];   // curvado: as laterais vão para trás (abraça o rosto), como uma máscara (F.zc)
  for (let i = 0; i <= n; i++) { const u = i / n, x = F.cx - F.w / 2 + F.w * u, z = F.zc[i]; top.push(P(x, F.cy + F.h / 2, z)); bot.push(P(x, F.cy - F.h / 2, z)); }
  CARA.q.set(key, { n, top, bot }); return null;
}
// ---- desenho: oval com o vídeo na frente da cabeça (depois da cena, antes do pós-processamento) ----
const CARA_GL = (() => {
  const vs = 'attribute vec3 aP;attribute vec3 aT;uniform mat4 uVP;varying vec3 vT;void main(){vT=aT;gl_Position=uVP*vec4(aP,1.0);}';
  const fs = 'precision mediump float;uniform sampler2D uA;uniform float uK;varying vec3 vT;void main(){vec2 q=(vT.xy-0.5)*2.0;float rc=step(15.5,vT.z),sl=vT.z-16.0*rc;float r=dot(q,q);if(rc<0.5&&r>1.0)discard;'
    + 'vec3 c=texture2D(uA,vec2((sl+vT.x)/' + CARA_SLOTS + '.0,vT.y)).rgb;gl_FragColor=vec4(c*uK*(rc>0.5?1.0:mix(1.0,0.75,smoothstep(0.82,1.0,r))),1.0);}';
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  const vb = gl.createBuffer(), aP = gl.getAttribLocation(p, 'aP'), aT = gl.getAttribLocation(p, 'aT'), uVP = gl.getUniformLocation(p, 'uVP'), uA = gl.getUniformLocation(p, 'uA'), uK = gl.getUniformLocation(p, 'uK');
  let tex = null; const UNIT = CARA_UNIT >= 0 ? CARA_UNIT : 7;
  const atlas = () => { gl.activeTexture(gl.TEXTURE0 + UNIT); const prev = CARA_UNIT >= 0 ? null : gl.getParameter(gl.TEXTURE_BINDING_2D);
    if (!tex) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, CARA_W * CARA_SLOTS, CARA_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (const f of CARA.faces.values()) if (f.dirty && f.slot >= 0) { f.dirty = false; try { gl.texSubImage2D(gl.TEXTURE_2D, 0, f.slot * CARA_W, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.src); } catch (e) {} }
    return prev; };
  return { draw(VP, k) {
    if (CARA.faces.size && CARA_UNIT >= 0) { atlas(); gl.activeTexture(gl.TEXTURE0); }   // a unidade 9 fica com o atlas para o shader principal (rosto pintado nos 3D)
    if (!CARA.q.size) return;
    const D = []; for (const [key, c] of CARA.q) { const f = CARA.faces.get(key); if (!f || f.slot < 0 || !f.ok) continue; const s = f.slot;
      if (c.rect) { const [a0, b0, a1, b1] = c.uv, S = s + 16, A = c.top[0], Bq = c.top[1], C = c.bot[1], Dq = c.bot[0];
        D.push(...A, a0, b0, S, ...Bq, a1, b0, S, ...C, a1, b1, S, ...A, a0, b0, S, ...C, a1, b1, S, ...Dq, a0, b1, S); continue; }
      for (let i = 0; i < c.n; i++) { const u0 = i / c.n, u1 = (i + 1) / c.n, A = c.top[i], Bq = c.top[i + 1], C = c.bot[i + 1], Dq = c.bot[i];
        D.push(...A, u0, 0, s, ...Bq, u1, 0, s, ...C, u1, 1, s, ...A, u0, 0, s, ...C, u1, 1, s, ...Dq, u0, 1, s); } }
    CARA.q.clear(); if (!D.length) return;
    const prev = atlas();
    gl.useProgram(p); gl.uniformMatrix4fv(uVP, false, VP); gl.uniform1i(uA, UNIT); gl.uniform1f(uK, k);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 3, gl.FLOAT, false, 24, 12);
    gl.colorMask(true, true, true, false); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.drawArrays(gl.TRIANGLES, 0, D.length / 6);
    gl.depthFunc(gl.LESS); gl.disableVertexAttribArray(aT); if (CARA_UNIT < 0) gl.bindTexture(gl.TEXTURE_2D, prev); gl.activeTexture(gl.TEXTURE0);
  } };
})();
// ---- WebRTC (um para um) ----
const caraIce = pc => new Promise(res => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); });
const caraNome = uid => { const o = (caraOutros().find(([k]) => k === uid) || [])[1]; return (o && o.n) || 'outro jogador'; };
function caraFecha(key, falhou) { const C = CARA.pcs.get(key); if (!C) return; CARA.diag.push('fecha ' + key.slice(0, 7) + (falhou ? ' (falhou: ' + (C.pc.connectionState || '') + '/' + (C.pc.iceConnectionState || '') + ')' : ''));
  if (falhou && C.role === 'v' && !C.avisou && !(CARA.falhaAviso || {})[C.uid]) { (CARA.falhaAviso = CARA.falhaAviso || {})[C.uid] = 1; caraAviso('📷 Não consegui conectar ao vídeo de ' + caraNome(C.uid) + (C.ans ? ': a rede bloqueou a conexão direta (comum em 4G e redes de empresa).' : ': não veio resposta. Ele está com a versão nova do jogo?')); } CARA.pcs.delete(key); try { C.pc.close(); } catch (e) {} if (C.role === 'v') { caraSolta(C.uid); if (falhou) CARA.falha.set(C.uid, performance.now()); } }
CARA.falha = new Map();
async function caraVer(uid) {   // eu quero ver a cara de uid
  const key = 'v:' + uid, ph = { pc: { close() {}, connectionState: 'ice', iceConnectionState: '' }, uid, role: 'v', t0: performance.now(), wait: true }; CARA.pcs.set(key, ph);
  const cfg = await caraIceCfg(); if (CARA.pcs.get(key) !== ph) return;
  const s = Math.random().toString(36).slice(2, 10), pc = new RTCPeerConnection(cfg), C = { pc, s, uid, role: 'v', t0: performance.now() };
  CARA.pcs.set(key, C);
  pc.addTransceiver('video', { direction: 'recvonly' });
  try { C.dc = pc.createDataChannel('bracos', { ordered: false, maxRetransmits: 0 }); C.dc.onmessage = e => caraBracoRx(uid, e.data); } catch (e) {}
  pc.ontrack = e => { if (CARA.pcs.get(key) !== C) return;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', '');
    v.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0'; document.body.appendChild(v);
    v.srcObject = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]); v.play().catch(() => {});
    const cv = document.createElement('canvas'); cv.width = CARA_W; cv.height = CARA_H;
    caraSolta(uid); CARA.faces.set(uid, { src: cv, cx: cv.getContext('2d'), vid: v, slot: caraSlot(uid) }); CARA.diag.push('vídeo de ' + uid.slice(0, 5));
    if (!(CARA.vistoAviso || {})[uid]) { (CARA.vistoAviso = CARA.vistoAviso || {})[uid] = 1; caraAviso('📷 Vendo o rosto de ' + caraNome(uid) + ' ao vivo.'); } };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') caraFecha(key, true); };
  try { await pc.setLocalDescription(await pc.createOffer()); await caraIce(pc); if (CARA.pcs.get(key) !== C || !CARA.net) return; CARA.net.send(uid, 'v', { s, o: pc.localDescription.sdp }); }
  catch (e) { console.warn('cara: oferta', e); caraFecha(key, true); }
}
async function caraPedido(from, d) {   // alguém quer ver a minha cara
  CARA.diag.push('pedido de ' + String(from).slice(0, 5) + (CARA.on ? '' : ' (câmera desligada)'));
  if (!CARA.on || !CARA.out || !d || typeof d.o !== 'string' || typeof d.s !== 'string') return;
  const key = 'b:' + from, old = CARA.pcs.get(key); if (old && old.s === d.s) return; if (old) caraFecha(key);
  const ph = { pc: { close() {} }, s: d.s, uid: from, role: 'b' }; CARA.pcs.set(key, ph);
  const cfg = await caraIceCfg(); if (CARA.pcs.get(key) !== ph) return;
  const pc = new RTCPeerConnection(cfg), C = { pc, s: d.s, uid: from, role: 'b' }; CARA.pcs.set(key, C);
  for (const t of CARA.out.getVideoTracks()) pc.addTrack(t, CARA.out);
  pc.ondatachannel = e => { C.dc = e.channel; };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') caraFecha(key); };
  try { await pc.setRemoteDescription({ type: 'offer', sdp: d.o }); await pc.setLocalDescription(await pc.createAnswer()); await caraIce(pc);
    if (CARA.pcs.get(key) !== C || !CARA.net) return; CARA.net.send(from, 'b', { s: d.s, a: pc.localDescription.sdp });
    for (const sd of pc.getSenders()) { try { const P = sd.getParameters(); P.encodings = P.encodings && P.encodings.length ? P.encodings : [{}]; P.encodings[0].maxBitrate = 160000; P.encodings[0].maxFramerate = 15; await sd.setParameters(P); } catch (e) {} } }
  catch (e) { console.warn('cara: resposta', e); caraFecha(key); }
}
async function caraResposta(from, d) {
  const C = CARA.pcs.get('v:' + from); if (!C || !d || d.s !== C.s || C.ans || typeof d.a !== 'string') return; C.ans = true;
  try { await C.pc.setRemoteDescription({ type: 'answer', sdp: d.a }); } catch (e) { console.warn('cara: resposta recebida', e); caraFecha('v:' + from, true); }
}
function caraSinal(from, v) { if (!v) return; if (v.v) caraPedido(from, v.v); if (v.b) caraResposta(from, v.b); }
// Firebase: cara/<uid> e sinal/<uid> (na sala: rooms/<código>/...). Só conta Google lê e escreve (regras).
function caraNetFirebase(db, base, uid) {
  const live = db.ref(base + 'cara'), me = db.ref(base + 'cara/' + uid), box = db.ref(base + 'sinal/' + uid);
  const onLive = s => { const v = s.val() || {}; CARA.live = new Set(Object.keys(v).filter(k => k !== uid)); };
  const onSig = s => caraSinal(s.key, s.val());
  box.remove().catch(() => {}); box.onDisconnect().remove();
  const erro = (o, e) => { CARA.diag.push(o + ': ' + (e && (e.code || e.message) || e)); caraAviso('📷 O servidor recusou o vídeo ao vivo (' + o + ': ' + (e && (e.code || e.message) || e) + '). Confira se as regras novas foram publicadas no Firebase.'); };
  live.on('value', onLive, e => erro('ler câmeras', e)); box.on('child_added', onSig, e => erro('ler pedidos', e)); box.on('child_changed', onSig, () => {});
  return {
    pres(on) { if (on) { me.set({ t: firebase.database.ServerValue.TIMESTAMP }).catch(e => caraAviso('📷 O servidor recusou a câmera ao vivo (' + (e.code || e.message || e) + '). Confira se as regras novas foram publicadas no Firebase.')); me.onDisconnect().remove(); } else { me.remove().catch(() => {}); me.onDisconnect().cancel(); } },
    send(to, kind, d) { CARA.diag.push('envia ' + kind + ' → ' + to.slice(0, 5)); db.ref(base + 'sinal/' + to + '/' + uid + '/' + kind).set(d).catch(e => erro(kind === 'v' ? 'pedir o vídeo' : 'responder', e)); },
    close() { live.off('value', onLive); box.off('child_added', onSig); box.off('child_changed', onSig); me.remove().catch(() => {}); box.remove().catch(() => {}); } };
}
function caraRede(net) {   // troca a rede (null = saiu do online)
  if (CARA.net) { try { CARA.net.close(); } catch (e) {} }
  for (const k of [...CARA.pcs.keys()]) caraFecha(k);
  CARA.live = new Set(); CARA.net = net || null; if (CARA.net && CARA.on) CARA.net.pres(true); caraBtn();
}
// teste sem Firebase: duas abas da mesma origem conversam por BroadcastChannel (window.__caraTestNet(meuId))
window.__caraTestNet = id => { const ch = new BroadcastChannel('mdc_cara'), live = new Set();
  ch.onmessage = e => { const m = e.data; if (m.t === 'pres') { if (m.on) live.add(m.id); else live.delete(m.id); CARA.live = new Set(live); if (m.ask) ch.postMessage({ t: 'pres', id, on: CARA.on }); }
    else if (m.t === 'sig' && m.to === id) caraSinal(m.from, { [m.kind]: m.d }); };
  caraRede({ pres(on) { ch.postMessage({ t: 'pres', id, on }); }, send(to, kind, d) { ch.postMessage({ t: 'sig', to, from: id, kind, d }); }, close() { ch.close(); } });
  ch.postMessage({ t: 'pres', id, on: CARA.on, ask: true }); };
CARA.diag = []; { const push = CARA.diag.push.bind(CARA.diag); CARA.diag.push = (...a) => { const r_ = push(...a.map(x => new Date().toTimeString().slice(0, 8) + ' ' + x)); if (CARA.diag.length > 40) CARA.diag.splice(0, CARA.diag.length - 40); return r_; }; }
window.__caraDiag = () => ({ turn: CARA.turn || '?', rede: !!CARA.net, camera: CARA.on, conta: CONTA_OK, ligadas: [...CARA.live], conexoes: [...CARA.pcs.entries()].map(([k, C]) => k + ' ' + C.pc.connectionState + '/' + C.pc.iceConnectionState + (C.ans ? ' resp' : '')), rostos: [...CARA.faces.keys()], log: CARA.diag.slice(-15) });
if (/[?&]caradebug/.test(location.search)) { const d = document.createElement('pre'); d.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:30;max-width:70vw;max-height:45vh;overflow:auto;background:rgba(0,0,0,.75);color:#9f9;font:11px monospace;padding:6px;margin:0;pointer-events:none';
  document.body.appendChild(d); setInterval(() => { try { const g = window.__caraDiag(); d.textContent = JSON.stringify(Object.assign({}, g, { log: undefined }), null, 1) + '\n' + g.log.join('\n'); } catch (e) {} }, 1000); }
window.__cara = CARA; window.__caraLiga = caraLiga; window.__caraDesliga = caraDesliga;
// ---- a cada quadro ----
function caraOutros() { const N = CARA.N, L = []; if (window.__caraFake) L.push(...window.__caraFake); if (N && N.others) for (const [k, o] of N.others) L.push([k, o]); return L; }
function caraFrame() {
  const now = performance.now();
  if (CARA.on) { caraRecorta(); const f = CARA.faces.get('me'); if (f) { f.dirty = true; f.ok = !!CARA.box; } caraCorpo(now); }
  if (CARA.on) caraBracoTx(now);
  for (const [k, f] of CARA.faces) if (f.vid && f.vid.readyState >= 2 && f.vid.videoWidth && (!f.t || now - f.t > 60)) { f.t = now; f.cx.drawImage(f.vid, 0, 0, CARA_W, CARA_H); f.dirty = true; f.ok = true; }
  if (CARA.on && !CONTA_OK) caraDesliga();
  if (now - CARA.tick < 1000) return; CARA.tick = now;
  const N = CARA.N;
  if (N && !window.__caraFake) { const quer = N.online && N.db && N.uid;   // todos assistem (até sem conta); só conta Google liga a câmera (caraLiga)
    if (quer && (!CARA.net || CARA.netUid !== N.base + '|' + N.uid)) { CARA.netUid = N.base + '|' + N.uid; caraRede(caraNetFirebase(N.db, N.base, N.uid)); }
    else if (!quer && CARA.net && CARA.netUid) { CARA.netUid = null; caraRede(null); } }
  if (!CARA.net) return;
  const perto = new Map(); for (const [k, o] of caraOutros()) if (o && typeof o.x === 'number') perto.set(k, Math.hypot(o.x - player.x, o.z - player.z));
  for (const uid of CARA.live) { const d = perto.get(uid), key = 'v:' + uid, C = CARA.pcs.get(key);
    if (d !== undefined && d < CARA_PERTO && !C && !(now - (CARA.falha.get(uid) || -1e9) < 12000)) caraVer(uid);
    else if (C && !C.ans && now - C.t0 > 15000) caraFecha(key, true); }   // ninguém respondeu: tenta de novo depois
  for (const [key, C] of [...CARA.pcs]) if (C.role === 'v' && (!CARA.live.has(C.uid) || !(perto.get(C.uid) < CARA_LONGE))) caraFecha(key);
  for (const [key, C] of [...CARA.pcs]) if (C.role === 'b' && !perto.has(C.uid) && !(window.__caraFake)) caraFecha(key);
}
// ---- captura de movimento dos braços (opcional, botão 🙆 na prévia; mdc_cara_bracos) ----
// MediaPipe PoseLandmarker (lite): ombros, cotovelos e pulsos em metros. Tudo vai para o quadro do tronco da pessoa (x = esquerda dela,
// y = para cima, z = para a frente), então não importa como ela está virada para a câmera. Para cada braço: sw (levanta para a frente)
// e θ (abre para o lado) dão a direção do braço igual ao rig (R = Rx(sw)·Rz(θ)), tw gira o braço em volta dele para o cotovelo
// dobrar para o lado certo e el é o quanto o cotovelo dobra. Braço que a câmera não vê volta para a animação normal.
CARA.bracos = (() => { try { return localStorage.getItem('mdc_cara_bracos') === '1'; } catch (e) { return false; } })();
CARA.pose = null; CARA.poseLoad = false; CARA.poseErr = false; CARA.poseT = 0; CARA.poseSeen = 0; CARA.sendT = 0;
async function caraPoseCarrega() {
  if (CARA.pose || CARA.poseLoad) return; CARA.poseLoad = true;
  try { const { mp, fs } = await caraLib();
    const opt = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
    try { CARA.pose = await mp.PoseLandmarker.createFromOptions(fs, opt('GPU')); } catch (e) { CARA.pose = await mp.PoseLandmarker.createFromOptions(fs, opt('CPU')); }
  } catch (e) { console.warn('corpo', e); CARA.poseErr = true; caraAviso('🙆 Não consegui carregar a captura dos braços.'); }
}
const caraWrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function caraPoseBracos(W, V) {   // W: pontos em metros (MediaPipe: x direita da imagem, y para baixo, z para longe); V: visibilidade
  const P = i => [W[i].x, -W[i].y, -W[i].z], vis = i => (V ? V[i] : W[i]).visibility ?? 1;
  if (vis(11) < 0.5 || vis(12) < 0.5) return null;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = nrm(sub(P(11), P(12))), up = sub(mid(P(11), P(12)), vis(23) > 0.3 && vis(24) > 0.3 ? mid(P(23), P(24)) : [mid(P(11), P(12))[0], mid(P(11), P(12))[1] - 0.5, mid(P(11), P(12))[2]]);
  const Y = nrm(sub(up, X.map(x => x * dot(up, X)))), Z = cr(X, Y), loc = v => [dot(v, X), dot(v, Y), dot(v, Z)];
  return [[12, 14, 16], [11, 13, 15]].map(([s, e, w]) => {   // [direito (sd −1), esquerdo (sd +1)]
    if (vis(e) < 0.5 || vis(w) < 0.4) return null;
    const u = nrm(loc(sub(P(e), P(s)))), f = nrm(loc(sub(P(w), P(e))));
    const th = Math.asin(Math.max(-1, Math.min(1, u[0]))), sw = Math.atan2(u[2], -u[1]);
    const M = vMM(vRx(sw), vRz(th)), g = [M[0] * f[0] + M[3] * f[1] + M[6] * f[2], M[1] * f[0] + M[4] * f[1] + M[7] * f[2], M[2] * f[0] + M[5] * f[1] + M[8] * f[2]];
    const el = Math.acos(Math.max(-1, Math.min(1, -g[1]))), tw = el > 0.2 ? Math.atan2(g[0], g[2]) : 0;
    return [sw, th, tw, el]; });
}
function caraBracoSet(p, A) {   // suaviza (ângulos pelo caminho mais curto) e guarda em p.braco
  const now = performance.now(), B = p.braco && now - p.braco.t < 700 ? p.braco : { a: [null, null] };
  const a = [0, 1].map(i => { const n = A && A[i], o = B.a[i]; if (!n) return null; if (!o) return n.slice(); const k = 0.5; return o.map((x, j) => x + caraWrap(n[j] - x) * k); });
  p.braco = { t: now, a };
}
function caraBraco(p, sd) {
  const B = p.braco; if (!B || p.car || p.sit || performance.now() - B.t > 700) return null;
  const a = B.a[sd < 0 ? 0 : 1]; if (!a) return null;
  return [vMM(vMM(vRx(a[0]), vRz(a[1])), vRy(a[2])), a[3]];
}
function caraCorpo(now) {
  if (!CARA.bracos) { if (player.braco) player.braco = null; if (player.mao) player.mao = null; return; }
  if (!CARA.pose) { caraPoseCarrega(); return; }
  const v = CARA.vid; if (!v || v.readyState < 2 || now - CARA.poseT < 66) return; CARA.poseT = now;
  let A = null, r_ = null; try { const r = r_ = CARA.pose.detectForVideo(v, now); if (r && r.worldLandmarks && r.worldLandmarks[0]) A = caraPoseBracos(r.worldLandmarks[0], r.landmarks && r.landmarks[0]); } catch (e) {}
  if (A) { CARA.poseSeen = now; caraBracoSet(player, A);
    const Wm = caraPoseMaos(r_.worldLandmarks[0], r_.landmarks && r_.landmarks[0], A);
    const D = CARA.dedos ? caraDedos(v, now, r_.landmarks && r_.landmarks[0]) : null;
    caraMaoSet(player, [0, 1].map(i => Wm[i] || D && D[i] ? { w: Wm[i], c: D && D[i] } : null)); }
}
// ---- mãos: pulso (pontos da mão do corpo: pulso, base do indicador, do mindinho e polegar) e dedos (HandLandmarker, botão 🖐) ----
// pulso: direção da mão e da palma levadas para o quadro do antebraço do boneco (R = Rx(sw)·Rz(θ)·Ry(tw)·Rx(el)); parado = mão para baixo
// (−y) com a palma para dentro (−sd em x). No 3D vira a rotação do osso Hand (D = antebraço · W · ajuste de repouso); no de cubinhos não há mão.
// dedos: dobra de cada dedo (média dos ângulos das juntas, rad) → o `curl` do l3dDraw. Qual mão é qual: a mais perto do pulso do corpo.
CARA.dedos = (() => { try { return localStorage.getItem('mdc_cara_dedos') === '1'; } catch (e) { return false; } })();
CARA.hand = null; CARA.handLoad = false; CARA.handErr = false; CARA.handT = 0; CARA.handSeen = 0; CARA.handLast = null;
async function caraMaoCarrega() {
  if (CARA.hand || CARA.handLoad) return; CARA.handLoad = true;
  try { const { mp, fs } = await caraLib();
    const opt = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: d }, runningMode: 'VIDEO', numHands: 2 });
    try { CARA.hand = await mp.HandLandmarker.createFromOptions(fs, opt('GPU')); } catch (e) { CARA.hand = await mp.HandLandmarker.createFromOptions(fs, opt('CPU')); }
  } catch (e) { console.warn('mãos', e); CARA.handErr = true; caraAviso('🖐 Não consegui carregar a captura dos dedos.'); }
}
const cv3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  n: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, ang: (a, b) => { const l = Math.hypot(...a) * Math.hypot(...b) || 1; return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l))); } };
function caraPoseMaos(W, V, A) {
  const P = i => [W[i].x, -W[i].y, -W[i].z], vis = i => (V ? V[i] : W[i]).visibility ?? 1, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const X = cv3.n(cv3.sub(P(11), P(12))), up = cv3.sub(mid(P(11), P(12)), vis(23) > 0.3 && vis(24) > 0.3 ? mid(P(23), P(24)) : [mid(P(11), P(12))[0], mid(P(11), P(12))[1] - 0.5, mid(P(11), P(12))[2]]);
  const Y = cv3.n(cv3.sub(up, X.map(x => x * cv3.dot(up, X)))), Z = cv3.cr(X, Y), loc = v => [cv3.dot(v, X), cv3.dot(v, Y), cv3.dot(v, Z)];
  return [[16, 18, 20, -1, 0], [15, 17, 19, 1, 1]].map(([w, pk, ix, sd, i]) => {   // [direita, esquerda]
    const a = A[i]; if (!a || vis(w) < 0.5 || vis(pk) < 0.3 || vis(ix) < 0.3) return null;
    const pw = P(w), pi = cv3.sub(P(ix), pw), pp = cv3.sub(P(pk), pw), h = cv3.n(loc(cv3.sub(mid(P(ix), P(pk)), pw)));
    const nb = cv3.n(loc(sd < 0 ? cv3.cr(pi, pp) : cv3.cr(pp, pi)));
    const Rf = vMM(vMM(vMM(vRx(a[0]), vRz(a[1])), vRy(a[2])), vRx(a[3])), T = v => [Rf[0] * v[0] + Rf[3] * v[1] + Rf[6] * v[2], Rf[1] * v[0] + Rf[4] * v[1] + Rf[7] * v[2], Rf[2] * v[0] + Rf[5] * v[1] + Rf[8] * v[2]];
    return [...T(h), ...T(nb)]; });
}
function caraDedos(v, now, PL) {   // [direita, esquerda]: 5 dobras (polegar..mindinho) ou null
  if (!CARA.hand) { caraMaoCarrega(); return CARA.handLast; }
  if (now - CARA.handT < 80) return CARA.handLast; CARA.handT = now;
  let out = [null, null];
  try { const r = CARA.hand.detectForVideo(v, now + 0.5);
    (r && r.worldLandmarks || []).forEach((L, k) => { const im = r.landmarks && r.landmarks[k]; let side;
      if (PL && im) { const d = j => Math.hypot(PL[j].x - im[0].x, PL[j].y - im[0].y); side = d(16) < d(15) ? 0 : 1; }
      else { const lb = r.handedness && r.handedness[k] && r.handedness[k][0] && r.handedness[k][0].categoryName; side = lb === 'Left' ? 0 : 1; }   // sem corpo: o MediaPipe acha que a imagem está espelhada
      const p = j => [L[j].x, L[j].y, L[j].z], c = [];
      for (const [a, b2, c2, d2] of [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) {
        const v0 = cv3.sub(p(a), p(0)), v1 = cv3.sub(p(b2), p(a)), v2 = cv3.sub(p(c2), p(b2)), v3 = cv3.sub(p(d2), p(c2));
        c.push(a === 1 ? (cv3.ang(v1, v2) + cv3.ang(v2, v3)) / 2 : (cv3.ang(v0, v1) + cv3.ang(v1, v2) + cv3.ang(v2, v3)) / 3); }
      out[side] = c; });
    if (out[0] || out[1]) CARA.handSeen = now;
  } catch (e) {}
  return (CARA.handLast = out);
}
function caraMaoSet(p, M_) {   // suaviza e guarda em p.mao ({ w: [mão xyz, palma xyz] no antebraço, c: [5 dobras] })
  const now = performance.now(), O = p.mao && now - p.mao.t < 700 ? p.mao.a : [null, null], lerp = (o, n) => !n ? null : !o ? n.slice() : o.map((x, j) => x + (n[j] - x) * 0.5);
  p.mao = { t: now, a: [0, 1].map(i => { const n = M_[i], o = O[i]; return n ? { w: lerp(o && o.w, n.w), c: lerp(o && o.c, n.c) } : null; }) };
}
function caraMao(p, right) {   // para o l3dDraw: { W: rotação do pulso no antebraço, c: dobras } ou null
  const B = p.mao; if (!B || p.car || p.sit || performance.now() - B.t > 700) return null;
  const m = B.a[right ? 0 : 1]; if (!m) return null; let W = null;
  if (m.w) { const sd = right ? -1 : 1, h = cv3.n(m.w.slice(0, 3)); let n = m.w.slice(3, 6); n = cv3.n(cv3.sub(n, h.map(x => x * cv3.dot(n, h)))); const b = cv3.cr(h, n);
    const hr = [0, -1, 0], nr = [-sd, 0, 0], br = cv3.cr(hr, nr), Bm = [h, n, b], Br = [hr, nr, br];
    W = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(q => { const i = (q / 3) | 0, j = q % 3; return Bm[0][i] * Br[0][j] + Bm[1][i] * Br[1][j] + Bm[2][i] * Br[2][j]; }); }
  return { W, c: m.c }; }
function caraBracoTx(now) {   // manda os meus braços para quem está vendo (pelo canal de dados do WebRTC, ~15 por segundo)
  if (now - CARA.sendT < 66) return; CARA.sendT = now;
  const r2 = a => a && a.map(x => Math.round(x * 100) / 100), B = player.braco && now - player.braco.t < 700 ? player.braco.a : null, Mo = player.mao && now - player.mao.t < 700 ? player.mao.a : null;
  const msg = JSON.stringify(B ? { b: B.map(r2), m: Mo ? Mo.map(m => m && { w: r2(m.w), c: r2(m.c) }) : 0 } : 0);
  for (const C of CARA.pcs.values()) if (C.role === 'b' && C.dc && C.dc.readyState === 'open') { try { C.dc.send(msg); } catch (e) {} }
}
function caraBracoRx(uid, d) {
  let A; try { A = JSON.parse(d); } catch (e) { return; }
  const o = (caraOutros().find(([k]) => k === uid) || [])[1]; if (!o) return;
  const Mo = A && !Array.isArray(A) && typeof A === 'object' ? A.m : null; if (A && !Array.isArray(A) && typeof A === 'object') A = A.b;
  if (!Array.isArray(A)) { o.braco = null; o.mao = null; return; }
  const num = (a, n) => Array.isArray(a) && a.length === n && a.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 7), ok = a => num(a, 4);
  caraBracoSet(o, [ok(A[0]) ? A[0] : null, ok(A[1]) ? A[1] : null]);
  if (Array.isArray(Mo)) caraMaoSet(o, [0, 1].map(i => { const m = Mo[i]; if (!m || typeof m !== 'object') return null; const w = num(m.w, 6) ? m.w : null, c = num(m.c, 5) ? m.c : null; return w || c ? { w, c } : null; }));
  else o.mao = null;
}
window.__caraMaoTest = M_ => { for (let i = 0; i < 4; i++) caraMaoSet(player, M_); return player.mao; };
window.__caraPoseTest = W => { const A = caraPoseBracos(W); caraBracoSet(player, A); caraBracoSet(player, A); caraBracoSet(player, A); caraBracoSet(player, A); return A; };
// ---- botão ----
const caraB = document.createElement('button'); caraB.id = 'btnCara'; caraB.className = 'tbtn'; caraB.setAttribute('aria-label', 'Minha cara na câmera');
caraB.style.cssText = 'display:none';   // lugar e tamanho no CSS do template (#btnCara), muda com a tela
document.body.appendChild(caraB);
function caraBtn() { caraB.style.display = CONTA_OK ? '' : 'none'; caraB.innerHTML = CARA.on ? '📷<span style="font-size:11px;color:#ff5a4e;margin-left:4px;vertical-align:middle">●<span class="lb"> ' + (CARA.net ? 'AO VIVO' : 'LIGADA') + '</span></span>' : '📷';
  caraB.title = CARA.on ? 'Desligar a câmera (sua cara no personagem)' : 'Ligar a câmera: seu rosto no personagem, ao vivo para quem está logado'; caraB.style.borderColor = CARA.on ? '#ff5a4e' : ''; }
// enquanto liga: prévia do que a câmera está pegando + zoom (− / +, guardado no aparelho) e se o rosto está sendo achado
CARA.zoom = Math.max(0.6, Math.min(2.5, +(localStorage.getItem('mdc_cara_zoom') || 1) || 1));
const caraP = document.createElement('div'); caraP.id = 'caraPrev';
caraP.style.cssText = 'display:none';   // estilo no CSS do template (#caraPrev)
caraP.innerHTML = '<div class="cv" style="width:64px;height:80px;border-radius:50%;overflow:hidden;margin:0 auto 3px"></div><div class="st" style="font-size:10px;opacity:.85;margin-bottom:3px"></div>'
  + '<button class="tbtn zm" data-d="-1" style="padding:2px 8px;font-size:14px">−</button> <button class="tbtn zm" data-d="1" style="padding:2px 8px;font-size:14px">+</button>'
  + '<button class="tbtn md" style="display:block;width:100%;margin-top:4px;padding:3px 2px;font-size:11px"></button>'
  + '<div class="aj" style="margin-top:4px;font-size:10px;line-height:1.2"><div>ROSTO NO PERSONAGEM</div>'
  + '<div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:2px;align-items:center;margin-top:2px">'
  + '<span>tam.</span><button class="tbtn aj1" data-c="s" data-d="-0.04" style="padding:1px 4px">−</button><button class="tbtn aj1" data-c="s" data-d="0.04" style="padding:1px 4px">+</button>'
  + '<span>larg.</span><button class="tbtn aj1" data-c="w" data-d="-0.04" style="padding:1px 4px">−</button><button class="tbtn aj1" data-c="w" data-d="0.04" style="padding:1px 4px">+</button>'
  + '<span>alt.</span><button class="tbtn aj1" data-c="dy" data-d="-0.02" style="padding:1px 4px">▲</button><button class="tbtn aj1" data-c="dy" data-d="0.02" style="padding:1px 4px">▼</button></div>'
  + '<div class="ajv" style="margin-top:2px;opacity:.8"></div><button class="tbtn aj0" style="width:100%;margin-top:2px;padding:1px 2px;font-size:10px">PADRÃO</button></div>'
  + '<button class="tbtn br" style="display:block;width:100%;margin-top:4px;padding:3px 2px;font-size:11px"></button><button class="tbtn dd" style="display:block;width:100%;margin-top:4px;padding:3px 2px;font-size:11px"></button><div class="bs" style="font-size:10px;opacity:.85;margin-top:2px"></div>';
document.body.appendChild(caraP);
// tocar na prévia minimiza/abre a telinha (só a bolinha do rosto fica); guardado em mdc_cara_min
CARA.min = (() => { try { return localStorage.getItem('mdc_cara_min') === '1'; } catch (e) { return false; } })();
function caraMin() { caraP.querySelectorAll('.st,.zm,.md,.br,.bs,.aj,.dd').forEach(x => { x.style.display = CARA.min ? 'none' : (x.classList.contains('zm') ? '' : 'block'); });
  const c = caraP.querySelector('.cv'); c.style.width = CARA.min ? '40px' : '64px'; c.style.height = CARA.min ? '50px' : '80px'; c.style.marginBottom = CARA.min ? '0' : '3px';
  caraP.style.padding = CARA.min ? '3px' : '4px'; caraP.title = CARA.min ? 'Toque para abrir as opções da câmera' : 'Toque no rosto para minimizar'; }
caraP.querySelector('.cv').style.cursor = 'pointer';
caraP.querySelector('.cv').addEventListener('click', e => { e.stopPropagation(); CARA.min = !CARA.min; try { localStorage.setItem('mdc_cara_min', CARA.min ? '1' : '0'); } catch (e_) {} caraMin(); });
caraMin();
caraP.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); caraP.addEventListener('mousedown', e => e.stopPropagation());
caraP.querySelectorAll('.zm').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); CARA.zoom = Math.max(0.6, Math.min(2.5, Math.round((CARA.zoom * (+b.dataset.d > 0 ? 1.15 : 1 / 1.15)) * 100) / 100));
  try { localStorage.setItem('mdc_cara_zoom', String(CARA.zoom)); } catch (e_) {} if (CARA.box && !CARA.det) CARA.box = null; }));
CARA.modo = (() => { try { return localStorage.getItem('mdc_cara_modo') === 'oval' ? 'oval' : 'pele'; } catch (e) { return 'pele'; } })();   // pele = pintado no rosto do personagem; oval = máscara oval na frente
const caraAjK = () => { const k = MY_CHAR; return CARA_ROSTO[k] && CARA.modo !== 'oval' ? k : null; };
caraP.querySelectorAll('.aj1').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const k = caraAjK(); if (k) caraAjMuda(k, b.dataset.c, +b.dataset.d); }));
caraP.querySelector('.aj0').addEventListener('click', e => { e.stopPropagation(); const k = caraAjK(); if (!k) return; delete CARA.aj[k]; try { localStorage.setItem('mdc_cara_aj', JSON.stringify(CARA.aj)); } catch (e_) {} });
caraP.querySelector('.md').addEventListener('click', e => { e.stopPropagation(); CARA.modo = CARA.modo === 'oval' ? 'pele' : 'oval'; try { localStorage.setItem('mdc_cara_modo', CARA.modo); } catch (e_) {} });
caraP.querySelector('.dd').addEventListener('click', e => { e.stopPropagation(); CARA.dedos = !CARA.dedos; try { localStorage.setItem('mdc_cara_dedos', CARA.dedos ? '1' : '0'); } catch (e_) {}
  if (CARA.dedos) caraAviso('🖐 Dedos ligados: mostre as mãos de perto para a câmera, com boa luz (só nos personagens 3D).'); else CARA.handLast = null; });
caraP.querySelector('.br').addEventListener('click', e => { e.stopPropagation(); CARA.bracos = !CARA.bracos; try { localStorage.setItem('mdc_cara_bracos', CARA.bracos ? '1' : '0'); } catch (e_) {}
  if (CARA.bracos) caraAviso('🙆 Braços ligados: fique da cintura para cima na frente da câmera (celular apoiado ou webcam, a 1–2 m).'); });
setInterval(() => { const on = CARA.on && CARA.cv; caraP.style.display = on ? '' : 'none'; if (!on) return;
  const h = caraP.querySelector('.cv'); if (CARA.cv.parentNode !== h) { CARA.cv.style.cssText = 'width:100%;height:100%;display:block'; h.appendChild(CARA.cv); }
  { const aj = caraP.querySelector('.aj'), k = caraAjK(); aj.style.display = !CARA.min && k ? 'block' : 'none';
    if (k) { const A = caraAj(k); caraP.querySelector('.ajv').textContent = 'zoom ' + CARA.zoom.toFixed(2) + ' · t ' + A.s.toFixed(2) + ' · l ' + A.w.toFixed(2) + ' · a ' + A.dy.toFixed(2); } }
  caraP.querySelector('.md').textContent = CARA.modo === 'oval' ? '🎭 OVAL' : '🎭 NO ROSTO';
  caraP.querySelector('.br').textContent = CARA.bracos ? '🙆 BRAÇOS: SIM' : '🙆 BRAÇOS: NÃO'; caraP.querySelector('.br').style.borderColor = CARA.bracos ? '#5ad16b' : '';
  { const dd = caraP.querySelector('.dd'); dd.style.display = CARA.min || !CARA.bracos ? 'none' : 'block'; dd.textContent = '🖐 DEDOS: ' + (CARA.dedos ? (CARA.hand ? (performance.now() - CARA.handSeen < 1000 ? 'SIM ✓' : 'SIM (mostre as mãos)') : CARA.handErr ? 'SEM CAPTURA' : 'SIM (carregando)') : 'NÃO'); dd.style.borderColor = CARA.dedos ? '#5ad16b' : ''; }
  caraP.querySelector('.bs').textContent = !CARA.bracos ? '' : CARA.pose ? (performance.now() - CARA.poseSeen < 1000 ? 'corpo ✓' : 'mostre os ombros') : CARA.poseErr ? 'sem captura' : 'carregando…';
  caraP.querySelector('.st').textContent = CARA.det ? (performance.now() - CARA.seen < 1500 ? 'rosto ✓' : 'procurando…') : CARA.detErr ? 'sem detector' : 'carregando…'; }, 300);
caraB.addEventListener('click', e => { e.stopPropagation(); if (CARA.on) caraDesliga(); else caraLiga(); });
caraB.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
setInterval(() => { const s = CONTA_OK ? '' : 'none'; if (caraB.style.display !== s) caraBtn(); }, 1000);
