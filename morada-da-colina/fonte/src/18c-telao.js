// ---------------- telão do palco do Parque de Exposições ----------------
// O telão branco é desenhado no 08b (TELAO.cn = cantos no mundo). Quem chega perto do palco pode pôr um vídeo do YouTube:
// no online vai para `telao` no Firebase ({v: id, t: hora do servidor em que começou, u, n}) e todo mundo assiste junto,
// cada um começando do ponto certo (agora - t). O vídeo é um iframe do YouTube posto em cima do telão com CSS 3D (matrix3d
// calculada dos 4 cantos projetados na tela), com volume pela distância. Começa mudo (o navegador só deixa tocar sozinho
// assim) e o som liga no primeiro toque/tecla do jogador.
const TEL_ID = /^[A-Za-z0-9_-]{11}$/;
TELAO.vol = (() => { try { const v = +localStorage.getItem('mdc_telao_vol'); return localStorage.getItem('mdc_telao_vol') === null ? 100 : Math.max(0, Math.min(100, v)); } catch (e) { return 100; } })();   // volume escolhido pelo jogador (cada um no seu aparelho)
function telaoId(txt) {   // aceita link de vídeo, youtu.be, shorts, live, embed ou só o id
  const s = String(txt || '').trim(); if (TEL_ID.test(s)) return s;
  const m = /(?:v=|youtu\.be\/|\/shorts\/|\/live\/|\/embed\/)([A-Za-z0-9_-]{11})/.exec(s); return m ? m[1] : null;
}
function telaoCmd(func, args) { const f = TELAO.ifr; if (!f || !f.contentWindow) return; try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) {} }
function telaoSet(st) {
  TELAO.st = st && typeof st.v === 'string' && TEL_ID.test(st.v) && typeof st.t === 'number' ? st : null;
  const key = TELAO.st ? TELAO.st.v + '@' + TELAO.st.t + '@' + (TELAO.st.s || 0) + '@' + (TELAO.st.f || 0) : '';
  if (key === TELAO.key) return; TELAO.key = key;
  if (!TELAO.box) { const b = document.createElement('div'); b.id = 'telaoBox';
    b.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px;transform-origin:0 0;pointer-events:none;visibility:hidden;z-index:-1;background:#000';   // atrás do canvas: aparece pelo buraco do telão
    const c = document.getElementById('c'); c.parentNode.insertBefore(b, c); TELAO.box = b; }
  TELAO.box.innerHTML = ''; TELAO.ifr = null;
  if (!TELAO.st) { TELAO.box.style.visibility = 'hidden'; return; }
  const s0 = typeof TELAO.st.s === 'number' ? Math.max(0, Math.min(86400, Math.floor(TELAO.st.s))) : 0, start = s0 + Math.max(0, Math.floor((Date.now() + (TELAO.off || 0) - TELAO.st.t) / 1000)), f = document.createElement('iframe');
  const fita = typeof TELAO.st.f === 'number' && VHS.tapes[TELAO.st.f - 1] && VHS.tapes[TELAO.st.f - 1].video === TELAO.st.v ? VHS.tapes[TELAO.st.f - 1] : null;   // fita com mais de um vídeo: toca em sequência
  f.src = 'https://www.youtube.com/embed/' + TELAO.st.v + '?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&enablejsapi=1&modestbranding=1&start=' + start + (fita && fita.more ? '&playlist=' + [fita.video, ...fita.more].join(',') : '') + '&origin=' + encodeURIComponent(location.origin);
  f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Telão'; f.style.cssText = 'width:100%;height:100%;border:0;pointer-events:none';
  f.onload = () => { telaoCmd('playVideo'); TELAO.volT = 0; };
  TELAO.box.appendChild(f); TELAO.ifr = f;
}
// liga o som no primeiro gesto do jogador (o navegador exige um toque antes de tocar áudio)
for (const ev of ['pointerdown', 'keydown', 'touchstart']) document.addEventListener(ev, () => { if (!TELAO.som) { TELAO.som = true; TELAO.volT = 0; } }, { capture: true, passive: true });
// a cada quadro: encaixa o iframe nos 4 cantos do telão na tela, esconde quando não dá para ver, acerta o volume
function telaoFrame(VP, dt) {
  const near = TELAO.mesa && Math.hypot(player.x - TELAO.mesa[0], player.z - TELAO.mesa[2]) < 2.3 && !VHS.near; TELAO.near = !!near;   // só perto do notebook da mesa de projeção
  const btn = document.getElementById('btnTelao'); if (btn) btn.style.display = near && !TELAO.dlg ? '' : 'none';
  TELAO.vis = false; if (!TELAO.ifr || !TELAO.cn) return;
  const d = Math.hypot(player.x - TELAO.c[0], player.z - TELAO.c[2]);
  let ok = d < 160, P2 = [];
  // cantos do vídeo: um pouco para fora do telão (3%), assim um quadro de atraso da página no celular não deixa fresta; o buraco no canvas é o telão exato
  const R_ = cv.getBoundingClientRect(), [A0, A1, A2, A3] = TELAO.cn, mx_ = 0.03, ext = (p, q, r) => [p[0] + (p[0] - q[0]) * mx_ + (p[0] - r[0]) * mx_, p[1] + (p[1] - q[1]) * mx_ + (p[1] - r[1]) * mx_, p[2] + (p[2] - q[2]) * mx_ + (p[2] - r[2]) * mx_];
  const CN = [ext(A0, A1, A3), ext(A1, A0, A2), ext(A2, A3, A1), ext(A3, A2, A0)];
  if (ok) for (const p of CN) { const q = xform(VP, p); if (!(q[3] > 0.3)) { ok = false; break; } P2.push([R_.left + (q[0] * 0.5 + 0.5) * R_.width, R_.top + (-q[1] * 0.5 + 0.5) * R_.height]); }   // área real do canvas (no celular 100vh não é a altura visível)
  if (ok) { let ar = 0; for (let i = 0; i < 4; i++) { const p = P2[i], q = P2[(i + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; } if (ar <= 0) ok = false; }   // de frente (cantos no sentido do relógio na tela)
  if (ok) { const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P2, W = 960, H = 540;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
    let g = 0, h = 0; if (Math.abs(den) > 1e-9) { g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den; }
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, dd = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
    TELAO.box.style.transform = `matrix3d(${a / W},${dd / W},0,${g / W},${b / H},${e / H},0,${h / H},0,0,1,0,${c},${f},0,1)`; TELAO.box.style.visibility = 'visible'; TELAO.vis = true; }
  else TELAO.box.style.visibility = 'hidden';
  TELAO.volT -= dt; if (TELAO.volT <= 0) { TELAO.volT = 0.5;
    const vol = VHS.open ? 0 : Math.round(TELAO.vol * Math.max(0, Math.min(1, 1 - (d - 12) / 90)));
    if (TELAO.som && vol > 0) telaoCmd('unMute'); telaoCmd('setVolume', [vol]); }
}
// janelinha para colar o link
function telaoDialogo() {
  if (TELAO.dlg) return; if (document.pointerLockElement) document.exitPointerLock(); for (const k in keys) keys[k] = false;
  const w = document.createElement('div'); TELAO.dlg = w;
  w.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(5,7,12,.7)';
  const online = !!TELAO.net, podeOn = !online || CONTA_OK;
  w.innerHTML = '<div style="background:#1b2030;border:3px solid #0d1018;padding:16px;max-width:min(92vw,440px);color:#e8f0ff;font-family:VT323,monospace;font-size:20px">'
    + '<div style="font-size:24px;margin-bottom:8px">📺 Telão do palco</div>'
    + '<div class="tl-msg" style="font-size:17px;opacity:.85;margin-bottom:8px"></div>'
    + '<input class="tl-in" placeholder="Cole aqui o link do YouTube" style="width:100%;box-sizing:border-box;font-size:16px;padding:8px;margin-bottom:10px">'
    + '<label style="display:flex;align-items:center;gap:8px;margin-bottom:12px">🔊 Volume <input class="tl-vol" type="range" min="0" max="100" step="5" style="flex:1"><span class="tl-vn" style="width:3em;text-align:right"></span></label>'
    + '<div class="tl-fitas" style="margin:0 0 12px"></div>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="tbtn tl-ok">PASSAR NO TELÃO</button><button class="tbtn tl-stop" style="background:#a8322b">PARAR</button><button class="tbtn tl-x">FECHAR</button></div></div>';
  document.body.appendChild(w);
  const msg = w.querySelector('.tl-msg'), inp = w.querySelector('.tl-in'), vs = w.querySelector('.tl-vol'), vn = w.querySelector('.tl-vn');
  vs.value = String(TELAO.vol); vn.textContent = TELAO.vol + '%';
  vs.oninput = () => { TELAO.vol = +vs.value; vn.textContent = TELAO.vol + '%'; TELAO.som = true; TELAO.volT = 0; try { localStorage.setItem('mdc_telao_vol', String(TELAO.vol)); } catch (e) {} };   // o volume vale só para quem mexeu
  msg.textContent = !podeOn ? 'Entre com a sua conta Google para escolher o vídeo do telão. Você ainda pode assistir o que outra pessoa colocar.'
    : online ? 'Todo mundo que estiver no bairro vai ver e ouvir o vídeo.' : 'Você está jogando sozinho: só você vai ver o vídeo.';
  if (TELAO.st && TELAO.st.n) msg.textContent += ' Agora passando: ' + (TELAO.st.f ? 'FITA ' + String(TELAO.st.f).padStart(2, '0') + ', de ' : 'vídeo de ') + TELAO.st.n + '.';
  if (!podeOn) { inp.disabled = true; w.querySelector('.tl-ok').disabled = true; w.querySelector('.tl-stop').disabled = true; }   // o volume continua liberado para quem só assiste
  const fecha = () => { w.remove(); TELAO.dlg = null; };
  w.querySelector('.tl-x').onclick = fecha;
  w.addEventListener('keydown', e => e.stopPropagation()); w.addEventListener('keyup', e => e.stopPropagation());
  const passa = async (id, extra) => { TELAO.som = true;
    if (TELAO.net) { try { await TELAO.net.put(id, extra); fecha(); } catch (e) { console.error(e); msg.textContent = /permission|denied/i.test(String(e.code || e.message || e)) ? 'O servidor recusou (sem permissão). Confira se você entrou com o Google e se as regras do telão foram publicadas no Firebase.' : 'Não consegui pôr o vídeo (' + (e.code || e.message || e) + ').'; } }
    else { telaoSet(Object.assign({ v: id, t: Date.now() + (TELAO.off || 0), n: player.n || '' }, extra || {})); fecha(); } };
  // as fitas VHS que este jogador já achou (só elas aparecem); passar no telão não dá a fita para quem assiste
  { const box_ = w.querySelector('.tl-fitas'), fT = tapesFound(), meus = VHS.tapes.map((o, i) => [o, i]).filter(([o]) => fT.has(tapeId(o)));
    box_.innerHTML = '<div style="font-size:17px;margin-bottom:6px">📼 Suas fitas (' + meus.length + ' de ' + VHS.tapes.length + ')</div>';
    if (!meus.length) { const p_ = document.createElement('div'); p_.style.cssText = 'font-size:15px;opacity:.75'; p_.textContent = 'Você ainda não achou nenhuma fita VHS pelo bairro.'; box_.appendChild(p_); }
    else { const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;max-height:34vh;overflow:auto'; box_.appendChild(g);
      for (const [o, i] of meus) { const b = document.createElement('button'); b.className = 'tbtn'; b.disabled = !podeOn; b.style.cssText = 'padding:3px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:13px';
        const im = document.createElement('img'); im.style.cssText = 'width:100%;aspect-ratio:16/9;object-fit:cover;background:#000'; im.alt = ''; im.onerror = () => { im.style.visibility = 'hidden'; }; im.src = 'https://i.ytimg.com/vi/' + o.video + '/mqdefault.jpg';
        const lb = document.createElement('span'); lb.textContent = 'FITA ' + String(i + 1).padStart(2, '0'); b.append(im, lb);
        b.onclick = () => passa(o.video, { s: o.start || 0, f: i + 1 }); g.appendChild(b); } } }
  w.querySelector('.tl-ok').onclick = async () => { const id = telaoId(inp.value); if (!id) { msg.textContent = 'Não reconheci esse link. Use um link de vídeo do YouTube.'; return; }
    TELAO.som = true;
    if (TELAO.net) { try { await TELAO.net.put(id); fecha(); } catch (e) { console.error(e); msg.textContent = /permission|denied/i.test(String(e.code || e.message || e)) ? 'O servidor recusou (sem permissão). Confira se você entrou com o Google e se as regras do telão foram publicadas no Firebase.' : 'Não consegui pôr o vídeo (' + (e.code || e.message || e) + ').'; } }
    else { telaoSet({ v: id, t: Date.now() + (TELAO.off || 0), n: player.n || '' }); fecha(); } };
  w.querySelector('.tl-stop').onclick = async () => { if (TELAO.net) { try { await TELAO.net.put(null); } catch (e) { console.error(e); } } else telaoSet(null); fecha(); };
  setTimeout(() => inp.focus(), 50);
}
{ const b = document.createElement('button'); b.id = 'btnTelao'; b.className = 'tbtn'; b.style.cssText = 'display:none;position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:6;background:#2c3550;color:#fff;font-size:13px;padding:10px 16px;border:3px solid #0d1018;box-shadow:0 0 14px rgba(255,200,120,.6)';
  b.innerHTML = '💻 PASSAR VÍDEO NO TELÃO <span class="k">(F)</span>'; b.addEventListener('click', e => { e.stopPropagation(); telaoDialogo(); }); document.body.appendChild(b); }
window.__telao = TELAO;
window.__telaoSet = telaoSet;
