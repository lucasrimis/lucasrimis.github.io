// ================= festas do ano: Ano-Novo, Carnaval e Páscoa (a mesma ideia do Natal, cada uma na sua data, todo ano) =================
// Tudo sai do relógio do servidor, no horário de Brasília: Ano-Novo = 31/12 e 1º/1; Carnaval = do sábado à terça-feira (47 dias antes da Páscoa);
// Páscoa = da Sexta-feira Santa ao domingo. Carnaval e Páscoa mudam de dia: a conta é a do calendário gregoriano (festaPascoaDia).
// Para ver fora da data: ?festa=anonovo | virada | carnaval | desfile | pascoa | coelho | mascara (e ?festa=0 desliga). Testes: window.__festa = 'carnaval'.
const FESTA_URL = (/[?&]festa=(0|anonovo|virada|carnaval|desfile|pascoa|coelho|mascara)\b/.exec(location.search) || [])[1];
const FESTA_DE = { anonovo: 'anonovo', virada: 'anonovo', carnaval: 'carnaval', desfile: 'carnaval', pascoa: 'pascoa', coelho: 'pascoa', mascara: 'pascoa' };
const DIA_MS = 864e5;
function festaPascoaDia(y) {   // domingo de Páscoa do ano y, em dias desde 1970 (algoritmo de Meeus)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433), n = h + l - 7 * m;
  const mes = Math.floor((n + 90) / 25), dia = (n + 33 * mes + 19) % 32; return Date.UTC(y, mes - 1, dia) / DIA_MS;
}
const festaHoje = () => Math.floor((nowMs() - 3 * 3600e3) / DIA_MS), festaAno = () => new Date(nowMs() - 3 * 3600e3).getUTCFullYear();   // dia e ano em Brasília
function festaDoDia() {
  const D = festaHoje(), y = festaAno(), P_ = festaPascoaDia(y), q = new Date(D * DIA_MS), m = q.getUTCMonth(), d = q.getUTCDate();
  if (m === 11 && d === 31 || m === 0 && d === 1) return 'anonovo'; if (D >= P_ - 50 && D <= P_ - 47) return 'carnaval'; if (D >= P_ - 2 && D <= P_) return 'pascoa'; return '';
}
function festaQual() {
  if (window.__festa !== undefined) return window.__festa || ''; if (FESTA_URL) return FESTA_DE[FESTA_URL] || '';
  if (NATAL_URL || window.__natal !== undefined || window.__natalPart !== undefined || window.__natalCheg !== undefined) return ''; return festaDoDia();
}
function festaDemoT(qual) {   // segundos desde o começo da demonstração (8 s depois de entrar no jogo)
  if (FESTA_URL !== qual) return null; if (!FESTA.t0) { if (document.getElementById('lobby').style.display !== 'none') return -1e6; FESTA.t0 = nowMs() + 8000; } return (nowMs() - FESTA.t0) / 1000;
}
const festaMeiaNoite = dia => dia * DIA_MS + 3 * 3600e3;   // instante da 0h de Brasília daquele dia
// céu e relógio da tela: na virada de verdade já é meia-noite; só as demonstrações (?festa=virada, desfile, coelho) forçam a hora do céu
function festaCeuH(h) {
  if (FESTA.id === 'pascoa' && FESTA_URL === 'coelho') return 10; if (FESTA.id === 'carnaval' && FESTA_URL === 'desfile') return 21;
  if (FESTA.id !== 'anonovo') return h; const T = viradaT(), k = Math.min(sm01((T + 75) / 50), 1 - sm01((T - VIRADA_FIM) / 30)); if (k <= 0 || h >= 19.6 || h < 4.5) return h;
  const d = (21 - h + 24) % 24; return (h + d * k + 24) % 24;
}
for (const [k, g] of Object.entries({ 0: ['111', '101', '101', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], B: ['110', '101', '110', '101', '110'], C: ['111', '100', '100', '100', '111'], F: ['111', '100', '110', '100', '100'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], V: ['101', '101', '101', '101', '010'], 'Á': ['010', '101', '111', '101', '101'], ':': ['000', '010', '000', '010', '000'] })) if (!GLYPH[k]) GLYPH[k] = g;
const FT_CORES = { anonovo: [hex('#ffd45a'), hex('#fff6dc'), hex('#ffe9a8'), hex('#e8f1ff'), hex('#ffc02e')], carnaval: ['#ff3f8e', '#ffd23f', '#2fd06a', '#2f9bff', '#a45bff'].map(hex), pascoa: ['#ff9ec4', '#8fd6ff', '#ffe27a', '#a9e88f', '#c9a5ff'].map(hex) };
const FT_PRATA = hex('#dfe4ea'), FT_CHOC = hex('#5b3219'), FT_CHOC2 = hex('#754424'), FT_PALHA = hex('#efe3bf'), FT_PRETO = hex('#1c1410'), FT_ROSA = hex('#f3a6b8');

// ---------------- chapéus: tiara com o ano que está chegando (Ano-Novo), bobo da corte (Carnaval), orelhas de coelho (Páscoa) ----------------
// As peças são em meios-cubinhos. y = 0 é o alto da cabeça (tiaras e orelhas) ou a linha da testa (bobo da corte).
const FT_NUM = ['0110100110011001100110010110', '0010011000100010001000100111', '0110100100010010010010001111', '1110000100010110000100011110', '1001100110011111000100010001', '1111100010001110000100011110', '0110100010001110100110010110', '1111000100010010010001000100', '0110100110010110100110010110', '0110100110010111000100010110'];   // algarismos de 4 x 7
function festaPecaAno(w) {   // arco dourado e o ano em algarismos, lido de frente e de costas
  const ano = String(viradaAno()); return vxPart('ftAno' + ano + '_' + w, b => { const AZ = hex('#1c2550'), L = []; [...ano].forEach((d, k) => [...FT_NUM[+d]].forEach((c, i) => { if (c === '1') L.push([k * 5 + i % 4 - 9, 9 - (i >> 2)]); }));
    b(-w, w, 0, 1, -1, 1, NT_OURO); for (const s of [-w - 1, w + 1]) b(s, s, -7, 0, -1, 1, NT_OURO); for (const s of [-5, 5]) b(s, s, 1, 3, -1, 0, FT_PRATA);
    for (const [x, y] of L) { b(x - 1, x + 1, y - 1, y + 1, 0, 0, AZ); b(-x - 1, -x + 1, y - 1, y + 1, -1, -1, AZ); } for (const [x, y] of L) { b(x, x, y, y, 1, 1, hex('#ffd23f')); b(-x, -x, y, y, -2, -2, hex('#ffd23f')); }
    for (const [x, y] of [[-10, 10], [10, 10]]) for (const z of [0, -1]) { b(x - 1, x + 1, y, y, z, z, FT_PRATA); b(x, x, y - 1, y + 1, z, z, FT_PRATA); } });   // estrelinhas nas pontas
}
// chapéu de bobo da corte (modelo da foto do Lucas): faixa amarela com estrela e hexágono roxos, seis pontas verdes e roxas que caem para fora, com bolinha amarela
const FT_BOBO = { am: hex('#ffbe2e'), vd: hex('#2fa552'), rx: hex('#8a56c8') }, FT_ESTRELA = ['..X..', 'XXXXX', '.XXX.', '.XXX.', 'X...X'], FT_HEXA = ['.XXX.', 'XXXXX', 'XXXXX', 'XXXXX', '.XXX.'];
function festaPecaBoboFaixa(X0, X1, Z0, Z1) {
  return vxPart('ftBoF' + [X0, X1, Z0, Z1].join('_'), b => { const A = FT_BOBO.am, A2 = shade(A, 0.92), c = (x, y, z) => (x * 3 + y * 5 + z * 7 + 90) % 6 ? A : A2, mx = Math.round((X0 + X1) / 2), mz = Math.round((Z0 + Z1) / 2), larga = X1 - X0 > 13;
    b(X0, X1, -1, 5, Z0 - 1, Z0, c); b(X0, X1, -1, 5, Z1, Z1 + 1, c); b(X0 - 1, X0, -1, 5, Z0, Z1, c); b(X1, X1 + 1, -1, 5, Z0, Z1, c); b(X0 + 1, X1 - 1, 4, 5, Z0 + 1, Z1 - 1, (x, y, z) => (x - mx) * (z - mz) > 0 ? FT_BOBO.vd : FT_BOBO.rx);
    const des = (D, f) => D.forEach((l, i) => [...l].forEach((ch, j) => { if (ch === 'X') f(j - 2, 4 - i); })), frente = (D, x0) => { des(D, (u, y) => b(x0 + u, x0 + u, y, y, Z1 + 2, Z1 + 2, FT_BOBO.rx)); des(D, (u, y) => b(x0 + u, x0 + u, y, y, Z0 - 2, Z0 - 2, FT_BOBO.rx)); };
    if (larga) { frente(FT_ESTRELA, mx - 4); frente(FT_HEXA, mx + 4); } else frente(FT_ESTRELA, mx); des(FT_HEXA, (u, y) => { b(X0 - 2, X0 - 2, y, y, mz + u, mz + u, FT_BOBO.rx); b(X1 + 2, X1 + 2, y, y, mz + u, mz + u, FT_BOBO.rx); }); });
}
function festaPecaBoboPontas(X0, X1, Z0, Z1) {
  return vxPart('ftBoP' + [X0, X1, Z0, Z1].join('_'), (b, put) => { const mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2, rx = (X1 - X0) / 2, rz = (Z1 - Z0) / 2, k = Math.min(1.15, rx / 8), bolas = [];
    [30, 90, 150, 210, 270, 330].forEach((g, i) => { const a = g * Math.PI / 180, sx = Math.sin(a), cz = Math.cos(a), c1 = i % 2 ? FT_BOBO.rx : FT_BOBO.vd, c2 = shade(c1, 0.86), e = 1 / Math.max(Math.abs(sx) / rx, Math.abs(cz) / rz);
      for (let n = 0; n <= 60; n++) { const t = n / 60, r = e + k * 9.5 * t ** 2.1, y = 5 + k * 14.5 * Math.sin(t * 2.05), w = k * 3.6 * (1 - t) ** 0.8 + 0.35; for (let s = -w; s <= w; s += 0.5) { const x = Math.round(mx + sx * r + cz * s), z = Math.round(mz + cz * r - sx * s), yy = Math.round(y); put(x, yy, z, Math.abs(s) > w - 0.6 && w > 1.5 ? c2 : c1); if (t > 0.45) put(x, yy - 1, z, c2); } }
      bolas.push([Math.round(mx + sx * (e + k * 10)), Math.round(5 + k * 14.5 * Math.sin(2.05)) - 1, Math.round(mz + cz * (e + k * 10))]); });
    for (const [x, y, z] of bolas) { b(x - 1, x + 1, y - 1, y + 1, z - 1, z + 1, FT_BOBO.am); put(x, y + 1, z, hex('#ffe08a')); } });
}
function festaBobo(X0, X1, Z0, Z1, M, bal) { const Q = vX(M, [0, 0, 0], vMM(vRz(bal * 0.25), vRx(bal * 0.2))); Q.fundo = true; return [[festaPecaBoboFaixa(X0, X1, Z0, Z1), M], [festaPecaBoboPontas(X0, X1, Z0, Z1), Q]]; }
function festaPecaTiara(w) { return vxPart('ftTiara' + w, b => { b(-w, w, 0, 1, -1, 1, hex('#ff8fb4')); for (const s of [-w - 1, w + 1]) b(s, s, -7, 0, -1, 1, hex('#ff8fb4')); b(-1, 1, 2, 3, 0, 1, hex('#fff0f5')); b(-3, -2, 1, 4, 0, 1, hex('#ffc1d8')); b(2, 3, 1, 4, 0, 1, hex('#ffc1d8')); }); }
const festaPecaOrelha = alt => vxPart('ftOrelha' + alt, b => { const F_ = (x, y, z) => (x * 5 + y * 3 + z * 7 + 90) % 6 ? NT_BRANCO : hex('#e6e0d6'); b(-1, 1, 0, 1, -1, 1, F_); b(-2, 2, 2, alt - 3, -1, 1, F_); b(-1, 1, alt - 2, alt, -1, 1, F_); b(-1, 1, 3, alt - 3, 2, 2, FT_ROSA); });
const FT_ALTO = new Map();
function festaAlto(head) {   // y: alto de verdade da cabeça (topete e botão do boné ficam dentro do enfeite); w: meia largura da tiara
  let A = FT_ALTO.get(head); if (A) return A; let y = 14, w_ = 3; const cheio = h => { let n = 0; for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (head.some(q => q.y0 <= h && q.y1 >= h && q.x0 <= x && q.x1 >= x && q.z0 <= z && q.z1 >= z)) n++; return n >= 15; }; while (y > 5 && !cheio(y)) y--;
  for (const q of head) if (q.y1 >= y - 3 && q.y0 <= y - 1 && q.z0 <= 0 && q.z1 >= 0) w_ = Math.max(w_, q.x1, -q.x0); FT_ALTO.set(head, A = { y: y + 1, w: w_ * 2 + 1 }); return A;
}
function festaChapeuVox(out, head, hd, sk, p) {   // personagens cúbicos; devolve a cabeça desenhada (cortada, no Carnaval)
  const t = performance.now() / 1000, w = Math.min(1, (p.speed || 0) / 4), bal = Math.sin((p.walk || 0) * 2 + 0.6) * 0.12 * w + Math.sin(t * 1.9 + (p.x || 0)) * 0.025, S = [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5];
  if (FESTA.id === 'carnaval') { const yb = NT_GORRO_Y[sk] || 6, G = natalCorteCabeca(head, yb), [x0, x1, z0, z1] = G.e, i = out.findIndex(q => q[0] === head); if (i >= 0) out[i] = [G.corte, hd];
    const M = vX(hd, [0, yb, 0], S); M.fundo = true; out.push(...festaBobo(x0 * 2 - 1, x1 * 2 + 1, z0 * 2 - 1, z1 * 2 + 1, M, bal)); return G.corte; }
  const A = festaAlto(head);
  const M = vX(hd, [0, A.y, 0], S); M.fundo = true;
  if (FESTA.id === 'anonovo') { out.push([festaPecaAno(A.w), M]); return head; }
  out.push([festaPecaTiara(A.w), M]); for (const s of [-1, 1]) { const O = vX(M, [s * 4, 1, 0], vMM(vRz(-s * 0.14 + bal * 0.6), vRx(bal * 1.3 - 0.1 * w))); O.fundo = true; out.push([festaPecaOrelha(17), O]); } return mascaraDe(p) ? mascaraVox(out, head, hd, sk) : head;
}
function festaChapeuLonge(B, Th, fh, p) {   // boneco simples de quem está longe
  const b = (a, c, d, e, f, g, k) => box(B, Th, a, c, d + fh, e + fh, f, g, k, k);
  if (FESTA.id === 'anonovo') { b(-0.04, 0.04, 0.48, 0.52, -0.22, 0.22, NT_OURO); b(-0.025, 0.025, 0.52, 0.76, -0.27, 0.27, hex('#1c2550')); for (let k = 0; k < 4; k++) b(-0.035, 0.035, 0.56, 0.72, -0.235 + k * 0.125, -0.14 + k * 0.125, NT_OURO); }
  else if (FESTA.id === 'carnaval') { b(-0.24, 0.24, 0.33, 0.46, -0.24, 0.24, FT_BOBO.am); [[1, 0.6], [1, -0.6], [-1, 0.6], [-1, -0.6], [0, 1.1], [0, -1.1]].forEach(([u, v], i) => { const c = i % 2 ? FT_BOBO.rx : FT_BOBO.vd, q = (r, y0, y1, l, k) => b(u * r - l, u * r + l, y0, y1, v * r - l, v * r + l, k); q(0.18, 0.46, 0.6, 0.07, c); q(0.25, 0.6, 0.74, 0.05, c); q(0.33, 0.68, 0.78, 0.04, c); q(0.39, 0.66, 0.75, 0.05, FT_BOBO.am); }); }
  else { for (const s of [-0.12, 0.12]) b(-0.04, 0.04, 0.5, 0.92, s - 0.055, s + 0.055, NT_BRANCO); if (p && mascaraDe(p)) mascaraLonge(B, Th, fh); }
}
function festaChapeuNpc(head, hd) {   // devolve [[peça, posição], ...]
  if (FESTA.id === 'anonovo') { const A = festaAlto(head), M = vX(hd, [0, A.y, 0], [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5]); M.fundo = true; return [[festaPecaAno(A.w), M]]; } if (FESTA.id === 'carnaval') { const A = festaAlto(head), M = vX(hd, [0, A.y - 2, 0], [0.5, 0, 0, 0, 0.5, 0, 0, 0, 0.5]), w = Math.max(9, A.w + 1); M.fundo = true; return festaBobo(-w, w, -w, w, M, 0); } return [[festaChapeuNpcPeca(), hd]];
}
function festaChapeuNpcPeca() {   // Portela, Caudinho e companhia: por cima do boné, em cubinhos inteiros
  return vxPart('ftNpcOre', b => { b(-4, 4, 10, 10, 0, 0, hex('#ff8fb4')); for (const s of [-2, 2]) { b(s - 1, s + 1, 10, 16, 0, 0, NT_BRANCO); b(s, s, 17, 17, 0, 0, NT_BRANCO); b(s, s, 11, 15, 1, 1, FT_ROSA); } });
}
const gorroAlto = small => FESTA.id === 'anonovo' ? small ? 0.13 : 0.19 : FESTA.id ? small ? 0.18 : 0.26 : NATAL.on ? small ? 0.05 : 0.07 : 0;   // quanto a auréola do cão sobe por causa do chapéu
function festaChapeuCao(B, T, base, bal) {   // T: frame do cão já na escala do chapéu; base: alto da cabeça
  const L = []; if (FESTA.id === 'anonovo') L.push([festaPecaAno(4), vX(base, [0, 0, 4], [0.85, 0, 0, 0, 0.85, 0, 0, 0, 0.85])]); else if (FESTA.id === 'carnaval') L.push(...festaBobo(-5, 5, -4, 4, base, bal));
  else { L.push([festaPecaTiara(4), base]); for (const s of [-1, 1]) L.push([festaPecaOrelha(13), vX(base, [s * 3, 1, 0], vMM(vRz(-s * 0.16 + bal), vRx(bal)))]); }
  vxDraw(B, T, L);
}
// ---- 3D: mesma ideia, com acabamento realista; a forma sai das medidas da cabeça de cada modelo (chamado no natalGorro3dMalha) ----
function festaMolde(o) {
  const { grade, tufo, rd, plano, cx, cz, R, m, alto, NL, nv, sm } = o, f = nv > 1, NU = f ? 48 : nv ? 28 : 14, dir = a => [Math.sin(a), Math.cos(a)], TAU = Math.PI * 2;
  if (FESTA.id === 'carnaval') { festaMoldeBobo(o); return; }
  if (o.masc) mascaraMolde(o);   // prêmio da caça aos ovos (24j)
  const A = (rd(0, Math.PI / 2) + rd(0, -Math.PI / 2)) / 2 + m, Bh = alto + m, arco = q => [cx + A * Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.8, plano(cz) + Bh * Math.max(0, Math.cos(q)) ** 0.8, cz], nr = f ? 28 : nv ? 16 : 8; if (FESTA.id === 'anonovo') { festaMoldeAno(o, nr); return; }   // tiara de pelúcia rosa e orelhas de coelho
  grade(f ? 10 : 6, nr, (i, j) => { const q = (j / nr - 0.5) * 3.05, c = arco(q), a = i / (f ? 10 : 6) * TAU, r = R * 0.07; return { p: [c[0] + Math.sin(q) * Math.cos(a) * r, c[1] + Math.cos(q) * Math.cos(a) * r, c[2] + Math.sin(a) * r * 1.5], c, g: 0 }; }, (q, i, j) => [240, 140, 176].map(c => c * (0.95 + (ntR(i * 7 + j * 31) - 0.5) * 0.1)));
  const no = f ? 24 : nv ? 16 : 8, na = f ? 18 : nv ? 12 : 6; for (const s of [-1, 1]) { const b = arco(s * 0.42), L = R * 1.75, dobra = s > 0 ? 0.75 : 0, eixo = t => { const e = Math.max(0, t - 0.55); return [b[0] + L * (0.2 * s * t + 0.05 * s * t * t), b[1] - R * 0.04 + L * (t - dobra * e * e * 1.5), b[2] + L * dobra * e * 1.0 - L * 0.06 * t]; }, W_ = t => R * 0.3 * Math.max(0.05, Math.sin(Math.PI * (0.14 + 0.86 * t))) ** 0.65;
    const ponto = (a, t) => { const c = eixo(t); return [c[0] + Math.sin(a) * W_(t), c[1], c[2] + (Math.cos(a) > 0 ? 0.35 : 1) * Math.cos(a) * R * 0.1 * Math.min(1, W_(t) / (R * 0.18))]; };
    grade(no, na, (i, j) => { const a = i / no * TAU, t = j / na; return { p: ponto(a, t), c: eixo(t), g: t * t, d: Math.cos(a) > 0.2 && Math.abs(Math.sin(a)) < 0.8 && t > 0.08 && t < 0.92 ? 1 : 0 }; }, (q, i, j) => (q.d ? [240, 168, 186] : [244, 240, 232]).map(c => c * (0.95 + (ntR(i * 13 + j * 7) - 0.5) * 0.08)));
    if (f) for (let k = 0; k < 260; k++) { const t = 0.04 + ntR(k + 40) * 0.94, a = Math.PI * (0.45 + 1.1 * ntR(k + 900)), p = ponto(a, t), c = eixo(t), n = [p[0] - c[0], 0.1 * R, p[2] - c[2]], l = Math.hypot(...n) || 1; tufo(p, n.map(x => x / l), R * 0.055, t * t, k); } }
}

// chapéu de bobo da corte dos 3D: faixa e pontas de feltro, estrela e hexágono aplicados, bolinhas acolchoadas; as pontas balançam
function festaMoldeBobo(o) {
  const { grade, rd, plano, cx, cz, R, m, alto, NL, nv, dir } = Object.assign({ dir: a => [Math.sin(a), Math.cos(a)] }, o), f = nv > 1, TAU = Math.PI * 2, H = R * 0.46, NU = f ? 64 : nv ? 32 : 16;
  const feltro = c => (q, i, j) => { const k = 0.93 + ntR(i * 23 + j * 61 + 40) * 0.1 - (q.d || 0) * 0.16; return c.map(v => v * k); }, AM = [250, 186, 44], VD = [44, 158, 80], RX = [134, 84, 196], r0 = a => rd(0, a) + m, na = (a, h, d) => { const [x, z] = dir(a), r = r0(a) + d; return [cx + x * r, plano(cz + z * r) + h, cz + z * r]; };
  grade(NU, 7, (i, j) => { const a = i / NU * TAU, h = [0, 0.33, 0.67, 1, 1, 0.67, 0.33, 0][j] * H, d = j < 4 ? R * 0.035 : -R * 0.005; return { p: na(a, h, d), c: na(a, h, d - (j < 4 ? 1 : -1) * R * 0.3), g: 0 }; }, feltro(AM));
  if (nv) for (let k = 0; k < 6; k++) { const a0 = (k + 0.5) * TAU / 6 - TAU / 6, est = k % 2, n = f ? 40 : 20, raio = t => { if (est) { const u = ((t * 5) % 1 + 1) % 1, w = Math.abs(u - 0.5) * 2; return R * (0.085 + 0.095 * w); } const u = ((t * 6) % 1 + 1) % 1 - 0.5; return R * 0.165 * Math.cos(Math.PI / 6) / Math.cos(u * Math.PI / 3); };
    grade(n, 4, (i, j) => { const t = i / n, s = j < 3 ? Math.max(0.01, j / 2 * (j === 1 ? 1.3 : 1)) : 1.02, r = raio(t) * Math.min(1.02, s), x = Math.sin(t * TAU) * r, y = Math.cos(t * TAU) * r, d = R * (j < 3 ? 0.06 : 0.03); return { p: na(a0 + x / (r0(a0) + R * 0.04), H * 0.5 + y, d), c: na(a0, H * 0.5, -R * 0.5), g: 0 }; }, feltro(RX)); }
  const nj = f ? 26 : nv ? 14 : 7, ns = f ? 14 : nv ? 10 : 6; for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + TAU / 12 * 0 + 0.52, [sx, sz] = dir(a), cor = k % 2 ? RX : VD, b = na(a, 0, 0), topo = h => { const q = Math.max(0, Math.min(NL, Math.floor(h / alto * NL))); return h > alto + R * 0.1 ? 0 : rd(q, a) + m; }, y0 = b[1] + H * 0.75, tam = 0.94 + 0.12 * ntR(k + 77);
    const eixo = t => { const h = R * 1.5 * tam * Math.sin(t * 2.1), r = Math.max(r0(a) + R * 0.01 + R * 1.05 * tam * t ** 2.2, topo(h + H * 0.75) + R * 0.02); return [cx + sx * r, y0 + h, cz + sz * r]; };
    grade(ns, nj, (i, j) => { const t = j / nj, c = eixo(t), p0 = eixo(Math.max(0, t - 0.02)), p1 = eixo(Math.min(1, t + 0.02)), dr = (p1[0] - p0[0]) * sx + (p1[2] - p0[2]) * sz, dy = p1[1] - p0[1], l = Math.hypot(dr, dy) || 1, q = i / ns * TAU, w = R * (0.5 * (1 - t) ** 0.85 + 0.035) * Math.cos(q), e = R * 0.035 * Math.sin(q), curva = -R * 0.16 * (w / (R * 0.5)) ** 2 * (1 - t), nr = dy / l * e + curva, ny = -dr / l * e; return { p: [c[0] + sz * w + sx * nr, c[1] + ny, c[2] - sx * w + sz * nr], c: [c[0] + sx * curva, c[1], c[2] + sz * curva], g: t * t, d: Math.abs(Math.cos(q)) ** 6 }; }, feltro(cor));
    const T = eixo(1), rb = R * 0.17, n1 = f ? 18 : nv ? 10 : 6, n2 = f ? 10 : nv ? 6 : 4; grade(n1, n2, (i, j) => { const u = i / n1 * TAU, v = Math.max(0.03, Math.min(Math.PI - 0.03, j / n2 * Math.PI)), x = Math.sin(u) * Math.sin(v) * rb, z = Math.cos(u) * Math.sin(v) * rb; return { p: [T[0] + sx * rb * 0.6 + x, T[1] - rb * 0.35 + Math.cos(v) * rb * 0.72, T[2] + sz * rb * 0.6 + z], c: [T[0] + sx * rb * 0.6, T[1] - rb * 0.35, T[2] + sz * rb * 0.6], g: 1 }; }, feltro(AM)); }
}
// tiara de Ano-Novo dos 3D: arco dourado rente ao cabelo, leque de plumas brancas com estrelinhas e o ano em algarismos gordinhos, na frente e atrás (o Lucas não gostou da plaquinha azul: parecia placa de carro)
const FT_TRACO = [null, [[0.2, 1.3], [0.55, 1.7], [0.55, 0]], [[0.06, 1.25], [0.15, 1.55], [0.5, 1.7], [0.85, 1.55], [0.92, 1.2], [0.7, 0.8], [0.05, 0.03], [0.97, 0.03]], [[0.08, 1.5], [0.4, 1.7], [0.8, 1.58], [0.88, 1.25], [0.7, 0.98], [0.4, 0.9], [0.76, 0.8], [0.95, 0.5], [0.8, 0.12], [0.4, 0], [0.05, 0.2]], [[0.72, 0], [0.72, 1.7], [0.05, 0.55], [1, 0.55]], [[0.9, 1.7], [0.2, 1.7], [0.12, 0.95], [0.5, 1.08], [0.88, 0.85], [0.92, 0.45], [0.7, 0.08], [0.35, 0], [0.05, 0.2]], [[0.82, 1.62], [0.45, 1.5], [0.15, 1], [0.05, 0.5], [0.25, 0.08], [0.6, 0], [0.92, 0.3], [0.88, 0.7], [0.55, 0.92], [0.12, 0.65]], [[0.05, 1.7], [0.95, 1.7], [0.4, 0]], [[0.5, 0.9], [0.12, 1.25], [0.3, 1.65], [0.7, 1.65], [0.88, 1.25], [0.5, 0.9], [0.08, 0.5], [0.25, 0.05], [0.75, 0.05], [0.92, 0.5], [0.5, 0.9]]];
FT_TRACO[0] = [...Array(17)].map((_, k) => [0.5 + 0.45 * Math.sin(k / 16 * 6.2832), 0.85 + 0.85 * Math.cos(k / 16 * 6.2832)]); FT_TRACO[9] = FT_TRACO[6].map(([x, y]) => [1 - x, 1.7 - y]);
function festaMoldeAno(o, nr) {
  const { grade, nv, R, cx, cz, plano, alto, V } = o, f = nv > 1, TAU = Math.PI * 2, gl_ = (i, j, k) => ntR(i * 17 + j * 53 + k), y0 = plano(cz), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const brilho = (c, e) => (q, i, j) => { const k = gl_(i, j, 300); return c.map(v => (v + (k > 0.82 ? e : 0)) * (0.9 + 0.14 * k)); }, ouro = brilho([238, 178, 44], 40), bronze = brilho([150, 92, 22], 10);
  // contorno do cabelo na fatia do meio da cabeça: o arco encosta nele em vez de ficar solto no ar
  const NB = 32, QM = 1.5, B0 = new Float32Array(NB + 1); for (const q of V) { if (Math.abs(q[2] - cz) > R * 0.2) continue; const x = q[0] - cx, y = q[1] - y0, k = Math.round((Math.atan2(x, y) / QM + 1) / 2 * NB); if (k >= 0 && k <= NB) B0[k] = Math.max(B0[k], Math.hypot(x, y)); }
  for (let k = 0; k <= NB; k++) if (!B0[k]) { let a = k, b = k; while (a > 0 && !B0[a]) a--; while (b < NB && !B0[b]) b++; B0[k] = Math.max(B0[a], B0[b]) || Math.max(R, alto); }
  for (let it = 0; it < 6; it++) { const c = B0.slice(); for (let k = 0; k <= NB; k++) { const m = (c[Math.max(0, k - 1)] + 2 * c[k] + c[Math.min(NB, k + 1)]) / 4; B0[k] = it < 3 ? Math.max(c[k], m) : m; } }
  const raio = q => { const u = lim((q / QM + 1) / 2 * NB, 0, NB - 1e-4), k = Math.floor(u); return B0[k] + (B0[k + 1] - B0[k]) * (u - k) + R * 0.025; };
  const na = f ? 10 : nv ? 6 : 4; grade(na, nr, (i, j) => { const q = (j / nr * 2 - 1) * QM, a = i / na * TAU, r = raio(q), e = R * 0.035; return { p: [cx + Math.sin(q) * (r + Math.cos(a) * e), y0 + Math.cos(q) * (r + Math.cos(a) * e), cz + Math.sin(a) * e * 1.9], c: [cx + Math.sin(q) * r, y0 + Math.cos(q) * r, cz], g: 0 }; }, ouro);
  // tudo o que fica em pé sai do mesmo centro, em leque; quanto mais alto, mais balança
  const topo = y0 + raio(0), yc = topo - R * 0.95, peso = r => 0.3 * Math.max(0, r / R - 0.95) ** 2, em = (a, r, z) => [cx + Math.sin(a) * r, yc + Math.cos(a) * r, cz + z];
  // plumas brancas: as de trás maiores, com a haste dourada
  const NP = 11, np = f ? 12 : nv ? 10 : 6, nt = f ? 16 : nv ? 12 : 6, comp = k => R * (1.94 - 0.2 * Math.abs((k - 5) / 5) ** 2 - (k % 2 ? 0.13 : 0)), ang = k => (k - 5) * 0.2;
  for (let k = 0; k < NP; k++) { const a0 = ang(k), r0 = R * 0.72, L = comp(k) - r0, zf = (k % 2 ? 1 : -1) * R * 0.012, eixo = t => em(a0, r0 + L * t, zf);
    grade(np, nt, (i, j) => { const t = j / nt, u = i / np * TAU, w = R * 0.185 * Math.max(0.04, Math.sin(Math.PI * (0.1 + 0.88 * t))) ** 0.6 * (1 + (nv ? 0.1 : 0) * (gl_(k, j, 40) - 0.5)), c = eixo(t), x = Math.cos(u) * w; return { p: [c[0] + Math.cos(a0) * x, c[1] - Math.sin(a0) * x - Math.abs(Math.cos(u)) * R * 0.03, c[2] + Math.sin(u) * R * 0.028], c, g: peso(r0 + L * t), t, d: Math.abs(Math.cos(u)) }; },
      (q, i, j) => { const h = q.d < 0.25 && q.t < 0.93 ? 0.72 : 1, b = 0.9 + 0.1 * q.t + (gl_(i, j, k * 7) - 0.5) * 0.07; return [250, 247 - (1 - h) * 60, 240 - (1 - h) * 190].map(c => c * b * (h < 1 ? 0.93 : 1)); }); }
  // estrelinhas douradas nas pontas das plumas maiores
  const ns = f ? 20 : 10; for (let k = 0; k < NP; k += 2) { const a0 = ang(k), rc = comp(k) + R * 0.07, C = em(a0, rc, 0), S = R * (k === 5 ? 0.15 : 0.125);
    grade(ns, 4, (i, j) => { const t = i / ns, w = Math.abs(((t * 5) % 1 + 1) % 1 - 0.5) * 2, r = S * (0.42 + 0.58 * w) * [0.01, 0.72, 1, 0.72, 0.01][j], b = t * TAU + a0, z = [1, 0.6, 0, -0.6, -1][j] * R * 0.05; return { p: [C[0] + Math.sin(b) * r, C[1] + Math.cos(b) * r, C[2] + z], c: C, g: peso(rc) }; }, ouro); }
  // o ano: algarismos gordinhos, como balões dourados, em curva por cima das plumas; na frente e atrás
  const ano = String(viradaAno()), rd_ = R * 1.33, dh = R * 0.5, dw = R * 0.3, passo = 0.37, r = R * 0.068, nc = f ? 8 : nv ? 6 : 4;
  for (const lado of [1, -1]) [...ano].forEach((d, k) => { const L = FT_TRACO[+d], S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const T = S[S.length - 1], n = f ? 36 : nv ? 22 : 12, tr = t => { const q = lim(t, 0, 1) * T; let i = 1; while (i < L.length - 1 && S[i] < q) i++; const g = (q - S[i - 1]) / (S[i] - S[i - 1] || 1); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * g, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * g]; };
    const a0 = lado * (k - 1.5) * passo, C = em(a0, rd_, 0), ca = Math.cos(a0 * 0.55), sa = Math.sin(a0 * 0.55), pt = t => { const q = tr(t), x = lado * (q[0] - 0.5) * dw, y = (q[1] / 1.7 - 0.5) * dh; return [C[0] + ca * x + sa * y, C[1] - sa * x + ca * y]; };
    for (const [gr, zz, tinta] of nv ? [[1.42, 0.042, bronze], [1, 0.085, ouro]] : [[1, 0.06, ouro]]) grade(nc, n, (i, j) => { const t = j / n, p = pt(t), p0 = pt(t - 0.025), p1 = pt(t + 0.025), tx = p1[0] - p0[0], ty = p1[1] - p0[1], l = Math.hypot(tx, ty) || 1, a = i / nc * TAU, rr = r * gr * (d === '0' ? 1 : Math.min(1, 0.02 + Math.sqrt(Math.min(t, 1 - t) * 16))), c = [p[0], p[1], cz + lado * R * zz];
      return { p: [c[0] - ty / l * Math.cos(a) * rr, c[1] + tx / l * Math.cos(a) * rr, c[2] + Math.sin(a) * rr * (gr > 1 ? 0.45 : 1)], c, g: peso(Math.hypot(p[0] - cx, p[1] - yc)) }; }, tinta); });
}

// ---------------- gente das festas (cubinhos): um molde só, com pele, cabelo, roupa, saia, chapéu, instrumento e gesto ----------------
const FT_PELE = Array(6).fill(SKIN);   // a mesma pele do Morador (pedido do Lucas)
// rosto do Morador (o mesmo desenho do buildPlayerVox): olhos lisos, rentes ao rosto; muda só o cabelo, o chapéu e a pintura
function festaRosto(b, put, S, HR, corte) {
  const S2 = shade(S, 0.85), BR = shade(HR, 0.8); b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 3, -1, 0, S2); b(4, 4, 2, 3, -1, 0, S2);
  for (const ex of [-2, 1]) { put(ex, 3, 3, hex('#ffffff')); put(ex + 1, 3, 3, hex('#1a1a1a')); b(ex, ex + 1, 4, 4, 3, 3, BR); } put(0, 2, 4, S2); b(-1, 1, 1, 1, 3, 3, hex('#6a3424'));
  if (corte === 'careca' || corte === 'turbante') return;
  if (corte === 'black') { for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) for (let y = 5; y <= 9; y++) { const d = x * x / 20 + (z + 0.5) * (z + 0.5) / 16 + (y - 6) * (y - 6) / 10; if (d < 1.15 && !(z === 3 && y < 6) && ((x * 7 + y * 3 + z * 5) % 4 !== 0 || d < 0.8)) put(x, y, z, (x + y + z) % 3 ? HR : shade(HR, 1.25)); } return; }
  b(-3, 3, 6, 7, -3, 3, HR); b(-3, 3, 4, 5, -3, -3, HR); b(-4, -4, 4, 6, -3, 2, HR); b(4, 4, 4, 6, -3, 2, HR); b(-3, 3, 5, 5, 3, 3, HR);
  if (corte === 'longo') { b(-4, 4, -2, 6, -4, -4, HR); b(-4, -4, -2, 3, -3, -2, HR); b(4, 4, -2, 3, -3, -2, HR); } if (corte === 'coque') { b(-3, 3, 3, 6, -4, -4, HR); b(-1, 1, 7, 10, -4, -2, HR); }
}
const festaPintura = f => b => b(-3, 3, 2, 4, 3, 3, (x, y) => y === 3 && (x === -2 || x === 1) ? hex('#ffffff') : y === 3 && (x === -1 || x === 2) ? hex('#1a1a1a') : f(x, y));   // máscara pintada em volta dos olhos
function festaCabeca(o) {
  return vxPart('ftCab' + o.id, (b, put) => { const S = o.sk, HR = o.cab || HAIR;
    if (o.rosto) { festaRosto(b, put, NT_BRANCO, HR, o.corte); b(-1, 1, 1, 1, 3, 3, hex('#c4242c')); put(0, 2, 4, hex('#e2ded2')); if (o.lagrima) b(-2, -2, 1, 2, 3, 3, hex('#2f7fe0')); } else festaRosto(b, put, S, HR, o.corte);
    if (o.corte === 'turbante') { const W_ = o.turb || NT_BRANCO; b(-4, 4, 5, 8, -4, 4, W_); b(-3, 3, 9, 10, -3, 3, W_); b(-4, 4, 6, 6, 5, 5, o.tira || NT_OURO); b(-1, 1, 7, 10, 4, 5, W_); }
    if (o.brinco) { put(-4, 1, 0, NT_OURO); put(4, 1, 0, NT_OURO); } if (o.adorno) o.adorno(b, put); });
}
function festaCorpo(o) {
  const Pt = npcParts('ftC' + o.id, { skin: o.sk, shirt: o.top === undefined ? NT_BRANCO : o.top, sleeve: o.manga, pants: o.calca || NT_BRANCO, belt: o.cinto || o.calca || NT_BRANCO, shorts: o.short, shoe: o.pe || hex('#e8e4da'), slipper: o.chinelo });
  if (o.veste) Pt.torso = vxPart('ftT' + o.id, b => { b(-3, 3, 0, 6, -1, 1, o.veste); b(-1, 1, 7, 7, -1, 1, o.sk); }); if (o.perna) { Pt.thigh = vxPart('ftX' + o.id, b => b(-1, 1, -6, -1, -1, 1, o.perna)); Pt.shin = vxPart('ftS' + o.id, b => b(-1, 1, -3, -1, -1, 1, o.perna)); } return Pt;
}
const FT_SAIA = (id, c1, c2, w0, w1, L) => vxPart('ftSaia' + id, b => { for (let k = 0; k < L; k++) { const w = Math.round(w0 + (w1 - w0) * k / (L - 1)), c = k % 3 === 2 ? c2 : c1; b(-w, w, -k, -k, -w + 2, w - 2, c); b(-w + 2, w - 2, -k, -k, -w, w, c); } });
const FT_TOCA = {   // instrumento: [peça, posição no tronco, gesto dos braços(batida)]
  surdo: [() => vxPart('ftSurdo', b => { b(-5, 5, -6, 3, -4, 4, (x, y) => y > 1 || y < -4 ? FT_PRATA : (x + 20) % 4 < 2 ? hex('#c4242c') : NT_BRANCO); b(-4, 4, -6, 3, -5, 5, (x, y) => y > 1 || y < -4 ? FT_PRATA : hex('#c4242c')); b(-4, 4, 4, 4, -4, 4, hex('#efe6cf')); }), [0, 0, 7], q => [[1.0 + Math.max(0, q) * 0.7, 0.8, 0.1, 0.3], [0.9, 0.9, 0.1, 0.35]]],
  caixa: [() => vxPart('ftCaixaS', b => { b(-4, 4, -2, 1, -3, 3, (x, y) => y > 0 || y < -1 ? FT_PRATA : NT_OURO); b(-3, 3, 2, 2, -2, 2, hex('#efe6cf')); }), [0, 1, 6], q => [[0.75 + Math.max(0, q) * 0.4, 1.0, 0, 0.3], [0.75 + Math.max(0, -q) * 0.4, 1.0, 0, 0.3]]],
  tamborim: [() => vxPart('ftTamb', b => { b(-2, 2, 0, 4, 0, 0, hex('#efe6cf')); b(-3, 3, 0, 4, -1, -1, NT_VERDE); }), [-3, 6, 7], q => [[1.7, 0.7, 0, 0.3], [1.3 + q * 0.35, 1.1, 0, 0.4]]],
  pandeiro: [() => vxPart('ftPand', b => { b(-3, 3, 0, 6, 0, 0, hex('#efe6cf')); b(-3, 3, -1, -1, -1, 1, NT_OURO); b(-3, 3, 7, 7, -1, 1, NT_OURO); b(-4, -4, 0, 6, -1, 1, NT_OURO); b(4, 4, 0, 6, -1, 1, NT_OURO); }), [-4, 4, 7], q => [[1.3, 0.9, 0.1, 0.1], [1.1 + q * 0.3, 1.2, 0, 0.45]]],
  chocalho: [() => vxPart('ftChoc', b => { b(-5, 5, 0, 0, 0, 0, FT_PRATA); b(-5, 5, 3, 3, 0, 0, FT_PRATA); for (let x = -4; x <= 4; x += 2) b(x, x, 1, 2, 0, 0, NT_OURO); }), [0, 9, 7], q => [[2.1 + q * 0.15, 0.7, 0, 0.15], [2.1 + q * 0.15, 0.7, 0, 0.15]]],
  trompete: [() => vxPart('ftTromp', b => { b(0, 0, 0, 0, 0, 8, NT_OURO); b(-1, 1, -1, 1, 9, 10, NT_OURO); b(-1, 1, 1, 2, 3, 5, NT_OURO); }), [0, 9, 4], q => [[1.6, 1.0, 0, 0.35], [1.6, 1.0, 0, 0.35]]],
  trombone: [() => vxPart('ftTromb', b => { b(-1, -1, 0, 0, 0, 13, NT_OURO); b(1, 1, 0, 0, -2, 7, NT_OURO); b(-1, 1, 0, 0, 13, 13, NT_OURO); b(0, 2, -1, 1, 8, 9, NT_OURO); }), [0, 9, 4], q => [[1.5 + q * 0.12, 0.7, 0, 0.3], [1.6, 1.1, 0, 0.35]]],
};
const festaBat = () => nowMs() / 1000 * 13.6;   // compasso comum: 130 batidas por minuto, igual para todos
function festaPessoa(B, n, t) {   // n.o: aparência; n.o.faz: gesto; n.d: metros andados (anda); n.vel: 0 parado .. 1
  const o = n.o, q = Math.sin(festaBat() / 2 + (o.fase || 0)), q2 = Math.sin(festaBat() + (o.fase || 0)), T = scaleT(frame(n.x, n.y, n.z, n.base + (n.gira || 0)), PSC * (o.esc || 1)), Pt = n.Pt || (n.Pt = festaCorpo(o)), head = n.cab || (n.cab = festaCabeca(o)); if (FESTA.id === 'anonovo' && !NATAL.cabecas.has(head)) NATAL.cabecas.add(head);   // no Ano-Novo os convidados também usam a tiara
 
  const vel = n.vel || 0, w = (n.d || 0) * 3.1 + (o.fase || 0), s = Math.sin(w), c = Math.cos(w), pose = { y: 12 + Math.abs(q) * 0.3, twist: 0, hy: -(n.look || 0), legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]], arms: [[0.15 + q * 0.12, 0.35, 0.08], [0.15 - q * 0.12, 0.35, 0.08]], extra: [], lean: 0, hp: 0 };
  if (vel) { pose.y = 12 + Math.abs(c) * 0.4; pose.legs = [[s * 0.42, 0.12 + Math.max(0, c) * 0.55, 0], [-s * 0.42, 0.12 + Math.max(0, -c) * 0.55, 0]]; pose.arms = [[-s * 0.4, 0.4, 0.08], [s * 0.4, 0.4, 0.08]]; }
  if (o.faz === 'samba' || o.faz === 'pula') { const a = o.faz === 'pula' ? 1.6 : 0.5; pose.y = 12 + Math.abs(q2) * a; pose.twist = q * 0.35; pose.legs = [[Math.max(0, q2) * 0.5, Math.max(0, q2) * 0.9, 0], [Math.max(0, -q2) * 0.5, Math.max(0, -q2) * 0.9, 0]]; pose.arms = o.faz === 'pula' ? [[2.6 + q * 0.2, 0.4, 0.35], [2.6 - q * 0.2, 0.4, 0.35]] : [[1.5 + q * 0.5, 0.6, 0.6], [1.5 - q * 0.5, 0.6, 0.6]]; }
  else if (o.faz === 'brinda') pose.arms = [[0.2, 0.5, 0.08], [1.7 + Math.max(0, Math.sin(t * 0.9 + (o.fase || 0))) * 0.7, 0.7, 0.05, 0.1]];
  else if (o.faz === 'acena') pose.arms = [[0.3, 1.1, 0.1], [2.6, 0.4, 0.3 + Math.sin(t * 5 + (o.fase || 0)) * 0.35, 0]];
  else if (o.faz === 'braco') pose.arms = [[1.1, 0.6, 0.9], [1.1, 0.6, 0.9]];
  if (o.toca) { const [pc, ps, br] = FT_TOCA[o.toca]; pose.arms = br(q2); pose.extra.push([pc(), tor => vX(tor, ps, NT_I)]); }
  if (o.saia) pose.extra.push([FT_SAIA(o.id, o.saia[0], o.saia[1], o.saia[2] || 4, o.saia[3] || 6, o.saia[4] || 9), tor => vX(tor, [0, 0, 0], NT_I)]);
  if (o.mao) pose.extra.push(...o.mao(t, q, n)); if (n.pose) Object.assign(pose, n.pose); npcPose(B, T, Pt, head, pose);
}
// ---- circuito fechado: um grupo anda em fila por ele, sem começo nem fim; em(d) devolve a posição e a direção ----
function festaCircuito(R) {
  const Q = R.concat([R[0]]); let L = 0; for (let i = 1; i < Q.length; i++) L += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
  const at = d => caudAt(Q, ((d % L) + L) % L); return { L, em: (d, lat, k) => { const a = at(d - (k || 0.9)), b = at(d + (k || 0.9)), h = Math.atan2(b.z - a.z, b.x - a.x), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; return { x: x - Math.sin(h) * (lat || 0), z: z + Math.cos(h) * (lat || 0), a: h }; } };
}
// ---- peça grande e móvel (carro alegórico): malha guardada na placa uma vez, desenhada pela SKINQ com um osso só ----
const FT_PECAS = new Map();
function festaPeca(B, key, F, fill) {
  let G = FT_PECAS.get(key); if (!G) { const b = new Builder(4096); fill(b, frame(0, 0, 0, 0)); FT_PECAS.set(key, G = { b, gpu: null }); }
  if (GPU_SKIN && SKL) { if (!G.gpu) { const n = G.b.n, J = new Uint8Array(n * 8); for (let q = 0; q < n; q++) J[q * 8 + 4] = 255; const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, G.b.u.slice(0, n * 20), gl.STATIC_DRAW); const jvbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, jvbo); gl.bufferData(gl.ARRAY_BUFFER, J, gl.STATIC_DRAW); G.gpu = { vbo, jvbo, n }; }
    const Q = new Float32Array(24); for (let r = 0; r < 3; r++) { Q[r * 4] = F.ax[r]; Q[r * 4 + 1] = F.ay[r]; Q[r * 4 + 2] = F.az[r]; Q[r * 4 + 3] = F.o[r]; } SKINQ.push({ M: G, B: Q, f: 0 }); return; }
  const s = G.b; for (let i = 0; i < s.n; i++) { const o = i * 5, k = i * 20 + 12; B.v(P(F, s.f[o], s.f[o + 1], s.f[o + 2]), N(F, s.b[k] / 127, s.b[k + 1] / 127, s.b[k + 2] / 127), [s.u[k + 4], s.u[k + 5], s.u[k + 6]], s.u[k + 7]); }
}

// ---------------- montagem: ferramentas comuns e enfeites de rua ----------------
function festaCtx() {
  const F = window.__pqF, lm = (W.landmarks || []).find(l => l.type === 'parque'); if (!F || !lm) return null;
  const pos = (u, v) => { const p = F.WP(u, v); return { x: p[0], z: p[2], y: groundAt(p[0], p[2]) + 0.07 }; }, em = (u, v, a, h) => { const p = pos(u, v); return frame(p.x, p.y + (h || 0), p.z, lm.ang + (a || 0)); };
  const nb = (tp, u, v) => { const p = F.WP(u, v); return natalB(tp, p[0], p[2]); }, col = (u, v, r) => { const p = F.WP(u, v); FESTA.D.col.push([p[0], p[2], r]); }, luz = (u, v, h, w) => { const p = pos(u, v); FESTA.D.luz.push({ w, x: p.x, z: p.z, q: [p.x, p.y + h, p.z] }); };
  const gente = o => { const n = Object.assign({ name: '', style: '', look: 0, r: 5, k: -1, says: [''] }, o.x === undefined ? pos(o.u, o.v) : {}, o, { base: o.x === undefined ? lm.ang + (o.a || 0) : o.a || 0 }); FESTA.D.gente.push(n); return n; };
  return { F, lm, em, pos, nb, col, luz, gente };
}
function festaMuros(chance, faz) {   // faz(pt, L, h): enfeite em cima do muro; pt(d) = ponto a d metros, do lado da rua
  for (const m of MUROS) { const h = srand(Math.round(m.x * 3) + 11, Math.round(m.z * 3)); if (h > chance) continue; const M = natalMuroPt(m); if (M) faz(M.pt, M.L, h / chance); }
}
function festaPortoes(chance, faz) { for (const hw of HOUSE_WALLS) { const T = natalPortaoT(hw, chance); if (T) faz(natalB('enfeite', T.o[0], T.o[2]), T, srand(Math.round(T.o[0] * 5), Math.round(T.o[2] * 5))); } }
function festaPostes(des) {   // desenhos de luz: des = [[pontos, cores], ...]
  for (const p of PROPS) { if (p.k !== 'poste') continue; const h = srand(Math.round(p.x * 5) + 3, Math.round(p.z * 5)); if (h > 0.5) continue; const T = frame(p.x, surfAt(p.x, p.z), p.z, p.a), D = des[Math.floor(h * 1000) % des.length]; beam(natalB('enfeite', p.x, p.z), P(T, 0.1, 5, 0), P(T, 0.8, 5, 0), 0.03, hex('#8a9096')); for (const [pts, cs] of D) natalLinha(T, pts, 0, 0.17, cs); }
}
function festaEntrada(C, txt, fundo, letra, cores) {   // faixa em cima da entrada do Parque Colina
  const [a, b_] = PARK_FILL.poly, vS = a[1] + (b_[1] - a[1]) * (47.5 - a[0]) / (b_[0] - a[0]), T = C.em(47.5, vS), B = C.nb('solido', 47.5, vS), L = txt.length * 4 - 1, px = Math.min(0.1, 4.4 / L);
  box(B, T, -2.35, 2.35, 4.7, 5.5, -0.05, 0.05, fundo, fundo); for (const u of [-2.1, 2.1]) box(B, T, u - 0.04, u + 0.04, 4.2, 4.75, -0.04, 0.04, hex('#2f63a8'), hex('#2f63a8'));
  for (const an of [0, Math.PI]) pixelText(B, C.em(47.5, vS, an), txt, -L * px / 2, 5.1 + px * 2.5, 0.06, px, letra); natalLinha(T, [[-2.35, 4.7], [2.35, 4.7], [2.35, 5.5], [-2.35, 5.5], [-2.35, 4.7]], 0, 0.25, cores); return { vS, T };
}
function festaBalao(B, T, u, y, v, c, s) { ntCubos(B, T, u, y, v, 0, s || 0.05, g => { const L = shade(c, 1.25); g.b(-2, 2, 1, 5, -2, 2, c); g.b(-3, 3, 2, 4, -1, 1, c); g.b(-1, 1, 2, 4, -3, 3, c); g.b(-1, 1, 0, 6, -1, 1, c); g.p(-2, 5, 2, L); g.p(-1, 5, 2, L); g.p(-2, 4, 2, L); }); }   // balão em cubinhos
function festaVaral(C, u, v, a, lu, lv, h, cores) {   // quatro mastros com luzes por cima da mesa
  const T = C.em(u, v, a), B = C.nb('solido', u, v), WD = hex('#8a5f38'), qs = [[-lu, -lv], [lu, -lv], [lu, lv], [-lu, lv]].map(([x, z]) => { box(B, T, x - 0.05, x + 0.05, 0, h + 0.05, z - 0.05, z + 0.05, WD, shade(WD, 0.85)); return P(T, x, h, z); });
  for (let k = 0; k < 4; k++) natalFio(qs[k], qs[(k + 1) % 4], 0.3, 0.32, cores, 0.034); natalFio(qs[0], qs[2], 0.35, 0.32, cores, 0.034); natalFio(qs[1], qs[3], 0.35, 0.32, cores, 0.034); return T;
}
function festaMonta(id) {
  const t0 = performance.now(), D = FESTA.D = { malhas: [], gente: [], luz: [], col: [], tri: 0, ms: 0 }; NATAL.pedacos.clear(); FESTA.dados[id] = D;
  const C = festaCtx(); if (C) ({ anonovo: anoNovoMonta, carnaval: carnavalMonta, pascoa: pascoaMonta })[id](C);
  for (const c of NATAL.pedacos.values()) { if (!c.B.n) continue; const m = weldUpload(c.B); m.simp = null; D.malhas.push({ m, cx: c.cx, cz: c.cz, bb: c.B.bb || bbOf(c.B), nat: NT_R[c.tipo], tipo: c.tipo }); D.tri += c.B.n / 3; } NATAL.pedacos.clear(); D.ms = performance.now() - t0;
}
// ---------------- música: melodia e baixo com osciladores, todo mundo no mesmo ponto da música ----------------
const FT_NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ftMel = s => s.split('|').map(c => c.trim().split(' ').map(q => { const [a, b] = q.split(':'); return [a === '-' ? 0 : FT_NOTA[a[0]] + (a[1] === '#' ? 1 : 0) + 12 * (+a[a.length - 1] + 1), +b]; }));
const FT_ACORDE = { C: [48, 64, 67], G: [43, 62, 65], F: [41, 60, 65], A: [45, 60, 64], D: [50, 62, 65] };
function festaToca(M, x, z, vol, alcance) {   // M: { mel, ac, TP (segundos por tempo), bt (tempos por compasso), pausa, tipo, marca }
  if (!natalSom()) return; const d = Math.hypot(x - player.x, z - player.z); if (d > alcance) return;
  const BAR = M.TP * M.bt, CIC = M.mel.length * BAR + M.pausa, s = nowMs() / 1000 - (M.t0 ? M.t0() : 0), pos = ((s % CIC) + CIC) % CIC, b = Math.floor((pos + 0.3) / BAR), id = Math.floor(s / CIC) * 1000 + b; if (b >= M.mel.length || id === M.marca) return; M.marca = id;
  const ac = AMB.ac, t0 = Math.max(ac.currentTime + 0.02, ac.currentTime + b * BAR - pos), lp = ac.createBiquadFilter(), hz = m => 440 * Math.pow(2, (m - 69) / 12); lp.type = 'lowpass'; lp.frequency.value = M.brilho || 2200; lp.connect(ambAt(d, ambPanOf(x, z), vol));
  let t = t0; for (const [m, q] of M.mel[b]) { const L = q * M.TP; if (m) for (const df of [0.997, 1.004]) tone(t, L * 0.92, [hz(m) * df], 0.15, lp, { type: M.tipo || 'sawtooth', at: 0.03, hold: 0.7 }); t += L; }
  const A = FT_ACORDE[M.ac[b % M.ac.length]]; for (let k = 0; k < M.bt; k++) if (k % 2 === 0) tone(t0 + k * M.TP, M.TP * 0.8, [hz(A[0])], 0.24, lp, { type: 'triangle', at: 0.02 }); else for (const m of A.slice(1)) tone(t0 + k * M.TP, M.TP * 0.4, [hz(m)], 0.05, lp, { type: 'sawtooth', at: 0.02 });
}
function festaChiado(t, dur, f, vol, out) { const ac = AMB.ac, s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = AMB.noise; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.1; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(bp); bp.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02); }
let FT_BATUCA = -1;
function festaBatucada(x, z, vol, alcance) {   // samba: surdo marcando, caixa, tamborim e chocalho, por semicolcheias
  if (!natalSom()) return; const d = Math.hypot(x - player.x, z - player.z); if (d > alcance) return;
  const BAR = Math.PI * 4 / 13.6 * 1, s = nowMs() / 1000, k = Math.floor((s + 0.25) / BAR); if (k === FT_BATUCA) return; FT_BATUCA = k; const t0 = Math.max(AMB.ac.currentTime + 0.02, AMB.ac.currentTime + k * BAR - s), S = BAR / 8, out = ambAt(d, ambPanOf(x, z), vol), TB = k % 2 ? [0, 2, 3, 5, 7] : [1, 3, 4, 6];
  tone(t0, 0.3, [98, 82], 0.4, out, { at: 0.006 }); tone(t0 + S * 4, 0.42, [72, 56], 0.75, out, { at: 0.006 }); tone(t0 + S * 7, 0.18, [88, 74], 0.3, out, { at: 0.006 });
  for (let i = 0; i < 8; i++) { festaChiado(t0 + i * S, 0.05, 6500, i % 2 ? 0.05 : 0.1, out); festaChiado(t0 + i * S, 0.07, 1900, i % 4 === 3 || i === 0 ? 0.2 : 0.07, out); } for (const i of TB) { tone(t0 + i * S, 0.05, [1150, 900], 0.13, out, { at: 0.002, type: 'triangle' }); festaChiado(t0 + i * S, 0.03, 3600, 0.12, out); }
}
// ---------------- a cada quadro ----------------
const FT_OI = { anonovo: () => ['🥂 FELIZ ANO-NOVO! 🥂', 'A festa da virada é no Parque Colina: tem mesa, contagem regressiva e as sete ondas na piscina!'], carnaval: () => ['🎉 É CARNAVAL! 🎉', 'O Bloco da Colina está na rua, e a escola de samba desfila de noite no Parque de Exposições!'], pascoa: () => ['🐰 FELIZ PÁSCOA! 🐰', 'Tem ' + OVOS_N + ' ovos escondidos pelas calçadas do bairro. O coelho está no Parque Colina!'] };
function festaFrame(B, dt, t) {
  const id = festaQual(); if (id !== FESTA.id) { if (FESTA.D) for (const n of FESTA.D.gente) if (n.el) n.el.style.display = 'none'; FESTA.id = id; FESTA.mov = []; FESTA.ant = null; FESTA.oi = false; if (id) { if (FESTA.dados[id]) FESTA.D = FESTA.dados[id]; else festaMonta(id); } }
  if (!id) return; const jogando = document.getElementById('lobby').style.display === 'none'; if (jogando && !FESTA.oi && GUIDE.tour) { FESTA.oi = true; natalFaixa(...FT_OI[id]()); }
  FESTA.mov = []; ({ anonovo: anoNovoFrame, carnaval: carnavalFrame, pascoa: pascoaFrame })[id](B, dt, t, jogando); natalGenteFrame(FESTA.D.gente, B, dt, t);
}
window.__festas = { FESTA, pascoaDia: festaPascoaDia, doDia: festaDoDia };
