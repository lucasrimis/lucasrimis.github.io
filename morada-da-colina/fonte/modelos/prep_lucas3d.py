# Converte o personagem (modelo do Meshy com esqueleto do Mixamo, .fbx) no arquivo compacto que o jogo lê: personagens/lucas3d.bin
#   python3 prep_lucas3d.py personagem_mixamo.fbx textura.png|.jpg|meshy.glb ../../personagens/lucas3d.bin
# A textura pode vir de uma imagem ou do .glb original do Meshy (a do Mixamo é a mesma).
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
R = fbx.parse(src); O = R.one('Objects')
g = O.one('Geometry'); P = g.one('Vertices').props[0].reshape(-1, 3).astype(np.float32)
PI = g.one('PolygonVertexIndex').props[0].astype(np.int64)
assert (PI < 0).sum() * 3 == len(PI), 'o modelo precisa ser só de triângulos'
IX = np.where(PI < 0, -PI - 1, PI).reshape(-1, 3)
uvl = g.one('LayerElementUV'); UV = uvl.one('UV').props[0].reshape(-1, 2); UVI = uvl.one('UVIndex').props[0].reshape(-1, 3)
assert uvl.one('MappingInformationType').props[0] == 'ByPolygonVertex'
# textura
if texsrc.endswith('.glb'):
    b = open(texsrc, 'rb').read(); cl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + cl]); BIN = 20 + cl + 8
    ti = J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; bv = J['bufferViews'][J['images'][J['textures'][ti]['source']]['bufferView']]
    tex = Image.open(io.BytesIO(b[BIN + bv.get('byteOffset', 0): BIN + bv.get('byteOffset', 0) + bv['byteLength']]))
else:
    tex = Image.open(texsrc)
tex = np.asarray(tex.convert('RGB').resize((2048, 2048), Image.LANCZOS)).astype(np.float64); TS = 2048
bary = np.array([[1/3, 1/3, 1/3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6], [0.45, 0.45, 0.1], [0.45, 0.1, 0.45], [0.1, 0.45, 0.45], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7], [0.33, 0.55, 0.12], [0.55, 0.33, 0.12]])
uvt = UV[UVI]; pts = np.einsum('kj,tjc->tkc', bary, uvt)
u = pts[..., 0] % 1.0; v = pts[..., 1] % 1.0
v = 1.0 - v   # FBX conta o v de baixo para cima; a imagem (do glb ou solta), de cima para baixo
px = np.clip(u * TS, 0, TS - 1).astype(int); py = np.clip(v * TS, 0, TS - 1).astype(int)
col = np.median(tex[py, px], axis=1).clip(0, 255).astype(np.uint8)
# esqueleto: ossos (Model LimbNode), clusters de pele e ligações
ids = {}
for m in O.find('Model'): ids[m.props[0]] = (m.props[1].split('\x00')[0].replace('mixamorig:', ''), m.props[2])
par_of = {}; cl_bone = {}
CL = {d.props[0]: d for d in O.find('Deformer') if d.props[2] == 'Cluster'}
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
for c_id, bid in cl_bone.items(): bind[bid] = CL[c_id].one('TransformLink').props[0].reshape(4, 4).T[:3, 3]
names = [ids[i][0] for i in bones]; par = [bones.index(anc(i)) if anc(i) is not None else -1 for i in bones]
bp = np.array([bind[i] for i in bones], np.float32)
# pele: até 4 ossos por vértice
nV = len(P); W = np.zeros((nV, len(bones)), np.float64)
for c_id, bid in cl_bone.items():
    cl = CL[c_id]; ix = cl.one('Indexes'); w = cl.one('Weights')
    if ix is None: continue
    W[ix.props[0], bones.index(bid)] += w.props[0]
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
            d = ref - bp[k]; d /= np.linalg.norm(d); palm = np.array([0, -1, 0.0]); ax = np.cross(d, palm); axis[k] = ax / np.linalg.norm(ax)
nT = len(IX); out = bytearray(b'L3D2') + struct.pack('<III', nV, nT, len(bones))
out += P.tobytes() + JO.tobytes() + Wq.tobytes() + IX.astype(np.uint16).tobytes() + col.tobytes()
for k in range(len(bones)): out += struct.pack('<b', par[k]) + bp[k].tobytes() + axis[k].tobytes() + struct.pack('<B', grp[k])
out += json.dumps(names).encode()
open(dst, 'wb').write(out)
print(nV, 'vértices', nT, 'triângulos', len(bones), 'ossos', len(out) // 1024, 'KB'); print(names)
