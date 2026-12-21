// ---------------- landmark: Parque de Exposições (Exapicor) ----------------
// Do outro lado da Av. Prof. Darcy Ribeiro. Posições do satélite (EXPO_R em 00-base), cores e jeitos do Street View 2026:
// galpões de baias (telha cinza, pilar de ferro, mureta branca), estacionamento coberto com frades brancos, galpão grande branco
// com portões azuis, casinha azul com a lua pintada, arena de areia com cerca de madeira, pátio de cascalho com ônibus escolares.
Object.assign(GLYPH, { D: ['110', '101', '101', '101', '110'], X: ['101', '101', '010', '101', '101'], T: ['111', '010', '010', '010', '010'], V: ['101', '101', '101', '101', '010'] });
for (const [k, g] of Object.entries({ 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'] })) if (!GLYPH[k]) GLYPH[k] = g;
{
  const CONC = hex('#bdb8ad'), CONC2 = hex('#aaa59a'), TEL = hex('#a7abae'), TEL2 = hex('#8e9295'), TELB = hex('#6f7275'), FERRO = hex('#5f6368'), FERRO2 = hex('#4e5156');
  const BR = hex('#eeede8'), BR2 = hex('#d9d8d2'), AZ = hex('#3d7ee6'), AZ2 = hex('#346fd0'), AZC = hex('#86b2f0'), BEGE = hex('#e3dccb'), BEGE2 = hex('#cfc7b4');
  const ESC = hex('#4b5056'), ESC2 = hex('#3d4146'), AREIA = hex('#d6be8a'), AREIA2 = hex('#c9ad75'), MAD = hex('#cdb48a'), MAD2 = hex('#a48659');
  const CASC = hex('#8f8b83'), CASC2 = hex('#9a958c'), CASC3 = hex('#837f77'), ASF = hex('#5e5f63'), TERRA = hex('#9c8a6e'), AMA = hex('#f0b92a'), AMA2 = hex('#d9a31f'), PNEU = hex('#1e1f22'), VID = hex('#22262b');
  const FR = (r, du, dv) => { const x = r[0] + du * EXPO_C - dv * EXPO_S, z = r[1] + du * EXPO_S + dv * EXPO_C; return frame(x, groundAt(r[0], r[1]), z, EXPO_A); };
  const wall = (B, T, u0, u1, y0, y1, v0, v1, top, side, fl) => { box(B, T, u0, u1, y0, y1, v0, v1, top, side, fl);
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, hu = Math.max((u1 - u0) / 2, 0.3), hv = Math.max((v1 - v0) / 2, 0.3); maskRect(T, cu - hu, cu + hu, cv - hv, cv + hv); };   // no mínimo 0,6 m de máscara
  // chão em pedaços que acompanham o terreno (como o da AEDB), para não flutuar nem afundar no morro
  function chao(T, u0, u1, v0, v1, off, cols, fl) {
    const nu = Math.max(1, Math.ceil((u1 - u0) / 2.5)), nv = Math.max(1, Math.ceil((v1 - v0) / 2.5));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a0 = u0 + (u1 - u0) * i / nu, a1 = u0 + (u1 - u0) * (i + 1) / nu, c0 = v0 + (v1 - v0) * j / nv, c1 = v0 + (v1 - v0) * (j + 1) / nv;
      const q = (u, v) => { const p = P(T, u, 0, v); return [p[0], groundAt(p[0], p[2]) + off, p[2]]; }, m = P(T, (a0 + a1) / 2, 0, (c0 + c1) / 2);
      chunkB(m[0], m[2]).quad(q(a0, c0), q(a1, c0), q(a1, c1), q(a0, c1), UP, cols[(i * 7 + j * 3 + (i * j) % 5) % cols.length], fl || F_TEX); }
    NOGRASS.push({ t: 'r', T, u0, u1, v0, v1 });
  }
  // telhado de duas águas ao longo de u (cumeeira em v = 0), visto de cima e de baixo
  function telhado(B, T, L, Wd, e, h, top, top2, under) {
    const u0 = -L / 2 - 0.5, u1 = L / 2 + 0.5, w = Wd / 2 + 0.6;
    for (const sd of [-1, 1]) { const a = P(T, u0, e, sd * w), b = P(T, u1, e, sd * w), c = P(T, u1, e + h, 0), d = P(T, u0, e + h, 0), n = faceN(a, b, c, true);
      B.quad(a, b, c, d, n, sd > 0 ? top : top2, F_PLAIN); B.quad(a, d, c, b, [-n[0], -n[1], -n[2]], under, F_PLAIN);
      for (let u = u0 + 1.2; u < u1; u += 2.4) beam(B, P(T, u, e + 0.03, sd * w), P(T, u, e + h + 0.03, 0), 0.05, top2); }   // ondas da telha
    box(B, T, u0, u1, e + h - 0.06, e + h + 0.08, -0.18, 0.18, TELB, TELB);
  }
  // ---- detalhes de cada construção: calhas e condutores, rodapé e pilares nas paredes, tesouras e lâmpadas nos galpões,
  // janelas basculantes e exaustores no galpão grande, marquise/ar-condicionado/letreiro na Secretaria, arquibancada e cabine na arena
  const sombra_ = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));   // (o shade do 14 ainda não existe aqui)
  const CALHA = hex('#9aa0a5'), CALHA2 = hex('#80868b'), RODA = hex('#8f8b84'), JAN = hex('#3d4248');
  function calhas(B, T, L2, wE, e, cor, cor2) {   // calha nas duas beiradas do telhado e condutor descendo em cada canto
    for (const sd of [-1, 1]) { box(B, T, -L2 - 0.5, L2 + 0.5, e - 0.14, e + 0.02, sd * wE - 0.09, sd * wE + 0.09, cor, cor2);
      for (const su of [-1, 1]) { const u = su * (L2 + 0.25), v = sd * (wE - 0.05); box(B, T, u - 0.05, u + 0.05, 0.05, e - 0.1, v - 0.05, v + 0.05, cor, cor2); box(B, T, u - 0.09, u + 0.09, 0, 0.12, v - 0.09, v + 0.09, cor2, cor2); } }
  }
  function paredeDetalhe(B, T, L2, W2, H, cor, pil) {   // rodapé cinza e pilares saltados nas paredes compridas
    box(B, T, -L2 - 0.035, L2 + 0.035, -0.3, 0.42, -W2 - 0.035, W2 + 0.035, RODA, sombra_(RODA, 0.9));
    if (pil) { const n = Math.max(2, Math.round(L2 * 2 / 4.5)); for (let k = 0; k <= n; k++) { const u = -L2 + 0.15 + (L2 * 2 - 0.3) * k / n; for (const sd of [-1, 1]) box(B, T, u - 0.16, u + 0.16, 0.42, H - 0.05, sd * W2 - 0.06, sd * W2 + 0.06, cor, sombra_(cor, 0.88)); } }
  }
  function janela(B, F, u, w, y0, y1, v) {   // janela com moldura, vidro, travessa e peitoril, na face +v
    box(B, F, u - w / 2 - 0.07, u + w / 2 + 0.07, y0 - 0.07, y1 + 0.07, v, v + 0.05, JAN, JAN); box(B, F, u - w / 2, u + w / 2, y0, y1, v + 0.05, v + 0.06, VID, VID, F_TEX);
    box(B, F, u - 0.025, u + 0.025, y0, y1, v + 0.05, v + 0.08, JAN, JAN); box(B, F, u - w / 2, u + w / 2, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, v + 0.05, v + 0.08, JAN, JAN);
    box(B, F, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.13, y0 - 0.06, v, v + 0.14, BR2, BR2);
  }
  function lampada(B, D, T, u, v, y0, y1) {   // lâmpada pendurada com cúpula
    beam(D, P(T, u, y0, v), P(T, u, y1 + 0.18, v), 0.012, hex('#222'));
    box(B, T, u - 0.2, u + 0.2, y1 + 0.06, y1 + 0.18, v - 0.2, v + 0.2, hex('#3e5b44'), hex('#2e4734')); box(B, T, u - 0.07, u + 0.07, y1 - 0.02, y1 + 0.06, v - 0.07, v + 0.07, hex('#fff3c2'), hex('#fff3c2'), F_GLOW);
  }
  function expoDetalhe(r, T, B, D) {
    const [x, z, L, Wd, tipo] = r, L2 = L / 2, W2 = Wd / 2, si = EXPO_R.indexOf(r);
    if (tipo === 'baia' || tipo === 'cobertura') {
      const E = tipo === 'baia' ? 3.8 : 3.2, hr = Math.max(0.6, W2 * 0.16), n = Math.max(2, Math.round(L / 5)), bw = L / n, wE = W2 + 0.6;
      calhas(B, T, L2, wE, E, CALHA, CALHA2);
      for (let k = 0; k <= n; k += 2) { const u = -L2 + k * bw, ve = W2 - 0.25;   // tesouras de ferro
        box(D, T, u - 0.05, u + 0.05, E - 0.18, E - 0.08, -ve, ve, FERRO, FERRO2);
        for (const sd of [-1, 1]) { beam(D, P(T, u, E - 0.05, sd * ve), P(T, u, E + hr - 0.08, 0), 0.05, FERRO); beam(D, P(T, u, E - 0.13, sd * ve * 0.5), P(T, u, E + hr * 0.5 - 0.05, sd * ve * 0.5), 0.03, FERRO2); beam(D, P(T, u, E - 0.13, sd * ve * 0.5), P(T, u, E + hr - 0.08, 0), 0.025, FERRO2); }
        box(D, T, u - 0.03, u + 0.03, E - 0.13, E + hr - 0.08, -0.03, 0.03, FERRO2, FERRO2); }
      for (let k = 1; k < n; k += 2) lampada(B, D, T, -L2 + k * bw, 0, E - 0.1, E - 1.1);
      if (tipo === 'baia') {
        // placa com o número do galpão na ponta de cada lado (verde com número branco)
        for (const su of [-1, 1]) { const F = su > 0 ? yawChild(T, L2 + 0.1, 0, 0, -Math.PI / 2) : yawChild(T, -L2 - 0.1, 0, 0, Math.PI / 2);   // F: +v para fora da ponta
          box(B, F, -0.5, 0.5, E - 1.35, E - 0.35, -0.03, 0.03, hex('#2f7a4a'), hex('#2f7a4a')); pixelText(B, F, String(si + 1), -0.18, E - 0.5, 0.04, 0.14, BR); }
        // sacos de ração empilhados e uma carriola perto da entrada
        { const u = L2 - 2.2, v = 0.9; for (let k = 0; k < 5; k++) { const a = k % 3, b = Math.floor(k / 3); box(B, T, u - 0.45 + a * 0.32 - 0.15, u - 0.45 + a * 0.32 + 0.15, b * 0.22, b * 0.22 + 0.21, v - 0.28, v + 0.28, hex(k % 2 ? '#e8e2cf' : '#d8cfb4'), hex('#c7bea4')); }
          maskRect(T, u - 0.65, u + 0.25, v - 0.3, v + 0.3);
          const Fc = yawChild(T, -L2 + 2.6, 0, -1.0, 0.4); box(B, Fc, -0.45, 0.4, 0.3, 0.6, -0.3, 0.3, hex('#3f6e9c'), hex('#335b82')); box(B, Fc, 0.45, 0.65, 0.05, 0.3, -0.06, 0.06, PNEU, PNEU);
          for (const sd of [-1, 1]) { beam(D, P(Fc, 0.5, 0.25, sd * 0.25), P(Fc, -1.0, 0.65, sd * 0.25), 0.03, hex('#555a60')); box(B, Fc, -0.3, -0.25, 0, 0.32, sd * 0.25 - 0.02, sd * 0.25 + 0.02, hex('#555a60'), hex('#555a60')); } }
      } else for (let k = 0; k <= n; k += 3) { const u = -L2 + k * bw; box(B, T, u - 0.35, u + 0.35, 2.3, 2.6, W2 - 0.2, W2 - 0.1, hex('#f2f2ee'), hex('#d0d0cc')); }   // placas brancas das vagas
    } else if (tipo === 'secretaria' || tipo === 'casinha' || tipo === 'estreito') {
      const H = tipo === 'estreito' ? 4.2 : 3.6, cw = tipo === 'estreito' ? BR : BEGE, comp = L >= Wd, F = comp ? T : yawChild(T, 0, 0, 0, Math.PI / 2), LL = comp ? L : Wd, WW = comp ? Wd : L;
      paredeDetalhe(B, F, LL / 2, WW / 2, H, cw, tipo !== 'casinha');
      calhas(B, F, LL / 2, WW / 2 + 0.6, H, CALHA, CALHA2);
      const BF = yawChild(F, 0, 0, 0, Math.PI);   // fundos: janelas
      for (let u = -LL / 2 + 2.5; u < LL / 2 - 1.5; u += 3.2) janela(B, BF, u, 1.3, 1.2, 2.2, WW / 2 + 0.06);
      for (let u = -LL / 2 + 2.5; u < LL / 2 - 1.5; u += 3.2) if (Math.abs(u) >= 1.7) box(B, F, u - 0.92, u + 0.92, 1.0, 1.07, WW / 2, WW / 2 + 0.14, BR2, BR2);   // peitoris da frente
      if (tipo === 'secretaria') {
        box(B, F, -1.6, 1.6, 2.55, 2.7, WW / 2, WW / 2 + 1.3, hex('#d6d3cc'), hex('#bdb9b0')); for (const su of [-1, 1]) box(B, F, su * 1.45 - 0.06, su * 1.45 + 0.06, 0, 2.55, WW / 2 + 1.15, WW / 2 + 1.27, BR2, BR2);   // marquise da porta
        const txt = 'SECRETARIA DE AGRICULTURA', px = 0.06, tw = txt.length * 4 * px; box(B, F, -tw / 2 - 0.25, tw / 2 + 0.25, H - 0.75, H - 0.05, WW / 2, WW / 2 + 0.05, hex('#2f7a4a'), hex('#2f7a4a')); pixelText(B, F, txt, -tw / 2, H - 0.2, WW / 2 + 0.06, px, BR);
        for (const u of [-LL / 2 + 4.1, -LL / 2 + 13.7, LL / 2 - 6.0]) { box(B, F, u - 0.42, u + 0.42, 2.35, 2.85, WW / 2, WW / 2 + 0.4, hex('#ecebe6'), hex('#cfcdc6')); for (let k = 0; k < 3; k++) box(B, F, u - 0.36, u + 0.36, 2.42 + k * 0.13, 2.45 + k * 0.13, WW / 2 + 0.4, WW / 2 + 0.41, hex('#8d9196'), hex('#8d9196')); }   // ar-condicionado
        for (const u of [-6, 6]) { const Fb = yawChild(F, u, 0, WW / 2 + 2.4, 0); box(B, Fb, -0.9, 0.9, 0.42, 0.5, -0.2, 0.2, hex('#8a5a36'), hex('#76492a')); for (const su of [-1, 1]) box(B, Fb, su * 0.75 - 0.05, su * 0.75 + 0.05, 0, 0.42, -0.18, 0.18, FERRO2, FERRO2); maskRect(Fb, -0.9, 0.9, -0.2, 0.2); }   // bancos
        { const Fm = yawChild(F, -LL / 2 + 1.5, 0, WW / 2 + 3.2, 0); box(B, Fm, -0.05, 0.05, 0, 7, -0.05, 0.05, hex('#d9dadc'), hex('#b9babc')); box(B, Fm, 0.05, 1.45, 5.9, 6.85, -0.01, 0.01, hex('#1f8a3c'), hex('#1f8a3c')); box(B, Fm, 0.35, 1.15, 6.15, 6.6, -0.02, 0.02, hex('#f2c230'), hex('#f2c230')); box(B, Fm, 0.6, 0.9, 6.25, 6.5, -0.03, 0.03, hex('#1d3f8a'), hex('#1d3f8a')); maskCircle(...[P(Fm, 0, 0, 0)].map(p => [p[0], p[2]])[0], 0.12); }   // mastro com a bandeira do Brasil
      }
    } else if (tipo === 'galpao') {
      const H = 7; paredeDetalhe(B, T, L2, W2, H, BR, true); calhas(B, T, L2, W2 + 0.6, H, CALHA, CALHA2);
      for (const sd of [1, -1]) { const F = sd > 0 ? T : yawChild(T, 0, 0, 0, Math.PI);   // janelas basculantes altas
        for (let u = -L2 + 4; u < L2 - 3; u += 4.4) { if (sd > 0 && [-L2 + 10, -4, L2 - 10].some(g => Math.abs(g - u) < 3.6)) continue; janela(B, F, u, 2.4, 5.0, 5.9, W2 + 0.06); } }
      for (const su of [-1, 1]) { const F = yawChild(T, su * L2, 0, 0, -su * Math.PI / 2); box(B, F, -1.6, 1.6, 0, 3.2, 0.06, 0.1, AZ, AZ2); box(B, F, -0.45, 0.45, 0, 2.1, 0.1, 0.13, hex('#1d3f7c'), hex('#1d3f7c')); }   // portão menor nas pontas, com porta de pessoa
      for (let u = -L2 + 6; u < L2 - 4; u += 9) { const yb = H + 1.6 + 0.05, Fe = yawChild(T, u, 0, 0, 0);   // exaustores eólicos na cumeeira
        box(B, Fe, -0.22, 0.22, yb, yb + 0.25, -0.22, 0.22, hex('#b7bcc1'), hex('#9ca2a8'));
        for (let k = 0; k < 4; k++) { const Fr = yawChild(Fe, 0, 0, 0, k * Math.PI / 8); box(B, Fr, -0.32, 0.32, yb + 0.25, yb + 0.75, -0.04, 0.04, hex('#d3d7db'), hex('#aeb3b8')); }
        box(B, Fe, -0.28, 0.28, yb + 0.75, yb + 0.85, -0.28, 0.28, hex('#c3c8cd'), hex('#a6acb2')); }
      for (const u of [-L2 + 10, -4, L2 - 10]) { box(B, T, u - 3.4, u + 3.4, 5.1, 5.25, W2, W2 + 0.18, hex('#c9c7c0'), hex('#b3b1aa')); lampada(B, D, T, u, W2 + 0.6, 5.1, 5.0); }   // trilho e luz sobre cada portão
    } else if (tipo === 'lua') {
      const H = 4.2; calhas(B, T, L2, W2 + 0.6, H, CALHA, CALHA2); box(B, T, -L2 - 0.035, L2 + 0.035, -0.3, 0.3, -W2 - 0.035, W2 + 0.035, hex('#25509a'), hex('#25509a'));
      janela(B, T, -1.6, 1.2, 1.3, 2.3, W2 + 0.06); janela(B, T, 7.5, 1.0, 1.3, 2.3, W2 + 0.06);
      box(B, T, -6.2, -3.5, 2.5, 2.62, W2, W2 + 1.0, hex('#8a6a4a'), hex('#7a5c3f')); for (const u of [-6.1, -3.6]) box(B, T, u - 0.05, u + 0.05, 0, 2.5, W2 + 0.88, W2 + 0.98, hex('#6d4a2e'), hex('#6d4a2e'));   // varandinha de madeira na porta
      lampada(B, D, T, -4.85, W2 + 0.6, 2.5, 2.25);
    } else if (tipo === 'arena') {
      const a2 = L2 - 4, b2 = W2 - 4, CON = hex('#b6b2a8'), CON2 = hex('#a19d93');
      // arquibancada de concreto de 5 degraus do lado de fora da cerca (lado oeste), com cobertura nas pontas e guarda-corpo atrás
      const v0 = -24, v1 = 24, uf = -a2 - 0.8;
      for (let k = 0; k < 5; k++) box(B, T, uf - 0.55 * (k + 1), uf - 0.55 * k, -0.4, 0.4 * (k + 1), v0, v1, k % 2 ? CON : CON2, CON2);
      for (let v = v0 + 2; v < v1; v += 4) box(B, T, uf - 2.75, uf - 0.05, 0, 0.05, v - 0.04, v + 0.04, hex('#f2c230'), hex('#f2c230'));   // faixas amarelas (escadas)
      for (let v = v0; v <= v1; v += 2.4) box(B, T, uf - 2.8, uf - 2.72, 2.0, 3.0, v - 0.03, v + 0.03, FERRO, FERRO2); box(B, T, uf - 2.8, uf - 2.72, 2.95, 3.03, v0, v1, FERRO, FERRO2);
      maskRect(T, uf - 2.8, uf, v0, v1);
      // cabine do locutor no alto, no meio da arquibancada
      { const Fc = yawChild(T, uf - 4.2, 0, 0, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(B, Fc, a * 1.1 - 0.08, a * 1.1 + 0.08, -0.3, 2.6, b * 1.3 - 0.08, b * 1.3 + 0.08, FERRO, FERRO2);
        box(B, Fc, -1.3, 1.3, 2.6, 2.75, -1.5, 1.5, CON, CON2); box(B, Fc, -1.2, 1.2, 2.75, 3.8, -1.4, 1.4, BR, BR2); box(B, Fc, 1.2, 1.24, 3.2, 3.7, -1.2, 1.2, VID, VID);
        box(B, Fc, -1.5, 1.5, 3.8, 3.95, -1.6, 1.6, ESC, ESC2); maskRect(Fc, -1.25, 1.25, -1.45, 1.45);
        for (const sd of [-1, 1]) { box(B, Fc, 1.25, 1.55, 3.35, 3.65, sd * 1.5 - 0.15, sd * 1.5 + 0.15, hex('#2b2d31'), hex('#1e2023')); }   // alto-falantes
        for (let k = 0; k < 6; k++) box(B, Fc, -1.4 - k * 0.45 - 0.45, -1.4 - k * 0.45, 0.43 * k, 0.43 * k + 0.08, -0.5, 0.5, FERRO2, FERRO2); }   // escada
      // cornetas nos postes de luz
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = su * (a2 + 1.5), v = sv * (b2 + 1.5); box(B, T, u - 0.25, u + 0.25, 7.2, 7.6, v - 0.25, v + 0.25, BR2, FERRO2); box(B, T, u - 0.12, u + 0.12, 7.25, 7.55, v - sv * 0.6, v - sv * 0.25, hex('#2b2d31'), hex('#2b2d31')); }
    }
  }
  for (const r of EXPO_R) {
    const [x, z, L, Wd, tipo] = r, T = FR(r, 0, 0), B = chunkB(x, z), L2 = L / 2, W2 = Wd / 2;
    if (tipo === 'baia' || tipo === 'cobertura') {
      const E = tipo === 'baia' ? 3.8 : 3.2, n = Math.max(2, Math.round(L / 5)), bw = L / n;
      chao(T, -L2, L2, -W2, W2, 0.03, [CONC, CONC2, CONC]);
      for (let k = 0; k <= n; k++) for (const sd of [-1, 1]) { const u = -L2 + k * bw; box(B, T, u - 0.1, u + 0.1, -0.6, E, sd * (W2 - 0.25) - 0.1, sd * (W2 - 0.25) + 0.1, FERRO, FERRO2); maskRect(T, u - 0.12, u + 0.12, sd * (W2 - 0.25) - 0.12, sd * (W2 - 0.25) + 0.12); }
      if (Wd > 17) for (let k = 0; k <= n; k += 2) { const u = -L2 + k * bw; box(B, T, u - 0.1, u + 0.1, -0.6, E + 1.1, -0.1, 0.1, FERRO, FERRO2); maskRect(T, u - 0.12, u + 0.12, -0.12, 0.12); }   // pilares do meio
      for (const sd of [-1, 1]) box(B, T, -L2, L2, E - 0.25, E, sd * (W2 - 0.25) - 0.08, sd * (W2 - 0.25) + 0.08, FERRO2, FERRO2);   // viga
      if (tipo === 'baia') {
        for (let k = 0; k < n; k++) for (const sd of [-1, 1]) { if (k % 3 === 1) continue;   // a cada três vãos, uma passagem
          const a0 = -L2 + k * bw + 0.1, a1 = -L2 + (k + 1) * bw - 0.1, v = sd * (W2 - 0.25); wall(B, T, a0, a1, -0.5, 1.1, v - 0.09, v + 0.09, BR, BR2); }
        for (const su of [-1, 1]) { const u = su * L2; wall(B, T, u - 0.09, u + 0.09, -0.5, 1.1, -W2 + 0.2, -1.6, BR, BR2); wall(B, T, u - 0.09, u + 0.09, -0.5, 1.1, 1.6, W2 - 0.2, BR, BR2); }
        const fundo = Math.min(3.6, W2 - 2.2);   // baias dos dois lados, corredor no meio
        if (fundo > 1.2) for (let k = 1; k < n; k++) for (const sd of [-1, 1]) { const u = -L2 + k * bw, v0 = sd > 0 ? W2 - 0.25 - fundo : -W2 + 0.25, v1 = v0 + fundo;
          box(B, T, u - 0.05, u + 0.05, 0, 1.15, v0, v1, BR, BR2); maskRect(T, u - 0.07, u + 0.07, v0, v1); }
        // bichos: nos galpões 1, 3 e 5 cavalos; nos 2, 4 e 6 bois e vacas. Em cada baia ocupada: capim no chão, cocho de água e uma porteira na frente
        const si = EXPO_R.indexOf(r);
        if (fundo > 2.4) for (let k = 0; k < n; k++) for (const sd of [-1, 1]) { if (srand(k * 7 + si * 131, sd * 17 + 3) > 0.42 || k % 3 === 1 && srand(k, si) < 0.5) continue;
          const uc = -L2 + (k + 0.5) * bw, vb = sd > 0 ? W2 - 0.25 : -W2 + 0.25, vf = vb - sd * fundo, vc = (vb + vf) / 2, Ts = yawChild(T, uc, 0, vc, 0), hu = bw / 2 - 0.15, hv = fundo / 2 - 0.1;
          const lado = srand(k * 3 + si, sd + 9) < 0.5 ? -1 : 1, hay = [lado * (hu - 0.55), sd * (hv - 0.5)], agua = [-lado * (hu - 0.5), sd * (hv - 0.32)];
          const CAP = [hex('#9bb04a'), hex('#b9b45a'), hex('#8aa040'), hex('#c9b765')], D_ = chunkD(...[P(Ts, 0, 0, 0)].map(p => [p[0], p[2]])[0]);
          for (let q = 0; q < 26; q++) { const a = srand(q * 5 + k, si * 3 + sd) * 6.283, rr = Math.sqrt(srand(q + 11 * k, si + sd * 5)) * 0.5, x0 = hay[0] + Math.cos(a) * rr, z0 = hay[1] + Math.sin(a) * rr * 0.8, l = 0.25 + srand(q, k) * 0.3, b2 = srand(q * 3, k + 1) * 3.14;   // capim solto em monte
            beam(D_, P(Ts, x0, 0.04 + srand(q, 2) * 0.18, z0), P(Ts, x0 + Math.cos(b2) * l, 0.05 + srand(q, 3) * 0.22, z0 + Math.sin(b2) * l), 0.025, CAP[q % 4]); }
          box(B, Ts, hay[0] - 0.45, hay[0] + 0.45, 0, 0.12, hay[1] - 0.35, hay[1] + 0.35, CAP[2], CAP[0]);
          box(B, Ts, agua[0] - 0.45, agua[0] + 0.45, 0, 0.55, agua[1] - 0.25, agua[1] + 0.25, hex('#a9a59c'), hex('#97938a')); box(B, Ts, agua[0] - 0.38, agua[0] + 0.38, 0.4, 0.5, agua[1] - 0.18, agua[1] + 0.18, hex('#4a86b5'), hex('#4a86b5'));   // cocho com água
          maskRect(Ts, agua[0] - 0.46, agua[0] + 0.46, agua[1] - 0.26, agua[1] + 0.26);
          for (const y of [0.45, 0.85, 1.25]) box(B, Ts, -bw / 2 + 0.1, bw / 2 - 0.1, y, y + 0.07, -sd * (fundo / 2) - 0.04, -sd * (fundo / 2) + 0.04, FERRO, FERRO2);   // porteira de ferro na frente da baia
          for (const u of [-bw / 2 + 0.12, 0, bw / 2 - 0.12]) box(B, Ts, u - 0.04, u + 0.04, 0, 1.32, -sd * (fundo / 2) - 0.05, -sd * (fundo / 2) + 0.05, FERRO2, FERRO2);
          maskRect(Ts, -bw / 2, bw / 2, -sd * (fundo / 2) - 0.3, -sd * (fundo / 2) + 0.3);
          const cav = si % 2 === 0, sp = cav ? 'cavalo' : srand(k + si, sd * 7) < 0.55 ? 'vaca' : 'boi';
          EXPO_BICHOS.push({ Ts, hu, hv, hay, agua, sp, fv: -sd, seed: k * 31 + si * 7 + (sd > 0 ? 3 : 0), x: P(Ts, 0, 0, 0)[0], z: P(Ts, 0, 0, 0)[2] }); }
      } else {
        for (let k = 0; k <= Math.round(L / 2.5); k++) { const u = -L2 + k * 2.5, v = W2 + 0.7; box(B, T, u - 0.12, u + 0.12, -0.4, 1.15, v - 0.12, v + 0.12, BR, BR2); maskRect(T, u - 0.13, u + 0.13, v - 0.13, v + 0.13); }   // frades brancos
        box(B, T, -L2, L2, -0.4, 0.12, W2 + 0.4, W2 + 0.55, BR, BR2);   // meio-fio
        for (const [k, col, kd] of [[2, '#8a1f2a', 1], [5, '#3a3f47', 2], [6, '#c9ccd0', 0], [9, '#2f4d7a', 3], [13, '#d8d8d4', 1], [15, '#5b6b4a', 0]]) if (k < n) { const u = -L2 + (k + 0.5) * bw, v = W2 - 3.2, p = P(T, u, 0, v);   // carros parados de frente para a baia
          carMesh(B, frame(p[0], groundAt(p[0], p[2]), p[2], EXPO_A + Math.PI / 2 * (k % 2 ? 1 : -1)), hex(col), { kind: kd }); maskRect(T, u - 1.0, u + 1.0, v - 2.3, v + 2.3); }
      }
      telhado(B, T, L, Wd, E, Math.max(0.6, W2 * 0.16), TEL, TEL2, TELB);
    } else if (tipo === 'secretaria' || tipo === 'casinha' || tipo === 'estreito') {
      const H = tipo === 'estreito' ? 4.2 : 3.6, cw = tipo === 'estreito' ? BR : BEGE, cs = tipo === 'estreito' ? BR2 : BEGE2;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, cw, cs);
      const comp = L >= Wd, F = comp ? T : yawChild(T, 0, 0, 0, Math.PI / 2), LL = comp ? L : Wd, WW = comp ? Wd : L;   // fachada no lado comprido
      for (let u = -LL / 2 + 2.5; u < LL / 2 - 1.5; u += 3.2) { const porta = Math.abs(u) < 1.7; box(B, F, u - (porta ? 0.6 : 0.8), u + (porta ? 0.6 : 0.8), porta ? 0 : 1.1, porta ? 2.2 : 2.3, WW / 2, WW / 2 + 0.05, porta ? hex('#6d4a2e') : VID, porta ? hex('#6d4a2e') : VID, F_TEX); }
      telhado(B, F, LL, WW, H, Math.max(0.5, WW * 0.08), ESC, ESC2, TELB);
    } else if (tipo === 'galpao') {
      const H = 7;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, BR, BR2);
      box(B, T, -L2 - 0.03, L2 + 0.03, H - 0.9, H - 0.6, -W2 - 0.03, W2 + 0.03, hex('#2f7a4a'), hex('#2f7a4a'));   // faixa verde em cima
      for (const u of [-L2 + 10, -4, L2 - 10]) { box(B, T, u - 3, u + 3, 0, 5, W2, W2 + 0.06, AZ, AZ2); for (let k = 1; k < 6; k++) box(B, T, u - 3, u + 3, k * 0.85, k * 0.85 + 0.06, W2 + 0.06, W2 + 0.09, AZ2, AZ2); }   // portões azuis de correr
      telhado(B, T, L, Wd, H, 1.6, ESC, ESC2, TELB);
    } else if (tipo === 'lua') {
      const H = 4.2;
      wall(B, T, -L2, L2, -0.8, H, -W2, W2, AZ, AZ2);
      box(B, T, -L2 - 0.02, L2 + 0.02, -0.8, 0.9, -W2 - 0.02, W2 + 0.02, AZC, AZC);   // barrado mais claro
      for (const [a, b] of [[0, 4], [-1, 3], [-2, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2], [0, -3], [1, -3]]) box(B, T, 3 + a * 0.22, 3 + a * 0.22 + 0.22, 2.2 + b * 0.22, 2.42 + b * 0.22, W2, W2 + 0.04, hex('#fff4c4'), hex('#fff4c4'));   // a lua pintada na parede
      for (const [a, b] of [[-3.5, 3.2], [-1.2, 2.6], [5.8, 3.1]]) box(B, T, a, a + 0.16, b, b + 0.16, W2, W2 + 0.04, BR, BR);   // estrelas
      box(B, T, -5.5, -4.2, 0, 2.2, W2, W2 + 0.06, hex('#1d3f7c'), hex('#1d3f7c'));   // porta
      for (const [a, col] of [[-7.5, '#c2414b'], [-6.7, '#e2b23a'], [-2.6, '#c2414b']]) { box(B, T, a - 0.3, a + 0.3, 0, 0.45, W2 + 0.3, W2 + 0.9, hex('#9a5a36'), hex('#86492a')); box(B, T, a - 0.25, a + 0.25, 0.45, 0.85, W2 + 0.35, W2 + 0.85, hex(col), hex('#3f7a35')); }   // vasos de flor
      telhado(B, T, L, Wd, H, 0.9, hex('#8a6a4a'), hex('#7a5c3f'), TELB);
    } else if (tipo === 'arena') {
      const a2 = L2 - 4, b2 = W2 - 4;   // areia por dentro da faixa de grama
      chao(T, -a2, a2, -b2, b2, 0.025, [AREIA, AREIA2, AREIA, AREIA]);
      // 5 cavalos soltos na arena, com dois montes de capim e um cocho de água perto da cerca
      { const CAP = [hex('#9bb04a'), hex('#b9b45a'), hex('#8aa040'), hex('#c9b765')], hvA = b2 - 1.5, wA = 2 * hvA / 5, hays = [-10, 10, 8, -10, 10].map((u, i) => [u, -hvA + (i + 0.5) * wA]), agua = [-a2 + 1.2, 6];   // um monte de capim na faixa de cada cavalo
        for (const [hx, hz] of hays) { box(B, T, hx - 0.7, hx + 0.7, 0, 0.14, hz - 0.6, hz + 0.6, CAP[2], CAP[0]);
          for (let q = 0; q < 30; q++) { const a = srand(q * 5 + hx, hz) * 6.283, rr = Math.sqrt(srand(q + 11, hx + hz)) * 0.8, x0 = hx + Math.cos(a) * rr, z0 = hz + Math.sin(a) * rr, l = 0.25 + srand(q, 7) * 0.3, b2_ = srand(q * 3, 9) * 3.14;
            beam(chunkD(x, z), P(T, x0, 0.05 + srand(q, 2) * 0.2, z0), P(T, x0 + Math.cos(b2_) * l, 0.06 + srand(q, 3) * 0.24, z0 + Math.sin(b2_) * l), 0.025, CAP[q % 4]); } }
        box(B, T, agua[0] - 0.3, agua[0] + 0.3, 0, 0.6, agua[1] - 1.1, agua[1] + 1.1, hex('#a9a59c'), hex('#97938a')); box(B, T, agua[0] - 0.22, agua[0] + 0.22, 0.45, 0.55, agua[1] - 1.0, agua[1] + 1.0, hex('#4a86b5'), hex('#4a86b5'));
        maskRect(T, agua[0] - 0.32, agua[0] + 0.32, agua[1] - 1.12, agua[1] + 1.12);
        for (let k = 0; k < 5; k++) EXPO_BICHOS.push({ Ts: T, hu: a2 - 1.5, hv: hvA, idx: k, hay: hays[k], agua, sp: 'cavalo', solto: true, seed: 900 + k * 37, x: P(T, 0, 0, 0)[0], z: P(T, 0, 0, 0)[2] }); }
      for (const [cu, cv] of [[-8, -20], [10, 14], [-4, 28]]) chao(yawChild(T, cu, 0, cv, 0.3), -2.2, 2.2, -2.2, 2.2, 0.03, [AREIA2]);   // marcas de casco
      const gate = (u, v) => u > a2 - 0.5 && Math.abs(v) < 2.2;   // porteira do lado da rua de dentro
      const fence = (u0, v0, u1, v1) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(l / 2.5);
        for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, v = v0 + (v1 - v0) * k / n; if (gate(u, v)) continue; box(B, T, u - 0.08, u + 0.08, -0.3, 1.5, v - 0.08, v + 0.08, MAD2, MAD2); }
        for (let k = 0; k < n; k++) { const ua = u0 + (u1 - u0) * k / n, va = v0 + (v1 - v0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n, vb = v0 + (v1 - v0) * (k + 1) / n; if (gate(ua, va) || gate(ub, vb)) continue;
          for (const y of [0.45, 0.9, 1.35]) beam(B, P(T, ua, y, va), P(T, ub, y, vb), 0.06, MAD);
          maskRect(T, Math.min(ua, ub) - 0.3, Math.max(ua, ub) + 0.3, Math.min(va, vb) - 0.3, Math.max(va, vb) + 0.3); } };
      fence(-a2, -b2, a2, -b2); fence(a2, -b2, a2, b2); fence(a2, b2, -a2, b2); fence(-a2, b2, -a2, -b2);
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = su * (a2 + 1.5), v = sv * (b2 + 1.5); box(B, T, u - 0.15, u + 0.15, -0.5, 9, v - 0.15, v + 0.15, FERRO, FERRO2); box(B, T, u - 0.6, u + 0.6, 9, 9.5, v - 0.25, v + 0.25, BR2, FERRO2); maskCircle(...[P(T, u, 0, v)].map(p => [p[0], p[2]])[0], 0.25); }   // postes de luz
    }
    expoDetalhe(r, T, B, chunkD(x, z));
  }
  // pátio de cascalho, rua de dentro e corredores de terra entre os galpões
  { const T = frame(0, 0, 0, 0), xs = EXPO_LOTE.map(p => p[0]), zs = EXPO_LOTE.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (let x = x0; x < x1; x += 2.5) for (let z = z0; z < z1; z += 2.5) { if (!inPoly(x + 1.25, z + 1.25, EXPO_LOTE) || expoIn(x + 1.25, z + 1.25, 0.5)) continue;
      const q = (a, b) => [a, groundAt(a, b) + 0.02, b], k = Math.floor(srand(x * 0.4, z * 0.4) * 3); chunkB(x, z).quad(q(x, z), q(x + 2.5, z), q(x + 2.5, z + 2.5), q(x, z + 2.5), UP, [CASC, CASC2, CASC3][k], F_TEX); }
    NOGRASS.push({ t: 'r', T, u0: x0, u1: x1, v0: z0, v1: z1 });
    for (let i = 0; i < EXPO_RUA.length - 1; i++) { const [ax, az] = EXPO_RUA[i], [bx, bz] = EXPO_RUA[i + 1], a = Math.atan2(bz - az, bx - ax), l = Math.hypot(bx - ax, bz - az), TR = frame(ax, 0, az, a);
      chao(TR, -2, l + 2, -4, 4, 0.05, [ASF, hex('#646569'), ASF]); }
    for (let k = 0; k < 6; k++) { const ra = EXPO_R[k], rb = EXPO_R[k + 1], m = [(ra[0] + rb[0]) / 2, (ra[1] + rb[1]) / 2], gap = expoLoc(ra, rb[0], rb[1])[1] - (ra[3] + rb[3]) / 2;
      if (gap < 3) continue; const L = Math.min(ra[2], rb[2]); chao(FR([m[0], m[1]], 0, 0), -L / 2, L / 2, -gap / 2 + 0.6, gap / 2 - 0.6, 0.015, [TERRA, hex('#a8957a'), TERRA]); } }
  // ônibus escolares amarelos parados no pátio (Street View): o mesmo modelo do ônibus da Serrinha, amarelo com "ESCOLAR"; sem nome de empresa
  { const LIV = { wh: hex('#f2b824'), wh2: hex('#d9a116'), bl: hex('#f2b824'), bl2: hex('#d9a116'), or: hex('#1b1b1b') }, ESC = hex('#1b1b1b');
    for (let k = 0; k < 6; k++) { const x = 16 + k * 4.4 + (k > 2 ? 5 : 0), z = -656 + (k % 2) * 1.8, a = EXPO_A - Math.PI / 2 + (k === 4 ? 0.06 : 0), B = chunkB(x, z);
      busMesh(B, x, z, a, '', { liv: LIV });
      const T = frame(x, floorAt(x, z), z, a), px = 0.075, w = 7 * 4 * px;
      pixelText(B, T, 'ESCOLAR', -w / 2 - 0.6, 0.96, BUSG.W + 0.02, px, ESC); pixelText(B, yawChild(T, 0, 0, 0, Math.PI), 'ESCOLAR', -w / 2 + 0.6, 0.96, BUSG.W + 0.02, px, ESC);
      pixelText(B, yawChild(T, -BUSG.L - 0.03, 0, 0, Math.PI / 2), 'ESCOLAR', -w / 2 * 0.8, 1.62, 0, px * 0.8, ESC);
      maskRect(T, -BUSG.L - 0.1, BUSG.L + 0.5, -BUSG.W - 0.1, BUSG.W + 0.1); } }
  // muro branco em volta do terreno (Street View), em pedaços de até 3,2 m com junta; portão de grade onde entra a rua de dentro, com a guarita do lado de dentro
  { const MB = hex('#f1f0ea'), MB2 = hex('#dcdad2'), MC = hex('#e4e2da'), AZM = hex('#2457b8'), H = 2.3, Q = EXPO_MURO, n = Q.length, [ex, ez] = EXPO_RUA[EXPO_RUA.length - 1];
    let gi = -1, gt = 0, gd = 1e9;   // trecho do muro onde a rua de dentro passa
    for (let i = 0; i < n; i++) { const [ax, az] = Q[i], [bx, bz] = Q[(i + 1) % n], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((ex - ax) * dx + (ez - az) * dz) / l2)), d = Math.hypot(ex - ax - t * dx, ez - az - t * dz); if (d < gd) { gd = d; gi = i; gt = t; } }
    const GW = 3.6;   // meia largura do vão do portão
    for (let i = 0; i < n; i++) { const [ax, az] = Q[i], [bx, bz] = Q[(i + 1) % n], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
      // tira do muro tudo o que fica a menos de GW do centro do portão (o vão pode pegar dois trechos do muro)
      const gx = Q[gi][0] + (Q[(gi + 1) % n][0] - Q[gi][0]) * gt, gz = Q[gi][1] + (Q[(gi + 1) % n][1] - Q[gi][1]) * gt;
      const tp = ((gx - ax) * dx + (gz - az) * dz) / l, dp2 = (gx - ax) ** 2 + (gz - az) ** 2 - tp * tp, hh = GW * GW - dp2;
      let cut = [[0, l]]; if (hh > 0) { const c0 = tp - Math.sqrt(hh), c1 = tp + Math.sqrt(hh); cut = [[0, Math.min(l, c0)], [Math.max(0, c1), l]].filter(([p0, p1]) => p1 - p0 > 0.05); }
      for (const [s0, s1] of cut) { const m = Math.max(1, Math.ceil((s1 - s0) / 3.2));
        for (let k = 0; k < m; k++) { const t0 = s0 + (s1 - s0) * k / m, t1 = s0 + (s1 - s0) * (k + 1) / m, xa = ax + dx * t0 / l, za = az + dz * t0 / l, xb = ax + dx * t1 / l, zb = az + dz * t1 / l;
          const g = Math.min(groundAt(xa, za), groundAt(xb, zb)), gm = (groundAt(xa, za) + groundAt(xb, zb)) / 2, T = frame(xa, g, za, a), B = chunkB(xa, za), L = t1 - t0;
          box(B, T, 0, L, -0.5, gm - g + H, -0.1, 0.1, MB, MB2); box(B, T, -0.02, L + 0.02, gm - g + H, gm - g + H + 0.08, -0.14, 0.14, MC, MC);   // muro e rufo
          box(B, T, -0.06, 0.06, -0.5, gm - g + H + 0.04, -0.125, 0.125, MB2, MB2);   // junta entre as placas
          maskRect(T, -0.05, L + 0.05, -0.35, 0.35); } } }   // máscara mais grossa que o muro: com 0,5 m por pixel, faixa fina deixava passar
    // portão: dois pilares brancos e duas folhas de grade abertas para dentro (o lado de dentro é o do norte, -v)
    { const [ax, az] = Q[gi], [bx, bz] = Q[(gi + 1) % n], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), a = Math.atan2(dz, dx), cx = ax + dx * gt, cz = az + dz * gt, g = groundAt(cx, cz), T = frame(cx, g, cz, a), B = chunkB(cx, cz);
      const GR = hex('#5d6166'), GR2 = hex('#4a4e53');
      for (const sd of [-1, 1]) { const u = sd * (GW - 0.2); box(B, T, u - 0.22, u + 0.22, -0.5, H + 0.35, -0.22, 0.22, MB, MB2); box(B, T, u - 0.27, u + 0.27, H + 0.35, H + 0.45, -0.27, 0.27, MC, MC); maskRect(T, u - 0.24, u + 0.24, -0.24, 0.24);
        const F = yawChild(T, u - sd * 0.22, 0, -0.1, sd > 0 ? Math.PI / 2 - 0.12 : -Math.PI / 2 + 0.12), w = GW - 0.45, dir = -sd;   // folha aberta, encostada no muro por dentro
        box(B, F, 0, dir * w, 0.08, 0.16, -0.03, 0.03, GR, GR2); box(B, F, 0, dir * w, 2.05, 2.13, -0.03, 0.03, GR, GR2); box(B, F, 0, dir * w, 1.0, 1.06, -0.025, 0.025, GR, GR2);
        for (let k = 0; k <= Math.round(w / 0.13); k++) { const uu = dir * k * w / Math.round(w / 0.13); box(B, F, uu - 0.012, uu + 0.012, 0.08, 2.2, -0.012, 0.012, GR, GR2); }   // barras da grade
        for (const uu of [0, dir * w]) box(B, F, uu - 0.04, uu + 0.04, 0.05, 2.22, -0.04, 0.04, GR2, GR2);
        const p0 = P(F, 0, 0, 0), p1 = P(F, dir * w, 0, 0); mx.lineWidth = 0.3; mx.strokeStyle = '#000'; mx.beginPath(); mx.moveTo(p0[0], p0[2]); mx.lineTo(p1[0], p1[2]); mx.stroke(); }
      // retângulo azul pintado no muro, do lado de fora, logo depois do pilar (como no print) e a faixa azul mais adiante
      const D = yawChild(T, 0, 0, 0, 0);
      for (const [u0, u1, y0, y1] of [[GW + 0.4, GW + 2.6, 0.9, 1.0], [GW + 0.4, GW + 2.6, 2.0, 2.1], [GW + 0.4, GW + 0.5, 0.9, 2.1], [GW + 2.5, GW + 2.6, 0.9, 2.1]]) box(B, D, u0, u1, y0, y1, 0.1, 0.115, AZM, AZM);
      for (const [u0, u1, y0, y1, c] of [[GW + 13, GW + 16, 0, 2.3, AZM], [GW + 13, GW + 16, 1.25, 1.45, MB]]) box(B, D, u0, u1, y0, y1, 0.1, 0.12 + (c === MB ? 0.01 : 0), c, c);
      // guarita "CENTRAL DE MONITORAMENTO" do lado de dentro, à direita do portão: mureta verde, janelas com caixilho azul, telhado de quatro águas cinza
      const G = yawChild(T, GW + 3.6, 0, -3.4, 0), Bg = chunkB(...[P(G, 0, 0, 0)].map(p => [p[0], p[2]])[0]), w2 = 1.5, d2 = 1.3, VE = hex('#2f9a52'), VE2 = hex('#26834a'), CX = hex('#2350a8'), VD = hex('#1e2a33'), H2 = 2.75;
      box(Bg, G, -w2, w2, -0.3, 0.05, -d2, d2, hex('#c9c5bb'), hex('#b9b5ab')); maskRect(G, -w2 - 0.05, w2 + 0.05, -d2 - 0.05, d2 + 0.05);
      box(Bg, G, -w2, w2, 0.05, 1.1, -d2, d2, VE, VE2);   // parte de baixo verde
      box(Bg, G, -w2 + 0.06, w2 - 0.06, 1.1, H2, -d2 + 0.06, d2 - 0.06, VD, VD);   // vidro
      for (const [u, v] of [[-w2, -d2], [w2, -d2], [w2, d2], [-w2, d2]]) box(Bg, G, u - 0.07, u + 0.07, 0.05, H2, v - 0.07, v + 0.07, CX, CX);   // cantos
      for (const k of [-0.5, 0.5]) { box(Bg, G, k - 0.04, k + 0.04, 1.1, H2, d2 - 0.08, d2 + 0.01, CX, CX); box(Bg, G, k - 0.04, k + 0.04, 1.1, H2, -d2 - 0.01, -d2 + 0.08, CX, CX); }   // caixilhos da frente e de trás
      for (const v of [0]) for (const su of [-1, 1]) box(Bg, G, su * w2 - 0.08, su * w2 + 0.01 * su, 1.1, H2, v - 0.04, v + 0.04, CX, CX);
      for (const y of [1.1, 1.95, H2 - 0.08]) box(Bg, G, -w2 - 0.01, w2 + 0.01, y, y + 0.08, -d2 - 0.01, d2 + 0.01, CX, CX);   // faixas dos caixilhos
      box(Bg, G, -w2 - 0.02, -w2 + 0.02, 0.05, 2.15, -0.5, 0.35, CX, CX); box(Bg, G, -w2 - 0.04, -w2 + 0.01, 0.1, 1.05, -0.45, 0.3, hex('#2f9a52'), hex('#2f9a52'));   // porta do lado da rua de dentro
      box(Bg, G, w2, w2 + 0.4, 1.7, 2.2, -0.35, 0.35, hex('#e7e6e1'), hex('#cfcdc6')); for (let k = 0; k < 4; k++) box(Bg, G, w2 + 0.4, w2 + 0.41, 1.75 + k * 0.11, 1.79 + k * 0.11, -0.3, 0.3, hex('#8d9196'), hex('#8d9196'));   // ar-condicionado
      const RF = hex('#8f9396'), RF2 = hex('#7a7e81'), FA = hex('#cfccc4'), o = 0.35, yE = H2 + 0.3, pk = P(G, 0, yE + 0.95, 0);
      box(Bg, G, -w2 - o, w2 + o, H2, yE, -d2 - o, d2 + o, FA, FA);   // testeira (onde fica o letreiro)
      const c4 = [[-w2 - o, -d2 - o], [w2 + o, -d2 - o], [w2 + o, d2 + o], [-w2 - o, d2 + o]].map(([u, v]) => P(G, u, yE, v));
      for (let k = 0; k < 4; k++) { const a1 = c4[k], b1 = c4[(k + 1) % 4], nn = faceN(a1, b1, pk, true); Bg.tri(a1, b1, pk, nn, k % 2 ? RF : RF2, F_PLAIN); Bg.tri(a1, pk, b1, [-nn[0], -nn[1], -nn[2]], RF2, F_PLAIN); }
      const txt = 'CENTRAL DE MONITORAMENTO', px = 0.034, tw = txt.length * 4 * px;
      pixelText(Bg, G, txt, -tw / 2, yE - 0.06, d2 + o + 0.01, px, hex('#6f6c64')); } }
  // (o telão é criado antes da mesa: a mesa mira o projetor nele)
  // palco de shows no fundo do pátio, de costas para o muro e de frente para dentro do terreno (fotos do Lucas): tablado com saia preta,
  // concha branca em meia cúpula com treliça prateada, torres de treliça com as caixas de som penduradas dos dois lados (viradas para o público),
  // graves no chão, holofotes na base mirando o palco e grade de metal em volta, no nível do chão
  { const sx = 15, sz = -776, g = groundAt(sx, sz), S = frame(sx, g, sz, 0), B = chunkB(sx, sz), D = chunkD(sx, sz);
    const PR = hex('#151617'), PR2 = hex('#202224'), TAB = hex('#3b3530'), BC = hex('#f2f2ef'), BC2 = hex('#dcdcd8'), DENT = hex('#3a3d42'), TR = hex('#c3c8cd'), TR2 = hex('#9ea4aa'), GRD = hex('#a9aeb3'), GRD2 = hex('#8c9196');
    const R = 11, HT = 1.6, HD = 10.5, VF = 5;   // raio da concha, altura do tablado, altura da concha, frente do palco (v)
    box(B, S, -R, R, -0.5, HT, -R + VF, VF, TAB, PR); maskRect(S, -R - 0.1, R + 0.1, -R + VF - 0.1, VF + 0.1);
    for (const [u0, u1] of [[-2.2, -0.6], [0.6, 2.2]]) box(B, S, u0, u1, HT, HT + 1.1, -1.5, -0.4, PR2, PR);   // amplificadores no palco
    box(B, S, -4.5, -2.6, HT, HT + 0.9, -2.2, -0.6, hex('#2b2d31'), PR); box(B, S, 2.8, 4.6, HT, HT + 0.7, -2.6, -1.0, hex('#2b2d31'), PR);   // bateria e teclado (caixas)
    // concha: um quarto de esfera aberto para a frente (+v); branca por fora, escura por dentro
    const q = (al, be) => P(S, R * Math.cos(be) * Math.cos(al), HT + HD * Math.sin(be), VF - R * Math.cos(be) * Math.sin(al)), C = P(S, 0, HT, VF), NA = 14, NB = 7;
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a0 = Math.PI * i / NA, a1 = Math.PI * (i + 1) / NA, b0 = Math.PI / 2 * j / NB, b1 = Math.PI / 2 * (j + 1) / NB;
      const p0 = q(a0, b0), p1 = q(a1, b0), p2 = q(a1, b1), p3 = q(a0, b1), m = [(p0[0] + p2[0]) / 2 - C[0], (p0[1] + p2[1]) / 2 - C[1], (p0[2] + p2[2]) / 2 - C[2]];
      let n = faceN(p0, p1, p2); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(v => -v);
      const ord = faceN(p0, p1, p2)[0] === n[0] ? [p0, p1, p2, p3] : [p0, p3, p2, p1], ord2 = ord === undefined ? null : [ord[0], ord[3], ord[2], ord[1]];
      B.quad(...ord2, n, (i + j) % 2 ? BC : BC2, F_PLAIN);   // (o jogo usa a volta contrária à normal, como no box)
      const sh = p => [C[0] + (p[0] - C[0]) * 0.985, C[1] + (p[1] - C[1]) * 0.985, C[2] + (p[2] - C[2]) * 0.985]; B.quad(...ord.map(sh), n.map(v => -v), DENT, F_PLAIN); }
    for (let i = 1; i < 6; i++) { const al = Math.PI * i / 6; for (let j = 0; j < NB; j++) beam(D, q(al, Math.PI / 2 * j / NB), q(al, Math.PI / 2 * (j + 1) / NB), 0.07, TR); }   // nervuras de treliça
    { const NS = 18; for (let k = 0; k < NS; k++) { const t0 = Math.PI * k / NS, t1 = Math.PI * (k + 1) / NS, f = (t, dv) => P(S, (R + 0.15) * Math.cos(t), HT + (HD + 0.15) * Math.sin(t), VF + dv);   // treliça do arco da frente
        beam(B, f(t0, 0.05), f(t1, 0.05), 0.09, TR); beam(B, f(t0, -0.7), f(t1, -0.7), 0.09, TR); beam(D, f(t0, 0.05), f(t1, -0.7), 0.04, TR2); } }
    // torres de treliça com as caixas de som (line array) penduradas, viradas para o público
    for (const sd of [-1, 1]) { const u = sd * 15, v = VF - 1.5, h = 14, s2 = 0.55;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(B, S, u + a * s2 - 0.05, u + a * s2 + 0.05, -0.3, h, v + b * s2 - 0.05, v + b * s2 + 0.05, TR, TR2);
      for (let y = 1.2; y < h; y += 1.2) { for (const b of [-1, 1]) beam(D, P(S, u - s2, y, v + b * s2), P(S, u + s2, y + 1.2, v + b * s2), 0.03, TR2); box(D, S, u - s2, u + s2, y - 0.03, y + 0.03, v - s2, v + s2, TR, TR); }
      box(B, S, u - 0.7, u + 0.7, h - 0.15, h + 0.15, v - 0.7, v + 0.7, TR, TR2); box(B, S, u - 3.2 * (sd < 0 ? 0 : 1) - 0.1 * sd, u + 3.2 * (sd > 0 ? 0 : 1), h - 0.15, h + 0.15, v - 0.08, v + 0.08, TR, TR2);   // braço de cima
      const ua = u - sd * 1.8;   // caixas penduradas (seis módulos, a de baixo mais inclinada)
      for (let k = 0; k < 6; k++) { const y1 = h - 0.6 - k * 0.62, y0 = y1 - 0.55, tilt = k * 0.06; box(B, S, ua - 0.6, ua + 0.6, y0, y1, v - 0.45 + tilt, v + 0.45 + tilt, PR, PR2); box(B, S, ua - 0.5, ua + 0.5, y0 + 0.08, y1 - 0.08, v + 0.45 + tilt, v + 0.47 + tilt, hex('#2c2e32'), hex('#2c2e32')); }
      beam(D, P(S, ua, h - 0.15, v), P(S, ua, h - 0.6, v), 0.02, PR);
      for (let k = 0; k < 2; k++) for (const du of [-0.65, 0.65]) box(B, S, u - sd * 3 + du - 0.6, u - sd * 3 + du + 0.6, k * 1.0, k * 1.0 + 0.98, VF + 0.6, VF + 1.6, PR, PR2);   // graves no chão
      box(B, S, u - sd * 3 - 1.3, u - sd * 3 + 1.3, 0, 2.0, VF + 0.6, VF + 1.62, PR, PR2); maskRect(S, u - sd * 3 - 1.35, u - sd * 3 + 1.35, VF + 0.55, VF + 1.65); maskRect(S, u - s2 - 0.1, u + s2 + 0.1, v - s2 - 0.1, v + s2 + 0.1); }
    // holofotes na base, na frente do tablado, mirando para cima e para dentro do palco
    for (let k = 0; k < 8; k++) { const u = -7.7 + k * 2.2, v = VF + 2.3, cl = [hex('#ffe9b0'), hex('#b7d4ff'), hex('#ffb0d8'), hex('#c9ffb8')][k % 4], tl = 0.75;
      const o = P(S, u, 0.35, v), az = [0, Math.sin(tl), -Math.cos(tl)], ay = [0, Math.cos(tl), Math.sin(tl)], L_ = { o, ax: S.ax, ay, az };
      box(B, S, u - 0.25, u + 0.25, 0, 0.12, v - 0.2, v + 0.2, PR, PR); box(B, S, u - 0.03, u + 0.03, 0.12, 0.35, v - 0.03, v + 0.03, PR, PR);
      box(B, L_, -0.22, 0.22, -0.2, 0.2, -0.3, 0.25, PR, PR2); box(B, L_, -0.18, 0.18, -0.16, 0.16, 0.25, 0.27, cl, cl, F_GLOW); }
    XLIGHTS.push({ x: P(S, 0, 0, 0)[0], z: P(S, 0, 0, 0)[2], q: P(S, 0, HT + 3, 1) });
    // telão branco no fundo do palco (11,2 x 6,3 m, 16:9), com moldura preta e treliça em cima; o vídeo do YouTube entra por cima (18c)
    { const tv = 1.5, tw = 5.6, y0 = HT + 0.6, y1 = y0 + 6.3;   // 11,2 x 6,3 m, cabe inteiro dentro da concha
      box(B, S, -tw - 0.25, tw + 0.25, y0 - 0.25, y1 + 0.25, tv - 0.3, tv, PR, PR2); box(B, S, -tw, tw, y0, y1, tv, tv + 0.02, hex('#f6f6f3'), hex('#f6f6f3'));
      for (const su of [-1, 1]) box(B, S, su * (tw + 0.25) - 0.12, su * (tw + 0.25) + 0.12, HT, y0, tv - 0.25, tv - 0.05, PR, PR2);   // pés
      box(B, S, -tw - 0.6, tw + 0.6, y1 + 0.45, y1 + 0.75, tv - 0.3, tv, TR, TR2); for (const su of [-1, 0, 1]) beam(D, P(S, su * tw, y1 + 0.75, tv - 0.15), P(S, su * tw * 0.9, HT + HD - 0.4, tv - 2), 0.02, hex('#222'));   // treliça e cabos
      TELAO.cn = [P(S, -tw, y1, tv + 0.03), P(S, tw, y1, tv + 0.03), P(S, tw, y0, tv + 0.03), P(S, -tw, y0, tv + 0.03)]; TELAO.c = P(S, 0, (y0 + y1) / 2, tv + 0.03); TELAO.nrm = [S.az[0], 0, S.az[2]]; }
    // grade de metal em volta do palco, no chão (painéis de 2,2 m com barras)
    const grade = (u0, v0, u1, v1) => { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(l / 2.2), a = Math.atan2(v1 - v0, u1 - u0);
      for (let k = 0; k < n; k++) { const F = yawChild(S, u0 + (u1 - u0) * k / n, 0, v0 + (v1 - v0) * k / n, a), w = l / n - 0.06;
        for (const y of [0.1, 1.05]) box(B, F, 0, w, y, y + 0.05, -0.025, 0.025, GRD, GRD2);
        for (const uu of [0, w]) box(B, F, uu - 0.025, uu + 0.025, 0.05, 1.12, -0.025, 0.025, GRD, GRD2);
        for (let b = 0.18; b < w - 0.1; b += 0.18) box(D, F, b - 0.012, b + 0.012, 0.15, 1.05, -0.012, 0.012, GRD, GRD2);
        for (const uu of [0.2, w - 0.2]) box(B, F, uu - 0.04, uu + 0.04, 0, 0.04, -0.35, 0.35, GRD2, GRD2);   // pés
        maskRect(F, 0, w, -0.3, 0.3); } };
    const GV = VF + 4.2, GU = 17.5;
    grade(-GU, GV, GU, GV); grade(-GU, VF - 3, -GU, GV); grade(GU, GV, GU, VF - 3);
    // mesa de projeção no meio do público, de frente para o palco: notebook aberto e projetor apontado para o telão (é aqui que se escolhe o vídeo)
    { const mv = GV + 9, Fm = yawChild(S, 0, 0, mv, Math.PI), MAD3 = hex('#5a4634'), MAD4 = hex('#4a3828'), CINZ = hex('#2c2f34'), CINZ2 = hex('#1f2226');   // Fm: +v aponta para o palco
      box(B, Fm, -0.9, 0.9, 0.74, 0.8, -0.45, 0.45, MAD3, MAD4); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(B, Fm, a * 0.82 - 0.04, a * 0.82 + 0.04, 0, 0.74, b * 0.38 - 0.04, b * 0.38 + 0.04, CINZ, CINZ2);
      box(B, Fm, -0.85, 0.85, 0.02, 0.06, -0.4, 0.4, CINZ2, CINZ2); maskRect(Fm, -0.92, 0.92, -0.47, 0.47);
      // notebook: base e tela inclinada (virada para quem está atrás da mesa, de costas para o palco)
      const nx = -0.35; box(B, Fm, nx - 0.19, nx + 0.19, 0.8, 0.82, -0.32, -0.06, hex('#b9bec4'), hex('#9ea4aa')); box(B, Fm, nx - 0.16, nx + 0.16, 0.82, 0.825, -0.28, -0.1, hex('#3a3d42'), hex('#3a3d42'));
      { const L = { o: P(Fm, nx, 0.82, -0.06), ax: Fm.ax, ay: N(Fm, 0, Math.cos(0.3), Math.sin(0.3)), az: N(Fm, 0, -Math.sin(0.3), Math.cos(0.3)) }; box(B, L, -0.19, 0.19, 0, 0.26, -0.012, 0.0, hex('#b9bec4'), hex('#9ea4aa')); box(B, L, -0.17, 0.17, 0.02, 0.24, -0.016, -0.012, hex('#5fb3ff'), hex('#5fb3ff'), F_GLOW); }
      // projetor sobre um suporte, mirando o telão
      const px_ = 0.35, base = P(Fm, px_, 0.8, 0.05); box(B, Fm, px_ - 0.12, px_ + 0.12, 0.8, 0.95, -0.05, 0.15, CINZ, CINZ2);
      { const tgt = TELAO.c || P(S, 0, 5.5, 1.5), dx = tgt[0] - base[0], dy = tgt[1] - (base[1] + 0.25), dz = tgt[2] - base[2], ln = Math.hypot(dx, dy, dz), az = [dx / ln, dy / ln, dz / ln], up0 = [0, 1, 0], d0 = az[1];
        let ay = [up0[0] - d0 * az[0], up0[1] - d0 * az[1], up0[2] - d0 * az[2]]; const la = Math.hypot(...ay); ay = ay.map(v => v / la); const ax = [ay[1] * az[2] - ay[2] * az[1], ay[2] * az[0] - ay[0] * az[2], ay[0] * az[1] - ay[1] * az[0]];
        const Lp = { o: [base[0], base[1] + 0.25, base[2]], ax, ay, az };   // az: para o telão
        box(B, Lp, -0.2, 0.2, -0.1, 0.1, -0.16, 0.16, hex('#e8e8e4'), hex('#cfcfca')); box(B, Lp, -0.07, 0.07, -0.07, 0.07, 0.16, 0.2, CINZ, CINZ); box(B, Lp, -0.05, 0.05, -0.05, 0.05, 0.2, 0.205, hex('#fff6d8'), hex('#fff6d8'), F_GLOW);
        for (let k = 0; k < 3; k++) box(B, Lp, -0.15 + k * 0.05, -0.13 + k * 0.05, 0.1, 0.105, -0.1, 0.1, CINZ, CINZ); }   // grade de ventilação
      beam(D, P(Fm, nx + 0.15, 0.81, -0.2), P(Fm, px_, 0.81, 0.0), 0.012, hex('#111'));   // cabo
      TELAO.mesa = P(Fm, 0, 0, -0.9); }   // onde o jogador fica (atrás da mesa, olhando para o palco)
  }
  // cerca branca de ripas na beira da avenida, com placa de entrada (Street View: gramado com árvores e palmeiras)
  { const av = W.roads.filter(r => r.n === 'Avenida Professor Darcy Ribeiro');
    for (const r of av) for (let i = 0; i < r.pts.length - 1; i++) { const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; if (Math.max(ax, bx) < -70 || Math.min(ax, bx) > 165) continue;
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); let nx = dz / l, nz = -dx / l; if (nz > 0) { nx = -nx; nz = -nz; }
      const off = r.h + (r.sw || 2.4) + 2.2, n = Math.ceil(l / 2.5), pts = [];
      for (let k = 0; k <= n; k++) { const x = ax + dx * k / n + nx * off, z = az + dz * k / n + nz * off, rs = roadSurf(x, z); pts.push(rs && rs.e < 1.2 ? null : [x, z]); }
      for (let k = 0; k <= n; k++) { const p = pts[k]; if (!p) continue; const B = chunkB(p[0], p[1]), g = groundAt(p[0], p[1]); B.quad && box(B, frame(p[0], g, p[1], Math.atan2(dz, dx)), -0.07, 0.07, -0.3, 1.05, -0.07, 0.07, hex('#ffffff'), hex('#f4f4f0'));
        const q = pts[k + 1]; if (!q) continue; const gq = groundAt(q[0], q[1]); for (const y of [0.45, 0.9]) beam(B, [p[0], g + y, p[1]], [q[0], gq + y, q[1]], 0.05, hex('#ffffff')); mx.lineWidth = 0.8; mx.beginPath(); mx.moveTo(p[0], p[1]); mx.lineTo(q[0], q[1]); mx.strokeStyle = '#000'; mx.stroke(); } }
    // placa: "PARQUE DE EXPOSIÇÕES" no gramado, de frente para a avenida
    { const x = 88, z = -409, B = chunkB(x, z), g = groundAt(x, z), T = frame(x, g, z, Math.atan2(-17, 49)), px = 0.1, txt = 'PARQUE DE EXPOSIÇOES', w = txt.length * px * 4;
      for (const u of [-w / 2 - 0.2, w / 2 + 0.2]) { box(B, T, u - 0.12, u + 0.12, -0.4, 2.9, -0.12, 0.12, BR2, BR2); maskCircle(...[P(T, u, 0, 0)].map(p => [p[0], p[2]])[0], 0.2); }
      box(B, T, -w / 2 - 0.45, w / 2 + 0.45, 1.6, 2.9, -0.08, 0.08, BR, BR2); box(B, T, -w / 2 - 0.45, w / 2 + 0.45, 1.6, 1.75, -0.1, 0.1, hex('#2f7a4a'), hex('#2f7a4a'));
      for (const sd of [1, -1]) { const F = sd > 0 ? T : yawChild(T, 0, 0, 0, Math.PI); pixelText(B, F, txt, -w / 2 + 0.05, 2.62, 0.09, px, hex('#2f7a4a'));
        const io = txt.indexOf('O', 14), u = -w / 2 + 0.05 + io * px * 4; for (const [k, dy] of [[0, 0], [1, 1], [2, 0]]) B.quad(P(F, u + k * px, 2.62 + px + dy * px * 0.5, 0.09), P(F, u + (k + 1) * px, 2.62 + px + dy * px * 0.5, 0.09), P(F, u + (k + 1) * px, 2.62 + 2 * px + dy * px * 0.5, 0.09), P(F, u + k * px, 2.62 + 2 * px + dy * px * 0.5, 0.09), N(F, 0, 0, 1), hex('#2f7a4a'), F_PLAIN); } } }   // til do Õ
}
