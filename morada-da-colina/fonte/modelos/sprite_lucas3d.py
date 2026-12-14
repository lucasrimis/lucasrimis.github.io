# Gera personagens/lucas3d.png (8 quadros de 108x144 girando, fundo transparente) para o botão de escolha de personagem.
import struct, json, sys, numpy as np
from PIL import Image, ImageDraw
d = open(sys.argv[1], 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4); o += nV * 4
JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4) / 255.0; o += nV * 4
IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6
C = np.frombuffer(d, np.uint8, nT * 3, o).reshape(-1, 3); o += nT * 3
if d[:4] in (b'L3D3', b'L3D4'): o += nT * 12   # coordenadas de textura (a figurinha usa a cor lisa de cada triângulo)
par, bp = [], []
for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(d, np.float32, 3, o + 1).astype(float)); o += 26   # formato L3D2
names = json.loads(d[o:].decode()); idx = names.index
def rot(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); a = np.cross(u, v); s = np.linalg.norm(a); c = u @ v
    if s < 1e-6: return np.eye(3)
    a /= s; K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
D = [np.eye(3) for _ in names]
for S, sg in [('Left', 1), ('Right', -1)]:
    down = np.array([sg * 0.12, -1, 0.05])   # braços pendurados, um pouco abertos
    D[idx(S + 'Arm')] = rot(bp[idx(S + 'ForeArm')] - bp[idx(S + 'Arm')], down)
    D[idx(S + 'ForeArm')] = D[idx(S + 'Hand')] = rot(bp[idx(S + 'Hand')] - bp[idx(S + 'ForeArm')], down + [0, 0, 0.15])
J = [None] * nJ
order = sorted(range(nJ), key=lambda j: (lambda f: f(f, j))(lambda f, k: 0 if par[k] < 0 else 1 + f(f, par[k])))
for j in order: J[j] = bp[j] if par[j] < 0 else J[par[j]] + D[par[j]] @ (bp[j] - bp[par[j]])
S_ = np.zeros_like(P)
for i in range(4):
    j = JI[:, i]; w = JW[:, i][:, None]; Dm = np.stack([D[k] for k in range(nJ)])[j]; b = np.stack(bp)[j]; Jj = np.stack(J)[j]
    S_ += w * (Jj + np.einsum('nij,nj->ni', Dm, P - b))
W, H, F = 108, 144, 8; SS = 4
sheet = Image.new('RGBA', (W * F, H), (0, 0, 0, 0))
for f in range(F):
    a = -f * 2 * np.pi / F; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    V = S_ @ R.T; im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0)); dr = ImageDraw.Draw(im)
    T = V[IX]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    L = np.array([0.45, 0.65, 0.6]); L /= np.linalg.norm(L); sc = H * SS * 0.5   # 1,75 m ocupa ~88% da altura
    for t in np.argsort(T[:, :, 2].mean(1)):
        if n[t, 2] <= 0: continue
        k = 0.58 + 0.5 * max(0, n[t] @ L); c = tuple(int(min(255, v * k)) for v in C[t]) + (255,)
        dr.polygon([(W * SS / 2 + T[t, q, 0] * sc, H * SS * 0.94 - T[t, q, 1] * sc) for q in range(3)], fill=c)
    sheet.paste(im.resize((W, H), Image.LANCZOS), (f * W, 0))
sheet.save(sys.argv[2], optimize=True); print('ok')
