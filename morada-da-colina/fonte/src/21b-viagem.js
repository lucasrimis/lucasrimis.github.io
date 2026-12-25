// ================= viagem pelo mapa: a câmera sobe até ver o bairro de cima, atravessa e desce no lugar escolhido (pedido do Lucas, como a troca de personagem do GTA V) =================
// travelTo (12) escolhe o ponto livre e chama viagemVai. viagemCam (chamada no 25) parte da câmera normal do jogo e termina nela: guarda alvo, distância,
// inclinação e lado, sobe em 3 impulsos (sem nunca parar), desliza e desce em 3 impulsos. O personagem muda de lugar no meio do caminho, com a câmera lá no alto.
const VIAGEM = { on: false, corte: false, t: 0, foi: false, A: null };
const viaS = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };   // começa e termina bem macio
const viaK = u => { u = Math.max(0, Math.min(1, u)); const v = u * 3, i = Math.min(2, Math.floor(v)); return viaS(u) * 0.55 + (i + viaS(v - i)) / 3 * 0.45; };   // três impulsos somados a uma subida contínua
function viagemVai(x, z, n, olha) {   // olha: [x, z] para onde a câmera chega virada (opcional)
  if (VIAGEM.on || player.onBus || player.busAnim || BUS.trip) return; foneFecha();
  if (window.__hunt && window.__hunt.active()) { if (olha) cam.yaw = viaYaw(x, z, olha); viagemPoe(x, z); viagemNome(n); return; }   // no esconde-esconde: direto, sem mostrar o mapa de cima
  if (!!inSerrinha(player.x, player.z) !== !!inSerrinha(x, z)) {   // Serrinha <-> bairro (10 km de vazio entre os dois): a tela escurece e abre lá
    if (VIAGEM.corte) return; VIAGEM.corte = true; busFade(true, n); setTimeout(() => { if (olha) cam.yaw = viaYaw(x, z, olha); viagemPoe(x, z); VIAGEM.corte = false; viagemNome(n); setTimeout(() => busFade(false), 250); }, 1000); return; }
  const D = Math.hypot(x - player.x, z - player.z), y0 = groundAt(player.x, player.z), y1 = groundAt(x, z); let morro = 0;
  for (let i = 1; i < 12; i++) { const k = i / 12; morro = Math.max(morro, groundAt(player.x + (x - player.x) * k, player.z + (z - player.z) * k) - (y0 + (y1 - y0) * k)); }
  Object.assign(VIAGEM, { on: true, t: -0.45, foi: false, A: null, B: null, gi: 0, x, z, n, y1: floorAt(x, z) + 1.3 * PSC, H: Math.max(130, Math.min(380, 110 + D * 0.3)) + morro, S: 2.3, V: 0.5 + Math.min(1.5, D / 550), D: 2.5, cam: [cam.yaw, cam.pitch, cam.dist], y0: cam.yaw, giro: olha ? viaVolta(viaYaw(x, z, olha) - cam.yaw) : 0, som: 0 });
  for (const k in keys) keys[k] = false; document.body.classList.add('viagem'); }
const viaVolta = d => Math.atan2(Math.sin(d), Math.cos(d)), viaYaw = (x, z, o) => Math.atan2(x - o[0], z - o[1]);   // giro mais curto; lado da câmera para ver o ponto o
function viagemPoe(x, z) { player.car = false; player.cv = 0; player.sit = null; player.x = x; player.z = z; player.speed = 0; player.jy = player.jv = 0; player.climbY = 0; player.a = Math.atan2(-Math.cos(cam.yaw), -Math.sin(cam.yaw)); camY = floorAt(x, z); document.getElementById('btnCar').classList.remove('on'); }
function viagemNome(n) { const d = document.getElementById('dica'); d.innerHTML = '📍 ' + esc(n); d.classList.add('on'); setTimeout(() => d.classList.remove('on'), 2500); }
function viagemFim() { if (!VIAGEM.on) return; cam.yaw = VIAGEM.y0 + VIAGEM.giro; if (!VIAGEM.foi || VIAGEM.giro) viagemPoe(VIAGEM.x, VIAGEM.z); VIAGEM.on = false; document.body.classList.remove('viagem'); viagemNome(VIAGEM.n); }
function viagemVento(dur, sobe) {   // sopro de vento subindo e descendo
  const ac = AMB.ac; if (!ac || ac.state !== 'running' || !AMB.on || !AMB.bus) return; const t = ac.currentTime + 0.02, n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8;
  f.frequency.setValueAtTime(sobe ? 250 : 900, t); f.frequency.exponentialRampToValueAtTime(sobe ? 900 : 220, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(AMB.bus); s.start(t); }
function viaOrb(eye, tgt) { const x = eye[0] - tgt[0], y = eye[1] - tgt[1], z = eye[2] - tgt[2], L = Math.hypot(x, y, z) || 1; return { c: tgt.slice(), L, yaw: Math.atan2(x, z), p: Math.asin(y / L) }; }
function viagemCam(eye, tgt, dt) {   // devolve { eye, tgt, dist, k } (k: 0 embaixo, 1 no alto) ou null
  const V = VIAGEM; if (!V.on) return null; V.t += dt; [cam.yaw, cam.pitch, cam.dist] = V.cam; if (V.t < 0) return null;   // primeiro ele guarda o celular
  if (!V.foi) viagemGrama(V);
  if (!V.A) V.A = viaOrb(eye, tgt); if (!V.som) { V.som = 1; viagemVento(V.S, true); }
  const t = V.t, tot = V.S + V.V + V.D, sobe = viaK(t / V.S), desce = viaK((t - V.S - V.V) / V.D), k = sobe * (1 - desce), g0 = V.S * 0.7, g1 = V.S + V.V + V.D * 0.3, g = viaS((t - g0) / (g1 - g0)); V.cam[0] = V.y0 + V.giro * g;
  if (t >= tot) { viagemFim(); return null; }
  if (desce > 0 && V.som === 1) { V.som = 2; viagemVento(V.D, false); }
  if (g >= 0.5 && !V.foi) { V.foi = true; viagemPoe(V.x, V.z); return viagemMonta(V, V.A, k, g, V.A.yaw + V.giro * g); }
  const B = V.foi ? viaOrb(eye, tgt) : V.A; if (V.foi) V.B = B; return viagemMonta(V, B, k, g, V.foi ? B.yaw : V.A.yaw + V.giro * g); }   // (a câmera do jogo usa o lado do quadro anterior: diferença invisível)
function viagemGrama(V) {   // adianta a grama do destino, até 2 ms por quadro: calculada toda de uma vez, travava a imagem na troca de lugar
  if (!GRASS_LV) return; const R = grassR() + 4, i0 = Math.floor((V.x - R) / GRASS_CELL), j0 = Math.floor((V.z - R) / GRASS_CELL), n = Math.ceil(2 * R / GRASS_CELL) + 1, t0 = performance.now();
  for (V.gi = V.gi || 0; V.gi < n * n && performance.now() - t0 < 2; V.gi++) grassCell(i0 + V.gi % n, j0 + Math.floor(V.gi / n)); }
function viagemMonta(V, O, k, g, yaw) {
  const m = (a, b, q) => a + (b - a) * q, fim = V.B ? V.B.c : [V.x, V.y1, V.z], c = [m(V.A.c[0], fim[0], g), m(V.A.c[1], fim[1], g), m(V.A.c[2], fim[2], g)];
  const L = Math.exp(m(Math.log(O.L), Math.log(V.H), k)), p = m(O.p, 1.53, 1 - Math.pow(1 - k, 1.7)), cp = Math.cos(p);
  return { eye: [c[0] + Math.sin(yaw) * cp * L, c[1] + Math.sin(p) * L, c[2] + Math.cos(yaw) * cp * L], tgt: c, dist: L, k }; }
{ const b = document.getElementById('viaPula'); b.addEventListener('click', e => { e.stopPropagation(); viagemFim(); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
window.__viagem = { V: VIAGEM, vai: viagemVai };
