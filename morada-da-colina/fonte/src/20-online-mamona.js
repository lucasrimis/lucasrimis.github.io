// ---------------- modo online (Firebase Realtime Database) ----------------
const LOOKS = [
  { shirt: hex('#f2c230'), car: hex('#e04a2b') }, { shirt: hex('#2f7fd6'), car: hex('#2f5fb0') }, { shirt: hex('#d9493a'), car: hex('#b33a2d') },
  { shirt: hex('#3fa85a'), car: hex('#2e7d46') }, { shirt: hex('#9b5cc8'), car: hex('#6b3fa0') }, { shirt: hex('#f08a2a'), car: hex('#e9e6df') },
  { shirt: hex('#f2f2f2'), car: hex('#1d1d22') }, { shirt: hex('#1f2a3a'), car: hex('#9aa3ad') },
];
const LOOK_CSS = ['#f2c230', '#2f7fd6', '#d9493a', '#3fa85a', '#9b5cc8', '#f08a2a', '#f2f2f2', '#1f2a3a'];
let MY_LOOK = LOOKS[0];
window.__net = (function () {
  const N = { online: false, others: new Map(), uid: null, name: '', look: 0, db: null, offset: 0 };
  const $ = id => document.getElementById(id);
  const lobby = $('lobby'), nameIn = $('lobbyName'), sw = $('lobbySwatches'), msgEl = $('lobbyMsg');
  try { if (sessionStorage.getItem('mdc_kick')) { sessionStorage.removeItem('mdc_kick'); setTimeout(() => { msgEl.textContent = 'Você entrou com a sua conta em outro aparelho. Seu progresso e sua posição foram salvos.'; }, 300); } } catch (e) {}
  const chatBox = $('chatBox'), chatIn = $('chatIn'), chatLog = $('chatLog'), onl = $('online'), onlTxt = $('onlineTxt');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('mdc_profile') || '{}'); } catch (e) {}
  nameIn.value = saved.n || ''; N.look = saved.c || 0;
  N.char = saved.k ? (charOk(saved.k) || 'morador') : (skinOf(saved.n) || 'morador');   // quem já jogava com o nome de um personagem continua com ele
  { const cp = $('charPick'), sw2 = $('shirtWrap');
    const mark = () => { [...cp.children].forEach(x => x.classList.toggle('on', x.dataset.k === N.char)); const c = CHARS.find(c => c.k === N.char); if (sw2) sw2.style.display = c && c.shirt ? '' : 'none'; };
    for (const c of CHARS) { const b = document.createElement('button'); b.className = 'ch'; b.dataset.k = c.k; b.innerHTML = '<div class="spr" style="background-image:url(personagens/' + c.k + '.png)"></div><span>' + c.n + '</span>';
      b.onclick = () => { N.char = c.k; mark(); }; cp.appendChild(b); }
    mark(); }
  LOOK_CSS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw' + (i === N.look ? ' on' : ''); b.style.background = c; b.onclick = () => { N.look = i; [...sw.children].forEach((x, k) => x.classList.toggle('on', k === i)); }; sw.appendChild(b); });
  const CFG = window.FIREBASE_CONFIG;
  if (!CFG) { $('btnOnline').disabled = true; msgEl.textContent = 'O modo online ainda não foi configurado.'; }
  const start = n => { MY_LOOK = LOOKS[N.look]; MY_CHAR = charOk(N.char); player.n = n; lobby.style.display = 'none';
    try { const p = { n: N.nick && N.nick.isAcc() ? n : '', c: N.look, k: N.char }; saved = p; localStorage.setItem('mdc_profile', JSON.stringify(p)); } catch (e) {} };
  // nome de quem vai jogar: com conta Google é o apelido fixo (reserva na primeira vez); sem conta é o nome digitado (visitante)
  N.lobbyName = async need => {
    const NK = N.nick;
    if (NK && NK.isAcc() && (NK.editing || !NK.n)) {
      const v = nameIn.value.trim(); if (!v) { msgEl.textContent = 'Escolha um apelido para a sua conta.'; nameIn.focus(); return null; }
      msgEl.textContent = 'Reservando o apelido…';
      try { await NK.claim(v); msgEl.textContent = ''; } catch (e) { console.error(e); msgEl.textContent = e.message || String(e); nameIn.focus(); return null; } }
    if (NK && NK.isAcc() && NK.n) return NK.n;
    return '';   // visitante: o nome é dado na hora de entrar (Morador N)
  };
  const offPill = () => { onlTxt.textContent = '○ offline'; $('btnLeave').textContent = 'ENTRAR'; $('btnLeave').classList.add('join'); onl.style.display = 'flex'; };
  $('btnSolo').onclick = async () => { const n = await N.lobbyName(false); if (n === null) return; if (N.sess && !(await N.sess.claim())) return; start(n || 'Morador'); if (CFG && !N.online) offPill(); };
  $('btnOnline').onclick = async () => {
    const n = await N.lobbyName(true); if (n === null) return; if (N.sess && !(await N.sess.claim())) return;
    msgEl.textContent = 'Conectando…'; $('btnOnline').disabled = true;
    try { await connect(n); start(N.name); }
    catch (e) { console.error(e); msgEl.textContent = 'Não consegui conectar (' + (e.code || e.message || e) + '). Tente de novo ou jogue sozinho.'; $('btnOnline').disabled = false; }
  };
  const load = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('falha ao carregar ' + src)); document.head.appendChild(s); });
  N.ready = async () => {
    const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
    if (!window.firebase) { await load(V + 'firebase-app-compat.js'); await load(V + 'firebase-auth-compat.js'); await load(V + 'firebase-database-compat.js'); }
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(CFG);
    if (!N.uid) {   // reaproveita quem já entrou (conta Google ou anônima); só cria anônimo se não houver ninguém
      const A = firebase.auth(), cur = await new Promise(ok => { const off = A.onAuthStateChanged(u => { off(); ok(u); }); });
      N.uid = cur ? cur.uid : (await A.signInAnonymously()).user.uid; }
    if (!N.db) { N.db = firebase.database(); N.db.ref('.info/serverTimeOffset').on('value', s => { N.offset = s.val() || 0; if (N.online && window.__world) window.__world.setClock(N.offset); }); }
  };
  async function connect(name, base) {
    MY_LOOK = LOOKS[N.look]; MY_CHAR = charOk(N.char);   // antes de publicar o jogador: os outros precisam receber o personagem escolhido
    await N.ready();
    if (name && N.badName(name)) throw { message: 'Esse nome é reservado. Escolha outro.' };
    if (!name) {   // visitante (sem conta Google): recebe "Morador N", o menor número livre entre quem está jogando agora
      const used = new Set(); try { (await N.db.ref((base || '') + 'players').once('value')).forEach(c => { const v = c.val() || {}, m = /^Morador (\d+)$/.exec(String(v.n || '')); if (m && c.key !== N.uid) used.add(+m[1]); }); } catch (e) {}
      let k = 1; while (used.has(k)) k++; name = 'Morador ' + k; }
    N.name = name; N.base = base || ''; N.sid = Math.random().toString(36).slice(2, 10); N.awaySent = false; N.leftSent = false;   // id desta sessão: o aviso de saída do Telegram usa para não repetir e para saber se a pessoa voltou
    N.tg({ t: 'join', n: name, mode: base ? 'sala' : 'online', r: base ? base.split('/')[1] : '' });
    N.crStart();
    const me = N.db.ref(N.base + 'players/' + N.uid);
    N.full = () => Object.assign({ n: N.name, c: N.look, k: MY_CHAR || 'morador', x: +player.x.toFixed(2), z: +player.z.toFixed(2), a: +player.a.toFixed(3), car: player.car ? 1 : 0, s: N.sid, t: firebase.database.ServerValue.TIMESTAMP }, H.fields());
    me.onDisconnect().remove();
    await me.set(N.full());
    // se a conexão cair (celular troca de rede, app vai pro fundo), o servidor apaga players/uid pelo onDisconnect.
    // Ao reconectar: rearma o onDisconnect e grava o registro completo de novo, senão os outros não te veem mais.
    let wasDown = false;
    N.connRef = N.db.ref('.info/connected');
    N.connRef.on('value', s => {
      if (!s.val()) { wasDown = true; if (N.online) setTimeout(() => { if (wasDown) N.dropped = true; }, 8000); return; }
      if (!wasDown || !N.online) return;
      wasDown = false; me.onDisconnect().remove(); me.set(N.full()).catch(e => console.error(e));
      if (N.dropped) { N.dropped = false; N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); }   // voltou depois de ter caído
    });
    const players = N.db.ref(N.base + 'players');
    const upsert = s => {
      if (s.key === N.uid) return; const v = s.val(); if (!v || typeof v.x !== 'number') return;
      let o = N.others.get(s.key);
      if (!o) { o = { x: v.x, z: v.z, a: v.a || 0, walk: 0, speed: 0, car: false, el: document.createElement('div') }; o.el.className = 'lbl player'; lblLayer.appendChild(o.el); N.others.set(s.key, o); if (N.online) sys((v.n || '?') + (N.base ? ' entrou na sala' : ' entrou no bairro')); }
      if (o.tt !== undefined && v.tt && v.tt !== o.tt) H.onTaunt(s.key, o);
      o.ap = typeof v.ap === 'number' ? v.ap : 0;
      if (o.sh !== undefined && v.sh && v.sh !== o.sh) H.onShot(s.key, o, v.sh);
      o.sh = v.sh || '';
      o.pr = v.pr || ''; o.pa = typeof v.pa === 'number' ? v.pa : 0; o.pc = typeof v.pc === 'string' && v.pc ? v.pc.split(',').map(Number) : null; o.ps = v.ps || 1; o.hp = typeof v.hp === 'number' ? v.hp : undefined; o.tt = v.tt || 0; o.s = typeof v.s === 'string' ? v.s : '';
      if (o.et !== undefined && v.et && v.et !== o.et && typeof v.em === 'string' && EMOTES[v.em]) { o.em = v.em; o.emT = performance.now(); }
      o.et = typeof v.et === 'number' ? v.et : 0;
      o.bp = v.bp === 'd' || v.bp === 'h' ? v.bp : ''; o.bl = Array.isArray(v.bl) && v.bl.length === 4 && v.bl.every(n => typeof n === 'number' && isFinite(n)) ? v.bl : null; if (!o.bl) o.blP = null;
      o.sit = typeof v.si === 'number' && v.si ? { y: v.si } : null; o.ob = !!v.ob; o.tx = v.x; o.tz = v.z; o.ta = v.a || 0;
      if (typeof v.ts === 'number') { const Bf = o.buf || (o.buf = []), last = Bf[Bf.length - 1];   // posições com hora: o desenho interpola entre elas
        if (!last || v.ts > last.ts) { const rt = Date.now() + N.offset - N.IDELAY, b4 = Bf.length ? N.interp(Bf, rt, o.a) : null;
          Bf.push({ ts: v.ts, x: v.x, z: v.z, a: v.a || 0, vx: typeof v.vx === 'number' ? v.vx : 0, vz: typeof v.vz === 'number' ? v.vz : 0 }); while (Bf.length > 30) Bf.shift();
          if (b4) { const af = N.interp(Bf, rt, o.a), ex = b4[0] - af[0], ez = b4[1] - af[1]; if (Math.hypot(ex, ez) < 3) { o.ofx = (o.ofx || 0) + ex; o.ofz = (o.ofz || 0) + ez; } } } }   // a previsão errou: desfaz a diferença deslizando
      else o.buf = null; o.jt = typeof v.jt === 'number' ? v.jt : 0; o.car = !!v.car; o.n = String(v.n || '?').slice(0, 16); o.k = typeof v.k === 'string' ? charOk(v.k) : undefined; o.look = LOOKS[(v.c | 0) % LOOKS.length] || LOOKS[0]; o.t = v.t || 0;
      o.el.textContent = o.n; o.el.style.borderColor = LOOK_CSS[(v.c | 0) % LOOK_CSS.length];
      try { M.onRec(s.key, o, v); } catch (e) { console.error(e); }
    };
    players.on('child_added', upsert); players.on('child_changed', upsert);
    players.on('child_removed', s => { const o = N.others.get(s.key), v = s.val() || {};
      // quem saiu sem avisar (fechou o app, a conexão caiu): um dos que ficaram manda o aviso — o de menor id, para não repetir
      if (o && !v.bye && N.online) { const ids = [N.uid, ...[...N.others.keys()].filter(k => k !== s.key)].sort(); if (ids[0] === N.uid) N.tg({ t: 'leave', n: o.n, r: N.base ? N.base.split('/')[1] : '', why: 'sumiu', sid: o.s || '' }); }
      if (o) { sys(o.n + ' saiu'); o.el.remove(); if (o.bub) o.bub.remove(); N.others.delete(s.key); } });
    const since = Date.now() + N.offset - 2000;
    // mensagens anteriores à sua entrada vão só para o histórico
    try {
      const old = await N.db.ref(N.base + 'chat').orderByChild('t').endAt(since - 1).limitToLast(40).once('value');
      const prev = []; old.forEach(c => { const v = c.val(); if (v && typeof v.m === 'string') prev.push({ who: v.u === N.uid ? N.name : v.n || '?', m: v.m, mine: v.u === N.uid, t: (v.t || 0) - N.offset }); });
      prev.sort((a, b) => a.t - b.t); HIST.unshift(...prev);
    } catch (e) { console.error(e); }
    N.chatQ = N.db.ref(N.base + 'chat').orderByChild('t').startAt(since); N.players = players; N.me = me;
    N.chatQ.on('child_added', s => {
      const v = s.val(); if (!v || typeof v.m !== 'string') return;
      const who = v.u === N.uid ? N.name : (N.others.get(v.u) || {}).n || v.n || '?';
      addLog(who, v.m, v.u === N.uid, typeof v.t === 'number' ? v.t - N.offset : 0);
      const target = v.u === N.uid ? N.meBub : N.others.get(v.u);
      say(v.u === N.uid ? null : target, v.m, v.u);
    });
    N.online = true; N.crJoinMs = Date.now(); N.crSince = null; setTimeout(() => crPoll(), 300);   // marca a entrada e já confere as mensagens
    try { N.worldStart(); } catch (e) { console.error(e); } onl.style.display = 'flex'; $('btnLeave').textContent = 'SAIR'; $('btnLeave').classList.remove('join'); $('btnChat').style.display = '';
    if (!N.base) sys('Você está online. Aperte Enter (ou CHAT) para falar.');
  }
  // sair do online: volta ao modo sozinho no mesmo lugar
  N.leave = async () => {
    if (!N.online) return;
    N.tg({ t: 'leave', n: N.name, r: N.base ? N.base.split('/')[1] : '' });
    N.online = false; N.crJoinMs = 0; N.crSince = null; N.worldStop();
    try { N.players.off(); N.chatQ.off(); N.connRef.off(); N.me.onDisconnect().cancel(); await N.me.update({ bye: 1 }).catch(() => {}); await N.me.remove(); } catch (e) { console.error(e); }
    for (const o of N.others.values()) { o.el.remove(); if (o.bub) o.bub.remove(); }
    N.others.clear();
    offPill(); $('btnChat').style.display = 'none'; chatBox.style.display = 'none';
    const wasRoom = !!H.code; H.exit();
    sys(wasRoom ? 'Você saiu da sala.' : 'Você saiu do online. Agora está jogando sozinho.');
    $('btnOnline').disabled = false; msgEl.textContent = '';
    if (wasRoom) { lobby.style.display = ''; showPick(true); }
  };
  $('btnLeave').onclick = () => {
    if (!N.online) { lobby.style.display = ''; msgEl.textContent = ''; $('btnOnline').disabled = false; showPick(false); return; }
    if ($('btnLeave').dataset.sure) { delete $('btnLeave').dataset.sure; $('btnLeave').textContent = 'SAIR'; N.leave(); return; }
    $('btnLeave').dataset.sure = '1'; $('btnLeave').textContent = 'CONFIRMAR?';
    setTimeout(() => { if ($('btnLeave').dataset.sure) { delete $('btnLeave').dataset.sure; $('btnLeave').textContent = 'SAIR'; } }, 3000);
  };
  // chat
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // histórico de mensagens (toque nas mensagens, ou no ☰ da caixa de chat, para abrir)
  const HIST = [], histEl = $('chatHist'), histList = $('chatHistList');
  const hhmm = t => { const d = new Date(t || Date.now()); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const histRow = h => '<div' + (h.sys ? ' class="sys"' : '') + '><i>' + hhmm(h.t) + '</i> ' + (h.sys ? esc(h.m) : '<b' + (h.cr ? ' class="cr"' : h.mine ? ' class="me"' : '') + '>' + esc(h.who) + ':</b> ' + esc(h.m)) + '</div>';
  const renderHist = () => { histList.innerHTML = HIST.length ? HIST.map(histRow).join('') : '<div class="sys">Nenhuma mensagem ainda.</div>'; histList.scrollTop = histList.scrollHeight; };
  const pushHist = h => { HIST.push(h); if (HIST.length > 300) HIST.shift(); if (histEl.style.display === 'flex') { const atEnd = histList.scrollHeight - histList.scrollTop - histList.clientHeight < 40; histList.insertAdjacentHTML('beforeend', histRow(h)); if (atEnd) histList.scrollTop = histList.scrollHeight; } };
  N.openHist = () => { renderHist(); histEl.style.display = 'flex'; chatLog.style.visibility = 'hidden'; histList.scrollTop = histList.scrollHeight; };
  N.closeHist = () => { histEl.style.display = 'none'; chatLog.style.visibility = ''; };
  $('chatHistClose').onclick = N.closeHist; $('chatHistBtn').onclick = e => { e.preventDefault(); N.openHist(); };
  chatLog.addEventListener('click', e => { if (e.target.closest('#chatLog div:not(.old)')) N.openHist(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && histEl.style.display === 'flex') N.closeHist(); });
  function addLog(who, m, mine, t) { pushHist({ who, m, mine, t: t || Date.now() }); const d = document.createElement('div'); d.innerHTML = '<b' + (mine ? ' class="me"' : '') + '>' + esc(who) + ':</b> ' + esc(m); chatLog.appendChild(d); while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 12000); }
  function sys(m) { pushHist({ sys: true, m, t: Date.now() }); const d = document.createElement('div'); d.className = 'sys'; d.textContent = m; chatLog.appendChild(d); while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 8000); }
  // ---- Telegram: avisos para o criador (quem entrou + chat) e mensagens do CRIADOR no céu ----
  const TG = 'https://morada-da-colina.pages.dev/mdc-tg/';
  N.tg = o => { try { fetch(TG + 'notify', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(Object.assign({ sid: N.sid || '' }, o)), keepalive: true }).catch(() => {}); } catch (e) {} };
  const beacon = o => { const b = JSON.stringify(Object.assign({ sid: N.sid || '' }, o)); try { if (navigator.sendBeacon && navigator.sendBeacon(TG + 'notify', new Blob([b], { type: 'text/plain' }))) return; } catch (e) {} N.tg(o); };
  // fechou a aba / o app estando online: avisa que saiu (só uma vez)
  addEventListener('pagehide', () => { if (!N.online || N.leftSent) return; N.leftSent = true; try { N.me && N.me.update({ bye: 1 }); } catch (e) {} beacon({ t: 'leave', n: N.name, r: N.base ? N.base.split('/')[1] : '', why: 'fechou' }); });
  addEventListener('pageshow', e => { if (e.persisted && N.online && N.leftSent) { N.leftSent = false; try { N.me && N.me.update({ bye: null }); } catch (e) {} N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); } });
  // celular: ir para a tela inicial, trocar de app, bloquear a tela ou fechar pelo multitarefa quase nunca dispara o pagehide
  // (o app é congelado e depois morto sem aviso). O visibilitychange 'hidden' sempre dispara: manda 'away' e o servidor
  // espera ~25 s; se a pessoa não voltar nesse tempo, ele mesmo avisa que ela saiu — funciona mesmo sem mais ninguém online.
  addEventListener('visibilitychange', () => {
    if (!N.online) return;
    if (document.visibilityState === 'hidden') { if (!N.awaySent && !N.leftSent) { N.awaySent = true; beacon({ t: 'away', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); } }
    else if (N.awaySent) { N.awaySent = false; N.tg({ t: 'back', n: N.name, r: N.base ? N.base.split('/')[1] : '' }); }
  });
  N.badName = n => /^\s*(criador|visitante|morador(\s*\d*)?|anonimo)\s*$/i.test(String(n).normalize('NFD').replace(/[̀-ͯ]/g, ''));   // Morador N é dos visitantes
  function creatorChat(m) {
    pushHist({ who: 'CRIADOR', m, cr: true, t: Date.now() });
    const d = document.createElement('div'); d.className = 'cr'; d.innerHTML = '<b class="cr">CRIADOR:</b> ' + esc(m); chatLog.appendChild(d);
    while (chatLog.children.length > 7) chatLog.firstChild.remove(); setTimeout(() => d.classList.add('old'), 20000);
  }
  function creatorMsg(m) {
    // primeiro só o aviso; a mensagem fica no céu (direção para onde a câmera olhava), escondida entre duas nuvens 3D
    if (SKYMSG && !SKYMSG.chat) creatorChat(SKYMSG.m);
    $('skyNote').classList.add('on');
    SKYMSG = { m, fx: -Math.sin(cam.yaw), fz: -Math.cos(cam.yaw), seen: 0, born: performance.now(), chat: false, life: 24000 + m.length * 120 };
  }
  window.__skyProj = VP => {
    const S = SKYMSG; if (!S) return;
    const now = performance.now(), note = $('skyNote');
    if (!S.seen && now - S.born > 60000) { note.classList.remove('on'); if (!S.chat) { S.chat = true; creatorChat(S.m); } SKYMSG = null; return; }   // ninguém olhou: vai para o chat
    const q = xform(VP, skyMsgAnchor(S));
    if (!S.seen && q[3] > 0 && Math.abs(q[0]) < 0.7 && Math.abs(q[1]) < 0.7) { S.seen = now; note.classList.remove('on'); }
    if (S.seen && !S.chat && now - S.seen > 4500) { S.chat = true; creatorChat(S.m); }
  };
  N.creatorMsg = creatorMsg;
  // mensagens do criador: só as mandadas DEPOIS que a pessoa entrou no online (a cada entrada conta de novo).
  // O momento da entrada é convertido para o relógio do servidor (j.now), então não depende do relógio do celular.
  const crSeen = new Set();
  async function crPoll() {
    try {
      const t0 = Date.now(), r = await fetch(TG + 'criador', { cache: 'no-store' }); if (!r.ok) return; const j = await r.json();
      const rtt = (Date.now() - t0) / 2000;
      if (N.online && N.crJoinMs && N.crSince == null) N.crSince = j.now - rtt - (Date.now() - N.crJoinMs) / 1000 - 1;   // hora do servidor em que entrou
      for (const x of j.msgs || []) {
        if (crSeen.has(x.id)) continue;
        if (!N.online || N.crSince == null || x.d < N.crSince) { crSeen.add(x.id); continue; }   // mandada antes de entrar: ignora de vez
        crSeen.add(x.id); creatorMsg(Array.from(String(x.m)).slice(0, 200).join(''));
      }
    } catch (e) {}
  }
  N.crStart = () => { if (N.crOn) return; N.crOn = true; crPoll(); setInterval(() => { if (!document.hidden && N.online) crPoll(); }, 10000); };
  const myBubble = document.createElement('div'); myBubble.className = 'bubble'; lblLayer.appendChild(myBubble);
  function say(o, m, uid) {
    if (uid === N.uid) { myBubble.textContent = m; myBubble.style.display = 'block'; clearTimeout(N.myT); N.myT = setTimeout(() => myBubble.style.display = 'none', 6000); return; }
    if (!o) return; if (!o.bub) { o.bub = document.createElement('div'); o.bub.className = 'bubble'; lblLayer.appendChild(o.bub); }
    o.bub.textContent = m; o.bubUntil = performance.now() + 6000; o.bubTaunt = false;
  }
  N.openChat = () => { if (!N.online) return; if (document.pointerLockElement) document.exitPointerLock(); chatBox.style.display = 'flex'; chatIn.value = ''; chatIn.focus(); for (const k in keys) keys[k] = false; };
  const send = () => {
    const m = chatIn.value.trim().slice(0, 120); chatBox.style.display = 'none'; chatIn.blur();
    if (m && N.db) { N.db.ref(N.base + 'chat').push({ u: N.uid, n: N.name, m, t: firebase.database.ServerValue.TIMESTAMP }); N.tg({ t: 'chat', n: N.name, m, r: N.base ? N.base.split('/')[1] : '' }); }
  };
  chatIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); send(); } if (e.key === 'Escape') { chatBox.style.display = 'none'; chatIn.blur(); } });
  $('chatSend').onclick = send;
  $('btnChat').onclick = () => N.openChat();
  // sync my position ~8x per second
  let lastSend = 0, lastSent = null;
  N.IDELAY = 150;   // ms de atraso de desenho dos outros jogadores (dá tempo da próxima posição chegar)
  N.interp = (Bf, rt, a0) => {   // posição de um jogador na hora rt: curva entre as posições recebidas (usando as velocidades); depois da última, prevê por até 0,2 s
    let i = Bf.length - 1; while (i > 0 && Bf[i].ts > rt) i--;
    const s0 = Bf[i], s1 = Bf[i + 1], wa = (x, y, f) => { let d = y - x; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return x + d * f; };
    if (rt <= s0.ts) return [s0.x, s0.z, s0.a, 0];
    if (s1 && Math.hypot(s1.x - s0.x, s1.z - s0.z) < 8) {
      const T = (s1.ts - s0.ts) / 1000, f = (rt - s0.ts) / (s1.ts - s0.ts), f2 = f * f, f3 = f2 * f, h00 = 2 * f3 - 3 * f2 + 1, h10 = f3 - 2 * f2 + f, h01 = -2 * f3 + 3 * f2, h11 = f3 - f2;
      return [h00 * s0.x + h10 * T * s0.vx + h01 * s1.x + h11 * T * s1.vx, h00 * s0.z + h10 * T * s0.vz + h01 * s1.z + h11 * T * s1.vz, wa(s0.a, s1.a, f), 1]; }
    const s = s1 || s0, e = Math.min(0.2, Math.max(0, (rt - s.ts) / 1000)); return [s.x + s.vx * e, s.z + s.vz * e, s.a, 0];
  };
  N.frame = (B, dt) => {
    const now = performance.now();
    { const fdt = Math.max(dt, 1e-3), dx = player.x - (N.lpx ?? player.x), dz = player.z - (N.lpz ?? player.z), ivx = dx / fdt, ivz = dz / fdt, kk = Math.min(1, dt * 20), tele = Math.hypot(ivx, ivz) > 40, still = Math.hypot(dx, dz) < 1e-4;
      if (still || tele) { N.pvx = 0; N.pvz = 0; } else { N.pvx = (N.pvx || 0) + (ivx - (N.pvx || 0)) * kk; N.pvz = (N.pvz || 0) + (ivz - (N.pvz || 0)) * kk; }   // parou: zera na hora (sem "escorregar" para os outros)
      N.lpx = player.x; N.lpz = player.z; }
    const mvx = Math.hypot(N.pvx, N.pvz) < 0.15 || player.sit ? 0 : +N.pvx.toFixed(2), mvz = mvx === 0 ? 0 : +N.pvz.toFixed(2);
    if (N.online && (now - lastSend > 100 || (lastSent && (lastSent.vx || lastSent.vz) && !mvx && !mvz))) {
      const st = Object.assign({ vx: mvx, vz: mvz, ts: Math.round(Date.now() + N.offset), x: +player.x.toFixed(2), z: +player.z.toFixed(2), a: +player.a.toFixed(3), car: player.car ? 1 : 0, jt: player.jt || 0, em: player.em || '', et: player.emN || 0, bp: player.bp || '', bl: typeof bolaNet === 'function' ? bolaNet() : 0, si: player.sit ? +player.sit.y.toFixed(3) : 0, ob: player.onBus ? 1 : 0 }, H.fields());
      const hk = JSON.stringify(H.fields());
      const moved = N.force || !lastSent || (st.vx !== lastSent.vx && (!st.vx || !lastSent.vx)) || Math.abs(st.x - lastSent.x) > 0.02 || Math.abs(st.z - lastSent.z) > 0.02 || Math.abs(st.a - lastSent.a) > 0.02 || st.car !== lastSent.car || st.jt !== lastSent.jt || st.et !== lastSent.et || st.bp !== lastSent.bp || st.si !== lastSent.si || st.ob !== lastSent.ob || String(st.bl) !== String(lastSent.bl) || hk !== lastSent.hk;
      if (moved || now - lastSend > 5000) { N.force = false; const path = N.base + 'players/' + N.uid; st.t = firebase.database.ServerValue.TIMESTAMP; N.db.ref(path).update(st).catch(() => N.online && N.db.ref(path).set(N.full())); lastSent = Object.assign({ hk }, st); lastSend = now; }
    }
    const serverNow = Date.now() + N.offset;
    H.tick(dt); M.tick(dt);
    for (const [uid, o] of N.others) {
      o.stale = o.t && serverNow - o.t > 60000;
      if (o.stale) continue;
      const k = Math.min(1, dt * 10), px = o.x, pz = o.z, Bf = o.buf;
      if (Bf && Bf.length) {   // interpolação com um pequeno atraso (curva usando as velocidades); se faltar posição nova, prevê um pouco
        const rt = serverNow - N.IDELAY, q = N.interp(Bf, rt, o.a), dk = Math.exp(-dt * 9);
        if (o.ofx) { o.ofx *= dk; o.ofz *= dk; if (Math.hypot(o.ofx, o.ofz) < 0.003) o.ofx = o.ofz = 0; }
        o.x = q[0] + (o.ofx || 0); o.z = q[1] + (o.ofz || 0); o.a = q[3] ? q[2] : (() => { let d = q[2] - o.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return o.a + d * k; })();
        while (Bf.length > 2 && Bf[1].ts < rt - 1000) Bf.shift();
      } else {   // jogador com versão antiga: persegue a última posição
        o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
        let da = o.ta - o.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; o.a += da * k; }
      const v = Math.hypot(o.x - px, o.z - pz) / Math.max(dt, 1e-3);
      o.speed += (v - o.speed) * Math.min(1, dt * 6); o.walk += dt * o.speed * 2.3 / (1 + 0.09 * Math.max(0, o.speed - 4.2));
      if (o.car) { o.ped = (o.ped || 0) + dt * o.speed / 0.25 / 2.2; o.wr = (o.wr || 0) + dt * o.speed / 0.29; }   // de bicicleta: pedais e rodas giram
      { const tj = (serverNow - (o.jt || 0)) / 1000, was = o.jy || 0; o.jy = jumpArc(tj); if (was > 0 && o.jy === 0 && tj < 1.2) o.land = 0.2; if (o.land > 0) o.land -= dt; }
      const vis = H.vis(uid, o);
      o.gun = H.code && ((H.role(uid) === 'seeker' && H.phase() === 'seek') || H.role(uid) === 'mam') ? o.ap : undefined; o.sl = H.role(uid) === 'mam';
      if (vis === 'prop') buildProp(B, o.pr, o.x, o.z, o.pa, { col: o.pc, s: o.ps });
      else if (vis === 'person') { if (o.ob) busMesh(B, o.x, o.z, o.a, ''); else buildPlayer(B, o, o.look); }
    }
    H.draw(B); M.draw(B);
    if (N.online) onlTxt.textContent = '● ' + (1 + [...N.others.values()].filter(o => !o.stale).length) + (N.base ? ' na sala' : ' online');
  };
  N.labels = VP => {
    const now = performance.now();
    const place = (el, x, y, z, up) => { const q = xform(VP, [x, y, z]); if (q[3] > 0 && Math.abs(q[0]) < 1.2 && Math.abs(q[1]) < 1.2) { el.style.display = 'block'; el.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,${up})`; } else el.style.display = 'none'; };
    for (const [uid, o] of N.others) {
      const lb = H.label(uid, o), vis = H.vis(uid, o);
      const y = surfAt(o.x, o.z) + (vis === 'prop' ? (PROPDEF[o.pr] || { h: 1.5 }).h + 0.45 : o.car ? 2.3 : 2.25), far = Math.hypot(o.x - player.x, o.z - player.z) > 220;
      if (o.stale || far || vis === 'none') { o.el.style.display = 'none'; if (o.bub) o.bub.style.display = 'none'; continue; }
      if (lb === null) o.el.style.display = 'none';
      else { if (o.el.textContent !== lb) o.el.textContent = lb; o.el.classList.toggle('seeker', !!H.code && uid === (H.meta || {}).seeker && H.phase() !== 'lobby'); place(o.el, o.x, y, o.z, '-100%'); }
      if (o.bub) { if (now < o.bubUntil && (lb !== null || o.bubTaunt)) place(o.bub, o.x, y + (lb === null ? 0.2 : 0.9), o.z, '-115%'); else o.bub.style.display = 'none'; }
    }
    M.labelsUI(VP, place);
    if (myBubble.style.display === 'block') { const q = xform(VP, [player.x, surfAt(player.x, player.z) + 3.1, player.z]); myBubble.style.transform = `translate(${(q[0] * 0.5 + 0.5) * innerWidth}px,${(-q[1] * 0.5 + 0.5) * innerHeight}px) translate(-50%,-115%)`; }
  };
  // ======================= ESCONDE-ESCONDE (prop hunt) =======================
  const H = { code: null, meta: null, caught: {}, myProp: null, locked: false, hp: 100, tt: 0, round: -1, lastShot: 0, lastTauntAt: 0, tracer: null, ending: -1, refs: [], hostT: 0, uiT: 0 };
  N.hunt = H;
  const TS = () => firebase.database.ServerValue.TIMESTAMP;
  const sNow = () => Date.now() + N.offset;
  const nameOf = uid => uid === N.uid ? N.name : ((N.others.get(uid) || {}).n || '?');
  const toastEl = $('toast');
  let toastT = null;
  function toast(m, ms) { toastEl.textContent = m; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => toastEl.style.display = 'none', ms || 2600); }
  H.present = () => [N.uid, ...[...N.others].filter(([, o]) => !o.stale).map(([u]) => u)];
  H.phase = () => {
    const m = H.meta; if (!H.code || !m) return 'lobby';
    if (m.game === 'mamona') return m.phase === 'play' ? 'mamona' : m.phase === 'end' ? 'end' : 'lobby';
    if (m.phase === 'play') return sNow() - (m.t0 || 0) < (m.hide || 45) * 1000 ? 'hide' : 'seek';
    return m.phase === 'end' ? 'end' : 'lobby';
  };
  H.role = uid => {
    const m = H.meta, ph = H.phase(); if (ph === 'lobby' || !m) return 'lobby';
    if (!m.parts || !m.parts[uid]) return 'spec';
    if (ph === 'mamona') return (uid === N.uid ? M.dead : (N.others.get(uid) || {}).mdd) ? 'out' : 'mam';
    if (uid === m.seeker) return 'seeker';
    return H.caught[uid] ? 'out' : 'hider';
  };
  H.fields = () => H.code ? { pr: H.myProp ? H.myProp.k : '', pa: H.myProp ? +(player.a + H.myProp.off).toFixed(3) : 0, pc: H.myProp && H.myProp.col ? H.myProp.col.join(',') : '', ps: H.myProp && H.myProp.s || 1, hp: H.hp, tt: H.tt, ap: +(player.gun || 0).toFixed(2), sh: H.shot || '', ...M.fields() } : {};
  H.vis = (uid, o) => {
    if (!H.code) return 'person';
    const ph = H.phase(); if (ph === 'lobby' || ph === 'end') return 'person';
    const r = H.role(uid);
    if (r === 'spec' || r === 'out') return 'none';
    if (r === 'hider' && o.pr && PROPDEF[o.pr]) return 'prop';
    return 'person';
  };
  H.label = (uid, o) => {
    if (!H.code) return o.n;
    const ph = H.phase(); if (ph === 'lobby' || ph === 'end') return (uid === (H.meta || {}).host ? '👑 ' : '') + o.n;
    const r = H.role(uid), me = H.role(N.uid);
    if (r === 'spec' || r === 'out') return null;
    if (r === 'mam') return o.n + ' ' + '❤'.repeat(Math.max(0, typeof o.mhp === 'number' ? o.mhp : 5));
    if (r === 'seeker') return '🎯 ' + o.n;
    return me === 'seeker' ? null : o.n;   // pegador não vê o nome de quem está escondido
  };
  // ---- desenha meu disfarce, tiro e área ----
  N.drawMe = B => {
    if (H.code && H.myProp && H.role(N.uid) === 'hider' && (H.phase() === 'hide' || H.phase() === 'seek')) { buildProp(B, H.myProp.k, player.x, player.z, player.a + H.myProp.off, H.myProp); return true; }
    return false;
  };
  H.tracers = [];
  function fpGun() { // referencial da arma na tela em primeira pessoa
    const e = H.eye, d = [H.tgt[0] - e[0], H.tgt[1] - e[1], H.tgt[2] - e[2]], L = Math.hypot(...d); d[0] /= L; d[1] /= L; d[2] /= L;
    let r = [-d[2], 0, d[0]]; const rl = Math.hypot(r[0], r[2]) || 1; r = [r[0] / rl, 0, r[2] / rl];
    const u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    const o = [e[0] + d[0] * 0.55 + r[0] * 0.2 - u[0] * 0.2, e[1] + d[1] * 0.55 + r[1] * 0.2 - u[1] * 0.2, e[2] + d[2] * 0.55 + r[2] * 0.2 - u[2] * 0.2];
    return { o, ax: d, ay: u, az: r };
  }
  const muzzle = (p, a, ap) => {
    if (p === player && cam.fp && H.eye) return P(fpGun(), 0.4, 0, 0); const c = Math.cos(a), s_ = Math.sin(a), y = surfAt(p.x, p.z) + 0.02 + 1.42 * PSC, sx = p.x - s_ * 0.39 * PSC, sz = p.z + c * 0.39 * PSC, f = Math.cos(ap) * 1.0; return [sx + c * f, y + Math.sin(ap) * 1.0, sz + s_ * f]; };
  H.draw = B => {
    const now = performance.now();
    if (cam.fp && player.gun !== undefined && H.eye && !player.sl) { // arma em primeira pessoa
      const T = fpGun(), G = hex('#26282c'), G2 = hex('#3a3d42');
      box(B, T, -0.05, 0.38, -0.035, 0.035, -0.03, 0.03, G2, G);       // ferrolho/cano
      box(B, T, -0.04, 0.05, -0.17, -0.03, -0.028, 0.028, G, G2);      // cabo
      box(B, T, -0.06, 0.06, -0.2, -0.13, -0.045, 0.045, SKIN, SKIN);  // mão
      box(B, T, 0.34, 0.37, 0.035, 0.05, -0.006, 0.006, hex('#e8e4d6'), hex('#e8e4d6'));
    }
    H.tracers = H.tracers.filter(t => now < t.until);
    for (const t of H.tracers) {
      const k = Math.min(1, (t.until - now) / 260);
      beam(B, t.a, t.b, t.small ? 0.012 + 0.012 * k : 0.035 + 0.04 * k, hex('#ffe066'), F_UNLIT);
      const fs = t.small ? 0.035 : 0.12;
      if (k > 0.55) box(B, frame(t.a[0], t.a[1] - fs, t.a[2], 0), -fs, fs, 0, fs * 2, -fs, fs, hex('#fff6c8'), hex('#ffb347'), F_UNLIT);   // clarão no cano
      box(B, frame(t.b[0], t.b[1] - 0.12, t.b[2], now * 0.02), -0.12, 0.12, 0, 0.24, -0.12, 0.12, t.hit ? hex('#ff5a3c') : hex('#d8d2c0'), t.hit ? hex('#ffb347') : hex('#a8a294'), F_UNLIT);   // impacto
    }
  };
  H.onShot = (uid, o, sh) => {
    const q = sh.split(',').map(Number); if (q.length < 5 || q.some(isNaN)) return;
    H.tracers.push({ a: muzzle(o, o.a, o.ap || 0), b: [q[1], q[2], q[3]], hit: !!q[4], until: performance.now() + (window.__trLife || 260) });
    const d = Math.hypot(o.x - player.x, o.z - player.z); const v = Math.max(0, 1 - d / 120);
    tone(220, 60, 0.14, 0.25 * v, 'square'); tone(1600, 400, 0.05, 0.12 * v, 'sawtooth');
  };
  N.setCam = (eye, tgt) => { H.eye = eye; H.tgt = tgt; };
  N.eyeH = () => (H.code && H.myProp && H.role(N.uid) === 'hider' && (H.phase() === 'hide' || H.phase() === 'seek')) ? Math.max(0.45, Math.min(1.7, PROPDEF[H.myProp.k].h * 0.85)) : 0;
  // ---- som (WebAudio) ----
  let AC = null;
  const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
  addEventListener('pointerdown', audio, { passive: true }); addEventListener('keydown', audio);
  function tone(f0, f1, dur, vol, type, delay) {
    vol *= volGain(); const ac = audio(); if (!ac || vol <= 0.002) return;
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sndTaunt = v => { tone(880, 1320, 0.16, v, 'triangle'); tone(1320, 990, 0.16, v, 'triangle', 0.18); tone(990, 1760, 0.22, v, 'triangle', 0.36); };
  const sndShot = () => { tone(220, 60, 0.14, 0.25, 'square'); tone(1600, 400, 0.05, 0.12, 'sawtooth'); };
  const sndHit = () => { tone(660, 660, 0.1, 0.25, 'square'); tone(990, 990, 0.18, 0.25, 'square', 0.1); };
  // ---- interface ----
  const roomEl = $('room'), hud = $('huntHud'), blind = $('blind'), cross = $('cross'), resEl = $('result');
  const bAct = $('btnAct'), bLock = $('btnLock'), bTaunt = $('btnTaunt'), bCar = $('btnCar');
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function roomUI() {
    if (!H.code) { roomEl.style.display = 'none'; return; }
    const m = H.meta || {}, ph = H.phase(), pres = H.present(), host = m.host === N.uid, sc = m.score || {};
    roomEl.style.display = ph === 'lobby' ? 'block' : 'none';
    $('roomCode').textContent = H.code;
    const rows = pres.map(u => { const o = u === N.uid ? { n: N.name } : N.others.get(u) || {}; return { u, n: o.n || '?', css: u === N.uid ? LOOK_CSS[N.look] : (o.el ? o.el.style.borderColor : '#888'), pts: sc[u] || 0 }; }).sort((a, b) => b.pts - a.pts);
    const html = rows.map(r => `<div><span class="dot" style="background:${r.css}"></span>${r.u === m.host ? '👑 ' : ''}${esc(r.n)}${r.u === N.uid ? ' (você)' : ''}<span class="pts">${r.pts} pts</span></div>`).join('');
    if ($('roomList').innerHTML !== html) $('roomList').innerHTML = html;
    $('cfgHide').disabled = $('cfgSeek').disabled = $('cfgGame').disabled = $('cfgBots').disabled = !host;
    if (!host && m.hide) { $('cfgHide').value = String(m.hide); $('cfgSeek').value = String(m.seek); }
    const gm = m.game === 'mamona' ? 'mamona' : 'hunt'; if ($('cfgGame').value !== gm && (!host || !H.gameTouched)) $('cfgGame').value = gm;
    if (!host && typeof m.nbc === 'number') $('cfgBots').value = String(m.nbc);
    const isM = $('cfgGame').value === 'mamona', nb = isM ? +$('cfgBots').value : 0;
    for (const id of ['cfgHideL', 'cfgSeekL']) $(id).style.display = isM ? 'none' : ''; $('cfgBotsL').style.display = isM ? '' : 'none';
    $('roomStart').style.display = host ? '' : 'none';
    $('roomStart').disabled = pres.length + nb < 2;
    $('roomMsg').textContent = host ? (pres.length + nb < 2 ? (isM ? 'Mande o código para os amigos ou ponha bots.' : 'Mande o código para os amigos. Precisa de 2 jogadores ou mais.') : isM ? 'Tudo pronto! Último de pé vence.' : 'Tudo pronto! O pegador será sorteado.') : 'Aguardando ' + nameOf(m.host) + ' começar a partida…';
  }
  function hudUI() {
    if ((H.meta || {}).game === 'mamona' && (H.meta || {}).phase === 'play') { M.hudUI(); return; }
    const ph = H.phase(), on = !!H.code && (ph === 'hide' || ph === 'seek'), m = H.meta || {}, me = H.role(N.uid);
    hud.style.display = on ? 'block' : 'none';
    document.body.classList.toggle('hunting', on); document.body.classList.toggle('inroom', !!H.code && ph === 'lobby');
    blind.style.display = on && me === 'seeker' && ph === 'hide' ? 'flex' : 'none';
    cross.style.display = on && me === 'seeker' && ph === 'seek' ? 'block' : 'none';
    document.body.classList.toggle('aim', on && me === 'seeker' && ph === 'seek');
    bCar.style.display = H.code ? 'none' : '';
    const el = (sNow() - (m.t0 || 0)) / 1000;
    if (on) {
      const alive = Object.keys(m.parts || {}).filter(u => u !== m.seeker && !H.caught[u] && H.present().includes(u)).length;
      const left = ph === 'hide' ? m.hide - el : m.hide + m.seek - el;
      $('hhTime').textContent = fmt(left);
      if (me === 'seeker') { $('hhPhase').textContent = ph === 'hide' ? 'ESPERE…' : 'PROCURE!'; $('hhInfo').textContent = `Escondidos: ${alive} · Vida ${H.hp}`; $('blindT').textContent = Math.max(0, Math.ceil(m.hide - el)); }
      else if (me === 'hider') { $('hhPhase').textContent = ph === 'hide' ? 'ESCONDA-SE!' : 'NÃO SE MEXA…'; $('hhInfo').textContent = (H.myProp ? 'Você é: ' + PROPDEF[H.myProp.k].nome : 'Chegue perto de um objeto e toque em VIRAR') + ` · 🎯 ${nameOf(m.seeker)}`; }
      else { $('hhPhase').textContent = me === 'out' ? 'VOCÊ FOI ACHADO' : 'ASSISTINDO'; $('hhInfo').textContent = `Escondidos: ${alive} · 🎯 ${nameOf(m.seeker)}`; }
      $('hhKeys').textContent = me === 'seeker' ? (ph === 'seek' ? 'Espaço: atirar · arraste o mouse para mirar' : '') : me === 'hider' ? 'Espaço: virar objeto · T: travar' + (ph === 'seek' ? ' · G: provocar' : '') : '';
      $('hpBar').style.display = me === 'seeker' ? 'block' : 'none'; $('hpBar').firstChild.style.width = H.hp + '%';
    }
    const hider = on && me === 'hider', seeker = on && me === 'seeker' && ph === 'seek';
    bAct.style.display = hider || seeker ? '' : 'none';
    bAct.classList.toggle('shoot', seeker); bAct.innerHTML = seeker ? '🎯<span>ATIRAR</span>' : '🎭<span>VIRAR</span>';
    bLock.style.display = hider && H.myProp ? '' : 'none'; bLock.classList.toggle('on', H.locked); bLock.innerHTML = H.locked ? '🔒<span>TRAVADO</span>' : '🔓<span>TRAVAR</span>';
    bTaunt.style.display = hider && ph === 'seek' ? '' : 'none';
  }
  // ---- ações ----
  H.virar = () => {
    let best = null, bd = 5;
    for (const p of PROPS) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
    if (!best) { toast('Chegue perto de um objeto: lixeira, poste, carro, arbusto, banquinho…', 3000); return; }
    H.myProp = { k: best.k, off: best.a - player.a, col: best.col, s: best.s }; H.locked = false; N.force = true;
    toast('Você virou: ' + PROPDEF[best.k].nome + '!');
  };
  H.lock = () => { if (!H.myProp) return toast('Vire um objeto primeiro'); H.locked = !H.locked; toast(H.locked ? '🔒 Travado. Não dá para andar.' : '🔓 Destravado', 1500); };
  H.taunt = auto => {
    if (performance.now() - H.lastTauntAt < 4000 && !auto) return;
    H.tt++; H.lastTauntAt = performance.now(); H.lastTauntS = sNow(); N.force = true; sndTaunt(0.18);
    toast(auto ? '📣 Provocação automática! O pegador ouviu.' : '📣 Provocou!', 1800);
  };
  H.onTaunt = (uid, o) => {
    const d = Math.hypot(o.x - player.x, o.z - player.z);
    sndTaunt(Math.max(0, 1 - d / 80) * 0.3);   // só o som: nada aparece em cima de quem provocou, o pegador tem que achar pelo ouvido
  };
  H.shoot = () => {
    const now = performance.now(); if (now - H.lastShot < 700 || !H.eye) return; H.lastShot = now;
    const m = H.meta, ox = H.tgt[0], oy = H.tgt[1], oz = H.tgt[2];
    let dx = H.tgt[0] - H.eye[0], dy = H.tgt[1] - H.eye[1], dz = H.tgt[2] - H.eye[2]; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
    const hl = Math.hypot(dx, dz) || 1e-6; let hit = null, ht = 45;
    for (const [uid, o] of N.others) {
      if (o.stale || H.role(uid) !== 'hider') continue;
      const def = o.pr && PROPDEF[o.pr] ? PROPDEF[o.pr] : { r: 0.45, h: 1.85 }, base = surfAt(o.x, o.z);
      // raio contra cilindro vertical
      const rx = o.x - ox, rz = o.z - oz, tc = (rx * dx + rz * dz) / (hl * hl);
      const cx = dx * tc - rx, cz = dz * tc - rz, dist = Math.hypot(cx, cz), R = def.r + 0.2;
      if (dist > R) continue;
      const half = Math.sqrt(R * R - dist * dist) / hl;
      for (const t of [tc - half, tc, tc + half]) { if (t < 0 || t > ht) continue; const y = oy + dy * t; if (y >= base - 0.25 && y <= base + def.h + 0.25) { hit = uid; ht = t; break; } }
    }
    const end = hit ? [ox + dx * ht, oy + dy * ht, oz + dz * ht] : (() => { let t = 0.5; while (t < 40) { const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; if (y < groundAt(x, z) || !freeAt(x, z, 0.05)) break; t += 0.5; } return [ox + dx * t, oy + dy * t, oz + dz * t]; })();
    H.tracers.push({ a: muzzle(player, player.a, player.gun || 0), b: end, hit: !!hit, small: cam.fp, until: now + (window.__trLife || 260) });
    H.nShot = (H.nShot || 0) + 1; H.shot = [H.nShot, ...end.map(v => +v.toFixed(2)), hit ? 1 : 0].join(','); N.force = true;
    sndShot();
    if (hit) { sndHit(); N.db.ref(N.base + 'caught/' + hit).set(TS()); toast('🎯 ACERTOU! Era ' + nameOf(hit) + '!'); }
    else { H.hp = Math.max(0, H.hp - 10); N.force = true; toast(H.hp > 0 ? 'Errou! −10 de vida' : 'Sua vida acabou!', 1400); }
  };
  H.act = () => { if (M.playing()) return M.shoot(); const r = H.role(N.uid), ph = H.phase(); if (r === 'hider' && (ph === 'hide' || ph === 'seek')) H.virar(); else if (r === 'seeker' && ph === 'seek') H.shoot(); };
  bAct.onclick = () => H.act(); bLock.onclick = () => H.lock(); bTaunt.onclick = () => H.taunt(false);
  for (const b of [bAct, bLock, bTaunt]) b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  window.__hunt = {
    active: () => !!H.code || !!M.local,
    frozen: () => !!H.code && ((H.role(N.uid) === 'seeker' && H.phase() === 'hide') || (H.locked && !!H.myProp && H.role(N.uid) === 'hider')),
    shoulder: () => M.aiming() || (!!H.code && H.role(N.uid) === 'seeker' && H.phase() === 'seek'),
    key: code => {
      if (M.playing()) { if (code === 'Space') { M.shoot(); return true; } return false; }
      if (!H.code) return false;
      if (code === 'Space') { H.act(); return true; }
      if (code === 'KeyT' && H.role(N.uid) === 'hider') { H.lock(); return true; }
      if (code === 'KeyG' && H.role(N.uid) === 'hider' && H.phase() === 'seek') { H.taunt(false); return true; }
      return false;
    },
  };
  // ---- rodadas ----
  function startRound(m) {
    H.myProp = null; H.locked = false; H.hp = 100; H.tt = 0; H.lastTauntS = sNow(); H.ending = -1; resEl.style.display = 'none';
    const me = H.role(N.uid);
    if (m.parts && m.parts[N.uid]) {   // todos começam juntos no ponto de partida
      player.car = false; player.cv = 0;
      let px = m.sx, pz = m.sz;
      if (me !== 'seeker') for (let k = 0; k < 30; k++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 4, x = m.sx + Math.cos(a) * r, z = m.sz + Math.sin(a) * r; if (freeAt(x, z, 0.4)) { px = x; pz = z; break; } }
      player.x = px; player.z = pz;
    }
    sys(`🎯 Rodada ${m.round}: ${nameOf(m.seeker)} é o pegador!`);
    if (me === 'hider') toast(`Esconda-se! ${nameOf(m.seeker)} é o pegador`, 3000);
    else if (me !== 'seeker') toast('Rodada em andamento: você vai assistir', 3000);
    N.force = true;
  }
  function showResult(m) {
    const sc = m.score || {}, surv = m.surv || {};
    const t = { seeker: `🎯 ${nameOf(m.seeker)} achou todo mundo!`, hiders: '🎭 Os escondidos venceram! O tempo acabou.', hiders_hp: '🎭 Os escondidos venceram! O pegador ficou sem vida.', abort: 'Rodada cancelada: o pegador saiu.' }[m.win] || 'Fim da rodada';
    $('resTitle').textContent = t;
    const ids = Object.keys(m.parts || {});
    $('resBody').innerHTML = ids.map(u => `<div>${u === m.seeker ? '🎯' : surv[u] ? '🎭' : '❌'} ${esc(nameOf(u))}<span class="pts">${sc[u] || 0} pts</span></div>`).join('');
    resEl.style.display = 'block';
    H.myProp = null; H.locked = false; N.force = true;
  }
  function onMeta(m) {
    const prev = H.meta; H.meta = m;
    if (!m) return;
    if (prev && prev.host && m.host && prev.host !== m.host) sys('👑 ' + nameOf(m.host) + ' agora é o dono da sala.');
    if (m.phase === 'play' && m.round !== H.round) { H.round = m.round; if (m.game === 'mamona') { if (m.parts && m.parts[N.uid]) M.start(m); } else startRound(m); }
    if (m.phase === 'end' && (!prev || prev.phase !== 'end')) { if (m.game === 'mamona') M.result(m); else showResult(m); }
    if (m.phase === 'lobby') { M.stop(); resEl.style.display = 'none'; H.myProp = null; H.locked = false; H.hp = 100; }
    if (H.round === -1) H.round = m.round;   // entrou com a partida rolando: espera a próxima
    roomUI();
  }
  function onCaught(c) {
    for (const u in c) if (!H.caught[u]) {
      sys(`🎯 ${nameOf((H.meta || {}).seeker)} achou ${nameOf(u)}!`);
      if (u === N.uid) { H.myProp = null; H.locked = false; N.force = true; toast('Você foi achado! Agora está assistindo.', 3000); }
    }
    H.caught = c;
  }
  H.tick = dt => {
    player.gun = undefined;
    if (!H.code) return;
    if (window.__hunt.shoulder() && H.eye) { const dx = H.tgt[0] - H.eye[0], dy = H.tgt[1] - H.eye[1], dz = H.tgt[2] - H.eye[2]; player.gun = Math.max(-1.2, Math.min(1.0, Math.atan2(dy, Math.hypot(dx, dz)))); }
    const now = performance.now();
    if (now - H.uiT > 200) { H.uiT = now; hudUI(); roomUI(); }
    const m = H.meta; if (!m) return;
    const ph = H.phase(), me = H.role(N.uid);
    // área do jogo: 200 m em volta do ponto de partida
    if ((ph === 'hide' || ph === 'seek') && (me === 'hider' || me === 'seeker')) {
      const dx = player.x - m.sx, dz = player.z - m.sz, d = Math.hypot(dx, dz), R = 200;
      if (d > R) { player.x = m.sx + dx / d * R; player.z = m.sz + dz / d * R; if (now - (H.areaT || 0) > 3000) { H.areaT = now; toast('Fique dentro da área do jogo (200 m)'); } }
    }
    // provocação automática a cada 60 s
    if (ph === 'seek' && me === 'hider' && sNow() - (H.lastTauntS || 0) > 60000) H.taunt(true);
    // dono da sala: migração e controle da rodada
    if (now - H.hostT < 500) return; H.hostT = now;
    const pres = H.present(), metaRef = N.db.ref(N.base + 'meta');
    if (m.host && !pres.includes(m.host) && pres.slice().sort()[0] === N.uid) { metaRef.child('host').set(N.uid); return; }
    if (m.host !== N.uid) return;
    if (m.phase === 'play' && m.game !== 'mamona' && H.ending !== m.round) {
      const hiders = Object.keys(m.parts || {}).filter(u => u !== m.seeker);
      const alive = hiders.filter(u => pres.includes(u) && !H.caught[u]);
      const shp = m.seeker === N.uid ? H.hp : (N.others.get(m.seeker) || {}).hp;
      const el = sNow() - m.t0;
      let win = null;
      if (!pres.includes(m.seeker)) win = 'abort';
      else if (el > m.hide * 1000 && alive.length === 0) win = 'seeker';
      else if (typeof shp === 'number' && shp <= 0) win = 'hiders_hp';
      else if (el > (m.hide + m.seek) * 1000) win = 'hiders';
      if (win) {
        H.ending = m.round;
        const sc = Object.assign({}, m.score || {}), nCaught = hiders.filter(u => H.caught[u]).length, surv = {};
        if (win !== 'abort') {
          sc[m.seeker] = (sc[m.seeker] || 0) + nCaught + (win === 'seeker' ? 2 : 0);
          for (const u of alive) { sc[u] = (sc[u] || 0) + 3; surv[u] = 1; }
        }
        metaRef.update({ phase: 'end', win, te: TS(), score: sc, surv });
      }
    } else if (m.phase === 'end' && sNow() - (m.te || 0) > 9000) metaRef.update({ phase: 'lobby' });
  };
  $('roomStart').onclick = () => {
    const m = H.meta || {}, pres = H.present();
    if (m.host === N.uid && $('cfgGame').value === 'mamona') { const nb = +$('cfgBots').value; if (pres.length + nb >= 2) M.hostStart(pres, nb); return; }
    if (m.host !== N.uid || pres.length < 2) return;
    let pool = pres.filter(u => u !== m.last); if (pool.length === 0 || pres.length === 2) pool = pres;
    const seeker = pool[Math.floor(Math.random() * pool.length)], parts = {}; pres.forEach(u => parts[u] = true);
    N.db.ref(N.base + 'caught').remove();
    N.db.ref(N.base + 'meta').update({ game: 'hunt', phase: 'play', seeker, last: seeker, parts, round: (m.round || 0) + 1, t0: TS(), hide: +$('cfgHide').value, seek: +$('cfgSeek').value, sx: +player.x.toFixed(2), sz: +player.z.toFixed(2), win: null, surv: null, te: null });
  };
  $('cfgGame').onchange = () => { H.gameTouched = true; if ((H.meta || {}).host === N.uid) N.db.ref(N.base + 'meta').update({ game: $('cfgGame').value }); roomUI(); };
  $('cfgBots').onchange = () => { if ((H.meta || {}).host === N.uid) N.db.ref(N.base + 'meta').update({ nbc: +$('cfgBots').value }); roomUI(); };
  $('mQuit').onclick = () => M.quitLocal(); $('resAgain').onclick = () => { resEl.style.display = 'none'; M.startLocal((M.local || {}).nb || 5); }; $('resQuit').onclick = () => M.quitLocal();
  for (const id of ['mQuit', 'resAgain', 'resQuit']) $(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  $('roomLeave').onclick = () => N.leave();
  $('roomMin').onclick = () => { roomEl.classList.toggle('min'); $('roomMin').textContent = roomEl.classList.contains('min') ? '+' : '–'; };
  $('roomCopy').onclick = () => { const t = H.code; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Código ' + t + ' copiado!'), () => toast('Código: ' + t)); };
  H.enter = code => {
    H.code = code; H.caught = {}; H.round = -1; H.meta = null; H.myProp = null; H.hp = 100;
    const mr = N.db.ref(N.base + 'meta'), cr = N.db.ref(N.base + 'caught');
    mr.on('value', s => onMeta(s.val())); cr.on('value', s => onCaught(s.val() || {}));
    H.refs = [mr, cr];
    sys(`Você entrou na sala ${code}. Mande o código para os amigos!`);
    roomUI(); hudUI();
  };
  H.exit = () => {
    for (const r of H.refs) r.off(); H.refs = [];
    H.code = null; H.meta = null; H.myProp = null; H.locked = false; H.caught = {}; M.stop();
    for (const el of [roomEl, hud, blind, cross, resEl, bAct, bLock, bTaunt]) el.style.display = 'none';
    bCar.style.display = ''; document.body.classList.remove('hunting', 'inroom');
  };
  // ======================= GUERRA DE MAMONA (battle royale de estilingue) =======================
  // Partida numa sala com código (online) ou sozinho contra bots (treino). Cada um começa num canto de um pedaço de ~400 m do bairro;
  // a zona fecha em etapas e quem fica fora perde vida. 5 mamonadas tiram o jogador; curativo recupera, pé de mamona dá munição.
  // Rede: tudo vai no registro do próprio jogador (players/uid): tiros (ms), acertos (mh), itens pegos (mp), vida (mhp), eliminado (md).
  // Quem atira decide se acertou (entre amigos está bom); quem leva o acerto desconta a própria vida. Os bots são simulados pelo dono da sala.
  const M = { local: null, seq: 0, shots: [], hits: [], picks: [], proj: [], bots: [], seenS: {}, seenH: {}, hp: 5, ammo: 15, dead: false, killer: '', place: 0,
    lastShot: 0, zoneT: 0, items: null, itemsSeed: null, cache: null, round: -1, feed: {}, deadSeen: {}, labels: new Map(), hurtT: 0 };
  window.__mam = M;
  const MAXHP = 5, MAXAMMO = 40, R0 = 200, SPD = 34, GRAV = 0, MAMONA_CD = 650;   // tiro reto (sem cair), alcance ~55 m
  const ZST = [[45, 30, 140], [30, 30, 90], [30, 25, 55], [25, 20, 28], [20, 20, 10], [20, 30, 0]];   // [espera, fecha, raio final] de cada etapa (s, s, m)
  const ZDMG = [6, 5, 4, 3, 2, 1.5];   // a cada quantos segundos fora da zona perde 1 de vida, por etapa
  const BOTN = ['Juninho', 'Dudu', 'Biel', 'Tiaguinho', 'Pedrinho', 'Caio', 'Rafa', 'Lipe', 'Guto', 'Vini'];
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const myId = () => M.local ? 'eu' : N.uid;
  M.meta = () => M.local ? M.local : (H.code && H.meta && H.meta.game === 'mamona' ? H.meta : null);
  M.playing = () => { const m = M.meta(); return !!m && m.phase === 'play' && (M.local || (m.parts && m.parts[N.uid])); };
  M.active = () => M.playing() && !M.dead;
  M.isHost = () => !!M.local || (!!H.code && (H.meta || {}).host === N.uid);
  M.el = () => { const m = M.meta(); return m ? (sNowM() - (m.t0 || 0)) / 1000 - 5 : 0; };   // 5 s de "prepara" antes de valer
  const sNowM = () => M.local ? Date.now() : Date.now() + N.offset;
  M.aiming = () => M.active() && M.el() > 0;
  M.nameOf = id => id === 'zona' ? 'a zona' : /^b\d+$/.test(id) ? ((M.bots[+id.slice(1)] || {}).n || 'bot') : id === myId() ? N.name || 'Você' : nameOf(id);
  // ---- zona: centros sorteados a partir da semente da partida (todos calculam igual) ----
  M.zones = m => {
    if (M.cache && M.cache.seed === m.seed) return M.cache.z;
    const r = rng(m.seed | 0), z = [{ x: m.cx, z: m.cz, r: R0 }];
    for (const [, , rn] of ZST) { const p = z[z.length - 1], a = r() * 6.2832, d = Math.sqrt(r()) * Math.max(0, p.r - rn) * 0.85; z.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, r: rn }); }
    M.cache = { seed: m.seed, z }; return z;
  };
  M.zone = (m, t) => {
    const Z = M.zones(m); let t0 = 0;
    for (let i = 0; i < ZST.length; i++) {
      const [hold, shr] = ZST[i], a = Z[i], b = Z[i + 1];
      if (t < t0 + hold) return { x: a.x, z: a.z, r: a.r, nx: b.x, nz: b.z, nr: b.r, st: i, shr: false, left: t0 + hold - t };
      if (t < t0 + hold + shr) { const f = (t - t0 - hold) / shr; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, r: a.r + (b.r - a.r) * f, nx: b.x, nz: b.z, nr: b.r, st: i, shr: true, left: t0 + hold + shr - t }; }
      t0 += hold + shr;
    }
    const L = Z[Z.length - 1]; return { x: L.x, z: L.z, r: 0, nx: L.x, nz: L.z, nr: 0, st: ZST.length - 1, shr: false, left: 0, fim: true };
  };
  // ---- lugares: pontos na rua/calçada, livres ----
  const okSpot = (x, z) => x > EX0 + 20 && x < EX1 - 20 && z > EZ0 + 20 && z < EZ1 - 20 && fieldE(x, z) <= 0.3 && freeAt(x, z, 0.5) && !inSerrinha(x, z);
  const nearSpot = (x, z, r) => { if (okSpot(x, z)) return [x, z]; for (let d = 1; d < 60; d += 1.5) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832 + d, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (okSpot(px, pz) && (!r || Math.hypot(px - r[0], pz - r[1]) < r[2])) return [px, pz]; } return [x, z]; };
  M.spawn = (m, i, n) => { const a = i / Math.max(1, n) * 6.2832 + (m.seed % 628) / 100, d = R0 * 0.62; return nearSpot(m.cx + Math.cos(a) * d, m.cz + Math.sin(a) * d, [m.cx, m.cz, R0 * 0.9]); };
  M.genItems = m => {
    if (M.itemsSeed === m.seed) return; M.itemsSeed = m.seed;
    const r = rng((m.seed | 0) ^ 0x5bd1e995), out = [];
    for (let k = 0; out.length < 60 && k < 4000; k++) { const a = r() * 6.2832, d = Math.sqrt(r()) * R0 * 0.95, x = m.cx + Math.cos(a) * d, z = m.cz + Math.sin(a) * d;
      if (!okSpot(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 9)) continue; out.push({ x, z, t: out.length % 2 ? 'cur' : 'pe', got: false }); }
    M.items = out;
  };
  M.pickedAll = () => { const s = new Set(M.picks); if (!M.local) for (const o of N.others.values()) for (const i of o.mpk || []) s.add(i); return s; };
  // ---- começo / fim ----
  const botNew = (m, i, x, z) => ({ i, n: BOTN[(i + (m.seed | 0)) % BOTN.length] + ' (bot)', x, z, a: 0, tx: x, tz: z, ta: 0, hp: MAXHP, alive: true, walk: 0, speed: 0, look: LOOKS[(i + 3) % LOOKS.length], k: 'morador',
    cd: 1.5 + i * 0.3, path: null, stuck: 0, think: 0, tgt: null, str: (i % 2 ? 1 : -1), place: 0, outT: 0, killer: '' });
  M.start = m => {
    M.dead = false; M.killer = ''; M.place = 0; M.hp = MAXHP; M.ammo = 15; M.shots = []; M.hits = []; M.picks = []; M.proj = []; M.seenS = {}; M.seenH = {}; M.feed = {}; M.deadSeen = {}; M.zoneT = 0; M.lastShot = 0;
    M.round = m.round; M.cache = null; M.itemsSeed = null; M.genItems(m); resEl.style.display = 'none'; $('resBtns').style.display = 'none';
    const ids = M.local ? ['eu'] : Object.keys(m.parts || {}).sort(), nb = m.nb | 0, n = ids.length + nb, me = ids.indexOf(myId());
    M.bots = []; for (let i = 0; i < nb; i++) { const [x, z] = M.spawn(m, ids.length + i, n); M.bots.push(botNew(m, i, x, z)); }
    if (me >= 0) { const [x, z] = M.spawn(m, me, n); player.car = false; player.cv = 0; player.x = x; player.z = z; player.a = Math.atan2(m.cz - z, m.cx - x); cam.yaw = Math.atan2(-Math.sin(player.a), -Math.cos(player.a)); if (!M.camSave) M.camSave = { d: cam.dist, p: cam.pitch }; if (!cam.fp) { cam.dist = 6; cam.pitch = 0.16; } }   // câmera perto, atrás do ombro, para mirar
    sys('🌰 Guerra de mamona! ' + n + ' na disputa. A zona começa a fechar em ' + ZST[0][0] + ' s.');
    toast('🌰 Pegue curativos 🩹 e pés de mamona 🌱. Último de pé vence!', 4000); N.force = true;
  };
  M.stop = () => { if (M.camSave && !cam.fp) { cam.dist = M.camSave.d; cam.pitch = M.camSave.p; } M.camSave = null; M.proj = []; M.bots = []; M.items = null; M.dead = false; for (const el of M.labels.values()) el.remove(); M.labels.clear(); $('mHurt').style.opacity = 0; $('mOut').style.display = 'none'; $('mQuit').style.display = 'none'; };
  M.startLocal = nb => {
    const h = W.houses[Math.floor(Math.random() * W.houses.length)], [cx, cz] = nearSpot(h[0], h[1]);
    M.local = { game: 'mamona', phase: 'play', round: (M.local ? M.local.round : 0) + 1, t0: Date.now(), seed: Math.floor(Math.random() * 1e9), cx, cz, nb: nb || 5 };
    M.start(M.local);
  };
  M.quitLocal = () => { if (!M.local) return; M.stop(); M.local = null; resEl.style.display = 'none'; hud.style.display = 'none'; cross.style.display = 'none'; bAct.style.display = 'none'; bCar.style.display = ''; document.body.classList.remove('hunting', 'aim'); sys('Você saiu da guerra de mamona.'); };
  M.hostStart = (pres, nb) => {
    const h = W.houses[Math.floor(Math.random() * W.houses.length)], [cx, cz] = nearSpot(h[0], h[1]), m = H.meta || {}, parts = {}; pres.forEach(u => parts[u] = true);
    N.db.ref(N.base + 'meta').update({ game: 'mamona', phase: 'play', parts, round: (m.round || 0) + 1, t0: TS(), seed: Math.floor(Math.random() * 1e9), cx: +cx.toFixed(1), cz: +cz.toFixed(1), nb, win: null, surv: null, te: null, rk: null, kl: null });
  };
  // ---- tiro ----
  const muzzleM = () => { if (cam.fp && H.eye) { const T = fpGun(); return P(T, 0.25, 0.02, 0); } const c = Math.cos(player.a), s_ = Math.sin(player.a); return [player.x + c * 0.7 - s_ * 0.3, floorAt(player.x, player.z) + 1.45 * PSC, player.z + s_ * 0.7 + c * 0.3]; };
  const launch = (o, p) => { const dx = p[0] - o[0], dy = p[1] - o[1], dz = p[2] - o[2], d = Math.hypot(dx, dy, dz), t = Math.max(0.05, d / SPD); return [dx / t, dy / t + 0.5 * GRAV * t, dz / t]; };
  M.shoot = () => {
    if (!M.active()) return; const now = performance.now();
    if (M.el() < 0) return; if (now - M.lastShot < MAMONA_CD || !H.eye) return;
    if (M.ammo <= 0) { if (now - (M.noAmmoT || 0) > 1500) { M.noAmmoT = now; toast('Sem mamona! Pegue num pé de mamona 🌱', 1800); } return; }
    M.lastShot = now; M.ammo--;
    let dx = H.tgt[0] - H.eye[0], dy = H.tgt[1] - H.eye[1], dz = H.tgt[2] - H.eye[2]; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
    let t = 1; while (t < 45) { const x = H.eye[0] + dx * t, y = H.eye[1] + dy * t, z = H.eye[2] + dz * t; if (y < groundAt(x, z) || (blocked(x, z) && y < groundAt(x, z) + 2.4)) break; t += 0.5; } if (t >= 45) t = 60;
    const tp = [H.eye[0] + dx * t, H.eye[1] + dy * t, H.eye[2] + dz * t], o = muzzleM(), v = launch(o, tp);
    M.fire(o, v, myId(), true);
  };
  M.fire = (o, v, who, mine) => {   // mine: quem atirou decide o acerto (eu ou, no dono da sala, os bots)
    M.proj.push({ x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2], who, mine, t: 0 });
    M.seq++; M.shots.push([M.seq, ...o.map(q => +q.toFixed(2)), ...v.map(q => +q.toFixed(2)), who === myId() ? '' : who].join(',')); while (M.shots.length > 5) M.shots.shift(); N.force = true;
    const d = Math.hypot(o[0] - player.x, o[2] - player.z), vol = Math.max(0, 1 - d / 60);
    tone(520, 170, 0.09, 0.22 * vol, 'triangle'); tone(1400, 700, 0.04, 0.08 * vol, 'square');
  };
  // alvos que um tiro pode acertar (posição do pé)
  const targets = () => {
    const T = []; const m = M.meta(); if (!m) return T;
    if (!M.dead && M.playing()) T.push({ id: myId(), x: player.x, z: player.z });
    if (!M.local) for (const [u, o] of N.others) if (!o.stale && m.parts && m.parts[u] && !o.mdd) T.push({ id: u, x: o.x, z: o.z });
    for (const b of M.bots) if (b.alive) T.push({ id: 'b' + b.i, x: b.x, z: b.z });
    return T;
  };
  M.hitEv = (target, killer) => { M.seq++; M.hits.push(M.seq + ',' + target + ',' + killer); while (M.hits.length > 12) M.hits.shift(); N.force = true; };
  const projStep = (p, dt) => {
    for (let k = 0; k < 3; k++) {
      const h = dt / 3; p.vy -= GRAV * h; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.t += h;
      const g = groundAt(p.x, p.z);
      if (p.y < g + 0.03 || (blocked(p.x, p.z) && p.y < g + 2.4) || p.t > 1.6) { p.dead = true; p.splat = performance.now(); return; }
      if (!p.mine) continue;
      for (const T of targets()) {
        if (T.id === p.who) continue;
        const fy = floorAt(T.x, T.z); if (Math.hypot(p.x - T.x, p.z - T.z) < 0.5 && p.y > fy - 0.1 && p.y < fy + 1.95 * PSC) {
          p.dead = true; p.splat = performance.now(); p.hit = true;
          if (T.id === myId()) M.hurt(p.who);
          else if (/^b\d+$/.test(T.id) && M.isHost()) M.botHurt(+T.id.slice(1), p.who);
          else M.hitEv(T.id, p.who);
          if (p.who === myId()) { sndHit(); toast('🌰 Acertou ' + M.nameOf(T.id) + '!', 1200); }
          return;
        }
      }
    }
  };
  // ---- vida ----
  M.hurt = killer => {
    if (M.dead || !M.playing()) return;
    M.hp = Math.max(0, M.hp - 1); M.hurtT = performance.now(); N.force = true;
    tone(300, 120, 0.12, 0.25, 'square');
    if (M.hp <= 0) {
      M.dead = true; M.killer = killer; M.place = M.alive().length + 1; N.force = true;
      toast('💥 Você foi eliminado por ' + M.nameOf(killer) + '! Ficou em ' + M.place + 'º. Agora está assistindo.', 5000);
      sys('💥 ' + (N.name || 'Você') + ' foi eliminado por ' + M.nameOf(killer));
    }
  };
  M.botHurt = (i, killer) => {
    const b = M.bots[i]; if (!b || !b.alive) return; b.hp--;
    if (b.hp <= 0) { b.alive = false; b.place = M.alive().length + 1; b.killer = killer;
      sys('💥 ' + b.n + ' foi eliminado por ' + M.nameOf(killer)); }
  };
  M.alive = () => { const m = M.meta(), A = []; if (!m) return A;
    if (M.playing() && !M.dead) A.push(myId());
    if (!M.local) for (const [u, o] of N.others) if (!o.stale && m.parts && m.parts[u] && !o.mdd && u !== N.uid) A.push(u);
    for (const b of M.bots) if (b.alive) A.push('b' + b.i); return A; };
  // ---- rede: o que vai no meu registro e o que leio dos outros ----
  M.fields = () => { const m = M.meta(); if (!m || M.local || m.phase === 'lobby') return {};
    const f = { mhp: M.hp, md: M.dead ? 1 : 0, mk: M.killer || '', mpl: M.place || 0, ms: M.shots.join(';'), mh: M.hits.join(';'), mp: M.picks.join('.'), mr: M.round };
    if (M.isHost()) f.bt = M.bots.map(b => [b.x.toFixed(1), b.z.toFixed(1), b.a.toFixed(2), b.hp, b.alive ? 1 : 0, (b.aim || 0).toFixed(2), b.place, b.killer || ''].join(',')).join(';');
    return f; };
  M.onRec = (uid, o, v) => {
    const m = M.meta(); o.mmr = v.mr; o.mhp = typeof v.mhp === 'number' ? v.mhp : MAXHP; o.mpl = v.mpl || 0;
    if (!m || m.phase !== 'play' || v.mr !== M.round) { o.mdd = false; o.mpk = []; return; }
    const was = o.mdd; o.mdd = !!v.md; o.mk = v.mk || '';
    if (o.mdd && !was && !M.deadSeen[uid]) { M.deadSeen[uid] = 1; sys('💥 ' + o.n + ' foi eliminado por ' + M.nameOf(o.mk)); }
    o.mpk = typeof v.mp === 'string' && v.mp ? v.mp.split('.').map(Number) : [];
    if (typeof v.ms === 'string' && v.ms) for (const e of v.ms.split(';')) { const q = e.split(','), sq = +q[0]; if (!(sq > (M.seenS[uid] || 0))) continue; M.seenS[uid] = sq;
      const n = q.slice(1, 7).map(Number); if (n.some(isNaN)) continue; M.proj.push({ x: n[0], y: n[1], z: n[2], vx: n[3], vy: n[4], vz: n[5], who: q[7] || uid, mine: false, t: 0 });
      const d = Math.hypot(n[0] - player.x, n[2] - player.z), vol = Math.max(0, 1 - d / 60); tone(520, 170, 0.09, 0.22 * vol, 'triangle'); }
    if (typeof v.mh === 'string' && v.mh) for (const e of v.mh.split(';')) { const q = e.split(','), sq = +q[0]; if (!(sq > (M.seenH[uid] || 0))) continue; M.seenH[uid] = sq;
      if (q[1] === N.uid) M.hurt(q[2] || uid); else if (/^b\d+$/.test(q[1]) && M.isHost()) M.botHurt(+q[1].slice(1), q[2] || uid); }
    if (typeof v.bt === 'string' && m.host === uid && !M.isHost()) v.bt.split(';').forEach((e, i) => { const q = e.split(',').map(Number), b = M.bots[i]; if (!b || q.length < 5) return;
      const qs = e.split(','); b.tx = q[0]; b.tz = q[1]; b.ta = q[2]; b.hp = q[3]; b.aim = q[5]; b.place = q[6] || 0; b.killer = qs[7] || '';
      if (b.alive && !q[4]) sys('💥 ' + b.n + ' foi eliminado por ' + M.nameOf(b.killer)); b.alive = !!q[4]; });
  };
  // ---- bots (só o dono da sala / treino sozinho) ----
  // caminhos pelas ruas: grafo com os pontos das ruas (a cada ~4 m) ligados entre si e nos cruzamentos; A* para ir de um ponto a outro
  let NAV = null;
  const navBuild = () => { if (NAV) return NAV; const px = [], pz = [], adj = [], G = new Map(), key = (x, z) => Math.floor(x / 6) + ',' + Math.floor(z / 6);
    const add = (x, z) => { const i = px.length; px.push(x); pz.push(z); adj.push([]); const k = key(x, z); (G.get(k) || G.set(k, []).get(k)).push(i); return i; };
    const link = (a, b) => { if (a === b || adj[a].includes(b)) return; adj[a].push(b); adj[b].push(a); };
    const road = [];
    for (const r of W.roads) { let prev = -1; const ids = [];
      for (let k = 0; k < r.pts.length - 1; k++) { const [x1, z1] = r.pts[k], [x2, z2] = r.pts[k + 1], n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 4));
        for (let j = k ? 1 : 0; j <= n; j++) { const x = x1 + (x2 - x1) * j / n, z = z1 + (z2 - z1) * j / n, i = add(x, z); road.push(ids.length ? r : r); ids.push(i); if (prev >= 0) link(prev, i); prev = i; } }
      r._nav = ids; }
    for (let i = 0; i < px.length; i++) { const gx = Math.floor(px[i] / 6), gz = Math.floor(pz[i] / 6);
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const j of G.get((gx + a) + ',' + (gz + c)) || []) if (j > i + 2 && Math.hypot(px[j] - px[i], pz[j] - pz[i]) < 4.5) link(i, j); }
    NAV = { px, pz, adj, G }; return NAV; };
  const navNear = (x, z) => { const N_ = navBuild(); let best = -1, bd = 1e9; const gx = Math.floor(x / 6), gz = Math.floor(z / 6);
    for (let R = 1; R < 8 && best < 0; R++) for (let a = -R; a <= R; a++) for (let c = -R; c <= R; c++) for (const j of N_.G.get((gx + a) + ',' + (gz + c)) || []) { const d = Math.hypot(N_.px[j] - x, N_.pz[j] - z); if (d < bd) { bd = d; best = j; } }
    return best; };
  const navPath = (a, b) => { const N_ = navBuild(); if (a < 0 || b < 0) return null; const g = new Map([[a, 0]]), from = new Map(), open = [[0, a]], done = new Set(); let it = 0;
    while (open.length && it++ < 6000) { let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k; const [, u] = open.splice(bi, 1)[0]; if (u === b) break; if (done.has(u)) continue; done.add(u);
      for (const v of N_.adj[u]) { const ng = g.get(u) + Math.hypot(N_.px[v] - N_.px[u], N_.pz[v] - N_.pz[u]); if (ng < (g.has(v) ? g.get(v) : 1e9)) { g.set(v, ng); from.set(v, u); open.push([ng + Math.hypot(N_.px[v] - N_.px[b], N_.pz[v] - N_.pz[b]), v]); } } }
    if (!from.has(b) && a !== b) return null; const out = []; for (let u = b; u !== undefined; u = from.get(u)) { out.push([N_.px[u], N_.pz[u]]); if (u === a) break; } return out.reverse(); };
  const navWp = Z => { const N_ = navBuild(), rr = Math.max(3, Z.nr * 0.7); for (let k = 0; k < 60; k++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * rr, j = navNear(Z.nx + Math.cos(a) * d, Z.nz + Math.sin(a) * d); if (j >= 0 && Math.hypot(N_.px[j] - Z.nx, N_.pz[j] - Z.nz) < Z.nr + 2) return j; } return navNear(Z.nx, Z.nz); };
  const los = (x1, z1, x2, z2) => { const d = Math.hypot(x2 - x1, z2 - z1), n = Math.ceil(d / 0.8); for (let k = 1; k < n; k++) { const f = k / n; if (blocked(x1 + (x2 - x1) * f, z1 + (z2 - z1) * f)) return false; } return true; };
  const botTick = (b, dt, m, Z) => {
    b.think -= dt; b.cd -= dt;
    const inNext = Math.hypot(b.x - Z.nx, b.z - Z.nz) < Math.max(4, Z.nr * 0.85), outNow = Math.hypot(b.x - Z.x, b.z - Z.z) > Z.r;
    if (b.think <= 0) { b.think = 0.4 + Math.random() * 0.3; b.tgt = null; let bd = 34;
      for (const T of targets()) { if (T.id === 'b' + b.i) continue; const d = Math.hypot(T.x - b.x, T.z - b.z); if (d < bd && los(b.x, b.z, T.x, T.z)) { bd = d; b.tgt = T; } } }
    let mx = 0, mz = 0, sp = 3.4;
    if (b.tgt && !outNow) { b.path = null;
      const T = b.tgt, dx = T.x - b.x, dz = T.z - b.z, d = Math.hypot(dx, dz) || 1; b.a = Math.atan2(dz, dx);
      const want = d > 22 ? 1 : d < 10 ? -0.7 : 0; if (Math.random() < dt * 0.5) b.str = -b.str;
      mx = dx / d * want - dz / d * b.str * 0.8; mz = dz / d * want + dx / d * b.str * 0.8; sp = 2.6;
      b.aim = Math.atan2(0.4, d) * 0.6;
      if (b.cd <= 0 && M.el() > 0) { b.cd = 1.3 + Math.random() * 1.2; const err = 0.6 + d * 0.06, ty = floorAt(T.x, T.z) + 1.0 + (Math.random() - 0.5) * err * 0.6;
        const tp = [T.x + (Math.random() - 0.5) * err * 2, ty, T.z + (Math.random() - 0.5) * err * 2], o = [b.x + Math.cos(b.a) * 0.6, floorAt(b.x, b.z) + 1.45 * PSC, b.z + Math.sin(b.a) * 0.6];
        M.fire(o, launch(o, tp), 'b' + b.i, true); }
    } else {
      b.aim = 0;
      b.prog = (b.prog || 0) + dt;
      if (!b.path || !b.path.length || (!inNext && b.wpz !== Z.st) || b.stuck > 1.5 || b.prog > 4) {
        if (b.prog > 4 && b.path && b.path.length && Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.z) < (b.pd || 1e9) - 1) { b.pd = Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.z); b.prog = 0; }   // está chegando: segue
        else { b.stuck = 0; b.prog = 0; b.pd = 1e9; b.wpz = Z.st; b.path = navPath(navNear(b.x, b.z), navWp(Z)) || [[Z.nx, Z.nz]]; } }
      while (b.path.length > 1 && Math.hypot(b.path[0][0] - b.x, b.path[0][1] - b.z) < 1.6) { b.path.shift(); b.prog = 0; b.pd = 1e9; }
      const wp = b.path[0]; if (b.path.length === 1 && Math.hypot(wp[0] - b.x, wp[1] - b.z) < 1.6) b.path = null;
      const dx = wp[0] - b.x, dz = wp[1] - b.z, d = Math.hypot(dx, dz) || 1; mx = dx / d; mz = dz / d; sp = outNow ? 4.6 : 3.4;
    }
    const ml = Math.hypot(mx, mz);
    if (ml > 0.05) { const ba = Math.atan2(mz, mx); let moved = false;
      for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3]) { const a = ba + off, nx = b.x + Math.cos(a) * sp * dt, nz = b.z + Math.sin(a) * sp * dt;
        if (freeAt(nx, nz, 0.35)) { b.x = nx; b.z = nz; moved = true; if (!b.tgt) b.a = a; break; } }
      b.speed = moved ? sp : 0; if (!moved) b.stuck += dt; } else b.speed = 0;
    b.walk += dt * b.speed * 2.3;
    if (outNow) { b.outT += dt; if (b.outT > ZDMG[Z.st]) { b.outT = 0; M.botHurt(b.i, 'zona'); } } else b.outT = 0;
  };
  // ---- por quadro ----
  M.tick = dt => {
    const m = M.meta();
    if (!m || m.phase !== 'play') { player.sl = false; if (M.wasOn) { M.wasOn = false; M.hudUI(); } if ((M.bots.length || M.proj.length) && (!m || m.phase === 'lobby')) M.stop(); return; }
    if (m.round !== M.round) { if (M.local || (m.parts && m.parts[N.uid])) M.start(m); else { M.round = m.round; M.genItems(m); M.dead = true; M.bots = []; for (let i = 0; i < (m.nb | 0); i++) M.bots.push(botNew(m, i, m.cx, m.cz)); } }
    M.wasOn = true; if (performance.now() - (M.uiT || 0) > 200) { M.uiT = performance.now(); M.hudUI(); }
    const el = M.el(), Z = M.zone(m, Math.max(0, el)), now = performance.now();
    if (M.active()) { player.gun = H.eye ? Math.max(-0.35, Math.min(1.0, Math.atan2(H.tgt[1] - H.eye[1], Math.hypot(H.tgt[0] - H.eye[0], H.tgt[2] - H.eye[2])))) : 0; player.sl = true; } else player.sl = false;
    // itens
    if (M.items) { const got = M.pickedAll(); M.items.forEach((it, i) => { it.got = got.has(i); });
      if (M.active()) M.items.forEach((it, i) => { if (it.got || Math.hypot(it.x - player.x, it.z - player.z) > 1.5) return;
        if (it.t === 'cur' && M.hp >= MAXHP) { if (now - (M.fullT || 0) > 2500) { M.fullT = now; toast('Vida cheia: o curativo fica aí', 1400); } return; }
        if (it.t === 'pe' && M.ammo >= MAXAMMO) return;
        it.got = true; M.picks.push(i); N.force = true;
        if (it.t === 'cur') { M.hp = Math.min(MAXHP, M.hp + 2); toast('🩹 Curativo: +2 de vida', 1400); tone(660, 990, 0.12, 0.2, 'triangle'); }
        else { M.ammo = Math.min(MAXAMMO, M.ammo + 10); toast('🌱 Pé de mamona: +10 mamonas', 1400); tone(440, 660, 0.1, 0.2, 'triangle'); } }); }
    // zona
    const outMe = M.active() && Math.hypot(player.x - Z.x, player.z - Z.z) > Z.r;
    $('mOut').style.display = outMe ? 'block' : 'none';
    if (outMe) { M.zoneT += dt; if (M.zoneT > ZDMG[Z.st]) { M.zoneT = 0; M.hurt('zona'); } } else M.zoneT = 0;
    $('mHurt').style.opacity = Math.max(0, 1 - (now - M.hurtT) / 450) * 0.85;
    // mamonas voando
    for (const p of M.proj) if (!p.dead) projStep(p, dt);
    M.proj = M.proj.filter(p => !p.dead || now - p.splat < 350);
    // bots
    if (M.isHost()) { for (const b of M.bots) if (b.alive) botTick(b, dt, m, Z); }
    else for (const b of M.bots) { const k = Math.min(1, dt * 8), px = b.x, pz = b.z; b.x += (b.tx - b.x) * k; b.z += (b.tz - b.z) * k; let da = b.ta - b.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; b.a += da * k;
      const v = Math.hypot(b.x - px, b.z - pz) / Math.max(dt, 1e-3); b.speed += (v - b.speed) * Math.min(1, dt * 6); b.walk += dt * b.speed * 2.3; }
    // dono: fim da partida
    if (M.isHost() && !M.ending) {
      const parts = M.local ? 1 : Object.keys(m.parts || {}).length, total = parts + (m.nb | 0), A = M.alive();
      if ((total >= 2 && A.length <= 1) || (total < 2 && A.length === 0) || el > 420) M.finish(m, A);
    }
  };
  M._sim = sec => { const m = M.meta(); if (!m) return; for (let t = 0; t < sec; t += 0.05) { m.t0 -= 50; const Z = M.zone(m, Math.max(0, M.el())); for (const p of M.proj) if (!p.dead) projStep(p, 0.05); M.proj = M.proj.filter(p => !p.dead); for (const b of M.bots) if (b.alive) botTick(b, 0.05, m, Z); } };   // teste: avança a partida sem desenhar
  M.finish = (m, A) => {
    M.ending = true; setTimeout(() => { M.ending = false; }, 3000);
    const rk = {}, kl = {}, win = A.length === 1 ? A[0] : '', kill = k => { if (k && k !== 'zona' && k in kl) kl[k]++; };
    const ids = M.local ? ['eu'] : Object.keys(m.parts || {}); for (const u of ids) kl[u] = 0; for (const b of M.bots) kl['b' + b.i] = 0;
    if (win) rk[win] = 1;
    for (const u of ids) { if (u === myId()) { if (M.place) rk[u] = M.place; if (M.dead) kill(M.killer); } else { const o = N.others.get(u); if (o && o.mpl) rk[u] = o.mpl; if (o && o.mdd) kill(o.mk); } }
    for (const b of M.bots) { if (b.place) rk['b' + b.i] = b.place; if (!b.alive) kill(b.killer); }
    const names = {}; for (const b of M.bots) names['b' + b.i] = b.n;
    if (M.local) { Object.assign(M.local, { phase: 'end', win, rk, kl, names, te: Date.now() }); M.result(M.local); return; }
    const sc = Object.assign({}, m.score || {}); for (const u in kl) if (!/^b\d+$/.test(u)) sc[u] = (sc[u] || 0) + kl[u]; if (win && !/^b\d+$/.test(win)) sc[win] = (sc[win] || 0) + 5;
    N.db.ref(N.base + 'meta').update({ phase: 'end', win, rk, kl, names, te: TS(), score: sc });
  };
  M.result = m => {
    const names = m.names || {}, nm = id => names[id] || (id === 'eu' ? N.name || 'Você' : nameOf(id));
    $('resTitle').textContent = m.win ? (m.win === myId() ? '🏆 VOCÊ VENCEU A GUERRA DE MAMONA!' : '🏆 ' + nm(m.win) + ' venceu!') : 'Fim da partida: ninguém sobrou';
    const ids = Object.keys(Object.assign({}, m.kl || {}, m.rk || {})).sort((a, b) => ((m.rk || {})[a] || 99) - ((m.rk || {})[b] || 99));
    $('resBody').innerHTML = ids.map(u => `<div>${(m.rk || {})[u] ? (m.rk[u] + 'º') : '–'} ${esc(nm(u))}${u === myId() ? ' (você)' : ''}<span class="pts">🌰 ${(m.kl || {})[u] || 0}</span></div>`).join('');
    resEl.style.display = 'block'; $('resBtns').style.display = M.local ? 'flex' : 'none'; resEl.querySelector('.r3').style.display = M.local ? 'none' : '';
    player.sl = false; M.proj = []; $('mOut').style.display = 'none';
  };
  // ---- desenho ----
  const MAM = hex('#5a3b22'), MAM2 = hex('#3d2814'), CUR = hex('#e9c9a0'), CURR = hex('#d23a2a'), PE = hex('#3f8a3a'), PE2 = hex('#2c6a2a'), ZC = hex('#6fc3ff');
  M.draw = B => {
    const m = M.meta(); if (!m || m.phase !== 'play') return;
    const now = performance.now(), t = now / 1000;
    // estilingue em primeira pessoa
    if (cam.fp && M.active() && H.eye) { const T = fpGun(), WD = hex('#8a5a2b'), WD2 = hex('#6b4320'), RB = hex('#b0302a');
      box(B, T, 0.12, 0.15, -0.24, -0.04, -0.016, 0.016, WD, WD2);   // cabo
      box(B, T, 0.12, 0.15, -0.06, -0.035, -0.08, 0.08, WD, WD2);   // travessa
      for (const s of [-1, 1]) box(B, T, 0.12, 0.15, -0.05, 0.1, s * 0.08 - 0.014, s * 0.08 + 0.014, WD, WD2);   // forquilha
      const pull = Math.max(0, 1 - (now - M.lastShot) / 300), pch = P(T, 0.02 - 0.06 * (1 - pull), 0.08, 0);
      for (const s of [-1, 1]) beam(B, P(T, 0.135, 0.09, s * 0.08), pch, 0.008, RB);
      box(B, frame(pch[0], pch[1] - 0.015, pch[2], 0), -0.02, 0.02, 0, 0.03, -0.02, 0.02, hex('#3a2a1c'), hex('#3a2a1c'));
      box(B, T, 0.08, 0.17, -0.27, -0.16, -0.035, 0.035, SKIN, SKIN); }
    // mamonas
    for (const p of M.proj) { if (p.dead) { const k = (now - p.splat) / 350; const s = 0.05 + k * 0.25; box(B, frame(p.x, p.y - s / 2, p.z, 0), -s, s, 0, s, -s, s, p.hit ? hex('#ff5a3c') : hex('#9a8a6a'), p.hit ? hex('#ffb347') : hex('#7a6a4a'), F_UNLIT); continue; }
      box(B, frame(p.x, p.y - 0.07, p.z, p.t * 12), -0.07, 0.07, 0, 0.14, -0.07, 0.07, MAM, MAM2); if (p.t > 0.04) beam(B, [p.x - p.vx * 0.04, p.y - p.vy * 0.04, p.z - p.vz * 0.04], [p.x, p.y, p.z], 0.035, hex('#e8dcc0'), F_UNLIT); }
    // itens
    if (M.items) for (const it of M.items) { if (it.got || Math.abs(it.x - player.x) > 90 || Math.abs(it.z - player.z) > 90) continue;
      const g = groundAt(it.x, it.z), bob = Math.sin(t * 2.4 + it.x) * 0.06;
      if (it.t === 'cur') { const T = frame(it.x, g + 0.45 + bob, it.z, t * 1.5); box(B, T, -0.22, 0.22, 0, 0.04, -0.09, 0.09, CUR, CUR, F_UNLIT); box(B, T, -0.06, 0.06, 0.04, 0.05, -0.06, 0.06, CURR, CURR, F_UNLIT); box(B, T, -0.02, 0.02, 0.045, 0.055, -0.09, 0.09, CURR, CURR, F_UNLIT); box(B, T, -0.09, 0.09, 0.045, 0.055, -0.02, 0.02, CURR, CURR, F_UNLIT); }
      else { const T = frame(it.x, g, it.z, it.x); box(B, T, -0.04, 0.04, 0, 0.9, -0.04, 0.04, PE2, PE2);
        for (let k = 0; k < 5; k++) { const a = k * 1.26, Tl = frame(it.x + Math.cos(a) * 0.25, g + 0.55 + (k % 2) * 0.2, it.z + Math.sin(a) * 0.25, a); box(B, Tl, -0.22, 0.22, 0, 0.03, -0.14, 0.14, PE, PE2); }
        for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, Tm = frame(it.x + Math.cos(a) * 0.12, g + 0.95 + bob, it.z + Math.sin(a) * 0.12, 0); box(B, Tm, -0.05, 0.05, 0, 0.1, -0.05, 0.05, hex('#9a3a2a'), hex('#7a2a1a'), F_UNLIT); } } }
    // bots
    for (const b of M.bots) if (b.alive) { b.gun = b.aim !== undefined && (b.tgt || b.aim) ? b.aim : undefined; b.sl = true; buildPlayer(B, b, b.look); }
    // cerca da zona (linhas de luz) perto do jogador
    const Z = M.zone(m, Math.max(0, M.el()));
    if (Z.r > 0.5) { const n = Math.max(24, Math.min(320, Math.round(Z.r * 6.2832 / 3)));
      for (let k = 0; k < n; k++) { const a = k / n * 6.2832, x = Z.x + Math.cos(a) * Z.r, z = Z.z + Math.sin(a) * Z.r; if (Math.abs(x - player.x) > 140 || Math.abs(z - player.z) > 140) continue;
        const g = groundAt(x, z); box(B, frame(x, g - 1, z, a), -0.05, 0.05, 0, 26, -0.05, 0.05, ZC, ZC, F_UNLIT);
        if (k % 2 === 0) { const a2 = (k + 2) / n * 6.2832, x2 = Z.x + Math.cos(a2) * Z.r, z2 = Z.z + Math.sin(a2) * Z.r, g2 = groundAt(x2, z2); for (const hy of [1.2, 4, 9]) beam(B, [x, g + hy, z], [x2, g2 + hy, z2], 0.04, ZC, F_UNLIT); } } }
  };
  M.labelsUI = (VP, place) => {
    const keep = new Set();
    for (const b of M.bots) { if (!b.alive || Math.hypot(b.x - player.x, b.z - player.z) > 120) continue; keep.add(b.i);
      let el = M.labels.get(b.i); if (!el) { el = document.createElement('div'); el.className = 'lbl player'; lblLayer.appendChild(el); M.labels.set(b.i, el); }
      const tx = b.n.replace(' (bot)', '') + ' ' + '❤'.repeat(Math.max(0, b.hp)); if (el.textContent !== tx) el.textContent = tx; el.style.borderColor = '#9aa3ad';
      place(el, b.x, surfAt(b.x, b.z) + 2.25, b.z, '-100%'); }
    for (const [i, el] of M.labels) if (!keep.has(i)) el.style.display = 'none';
  };
  M.mini = (g, s) => { const m = M.meta(); if (!m || m.phase !== 'play') return; const Z = M.zone(m, Math.max(0, M.el()));
    g.save(); g.lineWidth = 6; g.strokeStyle = 'rgba(111,195,255,.95)'; g.beginPath(); g.arc((Z.x - EX0) * s, (Z.z - EZ0) * s, Math.max(1, Z.r * s), 0, 6.2832); g.stroke();
    g.setLineDash([14, 10]); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc((Z.nx - EX0) * s, (Z.nz - EZ0) * s, Math.max(1, Z.nr * s), 0, 6.2832); g.stroke(); g.restore(); };
  M.hudUI = () => {
    const m = M.meta(), on = M.playing(), el = M.el();
    hud.style.display = on ? 'block' : 'none'; document.body.classList.toggle('hunting', on); document.body.classList.toggle('inroom', false);
    blind.style.display = 'none'; bLock.style.display = 'none'; bTaunt.style.display = 'none'; bCar.style.display = on ? 'none' : '';
    const aim = on && !M.dead; cross.style.display = aim ? 'block' : 'none'; document.body.classList.toggle('aim', aim);
    bAct.style.display = aim ? '' : 'none'; bAct.classList.add('shoot'); bAct.innerHTML = '🌰<span>ATIRAR</span>';
    $('mQuit').style.display = on && M.local ? '' : 'none';
    if (!on) return;
    const Z = M.zone(m, Math.max(0, el)), A = M.alive().length;
    $('hhPhase').textContent = M.dead ? 'ELIMINADO · ASSISTINDO' : el < 0 ? 'PREPARA…' : 'GUERRA DE MAMONA';
    $('hhTime').textContent = Z.fim ? 'ZONA FECHADA' : (Z.shr ? 'FECHANDO ' : 'ZONA FECHA EM ') + fmt(Z.left);
    $('hhInfo').textContent = M.dead ? `Vivos: ${A}` : `${'❤️'.repeat(M.hp)}${'🖤'.repeat(MAXHP - M.hp)} · 🌰 ${M.ammo} · Vivos: ${A}`;
    $('hhKeys').textContent = M.dead ? '' : 'Espaço: atirar · arraste o mouse para mirar · V: primeira pessoa (aí o clique atira)';
    $('hpBar').style.display = 'none';
  };
  // ---- tela inicial: criar / entrar ----
  let pickGame = 'hunt';
  function showPick(v, g) { if (g) pickGame = g; $('lobbyMain').style.display = v ? 'none' : ''; $('huntPick').style.display = v ? '' : 'none'; msgEl.textContent = '';
    $('pickHint').textContent = pickGame === 'mamona' ? 'Estilingue de mamona: todo mundo começa espalhado num pedaço do bairro, a zona vai fechando e o último de pé vence. Dá para pôr bots na sala.' : 'Quem se esconde vira um objeto do cenário. O pegador é sorteado no começo de cada rodada.';
    $('trainRow').style.display = pickGame === 'mamona' ? '' : 'none'; }
  $('btnHunt').onclick = () => showPick(true, 'hunt');
  $('btnMam').onclick = () => showPick(true, 'mamona');
  $('btnTrain').onclick = async () => { const n = await N.lobbyName(false); if (n === null) return; if (N.sess && !(await N.sess.claim())) return; start(n || 'Morador'); if (CFG && !N.online) offPill(); showPick(false); M.startLocal(5); };
  $('btnBack').onclick = () => showPick(false);
  if (!CFG) $('btnHunt').disabled = true;
  const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  async function enterRoom(code, create) {
    const n = await N.lobbyName(true); if (n === null) return; if (N.sess && !(await N.sess.claim())) return;
    for (const b of ['btnCreate', 'btnJoin']) $(b).disabled = true;
    msgEl.textContent = create ? 'Criando sala…' : 'Entrando…';
    try {
      await N.ready();
      if (create) {
        for (let k = 0; k < 8; k++) {
          code = Array.from({ length: 6 }, () => LET[Math.floor(Math.random() * LET.length)]).join('');
          const ps = await N.db.ref('rooms/' + code + '/players').once('value');
          if (!ps.exists()) break;
        }
        await N.db.ref('rooms/' + code + '/meta').set({ host: N.uid, phase: 'lobby', round: 0, hide: 45, seek: 300, score: {}, t0: 0, game: pickGame, nbc: 3 });
        H.gameTouched = false; $('cfgGame').value = pickGame; $('cfgBots').value = '3';
        await Promise.all([N.db.ref('rooms/' + code + '/chat').remove(), N.db.ref('rooms/' + code + '/caught').remove()]);
      } else {
        const ms = await N.db.ref('rooms/' + code + '/meta').once('value');
        if (!ms.exists()) throw { message: 'Sala ' + code + ' não encontrada. Confira o código.' };
      }
      await connect(n, 'rooms/' + code + '/');
      H.enter(code); start(N.name); showPick(false);
    } catch (e) { console.error(e); msgEl.textContent = e && e.message && e.message.startsWith('Sala') ? e.message : 'Não consegui ' + (create ? 'criar' : 'entrar') + ' (' + (e.code || e.message || e) + ').'; }
    for (const b of ['btnCreate', 'btnJoin']) $(b).disabled = false;
  }
  $('btnCreate').onclick = () => enterRoom(null, true);
  $('btnJoin').onclick = () => { const c = $('roomIn').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 6) { msgEl.textContent = 'O código tem 6 letras.'; return; } enterRoom(c, false); };
  $('roomIn').addEventListener('input', () => { const i = $('roomIn'), v = i.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6); if (i.value !== v) i.value = v; });
  $('roomIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
  // ---- mundo compartilhado: um "dono" simula e manda o estado; os outros mostram ----
  N.othersList = () => N.online ? [...N.others.values()] : null;
  N.worldStart = () => {
    const W = N.db.ref('rooms/_mundo/meta'), sNow = () => Date.now() + N.offset, STALE = 5000; N.W = W; N.isHost = false; N.wh = null; N.evT = sNow();
    window.__world.setClock(N.offset);
    W.child('host').set('-').catch(() => {});   // as regras de rooms/* liberam escrita quando o 'host' da sala não está nela
    const setHost = me => { if (me === N.isHost) return; N.isHost = me;
      if (me) W.child('h').onDisconnect().remove(); else W.child('h').onDisconnect().cancel();
      window.__world.puppet(!me); };
    W.child('h').on('value', s => { N.wh = s.val(); setHost(!!(N.wh && N.wh.u === N.uid)); if (N.wh && N.wh.u !== N.uid) window.__world.puppet(true); });
    W.child('d').on('value', s => { const v = s.val(); if (v && !N.isHost && typeof v.v === 'string' && typeof v.s === 'number') window.__world.recvDogs(v.s, v.v); });
    W.child('c').on('value', s => { const v = s.val(); if (v && !N.isHost && typeof v.v === 'string' && typeof v.s === 'number') window.__world.recvCars(v.s, v.v); });
    W.child('e').on('value', s => { const v = s.val(); if (!v || typeof v.t !== 'number' || v.t <= N.evT) return; N.evT = v.t;
      if (N.isHost && v.k === 'pet' && typeof v.x === 'number') window.__world.pet(v.x, v.z, typeof v.i === 'number' ? v.i : undefined); });
    let k = 0;
    N.wTimer = setInterval(() => {
      if (!N.online) return; k++;
      const stale = !N.wh || sNow() - (N.wh.t || 0) > STALE;
      if (N.isHost && document.hidden) { /* aba escondida: o navegador pausa a animação e os carros param; deixo de cuidar do mundo para outro assumir */ }
      else if (N.isHost) {
        W.child('d').set({ s: sNow(), v: window.__world.encDogs() }).catch(() => {});
        if (k % 4 === 0) { W.child('c').set({ s: sNow(), v: window.__world.encCars() }).catch(() => {}); W.child('h').set({ u: N.uid, t: sNow() }).catch(() => {}); }
      } else if (stale && !document.hidden) {   // ninguém cuidando do mundo (ou o dono sumiu / está com a aba em segundo plano): assumo
        W.child('h').transaction(cur => (!cur || cur.u === N.uid || sNow() - (cur.t || 0) > STALE) ? { u: N.uid, t: sNow() } : undefined).catch(() => {});
      }
    }, 250);
  };
  N.worldStop = () => {
    clearInterval(N.wTimer); const W = N.W; if (!W) return;
    try { W.child('h').off(); W.child('d').off(); W.child('c').off(); W.child('e').off(); if (N.isHost) { W.child('h').onDisconnect().cancel(); W.child('h').remove(); } } catch (e) { console.error(e); }
    N.isHost = false; N.W = null; window.__world.puppet(false); window.__world.setClock(0);
  };
  // ---------------- progresso salvo na nuvem: conta Google ou código de recuperação ----------------
  // o que é salvo: fotos e fitas encontradas, lugares visitados e o perfil (nome e boneco). Configurações ficam em cada aparelho.
  const CL = N.cloud = { mode: null, code: '', last: '', busy: false };
  try { const s = JSON.parse(localStorage.getItem('mdc_cloud') || 'null'); if (s && (s.m === 'google' || (s.m === 'code' && /^[2-9A-HJ-NP-Z]{12}$/.test(s.c)))) { CL.mode = s.m; CL.code = s.c || ''; } } catch (e) {}
  const clSave = () => { try { localStorage.setItem('mdc_cloud', JSON.stringify(CL.mode ? { m: CL.mode, c: CL.code } : null)); } catch (e) {} };
  const jget = k => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const localData = () => { let p = {}; try { p = JSON.parse(localStorage.getItem('mdc_profile') || '{}') || {}; } catch (e) {}
    let b = {}; try { b = JSON.parse(localStorage.getItem('mdc_bola') || '{}') || {}; } catch (e) {}
    return { f: jget('mdc_fotos').sort(), v: jget('mdc_fitas').sort(), l: jget('mdc_visitados').sort(), p, b, q: CL.q || null }; };
  const posNow = () => { try { const q = JSON.parse(localStorage.getItem('mdc_pos') || 'null'); return q && isFinite(q.x) && isFinite(q.z) ? { x: q.x, z: q.z, a: q.a || 0, t: q.t || 0 } : null; } catch (e) { return null; } };
  CL.q = posNow(); setInterval(() => { CL.q = posNow(); }, 30000);   // a posição vai para a conta a cada 30 s (e ao sair do jogo)
  const posFlush = () => { if (!CL.mode || !N.db) return; CL.q = posNow(); const d = localData(); CL.last = JSON.stringify(d); ref().set(pack(d)).catch(() => {}); };
  addEventListener('pagehide', () => setTimeout(posFlush, 0)); document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(posFlush, 0); });
  CL.flush = posFlush;
  const pack = d => ({ f: JSON.stringify(d.f), v: JSON.stringify(d.v), l: JSON.stringify(d.l), p: JSON.stringify({ n: (d.p.n || '').slice(0, 16), c: d.p.c, k: d.p.k }), b: JSON.stringify(d.b || {}), q: JSON.stringify(d.q || null), t: firebase.database.ServerValue.TIMESTAMP });
  const unpack = o => { const j = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
    return o ? { f: j(o.f, []), v: j(o.v, []), l: j(o.l, []), p: j(o.p, {}), b: j(o.b, {}), q: j(o.q, null) } : null; };
  function applyLocal(d) {   // grava no aparelho e atualiza o que está na tela
    try { localStorage.setItem('mdc_fotos', JSON.stringify(d.f)); localStorage.setItem('mdc_fitas', JSON.stringify(d.v)); localStorage.setItem('mdc_visitados', JSON.stringify(d.l)); if (d.b) localStorage.setItem('mdc_bola', JSON.stringify(d.b));
      if (d.p && d.p.n) { const cur = JSON.parse(localStorage.getItem('mdc_profile') || '{}') || {}; if (!cur.n) localStorage.setItem('mdc_profile', JSON.stringify(Object.assign(cur, d.p))); } } catch (e) {}
    if (d.q && isFinite(d.q.x)) { const lq = posNow(); if (!lq || (d.q.t || 0) > (lq.t || 0) + 1000) {   // a conta tem uma posição mais nova (de outro aparelho): vale ela
        try { localStorage.setItem('mdc_pos', JSON.stringify(Object.assign({ car: 0 }, d.q))); } catch (e) {} CL.q = d.q;
        const lb = document.getElementById('lobby'); if (lb && lb.style.display !== 'none' && window.__posRestore) window.__posRestore(d.q); } }
    if (window.__cloudApplied) window.__cloudApplied(d);
  }
  const merge = (a, b) => { const u = (x, y) => [...new Set([...(x || []), ...(y || [])])].sort(); return { f: u(a.f, b.f), v: u(a.v, b.v), l: u(a.l, b.l), p: a.p && a.p.n ? a.p : (b.p || {}), q: (a.q && b.q) ? ((a.q.t || 0) >= (b.q.t || 0) ? a.q : b.q) : (a.q || b.q || null), b: (() => { const r = {}; for (const k of ['s', 'c', 'p', 'g', 'gs']) { const v = Math.max(+(a.b || {})[k] || 0, +(b.b || {})[k] || 0); if (v) r[k] = v; } return r; })() }; };
  const ref = () => CL.mode === 'google' ? N.db.ref('saves/' + N.uid) : N.db.ref('recov/' + CL.code);
  async function sync() {   // junta o que está na nuvem com o que está aqui (nada se perde) e grava dos dois lados
    if (!CL.mode || !CFG) return;
    await N.ready(); if (CL.mode === 'google' && !(firebase.auth().currentUser && !firebase.auth().currentUser.isAnonymous)) { CL.mode = null; clSave(); clUi(); return; }
    const snap = await ref().once('value'), m = merge(localData(), unpack(snap.val()) || { f: [], v: [], l: [], p: {} });
    applyLocal(m); await ref().set(pack(m)); CL.last = JSON.stringify(m); clUi();
  }
  CL.sync = () => sync().catch(e => { console.error(e); clUi('Não consegui sincronizar agora (' + (e.code || e.message || e) + ').'); });
  setInterval(() => {   // achou algo novo? sobe sozinho (a cada 5 s, só se mudou)
    if (!CL.mode || !N.db || CL.busy) return; const d = localData(), s = JSON.stringify(d); if (s === CL.last) return;
    CL.last = s; ref().set(pack(d)).catch(e => { CL.last = ''; console.error(e); });
  }, 5000);
  const ALPH = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', codeFmt = c => c.replace(/(.{4})(?=.)/g, '$1-');
  CL.google = async () => {
    if (!CFG) return; CL.busy = true; clUi('Abrindo o login do Google…');
    try {
      await N.ready(); const A = firebase.auth(), prov = new firebase.auth.GoogleAuthProvider(), before = N.uid;
      try { await A.currentUser.linkWithPopup(prov); }   // mesma pessoa de antes, agora com conta
      catch (e) { if (e.code === 'auth/credential-already-in-use' && e.credential) await A.signInWithCredential(e.credential);   // já entrou com essa conta em outro aparelho
                  else if (e.code === 'auth/provider-already-linked') {} else throw e; }
      N.uid = A.currentUser.uid; CL.mode = 'google'; CL.code = ''; clSave(); CL.busy = false; await sync(); await NK.load();
      clUi('Pronto! Seu progresso agora fica salvo na sua conta Google.');
      if (N.online && before !== N.uid) setTimeout(() => location.reload(), 1500);   // trocou de identidade no meio do online: recarrega para entrar com a nova
    } catch (e) { CL.busy = false; console.error(e);
      const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent);
      clUi(e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' ? 'Login cancelado.'
        : inApp || e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment' || e.code === 'auth/web-storage-unsupported'
        ? 'Este navegador não deixa entrar com o Google. Abra o jogo no Chrome ou no Safari, ou use um código de recuperação.'
        : e.code === 'auth/unauthorized-domain' ? 'O endereço ' + location.hostname + ' ainda não está autorizado no login do jogo. Por enquanto, use um código de recuperação. (auth/unauthorized-domain)'
        : e.code === 'auth/operation-not-allowed' ? 'O login com Google ainda não foi ativado no jogo. Por enquanto, use um código de recuperação. (auth/operation-not-allowed)'
        : 'Não consegui entrar (' + (e.code || e.message || e) + ').'); }
  };
  CL.newCode = async () => {
    if (!CFG) return; clUi('Criando código…');
    try { await N.ready(); const r = new Uint32Array(12); crypto.getRandomValues(r); CL.code = [...r].map(x => ALPH[x % 32]).join(''); CL.mode = 'code'; clSave(); await sync(); clUi('Anote o código e guarde. É com ele que você recupera o progresso em outro aparelho.'); }
    catch (e) { console.error(e); CL.mode = null; CL.code = ''; clSave(); clUi('Não consegui criar o código (' + (e.code || e.message || e) + ').'); }
  };
  CL.useCode = async raw => {
    const c = String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[I1]/g, 'L');
    if (!/^[2-9A-HJ-NP-Z]{12}$/.test(c)) { clUi('Esse código não parece certo: são 12 letras e números, como ' + codeFmt('K7QM2XPA9RTD') + '.'); return; }
    clUi('Procurando…');
    try { await N.ready(); const s = await N.db.ref('recov/' + c).once('value'); if (!s.exists()) { clUi('Não achei esse código. Confira as letras.'); return; }
      CL.mode = 'code'; CL.code = c; clSave(); await sync(); clUi('Progresso recuperado! O álbum e o mapa já estão com o que você tinha encontrado.'); }
    catch (e) { console.error(e); clUi('Não consegui buscar o código (' + (e.code || e.message || e) + ').'); }
  };
  CL.off = async () => {   // para de sincronizar; o que já está no aparelho continua
    const wasG = CL.mode === 'google'; CL.mode = null; CL.code = ''; clSave(); NK.n = ''; NK.k = ''; NK.uid = ''; NK.editing = false; nkSave(); NK.ui();
    if (wasG && window.firebase && firebase.auth) { try { await firebase.auth().signOut(); N.uid = null; if (N.online) setTimeout(() => location.reload(), 800); } catch (e) {} }
    clUi('Pronto. O progresso continua neste aparelho, mas não é mais salvo na nuvem.');
  };
  function clUi(msg) {
    const box = document.getElementById('cloudBox'); if (!box) return;
    if (!CFG) { box.style.display = 'none'; const gl = document.getElementById('cloudGl'); if (gl) gl.style.display = 'none'; return; }
    const st = box.querySelector('.cst'), u = window.firebase && firebase.auth && firebase.auth().currentUser;
    st.innerHTML = CL.mode === 'google' ? '☁️ Salvo na sua conta Google' + (u && u.email ? ' <small>(' + esc(u.email) + ')</small>' : '') + ' — sincroniza sozinho.'
      : CL.mode === 'code' ? '☁️ Salvo com o código <b class="ccode">' + codeFmt(CL.code) + '</b> — sincroniza sozinho.'
      : 'Seu progresso (fotos, fitas e lugares) está salvo só neste aparelho.';
    box.querySelector('[data-cl=google]').style.display = CL.mode ? 'none' : '';
    box.querySelector('[data-cl=new]').style.display = CL.mode ? 'none' : '';
    box.querySelector('[data-cl=use]').style.display = CL.mode === 'google' ? 'none' : '';
    box.querySelector('[data-cl=off]').style.display = CL.mode ? '' : 'none';
    box.querySelector('[data-cl=off]').textContent = CL.mode === 'google' ? 'SAIR DA CONTA' : 'PARAR DE USAR O CÓDIGO';
    const m = box.querySelector('.cmsg'); if (msg !== undefined) m.textContent = msg;
    const lb = document.getElementById('lobbyCloud');   // a mesma coisa na tela inicial
    if (lb) { lb.style.display = '';
      lb.querySelector('.lst').innerHTML = CL.mode === 'google' ? '☁️ <b>Conquistas salvas</b> na sua conta Google' + (u && u.email ? ' (' + esc(u.email) + ')' : '') + '. Pode jogar em qualquer aparelho.'
        : CL.mode === 'code' ? '☁️ <b>Conquistas salvas</b> com o código <b>' + codeFmt(CL.code) + '</b>.'
        : '☁️ <b>Entre com o Google</b> para suas conquistas (fotos, fitas e lugares) ficarem salvas e você continuar de qualquer celular ou computador.';
      lb.querySelector('.lbtns').style.display = CL.mode ? 'none' : '';
      if (CL.mode) lb.classList.remove('using');
      if (msg !== undefined) lb.querySelector('.lmsg').textContent = msg; }
  }
  CL.ui = clUi;
  // ---- conta Google em um aparelho por vez: sessoes/{uid} = { s: id deste aparelho }. Entrar em outro aparelho assume a conta; este salva e volta para o início
  const SS = N.sess = { sid: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), on: false, ref: null };
  SS.claim = async () => {
    if (CL.mode !== 'google' || !CFG) return true;
    try { await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) return true;
      const r = SS.ref = N.db.ref('sessoes/' + u.uid), cur = (await r.once('value')).val();
      if (cur && cur.s && cur.s !== SS.sid && !confirm('Sua conta está aberta em outro aparelho. Jogar aqui? (o outro aparelho salva e volta para o início)')) return false;
      await r.set({ s: SS.sid, t: firebase.database.ServerValue.TIMESTAMP, d: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'celular' : 'computador' });
      r.onDisconnect().remove(); SS.on = true;
      r.on('value', sn => { const v = sn.val(); if (!SS.on) return;
        if (!v) { r.set({ s: SS.sid, t: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); r.onDisconnect().remove(); return; }   // a conexão caiu e voltou: continua sendo este aparelho
        if (v.s !== SS.sid) SS.kicked(); });
      return true;
    } catch (e) { console.warn('sessão', e); return true; } };   // sem conexão: deixa jogar (a trava volta quando a conexão voltar)
  SS.kicked = () => { SS.on = false; try { SS.ref.onDisconnect().cancel(); SS.ref.off(); } catch (e) {}
    try { window.__savePos && window.__savePos(); } catch (e) {} if (CL.flush) CL.flush();
    try { sessionStorage.setItem('mdc_kick', '1'); } catch (e) {} setTimeout(() => location.reload(), 1200); };
  // ---- apelido fixo da conta Google: único no jogo (nickIdx/{chave} = uid) e lido de nicks/{uid} pelo placar de recordes ----
  const NK = N.nick = { n: '', k: '', uid: '', editing: false, names: {} };
  try { const c = JSON.parse(localStorage.getItem('mdc_nick') || 'null'); if (c && c.n) { NK.n = c.n; NK.k = c.k || ''; NK.uid = c.u || ''; } } catch (e) {}
  const nkSave = () => { try { localStorage.setItem('mdc_nick', JSON.stringify(NK.n ? { n: NK.n, k: NK.k, u: NK.uid } : null)); } catch (e) {} };
  NK.key = n => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 16);
  NK.isAcc = () => CL.mode === 'google';
  NK.ui = () => {
    const lbl = document.getElementById('lobbyNameLbl'), inp = document.getElementById('lobbyName'), ed = document.getElementById('nickEdit'), note = document.getElementById('nickNote'); if (!inp) return;
    if (NK.isAcc()) {
      const fixed = NK.n && !NK.editing; lbl.textContent = 'SEU APELIDO'; inp.readOnly = !!fixed; ed.style.display = fixed ? '' : 'none';
      if (fixed || (inp.dataset.acc !== '1' && NK.n)) inp.value = NK.n;
      inp.placeholder = 'Escolha seu apelido'; inp.dataset.acc = '1';
      note.textContent = fixed ? 'Fixo na sua conta: é com ele que você aparece para os outros e no placar de recordes.' : 'Escolha uma vez: o apelido fica preso à sua conta e ninguém mais pode usar.';
    } else {
      inp.dataset.acc = ''; inp.value = ''; lbl.textContent = 'SEU NOME'; inp.readOnly = true; ed.style.display = 'none'; inp.placeholder = 'Morador (visitante)';
      note.textContent = CFG ? 'Sem conta você entra como Morador 1, Morador 2… Entre com o Google (abaixo) para escolher seu apelido, que fica salvo para sempre, e aparecer no placar de recordes.' : '';
    } };
  { const ed = document.getElementById('nickEdit'); if (ed) ed.onclick = () => { NK.editing = true; NK.ui(); const i = document.getElementById('lobbyName'); i.focus(); i.select(); }; }
  NK.load = async () => {   // busca o apelido da conta (outro aparelho pode ter trocado)
    if (!NK.isAcc() || !CFG) { NK.ui(); return; }
    try { await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) return;
      const v = (await N.db.ref('nicks/' + u.uid).once('value')).val(); NK.uid = u.uid; NK.n = v && v.n ? String(v.n) : ''; NK.k = v && v.k || ''; nkSave(); } catch (e) { console.warn('apelido', e && e.code); }
    NK.ui(); };
  NK.claim = async raw => {
    const n = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 16), k = NK.key(n);
    if (k.length < 3) throw { message: 'O apelido precisa ter pelo menos 3 letras ou números.' };
    if (N.badName(n)) throw { message: 'Esse apelido é reservado. Escolha outro.' };
    await N.ready(); const u = firebase.auth().currentUser; if (!u || u.isAnonymous) throw { message: 'Entre com o Google para ter um apelido fixo.' };
    await u.getIdToken(true);
    const cur = (await N.db.ref('nicks/' + u.uid).once('value')).val() || {};
    if (cur.n !== n || cur.k !== k) {
      const own = (await N.db.ref('nickIdx/' + k).once('value')).val(); if (own && own !== u.uid) throw { message: 'O apelido "' + n + '" já é de outra pessoa. Escolha outro.' };
      const up = {}; up['nickIdx/' + k] = u.uid; up['nicks/' + u.uid] = { n, k, t: firebase.database.ServerValue.TIMESTAMP }; if (cur.k && cur.k !== k) up['nickIdx/' + cur.k] = null;
      try { await N.db.ref().update(up); } catch (e) { throw { message: /permission/i.test(e.code + e.message) ? 'Não consegui reservar esse apelido (pode já ser de outra pessoa).' : 'Não consegui salvar o apelido (' + (e.code || e.message) + ').' }; } }
    NK.uid = u.uid; NK.n = n; NK.k = k; NK.editing = false; NK.names[u.uid] = n; nkSave(); NK.ui(); };
  NK.nameOf = uid => {   // apelido atual de quem tem um recorde (busca uma vez e guarda)
    if (!uid) return ''; if (NK.names[uid] !== undefined) return NK.names[uid]; NK.names[uid] = '';
    if (N.db) N.db.ref('nicks/' + uid + '/n').once('value').then(s => { NK.names[uid] = s.val() ? String(s.val()) : ''; }).catch(() => {});
    return ''; };
  { const lb = document.getElementById('lobbyCloud');
    if (lb) { lb.addEventListener('click', e => { const b = e.target.closest('[data-cl]'); if (!b) return; const k = b.dataset.cl;
        if (k === 'google') CL.google(); else if (k === 'use') { lb.classList.toggle('using'); if (lb.classList.contains('using')) lb.querySelector('.lcode').focus(); }
        else if (k === 'go') CL.useCode(lb.querySelector('.lcode').value); });
      lb.querySelector('.lcode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') CL.useCode(e.target.value); }); } }
  { const go = () => { clUi(); NK.ui(); if (CL.mode) setTimeout(CL.sync, 1500); if (CL.mode === 'google') setTimeout(NK.load, 1200); }; if (document.readyState === 'complete') setTimeout(go, 0); else window.addEventListener('load', go); }   // o motor roda depois do load
  N.worldEvent = ev => { if (N.W) N.W.child('e').set(Object.assign({ u: N.uid, t: Date.now() + N.offset }, ev)).catch(() => {}); };
  return N;
})();

