// ================= ônibus junto no online (pedido do Lucas): um chama, quem está no ponto aceita, e todos vão no MESMO ônibus =================
// Cada jogador publica um texto curto em `bu` (campo extra do próprio jogador, aceito pelas regras do Firebase como estão):
//   c|ponto|id        chamei e estou esperando respostas          a|quem|id  aceitei ir com essa pessoa     n|quem|id  não vou
//   g|ponto|id|T0[|s] meu ônibus saiu na hora T0 (s: pulei)       h|ponto|id|T0  meu ônibus chegando no destino
// Todos calculam o ônibus pela hora do servidor (T0): ninguém transmite a posição dele, e quem só está olhando vê um ônibus só (BJ.fant).
const BJ = { c: null, a: null, nao: new Set(), fant: new Map(), ui: null, uiT: '', tr: false, nT: 0 };
const BJ_PERTO = 12, BJ_ESPERA = 20000;   // metros do ponto para ser convidado; ms esperando respostas
const bjNet = () => window.__net && window.__net.online && !(window.__hunt && window.__hunt.active()) ? window.__net : null;
const bjAgora = () => Date.now() + ((window.__net && window.__net.offset) || 0);
const bjMeu = () => window.__net.uid;
const bjNome = u => ((window.__net.others.get(u) || {}).n) || 'alguém';
function bjPoe(s) { if (BUS.bu !== s) { BUS.bu = s; if (window.__net) window.__net.force = true; } }
function bjLe(o) {   // lê a chamada/viagem de outro jogador; texto estranho ou hora absurda não vale
  const m = o && !o.stale && /^([cgh])\|(\d{1,2})\|(\d{13})(?:\|(\d{13}))?(\|s)?$/.exec(o.bu || ''); if (!m) return null;
  const st = BUS_STOPS[+m[2]], T0 = +(m[4] || 0), now = bjAgora(); if (!st || (m[1] !== 'c' && Math.abs(now - T0) > 90000) || (m[1] === 'c' && Math.abs(now - +m[3]) > 60000)) return null;
  return { f: m[1], i: +m[2], st, id: m[3], T0, s: !!m[5] }; }
function bjGrupo(h, id) {   // quem vai no ônibus de h: ele primeiro, depois os outros em ordem fixa (igual para todo mundo)
  const L = []; if (window.__net) { for (const [u, o] of window.__net.others) if (o.bu === 'a|' + h + '|' + id) L.push(u); if (BJ.a && BJ.a.h === h && BJ.a.id === id) L.push(bjMeu()); } return [h, ...L.sort()]; }
const bjFecha = (n, chega) => (chega ? 3.3 : n > 1 ? 4.7 : 3.4) + (n - 1) * 0.9;   // hora em que a porta fecha, contada da parada
function bjViagem(st, h, id, T0) { const Tr = busNova(st); if (!Tr) return false; Tr.g = { h, id, T0 }; Tr.clk = 0; BUS.trip = Tr; BJ.tr = true; if (player.sit) standUp(); return true; }
function bjParte(st, i, id, ms) { const T0 = Math.round(bjAgora() + ms); BJ.c = null; if (bjViagem(st, bjMeu(), id, T0)) bjPoe('g|' + i + '|' + id + '|' + T0); else bjPoe(''); }
const bjVizinhos = st => [...window.__net.others].filter(([, o]) => !o.stale && !o.ob && Math.hypot(o.x - st.x, o.z - st.z) < BJ_PERTO && !/^[gh]/.test(o.bu || '')).map(([u]) => u);
function bjNoPonto(st) {   // já existe chamada ou ônibus neste ponto? { h, L, entra }
  let r = null; for (const [h, o] of window.__net.others) { const L = bjLe(o); if (!L || L.st !== st || L.f === 'h') continue; const F = BJ.fant.get(h), entra = L.f === 'c' || !F || (F.ph === 'vem' && F.P.stop - F.s > 8); if (L.f === 'g' && F && F.ph === 'vai' && F.t > 3) continue; if (!r || (entra && !r.entra)) r = { h, L, entra }; } return r; }
function bjChama(st) {   // chamado pelo busGo quando se está online
  const E = bjNoPonto(st); if (E) { if (E.entra) bjAceita(E.h, E.L.id); return; }
  const id = String(Math.round(bjAgora())), i = BUS_STOPS.indexOf(st); if (!bjVizinhos(st).length) { bjParte(st, i, id, 300); return; }
  BJ.c = { st, i, id, ate: bjAgora() + BJ_ESPERA }; bjPoe('c|' + i + '|' + id); }
function bjAceita(h, id) { BJ.c = null; BJ.a = { h, id }; bjPoe('a|' + h + '|' + id); if (player.sit) standUp(); }
function bjSai(msg) { BJ.a = null; BJ.c = null; bjPoe(''); if (msg && CARA.toast) CARA.toast(msg, 3500); }
function bjTempo(V, passo) { const alvo = (bjAgora() - V.g.T0) / 1000; let n = 0; while (V.clk < alvo - 1e-4 && n++ < 1200) { const d = Math.min(1 / 60, alvo - V.clk); V.clk += d; if (passo(d) === false) return; } }   // anda até a hora certa, em passos pequenos: igual em aparelho rápido ou lento
function bjFantPasso(F, dt) {   // ônibus dos outros, visto de fora
  F.t += dt; const S = F.P.stop, pa = F.chega ? 'door2' : 'door1';
  if (F.ph === 'vem') { if (busAnda(F, S, 11, 2.5, dt)) { F.ph = 'para'; F.t = 0; F.v = 0; F.fe = bjFecha(bjGrupo(F.g.h, F.g.id).length, F.chega); } }
  else if (F.ph === 'para') { F[pa] = Math.max(0, Math.min(1, (F.t - 0.15) / 0.7)) * Math.max(0, Math.min(1, 1 - (F.t - F.fe) / 0.7)); if (F.t > F.fe + 0.9) { F.ph = 'vai'; F.t = 0; F[pa] = 0; } }
  else if (F.ph === 'vai') { F.v = Math.min(F.chega ? 10 : 13, F.v + 2.6 * dt); F.s += F.v * dt; if (F.t > (F.chega ? 6 : 11) || F.s >= F.P.len - 1) { F.ph = 'fim'; return false; } }
  F.wr = (F.wr || 0) + (F.v || 0) * dt / BUSG.WR; return true; }
function bjFantasmas(B) {
  BUS.fant = null; let bd = 1e9; const G = BUS.trip && BUS.trip.g;
  for (const [h, o] of window.__net.others) { const L = bjLe(o); let F = BJ.fant.get(h); const ch = L && L.f + L.id;
    if (!L || L.f === 'c' || (G && G.h === h && G.id === L.id)) { if (F) BJ.fant.delete(h); continue; }
    if (!F || F.ch !== ch) { const chega = L.f === 'h', ser = L.st.kind === 'serrinha', P = ser ? busSerrinhaRoute() : busRoute(L.st); if (!P) continue; F = { ch, chega, P, s: Math.max(0, P.stop - (chega ? 55 : 70)), v: chega ? 9 : 0, ph: 'vem', t: 0, clk: 0, g: { h, id: L.id, T0: L.T0 }, sign: ser === chega ? 'SERRINHA' : 'BAIRRO' }; BJ.fant.set(h, F); }
    if (F.ph === 'fim') continue; if (L.s && F.ph === 'vai') { F.ph = 'fim'; continue; } bjTempo(F, d => bjFantPasso(F, d)); if (F.ph === 'fim') continue;
    const q = busAt(F.P, F.s), d = Math.hypot(q[0] - player.x, q[1] - player.z); F.pos = [q[0], q[1]]; if (d > 300) continue; if (d < bd) { bd = d; BUS.fant = F; }
    const lig = F.ph === 'para' || (F.ph === 'vem' && F.P.stop - F.s < 30); busMesh(B, q[0], q[1], q[2], F.sign, { door1: F.door1, door2: F.door2, wr: F.wr, brake: lig, blink: lig }); }
  for (const h of BJ.fant.keys()) if (!window.__net.others.has(h)) BJ.fant.delete(h); }
const bjDesenha = (u, o) => !/^[agh]\|/.test(o.bu || '');   // passageiro de um ônibus em grupo não vira outro ônibus (só versões antigas do jogo)
const bjAltura = (u, o) => { if (!o.ob) return 0; const m = /^a\|(.+)\|(\d+)$/.exec(o.bu || ''); return 1.3 + (m ? Math.max(0, bjGrupo(m[1], m[2]).indexOf(u)) * 0.5 : 0); };   // nomes de quem está dentro: um em cima do outro
function bjBotao(st) { const E = bjNet() && bjNoPonto(st); return !E ? null : E.entra ? '🚌 SUBIR NO ÔNIBUS DE ' + bjNome(E.h) : '🚌 ÔNIBUS SAINDO…'; }
function bjPainel(ui) {   // { txt, sim, nao, fs, fn } ou null
  BJ.ui = ui; const el = document.getElementById('busJunto'), k = ui ? ui.txt + '|' + ui.sim + '|' + ui.nao : ''; if (k === BJ.uiT) return; BJ.uiT = k; el.style.display = ui ? '' : 'none'; if (!ui) return;
  const [t, s, n] = [el.querySelector('p'), document.getElementById('bjSim'), document.getElementById('bjNao')]; t.textContent = ui.txt; s.textContent = ui.sim || ''; s.style.display = ui.sim ? '' : 'none'; n.textContent = ui.nao; }
function bjTecla() { if (!BJ.ui || !BJ.ui.fs) return false; BJ.ui.fs(); return true; }
function bjFrame(B) {
  const N = bjNet(); if (BJ.tr && !BUS.trip) { BJ.tr = false; bjSai(); }
  if (!N) { if (BJ.c || BJ.a || BUS.bu) { BJ.c = BJ.a = null; bjPoe(''); } BJ.fant.clear(); BUS.fant = null; bjPainel(null); return; }
  bjFantasmas(B); const Tr = BUS.trip, now = bjAgora();
  if (Tr) { bjPainel(null); if (Tr.g && Tr.g.h !== bjMeu()) { const L = bjLe(N.others.get(Tr.g.h)); if (L && L.id === Tr.g.id && L.s) Tr.skip = true; } return; }
  if (BJ.c) {   // chamei: esperando as respostas
    const C = BJ.c, eu = bjMeu(); if (player.car || Math.hypot(player.x - C.st.x, player.z - C.st.z) > BJ_PERTO) { bjSai('Você saiu do ponto: chamada cancelada.'); return; }
    for (const [h, o] of N.others) { const L = bjLe(o); if (L && L.st === C.st && (L.f === 'g' || (L.f === 'c' && (L.id < C.id || (L.id === C.id && h < eu))))) { bjAceita(h, L.id); return; } }   // dois chamaram ao mesmo tempo: vale o primeiro
    const r = u => { const b = (N.others.get(u) || {}).bu; return b === 'a|' + eu + '|' + C.id ? '✓' : b === 'n|' + eu + '|' + C.id ? '✗' : '…'; }, V = [...new Set([...bjGrupo(eu, C.id).slice(1), ...bjVizinhos(C.st)])], vai = () => bjParte(C.st, C.i, C.id, 900);
    if (now > C.ate || !V.some(u => r(u) === '…')) { vai(); return; }
    bjPainel({ txt: 'Convite enviado (' + Math.ceil((C.ate - now) / 1000) + ' s): ' + V.map(u => bjNome(u) + ' ' + r(u)).join(' · '), sim: 'IR AGORA', nao: 'CANCELAR', fs: vai, fn: () => bjSai() }); return; }
  if (BJ.a) {   // aceitei: esperando o ônibus sair
    const { h, id } = BJ.a, L = bjLe(N.others.get(h)); if (!L || L.id !== id || L.f === 'h') { bjSai('A viagem foi cancelada.'); return; }
    if (Math.hypot(player.x - L.st.x, player.z - L.st.z) > 25) { bjSai('Você se afastou do ponto e ficou fora da viagem.'); return; }
    if (L.f === 'g') { bjViagem(L.st, h, id, L.T0); bjPainel(null); return; }
    bjPainel({ txt: 'Você vai no ônibus com ' + bjNome(h) + '. Esperando os outros…', sim: '', nao: 'DESISTIR', fs: null, fn: () => bjSai() }); return; }
  if (/^n/.test(BUS.bu || '') && performance.now() > BJ.nT) bjPoe('');
  for (const [h, o] of N.others) {   // alguém chamou no ponto em que estou
    const L = bjLe(o); if (!L || L.f === 'h' || BJ.nao.has(h + L.id) || Math.hypot(player.x - L.st.x, player.z - L.st.z) > BJ_PERTO) continue; const F = BJ.fant.get(h); if (L.f === 'g' && (!F || F.ph !== 'vem' || F.P.stop - F.s < 8)) continue;
    bjPainel({ txt: '🚌 ' + bjNome(h) + ' chamou o ônibus para ' + (L.st.kind === 'bairro' ? 'a Serrinha' : 'o bairro') + '. Quer ir junto?', sim: 'VOU JUNTO', nao: 'AGORA NÃO', fs: () => bjAceita(h, L.id), fn: () => { BJ.nao.add(h + L.id); bjPoe('n|' + h + '|' + L.id); BJ.nT = performance.now() + 20000; } }); return; }
  bjPainel(null); }
for (const [id, k] of [['bjSim', 'fs'], ['bjNao', 'fn']]) { const b = document.getElementById(id); b.addEventListener('click', e => { e.stopPropagation(); b.blur(); if (BJ.ui && BJ.ui[k]) BJ.ui[k](); }); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
window.__bj = BJ;
