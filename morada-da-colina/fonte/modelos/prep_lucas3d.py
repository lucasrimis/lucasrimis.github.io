# Converte o personagem gerado no Meshy (.glb com esqueleto) no arquivo compacto que o jogo lê: personagens/lucas3d.bin
#   python3 prep_lucas3d.py Meshy_AI_....glb ../../personagens/lucas3d.bin
# O jogo desenha o modelo com faces lisas de uma cor só (estilo low poly): a cor de cada triângulo é a média da textura dentro dele.
# Formato (little-endian): 'L3D1', nV u32, nT u32, nJ u32
#   posições nV*3 f32 (metros, x = esquerda do personagem, y = cima, z = frente) | ossos nV*4 u8 | pesos nV*4 u8 (somam 255)
#   índices nT*3 u16 | cor nT*3 u8 | por osso: pai i8 (-1 = raiz), posição de repouso 3 f32
import sys, struct, json, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read(); cl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + cl]); BIN = 20 + cl + 8
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; off = BIN + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
    assert not bv.get('byteStride') or bv['byteStride'] == n * np.dtype(dt).itemsize
    return np.frombuffer(b, dtype=dt, count=a['count'] * n, offset=off).reshape(a['count'], n)
pr = J['meshes'][0]['primitives'][0]; A = pr['attributes']
P = acc(A['POSITION']).astype(np.float32); UV = acc(A['TEXCOORD_0']); JO = acc(A['JOINTS_0']).astype(np.uint8); W = acc(A['WEIGHTS_0']).astype(np.float64)
IX = acc(pr['indices']).reshape(-1, 3).astype(np.int64)
# pesos em 0..255 somando 255
W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); Wq = np.floor(W * 255 + 0.5).astype(np.int64)
Wq[np.arange(len(Wq)), Wq.argmax(1)] += 255 - Wq.sum(1); Wq = Wq.clip(0, 255).astype(np.uint8)
# cor de cada triângulo: média da textura em 12 pontos dentro dele
mat = J['materials'][pr['material']]; ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']; img = J['images'][J['textures'][ti]['source']]
bv = J['bufferViews'][img['bufferView']]; import io
tex = Image.open(io.BytesIO(b[BIN + bv.get('byteOffset', 0): BIN + bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
tex = np.asarray(tex.resize((2048, 2048), Image.LANCZOS)).astype(np.float64); TS = tex.shape[0]
bary = np.array([[1/3, 1/3, 1/3]] + [[a, b_, 1 - a - b_] for a, b_ in [(0.6, 0.2), (0.2, 0.6), (0.2, 0.2), (0.45, 0.45), (0.45, 0.1), (0.1, 0.45), (0.7, 0.15), (0.15, 0.7), (0.15, 0.15), (0.33, 0.55), (0.55, 0.33)]])
uvt = UV[IX]   # nT,3,2
pts = np.einsum('kj,tjc->tkc', bary, uvt)   # nT,k,2
px = np.clip((pts[..., 0] % 1.0) * TS, 0, TS - 1).astype(int); py = np.clip((pts[..., 1] % 1.0) * TS, 0, TS - 1).astype(int)
samp = tex[py, px]   # nT,k,3
# mediana resiste melhor a um pixel de borda/linha que cai por acaso dentro do triângulo
col = np.median(samp, axis=1).clip(0, 255).astype(np.uint8)
# esqueleto: pai e posição de repouso (no espaço da malha) de cada osso
sk = J['skins'][0]; joints = sk['joints']; ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
parent = {}
for ni, n in enumerate(J['nodes']):
    for c in n.get('children', []): parent[c] = ni
par = [joints.index(parent[j]) if parent.get(j) in joints else -1 for j in joints]
bpos = np.array([np.linalg.inv(m)[:3, 3] for m in ibm], np.float32)
names = [J['nodes'][j]['name'] for j in joints]
nV, nT, nJ = len(P), len(IX), len(joints)
out = bytearray(b'L3D1') + struct.pack('<III', nV, nT, nJ)
out += P.tobytes() + JO.tobytes() + Wq.tobytes() + IX.astype(np.uint16).tobytes() + col.tobytes()
for k in range(nJ): out += struct.pack('<b', par[k]) + bpos[k].tobytes()
out += json.dumps(names).encode()
open(dst, 'wb').write(out)
print(nV, 'vértices', nT, 'triângulos', nJ, 'ossos', len(out) // 1024, 'KB'); print(names)
