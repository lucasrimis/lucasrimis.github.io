// ================= a chegada do Papai Noel: todo ano, dia 24/12 ao meio-dia (horário de Brasília) =================
// C = segundos desde o meio-dia do dia 24 (igual para todos). Ele surge num brilho no céu, passa por cima do bairro e pousa no Parque de Exposições;
// desce do trenó e corre até o Parque Colina, enquanto as renas se soltam e vão para o cercado. Antes disso o bairro já está enfeitado, mas sem ele, sem renas e sem trenó.
// Para ver fora da data: ?natal=chegada (começa 8 s depois de entrar no jogo). Testes: window.__natalCheg = C (parado naquele segundo).
const NTC = { voo: null, ant: null, desce: 4, corre: 9, solta: 13, passo: 1.6 };   // desce, corre e solta: segundos depois do pouso
const NTC_VOO = [[470, 330, -60], [360, 235, -130], [250, 140, -200], [165, 78, -275], [95, 56, -350], [15, 54, -420], [-75, 56, -490], [-150, 54, -575], [-172, 44, -660], [-128, 26, -712], [-72, 12, NTP_Z], [-34, 3.5, NTP_Z], [-12, 0, NTP_Z], [NTP_X, 0, NTP_Z], [NTP_X + 16, 0, NTP_Z]];   // x, altura, z; o último trecho é só para as renas, que vão na frente
const NTC_CAM = NTP_CAM.slice().reverse();
function natalVooCheg() {   // o contrário da decolagem: vem a 25 m/s e freia até parar no lugar do trenó
  if (NTC.voo) return NTC.voo; const V = natalCurva(NTC_VOO), Ls = V.cum[(NTC_VOO.length - 2) * 24], v = 25, A = 4, tA = v / A, dA = v * v / (2 * A), pousa = tA + (Ls - dA) / v;
  return NTC.voo = Object.assign(V, { Ls, pousa, d: t => { const f = pousa - t; return f <= 0 ? Ls : Math.max(0, Ls - (f < tA ? A * f * f / 2 : dA + (f - tA) * v)); } });
}
function natalChegT() {
  if (window.__natalCheg !== undefined) return window.__natalCheg;
  if (NATAL_URL === 'chegada') { if (!NTP.t0) { if (document.getElementById('lobby').style.display !== 'none') return -1e6; NTP.t0 = nowMs() + 8000; } return (nowMs() - NTP.t0) / 1000; }
  if (NATAL_URL || window.__natal !== undefined || window.__natalPart !== undefined) return 1e6;
  const now = nowMs(); return (now - Date.UTC(new Date(now - 3 * 3600e3).getUTCFullYear(), 11, 24, 15)) / 1000;
}
const natalChegou = () => natalChegT() >= natalVooCheg().pousa;
const ntcSolta = i => natalVooCheg().pousa + NTC.solta + (7 - i) * NTC.passo;   // as de trás, junto do trenó, saem primeiro e vão para o fundo do cercado
const NTC_ZONA = [14, 3, -6, -16];
function natalRenaCheg(i, C, sec) {   // a rena i no segundo C da chegada (depois de entrar no cercado: null, e vale a rotina)
  const V = natalVooCheg(), lado = i % 2 ? 1 : -1, sx = NTP_X + natalAntes(i), sz = NTP_Z + lado * 0.62; if (C < 0) return null;
  if (C < V.pousa) { const d = V.d(C), falta = V.Ls - d, F = natalPonto(d + natalAntes(i), V); F.o = P(F, 0, 0, lado * 0.62); return { F, am: Math.min(1, falta / 18), ph: d * 0.42 + i * 0.5, pesc: 0.6 + Math.min(1, falta / 40) * 0.25, voo: true, arreada: true }; }
  const Ts = natalCerca(), sai = ntcSolta(i); if (C < sai || !Ts) return { F: frame(sx, NTP.chao, sz, 0), am: 0, ph: 0, pesc: 0.6 + Math.sin(sec * 0.9 + i) * 0.08, yaw: Math.sin(sec * 0.6 + i * 2) * 0.25 * Math.min(1, (C - V.pousa) / 2), arreada: true };
  const w = (u, v) => { const p = P(Ts, u, 0, v); return [p[0], p[2]]; }, rota = (u, v) => { const R = [[sx, sz], [sx + 0.9, NTP_Z + lado * 1.6], [sx + 0.2, NTP_Z + lado * 2.9], [sx - 2.5, NTP_Z + lado * 3.4], w(27, lado * 0.9), w(20, lado * 0.8)]; if (u < 15) R.push(w(16, lado * 2.4)); if (u < 12) R.push(w(u + 3, lado * 2.4)); R.push(w(u, v)); let L = 0; for (let k = 1; k < R.length; k++) L += Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]); return { R, L }; };
  const dur = rota(NTC_ZONA[i >> 1], lado * 3).L / NTP_T.trote, e = C - sai, dir = (R, L, d) => { const a = caudAt(R, Math.max(0, d - 0.8)), b = caudAt(R, Math.min(L, d + 0.8)); return Math.atan2(b.z - a.z, b.x - a.x); };
  if (e >= dur + 1.5) return null;
  const q = natalRenaCerca(i, sec - e + dur), { R, L } = rota(q.u, q.v);   // chega ao ponto da rotina no segundo certo
  if (e >= dur) { const g = natalRenaCerca(i, sec), F = yawChild(Ts, g.u, 0.02, g.v, g.h), h1 = Math.atan2(F.ax[2], F.ax[0]), h0 = dir(R, L, L); return Object.assign(g, { F: frame(F.o[0], F.o[1], F.o[2], h0 + gadoAngD(h0, h1) * sm01((e - dur) / 1.5)), am: Math.max(g.am, 0.3 * (1 - (e - dur) / 1.5)), ph: g.am ? g.ph : e * 5 }); }
  const d = L * e / dur, p = caudAt(R, d), h = dir(R, L, d); return { F: frame(p.x, floorAt(p.x, p.z) + 0.02, p.z, gadoAngD(0, h) * Math.min(1, e / 0.9)), am: 0.95 * Math.min(1, e / 0.5), ph: d * 2.6, pesc: 0.7, anda: true };
}
const NTC_FALA = { voa: ['Ho, ho, ho! Cheguei, Morada da Colina!'], desce: ['Que calorão! Podem ir pro cercado, renas, que tem capim fresquinho!'], corre: ['Tô indo pro Parque Colina! A ceia já está na mesa!', 'De chinelo eu chego lá rapidinho!'] };
const natalChegDur = () => Math.max(natalVooCheg().pousa + NTC.corre + NTP.rotaL / NTP_T.vel, ntcSolta(0) + 30) + 1.2;
function natalNoelChega(C, t, F) {   // Papai Noel na chegada: acena do trenó, desce e corre com o saco até o guarda-sol
  const n = NTP.noel, V = natalVooCheg(), S0 = [8, NTP.chao, -713]; if (!n || C < 0) return; n.T = null; n.longe = true; n.r = 14;
  const e = C - V.pousa, f = sm01((e - NTC.desce) / 2), d = (e - NTC.corre) * NTP_T.vel;
  if (f < 1) { const as = P(F, -0.28, 0.98, 0), o = [0, 1, 2].map(i => as[i] + (S0[i] - as[i]) * f); if (f > 0) o[1] += Math.sin(f * Math.PI) * 0.7;
    n.x = o[0]; n.y = o[1]; n.z = o[2]; n.base = 0; n.T = { o, ax: F.ax, ay: F.ay, az: F.az }; n.r = e < 0 ? 75 : 14; ntFala(n, e < 0 ? NTC_FALA.voa : NTC_FALA.desce);
    n.pose = { extra: [], y: 1, twist: 0, legs: [[1.45, 1.35, 0], [1.45, 1.35, 0]], arms: [[1.15 + Math.sin(t * 5) * 0.08, 0.5, 0.05], [2.7, 0.3, 0.3 + Math.sin(t * 7) * 0.35, 0]] }; return; }
  if (d <= 0) { ntFala(n, NTC_FALA.desce); n.x = S0[0]; n.y = S0[1]; n.z = S0[2]; n.base = -0.9; n.pose = { arms: [[0.4, 1.2, 0.1], [2.6, 0.4, 0.3 + Math.sin(t * 8) * 0.35, 0]], extra: [NT_SACO()] }; return; }
  if (d < NTP.rotaL) { ntFala(n, NTC_FALA.corre); natalNoelCorre(n, NTC_CAM, d); return; }
  const a = caudAt(NTC_CAM, NTP.rotaL - 0.7), b = caudAt(NTC_CAM, NTP.rotaL), h = Math.atan2(b.z - a.z, b.x - a.x), g = sm01((d - NTP.rotaL) / NTP_T.vel); natalNoelCasa(); n.base = h + gadoAngD(h, NTP.casa.base) * g;   // chegou: vira para a rua e pega o coco
}
function natalNoelCasa() {   // Papai Noel no lugar de sempre, debaixo do guarda-sol
  const n = NTP.noel, c = NTP.casa; if (!n) return; n.x = c.x; n.y = c.y; n.z = c.z; n.base = c.base; n.r = c.r; n.T = null; n.longe = false; n.pose = null; ntFala(n, c.says);
}
function natalChegAvisos(C, F) {   // recados na tela, uma vez cada
  const V = natalVooCheg(), A = NTC.ant; NTC.ant = C; if (A === null) return;
  for (const [q, a, b] of [[-600, '🎅 FALTAM 10 MINUTOS!', 'Ao meio-dia o Papai Noel chega de trenó, no Parque de Exposições.'], [0, '🛷 LÁ VEM O PAPAI NOEL!', 'Olhe para o céu: ele vai pousar no Parque de Exposições!'], [V.pousa + 0.5, '🎅 O PAPAI NOEL CHEGOU!', 'O trenó pousou entre os ônibus e o telão.'],
    [ntcSolta(7), '🦌 AS RENAS VÃO DESCANSAR!', 'Elas vão para o cercado, e o Papai Noel vai para o Parque Colina.'], [V.pousa + NTC.corre + NTP.rotaL / NTP_T.vel, '🎄 FELIZ NATAL! 🎄', 'O Papai Noel já está no Parque Colina. Vai lá falar com ele!']]) if (A < q && C >= q && C - q < 3) natalFaixa(a, b);
  if (A < V.pousa - 5 && C >= V.pousa - 5 && C < V.pousa) floatTxt(F.o[0], F.o[1] + 3, F.o[2], 'HO! HO! HO!', 5);
}
window.__natalTreno = { NTP, NTP_T, voo: natalVoo, ponto: natalPonto, renaEm: natalRenaEm, cam: NTP_CAM, vooCheg: natalVooCheg, durCheg: natalChegDur, NTC };
