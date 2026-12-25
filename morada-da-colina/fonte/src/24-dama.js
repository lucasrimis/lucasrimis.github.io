// ---------------- DAMA (regras brasileiras): tabuleiro 8x8, 12 peças cada, captura obrigatória com lei da maioria,
// peão anda para frente e captura para frente e para trás, dama voadora; só promove se TERMINAR o lance na última fileira.
// Tabuleiro: string de 64 casas, linha 0 em cima. 'w'/'W' = brancas (jogador 1, embaixo, sobem), 'b'/'B' = vermelhas (jogador 2), '.' vazia.
const DAMA_INI = (() => { let s = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) s += (r + c) % 2 ? (r < 3 ? 'b' : r > 4 ? 'w' : '.') : '.'; return s; })();
const damaSide = ch => ch === 'w' || ch === 'W' ? 1 : ch === 'b' || ch === 'B' ? 2 : 0;
function damaMoves(b, side) {   // lances legais do lado: [{ f, path: [casas], caps: [casas capturadas] }]
  const own = side, en = side === 1 ? 2 : 1, fwd = side === 1 ? -1 : 1, D = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ok = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const caps = [], quiet = [];
  for (let i = 0; i < 64; i++) {
    const ch = b[i]; if (damaSide(ch) !== own) continue; const king = ch === 'W' || ch === 'B', r0 = i >> 3, c0 = i & 7;
    const at = (r, c, from) => { const k = r * 8 + c; return k === from ? '.' : b[k]; };   // a casa de saída conta como vazia durante a captura
    const dfs = (r, c, taken, path) => {
      let more = false;
      for (const [dr, dc] of D) {
        if (!king) {
          const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if (!ok(r2, c2)) continue;
          const k1 = r1 * 8 + c1; if (damaSide(at(r1, c1, i)) !== en || taken.includes(k1) || at(r2, c2, i) !== '.') continue;
          more = true; dfs(r2, c2, taken.concat(k1), path.concat(r2 * 8 + c2));
        } else {
          let r1 = r + dr, c1 = c + dc; while (ok(r1, c1) && at(r1, c1, i) === '.') { r1 += dr; c1 += dc; }
          if (!ok(r1, c1)) continue; const k1 = r1 * 8 + c1; if (damaSide(at(r1, c1, i)) !== en || taken.includes(k1)) continue;
          let r2 = r1 + dr, c2 = c1 + dc; while (ok(r2, c2) && at(r2, c2, i) === '.') { more = true; dfs(r2, c2, taken.concat(k1), path.concat(r2 * 8 + c2)); r2 += dr; c2 += dc; }
        }
      }
      if (!more && taken.length) caps.push({ f: i, path, caps: taken });
    };
    dfs(r0, c0, [], []);
    if (!caps.length) for (const [dr, dc] of D) {
      if (!king && dr !== fwd) continue;
      let r = r0 + dr, c = c0 + dc; while (ok(r, c) && b[r * 8 + c] === '.') { quiet.push({ f: i, path: [r * 8 + c], caps: [] }); if (!king) break; r += dr; c += dc; }
    }
  }
  if (caps.length) { const mx = Math.max(...caps.map(m => m.caps.length)); return caps.filter(m => m.caps.length === mx); }
  return quiet;
}
function damaApply(b, m) {   // devolve o tabuleiro depois do lance (peças capturadas saem no fim; promove se parar na última fileira)
  const a = b.split(''), ch = a[m.f], to = m.path[m.path.length - 1], r = to >> 3;
  a[m.f] = '.'; for (const k of m.caps) a[k] = '.';
  a[to] = ch === 'w' && r === 0 ? 'W' : ch === 'b' && r === 7 ? 'B' : ch;
  return a.join('');
}

// ---- partida: online (bairro) fica em /dama no banco, igual para todos; sozinho (ou em sala) é contra o computador ----
// estado: { p1, n1, p2, n2: quem está sentado; b: tabuleiro; tu: de quem é a vez (1/2); w: 0 em jogo, 1/2 venceu, 3 empate; why; nc: lances sem captura nem peão; lm: último lance "f-a-b-c" }
const DAMA = { st: null, seat: 0, watch: false, sel: -1, ref: null, cpu: false, cpuT: 0, busy: false, hint: '' };
const damaOnline = () => { const N = window.__net; return !!(N && N.online && !N.base && N.db); };
const damaAlive = uid => { const N = window.__net; if (!uid || !N) return false; if (uid === N.uid) return true; const o = N.others.get(uid); return !!(o && !o.stale); };
function damaSeatTaken(role) { if (role !== 1 && role !== 2) return false; const st = DAMA.st; if (!damaOnline() || !st) return false; const u = st['p' + role]; return !!u && u !== window.__net.uid && damaAlive(u); }
const damaFresh = (st, n1, n2) => ({ p1: st ? st.p1 || '' : '', n1: st ? st.n1 || '' : '', p2: st ? st.p2 || '' : '', n2: st ? st.n2 || '' : '', b: DAMA_INI, tu: 1, w: 0, why: '', nc: 0, lm: '', mv: 0 });
function damaListen(on) {   // só escuta o banco perto da mesa
  const N = window.__net;
  if (on && !DAMA.ref && damaOnline()) { DAMA.ref = N.db.ref('dama'); DAMA.ref.on('value', s => { if (DAMA.cpu) return; DAMA.st = s.val(); damaNote(); damaUi(); }, e => console.warn('dama', e && e.code)); }
  if ((!on || !damaOnline()) && DAMA.ref) { DAMA.ref.off(); DAMA.ref = null; if (!DAMA.cpu) DAMA.st = null; }
}
function damaTx(fn) {   // transação no estado da mesa (online)
  const N = window.__net; if (!damaOnline()) return Promise.resolve(false);
  return N.db.ref('dama').transaction(cur => fn(cur ? Object.assign({}, cur) : null)).then(r => r.committed).catch(e => { console.warn('dama tx', e && e.code); DAMA.hint = 'Não consegui falar com o servidor da dama.'; damaUi(); return false; });
}
function damaSit(role) {
  DAMA.sel = -1; DAMA.hint = ''; damaListen(true);
  const ui = document.getElementById('damaUi'); if (ui) ui.style.display = '';
  if (role === 'w') { DAMA.watch = true; DAMA.seat = 0; damaUi(); return; }
  if (!damaOnline()) {   // sozinho: contra o computador (ele joga com as vermelhas)
    DAMA.cpu = true; DAMA.watch = false; DAMA.seat = 1; DAMA.st = Object.assign(damaFresh(null), { p1: 'eu', n1: player.n || 'Você', p2: 'cpu', n2: 'Computador' }); damaUi(); return; }
  const N = window.__net, me = N.uid, nm = String(N.name || player.n || '?').slice(0, 16);
  DAMA.seat = role; DAMA.watch = false; damaUi();
  damaTx(cur => {
    const st = cur || damaFresh(null), k = 'p' + role;
    if (st[k] && st[k] !== me && damaAlive(st[k])) return;   // alguém chegou antes: aborta (vira espectador)
    if (st.p1 === me && role === 2) { st.p1 = ''; st.n1 = ''; } if (st.p2 === me && role === 1) { st.p2 = ''; st.n2 = ''; }
    st[k] = me; st['n' + role] = nm;
    const other = st['p' + (3 - role)];
    if (!st.b || st.w || !(other && damaAlive(other)) && st.mv) Object.assign(st, damaFresh(st));   // partida nova quando não há uma em andamento
    st.t = firebase.database.ServerValue.TIMESTAMP; return st;
  }).then(ok => {
    if (ok) { N.db.ref('dama/p' + role).onDisconnect().set(''); }
    else if (player.sit && player.sit.dama) { DAMA.seat = 0; DAMA.watch = true; DAMA.hint = 'Esse lugar já está ocupado — você está assistindo.'; damaUi(); }
  });
}
function damaStand() {
  const ui = document.getElementById('damaUi'); if (ui) ui.style.display = 'none';
  const role = DAMA.seat; DAMA.seat = 0; DAMA.watch = false; DAMA.sel = -1;
  if (DAMA.cpu) { DAMA.cpu = false; DAMA.st = null; return; }
  if (!role || !damaOnline()) return; const N = window.__net, me = N.uid;
  N.db.ref('dama/p' + role).onDisconnect().cancel();
  damaTx(cur => { if (!cur || cur['p' + role] !== me) return;
    if (cur.b && !cur.w && cur.mv > 0 && cur['p' + (3 - role)]) { cur.w = 3 - role; cur.why = (cur['n' + role] || '?') + ' levantou da mesa'; }   // largou a partida no meio
    cur['p' + role] = ''; cur['n' + role] = ''; cur.t = firebase.database.ServerValue.TIMESTAMP; return cur; });
}
function damaPlay(m, asSide) {
  const st = DAMA.st, me = asSide || DAMA.seat; if (!st || st.w || st.tu !== me) return;
  if (!DAMA.cpu && !(st['p' + (3 - DAMA.seat)] && damaAlive(st['p' + (3 - DAMA.seat)]))) { DAMA.hint = 'Espere alguém sentar do outro lado.'; damaUi(); return; }
  const apply = cur => { const side = cur.tu, nb = damaApply(cur.b, m), man = cur.b[m.f] === 'w' || cur.b[m.f] === 'b';
    cur.b = nb; cur.lm = [m.f].concat(m.path).join('-'); cur.mv = (cur.mv || 0) + 1; cur.nc = m.caps.length || man ? 0 : (cur.nc || 0) + 1; cur.tu = 3 - side;
    if (!damaMoves(nb, cur.tu).length) { cur.w = side; cur.why = 'sem lances para o adversário'; } else if (cur.nc >= 40) { cur.w = 3; cur.why = '20 lances de cada lado só com damas'; }
    return cur; };
  DAMA.sel = -1;
  if (DAMA.cpu) { apply(st); if (me === 1) DAMA.cpuT = performance.now() + 700 + 260 * m.path.length; damaUi(); return; }
  const prev = st.b; apply(st); damaUi();   // mostra já; o banco confirma
  damaTx(cur => { if (!cur || cur.b !== prev || cur.tu !== DAMA.seat || cur.w || cur['p' + DAMA.seat] !== window.__net.uid) return; return apply(cur); }).then(ok => { if (!ok) DAMA.hint = 'O lance não valeu (a partida mudou).'; });
}
function damaNew() {
  if (DAMA.cpu) { Object.assign(DAMA.st, damaFresh(DAMA.st)); DAMA.sel = -1; damaUi(); return; }
  damaTx(cur => { if (!cur || !(cur.p1 && cur.p2) || (cur.b && !cur.w && cur.mv)) return; Object.assign(cur, damaFresh(cur)); cur.t = firebase.database.ServerValue.TIMESTAMP; return cur; });
}
// animação: a peça desliza casa a casa pelo caminho do lance; as capturadas somem quando ela passa por cima
const DAMA_SEG = 0.26;   // segundos por trecho
function damaNote() {   // chamado sempre que o estado muda: se veio um lance novo, anima a partir do tabuleiro anterior
  const st = DAMA.st, sh = DAMA.shown; if (!st || !st.b) { DAMA.shown = null; DAMA.anim = null; return; }
  if (sh && sh.b === st.b) return;
  if (sh && st.lm && (st.mv || 0) === (sh.mv || 0) + 1) { const path = st.lm.split('-').map(Number); if (path.length > 1 && sh.b[path[0]] !== '.') DAMA.anim = { prev: sh.b, path, t0: performance.now(), dur: DAMA_SEG * 1000 * (path.length - 1) }; }
  else DAMA.anim = null;
  DAMA.shown = { b: st.b, mv: st.mv || 0 };
}
function damaPieces() {   // peças a desenhar agora: [{ r, c (podem ser fracionários), ch }]
  const st = DAMA.st, A = DAMA.anim, out = []; if (!st || !st.b) return out;
  const now = performance.now();
  if (!A || now - A.t0 >= A.dur) { DAMA.anim = null; for (let i = 0; i < 64; i++) if (st.b[i] !== '.') out.push({ r: i >> 3, c: i & 7, ch: st.b[i], i }); return out; }
  const p = (now - A.t0) / (DAMA_SEG * 1000), k = Math.min(A.path.length - 2, Math.floor(p)), f = p - k, e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
  const a = A.path[k], b = A.path[k + 1], dr = Math.sign((b >> 3) - (a >> 3)), dc = Math.sign((b & 7) - (a & 7));
  const gone = new Set();   // capturadas já ultrapassadas
  for (let j = 0; j <= k; j++) { const s0 = A.path[j], s1 = A.path[j + 1], er = Math.sign((s1 >> 3) - (s0 >> 3)), ec = Math.sign((s1 & 7) - (s0 & 7));
    for (let r = (s0 >> 3) + er, c = (s0 & 7) + ec; r !== (s1 >> 3); r += er, c += ec) { const q = r * 8 + c; if (A.prev[q] !== '.' && (j < k || ((r - (s0 >> 3)) / ((s1 >> 3) - (s0 >> 3))) < e)) gone.add(q); } }
  for (let i = 0; i < 64; i++) if (A.prev[i] !== '.' && i !== A.path[0] && !gone.has(i)) out.push({ r: i >> 3, c: i & 7, ch: A.prev[i], i });
  out.push({ r: (a >> 3) + ((b >> 3) - (a >> 3)) * e, c: (a & 7) + ((b & 7) - (a & 7)) * e, ch: A.prev[A.path[0]], mov: true, lift: Math.sin(Math.PI * f) });
  return out;
}
function damaFrame(B, dt) {
  const M = DAMA_MESA; if (!M) return;
  const d = Math.hypot(player.x - M.K.o[0], player.z - M.K.o[2]);
  damaListen(d < 70 || !!(player.sit && player.sit.dama));
  const st = DAMA.st, now = performance.now();
  // computador joga (lances legais aleatórios, preferindo os que não entregam peça)
  if (DAMA.cpu && st && !st.w && st.tu === 2 && now > DAMA.cpuT) {
    const ms = damaMoves(st.b, 2); if (ms.length) { const safe = ms.filter(m => { const nb = damaApply(st.b, m); return !damaMoves(nb, 1).some(x => x.caps.length); });
      const pick = (safe.length ? safe : ms)[Math.floor(Math.random() * (safe.length ? safe : ms).length)]; DAMA.cpuT = Infinity; damaPlay(pick, 2); } }
  // online: quem ficou sem adversário (o outro sumiu) ganha a partida
  if (!DAMA.cpu && st && damaOnline() && !st.w && st.mv && DAMA.seat && st['p' + DAMA.seat] === window.__net.uid) {
    const o = st['p' + (3 - DAMA.seat)]; if ((!o || !damaAlive(o)) && !DAMA.busy) { DAMA.busy = true; const role = DAMA.seat;
      damaTx(cur => { if (!cur || cur.w || cur['p' + role] !== window.__net.uid) return; const oo = cur['p' + (3 - role)]; if (oo && damaAlive(oo)) return; cur.w = role; cur.why = 'o adversário saiu'; cur['p' + (3 - role)] = ''; cur['n' + (3 - role)] = ''; return cur; }).finally(() => { DAMA.busy = false; }); } }
  if (DAMA.anim || now - (DAMA.uiT || 0) > 1000) { DAMA.uiT = now; damaUi(); }   // atualiza quem está na mesa
  // peças na mesa (todo mundo vê de perto)
  if (!st || !st.b || d > 40) return;
  const K = M.K, y = 0.805, WP = hex('#f3efe4'), WP2 = hex('#d9d3c4'), RP = hex('#c8352b'), RP2 = hex('#9e271f'), GOLD = hex('#e8c04a');
  for (const pc of damaPieces()) { const ch = pc.ch, u = -0.35 + (7 - pc.r) * 0.1, v = -0.35 + (7 - pc.c) * 0.1, wht = ch === 'w' || ch === 'W', king = ch === 'W' || ch === 'B', y1 = y + (pc.lift || 0) * 0.04;
    const T = { o: P(K, u, 0, v), ax: K.ax, ay: K.ay, az: K.az }, h = king ? 0.034 : 0.017;
    box(B, T, -0.036, 0.036, y1, y1 + h, -0.036, 0.036, wht ? WP : RP, wht ? WP2 : RP2); if (king) box(B, T, -0.014, 0.014, y1 + h, y1 + h + 0.004, -0.014, 0.014, GOLD, GOLD); }
}
// ---- tela do mini game ----
function damaUi() {
  damaNote(); const ui = document.getElementById('damaUi'); if (!ui || ui.style.display === 'none') return;
  const st = DAMA.st, cv = document.getElementById('damaCv'), g = cv.getContext('2d'), S = cv.width / 8, flip = DAMA.seat === 2, N = window.__net;
  const me = DAMA.seat, legal = st && !st.w && me && st.tu === me ? damaMoves(st.b, me) : [], lm = st && st.lm ? st.lm.split('-').map(Number) : [];
  const xy = i => { let r = i >> 3, c = i & 7; if (flip) { r = 7 - r; c = 7 - c; } return [c * S, r * S]; };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = (r + c) % 2 ? '#2b2b30' : '#ece7da'; g.fillRect(c * S, r * S, S, S); }
  if (!DAMA.anim) for (const k of lm) { const [x, y] = xy(k); g.fillStyle = 'rgba(255,216,74,.28)'; g.fillRect(x, y, S, S); }
  if (DAMA.sel >= 0) { const [x, y] = xy(DAMA.sel); g.fillStyle = 'rgba(80,200,120,.55)'; g.fillRect(x, y, S, S); }
  const movers = new Set(legal.map(m => m.f));
  const pcs = damaPieces(), anim = !!DAMA.anim; pcs.sort((a, b) => (a.mov ? 1 : 0) - (b.mov ? 1 : 0));
  for (const pc of pcs) { const ch = pc.ch, rr = flip ? 7 - pc.r : pc.r, cc = flip ? 7 - pc.c : pc.c, L = (pc.lift || 0) * S * 0.12, x = cc * S, y = rr * S - L, i = pc.i, w = ch === 'w' || ch === 'W', king = ch === 'W' || ch === 'B';
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + S / 2 + 1.5 + L * 0.4, y + L + S / 2 + 2.5 + L * 0.4, S * 0.38, 0, 7); g.fill();
    g.fillStyle = w ? '#f6f2e6' : '#cf3a2e'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.38, 0, 7); g.fill();
    g.strokeStyle = w ? '#b9b2a0' : '#8e221b'; g.lineWidth = S * 0.06; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.27, 0, 7); g.stroke();
    if (king) { g.fillStyle = '#e8c04a'; g.font = 'bold ' + Math.round(S * 0.42) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♛', x + S / 2, y + S / 2 + 1); }
    if (!anim && i !== undefined && movers.has(i) && DAMA.sel < 0) { g.strokeStyle = '#7be38a'; g.lineWidth = 2; g.strokeRect(x + 2, y + 2, S - 4, S - 4); } }
  if (DAMA.sel >= 0) for (const m of legal) if (m.f === DAMA.sel) { const [x, y] = xy(m.path[m.path.length - 1]); g.fillStyle = '#7be38a'; g.beginPath(); g.arc(x + S / 2, y + S / 2, S * 0.16, 0, 7); g.fill(); }
  // nomes e situação
  const nm = k => st && st['n' + k] && (DAMA.cpu || damaAlive(st['p' + k])) ? esc(st['n' + k]) : '<i>lugar vazio</i>';
  const top = flip ? 1 : 2, bot = flip ? 2 : 1, dot = k => k === 1 ? '⚪' : '🔴';
  document.getElementById('damaTop').innerHTML = dot(top) + ' ' + nm(top) + (st && !st.w && st.tu === top ? ' <b>◀ vez</b>' : '');
  document.getElementById('damaBot').innerHTML = dot(bot) + ' ' + nm(bot) + (me === bot ? ' (você)' : '') + (st && !st.w && st.tu === bot ? ' <b>◀ vez</b>' : '');
  let msg = '';
  if (!st || !st.b) msg = damaOnline() || DAMA.cpu ? 'Carregando…' : 'Entre no modo online para assistir.';
  else if (st.w) msg = (st.w === 3 ? 'Empate' : (st.w === me ? 'Você venceu! 🎉' : esc(st['n' + st.w] || (st.w === 1 ? 'Brancas' : 'Vermelhas')) + ' venceu')) + (st.why ? ' — ' + esc(st.why) : '');
  else if (DAMA.watch || !me) msg = 'Assistindo a partida';
  else if (!DAMA.cpu && !(st['p' + (3 - me)] && damaAlive(st['p' + (3 - me)]))) msg = 'Esperando alguém sentar do outro lado…';
  else if (st.tu === me) msg = legal.length && legal[0].caps.length ? 'Sua vez — captura obrigatória (' + legal[0].caps.length + ')' : 'Sua vez';
  else msg = 'Vez de ' + esc(st['n' + st.tu] || '…');
  document.getElementById('damaMsg').innerHTML = msg + (DAMA.hint ? '<small>' + esc(DAMA.hint) + '</small>' : '');
  const canNew = st && me && (st.w || !st.mv) && (DAMA.cpu || (st.p1 && st.p2 && damaAlive(st.p1) && damaAlive(st.p2)));
  document.getElementById('damaNew').style.display = canNew && st.w ? '' : 'none';
}
{ const cv = document.getElementById('damaCv');
  if (cv) {
    const stop = e => e.stopPropagation(); for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel']) document.getElementById('damaUi').addEventListener(ev, stop, { passive: ev !== 'wheel' && ev.startsWith('touch') });
    cv.addEventListener('pointerdown', e => {
      const st = DAMA.st, me = DAMA.seat; if (!st || st.w || !me || st.tu !== me || DAMA.anim) return;
      const r0 = cv.getBoundingClientRect(), S = r0.width / 8; let c = Math.floor((e.clientX - r0.left) / S), r = Math.floor((e.clientY - r0.top) / S); if (me === 2) { r = 7 - r; c = 7 - c; }
      if (r < 0 || r > 7 || c < 0 || c > 7) return; const i = r * 8 + c, legal = damaMoves(st.b, me);
      if (DAMA.sel >= 0) { const m = legal.find(m => m.f === DAMA.sel && m.path[m.path.length - 1] === i); if (m) { damaPlay(m); return; } }
      DAMA.sel = legal.some(m => m.f === i) ? i : -1; DAMA.hint = ''; damaUi();
    });
    document.getElementById('damaUp').onclick = () => { if (player.sit && player.sit.dama) standUp(); };
    document.getElementById('damaNew').onclick = () => damaNew();
  } }
window.__dama = { DAMA, damaMoves, damaApply, damaSit, damaStand, damaPlay, DAMA_INI, mesa: () => DAMA_MESA };
function bolaNet() {   // o que vai para o online: a bola que eu estou usando (na mão ou voando depois do meu chute)
  const o = BOLA.held || (bolaShared() ? null : BOLA.balls.find(b => b.mine && Math.hypot(b.vu, b.vb, b.vy) > 0.05)); if (!o) return 0;   // compartilhadas: o voo cada um simula
  const p = o.S.world(o.u, o.b); return [+p[0].toFixed(2), +o.y.toFixed(2), +p[1].toFixed(2), o.k === 'bb' ? 1 : 0];
}
function bolaUi(now) {
  const btn = document.getElementById('btnBola'), bar = document.getElementById('shotBar'), drop = document.getElementById('btnBolaDrop'), fx = document.getElementById('bolaFx');
  if (!btn) return; const near = !BOLA.held && !player.car ? bolaNear() : null, H = BOLA.held;
  if (H) { btn.style.display = ''; btn.innerHTML = (H.k === 'bb' ? '🏀 ARREMESSAR' : '⚽ CHUTAR') + ' <span class="k">(segure E)</span>'; drop.style.display = ''; }
  else if (near) { btn.style.display = ''; btn.innerHTML = (near.k === 'bb' ? '🏀' : '⚽') + (near.rh ? ' ROUBAR A BOLA' : ' PEGAR A BOLA') + ' <span class="k">(E)</span>'; drop.style.display = 'none'; }
  else { btn.style.display = 'none'; drop.style.display = 'none'; }
  if (BOLA.charge >= 0) { const t = (now - BOLA.chT) / 1300, p = 1 - Math.abs((t % 2) - 1); BOLA.charge = p; bar.style.display = 'block'; bar.querySelector('i').style.width = (p * 100).toFixed(1) + '%'; }
  else bar.style.display = 'none';
  const f = BOLA.fx[BOLA.fx.length - 1], R = BOLA.rec;
  if (f && now - f.t < 1600) { fx.style.display = 'block'; if (fx.dataset.t !== String(f.t)) { fx.dataset.t = f.t; fx.className = f.miss ? 'miss' : '';
      const sub = f.miss ? 'sequência de ' + f.lost + ' zerada' : f.k === 'bb' ? 'cestas seguidas: ' + BOLA.streak + ' · recorde: ' + (R.s || 0) : 'gols seguidos: ' + BOLA.gstreak + ' · recorde: ' + (R.gs || 0);
      fx.innerHTML = esc(f.txt) + '<small>' + (f.novo ? '★ NOVO RECORDE! ★ ' : '') + sub + '</small>'; }
    fx.style.opacity = Math.min(1, (1600 - (now - f.t)) / 400); fx.style.transform = `translate(-50%,${-20 * (now - f.t) / 1600}px) scale(${1 + 0.25 * Math.max(0, 1 - (now - f.t) / 200)})`;
  }
  else fx.style.display = 'none';
  const rc = document.getElementById('bolaRec'), cur = H || near;   // placar fixo enquanto está com a bola (ou perto dela)
  if (rc) { if (cur) { const h = cur.k === 'bb' ? '🏀 seguidas <b>' + BOLA.streak + '</b> · recorde <b>' + (R.s || 0) + '</b> · ' + (R.c || 0) + ' cestas' : '⚽ seguidos <b>' + BOLA.gstreak + '</b> · recorde <b>' + (R.gs || 0) + '</b> · ' + (R.g || 0) + ' gols';
      if (rc.dataset.h !== h) { rc.dataset.h = h; rc.innerHTML = h; } rc.style.display = 'block'; } else rc.style.display = 'none'; }
}
{ const b = document.getElementById('btnBola'), d = document.getElementById('btnBolaDrop');
  if (b) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (_) {} bolaKey(true); });
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); bolaKey(false); });
    b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); }
  if (d) { d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bolaDrop(); }); d.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); } }
window.__bola = { BOLA, bolaPick, bolaShoot, bolaPhys, bolaFloor, aedbWorld, BOLA_SITES, LOOKS };
function bolaKey(down) {
  if (down) { if (BOLA.held) { if (BOLA.charge < 0) { BOLA.charge = 0; BOLA.chT = performance.now(); } } else bolaPick(); }
  else if (BOLA.held && BOLA.charge >= 0) { const t = (performance.now() - BOLA.chT) / 1300; BOLA.lastP = 1 - Math.abs((t % 2) - 1); bolaShoot(BOLA.lastP); }
}
// o que fica longe da câmera (ou bem atrás dela) não precisa ser montado a cada quadro
const NULLB = { quad() {}, tri() {}, v() {}, n: 0 };
function farOff(x, z, maxD) { const e = CAM_EYE || [player.x, 0, player.z], dx = x - e[0], dz = z - e[2], d = Math.hypot(dx, dz); if (d > maxD) return true; if (VIAGEM.on) return false;   // vista de cima: não existe "atrás da câmera"
  return d > 35 && (-dx * Math.sin(cam.yaw) - dz * Math.cos(cam.yaw)) < -0.35 * d; }
function carLow(B, T, col) {   // carro de longe: só a caixa e a cabine (bem mais barato que o modelo completo)
  const c2 = col.map(x => Math.round(x * 0.8)); box(B, T, -2.0, 2.0, 0.25, 0.95, -0.85, 0.85, col, c2); box(B, T, -1.1, 0.9, 0.95, 1.45, -0.75, 0.75, hex('#2c3d50'), hex('#2c3d50'));
  for (const u of [-1.3, 1.3]) box(B, T, u - 0.32, u + 0.32, 0, 0.55, -0.9, 0.9, hex('#151619'), hex('#151619')); }
