// ---------------- cavalos, bois e vacas nas baias do Parque de Exposições ----------------
// Cada bicho vive numa baia (EXPO_BICHOS, montado no 08b): come o capim, bebe no cocho, olha em volta, anda e vira dentro da baia,
// descansa uma pata, abana o rabo e mexe as orelhas. Pernas com IK de dois ossos (joelho da frente para a frente, jarrete de trás
// para trás) e passo em 4 tempos. Só são desenhados perto do jogador.
const BICHO_COR = {
  cavalo: [   // base, crina/rabo, canela, mancha (null = sem), meias brancas
    { b: '#7a4a2a', d: '#1f1712', l: '#1f1712' }, { b: '#a5532a', d: '#7d3c1c', l: '#a5532a', meia: 1 }, { b: '#cfcac2', d: '#8f8a84', l: '#a9a49d' },
    { b: '#2a2522', d: '#141110', l: '#141110' }, { b: '#c9a165', d: '#2a2018', l: '#2a2018' }, { b: '#6b3f25', d: '#1f1712', l: '#f1ede6', m: '#f1ede6' }, { b: '#8a5a36', d: '#3a2a1e', l: '#8a5a36', meia: 1 },
  ],
  boi: [   // nelore (branco com cupim), gir (vermelho pintado), angus (preto), caracu (amarelado), holandês (preto e branco)
    { b: '#e8e4dc', d: '#8e8a84', l: '#cfcac2', zebu: 1 }, { b: '#9c4a26', d: '#5a2a16', l: '#9c4a26', m: '#e9e2d6', zebu: 1 }, { b: '#252321', d: '#151413', l: '#252321' },
    { b: '#c9a06a', d: '#8a6a44', l: '#c9a06a' }, { b: '#f2f0ea', d: '#1d1c1b', l: '#f2f0ea', m: '#1d1c1b' }, { b: '#d9d3c8', d: '#6f6a64', l: '#b9b3a8', zebu: 1 },
  ],
};
BICHO_COR.vaca = BICHO_COR.boi;
const BICHO_DEF = {   // medidas (m): corpo, altura do quadril, pernas, pescoço, cabeça
  cavalo: { L: 0.98, yB: 0.95, yT: 1.5, hw: 0.31, fh: 1.02, rh: 1.06, fu: 0.6, ru: -0.66, L1f: 0.52, L2f: 0.5, L1r: 0.56, L2r: 0.5, nk: [0.8, 1.32], Ln: 0.9, Lh: 0.64, nw: 0.2, nh: 0.34, hw2: 0.2, hh: 0.25, tail: [-0.97, 1.4], tl: 0.72, up: 0.85, eat: -1.02, stride: 1.05 },
  boi: { L: 1.05, yB: 0.72, yT: 1.42, hw: 0.4, fh: 0.82, rh: 0.86, fu: 0.66, ru: -0.72, L1f: 0.42, L2f: 0.4, L1r: 0.46, L2r: 0.4, nk: [0.92, 1.14], Ln: 0.5, Lh: 0.52, nw: 0.34, nh: 0.46, hw2: 0.3, hh: 0.32, tail: [-1.05, 1.36], tl: 0.9, up: 0.25, eat: -1.05, stride: 0.9 },
};
BICHO_DEF.vaca = Object.assign({}, BICHO_DEF.boi, { yT: 1.36, hw: 0.37, nw: 0.3, nh: 0.4 });
function gadoInit(b) {
  const r = rngFor(b.seed, 77, 5), C = BICHO_COR[b.sp];
  const c = C[Math.floor(r() * C.length) % C.length], H = v => hex(v);
  b.cor = { b: H(c.b), b2: shade(H(c.b), 0.86), d: H(c.d), l: H(c.l), m: c.m ? H(c.m) : null, meia: !!c.meia, zebu: !!c.zebu };
  b.r = r; b.pu = (r() - 0.5) * 0.8; b.pv = 0; b.h = r() < 0.5 ? 0 : Math.PI; b.ph = r() * 6.28; b.spd = 0;
  b.st = 'olha'; b.stT = 0; b.stD = 1 + r() * 3; b.neck = BICHO_DEF[b.sp].up; b.yaw = 0; b.yawT = 0; b.tail = 0; b.tailT = 0; b.ear = 0; b.earT = 2;
  b.patch = []; for (let i = 0; i < 40; i++) b.patch.push(r()); b.chifre = b.sp === 'boi' || (b.sp === 'vaca' && r() < 0.35); b.malha = r() < 0.5;
  if (b.solto) { b.pu = b.pu0; b.pv = b.pv0; b.h = b.r() * 6.28; }
  b.ok = true;
}
// próximo estado: comer (o mais comum), beber, olhar, andar, descansar
function gadoNovo(b) {
  if (b.solto) return gadoNovoSolto(b);
  const r = b.r, x = r();
  b.st = x < 0.42 ? 'come' : x < 0.52 ? 'bebe' : x < 0.72 ? 'olha' : x < 0.88 ? 'anda' : 'descansa';
  b.stT = 0; b.stD = b.st === 'come' ? 6 + r() * 10 : b.st === 'bebe' ? 4 + r() * 4 : b.st === 'anda' ? 8 : 4 + r() * 6;
  b.yawT = (r() - 0.5) * 1.2; b.alvo = null;
  const D = BICHO_DEF[b.sp], reach = D.L + 0.55;
  const para = (p, k) => { const dir = p[0] >= 0 ? 0 : Math.PI, u = p[0] - Math.cos(dir) * reach * k; return { u: Math.max(-b.hu + D.L * 0.7, Math.min(b.hu - D.L * 0.7, u)), h: dir, v: Math.max(-b.hv + 0.6, Math.min(b.hv - 0.6, p[1] * 0.6)) }; };
  if (b.st === 'come') b.alvo = para(b.hay, 1);
  else if (b.st === 'bebe') b.alvo = para(b.agua, 0.95);
  else if (b.st === 'anda') b.alvo = { u: (r() - 0.5) * (b.hu - D.L * 0.7) * 1.6, h: r() < 0.5 ? 0 : Math.PI };
}
// cavalo solto na arena: anda (às vezes trota) até um ponto, come capim, bebe no cocho, olha, descansa
function gadoNovoSolto(b) {
  const r = b.r, x = r(), D = BICHO_DEF.cavalo;
  b.st = x < 0.3 ? 'anda' : x < 0.4 ? 'trota' : x < 0.62 ? 'come' : x < 0.7 ? 'bebe' : x < 0.86 ? 'olha' : 'descansa';
  b.stT = 0; b.stD = b.st === 'come' ? 8 + r() * 10 : b.st === 'bebe' ? 4 + r() * 3 : b.st === 'anda' || b.st === 'trota' ? 2 : 3 + r() * 6; b.yawT = (r() - 0.5) * 1.4; b.alvo = null;
  const reach = D.L + 0.55;
  if (b.st === 'anda' || b.st === 'trota') b.alvo = { u: (r() * 2 - 1) * b.hu, v: (r() * 2 - 1) * b.hv, solto: 1 };
  else if (b.st === 'come' || b.st === 'bebe') { const p = b.st === 'bebe' ? b.agua : b.hays[Math.floor(r() * b.hays.length)], a = r() * 6.28, dd = b.st === 'bebe' ? 0 : 0.9;
    const tx = p[0] + Math.cos(a) * dd, tz = p[1] + Math.sin(a) * dd, ang = b.st === 'bebe' ? Math.PI : a + Math.PI;   // fica de frente para o capim / cocho
    b.alvo = { u: tx - Math.cos(ang) * reach, v: tz - Math.sin(ang) * reach, h: ang, solto: 1 }; }
}
function gadoPassoSolto(b, dt) {
  const D = BICHO_DEF.cavalo; b.stT += dt; let mv = 0, turn = 0, chegou = true;
  if (b.alvo) { const du = b.alvo.u - b.pu, dv = b.alvo.v - b.pv, dist = Math.sqrt(du * du + dv * dv);
    if (dist > 0.25) { chegou = false; const want = Math.atan2(dv, du), dh = gadoAngD(b.h, want), vmax = b.st === 'trota' ? 2.2 : 0.75;
      const w = Math.sign(dh) * Math.min(Math.abs(dh), dt * 1.1); b.h += w; turn = Math.abs(w) / dt;
      let sp = Math.abs(dh) < 0.5 ? vmax * Math.min(1, dist / 1.2 + 0.3) : 0.2;
      for (const o of EXPO_BICHOS) if (o !== b && o.solto && o.ok) { const ox = o.pu - b.pu, oz = o.pv - b.pv, od = Math.sqrt(ox * ox + oz * oz); if (od < 3 && (ox * Math.cos(b.h) + oz * Math.sin(b.h)) > 0.5) sp = Math.min(sp, 0.15); }   // outro cavalo na frente: espera
      b.pu += Math.cos(b.h) * sp * dt; b.pv += Math.sin(b.h) * sp * dt; mv = sp;
      b.pu = Math.max(-b.hu, Math.min(b.hu, b.pu)); b.pv = Math.max(-b.hv, Math.min(b.hv, b.pv)); }
    else if (b.alvo.h != null) { const dh = gadoAngD(b.h, b.alvo.h); if (Math.abs(dh) > 0.05) { chegou = false; const w = Math.sign(dh) * Math.min(Math.abs(dh), dt * 0.9); b.h += w; turn = Math.abs(w) / dt; } } }
  const want = Math.max(mv, turn * 0.45); b.spd += (want - b.spd) * Math.min(1, dt * 3);
  const trote = b.spd > 1.2; b.trote = trote;
  b.ph += dt * (b.spd / (D.stride * (trote ? 1.5 : 1))) * Math.PI * 2;
  const alvoN = (b.st === 'come' || b.st === 'bebe') && chegou ? (b.st === 'bebe' ? D.eat + 0.25 : D.eat) : b.st === 'descansa' ? D.up - 0.55 : b.st === 'olha' ? D.up + 0.15 : trote ? D.up + 0.05 : D.up - 0.15;
  b.neck += (alvoN - b.neck) * Math.min(1, dt * 1.6);
  b.yaw += ((b.st === 'olha' ? b.yawT : 0) - b.yaw) * Math.min(1, dt * 1.2);
  b.tailT -= dt; if (b.tailT < 0) { b.tailT = 2 + b.r() * 6; b.swish = 1.6; } b.swish = Math.max(0, (b.swish || 0) - dt);
  b.earT -= dt; if (b.earT < 0) { b.earT = 1.5 + b.r() * 4; b.earF = 0.5; } b.earF = Math.max(0, (b.earF || 0) - dt);
  { const p = P(b.Ts, b.pu, 0, b.pv); b.x = p[0]; b.z = p[2]; }
  if (b.stT > b.stD && chegou) gadoNovo(b);
}
function gadoAngD(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
function gadoPasso(b, dt) {
  if (b.solto) return gadoPassoSolto(b, dt);
  const D = BICHO_DEF[b.sp]; b.stT += dt;
  let mv = 0, turn = 0;
  if (b.alvo) { const dh = gadoAngD(b.h, b.alvo.h);
    if (Math.abs(dh) > 0.05) { const w = Math.sign(dh) * Math.min(Math.abs(dh), dt * 0.9); b.h += w; turn = Math.abs(w) / dt; }   // vira devagar, dando passinhos
    else { const du = b.alvo.u - b.pu; if (Math.abs(du) > 0.05) { const s = Math.sign(du) * Math.min(Math.abs(du), dt * 0.55); const fw = Math.cos(b.h) * s >= 0 ? 1 : -1; b.pu += s; mv = 0.55 * fw; } } }
  { const tv = b.alvo && b.alvo.v != null ? b.alvo.v : b.pv, dv = tv - b.pv; if (Math.abs(dv) > 0.03) { const s = Math.sign(dv) * Math.min(Math.abs(dv), dt * 0.3); b.pv += s; mv = mv || 0.3; } }   // chega de lado perto do capim/cocho
  const want = Math.max(Math.abs(mv), turn * 0.45);
  b.spd += (want - b.spd) * Math.min(1, dt * 4);
  b.ph += dt * (Math.max(b.spd, 0.0) / D.stride) * Math.PI * 2 * (mv < 0 ? -1 : 1);
  // pescoço/cabeça: baixa para comer e beber quando chegou, alta para olhar
  const chegou = !b.alvo || (Math.abs(gadoAngD(b.h, b.alvo.h)) < 0.06 && Math.abs(b.alvo.u - b.pu) < 0.08);
  const alvoN = (b.st === 'come' || b.st === 'bebe') && chegou ? (b.st === 'bebe' ? D.eat + 0.25 : D.eat) : b.st === 'descansa' ? D.up - 0.55 : b.st === 'olha' ? D.up + 0.12 : D.up - 0.2;
  b.neck += (alvoN - b.neck) * Math.min(1, dt * 1.6);
  b.yaw += ((b.st === 'olha' ? b.yawT : 0) - b.yaw) * Math.min(1, dt * 1.2);
  b.tailT -= dt; if (b.tailT < 0) { b.tailT = 2 + b.r() * 6; b.swish = 1.6; }
  b.swish = Math.max(0, (b.swish || 0) - dt);
  b.earT -= dt; if (b.earT < 0) { b.earT = 1.5 + b.r() * 4; b.earF = 0.5; } b.earF = Math.max(0, (b.earF || 0) - dt);
  if (b.stT > b.stD && chegou) gadoNovo(b);
}
// 2 ossos no plano (u, y): quadril H, pé F; dobra = +1 joelho para a frente, -1 para trás
function gadoIK(hu, hy, fu, fy, L1, L2, dobra) {
  let dx = fu - hu, dy = fy - hy, d = Math.sqrt(dx * dx + dy * dy); const mx_ = L1 + L2 - 0.002; if (d > mx_) { dx *= mx_ / d; dy *= mx_ / d; d = mx_; }
  const a = Math.atan2(dy, dx), c = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), k = Math.acos(c);
  const k1 = [hu + L1 * Math.cos(a + k), hy + L1 * Math.sin(a + k)], k2 = [hu + L1 * Math.cos(a - k), hy + L1 * Math.sin(a - k)];
  return [(dobra > 0) === (k1[0] > k2[0]) ? k1 : k2, [hu + dx, hy + dy]];
}
// caixa entre dois pontos do mundo (seção w x h; "cima" aponta para upv)
function gadoSeg(B, a, b, w, h, col, col2, upv) {
  const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(ax[0], ax[1], ax[2]) || 1e-4; ax[0] /= l; ax[1] /= l; ax[2] /= l;
  const u0 = upv || [0, 1, 0], dp = u0[0] * ax[0] + u0[1] * ax[1] + u0[2] * ax[2]; let ay = [u0[0] - dp * ax[0], u0[1] - dp * ax[1], u0[2] - dp * ax[2]], la = Math.hypot(ay[0], ay[1], ay[2]);
  if (la < 1e-3) { ay = [1, 0, 0]; la = 1; } ay = ay.map(v => v / la);
  const az = [ax[1] * ay[2] - ax[2] * ay[1], ax[2] * ay[0] - ax[0] * ay[2], ax[0] * ay[1] - ax[1] * ay[0]];
  box(B, { o: a, ax, ay, az }, 0, l, -h / 2, h / 2, -w / 2, w / 2, col, col2 || col);
}
function gadoDraw(B, b, t, longe) {
  const D = BICHO_DEF[b.sp], C = b.cor, cav = b.sp === 'cavalo', Ts = b.Ts;
  const o = P(Ts, b.pu, 0, b.pv), y0 = floorAt(o[0], o[2]), ang = Math.atan2(Ts.ax[2], Ts.ax[0]) + b.h, A = frame(o[0], y0, o[2], ang);
  const W_ = (u, y, v) => P(A, u, y, v), walk = Math.min(1, b.spd / 0.3);
  const bob = Math.abs(Math.sin(b.ph * 2)) * 0.025 * walk, br = Math.sin(t * 1.7 + b.seed) * 0.006;   // balanço do passo e respiração
  const pat = (i, base) => C.m && b.patch[i % 40] < 0.45 ? C.m : base;
  // ---- tronco em fatias (garupa, barriga, peito), com manchas
  const N = 6;
  for (let i = 0; i < N; i++) { const f0 = i / N, f1 = (i + 1) / N, u0 = -D.L + f0 * 2 * D.L, u1 = -D.L + f1 * 2 * D.L, fm = (f0 + f1) / 2;
    const end = Math.min(fm, 1 - fm), rnd = end < 0.1 ? 0.82 : 1, bot = D.yB + (cav ? 0.05 : 0) * (1 - Math.sin(fm * Math.PI)) + (1 - rnd) * 0.12, top = D.yT - (1 - rnd) * 0.06 + (cav && fm > 0.75 ? 0.04 : 0);
    const hw = D.hw * rnd * (b.sp !== 'cavalo' ? 1 : 0.94 + 0.06 * Math.sin(fm * Math.PI)) + br;
    const cap = (top - bot) * 0.16;   // seção arredondada: lombo e barriga mais estreitos que os lados
    for (const sd of [-1, 1]) { const cc = pat(i * 2 + (sd > 0 ? 1 : 0), C.b); box(B, A, u0, u1, bot + cap + bob, top - cap + bob, sd > 0 ? 0 : -hw, sd > 0 ? hw : 0, cc, pat(i * 2 + (sd > 0 ? 1 : 0) + 20, C.b2));
      box(B, A, u0 + 0.02, u1 - 0.02, top - cap + bob, top + bob, sd > 0 ? 0 : -hw * 0.72, sd > 0 ? hw * 0.72 : 0, cc, shade(cc, 0.93)); box(B, A, u0 + 0.02, u1 - 0.02, bot + bob, bot + cap + bob, sd > 0 ? 0 : -hw * 0.7, sd > 0 ? hw * 0.7 : 0, shade(cc, 0.9), shade(cc, 0.85)); } }
  if (C.zebu) box(B, A, D.L * 0.5, D.L * 0.9, D.yT + bob - 0.02, D.yT + bob + 0.2, -D.hw * 0.4, D.hw * 0.4, C.d, shade(C.b, 0.8));   // cupim do nelore
  if (b.sp === 'vaca') { box(B, A, -D.L * 0.62, -D.L * 0.3, D.yB - 0.18 + bob, D.yB + bob, -0.18, 0.18, hex('#e9a7a3'), hex('#d68f8b')); for (const [du, dv] of [[-0.55, -0.09], [-0.55, 0.09], [-0.38, -0.09], [-0.38, 0.09]]) box(B, A, D.L * du - 0.03, D.L * du + 0.03, D.yB - 0.26 + bob, D.yB - 0.17 + bob, dv - 0.03, dv + 0.03, hex('#d68f8b'), hex('#d68f8b')); }   // úbere
  // ---- pernas: passo em 4 tempos (trás-esq, frente-esq, trás-dir, frente-dir); parada, a de trás descansa às vezes
  const tr = !!b.trote, S = D.stride * (tr ? 0.85 : 0.55) * walk, legs = [[D.ru, -1, 0, D.rh, D.L1r, D.L2r, -1], [D.fu, -1, tr ? 0.5 : 0.25, D.fh, D.L1f, D.L2f, 1], [D.ru, 1, 0.5, D.rh, D.L1r, D.L2r, -1], [D.fu, 1, tr ? 0 : 0.75, D.fh, D.L1f, D.L2f, 1]];   // trote: pares em diagonal
  for (const [hu, sd, off, hy, L1, L2, dobra] of legs) {
    const c = (((b.ph / (Math.PI * 2) + off) % 1) + 1) % 1; let fu = hu + (dobra > 0 ? 0.03 : -0.02), fy = 0.06;
    const ap = tr ? 0.5 : 0.72; if (c < ap) fu += S * (0.5 - c / ap); else { const q = (c - ap) / (1 - ap); fu += S * (-0.5 + q); fy += (tr ? 0.24 : 0.16) * Math.sin(Math.PI * q) * walk; }
    const desc = b.st === 'descansa' && walk < 0.1 && dobra < 0 && sd > 0; if (desc) { fu += 0.12; fy = 0.12; }   // pata de trás descansando na ponta
    const [K, F] = gadoIK(hu, hy + bob, fu, fy, L1, L2 - 0.08, dobra), v = sd * D.hw * 0.62, hip = W_(hu, hy + bob + 0.14, v), kn = W_(K[0], K[1], v), ft = W_(F[0], F[1], v), gnd = W_(F[0] + (dobra > 0 ? 0.03 : 0.02), Math.max(0, F[1] - 0.09), v);
    const wu = dobra > 0 ? D.hw * 0.5 : D.hw * 0.66, wl = D.hw * (cav ? 0.34 : 0.36), low = C.meia && sd > 0 ? hex('#f1ede6') : C.l;
    gadoSeg(B, hip, kn, wu, wu * 1.15, pat(30 + (sd > 0 ? 1 : 0) + (dobra > 0 ? 2 : 0), C.b), C.b2); gadoSeg(B, kn, ft, wl, wl * 1.1, low, shade(low, 0.88));
    gadoSeg(B, ft, gnd, wl * 1.2, wl * 1.3, cav ? hex('#2b2622') : hex('#3a332d'), hex('#221e1a')); }   // casco
  // ---- pescoço e cabeça (com olhar para o lado), orelhas, olhos, crina
  const yw = b.yaw, th = b.neck + (b.st === 'come' && b.neck < 0 ? Math.sin(t * 7 + b.seed) * 0.03 : 0), cw = Math.cos(yw), sw = Math.sin(yw);
  const dir = (a_) => [Math.cos(a_) * cw, Math.sin(a_), Math.cos(a_) * sw];
  const n0 = [D.nk[0], D.nk[1] + bob], dn = dir(th), n1 = [n0[0] + dn[0] * D.Ln, n0[1] + dn[1] * D.Ln, dn[2] * D.Ln];
  const thh = th - (cav ? 1.4 : 1.15) + (b.st === 'come' && b.neck < 0 ? Math.sin(t * 9 + b.seed) * 0.05 : 0), dh = dir(thh), h1 = [n1[0] + dh[0] * D.Lh, n1[1] + dh[1] * D.Lh, n1[2] + dh[2] * D.Lh];
  const N0 = W_(n0[0] - 0.15, n0[1] - 0.05, 0), N1 = W_(n1[0], n1[1], n1[2]), H1 = W_(h1[0], h1[1], h1[2]), upN = [-(N1[0] - N0[0]), 0, -(N1[2] - N0[2])];
  const up2 = (p, q) => { const d_ = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; return [-d_[0] * d_[1], d_[0] * d_[0] + d_[2] * d_[2], -d_[2] * d_[1]]; };   // "cima" perpendicular ao osso, no plano vertical
  gadoSeg(B, N0, N1, D.nw, D.nh, pat(36, C.b), C.b2, up2(N0, N1));
  if (cav) { const u2 = up2(N0, N1), l2 = Math.hypot(...u2) || 1, k = D.nh * 0.5 / l2; gadoSeg(B, [N0[0] + u2[0] * k, N0[1] + u2[1] * k, N0[2] + u2[2] * k], [N1[0] + u2[0] * k, N1[1] + u2[1] * k + 0.05, N1[2] + u2[2] * k], 0.07, 0.09, C.d, C.d, u2); }   // crina
  if (!cav && C.zebu) gadoSeg(B, W_(n0[0] + 0.05, n0[1] - 0.25, 0), W_(n1[0], n1[1] - 0.22, n1[2]), 0.07, 0.22, C.b2, C.b2);   // barbela
  const uh = up2(N1, H1), hm = [N1[0] + (H1[0] - N1[0]) * 0.72, N1[1] + (H1[1] - N1[1]) * 0.72, N1[2] + (H1[2] - N1[2]) * 0.72];
  gadoSeg(B, N1, hm, D.hw2, D.hh, pat(38, C.b), C.b2, uh); gadoSeg(B, hm, H1, D.hw2 * 0.86, D.hh * 0.82, cav ? shade(C.b, 0.75) : hex('#d9a09a'), shade(C.b, 0.7), uh);   // focinho
  if (cav && b.patch[5] < 0.4) { const lu = Math.hypot(...uh) || 1, k = D.hh * 0.51 / lu; gadoSeg(B, [N1[0] + uh[0] * k, N1[1] + uh[1] * k, N1[2] + uh[2] * k], [hm[0] + uh[0] * k, hm[1] + uh[1] * k, hm[2] + uh[2] * k], 0.06, 0.02, hex('#f1ede6'), hex('#f1ede6'), uh); }   // estrela/listra branca
  if (longe) return;   // de longe: sem orelhas, olhos, chifres e rabo
  // orelhas (mexem de vez em quando) e olhos
  const side = [-Math.sin(ang + yw), 0, Math.cos(ang + yw)], ef = (b.earF || 0) > 0 ? Math.sin(b.earF * 20) * 0.15 : 0;
  for (const sd of [-1, 1]) { const e0 = [N1[0] + side[0] * sd * D.hw2 * 0.35, N1[1] + D.hh * 0.45, N1[2] + side[2] * sd * D.hw2 * 0.35];
    const e1 = cav ? [e0[0] + side[0] * sd * 0.04 + (H1[0] - N1[0]) * (0.05 + ef), e0[1] + 0.17, e0[2] + side[2] * sd * 0.04 + (H1[2] - N1[2]) * (0.05 + ef)] : [e0[0] + side[0] * sd * 0.2, e0[1] - 0.03 + ef, e0[2] + side[2] * sd * 0.2];
    gadoSeg(B, e0, e1, cav ? 0.06 : 0.09, cav ? 0.04 : 0.12, C.b, C.b2);
    if (!cav && b.chifre) { const c0 = [N1[0] + side[0] * sd * D.hw2 * 0.3, N1[1] + D.hh * 0.55, N1[2] + side[2] * sd * D.hw2 * 0.3], c1 = [c0[0] + side[0] * sd * 0.14, c0[1] + 0.1, c0[2] + side[2] * sd * 0.14]; gadoSeg(B, c0, c1, 0.05, 0.05, hex('#e8dcc0'), hex('#cbbd9e')); gadoSeg(B, c1, [c1[0], c1[1] + 0.09, c1[2]], 0.04, 0.04, hex('#3a3128'), hex('#3a3128')); }
    const ep = [N1[0] + (H1[0] - N1[0]) * 0.22 + side[0] * sd * D.hw2 * 0.52, N1[1] + (H1[1] - N1[1]) * 0.22 + D.hh * 0.12, N1[2] + (H1[2] - N1[2]) * 0.22 + side[2] * sd * D.hw2 * 0.52];
    gadoSeg(B, ep, [ep[0] + side[0] * sd * 0.012, ep[1], ep[2] + side[2] * sd * 0.012], 0.06, 0.06, hex('#15110e'), hex('#15110e')); }
  // ---- rabo: pendurado, abana de vez em quando (mais forte quando abana)
  const sws = (b.swish || 0) > 0 ? Math.sin(t * 9) * 0.6 * Math.min(1, b.swish) : Math.sin(t * 0.9 + b.seed) * 0.08;
  let p = W_(D.tail[0], D.tail[1] + bob, 0); const segs = cav ? 4 : 5;
  for (let k = 0; k < segs; k++) { const f = (k + 1) / segs, ld = D.tl / segs, a_ = -Math.PI / 2 - (cav ? 0.35 : 0.12) * (1 - f) + 0.08, yv = sws * f;
    const d_ = [Math.cos(a_) * Math.cos(yv + Math.PI), Math.sin(a_), Math.cos(a_) * Math.sin(yv + Math.PI)], q = [p[0] + (A.ax[0] * d_[0] + A.az[0] * d_[2]) * ld, p[1] + d_[1] * ld, p[2] + (A.ax[2] * d_[0] + A.az[2] * d_[2]) * ld];
    const w = cav ? 0.13 - k * 0.012 : (k === segs - 1 ? 0.1 : 0.04); gadoSeg(B, p, q, w, w * (cav ? 0.6 : 1), cav || k === segs - 1 ? C.d : C.b, C.d); p = q; }
}
// Bichos perto (até 45 m) mexem e são redesenhados a cada quadro no dynB. Os de longe (até 400 m, onde já são um pontinho na neblina) ficam "congelados" na última
// pose, numa malha própria que só é refeita quando alguém entra ou sai dessa faixa — assim nenhum bicho some ou brota de repente:
// ao chegar perto ele só volta a se mexer de onde parou, e de muito longe ele vai surgindo pequenininho no horizonte.
const GADO_LONGE = { B: null, vbo: null, n: 0, key: '' };
function expoBichosFrame(B, dt) {
  if (!EXPO_BICHOS.length) return;
  const t = performance.now() / 1000, px = player.x, pz = player.z, perto = Math.abs(px + 40) < 470 && pz < -100 && pz > -1300;
  let key = '';
  for (let i = 0; i < EXPO_BICHOS.length; i++) { const b = EXPO_BICHOS[i], d2 = (b.x - px) ** 2 + (b.z - pz) ** 2;
    if (!perto || d2 > 400 * 400) { b.modo = 0; continue; }
    if (!b.ok) { gadoInit(b); b.tF = t; }
    if (d2 > 45 * 45) { if (b.modo !== 2) b.tF = t; b.modo = 2; key += i + (d2 > 90 * 90 ? 'l' : 'p') + ','; continue; }   // longe: congelado
    b.modo = 1; gadoPasso(b, Math.min(dt, 0.1)); gadoDraw(B, b, t, d2 > 22 * 22); }
  if (key !== GADO_LONGE.key) { GADO_LONGE.key = key;   // refaz a malha dos congelados
    const L = GADO_LONGE.B || (GADO_LONGE.B = new Builder(1 << 15)); L.reset();
    for (const b of EXPO_BICHOS) if (b.modo === 2) { const d2 = (b.x - px) ** 2 + (b.z - pz) ** 2; gadoDraw(L, b, b.tF, d2 > 90 * 90); }
    if (!GADO_LONGE.vbo) GADO_LONGE.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, GADO_LONGE.vbo); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(L.buf, 0, L.n * 20), gl.STATIC_DRAW); GADO_LONGE.n = L.n; }
}
function expoBichosLonge() { return GADO_LONGE.n ? { vbo: GADO_LONGE.vbo, n: GADO_LONGE.n } : null; }
window.__bichosExpo = EXPO_BICHOS;
