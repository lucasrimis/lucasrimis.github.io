# Transforma o gestos-maos.json (página /gravar-maos/, 21 pontos do MediaPipe por quadro) nos clipes de dedos do jogo.
# uso: python3 gestos_maos.py gestos-maos.json ../src/16a-gestos-maos.js [grafico.png]
# Cada quadro vira 11 números, iguais aos das poses DEDOS (16-personagens): dobra da base e das pontas de polegar, indicador, médio, anelar e
# mindinho, e a abertura de lado. O zero é a mão bem aberta do gesto "abre_fecha" (a medida da mão de quem gravou).
import sys, json, base64, numpy as np
FPS, BASE, FAIXA = 15, -0.5, 2.3   # cada número vira um byte: valor = BASE + byte / 255 * FAIXA (radianos)
DED = [(1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16), (17, 18, 19, 20)]
uni = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); dot = lambda a, b: (a * b).sum(-1)
def le(g):
    q = g['quadros']; m = np.array([x['m'] for x in q], float).reshape(-1, 21, 3); t = np.array([x['t'] for x in q], float); l = [x['l'] for x in q]; boa = np.array([x == max(set(l), key=l.count) for x in l]); return m, t, boa   # quadros em que o detector trocou a mão de lado ficam de fora
def bruto(m):
    w = m[:, 0]; d = uni(m[:, 9] - w); L = m[:, 17] - m[:, 5]; L = uni(L - d * dot(L, d)[:, None]); n = np.cross(d, L); o = np.zeros((len(m), 11))   # n: normal da mão
    fl = lambda a, b: np.arctan2(dot(np.cross(a, b), L), dot(a, b))   # dobra com sinal em volta do eixo que atravessa a mão
    for k, f in enumerate(DED[1:], 1): p = [m[:, j] for j in f]; s = [uni(p[i + 1] - p[i]) for i in range(3)]; o[:, k * 2] = fl(uni(p[0] - w), s[0]); o[:, k * 2 + 1] = (fl(s[0], s[1]) + fl(s[1], s[2])) / 1.8
    a, b = uni(m[:, 2] - m[:, 1]), uni(m[:, 4] - m[:, 2]); o[:, 0] = np.arcsin(np.clip(dot(uni(a + b), n), -1, 1)); o[:, 1] = np.arccos(np.clip(dot(uni(m[:, 3] - m[:, 2]), uni(m[:, 4] - m[:, 3])), -1, 1))
    i, j = uni(m[:, 6] - m[:, 5]), uni(m[:, 18] - m[:, 17]); lado = lambda v: np.arctan2(dot(v, L), np.maximum(dot(v, d), .25)); o[:, 10] = (lado(j) - lado(i)) * np.clip(np.cos(np.maximum(o[:, 2], o[:, 8])), 0, 1) / 2.25; return o
def limpa(o, t, boa):   # 30 quadros por segundo certinhos, sem os saltos do detector e sem tremida
    T = np.arange(t[0], t[-1], 1 / 30); o = np.stack([np.interp(T, t[boa], o[boa, c]) for c in range(11)], 1); P = np.pad(o, ((3, 3), (0, 0)), 'edge'); o = np.median(np.stack([P[i:i + len(o)] for i in range(7)]), 0)
    k = np.exp(-.5 * (np.arange(-6, 7) / 2.0) ** 2); k /= k.sum(); P = np.pad(o, ((6, 6), (0, 0)), 'edge'); return np.stack([np.convolve(P[:, c], k, 'valid') for c in range(11)], 1)
def laco(o, minimo=75, x=10):   # trecho que emenda melhor com o próprio começo; o fim se mistura com o que vinha antes do começo
    v = np.gradient(o, axis=0) * 4; n = len(o); melhor = min(((np.abs(o[a] - o[b]).mean() + np.abs(v[a] - v[b]).mean() + .0006 * (n - (b - a)), a, b) for a in range(x, n - minimo) for b in range(a + minimo, n)), key=lambda q: q[0]); _, a, b = melhor
    r = o[a:b].copy(); w = np.linspace(0, 1, x + 2)[1:-1, None]; w = w * w * (3 - 2 * w); r[-x:] = r[-x:] * (1 - w) + o[a - x:a] * w; return r
def main(ent, sai, graf=None):
    G = json.load(open(ent, encoding='utf8'))['gestos']; B = {k: (*le(g),) for k, g in G.items()}; o = bruto(B['abre_fecha'][0][B['abre_fecha'][2]]); fecha = o[:, [2, 4, 6, 8]].sum(1); sg = 1 if np.percentile(fecha, 90) > -np.percentile(fecha, 10) else -1
    ajusta = lambda o: np.where(np.isin(np.arange(11), [2, 3, 4, 5, 6, 7, 8, 9]), o * sg, o); o = ajusta(o); tot = o[:, 2:10].sum(1); zero = np.median(o[tot <= np.percentile(tot, 15)], 0); print('mão aberta (zero):', np.degrees(zero).round().tolist())
    dsin = 1 if np.median(o[tot <= np.percentile(tot, 15), 10]) > 0 else -1; C = {}; pol0 = np.median(np.abs(bruto(B['solta'][0][B['solta'][2]])[:, 0]))   # polegar: medido a partir da mão solta
    for k, (m, t, boa) in B.items():
        if k == 'abre_fecha': continue
        o = ajusta(bruto(m)); o[:, 2:10] -= zero[2:10]; o[:, 10] *= dsin; b4 = o[:, [2, 4, 6, 8]]; o[:, [2, 4, 6, 8]] = b4 * .65 + b4.mean(1, keepdims=True) * .35   # o detector exagera a diferença entre o indicador e o mindinho
        o[:, 0] = np.clip((np.abs(o[:, 0]) - pol0) * .7 + .05, -.3, .35); o[:, 1] = np.clip(o[:, 1] - zero[1], -.1, .7)   # o polegar dos modelos só gira num eixo
        o[:, [2, 4, 6, 8]] = np.clip(o[:, [2, 4, 6, 8]], -.08, 1.45); o[:, [3, 5, 7, 9]] = np.clip(o[:, [3, 5, 7, 9]], -.05, 1.6); o[:, 10] = np.clip(o[:, 10], -.03, .24)
        r = laco(limpa(o, t, boa))[::30 // FPS]; C[k] = r; print('%-10s %3d quadros (%.1f s)' % (k, len(r), len(r) / FPS), 'média', r.mean(0).round(2).tolist(), 'vai de/até', np.ptp(r, axis=0).round(2).tolist())
    L = ['// Movimento dos dedos gravado com a mão do Lucas (página /gravar-maos/, feito por fonte/modelos/gestos_maos.py). Não editar à mão.', '// %d quadros por segundo, 11 números por quadro (base e pontas de cada dedo + abertura), um byte cada: valor = %s + byte / 255 * %s.' % (FPS, BASE, FAIXA), 'const GESTO_FPS = %d, GESTO_TXT = {' % FPS]
    L += ["  %s: '%s'," % (k, base64.b64encode(np.round((r - BASE) / FAIXA * 255).clip(0, 255).astype(np.uint8).tobytes()).decode()) for k, r in C.items()]; L[-1] = L[-1][:-1] + ' };'
    L += ["const GESTO = {}; for (const k in GESTO_TXT) { const b = atob(GESTO_TXT[k]), d = GESTO[k] = new Float32Array(b.length); for (let i = 0; i < d.length; i++) d[i] = %s + b.charCodeAt(i) / 255 * %s; }" % (BASE, FAIXA),
      "function gestoEm(k, t, out) {   // dedos do gesto k no tempo t (segundos, repete sem emenda)", "  const d = GESTO[k], n = d.length / 11, f = ((t * GESTO_FPS) % n + n) % n, a = Math.floor(f), b = (a + 1) % n, w = f - a; for (let i = 0; i < 11; i++) out[i] = d[a * 11 + i] * (1 - w) + d[b * 11 + i] * w; return out;", "}",
      "const GESTO_MED = {}; for (const k in GESTO) { const d = GESTO[k], n = d.length / 11, m = GESTO_MED[k] = new Float32Array(11); for (let i = 0; i < d.length; i++) m[i % 11] += d[i] / n; }   // pose média: nas mãos que seguram algo só vale o quanto o dedo sai dela"]
    open(sai, 'w', encoding='utf8', newline='\n').write('\n'.join(L) + '\n')
    if graf:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p; f, A = p.subplots(2, 5, figsize=(18, 7), sharey=True)
        for a, (k, r) in zip(A.ravel(), C.items()): R = np.vstack([r, r]); x = np.arange(len(R)) / FPS; [a.plot(x, R[:, c], label=l) for c, l in ((0, 'polegar'), (2, 'ind base'), (3, 'ind ponta'), (4, 'méd base'), (5, 'méd ponta'), (8, 'mind base'), (10, 'abertura'))]; a.axvline(len(r) / FPS, color='k', ls=':'); a.set_title(k)
        A[0, 0].legend(fontsize=7); f.tight_layout(); f.savefig(graf, dpi=70)
main(*sys.argv[1:])
