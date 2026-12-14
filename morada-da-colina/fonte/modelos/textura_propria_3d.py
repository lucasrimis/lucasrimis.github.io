# Troca a malha de um personagem 3D já montado por outra versão do mesmo modelo que veio COM TEXTURA PRÓPRIA (o "desembrulho" UV
# do Meshy), sem passar de novo pelo Mixamo: o esqueleto e os pesos vêm do .bin que já está no jogo, copiados do vértice mais perto.
# A textura cobre o corpo inteiro (lados, debaixo dos braços...), o que as fotos de frente e costas não conseguem.
# Grava no formato L3D4 (igual ao L3D3, mas avisa o jogo que a textura é só cor, sem luz e sombra desenhadas: leva a luz inteira do jogo).
# uso: python3 textura_propria_3d.py ../../personagens/lucas3d.bin modelo_meshy.fbx textura.png ../../personagens/lucas3d.bin ../../personagens/lucas3d.jpg
# A malha nova precisa ser o mesmo personagem na mesma pose do esqueleto (o script encaixa altura e centro e mostra a distância
# entre as duas malhas: mediana de poucos milímetros é o esperado).
import sys, struct, json, numpy as np, cv2, fbx
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
src, fbxp, texp, dst, dtex = sys.argv[1:6]
TS = 2048   # tamanho da textura no jogo (a do Meshy vem com 4096)

# ---- modelo atual (esqueleto e pesos) ----
d = open(src, 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4); o += nV * 4
JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4); o += nV * 4
o += nT * 6 + nT * 3 + (nT * 12 if d[:4] in (b'L3D3', b'L3D4') else 0); tail = d[o:]   # ossos + nomes, sem mudar

# ---- malha nova com UV ----
R = fbx.parse(fbxp); O = R.one('Objects'); g = O.one('Geometry'); mdl = next(m for m in O.find('Model') if m.props[-1] == 'Mesh')
V = np.array(g.one('Vertices').props[0], float).reshape(-1, 3)
pr = {p.props[0]: np.array(p.props[4:], float) for p in mdl.one('Properties70').kids if len(p.props) > 4}
rx, ry, rz = np.radians(pr.get('Lcl Rotation', np.zeros(3)))
Rx = np.array([[1, 0, 0], [0, np.cos(rx), -np.sin(rx)], [0, np.sin(rx), np.cos(rx)]]); Ry = np.array([[np.cos(ry), 0, np.sin(ry)], [0, 1, 0], [-np.sin(ry), 0, np.cos(ry)]])
Rz = np.array([[np.cos(rz), -np.sin(rz), 0], [np.sin(rz), np.cos(rz), 0], [0, 0, 1]]); V = V @ (Rz @ Ry @ Rx).T
PI = np.array(g.one('PolygonVertexIndex').props[0], np.int64); VI = np.where(PI < 0, -PI - 1, PI)
L = g.one('LayerElementUV'); UVa = np.array(L.one('UV').props[0], float).reshape(-1, 2)
UVp = UVa[np.array(L.one('UVIndex').props[0])] if L.one('UVIndex') else UVa   # um UV por canto de polígono
tri, k0 = [], 0   # quadrados e polígonos maiores viram triângulos em leque (o UV acompanha cada canto)
for k in np.where(PI < 0)[0]:
    tri += [(k0, k0 + i, k0 + i + 1) for i in range(1, k - k0)]; k0 = k + 1
tri = np.array(tri); IX = VI[tri]; UVc = UVp[tri].copy(); UVc[..., 1] = 1 - UVc[..., 1]   # v do FBX cresce para cima; na imagem, para baixo

# encaixa a malha nova na antiga (altura, pé no chão, centro)
s = np.ptp(P[:, 1]) / np.ptp(V[:, 1]); c = lambda A: np.array([(A[:, 0].max() + A[:, 0].min()) / 2, A[:, 1].min(), (A[:, 2].max() + A[:, 2].min()) / 2])
V = (V - c(V)) * s + c(P)
kd = cKDTree(P)
for it in range(30):   # ajuste fino (ICP): giro + escala + deslocamento que mais aproximam as duas malhas
    _, j = kd.query(V); A, Bm = V - V.mean(0), P[j] - P[j].mean(0); U_, S_, Vt = np.linalg.svd(Bm.T @ A); Dg = np.eye(3); Dg[2, 2] = np.sign(np.linalg.det(U_ @ Vt))
    Rr = U_ @ Dg @ Vt; sc = (S_ * np.diag(Dg)).sum() / (A ** 2).sum(); V = (A @ Rr.T) * sc + P[j].mean(0)
dist, nn = kd.query(V); print('distância até a malha montada: mediana %.1f mm, 95%% %.1f mm, máx %.1f mm' % (np.median(dist) * 1e3, np.percentile(dist, 95) * 1e3, dist.max() * 1e3))
# normais para fora: o rosto olha para +z
T3 = V[IX]; N = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); cen = T3.mean(1)
if N[(cen[:, 1] > cen[:, 1].max() * 0.86) & (cen[:, 2] > np.percentile(cen[:, 2], 90)), 2].mean() < 0: IX = IX[:, ::-1]; UVc = UVc[:, ::-1]
JI2, JW2 = JI[nn], JW[nn]   # pesos do vértice mais perto

# ---- textura: reduz e espalha a cor das ilhas por cima do fundo preto (sem isso a borda dos triângulos puxa preto) ----
im = cv2.imread(texp, cv2.IMREAD_COLOR); im = cv2.resize(im, (TS, TS), interpolation=cv2.INTER_AREA)
ilha = np.zeros((TS, TS), np.uint8)
for t in np.round(UVc * (TS - 1) * 8).astype(np.int32): cv2.fillConvexPoly(ilha, t, 1, shift=3)
ilha = cv2.erode(ilha, np.ones((3, 3), np.uint8)) > 0
_, (iy, ix) = distance_transform_edt(~ilha, return_indices=True); im = im[iy, ix]
cv2.imwrite(dtex, im, [cv2.IMWRITE_JPEG_QUALITY, 88])
bar = np.array([[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]])
pts = np.einsum('kj,tjc->tkc', bar, UVc); col = im[(pts[..., 1].clip(0, 1) * (TS - 1)).astype(int), (pts[..., 0].clip(0, 1) * (TS - 1)).astype(int)].mean(1)[:, ::-1].astype(np.uint8)
uvq = np.round(UVc.clip(0, 1) * 65535).astype(np.uint16)
nV2, nT2 = len(V), len(IX)
out = b'L3D4' + struct.pack('<III', nV2, nT2, nJ) + V.astype(np.float32).tobytes() + JI2.astype(np.uint8).tobytes() + JW2.astype(np.uint8).tobytes() + IX.astype(np.uint16).tobytes() + col.tobytes() + uvq.tobytes() + tail
open(dst, 'wb').write(out); print(nV2, 'vértices', nT2, 'triângulos;', len(out) // 1024, 'KB +', round(len(open(dtex, 'rb').read()) / 1024), 'KB de textura')
