# Acha a câmera de cada vista de uma imagem com 3 vistas em perspectiva do personagem (lado, de baixo, de cima; da esquerda
# para a direita, fundo branco, nomes embaixo), encaixando o contorno do modelo no de cada vista. Grava o .json que o
# pele_3d.py --vistas usa: por vista [giro, inclinação, rolagem, escala, 1/distância, centro x, centro y, ângulo dos braços].
# uso: python3 vistas_3d.py ../../personagens/lucas3d.bin vistas.jpg vistas_lucas3d.json
# Demora uns minutos (procura o giro da vista de lado de 20 em 20 graus e depois refina). Confira o "encaixe" (0,85+ é bom)
# e as imagens vistas_<nome>.png (vermelho = só na foto, verde = só no modelo).
import sys, struct, json, numpy as np, cv2
from PIL import Image
from scipy.optimize import minimize
src, img, out = sys.argv[1:4]
d = open(src, 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4).astype(int); o += nV * 4
JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4) / 255.0; o += nV * 4
IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6 + nT * 3 + (nT * 12 if d[:4] in (b'L3D3', b'L3D4') else 0)
par, bp = [], []
for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(d, np.float32, 3, o + 1).astype(float)); o += 26
names = json.loads(d[o:].decode()); bp = np.array(bp)
def rotz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
CACHE = {}
def pose(ang):   # mesmo giro de braços do pele_3d.py
    k = round(float(ang), 3)
    if k in CACHE: return CACHE[k]
    G = [None] * nJ
    for S, sg in (('Left', 1), ('Right', -1)):
        a = names.index(S + 'Arm'); dv = bp[names.index(S + 'Hand')] - bp[a]; R = rotz(sg * (-k - np.arctan2(dv[1], abs(dv[0]))))
        for j in range(nJ):
            q = j
            while q not in (-1, a): q = par[q]
            if q == a: G[j] = (R, bp[a])
    Q = np.zeros_like(P)
    for i in range(4):
        for j in np.unique(JI[:, i]):
            s = JI[:, i] == j; w = JW[s, i][:, None]
            Q[s] += w * (P[s] if G[j] is None else (P[s] - G[j][1]) @ G[j][0].T + G[j][1])
    CACHE[k] = Q; return Q
def Rm(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
    return np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
def proj(prm):
    yaw, pitch, roll, s, pp, cx, cy, ang = prm; pc = (pose(ang) - [0, 0.9, 0]) @ Rm(yaw, pitch, roll).T; dist = 1 / max(pp, 1e-3); dep = dist - pc[:, 2]
    return np.stack([cx + s * dist * pc[:, 0] / dep, cy - s * dist * pc[:, 1] / dep], 1)
im = np.asarray(Image.open(img).convert('RGB')); mk = (im.min(2) < 215).astype(np.uint8); mk[int(im.shape[0] * 0.89):] = 0
_, lab, st, _ = cv2.connectedComponentsWithStats(mk, 8); comps = sorted(np.argsort(-st[1:, 4])[:3] + 1, key=lambda i: st[i, 0])
SC = 0.5; res = {}
for nm, ci, inits in (('lado', comps[0], [(y, 0.05) for y in np.radians(np.arange(-180, 180, 20))]),
                      ('baixo', comps[1], [(0, p) for p in np.radians([-40, -25, -10])]),
                      ('cima', comps[2], [(0, p) for p in np.radians([20, 35, 50, 65])])):
    tg = cv2.resize((lab == ci).astype(np.uint8), None, fx=SC, fy=SC, interpolation=cv2.INTER_NEAREST)
    def sil(prm, fino):
        a = np.zeros(tg.shape, np.uint8); T = np.round(proj(prm)[IX] * SC * 8).astype(np.int32)
        if fino:
            for t in T: cv2.fillConvexPoly(a, t, 1, shift=3)
        else: cv2.fillPoly(a, list(T), 1, shift=3)   # rápido (deixa buracos onde triângulos se cruzam), só para a procura
        return a
    loss = lambda prm, fino=False: 1 - (sil(prm, fino) & tg).sum() / max(1, (sil(prm, fino) | tg).sum())
    x, y, w, h = st[ci, :4]; best = None
    for yaw, pitch in inits:
        r = minimize(loss, [yaw, pitch, 0, h / 1.9, 0.25, x + w / 2, y + h * 0.45, 0.04], method='Nelder-Mead', options={'maxiter': 250})
        if best is None or r.fun < best.fun: best = r
    r = minimize(lambda p: loss(p, True), best.x, method='Nelder-Mead', options={'maxiter': 400, 'xatol': 1e-4, 'fatol': 1e-5})
    print(nm, 'encaixe', round(1 - r.fun, 3)); res[nm] = [float(v) for v in r.x]
    s_ = sil(r.x, True); vis = np.zeros(tg.shape + (3,), np.uint8); vis[..., 2] = tg * 255; vis[..., 1] = s_ * 255; cv2.imwrite('vistas_' + nm + '.png', vis)
json.dump(res, open(out, 'w'))
