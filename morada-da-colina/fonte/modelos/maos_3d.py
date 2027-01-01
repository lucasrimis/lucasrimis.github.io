# Mãos dos personagens 3D, sem buraco no pulso (substitui o transplante_maos_3d.py). Só numpy e Pillow.
#   mindinho: python3 maos_3d.py mindinho lucas3d.bin saida.bin                       -> dá osso próprio ao mindinho do Lucas 3D
#   troca:    python3 maos_3d.py troca recebe.bin recebe.jpg doador.bin doador.jpg saida.bin saida.jpg [Left,Right]
#   confere:  python3 maos_3d.py confere a.bin b.bin ...                               -> lista os buracos (laços de arestas soltas) da malha
# A troca corta o braço de quem recebe e a mão do doador com um plano no pulso, acerta a grossura da mão nova pela do braço e fecha a
# emenda com uma tira de triângulos. Partir SEMPRE do modelo de antes da troca (Git: camila 5b76aa5, kiko e0e76e0, miguel 0304900, manoel f8c4847).
import sys, struct, json, numpy as np
from PIL import Image
sys.path.insert(0, __file__.replace('\\', '/').rsplit('/', 1)[0] if '/' in __file__.replace('\\', '/') else '.')
from dedos_3d import palma

def le(p):
    d = open(p, 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16; M = {'mag': d[:4]}
    def t(n, dt, sh):
        nonlocal o; a = np.frombuffer(d, dt, n, o).reshape(sh).copy(); o += a.nbytes; return a
    M['P'] = t(nV * 3, np.float32, (-1, 3)).astype(float); JI = t(nV * 4, np.uint8, (-1, 4)); JW = t(nV * 4, np.uint8, (-1, 4)).astype(float); M['IX'] = t(nT * 3, np.uint16, (-1, 3)).astype(int); M['COL'] = t(nT * 3, np.uint8, (-1, 3))
    M['UV'] = t(nT * 6, np.uint16, (-1, 3, 2)).astype(float) / 65535; M['par'], bp, fx, M['fgr'] = [], [], [], []
    for _ in range(nJ): M['par'].append(struct.unpack('<b', d[o:o + 1])[0]); f = struct.unpack('<6f', d[o + 1:o + 25]); bp.append(f[:3]); fx.append(f[3:]); M['fgr'].append(d[o + 25]); o += 26
    M['bp'], M['fax'], M['names'] = np.array(bp), np.array(fx), json.loads(d[o:].decode()); W = np.zeros((nV, 64))   # pesos como tabela vértice x osso
    for a in range(4): np.add.at(W, (np.arange(nV), JI[:, a]), JW[:, a])
    M['W'] = W / W.sum(1, keepdims=True); return M
def grava(p, M):
    n = len(M['names']); W = M['W'][:, :n]; J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1); J[w == 0] = 0
    o = M['mag'] + struct.pack('<III', len(M['P']), len(M['IX']), n) + M['P'].astype(np.float32).tobytes() + J.astype(np.uint8).tobytes() + w.astype(np.uint8).tobytes() + M['IX'].astype(np.uint16).tobytes() + M['COL'].astype(np.uint8).tobytes() + np.round(M['UV'].clip(0, 1) * 65535).astype(np.uint16).tobytes()
    for a, b, f, g in zip(M['par'], M['bp'], M['fax'], M['fgr']): o += struct.pack('<b6fB', a, *b, *f, g)
    assert len(M['P']) < 65536 and n <= 52; open(p, 'wb').write(o + json.dumps(M['names']).encode())
def solda(P, eps=1e-5): return np.unique(np.round(P / eps).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
def soltas(P, IX):   # laços de arestas com um triângulo só: [(pontos em ordem?)...]
    w = solda(P); E = {}
    for t in w[IX]:
        if len(set(t)) == 3:
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(a, b), max(a, b)), []).append((a, b))
    pos = np.zeros((w.max() + 1, 3)); pos[w] = P; B = [v[0] for v in E.values() if len(v) == 1]; pai = {}
    def r(x):
        while pai.setdefault(x, x) != x: x = pai[x]
        return x
    for a, b in B: pai[r(a)] = r(b)
    G = {}
    for e in B: G.setdefault(r(e[0]), []).append(e)
    return [(pos[[a for a, _ in g]], sum(np.linalg.norm(pos[a] - pos[b]) for a, b in g)) for g in G.values()]
def uni(v): return v / np.linalg.norm(v)
def osso(M, n): return M['bp'][M['names'].index(n)]
def novo_osso(M, n, pai, bp, g):
    if n in M['names']: k = M['names'].index(n); M['bp'][k] = bp; M['fgr'][k] = g; return k
    M['names'].append(n); M['par'].append(M['names'].index(pai)); M['bp'] = np.vstack([M['bp'], bp]); M['fax'] = np.vstack([M['fax'], [0, 0, 1]]); M['fgr'].append(g); return len(M['names']) - 1

def mindinho(ent, sai):   # no esqueleto do Lucas 3D o osso do anelar levava os dois dedos juntos
    M = le(ent); N = M['names']; ref = None
    for S in ('Right', 'Left'):   # na direita os quatro dedos estão soltos na malha; na esquerda o mindinho é colado no anelar: usa a medida da direita
        h = osso(M, S + 'Hand'); d = uni(osso(M, S + 'HandMiddle1') - h); L = np.linalg.norm(osso(M, S + 'HandMiddle1') - h); lat = osso(M, S + 'HandRing2') - osso(M, S + 'HandMiddle2'); lat = uni(lat - d * (lat @ d))
        Q = M['P'] - h; u, l = Q @ d, Q @ lat; lr = (osso(M, S + 'HandRing3') - h) @ lat; rk = [N.index(S + 'HandRing%d' % i) for i in (1, 2, 3)]; wr = M['W'][:, rk].sum(1)
        w = solda(M['P']); v = (u > 1.15 * L) & (M['W'][:, [i for i, x in enumerate(N) if x.startswith(S + 'Hand')]].sum(1) > .5); pai = {}   # dedos separados acima dos nós: o mindinho é a peça mais para fora
        def r(x):
            while pai.setdefault(x, x) != x: x = pai[x]
            return x
        for t in w[M['IX'][v[M['IX']].all(1)]]: pai[r(t[0])] = r(t[1]); pai[r(t[1])] = r(t[2])
        G = {}
        for i in np.where(v)[0]: G.setdefault(r(w[i]), []).append(i)
        g = max(G.values(), key=lambda g: l[g].mean()); lp = l[g].mean() if ref is None else lr + ref * L; ref = (lp - lr) / L; meio = (lp + lr) / 2
        g = np.where(v & (l > meio))[0]; ponta = M['P'][g][np.argsort(-u[g])[:4]].mean(0)
        sel = (wr > .05) & (l > meio); c = M['P'][sel & (u > .95 * L)]; ex = uni(np.linalg.svd(c - c.mean(0))[2][0]); ex *= np.sign(ex @ d)
        anel = np.linalg.norm(osso(M, S + 'HandRing1') - M['P'][(wr > .5) & (l <= meio)][np.argmax(u[(wr > .5) & (l <= meio)])]); C = anel * .82; J = [ponta - ex * C * k for k in (1, .52, .24)]
        K = [novo_osso(M, S + 'HandPinky%d' % i, S + 'Hand' if i == 1 else S + 'HandPinky%d' % (i - 1), J[i - 1], 5 + (16 if S == 'Right' else 0)) for i in (1, 2, 3)]
        s = (M['P'] - J[0]) @ ex / C; sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1); a1, a2, a3 = sm(-.12, .1, s), sm(.4, .56, s), sm(.68, .84, s)   # pesos pela posição ao longo do dedo
        f = np.where(sel, np.clip((l - meio) / (abs(lp - lr) * .12) + .5, 0, 1), 0); tot = M['W'].sum(1); R = M['W'][:, rk].sum(1) * f; M['W'][:, rk] *= (1 - f)[:, None]
        for k, x in zip(K, (a1 * (1 - a2), a2 * (1 - a3), a3)): M['W'][:, k] += R * x
        M['W'][:, N.index(S + 'Hand')] += R * (1 - a1); P = palma(M['bp'], N, S)
        for i, k in enumerate(K): dv = uni((J[i + 1] if i < 2 else ponta) - J[i]); M['fax'][k] = uni(np.cross(dv, P))
        print(S, 'mindinho: %d vértices, comprimento %.1f cm' % (sel.sum(), C * 100), 'soma dos pesos ok' if np.allclose(M['W'].sum(1), tot) else 'ERRO nos pesos')
    grava(sai, M)

def quadro(M, S):   # origem no pulso; colunas = direção da mão, palma, lado
    h = osso(M, S + 'Hand'); ref = next((S + 'Hand' + f + '1' for f in ('Middle', 'Ring') if S + 'Hand' + f + '1' in M['names']), None); d = uni(osso(M, ref) - h) if ref else uni(h - osso(M, S + 'ForeArm'))   # só polegar e indicador no esqueleto: a mão segue o antebraço
    ks = [k for k, x in enumerate(M['names']) if x.startswith(S + 'Hand')]; q = M['P'][M['W'][:, ks].max(1) > .5]; p = palma(M['bp'], M['names'], S, q); p = uni(p - d * (p @ d)); return h, np.stack([d, p, np.cross(d, p)], 1)
def corta(M, tri, o, n, lado):   # recorta os triângulos 'tri' pelo plano (o, n) e fica com o lado pedido; devolve malha nova e as arestas do corte
    P, W, IX, UV = M['P'], M['W'], [], []; nP, nW, mapa, arestas = [], [], {}, []; w = solda(P); s = ((P - o) @ n) * lado; s = np.where(np.abs(s) < 1e-7, 1e-7, s)
    def vert(k, p, we):
        if k not in mapa: mapa[k] = len(nP); nP.append(p); nW.append(we)
        return mapa[k]
    for t in tri:
        i = M['IX'][t]; c = M['UV'][t]; out = []; cs = []
        for a in range(3):
            b = (a + 1) % 3; ia, ib = i[a], i[b]
            if s[ia] > 0: out.append((vert(('v', ia), P[ia], W[ia]), c[a]))
            if (s[ia] > 0) != (s[ib] > 0):
                k = s[ia] / (s[ia] - s[ib]); e = vert(('c',) + tuple(sorted((w[ia], w[ib]))), P[ia] + (P[ib] - P[ia]) * k, W[ia] + (W[ib] - W[ia]) * k); out.append((e, c[a] + (c[b] - c[a]) * k)); cs.append(len(out) - 1)
        for k in range(1, len(out) - 1): IX.append([out[0][0], out[k][0], out[k + 1][0]]); UV.append([out[0][1], out[k][1], out[k + 1][1]])
        if len(cs) == 2: arestas.append((out[cs[0]][0], out[cs[1]][0], (out[cs[0]][1] + out[cs[1]][1]) / 2, c.mean(0)))
    return np.array(nP), np.array(nW), np.array(IX), np.array(UV), arestas
def anel(ar, P):   # maior laço fechado das arestas do corte: [vértice...] e a cor (uv) da aresta que sai de cada um
    viz = {}
    for a, b, _, uv in ar:
        if a != b: viz.setdefault(a, []).append((b, uv)); viz.setdefault(b, []).append((a, uv))
    usados, L = set(), []
    for v0 in viz:
        if v0 in usados: continue
        v, ant, seq = v0, None, []
        while v not in usados:
            usados.add(v); nx = [x for x in viz[v] if x[0] != ant and (x[0] not in usados or x[0] == v0)]; seq.append((v, nx[0][1] if nx else viz[v][0][1])); ant = v
            if not nx: break
            v = nx[0][0]
        L.append(seq)
    return max(L, key=lambda q: sum(np.linalg.norm(P[q[i][0]] - P[q[i - 1][0]]) for i in range(len(q)))), len(L)

CORTE = {}   # lugar do corte no braço, em fração da altura, a partir do osso da mão (negativo = para o cotovelo)
def troca(rb, rt, db, dt, ob, ot, lados=('Left', 'Right'), corte=-.012, livro=False):   # livro: a mão esquerda de quem recebe vinha grudada num livro; ela passa a ser a direita espelhada e o livro é refeito
    R, D = le(rb), le(db); tR, tD = Image.open(rt).convert('RGB'), Image.open(dt).convert('RGB'); alt = R['P'][:, 1].max(); base = []; tirar = np.zeros(len(R['IX']), bool); pecas = []
    for S in lados:
        for i, f in enumerate(('Thumb', 'Index', 'Middle', 'Ring', 'Pinky')):   # quem tinha menos dedos no esqueleto ganha os que faltam
            for j in (1, 2, 3): novo_osso(R, S + 'Hand%s%d' % (f, j), S + 'Hand' if j == 1 else S + 'Hand%s%d' % (f, j - 1), osso(R, S + 'Hand') if S + 'Hand%s%d' % (f, j) not in R['names'] else osso(R, S + 'Hand%s%d' % (f, j)), i + 1 + (16 if S == 'Right' else 0))
    CR = {}
    for S in (sorted(lados, reverse=True) if livro else lados):
        n0 = le(rb); hR, FR = quadro(n0, S); hD, FD = quadro(D, S); G = FR @ FD.T; sgn = np.sign(hR[0])   # quadro de quem recebe: pelo esqueleto original
        if livro and S == 'Left': FR = quadro(n0, 'Right')[1] * [[-1], [1], [1]]; FR[:, 2] = np.cross(FR[:, 0], FR[:, 1])
        mR = lambda M, h: uni(h - osso(M, S + 'ForeArm')); eR, eD = mR(R, hR), mR(D, hD)
        wm = lambda M: M['W'][:, [i for i, x in enumerate(M['names']) if x.startswith(S + 'Hand')]].sum(1)
        cR = ((R['P'][wm(R) > .5] - hR) @ FR[:, 0]).max(); cR = CR['Right'] if livro and S == 'Left' else cR; CR[S] = cR; cD = ((D['P'][wm(D) > .5] - hD) @ FD[:, 0]).max(); s = cR / cD
        oR = hR + eR * corte * alt; cen = R['P'][R['IX']].mean(1); braco = np.where(((cen - osso(R, S + 'ForeArm')) @ eR > 0) & (cen[:, 0] * sgn > abs(osso(R, S + 'ForeArm')[0])))[0]; tirar[braco] = True
        A = corta(R, braco, oR, eR, -1); vao = .006 * alt; oD = hD + eD * (corte * alt + vao) / s; cD3 = D['P'][D['IX']].mean(1); md = np.where(((cD3 - osso(D, S + 'ForeArm')) @ eD > .5 * np.linalg.norm(hD - osso(D, S + 'ForeArm'))) & (wm(D) + D['W'][:, D['names'].index(S + 'ForeArm')] > .5)[D['IX']].any(1) & (cD3[:, 0] * np.sign(hD[0]) > 0))[0]
        H = corta(D, md, oD, eD, 1); aA, nA = anel(A[4], A[0]); aH, nH = anel(H[4], H[0])
        V = (H[0] - hD) @ G.T * s; pA = A[0][[v for v, _ in aA]]; pH = V[[v for v, _ in aH]]; ax = eR   # centra a mão no braço e deixa um vão curto para a emenda
        des = pA.mean(0) + ax * vao - pH.mean(0); V += des; pH = pH + des
        e1 = uni(np.cross(ax, FR[:, 1])); e2 = np.cross(ax, e1); tam = lambda q: [np.ptp(q @ e) for e in (e1, e2)]; f1, f2 = [a / b for a, b in zip(tam(pA), tam(pH))]; c0 = pH.mean(0)
        g1, g2 = f1, f2; f1, f2 = min(f1, 1.3), min(f2, 1.3); ia = [v for v, _ in aA]; cA_ = pA.mean(0); q = A[0][ia] - cA_   # braço muito mais largo que a mão (punho da manga): quem afina é a boca do braço, escondida na manga
        A[0][ia] = A[0][ia] + np.outer((q @ e1) * (f1 / g1 - 1), e1) + np.outer((q @ e2) * (f2 / g2 - 1), e2); pA = A[0][ia]
        u = ((V - c0) @ ax) / alt; k = 1 - np.clip(u / .035, 0, 1); k = k * k * (3 - 2 * k); q = V - c0; V = V + np.outer((q @ e1) * (f1 * .97 - 1) * k, e1) + np.outer((q @ e2) * (f2 * .97 - 1) * k, e2)
        W = np.zeros((len(V), 64)); perdido = 0
        for j, nm in enumerate(D['names']):
            if nm in R['names']: W[:, R['names'].index(nm)] += H[1][:, j]
        W /= W.sum(1, keepdims=True)
        for j, nm in enumerate(D['names']):
            if nm.startswith(S + 'Hand') and nm != S + 'Hand': i = R['names'].index(nm); R['bp'][i] = (D['bp'][j] - hD) @ G.T * s + des; R['fax'][i] = uni(G @ D['fax'][j])
        # emenda: anda nos dois anéis pelo ângulo em volta do braço
        if CORTE.get('m'):   # manga comprida: o punho da roupa segue só o antebraço (com peso da mão ele se rasgava quando o pulso dobra)
            q = A[0] - pA.mean(0); q = np.linalg.norm(q - np.outer(q @ ax, ax), axis=1); i = q > 1.12 * np.linalg.norm(pA - pA.mean(0), axis=1).max(); kh = [j for j, x in enumerate(R['names']) if x.startswith(S + 'Hand')]; A[1][i, R['names'].index(S + 'ForeArm')] += A[1][i][:, kh].sum(1); A[1][np.ix_(i, kh)] = 0; print(S, 'manga:', i.sum(), 'vértices só no antebraço')
        cA = pA.mean(0); ang = lambda P_, c, r: np.unwrap([np.arctan2((P_[v] - c) @ e2, (P_[v] - c) @ e1) for v, _ in r])
        def arruma(P_, c, r):
            a = ang(P_, c, r)
            if a[-1] < a[0]: uv = [x[1] for x in r]; r = [(r[i][0], uv[i - 1]) for i in range(len(r) - 1, -1, -1)]
            a = np.array([np.arctan2((P_[v] - c) @ e2, (P_[v] - c) @ e1) for v, _ in r]); i = int(a.argmin()); r = r[i:] + r[:i]; a = np.unwrap(np.r_[a[i:], a[:i]]); return r, a
        rA, gA = arruma(A[0], cA, aA); rH, gH = arruma(V, V[[v for v, _ in aH]].mean(0), aH); nA_, nH_ = len(rA), len(rH); T, U = [], []; i = j = 0
        gA = np.r_[gA, gA[0] + 2 * np.pi]; gH = np.r_[gH, gH[0] + 2 * np.pi]
        while i < nA_ or j < nH_:
            if j >= nH_ or (i < nA_ and gA[i + 1] + gA[i] <= gH[j + 1] + gH[j]): T.append([rA[i][0], rA[(i + 1) % nA_][0], -1 - rH[j % nH_][0]]); U.append(rA[i][1]); i += 1
            else: T.append([rA[i % nA_][0], -1 - rH[(j + 1) % nH_][0], -1 - rH[j][0]]); U.append(rA[i % nA_][1]); j += 1
        nv = len(A[0]); T = np.array([[v if v >= 0 else nv + (-1 - v) for v in t] for t in T]); PP = np.vstack([A[0], V]); N = np.cross(PP[T[:, 1]] - PP[T[:, 0]], PP[T[:, 2]] - PP[T[:, 0]]); fora = PP[T].mean(1) - cA; fora -= np.outer(fora @ ax, ax)
        if ((N * fora).sum(1) < 0).mean() > .5: T = T[:, ::-1]
        if S == 'Left': hL, FL = hR, FR
        pecas.append(dict(P=PP, W=np.vstack([A[1], W]), T1=np.vstack([A[2], T]), U1=np.concatenate([A[3], np.repeat(np.array(U)[:, None], 3, 1)]), T2=H[2] + nv, U2=H[3]))
        print(S, 'escala %.3f' % s, 'grossura braço/mão %.2f %.2f' % (f1, f2), 'anéis braço %d pts (%d laço) mão %d pts (%d laço)' % (nA_, nA, nH_, nH), 'emenda', len(T))
    # ---- textura: a de quem recebe em cima; as ilhas da mão doadora numa faixa embaixo ----
    X, Y = tR.size
    FA = max(X // 8, 256); YT, H_ = Y, Y + FA + (256 if livro else 0); topo = tR   # a faixa das mãos entra embaixo; no fim tudo volta para 2048 de altura (o WebGL 1 só aceita potência de 2 com mipmap)
    nova = Image.new('RGB', (X, H_), tuple(int(c) for c in (np.median(np.concatenate([np.asarray(tR)[(p['U1'][-60:].reshape(-1, 2)[:, 1] * (Y - 1)).astype(int), (p['U1'][-60:].reshape(-1, 2)[:, 0] * (X - 1)).astype(int)] for p in pecas]), 0)))); nova.paste(topo, (0, 0)); UD = np.concatenate([p['U2'] for p in pecas]); XD, YD = tD.size; px = UD * [XD - 1, YD - 1]; pai = list(range(len(UD))); ch = {}
    def r(a):
        while pai[a] != a: pai[a] = pai[pai[a]]; a = pai[a]
        return a
    for t in range(len(UD)):
        for c in px[t]:
            k = tuple(np.round(c).astype(int))
            if k in ch: pai[r(t)] = r(ch[k])
            else: ch[k] = t
    gr = {}
    for t in range(len(UD)): gr.setdefault(r(t), []).append(t)
    cx = sorted([(g, np.maximum(np.floor(px[g].reshape(-1, 2).min(0)) - 3, 0).astype(int), np.minimum(np.ceil(px[g].reshape(-1, 2).max(0)) + 3, [XD - 1, YD - 1]).astype(int)) for g in gr.values()], key=lambda c: -(c[2][1] - c[1][1])); f = 1.0
    while True:
        x = y = al = 0; lug = []
        for g, a, b in cx:
            w, h = int((b[0] - a[0]) * f) + 2, int((b[1] - a[1]) * f) + 2
            if x + w > X: x, y, al = 0, y + al + 1, 0
            lug.append((x, y, w, h)); x += w + 1; al = max(al, h)
        if y + al <= FA: break
        f *= .95
    # tom: a pele do braço perto do pulso de quem recebe x a pele do doador, em Lab
    cor = lambda im, uv: np.asarray(im)[(uv[:, 1] * (im.size[1] - 1)).astype(int), (uv[:, 0] * (im.size[0] - 1)).astype(int)]
    lab = lambda c: np.asarray(Image.fromarray(np.asarray(c, np.uint8).reshape(-1, 1, 3)).convert('RGB')).reshape(-1, 3).astype(float)
    alvo = np.concatenate([cor(tR, p['U1'][-60:].reshape(-1, 2)) for p in pecas]).astype(float); alvo = np.median(alvo, 0) if TOM is None else np.array(TOM, float); dd = np.median(cor(tD, UD.reshape(-1, 2)).astype(float), 0); print('tom da pele: braço', alvo.round(), 'doador', dd.round(), 'ilhas', len(cx), 'escala %.2f' % f)
    lin = lambda c: (c / 255) ** 2.2; g_ = lin(alvo) / lin(dd); UN = np.zeros_like(UD)
    for (g, a, b), (x, y, w, h) in zip(cx, lug):
        rec = np.asarray(tD.crop((a[0], a[1], b[0] + 1, b[1] + 1)).resize((w, h), Image.LANCZOS)).astype(float); nova.paste(Image.fromarray((255 * np.clip(lin(rec) * g_, 0, 1) ** (1 / 2.2)).astype(np.uint8)), (x, YT + y))
        UN[g, :, 0] = (x + (px[g][:, :, 0] - a[0]) / (b[0] - a[0]) * (w - 1)) / (X - 1); UN[g, :, 1] = (YT + y + (px[g][:, :, 1] - a[1]) / (b[1] - a[1]) * (h - 1)) / (H_ - 1)
    # ---- junta tudo ----
    es = np.array([1, (YT - 1) / (H_ - 1)]); P, W, IX, UV = [R['P']], [R['W']], [R['IX'][~tirar]], [R['UV'][~tirar] * es]; b0 = len(R['P']); q = 0
    for p in pecas: P.append(p['P']); W.append(p['W']); IX += [p['T1'] + b0, p['T2'] + b0]; UV += [p['U1'] * es, UN[q:q + len(p['T2'])]]; q += len(p['T2']); b0 += len(p['P'])
    if livro: pl, wl, tl, ul = faz_livro(R, nova, Y + FA, alt, hL, FL); P.append(pl); W.append(wl); IX.append(tl + b0); UV.append(ul)
    P, W, IX, UV = np.vstack(P), np.vstack(W), np.vstack(IX), np.concatenate(UV); us, inv = np.unique(IX, return_inverse=True); IX = inv.reshape(-1, 3)
    R.update(P=P[us], W=W[us], IX=IX, UV=UV, COL=cor(nova, UV.mean(1))); grava(ob, R); nova.resize((X, 2048), Image.LANCZOS).save(ot, quality=90, subsampling=0); print(len(us), 'vértices', len(IX), 'triângulos', len(R['names']), 'ossos')
TOM = None
def faz_livro(R, img, y0, alt, h, F):   # Bíblia pendurada na mão esquerda: lombada na palma, dedos numa capa e polegar na outra
    from PIL import ImageDraw
    d, p, l = F.T; b = lambda n: osso(R, 'LeftHand' + n) - h; nos = (b('Index1') + b('Pinky1')) / 2
    AL, LA, ES = .118 * alt, .084 * alt, .019 * alt; u0, v0, w0 = nos @ d * LIV[0], nos @ p + LIV[1] * alt, nos @ l + LIV[2] * alt - AL / 2   # altura, largura e espessura (20 x 14,5 x 3,3 cm)
    K = 4; im = Image.new('RGB', (1100 * K, 256 * K), (22, 30, 52)); g = ImageDraw.Draw(im); ouro, azul = (206, 164, 74), (27, 37, 66); q = lambda *a: [x * K for x in a]
    for x0 in (0, 360):   # capas (deitadas: o alto do livro fica para a direita)
        g.rectangle(q(x0, 0, x0 + 351, 251), fill=azul); g.rectangle(q(x0 + 14, 14, x0 + 337, 237), outline=ouro, width=3 * K); g.rectangle(q(x0 + 22, 22, x0 + 329, 229), outline=(150, 116, 50), width=K)
        if x0 == 0: g.rectangle(q(x0 + 90, 118, x0 + 262, 133), fill=ouro); g.rectangle(q(x0 + 196, 74, x0 + 211, 177), fill=ouro)
        for cx in (30, 321):
            for cy in (30, 221): g.ellipse(q(x0 + cx - 5, cy - 5, x0 + cx + 5, cy + 5), fill=ouro)
    g.rectangle(q(720, 0, 1071, 59), fill=(24, 33, 58)); [g.rectangle(q(720 + x, 0, 724 + x, 59), fill=ouro) for x in (40, 110, 236, 306)]
    g.rectangle(q(720, 64, 1071, 255), fill=(232, 220, 190)); [g.line(q(720, 64 + y, 1071, 64 + y), fill=(206, 192, 158) if y % 8 else (186, 170, 134), width=K) for y in range(2, 190, 4)]
    img.paste(im.resize((1100, 256), Image.LANCZOS), (0, y0)); X, H = img.size; P, T, U = [], [], []
    TIL = dict(capa=(3, 3, 348, 248), verso=(363, 3, 708, 248), lomb=(723, 3, 1068, 56), pag=(723, 70, 1068, 250), liso=(1080, 10, 1090, 200))
    def caixa(a, c, face):   # a, c: cantos em (u para baixo, v espessura, w altura do livro); face: textura de cada lado
        for ax in range(3):
            for s in (0, 1):
                i, j = [k for k in range(3) if k != ax]; n0 = len(P); x0, y_0, x1, y1 = TIL[face.get((ax, s), 'liso')]; i, j = (2, 0) if ax == 1 else (2, 1) if ax == 0 else (0, 1)
                for e, f in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    z = [0, 0, 0]; z[ax] = (a, c)[s][ax]; z[i] = (a, c)[e][i]; z[j] = (a, c)[f][j]; P.append(h + d * z[0] + p * z[1] + l * z[2])
                uv = [((x1 if e else x0) / (X - 1), (y0 + (y1 if f else y_0)) / (H - 1)) for e, f in ((0, 0), (1, 0), (1, 1), (0, 1))]; nn = (d, p, l)[ax] * (1 if s else -1)
                for t in ((0, 1, 2), (0, 2, 3)):
                    A = [P[n0 + k] for k in t]; t = t if np.cross(A[1] - A[0], A[2] - A[0]) @ nn > 0 else t[::-1]; T.append([n0 + k for k in t]); U.append([uv[k] for k in t])
    e = ES * .1; m = AL * .025
    caixa((u0, v0, w0), (u0 + LA, v0 + e, w0 + AL), {(1, 0): 'capa', (1, 1): 'verso'}); caixa((u0, v0 + ES - e, w0), (u0 + LA, v0 + ES, w0 + AL), {(1, 1): 'capa', (1, 0): 'verso'})
    caixa((u0, v0 + e, w0), (u0 + e, v0 + ES - e, w0 + AL), {(0, 0): 'lomb'}); caixa((u0 + e, v0 + e, w0 + m), (u0 + LA - m, v0 + ES - e, w0 + AL - m), {(0, 1): 'pag', (2, 0): 'pag', (2, 1): 'pag'})
    W = np.zeros((len(P), 64)); W[:, R['names'].index('LeftHand')] = 1; return np.array(P), W, np.array(T), np.array(U)
LIV = [.8, .008, 0]
def confere(ps):
    for p in ps:
        M = le(p); L = sorted(soltas(M['P'], M['IX']), key=lambda x: -x[1]); print(p.split('/')[-1], len(M['IX']), 'triângulos,', len(M['names']), 'ossos,', len(L), 'buracos'); [print('   contorno %.1f%% da altura em' % (100 * c / M['P'][:, 1].max()), q.mean(0).round(3).tolist(), 'perto de', M['names'][np.linalg.norm(M['bp'] - q.mean(0), axis=1).argmin()]) for q, c in L[:8]]
if __name__ == '__main__':
    a = sys.argv[1:]
    for x in [x for x in a if x.startswith('--')]:
        a.remove(x); k, v = x[2:].split('='); 
        if k == 'tom': TOM = [float(c) for c in v.split(',')]
        elif k == 'manga': CORTE['m'] = True
        elif k == 'livro': CORTE['l'] = True; LIV[:] = [float(c) for c in v.split(',')]
        else: CORTE['c'] = float(v)
    if a[0] == 'mindinho': mindinho(a[1], a[2])
    elif a[0] == 'confere': confere(a[1:])
    else: troca(*a[1:7], lados=a[7].split(',') if len(a) > 7 else ('Left', 'Right'), corte=CORTE.get('c', -.012), livro=CORTE.get('l', False))
