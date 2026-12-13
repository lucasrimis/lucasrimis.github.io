# Converte o personagem (modelo do Meshy com esqueleto do Mixamo, .fbx) no arquivo compacto que o jogo lê: personagens/lucas3d.bin
#   python3 prep_lucas3d.py personagem_mixamo.fbx textura.png|.jpg|meshy.glb|cores.npz ../../personagens/lucas3d.bin
# As cores vêm da textura (imagem solta ou a do .glb original do Meshy, pelas coordenadas UV) ou de um .npz com o centro e a cor
# de cada triângulo (cores tiradas antes do modelo de alta resolução; cada triângulo pega a cor do mais próximo).
# Aceita FBX 7 (ids numéricos) e FBX 6 (o Mixamo às vezes exporta assim: malha dentro do Model e ligações por nome).
# O jogo desenha o modelo com faces lisas de uma cor só (estilo low poly): a cor de cada triângulo é a mediana da textura dentro dele.
# Formato 'L3D2' (little-endian): nV u32, nT u32, nJ u32
#   posições nV*3 f32 (metros; x = esquerda do personagem, y = cima, z = frente) | ossos nV*4 u8 | pesos nV*4 u8 (somam 255)
#   índices nT*3 u16 | cor nT*3 u8
#   por osso: pai i8 (-1 = raiz), posição de repouso 3 f32, eixo de dobrar (dedos) 3 f32, grupo u8 (dedo: 1 polegar 2 indicador 3 médio 4 anelar; +16 = mão direita)
#   nomes dos ossos (JSON, sem o prefixo mixamorig:)
import sys, struct, json, io, numpy as np, fbx
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, texsrc, dst = sys.argv[1:4]
def cor_de_frente(img):
    # sem textura: projeta uma imagem de frente do personagem (pose T, fundo branco) sobre o modelo, pelo x e y de cada triângulo.
    # As costas da cabeça viram cabelo (na imagem só aparece o rosto).
    im = np.asarray(Image.open(img).convert('RGB')).astype(np.float64); m = (im.min(2) < 225)
    ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    C = P[IX]; c = C.mean(1); n = np.cross(C[:, 1] - C[:, 0], C[:, 2] - C[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    a0, a1 = P[:, 0].min(), P[:, 0].max(); b0, b1 = P[:, 1].min(), P[:, 1].max()
    S = []
    for t, b in enumerate([[1/3, 1/3, 1/3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]):
        q = np.einsum('k,tkc->tc', b, C)
        X = (x0 + (q[:, 0] - a0) / (a1 - a0) * (x1 - x0)).round().astype(int).clip(0, im.shape[1] - 1)
        Y = (y1 - (q[:, 1] - b0) / (b1 - b0) * (y1 - y0)).round().astype(int).clip(0, im.shape[0] - 1)
        # pixel branco (fora do desenho, entre dedos...): procura o mais perto que é do personagem
        for i in np.where(~m[Y, X])[0]:
            for r in range(1, 40):
                yy, xx = np.mgrid[max(0, Y[i] - r):Y[i] + r + 1, max(0, X[i] - r):X[i] + r + 1]; ok = m[yy, xx]
                if ok.any(): Y[i], X[i] = yy[ok][0], xx[ok][0]; break
        S.append(im[Y, X])
    S = np.stack(S, 1); mu = S.mean(1, keepdims=True); col = S[np.arange(len(S)), ((S - mu) ** 2).sum(2).argmin(1)]   # a amostra mais típica (listras ficam nítidas)
    hair = np.median(im[y0 + (y1 - y0) // 40: y0 + (y1 - y0) // 20, (x0 + x1) // 2 - 40:(x0 + x1) // 2 + 40].reshape(-1, 3), 0)
    neck = bp[names.index('Neck')][1] if 'Neck' in names else b1 - 0.2 * (b1 - b0)
    back = (c[:, 1] > neck + 0.12 * (b1 - neck)) & (n[:, 2] < -0.05)   # costas da cabeça: cabelo
    col[back] = hair
    return col.clip(0, 255).astype(np.uint8)
R = fbx.parse(src); O = R.one('Objects')
def arr(n): return n.props[0] if isinstance(n.props[0], np.ndarray) else np.array(n.props)   # FBX 6 guarda listas como muitos valores soltos
g = O.one('Geometry') or next(m for m in O.find('Model') if m.one('Vertices') is not None)
P = arr(g.one('Vertices')).reshape(-1, 3).astype(np.float32)
PI = arr(g.one('PolygonVertexIndex')).astype(np.int64)
if (PI < 0).sum() * 3 == len(PI): IX = np.where(PI < 0, -PI - 1, PI).reshape(-1, 3)
else:   # quadrados e polígonos maiores: divide em leque (a textura por UV só funciona com triângulos)
    tri, cur = [], []
    for v in PI:
        cur.append(-v - 1 if v < 0 else v)
        if v < 0: tri += [(cur[0], cur[k], cur[k + 1]) for k in range(1, len(cur) - 1)]; cur = []
    IX = np.array(tri, np.int64); print('polígonos divididos em', len(IX), 'triângulos')
# esqueleto: ossos (Model LimbNode), clusters de pele e ligações
ids = {}; v6 = isinstance(O.find('Model')[0].props[0], str)   # FBX 6: o 1º campo já é o nome
for m in O.find('Model'): ids[m.props[0]] = ((m.props[0] if v6 else m.props[1]).split('\x00')[0].replace('mixamorig:', ''), m.props[1] if v6 else m.props[2])
par_of = {}; cl_bone = {}
CL = {d.props[0]: d for d in O.find('Deformer') if d.props[-1] == 'Cluster'}
for c in R.one('Connections').kids:
    if c.props[0] != 'OO': continue
    a, b_ = c.props[1], c.props[2]
    if a in ids and b_ in ids: par_of[a] = b_
    if a in ids and b_ in CL: cl_bone[b_] = a
bones = [i for i, (n, t) in ids.items() if t == 'LimbNode' and i in cl_bone.values()]
def anc(i):
    p = par_of.get(i)
    while p is not None and p not in bones: p = par_of.get(p)
    return p
bind = {}
for c_id, bid in cl_bone.items(): bind[bid] = arr(CL[c_id].one('TransformLink')).reshape(4, 4).T[:3, 3]
names = [ids[i][0] for i in bones]; par = [bones.index(anc(i)) if anc(i) is not None else -1 for i in bones]
bp = np.array([bind[i] for i in bones], np.float32)
# a malha pode vir com transformação própria (deitada, em centímetros...): o Transform do cluster é osso⁻¹ x malha, então TransformLink x Transform = malha no mundo
c0 = next(iter(CL.values())); G = arr(c0.one('TransformLink')).reshape(4, 4).T @ arr(c0.one('Transform')).reshape(4, 4).T
if not np.allclose(G, np.eye(4), atol=1e-4): P = (P.astype(np.float64) @ G[:3, :3].T + G[:3, 3]).astype(np.float32)
if np.ptp(P[:, 1]) > 10:   # em centímetros: passa para metros, chão no y = 0
    hb = bp[names.index('Hips')]; off = np.array([hb[0], P[:, 1].min(), hb[2]], np.float32)
    P = ((P - off) * 0.01).astype(np.float32); bp = ((bp - off) * 0.01).astype(np.float32)
if texsrc.startswith('frente:'):
    col = cor_de_frente(texsrc[7:])
elif texsrc.endswith('.npz'):
    from scipy.spatial import cKDTree
    Z = np.load(texsrc); _, nn = cKDTree(Z['cen']).query(P[IX].mean(1)); col = Z['col'][nn]
elif texsrc.endswith('.glb'):
    b = open(texsrc, 'rb').read(); cl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + cl]); BIN = 20 + cl + 8
    ti = J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; bv = J['bufferViews'][J['images'][J['textures'][ti]['source']]['bufferView']]
    tex = Image.open(io.BytesIO(b[BIN + bv.get('byteOffset', 0): BIN + bv.get('byteOffset', 0) + bv['byteLength']]))
else:
    tex = Image.open(texsrc)
if not texsrc.endswith('.npz') and not texsrc.startswith('frente:'):
  uvl = g.one('LayerElementUV'); UV = uvl.one('UV').props[0].reshape(-1, 2); UVI = uvl.one('UVIndex').props[0].reshape(-1, 3)
  assert uvl.one('MappingInformationType').props[0] == 'ByPolygonVertex'
  tex = np.asarray(tex.convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float64); TS = 2048
  bary = np.array([[1/3, 1/3, 1/3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.45, 0.45, 0.1], [0.45, 0.1, 0.45], [0.1, 0.45, 0.45], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7], [0.33, 0.55, 0.12], [0.55, 0.33, 0.12]])
  uvt = UV[UVI]; pts = np.einsum('kj,tjc->tkc', bary, uvt)
  u = pts[..., 0] % 1.0; v = pts[..., 1] % 1.0
  v = 1.0 - v   # FBX conta o v de baixo para cima; a imagem (do glb ou solta), de cima para baixo
  px = np.clip(u * TS, 0, TS - 1).astype(int); py = np.clip(v * TS, 0, TS - 1).astype(int)
  col = np.median(tex[py, px], axis=1).clip(0, 255).astype(np.uint8)
# pele: até 4 ossos por vértice
nV = len(P); W = np.zeros((nV, len(bones)), np.float64)
for c_id, bid in cl_bone.items():
    cl = CL[c_id]; ix = cl.one('Indexes'); w = cl.one('Weights')
    if ix is None: continue
    W[arr(ix).astype(int), bones.index(bid)] += arr(w)
top = np.argsort(-W, axis=1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw = tw / np.maximum(tw.sum(1, keepdims=True), 1e-9)
Wq = np.floor(tw * 255 + 0.5).astype(np.int64); Wq[np.arange(nV), Wq.argmax(1)] += 255 - Wq.sum(1)
JO = top.astype(np.uint8); Wq = Wq.clip(0, 255).astype(np.uint8)
# dedos: grupo e eixo de dobrar (gira a direção do dedo em direção à palma; na pose T a palma está para baixo)
FG = {'Thumb': 1, 'Index': 2, 'Middle': 3, 'Ring': 4, 'Pinky': 4}
grp = np.zeros(len(bones), np.uint8); axis = np.zeros((len(bones), 3), np.float32)
for k, n in enumerate(names):
    for f, gi in FG.items():
        if 'Hand' + f in n:
            grp[k] = gi + (16 if n.startswith('Right') else 0)
            kids = [c for c in range(len(bones)) if par[c] == k]
            ref = bp[kids[0]] if kids else bp[k] + (bp[k] - bp[par[k]])
            d = ref - bp[k]; d /= np.linalg.norm(d); axis[k] = d   # o eixo de verdade é calculado no fim (dedos_3d.palma), com a palma achada pelos ossos
from dedos_3d import palma
def _mao(S):   # vértices presos principalmente à mão ou aos dedos desse lado
    ks = [k for k, n_ in enumerate(names) if n_.startswith(S + 'Hand')]; return P[np.isin(JO[:, 0], ks) & (Wq[:, 0] > 128)]
PALM = {S: palma(bp, list(names), S, _mao(S)) for S in ('Left', 'Right')}
_nL, _nR = len(_mao('Left')), len(_mao('Right'))
if not any(n_.startswith('LeftHandThumb') for n_ in names) and max(_nL, _nR) > 2 * min(_nL, _nR):   # uma mão segura algo (livro...): usa a outra, espelhada
    a_, b_ = ('Left', 'Right') if _nL > _nR else ('Right', 'Left'); PALM[a_] = PALM[b_] * [-1, 1, 1]
    print('mão', a_, 'segura um objeto: palma espelhada da', b_)
for k in range(len(bones)):
    if grp[k]: ax = np.cross(axis[k], PALM['Right' if names[k].startswith('Right') else 'Left']); axis[k] = ax / np.linalg.norm(ax)
nT = len(IX); out = bytearray(b'L3D2') + struct.pack('<III', nV, nT, len(bones))
out += P.tobytes() + JO.tobytes() + Wq.tobytes() + IX.astype(np.uint16).tobytes() + col.tobytes()
for k in range(len(bones)): out += struct.pack('<b', par[k]) + bp[k].tobytes() + axis[k].tobytes() + struct.pack('<B', grp[k])
out += json.dumps(names).encode()
open(dst, 'wb').write(out)
print(nV, 'vértices', nT, 'triângulos', len(bones), 'ossos', len(out) // 1024, 'KB'); print(names)
