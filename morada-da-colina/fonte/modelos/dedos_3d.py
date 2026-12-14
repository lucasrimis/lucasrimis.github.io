# Recalcula o eixo de dobrar dos dedos num personagens/<nome>3d.bin (L3D2 ou L3D3), no próprio arquivo.
# A palma é achada pelos ossos: normal do plano mão-indicador-mindinho, para o lado em que fica o polegar. Antes o eixo
# supunha a palma para baixo (pose T do Lucas); nos modelos do Mixamo com a mão "em pé" (palma para a frente) os dedos
# dobravam de lado e ficavam tortos.
# uso: python3 dedos_3d.py ../../personagens/kiko3d.bin [...]
import sys, struct, json, numpy as np
def palma(bp, names, S, pts=None):
    # pts (opcional): vértices da mão, usados quando o esqueleto só tem polegar e indicador (o plano da mão sai da forma dela)
    g = lambda x: bp[names.index(x)]; h = g(S + 'Hand'); outro = [S + 'Hand' + f + '1' for f in ('Pinky', 'Ring', 'Middle') if S + 'Hand' + f + '1' in names]
    if outro: n = np.cross(g(S + 'HandIndex1') - h, g(outro[0]) - h)
    elif pts is not None and len(pts) > 10: q = pts - pts.mean(0); n = np.linalg.svd(q, full_matrices=False)[2][2]
    else: n = np.array([0, 1.0, 0])   # sem como saber: pose T do Mixamo, palma para baixo
    n = n / np.linalg.norm(n); th = [b for b in (S + 'HandThumb2', S + 'HandThumb1') if b in names]
    if not th:   # sem polegar no esqueleto: palma para baixo se a mão está deitada, para a frente se está em pé (como o Mixamo costuma deixar)
        return n * (-1 if n[1] > 0 else 1) if abs(n[1]) >= abs(n[2]) else n * (1 if n[2] > 0 else -1)
    t = g(th[0]) - h
    return n if t @ n > 0 else -n
def corrige(path):
    d = bytearray(open(path, 'rb').read()); nV, nT, nJ = struct.unpack('<III', d[4:16])
    o = 16 + nV * 20 + nT * 6 + nT * 3 + (nT * 12 if d[:4] in (b'L3D3', b'L3D4') else 0); o0 = o
    par, bp, grp = [], [], []
    for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(bytes(d[o + 1:o + 13]), np.float32).astype(float)); grp.append(d[o + 25]); o += 26
    names = json.loads(bytes(d[o:]).decode()); bp = np.array(bp); PALM = {S: palma(bp, names, S) for S in ('Left', 'Right')}
    for k in range(nJ):
        if not grp[k]: continue
        kids = [c for c in range(nJ) if par[c] == k]; ref = bp[kids[0]] if kids else bp[k] + (bp[k] - bp[par[k]])
        dv = ref - bp[k]; dv /= np.linalg.norm(dv); ax = np.cross(dv, PALM['Right' if names[k].startswith('Right') else 'Left']); ax /= np.linalg.norm(ax)
        d[o0 + k * 26 + 13:o0 + k * 26 + 25] = ax.astype(np.float32).tobytes()
    open(path, 'wb').write(d); print(path, 'palmas', {S: v.round(2).tolist() for S, v in PALM.items()})
if __name__ == '__main__':
    for p in sys.argv[1:]: corrige(p)
