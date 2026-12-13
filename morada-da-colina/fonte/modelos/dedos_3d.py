# Recalcula o eixo de dobrar dos dedos num personagens/<nome>3d.bin (L3D2 ou L3D3), no próprio arquivo.
# A palma é achada pelos ossos: normal do plano mão-indicador-mindinho, para o lado em que fica o polegar. Antes o eixo
# supunha a palma para baixo (pose T do Lucas); nos modelos do Mixamo com a mão "em pé" (palma para a frente) os dedos
# dobravam de lado e ficavam tortos.
# uso: python3 dedos_3d.py ../../personagens/kiko3d.bin [...]
import sys, struct, json, numpy as np
def palma(bp, names, S):
    g = lambda x: bp[names.index(x)]; h = g(S + 'Hand')
    i = g(S + 'HandIndex1') - h; p = g(next(S + 'Hand' + f + '1' for f in ('Pinky', 'Ring', 'Middle') if S + 'Hand' + f + '1' in names)) - h
    n = np.cross(i, p); n /= np.linalg.norm(n); t = g(S + 'HandThumb2') - h
    return n if t @ n > 0 else -n
def corrige(path):
    d = bytearray(open(path, 'rb').read()); nV, nT, nJ = struct.unpack('<III', d[4:16])
    o = 16 + nV * 20 + nT * 6 + nT * 3 + (nT * 12 if d[:4] == b'L3D3' else 0); o0 = o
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
