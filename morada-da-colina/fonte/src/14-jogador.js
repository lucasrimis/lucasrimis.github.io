// ---------------- player mesh ----------------
const SKIN = hex('#c98d62'), HAIR = hex('#2a1d14'), SHIRT = hex('#f2c230'), SHIRT2 = hex('#1f8a4c'), SHORTS = hex('#2a4d8f'), SHOE = hex('#f4f4f4'), PCAR = hex('#e04a2b');
// skins especiais pelo nome do jogador (primeiro nome, sem diferenciar maiúscula/acento)
function skinOf(name) {
  const f = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().split(/\s+/)[0];
  if (f === 'bruno' || f === 'mendes') return 'biblia';
  if (f === 'camila') return 'camila';
  return ['carlos', 'kiko', 'miguel', 'manoel'].includes(f) ? f : null;
}
// personagens escolhíveis (antes vinham do nome digitado): k = id interno do visual, shirt = usa a cor de camisa escolhida
const CHARS = [{ k: 'morador', n: 'Morador', shirt: true }, { k: 'lucas', n: 'Lucas' }, { k: 'lucas3d', n: 'Lucas 3D', hide: true }, { k: 'kiko3d', n: 'Kiko 3D', hide: true }, { k: 'manoel3d', n: 'Manoel 3D', hide: true }, { k: 'carlos3d', n: 'Carlos 3D', hide: true }, { k: 'biblia3d', n: 'Bruno 3D', hide: true }, { k: 'camila3d', n: 'Camila 3D', hide: true }, { k: 'miguel3d', n: 'Miguel 3D', hide: true }, { k: 'biblia', n: 'Bruno', shirt: true }, { k: 'camila', n: 'Camila' },
  { k: 'carlos', n: 'Carlos', shirt: true }, { k: 'kiko', n: 'Kiko', shirt: true }, { k: 'miguel', n: 'Miguel', shirt: true }, { k: 'manoel', n: 'Manoel' }];
let MY_CHAR = null;   // null = morador
const charOk = k => CHARS.some(c => c.k === k) ? (k === 'morador' ? null : k) : null;
// personagens de dono: só a conta Google do dono usa (no online quem garante são as regras do Firebase, campo k dos jogadores)
const DONO = { lucas: 'lucasrimis@gmail.com', lucas3d: 'lucasrimis@gmail.com' };
let DONO_OK = (() => { try { return localStorage.getItem('mdc_dono') === '1'; } catch (e) { return false; } })();   // confirmado na última vez que a conta foi lida
let CONTA_OK = (() => { try { return localStorage.getItem('mdc_conta') === '1'; } catch (e) { return false; } })();   // entrou com conta Google (confirmado na última vez que a conta foi lida)
const podeUsar = k => !k || k === 'morador' || (CONTA_OK && (!DONO[k] || DONO_OK));   // sem conta Google só o morador; Lucas só para a conta do dono
const charMeu = k => podeUsar(charOk(k)) ? charOk(k) : null;   // escolha do próprio jogador (personagem de dono vira morador)
function charOf(p) { return p === player ? MY_CHAR : p.k !== undefined ? p.k : skinOf(p.n); }   // jogadores antigos (sem o campo k) continuam pelo nome
window.__setChar = k => { MY_CHAR = charMeu(k); };
const PSC = 0.84;   // escala das pessoas (~1,70 m), proporcional às casas e portas
function scaleT(T, k) { T.ax = T.ax.map(x => x * k); T.ay = T.ay.map(x => x * k); T.az = T.az.map(x => x * k); return T; }
// ================= personagem em voxels articulado (cubinhos de ~6 cm; partes com quadril, joelho, tornozelo, ombro, cotovelo e pescoço) =================
const VX = 1.95 / 31;                                   // tamanho do cubinho antes da escala das pessoas
const VXCACHE = new Map();
function vxPart(key, fill) {   // constrói a parte e junta cubinhos iguais em blocos maiores (poucas caixas por parte)
  let r = VXCACHE.get(key); if (r) return r;
  const V = new Map(), put = (x, y, z, c) => V.set(x + ',' + y + ',' + z, c);
  const b = (x0, x1, y0, y1, z0, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) put(x, y, z, typeof c === 'function' ? c(x, y, z) : c); };
  fill(b, put);
  const ck = c => c.join(','), rows = new Map();
  for (const [k, c] of V) { const [x, y, z] = k.split(',').map(Number), rk = y + ',' + z; if (!rows.has(rk)) rows.set(rk, []); rows.get(rk).push([x, c]); }
  let runs = [];
  for (const [rk, list] of rows) { const [y, z] = rk.split(',').map(Number); list.sort((p, q) => p[0] - q[0]); let s0 = null;
    for (const [x, c] of list) { if (s0 && s0.x1 === x - 1 && ck(s0.c) === ck(c)) s0.x1 = x; else { if (s0) runs.push(s0); s0 = { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, c }; } } if (s0) runs.push(s0); }
  const mergeAxis = (A0, A1, keyf) => { const g = new Map(); for (const q of runs) { const k = keyf(q); if (!g.has(k)) g.set(k, []); g.get(k).push(q); } const out = [];
    for (const list of g.values()) { list.sort((p, q) => p[A0] - q[A0]); let cur = null; for (const q of list) { if (cur && cur[A1] === q[A0] - 1) cur[A1] = q[A1]; else { if (cur) out.push(cur); cur = { ...q }; } } if (cur) out.push(cur); } runs = out; };
  mergeAxis('y0', 'y1', q => [q.x0, q.x1, q.z0, q.z1, ck(q.c)].join('|'));
  mergeAxis('z0', 'z1', q => [q.x0, q.x1, q.y0, q.y1, ck(q.c)].join('|'));
  VXCACHE.set(key, runs); return runs;
}
const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
const vRx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };   // + leva o que está abaixo do eixo para a frente (z+)
const vRy = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const vRz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const vMM = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));
const vMV = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
const vX = (P_, t, R) => ({ R: vMM(P_.R, R), t: vMV(P_.R, t).map((x, i) => x + P_.t[i]) });
function vxDraw(B, Tb, parts) {   // espaço do modelo: x = esquerda do personagem, y = cima, z = frente  →  frame do jogo: u = z, y, v = -x
  const W = (x, y, z) => [Tb.ax[0] * z + Tb.ay[0] * y - Tb.az[0] * x, Tb.ax[1] * z + Tb.ay[1] * y - Tb.az[1] * x, Tb.ax[2] * z + Tb.ay[2] * y - Tb.az[2] * x];
  for (const [runs, M] of parts) {
    const cx = [M.R[0], M.R[3], M.R[6]], cy = [M.R[1], M.R[4], M.R[7]], cz = [M.R[2], M.R[5], M.R[8]], o = W(...M.t.map(v => v * VX));
    const T = { o: [Tb.o[0] + o[0], Tb.o[1] + o[1], Tb.o[2] + o[2]], ax: W(...cz).map(v => v * VX), ay: W(...cy).map(v => v * VX), az: W(...cx).map(v => -v * VX) };
    for (const q of runs) box(B, T, q.z0 - 0.5, q.z1 + 0.5, q.y0, q.y1 + 1, -q.x1 - 0.5, -q.x0 + 0.5, q.c, q.c, undefined, M.fundo);   // M.fundo: desenha também a face de baixo
    if (M.fino) for (const f of M.fino) box(B, T, f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[6]);   // detalhes menores que um cubinho (u0,u1,y0,y1,v0,v1 em cubinhos, no mesmo frame da peça)
  }
}
