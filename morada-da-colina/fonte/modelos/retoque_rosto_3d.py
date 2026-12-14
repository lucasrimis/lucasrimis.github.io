# Pinta um pedaço do rosto de um personagem 3D (textura própria, L3D3/L3D4) a partir de um print de frente: o Lucas manda um recorte
# (ex.: os olhos como ele quer) e o script projeta de frente sobre os triângulos do rosto, esfumando a borda e acertando o tom de pele.
# uso: python3 retoque_rosto_3d.py ../../personagens/miguel3d.bin ../../personagens/miguel3d.jpg print.png  pxE,pyE pxD,pyD  mxE,myE mxD,myD  [raio]
#   pxE,pyE / pxD,pyD: centro do olho da esquerda / da direita NO PRINT (pixels, esquerda de quem olha)
#   mxE,myE / mxD,myD: os mesmos pontos NO MODELO (metros, x do modelo e altura; quem olha de frente vê x+ à direita)
#   raio: tamanho da mancha em volta de cada olho (em distâncias entre os olhos; padrão 0,42 na horizontal, 2/3 disso na vertical)
# Grava a textura por cima (o .bin não muda).
import sys, struct, numpy as np, cv2
binp, texp, prp = sys.argv[1:4]; pe, pd, me, md = [np.array([float(v) for v in a.split(',')]) for a in sys.argv[4:8]]
RAIO = float(sys.argv[8]) if len(sys.argv) > 8 else 0.42
d = open(binp, 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); assert d[:4] in (b'L3D3', b'L3D4'); o = 16
P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 20
IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6 + nT * 3
UV = np.frombuffer(d, np.uint16, nT * 6, o).reshape(-1, 3, 2) / 65535.0
tex = cv2.imread(texp).astype(np.float32); TH, TW = tex.shape[:2]; pr = cv2.imread(prp).astype(np.float32)
# modelo (x, y) -> print (px, py): semelhança pelos dois olhos (o print é de frente: x do modelo cresce para a direita da imagem)
Mm = lambda p: np.array([p[0], -p[1]])   # y da imagem cresce para baixo
a0, a1, b0, b1 = Mm(me), Mm(md), pe, pd
za, zb = complex(*(a1 - a0)), complex(*(b1 - b0)); k = zb / za
def to_print(x, y):
    z = ((x - 1j * y) - complex(*a0)) * k + complex(*b0); return z.real, z.imag
olho = np.linalg.norm(md - me); C = (me + md) / 2
T3 = P[IX]; N = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
def dist_olho(x, y):   # distância (elipse) até o olho mais perto, em unidades do raio: < 1 entra
    return np.minimum(*[np.hypot((x - e[0]) / (olho * RAIO), (y - e[1]) / (olho * RAIO * 0.67)) for e in (me, md)])
cen = T3.mean(1); cand = np.where((N[:, 2] > 0.2) & (dist_olho(cen[:, 0], cen[:, 1]) < 1.4) & (cen[:, 2] > np.percentile(P[:, 2], 80)))[0]
# acerta o tom: compara a pele do print (borda do recorte) com a da textura nos mesmos pontos
acc = np.zeros((TH, TW, 3), np.float32); wsum = np.zeros((TH, TW), np.float32); amostras = []
for t in cand:
    uv = UV[t] * [TW - 1, TH - 1]; x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int) + 1
    ys, xs = np.mgrid[y0:y1, x0:x1]; Pq = np.stack([xs.ravel(), ys.ravel()], 1).astype(float)
    Mx = np.array([[uv[1, 0] - uv[0, 0], uv[2, 0] - uv[0, 0]], [uv[1, 1] - uv[0, 1], uv[2, 1] - uv[0, 1]]])
    if abs(np.linalg.det(Mx)) < 1e-6: continue
    l12 = np.linalg.solve(Mx, (Pq - uv[0]).T).T; l0 = 1 - l12.sum(1); ok = (l0 >= -0.02) & (l12 >= -0.02).all(1)
    if not ok.any(): continue
    bc = np.column_stack([l0, l12])[ok]; q = bc @ T3[t]; px, py = to_print(q[:, 0], q[:, 1])
    r = dist_olho(q[:, 0], q[:, 1]); w = np.clip((1 - r) / 0.6, 0, 1) ** 2   # esfuma a borda
    inside = (px >= 0) & (py >= 0) & (px <= pr.shape[1] - 1) & (py <= pr.shape[0] - 1); w *= inside
    col = cv2.remap(pr, px.astype(np.float32).reshape(-1, 1), py.astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).reshape(-1, 3)
    xx, yy = Pq[ok, 0].astype(int).clip(0, TW - 1), Pq[ok, 1].astype(int).clip(0, TH - 1)
    np.add.at(acc, (yy, xx), col * w[:, None]); np.add.at(wsum, (yy, xx), w)
    anel = (r > 1.0) & (r < 1.4) & inside; amostras.append((tex[yy[anel], xx[anel]], col[anel]))   # pele logo fora da mancha: a mesma posição no modelo e no print dá a diferença de tom
orig = np.concatenate([a for a, _ in amostras]); novo = np.concatenate([b for _, b in amostras])
# acerto de tom em Lab: claridade em proporção, cor (a, b) deslocada — a pele do print vira a do modelo e o branco do olho continua branco
lab = lambda c: cv2.cvtColor(np.clip(c, 0, 255).astype(np.uint8).reshape(-1, 1, 3), cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
Lo, Ln = np.median(lab(orig), 0), np.median(lab(novo), 0); print('tom de pele: claridade x%.2f, cor %+.0f %+.0f' % (Lo[0] / Ln[0], Lo[1] - Ln[1], Lo[2] - Ln[2]))
m = wsum > 0; nl = lab(acc[m] / wsum[m, None]); nl[:, 0] *= Lo[0] / Ln[0]; nl[:, 1:] += (Lo[1:] - Ln[1:]) * (1 - np.abs(nl[:, 1:2] - 128) / 128 * 0)
novo_tex = cv2.cvtColor(np.clip(nl, 0, 255).astype(np.uint8).reshape(-1, 1, 3), cv2.COLOR_LAB2BGR).reshape(-1, 3).astype(np.float32); wv = np.clip(wsum[m], 0, 1)[:, None]
tex[m] = tex[m] * (1 - wv) + novo_tex * wv
# refaz a margem das ilhas do UV com as cores novas (a placa de vídeo lê um pouco fora do triângulo)
from scipy.ndimage import distance_transform_edt
ilha = np.zeros((TH, TW), np.uint8)
for t in np.round(UV * [TW - 1, TH - 1] * 8).astype(np.int32): cv2.fillConvexPoly(ilha, t, 1, shift=3)
_, (iy, ix) = distance_transform_edt(~(cv2.erode(ilha, np.ones((3, 3), np.uint8)) > 0), return_indices=True); tex = tex[iy, ix]
cv2.imwrite(texp, tex.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); print(len(cand), 'triângulos do rosto retocados')
