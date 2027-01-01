// ================= celular do personagem: mapa e Koé (mensagens) =================
// Abre no botão do canto, na tecla K (ou M, direto no mapa). O mapa é o canvas #mini de sempre (12-controles-mapas), agora só dentro do celular.
// Koé: o grupo é o chat do online (chat/ ou rooms/X/chat). Conversa privada: koe/{quem recebe}/{mensagem} = { u, n, m, t }; só quem recebe lê, e o aparelho
// apaga do servidor assim que recebe. O histórico fica só nesta aba (sessionStorage). Bloqueio: koeBloq/{eu}/{pessoa} = true (as regras recusam a mensagem).
const FONE = { on: false, tela: 'casa', conv: null, z: 3, cx: null, cz: null, nGrupo: 0, C: new Map(), bloq: {}, sem: false, ref: null, uid: '', avT: 0, ultimo: 0 };
const foneEl = id => document.getElementById(id), foneNet = () => window.__net, KOE_CORES = ['#c2452d', '#2f6fb5', '#3c8a45', '#8a4fb0', '#b8741a', '#1f8a8a', '#a83a6e', '#56606e'];
try { FONE.bloq = JSON.parse(localStorage.getItem('mdc_koe_bloq') || '{}') || {}; } catch (e) { FONE.bloq = {}; }
const koeBloqueado = u => !!(u && Object.prototype.hasOwnProperty.call(FONE.bloq, u));
const koeCor = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return KOE_CORES[h % KOE_CORES.length]; };
const koeHora = t => { const d = new Date(t || Date.now()); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const foneNo = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const koeGrupoNome = () => { const N = foneNet(); return N && N.base ? 'Sala ' + N.base.split('/')[1] : 'Grupo da Colina'; };
const koeNome = u => { const N = foneNet(), o = N && N.others.get(u), c = FONE.C.get(u); return (o && o.n) || (c && c.n) || FONE.bloq[u] || '?'; };
const koeVendo = q => FONE.on && FONE.tela === 'conv' && FONE.conv === q && !document.hidden;
// ---- abrir, fechar e trocar de tela ----
function foneAbre(tela, conv) {
  if (foneEl('lobby').style.display !== 'none') return; if (document.pointerLockElement) document.exitPointerLock();
  FONE.on = true; FONE.tela = tela || 'casa'; FONE.conv = conv || null; foneEl('foneAviso').classList.remove('on'); foneTela(); }
function foneFecha() { FONE.on = false; mini.classList.remove('big'); foneEl('fone').classList.remove('on'); if (foneEl('fone').contains(document.activeElement)) document.activeElement.blur(); }
function foneMapa() { if (FONE.on && FONE.tela === 'mapa') foneFecha(); else { FONE.cx = null; foneAbre('mapa'); } }
function foneTela() {
  const f = foneEl('fone'), T = FONE.tela; f.classList.add('on'); f.dataset.t = T; mini.classList.toggle('big', T === 'mapa');
  const priv = T === 'conv' && FONE.conv !== 'grupo'; foneEl('foneVolta').style.visibility = T === 'casa' ? 'hidden' : '';
  foneEl('foneTit').textContent = T === 'mapa' ? 'Mapa' : T === 'cfg' ? (FONE.conv ? foneEl('cfgMenu').querySelector('[data-cfg=' + FONE.conv + '] b').textContent : 'Ajustes') : T === 'koe' ? 'Koé' : T === 'conv' ? (priv ? koeNome(FONE.conv) : koeGrupoNome()) : 'Celular';
  foneEl('foneVer').style.display = priv ? '' : 'none'; foneEl('foneBloq').style.display = priv ? '' : 'none'; delete foneEl('foneBloq').dataset.sure;
  if (priv) foneEl('foneBloq').textContent = koeBloqueado(FONE.conv) ? 'DESBLOQUEAR' : 'BLOQUEAR';
  if (T === 'mapa') { drawMini(); mapSideRender(); } if (T === 'koe') koeLista(); if (T === 'cfg') foneCfg(); if (T === 'conv') koeConversa(); foneSelo(); }
function foneSelo() {   // número de mensagens novas no botão do canto e no ícone do Koé
  let n = FONE.nGrupo; for (const c of FONE.C.values()) n += c.novas || 0;
  for (const id of ['foneN', 'foneNk']) { const e = foneEl(id); e.textContent = n > 99 ? '99+' : String(n); e.style.display = n ? '' : 'none'; } }
// ---- mapa: segue o jogador; arrastar move, + e − mudam o tamanho, ◎ volta para você ----
function foneMapaPos() {
  const v = foneEl('foneMv'), W_ = v.clientWidth, H_ = v.clientHeight; if (!W_ || !H_) return;
  const w = Math.max(W_, H_ * MMW / MMH) * FONE.z / 1.6, h = w * MMH / MMW, s = w / (EX1 - EX0), x = ((FONE.cx === null ? player.x : FONE.cx) - EX0) * s, z = ((FONE.cx === null ? player.z : FONE.cz) - EZ0) * s;
  const lim = (p, tam, vis) => tam <= vis ? (vis - tam) / 2 : Math.max(vis - tam, Math.min(0, vis / 2 - p));
  mini.style.width = w + 'px'; mini.style.left = lim(x, w, W_) + 'px'; mini.style.top = lim(z, h, H_) + 'px'; FONE.s = s; }
{ const v = foneEl('foneMv'); let d = null;
  v.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; d = [e.clientX, e.clientY]; v.setPointerCapture(e.pointerId); });
  v.addEventListener('pointermove', e => { if (!d || !FONE.s) return; if (FONE.cx === null) { FONE.cx = player.x; FONE.cz = player.z; }
    FONE.cx = Math.max(EX0, Math.min(EX1, FONE.cx - (e.clientX - d[0]) / FONE.s)); FONE.cz = Math.max(EZ0, Math.min(EZ1, FONE.cz - (e.clientY - d[1]) / FONE.s)); d = [e.clientX, e.clientY]; foneMapaPos(); });
  for (const ev of ['pointerup', 'pointercancel']) v.addEventListener(ev, () => { d = null; });
  const zoom = k => { FONE.z = Math.max(1, Math.min(8, FONE.z * k)); foneMapaPos(); };
  v.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8); }, { passive: false });
  foneEl('foneMais').onclick = () => zoom(1.4); foneEl('foneMenos').onclick = () => zoom(1 / 1.4); foneEl('foneEu').onclick = () => { FONE.cx = null; foneMapaPos(); }; }
// ---- ajustes: as configurações do jogo com cara de configuração do celular (FONE.conv = categoria aberta; os botões são ligados no 12-controles-mapas) ----
function foneCfg() {
  const G = foneEl('gearPanel'), N = foneNet(), C = N && N.cloud, sel = k => { const b = G.querySelector('[data-' + k + '].sel'); return b ? b.textContent : ''; }; if (C) C.ui(); window.__cfgMark();
  foneEl('cfgMenu').classList.toggle('on', !FONE.conv); G.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.dataset.c === FONE.conv)); G.scrollTop = 0;
  const f = t => t.charAt(0) + t.slice(1).toLowerCase(); foneEl('cfg_tela').textContent = 'Gráfico: ' + (sel('px') === 'HD' ? 'HD' : f(sel('px')) || 'automático') + (LITE ? ' · modo leve' : '');
  foneEl('cfg_som').textContent = 'Volume: ' + Math.round(VOL * 100) + '%'; foneEl('cfg_ctl').textContent = 'Tamanho dos botões: ' + sel('ctl');
  foneEl('cfg_conta').textContent = C && C.mode ? 'Progresso salvo ' + (C.mode === 'code' ? 'com código' : 'no Google') : 'Só neste aparelho'; }
// ---- Koé: lista de conversas e de quem está online ----
function koeLista() {
  const L = foneEl('koeL'), N = foneNet(), on = !!(N && N.online); L.textContent = '';
  const linha = (q, nome, sub, novas, hora, cor, letra) => { const b = foneNo('button', 'kl'), a = foneNo('i', 'av', letra); a.style.background = cor; const m = foneNo('div', 'md'); m.append(foneNo('b', '', nome), foneNo('span', '', sub));
    const r = foneNo('div', 'dr'); r.append(foneNo('em', '', hora)); if (novas) r.append(foneNo('u', '', String(novas))); b.append(a, m, r); b.onclick = () => foneAbre('conv', q); L.append(b); };
  if (!on) L.append(foneNo('div', 'kv', 'Você está jogando sozinho. Entre no online para conversar com a galera.'));
  else { const H = N.hist.filter(h => !h.sys), u = H[H.length - 1]; linha('grupo', koeGrupoNome(), u ? (u.mine ? 'Você' : u.who) + ': ' + u.m : 'Todo mundo que está online', FONE.nGrupo, u ? koeHora(u.t) : '', '#2f7f5f', '#'); }
  const conv = [...FONE.C].filter(([, c]) => c.L.length).sort((a, b) => b[1].L[b[1].L.length - 1].t - a[1].L[a[1].L.length - 1].t);
  if (conv.length) { L.append(foneNo('div', 'gl', 'CONVERSAS')); for (const [k, c] of conv) { const u = c.L[c.L.length - 1], n = koeNome(k); linha(k, n, (koeBloqueado(k) ? '🚫 ' : '') + (u.mine ? 'Você: ' : '') + u.m, c.novas, koeHora(u.t), koeCor(n), n[0]); } }
  if (on) { const G = [...N.others].filter(([k]) => !(FONE.C.get(k) && FONE.C.get(k).L.length)); L.append(foneNo('div', 'gl', 'ONLINE AGORA (' + N.others.size + ')'));
    if (!N.others.size) L.append(foneNo('div', 'kv', 'Só você por enquanto.')); for (const [k, o] of G) linha(k, o.n || '?', koeBloqueado(k) ? '🚫 bloqueado' : 'Toque para mandar mensagem', 0, '', koeCor(o.n || '?'), (o.n || '?')[0]); }
  const bl = Object.keys(FONE.bloq).filter(k => !FONE.C.has(k) && !(N && N.others.has(k))); if (bl.length) { L.append(foneNo('div', 'gl', 'BLOQUEADOS')); for (const k of bl) linha(k, FONE.bloq[k], 'Toque para desbloquear', 0, '', '#56606e', '🚫'); }
}
// ---- Koé: uma conversa ----
function koeBalao(h, grupo) {
  if (h.sys) return foneNo('div', 'ks', h.m); const d = foneNo('div', 'kbal' + (h.mine ? ' eu' : ''));
  if (grupo && !h.mine) { const n = foneNo('b', '', h.who); n.style.color = h.cr ? '#c25a00' : koeCor(h.who); d.append(n); }
  d.append(foneNo('span', '', h.m), foneNo('em', h.st === 'x' ? 'x' : '', h.st === 'x' ? '⚠ não entregue' : koeHora(h.t) + (h.mine && !grupo ? h.st === 'ok' ? ' ✓' : ' …' : ''))); return d; }
function koeConversa() {
  const M = foneEl('koeM'), N = foneNet(), g = FONE.conv === 'grupo', c = FONE.C.get(FONE.conv), on = !!(N && N.online); M.textContent = '';
  const L = g ? N ? N.hist : [] : c ? c.L : []; for (const h of L.slice(-120)) M.append(koeBalao(h, g)); if (g) FONE.nGrupo = 0; else if (c) c.novas = 0;
  if (!g && !L.length) M.append(foneNo('div', 'ks', '🔒 Só vocês dois veem esta conversa.'));
  const pode = on && (g || (!FONE.sem && N.others.has(FONE.conv) && !koeBloqueado(FONE.conv))), I = foneEl('koeIn');
  I.disabled = foneEl('koeVai').disabled = !pode; I.placeholder = pode ? 'Mensagem' : !on ? 'Entre no online para conversar' : FONE.sem && !g ? 'Conversa privada ainda não ligada' : koeBloqueado(FONE.conv) ? 'Você bloqueou esta pessoa' : 'Esta pessoa saiu do bairro';
  M.scrollTop = M.scrollHeight; foneSelo(); }
const koeAtualiza = () => { if (FONE.on && FONE.tela === 'conv') koeConversa(); else if (FONE.on && FONE.tela === 'koe') koeLista(); foneSelo(); };
// ---- conversas privadas ----
const koeGuarda = () => { try { sessionStorage.setItem('mdc_koe', JSON.stringify({ u: FONE.uid, C: [...FONE.C].slice(-20).map(([k, c]) => [k, { n: c.n, novas: c.novas, L: c.L.slice(-80) }]) })); } catch (e) { /* sem armazenamento: vale só até recarregar */ } };
function koePoe(u, n, h) { let c = FONE.C.get(u); if (!c) FONE.C.set(u, c = { n, novas: 0, L: [] }); if (n) c.n = n; c.L.push(h); if (c.L.length > 80) c.L.shift(); koeGuarda(); return c; }
function koeAviso(q, nome, m) {   // chegou mensagem privada: o celular treme e mostra um aviso
  const a = foneEl('foneAviso'), b = foneEl('btnFone'); a.textContent = ''; a.append(foneNo('b', '', nome), foneNo('span', '', m)); a.onclick = () => foneAbre('conv', q); a.classList.add('on'); clearTimeout(FONE.avT); FONE.avT = setTimeout(() => a.classList.remove('on'), 6000);
  b.classList.remove('treme'); void b.offsetWidth; b.classList.add('treme'); try { if (navigator.vibrate) navigator.vibrate([60, 60, 60]); } catch (e) { /* sem vibração */ } koeSom(); }
function koeSom() { if (!AMB.ac || AMB.ac.state !== 'running' || !AMB.on) return; const t = AMB.ac.currentTime + 0.02; tone(t, 0.09, [660, 660], 0.12, AMB.ac.destination, { at: 0.005 }); tone(t + 0.12, 0.16, [990, 990], 0.12, AMB.ac.destination, { at: 0.005 }); }
function koeLiga() {   // chamado ao entrar no online
  const N = foneNet(); koeDesliga(); FONE.sem = false; FONE.nGrupo = 0;
  if (FONE.uid !== N.uid) { FONE.uid = N.uid; FONE.C.clear(); try { const s = JSON.parse(sessionStorage.getItem('mdc_koe') || 'null'); if (s && s.u === N.uid) for (const [k, c] of s.C) FONE.C.set(k, c); } catch (e) { /* começa vazio */ } }
  const r = FONE.ref = N.db.ref('koe/' + N.uid); for (const k in FONE.bloq) N.db.ref('koeBloq/' + N.uid + '/' + k).set(true).catch(() => {});
  r.on('child_added', s => { const v = s.val(); r.child(s.key).remove().catch(() => {}); if (!v || typeof v.m !== 'string' || typeof v.u !== 'string' || koeBloqueado(v.u)) return;
    const o = N.others.get(v.u), nome = (o && o.n) || String(v.n || '?').slice(0, 16), c = koePoe(v.u, nome, { m: v.m.slice(0, 300), t: (v.t || 0) - N.offset });
    if (koeVendo(v.u)) koeConversa(); else { c.novas++; koeGuarda(); koeAviso(v.u, nome, v.m.slice(0, 80)); koeAtualiza(); } },
  () => { FONE.sem = true; koeAtualiza(); });   // as regras novas ainda não foram coladas no Firebase
  koeAtualiza(); }
function koeDesliga() { if (FONE.ref) { try { FONE.ref.off(); } catch (e) { /* já desligado */ } FONE.ref = null; } if (FONE.on) koeAtualiza(); }
function koeManda() {
  const I = foneEl('koeIn'), m = I.value.trim(), N = foneNet(), q = FONE.conv, ag = performance.now(); if (!m || !N || !N.online || I.disabled || ag - FONE.ultimo < 600) return; FONE.ultimo = ag; I.value = '';
  if (q === 'grupo') { N.sendChat(m.slice(0, 120)); return; }
  const h = { m: m.slice(0, 300), mine: true, t: Date.now(), st: '' }; koePoe(q, koeNome(q), h); koeConversa();
  const fim = st => { h.st = st; koeGuarda(); if (koeVendo(q)) koeConversa(); };
  N.db.ref('koe/' + q).push().set({ u: N.uid, n: N.name, m: h.m, t: firebase.database.ServerValue.TIMESTAMP }).then(() => fim('ok'), () => fim('x')); }
function koeBloqueia(u) {
  const N = foneNet(), r = N && N.db && N.uid ? N.db.ref('koeBloq/' + N.uid + '/' + u) : null;
  if (koeBloqueado(u)) { delete FONE.bloq[u]; if (r) r.remove().catch(() => {}); } else { FONE.bloq[u] = koeNome(u); if (r) r.set(true).catch(() => {}); }
  try { localStorage.setItem('mdc_koe_bloq', JSON.stringify(FONE.bloq)); } catch (e) { /* vale só para esta visita */ } foneTela(); }
window.__koe = { liga: koeLiga, desliga: koeDesliga, bloqueado: koeBloqueado, gente: () => { if (FONE.on && (FONE.tela === 'koe' || (FONE.tela === 'conv' && FONE.conv !== 'grupo' && foneEl('koeIn').disabled === foneNet().others.has(FONE.conv)))) koeAtualiza(); if (FONE.on && FONE.tela === 'mapa') mapSideRender(); },
  msg: h => { if (koeVendo('grupo')) koeConversa(); else { if (!h.sys && !h.mine) FONE.nGrupo++; koeAtualiza(); } },
  escreve: () => { if (!FONE.on || FONE.tela !== 'conv' || foneEl('koeIn').disabled) return false; foneEl('koeIn').focus(); for (const k in keys) keys[k] = false; return true; } };
// ---- o personagem tira o celular do bolso, segura olhando para ele e guarda ao fechar (campo fo no online) ----
function foneEstado(p, EM) {   // w: quanto o braço direito obedece; r: 0 = mão no bolso, 1 = celular na frente do rosto; tem: celular na mão
  const quer = (p === player ? FONE.on || FOTO.on : p.fo > 0) && !EM && !p.car && p.gun === undefined, ag = performance.now(), dt = Math.min(0.1, (ag - (p.foN || ag)) / 1000); p.foN = ag;
  const q = p.foQ = Math.max(0, Math.min(1, (p.foQ || 0) + (quer ? dt / 0.95 : -dt / 0.75))); const sel = quer && (p === player ? FOTO.on && FOTO.sel : p.fo === 2), s = sm01(p.foS = Math.max(0, Math.min(1, (p.foS || 0) + (sel ? dt : -dt) / 0.4))), r = sm01((q - 0.42) / 0.58), pi = p === player ? cam.pitch : 0.12;
  return (p.foE = { eu: p === player, w: sm01(q / 0.38), r, s, pi, cab: r * (-0.3 * (1 - s) + 0.5 * pi * s), tem: q > 0.4 && !(p === player && s > 0.5) }); }   // s: 1 = braço esticado para a selfie (20c); na própria selfie o celular é a câmera e não aparece (eu: braço mais aberto, para a mão não tapar a foto)
function foneBraco(F, sw, el, erz, cabecao) {   // bolso da frente da calça -> na altura do peito
  const L = (a, b, k) => a + (b - a) * k, S0 = cabecao ? [0.72, 0.95, 0.05] : [0.5, 1.8, -0.5], S = [L(S0[0], (F.eu ? 1.3 : 1.55) + F.pi * 0.8, F.s), L(S0[1], 0.12, F.s), L(S0[2], F.eu ? -0.62 : 0.12, F.s)]; return [L(sw, L(-0.22, S[0], F.r), F.w), L(el, L(0.8, S[1], F.r), F.w), L(erz, L(0.1, S[2], F.r), F.w)]; }
function foneVox(out, FA, s) {   // celular em cubinhos (metade do tamanho), tela virada para o rosto
  const pt = vxPart('fone', (b, put) => { b(-2, 2, -9, 0, 0, 0, hex('#20242f')); b(-1, 1, -8, -1, 1, 1, hex('#6fc3e8')); b(-1, 1, -8, -8, 1, 1, hex('#f4f7fa')); b(-1, 0, -6, -5, 1, 1, hex('#f4f7fa')); b(0, 1, -3, -2, 1, 1, hex('#8fe08a')); put(0, -8, -1, hex('#c9ccd2')); });
  out.push([pt, { R: (s ? vMM(FA.R, vRx(1.6 * s)) : FA.R).map(v => v * 0.5), t: vMV(FA.R, [-0.5, -3.6, 0.9]).map((x, i) => x + FA.t[i]) }]); }
const FONE_POS = { g: -0.7, x: -0.012, y: -0.022, z: 0.024, t: 0.4 };   // como na foto do Lucas: o celular fica em diagonal com o braço (g), apoiado nos dedos, e quase em pé para quem olha
function fone3d(B, M, o, ax, ay, az, f, k, R, sel) {   // celular realista na mão do modelo 3D; sel: 1 = selfie
  const jm = M.id('RightHandMiddle1'), ji = M.id('RightHandIndex1'), J = M.J[jm >= 0 ? jm : ji >= 0 ? ji : M.id('RightHand')], e = 1 / k;
  const S1 = 1 - (sel || 0), cg = Math.cos(FONE_POS.g * S1), sg = Math.sin(FONE_POS.g * S1), ct = Math.cos(FONE_POS.t * S1), st = Math.sin(FONE_POS.t * S1);
  const W_ = u => { const vx = u[0] * cg - u[1] * sg + FONE_POS.x * S1, vy = u[0] * sg + u[1] * cg + FONE_POS.y * S1, vz = u[2] - 0.034 * S1, v = [vx, vy * ct + vz * st, vz * ct - vy * st + (FONE_M[M.key]?.z || FONE_POS.z) * S1], q = vMV(R, [v[0] * e, v[1] * e, v[2] * e]), x = J[0] + q[0], y = J[1] + q[1], z = J[2] + q[2]; return [0, 1, 2].map(i => o[i] + (ax[i] * z + ay[i] * y - az[i] * x) * f); };
  const cx = 0, cy = 0.005, cz = 0.034, cx1 = 0.038, cy1 = 0.078, cz1 = 0.005, P_ = (a, b, c) => W_([cx + a * cx1, cy + b * cy1, cz + c * cz1]), N_ = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };
  const O = W_([cx, cy, cz]), face = (a, b, c, d, n, col, fl) => B.quad(P_(...a), P_(...b), P_(...c), P_(...d), N_(O, W_([cx + n[0], cy + n[1], cz + n[2]])), col, fl), PR = [34, 37, 46], CZ = [150, 155, 165];
  face([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1], PR, F_PLAIN); face([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [0, 0, -1], PR, F_PLAIN);
  face([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], [1, 0, 0], CZ, F_PLAIN); face([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, 0, 0], CZ, F_PLAIN);
  face([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], [0, 1, 0], CZ, F_PLAIN); face([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0], CZ, F_PLAIN);
  const tela = (x0, x1, y0, y1, z, c) => face([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], c, F_GLOW); tela(-0.88, 0.88, -0.93, 0.93, 1.25, [111, 195, 232]); tela(-0.88, 0.88, -0.93, -0.74, 1.5, [31, 110, 82]); tela(-0.7, 0.3, -0.5, -0.25, 1.5, [244, 247, 250]); tela(-0.3, 0.7, -0.1, 0.15, 1.5, [205, 238, 185]); }
// ---- botões ----
foneEl('btnFone').onclick = () => FONE.on ? foneFecha() : foneAbre('casa'); foneEl('foneX').onclick = foneFecha;
foneEl('foneVolta').onclick = () => FONE.tela === 'cfg' && FONE.conv ? foneAbre('cfg') : foneAbre(FONE.tela === 'conv' ? 'koe' : 'casa');
foneEl('cfgMenu').querySelectorAll('[data-cfg]').forEach(b => { b.onclick = () => foneAbre('cfg', b.dataset.cfg); });
foneEl('fone').querySelectorAll('[data-app]').forEach(b => { b.onclick = () => { const a = b.dataset.app; if (a === 'album') { foneFecha(); albumToggle(); } else if (a === 'camera') fotoAbre(); else { FONE.cx = null; foneAbre(a); } }; });
foneEl('foneVer').onclick = () => { const o = foneNet().others.get(FONE.conv); if (!o || (window.__hunt && window.__hunt.active())) return; FONE.cx = o.x; FONE.cz = o.z; foneAbre('mapa'); };
foneEl('foneBloq').onclick = () => { const b = foneEl('foneBloq'); if (!koeBloqueado(FONE.conv) && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'CONFIRMAR?'; return; } koeBloqueia(FONE.conv); };
foneEl('koeF').addEventListener('submit', e => { e.preventDefault(); koeManda(); }); foneEl('koeIn').addEventListener('focus', () => { for (const k in keys) keys[k] = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && FONE.on) foneFecha(); });
for (const id of ['fone', 'btnFone', 'foneAviso']) foneEl(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
if (window.visualViewport) { const vv = window.visualViewport, aj = () => { const f = foneEl('fone').style; f.setProperty('--vh', vv.height + 'px'); f.setProperty('--vt', vv.offsetTop + 'px'); if (FONE.on && FONE.tela === 'conv') foneEl('koeM').scrollTop = 1e9; }; vv.addEventListener('resize', aj); vv.addEventListener('scroll', aj); aj(); }   // teclado do celular aberto: o aparelho encolhe junto
function foneHora(h) { const t = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'); if (FONE.hora !== t) { FONE.hora = t; foneEl('foneHr').textContent = foneEl('foneHora').textContent = t; } }
foneSelo();
