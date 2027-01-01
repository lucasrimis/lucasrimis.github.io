// ---------------- carinho no cachorro: quem faz carinho chega perto, se agacha só o necessário e põe a mão na cabeça dele ----------------
// Nada novo vai pela internet: cada aparelho descobre quem está fazendo carinho pela direção para onde o cão está virado.
const CAB_CAO = { beagle: [0.08, 0.235], labrador: [0.09, 0.275], golden: [0.09, 0.275], pastor: [0.1, 0.25], pitbull: [0.13, 0.295], bull: [0.1, 0.265], yorkie: [0.08, 0.245], yorkieRoupa: [0.08, 0.245] };   // alto da cabeça (frente, altura), em metros
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function carinhoCao(p) {   // o cão que está ganhando carinho desta pessoa: { d, c: ponto onde a mão encosta, r: direção do cão para a pessoa }
  let best = null, bd = 2.3; const L = DOGS.filter(d => d.pet); if (BEAGLE.d && BEAGLE.d.thump) L.push(BEAGLE.d);
  for (const d of L) { if (!d.cab) continue; const D = Math.hypot(p.x - d.x, p.z - d.z); if (D > bd) continue;
    const ref = d.thump && !d.pet ? d.a + Math.PI : WORLD_PUPPET || d.petA === undefined ? d.a : d.petA, r = Math.atan2(p.z - d.z, p.x - d.x); if (D > 0.3 && Math.abs(angDif(r, ref)) > 0.7) continue;
    let livre = true; for (let i = 1; i < 8 && livre; i++) livre = !blocked(p.x + (d.cab[0] - p.x) * i / 8, p.z + (d.cab[2] - p.z) * i / 8);   // muro ou grade no meio: fica só nos coraçõezinhos
    if (livre) { bd = D; best = { d, c: d.cab, r: ref }; } }
  return best;
}
const carinhoDist = (p, d) => { const c = charOf(p) || ''; return (BASE_OF_3D[c] ? 0.55 : 0.5) + (c.startsWith('carlos') ? 0.07 : 0) - (d.kind.startsWith('yorkie') ? 0.08 : 0); };   // distância boa entre a pessoa e a cabeça do cão
function carinhoEstado(p, EM, FO) {   // chamado uma vez por quadro no desenho da pessoa; null = sem carinho
  const C = p.cr || (p.cr = { q: 0, n: 0, s: 0.4, c: null, e: null }), ag = performance.now() / 1000, dt = Math.min(0.1, ag - C.n); C.n = ag;
  const pode = !EM && !p.car && !p.sit && !(FO && FO.w > 0) && p.gun === undefined && !((p.jy || 0) > 0.02) && !((p.climbY || 0) < -0.05) && (p.speed || 0) < 1.3, A = pode ? carinhoCao(p) : null;
  if (A && Math.hypot(A.c[0] - p.x, A.c[2] - p.z) < 0.95) { C.q = Math.min(1, C.q + dt / 0.55); const k = C.c ? 1 - Math.exp(-dt * 12) : 1; C.c = A.c.map((v, i) => C.c ? C.c[i] + (v - C.c[i]) * k : v); }
  else C.q = Math.max(0, C.q - dt / 0.5);
  if (C.q <= 0) { C.c = null; C.f = 0; return C.e = null; }
  const dx = C.c[0] - p.x, dz = C.c[2] - p.z, c = Math.cos(p.a), s = Math.sin(p.a), m = sm01((C.q - 0.25) / 0.75), y0 = floorAt(p.x, p.z) + 0.02;
  return C.e = { w: sm01(C.q / 0.8), m, dt, C, al: [dx * s - dz * c, C.c[1] - y0 + 0.012 * Math.cos(ag * 5.2) - 0.012 + (1 - m) * 0.1, dx * c + dz * s + 0.045 * Math.sin(ag * 5.2) * m] };   // no frame da pessoa: esquerda, altura, frente; a mão vai e volta no pelo
}
// corpo: o menor agachamento que deixa a mão alcançar. d (metros): h = altura da base do tronco, sh = da base ao ombro, arm = ombro à palma, sx = meia largura dos ombros, max = quanto pode descer
function carinhoCorpo(E, d) {
  let s = 0.3; for (; s < 1; s += 0.05) { const l = d.cabecao ? 0.15 + 0.35 * s : 0.3 + 0.6 * s, y = d.h - s * d.max + d.sh * Math.cos(l), z = -0.13 * s + d.sh * Math.sin(l); if (Math.hypot(E.al[0] + d.sx, E.al[1] + 0.03 - y, E.al[2] - z) < d.arm * 0.94) break; }
  const C = E.C; s = Math.min(1.35, s + (C.f || 0)); C.s = E.w < 0.05 ? s : C.s + (s - C.s) * (1 - Math.exp(-E.dt * 8)); return { H: C.s * d.max * E.w, tras: 0.13 * C.s * E.w, incl: (d.cabecao ? 0.15 + 0.35 * C.s : 0.3 + 0.6 * C.s) * E.w };
}
function bracoAte(S, W, L1, L2, polo, R0) {   // dois ossos que em repouso apontam para baixo: giros para a ponta chegar em W (polo: para onde o cotovelo aponta)
  const M_ = { aa: rotAA }, w = [W[0] - S[0], W[1] - S[1], W[2] - S[2]], l = Math.hypot(...w) || 1, dd = Math.min(l, (L1 + L2) * 0.995), e = w.map(x => x / l), a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const k = polo[0] * e[0] + polo[1] * e[1] + polo[2] * e[2], q = polo.map((x, i) => x - e[i] * k), ql = Math.hypot(...q) || 1, E = e.map((x, i) => x * a + q[i] / ql * h), f = e.map((x, i) => x * dd - E[i]), n = v => { const t = Math.hypot(...v) || 1; return v.map(x => x / t); };
  const Ra = vMM(l3dVira(M_, n(vMV(R0, [0, -1, 0])), n(E)), R0); return [Ra, vMM(l3dVira(M_, n(vMV(Ra, [0, -1, 0])), n(f)), Ra)];
}
function carinhoDims(M) {   // medidas do modelo 3D (ou do boneco de cubinhos), em metros
  if (!M) { const v = VX * PSC; return { h: 15 * v, sh: 6 * v, arm: 9.1 * v, sx: 4.5 * v, max: 4.6 * v, cabecao: false }; }
  if (M.crD) return M.crD; const k = M.k, b = n => M.bp[M.id(n)], d3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) * k;
  return M.crD = { cabecao: M.key === 'carlos3d', h: b('Hips')[1] * k, sh: (b('RightArm')[1] - b('Hips')[1]) * k, arm: d3(b('RightArm'), b('RightForeArm')) + d3(b('RightForeArm'), b('RightHand')) + 0.07, sx: Math.abs(b('RightArm')[0]) * k, max: (b('RightUpLeg')[1] - b('RightFoot')[1]) * k * 0.42 };
}
function carinhoPernas(K, sd) { const v = VX * PSC, [th, al, kb] = ik2(6, 3, sd * 1.1 * Math.min(1, K.H / v / 2) + K.tras / v, -(9 - K.H / v)), hip = th + al; return [hip, kb, kb - hip]; }   // cubinhos: pés plantados (o esquerdo um pouco à frente)
function carinhoPernas3d(M, hip, H) {   // 3D: idem, com as pernas do próprio modelo
  const R = {}, k = M.k, b = n => M.bp[M.id(n)], d3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) * k;
  for (const [S, sd] of [['Right', -1], ['Left', 1]]) { const U = b(S + 'UpLeg'), F = b(S + 'Foot'), P0 = b('Hips'), [th, al, kb] = ik2(d3(U, b(S + 'Leg')), d3(b(S + 'Leg'), F), (F[2] - hip[2] - (U[2] - P0[2])) * k + sd * 0.07 * Math.min(1, H / 0.12), (F[1] - hip[1] - (U[1] - P0[1])) * k);
    R[S + 'UpLeg'] = vRx(th + al); R[S + 'Leg'] = vRx(th + al - kb); R[S + 'Foot'] = R[S + 'ToeBase'] = vRx(0); }
  return R;
}
function carinhoPasso(dt) {   // meu personagem: vira para o cão e dá o passo que falta (ou que sobra)
  const p = player; if (p.car || p.sit || p.onBus || (p.speed || 0) >= 1.3) return; const A = carinhoCao(p); if (!A) return;
  const g = carinhoDist(p, A.d) + Math.hypot(A.c[0] - A.d.x, A.c[2] - A.d.z), tx = A.d.x + Math.cos(A.r) * g, tz = A.d.z + Math.sin(A.r) * g, dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
  p.a += angDif(Math.atan2(A.c[2] - p.z, A.c[0] - p.x), p.a) * Math.min(1, dt * 8);
  if (l > 0.04) { const v = Math.min(1.1, l * 4), st = Math.min(l, v * dt), nx = p.x + dx / l * st, nz = p.z + dz / l * st; if (freeAt(nx, nz, 0.3) && Math.abs(floorAt(nx, nz) - floorAt(p.x, p.z)) < 0.3) { p.x = nx; p.z = nz; if (l > 0.12) { p.speed = Math.max(p.speed || 0, Math.min(1, v)); p.walk += dt * 2.6; } } }
}
