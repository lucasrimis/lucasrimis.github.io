// ---------------- portão da casa 116 + fuga dos yorkshires ----------------
function gateFrame(B, dt) {
  const G = GATE116; if (!G) return;
  const c = G.WP((G.gA + G.gB) / 2, G.BV), pd = nearestP(c[0], c[1]).d;
  if (WORLD_PUPPET) G.target = G.open;   // posição vem do dono do mundo
  else if (pd < 3.4) { G.target = 1; G.farT = 0; }
  else if (G.target === 1) {
    G.farT += dt;
    const dogInGate = DOGS.some(d => { const dx = d.x - G.T.o[0], dz = d.z - G.T.o[2], v = dx * G.T.az[0] + dz * G.T.az[2]; return Math.abs(v - G.BV) < 1.6 && (d.mode === 'escape' || d.mode === 'enter'); });
    if (G.farT > 5 && pd > 5 && !dogInGate) G.target = 0;
  }
  if (!WORLD_PUPPET) G.open += Math.max(-dt * 0.55, Math.min(dt * 0.55, G.target - G.open));
  if (!WORLD_PUPPET && !G.fired && G.open > 0.55) { G.fired = true; yorkieEscape(); }
  gateMotor('116', c[0], c[1], G.T.o[1] + 0.6, G.open, 'correr');
  // painel do portão
  const T = G.T, s = G.open * (G.gB - G.gA - 0.15), a = G.gA - s, b = G.gB - s, BV = G.BV, HC = G.HC;
  box(B, T, a, b, -0.1, HC - 0.13, BV - 0.06, BV + 0.06, hex('#d8d6ce'), hex('#cfcdc5'));
  for (let u = a + 0.08; u < b - 0.04; u += 0.14) box(B, T, u, u + 0.04, 0.05, HC - 0.18, BV - 0.085, BV - 0.06, hex('#bfbdb5'), hex('#bfbdb5'));
  box(B, T, a, b, -0.1, 0.45, BV - 0.09, BV - 0.06, hex('#a3a199'), hex('#a3a199'));
  // puxador do lado esquerdo (de quem olha da rua)
  beam(B, P(T, b - 0.3, 1.0, BV - 0.13), P(T, b - 0.3, 1.45, BV - 0.13), 0.035, hex('#5f5f5f'));
  for (const y of [1.0, 1.45]) beam(B, P(T, b - 0.3, y, BV - 0.13), P(T, b - 0.3, y, BV - 0.06), 0.03, hex('#5f5f5f'));
  box(B, T, a + 0.05, a + 0.2, -0.1, 0.0, BV - 0.04, BV + 0.04, hex('#3a3a3a'), hex('#3a3a3a'));   // rodinha
  box(B, T, b - 0.2, b - 0.05, -0.1, 0.0, BV - 0.04, BV + 0.04, hex('#3a3a3a'), hex('#3a3a3a'));
}
function blockLoop(G) {   // volta no quarteirão pelas calçadas, mantendo o quarteirão da casa sempre do mesmo lado
  const Gr = roadGraph(), out = G.WP((G.gA + G.gB) / 2, G.MV - 2.5), H = G.WP((G.gA + G.gB) / 2, G.BV + 8);
  let A = null, bd = 1e9; for (const n of Gr) { const d = Math.hypot(n.x - out[0], n.z - out[1]); if (d < bd && n.e.length) { bd = d; A = n; } }
  if (!A) return [];
  const crs = (ax, az, bx, bz) => ax * bz - az * bx;
  let first = null, sideSign = 1;
  for (const e of A.e) { const cr = crs(e.n.x - A.x, e.n.z - A.z, H[0] - A.x, H[1] - A.z); if (!first || Math.abs(cr) > Math.abs(first.cr)) first = { e, cr }; }
  sideSign = Math.sign(first.cr) || 1;
  const nodes = [A]; let prev = A, cur = first.e.n, len = first.e.L;
  for (let it = 0; it < 80 && cur !== A && len < 1600; it++) {
    nodes.push(cur);
    const ain = Math.atan2(cur.z - prev.z, cur.x - prev.x);
    let best = null;
    for (const e of cur.e) {
      if (e.n === prev && cur.e.length > 1) continue;
      let tr = Math.atan2(e.n.z - cur.z, e.n.x - cur.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr <= -Math.PI) tr += 2 * Math.PI;
      const sc = tr * sideSign; if (!best || sc > best.sc) best = { e, sc };
    }
    prev = cur; cur = best.e.n; len += best.e.L;
  }
  if (cur !== A) {   // não fechou a volta: vai e volta pela rua
    const half = nodes.slice(0, Math.min(nodes.length, 6)); nodes.length = 0; nodes.push(...half, ...half.slice(0, -1).reverse());
  } else nodes.push(A);
  const pts = [];
  for (let i = 0; i < nodes.length; i++) {   // pela calçada do lado do quarteirão
    const a = nodes[Math.max(0, i - 1)], b = nodes[Math.min(nodes.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l * sideSign, nz = dx / l * sideSign;   // normal apontando para o quarteirão
    pts.push([nodes[i].x + nx * 4.2, nodes[i].z + nz * 4.2]);
  }
  return pts;
}
function yorkieEscape() {
  const G = GATE116, loop = blockLoop(G);
  const cu = (G.gA + G.gB) / 2, inside = G.WP(cu, G.BV + 1.6), gate = G.WP(cu, G.BV), mouth = G.WP(cu, G.MV + 0.2), out = G.WP(cu, G.MV - 2.2);
  let k = 0;
  for (const d of DOGS) {
    if (!d.kind.startsWith('yorkie')) continue;
    const lag = k++ * 1.1, front = G.WP(cu + (k === 1 ? -0.6 : 0.6), G.MV - 1.2);
    d.mode = 'escape'; d.pi = 0; d.delay = 0.3 + lag * 0.5; d.sit = false;
    d.path = [[inside[0], inside[1]], [gate[0], gate[1]], [mouth[0], mouth[1]], [out[0], out[1]], ...loop, [out[0], out[1]], [front[0], front[1]]];
    d.front = front;
  }
}
function dogRun(d, dt, spd) {   // segue d.path; devolve true ao terminar
  if (d.delay > 0) { d.delay -= dt; d.spd = 0; d.wag = 1; return false; }
  const tg = d.path[d.pi]; if (!tg) return true;
  const dx = tg[0] - d.x, dz = tg[1] - d.z, dist = Math.hypot(dx, dz);
  if (dist < 0.35) { d.pi++; return d.pi >= d.path.length; }
  let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
  d.a += Math.max(-dt * 7, Math.min(dt * 7, ta));
  const st = Math.min(dist, spd * dt * (Math.abs(ta) > 1.2 ? 0.4 : 1));
  d.x += Math.cos(d.a) * st; d.z += Math.sin(d.a) * st; d.spd = spd; d.ph += dt * spd * 22; d.wag = 1;
  return false;
}
// ---------------- fita VHS flutuando na calçada do terreno vazio ao lado da casa 116 ----------------
// fitas VHS: posições no sistema (u, v) do lote da casa 116
const VHS = { open: false, near: false, vis: false, cur: null, tapes: [
  { video: 'm_XQgDBdaG8', u: 19, v: 3.3 },     // calçada em frente ao terreno vazio (muro liso com as mangueiras)
  { video: 'IQjjz3oMf1w', u: 22.6, v: 27.6 },  // dentro do quintal, canto do fundo à esquerda (olhando da rua)
  { video: 'HL8Ucpfu4Fg', start: 174, pos: [-212, 515, 0] },   // no meio da colina, entre as árvores (sul do mapa)
  { video: 'GZI6GsWwDmE', pos: [-392.6, -315.8, 0.18] },   // calçada da Av. Darcy Ribeiro (principal), entrada oeste do bairro
  { video: 'IQjjz3oMf1w', start: 47, pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'baldio'); if (!L) return null; const u = -16, v = 14; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v, Math.atan2(L.u[1], L.u[0])]; })() },   // terreno baldio, lado direito
  { video: 'FfL2Yv2F4mo', start: 60, pos: BENCH && BENCH.tape },   // ao lado do banco da praça da rotatória
  { video: 'iRpbKtXmeks', pos: SOB9_TAPE },
  { video: 'adz-ePj0Oy8', pos: SOB9_TAPE_A },   // um pouco à esquerda da anterior, junto ao mesmo muro   // sobrado da esquina: dentro do terreno, junto ao muro da esquerda
  { video: '437DR4XdGjU', more: ['YVNCtyXO51Q', '4gY35lBxOII'], u: 9, v: 28.15 },
  { video: 'eOd-EM8J2TE', pos: [SITIO_C[0] - 0.5 + Math.cos(0.75) * 6.3, SITIO_C[1] - 15.2 + Math.sin(0.75) * 6.3, 0] },    // Serrinha: perto das barracas, por fora da roda (lado da casa)
  { video: 'AtPTA7naqmg', pos: [SITIO_C[0] - 0.5 + Math.cos(-2.4) * 6.3, SITIO_C[1] - 15.2 + Math.sin(-2.4) * 6.3, 0] },   // Serrinha: perto das barracas, do outro lado (lado da piscina e da entrada)   // lista: toca um depois do outro    // no muro do fundo, do lado de dentro, junto da hera
  { video: 'muw1bvAnaeo', pos: [SITIO_C[0] + 2.62, SITIO_C[1] + 1.65, 0] },   // Serrinha: flutuando em cima do sofá de concreto da sala
  // quintal da casa 116 (pedido do Lucas, 12/2026): três fitas espalhadas pelo gramado, longe dos pés de manga e do coqueiro
  { video: 'HuP8LlTS3aA', u: 9.5, v: 12.5 },    // gramado, perto do muro da frente
  { video: 'pA-MgJYPhEg', u: 22.5, v: 13.5 },   // gramado, junto do muro do lado do terreno de mato
  { video: 'TTDyUocvb5s', u: 15.5, v: 24 },     // gramado do fundo
  { video: 'Nar-Da-umU8', u: 3.3, v: 17.6, floor: true },   // varanda de baixo, junto das fotos (flutua em cima do piso da varanda)
].map(o => Object.assign(o, { pos: o.pos || null, sx: -1e4, sy: -1e4, vis: false, near: false })) };
['na calçada em frente ao terreno vazio, ao lado da casa do Rimis', 'no fundo do quintal da casa do Rimis', 'no meio da colina do sul, entre as árvores', 'na calçada da Av. Darcy Ribeiro, na entrada oeste do bairro',
 'no terreno baldio', 'ao lado do banco da praça da rotatória', 'no terreno da casa do Kiko, junto ao muro', 'colada na outra fita, no mesmo muro da casa do Kiko', 'no muro do fundo da casa do Rimis, junto da hera',
 'na Serrinha, perto das barracas, do lado da casa', 'na Serrinha, perto das barracas, do lado da piscina', 'na Serrinha, em cima do sofá de concreto da sala',
 'no gramado do quintal da casa do Rimis, perto do muro da frente', 'no gramado do quintal da casa do Rimis, junto do muro do lado do mato', 'no gramado do fundo da casa do Rimis', 'na varanda de baixo da casa do Rimis, perto das fotos']
  .forEach((h, i) => { if (VHS.tapes[i]) VHS.tapes[i].hint = h; });
function vhsPos(o = VHS.tapes[0]) {
  if (o.pos) return o.pos;
  const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null;
  const u = o.u, v = o.v;
  return o.pos = [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v, Math.atan2(L.u[1], L.u[0])];
}
function vhsFrame(B, t) {
  VHS.near = false;
  for (const o of VHS.tapes) vhsTape(B, t, o);
  if (!VHS.near) VHS.cur = null;
  const btn = document.getElementById('btnVhs'); if (btn) btn.style.display = VHS.near && !VHS.open ? '' : 'none';
}
function vhsTape(B, t, o) {
  const p = vhsPos(o); if (!p) return;
  const [x, z] = p, g = o.floor && H116_FL !== null ? H116_FL : surfAt(x, z), y = g + 1.25 + Math.sin(t * 2) * 0.1, a = t * 0.9;   // floor: em cima do piso da varanda da casa 116
  if (Math.abs(x - player.x) > 200 || Math.abs(z - player.z) > 200) return;
  const T = frame(x, y, z, a), BLK = hex('#1b1b1e'), BLK2 = hex('#2a2a2e'), WIN = hex('#5a5f66'), SC = 1.45;
  // em pé, deitada na horizontal: comprimento na horizontal, a etiqueta virada para os lados, girando em volta do eixo vertical
  T.ay = [Math.sin(a), 0, -Math.cos(a)]; T.az = [0, 1, 0];
  for (const k of ['ax', 'ay', 'az']) T[k] = T[k].map(v => v * SC);
  box(B, T, -0.235, 0.235, -0.032, 0.032, -0.13, 0.13, BLK2, BLK);                     // corpo da fita (2,5x o tamanho real)
  box(B, T, -0.2, 0.2, 0.032, 0.036, -0.1, 0.02, hex('#f1ede2'), hex('#f1ede2'));        // etiqueta branca
  box(B, T, -0.18, 0.18, 0.036, 0.04, -0.085, -0.06, hex('#d6402f'), hex('#d6402f'));   // faixa vermelha da etiqueta
  for (const u of [-0.11, 0.11]) box(B, T, u - 0.045, u + 0.045, 0.032, 0.036, 0.04, 0.115, WIN, WIN);   // janelinhas dos carretéis
  box(B, T, -0.07, 0.07, 0.032, 0.035, 0.06, 0.1, hex('#3a2a22'), hex('#3a2a22'));      // fita marrom aparecendo
  box(B, T, -0.235, 0.235, -0.03, 0.03, 0.125, 0.135, hex('#111113'), hex('#111113')); // tampa da frente
  box(B, T, -0.2, 0.2, -0.036, -0.032, -0.1, 0.02, hex('#f1ede2'), hex('#f1ede2')); box(B, T, -0.18, 0.18, -0.04, -0.036, -0.085, -0.06, hex('#d6402f'), hex('#d6402f'));   // etiqueta do outro lado
  // brilho no chão pulsando, para chamar atenção (aparece de dia e de noite)
  const k = 0.55 + 0.45 * Math.sin(t * 3), c = [Math.round(90 + 80 * k), Math.round(170 + 70 * k), 255];
  const R0 = 0.7 + 0.08 * k, gy = g + 0.04;
  for (let i = 0; i < 16; i++) {
    const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2;
    const P0 = (r, aa) => [x + Math.cos(aa) * r, gy, z + Math.sin(aa) * r];
    B.quad(P0(R0, a0), P0(R0, a1), P0(R0 - 0.07, a1), P0(R0 - 0.07, a0), UP, c, F_GLOW);
  }
  o.near = Math.hypot(player.x - x, player.z - z) < 2.8;
  if (o.near) { VHS.near = true; VHS.cur = o; }
}
window.__vhsProj = VP => {   // posição da fita na tela, para o clique/toque
  for (const o of VHS.tapes) {
    const p = vhsPos(o); if (!p) continue;
    const q = xform(VP, [p[0], surfAt(p[0], p[1]) + 1.25, p[1]]);
    o.vis = q[3] > 0 && Math.abs(q[0]) < 1.1 && Math.abs(q[1]) < 1.1 && Math.hypot(p[0] - player.x, p[1] - player.z) < 25;
    o.sx = (q[0] * 0.5 + 0.5) * innerWidth; o.sy = (-q[1] * 0.5 + 0.5) * innerHeight;
  }
  VHS.vis = VHS.tapes.some(o => o.vis);
};
// conquista: fitas encontradas (guardadas no navegador)
const TAPE_KEY = 'mdc_fitas', tapeId = o => o.video + '@' + (o.pos ? Math.round(o.pos[0]) + ',' + Math.round(o.pos[1]) : '');
function tapesFound() { try { return new Set(JSON.parse(localStorage.getItem(TAPE_KEY) || '[]')); } catch (e) { return new Set(VHS.found || []); } }
function tapeFound(o) {
  const f = tapesFound(), id = tapeId(o); if (f.has(id)) return;
  f.add(id); VHS.found = [...f]; try { localStorage.setItem(TAPE_KEY, JSON.stringify(VHS.found)); } catch (e) {}
  const ids = new Set(VHS.tapes.map(tapeId)), x = [...f].filter(k => ids.has(k)).length, y = ids.size;
  const el = document.getElementById('achv'); if (!el) return;
  const ic = document.getElementById('achvIc'); if (ic) ic.textContent = '📼';
  el.querySelector('.t').textContent = x === y ? 'Todas as fitas encontradas!' : 'Fita encontrada!';
  el.querySelector('.n').textContent = x + '/' + y + ' fitas';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(VHS.achT); VHS.achT = setTimeout(() => el.classList.remove('on'), 5000);
}
function vhsOpen(o) {
  o = o || VHS.cur || VHS.tapes[0];
  if (VHS.open) return;
  tapeFound(o);
  if (document.pointerLockElement) document.exitPointerLock();
  VHS.open = true; for (const k in keys) keys[k] = false;
  const ov = document.getElementById('vhsOv'), box_ = document.getElementById('vhsTv'), noise = document.getElementById('vhsNoise');
  ov.style.display = 'flex'; box_.innerHTML = ''; noise.style.display = 'block';
  const yt = document.getElementById('vhsYt'); if (yt) yt.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(o.video) + (o.start ? '&t=' + o.start + 's' : '');   // se o YouTube pedir login, abre no app/site do YouTube
  // chiado de TV antiga por meio segundo, depois o vídeo
  const nc = noise.getContext('2d'), img = nc.createImageData(160, 90); let n = 0;
  const tick = () => { if (!VHS.open || n++ > 18) { noise.style.display = 'none'; return; } for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } nc.putImageData(img, 0, 0); requestAnimationFrame(tick); };
  tick();
  setTimeout(() => { if (!VHS.open) return; const f = document.createElement('iframe');
    // youtube.com (e não o -nocookie): com os cookies do YouTube quem já tem conta não cai no "faça login para confirmar que não é um robô";
    // o YouTube também pede o endereço de quem incorpora (Referer + origin), senão às vezes recusa o vídeo
    f.src = 'https://www.youtube.com/embed/' + o.video + '?autoplay=1&rel=0&playsinline=1&origin=' + encodeURIComponent(location.origin) + (o.start ? '&start=' + o.start : '') + (o.more ? '&playlist=' + [o.video, ...o.more].join(',') : '');
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Fita VHS'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    box_.appendChild(f); }, 550);
}

// ---------------- porta-retratos flutuantes: ao chegar perto, dá para abrir a foto ----------------
const FOTO_MOLECADA = 'fotos/molecada.jpg';
const FOTO_MORRO = 'fotos/morro.jpg';
const FOTO_PRACA = 'fotos/praca.jpg';
const FOTO_SOBRADO = 'fotos/sobrado-layca.jpg';
const FOTO_CARRO = 'fotos/carro.jpg';
const FOTO_PAOQ = 'fotos/pao-de-queijo.jpg';
const FOTO_116 = 'fotos/calcada-116.jpg';
const FOTO_PADOCA = 'fotos/padoca.jpg';
const FOTO_116B = 'fotos/quintal-116.jpg', FOTO_116C = 'fotos/aniversario-116.jpg', FOTO_116D = 'fotos/roda-gramado-116.jpg';
const FOTO_PANTUFA = 'fotos/pantufa-1.jpg';
const FOTO_PANTUFA2 = 'fotos/pantufa-2.jpg';
const FOTO_LAYCA_FUNDOS = 'fotos/layca-fundos.jpg';
const FOTO_AEDB_TIME = 'fotos/aedb-time.jpg', FOTO_AEDB_TURMA = 'fotos/aedb-turma.jpg', FOTO_AEDB_9ANO = 'fotos/aedb-9ano-2010.jpg';
const casa116Em = (L, u, v) => [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v];
const PHOTOS = [   // raio: distância em que o botão de ver aparece (padrão 2,8 m)
  { pos: [47.7, 56.15], src: FOTO_MOLECADA, caption: 'Neste local aconteceu o último pique‑esconde da molecada.' },   // calçada da R. João Manoel M. Guedes Maneco, em frente à grade verde
  { pos: [-208.2, 515.2], src: FOTO_MORRO, caption: '' },   // no alto do morro, ao lado da fita entre as árvores
  { pos: [-17.18, 131.03], src: FOTO_PRACA, caption: '' },   // praça redonda do alto do bairro, junto da gangorra (caixa de areia redonda)
  { pos: SOB9_FOTOS && SOB9_FOTOS[0], src: FOTO_SOBRADO, caption: '' },   // terreno do sobrado da Layca, junto ao muro perto das fitas
  { pos: SOB9_FOTOS && SOB9_FOTOS[1], src: FOTO_CARRO, caption: '' },   // calçada da frente do mesmo sobrado
  { pos: SOB9_FOTOS && SOB9_FOTOS[2], src: FOTO_PAOQ, back: 'verso-paodequeijo.jpg.jpg', caption: '' },   // porta-retrato de dois lados: dá para girar   // dentro do terreno, no jardim da frente perto das fitas
  { pos: SOB9_FOTOS && SOB9_FOTOS[3], src: FOTO_LAYCA_FUNDOS, caption: '' },   // quintal dos fundos do sobrado da Layca
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; const u = 1.5, v = 3.3; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_116, caption: '' },   // calçada da casa 116, um pouco à direita do portão (olhando da rua)
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'padoca'); if (!L) return null; const u = 6, v = 3; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PADOCA, caption: '' },   // calçada da Padóca, do lado direito (olhando da rua), em frente às mesinhas perto da esquina
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; const u = 2.75, v = 19.85; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_116B, caption: '', raio: 2.4, ay: H116_FL !== null ? H116_FL + 1.3 : undefined },   // varanda de baixo da casa 116, entre a janela da cozinha e a porta de correr da sala
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; return casa116Em(L, 2.75, 22.9); })(), id0: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); return L && casa116Em(L, 2.75, 21.95); })(), raio: 2.4, src: FOTO_116C, caption: '', ay: H116_FL !== null ? H116_FL + 1.3 : undefined },   // varanda de baixo da casa 116, em frente à janela da cozinha: o bolo (id0: lugar antigo, que continua sendo o nome dela no álbum de quem já achou)
  { pos: (() => { const L = (W.landmarks || []).find(l => l.type === 'casa127'); if (!L) return null; const u = 12.5, v = 20; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_116D, caption: '' },   // gramado do quintal da casa 116: a roda sentada na grama
  { pos: (() => { const L = (W.landmarks || []).find(l => l.id === '389'); if (!L) return null; const u = 12, v = 8.6; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PANTUFA, caption: '' },   // quintal da frente da casa 389 (casa da Pantufa), logo depois do portão de madeira, longe do cantinho onde ela dorme
  { pos: (() => { const L = (W.landmarks || []).find(l => l.id === '389'); if (!L) return null; const u = 8.2, v = 8.6; return [L.x + L.u[0] * u + L.v[0] * v, L.z + L.u[1] * u + L.v[1] * v]; })(), src: FOTO_PANTUFA2, caption: '' },   // segunda foto no quintal da frente da casa 389, no meio, entre a porta e o portão
  // AEDB: na frente das colunas do pórtico (o 9º ano de 2010 foi tirado bem ali)
  { pos: aedbWorld(66.5, 35.4), src: FOTO_AEDB_TIME, caption: '' },
  { pos: aedbWorld(74, 35.4), src: FOTO_AEDB_9ANO, caption: '' },
  { pos: aedbWorld(81.5, 35.4), src: FOTO_AEDB_TURMA, caption: '' },
  // Serrinha: na roda das barracas, nos espaços entre elas (a fogueira fica no meio)
  ...[['fotos/serrinha-barraca-azul.jpg', 0], ['fotos/serrinha-barraca-dupla.jpg', Math.PI / 2], ['fotos/serrinha-fogueira.jpg', Math.PI], ['fotos/serrinha-marshmallow.jpg', -Math.PI / 2]].map(([src, a]) => ({ pos: [SITIO_C[0] - 0.5 + Math.cos(a) * 4.4, SITIO_C[1] - 15.2 + Math.sin(a) * 4.4], src, caption: '' })),
  { pos: [SITIO_C[0] - 0.5 + Math.cos(-0.78) * 6.0, SITIO_C[1] - 15.2 + Math.sin(-0.78) * 6.0], src: 'fotos/serrinha-roda-fogueira.jpg', caption: '' },   // por fora da roda, atrás da barraca do lado da entrada
  { pos: [SITIO_C[0] - 3.0, SITIO_C[1] - 1.05], src: 'fotos/serrinha-mesa-amarela.jpg', caption: '', dy: 1.24 },   // em cima da mesa amarela, na cobertura
  { pos: [SITIO_C[0] + 3.2, SITIO_C[1] + 14.4], src: 'fotos/serrinha-churrasqueira.jpg', caption: '' },   // na área da churrasqueira, atrás da casa
].filter(o => o.pos).map(o => Object.assign(o, { near: false, px: null }));
// pistas do álbum para cada foto ainda escondida
{ const H = { 'molecada.jpg': 'onde foi o último pique-esconde: na calçada, em frente a uma grade verde', 'morro.jpg': 'lá no alto do morro, no sul do bairro, entre as árvores',
    'praca.jpg': 'na pracinha redonda do alto do bairro, junto da gangorra', 'sobrado-layca.jpg': 'no terreno da casa do Kiko, perto das fitas', 'carro.jpg': 'na calçada da frente da casa do Kiko',
    'pao-de-queijo.jpg': 'no jardim da frente da casa do Kiko (dá para girar!)', 'layca-fundos.jpg': 'no quintal dos fundos, onde a Layca passeia', 'calcada-116.jpg': 'na calçada da casa do Rimis, à direita do portão',
    'padoca.jpg': 'na calçada da Padóca, perto das mesinhas da esquina', 'quintal-116.jpg': 'na varanda de baixo da casa do Rimis, entre a janela da cozinha e a porta da sala', 'aniversario-116.jpg': 'também na varanda de baixo da casa do Rimis, em frente à janela da cozinha', 'roda-gramado-116.jpg': 'no gramado do quintal da casa do Rimis', 'pantufa-1.jpg': 'no quintal da frente da casa da Camila, perto do muro',
    'pantufa-2.jpg': 'também na casa da Camila, entre a porta e o portão',
    'aedb-time.jpg': 'na AEDB, em frente às colunas do prédio principal', 'aedb-9ano-2010.jpg': 'na AEDB, bem no meio do pórtico de colunas', 'aedb-turma.jpg': 'na AEDB, ao lado do pórtico de colunas',
    'serrinha-barraca-azul.jpg': 'na Serrinha, na roda das barracas, do lado oposto à piscina', 'serrinha-barraca-dupla.jpg': 'na Serrinha, entre as barracas, do lado da casa', 'serrinha-fogueira.jpg': 'na Serrinha, entre as barracas, do lado da piscina', 'serrinha-marshmallow.jpg': 'na Serrinha, entre as barracas, do lado da entrada', 'serrinha-mesa-amarela.jpg': 'na Serrinha, em cima da mesa amarela, na varanda da casa', 'serrinha-churrasqueira.jpg': 'na Serrinha, na churrasqueira atrás da casa', 'serrinha-roda-fogueira.jpg': 'na Serrinha, por fora da roda das barracas, do lado da entrada' };
  for (const o of PHOTOS) o.hint = H[String(o.src).split('/').pop()] || ''; }
const PH = { open: false, cur: null };
const thumb = (src, cb) => { const im = new Image(); im.onload = () => { const land = im.width > im.height, w = land ? 16 : 12, h = land ? 12 : 16, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, px = { w, h, c: [] }; for (let i = 0; i < w * h; i++) px.c.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => Math.min(255, v * 1.6 + 20))); cb(px); }; im.src = src; };
for (const o of PHOTOS) if (o.backText) {   // verso só com texto: um cartão escrito à mão
  const c = document.createElement('canvas'); c.width = 600; c.height = 900; const g = c.getContext('2d');
  g.fillStyle = '#f3ead6'; g.fillRect(0, 0, 600, 900); g.strokeStyle = '#c9b48a'; g.lineWidth = 14; g.strokeRect(20, 20, 560, 860);
  g.fillStyle = '#3a2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "bold 58px 'VT323', monospace";
  const words = o.backText.split(' '), lines = []; let ln = ''; for (const w of words) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > 480) { lines.push(ln); ln = w; } else ln = t; } lines.push(ln);
  lines.forEach((l, k) => g.fillText(l, 300, 450 + (k - (lines.length - 1) / 2) * 70));
  o.back = c.toDataURL('image/png'); }
function photoLoadBack(o) { if (o.back && !o.loadingB) { o.loadingB = true; thumb(o.back, px => { o.pxB = px; }); } }   // verso (também só de perto)
// as fotos são arquivos separados (pasta fotos/): cada uma só é baixada quando a pessoa chega perto (ou abre no álbum)
function photoLoad(o) { if (o.loading) return; o.loading = true; const im = new Image(); im.onload = () => {   // miniatura em pixels para mostrar no porta-retrato
  const land = im.width > im.height, w = land ? 16 : 12, h = land ? 12 : 16, c = document.createElement('canvas'); o.land = land; c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; o.px = { w, h, c: [] }; for (let i = 0; i < w * h; i++) o.px.c.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => Math.min(255, v * 1.6 + 20))); }; im.onerror = () => { setTimeout(() => { o.loading = false; }, 15000); }; im.src = o.src; }
function photoFrame(B, t) {
  PH.near = false; let perto = 9;   // com duas fotos ao alcance, vale a mais próxima
  for (const o of PHOTOS) {
    const [x, z] = o.pos; if (Math.abs(x - player.x) > 200 || Math.abs(z - player.z) > 200) continue;
    if (!o.loading) photoLoad(o); if (o.back && !o.loadingB) photoLoadBack(o);
    const g = surfAt(x, z), y = (o.ay !== undefined ? o.ay : g + (o.dy || 1.3)) + Math.sin(t * 2 + 1) * (o.dy ? 0.03 : 0.1), a = t * 0.9;   // ay: altura absoluta (ex.: em cima do piso de uma varanda)   // dy: altura (ex.: em cima de uma mesa)
    const T = { o: [x, y, z], ax: [Math.cos(a), 0, Math.sin(a)], ay: [0, 1, 0], az: [-Math.sin(a), 0, Math.cos(a)] };
    const WD = hex('#8a5a32'), WD2 = hex('#6e4524'), GLD = hex('#d8b24a'), W_ = o.land ? 0.46 : 0.36, H_ = o.land ? 0.35 : 0.46;   // moldura deitada ou em pé conforme a foto
    box(B, T, -W_ - 0.06, W_ + 0.06, -H_ - 0.06, H_ + 0.06, -0.03, 0.03, WD, WD2);   // moldura de madeira
    box(B, T, -W_ - 0.02, W_ + 0.02, -H_ - 0.02, H_ + 0.02, -0.035, 0.035, GLD, GLD);   // filete dourado
    for (const sd of [-1, 1]) {   // a foto dos dois lados
      const PX = sd < 0 && o.back ? o.pxB : o.px;
      if (!PX) { box(B, T, -W_, W_, -H_, H_, sd * 0.04 - 0.003, sd * 0.04 + 0.003, hex('#2a2a30'), hex('#2a2a30')); continue; }
      const { w, h, c } = PX, cw = 2 * W_ / w, ch = 2 * H_ / h;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u0 = sd > 0 ? -W_ + i * cw : W_ - (i + 1) * cw, y0 = H_ - (j + 1) * ch, v = sd * 0.04;
        const q = [P(T, u0, y0, v), P(T, u0 + cw, y0, v), P(T, u0 + cw, y0 + ch, v), P(T, u0, y0 + ch, v)]; B.quad(q[0], q[1], q[2], q[3], [T.az[0] * sd, 0, T.az[2] * sd], c[j * w + i], F_GLOW); }
    }
    // brilho no chão, igual ao das fitas
    const k = 0.55 + 0.45 * Math.sin(t * 3), col = [255, Math.round(190 + 50 * k), Math.round(90 + 60 * k)], R0 = 0.7 + 0.08 * k, gy = g + 0.04;
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, P0 = (r, aa) => [x + Math.cos(aa) * r, gy, z + Math.sin(aa) * r]; B.quad(P0(R0, a0), P0(R0, a1), P0(R0 - 0.07, a1), P0(R0 - 0.07, a0), UP, col, F_GLOW); }
    const dp = Math.hypot(player.x - x, player.z - z); o.near = dp < (o.raio || 2.8); if (o.near && dp < perto) { perto = dp; PH.near = true; PH.cur = o; }
  }
  if (PH.near && VHS.near && VHS.cur) { const q = vhsPos(VHS.cur); if (q && perto < Math.hypot(player.x - q[0], player.z - q[1])) { VHS.near = false; const bv = document.getElementById('btnVhs'); if (bv) bv.style.display = 'none'; } }   // foto mais perto do que a fita: o botão (e a tecla F) é da foto
  const btn = document.getElementById('btnFoto'); if (btn) btn.style.display = PH.near && !PH.open && !(VHS && VHS.near) ? '' : 'none';
}
function photoOpen(o) {
  o = o || PH.cur; if (!o || PH.open) return;
  photoFound(o);
  if (document.pointerLockElement) document.exitPointerLock();
  PH.open = true; for (const k in keys) keys[k] = false;
  document.getElementById('fotoImg').src = o.src; document.getElementById('fotoImgB').src = o.back || ''; document.getElementById('fotoCard').classList.remove('flip');
  document.getElementById('fotoGirar').style.display = o.back ? '' : 'none'; document.getElementById('fotoCap').textContent = o.caption; document.getElementById('fotoCap').style.display = o.caption ? '' : 'none';
  document.getElementById('fotoOv').style.display = 'flex';
}
function photoClose() { PH.open = false; document.getElementById('fotoOv').style.display = 'none'; }
document.getElementById('fotoClose').addEventListener('click', photoClose);
document.getElementById('fotoGirar').addEventListener('click', e => { e.stopPropagation(); document.getElementById('fotoCard').classList.toggle('flip'); });   // gira o porta-retrato
document.getElementById('fotoOv').addEventListener('click', e => { if (e.target.id === 'fotoOv') photoClose(); });
document.getElementById('btnFoto').addEventListener('click', e => { e.stopPropagation(); photoOpen(); });
document.getElementById('btnFoto').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && PH.open) photoClose(); });
// ---------------- álbum de memórias: fotos e fitas já encontradas (guardadas no navegador) ----------------
const FOTO_KEY = 'mdc_fotos', photoId = o => { const p = o.id0 || o.pos; return 'f@' + Math.round(p[0]) + ',' + Math.round(p[1]); };
function photosFound() { try { return new Set(JSON.parse(localStorage.getItem(FOTO_KEY) || '[]')); } catch (e) { return new Set(PH.found || []); } }
function photoFound(o) {
  const f = photosFound(), id = photoId(o); if (f.has(id)) return;
  f.add(id); PH.found = [...f]; try { localStorage.setItem(FOTO_KEY, JSON.stringify(PH.found)); } catch (e) {}
  const ids = new Set(PHOTOS.map(photoId)), x = [...f].filter(k => ids.has(k)).length, y = ids.size;
  const el = document.getElementById('achv'); if (!el) return;
  const ic = document.getElementById('achvIc'); if (ic) ic.textContent = '🖼';
  el.querySelector('.t').textContent = x === y ? 'Todas as fotos encontradas!' : 'Foto nova no álbum!';
  el.querySelector('.n').textContent = x + '/' + y + ' fotos';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(VHS.achT); VHS.achT = setTimeout(() => el.classList.remove('on'), 5000);
  if (ALBUM.open) albumRender();
}
const ALBUM = { open: false, tab: 'fotos' };
window.__cloudApplied = d => {   // progresso que veio da nuvem: atualiza o que está na memória e na tela
  PH.found = d.f.slice(); VHS.found = d.v.slice(); for (const n of d.l) VISIT.set.add(n);
  if (d.b) for (const k in d.b) BOLA.rec[k] = Math.max(BOLA.rec[k] || 0, d.b[k] || 0);   // recordes das bolas
  if (ALBUM.open) albumRender(); if (typeof mapSideRender === 'function') try { mapSideRender(); } catch (e) {}
};
function albumCounts() {
  const fF = photosFound(), fT = tapesFound();
  const ph = PHOTOS.filter(o => fF.has(photoId(o))).length, tp = VHS.tapes.filter(o => fT.has(tapeId(o))).length;
  return { ph, tp, PH: PHOTOS.length, TP: VHS.tapes.length };
}
function albumRender() {
  const c = albumCounts(), g = document.getElementById('albumGrid'), fF = photosFound(), fT = tapesFound();
  document.getElementById('albumSub').textContent = (c.ph + c.tp) + ' de ' + (c.PH + c.TP) + ' memórias encontradas pelo bairro';
  document.getElementById('albumTF').textContent = '🖼 FOTOS ' + c.ph + '/' + c.PH;
  document.getElementById('albumTV').textContent = '📼 VÍDEOS ' + c.tp + '/' + c.TP;
  document.querySelectorAll('#albumTabs .tbtn').forEach(b => b.classList.toggle('on', b.dataset.t === ALBUM.tab));
  g.innerHTML = ''; mfConta(); if (ALBUM.tab === 'minhas') { mfGrade(); return; }   // fotos tiradas com a câmera do celular (20c)
  if (ALBUM.tab === 'fotos') PHOTOS.forEach((o, i) => {
    const ok = fF.has(photoId(o)), d = document.createElement('div'), rot = ((i * 37) % 9 - 4) * 0.8;
    d.className = 'pola' + (ok ? '' : ' locked'); d.style.transform = 'rotate(' + rot + 'deg)';
    d.innerHTML = '<span class="tp"></span>' + (ok ? '<img alt="Foto ' + (i + 1) + '">' : '<div class="lk">?</div>') + '<div class="nm">' + (ok ? '' : '💡 ' + (o.hint || 'ainda não encontrada')) + '</div>';
    if (ok) { d.querySelector('img').src = o.src; d.addEventListener('click', () => photoOpen(o)); }
    g.appendChild(d);
  });
  else VHS.tapes.forEach((o, i) => {
    const ok = fT.has(tapeId(o)), d = document.createElement('div');
    d.className = 'fita' + (ok ? '' : ' locked');
    d.innerHTML = (ok ? '<img alt="Fita ' + (i + 1) + '">' : '<div class="lk">?</div>') + '<div class="lb">' + (ok ? 'FITA ' + String(i + 1).padStart(2, '0') : '💡 ' + (o.hint || 'ainda não encontrada')) + '</div><div class="rl"><i></i><i></i></div>';
    if (ok) { const im = d.querySelector('img'); im.onerror = () => { im.style.visibility = 'hidden'; }; im.src = 'https://i.ytimg.com/vi/' + o.video + '/mqdefault.jpg'; d.addEventListener('click', () => vhsOpen(o)); }
    g.appendChild(d);
  });
}
function albumToggle(v) {
  ALBUM.open = v === undefined ? !ALBUM.open : v;
  if (ALBUM.open) { if (document.pointerLockElement) document.exitPointerLock(); for (const k in keys) keys[k] = false; albumRender(); }
  document.getElementById('albumOv').style.display = ALBUM.open ? 'flex' : 'none';
}
document.getElementById('albumClose').addEventListener('click', e => { e.stopPropagation(); albumToggle(false); });
document.getElementById('albumOv').addEventListener('click', e => { if (e.target.id === 'albumOv') albumToggle(false); });
document.getElementById('albumOv').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
document.querySelectorAll('#albumTabs .tbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ALBUM.tab = b.dataset.t; albumRender(); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && ALBUM.open && !PH.open && !VHS.open && !MF.open) albumToggle(false); }, true);   // captura: roda antes do Esc da foto/fita, então fechar a foto não fecha o álbum junto
function vhsClose() { VHS.open = false; document.getElementById('vhsOv').style.display = 'none'; document.getElementById('vhsTv').innerHTML = ''; }
document.getElementById('vhsClose').addEventListener('click', vhsClose);
document.getElementById('btnVhs').addEventListener('click', e => { e.stopPropagation(); vhsOpen(VHS.cur); });
document.getElementById('btnVhs').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && VHS.open) vhsClose(); });
{ let down = null;   // clique/toque em cima da fita
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; }, true);
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const cx = document.pointerLockElement === cv ? innerWidth / 2 : e.clientX, cy = document.pointerLockElement === cv ? innerHeight / 2 : e.clientY;
    for (const o of VHS.tapes) if (o.vis && Math.hypot(cx - o.sx, cy - o.sy) < 55) { vhsOpen(o); break; }
  }, true);
}
// ---------------- beagle passeando em volta do quarteirão (Albert Sabin / Darci / Carlos F. Pinto / Cel. Bruno) ----------------
const BEAGLE = { d: null, path: null, cum: null, len: 0, s: 0, stop: 0, sniffs: [], nextSniff: 0, hearts: [], scratch: 0, after: 0 }; window.__beagle = BEAGLE;
function beagleRoute() {
  const nodes = new Map(), key = p => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
  const node = p => { const k = key(p); if (!nodes.has(k)) nodes.set(k, { k, x: p[0], z: p[1], e: [] }); return nodes.get(k); };
  for (const r of W.roads) { if (r.t === 'footway' || r.dirt) continue; for (let i = 0; i < r.pts.length - 1; i++) { const a = node(r.pts[i]), b = node(r.pts[i + 1]); if (a === b) continue; const L = Math.hypot(a.x - b.x, a.z - b.z); a.e.push({ n: b, L, nm: r.n }); b.e.push({ n: a, L, nm: r.n }); } }
  const want = ['Rua Albert Sabin', 'Rua Darci de Carvalho', 'Rua Coronel José Fernando Bruno'];
  for (const A of nodes.values()) for (const e0 of A.e) {
    if (e0.nm !== 'Rua Albert Sabin') continue;
    const path = [A], names = new Set([e0.nm]); let prev = A, cur = e0.n, len = e0.L, ok = false;
    for (let it = 0; it < 200 && len < 2500; it++) {
      path.push(cur);
      const ain = Math.atan2(cur.z - prev.z, cur.x - prev.x); let best = null;
      for (const e of cur.e) { if (e.n === prev && cur.e.length > 1) continue; let tr = Math.atan2(e.n.z - cur.z, e.n.x - cur.x) - ain; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr <= -Math.PI) tr += 2 * Math.PI; if (!best || tr > best.tr) best = { e, tr }; }
      if (!best) break; prev = cur; cur = best.e.n; len += best.e.L; names.add(best.e.nm);
      if (prev === A && cur === e0.n) { ok = true; break; }
    }
    if (!ok || names.size !== 3 || !want.every(w => names.has(w)) || len > 900) continue;
    path.pop();   // A repetido no fim
    let cx = 0, cz = 0; for (const p of path) { cx += p.x; cz += p.z; } cx /= path.length; cz /= path.length;
    let votes = 0; const segs = [];
    for (let i = 0; i < path.length; i++) { const a = path[i], b = path[(i + 1) % path.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; votes += Math.sign((-dz / l) * (cx - (a.x + b.x) / 2) + (dx / l) * (cz - (a.z + b.z) / 2)); }
    const sg = votes >= 0 ? 1 : -1, pts = [];
    for (let i = 0; i <= path.length; i++) {   // calçada do lado de dentro do quarteirão
      const a = path[(i - 1 + path.length) % path.length], c = path[i % path.length], b = path[(i + 1) % path.length];
      const d1 = [c.x - a.x, c.z - a.z], d2 = [b.x - c.x, b.z - c.z], l1 = Math.hypot(...d1) || 1, l2 = Math.hypot(...d2) || 1;
      const nx = (-d1[1] / l1 - d2[1] / l2) / 2, nz = (d1[0] / l1 + d2[0] / l2) / 2, nl = Math.hypot(nx, nz) || 1;
      pts.push([c.x + nx / nl * 4.2 * sg, c.z + nz / nl * 4.2 * sg]);
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  return null;
}
function beagleAt(s) { const R = BEAGLE; s = ((s % R.len) + R.len) % R.len; let i = 1; while (i < R.cum.length - 1 && R.cum[i] < s) i++; const a = R.path[i - 1], b = R.path[i], f = (s - R.cum[i - 1]) / Math.max(1e-6, R.cum[i] - R.cum[i - 1]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
function gate9Frame(B, dt) {   // portão grande do sobrado: abre em duas folhas para fora quando alguém chega perto
  const G = GATE9; if (!G) return; if (farOff(G.T.o[0], G.T.o[2], 220)) B = NULLB;
  const c = P(G.T, (G.uA + G.uB) / 2, 0, G.MV);
  if (!WORLD_PUPPET) { G.target = nearestP(c[0], c[2]).d < 5 ? 1 : 0; G.open += Math.max(-dt * 0.55, Math.min(dt * 0.55, G.target - G.open)); }
  gateMotor('9', c[0], c[2], groundAt(c[0], c[2]) + 0.6, G.open, 'abrir');
  const W2 = (G.uB - G.uA) / 2, ang = (1 - Math.cos(G.open * Math.PI)) / 2 * 1.5;   // até ~86°, com aceleração suave
  G.segs = [];
  for (const sd of [-1, 1]) {   // -1: folha da esquerda (dobradiça em uA), +1: da direita (dobradiça em uB)
    const H = yawChild(G.T, sd < 0 ? G.uA : G.uB, 0, G.MV, sd < 0 ? -ang : ang), u0 = sd < 0 ? 0 : -W2, u1 = sd < 0 ? W2 : 0;
    box(B, H, u0 + 0.02, u1 - 0.02, -0.1, 2.35, -0.06, 0.06, G.BROWN, G.BROWN);
    for (let k = 1; k < 9; k++) box(B, H, u0 + 0.06, u1 - 0.06, k * 0.26, k * 0.26 + 0.03, -0.09, 0.09, G.BROWN2, G.BROWN2);
    box(B, H, u0 + 0.35, u1 - 0.35, 1.5, 1.8, -0.1, 0.1, hex('#8e7f6a'), hex('#8e7f6a'));
    box(B, H, sd < 0 ? u1 - 0.12 : u0 + 0.06, sd < 0 ? u1 - 0.06 : u0 + 0.12, 1.0, 1.25, -0.13, 0.13, hex('#2a2420'), hex('#2a2420'));   // puxador
    const a = P(H, u0, 0, 0), b = P(H, u1, 0, 0); G.segs.push([a[0], a[2], b[0], b[2]]);
  }
}
// casa do Caudinho: portãozinho (dobradiça no pilar, abre para dentro do lote) e porta da frente (abre para dentro da casa), desenhados a cada quadro
function casaCaudFrame(B) {
  const C = CASA_CAUD; if (!C.gate || !C.door) return; if (farOff(C.T0.o[0], C.T0.o[2], 200)) return;
  const G = C.gate, L = G.u1 - G.u0, ga = (C.gOpen || 0) * 1.45, H = yawChild(G.T, G.u1, 0, G.mv, ga);   // gira em volta do pilar, para dentro do lote
  if (G.gk === 'grade') { box(B, H, -L, 0, G.y0, G.y0 + 0.6, -0.03, 0.03, G.c, G.c); box(B, H, -L, 0, G.y1 - 0.06, G.y1, -0.03, 0.03, G.c, G.c);
    for (let u = -L; u <= 0.001; u += 0.12) box(B, H, Math.max(-L, u - 0.015), Math.min(0, u + 0.015), G.y0 + 0.6, G.y1 - 0.06, -0.015, 0.015, G.c, G.c); }
  else box(B, H, -L, 0, G.y0, G.y1, -0.04, 0.04, G.c, G.c, G.gk === 'mad' ? F_TABUA : F_LAMINA);
  box(B, H, -L + 0.08, -L + 0.14, G.y0 + 1.0, G.y0 + 1.15, -0.07, 0.07, hex('#2a2a2a'), hex('#2a2a2a'));   // trinco
  const D = C.door, F = D.F, da = (C.dOpen || 0) * 1.5, Hd = yawChild(F, D.du - 0.5, 0, 0.02, -da);   // dobradiça do lado esquerdo, abre para dentro
  if (C.dOpen > 0.01) B.quad(P(F, D.du - 0.5, D.y0, 0.01), P(F, D.du + 0.5, D.y0, 0.01), P(F, D.du + 0.5, D.y1, 0.01), P(F, D.du - 0.5, D.y1, 0.01), N(F, 0, 0, 1), hex('#1d1915'), F_PLAIN);   // vão escuro
  box(B, Hd, 0, 1.0, D.y0, D.y1, -0.025, 0.025, D.c, D.c, D.fl);
  if (D.vid) box(B, Hd, 0.2, 0.8, D.y0 + 1.2, D.y1 - 0.2, 0.026, 0.03, D.vid, D.vid, F_JANELA);
  box(B, Hd, 0.82, 0.9, D.y0 + 1.0, D.y0 + 1.08, 0.025, 0.09, hex('#c9b26a'), hex('#c9b26a'));   // maçaneta
}
// guarda-chuva (Caudinho e Portela na chuva): cabo do meio da mão até acima da cabeça e cobertura em 8 gomos
function guardaChuva(B, x, y, z, a, cor, k = 1) {   // guarda-chuva na mão (k = altura relativa: criança menor)
  const F = frame(x, y, z, a), cu = 0.06, cv = -0.12, cy = 1.98 * k, top = P(F, cu, cy + 0.14, cv);
  beam(B, P(F, 0.14, 0.92 * k, -0.3), top, 0.016, hex('#2b2b2b'));
  box(B, F, 0.12, 0.17, 0.84 * k, 0.94 * k, -0.33, -0.27, hex('#3a2a1c'), hex('#3a2a1c'));   // cabo
  const n = 8, r = 0.62;
  for (let q = 0; q < n; q++) { const a0 = q / n * Math.PI * 2, a1 = (q + 1) / n * Math.PI * 2, p0 = P(F, cu + Math.cos(a0) * r, cy, cv + Math.sin(a0) * r), p1 = P(F, cu + Math.cos(a1) * r, cy, cv + Math.sin(a1) * r);
    const c = q % 2 ? cor : shade(cor, 0.82); B.tri(top, p1, p0, faceN(top, p1, p0, true), c, F_PLAIN); B.tri(top, p0, p1, faceN(top, p0, p1, true), shade(c, 0.6), F_PLAIN); }
}
function aedbGatesFrame(B0, dt) {   // portões da AEDB: correm para a esquerda (de quem vem de fora) quando alguém chega perto
  for (const G of AEDB_GATES) { const B = farOff(G.a[0], G.a[1], 220) ? NULLB : B0;
    const cx = (G.a[0] + G.b[0]) / 2, cz = (G.a[1] + G.b[1]) / 2, dx = G.b[0] - G.a[0], dz = G.b[1] - G.a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    G.target = nearestP(cx, cz).d < 7 ? 1 : 0; G.open += Math.max(-dt * 0.7, Math.min(dt * 0.7, G.target - G.open));
    gateMotor(G, G.a[0], G.a[1], G.y + 0.5, G.open, 'correr');
    const e = (1 - Math.cos(G.open * Math.PI)) / 2 * (L - 0.3), nx = -uz * 0.35, nz = ux * 0.35;   // corre por trás da grade/muro
    const sx = G.a[0] + ux * e + nx * Math.min(1, G.open * 4), sz = G.a[1] + uz * e + nz * Math.min(1, G.open * 4), T = frame(sx, 0, sz, Math.atan2(uz, ux)), DG = hex('#3a404b');
    box(B, T, 0, L, G.y + 0.12, G.y + 0.22, -0.04, 0.04, DG, DG); box(B, T, 0, L, G.y + 1.85, G.y + 1.95, -0.04, 0.04, DG, DG); box(B, T, 0, L, G.y + 0.45, G.y + 0.52, -0.04, 0.04, DG, DG);
    for (let t = 0.05; t < L; t += 0.26) box(B, T, t - 0.02, t + 0.02, G.y + 0.12, G.y + 2.0, -0.03, 0.03, DG, DG);
    for (let t = 0.6; t < L; t += 1.4) box(B, T, t - 0.06, t + 0.06, G.y + 0.02, G.y + 0.14, -0.06, 0.06, hex('#202328'), hex('#202328'));   // rodinhas no trilho
    G.segs = [[sx, sz, sx + ux * L, sz + uz * L]];
  }
}
function gate389gFrame(B, dt) {   // garagem da casa da Pantufa: a folha gira em volta de um eixo e sobe; aberta, fica deitada por cima, metade para fora (cobertura)
  const G = GATE389G; if (!G) return; if (farOff(G.T.o[0], G.T.o[2], 220)) B = NULLB;
  const c = P(G.T, (G.u0 + G.u1) / 2, 0, G.MV);
  if (!WORLD_PUPPET) { G.target = nearestP(c[0], c[2]).d < 5 ? 1 : 0; G.open += Math.max(-dt * 0.45, Math.min(dt * 0.45, G.target - G.open)); }
  gateMotor('389g', c[0], c[2], G.T.o[1] + 1.5, G.open, 'abrir');
  const e = (1 - Math.cos(G.open * Math.PI)) / 2, th = e * Math.PI / 2, yp = 1.55 + 0.95 * e, cs = Math.cos(th), sn = Math.sin(th), az = G.T.az;
  const p = P(G.T, 0, yp, G.MV), H = { o: p, ax: G.T.ax, ay: [az[0] * sn, cs, az[2] * sn], az: [az[0] * cs, -sn, az[2] * cs] };
  const s0 = -1.5, s1 = G.h - 1.5, WD = G.WD, WD2 = G.WD2, WD3 = G.WD3;
  box(B, H, G.u0 + 0.02, G.u1 - 0.02, s0, s1, -0.04, 0.05, WD, WD2);
  box(B, H, G.u0 + 0.02, G.u1 - 0.02, s1 - 0.28, s1 - 0.24, -0.06, -0.04, WD2, WD2);                         // tábua de cima
  for (let k = -12; k < 30; k++) { const c0 = G.u0 + k * 0.3, ya = Math.max(0.05, (G.u0 + 0.03 - c0) / 1.1), yb = Math.min(G.h - 0.3, (G.u1 - 0.03 - c0) / 1.1); if (yb <= ya) continue;   // tábuas na diagonal (uma viga cada)
    beam(B, P(H, c0 + ya * 1.1, s0 + ya, -0.05), P(H, c0 + yb * 1.1, s0 + yb, -0.05), 0.045, (k % 3) ? WD2 : WD3); }
  box(B, H, (G.u0 + G.u1) / 2 - 0.25, (G.u0 + G.u1) / 2 + 0.25, s0 + 0.85, s0 + 0.95, -0.09, -0.04, hex('#2a2420'), hex('#2a2420'));   // puxador
  for (const u of [G.u0 + 0.08, G.u1 - 0.08]) { const a = P(G.T, u, yp, G.MV), b = P(G.T, u, 2.5, G.MV + 0.6); beam(B, a, b, 0.03, hex('#3a3a3a')); }   // braços do basculante
  G.blk = e < 0.75;
}
function gate489Frame(B, dt) {
  const G = GATE489; if (!G) return;
  if (!WORLD_PUPPET) G.open += Math.max(-dt * 0.7, Math.min(dt * 0.7, G.want - G.open));
  const a = G.open * 1.45, H = yawChild(G.T, 0, 0, 0, a);   // gira para dentro do lote, dobradiça do lado esquerdo
  box(B, H, 0, G.L, 0.25, 2.15, -0.04, 0.04, G.WD, G.WD2);
  box(B, H, 0.08, G.L - 0.08, 1.2, 2.0, -0.06, -0.04, hex('#6a2a26'), hex('#6a2a26'));   // pano vermelho atrás do vidro
  box(B, H, G.L - 0.15, G.L - 0.1, 1.0, 1.15, -0.08, -0.04, hex('#c9c3b2'), hex('#c9c3b2'));   // maçaneta
}
// rotina da Pantufa: no fim do dia vai para a casa 489; sai de novo às 10 h
function beagleHome(R, d, dt) {
  const G = GATE489; if (!G) return false;
  const h = gameClock().h, night = h >= 18 || h < 10;
  const out = G.WP(5.3, 3.4), ins = G.WP(5.3, 6.3), spot = G.WP(5.6, 7.6);
  if (R.sH === undefined) {   // ponto do passeio mais perto da casa + caminho pela calçada da Albert Sabin até a porta
    let b = 1e9; for (let s = 0; s < R.len; s += 1) { const p = beagleAt(s), dd = Math.hypot(p[0] - out[0], p[1] - out[1]); if (dd < b) { b = dd; R.sH = s; } }
    const st = beagleAt(R.sH), rd = W.roads.find(r => r.n === 'Rua Albert Sabin'), nv = [G.T.az[0], G.T.az[2]], ex = [G.T.ax[0], G.T.ax[2]];
    const proj = p => (p[0] - out[0]) * ex[0] + (p[1] - out[1]) * ex[1], uS = proj(st), side = (p, d) => { const q = [p[0] - out[0], p[1] - out[1]]; return q[0] * nv[0] + q[1] * nv[1]; };
    const mid = [];
    if (rd) for (let i = 0; i < rd.pts.length - 1; i++) { const a = rd.pts[i], c = rd.pts[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = 0; t < L; t += 4) { const p = [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L], u = proj(p);
      if ((u > 0.5 && u < uS - 2) || (u < -0.5 && u > uS + 2)) { const nx = -(c[1] - a[1]) / L, nz = (c[0] - a[0]) / L, sg = (nx * nv[0] + nz * nv[1]) > 0 ? 1 : -1; mid.push([p[0] + nx * sg * (rd.h + 1.2), p[1] + nz * sg * (rd.h + 1.2), u]); } } }
    mid.sort((p, q) => Math.abs(q[2]) - Math.abs(p[2]));
    R.toHome = [[st[0], st[1]], ...mid.map(p => [p[0], p[1]]), out];
  }
  if (!R.home) { R.home = night ? 'in' : 'out'; if (R.home === 'in') { d.x = spot[0]; d.z = spot[1]; d.a = Math.atan2(out[1] - spot[1], out[0] - spot[0]); } }
  const walk = spd => { d.spd = spd; return dogRun(d, dt, spd); };
  if (R.home === 'out') { if (night) R.home = 'going'; return false; }
  if (R.home === 'going') {   // segue o passeio até o ponto em frente à casa, depois atravessa
    const sm = ((R.s % R.len) + R.len) % R.len; if (Math.abs(sm - R.sH) > 1.2 || R.scratch > 0) return false;
    R.home = 'enter'; d.path = [...R.toHome, ins, spot]; d.pi = 0; d.delay = 0; R.stop = 0; d.sniff = false;
  }
  if (R.home === 'enter') { const atDoor = Math.hypot(d.x - out[0], d.z - out[1]) < 2.5; if (atDoor) G.want = 1; if (G.open < 0.8 && Math.hypot(d.x - out[0], d.z - out[1]) < 0.6) { d.spd = 0; d.wag = 1; return true; }
    if (walk(1.3)) { R.home = 'in'; R.closeT = 1.5; } return true; }
  if (R.home === 'in') {
    if (R.closeT > 0) { R.closeT -= dt; if (R.closeT <= 0) G.want = 0; }
    d.spd = 0; d.sit = true; d.wag = nearestP(d.x, d.z).d < 6 ? 1 : 0.2; d.sniff = false;
    if (!night) { R.home = 'leave'; G.want = 1; d.path = [ins, out, ...R.toHome.slice(0, -1).reverse()]; d.pi = 0; d.sit = false; R.closeAt = 2; }
    return true;
  }
  if (R.home === 'leave') { d.sit = false; if (G.open < 0.8 && d.pi === 0) { d.spd = 0; d.wag = 1; return true; }
    if (d.pi >= 2) G.want = 0;
    if (walk(1.3)) { R.home = 'out'; R.s = R.sH; G.want = 0; } return true; }
  return false;
}
function beagleFrame(B, dt, t) {
  const R = BEAGLE;
  if (!R.path) { const r = beagleRoute(); if (!r) { R.path = []; return; } R.path = r.pts; R.cum = r.cum; R.len = r.len;
    // lixeiras e árvores perto do caminho: lugares para cheirar
    const cand = PROPS.filter(p => p.k === 'lixeira').map(p => [p.x, p.z]).concat(W.trees.map(q => [q[0], q[1]]));
    for (let s = 0; s < R.len; s += 2) { const [x, z] = beagleAt(s); for (const c of cand) if (Math.hypot(c[0] - x, c[1] - z) < 2.6 && !R.sniffs.some(q => Math.abs(q.s - s) < 12)) R.sniffs.push({ s, x: c[0], z: c[1] }); }
    R.s = R.len * 0.3; const [x, z, a] = beagleAt(R.s);
    R.d = { kind: 'beagle', x, z, a, ph: 0, wag: 0.5, spd: 0, look: 0 };
  }
  if (!R.path.length) return;
  const d = R.d, pd = WORLD_PUPPET ? 99 : nearestP(d.x, d.z).d, myd = Math.hypot(player.x - d.x, player.z - d.z);
  // coçar o bumbum
  R.near = myd < 2.4 && !player.car && R.scratch <= 0 && !d.thump; R.myd = myd;   // o botão de carinho é decidido em petFrame (Pantufa + cachorros dos quintais)
  if (WORLD_PUPPET) {   // só mostra o que o dono do mundo manda; coraçõezinhos enquanto alguém coça
    if (d.thump && Math.random() < dt * 5) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + 0.75, life: 0 });
  } else if (R.scratch > 0) {
    R.scratch -= dt; d.thump = true; d.sniff = false; d.wag = 1; d.spd = 0; d.sit = false;
    if (Math.random() < dt * 5) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + 0.75, life: 0 });
    if (R.scratch <= 0) { d.thump = false; R.after = 2.5; }
  } else if (beagleHome(R, d, dt)) {   // indo para casa / dentro da casa 489 / saindo de manhã
  } else if (R.stop > 0 || R.after > 0 || pd < 2.4) {   // parado cheirando, ou esperando a pessoa
    if (R.stop > 0) R.stop -= dt; else { d.sniff = false; }
    if (R.after > 0) R.after -= dt;
    d.spd = 0; d.wag = pd < 4 ? 1 : 0.4;
    if (R.stop <= 0) d.sniff = false;
  } else {
    R.s += 1.1 * dt; const [x, z, a] = beagleAt(R.s);
    let da = a - d.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    d.x = x; d.z = z; d.a += da * Math.min(1, dt * 6); d.spd = 1.1; d.ph += dt * 13; d.wag = 0.5; d.sniff = false;
    const sm = ((R.s % R.len) + R.len) % R.len;
    for (const q of R.sniffs) if (sm > q.s && sm - q.s < 0.5 && R.nextSniff !== q) { R.nextSniff = q; if (Math.random() < 0.6) { R.stop = 2.5 + Math.random() * 3; d.sniff = true; d.a = Math.atan2(q.z - d.z, q.x - d.x); } }
  }
  d.look = d.look || 0;
  if (Math.abs(d.x - player.x) < 160 && Math.abs(d.z - player.z) < 160) (CAES2 ? buildDog2 : buildDog)(B, d, t);
  // coraçõezinhos subindo
  R.hearts = R.hearts.filter(h => (h.life += dt) < 1.6);
  for (const h of R.hearts) {
    const y = h.y + h.life * 0.5, s_ = 0.05 * (1 - h.life / 1.6 * 0.4), c = [235, 60, 90], Th = frame(h.x + Math.sin(h.life * 6) * 0.05, y, h.z, cam.yaw);
    box(B, Th, -s_ * 1.4, -s_ * 0.1, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW); box(B, Th, s_ * 0.1, s_ * 1.4, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW);
    box(B, Th, -s_ * 0.9, s_ * 0.9, -s_ * 1.0, 0.02, -0.005, 0.005, c, c, F_GLOW); box(B, Th, -s_ * 0.4, s_ * 0.4, -s_ * 1.5, -s_ * 0.9, -0.005, 0.005, c, c, F_GLOW);
  }
}
let SEAT_NEAR = null;
function benchFrame() {
  const btn = document.getElementById('btnSit'); if (!btn) return;
  let best = null, bd = 2.2;
  const all = (BENCH ? BENCH.spots : []).concat(DAMA_MESA ? DAMA_MESA.seats : []);
  if (!player.sit && !player.car) for (const s_ of all) { const d = Math.hypot(player.x - s_.x, player.z - s_.z); if (d < (s_.dama ? 1.7 : bd)) { bd = d; best = s_; } }
  if (best !== SEAT_NEAR) { const k = best ? (best.dama ? (best.dama === 'w' || damaSeatTaken(best.dama) ? 'w' : 'p') : 'b') : ''; if (btn.dataset.k !== k) { btn.dataset.k = k;
      btn.innerHTML = k === 'p' ? '♟️ JOGAR DAMA <span class="k">(X)</span>' : k === 'w' ? '👀 ASSISTIR A DAMA <span class="k">(X)</span>' : '🪑 SENTAR <span class="k">(X)</span>'; } }
  SEAT_NEAR = best; if (BENCH) BENCH.near = best; btn.style.display = best ? '' : 'none';
}
function standUp() {   // levanta do banco num lugar livre (procura em volta do ponto de levantar, se ele estiver preso)
  const S = player.sit; if (!S) return; let px = S.sx, pz = S.sz;
  if (!freeAt(px, pz, 0.45)) { const a0 = Math.atan2(S.sz - S.z, S.sx - S.x); let ok = false;
    for (let r = 0.3; r <= 2.4 && !ok; r += 0.3) for (let k = 0; k < 16 && !ok; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = S.sx + Math.cos(a) * r, z = S.sz + Math.sin(a) * r; if (freeAt(x, z, 0.45)) { px = x; pz = z; ok = true; } } }
  player.x = px; player.z = pz; const dm = S.dama; player.sit = null; if (dm) damaStand();
}
function benchSit() { const s_ = SEAT_NEAR; if (!s_) return; player.sit = { x: s_.x, z: s_.z, a: s_.a, sx: s_.sx, sz: s_.sz, y: s_.y !== undefined ? s_.y : BENCH.seatY, dama: s_.dama }; player.speed = 0; SEAT_NEAR = null; if (BENCH) BENCH.near = null; if (s_.dama) damaSit(s_.dama); }
document.getElementById('btnSit').addEventListener('click', e => { e.stopPropagation(); benchSit(); });
document.getElementById('btnSit').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
// ---------------- mensagem do criador no céu: duas nuvens 3D se abrem e um pergaminho desenrola ----------------
let SKYMSG = null;
function skyMsgAnchor(S) { const gy = surfAt(player.x, player.z); return [player.x + S.fx * 42, gy + 26, player.z + S.fz * 42]; }
function skyMsgPt(S, u, y, v = 0) { const c = skyMsgAnchor(S), rx = -S.fz, rz = S.fx; return [c[0] + rx * u - S.fx * v, c[1] + y, c[2] + rz * u - S.fz * v]; }   // u = direita de quem olha, v > 0 = mais perto do jogador
// texto em pixels de verdade (3D, atrás das árvores): desenha num canvas pequeno e vira faixas de blocos
function skyMsgRuns(m) {   // texto (com emojis coloridos) desenhado em alta resolução e convertido em faixas de pixels 3D
  const SC = 3, Wc = 184 * SC, Hc = 96 * SC, PX = 0.1 / SC, cv2 = document.createElement('canvas'); cv2.width = Wc; cv2.height = Hc; const g = cv2.getContext('2d');
  const FONT = s_ => "bold " + s_ + "px 'Trebuchet MS', 'Segoe UI', Roboto, Arial, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
  const words = m.split(/\s+/); let lines = [], size = 44 * SC;
  for (; size >= 10 * SC; size -= SC) {
    g.font = FONT(size); lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width <= Wc - 8 * SC || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (lines.length * size * 1.1 <= Hc - 6 * SC && lines.every(l => g.measureText(l).width <= Wc - 4 * SC)) break;
  }
  g.font = FONT(size); g.fillStyle = '#3a200b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = size * 1.1, y0 = Hc / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((l, k) => g.fillText(l, Wc / 2, y0 + k * lh));
  const d = g.getImageData(0, 0, Wc, Hc).data, runs = [];
  const col = i => { const a = d[i + 3] / 255; return [Math.round(d[i] * a + 244 * (1 - a)), Math.round(d[i + 1] * a + 226 * (1 - a)), Math.round(d[i + 2] * a + 180 * (1 - a))]; };   // mistura com a cor do papel
  for (let y = 0; y < Hc; y++) { let x0 = -1, c0 = null;
    for (let x = 0; x <= Wc; x++) { const i = (y * Wc + x) * 4, on = x < Wc && d[i + 3] > 70, c = on ? col(i) : null, same = on && c0 && Math.abs(c[0] - c0[0]) + Math.abs(c[1] - c0[1]) + Math.abs(c[2] - c0[2]) < 40;
      if (x0 >= 0 && !same) { runs.push([(x0 - Wc / 2) * PX, (x - Wc / 2) * PX, (Hc / 2 - y) * PX, c0]); x0 = -1; c0 = null; }
      if (on && x0 < 0) { x0 = x; c0 = c; } } }
  runs.px = PX;
  return runs;
}
function skyMsgFrame(B, t) {
  const S = SKYMSG; if (!S) return;
  if (!S.runs) S.runs = skyMsgRuns(S.m);
  const now = performance.now(), el = S.seen ? (now - S.seen) / 1000 : 0, L = S.life / 1000;
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  let part = ease(el / 2.8), unroll = ease((el - 1.6) / 2.2), fade = 0;
  if (S.seen && el > L) { unroll = 1 - ease((el - L) / 2.2); part = 1 - ease((el - L - 1.4) / 2.6); fade = ease((el - L - 4.0) / 2.8); }   // enrola, nuvens se fecham, somem devagar
  S.fade = fade; S.h = 0.6 + 10.4 * unroll;
  const c = skyMsgAnchor(S), a = Math.atan2(S.fx, -S.fz), T = frame(c[0], c[1], c[2], a);   // ax = (-fz, fx) = direita de quem olha
  T.az = [-S.fx, 0, -S.fz];
  const h = S.h / 2, PAP = [244, 226, 180], PAP2 = [222, 196, 140], ROD = [122, 77, 34], ROD2 = [90, 54, 22], KNOB = [70, 40, 14], INK = [74, 42, 14];
  if (fade < 0.05) {
    if (unroll > 0.02) {
      box(B, T, -9.6, 9.6, -h + 0.3, h - 0.3, -0.08, 0.08, PAP, PAP2, F_GLOW);
      const lim = h - 0.4, n = [-S.fx, 0, -S.fz];
      const px = S.runs.px || 0.1; for (const [u0, u1, y, c] of S.runs) if (Math.abs(y) < lim) { const q = (u, yy) => skyMsgPt(S, u, yy, 0.1); B.quad(q(u0, y), q(u1, y), q(u1, y - px), q(u0, y - px), n, c || INK, F_GLOW); }
    }
    for (const sg of [-1, 1]) {
      box(B, T, -10.2, 10.2, sg * h - 0.38, sg * h + 0.38, -0.38, 0.38, ROD, ROD2, F_GLOW);
      for (const e of [-1, 1]) box(B, T, e * 10.2 - 0.35, e * 10.2 + 0.35, sg * h - 0.55, sg * h + 0.55, -0.55, 0.55, KNOB, KNOB, F_GLOW);
    }
  }
  // nuvens 3D na frente do pergaminho
  const off = 6 + part * 20, WC = hex('#ffffff'), SC = hex('#e8eef5'), r = rngFor(7, 7, 99), lumps = [];
  for (let j = 0; j < 6; j++) lumps.push([(r() - 0.5) * 11, (r() - 0.5) * 4, 3.2 + r() * 4, 2.6 + r() * 3]);
  for (const sg of [-1, 1]) for (const [u, y, sz, hy] of lumps) { const uu = sg * off + u * sg; box(B, T, uu - sz, uu + sz, y - hy, y + hy, 2.5 - sz * 0.6, 2.5 + sz * 0.6, WC, SC, F_SKYF, true); }
  if (S.seen && el > L + 6.9) SKYMSG = null;
}
function beaglePetAt(x, z) { const R = BEAGLE; if (!R.d || R.scratch > 0) return; R.scratch = 4.5; R.d.a = Math.atan2(R.d.z - z, R.d.x - x); }
function beaglePet() { if (!BEAGLE.near || BEAGLE.scratch > 0 || (BEAGLE.d && BEAGLE.d.thump)) return;
  if (WORLD_PUPPET && window.__net && window.__net.worldEvent) window.__net.worldEvent({ k: 'pet', x: +player.x.toFixed(2), z: +player.z.toFixed(2) });   // pede ao dono do mundo
  else beaglePetAt(player.x, player.z); }
// ---------------- carinho nos cachorros dos quintais (a Pantufa tem o dela, com a patinha) ----------------
const PET = { target: null, hearts: [], label: '' };
function dogPetAt(i, x, z) { const d = DOGS[i]; if (!d || d.mode === 'escape' || d.mode === 'enter' || d.petT > 0) return; d.petT = 4.5; d.petGo = 1.8; d.pet = true; d.petA = Math.atan2(z - d.z, x - d.x); d.folT = 22; d.chaseT = 0; }
function petFrame(B, dt) {
  // quem está mais perto: a Pantufa ou um cachorro de quintal
  let best = null, bd = 2.4;
  if (!player.car && !player.sit) {
    if (BEAGLE.near && BEAGLE.myd < bd) { bd = BEAGLE.myd; best = { beagle: true }; }
    DOGS.forEach((d, i) => { if (d.pet || d.mode === 'escape' || d.mode === 'enter') return; const dd = Math.hypot(player.x - d.x, player.z - d.z); if (dd < bd) { bd = dd; best = { i }; } });
  }
  PET.target = best; carinhoPasso(dt);
  const btn = document.getElementById('btnPet');
  if (btn) {
    btn.style.display = best ? '' : 'none';
    const lab = best ? (best.beagle ? '🐾 COÇAR O BUMBUM' : '🐾 FAZER CARINHO NO ' + (DOG_NAMES[DOGS[best.i].kind] || 'CACHORRO').toUpperCase()) : '';
    if (lab && lab !== PET.label) { PET.label = lab; btn.innerHTML = lab + ' <span class="k">(C)</span>'; }
  }
  // coraçõezinhos subindo de quem está ganhando carinho (vale para o dono do mundo e para quem só assiste)
  for (const d of DOGS) if (d.pet && Math.random() < dt * 5) { const D = DOGDEF[d.kind]; PET.hearts.push({ x: d.x + (Math.random() - 0.5) * 0.25, z: d.z + (Math.random() - 0.5) * 0.25, y: surfAt(d.x, d.z) + (D.lh + D.bh) * 1.6 + 0.25, life: 0 }); }
  drawHearts(B, PET, dt);
}
function drawHearts(B, R, dt) {
  R.hearts = R.hearts.filter(h => (h.life += dt) < 1.6);
  for (const h of R.hearts) {
    const y = h.y + h.life * 0.5, s_ = 0.05 * (1 - h.life / 1.6 * 0.4), c = [235, 60, 90], Th = frame(h.x + Math.sin(h.life * 6) * 0.05, y, h.z, cam.yaw);
    box(B, Th, -s_ * 1.4, -s_ * 0.1, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW); box(B, Th, s_ * 0.1, s_ * 1.4, 0, s_ * 1.6, -0.005, 0.005, c, c, F_GLOW);
    box(B, Th, -s_ * 0.9, s_ * 0.9, -s_ * 1.0, 0.02, -0.005, 0.005, c, c, F_GLOW); box(B, Th, -s_ * 0.4, s_ * 0.4, -s_ * 1.5, -s_ * 0.9, -0.005, 0.005, c, c, F_GLOW);
  }
}
function petNow() {
  const T = PET.target; if (!T) return;
  if (T.beagle) { beaglePet(); return; }
  if (WORLD_PUPPET && window.__net && window.__net.worldEvent) window.__net.worldEvent({ k: 'pet', i: T.i, x: +player.x.toFixed(2), z: +player.z.toFixed(2) });   // pede ao dono do mundo
  else dogPetAt(T.i, player.x, player.z);
}
document.getElementById('btnPet').addEventListener('click', e => { e.stopPropagation(); petNow(); });
document.getElementById('btnPet').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
function drawDog(B, d, t) { if (Math.abs(d.x - player.x) < 160 && Math.abs(d.z - player.z) < 160) (CAES2 ? buildDog2 : buildDog)(B, d, t); }
window.__dogShow = null;   // prévias: [{kind, x, z, a, ph, spd, sit, wag, v2}] desenhados sem andar
function dogsFrame(B, dt, t) {
  if (window.__dogShow) for (const d of window.__dogShow) (d.v2 ? buildDog2 : buildDog)(B, d, t);
  for (const d of DOGS) {
    const Y = d.yard, D = DOGDEF[d.kind];
    const loc = (x, z) => { const dx = x - Y.x, dz = z - Y.z; return [dx * Y.u[0] + dz * Y.u[1], dx * Y.v[0] + dz * Y.v[1]]; };
    const inside = (x, z) => { const [u, v] = loc(x, z); return u > Y.u0 && u < Y.u1 && v > Y.v0 && v < Y.v1 && !(u > Y.nu0 && u < Y.nu1 && v < Y.nv) && freeAt(x, z, 0.25); };
    const NP = nearestP(d.x, d.z), pd = NP.d, PP = NP.p;
    let want = 0;
    const goTo = (tx, tz, sp) => {   // corre até um ponto de dentro do quintal
      const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz); if (dist < 0.45) { d.spd = 0; return false; }
      let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
      d.a += Math.max(-dt * 6, Math.min(dt * 6, ta));
      const s = sp * (Math.abs(ta) > 1 ? 0.4 : 1) * Math.min(1, dist / 0.8), nx = d.x + Math.cos(d.a) * s * dt, nz = d.z + Math.sin(d.a) * s * dt;
      if (inside(nx, nz)) { d.x = nx; d.z = nz; d.spd = s; d.ph += dt * s * (d.kind.startsWith('yorkie') ? 22 : 12); d.sit = false; return true; }
      d.spd = 0; return false; };
    const nearIn = (x, z) => { let [u, v] = loc(x, z); u = Math.max(Y.u0 + 0.5, Math.min(Y.u1 - 0.5, u)); v = Math.max(Y.v0 + 0.5, Math.min(Y.v1 - 0.5, v)); return [Y.x + Y.u[0] * u + Y.v[0] * v, Y.z + Y.u[1] * u + Y.v[1] * v]; };
    const lookAt = (x, z) => { let rel = Math.atan2(z - d.z, x - d.x) - d.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI; d.look = (d.look || 0) + (Math.max(-0.8, Math.min(0.8, rel)) - (d.look || 0)) * Math.min(1, dt * 5); };
    // bicicleta passando (ou carro, às vezes): corre junto pelo lado de dentro do muro, latindo
    if (!(d.petT > 0)) {
      const bk = allPlayers().find(p => p.car && (p.speed || 0) > 2 && !p.onBus && Math.hypot(p.x - d.x, p.z - d.z) < 16);
      if (bk) { d.chaseT = 2.2; d.chaseP = bk; }
      else if (!(d.chaseT > 0) && performance.now() > (d.carNx || 0)) { const car = traffic.find(c => !c.off && (c.v || 0) > 3 && Math.abs(c.x - d.x) < 12 && Math.abs(c.z - d.z) < 12);
        if (car) { d.carNx = performance.now() + 25000 + Math.random() * 20000; if (Math.random() < 0.55) { d.chaseT = 2.6; d.chaseP = car; d.chaseCar = true; } } }
    }
    if (d.chaseT > 0) {
      d.chaseT -= dt; const Q = d.chaseP, qa = Q.a_ !== undefined ? Q.a_ : (Q.a || 0), lead = Q.a_ !== undefined ? 2.5 : 1.2;
      const [tx, tz] = nearIn(Q.x + Math.cos(qa) * lead, Q.z + Math.sin(qa) * lead); goTo(tx, tz, D.spd * 2.8); d.wag = 1; d.excite = true; lookAt(Q.x, Q.z);
      if (d.chaseT <= 0) { d.excite = false; d.chaseCar = false; d.wait = 1.2; d.tx = d.x; d.tz = d.z; }
      drawDog(B, d, t); continue;
    }
    d.excite = false;
    // depois do carinho: acompanha a pessoa pelo lado de dentro do quintal por um tempo
    if (d.folT > 0 && !(d.petT > 0)) {
      d.folT -= dt;
      if (pd < 18) { const [tx, tz] = nearIn(PP.x, PP.z), far = Math.hypot(tx - d.x, tz - d.z);
        if (far > 0.9) { goTo(tx, tz, D.spd * 1.7); d.wag = 1; lookAt(PP.x, PP.z); drawDog(B, d, t); continue; } }
      else d.folT = 0;
    }
    if (d.mode === 'escape') { if (dogRun(d, dt, 4.2)) { d.mode = 'wait'; d.spd = 0; } d.look = 0; drawDog(B, d, t); continue; }
    if (d.mode === 'wait') {   // esperando na frente do portão
      d.spd = 0; d.sit = !(pd < 7); d.wag = pd < 7 ? 1 : 0.4;
      let rel = Math.atan2(GATE116.WP(0, 9)[1] - d.z, GATE116.WP(0, 9)[0] - d.x);
      if (pd < 7) rel = Math.atan2(PP.z - d.z, PP.x - d.x);
      let tr = rel - d.a; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; d.a += Math.max(-dt * 3, Math.min(dt * 3, tr));
      if (GATE116.open > 0.9) { const G = GATE116, cu = (G.gA + G.gB) / 2, g = G.WP(cu, G.BV), m = G.WP(cu, G.MV + 0.2), ins = G.WP(cu + (d.kind === 'yorkie' ? -1 : 1), G.BV + 2.4);
        d.mode = 'enter'; d.pi = 0; d.delay = d.kind === 'yorkie' ? 0 : 0.6; d.path = [[m[0], m[1]], [g[0], g[1]], [ins[0], ins[1]]]; d.sit = false; }
      drawDog(B, d, t); continue;
    }
    if (d.mode === 'enter') { if (dogRun(d, dt, 2.6)) { d.mode = null; d.tx = d.x; d.tz = d.z; d.wait = 1.5; } drawDog(B, d, t); continue; }
    // o Bob (yorkshire de roupinha) sorri quando alguém chega perto dele dentro do quintal da 116
    if (d.kind === 'yorkieRoupa') { const [pu, pv] = loc(PP.x, PP.z); d.smile = pd < 4 && pu > Y.u0 - 0.5 && pu < Y.u1 + 0.5 && pv > Y.v0 - 0.5 && pv < Y.v1 + 0.5 && !(pu > Y.nu0 && pu < Y.nu1 && pv < Y.nv); }
    if (d.petT > 0) {        // ganhando carinho: fica parado, olhando para quem faz carinho, abanando o rabo sem parar
      if (d.petGo > 0) { d.petGo -= dt; if (pd > 1.15 + D.L / 2 && pd < 4 && goTo(PP.x, PP.z, D.spd * 1.2)) { d.petA = Math.atan2(PP.z - d.z, PP.x - d.x); d.wag = 1; d.pet = true; d.look = (d.look || 0) * (1 - Math.min(1, dt * 5)); drawDog(B, d, t); continue; } }   // primeiro chega perto de quem chamou
      d.petT -= dt; d.pet = d.petT > 0; d.spd = 0; d.sit = false; d.wag = 1; d.wait = Math.max(d.wait, 2);
      if (d.petA !== undefined) { let tr = d.petA - d.a; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; d.a += Math.max(-dt * 4, Math.min(dt * 4, tr)); }
      d.look = (d.look || 0) * (1 - Math.min(1, dt * 5)); drawDog(B, d, t); continue;
    }
    if (pd < 7) {            // alguém chegou perto: para, olha e abana o rabo
      d.wait = Math.max(d.wait, 0.5); d.spd = 0;
      let rel = Math.atan2(PP.z - d.z, PP.x - d.x) - d.a; while (rel > Math.PI) rel -= 2 * Math.PI; while (rel < -Math.PI) rel += 2 * Math.PI;
      if (Math.abs(rel) > 0.9) d.a += Math.sign(rel) * Math.min(Math.abs(rel) - 0.9, dt * 3);
      want = Math.max(-0.8, Math.min(0.8, rel)); d.wag = Math.min(1, d.wag + dt * 3); d.sit = false;
    } else if (d.wait > 0) {
      d.wait -= dt; d.spd = 0; d.wag = Math.max(0.15, d.wag - dt * 0.5);
    } else {
      const dx = d.tx - d.x, dz = d.tz - d.z, dist = Math.hypot(dx, dz);
      if (dist < 0.3) { d.wait = 1 + Math.random() * 4; d.sit = Math.random() < 0.3; for (let k = 0; k < 12; k++) { const u = Y.u0 + Math.random() * (Y.u1 - Y.u0), v = Y.v0 + Math.random() * (Y.v1 - Y.v0), x = Y.x + Y.u[0] * u + Y.v[0] * v, z = Y.z + Y.u[1] * u + Y.v[1] * v; if (inside(x, z)) { d.tx = x; d.tz = z; break; } } }
      else {
        let ta = Math.atan2(dz, dx) - d.a; while (ta > Math.PI) ta -= 2 * Math.PI; while (ta < -Math.PI) ta += 2 * Math.PI;
        d.a += Math.max(-dt * 4, Math.min(dt * 4, ta));
        const sp = D.spd * (Math.abs(ta) > 1 ? 0.3 : 1), nx = d.x + Math.cos(d.a) * sp * dt, nz = d.z + Math.sin(d.a) * sp * dt;
        if (inside(nx, nz)) { d.x = nx; d.z = nz; d.spd = sp; d.ph += dt * sp * (d.kind.startsWith('yorkie') ? 22 : 12); d.sit = false; d.wag = 0.35; }
        else { d.tx = d.x; d.tz = d.z; }
      }
    }
    d.look = (d.look || 0) + (want - (d.look || 0)) * Math.min(1, dt * 5);
    drawDog(B, d, t);
  }
}
