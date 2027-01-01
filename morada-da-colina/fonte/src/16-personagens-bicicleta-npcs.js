// ---- emotes rápidos: acenar, rir, dançar ----
const EMOTES = { acenar: { ic: '👋', d: 3.2, d3: 3.6 }, salve: { ic: '🖕', d: 3.0 }, rir: { ic: '😂 kkkk', d: 2.8, d3: 4.4 }, dancar: { ic: '💃🎶', d: 5.5 }, cesta2: { ic: '🏀 +2', d: 2.2, d3: 3.0, a3: 'comemorar' }, cesta3: { ic: '🏀 +3!', d: 2.6, d3: 3.0, a3: 'comemorar' }, gol: { ic: '⚽ GOOOL!', d: 2.8, d3: 3.0, a3: 'comemorar' },
  chute: { ic: '', d: 0.6, mov: 1, s3: 1 }, arremesso: { ic: '', d: 2.2, mov: 1, s3: 1 } };   // chute: só a animação do 3D (sem balão), vale andando/correndo   // a3: animação do 3D com outro nome
function emoteOf(p) {
  if (p.bp && !p.car && !p.sit && !(p.em && EMOTES[p.em] && performance.now() - (p.emT || 0) < EMOTES[p.em].d * 1000)) return { k: 'bp_' + p.bp, t: performance.now() / 1000, f: 1, ph: p.bph };   // segurando a bola de basquete
  if (!p.em || !EMOTES[p.em] || p.car || p.sit) return null;
  const t = (performance.now() - (p.emT || 0)) / 1000, d = (BASE_OF_3D[charOf(p)] && EMOTES[p.em].d3) || EMOTES[p.em].d;   // d3: o 3D tem animação mais longa
  if (EMOTES[p.em].s3 && !BASE_OF_3D[charOf(p)]) return null;
  if (t < 0 || t > d || ((p.speed || 0) > 1.2 && !EMOTES[p.em].mov)) return null;
  return { k: p.em, t, f: Math.max(0, Math.min(1, t * 5, (d - t) * 4)) };
}
function emoteRoot(E, root) {
  if (!E) return; const t = E.t, f = E.f;
  if (E.k === 'dancar') { root.R = vMM(root.R, vMM(vRy(Math.sin(t * 4) * 0.55 * f), vRz(Math.sin(t * 8) * 0.08 * f))); root.t[1] += Math.abs(Math.sin(t * 8)) * 0.9 * f; root.t[0] += Math.sin(t * 4) * 0.5 * f; }
  if (E.k === 'rir') { root.R = vMM(root.R, vRx((0.2 + 0.07 * Math.sin(t * 28)) * f)); root.t[1] += Math.abs(Math.sin(t * 14)) * 0.25 * f; }
}
const salveTranco = t => { const g = (c, l) => Math.exp(-Math.pow((t - c) / l, 2)); return g(0.42, 0.11) + 0.75 * g(1.15, 0.1) + 0.6 * g(1.45, 0.1); };   // os trancos do braço no gesto do dedo do meio
function emoteArm(E, sd, sw, el) {   // devolve [sw, el, rz extra]
  if (!E) return [sw, el, 0]; const t = E.t, f = E.f, L = (a, b) => a + (b - a) * f;
  if (E.k === 'acenar') return sd < 0 ? [L(sw, 2.75), L(el, 0.35 + 0.45 * Math.sin(t * 11)), sd * 0.35 * f] : [sw, el, 0];
  if (E.k === 'salve') return sd < 0 ? [L(sw, 1.3 + 0.2 * salveTranco(t) + 0.02 * Math.sin(t * 3)), L(el, 1.55 - 0.16 * salveTranco(t) + 0.02 * Math.sin(t * 4.3)), sd * 0.5 * f] : [sw, el, 0];   // braço para a frente, antebraço em pé, dedo do meio levantado
  if (E.k === 'bronca') return sd < 0 ? [L(sw, 1.5), L(el, 0.3 + 0.35 * Math.abs(Math.sin(t * 9))), sd * 0.12 * f] : [L(sw, 0.3), L(el, 1.95), sd * 0.95 * f];   // NPC ofendido: dedo apontando e sacudindo, a outra mão na cintura
  if (E.k === 'rir') return [L(sw, 0.55), L(el, 1.75), -sd * 0.1 * f];
  if (E.k === 'dancar') return [L(sw, 2.3 + 0.6 * Math.sin(t * 8 + (sd > 0 ? Math.PI : 0))), L(el, 0.9), sd * 0.4 * f];
  if (E.k === 'gol' || E.k === 'cesta2' || E.k === 'cesta3') return [L(sw, 2.85 + 0.15 * Math.sin(t * 9 + sd)), L(el, 0.25), sd * 0.3 * f];   // braços para cima comemorando
  if (E.k === 'bp_d') return sd < 0 ? [0.55 + 0.1 * (E.ph ?? 1), 0.55 + 0.6 * (E.ph ?? Math.abs(Math.sin(t * 7))), 0] : [sw, el, 0];      // quicando a bola
  if (E.k === 'bp_h') return [2.7, 1.5, -sd * 0.15];                                                         // bola acima da cabeça, pronto para arremessar
  return [sw, el, 0];
}
// mão do gesto SALVE (como na foto): costas da mão para a frente, dedo do meio em pé, indicador e anelar dobrados (nós aparecendo),
// mindinho dobrado mais baixo e o polegar aberto para fora. Cubinhos com metade do tamanho, presos no fim do antebraço.
function salveHand(out, FA, SK) {
  const S2 = shade(SK, 0.85), NAIL = [Math.min(255, SK[0] + 30), Math.min(255, SK[1] + 18), Math.min(255, SK[2] + 18)];
  const part = vxPart('salve' + SK.join('.'), b => {
    b(-1, 2, -3, -1, -1, 0, SK);                        // palma / costas da mão
    b(0, 0, -8, -4, -1, -1, SK); b(0, 0, -8, -8, 0, 0, NAIL); b(0, 0, -7, -4, 0, 0, S2);   // dedo do meio em pé
    b(-1, -1, -4, -4, -1, 0, S2); b(1, 1, -4, -4, -1, 0, S2); b(2, 2, -4, -4, 0, 0, S2);   // indicador, anelar e mindinho dobrados
    b(-2, -2, -2, -1, -1, 0, SK); b(-3, -3, -3, -2, -1, -1, SK); b(-4, -4, -3, -3, -1, -1, SK);   // polegar aberto para fora, levemente para cima
  });
  const R = vMM(FA.R, vRy(0)).map(v => v * 0.5), t = vMV(FA.R, [-0.25, -4.1, -0.25]).map((x, i) => x + FA.t[i]);   // gira a mão: costas viradas para a frente
  out.push([part, { R, t }]);
}
function vxHash(s) { let h = 7; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function buildPlayerVox(B, p, look, sk, SKN) {
  if (BASE_OF_3D[sk]) { const m = m3dGet(sk); if (m.ok) return rigVox(B, p, m.PT, 5.5); m.load();   // versão 3D ainda baixando: fica invisível uns segundos
    if (!m.err && performance.now() - (m.t0 || (m.t0 = performance.now())) < 6000) return;   // (antes aparecia o de cubinhos por um instante); sem internet, depois disso, aparece o de cubinhos
    sk = BASE_OF_3D[sk]; }
  const SH = look.shirt, SH2 = shade(SH, 0.8), JE = SHORTS, JE2 = shade(SHORTS, 0.82), SK2 = shade(SKN, 0.85), HR = HAIR, WH = hex('#ffffff'), PU = hex('#1a1a1a'), BR = shade(HAIR, 0.8), MO = hex('#6a3424');
  const style = sk === 'carlos' || sk === 'kiko' ? 0 : vxHash(p === player ? player.n : p.n) % 3, F = sk === 'kiko' ? 4 : 0, kS = SKN.join('.') + '|' + SH.join('.');
  const LS = hex('#cf9c78'), LS2 = hex('#b9876a'), LSH = hex('#3d4148'), LSH2 = hex('#2c2f35'), INK = hex('#4a4440'), INK2 = hex('#665c55');   // Lucas: pele, short cinza-chumbo, tinta das tatuagens
  if (sk === 'lucas') return buildLucasVox(B, p, SKN, LS, LS2, LSH, LSH2, INK, INK2);
  if (sk === 'camila') return buildCamilaVox(B, p);
  const pelvis = vxPart('pel' + (sk === 'manoel' ? 'M' : ''), (b, put) => { b(-3, 3, 0, 1, -1, 1, JE); b(-3, 3, 2, 2, -1, 1, x => x === 0 ? hex('#c9b46a') : hex('#3b2a1e'));
    if (sk === 'manoel') { b(0, 0, 0, 0, 2, 3, hex('#efe6d2')); b(-1, 1, -1, 1, 4, 4, hex('#d23a2e')); b(-1, 1, 0, 0, 5, 5, hex('#d23a2e')); put(-1, 1, 5, WH); put(1, -1, 5, WH); put(0, 0, 5, WH); } });
  const torso = sk === 'manoel' ? vxPart('torManoel' + SKN.join('.'), (b, put) => { const BK = hex('#1c1c1f'), BK2 = hex('#141416'), LF = hex('#3fae3a'), LF2 = hex('#2f8a2c');
    b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? BK2 : BK); b(-1, 1, 6, 6, 1, 1, SKN); put(0, 5, 1, SKN); b(-1, 1, 7, 7, -1, 1, SKN);
    const leaf = ['...X...', 'X.XXX.X', '.XXXXX.', '..XXX..', '...X...'];   // folha estampada no peito
    leaf.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === 'X') put(j - 3, 5 - i, 1, i === 4 ? LF2 : LF); }));
  }) : vxPart('tor' + kS, (b, put) => { b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? SH2 : SH); b(-1, 1, 6, 6, 1, 1, SKN); put(0, 5, 1, SKN); b(-1, 1, 7, 7, -1, 1, SKN); });
  const head = sk === 'biblia' ? vxPart('hdBruno3', (b, put) => {   // Bruno: pele morena, cabelo escuro bagunçado com franja, bigode fino e cavanhaque no queixo, lábios grossos entreabertos
    const BS = hex('#b98563'), BS2 = hex('#a3714f'), BD = hex('#3a2a20'), HB = hex('#221a14'), HB2 = hex('#33271e');
    b(-3, 3, 0, 7, -3, 3, BS); b(-4, -4, 1, 4, -2, 2, BS); b(4, 4, 1, 4, -2, 2, BS); b(-2, 2, -1, -1, -2, 2, BS);   // rosto arredondado
    b(-1, 1, -2, -2, 0, 2, BS);   // cavanhaque no queixo
                         // bigode fino caindo nos cantos
    b(-1, 1, 1, 1, 3, 3, hex('#a8665d')); b(-1, 1, 0, 0, 3, 3, hex('#b97c70')); put(0, 0, 4, hex('#c48a7e')); put(0, 1, 3, hex('#5a3029'));   // lábios grossos entreabertos
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#2a1a12')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#eadfd4')); b(ex, ex + 1, 5, 5, 3, 3, BS2); b(ex, ex + 1, 6, 6, 3, 3, HB2); }   // olhos escuros com pálpebra pesada
    b(-1, 1, 3, 3, 4, 4, BS); put(0, 4, 4, BS); put(-1, 3, 5, BS2); put(1, 3, 5, BS2);   // nariz largo
    // cabelo escuro volumoso e bagunçado, franja grossa caindo na testa, laterais por cima das orelhas
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 4; z++) for (let y = 6; y <= 11; y++) { const d = x * x / 26 + (z + 0.5) * (z + 0.5) / 22 + (y - 7.5) * (y - 7.5) / 9; if (d < 1.05 && !(z >= 3 && y < 7) && ((x * 5 + y * 7 + z * 3) % 6 !== 0 || d < 0.75)) put(x, y, z, (x + y + z) % 3 ? HB : HB2); }
    b(-4, -4, 2, 6, -4, 1, HB); b(4, 4, 2, 6, -4, 1, HB); b(-3, 3, 1, 6, -4, -4, HB);
    for (const [x, y] of [[-3, 6], [-2, 6], [-1, 6], [1, 6], [2, 6], [3, 6], [-2, 5], [2, 5], [3, 5]]) put(x, y, 4, HB);   // franja
    }) : sk === 'manoel' ? vxPart('hdManoel', (b, put) => {   // Manoel: rosto largo, olhos apertados de sorriso, sorrisão com dentes, barba rala, cabelo curto penteado para trás
    const MS = hex('#d8ab92'), MS2 = hex('#c39479'), BEARD = hex('#8a6e5e'), HB = hex('#2b211b'), HB2 = hex('#3d3027');
    b(-3, 3, 0, 7, -3, 3, MS); b(-4, -4, 0, 5, -2, 2, MS); b(4, 4, 0, 5, -2, 2, MS);    // rosto largo
    b(-3, 3, -1, -1, -2, 2, MS); b(-5, -5, 2, 4, -1, 0, MS2); b(5, 5, 2, 4, -1, 0, MS2);
    b(-3, 3, -1, -1, 1, 3, BEARD); b(-4, -4, -1, 1, 0, 2, BEARD); b(4, 4, -1, 1, 0, 2, BEARD); b(-2, 2, 0, 0, 3, 3, BEARD); put(-1, 2, 3, BEARD); put(1, 2, 3, BEARD);   // barba rala
    for (const ex of [-2, 1]) { b(ex, ex + 1, 4, 4, 3, 3, hex('#3a2a22')); b(ex, ex + 1, 3, 3, 3, 3, MS2); b(ex - (ex < 0 ? 1 : 0), ex + 1 + (ex > 0 ? 1 : 0), 5, 5, 3, 3, HB); }   // olhos apertados + sobrancelhas grossas
    b(-1, 1, 3, 3, 4, 4, MS); put(0, 4, 4, MS); b(-1, 1, 2, 2, 4, 4, MS2);               // nariz largo
    b(-2, 2, 1, 1, 3, 3, hex('#f0ebe0')); put(-3, 1, 3, hex('#b77a6d')); put(3, 2, 3, hex('#b77a6d')); b(-2, 2, 2, 2, 3, 3, hex('#b77a6d'));   // sorrisão com dentes (um canto mais alto)
    // cabelo curto penteado para trás, entradas nas têmporas
    b(-3, 3, 8, 8, -3, 3, HB); b(-2, 2, 9, 9, -3, 2, HB2); b(-1, 3, 7, 7, 3, 3, HB); b(-2, 3, 8, 8, 4, 4, HB);
    b(-4, -4, 5, 8, -3, 0, HB); b(4, 4, 5, 8, -3, 0, HB); b(-3, 3, 3, 8, -4, -4, HB);
  }) : sk === 'miguel' ? vxPart('hdMiguel', (b, put) => {   // Miguel: rosto largo, barba rala, sobrancelhas grossas, olhos claros com o esquerdo (da foto) caído, cabelo curto degradê
    const MS = hex('#c99878'), MS2 = hex('#b48467'), BEARD = hex('#8f6d58'), HB = hex('#2a201a'), HB2 = hex('#4a3a30'), EY = hex('#2a1a12');
    b(-3, 3, 0, 7, -3, 3, MS); b(-4, -4, 1, 4, -2, 2, MS); b(4, 4, 1, 4, -2, 2, MS);    // rosto largo, bochechas cheias
    b(-3, 3, -1, -1, -2, 2, MS); b(-5, -5, 2, 4, -1, 0, MS2); b(5, 5, 2, 4, -1, 0, MS2);   // queixo largo + orelhas
    b(-3, 3, -1, 0, 3, 3, BEARD); b(-4, -4, 0, 2, 1, 2, BEARD); b(4, 4, 0, 2, 1, 2, BEARD); b(-3, 3, -1, -1, 1, 2, BEARD);   // barba rala no queixo e mandíbula
    b(-1, 1, 2, 2, 3, 3, BEARD);                                                          // bigode ralo
    // olhos: o da direita de quem olha (lado esquerdo dele) mais caído e meio fechado
    put(-2, 4, 3, hex('#efe6dc')); put(-1, 4, 3, EY); b(-2, -1, 5, 5, 3, 3, MS2);
    put(1, 3, 3, EY); put(2, 3, 3, hex('#efe6dc')); b(1, 2, 4, 5, 3, 3, MS2);
    b(-3, -1, 6, 6, 3, 3, HB); b(1, 3, 6, 6, 3, 3, HB);                                   // sobrancelhas grossas
    b(-1, 1, 3, 3, 4, 4, MS); put(0, 4, 4, MS); b(-1, 1, 2, 2, 4, 4, MS2);               // nariz largo
    b(-1, 1, 1, 1, 3, 3, hex('#a8706a'));                                                 // lábios cheios fechados
    // cabelo curto: um pouco mais alto em cima, degradê nas laterais
    // cabelo crespo curtinho em cima (bolinhas de cacho), degradê baixo nas laterais e nuca, contorno reto na testa
    const FADE = hex('#7a6252'), FADE2 = hex('#5a463a');
    b(-3, 3, 8, 8, -3, 3, HB); b(-3, 3, 7, 7, 3, 3, HB);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if ((x * 5 + z * 3 + 7) % 3) put(x, 9, z, (x + z) % 2 ? HB : hex('#1d1612'));   // textura de cachos
    for (const [x, z] of [[-2, -2], [0, 1], [2, -1], [-1, 3], [1, -3], [3, 2]]) put(x, 10, z, HB);
    b(-4, -4, 7, 8, -3, 2, HB); b(4, 4, 7, 8, -3, 2, HB); b(-3, 3, 7, 8, -4, -4, HB);
    b(-4, -4, 5, 6, -3, 1, FADE2); b(4, 4, 5, 6, -3, 1, FADE2); b(-3, 3, 5, 6, -4, -4, FADE2);   // degradê
    b(-4, -4, 3, 4, -3, 0, FADE); b(4, 4, 3, 4, -3, 0, FADE); b(-3, 3, 2, 4, -4, -4, FADE);
  }) : sk === 'carlos' ? vxPart('hdCarlos', (b, put) => {   // Carlos: rosto redondo e cheio, orelhas de abano, olhos meio fechados, sobrancelhas grossas, franja bagunçada caída na testa
    const CS = hex('#d9a684'), CS2 = hex('#c48f6d'), EAR = hex('#d98a72'), HB = hex('#3b2a20'), HB2 = hex('#4e3828');
    b(-3, 3, 0, 7, -3, 3, CS); b(-4, -4, 1, 4, -2, 2, CS); b(4, 4, 1, 4, -2, 2, CS);   // bochechas cheias
    b(-2, 2, -1, -1, -2, 2, CS);                                                        // queixo redondo
    b(-5, -5, 2, 5, -1, 0, EAR); b(5, 5, 2, 5, -1, 0, EAR); put(-5, 3, 1, EAR); put(5, 3, 1, EAR);   // orelhas de abano
    for (const ex of [-2, 1]) { b(ex, ex + 1, 4, 4, 3, 3, CS2); put(ex + (ex < 0 ? 0 : 1), 3, 3, PU); put(ex + (ex < 0 ? 1 : 0), 3, 3, hex('#f1e7dc'));   // olhos meio fechados (pálpebra pesada)
      b(ex - (ex < 0 ? 1 : 0), ex + 1 + (ex > 0 ? 1 : 0), 5, 5, 3, 3, HB); }              // sobrancelhas grossas e retas
    b(-1, 1, 2, 2, 4, 4, CS2); put(0, 3, 4, CS); put(-1, 2, 3, CS2); put(1, 2, 3, CS2); // nariz largo
    b(-1, 1, 1, 1, 3, 3, hex('#b97568')); put(2, 1, 3, CS2);                           // lábios fechados, sorrisinho de lado
    // cabelo castanho-escuro bagunçado com franja caindo de lado na testa
    b(-4, 4, 7, 9, -4, 3, (x, y, z) => (x * 3 + y + z * 2) % 4 ? HB : HB2);
    b(-4, -4, 3, 6, -4, 1, HB); b(4, 4, 4, 6, -4, 1, HB); b(-3, 3, 2, 6, -4, -4, HB);
    for (const [x0, x1, y] of [[-3, 2, 6], [-1, 3, 5.5], [0, 2, 5]]) b(x0, x1, Math.floor(y), Math.floor(y), 3, 4, HB);   // franja
    for (const [x, y, z] of [[-3, 10, 0], [-1, 10, 1], [2, 10, -1], [3, 9, 3], [-4, 9, 2], [1, 10, -3]]) put(x, y, z, HB2);   // fios soltos
  }) : sk === 'kiko' ? vxPart('hdKiko', (b, put) => {   // Kiko: testa alta enrugada, olhos arregalados, nariz marcado, boca aberta mostrando os dentes, cabelo escuro volumoso
    const KS = hex('#d6a17c'), KS2 = hex('#c08a66'), KS3 = hex('#b07a58');
    b(-3, 3, 0, 9, -3, 3, KS); b(-2, 2, -1, -1, -2, 2, KS);                    // cabeça alongada + queixo fino
    b(-4, -4, 2, 4, -1, 0, KS2); b(4, 4, 2, 4, -1, 0, KS2);                     // orelhas
    for (const y of [7, 8]) b(-2, 2, y, y, 3, 3, (x) => (x + y) % 2 ? KS3 : KS2);   // rugas da testa
    for (const ex of [-3, 1]) { b(ex, ex + 1, 3, 4, 3, 3, WH); put(ex + (ex < 0 ? 1 : 0), 3, 4, hex('#5d6a74')); put(ex + (ex < 0 ? 1 : 0), 4, 4, PU);   // olhos arregalados (branco em volta da íris)
      b(ex, ex + 1, 6, 6, 3, 3, BR); }                                           // sobrancelhas levantadas
    b(0, 0, 2, 3, 4, 4, KS2); put(0, 1, 5, KS3);                                // nariz
    b(-1, 1, 0, 0, 3, 3, hex('#7a3a2e')); b(-1, 1, 1, 1, 3, 3, hex('#f2efe6')); put(-2, 1, 3, hex('#7a3a2e')); put(2, 1, 3, hex('#7a3a2e'));   // boca aberta com os dentes
    b(-1, 1, -1, -1, 3, 3, hex('#b8786a'));                                     // lábio de baixo
    // cabelo: volume bagunçado em cima, laterais curtas
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) for (let y = 9; y <= 12; y++) { const d = x * x / 18 + (z + 0.5) * (z + 0.5) / 15 + (y - 9.5) * (y - 9.5) / 6; if (d < 1.1 && !(z === 3 && y < 10) && ((x * 5 + y * 7 + z * 3) % 5 !== 0 || d < 0.7)) put(x, y, z, (x + y * 2 + z) % 3 ? HR : shade(HR, 1.3)); }
    b(-4, -4, 5, 9, -3, 1, HR); b(4, 4, 5, 9, -3, 1, HR); b(-3, 3, 3, 9, -4, -4, HR);
  }) : vxPart('hd' + style + sk + SKN.join('.'), (b, put) => {
    b(-3, 3, 0, 6 + F, -3, 3, SKN); b(-4, -4, 2, 3, -1, 0, SK2); b(4, 4, 2, 3, -1, 0, SK2);
    for (const ex of [-2, 1]) { const droop = sk === 'miguel' && ex < 0 ? 1 : 0; put(ex, 3 - droop, 3, WH); put(ex + 1, 3 - droop, 3, PU); b(ex, ex + 1, 4, 4, 3, 3, droop ? SK2 : BR); }
    put(0, 2, 4, SK2); b(-1, 1, 1, 1, 3, 3, MO);
    if (F) b(-2, 2, 6, 6, 3, 3, shade(SKN, 0.9));
    const y = F;
    if (style === 0) { b(-3, 3, 6 + y, 7 + y, -3, 3, HR); b(-3, 3, 4 + y, 5 + y, -3, -3, HR); b(-4, -4, 4 + y, 6 + y, -3, 2, HR); b(4, 4, 4 + y, 6 + y, -3, 2, HR); b(-3, 3, 5 + y, 5 + y, 3, 3, HR); }
    if (style === 1) { const CP = hex('#c23a2a'); b(-4, 4, 6, 8, -4, 3, CP); b(-3, 3, 6, 6, 4, 6, CP); b(-4, -4, 3, 5, -3, 1, HR); b(4, 4, 3, 5, -3, 1, HR); put(0, 8, -1, WH); }
    if (style === 2) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 3; z++) for (let yy = 5; yy <= 9; yy++) { const d = x * x / 20 + (z + 0.5) * (z + 0.5) / 16 + (yy - 6) * (yy - 6) / 10; if (d < 1.15 && !(z === 3 && yy < 6) && ((x * 7 + yy * 3 + z * 5) % 4 !== 0 || d < 0.8)) put(x, yy, z, (x + yy + z) % 3 ? HR : shade(HR, 1.25)); }
  });
  const uArm = vxPart('ua' + (sk === 'manoel' ? 'M' : '') + kS, b => { b(-1, 0, -2, 0, -1, 1, sk === 'manoel' ? hex('#141416') : SH2); b(-1, 0, -4, -3, -1, 1, SKN); });
  const fArm = vxPart('fa' + SKN.join('.'), b => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2); });
  const fArmGun = vxPart('fg' + SKN.join('.'), b => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const fArmBib = vxPart('fb' + SKN.join('.'), (b, put) => { b(-1, 0, -4, -1, -1, 0, SKN); b(-1, 0, -5, -5, -1, 0, SK2);
    b(-3, 1, -9, -4, 1, 1, hex('#1c1714')); b(-3, 1, -9, -4, 2, 2, hex('#f1ead6')); b(-3, 1, -9, -4, 3, 3, hex('#1c1714')); b(-1, -1, -8, -5, 4, 4, hex('#d8b24a')); b(-2, 0, -7, -7, 4, 4, hex('#d8b24a')); put(-2, -3, 2, hex('#a3262a')); });
  const thigh = vxPart('th', b => b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? JE2 : JE));
  const shin = vxPart('sh', b => b(-1, 1, -3, -1, -1, 1, (x, y) => y === -3 ? JE2 : JE));
  const foot = vxPart('ft', b => { b(-1, 1, -3, -3, -2, 3, hex('#3a3a3a')); b(-1, 1, -2, -1, -1, 3, (x, y, z) => z === 3 && y === -1 ? hex('#c8c8c8') : SHOE); });
  // animação
  const t = performance.now() / 1000, w = p.sit ? 0 : Math.min(1, (p.speed || 0) / 3), ph = p.walk || 0, s_ = Math.sin(ph), c_ = Math.cos(ph), br = Math.sin(t * 1.8 + (p.x || 0)) * (1 - w);
  // corrida (como a do Caudinho): corpo inclinado para a frente, joelho sobe alto, calcanhar quase no bumbum na volta, braços dobrados balançando forte e um pulinho a cada passada
  const rn = p.sit || p.car ? 0 : Math.max(0, Math.min(1, ((p.speed || 0) - 5) / 5));
  const bob = w * (-0.55 + 0.55 * Math.abs(c_)) * (1 - rn) + rn * (-0.2 + 1.1 * Math.abs(c_)) + br * 0.08 - (p.land > 0 ? Math.sin(p.land / 0.2 * Math.PI) * 1.1 : 0);   // amortece a queda
  const BK = p.car ? bikeRig(p) : null;
  const root = BK ? { R: vRy(0), t: [0, BK.y, BK.z] } : { R: vMM(vRy(w * s_ * 0.12), vRz(w * c_ * 0.035)), t: [0, 12 + bob, 0] };
  const EM = BK ? null : emoteOf(p); emoteRoot(EM, root); const FO = foneEstado(p, EM);   // celular na mão (20b)
  const CR = carinhoEstado(p, EM, FO), KC = CR ? carinhoCorpo(CR, sk === 'carlos' ? Object.assign(carinhoDims(null), { cabecao: true }) : carinhoDims(null)) : null; if (KC) { root.t[1] -= KC.H / (VX * PSC); root.t[2] -= KC.tras / (VX * PSC); }   // carinho no cachorro (17a)
  const out = [[pelvis, root]];
  const tor = vX(root, [0, 3, 0], BK ? vRx(-BK.lean) : vMM(vRy(-w * s_ * (0.22 + 0.1 * rn)), vRx(-0.06 * w + 0.3 * rn + br * 0.015)));
  if (KC) tor.R = vMM(tor.R, vRx(-KC.incl));
  out.push([torso, tor]);
  const CH = caraCab(p);   // câmera ligada com 🙂 CABEÇA: a cabeça segue a da pessoa (18d)
  const hd = vX(tor, [0, 8, 0], CH || vMM(vRy(w * s_ * 0.12 * (1 - rn * 0.5)), vRx(0.04 * w * Math.abs(c_) - 0.22 * rn - br * 0.02 + FO.cab)));
  if (KC) hd.R = vMM(hd.R, vRx(KC.incl * 0.35));
  if (sk === 'carlos') hd.R = hd.R.map(v => v * 2);
  out.push([head, hd]);
  for (const sd of [-1, 1]) {   // sd = +1: lado esquerdo do personagem (x+)
    const q = sd < 0 ? ph : ph + Math.PI, ls = Math.sin(q);
    let hip, knee, ank;
    if (BK) [hip, knee, ank] = BK.legs[sd < 0 ? 0 : 1];
    else if (p.sit) { hip = Math.PI / 2; knee = Math.PI / 2; ank = 0; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); hip = (0.55 + (sd < 0 ? 0.25 : -0.05)) * k; knee = 1.15 * k; ank = 0.35 * k; }   // no ar: encolhe as pernas
    else { hip = w * ls * 0.48; knee = w * (0.08 + 0.75 * Math.max(0, -Math.sin(q - 0.5)) ** 1.4) + (1 - w) * 0.03; ank = knee - hip + w * 0.18 * Math.max(0, Math.cos(q));
      if (rn > 0) {   // passada de corrida
        const hR = 0.15 + ls * 0.8 + 0.25 * Math.max(0, Math.cos(q)), kR = 0.25 + 1.55 * Math.max(0, -Math.sin(q - 0.9)) ** 1.2 + 0.5 * Math.max(0, ls), aR = kR - hR - 0.15;
        hip = hip * (1 - rn) + hR * rn; knee = knee * (1 - rn) + kR * rn; ank = ank * (1 - rn) + aR * rn; } }
    if (KC) { const q_ = carinhoPernas(KC, sd), k_ = Math.min(1, CR.w * 3); hip += (q_[0] - hip) * k_; knee += (q_[1] - knee) * k_; ank += (q_[2] - ank) * k_; }
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), shn = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(shn, [0, -3, 0], vRx(p.sit ? 0 : ank));
    out.push([thigh, th], [shin, shn], [foot, ft]); (p.ftV || (p.ftV = []))[sd < 0 ? 0 : 1] = ft;
    const armed = p.gun !== undefined && sd < 0, bib = sk === 'biblia' && sd > 0;
    let sw = -w * ls * 0.5 + br * 0.03 * sd, el = 0.18 + w * (0.25 + 0.3 * Math.max(0, -ls));
    if (rn > 0) { sw = sw * (1 - rn) + (-ls * 0.95 + 0.15) * rn; el = el * (1 - rn) + (1.35 + 0.25 * Math.max(0, ls)) * rn; }   // correndo: braços dobrados, balançando forte
    if (p.sit) { sw = 0.35; el = 0.6; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); sw = sw * (1 - k) - 0.55 * k; el = el * (1 - k) + 0.9 * k; }   // braços sobem no ar
    if (BK) { sw = BK.sw; el = BK.el; }
    let erz = 0; if (!armed && !bib) [sw, el, erz] = emoteArm(EM, sd, sw, el);
    if (sk === 'carlos' && EM && EM.k === 'bp_h' && !armed && !bib) { sw = 1.35; el = 0.45; erz = -sd * 0.3; }   // Carlos segura a bola na frente do peito (não acima do cabeção)
    else if (sk === 'carlos' && sw > 0.8) {   // cabeção do Carlos: braço erguido abre para o lado, por fora da cabeça, e o antebraço não dobra para dentro dela
      const k = Math.min(1, (sw - 0.8) / 1.2); erz += sd * 1.05 * k; el = Math.min(el, 1.5 - 0.9 * k); }
    if (sd < 0 && !armed && FO.w > 0) [sw, el, erz] = foneBraco(FO, sw, el, erz, /^carlos/.test(charOf(p) || ''));
    if (KC && sd > 0) { sw += (0.1 + KC.incl - sw) * CR.w; el += (0.45 - el) * CR.w; }   // a outra mão descansa perto do joelho
    if (armed) { sw = Math.PI / 2 + p.gun; el = 0; }
    if (bib) { sw = 0.45 + br * 0.02; el = 1.25; }
    const ua = vX(tor, [sd * 4.5, 6, 0], vMM(vRx(sw), vRz(sd * (armed ? 0 : 0.06 + 0.02 * br) + erz)));
    const fa = vX(ua, [0, -4.5, 0], vRx(el));
    if (CR && sd < 0 && !armed) { const v_ = VX * PSC, G = bracoAte(ua.t, [CR.al[0] / v_, CR.al[1] / v_ + 0.6, CR.al[2] / v_], 4.5, 4.6, [-0.9, -0.1, -0.5], ua.R); ua.R = rMix(ua.R, G[0], CR.m); fa.R = rMix(fa.R, G[1], CR.m); fa.t = vMV(ua.R, [0, -4.5, 0]).map((x, i) => x + ua.t[i]); }
    const off = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
    out.push([uArm, off(ua)], [armed ? fArmGun : bib ? fArmBib : fArm, off(fa)]);
    if (EM && EM.k === 'salve' && sd < 0 && !armed && !bib && EM.f > 0.6) salveHand(out, off(fa), SKN);
    if (FO.tem && sd < 0 && !armed) foneVox(out, off(fa), FO.s);
  }
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.755 * PSC : floorAt(p.x, p.z) + 0.02 + (p.car ? 0 : (p.jy || 0) + (p.climbY || 0) + (p.by || 0)), p.z, p.a), PSC);
  vxFeet(p, T, !!BK);
  const hdc = NATAL.on || FESTA.id ? natalGorroVox(out, head, hd, sk, p) : head;   // gorro de Papai Noel (24e); o rosto da câmera fica abaixo da barra
  vxDraw(B, T, out); faceMark(p, T, hdc, hd); fotoCabVox(p, T, hd);   // câmera ligada: rosto na frente da cabeça (18d)
}
// ================= Lucas 3D (low poly, gerado no Meshy a partir da imagem do Lucas) =================
// O modelo tem esqueleto do Mixamo (46 ossos, com dedos) e cor lisa por triângulo (personagens/lucas3d.bin, feito por fonte/modelos/prep_lucas3d.py).
// Não tem animação própria: cada osso copia a rotação da peça equivalente do boneco de cubinhos (rigVox), então anda, corre, pula,
// senta, pedala e faz emotes igual aos outros personagens.
const M3D_V = __M3DV__;   // versão (hash) de cada arquivo personagens/<nome>.bin: o ?v muda quando o arquivo muda (o service worker guarda personagens/ para sempre)
const BASE_OF_3D = { lucas3d: 'lucas', kiko3d: 'kiko', manoel3d: 'manoel', carlos3d: 'carlos', biblia3d: 'biblia', camila3d: 'camila', miguel3d: 'miguel' }, TO_3D = { lucas: 'lucas3d', kiko: 'kiko3d', manoel: 'manoel3d', carlos: 'carlos3d', biblia: 'biblia3d', camila: 'camila3d', miguel: 'miguel3d' };   // personagem de cubinhos <-> versão 3D
const M3D = {}; window.__m3d = M3D;   // depuração
const L3D_ALT = 1.1;   // o 3D fica 10% mais alto que o boneco de cubinhos (pedido do Lucas: parecia pequeno)
const SKIN_TEX = [null, null, null, null, null], SKIN_OWN = [null, null, null, null, null];   // 5 vagas de pele (unidades 3 a 7, F_SKIN até F_SKIN + 4) e de quem é cada uma
// Cada modelo 3D tem a sua textura (M.tex); as vagas vão para quem está sendo desenhado agora (WebGL garante só 8 unidades de textura).
// Vaga de quem não aparece há 1,5 s pode ser tomada; se as 5 estiverem em uso, o modelo sai com a cor lisa de cada triângulo.
function skinSlot(M) {
  if (!M.tex) return -1; const now = performance.now(); M.lastDraw = now;
  if (M.slot >= 0 && SKIN_OWN[M.slot] === M) return M.slot;
  let i = SKIN_OWN.indexOf(null); if (i < 0) i = SKIN_OWN.findIndex(o => now - o.lastDraw > 1500); if (i < 0) return -1;
  if (SKIN_OWN[i]) SKIN_OWN[i].slot = -1; SKIN_OWN[i] = M; SKIN_TEX[i] = M.tex; M.slot = i; return i;
}
function m3dGet(k) {
  return M3D[k] || (M3D[k] = { key: k, ok: false, st: 0, PT: null,
    load() {
      if (this.st) return; this.st = 1;
      const v = '?v=' + (M3D_V[k] || '0');
      fetch('personagens/' + k + '.bin' + v).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(buf => { const f = new TextDecoder().decode(new Uint8Array(buf, 0, 4)); if (f !== 'L3D2' && f !== 'L3D3' && f !== 'L3D4') throw new Error('formato'); l3dParse(buf, this);
          if (f === 'L3D2') return;
          return fetch('personagens/' + k + '.jpg' + v).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(b => createImageBitmap(b)).then(img => {   // L3D3: pele com textura
            const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tx); this.M.tex = tx; this.M.slot = -1;   // a unidade é religada a cada quadro
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.activeTexture(gl.TEXTURE0); }); })
        .then(() => fetch('personagens/' + k + '_anim.bin' + v).then(r => r.ok ? r.arrayBuffer() : null)   // animações do Mixamo (se não vier, copia o boneco de cubinhos)
          .then(b => { if (b && this.M) l3aParse(b, this.M); }).catch(e => console.warn(k + ' anim', e)))
        .then(() => { this.ok = true; })
        .catch(e => { console.warn(k, e); this.err = 1; setTimeout(() => { this.st = 0; }, 15000); });   // sem internet: tenta de novo depois
    } });
}
function l3dParse(buf, slot) {
  const dv = new DataView(buf), nV = dv.getUint32(4, true), nT = dv.getUint32(8, true), nJ = dv.getUint32(12, true); let o = 16;
  const P = new Float32Array(buf.slice(o, o + nV * 12)); o += nV * 12;
  const JI = new Uint8Array(buf, o, nV * 4).slice(); o += nV * 4;
  const JW = new Uint8Array(buf, o, nV * 4).slice(); o += nV * 4;
  const IX = new Uint16Array(buf.slice(o, o + nT * 6)); o += nT * 6;
  const COL = new Uint8Array(buf, o, nT * 3).slice(); o += nT * 3;
  const UV = dv.getUint8(3) >= 51 ? new Uint16Array(buf.slice(o, o + nT * 12)) : null; if (UV) o += nT * 12; slot.albedo = dv.getUint8(3) === 52;   // L3D4: textura só de cor (do próprio modelo), leva a luz inteira   // L3D3: coordenada de textura de cada canto (16 bits)
  const par = [], bp = [];
  const fax = [], fgr = [];   // dedos: eixo de dobrar (no espaço da pose T) e grupo (1 polegar 2 indicador 3 médio 4 anelar 5 mindinho; +16 = mão direita)
  for (let j = 0; j < nJ; j++) { par.push(dv.getInt8(o)); bp.push([dv.getFloat32(o + 1, true), dv.getFloat32(o + 5, true), dv.getFloat32(o + 9, true)]);
    fax.push([dv.getFloat32(o + 13, true), dv.getFloat32(o + 17, true), dv.getFloat32(o + 21, true)]); fgr.push(dv.getUint8(o + 25)); o += 26; }
  const names = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o)));
  const id = n => names.indexOf(n);
  const depth = j => par[j] < 0 ? 0 : 1 + depth(par[j]), order = names.map((_, j) => j).sort((a, b) => depth(a) - depth(b));   // pai antes do filho
  // ajuste de repouso: o modelo está em pose T (braços na horizontal); o boneco de cubinhos tem braços e pernas pendurados (-y)
  const align = names.map(() => [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const rot = (u, v) => {   // menor rotação que leva a direção u para a direção v (matriz 3x3 por linhas)
    const c = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ax = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = Math.hypot(...ax);
    if (s < 1e-6) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const [x, y, z] = ax.map(a => a / s), C = 1 - c;
    return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
  };
  const dirTo = (a, b) => { const d = [0, 1, 2].map(i => bp[id(b)][i] - bp[id(a)][i]), l = Math.hypot(...d); return d.map(x => x / l); };
  for (const S of ['Left', 'Right']) {
    let arm = rot(dirTo(S + 'Arm', S + 'ForeArm'), [0, -1, 0]), fore = rot(dirTo(S + 'ForeArm', S + 'Hand'), [0, -1, 0]);
    // braço caído com a palma virada para a coxa (como o Lucas): modelos do Mixamo com a mão "em pé" na pose T ficavam com a palma
    // para a frente e os dedos dobrando para a frente (tortos). A palma vem do eixo de dobrar do indicador (feito pelo dedos_3d.py):
    // eixo = dedo x palma, então palma = eixo x dedo.
    const ji = id(S + 'HandIndex1'), ji2 = id(S + 'HandIndex2');
    if (ji >= 0 && ji2 >= 0) {
      const a = fax[ji], d = dirTo(S + 'HandIndex1', S + 'HandIndex2'), n = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]];
      const pa = [0, 1, 2].map(r => fore[r * 3] * n[0] + fore[r * 3 + 1] * n[1] + fore[r * 3 + 2] * n[2]), dA = (S === 'Left' ? -Math.PI / 2 : Math.PI / 2) - Math.atan2(pa[0], pa[2]);
      const c = Math.cos(dA), s = Math.sin(dA), Ry = [c, 0, s, 0, 1, 0, -s, 0, c]; arm = vMM(Ry, arm); fore = vMM(Ry, fore); }
    align[id(S + 'Arm')] = arm; align[id(S + 'ForeArm')] = fore; align[id(S + 'Hand')] = fore;
    align[id(S + 'UpLeg')] = rot(dirTo(S + 'UpLeg', S + 'Leg'), [0, -1, 0]); align[id(S + 'Leg')] = rot(dirTo(S + 'Leg', S + 'Foot'), [0, -1, 0]);
  }
  const seg = names.map(n => +(n.match(/(\d)$/) || [0, 0])[1]);   // 1 = junta da mão, 3 = ponta
  for (let j = 0; j < fgr.length; j++) if ((fgr[j] & 15) === 5) { const q = fgr.indexOf(fgr[j] - 1); if (q >= 0) { const a = fax[q], b = fax[j], v = a.map((x, i) => x * 0.85 + b[i] * 0.15), l = Math.hypot(...v) || 1; fax[j] = v.map(x => x / l); } }   // o mindinho dobra quase no eixo do anelar (o eixo medido nele saía torto e a ponta escapava para o lado)
  const fsp = names.map(() => null), fsa = [0, 0, 1, 0.15, -0.6, -1.25], pal = {};   // abrir os dedos de lado: giro em volta da palma (indicador para o lado do polegar, mindinho para o outro)
  for (const S of ['Left', 'Right']) { const a = id(S + 'HandIndex1'), b = id(S + 'HandPinky1'); if (a < 0 || b < 0) continue;
    const d = dirTo(S + 'HandIndex1', S + 'HandIndex2'), e = fax[a], n = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]], l = Math.hypot(...n), c = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];
    pal[S] = n.map(v => v / l);
    const sg = (c[0] * (bp[a][0] - bp[b][0]) + c[1] * (bp[a][1] - bp[b][1]) + c[2] * (bp[a][2] - bp[b][2])) > 0 ? 1 / l : -1 / l;
    for (const q of ['Thumb1', 'Index1', 'Middle1', 'Ring1', 'Pinky1']) { const j = id(S + 'Hand' + q); if (j >= 0) fsp[j] = n.map(v => v * sg); } }
  let top = 0; for (let v = 1; v < nV * 3; v += 3) top = Math.max(top, P[v]);   // altura do modelo: k deixa ele da altura do boneco de cubinhos (33 cubinhos = 1,74 m)
  const M = { nV, nT, P, JI, JW, IX, COL, UV, par, bp, names, order, align, id, fax, fgr, fsp, fsa, pal, seg, aa: rotAA, k: L3D_ALT * 33 * VX * PSC / top, S: new Float32Array(nV * 3), D: names.map(() => null), J: names.map(() => [0, 0, 0]) };
  // marcadores: o rigVox devolve [marcador, {R, t}] para cada peça; daqui só se usam as rotações (e a altura do quadril)
  const mk = k => ({ k });
  const PT = { pelvis: mk('pelvis'), torso: mk('torso'), head: mk('head'), thigh: mk('thigh'), shin: mk('shin'), foot: mk('foot'), uArm: mk('uArm'), fArmL: mk('fArmL'), fArmR: mk('fArmR'), fArmGun: mk('fArmR'), skin: hex('#d8a888'),
    pose3d: (B, T, out, p, bike) => l3dDraw(B, T, out, p, bike, M) };
  slot.PT = PT; slot.M = M; M.albedo = !!slot.albedo; M.key = slot.key;   // nome do personagem (o 18d usa para a medida do rosto e o ajuste fino)
}
function rotAA(a, ang) {   // rotação de ang radianos em volta do eixo a (matriz 3x3 por linhas)
  const [x, y, z] = a, c = Math.cos(ang), s = Math.sin(ang), C = 1 - c;
  return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
}
const q3 = R => {   // matriz 3x3 (por linhas) -> quatérnio [w,x,y,z]
  const t = R[0] + R[4] + R[8];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [0.25 * s, (R[7] - R[5]) / s, (R[2] - R[6]) / s, (R[3] - R[1]) / s]; }
  if (R[0] > R[4] && R[0] > R[8]) { const s = Math.sqrt(1 + R[0] - R[4] - R[8]) * 2; return [(R[7] - R[5]) / s, 0.25 * s, (R[1] + R[3]) / s, (R[2] + R[6]) / s]; }
  if (R[4] > R[8]) { const s = Math.sqrt(1 + R[4] - R[0] - R[8]) * 2; return [(R[2] - R[6]) / s, (R[1] + R[3]) / s, 0.25 * s, (R[5] + R[7]) / s]; }
  const s = Math.sqrt(1 + R[8] - R[0] - R[4]) * 2; return [(R[3] - R[1]) / s, (R[2] + R[6]) / s, (R[5] + R[7]) / s, 0.25 * s];
};
const m3 = ([w, x, y, z]) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
function rMix(A, B_, k) {   // meio-termo entre duas rotações (para a coluna dobrar aos poucos)
  const a = q3(A), b = q3(B_); if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) for (let i = 0; i < 4; i++) b[i] = -b[i];
  const q = a.map((v, i) => v + (b[i] - v) * k), l = Math.hypot(...q); return m3(q.map(v => v / l));
}
function l3dBike(p, M, k) {   // em metros no frame da bicicleta; devolve o quadril (no espaço do modelo) e as rotações de pernas e braços
  const S = BIKES[bikeKind(p)], b = n => M.bp[M.id(n)], d3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
  const Lt = d3(b('LeftUpLeg'), b('LeftLeg')) * k, Ls = d3(b('LeftLeg'), b('LeftFoot')) * k, La = d3(b('LeftArm'), b('LeftForeArm')) * k, Lf = d3(b('LeftForeArm'), b('LeftHand')) * k * 1.12;
  const upY = (b('Hips')[1] - b('LeftUpLeg')[1]) * k, shY = (b('LeftArm')[1] - b('LeftUpLeg')[1]) * k;
  const FB = 0.09, ANK = 0.075, lean = S.lean, ped = p.ped || 0;   // FB: do tornozelo até a bola do pé; ANK: altura do tornozelo acima do pedal
  const ankAt = a => { const ph = 0.12 + 0.38 * Math.max(0, Math.sin(a)), c = Math.cos(ph), s = Math.sin(ph), pz = S.ped[0] + Math.cos(a) * S.pr, py = S.ped[1] - Math.sin(a) * S.pr;
    return [pz - (FB * c - ANK * s), py + (FB * s + ANK * c), ph]; };
  // junta do quadril em cima do selim; se a perna não alcança o pedal lá embaixo, desce o necessário
  const seatTop = 1.06 * BIKE_PSC, hz = -0.2 * BIKE_PSC; let hy = seatTop + 0.07;
  if (S.l3dY === undefined) { for (let it = 0; it < 60; it++) { let mx = 0; for (let q = 0; q < 24; q++) { const [z, y] = ankAt(q / 24 * Math.PI * 2); mx = Math.max(mx, Math.hypot(z - hz, y - hy)); } if (mx <= (Lt + Ls) * 0.985) break; hy -= 0.01; } S.l3dY = hy; }
  hy = S.l3dY;
  const legs = [-1, 1].map(sd => { const a = ped + (sd > 0 ? Math.PI : 0), [az, ay, ph] = ankAt(a), [th, al, kb] = ik2(Lt, Ls, az - hz, ay - hy), h = th + al, an = kb - h - ph;
    const Rt = vRx(h), Rs = vMM(Rt, vRx(-kb)); return [Rt, Rs, vMM(Rs, vRx(an))]; });
  const Rtor = vRx(-lean), sy = hy + shY * Math.cos(lean), sz = hz + shY * Math.sin(lean), [ath, aal, akb] = ik2(La, Lf, S.bar[0] - sz, S.bar[1] - sy), sw = ath - aal + lean;
  const arms = [-1, 1].map(sd => { const Ru = vMM(Rtor, vMM(vRx(sw), vRz(sd * 0.1))); return [Ru, vMM(Ru, vRx(akb))]; });
  return { hipY: (hy + upY) / k, hipZ: hz / k, legs, arms };
}
// ---- animações do Mixamo (personagens/lucas3d_anim.bin, feito por fonte/modelos/anim_lucas3d.py) ----
// Cada quadro tem o deslocamento do quadril e a rotação de cada osso (fora os dedos) já no espaço do modelo, igual ao D da pele.
function l3aParse(buf, M) {
  const dv = new DataView(buf), hl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl + (hl % 2); const nb = H.bones.length, per = 3 + nb * 4, C = {};
  for (const c of H.clips) { C[c.n] = Object.assign({}, c, { d: new Int16Array(buf, o, per * c.f) }); o += per * c.f * 2; }
  M.anim = { C, nb, per, idx: M.names.map(n => H.bones.indexOf(n)), Q: new Float32Array(nb * 4), off: [0, 0, 0], up: Uint8Array.from(H.bones, n => /Spine|Neck|Head|Shoulder|Arm|Hand/.test(n) ? 1 : 0) };
}
function l3aAdd(A, c, fr, w, up) {   // soma o quadro fr (com fração) do clipe c, com peso w, no acumulado A.Q / A.off (up: só tronco, cabeça e braços)
  const n = c.f, d = c.d, per = A.per, Q = A.Q; let f0 = Math.floor(fr), t = fr - f0, f1;
  if (c.loop) { f0 = ((f0 % n) + n) % n; f1 = (f0 + 1) % n; } else { if (f0 < 0) { f0 = 0; t = 0; } if (f0 >= n - 1) { f0 = n - 1; t = 0; } f1 = Math.min(n - 1, f0 + 1); }
  const a = f0 * per, b = f1 * per;
  if (!up) for (let i = 0; i < 3; i++) A.off[i] += w * (d[a + i] * (1 - t) + d[b + i] * t) / 1000;
  for (let k = 0; k < A.nb; k++) {
    if (up && !A.up[k]) continue;
    const qa = a + 3 + k * 4, qb = b + 3 + k * 4, o = k * 4, sg = d[qa] * d[qb] + d[qa + 1] * d[qb + 1] + d[qa + 2] * d[qb + 2] + d[qa + 3] * d[qb + 3] < 0 ? -t : t;
    const q0 = d[qa] * (1 - t) + d[qb] * sg, q1 = d[qa + 1] * (1 - t) + d[qb + 1] * sg, q2 = d[qa + 2] * (1 - t) + d[qb + 2] * sg, q3_ = d[qa + 3] * (1 - t) + d[qb + 3] * sg;
    const ww = (Q[o] * q0 + Q[o + 1] * q1 + Q[o + 2] * q2 + Q[o + 3] * q3_ < 0 ? -w : w) / 32767;   // mesmo lado do que já foi somado
    Q[o] += ww * q0; Q[o + 1] += ww * q1; Q[o + 2] += ww * q2; Q[o + 3] += ww * q3_;
  }
}
const sm01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// sombra de contato: chão escurecido embaixo de cada pé (até 12 pés por quadro, o jogador primeiro); some quando o pé sobe
const FEET = []; window.__feet = FEET;
function vxFeet(p, T, bk) {   // pés do boneco de cubinhos (p.ftV = frames dos pés guardados pelo rig): sola embaixo do tornozelo
  if (bk || p.sit || !p.ftV) return; const g = floorAt(p.x, p.z);
  for (const ft of p.ftV) { const l = vMV(ft.R, [0, -2.5, 1]).map((v, i) => (v + ft.t[i]) * VX), x = l[0], y = l[1], z = l[2];
    footMark(T.o[0] + T.ax[0] * z + T.ay[0] * y - T.az[0] * x, T.o[1] + T.ax[1] * z + T.ay[1] * y - T.az[1] * x, T.o[2] + T.ax[2] * z + T.ay[2] * y - T.az[2] * x, g); }
}
function footMark(x, y, z, g) { if (FEET.length < 12 && y - g < 0.35) FEET.push([x, g, z, 1 - sm01((y - g - 0.04) / 0.3)]); }
function l3aPose(p, M) {   // escolhe e mistura as animações do momento; devolve o peso delas (0 = só o boneco de cubinhos)
  const A = M.anim; if (!A) return 0;
  if (p.car || p.sit || (p.climbY || 0) < -0.05) { p.l3j = null; return 0; }
  A.Q.fill(0); A.off[0] = A.off[1] = A.off[2] = 0;
  const now = performance.now() / 1000, sp = p.speed || 0, C = A.C; let W = 0;
  const add = (c, fr, w) => { if (c && w > 0.001) { l3aAdd(A, c, fr, w); W += w; } };
  // pulo: a parte no ar do clipe estica no tempo de voo do jogo; depois da queda, o amortecer some aos poucos
  const air = (p.jy || 0) > 0.02; let wj = 0;
  if (air && !p.l3j) p.l3j = { t0: now, run: sp > 3, land: 0 };
  if (p.l3j && !air && !p.l3j.land) p.l3j.land = now;
  if (p.l3j) { const J = p.l3j, c = J.run ? C.pular_correndo : C.pular;
    if (!c || !c.air) p.l3j = null;
    else if (!J.land) { const u = (now - J.t0) / (2 * JUMP_V / JUMP_G); wj = sm01(u / 0.12); add(c, c.air[0] + (c.air[1] - c.air[0]) * Math.min(1, u), wj); }
    else { const L = J.run ? Math.min(9, c.f - 1 - c.air[1]) : 16, fr = (now - J.land) * 30; wj = 1 - sm01((fr - L * 0.4) / (L * 0.6));
      if (fr > L) p.l3j = null; else add(c, c.air[1] + fr, wj); } }
  // dança (emote)
  const E = emoteOf(p), ek = E && (C[E.k] ? E.k : EMOTES[E.k] && EMOTES[E.k].a3), ce = ek && C[ek] && !C[ek].air && !C[ek].ph0 ? C[ek] : null, wd = ce ? E.f * (1 - wj) : 0; if (ce) add(ce, E.t * 30, wd);   // emote com animação (dançar, rir)
  // andar / trotar / correr, no passo do jogo (p.walk: uma volta = dois passos); a fase do pé direito na frente bate em todos
  const wl = sm01((sp - 0.25) / 1.0) * (1 - wj) * (1 - wd);
  // quicando a bola de basquete: parado, o corpo todo; andando, as pernas andam e o tronco e os braços quicam (no ritmo do clipe, um pouco mais rápido correndo)
  const cq = p.bp === 'd' ? C.quicar : null; p.l3q = null;   // no começo do arremesso o quicar sai aos poucos (peso 1 - wd)
  if (cq) { const wq = (1 - wj) * (1 - wd), mv = Math.min(1, sp / 4); p.l3qT = (p.l3qT || 0) + 30 * (1 + 0.35 * mv) * Math.max(0, Math.min(0.1, now - (p.l3qN || now))); p.l3qN = now;
    const fr = p.l3qT % cq.f; p.l3q = { c: cq, fr }; add(cq, fr, wq * (1 - wl)); if (wl > 0.001 && wq > 0.001) l3aAdd(A, cq, fr, wq * wl * 3, 1); }
  if (ce && ce === C.arremesso) p.l3q = { c: ce, fr: E.t * 30, both: 1 };   // arremesso: a bola fica entre as duas mãos até sair
  if (wl > 0.001) { const ph = (p.walk || 0) / (2 * Math.PI), a = sm01((sp - 4.6) / 2.9), b = sm01((sp - 7.5) / 3);
    const fr = c => ((((ph - 0.25 + (c.ph0 || 0)) % 1) + 1) % 1) * c.f;
    if (C.andar) add(C.andar, fr(C.andar), wl * (1 - a)); if (C.trotar) add(C.trotar, fr(C.trotar), wl * a * (1 - b)); if (C.correr) add(C.correr, fr(C.correr), wl * a * b); }
  if (W < 0.001) return 0;
  for (let i = 0; i < 3; i++) A.off[i] /= W;
  return Math.min(1, W);
}
function l3aMat(A, j) {   // rotação do osso j que as animações mandam (matriz 3x3 por linhas)
  const o = A.idx[j] * 4, Q = A.Q, l = Math.hypot(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]) || 1;
  return m3([Q[o] / l, Q[o + 1] / l, Q[o + 2] / l, Q[o + 3] / l]);
}
// ---- dedos dos personagens 3D ----
// O polegar dos modelos já aponta para fora da palma: número negativo fecha contra os dedos, positivo abre para o pulso.
// Cada mão é uma lista de 11 números: [base, pontas] do polegar, indicador, médio, anelar e mindinho (radianos de dobra) e o quanto os dedos abrem de lado.
const DEDOS = {
  solta: [0.16, 0.2, 0.2, 0.28, 0.27, 0.34, 0.33, 0.4, 0.38, 0.46, 0.05], corrida: [-0.05, 0.1, 0.72, 0.85, 0.8, 0.95, 0.86, 1.0, 0.9, 1.02, 0],
  aberta: [-0.12, 0.02, 0.02, 0.05, 0, 0.05, 0.03, 0.07, 0.06, 0.1, 0.19], punho: [-0.28, 0.4, 1.3, 1.4, 1.35, 1.45, 1.35, 1.45, 1.35, 1.4, 0],
  salve: [-0.28, 0.4, 1.34, 1.5, -0.04, 0.05, 1.3, 1.5, 1.38, 1.42, 0], guidao: [-0.3, -0.25, 0.85, 1.05, 0.9, 1.1, 0.92, 1.12, 0.9, 1.1, 0],
  fone: [0.45, -0.05, 0.2, 0.35, 0.2, 0.4, 0.2, 0.45, 0.25, 0.5, 0.04], selfie: [0.08, 0.02, 0.16, 0.34, 0.2, 0.38, 0.24, 0.44, 0.3, 0.6, 0.06], bola: [0.05, 0.1, 0.16, 0.24, 0.14, 0.24, 0.18, 0.27, 0.22, 0.3, 0.2],
  danca: [0, 0, 0.1, 0.2, 0.2, 0.3, 0.3, 0.4, 0.3, 0.4, 0.1], carinho: [0, 0, 0.2, 0.3, 0.2, 0.3, 0.2, 0.3, 0.2, 0.3, 0.1], colo: [0.1, 0.12, 0.1, 0.16, 0.12, 0.2, 0.14, 0.22, 0.18, 0.26, 0.08], livro: [0.16, 0.1, 0.04, 0.05, 0.02, 0.05, 0.04, 0.06, 0.08, 0.1, 0.06] };
// Gestos gravados com a mão do Lucas (16a): [clipe, quanto da pose gravada vale no lugar da pose da tabela, quanto do movimento vale, limite do movimento]
const DEDOS_G = { solta: ['solta', 1, 1, 9], corrida: ['corrida', 0.45, 0.8, 9], aberta: ['acenar', 0.8, 1.2, 9], punho: ['comemorar', 1, 1, 9], danca: ['dancar', 1, 1, 9], carinho: ['carinho', 1, 1, 9], bola: ['bola', 0.35, 0.6, 0.3],
  guidao: ['guidao', 0, 0.3, 0.1], fone: ['celular', 0, 0.3, 0.07], selfie: ['celular', 0, 0.3, 0.1], livro: ['livro', 0, 0.2, 0.06] };   // segurando algo, a pose da tabela encosta no objeto e a gravação só dá vida a ela
const DG_A = new Float32Array(11), DG_B = new Float32Array(11), DG_T = new Float32Array(11);
function dedosPose(nome, t, out) {
  const P = DEDOS[nome], g = DEDOS_G[nome]; if (!g) { for (let i = 0; i < 11; i++) out[i] = P[i]; return out; }
  const m = GESTO_MED[g[0]]; gestoEm(g[0], t, DG_T); for (let i = 0; i < 11; i++) out[i] = P[i] + (m[i] - P[i]) * (nome === 'punho' && i < 2 ? 0 : g[1]) + Math.max(-g[3], Math.min(g[3], (DG_T[i] - m[i]) * g[2])); return out;
}
const FONE_X = 1.15, FONE_M = { lucas3d: { d: 0.4, z: 0.033 }, carlos3d: { x: 0.85, z: 0.03 } };   // polegar por cima da tela do celular; por modelo: d = quanto dobrar os dedos, x = polegar, z = distância do celular à palma
const POLEGAR_X = -0.95;   // giro do polegar por cima dos dedos, com a mão fechada
function l3dDedos(p, M, EM, FO, bike) {
  const ag = performance.now() / 1000, sp = p.speed || 0, Q = p.dgQ || (p.dgQ = { v: new Float32Array(24), n: 0, fase: Math.random() * 60 }), novo = !Q.n || ag - Q.n > 1, dt = Math.min(0.1, ag - Q.n); Q.n = ag;
  const t = ag + Q.fase, cor = sm01((sp - 2.5) / 4), k = EM ? EM.k : '', f = EM ? EM.f : 0, festa = k === 'gol' || k === 'cesta2' || k === 'cesta3', livro = M.key === 'biblia3d', cao = !bike && p.cr && p.cr.e ? p.cr.e.m : 0;
  for (let h = 0; h < 2; h++) {   // 0 = esquerda, 1 = direita
    const o = h * 11, dir = h === 1; let A = 'solta', B = 'corrida', w = cor, vel = 12, tb = t + h * 1.7;   // a esquerda segue a mesma gravação, fora de compasso
    if (bike) { B = 'guidao'; w = 1; } else if (p.car || p.sit) { B = 'colo'; w = 0.75; }
    else if (k === 'salve' && dir) { B = 'salve'; w = f; vel = 22; }
    else if (k === 'acenar' && dir) { B = 'aberta'; w = f; tb = EM.t; }
    else if (k === 'rir') { B = 'colo'; w = f * 0.7; }
    else if (k === 'dancar') { B = 'danca'; w = f; tb = EM.t + h * 1.7; vel = 18; }
    else if (festa) { B = 'punho'; w = f; tb = EM.t; vel = 18; }
    else if (k === 'bp_h' || k === 'arremesso' || k === 'bp_d' && dir) { B = 'bola'; w = f; vel = 16; }
    else if (cao > 0 && dir) { B = 'carinho'; w = cao; vel = 18; }
    if (FO && dir) { B = FO.s > 0.5 ? 'selfie' : 'fone'; w = FO.r; }
    if (livro && !dir) { B = 'livro'; w = 1; }   // a mão do Bruno que segura a Bíblia
    const PA = w < 1 ? dedosPose(A, t + h * 3.1, DG_A) : DG_A, PB = w > 0 ? dedosPose(B, tb, DG_B) : DG_B, q = novo ? 1 : 1 - Math.exp(-dt * vel);
    if (B === 'fone' && FONE_M[M.key]?.d) for (let i = 2; i < 10; i++) PB[i] *= FONE_M[M.key].d;
    if (B === 'salve') { const u = 1 - sm01((EM.t - 0.3) / 0.16), tr = salveTranco(EM.t); PB[4] += 1.3 * u - 0.05 * tr; PB[5] += 1.4 * u + 0.05 * Math.sin(t * 5); for (const i of [2, 6, 8]) PB[i] += 0.07 * tr; }   // sobe em punho fechado, o dedo do meio estala para cima e os outros apertam a cada tranco
    const fe = B === 'salve' ? 1 : B === 'punho' ? Math.min(1, Math.max(0, PB[6])) : 0; PB[10] -= 0.3 * fe;   // quanto a mão está fechada: os dedos se juntam
    for (let i = 0; i < 11; i++) {
      let a = w >= 1 ? PB[i] : w <= 0 ? PA[i] : PA[i] + (PB[i] - PA[i]) * w; const d = i >> 1;
      if (FO && dir && i < 2) { const c = t * (FO.s > 0.5 ? 0.45 : 1.9), g = c % 1, toca = (FO.s > 0.5 || Math.sin(Math.floor(c) * 12.9898) > -0.35) ? Math.exp(-Math.pow((g - 0.5) / 0.13, 2)) : 0; a -= FO.r * toca * (i ? 0.1 : 0.3); }   // polegar tocando a tela (na selfie, apertando o botão da foto)
      Q.v[o + i] += (a - Q.v[o + i]) * (FO && dir && i < 2 ? Math.max(q, 1 - Math.exp(-dt * 24)) : q); }
    Q.v[22 + h] += (POLEGAR_X * (B === 'fone' ? (FONE_M[M.key]?.x || FONE_X) * w : fe * w + 0.5 * (B === 'corrida' || B === 'danca' || B === 'carinho' || B === 'colo' ? 1 : 1 - w)) - Q.v[22 + h]) * q; }   // polegar atravessando a palma, por cima dos dedos fechados
  return Q.v;
}
// na bicicleta a mão vai até a manopla de verdade: palma em cima do guidão, e o ombro e o cotovelo se ajeitam para o pulso chegar lá
const l3dVira = (M, u, v) => { const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = Math.hypot(...c); return s < 1e-6 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : M.aa(c.map(x => x / s), Math.atan2(s, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])); };   // menor giro de u até v
function l3dGuidao(M, S, J, D0, bar, k, cr_) {   // J: ombro; D0: giro que o braço teria; devolve os giros do braço, antebraço e mão (tudo no espaço do modelo)
  const b = n => M.bp[M.id(S + n)], sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], uni = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], cr = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const sx = S === 'Left' ? 1 : -1, u1 = sub(b('ForeArm'), b('Arm')), u2 = sub(b('Hand'), b('ForeArm')), L1 = Math.hypot(...u1), L2 = Math.hypot(...u2), hm = sub(b('HandMiddle1'), b('Hand')), d0 = uni(hm), n1 = M.pal[S], n0 = uni(n1.map((x, i) => x - d0[i] * dot(n1, d0))), l0 = cr(d0, n0);
  const dt = uni(cr_ ? [-sx * 0.3, -0.25, 0.9] : [-sx * 0.12, -0.3, 0.95]), nt0 = cr_ ? [0, -1, -0.15] : [0, -1, -0.2], nt = uni(nt0.map((x, i) => x - dt[i] * dot(nt0, dt))), lt = cr(dt, nt), Dh = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => dt[r] * d0[c] + nt[r] * n0[c] + lt[r] * l0[c]));
  const hl = Math.hypot(...hm) * 0.86, W = (cr_ ? cr_.al.map(x => x / k) : [sx * (bar[2] - 0.045) / k, bar[1] / k, bar[0] / k]).map((x, i) => x - dt[i] * hl - nt[i] * 0.036 / k);
  const w = sub(W, J), falta = (Math.hypot(...w) - (L1 + L2) * 0.965) * k; if (cr_) { const C = cr_.C; C.f = Math.max(0, Math.min(0.7, (C.f || 0) + (falta > 0 ? falta : falta < -0.03 ? -0.01 : 0) * cr_.m)); }   // mão ainda longe do cão: agacha mais
  else if (falta > 0) M.incl = Math.min(0.6, (M.incl || 0) + falta * 0.6);   // braço curto para este guidão: o tronco inclina mais um pouco (acerta em poucos quadros e fica guardado no modelo)
  const dd = Math.min(Math.hypot(...w), (L1 + L2) * 0.995), e = uni(w), a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), q0 = cr_ ? [sx * 0.9, -0.25, -0.45] : [sx * 0.55, -1, -0.2], q = uni(q0.map((x, i) => x - e[i] * dot(q0, e)));   // cotovelo para baixo e um pouco para fora
  const E = [0, 1, 2].map(i => e[i] * a + q[i] * h), f = uni([0, 1, 2].map(i => e[i] * dd - E[i])), Da = vMM(l3dVira(M, uni(vMV(D0, u1)), uni(E)), D0), Df = vMM(l3dVira(M, uni(vMV(Da, u2)), f), Da), Dg = vMM(l3dVira(M, uni(vMV(Dh, u2)), f), Dh);
  return { Arm: Da, ForeArm: rMix(Df, Dg, 0.6), Hand: Dh };   // o antebraço acompanha parte do giro da mão (como os dois ossos dele fazem), para o pulso não torcer
}
function l3dDraw(B, T, out, p, bike, M) {
  const R = {}; let nLeg = 0, nArm = 0, root = null;   // 1ª perna/braço que aparece é o lado direito (sd = -1)
  for (const [pt, X] of out) {
    if (!pt || !pt.k) continue;
    if (pt.k === 'pelvis') { R.pelvis = X.R; root = X.t; }
    else if (pt.k === 'torso' || pt.k === 'head') R[pt.k] = X.R;
    else if (pt.k === 'thigh') R[(nLeg++ ? 'L' : 'R') + 'thigh'] = X.R;
    else if (pt.k === 'shin') R[(nLeg > 1 ? 'L' : 'R') + 'shin'] = X.R;
    else if (pt.k === 'foot') R[(nLeg > 1 ? 'L' : 'R') + 'foot'] = X.R;
    else if (pt.k === 'uArm') R[(nArm++ ? 'L' : 'R') + 'uArm'] = X.R;
    else if (pt.k === 'fArmL') R.LfArm = X.R; else if (pt.k === 'fArmR') R.RfArm = X.R;
  }
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], g = k => R[k] || I3;
  const k = M.k, sc = VX * PSC;   // k: escala do modelo; sc: tamanho de 1 cubinho em metros
  const hip = M.bp[M.id('Hips')].slice();
  if (root) { hip[1] += (root[1] - 12) * sc / k; hip[2] += root[2] * sc / k; }
  if (p.sit) hip[1] = (0.755 * PSC + 0.07) / k;   // sentado: quadril no assento
  if (bike && !p.sit) {   // na bicicleta: pernas e braços refeitos com o tamanho do próprio modelo (o boneco de cubinhos tem pernas mais curtas)
    const L = l3dBike(p, M, k); hip[1] = L.hipY; hip[2] = L.hipZ;
    R.Rthigh = L.legs[0][0]; R.Rshin = L.legs[0][1]; R.Rfoot = L.legs[0][2]; R.Lthigh = L.legs[1][0]; R.Lshin = L.legs[1][1]; R.Lfoot = L.legs[1][2];
    R.RuArm = L.arms[0][0]; R.RfArm = L.arms[0][1]; R.LuArm = L.arms[1][0]; R.LfArm = L.arms[1][1];
    if (M.incl && R.torso) R.torso = vMM(vRx(-M.incl), R.torso);
    if (M.key === 'biblia3d') { R.LuArm = vMM(vRz(0.3), vRx(-0.1)); R.LfArm = vMM(R.LuArm, vRx(0.3)); }   // o Bruno guia com uma mão só: a outra leva a Bíblia
  }
  const drive = {
    Hips: g('pelvis'), Spine: rMix(g('pelvis'), g('torso'), 0.35), Spine1: rMix(g('pelvis'), g('torso'), 0.7), Spine2: g('torso'),
    Neck: rMix(g('torso'), g('head'), 0.5), Head: g('head'), LeftShoulder: g('torso'), RightShoulder: g('torso'),
    LeftArm: g('LuArm'), LeftForeArm: g('LfArm'), LeftHand: g('LfArm'), RightArm: g('RuArm'), RightForeArm: g('RfArm'), RightHand: g('RfArm'),
    LeftUpLeg: g('Lthigh'), LeftLeg: g('Lshin'), LeftFoot: g('Lfoot'), LeftToeBase: g('Lfoot'), RightUpLeg: g('Rthigh'), RightLeg: g('Rshin'), RightFoot: g('Rfoot'), RightToeBase: g('Rfoot') };
  // mãos: os dedos vêm do l3dDedos; no gesto "salve" a mão direita fecha e só o dedo do meio fica em pé, com as costas da mão para a frente
  const EM = p.car || p.sit ? null : emoteOf(p), salve = EM && EM.k === 'salve' ? EM.f : 0;
  const FO = p.foE && p.foE.w > 0 && !bike && p.gun === undefined ? p.foE : null, foG = FO ? M.aa([0, 1, 0], -Math.PI / 2 * FO.r) : null;   // celular na mão direita (20b): a palma vira para o rosto e os dedos seguram
  const DG = l3dDedos(p, M, EM, FO, bike);   // quanto cada dedo dobra e abre agora
  const twist = salve ? M.aa([0, 1, 0], (1.45 - Math.PI) * salve) : null;   // meia volta a mais: as costas da mão (não a palma) para quem olha
  const CR = !bike && p.cr ? p.cr.e : null, AW = bike ? 0 : l3aPose(p, M) * (1 - (CR ? CR.w : 0)), A = M.anim;   // animações do Mixamo por cima do que vem do boneco de cubinhos
  if (AW) { const H0 = M.bp[M.id('Hips')]; for (let i = 0; i < 3; i++) hip[i] = hip[i] * (1 - AW) + (H0[i] + A.off[i]) * AW; }
  if (CR) { const Q = carinhoPernas3d(M, hip, CR.C.s * carinhoDims(M).max * CR.w), q_ = Math.min(1, CR.w * 3); for (const n in Q) drive[n] = rMix(drive[n], Q[n], q_); }   // agachado: pés plantados
  let GC = null;
  const GB = bike && !p.sit && M.pal.Left ? {} : null, BAR = GB && BIKES[bikeKind(p)].bar;
  for (const j of M.order) {   // rotação de cada osso (peça do boneco x ajuste de repouso; dedos: dobra sobre o osso de cima) e posição da junta
    const nm = M.names[j]; let D;
    if (M.fgr[j]) { const gr = M.fgr[j], i = (gr >= 16 ? 11 : 0) + ((gr & 15) - 1) * 2, sg = M.seg[j], ab = sg === 1 && M.fsp[j] ? (gr & 15) === 1 ? DG[gr >= 16 ? 23 : 22] : DG[(gr >= 16 ? 11 : 0) + 10] * M.fsa[gr & 15] : 0, Rd = M.aa(M.fax[j], DG[i + (sg === 1 ? 0 : 1)] * (sg === 3 ? 0.8 : 1));
      D = vMM(M.D[M.par[j]], ab ? vMM(M.aa(M.fsp[j], ab), Rd) : Rd); }
    else if (twist && nm === 'RightHand') D = vMM(drive[nm], vMM(twist, M.align[j]));
    else if (foG && nm === 'RightHand') D = vMM(drive[nm], vMM(FO.s > 0 && !FO.eu ? vMM(vRx(1.3 * FO.s), foG) : foG, M.align[j]));   // selfie: o pulso dobra e a mão segura o celular em pé (na minha própria foto a mão fica fora do quadro)
    else D = vMM(drive[nm] || I3, M.align[j]);
    if (GB) { const S = nm === 'LeftArm' ? 'Left' : nm === 'RightArm' ? 'Right' : '';
      if (S && !(S === 'Left' && M.key === 'biblia3d')) { const q = M.par[j], v = vMV(M.D[q], M.bp[j].map((x, i) => x - M.bp[q][i])), G = l3dGuidao(M, S, v.map((x, i) => x + M.J[q][i]), D, BAR, k); for (const b in G) GB[S + b] = G[b]; }
      if (GB[nm]) D = GB[nm]; }
    if (CR && CR.m > 0 && M.pal.Right && /^Right(Arm|ForeArm|Hand)$/.test(nm)) {   // a mão pousa na cabeça do cão, com a palma para baixo
      if (nm === 'RightArm') { const q = M.par[j], v = vMV(M.D[q], M.bp[j].map((x, i) => x - M.bp[q][i])), G = l3dGuidao(M, 'Right', v.map((x, i) => x + M.J[q][i]), D, null, k, CR); GC = { RightArm: G.Arm, RightForeArm: G.ForeArm, RightHand: G.Hand }; }
      if (GC) D = rMix(D, GC[nm], CR.m); }
    const Df = FO && /^Right(Arm|ForeArm|Hand)$/.test(nm) ? D : null;
    if (AW && A.idx[j] >= 0 && !M.fgr[j]) { const Dc = l3aMat(A, j); D = AW > 0.999 ? Dc : rMix(D, Dc, AW); if (Df) D = rMix(D, Df, FO.w); }   // andando com o celular: só o braço direito sai da animação
    M.D[j] = D;
    const pj = M.par[j];
    if (pj < 0) M.J[j] = hip;
    else { const P0 = M.bp[pj], P1 = M.bp[j], Dp = M.D[pj], d0 = P1[0] - P0[0], d1 = P1[1] - P0[1], d2 = P1[2] - P0[2], Jp = M.J[pj];
      M.J[j] = [Jp[0] + Dp[0] * d0 + Dp[1] * d1 + Dp[2] * d2, Jp[1] + Dp[3] * d0 + Dp[4] * d1 + Dp[5] * d2, Jp[2] + Dp[6] * d0 + Dp[7] * d1 + Dp[8] * d2]; }
  }
  // pele: cada vértice segue até 4 ossos; depois vai para o mundo pelo frame do personagem (modelo: x = esquerda, z = frente)
  const fv = caraKey(p), fv_ = fv && CARA.faces.get(fv), ML = fv_ && fv_.ok && fv_.slot >= 0 && rostoLiso(M) || M;   // câmera ligada: rosto liso e sem óculos (18e)
  const { nV, JI, JW, S } = M, P = ML.P, f = k / PSC,   // T já vem com a escala da transformação (p.tfS)
    ax = T.ax, ay = T.ay, az = T.az, o = T.o;
  if (!p.car) { const g = p.sit ? null : floorAt(p.x, p.z);   // pés do 3D (meio do pé, entre o tornozelo e os dedos)
    if (g !== null) for (const S_ of ['Left', 'Right']) { const a = M.J[M.id(S_ + 'Foot')], b = M.J[M.id(S_ + 'ToeBase') >= 0 ? M.id(S_ + 'ToeBase') : M.id(S_ + 'Foot')];
      const x = (a[0] + b[0]) / 2, y = Math.min(a[1], b[1]), z = (a[2] + b[2]) / 2;
      footMark(o[0] + (ax[0] * z + ay[0] * y - az[0] * x) * f, o[1] + (ax[1] * z + ay[1] * y - az[1] * x) * f, o[2] + (ax[2] * z + ay[2] * y - az[2] * x) * f, g); } }
  if (p.l3q && AW) { const q = p.l3q, mj = S_ => M.J[M.id(S_ + 'HandMiddle1') >= 0 ? M.id(S_ + 'HandMiddle1') : M.id(S_ + 'Hand')], J1 = mj(q.both ? 'Left' : q.c.mao), J2 = mj(q.both ? 'Right' : q.c.mao),   // onde está a mão que quica (ou o meio das duas, no arremesso): a bola segue
    x = (J1[0] + J2[0]) / 2, y = (J1[1] + J2[1]) / 2, z = (J1[2] + J2[2]) / 2;
    p.l3h = { x: o[0] + (ax[0] * z + ay[0] * y - az[0] * x) * f, y: o[1] + (ax[1] * z + ay[1] * y - az[1] * x) * f, z: o[2] + (ax[2] * z + ay[2] * y - az[2] * x) * f, c: q.c, fr: q.fr, t: performance.now() }; }
  fotoCab3d(p, M, o, ax, ay, az, f); if (FO && FO.tem) fone3d(B, M, o, ax, ay, az, f, k, vMM(g('RfArm'), vRx(1.6 * FO.s)), FO.s);
  // pele na placa de vídeo: só manda os ossos (já levando ao mundo); a malha de repouso fica guardada na placa (skinUpload). Sem vaga de textura
  // para um modelo com textura, ou placa sem uniforms suficientes, segue o caminho antigo (pele calculada aqui)
  const sl0 = M.UV ? skinSlot(M) : -1, gpuSk = GPU_SKIN && (sl0 >= 0 || !M.UV) && M.names.length <= SKB;
  if (NATAL.on || FESTA.id) natalGorro3d(B, M, p, o, ax, ay, az, f, gpuSk);   // gorro de Papai Noel realista (24e)
  const FC = faceMark3d(p, M, o, ax, ay, az, f, gpuSk);   // câmera ligada: rosto pintado na malha (placa) ou oval na frente do rosto (18d)
  if (gpuSk) {
    if (!ML.gpu) ML.gpu = skinUpload(ML);
    const G = p.gB || (p.gB = new Float32Array(SKB * 12)), c0 = [-az[0] * f, -az[1] * f, -az[2] * f], c1 = [ay[0] * f, ay[1] * f, ay[2] * f], c2 = [ax[0] * f, ax[1] * f, ax[2] * f];
    for (let j = 0; j < M.names.length; j++) { const D = M.D[j] || [1, 0, 0, 0, 1, 0, 0, 0, 1], J = M.J[j] || M.bp[j], b = M.bp[j];
      const t0 = J[0] - (D[0] * b[0] + D[1] * b[1] + D[2] * b[2]), t1 = J[1] - (D[3] * b[0] + D[4] * b[1] + D[5] * b[2]), t2 = J[2] - (D[6] * b[0] + D[7] * b[1] + D[8] * b[2]);
      for (let r = 0; r < 3; r++) { const o4 = j * 12 + r * 4;
        G[o4] = c0[r] * D[0] + c1[r] * D[3] + c2[r] * D[6]; G[o4 + 1] = c0[r] * D[1] + c1[r] * D[4] + c2[r] * D[7]; G[o4 + 2] = c0[r] * D[2] + c1[r] * D[5] + c2[r] * D[8];
        G[o4 + 3] = o[r] + c0[r] * t0 + c1[r] * t1 + c2[r] * t2; } }
    SKINQ.push({ M: ML, B: G, f: sl0 >= 0 ? F_SKIN + sl0 : 0, fc: FC && FC.fc, fz: FC && FC.fz, fe: FC && FC.fe }); return; }
  for (let v = 0; v < nV; v++) {
    const vx = P[v * 3], vy = P[v * 3 + 1], vz = P[v * 3 + 2]; let x = 0, y = 0, z = 0;
    for (let i = 0; i < 4; i++) { const w = JW[v * 4 + i]; if (!w) continue; const j = JI[v * 4 + i], D = M.D[j], b = M.bp[j], J = M.J[j], dx = vx - b[0], dy = vy - b[1], dz = vz - b[2], ww = w / 255;
      x += ww * (J[0] + D[0] * dx + D[1] * dy + D[2] * dz); y += ww * (J[1] + D[3] * dx + D[4] * dy + D[5] * dz); z += ww * (J[2] + D[6] * dx + D[7] * dy + D[8] * dz); }
    S[v * 3] = o[0] + (ax[0] * z + ay[0] * y - az[0] * x) * f; S[v * 3 + 1] = o[1] + (ax[1] * z + ay[1] * y - az[1] * x) * f; S[v * 3 + 2] = o[2] + (ax[2] * z + ay[2] * y - az[2] * x) * f;
  }
  // triângulos com a cor lisa de cada um, escritos direto no buffer do Builder (sem criar arrays por triângulo)
  const { nT, IX } = M, COL = ML.COL, sl = sl0, UV = sl >= 0 ? ML.UV : null, FS_ = F_SKIN + sl; while (B.n + nT * 3 > B.cap) { B.cap *= 2; B._alloc(B.cap); }
  const F = B.f, Bb = B.b, U = B.u;
  for (let t = 0; t < nT; t++) {
    const a = IX[t * 3] * 3, b = IX[t * 3 + 1] * 3, c = IX[t * 3 + 2] * 3;
    const ux = S[b] - S[a], uy = S[b + 1] - S[a + 1], uz = S[b + 2] - S[a + 2], wx = S[c] - S[a], wy = S[c + 1] - S[a + 1], wz = S[c + 2] - S[a + 2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;   // (x, y, z) do modelo vai para (-az, ay, ax) do frame: é uma rotação (sem espelho), então a ordem dos vértices e a normal ficam como estão
    for (let r = 0; r < 3; r++) { const q = r === 0 ? a : r === 1 ? b : c, n = B.n, oo = n * 5, bo = n * 20 + 12;
      F[oo] = S[q]; F[oo + 1] = S[q + 1]; F[oo + 2] = S[q + 2];
      Bb[bo] = Math.round(nx * 127); Bb[bo + 1] = Math.round(ny * 127); Bb[bo + 2] = Math.round(nz * 127);
      if (UV) { const uu = UV[t * 6 + r * 2], vv = UV[t * 6 + r * 2 + 1]; U[bo + 3] = uu & 255; U[bo + 4] = uu >> 8; U[bo + 5] = vv >> 8; U[bo + 6] = vv & 255; U[bo + 7] = FS_; }
      else { U[bo + 4] = COL[t * 3]; U[bo + 5] = COL[t * 3 + 1]; U[bo + 6] = COL[t * 3 + 2]; U[bo + 7] = F_PLAIN; }
      B.n++; }
  }
}

// ================= Lucas / Rimis: musculoso, sem camisa, short e chinelo; cabeça raspada, bigodão, barba rala, brinco, tatuagens =================
function buildLucasVox(B, p, SKN, LS, LS2, LSH, LSH2, INK, INK2) {
  const HB = hex('#1e1813'), STB = hex('#8f6f5a'), STB2 = hex('#a07c64'), WH = hex('#f2ece4');
  const pelvis = vxPart('pelL', (b, put) => { b(-3, 3, 0, 1, -1, 1, LSH); b(-3, 3, 2, 2, -1, 1, LSH2); put(0, 2, 2, hex('#d9d4cc')); put(-1, 1, 2, hex('#d9d4cc')); });   // short cinza com cordão
  const torso = vxPart('torL', (b, put) => {   // tronco em V: cintura estreita, peito largo, peitoral e abdômen marcados
    b(-3, 3, 0, 2, -1, 1, LS); b(-4, 4, 3, 6, -2, 1, LS); b(-3, 3, 7, 7, -2, 1, LS);   // cintura, peito/costas, trapézio
    b(-4, -1, 4, 6, 2, 2, LS); b(1, 4, 4, 6, 2, 2, LS); b(-4, 4, 3, 3, 2, 2, LS2);   // peitorais (com sombra embaixo)
    put(-2, 4, 3, LS2); put(2, 4, 3, LS2);   // mamilos
    for (const y of [0, 1, 2]) { put(-1, y, 2, LS); put(1, y, 2, LS); put(0, y, 2, LS2); }   // gomos do abdômen com a linha no meio
    put(0, 0, 2, hex('#8a6450'));   // umbigo
    b(-1, 1, 8, 8, -1, 1, LS);   // pescoço
    // tatuagem: crânio de dinossauro desenhado no peitoral direito
    const tat = ['.XXXX', 'X.X.X', 'XXXXX', 'X.X..'];
    tat.forEach((row, i) => [...row].forEach((ch, j) => { if (ch === 'X') put(-5 + j, 6 - i, 2, i % 2 ? INK2 : INK); }));
  });
  const head = vxPart('hdLucas9', (b, put) => {   // rosto da foto: cabeça raspada, óculos retangulares, sobrancelhas grossas, bigodão, barba rala grisalha, brinco
    const ST = hex('#8a7466'), ST2 = hex('#a48d7d'), MU = hex('#2b211c'), MU2 = hex('#3d3029'), GL = hex('#6a5248'), SC = hex('#a07a64');
    b(-3, 3, 0, 7, -3, 3, LS); b(-2, 2, -1, -1, -2, 2, LS); b(-2, 2, 8, 8, -2, 2, LS);   // rosto oval, testa alta, topo arredondado
    b(-4, -4, 2, 4, -1, 0, LS2); b(4, 4, 2, 4, -1, 0, LS2);   // orelhas
    put(5, 1, 0, hex('#b9bcc2')); put(5, 0, 0, hex('#8d9096'));   // argola prateada
    // cabelo raspado bem baixinho (máquina zero): só a cor do cabelo rente na pele, sem volume; testa alta livre
    const HA = hex('#3e332c'), HA2 = hex('#56463b'), HA3 = hex('#6d5646');
    for (let x = -3; x <= 3; x++) for (let y = 4; y <= 8; y++) for (let z = -3; z <= 3; z++) {
      const shell = y === 8 ? Math.abs(x) <= 2 && Math.abs(z) <= 2 : (Math.abs(x) === 3 || z === -3 || y === 7);
      if (!shell) continue;
      if (y < 8 && z >= 2) continue;   // testa e têmporas na frente
      if (Math.abs(x) === 3 && y < 6 && z >= 0) continue;   // costeleta curta acima da orelha
      put(x, y, z, [HA, HA2, HA, HA3][(x * 7 + y * 3 + z * 5 + 99) % 4]);
    }
    b(-2, 2, 2, 6, -3, -3, HA); for (let x = -2; x <= 2; x++) put(x, 3, -3, HA2);   // nuca
    // barba rala grisalha no maxilar, queixo e bochecha de baixo
    for (let x = -3; x <= 3; x++) for (let y = -1; y <= 3; y++) for (let z = -2; z <= 3; z++) {
      const out = Math.abs(x) === 3 || z === 3 || y === -1 || (y === 0 && z >= 1);
      if (!out) continue;
      if (z === 3 && y >= 1 && Math.abs(x) <= 2) continue;   // boca e bigode
      if (y >= 2 && Math.abs(x) < 3) continue;
      if (Math.abs(x) === 3 && y === 3 && z < 1) continue;
      put(x, y, z, [ST, ST2, LS2][(x * 5 + y * 3 + z + 30) % 3]);
    }
    b(-3, 3, 2, 2, 3, 3, MU); b(-1, 1, 2, 2, 4, 4, MU2); put(-3, 1, 3, MU); put(3, 1, 3, MU); put(-3, 0, 3, MU2); put(3, 0, 3, MU2);   // bigodão largo descendo nos cantos
    b(-2, 2, 1, 1, 3, 3, hex('#c08378')); put(0, 1, 4, hex('#cf958a'));   // lábios rosados
    b(-1, 1, 3, 3, 4, 4, LS); put(0, 3, 5, LS2); put(0, 2, 4, LS2);   // nariz
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#4a3020')); put(ex + (ex < 0 ? 0 : 1), 4, 3, WH); }   // olhos castanhos
       // sobrancelhas grossas
  });
  const glasses = vxPart('glL2', b => {   // óculos em meia escala: armação retangular fina (meio cubinho)
    const G = hex('#3b2e29');
    for (const sg of [-1, 1]) { b(sg < 0 ? -7 : 1, sg < 0 ? -1 : 7, 7, 7, 8, 8, G); b(sg < 0 ? -7 : 1, sg < 0 ? -1 : 7, 10, 10, 8, 8, G); b(sg * 7, sg * 7, 8, 9, 8, 8, G); b(sg, sg, 8, 9, 8, 8, G);   // aro
      b(sg * 8, sg * 8, 10, 10, 0, 8, G); }   // hastes até a orelha
    b(0, 0, 9, 9, 8, 8, G);   // ponte
    const SB = hex('#2b211c'); b(-7, -2, 11, 11, 7, 7, SB); b(-6, -3, 12, 12, 7, 7, SB); b(2, 7, 11, 11, 7, 7, SB); b(3, 6, 12, 12, 7, 7, SB);   // sobrancelhas grossas logo acima da armação
  });
  const uArm = vxPart('uaL', b => b(-1, 1, -4, 0, -1, 1, (x, y) => y === 0 ? LS2 : LS));   // braço grosso, ombro redondo
  const fArmR = vxPart('faLr', b => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2); });
  const fArmL = vxPart('faLl', (b, put) => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2);   // antebraço esquerdo tatuado: lua e pinheiros
    put(0, -1, 0, INK2); put(-1, -3, 0, INK); put(-1, -4, 0, INK2); put(0, -4, -1, INK); put(-1, -2, -1, INK2); });
  const fArmGun = vxPart('fgL', b => { b(-1, 0, -4, -1, -1, 0, LS); b(-1, 0, -5, -5, -1, 0, LS2); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const thigh = vxPart('thL', b => { b(-1, 1, -3, -1, -1, 1, LSH); b(-1, 1, -4, -4, -1, 1, LSH2); b(-1, 1, -6, -5, -1, 1, LS); });   // short até o meio da coxa
  const shin = vxPart('shL', b => b(-1, 1, -3, -1, -1, 1, (x, y, z) => z === 1 && y === -1 ? LS2 : LS));
  const foot = vxPart('ftL', (b, put) => { b(-1, 1, -3, -3, -2, 3, hex('#1d1d20')); b(-1, 1, -2, -2, -1, 3, LS); put(0, -2, 2, hex('#1d1d20')); b(-1, 1, -2, -2, 1, 1, hex('#1d1d20')); b(-1, 1, -1, -1, -1, 0, LS2); });   // chinelo de dedo
  rigVox(B, p, { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL, fArmR, fArmGun, skin: LS }, 5.5);
}
// esqueleto animado comum dos personagens em cubinhos com peças próprias (Lucas, Camila...)
function rigVox(B, p, Pt, shX) {
  const { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL, fArmR, fArmGun } = Pt;
  const t = performance.now() / 1000, w = p.sit ? 0 : Math.min(1, (p.speed || 0) / 3), ph = p.walk || 0, s_ = Math.sin(ph), c_ = Math.cos(ph), br = Math.sin(t * 1.8 + (p.x || 0)) * (1 - w);
  const rn = p.sit || p.car ? 0 : Math.max(0, Math.min(1, ((p.speed || 0) - 5) / 5));   // corrida
  const bob = w * (-0.55 + 0.55 * Math.abs(c_)) * (1 - rn) + rn * (-0.2 + 1.1 * Math.abs(c_)) + br * 0.08 - (p.land > 0 ? Math.sin(p.land / 0.2 * Math.PI) * 1.1 : 0);   // amortece a queda
  const BK = p.car ? bikeRig(p) : null;
  const root = BK ? { R: vRy(0), t: [0, BK.y, BK.z] } : { R: vMM(vRy(w * s_ * 0.12), vRz(w * c_ * 0.035)), t: [0, 12 + bob, 0] };
  const EM = BK ? null : emoteOf(p); emoteRoot(EM, root); const FO = foneEstado(p, EM);   // celular na mão (20b)
  const CR = carinhoEstado(p, EM, FO), KC = CR ? carinhoCorpo(CR, carinhoDims(Pt.pose3d ? M3D[charOf(p)].M : null)) : null; if (KC) { root.t[1] -= KC.H / (VX * PSC); root.t[2] -= KC.tras / (VX * PSC); }   // carinho no cachorro (17a)
  const out = [[pelvis, root]];
  const tor = vX(root, [0, 3, 0], BK ? vRx(-BK.lean) : vMM(vRy(-w * s_ * (0.22 + 0.1 * rn)), vRx(-0.06 * w + 0.3 * rn + br * 0.02)));
  if (KC) tor.R = vMM(tor.R, vRx(-KC.incl));
  out.push([torso, tor]);
  const CH = caraCab(p);   // câmera ligada com 🙂 CABEÇA: a cabeça segue a da pessoa (18d)
  const hdM = vX(tor, [0, 9, 0], CH || vMM(vRy(w * s_ * 0.12 * (1 - rn * 0.5)), vRx(0.04 * w * Math.abs(c_) - 0.22 * rn - br * 0.02 + FO.cab)));   // correndo: cabeça olha para a frente
  if (KC) hdM.R = vMM(hdM.R, vRx(KC.incl * 0.35));
  out.push([head, hdM]); if (glasses && !mascaraDe(p)) out.push([glasses, { R: hdM.R.map(v => v * 0.5), t: hdM.t }]);
  if (Pt.extraTor) out.push([Pt.extraTor, tor]);
  for (const sd of [-1, 1]) {
    const q = sd < 0 ? ph : ph + Math.PI, ls = Math.sin(q);
    let hip, knee, ank;
    if (BK) [hip, knee, ank] = BK.legs[sd < 0 ? 0 : 1];
    else if (p.sit) { hip = Math.PI / 2; knee = Math.PI / 2; ank = 0; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); hip = (0.55 + (sd < 0 ? 0.25 : -0.05)) * k; knee = 1.15 * k; ank = 0.35 * k; }   // no ar: encolhe as pernas
    else { hip = w * ls * 0.48; knee = w * (0.08 + 0.75 * Math.max(0, -Math.sin(q - 0.5)) ** 1.4) + (1 - w) * 0.03; ank = knee - hip + w * 0.18 * Math.max(0, Math.cos(q));
      if (rn > 0) { const hR = 0.15 + ls * 0.8 + 0.25 * Math.max(0, Math.cos(q)), kR = 0.25 + 1.55 * Math.max(0, -Math.sin(q - 0.9)) ** 1.2 + 0.5 * Math.max(0, ls), aR = kR - hR - 0.15;
        hip = hip * (1 - rn) + hR * rn; knee = knee * (1 - rn) + kR * rn; ank = ank * (1 - rn) + aR * rn; } }
    if (KC) { const q_ = carinhoPernas(KC, sd), k_ = Math.min(1, CR.w * 3); hip += (q_[0] - hip) * k_; knee += (q_[1] - knee) * k_; ank += (q_[2] - ank) * k_; }
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), shn = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(shn, [0, -3, 0], vRx(p.sit ? 0 : ank));
    out.push([thigh, th], [shin, shn], [foot, ft]); if (Pt.coat) out.push([Pt.coat, th]); if (!BK && !p.sit) (p.ftV || (p.ftV = []))[sd < 0 ? 0 : 1] = ft;
    const armed = p.gun !== undefined && sd < 0;
    let sw = -w * ls * 0.5 + br * 0.03 * sd, el = 0.22 + w * (0.25 + 0.3 * Math.max(0, -ls));
    if (rn > 0) { sw = sw * (1 - rn) + (-ls * 0.95 + 0.15) * rn; el = el * (1 - rn) + (1.35 + 0.25 * Math.max(0, ls)) * rn; }   // braços dobrados, balançando forte
    if (p.sit) { sw = 0.35; el = 0.6; }
    else if (p.jy > 0.02 || p.climbY < -0.05) { const k = Math.min(1, Math.max(p.jy, -(p.climbY || 0)) / 0.25); sw = sw * (1 - k) - 0.55 * k; el = el * (1 - k) + 0.9 * k; }   // braços sobem no ar
    if (BK) { sw = BK.sw; el = BK.el; }
    let erz = 0; if (!armed) [sw, el, erz] = emoteArm(EM, sd, sw, el);
    if (sd < 0 && !armed && FO.w > 0) [sw, el, erz] = foneBraco(FO, sw, el, erz, /^carlos/.test(charOf(p) || ''));
    if (KC && sd > 0) { sw += (0.1 + KC.incl - sw) * CR.w; el += (0.45 - el) * CR.w; }   // a outra mão descansa perto do joelho
    if (armed) { sw = Math.PI / 2 + p.gun; el = 0; }
    const ua = vX(tor, [sd * shX, 6, 0], vMM(vRx(sw), vRz(sd * (armed ? 0 : (shX > 5 ? 0.14 : 0.06) + 0.02 * br) + erz)));
    const fa = vX(ua, [0, -4.5, 0], vRx(el));
    if (CR && sd < 0 && !armed) { const v_ = VX * PSC, G = bracoAte(ua.t, [CR.al[0] / v_, CR.al[1] / v_ + 0.6, CR.al[2] / v_], 4.5, 4.6, [-0.9, -0.1, -0.5], ua.R); ua.R = rMix(ua.R, G[0], CR.m); fa.R = rMix(fa.R, G[1], CR.m); fa.t = vMV(ua.R, [0, -4.5, 0]).map((x, i) => x + ua.t[i]); }
    const off = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
    out.push([uArm, off(ua)], [armed ? fArmGun : sd > 0 ? fArmL : fArmR, off(fa)]);
    if (EM && EM.k === 'salve' && sd < 0 && !armed && EM.f > 0.6) salveHand(out, off(fa), Pt.skin || hex('#c9946f'));
    if (FO.tem && sd < 0 && !armed && !Pt.pose3d) foneVox(out, off(fa), FO.s);
  }
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.755 * PSC : floorAt(p.x, p.z) + 0.02 + (p.car ? 0 : (p.jy || 0) + (p.climbY || 0) + (p.by || 0)), p.z, p.a), PSC * (p.tfS ?? 1));
  if (!Pt.pose3d) vxFeet(p, T, !!BK);
  const hdc = (NATAL.on || FESTA.id) && !Pt.pose3d ? natalGorroVox(out, head, hdM, BASE_OF_3D[charOf(p)] || charOf(p) || 'lucas', p) : head;   // gorro de Papai Noel (24e)
  if (!Pt.pose3d) { faceMark(p, T, hdc, hdM); fotoCabVox(p, T, hdM); }   // no 3D o rosto vai pelo osso da cabeça (faceMark3d, no l3dDraw)
  if (Pt.pose3d) return Pt.pose3d(B, T, out, p, BK);   // modelo 3D com esqueleto: usa os mesmos ângulos das juntas
  vxDraw(B, T, out);
}

// ================= Camila: jaleco branco, estetoscópio no pescoço, cabelo comprido escuro, óculos, sorriso largo e lábios carnudos =================
function buildCamilaVox(B, p) {
  const S = hex('#d9a587'), S2 = hex('#c48f72'), HB = hex('#2e1d14'), HB2 = hex('#45291b'), WH = hex('#f7f7f4'), WH2 = hex('#e4e6e8'), SC = hex('#5b8fbf'), SC2 = hex('#4a7aa8'), TUB = hex('#2a2c31'), MET = hex('#c9ccd2'), PN = hex('#30415c'), PN2 = hex('#26354d');
  const pelvis = vxPart('pelCam', b => { b(-3, 3, 0, 2, -1, 1, WH); b(-1, 1, 0, 2, 2, 2, WH2); });
  const torso = vxPart('torCam', (b, put) => {   // jaleco aberto em V mostrando a blusa azul, bolsos, botões; estetoscópio pendurado no pescoço
    b(-3, 3, 0, 6, -1, 1, WH); b(-3, 3, 0, 6, 2, 2, WH);
    b(-1, 1, 3, 6, 2, 2, SC); put(0, 2, 2, SC2); put(0, 6, 2, S); put(0, 7, 1, S);   // decote em V com a blusa azul
    b(-2, -2, 4, 6, 2, 2, WH2); b(2, 2, 4, 6, 2, 2, WH2);   // lapelas
    b(-3, -2, 0, 1, 3, 3, WH2); b(2, 3, 0, 1, 3, 3, WH2); b(-3, -2, 4, 4, 3, 3, WH2);   // bolsos
    for (const y of [1, 3]) put(-1, y, 3, hex('#bfc3c9'));   // botões
    b(-1, 1, 7, 7, -1, 1, S);   // pescoço
    // estetoscópio: tubo por trás do pescoço, descendo pelos dois lados do peito; auscultador prateado na ponta
    b(-2, 2, 7, 7, -2, -2, TUB); put(-2, 7, -1, TUB); put(2, 7, -1, TUB); put(-2, 7, 0, TUB); put(2, 7, 0, TUB); put(-2, 7, 1, TUB); put(2, 7, 1, TUB);
    for (let y = 3; y <= 6; y++) { put(-2, y, 3, TUB); put(2, y, 3, TUB); }
    put(2, 2, 3, MET); put(2, 1, 3, MET); put(-2, 2, 3, MET); put(-2, 2, 4, MET);
  });
  const head = vxPart('hdCam', (b, put) => {
    b(-3, 3, 0, 7, -3, 3, S); b(-2, 2, -1, -1, -2, 2, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    put(-3, 2, 3, hex('#e2a68f')); put(3, 2, 3, hex('#e2a68f'));   // bochechas do sorriso
    for (const ex of [-2, 1]) { put(ex + (ex < 0 ? 1 : 0), 4, 3, hex('#2a1810')); put(ex + (ex < 0 ? 0 : 1), 4, 3, hex('#3b2418')); }   // olhos escuros, apertadinhos do sorriso
    b(-1, 1, 3, 3, 4, 4, S); put(0, 3, 5, S2);   // nariz
    // sorriso largo com dentes e lábios carnudos
    b(-2, 2, 2, 2, 3, 3, hex('#c0605f')); b(-1, 1, 2, 2, 4, 4, hex('#c86a68')); put(-3, 2, 3, hex('#b45a58')); put(3, 2, 3, hex('#b45a58'));
    b(-2, 2, 1, 1, 3, 3, hex('#f5f2ec'));
    b(-2, 2, 0, 0, 3, 3, hex('#c56f6d')); b(-1, 1, 0, 0, 4, 4, hex('#d27d7a')); put(0, -1, 4, hex('#c56f6d'));
    // cabelo castanho-escuro, liso e comprido, repartido de lado, caindo pelos ombros
    b(-4, 4, 7, 8, -4, 2, HB); b(-3, 3, 9, 9, -3, 1, HB2); b(-3, 3, 7, 7, 3, 3, HB);
    for (const [x, y] of [[-3, 6], [-2, 6], [-3, 5], [2, 6], [3, 6], [3, 5]]) put(x, y, 3, HB);   // franja aberta de lado
    put(-1, 9, 1, S2);   // risca
    b(-4, -4, -4, 6, -4, 1, HB); b(4, 4, -4, 6, -4, 1, HB); b(-5, -5, -5, 5, -3, 1, HB2); b(5, 5, -5, 5, -3, 1, HB2);   // laterais compridas
    b(-4, 4, -6, 7, -4, -4, HB); b(-3, 3, -7, -5, -5, -5, HB2);   // costas: cabelo até abaixo dos ombros
    b(-5, -4, -6, -1, 2, 3, HB); b(4, 5, -6, -1, 2, 3, HB);   // mechas na frente dos ombros
  });
  const glasses = vxPart('glCam', b => {   // óculos meio-aro: barra de cima escura, aro de baixo fino prateado
    const G = hex('#2a2626'), G2 = hex('#a9adb3');
    for (const sg of [-1, 1]) { const a = sg < 0 ? -7 : 1, c = sg < 0 ? -1 : 7; b(a, c, 10, 11, 8, 8, G); b(a, c, 7, 7, 8, 8, G2); b(sg * 7, sg * 7, 8, 9, 8, 8, G2); b(sg * 8, sg * 8, 10, 10, 0, 8, G); }
    b(0, 0, 10, 10, 8, 8, G2);
    const SB = hex('#3a2418'); b(-6, -2, 12, 12, 7, 7, SB); b(2, 6, 12, 12, 7, 7, SB);   // sobrancelhas
  });
  const uArm = vxPart('uaCam', b => b(-1, 0, -4, 0, -1, 1, (x, y) => y === 0 ? WH2 : WH));
  const fArm = vxPart('faCam', b => { b(-1, 0, -4, -1, -1, 0, WH); b(-1, 0, -4, -4, -1, 0, WH2); b(-1, 0, -5, -5, -1, 0, S); });
  const fArmGun = vxPart('fgCam', b => { b(-1, 0, -4, -1, -1, 0, WH); b(-1, 0, -5, -5, -1, 0, S); b(-1, 0, -11, -6, 0, 0, hex('#26282c')); b(-1, 0, -7, -6, 1, 2, hex('#3a3d42')); b(-1, 0, -11, -11, -1, -1, hex('#e8e4d6')); });
  const thigh = vxPart('thCam', b => b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? PN2 : PN));   // calça azul-marinho
  const coat = vxPart('coCam', b => { b(-2, 2, -4, -1, -2, 2, WH); b(-2, 2, -4, -4, -2, 2, WH2); });   // jaleco comprido até o meio da coxa
  const shin = vxPart('shCam', b => b(-1, 1, -3, -1, -1, 1, (x, y) => y === -3 ? PN2 : PN));
  const foot = vxPart('ftCam', b => { b(-1, 1, -3, -3, -2, 3, hex('#d7d9dc')); b(-1, 1, -2, -1, -1, 3, WH); b(-1, 1, -2, -2, 3, 3, hex('#d7d9dc')); });   // tênis branco
  rigVox(B, p, { pelvis, torso, head, glasses, thigh, shin, foot, uArm, fArmL: fArm, fArmR: fArm, fArmGun, coat, skin: S }, 4.5);
}

// ================= bicicleta do jogador (BMX prateada) + pose de quem pedala =================
function firstName(n) { return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().split(/\s+/)[0]; }
// bike de cada um: o Bruno anda de BMX prateada; os outros numa bicicleta comum igual à do Portela, da cor da camisa
const BIKE_PSC = PSC / 0.95;   // a do Portela, na escala do jogador
const BIKES = {
  bmx: { seat: [-0.22, 0.72], hip: [-0.22, 0.72 + 0.6 * VX * PSC], ped: [-0.05, 0.27], pr: 0.1, bar: [0.26, 0.98, 0.3], lean: 0.32, ank: 3.1, wr: 0.25 },
  city: { hip: [-0.2 * BIKE_PSC, 0.86 * BIKE_PSC], ped: [-0.05 * BIKE_PSC, 0.33 * BIKE_PSC], pr: 0.17 * BIKE_PSC, bar: [0.38 * BIKE_PSC, 1.12 * BIKE_PSC, 0.28 * BIKE_PSC], lean: 0.42, ank: 3.1, wr: 0.33 * BIKE_PSC }
};
function bikeKind(p) { return (BASE_OF_3D[charOf(p)] || charOf(p)) === 'biblia' ? 'bmx' : 'city'; }
function bikeColor(p, look) {   // cor da camisa que aparece no personagem
  const sk = BASE_OF_3D[charOf(p)] || charOf(p);
  return sk === 'lucas' ? hex('#3d4148') : sk === 'camila' ? hex('#f7f7f4') : sk === 'manoel' ? hex('#141416') : (look && look.shirt) || SHIRT;
}
function bikeMesh(B, p, look) {
  const kind = bikeKind(p), S = BIKES[kind], ped = p.ped || 0, wr = p.wr || 0, tire = hex('#17181b'), chrome = hex('#e3e6ea');
  const K = frame(p.x, floorAt(p.x, p.z) + 0.02, p.z, p.a);
  const pedals = (cx, cy, pr, sw, fr) => { for (const sd of [-1, 1]) { const a = ped + (sd > 0 ? 0 : Math.PI), px = cx + Math.cos(a) * pr, py = cy - Math.sin(a) * pr;
    beam(B, P(K, cx, cy, sd * sw), P(K, px, py, sd * sw), 0.025, chrome); box(B, K, px - 0.06, px + 0.06, py - 0.015, py + 0.015, sd * sw + (sd > 0 ? 0 : -0.1), sd * sw + (sd > 0 ? 0.1 : 0), hex('#2a2a2a'), hex('#2a2a2a')); } };
  if (kind === 'bmx') {   // BMX prateada do Bruno
    const rr = 0.25, fr = hex('#b9bec6');
    const wheel = cu => { for (let q = 0; q < 12; q++) { const b0 = q / 12 * Math.PI * 2, b1 = (q + 1) / 12 * Math.PI * 2; beam(B, P(K, cu + Math.cos(b0) * rr, rr + Math.sin(b0) * rr, 0), P(K, cu + Math.cos(b1) * rr, rr + Math.sin(b1) * rr, 0), 0.07, tire); }
      for (let q = 0; q < 4; q++) { const b = q / 4 * Math.PI - wr; beam(B, P(K, cu - Math.cos(b) * rr * 0.9, rr - Math.sin(b) * rr * 0.9, 0), P(K, cu + Math.cos(b) * rr * 0.9, rr + Math.sin(b) * rr * 0.9, 0), 0.014, chrome); } };
    wheel(-0.42); wheel(0.42);
    const rear = P(K, -0.42, rr, 0), crank = P(K, S.ped[0], S.ped[1], 0), seat = P(K, S.seat[0], S.seat[1] - 0.06, 0), head = P(K, 0.3, 0.72, 0), front = P(K, 0.42, rr, 0);
    beam(B, rear, crank, 0.04, fr); beam(B, rear, seat, 0.04, fr); beam(B, crank, seat, 0.05, fr); beam(B, crank, head, 0.055, fr); beam(B, seat, head, 0.05, fr); beam(B, head, front, 0.04, chrome);
    box(B, K, S.seat[0] - 0.12, S.seat[0] + 0.12, S.seat[1] - 0.06, S.seat[1] - 0.01, -0.06, 0.06, tire, tire);
    beam(B, head, P(K, S.bar[0], S.bar[1], 0), 0.035, chrome); beam(B, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.035, chrome);
    for (const sv of [-S.bar[2], S.bar[2]]) beam(B, P(K, S.bar[0], S.bar[1], sv), P(K, S.bar[0], S.bar[1], sv - Math.sign(sv) * 0.1), 0.05, tire);   // manoplas ao longo do guidão, onde as mãos seguram
    pedals(S.ped[0], S.ped[1], S.pr, 0.07);
    return;
  }
  // bicicleta comum (como a do Portela), quadro da cor da camisa
  const k = BIKE_PSC, rr = 0.33 * k, fr = bikeColor(p, look), steel = hex('#9aa0a6');
  const wheel = cu => { for (let q = 0; q < 12; q++) { const a0 = q / 12 * Math.PI * 2, a1 = (q + 1) / 12 * Math.PI * 2; beam(B, P(K, cu + Math.cos(a0) * rr, rr + Math.sin(a0) * rr, 0), P(K, cu + Math.cos(a1) * rr, rr + Math.sin(a1) * rr, 0), 0.055, tire); }
    for (let q = 0; q < 4; q++) { const b = q / 4 * Math.PI - wr; beam(B, P(K, cu - Math.cos(b) * rr * 0.92, rr - Math.sin(b) * rr * 0.92, 0), P(K, cu + Math.cos(b) * rr * 0.92, rr + Math.sin(b) * rr * 0.92, 0), 0.012, steel); } };
  wheel(-0.52 * k); wheel(0.52 * k);
  // selim na altura de quem pedala: o boneco de cubinhos tem pernas curtas e senta mais baixo (o selim não pode ficar dentro da barriga)
  const sTop = BASE_OF_3D[charOf(p)] && m3dGet(charOf(p)).ok ? 1.06 * k : Math.min(1.06 * k, bikeRig(p).y * VX * PSC + 0.01), sDy = sTop - 1.06 * k;
  const rear = P(K, -0.52 * k, rr, 0), crank = P(K, S.ped[0], S.ped[1], 0), seatP = P(K, -0.18 * k, 0.92 * k + sDy, 0), head = P(K, 0.42 * k, 0.95 * k, 0), front = P(K, 0.52 * k, rr, 0);
  beam(B, rear, crank, 0.04, fr); beam(B, rear, seatP, 0.04, fr); beam(B, crank, seatP, 0.045, fr); beam(B, crank, head, 0.05, fr); beam(B, seatP, head, 0.045, fr); beam(B, head, front, 0.04, fr);
  box(B, K, -0.32 * k, -0.08 * k, sTop - 0.06 * k, sTop, -0.07, 0.07, tire, tire);
  beam(B, P(K, 0.42 * k, 0.95 * k, 0), P(K, S.bar[0], S.bar[1], 0), 0.03, steel);
  beam(B, P(K, S.bar[0], S.bar[1], -S.bar[2]), P(K, S.bar[0], S.bar[1], S.bar[2]), 0.03, steel);
  for (const sv of [-S.bar[2], S.bar[2]]) beam(B, P(K, S.bar[0], S.bar[1], sv), P(K, S.bar[0], S.bar[1], sv - Math.sign(sv) * 0.1), 0.045, tire);
  pedals(S.ped[0], S.ped[1], S.pr, 0.08);
}
function bikeRig(p) {   // em cubinhos (escala PSC): quadril no selim, bola do pé no pedal (ponta do pé desce no fundo da pedalada), mãos no guidão
  const kind = bikeKind(p), S = BIKES[kind], u = 1 / (VX * PSC), hipZ = S.hip[0] * u, lean = S.lean, ped = p.ped || 0, FB = 1.5, REACH = 6 + 3 - 0.25;
  const ankAt = a => { const ph = 0.12 + 0.38 * Math.max(0, Math.sin(a)), c = Math.cos(ph), s = Math.sin(ph);   // ph: ponta do pé para baixo
    const pz = (S.ped[0] + Math.cos(a) * S.pr) * u, py = (S.ped[1] - Math.sin(a) * S.pr) * u;   // onde está o pedal
    return [pz - (FB * c - S.ank * s), py + (FB * s + S.ank * c), ph]; };
  if (S.hipY === undefined) {   // abaixa o quadril o necessário para o pé alcançar o pedal lá embaixo
    let hy = S.hip[1] * u;
    for (let k = 0; k < 40; k++) { let mx = 0; for (let q = 0; q < 24; q++) { const [z, y] = ankAt(q / 24 * Math.PI * 2); mx = Math.max(mx, Math.hypot(z - hipZ, y - hy)); } if (mx <= REACH) break; hy -= 0.1; }
    S.hipY = hy;
  }
  const hipY = S.hipY;
  const legs = [-1, 1].map(sd => { const a = ped + (sd > 0 ? Math.PI : 0), [az, ay, ph] = ankAt(a);   // o lado +x do boneco fica no lado -v da bicicleta (vxDraw): perna esquerda = pedal de fase ped+π
    const [th, al, kb] = ik2(6, 3, az - hipZ, ay - hipY); return [th + al, kb, kb - (th + al) - ph]; });
  const sy = hipY + 3 + 6 * Math.cos(lean), sz = hipZ + 6 * Math.sin(lean), [ath, aal, akb] = ik2(4.5, 5, S.bar[0] * u - sz, S.bar[1] * u - sy);
  return { y: hipY, z: hipZ, lean, legs, sw: ath - aal + lean, el: akb };
}
// ---- transformação Lucas <-> Lucas 3D (tecla T ou botão ✨ nos emotes): gira, encolhe numa nuvem de faíscas, clarão e o outro surge ----
const TF_D = 1.6, TF_MID = 0.8;
function tfToggle() {
  const base = BASE_OF_3D[MY_CHAR] || MY_CHAR, k3 = TO_3D[base]; if (!k3 || !podeUsar(k3)) return false;   // só quem tem versão 3D
  if (player.tf || player.car || player.sit) return true;
  const m = m3dGet(k3); if (!m.ok) { m.load(); const t0 = performance.now(), w = () => { if (m.ok) tfToggle(); else if (performance.now() - t0 < 15000) setTimeout(w, 200); }; setTimeout(w, 200); return true; }   // espera o modelo baixar
  MY_CHAR = MY_CHAR === k3 ? base : k3;
  const N = window.__net; if (N) { N.char = MY_CHAR; try { const s = JSON.parse(localStorage.getItem('mdc_profile') || '{}'); s.k = MY_CHAR; localStorage.setItem('mdc_profile', JSON.stringify(s)); } catch (e) {} }
  tfSound(); return true;
}
function tfSound() {   // subida brilhante + estalo no clarão
  if (typeof AMB === 'undefined' || !AMB.ac || !AMB.on) return; const t = AMB.ac.currentTime + 0.01;
  tone(t, TF_MID, [220, 1700], 0.22, AMB.bus, { type: 'triangle', vib: [9, 40], at: 0.05 });
  for (let k = 0; k < 6; k++) tone(t + 0.1 + k * 0.1, 0.25, [1200 + k * 260, 1500 + k * 300], 0.08, AMB.bus, { at: 0.004 });
  for (const [m, a] of [[1, 0.3], [1.5, 0.18], [2, 0.14], [3, 0.08]]) tone(t + TF_MID, 1.1, [523 * m, 520 * m], a, AMB.bus, { at: 0.003 });
}
function tfBegin(B, p) {   // devolve o personagem a desenhar durante a transformação (ou null) e ajusta giro/escala/altura
  const k = charOf(p), now = performance.now();
  if (p.tfK !== undefined && p.tfK !== k && (TO_3D[p.tfK] === k || TO_3D[k] === p.tfK)) { p.tf = { t0: now, from: p.tfK, to: k }; if (BASE_OF_3D[k]) m3dGet(k).load(); }
  p.tfK = k;
  if (!p.tf) return null;
  const t = (now - p.tf.t0) / 1000; if (t >= TF_D || p.car || p.sit) { p.tf = null; p.tfS = undefined; return null; }
  const u = t / TF_D, ease = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2;
  const o = { sk: t < TF_MID ? p.tf.from : p.tf.to, a: p.a, by: p.by };
  if (t < TF_MID) p.tfS = Math.max(0.02, 1 - (t / TF_MID) ** 2.2);   // encolhe girando
  else { const v = (t - TF_MID) / (TF_D - TF_MID) - 1; p.tfS = Math.max(0.02, 1 + 2.7 * v ** 3 + 1.7 * v ** 2); }   // cresce passando um pouco do tamanho e volta
  p.a = o.a + ease * Math.PI * 4; p.by = (p.by || 0) + Math.sin(u * Math.PI) * 0.45;
  // faíscas: espiral de cubinhos dourados, brancos e azuis subindo em volta
  const y0 = floorAt(p.x, p.z), gl = [hex('#ffd34d'), hex('#fff6d8'), hex('#8fd3ff'), hex('#ffb13b')];
  for (let i = 0; i < 64; i++) {
    const h = ((i * 0.618 + t * 0.85) % 1), r = (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (0.7 + 0.5 * ((i * 37) % 10) / 10), an = i * 2.4 + t * (5 + (i % 5));
    const sz = 0.018 + 0.03 * Math.sin(Math.PI * h) * Math.sin(Math.PI * u), c = gl[i % 4], T = frame(p.x + Math.cos(an) * r, y0 + 0.05 + h * 2.1, p.z + Math.sin(an) * r, an);
    box(B, T, -sz, sz, -sz, sz, -sz, sz, c, c, F_GLOW);
  }
  // clarão: anel no chão que se abre e coluna de luz no meio da troca
  const fl = Math.max(0, 1 - Math.abs(t - TF_MID) / 0.2);
  if (fl > 0) {
    const R = 0.3 + (t - TF_MID + 0.2) * 3.5, n = 28, c = hex('#fff2b0');
    for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2, T = frame(p.x + Math.cos(an) * R, y0 + 0.04, p.z + Math.sin(an) * R, an + Math.PI / 2), w = R * Math.PI / n;
      box(B, T, -w, w, 0, 0.04 * fl, -0.05 * fl, 0.05 * fl, c, c, F_GLOW); }
    const T = frame(p.x, y0, p.z, 0), w = 0.07 * fl; box(B, T, -w, w, 0, 3.2 * fl, -w, w, hex('#fffbe8'), hex('#fff1c2'), F_GLOW);
  }
  return o;
}
function tfEnd(p, o) { p.a = o.a; p.by = o.by; }
function buildPlayer(B, p, look) {
  p = p || player; look = look || { shirt: SHIRT, car: PCAR };
  let SHIRT_ = look.shirt; const CAR_ = look.car;
  if (p.car) bikeMesh(B, p, look);   // de bicicleta: desenha a bike e o personagem pedalando
  const tfo = tfBegin(B, p); let sk = tfo ? tfo.sk : charOf(p); const skB = BASE_OF_3D[sk] || sk; const SKN = skB === 'miguel' ? hex('#c99878') : skB === 'kiko' ? hex('#d6a17c') : skB === 'carlos' ? hex('#d9a684') : skB === 'manoel' ? hex('#d8ab92') : skB === 'biblia' ? hex('#b98563') : skB === 'lucas' ? hex('#cf9c78') : skB === 'camila' ? hex('#d9a587') : SKIN;
  if (tfo) { buildPlayerVox(B, p, look, sk, SKN); tfEnd(p, tfo); return; }
  if (p === player || Math.hypot(p.x - player.x, p.z - player.z) < 45) { buildPlayerVox(B, p, look, sk, SKN); return; }   // perto: modelo detalhado; longe: o simples
  const T = scaleT(frame(p.x, p.sit ? p.sit.y - 0.75 * PSC : floorAt(p.x, p.z) + 0.02 + (p.jy || 0) + (p.climbY || 0) + (p.by || 0), p.z, p.a), PSC);
  const sw = p.sit ? 0 : Math.sin(p.walk) * 0.7 * Math.min(1, p.speed / 3);
  const bob = Math.abs(Math.cos(p.walk)) * 0.06 * Math.min(1, p.speed / 3);
  const Tb = { o: [T.o[0], T.o[1] + bob, T.o[2]], ax: T.ax, ay: T.ay, az: T.az };
  // legs
  if (p.sit) for (const v of [-0.17, 0.17]) {   // sentado: coxa para a frente, canela para baixo
    box(B, Tb, -0.12, 0.42, 0.75, 0.97, v - 0.11, v + 0.11, SHORTS, SHORTS);
    box(B, Tb, 0.26, 0.48, 0.38, 0.86, v - 0.11, v + 0.11, SHORTS, SHORTS);
    box(B, Tb, 0.255, 0.485, 0.38, 0.46, v - 0.115, v + 0.115, hex('#1f3a6e'), hex('#1f3a6e'));
    box(B, Tb, 0.25, 0.6, 0.28, 0.4, v - 0.12, v + 0.12, SHOE, SHOE);
  } else
  for (const [v, ph] of [[-0.17, sw], [0.17, -sw]]) {
    const L = swing(Tb, 0, 0.85, v, ph);
    if (sk === 'lucas') { box(B, L, -0.13, 0.13, -0.3, 0.02, -0.12, 0.12, hex('#3d4148'), hex('#3d4148')); box(B, L, -0.11, 0.11, -0.84, -0.3, -0.1, 0.1, SKN, SKN); box(B, L, -0.12, 0.24, -0.88, -0.84, -0.11, 0.11, hex('#1d1d20'), hex('#1d1d20')); continue; }   // short, perna de fora, chinelo
    box(B, L, -0.12, 0.12, -0.78, 0.02, -0.11, 0.11, SHORTS, SHORTS);      // calça até o tornozelo
    box(B, L, -0.125, 0.125, -0.78, -0.7, -0.115, 0.115, hex('#1f3a6e'), hex('#1f3a6e')); // barra da calça
    box(B, L, -0.13, 0.22, -0.88, -0.76, -0.12, 0.12, SHOE, SHOE);
  }
  if (sk === 'lucas') SHIRT_ = SKN;   // sem camisa
  if (sk === 'camila') SHIRT_ = hex('#f7f7f4');   // jaleco
  box(B, Tb, -0.18, 0.18, 0.8, 1.45, -0.3, 0.3, SHIRT_, SHIRT_);
  if (sk !== 'lucas') box(B, Tb, 0.181, 0.19, 1.05, 1.3, -0.12, 0.12, SHIRT2, SHIRT2);
  for (const [v, ph] of [[-0.39, -sw], [0.39, sw]]) {
    const armed = p.gun !== undefined && v > 0;   // pegador: braço direito aponta para a mira com a arma
    const bib = sk === 'biblia' && v < 0;   // Bruno / Mendes: bíblia na mão esquerda, junto ao peito
    const A = swing(Tb, 0, 1.42, v, armed ? Math.PI / 2 + p.gun : bib ? 0.85 + ph * 0.1 : ph * 0.9);
    box(B, A, -0.09, 0.09, -0.3, 0.03, -0.09, 0.09, sk === 'lucas' ? SKN : SHIRT_, sk === 'lucas' ? SKN : SHIRT_);
    box(B, A, -0.08, 0.08, -0.62, -0.3, -0.08, 0.08, SKN, SKN);
    if (bib) {
      const BK = hex('#1c1714'), BK2 = hex('#2a211c'), PG = hex('#f1ead6'), GD = hex('#d8b24a');
      box(B, A, -0.04, 0.26, -0.78, -0.42, 0.06, 0.15, BK, BK2);                 // capa
      box(B, A, -0.03, 0.25, -0.77, -0.43, 0.075, 0.135, PG, PG);                 // folhas
      box(B, A, 0.255, 0.265, -0.75, -0.45, 0.065, 0.145, BK, BK);
      box(B, A, 0.08, 0.14, -0.7, -0.5, 0.151, 0.156, GD, GD); box(B, A, 0.03, 0.19, -0.58, -0.55, 0.151, 0.156, GD, GD);   // cruz dourada
      box(B, A, 0.1, 0.12, -0.42, -0.36, 0.1, 0.11, hex('#a3262a'), hex('#a3262a'));   // marcador de fita
    }
    if (armed) {
      const G = hex('#26282c'), G2 = hex('#3a3d42');
      box(B, A, -0.06, 0.06, -0.98, -0.58, -0.045, 0.045, G, G2);      // cano/ferrolho
      box(B, A, -0.24, -0.04, -0.72, -0.6, -0.04, 0.04, G2, G);        // cabo
      box(B, A, -0.1, -0.05, -0.8, -0.74, -0.015, 0.015, G, G);        // gatilho
      box(B, A, 0.06, 0.08, -0.95, -0.9, -0.012, 0.012, hex('#e8e4d6'), hex('#e8e4d6')); // mira
    }
  }
  // cabeça (medidas a partir do pescoço, y = 1.47)
  const hs = sk === 'carlos' ? 2 : 1, Th = { o: P(Tb, 0, 1.47, 0), ax: Tb.ax.map(v => v * hs), ay: Tb.ay.map(v => v * hs), az: Tb.az.map(v => v * hs) };
  const fh = sk === 'kiko' ? 0.26 : 0;   // Kiko: testa grande
  box(B, Th, -0.2, 0.2, 0, 0.4 + fh, -0.2, 0.2, SKN, SKN);
  box(B, Th, -0.23, 0.17 - fh * 0.6, 0.33 + fh, 0.48 + fh, -0.22, 0.22, HAIR, HAIR);
  box(B, Th, -0.23, -0.1, 0.08, 0.38 + fh, -0.22, 0.22, HAIR, HAIR);
  box(B, Th, 0.2, 0.21, 0.19, 0.25, -0.12, -0.05, HAIR, HAIR); // olhos
  if (sk === 'miguel') { box(B, Th, 0.2, 0.21, 0.135, 0.18, 0.05, 0.12, HAIR, HAIR); box(B, Th, 0.2, 0.212, 0.18, 0.205, 0.04, 0.13, SKN, hex('#5a3622')); }   // olho direito caído, com pálpebra pesada
  else box(B, Th, 0.2, 0.21, 0.19, 0.25, 0.05, 0.12, HAIR, HAIR);
  if (sk === 'kiko') box(B, Th, 0.2, 0.205, 0.33, 0.36, -0.14, 0.14, hex('#c99a74'), hex('#c99a74'));   // ruguinha da testa
  if (NATAL.on || FESTA.id) natalGorroLonge(B, Th, fh, p);
  if (sk === 'manoel') {   // cogumelo saindo da calça
    box(B, Tb, 0.11, 0.25, 0.79, 0.85, -0.035, 0.035, hex('#efe6d2'), hex('#ded3bb'));            // talo
    box(B, Tb, 0.23, 0.33, 0.73, 0.91, -0.1, 0.1, hex('#d23a2e'), hex('#b52f25'));                 // chapéu vermelho
    box(B, Tb, 0.25, 0.31, 0.76, 0.88, -0.11, 0.11, hex('#d23a2e'), hex('#b52f25'));
    for (const [y, v] of [[0.86, -0.05], [0.78, 0.04], [0.83, 0.07], [0.76, -0.07]]) box(B, Tb, 0.332, 0.336, y - 0.02, y + 0.02, v - 0.02, v + 0.02, hex('#ffffff'), hex('#ffffff'));   // bolinhas brancas
  }
}

const P_SKIN = hex('#a8754f'), P_SHIRT = hex('#5f6d80'), P_PANTS = hex('#30343c'), P_CAP = hex('#24365e'), P_HAIR = hex('#b9b4ac'), P_SHOE = hex('#2a2420');
const C_SKIN = hex('#b07a50'), C_SHORTS = hex('#1d4f9c'), C_HAIR = hex('#17110c'), C_SLIP = hex('#f2f2f2'), C_DARK = hex('#120d0a');
// ================= NPCs em cubinhos (mesmo esqueleto dos jogadores) =================
const VOFF = M => ({ R: M.R, t: vMV(M.R, [0.5, 0, 0]).map((x, i) => x + M.t[i]) });
function ik2(a, b, dz, dy) {   // perna/braço de dois segmentos: ângulo do 1º (a partir de "para baixo", + = para a frente) e dobra do 2º
  const L = Math.min(a + b - 0.01, Math.hypot(dz, dy)), th = Math.atan2(dz, -dy), al = Math.acos(Math.max(-1, Math.min(1, (a * a + L * L - b * b) / (2 * a * L))));
  return [th, al, Math.PI - Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - L * L) / (2 * a * b))))];
}
function npcParts(key, o) {   // o: pele, roupa de cima (null = sem camisa), manga, calça/short, perna de fora?, sapato, cinto
  const SK = o.skin, SK2 = shade(SK, 0.86), PA = o.pants, PA2 = shade(PA, 0.82);
  return {
    pelvis: vxPart('npel' + key, (b, put) => { b(-3, 3, 0, 1, -1, 1, PA); b(-3, 3, 2, 2, -1, 1, o.belt); if (o.buckle) put(0, 2, 2, o.buckle); }),
    torso: vxPart('ntor' + key, (b, put) => {
      if (o.shirt) { b(-3, 3, 0, 6, -1, 1, (x, y) => y === 0 ? shade(o.shirt, 0.85) : o.shirt); b(-1, 1, 6, 6, 1, 1, SK); put(0, 5, 1, SK); if (o.pocket) b(-3, -2, 4, 5, 2, 2, shade(o.shirt, 0.88)); }
      else { b(-3, 3, 0, 6, -1, 1, SK); b(-3, -1, 4, 5, 2, 2, SK); b(1, 3, 4, 5, 2, 2, SK); put(-2, 4, 2, SK2); put(2, 4, 2, SK2); put(0, 1, 2, SK2); if (o.belly) b(-2, 2, 0, 2, 2, 2, SK); }
      b(-1, 1, 7, 7, -1, 1, SK);
    }),
    uArm: vxPart('nua' + key, b => { b(-1, 0, -2, 0, -1, 1, o.sleeve || SK); b(-1, 0, -4, -3, -1, 1, SK); }),
    fArm: vxPart('nfa' + key, b => { b(-1, 0, -4, -1, -1, 0, SK); b(-1, 0, -5, -5, -1, 0, SK2); }),
    thigh: vxPart('nth' + key, b => { if (o.shorts) { b(-1, 1, -3, -1, -1, 1, PA); b(-1, 1, -4, -4, -1, 1, PA2); b(-1, 1, -6, -5, -1, 1, SK); } else b(-1, 1, -6, -1, -1, 1, (x, y, z) => x === 0 && z === 1 ? PA2 : PA); }),
    shin: vxPart('nsh' + key, b => b(-1, 1, -3, -1, -1, 1, o.shorts ? SK : (x, y) => y === -3 ? PA2 : PA)),
    foot: vxPart('nft' + key, (b, put) => { if (o.slipper) { b(-1, 1, -3, -3, -2, 3, o.shoe); b(-1, 1, -2, -2, -1, 3, SK); put(0, -2, 2, o.shoe); b(-1, 1, -2, -2, 1, 1, o.shoe); }
      else { b(-1, 1, -3, -3, -2, 3, shade(o.shoe, 0.7)); b(-1, 1, -2, -1, -1, 3, o.shoe); } }),
  };
}
function npcPose(B, T, Pt, head, pose) {   // pose: y, lean, legs [[hip,knee,ank],..] (sd -1, +1), arms [[sw,el,rz,er],..], hy (cabeça), hp, extra [[parte, f(tor)]]
  const root = { R: vRy(pose.twist || 0), t: [0, pose.y === undefined ? 12 : pose.y, pose.z || 0] };
  const out = [[Pt.pelvis, root]];
  const tor = vX(root, [0, 3, 0], vRx(-(pose.lean || 0)));
  out.push([Pt.torso, tor]);
  const hdM = vX(tor, [0, 8, 0], vMM(vRy(pose.hy || 0), vRx(pose.hp || 0)));
  out.push([head, hdM]); if ((NATAL.on || FESTA.id) && NATAL.cabecas.has(head)) out.push(...(FESTA.id ? festaChapeuNpc(head, hdM) : [[natalGorro(), hdM]]));   // gorro de Natal
  if (pose.halo) {   // auréola dourada flutuando sobre a cabeça (como a dos cães)
    const q = vMV(hdM.R, [0, 14, 0]).map((v, i) => v + hdM.t[i]), c = [0, 1, 2].map(i => T.o[i] + (T.ax[i] * q[2] + T.ay[i] * q[1] - T.az[i] * q[0]) * VX);
    const tt = nowMs() / 1000; c[1] += Math.sin(tt * 2.4) * 0.03;
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, R = 0.19;
      beam(B, [c[0] + Math.cos(a0) * R, c[1], c[2] + Math.sin(a0) * R], [c[0] + Math.cos(a1) * R, c[1], c[2] + Math.sin(a1) * R], 0.022, [255, 214, 90], F_GLOW); }
  }
  [-1, 1].forEach((sd, i) => {
    const [hip, knee, ank] = pose.legs[i];
    const th = vX(root, [sd * 2, 0, 0], vRx(hip)), sh = vX(th, [0, -6, 0], vRx(-knee)), ft = vX(sh, [0, -3, 0], vRx(ank));
    out.push([Pt.thigh, th], [Pt.shin, sh], [Pt.foot, ft]);
    const a = pose.arms[i]; if (!a) return;
    const ua = vX(tor, [sd * 4.5, 6, 0], vMM(vRx(a[0]), vRz(sd * (a[2] || 0.06))));
    const fa = vX(ua, [0, -4.5, 0], vMM(vRx(a[1]), vRz(-sd * (a[3] || 0))));
    out.push([Pt.uArm, VOFF(ua)], [Pt.fArm, VOFF(fa)]);
    if (pose.salve && sd < 0) salveHand(out, VOFF(fa), pose.salve);
  });
  if (pose.extra) for (const [part, f] of pose.extra) out.push([part, f(tor)]);
  vxDraw(B, T, out);
}
function buildCaudinho(B, n, t) {   // sem camisa, short azul de elástico branco, chinelo, braços cruzados, cara de bravo
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), br = Math.sin(t * 2.2);   // respirando forte, irritado
  const Pt = npcParts('caud', { skin: C_SKIN, pants: C_SHORTS, belt: hex('#f2f2f2'), shorts: true, shoe: C_SLIP, slipper: true, belly: true });
  const head = vxPart('hdCaud', (b, put) => {
    const S = C_SKIN, S2 = shade(C_SKIN, 0.85), H = C_HAIR, D = C_DARK, M = hex('#5a2a1e');
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);
    b(-3, 3, 8, 8, -3, 2, H); b(-3, 3, 7, 7, -3, -3, H); b(-3, 3, 3, 7, -4, -4, H); b(-4, -4, 5, 7, -3, 1, H); b(4, 4, 5, 7, -3, 1, H); b(-3, 3, 7, 7, 3, 3, H);   // cabelo curto
    for (const sd of [-1, 1]) { put(sd * 2, 6, 3, D); put(sd * 1, 5, 3, D); put(sd * 3, 6, 3, D);   // sobrancelhas franzidas, descendo para o meio
      put(sd * 2, 4, 3, D); put(sd > 0 ? 1 : -1, 4, 3, hex('#e9e2d8')); }   // olhos apertados
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-1, 1, 1, 1, 3, 3, M); put(-2, 0, 3, M); put(2, 0, 3, M);   // boca virada para baixo
  });
  NATAL.cabecas.add(head);
  const cross = vxPart('crossCaud', b => { b(-4, 3, 3, 3, 2, 3, C_SKIN); b(-3, 4, 4, 4, 2, 3, shade(C_SKIN, 0.93)); b(-5, -5, 3, 4, 2, 3, shade(C_SKIN, 0.86)); b(5, 5, 4, 5, 2, 3, shade(C_SKIN, 0.86)); });   // antebraços cruzados no peito
  const up = vxPart('nuaCaudX', b => b(-1, 0, -4, 0, -1, 1, C_SKIN));
  const S = n.cs, st = S ? S.st : 'idle', now = performance.now() / 1000;
  if (st === 'caido' || st === 'medo' || st === 'levanta') {   // treme de medo, cai de costas, desmaiado; depois levanta
    const e = now - S.t, fall = st === 'caido' ? Math.min(1, e / 0.45) : st === 'levanta' ? 1 - Math.min(1, e / 1.0) : 0, sh = st === 'medo' ? Math.sin(e * 60) * 0.04 : 0;
    const a = fall * Math.PI / 2 * 0.97, c = Math.cos(a), s_ = Math.sin(a), F = frame(n.x, n.y, n.z, n.base);
    const T2 = scaleT({ o: [F.o[0] - F.az[0] * s_ * 0.05, F.o[1] + (fall > 0.9 ? 0.12 : 0), F.o[2] - F.az[2] * s_ * 0.05], ax: F.ax, ay: F.ay.map((v, i) => v * c - F.az[i] * s_), az: F.az.map((v, i) => v * c + F.ay[i] * s_) }, PSC);
    const arms = st === 'medo' ? [[2.6 + sh * 5, 0.4, 0.3], [2.6 - sh * 5, 0.4, 0.3]] : [[0.3 + fall * 2.4, 0.2, 0.9 * fall], [0.3 + fall * 2.4, 0.2, 0.9 * fall]];
    npcPose(B, T2, Pt, head, { y: 12, twist: sh, lean: st === 'medo' ? 0.12 : 0, hp: st === 'medo' ? -0.25 : 0.1 * fall, legs: [[0.15 * fall, 0.3 * fall, 0.1], [-0.1 * fall, 0.15 * fall, 0.1]], arms });
    if (st === 'caido' && Math.floor(now * 2) % 2 === 0) { const hp = P(F, 0, 0.35, -1.1 * PSC / 0.75); for (let k = 0; k < 3; k++) { const aa = now * 3 + k * 2.1; box(B, frame(hp[0] + Math.cos(aa) * 0.25, hp[1] + 0.1, hp[2] + Math.sin(aa) * 0.25, 0), -0.04, 0.04, 0, 0.08, -0.04, 0.04, [255, 225, 70], [255, 225, 70], F_GLOW); } }   // estrelinhas girando
    return;
  }
  if (n.cspd > 0 || st === 'pegou') {   // correndo atrás do Kiko (braços balançando, punho fechado); comemora quando pega
    const q = n.cph || 0, sw = Math.sin(q), run = Math.min(1, (n.cspd || 0) / 3), bob = Math.abs(Math.cos(q)) * 0.5 * run;
    const arms = st === 'pegou' ? [[2.85 + 0.15 * Math.sin(now * 9), 0.25, 0.3], [2.85 + 0.15 * Math.sin(now * 9 + 1), 0.25, 0.3]] : [[-sw * 0.8 * run, 1.2, 0.1], [sw * 0.8 * run, 1.2, 0.1]];
    npcPose(B, T, Pt, head, { y: 12 + bob, lean: 0.18 * run, hy: 0, legs: [[sw * 0.7 * run, 0.15 + Math.max(0, -sw) * 1.1 * run, 0.1], [-sw * 0.7 * run, 0.15 + Math.max(0, sw) * 1.1 * run, 0.1]], arms });
    return;
  }
  npcPose(B, T, Pt, head, { y: 12 + br * 0.12, lean: -0.04 - br * 0.02, hy: -(n.look || 0), hp: -0.08, legs: [[0, 0.03, 0.03], [0, 0.03, 0.03]], arms: [null, null],
    extra: [[up, tor => VOFF(vX(tor, [-4.5, 6, 0], vMM(vRx(0.35), vRz(-0.12))))], [up, tor => VOFF(vX(tor, [4.5, 6, 0], vMM(vRx(0.35), vRz(0.12))))], [cross, tor => tor]] });
}
// ---------------- morador de rua das colinas ("Onde está o botico?") ----------------
// Aparece depois de 15 s andando pelo alto das colinas (sul do bairro, acima de ~428 m), vem andando até o jogador,
// pergunta pelo botico e vai embora quando o jogador desce das colinas. Só existe para quem está jogando (não sincroniza).
const BOT_SKIN = hex('#4a2f20'), BOT_SHIRT = hex('#7d6c4f'), BOT_PANTS = hex('#3f3a34'), BOT_SACK = hex('#b49a6a');
function buildBotico(B, n, t) {
  if (!n.active) return;
  const T = scaleT(frame(n.x, n.y, n.z, n.base), PSC), w = Math.min(1, (n.spd || 0) / 0.8), ph = n.ph || 0, sw = Math.sin(ph) * 0.5 * w;
  const Pt = npcParts('botico', { skin: BOT_SKIN, shirt: BOT_SHIRT, sleeve: BOT_SHIRT, pants: BOT_PANTS, belt: hex('#2c2620'), shoe: hex('#26211c'), slipper: true, pocket: true });
  const head = vxPart('hdBotico', (b, put) => {
    const S = BOT_SKIN, S2 = shade(BOT_SKIN, 0.82), H = hex('#17120e'), G = hex('#8d8780'), D = hex('#0e0b09');
    b(-3, 3, 0, 7, -3, 3, S); b(-4, -4, 2, 4, -1, 0, S2); b(4, 4, 2, 4, -1, 0, S2);   // cabeça e orelhas
    b(-3, 3, 8, 8, -3, 2, H); b(-3, 3, 7, 7, -3, -3, H); b(-3, 3, 3, 7, -4, -4, H); b(-4, -4, 5, 7, -3, 1, H); b(4, 4, 5, 7, -3, 1, H); b(-3, 3, 7, 7, 3, 3, H);   // cabelo curtinho
    put(-2, 8, 0, G); put(1, 8, -1, G); put(3, 7, 1, G);   // fios grisalhos
    for (const sd of [-1, 1]) { put(sd * 2, 5, 3, D); put(sd * 2, 4, 3, D); put(sd > 0 ? 1 : -1, 4, 3, hex('#e6ddd0')); }   // olhos
    b(-1, 1, 3, 3, 4, 4, S); put(0, 2, 4, S2);   // nariz
    b(-3, 3, 0, 1, 3, 3, G); b(-3, -3, 2, 3, 3, 3, G); b(3, 3, 2, 3, 3, 3, G); b(-2, 2, -1, -1, 1, 3, G);   // barba grisalha
    b(-1, 1, 1, 1, 3, 3, hex('#5a2a22'));   // boca
  });
  NATAL.cabecas.add(head);
  // saco de estopa nas costas, preso pela mão no ombro direito
  const sack = vxPart('sackBotico', (b, put) => { const S1 = BOT_SACK, S2 = shade(BOT_SACK, 0.84), S3 = shade(BOT_SACK, 0.7);
    b(-3, 3, -7, 1, -3, 3, (x, y, z) => (x + y + z) % 3 === 0 ? S2 : S1); b(-2, 2, 2, 2, -2, 2, S1); b(-1, 1, 3, 4, -1, 1, S3);   // bojo, boca amarrada e nó
    put(-2, -3, 4, S3); put(1, -5, 4, S3); });   // remendos
  npcPose(B, T, Pt, head, { y: 12 + Math.abs(Math.sin(ph)) * 0.25 * w, lean: 0.08, hy: -(n.look || 0), hp: 0.05,
    legs: [[sw, 0.05 + Math.max(0, -sw) * 0.8, 0.03], [-sw, 0.05 + Math.max(0, sw) * 0.8, 0.03]],
    arms: [[-sw * 0.8 + 0.05, 0.3, 0.06], [-2.75, -1.9, 0.15, 0]],   // braço esquerdo balança; o direito segura o saco por cima do ombro
    extra: [[sack, tor => ({ R: tor.R, t: vMV(tor.R, [4, 8, -5]).map((v, i) => v + tor.t[i]) })]] });
}
const BOTICO_MORRO = [-210, 515], BOTICO_R = 120;   // centro do morro: foto do alto do morro e a fita entre as árvores
const BOTICO = { n: null, inT: 0, hills: false, st: 'off', tx: 0, tz: 0 };
function boticoAlt(x, z) { return (DEM ? DEM.base : 0) + groundAt(x, z); }
function boticoStep(n, tx, tz, sp, dt) {   // anda em direção ao alvo, desviando de casas e muros
  const base = Math.atan2(tz - n.z, tx - n.x);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const a = base + da, nx = n.x + Math.cos(a) * sp * dt, nz = n.z + Math.sin(a) * sp * dt;
    if (!freeAt(nx, nz, 0.3)) continue;
    let tr = a - n.base; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; n.base += tr * Math.min(1, dt * 6);
    n.x = nx; n.z = nz; n.y = floorAt(nx, nz) + 0.02; n.spd = sp; n.ph = (n.ph || 0) + dt * sp * 4.2; return true;
  }
  n.spd = 0; return false;
}
function boticoFrame(dt) {   // online: só o dono do mundo roda isto, e o mendigo segue o jogador mais perto que estiver no morro
  const R = BOTICO; if (!R.n) return;
  const n = R.n, inH = (p, was) => { const a = boticoAlt(p.x, p.z), dm = Math.hypot(p.x - BOTICO_MORRO[0], p.z - BOTICO_MORRO[1]); return was ? !(a < 424 || dm > BOTICO_R + 15) : a >= 428 && dm < BOTICO_R; };   // só no morro atrás do bairro (foto e fita), com folga na borda
  R.inSet = R.inSet || new Set(); const now = new Set(); let tgt = null, td = 1e9;
  for (const p of allPlayers()) { if (p.stale) continue; const was = R.inSet.has(p); if (inH(p, was)) { now.add(p); const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < td) { td = d; tgt = p; } } }
  R.inSet = now; R.hills = now.size > 0;
  R.inT = R.hills ? R.inT + dt : 0;
  const player = tgt || window.__game.player, cam = { yaw: player === window.__game.player ? window.__game.cam.yaw : Math.atan2(-Math.cos(player.a || 0), -Math.sin(player.a || 0)) };   // alvo (o código abaixo segue "player")
  if (R.hills && R.inT >= 15 && (R.st === 'off' || R.st === 'leave')) {
    if (R.st === 'off') {   // surge a ~30 m, de preferência atrás da câmera, num lugar livre do alto
      const back = Math.atan2(Math.cos(cam.yaw), Math.sin(cam.yaw)); let ok = false;
      for (let k = 0; k < 16 && !ok; k++) { const ang = back + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, d = 30, x = player.x + Math.cos(ang) * d, z = player.z + Math.sin(ang) * d;
        if (freeAt(x, z, 0.4) && boticoAlt(x, z) >= 422) { n.x = x; n.z = z; ok = true; } }
      if (!ok) { n.x = player.x + 30; n.z = player.z; }
      n.y = floorAt(n.x, n.z) + 0.02; n.base = Math.atan2(player.z - n.z, player.x - n.x); n.k = 0; n.near = false;
    }
    R.st = 'come'; n.active = true; n.r = 4;
  }
  if ((R.st === 'come' || R.st === 'stay') && !R.hills) {   // desceu das colinas: ele vai embora, para longe do jogador
    const ang = Math.atan2(n.z - player.z, n.x - player.x); R.tx = n.x + Math.cos(ang) * 60; R.tz = n.z + Math.sin(ang) * 60; R.st = 'leave'; n.r = 0.01;   // (n.r || 6) trataria 0 como 6
  }
  if (R.st === 'come' || R.st === 'stay') {
    const d = Math.hypot(player.x - n.x, player.z - n.z);
    if (d > 2.0) { R.st = 'come'; boticoStep(n, player.x, player.z, d > 12 ? 1.6 : 1.2, dt); }
    else { R.st = 'stay'; n.spd = 0; let tr = Math.atan2(player.z - n.z, player.x - n.x) - n.base; while (tr > Math.PI) tr -= 2 * Math.PI; while (tr < -Math.PI) tr += 2 * Math.PI; n.base += tr * Math.min(1, dt * 3); }
  } else if (R.st === 'leave') {
    const moved = boticoStep(n, R.tx, R.tz, 1.3, dt), d = Math.hypot(player.x - n.x, player.z - n.z);
    if (d > 45 || Math.hypot(R.tx - n.x, R.tz - n.z) < 1 || !moved) { R.st = 'off'; n.active = false; n.x = n.z = 1e6; n.spd = 0; }
  }
}
