// ---------------- cachorros ----------------
const DOGDEF = {
  pitbull:     { L: 0.78, W: 0.34, lh: 0.32, bh: 0.3, s: 1.0, body: '#c08a52', dark: '#a8743f', spd: 1.5 },
  bull:        { L: 0.74, W: 0.3, lh: 0.33, bh: 0.28, s: 1.0, body: '#f1ece4', dark: '#e2dbd0', spd: 1.4 },
  yorkie:      { L: 0.44, W: 0.2, lh: 0.14, bh: 0.19, s: 1.0, body: '#1f1c1e', dark: '#141214', spd: 1.9 },
  yorkieRoupa: { L: 0.44, W: 0.21, lh: 0.14, bh: 0.2, s: 1.0, body: '#cfe6f0', dark: '#b9d6e2', spd: 1.7 },
  beagle:      { L: 0.62, W: 0.27, lh: 0.24, bh: 0.26, s: 1.0, body: '#f3eee6', dark: '#e4ddd1', spd: 1.1 },
  golden:      { L: 0.82, W: 0.34, lh: 0.33, bh: 0.31, s: 1.0, body: '#d9a04e', dark: '#c48a3c', spd: 1.3 },
  labrador:    { L: 0.8, W: 0.33, lh: 0.33, bh: 0.3, s: 1.0, body: '#ecd7a8', dark: '#dcc490', spd: 1.3 },
  pastor:      { L: 0.86, W: 0.32, lh: 0.36, bh: 0.3, s: 1.0, body: '#b9783a', dark: '#a5682f', spd: 1.5 },
};
// cães em cubinhos (~3,5 cm), no mesmo estilo dos personagens: as partes são montadas em metros e viram voxels
const DS = 0.035;
const auSobe = d => d.auS = (d.auS || 0) + ((d.pet ? 0.2 : 0) - (d.auS || 0)) * 0.08;   // no carinho a auréola sobe, para a mão caber embaixo
// olhos dos cães: o desenho da cabeça guarda onde ficaram os olhos (EYEPOS); o brilho branco é um quadradinho de 40% de cubinho no canto de cima
// da frente do olho, do mesmo lado nos dois olhos (fica fofo sem aumentar o olho nem tapar o preto)
let EYEPOS = null;
const eyeShine = (k) => { const E = EYE_CACHE[k]; if (!E) return null; const S = [253, 252, 247], f = [];
  for (const x0 of E.xs) f.push([E.ub + 0.5, E.ub + 0.56, E.yi + 0.5, E.yi + 0.9, -x0 + 0.05, -x0 + 0.45, S]); return f; };
const EYE_CACHE = {};
function dogVox(key, fill) {   // fill(m, put): m(u0,u1,y0,y1,v0,v1,cor) em metros (u frente, y cima, v lado) → cubinhos
  return vxPart('dog' + key, (b, put) => {
    const r = (a, c) => { let i0 = Math.round(a / DS), i1 = Math.round(c / DS) - 1; if (i1 < i0) i0 = i1 = Math.floor((a + c) / 2 / DS); return [i0, i1]; };
    const m = (u0, u1, y0, y1, v0, v1, c) => { const [z0, z1] = r(u0, u1), [y0_, y1_] = r(y0, y1), [x0, x1] = r(-v1, -v0); b(x0, x1, y0_, y1_, z0, z1, c); };
    fill(m, put);
  });
}
function buildDog(B, d, t) {
  const D = DOGDEF[d.kind], y0 = floorAt(d.x, d.z) + 0.02, T = frame(d.x, y0, d.z, d.a), Tv = scaleT(frame(d.x, y0, d.z, d.a), DS / VX);
  const { L, W, lh, bh } = D, BODY = hex(D.body), DARK = hex(D.dark), k = d.kind;
  const walk = Math.min(1, d.spd / 0.6), sw = Math.sin(d.ph) * 0.55 * walk;
  const TAN = hex('#b5702c'), TAN2 = hex('#a3612a'), WHITE = hex('#f3efe8'), PINK = hex('#e8a2a8'), NOSE = hex('#151313'), EYE = hex('#24150f'), SHINE = hex('#fdfcf7');
  const yb = lh + (d.sit ? -lh * 0.4 : 0);
  const at = (u, y, v, R) => ({ R, t: vMV(R, [0.5, 0, 0.5]).map((x, i) => x + [-v / DS, y / DS, u / DS][i]) });   // posição em metros → transformação da parte
  const out = [];
  // pernas
  const legC = front => k === 'pitbull' ? [front ? WHITE : BODY, WHITE] : (k === 'bull' || k === 'beagle' || k === 'labrador' || k === 'golden') ? [BODY, shade(BODY, 0.9)] : [TAN, TAN2];
  const lw = W * 0.17;
  const legP = front => dogVox(k + 'leg' + (front ? 'F' : 'B'), m => { const [c1, c2] = legC(front); m(-lw, lw, -lh, 0, -lw, lw, c1); m(-lw * 1.1, lw * 1.3, -lh, -lh * 0.72, -lw * 1.1, lw * 1.1, c2); });
  for (const [lu, lv, ph] of [[L * 0.36, -W * 0.3, sw], [L * 0.36, W * 0.3, -sw], [-L * 0.36, -W * 0.3, -sw], [-L * 0.36, W * 0.3, sw]]) {
    const thump = d.thump && lu < 0 && lv > 0;   // beagle: pata de trás batendo no chão
    out.push([legP(lu > 0), at(lu, lh, lv, vRx(thump ? -0.5 + Math.sin(t * 32) * 0.55 : ph))]);
  }
  // corpo (com a barriga mais escura e as marcas de cada raça)
  out.push([dogVox(k + 'body', m => {
    m(-L / 2, L / 2, 0, bh, -W / 2, W / 2, BODY); m(-L / 2, L / 2, 0, DS, -W / 2, W / 2, DARK); m(-L / 2, L / 2 - DS, bh - DS, bh, -W / 2 + DS, W / 2 - DS, shade(BODY, 1.05));
    if (k === 'pitbull') { m(L * 0.1, L / 2 + 0.01, -0.01, bh * 0.75, -W * 0.3, W * 0.3, WHITE); m(-L * 0.2, L * 0.2, -0.012, 0.03, -W * 0.35, W * 0.35, WHITE); }
    if (k === 'bull') for (const [pu, pv, py] of [[0.1, W / 2, 0.15], [-0.18, -W / 2, 0.1], [0.22, W / 2, 0.06]]) m(pu - 0.04, pu + 0.03, py, py + 0.05, pv - 0.035, pv, PINK);
    if (k === 'yorkie') { m(-L / 2, L / 2, -0.07, 0.02, -W / 2 - 0.02, W / 2 + 0.02, DARK); m(L * 0.25, L / 2 + 0.02, -0.04, bh * 0.8, -W / 2 - 0.01, W / 2 + 0.01, TAN); }   // pelo comprido e peito caramelo
    if (k === 'pastor') m(-L * 0.45, L * 0.32, bh * 0.45, bh + 0.02, -W / 2 - 0.01, W / 2 + 0.01, hex('#1e1b19'));   // capa preta nas costas
    if (k === 'beagle') { m(-L * 0.42, L * 0.3, bh * 0.35, bh + 0.02, -W / 2 - 0.01, W / 2 + 0.01, hex('#7a4a2a')); m(-L * 0.5 - 0.01, -L * 0.3, bh * 0.4, bh * 0.9, -W / 2 + 0.03, W / 2 - 0.03, hex('#b9773d')); }   // manta marrom, traseiro caramelo
    if (k === 'yorkieRoupa') {   // roupinha azul com estampas rosa e cinza; traseiro marrom
      for (const [pu, pv, c] of [[0.1, W / 2, '#e2a6c4'], [-0.1, W / 2, '#9a9aa4'], [0.05, -W / 2, '#9a9aa4'], [-0.14, -W / 2, '#e2a6c4']]) m(pu - 0.04, pu + 0.04, 0.07, 0.14, pv < 0 ? pv : pv - 0.035, pv < 0 ? pv + 0.035 : pv, hex(c));
      m(-L * 0.2, L * 0.1, bh, bh + 0.03, -0.04, 0.04, hex('#e2a6c4'));
      m(-L / 2 - 0.01, -L * 0.3, -0.04, bh * 0.7, -W / 2 - 0.01, W / 2 + 0.01, TAN2);
    }
  }), at(0, yb, 0, vRx(0))]);
  // rabo (abana)
  { const wg = Math.sin(t * 14 + d.ph) * 0.6 * d.wag, up = k === 'pitbull' || k === 'bull' ? 0.5 : 1.1;
    const tl = k.startsWith('yorkie') ? 0.13 : 0.24, tw = k.startsWith('yorkie') ? 0.035 : 0.025, tc = k === 'yorkie' ? BODY : k === 'yorkieRoupa' ? TAN2 : k === 'beagle' ? hex('#7a4a2a') : k === 'pastor' ? hex('#3a2a1e') : BODY;
    out.push([dogVox(k + 'tail', m => { m(-tl, 0, -tw, tw, -tw, tw, tc);
      if (k === 'golden') m(-tl * 0.9, -0.03, -tw * 2.4, tw * 2.4, -tw * 2.2, tw * 2.2, hex('#e6b56a'));   // rabo peludo
      if (k === 'beagle') m(-tl * 1.1, -tl * 0.72, -tw * 1.2, tw * 1.2, -tw * 1.2, tw * 1.2, WHITE); }),   // ponta branca
      at(-L / 2 + 0.02, yb + bh * 0.8, 0, vMM(vRy(wg), vRx(-up)))]); }
  // cabeça (vira um pouco para quem olha)
  const sn = d.sniff ? 0.2 + Math.sin(t * 9) * 0.025 : 0;   // cheirando: cabeça baixa, focinho mexendo
  const hu = L / 2 - 0.02 + sn * 0.3, hy = yb + bh * 0.55 - sn;
  const H = { o: P(T, hu, hy, 0), ax: [0, 0, 0], ay: [0, 1, 0], az: [0, 0, 0] };
  { const ha = d.a + (d.look || 0); H.ax = [Math.cos(ha), 0, Math.sin(ha)]; H.az = [-Math.sin(ha), 0, Math.cos(ha)]; }
  { // auréola dourada flutuando em cima da cabeça
    const small = k.startsWith('yorkie'), up = { beagle: 0.36, pitbull: 0.46, bull: 0.46, labrador: 0.42, pastor: 0.5, golden: 0.43 }[k] || 0.38, R = small ? 0.085 : 0.12, GOLD = [255, 214, 90];
    const c = P(H, small ? 0.06 : 0.1, up + gorroAlto(small) + auSobe(d) + Math.sin(t * 2.4 + d.x) * 0.02, 0); d.hy = c[1]; d.hc = c;
    for (let i = 0; i < 14; i++) { const a0 = i / 14 * Math.PI * 2, a1 = (i + 1) / 14 * Math.PI * 2, p0 = [c[0] + Math.cos(a0) * R, c[1], c[2] + Math.sin(a0) * R], p1 = [c[0] + Math.cos(a1) * R, c[1], c[2] + Math.sin(a1) * R];
      beam(B, p0, p1, 0.016, GOLD, F_GLOW); }
  }
  d.cab = d.thump && !d.pet ? P(T, -L * 0.3, yb + bh, 0) : P(H, CAB_CAO[k][0], CAB_CAO[k][1], 0);
  const eyes = (m, u, y, vs) => {   // olho: 1 cubinho escuro saindo da cara (os dois espelhados); o brilho, menor que um cubinho, vem depois (olhoBrilho)
    const mv = (u0, u1, y0, y1, x0, x1, c) => m(u0 * DS, (u1 + 1) * DS, y0 * DS, (y1 + 1) * DS, -(x1 + 1) * DS, -x0 * DS, c);
    const ua = Math.round((u - 0.03) / DS), ub = Math.max(ua, Math.round((u + 0.035) / DS) - 1), yi = Math.round(y / DS), k = Math.max(0, Math.floor(vs / DS));
    for (const x0 of [k, -1 - k]) mv(ua, ub, yi, yi, x0, x0, EYE); EYEPOS = { ub, yi, xs: [k, -1 - k] }; };
  const smile = k === 'yorkieRoupa' && d.smile;
  const HK1 = k + 'head' + (smile ? 'S' : ''); EYEPOS = null;
  const head = dogVox(HK1, m => {
    if (k === 'beagle') {
      const CAR = hex('#c98a4a');
      m(-0.01, 0.17, 0.02, 0.22, -0.1, 0.1, CAR);                      // cabeça caramelo
      m(0.17, 0.3, 0.02, 0.12, -0.065, 0.065, WHITE);                  // focinho branco
      m(0.1, 0.18, 0.1, 0.22, -0.02, 0.02, WHITE);                     // listra branca na testa
      m(0.28, 0.315, 0.08, 0.125, -0.03, 0.03, NOSE);
      eyes(m, 0.18, 0.13, 0.055);
      for (const sv of [-1, 1]) m(-0.02, 0.09, -0.12, 0.19, sv > 0 ? 0.1 : -0.135, sv > 0 ? 0.135 : -0.1, hex('#8a5229'));   // orelhas compridas caídas
    } else if (k === 'labrador' || k === 'golden') {
      m(-0.01, 0.2, 0.02, 0.26, -0.12, 0.12, BODY);                    // cabeça larga
      m(0.2, 0.36, 0.02, 0.16, -0.085, 0.085, BODY);                   // focinho
      m(0.34, 0.385, 0.1, 0.16, -0.045, 0.045, hex('#5a3d2b'));        // nariz marrom
      m(0.24, 0.34, 0.0, 0.04, -0.06, 0.06, PINK);
      eyes(m, 0.21, 0.16, 0.065);
      for (const sv of [-1, 1]) m(0.0, 0.1, 0.05, 0.24, sv > 0 ? 0.12 : -0.155, sv > 0 ? 0.155 : -0.12, DARK);   // orelhas caídas
    } else if (k === 'pastor') {
      const BK = hex('#1e1b19');
      m(-0.01, 0.18, 0.03, 0.25, -0.1, 0.1, BODY);
      m(0.18, 0.4, 0.03, 0.15, -0.07, 0.07, BK);                       // focinho comprido escuro
      m(0.39, 0.425, 0.09, 0.15, -0.035, 0.035, NOSE);
      m(0.08, 0.19, 0.2, 0.26, -0.06, 0.06, BK);                       // máscara
      eyes(m, 0.19, 0.16, 0.06);
      for (const sv of [-1, 1]) { m(0.0, 0.09, 0.25, 0.44, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.28, 0.41, sv * 0.07 - 0.015, sv * 0.07 + 0.015, BK); }   // orelhas em pé
    } else if (k === 'pitbull') {
      m(0, 0.26, 0.02, 0.3, -0.15, 0.15, BODY);                        // cabeça larga
      m(0.24, 0.38, 0.03, 0.17, -0.11, 0.11, WHITE);                   // focinho branco
      m(0.1, 0.27, 0.17, 0.3, -0.04, 0.04, WHITE);                     // faixa branca na testa
      m(0.24, 0.36, 0.0, 0.06, -0.12, 0.12, PINK);                     // beiço rosado
      m(0.36, 0.395, 0.12, 0.18, -0.045, 0.045, NOSE);
      eyes(m, 0.27, 0.19, 0.075);
      for (const sv of [-1, 1]) m(0.04, 0.14, 0.24, 0.32, sv > 0 ? 0.12 : -0.19, sv > 0 ? 0.19 : -0.12, hex('#9a6534'));   // orelhas dobradas
    } else if (k === 'bull') {
      m(0, 0.2, 0.04, 0.27, -0.11, 0.11, BODY);                        // cabeça em ovo, longa
      m(0.2, 0.34, 0.03, 0.22, -0.085, 0.085, BODY);
      m(0.34, 0.42, 0.03, 0.15, -0.065, 0.065, BODY);
      m(0.41, 0.445, 0.08, 0.14, -0.035, 0.035, NOSE);
      m(0.3, 0.4, 0.0, 0.04, -0.07, 0.07, PINK);                       // boca aberta
      eyes(m, 0.24, 0.17, 0.07);
      for (const sv of [-1, 1]) { m(0.02, 0.09, 0.27, 0.42, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.29, 0.4, sv * 0.07 - 0.015, sv * 0.07 + 0.015, PINK); }   // orelhas em pé, rosadas por dentro
    } else {   // yorkshires: cabeça caramelo peluda, topete, orelhinhas, barba
      const HC = k === 'yorkie' ? TAN : TAN2;
      m(-0.02, 0.16, 0.02, 0.2, -0.09, 0.09, HC);
      m(0.0, 0.17, 0.17, 0.25, -0.1, 0.1, hex(k === 'yorkie' ? '#c27d3a' : '#b06c33'));   // topete
      m(0.14, 0.24, -0.02, 0.11, -0.055, 0.055, HC);                   // focinho com barba
      m(0.22, 0.255, 0.07, 0.11, -0.025, 0.025, NOSE);
      eyes(m, 0.17, 0.12, 0.045);
      for (const sv of [-1, 1]) m(0.0, 0.05, 0.22, 0.31, sv * 0.06 - 0.025, sv * 0.06 + 0.025, HC);
      if (k === 'yorkieRoupa' && smile) {   // sorriso: larga o brinquedo, boca em U com a linguinha de fora (alinhado aos cubinhos de 3,5 cm)
        const MTH = hex('#3a1e1e'), TNG = hex('#f07a8a');
        m(0.21, 0.245, 0.0, 0.035, -0.035, 0.07, MTH);                   // boca
        m(0.21, 0.245, 0.035, 0.07, 0.035, 0.07, MTH); m(0.21, 0.245, 0.035, 0.07, -0.035, 0.0, MTH);   // cantos levantados
        m(0.21, 0.28, -0.035, 0.0, 0.0, 0.035, TNG);                     // linguinha
      } else if (k === 'yorkieRoupa') m(0.2, 0.31, -0.03, 0.06, -0.06, 0.06, hex('#3fae5f'));   // brinquedo verde na boca
    }
  });
  if (EYEPOS) EYE_CACHE[HK1] = EYEPOS; { const F = at(hu, hy, 0, vRy(-(d.look || 0))); F.fino = eyeShine(HK1); out.push([head, F]); }
  if (NATAL.on || FESTA.id) natalGorroCao(B, d, t, T, hu, hy, vRy(-(d.look || 0)));
  vxDraw(B, Tv, out);
}
// ---------------- cães detalhados (padrão; ?caes=antigos mostra os de antes) ----------------
// Esqueleto de verdade: pescoço, tronco com peito fundo e barriga recolhida, pernas da frente em 3 partes (braço, antebraço, pata)
// e de trás em 3 partes (coxa, canela, metatarso com o jarrete para trás), resolvidas por IK de 2 ossos a partir de onde a pata pisa.
// Passo em 4 tempos (trás-esq, frente-esq, trás-dir, frente-dir), rabo em 3 gomos que abanam em onda, orelhas caídas que balançam.
const CAES2 = !/[?&]caes=antigos/.test(location.search);   // cães detalhados são o padrão; ?caes=antigos volta aos de antes
const DOG2 = {   // morfologia por raça: recolhido da barriga, peito, pescoço (ângulo/comprimento), rabo (ângulo/comprimento/grossura), costas caídas, orelha
  pitbull:     { tuck: 0.34, chest: 1.18, na: 0.5, nl: 0.05, tu: 0.25, tl: 0.22, tw: 0.03, slope: 0, ear: 'fold', mus: 1.25 },
  bull:        { tuck: 0.32, chest: 1.1, na: 0.55, nl: 0.06, tu: 0.2, tl: 0.22, tw: 0.026, slope: 0, ear: 'up', mus: 1.2 },
  beagle:      { tuck: 0.22, chest: 1.0, na: 0.6, nl: 0.05, tu: 1.15, tl: 0.24, tw: 0.024, slope: 0, ear: 'drop', mus: 1.0 },
  golden:      { tuck: 0.22, chest: 1.05, na: 0.65, nl: 0.07, tu: 0.45, tl: 0.32, tw: 0.03, slope: 0, ear: 'drop', mus: 1.05, feather: true },
  labrador:    { tuck: 0.16, chest: 1.1, na: 0.6, nl: 0.07, tu: 0.4, tl: 0.3, tw: 0.04, slope: 0, ear: 'drop', mus: 1.1 },
  pastor:      { tuck: 0.3, chest: 1.05, na: 0.7, nl: 0.09, tu: -0.35, tl: 0.36, tw: 0.035, slope: 0.07, ear: 'up', mus: 1.1 },
  yorkie:      { tuck: 0.1, chest: 1.0, na: 0.8, nl: 0.03, tu: 1.25, tl: 0.13, tw: 0.03, slope: 0, ear: 'up', mus: 0.9, skirt: true },
  yorkieRoupa: { tuck: 0.1, chest: 1.0, na: 0.8, nl: 0.03, tu: 1.25, tl: 0.13, tw: 0.03, slope: 0, ear: 'up', mus: 0.9 },
};
const rot2 = (a, u, y) => { const c = Math.cos(a), s = Math.sin(a); return [u * c - y * s, u * s + y * c]; };
const segAng = (du, dy) => Math.atan2(du, -dy);   // ângulo a partir de "reto para baixo" (+ = para a frente), como o vRx espera
function ikDog(bu, by, tu, ty, a, b, bend) {   // 2 ossos no plano (u, y): devolve o joelho; bend +1 = joelho para a frente, -1 = para trás
  let du = tu - bu, dy = ty - by, d = Math.hypot(du, dy); const dm = Math.max(Math.abs(a - b) + 1e-3, Math.min(a + b - 1e-3, d));
  if (d < 1e-6) { du = 0; dy = -1; d = 1; }
  const base = Math.atan2(dy, du), k = Math.acos(Math.max(-1, Math.min(1, (a * a + dm * dm - b * b) / (2 * a * dm)))), th = base + (bend > 0 ? k : -k);
  return [bu + Math.cos(th) * a, by + Math.sin(th) * a];
}
function buildDog2(B, d, t) {
  const D = DOGDEF[d.kind], M2 = DOG2[d.kind], k = d.kind, y0 = floorAt(d.x, d.z) + 0.02, T = frame(d.x, y0, d.z, d.a), Tv = scaleT(frame(d.x, y0, d.z, d.a), DS / VX);
  const { L, W, lh, bh } = D, BODY = hex(D.body), DARK = hex(D.dark);
  const TAN = hex('#b5702c'), TAN2 = hex('#a3612a'), WHITE = hex('#f3efe8'), PINK = hex('#e8a2a8'), NOSE = hex('#151313'), EYE = hex('#24150f'), SHINE = hex('#fdfcf7'), BLK = hex('#1e1b19');
  const at = (u, y, v, R) => ({ R, t: vMV(R, [0.5, 0, 0.5]).map((x, i) => x + [-v / DS, y / DS, u / DS][i]) });
  const out = [], walk = Math.min(1, (d.spd || 0) / 0.6), trot = Math.max(0, Math.min(1, ((d.spd || 0) - 0.9) / 0.6)), sit = d.sit ? 1 : 0;
  const lw = W * 0.17, mus = M2.mus;
  // ---- tronco: pivô no quadril; sentado o tronco levanta pela frente ----
  const pitch = sit ? 0.62 : -M2.slope * 0.5 + Math.sin(d.ph * 2) * 0.015 * walk, hipU = -L * 0.36, rideY = sit ? Math.max(0.02, lh * 0.12) : lh + Math.abs(Math.sin(d.ph)) * 0.012 * walk;
  const B2 = (u, y) => { const [ru, ry] = rot2(pitch, u - hipU, y); return [hipU + ru, rideY + ry]; };   // ponto do tronco → espaço do cão
  const legC = front => k === 'pitbull' ? [front ? WHITE : BODY, WHITE] : (k === 'bull' || k === 'beagle' || k === 'labrador' || k === 'golden') ? [BODY, shade(BODY, 0.9)] : [TAN, TAN2];
  const colAt = (f, yr, top) => {   // f: 0 traseiro → 1 frente; yr: 0 barriga → 1 costas
    if (yr < 0.12) return k === 'pitbull' ? WHITE : DARK;
    if (k === 'pitbull' && f > 0.68 && yr < 0.8) return WHITE;
    if (k === 'pastor' && yr > 0.5 && f > 0.06 && f < 0.82) return BLK;
    if (k === 'beagle') { if (yr > 0.38 && f > 0.06 && f < 0.82) return hex('#7a4a2a'); if (f < 0.12 && yr > 0.35) return hex('#b9773d'); }
    if (k === 'yorkie') return f > 0.72 && yr < 0.8 ? TAN : BODY;
    if (k === 'yorkieRoupa') { if (f < 0.16) return TAN2; if (yr > 0.45 && yr < 0.7 && ((Math.floor(f * 9) % 3) === 1)) return hex(f > 0.5 ? '#e2a6c4' : '#9a9aa4'); return BODY; }
    if (k === 'golden' && yr < 0.28) return hex('#e6b56a');
    return top ? shade(BODY, 1.05) : BODY;
  };
  out.push([dogVox(k + 'torso2', m => {   // fatias de 3,5 cm: peito fundo na frente, barriga recolhida atrás, garupa arredondada
    const n = Math.round(L / DS);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, u0 = -L / 2 + i * DS - hipU, u1 = u0 + DS;
      const end = Math.min(f, 1 - f) * n, rnd = end < 1 ? 0.75 : end < 2 ? 0.9 : 1;
      const top = bh * (0.92 + 0.08 * f) * (rnd < 1 ? 0.96 : 1) - M2.slope * (1 - f) * bh * 0.6;
      const bot = bh * M2.tuck * (1 - Math.min(1, Math.max(0, (f - 0.22) / 0.33))) + (1 - rnd) * bh * 0.3 - (M2.skirt ? 0.05 : 0);
      const hw = W / 2 * (0.86 + 0.14 * Math.min(1, f * 1.6)) * (f > 0.6 ? M2.chest : 1) * (rnd < 1 ? 0.85 : 1);
      const ny = Math.max(1, Math.round((top - bot) / DS));
      for (let j = 0; j < ny; j++) { const y0_ = bot + j * DS, yr = (j + 0.5) / ny, w = hw * (j === 0 || j === ny - 1 ? 0.86 : 1);
        m(u0, u1, y0_, y0_ + DS, -w, w, colAt(f, yr, j === ny - 1)); }
      if (M2.feather && f > 0.15 && f < 0.7) m(u0, u1, bot - 0.035, bot, -hw * 0.7, hw * 0.7, hex('#e6b56a'));   // franja do golden
    }
  }), at(hipU, rideY, 0, vRx(pitch))]);
  // ---- pernas ----
  const stance = 0.62 - 0.12 * trot, stride = Math.min(0.42 * L, L * (0.22 + 0.16 * (d.spd || 0))) * walk;   // passada cresce com a velocidade; no trote cada pata fica menos tempo no chão
  const legs = [   // [frente?, lado, defasagem do passo] — passo de 4 tempos; no trote as diagonais andam juntas
    [false, -1, 0], [true, -1, 0.25 + 0.25 * trot], [false, 1, 0.5], [true, 1, 0.75 + 0.25 * trot]];   // trote: frente-esq com trás-dir, frente-dir com trás-esq
  for (const [front, side, off] of legs) {
    const [c1, c2] = legC(front), Lf = front ? lh + bh * 0.5 : lh + bh * 0.55;
    const s1 = front ? Lf * 0.4 : Lf * 0.36, s2 = front ? Lf * 0.42 : Lf * 0.38, s3 = front ? Lf * 0.18 : Lf * 0.26;
    const [ju, jy] = B2(front ? L * 0.3 : -L * 0.34, front ? bh * 0.5 : bh * 0.58), lv = side * W * 0.3;
    // onde a pata pisa: no apoio desliza para trás; no balanço sobe e volta para a frente
    const ph = (((d.ph || 0) / (Math.PI * 2) + off) % 1 + 1) % 1; let fu, fy, lift = 0;
    const nu = (front ? L * 0.3 : -L * 0.34) + (front ? 0.02 : -0.01);
    if (ph < stance) { fu = nu + stride * (0.5 - ph / stance); fy = 0; }
    else { const s = (ph - stance) / (1 - stance); lift = Math.sin(Math.PI * s); fu = nu + stride * (-0.5 + s); fy = lift * lh * 0.28 * walk; }
    let pawA;
    if (d.thump && !front && side > 0) { fu = nu + Math.sin(t * 32) * 0.08; fy = 0.06 + Math.max(0, Math.sin(t * 32)) * 0.06; }   // beagle: pata de trás batendo no chão quando ganha carinho
    if (sit && !front) {   // sentado: metatarso deitado no chão, joelho dobrado para a frente
      const hu = ju + 0.02, hy = 0.035, [ku, ky] = ikDog(ju, jy, hu + s3 * 0.15, hy, s1, s2, 1);
      out.push([dogVox(k + 'thigh2', m => { m(-lw * 1.15 * mus, lw * 1.15 * mus, -s1, 0, -lw * 0.95, lw * 0.95, c1); m(-lw * 1.3 * mus, lw * 0.9 * mus, -s1 * 0.6, 0, -lw, lw, c1); }), at(ju, jy, lv, vRx(segAng(ku - ju, ky - jy)))]);
      out.push([dogVox(k + 'shank2', m => m(-lw * 0.75, lw * 0.75, -s2, 0, -lw * 0.8, lw * 0.8, c1)), at(ku, ky, lv, vRx(segAng(hu - ku, hy - ky)))]);
      out.push([dogVox(k + 'meta2', m => { m(-lw * 0.6, lw * 0.6, -s3, 0, -lw * 0.75, lw * 0.75, c2); m(-lw * 0.8, lw * 0.8, -s3 - 0.02, -s3 + 0.035, -lw * 0.85, lw * 0.85, c2); }), at(hu, hy, lv, vRx(Math.PI / 2))]);
      continue;
    }
    if (front) {
      pawA = ph < stance ? 0.05 : -1.1 * lift;   // punho dobra para trás no balanço
      const wu = fu - Math.sin(pawA) * s3, wy = fy + Math.cos(pawA) * s3 + 0.02, [eu, ey] = ikDog(ju, jy, wu, wy, s1, s2, -1);   // cotovelo para trás
      out.push([dogVox(k + 'arm2', m => { m(-lw * 1.1 * mus, lw * 1.25 * mus, -s1, 0.02, -lw * 0.9, lw * 0.9, c1); }), at(ju, jy, lv, vRx(segAng(eu - ju, ey - jy)))]);
      out.push([dogVox(k + 'fore2', m => { m(-lw * 0.8, lw * 0.85, -s2, 0, -lw * 0.82, lw * 0.82, c1); }), at(eu, ey, lv, vRx(segAng(wu - eu, wy - ey)))]);
      out.push([dogVox(k + 'fpaw2', m => { m(-lw * 0.7, lw * 0.7, -s3, 0, -lw * 0.8, lw * 0.8, c2); m(-lw * 0.6, lw * 1.25, -s3 - 0.01, -s3 + 0.035, -lw * 0.9, lw * 0.9, c2); }), at(wu, wy, lv, vRx(pawA))]);
    } else {
      pawA = ph < stance ? 0.28 : 0.28 - 0.9 * lift;   // jarrete para trás (metatarso desce para a frente); dobra no balanço
      const hu = fu - Math.sin(pawA) * s3, hy = fy + Math.cos(pawA) * s3 + 0.02, [ku, ky] = ikDog(ju, jy, hu, hy, s1, s2, 1);   // joelho para a frente
      out.push([dogVox(k + 'thigh2', m => { m(-lw * 1.15 * mus, lw * 1.15 * mus, -s1, 0, -lw * 0.95, lw * 0.95, c1); m(-lw * 1.3 * mus, lw * 0.9 * mus, -s1 * 0.6, 0, -lw, lw, c1); }), at(ju, jy, lv, vRx(segAng(ku - ju, ky - jy)))]);
      out.push([dogVox(k + 'shank2', m => m(-lw * 0.75, lw * 0.75, -s2, 0, -lw * 0.8, lw * 0.8, c1)), at(ku, ky, lv, vRx(segAng(hu - ku, hy - ky)))]);
      out.push([dogVox(k + 'meta2', m => { m(-lw * 0.6, lw * 0.6, -s3, 0, -lw * 0.75, lw * 0.75, c2); m(-lw * 0.6, lw * 1.2, -s3 - 0.01, -s3 + 0.035, -lw * 0.85, lw * 0.85, c2); }), at(hu, hy, lv, vRx(pawA))]);
    }
  }
  // ---- rabo: 3 gomos, o aceno passa de um para o outro como uma onda ----
  { let [tu, ty] = B2(-L / 2 + 0.03, bh * 0.82), tv = 0, upA = M2.tu + (sit ? -0.6 : 0);
    const n = 3, sl = M2.tl / n, wagA = (d.wag || 0) * 0.55, tc = k === 'yorkie' ? BODY : k === 'yorkieRoupa' ? TAN2 : k === 'beagle' ? hex('#7a4a2a') : k === 'pastor' ? hex('#3a2a1e') : BODY;
    for (let i = 0; i < n; i++) {
      const wg = Math.sin(t * 14 + (d.ph || 0) - i * 0.9) * wagA * (0.6 + i * 0.3), R = vMM(vRy(wg), vRx(-upA)), tw = M2.tw * (1 - i * 0.22) * (k === 'labrador' && i === 0 ? 1.3 : 1);
      const last = i === n - 1;
      out.push([dogVox(k + 'tail2_' + i, m => { m(-sl - 0.004, 0, -tw, tw, -tw, tw, last && k === 'beagle' ? WHITE : tc);
        if (k === 'golden' || k === 'pastor') m(-sl, -0.005, -tw * (k === 'golden' ? 2.2 : 1.5), tw * 0.4, -tw * 1.3, tw * 1.3, k === 'golden' ? hex('#e6b56a') : hex('#3a2a1e')); }), at(tu, ty, tv, R)]);
      const e = vMV(R, [0, 0, -sl]); tu += e[2]; ty += e[1]; tv += -e[0];
      upA += k === 'pastor' ? 0.45 : k === 'yorkie' || k === 'yorkieRoupa' ? 0.5 : k === 'beagle' ? 0.1 : -0.12;   // curvatura do rabo
    }
  }
  // ---- pescoço e cabeça ----
  const sn = d.sniff ? 0.35 + Math.sin(t * 9) * 0.04 : 0, nod = Math.sin((d.ph || 0) * 2) * 0.04 * walk;
  const [nu0, ny0] = B2(L / 2 - 0.09, bh * 0.5), na = M2.na - sn - nod + (sit ? -0.35 : 0), nl = M2.nl + 0.08;
  out.push([dogVox(k + 'neck2', m => { const nw = W * 0.3 * M2.chest; m(-0.09, 0.08, -0.04, nl + 0.02, -nw, nw, k === 'pitbull' ? WHITE : k === 'yorkie' ? TAN : k === 'pastor' ? shade(BODY, 0.95) : BODY); }),
    at(nu0, ny0, 0, vRx(-(Math.PI / 2 - na)))]);   // o pescoço sobe inclinado para a frente
  const hu = nu0 + Math.cos(na) * nl - 0.05, hy = ny0 + Math.sin(na) * nl - 0.12;
  const look = d.look || 0, H = { o: P(T, hu, hy, 0) };
  { const ha = d.a + look; H.ax = [Math.cos(ha), 0, Math.sin(ha)]; H.ay = [0, 1, 0]; H.az = [-Math.sin(ha), 0, Math.cos(ha)]; }
  { const small = k.startsWith('yorkie'), up = { beagle: 0.36, pitbull: 0.46, bull: 0.46, labrador: 0.42, pastor: 0.5, golden: 0.43 }[k] || 0.38, R = small ? 0.085 : 0.12, GOLD = [255, 214, 90];
    const c = P(H, small ? 0.06 : 0.1, up + gorroAlto(small) + auSobe(d) + Math.sin(t * 2.4 + d.x) * 0.02, 0); d.hy = c[1]; d.hc = c;
    for (let i = 0; i < 14; i++) { const a0 = i / 14 * Math.PI * 2, a1 = (i + 1) / 14 * Math.PI * 2; beam(B, [c[0] + Math.cos(a0) * R, c[1], c[2] + Math.sin(a0) * R], [c[0] + Math.cos(a1) * R, c[1], c[2] + Math.sin(a1) * R], 0.016, GOLD, F_GLOW); } }
  d.cab = d.thump && !d.pet ? P(T, -L * 0.3, rideY + bh + 0.01, 0) : P(H, CAB_CAO[k][0] - (NATAL.on || FESTA.id ? 0.07 : 0), CAB_CAO[k][1] - (NATAL.on || FESTA.id ? 0.03 : 0), 0);   // onde a mão encosta no carinho (17a)
  const hp = -sn * 0.6, HR = vMM(vRy(-look), vRx(hp)), pant = !walk && !d.sniff && !sit ? 0 : 0;
  const eyes = (m, u, y, vs) => {   // olho: 1 cubinho escuro saindo da cara (os dois espelhados); o brilho, menor que um cubinho, vem depois (olhoBrilho)
    const mv = (u0, u1, y0, y1, x0, x1, c) => m(u0 * DS, (u1 + 1) * DS, y0 * DS, (y1 + 1) * DS, -(x1 + 1) * DS, -x0 * DS, c);
    const ua = Math.round((u - 0.03) / DS), ub = Math.max(ua, Math.round((u + 0.035) / DS) - 1), yi = Math.round(y / DS), k = Math.max(0, Math.floor(vs / DS));
    for (const x0 of [k, -1 - k]) mv(ua, ub, yi, yi, x0, x0, EYE); EYEPOS = { ub, yi, xs: [k, -1 - k] }; };
  const HK = k + 'head2' + (k === 'yorkieRoupa' && d.smile ? 'S' : ''); EYEPOS = null;
  const headRuns = dogVox(HK, m => {   // mesma cara dos cães de hoje, com testa (stop) e bochecha; orelhas caídas saem à parte para balançar
    if (k === 'beagle') { const CAR = hex('#c98a4a'); m(-0.01, 0.17, 0.02, 0.22, -0.1, 0.1, CAR); m(0.03, 0.15, 0.2, 0.24, -0.07, 0.07, CAR); m(0.17, 0.3, 0.02, 0.12, -0.065, 0.065, WHITE); m(0.1, 0.18, 0.1, 0.24, -0.02, 0.02, WHITE); m(0.28, 0.315, 0.08, 0.125, -0.03, 0.03, NOSE); m(0.18, 0.28, -0.01, 0.03, -0.055, 0.055, WHITE); eyes(m, 0.18, 0.13, 0.055); }
    else if (k === 'labrador' || k === 'golden') { m(-0.01, 0.2, 0.02, 0.26, -0.12, 0.12, BODY); m(0.03, 0.17, 0.24, 0.28, -0.09, 0.09, BODY); m(0.2, 0.36, 0.02, 0.16, -0.085, 0.085, BODY); m(0.34, 0.385, 0.1, 0.16, -0.045, 0.045, hex('#5a3d2b')); m(0.24, 0.34, 0.0, 0.04, -0.06, 0.06, PINK); eyes(m, 0.21, 0.16, 0.065); }
    else if (k === 'pastor') { m(-0.01, 0.18, 0.03, 0.25, -0.1, 0.1, BODY); m(0.18, 0.4, 0.03, 0.15, -0.07, 0.07, BLK); m(0.39, 0.425, 0.09, 0.15, -0.035, 0.035, NOSE); m(0.08, 0.19, 0.2, 0.26, -0.06, 0.06, BLK); eyes(m, 0.19, 0.16, 0.06);
      for (const sv of [-1, 1]) { m(0.0, 0.09, 0.25, 0.44, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.28, 0.41, sv * 0.07 - 0.015, sv * 0.07 + 0.015, BLK); } }
    else if (k === 'pitbull') { m(0, 0.26, 0.02, 0.3, -0.15, 0.15, BODY); m(-0.02, 0.1, 0.04, 0.22, -0.17, 0.17, BODY); m(0.24, 0.38, 0.03, 0.17, -0.11, 0.11, WHITE); m(0.1, 0.27, 0.17, 0.3, -0.04, 0.04, WHITE); m(0.24, 0.36, 0.0, 0.06, -0.12, 0.12, PINK); m(0.36, 0.395, 0.12, 0.18, -0.045, 0.045, NOSE); eyes(m, 0.27, 0.19, 0.075); }
    else if (k === 'bull') { m(0, 0.2, 0.04, 0.27, -0.11, 0.11, BODY); m(0.2, 0.34, 0.03, 0.22, -0.085, 0.085, BODY); m(0.34, 0.42, 0.03, 0.15, -0.065, 0.065, BODY); m(0.41, 0.445, 0.08, 0.14, -0.035, 0.035, NOSE); m(0.3, 0.4, 0.0, 0.04, -0.07, 0.07, PINK); eyes(m, 0.24, 0.17, 0.07);
      for (const sv of [-1, 1]) { m(0.02, 0.09, 0.27, 0.42, sv * 0.07 - 0.03, sv * 0.07 + 0.03, BODY); m(0.06, 0.1, 0.29, 0.4, sv * 0.07 - 0.015, sv * 0.07 + 0.015, PINK); } }
    else { const HC = k === 'yorkie' ? TAN : TAN2; m(-0.02, 0.16, 0.02, 0.2, -0.09, 0.09, HC); m(0.0, 0.17, 0.17, 0.25, -0.1, 0.1, hex(k === 'yorkie' ? '#c27d3a' : '#b06c33')); m(0.14, 0.24, -0.02, 0.11, -0.055, 0.055, HC); m(0.22, 0.255, 0.07, 0.11, -0.025, 0.025, NOSE); eyes(m, 0.17, 0.12, 0.045);
      for (const sv of [-1, 1]) m(0.0, 0.05, 0.22, 0.31, sv * 0.06 - 0.025, sv * 0.06 + 0.025, HC);
      if (k === 'yorkieRoupa' && d.smile) { const MTH = hex('#3a1e1e'), TNG = hex('#f07a8a'); m(0.21, 0.245, 0.0, 0.035, -0.035, 0.07, MTH); m(0.21, 0.245, 0.035, 0.07, 0.035, 0.07, MTH); m(0.21, 0.245, 0.035, 0.07, -0.035, 0.0, MTH); m(0.21, 0.28, -0.035, 0.0, 0.0, 0.035, TNG); }
      else if (k === 'yorkieRoupa') m(0.2, 0.31, -0.03, 0.06, -0.06, 0.06, hex('#3fae5f')); }
  }); if (EYEPOS) EYE_CACHE[HK] = EYEPOS; { const F = at(hu, hy, 0, HR); F.fino = eyeShine(HK); out.push([headRuns, F]); }
  if (M2.ear === 'drop' || M2.ear === 'fold') {   // orelhas soltas: balançam com o passo e com a cabeça virando
    const EC = k === 'beagle' ? hex('#8a5229') : k === 'pitbull' ? hex('#9a6534') : DARK, flop = Math.sin((d.ph || 0) * 2 + 0.6) * 0.18 * walk + Math.sin(t * 3 + d.x) * 0.03;
    for (const sv of [-1, 1]) {
      const eo = k === 'beagle' ? [0.0, 0.2, 0.115] : k === 'pitbull' ? [0.06, 0.3, 0.14] : [-0.01, 0.25, 0.135], len = k === 'beagle' ? 0.25 : k === 'pitbull' ? 0.07 : 0.19;
      const p = vMV(HR, [-sv * eo[2], eo[1], eo[0]]);   // ponto da orelha na cabeça (voxel: x = -v, y, z = u)
      out.push([dogVox(k + 'ear2', m => m(-0.045, 0.045, -len, 0, -0.018, 0.018, EC)), at(hu + p[2], hy + p[1], -p[0], vMM(HR, vMM(vRz(-sv * (0.12 + Math.abs(flop) * 0.6)), vRx(flop))))]);
    }
  }
  if (NATAL.on || FESTA.id) natalGorroCao(B, d, t, T, hu, hy, HR);   // gorro de Papai Noel (24a)
  vxDraw(B, Tv, out);
}
