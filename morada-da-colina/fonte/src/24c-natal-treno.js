// ================= renas, trenó e a partida do Papai Noel (tudo em cubinhos) =================
// 24 e 25/12: oito renas na faixa do meio do cercado do Parque de Exposições e o trenó parado no pátio, entre os ônibus e o telão.
// Na virada de 25 para 26 (T = segundos desde a meia-noite de Brasília, igual para todos): o Papai Noel corre do Parque Colina até o parque,
// as renas saem pela porteira e se arrumam no trenó, ele embarca, decola, passa por cima do bairro e some no céu. Só então o Natal desliga.
// Para ver fora da data: ?natal=partida (começa 8 s depois de entrar no jogo). Testes: window.__natalPart = T (parado naquele segundo).
const NTP = { t0: 0, ant: null, rota: null, voo: null, mov: [], luz: null, sino: 0, noel: null, casa: null, nota: null, nTreno: null, nVazio: null, renaPerto: -1, rotaL: 0, chao: 0 };
const NTP_T = { corre: 4, vel: 4.4, solta: 74, passo: 1.6, trote: 3.4, sobe: 129, parte: 142 };   // tempos da partida (s) e velocidades (m/s)
const NTP_X = 10, NTP_Z = -716;   // onde o trenó fica, virado para o leste (+x)
const NTP_CAM = [[144.3, -333.5], [144, -331], [131, -335], [121, -361], [140, -391], [165, -417], [171, -427], [169, -429], [8, -474], [-16, -498], [-1, -704], [8, -713]];   // caminho livre (achado com A* no freeAt) do Parque Colina até o trenó
for (let i = 1; i < NTP_CAM.length; i++) NTP.rotaL += Math.hypot(NTP_CAM[i][0] - NTP_CAM[i - 1][0], NTP_CAM[i][1] - NTP_CAM[i - 1][1]);   // tamanho do caminho (m)
const NTP_VOO = [[NTP_X, 0, NTP_Z], [35, 0, NTP_Z], [58, 2.5, NTP_Z], [82, 14, -713], [112, 32, -690], [135, 46, -635], [147, 52, -550], [150, 52, -440], [143, 50, -335], [108, 58, -255], [40, 75, -232], [-40, 105, -290], [-75, 150, -385], [-25, 210, -480], [60, 290, -520], [130, 390, -530]];   // x, altura, z
function natalCurva(Q) {   // curva suave pelos pontos, medida em metros
  const p = [], cum = [0];
  for (let i = 0; i < Q.length - 1; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const t = k / 24; p.push([0, 1, 2].map(j => i === 0 ? b[j] + (c[j] - b[j]) * t : 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); p[p.length - 1][1] = Math.max(0, p[p.length - 1][1]); } }
  p.push(Q[Q.length - 1]); for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
  return { p, cum, L: cum[cum.length - 1] };
}
function natalVoo() {
  if (NTP.voo) return NTP.voo; const { p, cum, L } = natalCurva(NTP_VOO), V = 25, A = 4, tA = V / A, dA = V * V / (2 * A);   // acelera até 25 m/s
  return NTP.voo = { p, cum, L, d: t => t <= 0 ? 0 : t < tA ? A * t * t / 2 : dA + (t - tA) * V, fim: NTP_T.parte + tA + (L - dA) / V };
}
const natalDur = () => natalVoo().fim + 5;
function natalPartT() {   // segundos desde a partida (negativo: ainda não chegou a hora)
  if (window.__natalPart !== undefined) return window.__natalPart;
  if (NATAL_URL === 'partida') { if (!NTP.t0) { if (document.getElementById('lobby').style.display !== 'none') return -1e6; NTP.t0 = nowMs() + 8000; } return (nowMs() - NTP.t0) / 1000; }
  if (NATAL_URL || window.__natal !== undefined) return -1e6;
  const now = nowMs(); return (now - Date.UTC(new Date(now - 3 * 3600e3).getUTCFullYear(), 11, 26, 3)) / 1000;
}
// hora do céu e do relógio da tela na partida: anoitece enquanto o Papai Noel corre até o trenó, fica noite até ele sumir e volta em 25 s à hora de verdade.
// Só o céu muda: a rotina dos moradores e dos bichos continua no gameClock (no horário de Brasília, a meia-noite de verdade cai ao meio-dia do jogo).
function natalCeuH(h) {
  if (FESTA.id) return festaCeuH(h);
  if (NATAL_URL === 'chegada') return (12 + Math.max(0, natalChegT()) / 60) % 24;   // demonstração: céu de meio-dia, como na chegada de verdade
  const T = natalPartT(), D = natalDur(); if (!(T > 0 && T < D + 25)) return h;
  const h0 = ((h - T / 60) % 24 + 24) % 24; if (h0 >= 19.3 || h0 < 1.2) return h;   // já é noite do começo ao fim
  const k = T < D ? sm01(T / 45) : 1 - sm01((T - D) / 25), alvo = h0 < 8 ? -3.5 : 20.5; return ((h + (alvo - h) * k) % 24 + 24) % 24;
}
function natalPonto(d, V = natalVoo()) {   // ponto do voo a d metros da largada e o frame inclinado na direção dele
  const n = V.p.length; let a = 0, b = n - 1; const q = Math.max(0, Math.min(V.L - 0.01, d)); while (b - a > 1) { const m = (a + b) >> 1; if (V.cum[m] <= q) a = m; else b = m; }
  const A = V.p[a], C = V.p[a + 1], l = V.cum[a + 1] - V.cum[a], f = (d - V.cum[a]) / l, t0 = V.p[Math.max(0, a - 1)], t1 = V.p[Math.min(n - 1, a + 2)], tx = t1[0] - t0[0], ty = t1[1] - t0[1], tz = t1[2] - t0[2], h = Math.hypot(tx, tz) || 1, L = Math.hypot(h, ty);
  const ax = [tx / L, ty / L, tz / L], az = [-tz / h, 0, tx / h], ay = [az[1] * ax[2] - az[2] * ax[1], az[2] * ax[0] - az[0] * ax[2], az[0] * ax[1] - az[1] * ax[0]];
  return { o: [A[0] + (C[0] - A[0]) * f, NTP.chao + A[1] + (C[1] - A[1]) * f, A[2] + (C[2] - A[2]) * f], ax, ay, az };
}
const ntVx = (k, f) => vxPart(k, (b, put) => f((x0, x1, ...r) => b(Math.min(x0, x1), Math.max(x0, x1), ...r), put));   // aceita x0 > x1 (peças espelhadas com s = -1)
// ---- rena: corpo, pescoço, cabeça com galhada e pernas de dois ossos; arreio vermelho com guizos ----
const NT_RENA = ['#8a5a36', '#7a4c2c', '#9a6a42', '#6e452a', '#a3754a', '#845232', '#75492e', '#936040'];
function natalRena(B, T, i, o) {   // o: ph (passada), am (tamanho da passada 0..1), pesc (0.6 em pé .. 2.3 comendo), yaw, voo
  const c = hex(NT_RENA[i % 8]), c2 = shade(c, 0.8), cl = hex('#e6d6bd'), DK = hex('#2a1a12'), GA = hex('#cdb48c'), GA2 = hex('#ad9269'), k = 'ntRena' + i % 8;
  const corpo = ntVx(k + 'c', (b, put) => { const f = (x, y, z) => y < 1 ? cl : ntRC(x, y, z) < 0.12 ? c2 : c;
    b(-3, 3, 0, 9, -9, 8, f); b(-4, 4, 2, 8, -8, 7, f); b(-2, 2, 2, 8, 9, 9, cl); b(-2, 2, 10, 10, 3, 7, c2); b(-3, 3, 3, 8, -10, -10, cl); b(-1, 1, 6, 9, -12, -11, cl); b(-1, 1, 9, 9, -11, -10, c2);
    b(-4, 4, 0, 10, 5, 6, NT_VERM); b(-5, 5, 2, 8, 5, 6, NT_VERM); b(-4, 4, 0, 10, -2, -2, NT_VERM); b(-5, 5, 2, 8, -2, -2, NT_VERM); for (const s of [-1, 1]) { b(s * 5, s * 5, 5, 5, -1, 4, NT_VERM); for (const y of [2, 5, 8]) put(s * 6, y, 6, NT_OURO); } b(-1, 1, 11, 11, 5, 6, NT_VERDE); put(0, 12, 5, NT_OURO); });
  const pesc = vxPart(k + 'p', b => { b(-2, 2, -2, 9, -2, 2, c); b(-2, 2, -1, 6, 3, 3, cl); b(-1, 1, -2, 4, 4, 4, cl); b(-1, 1, 0, 9, -3, -3, c2); });
  const cab = ntVx(k + 'h', (b, put) => { b(-2, 2, -1, 5, -2, 4, c); b(-2, 2, -1, 2, 5, 7, cl); b(-1, 1, 3, 3, 5, 6, c); b(-1, 1, 1, 2, 8, 8, DK); b(-2, 2, 2, 2, 4, 4, NT_VERM);
    for (const s of [-1, 1]) { put(s * 2, 3, 3, DK); put(s * 2, 4, 3, DK); put(s * 2, 4, 2, NT_BRANCO); b(s * 3, s * 5, 3, 4, -2, -2, c2); put(s * 3, 3, -1, hex('#d8a8a0'));
      b(s * 2, s * 2, 6, 8, -1, -1, GA2); b(s * 3, s * 3, 8, 11, -2, -2, GA); b(s * 4, s * 4, 11, 14, -3, -3, GA); b(s * 5, s * 5, 14, 17, -3, -3, GA); b(s * 2, s * 2, 8, 8, 0, 3, GA2); put(s * 2, 9, 3, GA2); b(s * 4, s * 4, 11, 11, -2, 0, GA2); put(s * 4, 12, 0, GA2); b(s * 6, s * 7, 14, 14, -3, -3, GA2); b(s * 7, s * 7, 15, 16, -3, -3, GA2); b(s * 3, s * 3, 14, 16, -4, -4, GA2); } });
  const coxa = vxPart(k + 'x', b => { b(-1, 1, -4, 1, -1, 1, c); b(-1, 1, -2, 2, -2, 2, c); b(-1, 0, -7, -5, -1, 1, c); }), canela = vxPart(k + 'n', b => { b(-1, 0, -4, 0, -1, 0, c2); b(-1, 0, -5, -5, -1, 0, cl); b(-1, 0, -6, -6, -1, 1, DK); });
  const am = o.am || 0, s1 = Math.sin(o.ph || 0), root = { R: NT_I, t: [0, 13 + Math.abs(s1) * am * 0.8, 0] }, M = [[corpo, root]], a = o.pesc === undefined ? 0.6 : o.pesc;
  for (const [x, z, f] of o.voo ? [[-2, 6, 0], [2, 6, 0.5], [-2, -7, 3.3], [2, -7, 3.8]] : [[-2, 6, 0], [2, 6, Math.PI], [-2, -7, Math.PI], [2, -7, 0]]) { const w = (o.ph || 0) + f, h = vX(root, [x, 0, z], vRx(Math.sin(w) * am * (o.voo ? 0.95 : 0.6))); M.push([coxa, h], [canela, vX(h, [0, -7, 0], vRx(-Math.max(0, Math.cos(w)) * am * 1.2))]); }
  const nk = vX(root, [0, 7, 7], vMM(vRy(o.yaw || 0), vRx(-a))); M.push([pesc, nk], [cab, vX(nk, [0, 9, 0], vRx(a - (a > 1.5 ? 0.75 : 0.08)))]);
  vxDraw(B, scaleT({ o: T.o, ax: T.ax, ay: T.ay, az: T.az }, 0.052 / VX), M);
}
// ---- trenó: casco vermelho com friso dourado, esquis curvos em degraus, banco, saco com brinquedos (bola, pipa, ursinho) e lampião ----
function natalTreno(B, T) {
  const V = NT_VERM, V2 = shade(NT_VERM, 0.82), O = NT_OURO, MD = hex('#7d5230'), MD2 = hex('#5f3d22'), J = hex('#c49a5e'), J2 = hex('#a98048'), DK = hex('#1c1410');
  const casco = ntVx('ntTreno', (b, put) => {
    for (const s of [-1, 1]) { b(s * 7, s * 8, 0, 0, -18, 15, O); b(s * 7, s * 8, 1, 1, -18, 16, MD); for (const [z, y0, y1] of [[16, 0, 1], [17, 1, 2], [18, 2, 3], [19, 3, 6], [18, 6, 7], [17, 7, 8], [16, 7, 7]]) b(s * 7, s * 8, y0, y1, z, z, O); for (const z of [-13, -3, 8]) { b(s * 7, s * 7, 2, 5, z, z + 1, MD2); b(s * 6, s * 6, 4, 5, z, z + 1, MD2); }
      for (let z = -17; z <= 13; z++) { const h = z < -9 ? 19 : z < -7 ? 17 : z < -5 ? 15 : z < 5 ? 13 : z < 8 ? 14 : z < 11 ? 16 : 18; b(s * 8, s * 8, 7, h - 1, z, z, (x, y) => y < 9 ? V2 : V); b(s * 7, s * 9, h, h, z, z, O); put(s * 8, 7, z, O); }
      for (const [y, l] of [[9, [-14, -10]], [10, [-13, -11]], [11, [-15, -9]], [12, [-13, -11]], [13, [-12, -12]], [14, [-12, -12]]]) b(s * 9, s * 9, y, y, l[0], l[1], O);   // estrela na lateral
      for (let z = -4; z <= 9; z += 3) { put(s * 9, 10, z, NT_VERDE); put(s * 9, 10, z + 1, NT_VERDE); put(s * 9, 11, z, hex('#ffd23f')); } }
    b(-7, 7, 6, 7, -17, 13, MD); b(-7, 7, 8, 18, -17, -17, V); b(-7, 7, 19, 19, -17, -17, O); b(-7, 7, 8, 17, 13, 13, V); b(-7, 7, 18, 18, 13, 14, O); b(-6, 6, 8, 10, 14, 14, V2);
    b(-7, 7, 8, 11, -7, -3, MD2); b(-6, 6, 12, 12, -7, -3, NT_VERDE); b(-7, 7, 8, 18, -8, -8, NT_VERDE); b(-7, 7, 19, 19, -8, -8, O); });
  const saco = vxPart('ntTrenoSaco', (b, put) => { const f = (x, y, z) => ntRC(x, y, z) < 0.25 ? J2 : J; b(-6, 6, 8, 18, -16, -9, f); b(-5, 5, 19, 21, -15, -9, f); b(-6, 6, 22, 22, -16, -9, J2); b(5, 6, 14, 17, -16, -14, NT_VERM);
    b(-5, -2, 22, 26, -15, -12, hex('#2f63b8')); b(-4, -4, 22, 26, -15, -12, O); b(-5, -2, 27, 27, -14, -13, O);   // presente
    b(1, 5, 23, 27, -15, -11, (x, y, z) => (x * 2 + y * 3 + z * 5 + 90) % 7 < 2 ? DK : NT_BRANCO); b(2, 4, 28, 28, -14, -12, NT_BRANCO);   // bola de futebol
    b(-2, 1, 22, 25, -11, -9, hex('#a86a3a')); b(-2, 1, 26, 28, -11, -8, hex('#b87a48')); put(-2, 29, -10, hex('#a86a3a')); put(1, 29, -10, hex('#a86a3a')); put(-1, 27, -7, DK); put(0, 26, -7, DK); put(1, 27, -7, DK); });   // ursinho
  const pipa = vxPart('ntTrenoPipa', b => { for (let y = 0; y <= 10; y++) { const w = 5 - Math.abs(y - 5); b(-w, w, y, y, 0, 0, (x, yy) => (x < 0) === (yy < 5) ? hex('#ffd23f') : hex('#2f9a4a')); } b(0, 0, -5, -1, 0, 0, NT_BRANCO); });
  const M0 = { R: NT_I, t: [0, 0, 0] }; vxDraw(B, scaleT({ o: T.o, ax: T.ax, ay: T.ay, az: T.az }, 0.075 / VX), [[casco, M0], [saco, M0], [pipa, vX(M0, [6, 21, -13], vMM(vRz(-0.35), vRx(0.2)))]]);
  for (const s of [-1, 1]) { box(B, T, 0.98, 1.1, 1.44, 1.62, s * 0.5 - 0.06, s * 0.5 + 0.06, hex('#ffcf6a'), hex('#ffcf6a'), F_GLOW, true); box(B, T, 0.96, 1.12, 1.62, 1.67, s * 0.5 - 0.08, s * 0.5 + 0.08, DK, DK, 0, true); }   // lampiões
  const Q = yawChild(T, -1.32, 0, 0, Math.PI / 2); box(B, Q, -0.36, 0.36, 0.72, 0.98, 0, 0.02, NT_BRANCO, NT_BRANCO, 0, true); pixelText(B, Q, 'NOEL 25', -0.32, 0.92, 0.025, 0.024, DK);
}
// ---- renas no cercado: oito cantos, um de cada rena, em volta de dois cochos; rotina pelo relógio (igual para todos) ----
const NTP_COCHO = [-11, 8];
const natalCerca = () => { const b = EXPO_BICHOS.find(q => q.solto); return b ? b.Ts : null; };
function natalRenaCerca(i, sec) {   // i: 0 e 1 são as mais perto da porteira (vão na frente do trenó)
  const BL = 24, off = srand(i, 501) * BL, k = Math.floor((sec + off) / BL), s = sec + off - k * BL, par = 3 - (i >> 1), lado = i % 2 ? 1 : -1, co = NTP_COCHO[par >> 1], dir = par % 2 ? 1 : -1;
  const [ua, ub] = [[-18.6, -13], [-9, -2.6], [0, 6], [10, 19]][par];
  const alvo = q => { const r = j => srand(q % 1e6 * 16 + i, 510 + j); if (r(0) < 0.42) { const u = co + dir * 1.75, v = lado * 1.3; return { st: 'come', u, v, h: Math.atan2(lado * 0.25 - v, co + dir * 0.4 - u) }; } return { st: r(0) < 0.75 ? 'olha' : 'anda', u: ua + r(1) * (ub - ua), v: lado * (1.9 + r(2) * 4.6), h: r(3) * 6.283 }; };
  const A = alvo(k - 1), C = alvo(k), du = C.u - A.u, dv = C.v - A.v, L = Math.hypot(du, dv), th = L > 0.2 ? Math.atan2(dv, du) : A.h, W = 1.5, v = 0.9, t1 = Math.abs(gadoAngD(A.h, th)) / W, t2 = L / v, t3 = Math.abs(gadoAngD(th, C.h)) / W;
  if (s < t1) return { u: A.u, v: A.v, h: A.h + gadoAngD(A.h, th) * s / t1, am: 0.35, ph: s * 5, pesc: 0.6 };
  if (s < t1 + t2) { const f = (s - t1) / t2; return { u: A.u + du * f, v: A.v + dv * f, h: th, am: 0.6, ph: s * 5, pesc: 0.75 }; }
  if (s < t1 + t2 + t3) return { u: C.u, v: C.v, h: th + gadoAngD(th, C.h) * (s - t1 - t2) / t3, am: 0.35, ph: s * 5, pesc: 0.6 };
  const e = Math.min(1, (s - t1 - t2 - t3) / 1.2, (BL - s) / 1.2); return { u: C.u, v: C.v, h: C.h, am: 0, ph: 0, pesc: C.st === 'come' ? 0.6 + e * (1.45 + Math.sin(sec * 3 + i) * 0.06) : 0.55, yaw: C.st === 'olha' ? Math.sin(sec * 0.5 + i) * 0.6 * e : 0 };
}
const natalAntes = i => 3.1 + (3 - (i >> 1)) * 2.4;   // metros da rena até o trenó, já arreada (0 e 1 = par da frente)
function natalRenaEm(i, T, sec) {   // onde está a rena i no segundo T da partida: { F: frame, + pose }
  const C = natalChegT(); if (C < natalChegDur()) { const r = natalRenaCheg(i, C, sec); if (r || C < 0) return r; }   // dia 24: ainda chegando (24d)
  const Ts = natalCerca(), lado = i % 2 ? 1 : -1, sai = NTP_T.solta + (i >> 1) * NTP_T.passo * 2 + (i % 2) * NTP_T.passo, sx = NTP_X + natalAntes(i), sz = NTP_Z + lado * 0.62;
  if (T >= NTP_T.parte) { const V = natalVoo(), d = V.d(T - NTP_T.parte), F = natalPonto(d + natalAntes(i)); F.o = P(F, 0, 0, lado * 0.62); return { F, am: Math.min(1, 0.45 + d / 40), ph: d * 0.42 + i * 0.5, pesc: 0.85, voo: true, arreada: true }; }
  if (T < sai) { if (!Ts) return null; const q = natalRenaCerca(i, sec); return Object.assign(q, { F: yawChild(Ts, q.u, 0.02, q.v, q.h) }); }
  if (!Ts) return null; const q = natalRenaCerca(i, sec - (T - sai)), w = (u, v) => { const p = P(Ts, u, 0, v); return [p[0], p[2]]; };
  const R = [w(q.u, q.v), w(20, lado * 0.8), w(27, lado * 0.9), [sx - 3, NTP_Z + lado * 3.2], [sx - 0.6, sz], [sx, sz]]; let L = 0; for (let k = 1; k < R.length; k++) L += Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]);
  const d = (T - sai) * NTP_T.trote; if (d >= L) return { F: frame(sx, NTP.chao, sz, 0), am: 0, ph: 0, pesc: 0.6 + Math.sin(sec * 0.9 + i) * 0.08, yaw: Math.sin(sec * 0.6 + i * 2) * 0.25, arreada: true };
  const p = caudAt(R, d), a = caudAt(R, Math.max(0, d - 0.8)), b = caudAt(R, Math.min(L, d + 0.8)); return { F: frame(p.x, floorAt(p.x, p.z) + 0.02, p.z, Math.atan2(b.z - a.z, b.x - a.x)), am: 0.95, ph: d * 2.6, pesc: 0.7, anda: true };
}
const ntFala = (n, says) => { if (n.says !== says) { n.says = says; n.k = -1; n.falaT = -99; } };
const NT_SACO = () => [vxPart('ntSaco', b => { const J = hex('#a83228'), J2 = hex('#93291f'); b(-4, 4, 0, 7, -7, -2, (x, y, z) => ntRC(x, y, z) < 0.25 ? J2 : J); b(-3, 3, 8, 8, -6, -3, J); b(-1, 1, 9, 9, -5, -3, NT_OURO); b(-2, 2, 10, 10, -6, -3, J); }), tor => vX(tor, [0, 0, 0], NT_I)];   // saco nas costas
function natalNoelCorre(n, R, d) {   // correndo a d metros do começo do caminho R
  const L = NTP.rotaL, p = caudAt(R, d), a = caudAt(R, Math.max(0, d - 0.7)), b = caudAt(R, Math.min(L, d + 0.7)), w = d * 2.1, s = Math.sin(w), c = Math.cos(w); n.x = p.x; n.z = p.z; n.y = floorAt(p.x, p.z); n.base = Math.atan2(b.z - a.z, b.x - a.x);
  n.pose = { y: 12 + Math.abs(c) * 0.9, lean: 0.16, hy: 0, legs: [[s * 0.85, 0.25 + Math.max(0, c) * 1.2, 0], [-s * 0.85, 0.25 + Math.max(0, -c) * 1.2, 0]], arms: [[-s * 0.9, 1.4, 0.08], [s * 0.35 + 1.2, 1.6, 0.05]], extra: [NT_SACO()] };
}
// ---- Papai Noel na partida: acena, corre com o saco nas costas, sobe no trenó e vai embora ----
const NTP_FALA = { tchau: ['Acabou o Natal, pessoal! Vou buscar as renas no Parque de Exposições. Vem comigo!'], corre: ['Ufa! Correr de chinelo não é fácil!', 'Bora, que as renas estão me esperando!'], sobe: ['Tudo pronto! Segura aí, renas!'], voa: ['Ho, ho, ho! Tchau, Morada da Colina! Até o ano que vem!'] };
function natalNoelParte(T, t, F) {   // F: frame do trenó
  const n = NTP.noel; if (!n) return; const fala = k => ntFala(n, NTP_FALA[k]); n.T = null; n.longe = true; n.r = 14;
  const saco = NT_SACO(), L = NTP.rotaL, d = Math.min(L, Math.max(0, (T - NTP_T.corre) * NTP_T.vel)), senta = { y: 1, twist: 0, legs: [[1.45, 1.35, 0], [1.45, 1.35, 0]] };
  if (T < NTP_T.corre) { fala('tchau'); n.pose = { arms: [[0.4, 1.2, 0.1], [2.6, 0.4, 0.3 + Math.sin(t * 8) * 0.35, 0]], extra: [saco] }; return; }
  if (d < L) { fala('corre'); natalNoelCorre(n, NTP_CAM, d); return; }
  const f = sm01((T - NTP_T.sobe) / 2), S0 = [8, NTP.chao, -713]; if (f <= 0) { fala('sobe'); n.x = S0[0]; n.z = S0[2]; n.y = S0[1]; n.base = -0.9; n.pose = { arms: [[2.6, 0.4, 0.3 + Math.sin(t * 8) * 0.35, 0], [0.4, 1.2, 0.1]], extra: [saco] }; return; }
  const as = P(F, -0.28, 0.98, 0), o = [0, 1, 2].map(i => S0[i] + (as[i] - S0[i]) * f); if (f < 1) o[1] += Math.sin(f * Math.PI) * 0.7;
  n.x = o[0]; n.y = o[1]; n.z = o[2]; n.T = { o, ax: F.ax, ay: F.ay, az: F.az }; const ac = T > NTP_T.parte - 7 && T < NTP_T.parte - 1.5 || T > NTP_T.parte + 9, voa = T >= NTP_T.parte; if (voa) n.r = 75; fala(voa ? 'voa' : 'sobe');
  n.pose = Object.assign({ extra: [], arms: [[1.15 + Math.sin(t * 5) * 0.08, 0.5, 0.05], ac ? [2.7, 0.3, 0.3 + Math.sin(t * 7) * 0.35, 0] : [1.15 + Math.sin(t * 5) * 0.08, 0.5, 0.05]] }, senta);
}
const NTP_AVISO = [[-600, '🎅 FALTAM 10 MINUTOS!', 'À meia-noite o Papai Noel parte de trenó, no Parque de Exposições.'], [0, '🎅 O PAPAI NOEL VAI PARTIR!', 'Ele está correndo para o Parque de Exposições. Siga o velhinho!'], [NTP_T.solta, '🦌 AS RENAS SAÍRAM DO CERCADO!', 'Elas vão se arrumar no trenó, entre os ônibus e o telão.'], [NTP_T.parte, '🛷 HO, HO, HO! LÁ VAI ELE!', 'Olhe para o céu: ele vai passar por cima do bairro!']];
const NTP_NOMES = ['Corredora', 'Dançarina', 'Empinadora', 'Raposa', 'Cometa', 'Cupido', 'Trovão', 'Relâmpago'];
function natalMontaTreno() {   // junto com o natalMonta: cochos das renas, palha no trenó, luz e recados
  NTP.chao = floorAt(NTP_X, NTP_Z) + 0.02; NTP.noel = NATAL.gente.find(n => n.draw === natalNoel) || null; NTP.casa = NTP.noel && { x: NTP.noel.x, y: NTP.noel.y, z: NTP.noel.z, base: NTP.noel.base, r: NTP.noel.r, says: NTP.noel.says };
  const Ts = natalCerca(), MD = hex('#7d5230'), MD2 = hex('#5f3d22');
  if (Ts) for (const u of NTP_COCHO) { const T = yawChild(Ts, u, 0, 0, 0), q = natalB('solido', T.o[0], T.o[2]);   // cocho de madeira com capim, cenoura e milho
    for (const a of [-0.8, 0.8]) for (const b of [-0.45, 0.45]) box(q, T, a - 0.05, a + 0.05, 0, 0.3, b - 0.05, b + 0.05, MD2, MD2); box(q, T, -0.95, 0.95, 0.25, 0.32, -0.6, 0.6, MD, MD2); for (const s of [-1, 1]) { box(q, T, -0.95, 0.95, 0.32, 0.52, s * 0.6 - 0.04, s * 0.6 + 0.04, MD, MD2); box(q, T, s * 0.93 - 0.04, s * 0.93 + 0.04, 0.32, 0.52, -0.6, 0.6, MD, MD2); }
    ntCubos(q, T, 0, 0.32, 0, 0, 0.06, g => { g.b(-14, 14, 0, 1, -8, 8, ntMix('#9bb04a', '#b9b45a', '#8aa040', '#c9b765')); for (let k = 0; k < 46; k++) { const x = Math.floor(ntR(k) * 27) - 13, z = Math.floor(ntR(k + 60) * 15) - 7, c = k % 4 === 0; g.b(x, x + (c ? 2 : 0), 2, 2, z, z, c ? hex('#ef7f2a') : k % 4 === 1 ? hex('#f2cb4a') : hex('#a9bc52')); if (c) g.p(x - 1, 2, z, hex('#3f9a45')); } });
    NATAL.col.push([T.o[0], T.o[2], 0.8]); }
  const TF = frame(NTP_X, NTP.chao, NTP_Z, 0), E = natalB('enfeite', NTP_X, NTP_Z);
  for (let k = 0; k < 70; k++) { const q = yawChild(TF, (ntR(k) - 0.45) * 5, 0, (ntR(k + 99) - 0.5) * 3.4, ntR(k + 7) * 3), l = 0.08 + ntR(k + 31) * 0.12; box(E, q, -l, l, 0, 0.025, -0.012, 0.012, k % 2 ? hex('#e8cc82') : hex('#c4a050'), hex('#c4a050')); }
  NATAL.luz.push(NTP.luz = { w: 0.7, x: NTP_X + 2, z: NTP_Z, q: [NTP_X + 2, NTP.chao + 3.4, NTP_Z] });
  const nota = (x, y, z, r, says) => { const n = { name: '', style: 'note', look: 0, r, k: -1, x, y, z, base: 0, says }; NATAL.gente.push(n); return n; };
  NTP.nTreno = nota(NTP_X, NTP.chao + 1.2, NTP_Z, 4.2, ['O trenó do Papai Noel, estacionado sem multa entre os ônibus e o telão.', 'No saco tem bola, pipa e ursinho. O resto ele já entregou!', 'Placa NOEL 25. Na virada do dia 25 para o 26, à meia-noite, ele decola daqui.']);
  if (NTP.casa) NTP.nVazio = nota(NTP.casa.x, NTP.casa.y + 0.6, NTP.casa.z, 5, ['Guarda-sol, cadeira de praia e ventilador: tudo pronto para o Papai Noel.', 'Ele chega de trenó no dia 24, ao meio-dia, lá no Parque de Exposições!']);
  NTP.nota = nota(0, -99, 0, 2.6, ['']); NTP.renaPerto = -1;
}
function natalPartidaFrame(B, t, jogando) {   // antes da gente do Natal, a cada quadro
  const T = natalPartT(), sec = nowMs() / 1000, V = natalVoo(), ce = CAM_EYE || [player.x, 0, player.z], longe = LITE ? 120 : 230, d = V.d(T - NTP_T.parte), parte = T >= NTP_T.parte, foi = T >= V.fim; NTP.mov = [];
  const C = natalChegT(), VC = natalVooCheg(), cheg = C < natalChegDur(), vem = C >= 0 && C < VC.pousa, voa = parte || vem, fora = foi || C < 0, dc0 = VC.d(C);   // cheg: dia 24, ainda chegando (24d)
  const F = parte ? natalPonto(d) : vem ? natalPonto(dc0, VC) : frame(NTP_X, NTP.chao, NTP_Z, 0);
  { const L = NTP.luz, q = P(F, voa ? 4.5 : 2, 3.4, voa ? 1.5 : 0); L.x = !fora && (!voa || (vem ? VC.Ls - dc0 : d) < 160) ? q[0] : 1e6; L.z = q[2]; L.q = q; }   // a luz dos lampiões acompanha o trenó na decolagem e no pouso (lá no alto sai, para não apagar um poste da rua)
  if (T >= 0) natalNoelParte(T, t, F); else if (cheg) natalNoelChega(C, t, F); else natalNoelCasa(); if (NTP.noel) NTP.noel.some = fora; NTP.nTreno.r = T >= NTP_T.sobe || C < VC.pousa ? 0 : 4.2; if (NTP.nVazio) NTP.nVazio.r = C < 0 ? 5 : 0;
  if (jogando) natalChegAvisos(C, F);
  if (jogando) { for (const [q, a, b] of NTP_AVISO) if (NTP.ant !== null && NTP.ant < q && T >= q && T - q < 3) natalFaixa(a, b);
    if (NTP.ant !== null && NTP.ant < NTP_T.parte - 5 && T >= NTP_T.parte - 5 && T < NTP_T.parte) floatTxt(F.o[0], F.o[1] + 3, F.o[2], 'HO! HO! HO!', 4);
    if (NTP.ant !== null && NTP.ant < V.fim && foi && T < V.fim + 3) natalFaixa('✨ ATÉ O ANO QUE VEM! ✨', 'O Papai Noel sumiu no céu. Feliz Ano-Novo!'); }
  NTP.ant = T;
  let perto = null, pd = 2.6, guizo = 0, onde = null; const arreio = [[], []];
  if (!fora) for (let i = 0; i < 8; i++) { const r = natalRenaEm(i, T, sec); if (!r) continue; const o = r.F.o, dc = Math.hypot(o[0] - ce[0], o[2] - ce[2]), dp = Math.hypot(o[0] - player.x, o[2] - player.z);
    if (r.arreada) arreio[i % 2][i >> 1] = P(r.F, 0.3, 1.0, 0); if (r.anda || r.voo) guizo++; if (!onde || dp < onde[1]) onde = [o, dp];
    if (!voa) { NTP.mov.push([o[0], o[2], 0.55]); const c = P(r.F, 0.6, 0, 0); NTP.mov.push([c[0], c[2], 0.35]); if (dp < pd) { pd = dp; perto = [i, o]; } if (dp < 30) footMark(o[0], o[1], o[2], o[1]); }
    if (voa || dc < longe) natalRena(B, r.F, i, r); }
  if (!voa && !fora) for (const u of [-0.9, 0, 0.9]) NTP.mov.push([NTP_X + u, NTP_Z, 0.75]);
  if (!fora && (voa || Math.hypot(F.o[0] - ce[0], F.o[2] - ce[2]) < longe * 1.4)) { natalTreno(B, F);
    for (const s of [0, 1]) { let a = P(F, 0.95, 0.95, s ? 0.4 : -0.4); if ((T > NTP_T.sobe + 2 || C < VC.pousa + NTC.desce) && arreio[s][3]) beam(B, P(F, 0.12, 1.42, s ? 0.2 : -0.2), P(F, 1.02, 1.42, s ? 0.3 : -0.3), 0.02, hex('#5f3d22')); for (let k = 3; k >= 0; k--) if (arreio[s][k]) { beam(B, a, arreio[s][k], 0.028, hex('#5f3d22')); a = arreio[s][k]; } } }
  if (perto) { const [i, o] = perto, n = NTP.nota; n.x = o[0]; n.y = o[1] + 1.1; n.z = o[2]; n.r = 3; if (NTP.renaPerto !== i) { NTP.renaPerto = i; n.k = -1; n.falaT = -99; n.says = ['Essa é a rena ' + NTP_NOMES[i] + '.', ['Ela estranhou o calor, mas adorou o capim daqui.', 'Rena também gosta de cenoura e de milho.', 'Ela fez amizade com os cavalos do parque.', 'Descansando: ainda falta a volta para casa!'][i % 4]]; } } else { NTP.nota.r = 0; NTP.renaPerto = -1; }
  if (parte || C >= 0 && C < VC.pousa + 4) {   // rastro de luz dourada atrás do trenó e o brilho em que ele some (ou aparece, na chegada)
    const PS = 0.045, W_ = parte ? V : VC, tv = parte ? T - NTP_T.parte : C, cub = (p, s, c) => box(B, frame(p[0], p[1], p[2], 0), -s, s, -s, s, -s, s, c, c, F_GLOW, true);
    for (let k = Math.floor(tv / PS) - (LITE ? 40 : 80); k <= tv / PS; k++) { if (k < 0) continue; const e = tv - k * PS, dk = W_.d(k * PS), r = j => srand(k, 700 + j) - 0.5; if (parte ? dk > V.L || dk < 12 : dk > VC.Ls - 12) continue; const Q = natalPonto(dk, W_), vida = 1 - e / (81 * PS); if (vida <= 0) continue;
      cub([Q.o[0] + r(1) * (1 + e), Q.o[1] + 0.3 + r(2) * (1 + e) - e * e * 0.35, Q.o[2] + r(3) * (1 + e)], (0.07 + Q.o[1] * 0.0011) * vida, k % 3 ? NT_OURO : k % 2 ? NT_BRANCO : hex('#ffe2a0')); }
    const e = parte ? T - V.fim : C - 0.6; if (e > -0.6 && e < 4) { const q = natalPonto(parte ? V.L : 0, W_).o, R = 26 * Math.sin(Math.min(1, (e + 0.6) / 4.6) * Math.PI); for (const D of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (let k = -6; k <= 6; k++) { const f = k / 6; cub([0, 1, 2].map(j => q[j] + D[j] * f * R), R * 0.075 * (1.15 - Math.abs(f)), Math.abs(k) < 2 ? NT_BRANCO : NT_OURO); } } }
  if (guizo && onde && onde[1] < 130 && natalSom()) { const k = Math.floor(sec / 0.27); if (k !== NTP.sino) { NTP.sino = k; const o = onde[0], out = ambAt(Math.hypot(onde[1], o[1] - LIS.y), ambPanOf(o[0], o[2], o[1]), 0.55), t0 = AMB.ac.currentTime + 0.02; for (const f of [2350, 3120, 4180]) tone(t0 + Math.random() * 0.03, 0.16, [f * (0.98 + Math.random() * 0.04)], 0.05, out, { at: 0.003 }); } }   // guizos
}
