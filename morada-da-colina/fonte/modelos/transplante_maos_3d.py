# Troca as mãos de um personagem 3D (textura própria, L3D3/L3D4) pelas de outro: a mão doadora (do pulso para a frente) é girada,
# escalada e encaixada no pulso de quem recebe; os ossos dos dedos de quem recebe passam a ficar onde estão os dedos novos; a pele
# da mão vem da textura do doador (as ilhas do UV vão para uma faixa embaixo da textura, com o tom acertado para a pele de quem recebe).
# uso: python3 transplante_maos_3d.py recebe.bin recebe.jpg doador.bin doador.jpg saida.bin saida.jpg [Left,Right]
import sys, struct, json, numpy as np, cv2
sys.path.insert(0, __file__.rsplit('/', 1)[0] if '/' in __file__ else '.')
from dedos_3d import palma
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt

def load(p):
    d = open(p, 'rb').read(); fmt = d[:4]; nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
    P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
    JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4).astype(int); o += nV * 4
    JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4).astype(int); o += nV * 4
    IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6
    COL = np.frombuffer(d, np.uint8, nT * 3, o).reshape(-1, 3).copy(); o += nT * 3
    assert fmt in (b'L3D3', b'L3D4'), 'precisa de textura (L3D3/L3D4)'
    UV = np.frombuffer(d, np.uint16, nT * 6, o).reshape(-1, 3, 2).astype(float) / 65535; o += nT * 12
    B = []
    for j in range(nJ):
        B.append(dict(par=struct.unpack('<b', d[o:o + 1])[0], bp=np.frombuffer(d, np.float32, 3, o + 1).astype(float), ax=np.frombuffer(d, np.float32, 3, o + 13).astype(float), grp=d[o + 25])); o += 26
    return dict(fmt=fmt, P=P, JI=JI, JW=JW, IX=IX, COL=COL, UV=UV, B=B, names=json.loads(d[o:].decode()))
def save(p, M):
    out = bytearray(M['fmt'] + struct.pack('<III', len(M['P']), len(M['IX']), len(M['B'])))
    for a, t in ((M['P'], np.float32), (M['JI'], np.uint8), (M['JW'], np.uint8), (M['IX'], np.uint16), (M['COL'], np.uint8)): out += np.asarray(a).astype(t).tobytes()
    out += np.round(M['UV'].clip(0, 1) * 65535).astype(np.uint16).tobytes()
    for b in M['B']: out += struct.pack('<b', b['par']) + np.asarray(b['bp'], np.float32).tobytes() + np.asarray(b['ax'], np.float32).tobytes() + bytes([b['grp']])
    out += json.dumps(M['names']).encode(); open(p, 'wb').write(out)

rb, rt, db, dt, ob, ot = sys.argv[1:7]; LADOS = sys.argv[7].split(',') if len(sys.argv) > 7 else ['Left', 'Right']
R_, D_ = load(rb), load(db); texR = cv2.imread(rt); texD = cv2.imread(dt); TS = texR.shape[0]
def bpos(M, n): return M['B'][M['names'].index(n)]['bp']
def peso_mao(M, S):
    hb = [i for i, x in enumerate(M['names']) if x.startswith(S + 'Hand')]; w = np.zeros(len(M['P']))
    for i in range(4): w += np.isin(M['JI'][:, i], hb) * M['JW'][:, i] / 255
    return w
def quadro(M, S):   # origem no pulso, eixo 1 = direção da mão, eixo 2 = palma
    h = bpos(M, S + 'Hand'); ref = next(S + 'Hand' + f + '1' for f in ('Middle', 'Ring', 'Index') if S + 'Hand' + f + '1' in M['names'])
    d = bpos(M, ref) - h; L = np.linalg.norm(d); d /= L
    ks = [k for k, x in enumerate(M['names']) if x.startswith(S + 'Hand')]
    pts = M['P'][np.isin(M['JI'][:, 0], ks) & (M['JW'][:, 0] > 128)]
    p = palma(np.array([b['bp'] for b in M['B']]), M['names'], S, pts); p = p - d * (p @ d); p /= np.linalg.norm(p)
    return h, np.stack([d, p, np.cross(d, p)], 1), L

novoP, novoJI, novoJW, novoIX, novoUV = [R_['P']], [R_['JI']], [R_['JW']], [], []
tirar = np.zeros(len(R_['IX']), bool); ilhas = []   # (triângulos do doador, uv do doador)
idx_map = {n: R_['names'].index(n) for n in D_['names'] if n in R_['names']}
for S in LADOS:
    wR, wD = peso_mao(R_, S), peso_mao(D_, S)
    trR = (wR[R_['IX']] > 0.5).all(1); tirar |= trR
    trD = np.where((wD[D_['IX']] > 0.5).all(1))[0]
    hR, FR, LR = quadro(R_, S); hD, FD, LD = quadro(D_, S); Rm = FR @ FD.T
    # escala pelo comprimento da mão inteira (pulso até a ponta do dedo mais comprido): o lugar do osso do dedo médio varia de um esqueleto para outro
    cR = ((R_['P'][wR > 0.5] - hR) @ FR[:, 0]).max(); cD = ((D_['P'][wD > 0.5] - hD) @ FD[:, 0]).max(); s = cR / cD
    vD = np.unique(D_['IX'][trD]); V = hR + (D_['P'][vD] - hD) @ Rm.T * s
    # borda do buraco no pulso de quem recebe e borda da mão doadora: a doadora é colada na outra
    def borda(IX, sel):
        from collections import Counter
        e = Counter(tuple(sorted(x)) for t in IX[sel] for x in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])))
        return np.unique([v for k, c in e.items() if c == 1 for v in k])
    bR = np.intersect1d(borda(R_['IX'], ~trR), np.unique(R_['IX'][trR]))   # vértices do pulso que ficam (lado do braço)
    bD = borda(D_['IX'], np.isin(np.arange(len(D_['IX'])), trD)); posD = {v: i for i, v in enumerate(vD)}
    if len(bR):
        kd = cKDTree(R_['P'][bR])
        for v in bD:
            if v in posD: _, j = kd.query(V[posD[v]]); V[posD[v]] = R_['P'][bR[j]]   # cola no pulso
    # pesos: mesmos ossos, pelo nome
    JI = D_['JI'][vD].copy(); JW = D_['JW'][vD].copy()
    for a in range(4): JI[:, a] = [idx_map.get(D_['names'][k], 0) for k in JI[:, a]]
    base = sum(len(x) for x in novoP); novoP.append(V); novoJI.append(JI); novoJW.append(JW)
    loc = {v: base + i for i, v in enumerate(vD)}; novoIX.append(np.vectorize(loc.get)(D_['IX'][trD])); ilhas.append((trD, D_['UV'][trD]))
    # ossos dos dedos de quem recebe vão para onde estão os dedos novos
    for k, n in enumerate(D_['names']):
        if n.startswith(S + 'Hand') and n != S + 'Hand' and n in R_['names']:
            b = R_['B'][R_['names'].index(n)]; b['bp'] = hR + (D_['B'][k]['bp'] - hD) @ Rm.T * s; ax = Rm @ D_['B'][k]['ax']; b['ax'] = ax / np.linalg.norm(ax)
    print(S, 'mão doadora', len(trD), 'triângulos no lugar de', trR.sum(), '; escala %.3f' % s, '; pulso', len(bR), 'pontos')

# ---- textura: a de quem recebe vai para os 7/8 de cima; as ilhas das mãos doadoras, para a faixa de baixo ----
FA = TS // 8; topo = cv2.resize(texR, (TS, TS - FA), interpolation=cv2.INTER_AREA); faixa = np.zeros((FA, TS, 3), np.uint8)
# tom: pele da mão tirada (quem recebe) x pele da mão doadora, em Lab
def amostra(tex, UV):
    c = UV.mean(1) * (tex.shape[0] - 1); return tex[c[:, 1].astype(int), c[:, 0].astype(int)].reshape(-1, 1, 3)
labR = np.median(cv2.cvtColor(amostra(texR, R_['UV'][tirar]), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(float), 0)
labD = np.median(cv2.cvtColor(amostra(texD, np.concatenate([u for _, u in ilhas])), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(float), 0)
def tom(img):
    l = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(float); l[..., 0] *= labR[0] / max(labD[0], 1); l[..., 1:] += labR[1:] - labD[1:]
    return cv2.cvtColor(l.clip(0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
# ilhas do UV das mãos doadoras (triângulos que dividem um canto), cada uma recortada da textura do doador e arrumada em prateleiras na faixa
TD = texD.shape[0] - 1; UVD = np.concatenate([u for _, u in ilhas]); nTd = len(UVD)
chave = {}; pai = list(range(nTd))
def acha(a):
    while pai[a] != a: pai[a] = pai[pai[a]]; a = pai[a]
    return a
for t in range(nTd):
    for c in UVD[t]:
        k = tuple(np.round(c * TD).astype(int))
        if k in chave: ra, rb_ = acha(t), acha(chave[k]); pai[ra] = rb_
        else: chave[k] = t
grupos = {}
for t in range(nTd): grupos.setdefault(acha(t), []).append(t)
caixas = []
for g in grupos.values():
    a = np.floor(UVD[g].reshape(-1, 2).min(0) * TD).astype(int) - 2; b = np.ceil(UVD[g].reshape(-1, 2).max(0) * TD).astype(int) + 2
    caixas.append((g, a.clip(0, TD), b.clip(0, TD)))
caixas.sort(key=lambda c: -(c[2][1] - c[1][1]))
f = 1.0
while True:   # reduz até caber tudo
    x, y, alt, pos = 0, 0, 0, []
    for g, a, b in caixas:
        w, h = int((b[0] - a[0]) * f) + 1, int((b[1] - a[1]) * f) + 1
        if x + w > TS: x, y, alt = 0, y + alt + 2, 0
        pos.append((x, y, w, h)); x += w + 2; alt = max(alt, h)
    if y + alt <= FA: break
    f *= 0.92
print('ilhas das mãos:', len(caixas), '; escala na textura %.2f' % f)
UVnovoD = np.zeros_like(UVD)
for (g, a, b), (x, y, w, h) in zip(caixas, pos):
    faixa[y:y + h, x:x + w] = tom(cv2.resize(texD[a[1]:b[1] + 1, a[0]:b[0] + 1], (w, h), interpolation=cv2.INTER_AREA))
    for t in g:
        px = UVD[t] * TD; UVnovoD[t, :, 0] = (x + (px[:, 0] - a[0]) / max(1, b[0] - a[0]) * (w - 1)) / (TS - 1); UVnovoD[t, :, 1] = (TS - FA + y + (px[:, 1] - a[1]) / max(1, b[1] - a[1]) * (h - 1)) / (TS - 1)
UVnovos = [UVnovoD]
tex = np.vstack([topo, faixa])
# monta o modelo final
UVr = R_['UV'].copy(); UVr[..., 1] *= (TS - FA) / TS
manter = ~tirar
M = dict(fmt=R_['fmt'], P=np.vstack(novoP), JI=np.vstack(novoJI), JW=np.vstack(novoJW), IX=np.vstack([R_['IX'][manter]] + novoIX),
         UV=np.concatenate([UVr[manter]] + UVnovos), COL=None, B=R_['B'], names=R_['names'])
# retalhos da textura só onde há triângulo; o resto pega a cor da ilha mais perto (a placa de vídeo lê um pouco fora)
ilha = np.zeros((TS, TS), np.uint8)
for t in np.round(M['UV'] * (TS - 1) * 8).astype(np.int32): cv2.fillConvexPoly(ilha, t, 1, shift=3)
_, (iy, ix) = distance_transform_edt(~(cv2.erode(ilha, np.ones((3, 3), np.uint8)) > 0), return_indices=True); tex = tex[iy, ix]
c = M['UV'].mean(1) * (TS - 1); M['COL'] = tex[c[:, 1].astype(int), c[:, 0].astype(int)][:, ::-1]
save(ob, M); cv2.imwrite(ot, tex, [cv2.IMWRITE_JPEG_QUALITY, 88]); print(len(M['P']), 'vértices', len(M['IX']), 'triângulos')
