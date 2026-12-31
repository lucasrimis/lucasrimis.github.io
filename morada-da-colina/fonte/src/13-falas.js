// ---------------- labels ----------------
// ================= personagens mais espertos: falas com contexto, memória e reações =================
// Falas: dependem da hora, do tempo, do que o jogador já achou, de quem está por perto, se veio de ônibus ou de bicicleta
// e de quando ele viu a pessoa pela última vez (guardado no aparelho). Reações: respondem aos gestos, à campainha e à bicicleta rápida.
const NPCMEM = (() => { try { return JSON.parse(localStorage.getItem('mdc_npcmem') || '{}') || {}; } catch (e) { return {}; } })();
const npcMemSave = () => { try { localStorage.setItem('mdc_npcmem', JSON.stringify(NPCMEM)); } catch (e) {} };
const nomeDe = p => { const s = p === player ? (player.n || (window.__net && window.__net.nick && window.__net.nick.n) || '') : (p.n && p.n !== '?' ? p.n : ''); return s ? esc(String(s).slice(0, 16)) : ''; };
const pickL = a => a[Math.floor(Math.random() * a.length)];
function npcCtx() {
  const c = gameClock(), h = c.h, nome = nomeDe(player), others = (allPlayers() || []).filter(p => p !== player);
  let fotos = null; try { fotos = albumCounts(); } catch (e) {}
  return { h, day: c.day, nome, rain: WX.rain, wet: WX.wet, cloud: WX.cloud, bike: !!player.car, others,
    bus: player.busArr && performance.now() - player.busArr.t < 90000 ? player.busArr : null, fotos };
}
function saudacao(h) { return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
// primeira fala ao chegar perto (k = 0) e as próximas enquanto o jogador fica ali (k = 1, 2, 3)
function portelaLines(n) {
  const X = npcCtx(), nm = X.nome, vc = nm ? ', ' + nm : '', M = NPCMEM.portela || (NPCMEM.portela = {}), now = Date.now();
  const L = [];
  // 1) cumprimento, que depende da memória
  if (!M.n) L.push(`Opa${vc}! Prazer, eu sou o Portela, tomo conta da entrada do bairro. Qualquer coisa é só chamar!`);
  else if (M.day === X.day) L.push(pickL([`Você de novo por aqui${vc}!`, `Ué${vc}, esqueceu alguma coisa?`, `Tá rodando o bairro todo hoje, hein${vc}!`, `De novo${vc}? Tá gostando do bairro, né?`]));
  else if (now - (M.real || 0) > 3 * 864e5) L.push(`${saudacao(X.h)}${vc}! Sumiu, hein? Tava sentindo sua falta por aqui.`);
  else L.push(pickL([`${saudacao(X.h)}${vc}! Tudo tranquilo?`, `${saudacao(X.h)}${vc}! Como é que tá?`, `Opa, ${saudacao(X.h).toLowerCase()}${vc}!`]));
  M.n = (M.n || 0) + 1; M.day = X.day; M.real = now; npcMemSave();
  // 2) o que está acontecendo agora (mais importante primeiro)
  const C = [];
  if (natalOn()) C.push(pickL(['Feliz Natal! Já foi ver a árvore e a mesa da ceia lá no Parque Colina?', 'Tá um calorão pra usar esse gorro, mas é Natal, né?', 'A Folia de Reis tá tocando lá no presépio da igreja. Vai lá ver!', natalChegou() ? 'Vi o Papai Noel correndo por aí de bermuda e chinelo. Liberei a entrada na hora!' : 'O Papai Noel chega hoje ao meio-dia, de trenó, lá no Parque de Exposições. Já liberei a entrada!']));
  if (FESTA.id) C.push(pickL({ anonovo: ['Feliz Ano-Novo! A contagem regressiva é lá no Parque Colina, não perde!', 'Já pulou as sete ondas? Botaram uma piscina no parque, porque praia aqui não tem.', 'Vesti branco por baixo do uniforme. Dá sorte!'], carnaval: ['O Bloco da Colina passou aqui agorinha. Quase larguei a guarita pra ir atrás!', 'De noite tem desfile da escola de samba lá no Parque de Exposições!', 'Gostou do meu chapéu? No Carnaval até porteiro cai no samba.'], pascoa: ['Feliz Páscoa! Vi um coelho escondendo ovo pelas calçadas. Já achou algum?', 'Na frente da igreja fizeram um tapete de serragem colorida. Vai ver, tá lindo!', 'Achei um ovo aqui na guarita. Deixei lá, que é pra vocês procurarem!'] }[FESTA.id]));
  if (X.rain > 0.25) C.push(pickL(['Vixe, olha essa chuva! Vem pra debaixo da guarita.', 'Chuva boa pras plantas, ruim pra quem tá na rua, né?']));
  else if (X.wet > 0.3) C.push('Choveu, hein? Cuidado que a rua fica escorregando.');
  else if (X.cloud > 0.45) C.push('Tá com cara de que vai chover, viu?');
  if (X.bus) C.push(X.bus.ser ? 'Indo pra Serrinha? Aproveita que lá é bonito demais!' : 'Voltou da Serrinha? Lá o ar é outro, né?');
  if (X.bike) C.push(pickL(['Olha a bicicleta! Cuidado com os carros na avenida.', 'Essa bike aí tá inteira, hein? Cuida bem dela.']));
  if (X.h >= 5 && X.h < 7) C.push('Cedo assim já na rua? Eu também, o porteiro não dorme!');
  if (X.h >= 7 && X.h < 7.4) C.push('Daqui a pouquinho vou dar minha volta de bicicleta pelo bairro.');
  if (X.h >= 8 && X.h < 20.5 && X.h % 1 > 0.25 && X.h % 1 < 0.5) C.push('Já já é hora de mais uma volta de bicicleta.');
  if (X.h >= 20.5 && X.h < 22) C.push('Daqui a pouco eu entro na guarita pra ver minha novela.');
  if (X.h >= 11.5 && X.h < 13) C.push('Hora do almoço! Já comeu? Dizem que a padaria do Jorge tá com salgado quentinho.');
  if (X.fotos) { const f = X.fotos;
    if (f.ph + f.tp === 0) C.push('Já achou alguma foto da galera? Tem umas escondidas pelo bairro. Procura um brilho dourado no chão!');
    else if (f.ph + f.tp >= f.PH + f.TP) C.push('Achou todas as fotos e fitas? Você conhece o bairro melhor do que eu!');
    else C.push(pickL([`Já achou ${f.ph} foto${f.ph === 1 ? '' : 's'} e ${f.tp} fita${f.tp === 1 ? '' : 's'}? Faltam só ${f.PH + f.TP - f.ph - f.tp}!`, `${f.ph + f.tp} lembranças achadas já! Continua procurando que ainda tem mais.`])); }
  const perto = X.others.filter(p => Math.hypot(p.x - n.x, p.z - n.z) < 30 && nomeDe(p));
  if (perto.length) C.push(`Olha ${perto.length > 1 ? 'a galera' : 'o ' + nomeDe(perto[0])} aí também! Bairro movimentado hoje.`);
  else if (X.others.length >= 2) C.push(`Tem ${X.others.length + 1} pessoas andando pelo bairro agora. Tá movimentado!`);
  if (M.n > 8) C.push(pickL(['Você já é de casa! Daqui a pouco vou te dar a chave da guarita.', 'Já perdi a conta de quantas vezes você passou aqui!']));
  C.push(pickL(['O Caudinho tá procurando o Kiko de novo... vai dar confusão.', 'Cuidado ao atravessar a avenida, hein!', 'O cachorro tá dormindo na casinha, não acorda ele não.', 'Essa bicicleta aí do lado é minha, viu?', 'Aqui no bairro todo mundo se conhece.']));
  return L.concat(C.slice(0, 3));
}
function caudinhoLines(n) {
  const X = npcCtx(), nm = X.nome, L = [];
  if ((BASE_OF_3D[MY_CHAR] || MY_CHAR) === 'kiko') return ['KIKO!! Achei você! Vem cá que eu vou te pegar!', 'Não adianta correr, Kiko, eu conheço o bairro todo!'];
  const kk = X.others.find(p => p.k === 'kiko' || p.k === 'kiko3d' || /kiko/i.test(p.n || ''));
  if (kk) L.push('Peraí... o Kiko tá aqui no bairro?! Onde ele tá?');
  L.push(n.says && n.says[0] || 'Sabe onde está o Kiko?');
  if (natalOn()) L.push(pickL(['Hoje é Natal, então eu perdoo o Kiko. Mentira, não perdoo não.', 'Pedi pro Papai Noel me trazer o Kiko embrulhado pra presente.']));
  if (FESTA.id) L.push(pickL({ anonovo: ['Minha promessa de Ano-Novo? Pegar o Kiko!', 'Ano novo, Kiko velho. Continuo procurando.'], carnaval: ['Aposto que o Kiko tá fantasiado no meio do bloco!', 'Quem é aquele de máscara ali? É o Kiko?!'], pascoa: ['O Kiko comeu o meu ovo de Páscoa, eu tenho certeza!', 'Procurei ovo e procurei o Kiko. Só achei ovo.'] }[FESTA.id]));
  if (X.rain > 0.25) L.push('Nem essa chuva vai salvar o Kiko.');
  if (X.h >= 19 || X.h < 5) L.push('De noite esse Kiko some... mas uma hora ele aparece.');
  L.push(pickL([`Se você${nm ? ', ' + nm + ',' : ''} vir o Kiko, me avisa, hein!`, 'Ele roubou a lâmpada da casa do Rimis de novo, você acredita?', 'Eu tô calmo. Eu tô MUITO calmo.']));
  return L;
}
// ---- Caudinho x Kiko: quem entra no campinho como Kiko é perseguido; dois ou mais Kikos perto dele e ele desmaia de susto ----
const isKiko = p => (BASE_OF_3D[p === player ? MY_CHAR : p.k] || (p === player ? MY_CHAR : p.k)) === 'kiko';   // o Kiko 3D também é o Kiko
function inCampo(n, x, z, m) { const F = n.field, dx = x - F.T.o[0], dz = z - F.T.o[2], u = dx * F.T.ax[0] + dz * F.T.ax[2], v = dx * F.T.az[0] + dz * F.T.az[2]; m = m || 0; return u > F.u0 - m && u < F.u1 + m && v > F.v0 - m && v < F.v1 + m; }
function caudinhoUpdate(n, dt) {
  if (!n.field || !n.home || n.casaModo !== 'campo') return;   // indo/voltando de casa: o caudCasa cuida
  const now = performance.now() / 1000, S = n.cs || (n.cs = { st: 'idle', t: 0, cool: 0 }), kikos = allPlayers().filter(p => isKiko(p) && !p.onBus);
  const say = (txt, d) => { n.forceLine = txt; n.forceT = now + (d || 2.5); };
  if (n.forceLine && now > n.forceT) n.forceLine = null;
  const step = (tx, tz, sp) => { const dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz); if (d < 0.15) { n.cspd = 0; return d; }
    const a = Math.atan2(dz, dx); let da = a - n.base; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; n.base += Math.max(-dt * 8, Math.min(dt * 8, da));
    const k = Math.min(sp * dt, d);
    for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {   // desvia de poste, trave e cerca
      const aa = a + off + (off ? (n.side || 0) * 0 : 0), nx = n.x + Math.cos(aa) * k, nz = n.z + Math.sin(aa) * k;
      if (freeAt(nx, nz, 0.2) || Math.hypot(nx - n.home.x, nz - n.home.z) < 0.7 || (off === 0 && (n.stuck || 0) > 1.2)) { n.x = nx; n.z = nz; n.stuck = 0; break; }
      if (off === -1.8) n.stuck = (n.stuck || 0) + dt; }   // preso (cerca, árvore): depois de um tempo passa assim mesmo
    n.y = groundAt(n.x, n.z) + 0.02; n.cspd = sp; n.cph = (n.cph || 0) + k / 0.55 * Math.PI; return d; };
  // desmaio: dois ou mais Kikos perto (online)
  const perto = kikos.filter(p => Math.hypot(p.x - n.x, p.z - n.z) < 6);
  if (S.st !== 'medo' && S.st !== 'caido' && S.st !== 'levanta' && perto.length >= 2 && now > S.cool) { S.st = 'medo'; S.t = now; n.cspd = 0; say(pickL(['D-d-dois Kikos?!', 'NÃO! TEM MAIS DE UM KIKO!', 'Isso... isso não é possível...']), 1.6); }
  if (S.st === 'medo') { n.look = 0; const p = perto[0]; if (p) n.base = Math.atan2(p.z - n.z, p.x - n.x); if (now - S.t > 1.5) { S.st = 'caido'; S.t = now; say('💫 x_x', 7); } return; }
  if (S.st === 'caido') { if (now - S.t > 8) { S.st = 'levanta'; S.t = now; say('Ai... que pesadelo... sonhei com vários Kikos.', 3); } return; }
  if (S.st === 'levanta') { if (now - S.t > 1.0) { S.st = 'volta'; S.cool = now + 25; } return; }
  // perseguição: o Kiko mais perto dentro do campinho
  let alvo = null, ad = 1e9; for (const p of kikos) if (inCampo(n, p.x, p.z, 0.5)) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < ad) { ad = d; alvo = p; } }
  if (alvo && now > (S.chase || 0) && S.st !== 'pegou') {
    if (S.st !== 'corre') { S.st = 'corre'; say(pickL(['KIKOOO! Vem cá!', 'AGORA EU TE PEGO, KIKO!', 'Achei você, Kiko!']), 2.2); }
    const d = step(alvo.x, alvo.z, 6.4);
    if (d < 1.0) { S.st = 'pegou'; S.t = now; n.cspd = 0; say(pickL(['TE PEGUEI, KIKO! Cadê a lâmpada do Rimis?!', 'Peguei! Agora você vai ver!', 'Pegueeei!']), 2.6);
      if (alvo === player) { const a = Math.atan2(player.z - n.z, player.x - n.x); for (let k = 0; k < 6; k++) { const nx = player.x + Math.cos(a) * 0.4, nz = player.z + Math.sin(a) * 0.4; if (!freeAt(nx, nz, 0.3)) break; player.x = nx; player.z = nz; } player.jv = 4; } }
    return;
  }
  if (S.st === 'pegou') { n.cspd = 0; if (now - S.t > 2.6) { S.st = 'volta'; S.t = now; S.chase = now + 6; } return; }   // dá uns segundos de vantagem para o Kiko fugir
  if (S.st === 'corre') { S.st = 'volta'; say(pickL(['Volta aqui, covarde!', 'Fugiu de novo! Mas eu te pego, Kiko!', 'Corre, corre... uma hora você cansa!']), 2.6); S.t = now; }
  if (S.st === 'volta') { if (now - S.t < 1.2) { n.cspd = 0; return; } const d = step(n.home.x, n.home.z, 2.2); if (d < 0.2) { S.st = 'idle'; n.x = n.home.x; n.z = n.home.z; } return; }
  // parado: vira devagar para a posição de sempre
  let da = n.home.base - n.base; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; n.base += da * Math.min(1, dt * 2); n.cspd = 0;
}
// ---- Caudinho vai para casa: no pôr do sol (18h) sai do campinho, anda até a casa dele (do outro lado da rua do parque), o portão abre,
// ele entra, o portão fecha, a porta abre, ele entra e a porta fecha; volta às 10h. Com chuva: metade dos dias de chuva ele vai para casa
// (e volta quando a chuva passa), na outra metade fica no campinho de guarda-chuva. Tudo sai do relógio: todo mundo vê igual, sem rede.
const CAUD_VEL = 1.35;
function caudChuva(sec) {   // { chove, casa } neste segundo do relógio (mesma conta do tempo do jogo)
  if (typeof window.__rain === 'number') { const ch = window.__rain > 0.15; return { chove: ch, casa: ch && window.__caudChuva === 'casa', guarda: ch && window.__caudChuva !== 'casa' }; }
  const B = 12 * 60, blk = Math.floor(sec / B), f = sec / B - blk;
  if (wxHash(blk) > 0.1) return { chove: false, casa: false, guarda: false };
  const ch = f > 0.2 && f < 0.85, casa = wxHash(blk * 13 + 5) < 0.5;
  return { chove: ch, casa: ch && casa, guarda: ch && !casa };
}
function caudEmCasa(sec) { const h = horaDe(sec); return h >= 18 || h < 10 || caudChuva(sec).casa; }
function caudCaminho(n) {   // caminho (uma vez): do lugar dele no campinho até a frente do portão, desviando de cerca, poste e muro (A* numa grade de 0,5 m)
  const C = CASA_CAUD; if (C.rota !== undefined) return C.rota; C.rota = null;
  if (!C.gate || !C.door) return null;
  const G = C.gate, um = (G.u0 + G.u1) / 2, T = G.T, fora = P(T, um, 0, G.mv + 1.0), dentro = P(T, um, 0, G.mv - 0.9);
  const D = C.door, porta = P(D.F, D.du, 0, 0.75), sala = P(D.F, D.du, 0, -0.9);
  // dentro do parque: do lugar dele até o portãozinho da esquina do campo (Rua Quatro-A), pela grama, e sai para a calçada
  const PT = n.field.T, pq = (u, v) => { const p = P(PT, u, 0, v); return [p[0], p[2]]; };
  const parque = [[n.home.x, n.home.z], pq(10, 51.5), pq(8.2, 54.3), pq(5.9, 54.3), pq(3.2, 54.3)];
  const A = parque[parque.length - 1], Z = [fora[0], fora[2]], S = 0.5, x0 = Math.min(A[0], Z[0]) - 30, z0 = Math.min(A[1], Z[1]) - 30;
  const nx = Math.ceil((Math.max(A[0], Z[0]) + 30 - x0) / S), nz = Math.ceil((Math.max(A[1], Z[1]) + 30 - z0) / S);
  const id = (i, j) => j * nx + i, ok = new Int8Array(nx * nz).fill(-1), livre = (i, j) => { const k = id(i, j); if (ok[k] < 0) ok[k] = freeAt(x0 + i * S, z0 + j * S, 0.22) ? 1 : 0; return ok[k] === 1; };
  const si = Math.round((A[0] - x0) / S), sj = Math.round((A[1] - z0) / S), ti = Math.round((Z[0] - x0) / S), tj = Math.round((Z[1] - z0) / S);
  const g = new Float32Array(nx * nz).fill(1e9), de = new Int32Array(nx * nz).fill(-1), fe = new Uint8Array(nx * nz), open = [[0, id(si, sj)]]; g[id(si, sj)] = 0;
  const hcost = k => Math.hypot(k % nx - ti, Math.floor(k / nx) - tj);
  let achou = false, guard = 0;
  while (open.length && guard++ < 200000) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q;
    const [, k] = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (fe[k]) continue; fe[k] = 1;
    const i = k % nx, j = Math.floor(k / nx); if (i === ti && j === tj) { achou = true; break; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const kk = id(a, b); if (fe[kk]) continue; const perto = Math.hypot(a - si, b - sj) < 2 || Math.hypot(a - ti, b - tj) < 2; if (!perto && !livre(a, b)) continue;
      const c = g[k] + (di && dj ? 1.414 : 1); if (c < g[kk]) { g[kk] = c; de[kk] = k; open.push([c + hcost(kk), kk]); } } }
  if (!achou) { console.warn('Caudinho: sem caminho até a casa'); return null; }
  let pts = []; for (let k = id(ti, tj); k >= 0; k = de[k]) pts.push([x0 + (k % nx) * S, z0 + Math.floor(k / nx) * S]); pts.reverse(); pts[0] = A; pts[pts.length - 1] = Z;
  const vis = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0.25; t < L; t += 0.25) { const x = p[0] + (q[0] - p[0]) * t / L, z = p[1] + (q[1] - p[1]) * t / L; if (!freeAt(x, z, 0.22) && Math.hypot(x - A[0], z - A[1]) > 1 && Math.hypot(x - Z[0], z - Z[1]) > 1) return false; } return true; };
  const sim = parque.slice(0, -1).concat([pts[0]]); let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !vis(pts[i], pts[j])) j--; sim.push(pts[j]); i = j; }
  // roteiro de ida: anda até o portão, o portão abre, entra, o portão fecha, anda até a porta, a porta abre, entra, a porta fecha
  const len = p => { let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); return L; };
  const lote = [Z, [dentro[0], dentro[2]], [porta[0], porta[2]]];
  C.rota = { rua: sim, lote, entra: [[porta[0], porta[2]], [sala[0], sala[2]]], tR: len(sim) / CAUD_VEL, tL: len(lote) / CAUD_VEL, tE: len([[porta[0], porta[2]], [sala[0], sala[2]]]) / CAUD_VEL };
  const R = C.rota; R.total = R.tR + 1.2 + R.tL + 1.0 + R.tE + 0.8; return R;
}
function caudAt(p, d) {   // posição a d metros do começo de um caminho, e a direção
  for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L || k === p.length - 1) { const f = L ? Math.min(1, Math.max(0, d / L)) : 1; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; } d -= L; }
  return { x: p[0][0], z: p[0][1], a: 0 };
}
// estado do Caudinho a partir do relógio: 'campo', 'casa' ou no meio da ida/volta (s = segundos desde que saiu)
function caudCasa(n) {
  const C = CASA_CAUD, R = caudCaminho(n); n.casaModo = 'campo'; C.gOpen = 0; C.dOpen = 0; const c = gameClock(), sec = c.sec, ch = caudChuva(sec); n.guarda = ch.guarda;
  if (!R) return;
  const casaAgora = caudEmCasa(sec); let troca = -1;   // quando foi a última troca (até ~ a duração da viagem para trás)
  for (let s = 0; s <= R.total + 2; s += 0.5) if (caudEmCasa(sec - s) !== casaAgora) { troca = s; break; }
  if (troca < 0) { if (casaAgora) { n.casaModo = 'casa'; n.hidden = true; } else n.hidden = false; return; }
  // refina o instante da troca
  let lo = Math.max(0, troca - 0.5), hi = troca; for (let it = 0; it < 8; it++) { const m = (lo + hi) / 2; if (caudEmCasa(sec - m) !== casaAgora) hi = m; else lo = m; }
  let s = lo; if (!casaAgora) s = R.total - s;   // na volta o roteiro corre de trás para a frente
  if (s >= R.total) { n.casaModo = 'casa'; n.hidden = true; return; } if (s <= 0) { n.hidden = false; return; }
  n.casaModo = casaAgora ? 'ida' : 'volta'; n.hidden = false; const vai = casaAgora, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let pos, anda = true; const t1 = R.tR, t2 = t1 + 1.2, t3 = t2 + R.tL, t4 = t3 + 1.0, t5 = t4 + R.tE;
  if (s < t1) pos = caudAt(R.rua, s * CAUD_VEL);
  else if (s < t2) { pos = caudAt(R.rua, 1e9); anda = false; C.gOpen = sm((s - t1) / 1.0); pos.a = caudAt(R.lote, 0.1).a; }
  else if (s < t3) { pos = caudAt(R.lote, (s - t2) * CAUD_VEL); C.gOpen = 1 - sm((s - t2 - 2.2 / CAUD_VEL) / 1.0); }
  else if (s < t4) { pos = caudAt(R.lote, 1e9); anda = false; C.dOpen = sm((s - t3) / 0.8); pos.a = caudAt(R.entra, 0.05).a; }
  else if (s < t5) { pos = caudAt(R.entra, (s - t4) * CAUD_VEL); C.dOpen = 1; }
  else { pos = caudAt(R.entra, 1e9); C.dOpen = 1 - sm((s - t5) / 0.8); n.hidden = true; }
  if (s > t4 + R.tE * 0.75) n.hidden = true;
  if (!vai) pos.a += Math.PI;   // voltando: anda de frente para o outro lado
  const dx = pos.x - n.x, dz = pos.z - n.z; n.cph = (n.cph || 0) + Math.hypot(dx, dz) / 0.55 * Math.PI;
  n.x = pos.x; n.z = pos.z; n.y = floorAt(n.x, n.z) + 0.02; n.base = pos.a; n.cspd = anda ? CAUD_VEL : 0;
  if (n.cs) { n.cs.st = 'idle'; } n.forceLine = null;
}
// reações: o que cada gesto provoca no Portela (e no Caudinho)
const NPC_REACT = {
  acenar: { pose: 'acenar', p: nm => [`Ô${nm ? ', ' + nm : ''}! 👋`, 'Opa, opa! Tchau, tchau! 👋', 'Tô te vendo aí! 👋'], c: () => ['Tá acenando por quê? Viu o Kiko?'] },
  // dedo do meio: ofende. Quanto mais repete, mais bravo; depois fica de mal um tempo (NPC_MAL) e não responde gesto nenhum com simpatia
  salve: { pose: 'bronca', mad: true, p: (nm, k) => k < 2 ? [`Ô${nm ? ', ' + nm : ''}! Que falta de educação é essa?! 😠`, 'Isso é jeito de tratar os mais velhos?! 😠', 'Ah, não! Aqui no bairro não tem disso não! 😠', 'Mas que falta de respeito! 😠']
      : k < 3 ? ['De novo?! Vou contar pra sua mãe! 😡', `Tá abusado${nm ? ', ' + nm : ''}! Mais uma e eu te dou um puxão de orelha! 😡`, 'Duas vezes?! Na minha frente?! 😡']
      : ['Chega! Não falo mais com você! 😤', 'Vai pra casa, que eu tô de mal! 😤', 'Nem olho mais na sua cara! 😤'],
    c: k => k < 2 ? ['Tá me xingando, é?! Eu já tô bravo, não me provoca! 😡', 'Ô, abusado! Vem aqui que eu te mostro! 😡'] : ['Agora eu fiquei bravo DE VERDADE! 🤬', 'Vou te pegar junto com o Kiko! 🤬'] },
  rir: { pose: 'rir', p: () => ['Kkkkk tá rindo de quê?', 'Kkkk você é figura, hein!'], c: () => ['Tá rindo? Eu não tô achando graça nenhuma!'] },
  dancar: { pose: 'dancar', p: () => ['Ihh, olha o pé de valsa! 💃', 'Isso aí, dança mesmo! No meu tempo era forró!'], c: () => ['Dançando enquanto o Kiko tá solto por aí...'] },
  gol: { pose: 'gol', p: () => ['GOOOL! Golaço!', 'Isso que é jogador!'], c: () => ['Gol? Queria era pegar o Kiko!'] },
  cesta2: { pose: 'gol', p: () => ['Cesta bonita!'], c: () => ['Boa cesta.'] },
  cesta3: { pose: 'gol', p: () => ['De três! Que mão!'], c: () => ['De três... bom.'] },
  bike: { pose: null, p: nm => [`Devagar com essa bicicleta${nm ? ', ' + nm : ''}!`, 'Ô, ô! Aqui não é pista de corrida não!'], c: () => ['Opa! Quase me atropela!'] },
  sino: { pose: 'acenar', p: () => ['Tô ouvindo, tô ouvindo! 😄', 'Trim-trim pra você também!'], c: () => ['Que barulho é esse?!'] },
};
const NPC_MAL = 60, NPC_MAL_L = { p: ['Hmpf. Depois daquele gesto? Nem vem. 😒', 'Não tô falando com você. 😒', 'Ainda tô chateado, viu? 😒'], c: ['Ainda tô bravo com você! 😠'] };
function npcReact(n, k, who) {
  const R = NPC_REACT[k]; if (!R) return; const now = performance.now() / 1000;
  if (n.react && now - n.react.t0 < 2.5 && !(R.mad && !n.react.mad)) return;   // ainda respondendo ao último (o dedo do meio corta a resposta simpática)
  const cau = n.style === 'caudinho', parado = !(cau || n.walking || n.riding || n.mountK !== undefined);
  if (R.mad) { n.malN = n.malT && now - n.malT < NPC_MAL ? (n.malN || 0) + 1 : 1; n.malT = now; }
  else if (n.malT && now - n.malT < NPC_MAL && k !== 'bike') {   // de mal: qualquer outro gesto leva cara feia
    n.react = { k, mad: true, pose: null, t0: now + 0.5, d: 3, line: pickL(cau ? NPC_MAL_L.c : NPC_MAL_L.p) }; return; }
  const lines = cau ? R.c(n.malN || 0) : R.p(nomeDe(who), n.malN || 0);
  n.react = { k, mad: !!R.mad, pose: parado ? R.pose : null, t0: now + (R.mad ? 0.3 : 0.5), d: R.mad ? 4 : 3.4, line: pickL(lines) };
}
// gestos e campainha dos jogadores perto do NPC (inclui quem está online)
function npcWatch(n, dd) {
  if (n.style === 'note' || n.style === 'botico' || n.hidden) return;
  n.emSeen = n.emSeen || new Map();
  for (const p of allPlayers()) {
    const d = Math.hypot(p.x - n.x, p.z - n.z); if (d > 12) continue;
    const E = p.em && EMOTES[p.em] ? p.em : null;
    if (E && p.emT && n.emSeen.get(p) !== p.emT && performance.now() - p.emT < 1500) { n.emSeen.set(p, p.emT); npcReact(n, E, p); }
    if (p === player && player.bellT && n.bellSeen !== player.bellT && performance.now() - player.bellT < 1000) { n.bellSeen = player.bellT; npcReact(n, 'sino', p); }
    if (p.car && (p.speed || 0) > 5.5 && d < 5 && performance.now() - (n.bikeT || 0) > 15000) { n.bikeT = performance.now(); npcReact(n, 'bike', p); }
  }
}
// pose dos braços durante a reação (mesmos gestos do jogador)
function npcReactArms(n, arms) {
  const R = n.react; if (!R || !R.pose) return arms;
  const now = performance.now() / 1000, e = now - R.t0; if (e < 0 || e > R.d) return arms;
  const f = Math.max(0, Math.min(1, e / 0.3, (R.d - e) / 0.3)), E = { k: R.pose, t: e, f }, one = R.pose === 'acenar';
  return [-1, 1].map((sd, i) => {
    const a = arms[i]; if (one && sd > 0) return a;
    const [sw, el, erz] = emoteArm(E, sd, a[0], a[1]);
    return [sw, el, (a[2] || 0.06) * (1 - f) + (0.06 + erz * sd) * f, (a[3] || 0) * (1 - f)];
  });
}
// buzina dos carros (dois toques curtos)
function sndHorn(x, z) {
  bxNoise(x, z, 22);
  if (!AMB.ac || !AMB.on) return; const d = Math.hypot(x - player.x, z - player.z); if (d > 70) return;
  const ac = AMB.ac, t = ac.currentTime + 0.02, out = ambAt(d, ambPanOf(x, z, floorAt(x, z) + 0.8), 1.5);
  for (let k = 0; k < 2; k++) { const tt = t + k * 0.26, L = k ? 0.32 : 0.16, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.5, tt + 0.015); g.gain.setValueAtTime(0.5, tt + L - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + L);
    for (const f of [415, 520]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(tt); o.stop(tt + L + 0.02); }
    lp.connect(g); g.connect(out); }
}
// textos flutuando sobre as coisas (buzina, latido)
const FLOATS = [];
function floatTxt(x, y, z, txt, dur, cls) { FLOATS.push({ x, y, z, txt, t0: performance.now(), dur: (dur || 1.6) * 1000, cls: cls || '' }); }
const SAYS = ['Opa! Boa tarde! Tudo tranquilo por aqui.', 'Bem-vindo ao Morada da Colina!', 'Cuidado ao atravessar a avenida, hein!', 'Essa bicicleta aí é minha, viu?', 'O cachorro tá dormindo na casinha, não acorda ele não.', 'Vai dar uma volta no bairro? Bom passeio!'];
const bubble = document.createElement('div'); bubble.className = 'bubble'; document.getElementById('labels').appendChild(bubble);
const lblLayer = document.getElementById('labels');
for (const p of POIS) { if (!p.npc) continue;   // nomes de lugares não flutuam mais (pedido do Lucas); só os dos moradores
  p.el = document.createElement('div'); p.el.className = 'lbl' + (p.big ? ' big' : ''); p.el.textContent = p.n; lblLayer.appendChild(p.el); }

