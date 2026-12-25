// ---------------- sons do bairro (WebAudio): carros de verdade passando, pássaros, passos, bicicleta, cachorro, cigarra, grilo, sino, chuva ----------------
// Os sons com textura (passos, chuva, catraca) são gerados uma vez em buffers; os carros seguem os carros do jogo, com distância, lado e efeito Doppler.
const AMB = { ac: null, on: true,   // sons do bairro sempre ligados (o volume fica nos ajustes do celular)
  m: null, bus: null, rev: null, nx: {}, hour: -1, tick: 0, cars: [], step: -1, land: 0, cv: 0 };
function bqf(type, f, Q, sr) {   // biquad (RBJ) para gerar os buffers
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q), a0 = 1 + al;
  let b0, b1, b2; if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
  const A1 = -2 * c / a0, A2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = b0 * x + b1 * x1 + b2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function mkBuf(sec, ch, fill) {
  const ac = AMB.ac, sr = ac.sampleRate, n = Math.floor(sec * sr), b = ac.createBuffer(ch, n, sr);
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); fill(d, sr, c); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > 0) for (let i = 0; i < n; i++) d[i] /= pk; }
  return b;
}
const rnd = () => Math.random() * 2 - 1;
function grains(d, sr, t0, t1, n, f0, f1, len, amp) {   // n grãozinhos (pedrinhas, pingos, folhas) entre t0 e t1
  for (let k = 0; k < n; k++) {
    const st = Math.floor((t0 + Math.random() * (t1 - t0)) * sr), L = Math.floor(len * (0.5 + Math.random()) * sr), f = bqf('bp', f0 + Math.random() * (f1 - f0), 1.5, sr), a = amp * (0.3 + Math.random());
    for (let i = 0; i < L && st + i < d.length; i++) d[st + i] += f(rnd()) * a * Math.exp(-5 * i / L);
  }
}
function thud(d, sr, t0, f, dec, amp) { const lp = bqf('lp', f, 0.9, sr), st = Math.floor(t0 * sr); for (let i = 0; st + i < d.length && i < dec * 6 * sr; i++) d[st + i] += lp(rnd()) * amp * Math.exp(-i / (dec * sr)) * Math.min(1, i / (0.002 * sr)); }
function mkSteps(kind) {   // reserva sintética (macia) até as gravações carregarem; 'agua' é sempre sintética
  return [0, 1, 2, 3].map(() => mkBuf(0.3, 1, (d, sr) => {
    const toe = 0.04 + Math.random() * 0.02, lp = bqf('lp', kind === 'agua' ? 1800 : 900, 0.7, sr);
    if (kind === 'agua') { thud(d, sr, 0, 220, 0.02, 0.6); for (let i = 0; i < 0.16 * sr; i++) d[i] += lp(rnd()) * 0.35 * Math.exp(-i / (0.05 * sr)) * Math.min(1, i / (0.01 * sr)); }
    else if (kind === 'grama') { thud(d, sr, 0, 140, 0.03, 0.6); for (let i = 0; i < 0.2 * sr; i++) d[i] += lp(rnd()) * 0.25 * Math.exp(-i / (0.06 * sr)) * Math.min(1, i / (0.02 * sr)); }
    else { thud(d, sr, 0, kind === 'madeira' ? 180 : 200, 0.018, 0.9); thud(d, sr, toe, 240, 0.014, 0.5); }
  }));
}
const BTV_SEGS = [[0.0, 0.8], [1.1, 0.87], [2.27, 0.78], [3.35, 3.54], [7.19, 3.4], [10.89, 3.15]];
const DOG_SEGS = { med: [[0.0, 0.3], [0.5, 0.32], [1.02, 0.32], [1.54, 0.47]], big: [[2.21, 0.36], [2.77, 0.68], [3.65, 0.36], [4.21, 0.36], [4.77, 0.38], [5.35, 0.36], [5.91, 0.68], [6.79, 0.88], [7.87, 0.64], [8.71, 0.68]], serie: [[9.59, 1.62]], far: [[11.41, 0.55]], rosna: [[12.16, 1.22]], fareja: [[13.58, 4.8]] };
function dogPlay(g, t, out, rate, vol, dur) {   // toca um pedaço da gravação dos cachorros (rate: mais agudo para cachorro pequeno)
  const S = DOG_SEGS[g], [o, d] = S[Math.floor(Math.random() * S.length)], ac = AMB.ac, src = ac.createBufferSource(), gn = ac.createGain(), L = Math.min(d, dur || d);
  src.buffer = AMB.dogBuf; src.playbackRate.value = rate; gn.gain.setValueAtTime(vol, t); gn.gain.setValueAtTime(vol, t + L / rate - 0.05); gn.gain.linearRampToValueAtTime(0, t + L / rate);
  src.connect(gn); gn.connect(out); src.start(t, o, L + 0.02); return L / rate;
}
const PARDAL_SEGS = [[0.0, 4.0], [4.3, 1.4], [6.0, 1.6], [7.9, 2.1], [10.3, 2.5], [13.1, 2.0], [15.4, 1.5], [17.2, 3.1], [20.6, 1.5], [22.4, 2.5]];
function recLoad(url, done) {   // baixa e decodifica uma gravação; se vier algo que não é áudio (resposta velha guardada no cache), tenta de novo direto da internet
  const get = opt => fetch(url, opt).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no)));
  return get().catch(() => get({ cache: 'reload' })).catch(() => get({ cache: 'no-store' })).then(done).catch(e => { AMB.recErr = url.replace('sons/', '').replace('.mp3', '') + ': ' + ((e && (e.message || e.name)) || 'não carregou'); });
}
function recPlay(buf, t, out, off, dur, vol) {   // toca um trecho de uma gravação (com entrada/saída suaves) e devolve a duração
  const ac = AMB.ac, src = ac.createBufferSource(), g = ac.createGain(), d = Math.min(dur, buf.duration - off);
  src.buffer = buf; src.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  src.connect(g); g.connect(out); src.start(t, off, d + 0.02); return d;
}
function loadSprite(url, n, done) {   // um arquivo com vários sons separados por silêncio → lista de buffers
  fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no))).then(buf => {
    const d = buf.getChannelData(0), sr = buf.sampleRate, seg = []; let st = -1, quiet = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]);
      if (st < 0) { if (a > 0.01) { st = Math.max(0, i - 30); quiet = 0; } }
      else if (a < 0.003) { if (++quiet > 0.09 * sr) { seg.push([st, i - quiet]); st = -1; } } else quiet = 0; }
    if (st >= 0) seg.push([st, d.length]);
    if (seg.length !== n) return;
    done(seg.map(([a, b]) => { const o = AMB.ac.createBuffer(1, b - a, sr); o.getChannelData(0).set(d.subarray(a, b)); return o; }));
  }).catch(() => {});
}
function loadSteps() {   // passos gravados de verdade (domínio público, CC0)
  loadSprite('sons/passos-v1.mp3', 19, B => { const con = B.slice(0, 5); Object.assign(AMB.steps, { asfalto: con, calcada: con, grama: B.slice(5, 10), madeira: B.slice(10, 15), terra: B.slice(15, 19) }); AMB.realSteps = true; });
  loadSprite('sons/passos-chuva-v1.mp3', 9, B => { AMB.wetSteps = { wet: B.slice(0, 3), splash: B.slice(3, 5), mud: B.slice(5, 9) }; });   // chão molhado, poça e lama
}
function stepLayers(k) {   // que sons tocar numa pisada: [lista de buffers, volume]
  const W = AMB.wetSteps, wet = WX.wet > 0.35;
  if (W && k === 'agua') return [[W.splash, 0.2], [W.wet, 0.16]];
  if (W && wet && (k === 'asfalto' || k === 'calcada')) return [[W.wet, 0.24]];
  if (W && wet && (k === 'grama' || k === 'terra')) return [[AMB.steps[k], 0.16], [W.mud, 0.1 * WX.wet]];
  if (k === 'agua') k = 'asfalto';
  return [[AMB.steps[k], k === 'grama' ? 0.22 : k === 'madeira' ? 0.16 : 0.2]];
}
function loadBike() {   // gravação do pneu da bicicleta (enviada pelo Lucas); tocada em grãos sorteados para nunca soar repetida
  fetch('sons/bike-v1.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AMB.ac.decodeAudioData(b, ok, no))).then(buf => { AMB.bikeBuf = buf; }).catch(() => {});
}
function bikeGrains(now, v, k) {
  const ac = AMB.ac, B = AMB.bikeBuf; if (!B || !player.car || v < 0.35) { AMB.bgT = 0; return; }
  const sp = Math.min(1, v / 9), wet = WX.wet > 0.3, rate = 0.78 + 0.5 * sp;
  const surf = { asfalto: [5200, 0.8], calcada: [7500, 1], madeira: [4500, 0.9], terra: [2600, 1.2], grama: [2000, 1.1], agua: [12000, 1.3] }[k] || [5200, 0.8];
  AMB.bikeF.frequency.setTargetAtTime(wet ? Math.max(surf[0], 9000) : surf[0], now, 0.15);
  const vol = (0.2 + 0.9 * sp) * surf[1] * (wet ? 1.3 : 1);
  if (AMB.bgT < now) AMB.bgT = now + 0.01;
  while (AMB.bgT < now + 0.12) {   // agenda um pouquinho à frente: grãos de 0,22–0,34 s que se sobrepõem
    const t = AMB.bgT, len = 0.22 + Math.random() * 0.12, r = rate * (0.94 + Math.random() * 0.12), s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = B; s.playbackRate.value = r;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (0.75 + Math.random() * 0.5), t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g); g.connect(AMB.bikeF); s.start(t, Math.random() * Math.max(0.01, B.duration - len * r - 0.02)); s.stop(t + len + 0.02);
    AMB.bgT += len * (0.38 + Math.random() * 0.12);
  }
}
function bikeBell() {   // campainha da bicicleta: trim-trim
  if (!AMB.ac || !AMB.on) return; const t = AMB.ac.currentTime + 0.01, f = 2650;
  for (let k = 0; k < 2; k++) { const tt = t + k * 0.16; for (const [m, a, dd] of [[1, 0.5, 0.9], [1.52, 0.25, 0.5], [2.02, 0.2, 0.4], [2.76, 0.12, 0.25]]) tone(tt, dd, [f * m * 1.002, f * m], a * 0.35, AMB.bus, { at: 0.002 }); }
  const N = window.__net; if (N && N.online && N.bell) N.bell();
  player.bellT = performance.now(); bxNoise(player.x, player.z, 13);
}
function ambInit() {
  if (AMB.ac) { if (AMB.ac.state === "suspended" && !document.hidden && AMB.ac.resume) AMB.ac.resume().catch(() => {}); return; }
  try { AMB.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const ac = AMB.ac, sr = ac.sampleRate;
  AMB.m = ac.createGain(); AMB.m.gain.value = AMB.on ? volGain() : 0;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -8; comp.knee.value = 4; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2; AMB.m.connect(comp); comp.connect(ac.destination);
  AMB.bus = ac.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(AMB.m);
  // reverberação de rua (casas, muros, morro): som de longe fica com cauda
  AMB.rev = ac.createConvolver(); AMB.rev.buffer = mkBuf(1.8, 2, (d, sr_) => { const lp = bqf('lp', 3500, 0.7, sr_); for (let i = 0; i < d.length; i++) d[i] = lp(rnd()) * Math.exp(-i / (0.38 * sr_)) * (i < 0.012 * sr_ ? 0 : 1); for (const e of [0.021, 0.034, 0.047, 0.071]) d[Math.floor(e * sr_ * (0.8 + Math.random() * 0.4))] += 2.5; });
  const rg = ac.createGain(); rg.gain.value = 0.55; AMB.rev.connect(rg); rg.connect(AMB.bus);
  // buffers de textura
  AMB.noise = mkBuf(3, 1, d => { for (let i = 0; i < d.length; i++) d[i] = rnd(); });
  AMB.brown = mkBuf(4, 1, d => { let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.02 * rnd()) / 1.02; d[i] = b; } });
  AMB.steps = { asfalto: mkSteps('asfalto'), calcada: mkSteps('calcada'), grama: mkSteps('grama'), terra: mkSteps('terra'), madeira: mkSteps('madeira'), agua: mkSteps('agua') }; loadSteps(); loadBike();
  AMB.tick = 0; AMB.tickBuf = mkBuf(0.02, 1, (d, sr_) => { const bp = bqf('bp', 3000, 2, sr_); for (let i = 0; i < d.length; i++) d[i] = (Math.sin(2 * Math.PI * 3300 * i / sr_) * 0.35 + Math.sin(2 * Math.PI * 1850 * i / sr_) * 0.3 * Math.exp(-i / (0.004 * sr_)) + bp(rnd()) * 0.5) * Math.exp(-i / (0.0022 * sr_)); });   // catraca do cubo: lingueta batendo + ressonância do cubo
  const loop = (buf, filt, f, q) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = filt; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AMB.bus); s.start(0, Math.random() * 2); return { g, fl }; };
  AMB.hwy = loop(AMB.brown, 'lowpass', 220);     // a Dutra lá embaixo: um ronco grave e contínuo
  AMB.wind = loop(AMB.noise, 'bandpass', 1400, 0.4);   // vento nas folhas
  // chuva: duas gravações reais em loop (domínio público, CC0), tocadas com emenda suave; debaixo de telhado fica abafada
  AMB.rainG = ac.createGain(); AMB.rainG.gain.value = 0; AMB.rainF = ac.createBiquadFilter(); AMB.rainF.type = 'lowpass'; AMB.rainF.frequency.value = 9000; AMB.rainF.Q.value = 0.5;
  AMB.rainG.connect(AMB.rainF); AMB.rainF.connect(AMB.bus); AMB.rainP = [];
  loadSprite('sons/chuva-v1.mp3', 2, B => { AMB.rainBufs = B; });
  recLoad('sons/coruja-buraqueira-v1.mp3', buf => { AMB.owlBuf = buf; });   // coruja-buraqueira real: chiado + "quic-quic" de alarme
  recLoad('sons/pardal-v1.mp3', buf => { AMB.parBuf = buf; });   // pardal real: 10 trechos de piados
  recLoad('sons/bem-te-vi-v1.mp3', buf => { AMB.btvBuf = buf; });   // bem-te-vi real: 3 "bem-te-vi" + 3 sequências
  recLoad('sons/maritaca-v2.mp3', buf => { AMB.marBuf = buf; });   // maritacas: gravação real (se o arquivo existir)
  recLoad('sons/cachorros-v1.mp3', buf => { AMB.dogBuf = buf; });   // latidos reais (pequeno/médio, grande, de longe), rosnado e farejada
  recLoad('sons/canario-da-terra-v1.mp3', buf => {   // canto real do canário-da-terra: 5 frases
    const d = buf.getChannelData(0), sr = buf.sampleRate;
    AMB.canBufs = [[0.0, 4.7], [5.1, 4.45], [9.95, 2.5], [12.85, 3.2], [16.45, 1.7]].map(([o, l]) => { const a = Math.floor(o * sr), n = Math.min(d.length - a, Math.floor((l + 0.08) * sr)), x = AMB.ac.createBuffer(1, n, sr); x.getChannelData(0).set(d.subarray(a, a + n)); return x; });
  });
  // bicicleta do jogador
  AMB.tire = loop(AMB.brown, 'bandpass', 500, 0.6); AMB.tireHi = loop(AMB.noise, 'bandpass', 1800, 0.7); AMB.chain = loop(AMB.noise, 'bandpass', 2300, 1.4); AMB.bwind = loop(AMB.brown, 'lowpass', 350);
  AMB.bikeF = ac.createBiquadFilter(); AMB.bikeF.type = 'lowpass'; AMB.bikeF.frequency.value = 6000; AMB.bikeF.Q.value = 0.5; AMB.bikeF.connect(AMB.bus);
  // vozes para os carros mais próximos
  const re = new Float32Array(17), im = new Float32Array(17); [1, 0.85, 0.5, 0.7, 0.3, 0.42, 0.18, 0.26, 0.1, 0.14, 0.06, 0.09, 0.04, 0.05, 0.02, 0.03].forEach((a, i) => im[i + 1] = a);
  const wave = ac.createPeriodicWave(re, im);
  for (let k = 0; k < 4; k++) {
    const out = ac.createGain(); out.gain.value = 0; const air = ac.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 8000;
    const pan = ambPanner(ac), snd = ac.createGain(); snd.gain.value = 0.2;
    out.connect(air); if (pan) { air.connect(pan); pan.connect(AMB.bus); } else air.connect(AMB.bus); air.connect(snd); snd.connect(AMB.rev);
    const osc = ac.createOscillator(); osc.setPeriodicWave(wave); const eLP = ac.createBiquadFilter(); eLP.type = 'lowpass'; eLP.Q.value = 3; const eG = ac.createGain(); eG.gain.value = 0.5; osc.connect(eLP); eLP.connect(eG); eG.connect(out);
    const ns = ac.createBufferSource(); ns.buffer = AMB.noise; ns.loop = true; const nBP = ac.createBiquadFilter(); nBP.type = 'bandpass'; nBP.Q.value = 1.2; const am = ac.createGain(); am.gain.value = 0;
    const mod = ac.createOscillator(); const mg = ac.createGain(); mg.gain.value = 0.35; mod.connect(mg); mg.connect(am.gain); ns.connect(nBP); nBP.connect(am); am.connect(out);
    const ts = ac.createBufferSource(); ts.buffer = AMB.noise; ts.loop = true; const tBP = ac.createBiquadFilter(); tBP.type = 'bandpass'; tBP.frequency.value = 800; tBP.Q.value = 0.6; const tG = ac.createGain(); tG.gain.value = 0; ts.connect(tBP); tBP.connect(tG); tG.connect(out);
    osc.start(); mod.start(); ns.start(0, Math.random() * 2); ts.start(0, Math.random() * 2);
    AMB.cars.push({ out, air, pan, osc, eLP, eG, nBP, am, mod, tBP, tG, car: null, d: 0, v: 0 });
  }
  { // ônibus: motor diesel grave (6 cilindros), batida de válvula e pneu largo
    const re2 = new Float32Array(25), im2 = new Float32Array(25); [1, 0.9, 0.75, 0.6, 0.7, 0.45, 0.35, 0.5, 0.25, 0.2, 0.3, 0.15, 0.12, 0.18, 0.08, 0.06, 0.1, 0.05, 0.04, 0.06, 0.03, 0.02, 0.03, 0.02].forEach((a, i) => im2[i + 1] = a);
    const out = ac.createGain(); out.gain.value = 0; const air = ac.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 6000;
    const pan = ambPanner(ac), snd = ac.createGain(); snd.gain.value = 0.25;
    out.connect(air); if (pan) { air.connect(pan); pan.connect(AMB.bus); } else air.connect(AMB.bus); air.connect(snd); snd.connect(AMB.rev);
    const osc = ac.createOscillator(); osc.setPeriodicWave(ac.createPeriodicWave(re2, im2)); const eLP = ac.createBiquadFilter(); eLP.type = 'lowpass'; eLP.Q.value = 2; const eG = ac.createGain(); eG.gain.value = 0.6; osc.connect(eLP); eLP.connect(eG); eG.connect(out);
    const ns = ac.createBufferSource(); ns.buffer = AMB.noise; ns.loop = true; const nBP = ac.createBiquadFilter(); nBP.type = 'bandpass'; nBP.Q.value = 1.6; const am = ac.createGain(); am.gain.value = 0;
    const mod = ac.createOscillator(); const mg = ac.createGain(); mg.gain.value = 0.5; mod.connect(mg); mg.connect(am.gain); ns.connect(nBP); nBP.connect(am); am.connect(out);
    const ts = ac.createBufferSource(); ts.buffer = AMB.brown || AMB.noise; ts.loop = true; const tBP = ac.createBiquadFilter(); tBP.type = 'bandpass'; tBP.frequency.value = 450; tBP.Q.value = 0.7; const tG = ac.createGain(); tG.gain.value = 0; ts.connect(tBP); tBP.connect(tG); tG.connect(out);
    osc.start(); mod.start(); ns.start(0, Math.random() * 2); ts.start(0, Math.random() * 2);
    AMB.busV = { out, air, pan, osc, eLP, eG, nBP, am, mod, tBP, tG, rpm: 650, d: 0, v: 0 };
  }
  const now = ac.currentTime; AMB.nx = { dog: now + 8 + Math.random() * 15, cig: now + 3, cri: [now + 1, now + 1.7, now + 2.6, now + 3.1], bird: now + 1, owl: now + 30, frog: now + 5, flock: now + 40 + Math.random() * 60 };
}
window.__wx = WX; window.__amb = AMB;
addEventListener('pointerdown', ambInit, { passive: true }); addEventListener('keydown', ambInit);
document.addEventListener('visibilitychange', () => { if (!AMB.ac) return; if (document.hidden) AMB.ac.suspend(); else AMB.ac.resume(); });
function ambSet(on) { AMB.on = !!on; lsSet('mdc_amb', on ? 1 : 0); if (AMB.m) AMB.m.gain.setTargetAtTime(on ? volGain() : 0, AMB.ac.currentTime, 0.1); }
function volSet(v) { VOL = Math.max(0, Math.min(1, v)); lsSet('mdc_vol', VOL); if (AMB.m) AMB.m.gain.setTargetAtTime(AMB.on ? volGain() : 0, AMB.ac.currentTime, 0.05); }
// saída de um som num lugar do mundo (distância → volume, abafado, mais eco; lado → esquerda/direita)
// ---- som 3D: cada som sai de um ponto do mundo (HRTF: dá para saber se vem da esquerda, da direita, da frente ou de trás) ----
const LIS = { x: 0, y: 0, z: 0 };
function ambPanner(ac) {
  const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0;   // a distância já é tratada no volume e no filtro
  p.coneInnerAngle = 360; p.coneOuterAngle = 360; return p;
}
// ---- motor de portão automático: estalo do relé ao ligar, zumbido do motor com a engrenagem chiando e a corrente/cremalheira
//      batendo enquanto o portão anda; desacelera e dá a batida do fim de curso quando para
const GMOT = new Map(); window.__gmot = GMOT;
let GMOT_NOISE = null;
function gateMotor(key, x, z, y, open, kind) {
  let S = GMOT.get(key); if (!S) { GMOT.set(key, S = { last: open, nd: null, still: 0 }); return; }
  const moving = Math.abs(open - S.last) > 2e-5; S.last = open;
  const ac = AMB.ac; if (!ac || !AMB.bus) return;
  const now = ac.currentTime, dist = Math.hypot(x - LIS.x, z - LIS.z), vol = 0.55 * 14 / (14 + dist);
  if (moving && !S.nd && dist < 60) {
    if (!GMOT_NOISE) { GMOT_NOISE = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = GMOT_NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const sw = kind === 'abrir', f0 = sw ? 58 : 72;   // portão de abrir (pivotante) tem motor mais grave e sem corrente
    const out = ac.createGain(), lp = ac.createBiquadFilter(), p = ambPanner(ac), rs = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 5200 / (1 + dist / 30)); out.gain.value = 0.0001;
    out.connect(lp); lp.connect(p); p.connect(AMB.bus); lp.connect(rs); rs.gain.value = Math.min(0.5, 0.1 + dist / 120); rs.connect(AMB.rev); panSet(p, x, y, z);
    const mk = (type, f, g) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * 0.7, now); o.frequency.exponentialRampToValueAtTime(f, now + 0.45); gg.gain.value = g; o.connect(gg); gg.connect(out); o.start(now); return o; };
    const oscs = [mk('sawtooth', f0, 0.32), mk('square', f0 * 2, 0.08), mk('triangle', sw ? 380 : 610, 0.05)];
    { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6.5; lg.gain.value = sw ? 8 : 14; l.connect(lg); lg.connect(oscs[2].frequency); l.start(now); oscs.push(l); }   // engrenagem chiando
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(), am = ac.createOscillator(), amg = ac.createGain();
    n.buffer = GMOT_NOISE; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = sw ? 900 : 2300; bp.Q.value = 1.4; ng.gain.value = sw ? 0.05 : 0.12;
    am.frequency.value = sw ? 9 : 17; amg.gain.value = ng.gain.value * 0.8; am.connect(amg); amg.connect(ng.gain);   // dentes da cremalheira / corrente
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(now); am.start(now); oscs.push(n, am);
    out.gain.setValueAtTime(0.0001, now + 0.06); out.gain.exponentialRampToValueAtTime(vol, now + 0.35);
    tone(now, 0.018, [2400, 1800], 0.12 * vol / 0.55 + 0.01, p, { type: 'square' });   // estalo do relé
    S.nd = { out, p, lp, rs, oscs }; S.still = 0;
  }
  if (!S.nd) return;
  panSet(S.nd.p, x, y, z, now);
  if (moving) { S.still = 0; S.nd.out.gain.setTargetAtTime(vol, now, 0.1); S.nd.lp.frequency.setTargetAtTime(Math.max(900, 5200 / (1 + dist / 30)), now, 0.1); return; }
  if ((S.still += 1) < 4) return;   // alguns quadros parado: desliga
  const nd = S.nd; S.nd = null;
  nd.out.gain.cancelScheduledValues(now); nd.out.gain.setValueAtTime(Math.max(0.0001, nd.out.gain.value), now); nd.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  for (const o of nd.oscs) { if (o.frequency) o.frequency.setTargetAtTime(o.frequency.value * 0.6, now, 0.12); try { o.stop(now + 0.35); } catch (e) {} }
  if (open < 0.02 || open > 0.98) tone(now + 0.02, 0.14, [95, 60], 0.35 * vol / 0.55 + 0.02, nd.p, { type: 'sine' });   // batida do fim de curso
  setTimeout(() => { try { nd.out.disconnect(); nd.rs.disconnect(); } catch (e) {} }, 800);
}
function panSet(p, x, y, z, now) {
  if (p.positionX) { if (now !== undefined) { p.positionX.setTargetAtTime(x, now, 0.03); p.positionY.setTargetAtTime(y, now, 0.03); p.positionZ.setTargetAtTime(z, now, 0.03); } else { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } }
  else p.setPosition(x, y, z);
}
let CAM_EYE = null;
function ambListener(now) {   // o "ouvido" fica no jogador (altura da cabeça), virado para onde a câmera olha
  const ac = AMB.ac, L = ac.listener, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  if (CAM_EYE) { LIS.x = CAM_EYE[0]; LIS.z = CAM_EYE[2]; LIS.y = CAM_EYE[1]; }   // o ouvido fica na câmera: o som vem de onde a coisa aparece na tela
  else { LIS.x = player.x; LIS.z = player.z; LIS.y = floorAt(player.x, player.z) + 1.6; }
  if (L.positionX) { L.positionX.setTargetAtTime(LIS.x, now, 0.02); L.positionY.setTargetAtTime(LIS.y, now, 0.02); L.positionZ.setTargetAtTime(LIS.z, now, 0.02);
    L.forwardX.setTargetAtTime(fx, now, 0.02); L.forwardY.setTargetAtTime(0, now, 0.02); L.forwardZ.setTargetAtTime(fz, now, 0.02); L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
  else { L.setPosition(LIS.x, LIS.y, LIS.z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
}
// pan: número (-1 esquerda .. 1 direita, para sons sem lugar certo) ou ponto do mundo {x, z, y?} (ambPanOf)
function ambAt(dist, pan, vol) {
  const ac = AMB.ac, g = ac.createGain(), lp = ac.createBiquadFilter(), s = ac.createGain();
  g.gain.value = vol * 14 / (14 + dist); lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 16000 / (1 + dist / 35)); s.gain.value = Math.min(0.9, 0.15 + dist / 120);
  g.connect(lp);
  let px, py, pz;
  if (pan && typeof pan === 'object') { px = pan.x; pz = pan.z; py = pan.y !== undefined ? pan.y : LIS.y; }
  else {   // sem lugar: um ponto na direção indicada (esquerda/direita), às vezes atrás
    const sd = Math.max(-1, Math.min(1, pan || 0)), back = Math.random() < 0.35 ? -1 : 1, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = -fz, rz = fx, d = Math.max(3, dist), fw = Math.sqrt(Math.max(0, 1 - sd * sd)) * back;
    px = LIS.x + (rx * sd + fx * fw) * d; pz = LIS.z + (rz * sd + fz * fw) * d; py = LIS.y + 1; }
  const p = ambPanner(ac); panSet(p, px, py, pz); lp.connect(p); p.connect(AMB.bus);
  lp.connect(s); s.connect(AMB.rev); g._pan = p; g._rev = s; return g;
}
function ambRand(dmin, dmax, vol) { return ambAt(dmin + Math.random() * (dmax - dmin), Math.random() * 1.8 - 0.9, vol); }
function ambPanOf(x, z, y) { return { x, z, y }; }
// tom com contorno de frequência (pássaros, grilos, sino)
function tone(t, dur, fs, vol, out, o) {
  o = o || {}; const ac = AMB.ac, osc = ac.createOscillator(), g = ac.createGain(); osc.type = o.type || 'sine';
  if (fs.length === 1) osc.frequency.setValueAtTime(fs[0], t); else { osc.frequency.setValueAtTime(fs[0], t); for (let i = 1; i < fs.length; i++) osc.frequency.linearRampToValueAtTime(fs[i], t + dur * i / (fs.length - 1)); }
  const at = o.at || 0.008; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); if (o.hold) g.gain.setValueAtTime(vol, t + dur * o.hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  if (o.fm) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.fm[0]; lg.gain.value = o.fm[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + dur + 0.05);
  if (o.h2) { const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.frequency.setValueAtTime(fs[0] * 2, t); for (let i = 1; i < fs.length; i++) o2.frequency.linearRampToValueAtTime(fs[i] * 2, t + dur * i / (fs.length - 1)); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(vol * o.h2, t + at); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + dur + 0.05); }
}
function play(buf, t, vol, out, rate) { const ac = AMB.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate || 1; g.gain.value = vol; s.connect(g); g.connect(out || AMB.bus); s.start(t); }
// ---- pássaros do bairro ----
const BIRDS = {
  bemtevi(t, out, agit) {   // "bem-te-viiii": gravação real (o canto clássico; às vezes uma sequência; agitado ao voar)
    if (AMB.btvBuf) { const S = BTV_SEGS, i = agit ? 3 + Math.floor(Math.random() * 3) : Math.random() < 0.8 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2); return recPlay(AMB.btvBuf, t, out, S[i][0], S[i][1], 0.95); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  sabia(t, out) {   // sabiá-laranjeira: frases de flauta, cada vez um pouco diferente
    const sc = [1750, 1960, 2200, 2470, 2620, 2940, 3300], n = 4 + Math.floor(Math.random() * 5); let tt = t;
    for (let i = 0; i < n; i++) { const f = sc[Math.floor(Math.random() * sc.length)], d = 0.08 + Math.random() * 0.17, gl = (Math.random() - 0.5) * 500;
      tone(tt, d, [f, f + gl * 0.4, f + gl], 0.35 + Math.random() * 0.2, out, { h2: 0.07, vib: [28, 25], at: 0.015, hold: 0.5 }); tt += d + 0.03 + Math.random() * 0.08; }
    return tt - t;
  },
  rolinha(t, out) {   // rolinha: "fogo-pagou" grave e macio
    const f = 480 + Math.random() * 80;
    for (let k = 0; k < 3; k++) { const b = t + k * 1.1; tone(b, 0.22, [f * 0.95, f, f * 0.96], 0.5, out, { at: 0.06, h2: 0.05 }); tone(b + 0.3, 0.16, [f * 0.9, f * 0.92], 0.4, out, { at: 0.04 }); tone(b + 0.52, 0.32, [f * 1.02, f, f * 0.9], 0.45, out, { at: 0.06 }); }
    return 3.3;
  },
  pardal(t, out) {   // pardal: gravação real (um dos 10 trechos de piados, sorteado)
    if (AMB.parBuf) { const [o, d] = PARDAL_SEGS[Math.floor(Math.random() * PARDAL_SEGS.length)]; return recPlay(AMB.parBuf, t, out, o, d, 0.9); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  corruira(t, out) {   // corruíra: trinado rápido e alegre
    let tt = t; const f = 3800 + Math.random() * 1200, n = 10 + Math.floor(Math.random() * 10);
    for (let i = 0; i < n; i++) { const ff = f * (1 - i * 0.012); tone(tt, 0.035, [ff * 1.2, ff * 0.8], 0.28, out, { at: 0.003 }); tt += 0.05; }
    tone(tt + 0.05, 0.18, [f * 0.7, f * 0.95, f * 0.75], 0.3, out, { at: 0.01 });
    return tt - t + 0.25;
  },
  queroquero(t, out) {   // quero-quero no campo
    const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(t + i * 0.2, 0.13, [3000, 2700, 2500], 0.45, out, { h2: 0.5, fm: [180, 220], at: 0.005 });
    return n * 0.2;
  },
  pombo(t, out) {   // pombo: arrulho grave "rru-ru-ruuu"
    const f = 330 + Math.random() * 40;
    tone(t, 0.22, [f * 0.9, f, f * 0.95], 0.5, out, { at: 0.05, fm: [32, 25], h2: 0.25 });
    tone(t + 0.3, 0.14, [f * 1.05, f * 0.98], 0.4, out, { at: 0.03, fm: [32, 20], h2: 0.2 });
    tone(t + 0.5, 0.6, [f * 0.92, f * 1.08, f * 1.0, f * 0.85], 0.55, out, { at: 0.08, fm: [30, 30], h2: 0.25, hold: 0.5 });
    return 1.2;
  },
  canario(t, out) {   // canário-da-terra: gravação real (uma das frases, sorteada)
    if (AMB.canBufs && AMB.canBufs.length) { const buf = AMB.canBufs[Math.floor(Math.random() * AMB.canBufs.length)], src = AMB.ac.createBufferSource(), g = AMB.ac.createGain();
      src.buffer = buf; src.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = 0.9; src.connect(g); g.connect(out); src.start(t); return buf.duration; }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  buraqueira(t, out) {   // coruja-buraqueira: gravação real (o chiado, alguns "quic" ou os dois)
    if (AMB.owlBuf) { const [o, d] = [[0.05, 0.6], [0.67, 0.75], [0.05, 1.45]][Math.floor(Math.random() * 3)]; return recPlay(AMB.owlBuf, t, out, o, d, 0.95); }
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  buraqueiraAlarme(t, out) {   // alarme quando foge: "quic-quic-quic" agitado (gravação real)
    if (AMB.owlBuf) return recPlay(AMB.owlBuf, t, out, 0.67, 2.2 + Math.random() * 1.2, 1);
    return 0;   // sem a gravação carregada, fica em silêncio (sem canto sintetizado)
  },
  morcego(t, out) {   // morcego: chiadinhos agudos bem baixinhos
    const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(t + i * 0.07, 0.025, [11500, 9000], 0.12, out, { at: 0.002 }); return n * 0.07;
  },
  sarue(t, out) {   // saruê assustado: chiado (bufo) e o farfalhar correndo
    const ac = AMB.ac; for (const [d, f, v, q] of [[0, 2600, 0.5, 1.5], [0.35, 2200, 0.35, 1.2]]) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3); s.connect(bp); bp.connect(g); g.connect(out); s.start(t + d, Math.random()); s.stop(t + d + 0.35); }
    for (let i = 0; i < 10; i++) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), tt = t + 0.6 + i * 0.09 + Math.random() * 0.04; s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1500 + Math.random() * 1500; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.18, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07); s.connect(bp); bp.connect(g); g.connect(out); s.start(tt, Math.random()); s.stop(tt + 0.08); }
    return 1.5;
  },
  asas(t, out, big, n) {   // bater de asas ao levantar voo (pombo: palmas fortes das asas; passarinho: frrr curtinho)
    const ac = AMB.ac, k = Math.min(4, n || 1);
    for (let b = 0; b < k; b++) { const t0 = t + b * 0.12 + Math.random() * 0.05, beats = big > 0.8 ? 9 : 6, per = big > 0.8 ? 0.085 : 0.05;
      for (let i = 0; i < beats; i++) { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), tt = t0 + i * per; s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = big > 0.8 ? 900 : 2200; bp.Q.value = 0.9;
        const v = (big > 0.8 ? 0.45 : 0.22) * (1 - i / beats * 0.6) * (i < 2 && big > 0.8 ? 1.5 : 1); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + per * 0.8);
        s.connect(bp); bp.connect(g); g.connect(out); s.start(tt, Math.random() * 2); s.stop(tt + per); } }
    return 1;
  },
  maritaca(t, out) { tone(t, 0.18 + Math.random() * 0.1, [2600, 2900, 2300], 0.4, out, { type: 'sawtooth', fm: [520 + Math.random() * 200, 900], at: 0.01 }); return 0.3; },
  coruja(t, out) { tone(t, 0.18, [380, 410], 0.5, out, { at: 0.04 }); tone(t + 0.35, 0.5, [400, 430, 360], 0.55, out, { at: 0.06, hold: 0.5 }); return 0.9; },
};
function birdFlock(t) {   // bando de maritacas passando por cima, de um lado para o outro
  const ac = AMB.ac, dir = Math.random() < 0.5 ? 1 : -1, dur = 5 + Math.random() * 3, n = 14 + Math.floor(Math.random() * 12);
  for (let i = 0; i < n; i++) { const u = Math.random(), tt = t + u * dur, out = ambAt(25 + Math.abs(u - 0.5) * 80, dir * (u * 2 - 1), 0.5); BIRDS.maritaca(tt, out); }
}
function ambCampo() { const c = PLACES.find(p => p.n === 'Campo de futebol'); return c ? Math.hypot(c.x - player.x, c.z - player.z) : 999; }
const DOG_VOZ = { yorkie: [880, 0.09, 1.6], yorkieRoupa: [940, 0.09, 1.6], beagle: [560, 0.14, 1.2], pitbull: [400, 0.15, 1.0], bull: [430, 0.15, 1.0], labrador: [340, 0.17, 0.9], golden: [360, 0.17, 0.9], pastor: [310, 0.18, 0.85] };   // altura, duração do "au", tamanho do formante
function sndDog(t, o) {   // latido: de um cachorro do bairro (o) ou, sem ele, de algum cachorro longe
  o = o || {};
  if (AMB.dogBuf) {   // gravação real
    const n = o.n || 1 + Math.floor(Math.random() * 3), out = o.out || ambAt(o.d !== undefined ? o.d : 50 + Math.random() * 120, Math.random() * 1.8 - 0.9, 1.6);
    const V = o.v, size = !V ? 'far' : V[0] > 700 ? 'p' : V[0] > 380 ? 'm' : 'g', base = size === 'p' ? 1.5 + Math.random() * 0.12 : size === 'm' ? 0.98 + Math.random() * 0.1 : size === 'g' ? 0.95 + Math.random() * 0.08 : 0.9 + Math.random() * 0.2;
    if (size === 'm' && n >= 3 && Math.random() < 0.4) { dogPlay('serie', t, out, base, 1); return; }
    let tt = t; for (let i = 0; i < n; i++) { const r = base * (0.97 + Math.random() * 0.06); tt += dogPlay(size === 'g' ? 'big' : size === 'far' ? 'far' : 'med', tt, out, r, size === 'p' ? 0.8 : 1) + 0.08 + Math.random() * (size === 'g' ? 0.35 : 0.2); }
    return; }
  const ac = AMB.ac, d = o.d !== undefined ? o.d : 50 + Math.random() * 120, out = o.out || ambAt(d, Math.random() * 1.8 - 0.9, 1.4), n = o.n || 1 + Math.floor(Math.random() * 4), V = o.v || [380 + Math.random() * 250, 0.15, 1], f = V[0] * (0.95 + Math.random() * 0.1), L = V[1], fm = V[2];
  for (let i = 0; i < n; i++) {
    const tt = t + i * (L * 1.6 + 0.04 + Math.random() * 0.15), o = ac.createOscillator(), src = ac.createGain(), F1 = ac.createBiquadFilter(), F2 = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.25, tt); o.frequency.exponentialRampToValueAtTime(f * 0.7, tt + L * 0.85);
    F1.type = 'bandpass'; F1.frequency.value = (650 + Math.random() * 200) * fm; F1.Q.value = 3; F2.type = 'bandpass'; F2.frequency.value = (1500 + Math.random() * 400) * fm; F2.Q.value = 4;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(1, tt + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, tt + L);
    o.connect(src); src.connect(F1); src.connect(F2); F1.connect(g); F2.connect(g); g.connect(out); o.start(tt); o.stop(tt + L + 0.05);
    const ns = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); ns.buffer = AMB.noise; nf.type = 'bandpass'; nf.frequency.value = 1100; nf.Q.value = 1;
    ng.gain.setValueAtTime(0.0001, tt); ng.gain.exponentialRampToValueAtTime(0.25, tt + 0.006); ng.gain.exponentialRampToValueAtTime(0.0001, tt + 0.1); ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(tt, Math.random() * 2); ns.stop(tt + 0.12);
  }
}
function sndGanido(t, out, V) {   // chorinho feliz / ofegante quando ganha carinho
  const ac = AMB.ac, f = V[0] * 1.6;
  for (let i = 0; i < 2; i++) { const tt = t + i * 0.35, o = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter(); o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.3, tt); o.frequency.linearRampToValueAtTime(f * 1.6, tt + 0.12); o.frequency.exponentialRampToValueAtTime(f, tt + 0.3); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3); o.connect(bp); bp.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.32); }
  for (let i = 0; i < 4; i++) { const tt = t + 0.8 + i * 0.22, ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); ns.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.8;   // ofegante
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.18, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.15); ns.connect(bp); bp.connect(g); g.connect(out); ns.start(tt, Math.random() * 2); ns.stop(tt + 0.17); }
}
// cachorros do bairro: latem quando alguém chega perto do quintal, de vez em quando sozinhos, e choram de alegria no carinho
// boca do cachorro (um pouco à frente do corpo, na altura da cabeça) e um som que fica preso a ela
function dogMouth(d) { const small = /yorkie/.test(d.kind || ''), big = /pastor|pitbull|bull|labrador/.test(d.kind || ''), f = small ? 0.22 : big ? 0.45 : 0.35, a = d.a + (d.look || 0) * 0.5;
  return { x: d.x + Math.cos(a) * f, z: d.z + Math.sin(a) * f, y: floorAt(d.x, d.z) + (small ? 0.25 : big ? 0.55 : 0.42) }; }
function dogOut(d, now, dist, vol) { const o = ambAt(dist, dogMouth(d), vol); if (o._pan) { (d.pans || (d.pans = [])).push({ p: o._pan, t: now + 3.5 }); if (o._rev) o._rev.gain.value *= 0.6; } return o; }
function dogsSnd(now) {
  const list = BEAGLE.d && !DOGS.includes(BEAGLE.d) ? DOGS.concat([BEAGLE.d]) : DOGS;   // inclui a Pantufa (beagle que passeia)
  const t0 = AMB.ac.currentTime;
  for (const d of list) {
    if (d.pans && d.pans.length) { const m = dogMouth(d); d.pans = d.pans.filter(q => q.t > now); for (const q of d.pans) panSet(q.p, m.x, m.y, m.z, t0); }   // o som acompanha a boca enquanto ele late e corre
    const dist = Math.hypot(d.x - player.x, d.z - player.z); if (dist > 60) { d.nearP = false; continue; }
    const V = DOG_VOZ[d.kind || (d === BEAGLE.d ? 'beagle' : '')] || DOG_VOZ.labrador, pos = ambPanOf(d.x, d.z, floorAt(d.x, d.z) + 0.5), vol = 1.3 * Math.max(0, 1 - dist / 60);
    const close = dist < 7 && !player.onBus;
    if (d.thump) { if (now > (d.nxW || 0)) { if (AMB.dogBuf) { dogPlay('fareja', now, dogOut(d, now, dist, vol * 2.2), V[0] > 700 ? 1.3 : 1, 1, 2.2); d.nxW = now + 2.6 + Math.random() * 1.5; } else { sndGanido(now, dogOut(d, now, dist, vol), V); d.nxW = now + 2.5 + Math.random() * 2; } } d.nearP = close; continue; }
    if (AMB.dogBuf && d.sniff && dist < 15 && now > (d.nxS || 0)) { dogPlay('fareja', now, dogOut(d, now, dist, vol * 2), 1.1, 1, 1.6); d.nxS = now + 3 + Math.random() * 3; }   // farejando o chão
    if (AMB.dogBuf && dist < 2.6 && !player.onBus && /pitbull|bull|pastor/.test(d.kind || '') && now > (d.nxR || 0)) { dogPlay('rosna', now, dogOut(d, now, dist, vol), d.kind === 'pastor' ? 0.92 : 1, 1); d.nxR = now + 6 + Math.random() * 6; d.nxB = Math.max(d.nxB || 0, now + 1.5); }   // chegou muito perto: rosna antes de latir
    if (d.excite && dist < 45 && now > (d.nxB || 0)) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 2 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 1.3 + Math.random() * 0.9; if (dist < 30) floatTxt(d.x, floorAt(d.x, d.z) + 1.0, d.z, 'AU! AU!', 1.0, 'au'); bxNoise(d.x, d.z, 11); d.nearP = close; continue; }   // correndo atrás da bicicleta / do carro
    if (close && !d.nearP && now > (d.nxB || 0)) { sndDog(now + Math.random() * 0.3, { d: dist, out: dogOut(d, now, dist, vol), n: 3 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 6 + Math.random() * 6; }   // chegou perto: late
    else if (close && now > (d.nxB || 0) && Math.random() < 0.3) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 1 + Math.floor(Math.random() * 2), v: V }); d.nxB = now + 4 + Math.random() * 6; }
    else if (!close && now > (d.nxB || 0) && Math.random() < 0.004) { sndDog(now, { d: dist, out: dogOut(d, now, dist, vol), n: 1 + Math.floor(Math.random() * 3), v: V }); d.nxB = now + 15 + Math.random() * 25; }   // late sozinho de vez em quando
    d.nearP = close;
  }
}
function sndCigarra(t) {   // cigarra: chiado pulsado que cresce e morre descendo
  const ac = AMB.ac, dur = 6 + Math.random() * 5, out = ambRand(20, 60, 0.4), ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), bp2 = ac.createBiquadFilter(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
  const f = 4300 + Math.random() * 1200; ns.buffer = AMB.noise; ns.loop = true; bp.type = 'bandpass'; bp.Q.value = 9; bp2.type = 'bandpass'; bp2.Q.value = 9;
  bp.frequency.setValueAtTime(f * 0.9, t); bp.frequency.linearRampToValueAtTime(f, t + dur * 0.4); bp.frequency.setValueAtTime(f, t + dur * 0.8); bp.frequency.linearRampToValueAtTime(f * 0.7, t + dur);
  bp2.frequency.value = f; lfo.type = 'square'; lfo.frequency.setValueAtTime(140, t); lfo.frequency.linearRampToValueAtTime(220, t + dur * 0.5); lfo.frequency.linearRampToValueAtTime(90, t + dur);
  lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 2); g.gain.exponentialRampToValueAtTime(1, t + dur * 0.6); g.gain.setValueAtTime(1, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  ns.connect(bp); bp.connect(bp2); bp2.connect(am); am.connect(g); g.connect(out); ns.start(t, Math.random() * 2); lfo.start(t); ns.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
}
function sndGrilo(t, i) { const out = ambAt(6 + i * 7, [-0.8, -0.2, 0.5, 0.9][i], 0.12), f = 4300 + i * 260; for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) tone(t + c * (0.5 + Math.random() * 0.1) + k * 0.045, 0.028, [f], 0.5, out, { at: 0.004 }); }
function sndSapo(t) { const ac = AMB.ac, lk = LAKE ? LAKE.pts.reduce((a, p) => [a[0] + p[0] / LAKE.pts.length, a[1] + p[1] / LAKE.pts.length], [0, 0]) : null; if (!lk) return; const d = Math.hypot(lk[0] - player.x, lk[1] - player.z); if (d > 220) return;
  const out = ambAt(d + 5, ambPanOf(lk[0], lk[1]), 0.6), n = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) { const tt = t + i * 0.45, o = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 140 + Math.random() * 60; bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 2; l.type = 'square'; l.frequency.value = 18 + Math.random() * 8; lg.gain.value = 0.5; g.gain.value = 0; l.connect(lg); lg.connect(g.gain);
    const e = ac.createGain(); e.gain.setValueAtTime(0.0001, tt); e.gain.exponentialRampToValueAtTime(1, tt + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3);
    o.connect(bp); bp.connect(g); g.connect(e); e.connect(out); o.start(tt); l.start(tt); o.stop(tt + 0.35); l.stop(tt + 0.35); } }
function sndSino(t, vol, n) {   // sino de bronze: batida metálica + parciais desafinadas com cauda longa
  const ig = PLACES.find(p => p.n === 'Igreja'), d = ig ? Math.hypot(ig.x - player.x, ig.z - player.z) : 300, out = ambAt(d, ig ? ambPanOf(ig.x, ig.z) : 0, vol);
  const P = [[0.5, 0.9, 6], [1, 0.7, 4.5], [1.19, 0.5, 3], [1.5, 0.35, 2.4], [2, 0.35, 2], [2.52, 0.2, 1.4], [2.98, 0.15, 1.1], [4.1, 0.08, 0.7]], f = 236;
  for (let k = 0; k < n; k++) { const tt = t + k * 2.6; for (const [m, a, dd] of P) tone(tt, dd, [f * m * 1.003, f * m], a, out, { at: 0.004 }); grains_live(tt, out); }
}
function grains_live(t, out) { const ac = AMB.ac, s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; hp.type = 'highpass'; hp.frequency.value = 3000; g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); s.connect(hp); hp.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.05); }
// ---- chão embaixo do pé ----
function surfKind(x, z) {
  if (WX.wet > 0.35 && WX.puddles) for (const p of WX.puddles) if (Math.abs(p.x - x) < 1.2 && Math.abs(p.z - z) < 1.2) return 'agua';
  const s = surfAt(x, z), f = floorAt(x, z); if (f > s + 0.08) return 'madeira';
  const r = roadSurf(x, z); if (r && r.e <= 0) return r.foot ? 'terra' : r.ec <= 0 ? 'asfalto' : 'calcada';
  return 'grama';
}
function ambSteps(now, dt) {
  const ac = AMB.ac;
  if (!player.car && !player.sit) {
    const idx = Math.floor(((player.walk || 0) - Math.PI / 2) / Math.PI);   // pé no chão quando a perna está mais à frente
    if (idx !== AMB.step) { if (AMB.step >= 0 && player.speed > 0.6 && !(player.jy > 0)) { const k = surfKind(player.x, player.z), run = player.speed > 6, L = AMB.steps[k];
        for (const [Ls, v] of stepLayers(k)) play(Ls[Math.floor(Math.random() * Ls.length)], now, v * (run ? 1.45 : 1), AMB.bus, (run ? 1.04 : 0.94) + Math.random() * 0.1); }
      AMB.step = idx; }
    if ((player.land || 0) > AMB.land + 0.05) { const k = surfKind(player.x, player.z); for (const [Ls, v] of stepLayers(k)) { play(Ls[0], now, v * 1.7, AMB.bus, 0.85); play(Ls[Ls.length - 1], now + 0.03, v * 1.2, AMB.bus, 0.9); } }
  }
  AMB.land = player.land || 0;
  // bicicleta: zumbido do pneu, vento nos ouvidos, corrente ao pedalar, catraca na banguela, freio, tranco no meio-fio
  const v = player.car ? Math.abs(player.cv) : 0, dv = (v - AMB.cv) / Math.max(dt, 0.001); AMB.cv = v;
  const k = player.car ? surfKind(player.x, player.z) : 'asfalto', rough = k === 'grama' || k === 'terra';
  const sp = Math.min(1, v / 9);
  AMB.tire.fl.frequency.setTargetAtTime(rough ? 700 : 250 + v * 35, now, 0.1);
  AMB.tire.g.gain.setTargetAtTime(player.car ? sp * (rough ? 0.5 : 0.32) * (AMB.bikeBuf ? 0.45 : 1) : 0, now, 0.08);
  AMB.tireHi.fl.frequency.setTargetAtTime(rough ? 2600 : 1200 + v * 80, now, 0.1);
  AMB.tireHi.g.gain.setTargetAtTime(player.car && !AMB.bikeBuf ? Math.pow(sp, 1.5) * (rough ? 0.09 : (WX.wet > 0.3 ? 0.08 : 0.025)) : 0, now, 0.08);
  bikeGrains(now, v, k);
  AMB.bwind.g.gain.setTargetAtTime(player.car ? Math.min(0.25, Math.pow(v / 16, 2) * 0.25) : 0, now, 0.15);
  const ped = player.car && dv > 0.2 && v > 0.5, pc = Math.abs(Math.sin(player.ped || 0));
  AMB.chain.g.gain.setTargetAtTime(ped ? (0.006 + v * 0.0015) * (0.5 + 0.5 * pc) : 0, now, 0.04);
  if (player.car && !ped && v > 0.8) { AMB.tick += dt * v / 2.1 * 24; while (AMB.tick >= 1) { AMB.tick -= 1; play(AMB.tickBuf, now + Math.random() * dt, 0.035 + Math.random() * 0.015, AMB.bus, 0.96 + Math.random() * 0.08); } } else AMB.tick = 0;
  if (player.car && dv < -4 && v > 2.5 && !AMB.brake) { AMB.brake = 1; tone(now, 0.45, [2350, 2450, 2300], 0.02, AMB.bus, { vib: [9, 30], at: 0.06 }); setTimeout(() => AMB.brake = 0, 700); }
  const fl = floorAt(player.x, player.z);
  if (player.car && v > 1.2 && AMB.fl !== undefined && Math.abs(fl - AMB.fl) > 0.09 && AMB.steps.madeira) { play(AMB.steps.madeira[0], now, 0.35, AMB.bus, 0.7); ambNoiseHit(now + 0.01, 0.06); }   // meio-fio / degrau
  AMB.fl = fl;
}
function ambNoiseHit(t, vol) { const ac = AMB.ac, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); s.connect(bp); bp.connect(g); g.connect(AMB.bus); s.start(t, Math.random() * 2); s.stop(t + 0.15); }
// ---- carros do jogo: motor com marcha, pneu no asfalto, Doppler, distância ----
function ambCars(now, dt) {
  const near = traffic.filter(c => !c.off).map(c => ({ c, d: Math.hypot(c.x - player.x, c.z - player.z) })).filter(o => o.d < 90).sort((a, b) => a.d - b.d).slice(0, AMB.cars.length);
  for (const V of AMB.cars) if (V.car && !near.some(o => o.c === V.car)) { V.car = null; V.out.gain.setTargetAtTime(0, now, 0.25); }
  for (const o of near) { let V = AMB.cars.find(V => V.car === o.c); if (!V) { V = AMB.cars.find(V => !V.car); if (!V) continue; V.car = o.c; V.d = o.d; V.v = o.c.v; V.rpm = 900; }
    const c = o.c, vr = (o.d - V.d) / Math.max(dt, 0.001), dop = Math.max(0.8, Math.min(1.25, 343 / (343 + vr))), acc = (c.v - V.v) / Math.max(dt, 0.001); V.d = o.d; V.v = c.v;
    const G = [0, 4.5, 9, 14, 30], v = Math.max(0, c.v); let gi = 0; while (gi < 3 && v > G[gi + 1]) gi++;
    const rpmT = v < 0.4 ? 850 : 1100 + 2300 * (v - G[gi]) / (G[gi + 1] - G[gi]); V.rpm += (rpmT - V.rpm) * Math.min(1, dt * 4);
    const f = V.rpm / 30 * dop, load = Math.max(0.35, Math.min(1, 0.55 + acc * 0.25));
    V.osc.frequency.setTargetAtTime(f, now, 0.05); V.mod.frequency.setTargetAtTime(f, now, 0.05);
    V.eLP.frequency.setTargetAtTime(f * (3 + 5 * load), now, 0.05); V.nBP.frequency.setTargetAtTime(f * 5, now, 0.05);
    V.eG.gain.setTargetAtTime((0.35 + 0.4 * load) * (v < 0.4 ? 0.45 : 1), now, 0.08);   // parado no cruzamento: só o ronco baixinho V.am.gain.setTargetAtTime(0.15 + 0.25 * load, now, 0.08);
    V.tBP.frequency.setTargetAtTime((WX.wet > 0.3 ? 2600 : 900) * dop, now, 0.1); V.tG.gain.setTargetAtTime(Math.min(0.9, Math.pow(v / 10, 1.5)) * (WX.wet > 0.3 ? 0.8 : 0.5), now, 0.08);
    V.out.gain.setTargetAtTime(0.5 * 6 / (6 + o.d * o.d / 8), now, 0.1);
    V.air.frequency.setTargetAtTime(Math.max(700, 14000 / (1 + o.d / 12)), now, 0.1);
    panSet(V.pan, c.x, floorAt(c.x, c.z) + 0.6, c.z, now);
  }
}
// ---- ônibus: ronco do diesel (marchas longas), pneu, mais abafado quando o jogador está dentro ----
function ambBus(now, dt) {
  const V = AMB.busV; if (!V) return;
  const Tr = BUS.trip || BUS.fant;
  if (!Tr || !Tr.pos) { V.out.gain.setTargetAtTime(0, now, 0.3); return; }
  const inside = player.onBus, d = inside ? 0 : Math.hypot(Tr.pos[0] - player.x, Tr.pos[1] - player.z), v = Math.max(0, Tr.v || 0), acc = (v - V.v) / Math.max(dt, 0.001); V.v = v;
  const G = [0, 3, 7, 12, 20], gi = v < G[1] ? 0 : v < G[2] ? 1 : v < G[3] ? 2 : 3;
  const rpmT = v < 0.3 ? 620 : 800 + 1100 * Math.min(1, (v - G[gi]) / (G[gi + 1] - G[gi])); V.rpm += (rpmT - V.rpm) * Math.min(1, dt * 3);
  const f = V.rpm / 60 * 3, load = Math.max(0.3, Math.min(1, 0.55 + acc * 0.35));   // 6 cilindros: 3 explosões por volta
  V.osc.frequency.setTargetAtTime(f, now, 0.06); V.mod.frequency.setTargetAtTime(f, now, 0.06);
  V.eLP.frequency.setTargetAtTime(f * (4 + 6 * load), now, 0.06); V.nBP.frequency.setTargetAtTime(f * 9, now, 0.06);
  V.eG.gain.setTargetAtTime(0.55 + 0.35 * load, now, 0.08); V.am.gain.setTargetAtTime(0.2 + 0.25 * load, now, 0.08);
  V.tBP.frequency.setTargetAtTime(WX.wet > 0.3 ? 1800 : 450, now, 0.1); V.tG.gain.setTargetAtTime(Math.min(0.8, Math.pow(v / 9, 1.4)) * (WX.wet > 0.3 ? 0.9 : 0.6), now, 0.1);
  if (inside) { V.out.gain.setTargetAtTime(0.32, now, 0.2); V.air.frequency.setTargetAtTime(900, now, 0.2); panSet(V.pan, LIS.x, LIS.y - 0.5, LIS.z, now); }
  else { V.out.gain.setTargetAtTime(0.9 * 10 / (10 + d * d / 10), now, 0.1); V.air.frequency.setTargetAtTime(Math.max(600, 12000 / (1 + d / 14)), now, 0.1);
    panSet(V.pan, Tr.pos[0], floorAt(Tr.pos[0], Tr.pos[1]) + 1.2, Tr.pos[1], now); }
}
function busHiss(x, z, kind) {   // 'freio': psssh do freio a ar; 'porta': chiado da porta pneumática
  const ac = AMB.ac; if (!ac || !AMB.noise || !AMB.on) return;
  const now = ac.currentTime, d = player.onBus ? 2 : Math.hypot(x - player.x, z - player.z); if (d > 70) return;
  const out = ambAt(d, player.onBus ? 0 : ambPanOf(x, z, floorAt(x, z) + 1), kind === 'freio' ? 0.9 : 0.6), s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(), L = kind === 'freio' ? 0.9 : 0.55;
  s.buffer = AMB.noise; hp.type = 'highpass'; hp.frequency.value = kind === 'freio' ? 2500 : 3500;
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.5, now + 0.03); g.gain.exponentialRampToValueAtTime(0.18, now + L * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, now + L);
  s.connect(hp); hp.connect(g); g.connect(out); s.start(now, Math.random()); s.stop(now + L + 0.05);
}
function ambFrame(dt, S) {
  const ac = AMB.ac; if (!ac || ac.state !== 'running' || ac.length) return;   // (ac.length: contexto offline dos testes)
  const now = ac.currentTime, lobby = document.getElementById('lobby').style.display !== 'none';
  ambListener(now);
  AMB.bus.gain.setTargetAtTime(lobby ? 0 : 1, now, 0.3);
  if (lobby || !AMB.on) return;
  const r = WX.rain, inside = floorAt(player.x, player.z) > surfAt(player.x, player.z) + 0.08;
  AMB.rainG.gain.setTargetAtTime(r * (inside ? 0.55 : 0.45), now, 0.6); AMB.rainF.frequency.setTargetAtTime(inside ? 1100 : 7000 + 4000 * r, now, 0.6);
  if (AMB.rainBufs && r > 0.01) AMB.rainBufs.forEach((buf, i) => {   // cada gravação recomeça um pouco antes de acabar, com fade cruzado de 0,5 s (sem estalo na emenda)
    const P_ = AMB.rainP[i] || (AMB.rainP[i] = { next: now + 0.05 }); if (now < P_.next - 0.6) return;
    const t = Math.max(now + 0.02, P_.next), s = ac.createBufferSource(), g = ac.createGain(), L = buf.duration, off = Math.random() * 0.5, F = 0.5;
    s.buffer = buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? 0.6 : 1, t + F); g.gain.setValueAtTime(i ? 0.6 : 1, t + L - off - F); g.gain.linearRampToValueAtTime(0, t + L - off);
    s.connect(g); g.connect(AMB.rainG); s.start(t, off); s.stop(t + L - off + 0.05); P_.next = t + L - off - F; });
  const h = S.h, day = h > 6 && h < 22;
  AMB.hwy.g.gain.setTargetAtTime((day ? 0.03 : 0.015) * (0.8 + 0.4 * Math.sin(now * 0.07)), now, 1);
  AMB.wind.g.gain.setTargetAtTime((0.006 + 0.008 * (0.5 + 0.5 * Math.sin(now * 0.13) * Math.sin(now * 0.31))) * (1 + r * 2), now, 0.8);
  ambSteps(now, dt); ambCars(now, dt); ambBus(now, dt); dogsSnd(now);
  AMB.tk = (AMB.tk || 0) - dt; if (AMB.tk > 0) return; AMB.tk = 0.2;
  const N = AMB.nx;
  if (now > N.dog) { if (r < 0.5) sndDog(now); N.dog = now + 25 + Math.random() * 50; }
  if (now > N.cig) { if (h > 11 && h < 18 && S.cloud < 0.4) sndCigarra(now); N.cig = now + 12 + Math.random() * 25; }
  if (S.night > 0.6 && r < 0.6) for (let i = 0; i < 4; i++) if (now > N.cri[i]) { sndGrilo(now, i); N.cri[i] = now + 2 + Math.random() * 2.5; }
  if (S.night > 0.6 && now > N.frog) { if (r < 0.7) sndSapo(now); N.frog = now + 3 + Math.random() * 6; }
  // pássaros: só os bichos que estão no mapa cantam (bichosSnd), cada um do seu lugar e só quando o jogador está perto
  const hh = Math.floor(h);
  if (AMB.hour >= 0 && hh !== AMB.hour && hh >= 6 && hh <= 21) sndSino(now + 0.1, 1, hh % 6 === 0 ? 3 : 1);   // sino na hora cheia (o dia do jogo dura 24 min): 1 badalada, 3 às 6h, 12h e 18h
  AMB.hour = hh;
}
window.__snd = { stepLayers, roadSurf, traffic, ambCars, ambSteps, bikeBell, play, BIRDS, sndDog, sndCigarra, sndGrilo, sndSino, sndSapo, birdFlock, ambRand };
function doEmote(k) {
  if (k === 'transformar') { tfToggle(); const bar = document.getElementById('emoBar'); if (bar) bar.classList.remove('on'); return; }
  if (!EMOTES[k] || player.sit) return;
  const N = window.__net; if (N && N.hunt && N.hunt.myProp) return;   // escondido no esconde-esconde: nada de se entregar
  if (player.car) toggleCar();
  player.em = k; player.emT = performance.now(); player.emN = (player.emN || 0) + 1;
  const bar = document.getElementById('emoBar'); if (bar) bar.classList.remove('on');
}
function emoteLabels(VP) {
  const put = (p, y) => {
    const E0 = emoteOf(p), E = E0 && EMOTES[E0.k] && EMOTES[E0.k].ic ? E0 : null;   // a pose de segurar a bola não tem balão
    if (!E) { if (p.emEl) p.emEl.style.display = 'none'; return; }
    if (!p.emEl) { p.emEl = document.createElement('div'); p.emEl.className = 'lbl emo'; document.getElementById('labels').appendChild(p.emEl); }
    const ic = EMOTES[E.k].ic; if (p.emEl.textContent !== ic) p.emEl.textContent = ic;
    const q = xform(VP, [p.x, y + 0.15 * Math.abs(Math.sin(E.t * 6)), p.z]);
    if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { p.emEl.style.display = 'block'; p.emEl.style.opacity = Math.min(1, E.f * 1.5); p.emEl.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; }
    else p.emEl.style.display = 'none';
  };
  if (!cam.fp) put(player, surfAt(player.x, player.z) + 2.75);
  const N = window.__net; if (!N || !N.others) return;
  for (const [uid, o] of N.others) {
    const vis = N.hunt && N.hunt.vis ? N.hunt.vis(uid, o) : 'person';
    if (o.stale || vis !== 'person' || Math.hypot(o.x - player.x, o.z - player.z) > 120) { if (o.emEl) o.emEl.style.display = 'none'; continue; }
    put(o, surfAt(o.x, o.z) + 2.9);
  }
}
