# Pele com textura para o Lucas 3D: projeta uma imagem de frente e uma de costas (pose T, fundo branco, feitas a partir do
# próprio modelo) sobre a malha e grava:
#   - personagens/lucas3d.bin no formato L3D3 (o L3D2 + coordenada de textura de cada canto de cada triângulo)
#   - personagens/lucas3d.jpg (textura 2048x1024: frente na metade da esquerda, costas na da direita)
# uso: python3 pele_lucas3d.py ../../personagens/lucas3d.bin frente.jpg costas.jpg ../../personagens/lucas3d.bin ../../personagens/lucas3d.jpg
# Cada triângulo usa a foto em que ele aparece de frente (sem nada na frente); os que não aparecem em nenhuma das duas
# (debaixo do braço, entre as pernas...) pegam a cor do vizinho visível mais perto.
import sys, struct, json, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
src, ffr, fbk, dst, dtex = sys.argv[1:6]
ANG = 0.04          # nas fotos os braços estão quase na horizontal (0,04 rad abaixo); o modelo está em pose A: gira os braços para encaixar
DY = {0: -8, 1: 0}  # ajuste fino vertical (pixels) achado comparando o contorno do modelo com o das fotos
TW, TH = 2048, 1024
OKMIN = float(sys.argv[6]) if len(sys.argv) > 6 else 0.45   # abaixo disso o triângulo está de lado demais nas duas fotos (a imagem esticaria em listras)

d = open(src, 'rb').read(); assert d[:4] in (b'L3D2', b'L3D3'); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
head = d[16:16 + nV * 20 + nT * 6]; P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4).astype(int); o += nV * 4
JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4) / 255.0; o += nV * 4
IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6
o += nT * 3 + (nT * 12 if d[:4] == b'L3D3' else 0)
tail = d[o:]; par, bp = [], []
for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(d, np.float32, 3, o + 1).astype(float)); o += 26
names = json.loads(d[o:].decode()); bp = np.array(bp)

# braços girados no ombro até a pose das fotos (pele com os mesmos pesos do jogo)
def rotz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
G = [None] * nJ
for S, sg in (('Left', 1), ('Right', -1)):
    a = names.index(S + 'Arm'); dv = bp[names.index(S + 'Hand')] - bp[a]; R = rotz(sg * (-ANG - np.arctan2(dv[1], abs(dv[0]))))
    for j in range(nJ):
        k = j
        while k not in (-1, a): k = par[k]
        if k == a: G[j] = (R, bp[a])
Q = np.zeros_like(P)
for i in range(4):
    for j in np.unique(JI[:, i]):
        s = JI[:, i] == j; w = JW[s, i][:, None]
        Q[s] += w * (P[s] if G[j] is None else (P[s] - G[j][1]) @ G[j][0].T + G[j][1])
# nas fotos os braços são um pouco mais curtos: encolhe o braço ao longo dele (a partir do ombro) até a ponta dos dedos bater
armw = np.zeros(nV); arms = [j for j in range(nJ) if G[j] is not None]
for i in range(4): armw += np.isin(JI[:, i], arms) * JW[:, i]
_im = np.asarray(Image.open(ffr).convert('RGB')).min(2) < 215; _ys, _xs = np.where(_im)
half = (_xs.max() - _xs.min()) / 2 / ((_ys.max() - _ys.min()) / (Q[:, 1].max() - Q[:, 1].min()))
sh = abs(bp[names.index('LeftArm'), 0]); kA = (half - sh) / (np.abs(Q[:, 0]).max() - sh)
Q[:, 0] = Q[:, 0] + armw * (kA - 1) * (Q[:, 0] - np.sign(Q[:, 0]) * sh)
print('braço x', round(kA, 3))
T3 = Q[IX]; N = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
cen = T3.mean(1)
if N[(cen[:, 1] > 1.5) & (cen[:, 2] > 0.08), 2].mean() < 0: N = -N   # normais para fora (o rosto olha para +z)

tex = np.full((TH, TW, 3), 255, np.uint8); score = np.zeros((nT, 2)); per = []
for vi, f in enumerate((ffr, fbk)):
    im = np.asarray(Image.open(f).convert('RGB')); mk = im.min(2) < 215; ys, xs = np.where(mk)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); b0, b1 = Q[:, 1].min(), Q[:, 1].max(); s = (y1 - y0) / (b1 - b0)
    sg = 1 if vi == 0 else -1   # de frente a esquerda dele (x+) fica à direita da foto; de costas, à esquerda
    px = (x1 + x0) / 2 + sg * T3[..., 0] * s; py = y1 + DY[vi] - (T3[..., 1] - b0) * s
    # quem aparece: desenha os triângulos do mais longe para o mais perto, cada um com o seu número
    ordr = np.argsort(T3[..., 2].mean(1) * sg); idimg = Image.new('I', (im.shape[1], im.shape[0]), -1); dr = ImageDraw.Draw(idimg)
    for t in ordr: dr.polygon([(px[t, k], py[t, k]) for k in range(3)], fill=int(t))
    cnt = np.bincount(np.asarray(idimg).ravel() + 1, minlength=nT + 1)[1:]
    area = np.abs((px[:, 1] - px[:, 0]) * (py[:, 2] - py[:, 0]) - (px[:, 2] - px[:, 0]) * (py[:, 1] - py[:, 0])) / 2
    vis = np.clip(cnt / np.maximum(area, 1), 0, 1); vis[area < 0.5] = (cnt[area < 0.5] > 0)
    score[:, vi] = vis * np.maximum(sg * N[:, 2], 0) ** 0.5
    # recorte do personagem (mesmo enquadramento nas duas fotos) para a metade da textura; o fundo branco vira a cor da borda
    cx0, cy0 = 380, 90; sc = TH / 1590.0; ox = vi * (TW // 2) + (TW // 2 - 1544 * sc) / 2
    crop = im[cy0:cy0 + 1590, cx0:cx0 + 1544]; cm = mk[cy0:cy0 + 1590, cx0:cx0 + 1544]
    small = cv2.resize(crop, (round(1544 * sc), TH), interpolation=cv2.INTER_AREA); sm = cv2.resize(cm.astype(np.uint8), small.shape[1::-1], interpolation=cv2.INTER_NEAREST) > 0
    sm = cv2.erode(sm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # tira a franja clara do contorno
    halfc = np.zeros((TH, TW // 2, 3), np.uint8); hm = np.zeros((TH, TW // 2), bool); xo = round(ox) - vi * (TW // 2)
    halfc[:, xo:xo + small.shape[1]] = small; hm[:, xo:xo + small.shape[1]] = sm
    _, (iy, ix) = distance_transform_edt(~hm, return_indices=True); tex[:, vi * (TW // 2):(vi + 1) * (TW // 2)] = halfc[iy, ix]
    per.append(np.stack([(ox + (px - cx0) * sc) / TW, (py - cy0) * sc / TH], -1))
UV = np.where((score[:, 0] >= score[:, 1])[:, None, None], per[0], per[1])
best = score.max(1); ok = best > OKMIN
# escondidos nas duas fotos: cor lisa do triângulo visível mais perto
_, nn = cKDTree(cen[ok]).query(cen[~ok]); src_t = np.where(ok)[0][nn]
UV[~ok] = UV[src_t].mean(1, keepdims=True)
UV = UV.clip(0, 1)
# cor lisa de cada triângulo (média da textura no triângulo): usada pela figurinha e enquanto a textura não chega
bar = np.array([[1/3, 1/3, 1/3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]])
pts = np.einsum('kj,tjc->tkc', bar, UV); col = tex[(pts[..., 1] * (TH - 1)).astype(int), (pts[..., 0] * (TW - 1)).astype(int)].mean(1).astype(np.uint8)
uvq = np.round(UV * 65535).astype(np.uint16)
out = b'L3D3' + struct.pack('<III', nV, nT, nJ) + head + col.tobytes() + uvq.tobytes() + tail
open(dst, 'wb').write(out); Image.fromarray(tex).save(dtex, quality=88)
print(nT, 'triângulos;', ok.sum(), 'aparecem nas fotos,', (~ok).sum(), 'pegam a cor do vizinho;', len(out) // 1024, 'KB +', round(len(open(dtex, 'rb').read()) / 1024), 'KB de textura')
