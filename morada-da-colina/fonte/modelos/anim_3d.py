# Animações do Mixamo (.fbx, "Without Skin") para o Lucas 3D: grava personagens/lucas3d_anim.bin com todas juntas.
# uso: python3 anim_3d.py ../../personagens/lucas3d.bin ../../personagens/lucas3d_anim.bin andar=caminhando.fbx correr=correndo.fbx rir=Laughing.fbx@50:185 ...
# (@a:b = usa só os quadros de a até b, para cortar o parado do começo e do fim; +abre=15 = abre 15 graus o braço que sobe acima do ombro)
#
# Cada animação vira, a 30 quadros por segundo, a rotação de cada osso do Lucas (fora os dedos, que o jogo dobra sozinho)
# no espaço do modelo, já como "quanto o osso girou desde a pose de repouso do Lucas" (o mesmo D que a pele usa no jogo),
# mais o deslocamento do quadril. O esqueleto das animações pode ser de outro personagem (outro tamanho, pose T em vez
# da pose A do Lucas): cada osso do Lucas primeiro é virado para a direção que o osso tinha no repouso da animação e
# depois gira o que a animação manda.
# Formato: 'L3DA', JSON (tamanho u32 + texto: ossos, clipes com nome, quadros, fps, laço), depois por clipe e por quadro:
# quadril (3 x int16, mm no tamanho do Lucas) e por osso o quaternion (4 x int16 / 32767).
import sys, struct, json, numpy as np, fbx

src, dst = sys.argv[1:3]; CLIPS = [a.split('=', 1) for a in sys.argv[3:]]
LOOP = {'andar', 'trotar', 'correr', 'dancar'}
FPS = 30; KT = 46186158000

# ---- esqueleto do Lucas (repouso) ----
d = open(src, 'rb').read(); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16 + nV * 20 + nT * 6 + nT * 3 + (nT * 12 if d[:4] in (b'L3D3', b'L3D4') else 0)
par, bp, grp = [], [], []
for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(d, np.float32, 3, o + 1).astype(float)); grp.append(d[o + 25]); o += 26
names = json.loads(d[o:].decode()); bp = np.array(bp)
BONES = [n for j, n in enumerate(names) if not grp[j]]   # os dedos ficam com o jogo
kids = {n: [names[c] for c in range(nJ) if par[c] == names.index(n)] for n in names}

def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(v): v = np.radians(v); return rz(v[2]) @ ry(v[1]) @ rx(v[0])   # ordem XYZ do FBX (gira em x, depois y, depois z)
def rot(u, v):   # menor rotação que leva a direção u para a direção v
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); a = np.cross(u, v); s = np.linalg.norm(a); c = u @ v
    if s < 1e-8: return np.eye(3)
    a /= s; K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [0.25 * s, (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s]
    else:
        i = int(np.argmax(np.diag(R)))
        if i == 0: s = np.sqrt(1 + R[0, 0] - R[1, 1] - R[2, 2]) * 2; q = [(R[2, 1] - R[1, 2]) / s, 0.25 * s, (R[0, 1] + R[1, 0]) / s, (R[0, 2] + R[2, 0]) / s]
        elif i == 1: s = np.sqrt(1 + R[1, 1] - R[0, 0] - R[2, 2]) * 2; q = [(R[0, 2] - R[2, 0]) / s, (R[0, 1] + R[1, 0]) / s, 0.25 * s, (R[1, 2] + R[2, 1]) / s]
        else: s = np.sqrt(1 + R[2, 2] - R[0, 0] - R[1, 1]) * 2; q = [(R[1, 0] - R[0, 1]) / s, (R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s, 0.25 * s]
    q = np.array(q); return q / np.linalg.norm(q)

def clip(path):
    R = fbx.parse(path); O = R.one('Objects')
    M = {}; parent = {}
    for m in O.find('Model'):
        nm = m.props[1].split('\x00')[0].replace('mixamorig:', ''); pr = {p.props[0]: np.array(p.props[4:], float) for p in m.one('Properties70').kids if len(p.props) > 4}
        M[m.props[0]] = dict(n=nm, pre=pr.get('PreRotation', np.zeros(3)), post=pr.get('PostRotation', np.zeros(3)), T=pr.get('Lcl Translation', np.zeros(3)), R=pr.get('Lcl Rotation', np.zeros(3)), cT=None, cR=None)
    CN = {c.props[0]: {} for c in O.find('AnimationCurveNode')}; CU = {c.props[0]: c for c in O.find('AnimationCurve')}; node_of = {}
    for c in R.one('Connections').kids:
        p = c.props
        if p[0] == 'OO' and p[1] in M and p[2] in M: parent[p[1]] = p[2]
        if p[0] == 'OP' and p[1] in CN and p[2] in M: M[p[2]]['cT' if p[3] == 'Lcl Translation' else 'cR' if p[3] == 'Lcl Rotation' else 'x'] = p[1]
        if p[0] == 'OP' and p[1] in CU and p[2] in CN: CN[p[2]][p[3]] = CU[p[1]]
    stop = max(c.one('KeyTime').props[0][-1] for c in CU.values()); nF = int(round(stop / KT * FPS)) + 1; tt = np.arange(nF) / FPS * KT
    def samp(cid, dflt):
        out = np.tile(dflt, (nF, 1))
        if cid is None: return out
        for i, ax in enumerate('XYZ'):
            c = CN[cid].get('d|' + ax)
            if c is not None: out[:, i] = np.interp(tt, c.one('KeyTime').props[0].astype(float), c.one('KeyValueFloat').props[0])
        return out
    by = {v['n']: k for k, v in M.items()}
    def globals_(f):   # f = None: repouso (só a pré-rotação)
        G, P = {}, {}
        def go(k):
            if k in G: return
            m = M[k]; pk = parent.get(k); lr = eul(m['pre']) @ (np.eye(3) if f is None else eul(m['rR'][f])) @ eul(m['post']).T
            lt = m['T'] if f is None else m['rT'][f]
            if pk in M: go(pk); G[k] = G[pk] @ lr; P[k] = P[pk] + G[pk] @ lt
            else: G[k] = lr; P[k] = lt.copy()
        for k in M: go(k)
        return {M[k]['n']: G[k] for k in G}, {M[k]['n']: P[k] for k in P}
    for m in M.values(): m['rT'] = samp(m['cT'], m['T']); m['rR'] = samp(m['cR'], m['R'])
    G0, P0 = globals_(None)
    return nF, G0, P0, [globals_(f) for f in range(nF)]

BVH_NOME = {'LowerBack': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2'}   # coluna do CMU (LowerBack, Spine, Spine1) -> do Mixamo (Spine, Spine1, Spine2)
def clip_bvh(path):   # .bvh (ex.: banco de captura do CMU, conversão "Motionbuilder-friendly"): o 1º quadro é a pose T, que vira o repouso
    tx = open(path).read().split('MOTION'); toks = tx[0].split(); J = []; st = []; i = 0
    while i < len(toks):
        t = toks[i]
        if t in ('ROOT', 'JOINT'): J.append(dict(n=toks[i + 1], p=st[-1] if st else -1)); i += 2
        elif t == 'End': J.append(dict(n=None, p=st[-1])); i += 2
        elif t == '{': st.append(len(J) - 1); i += 1
        elif t == '}': st.pop(); i += 1
        elif t == 'OFFSET': J[-1]['o'] = np.array(toks[i + 1:i + 4], float); i += 4
        elif t == 'CHANNELS': k = int(toks[i + 1]); J[-1]['c'] = toks[i + 2:i + 2 + k]; i += 2 + k
        else: i += 1
    ln = tx[1].strip().split('\n'); dt = float(ln[1].split(':')[1]); V = np.array([l.split() for l in ln[2:] if l.strip()], float)
    col = 0
    for j in J:
        j['k'] = col; col += len(j.get('c', []))
    R1 = {'X': rx, 'Y': ry, 'Z': rz}
    def glob(v):
        G, P = {}, {}
        for q, j in enumerate(J):
            if j['n'] is None: continue
            R = np.eye(3); T = j['o'].copy(); c = j.get('c', [])
            for m, ch in enumerate(c):
                x = v[j['k'] + m]
                if ch.endswith('rotation'): R = R @ R1[ch[0]](np.radians(x))
                else: T['XYZ'.index(ch[0])] = x
            if j['p'] < 0: G[q] = R; P[q] = T
            else: G[q] = G[j['p']] @ R; P[q] = P[j['p']] + G[j['p']] @ T
        nm = lambda q: BVH_NOME.get(J[q]['n'], J[q]['n'])
        return {nm(q): G[q] for q in G}, {nm(q): P[q] for q in P}
    G0, P0 = glob(V[0]); step = max(1, int(round(1 / FPS / dt))); FR = [glob(v) for v in V[1::step]]
    return len(FR), G0, P0, FR

def child_for(n, have):   # osso que dá a direção do osso n (no Lucas e na animação)
    for c in {'Hand': ['HandMiddle1', 'HandIndex1'], 'Foot': ['ToeBase']}.get(n.replace('Left', '').replace('Right', ''), []):
        side = 'Left' if n.startswith('Left') else 'Right'
        if side + c in have: return side + c
    k = [c for c in kids[n] if c in have and names[names.index(c)] in BONES]
    return k[0] if len(k) == 1 else None

hdr = {'bones': BONES, 'fps': FPS, 'clips': []}; data = bytearray()
for nm, path in CLIPS:
    cut = None; abre = 0
    if '+abre=' in path: path, abre = path.split('+abre='); abre = np.radians(float(abre))
    if '@' in path: path, cut = path.rsplit('@', 1); cut = [int(x) for x in cut.split(':')]
    nF, G0, P0, FR = (clip_bvh if path.lower().endswith('.bvh') else clip)(path)
    if cut: FR = FR[cut[0]:cut[1] + 1]; nF = len(FR)
    if path.lower().endswith('.bvh'):   # captura de verdade: a pessoa vira para qualquer lado (e gira durante o movimento); quem vira é o jogo,
        # então cada quadro é girado para o quadril ficar de frente (giro do quadril suavizado; o tronco continua torcendo em relação a ele)
        yw = lambda P: np.arctan2(-(P['LeftUpLeg'] - P['RightUpLeg'])[2], (P['LeftUpLeg'] - P['RightUpLeg'])[0])
        a = np.unwrap([yw(P) for _, P in FR]); k = np.exp(-0.5 * (np.arange(-6, 7) / 3) ** 2); a = np.convolve(np.pad(a, 6, mode='edge'), k / k.sum(), 'valid')
        FR = [(lambda Ry: ({k_: Ry @ g for k_, g in G.items()}, {k_: Ry @ (q - P['Hips']) + P['Hips'] for k_, q in P.items()}))(ry(yw(P0) - a[f])) for f, (G, P) in enumerate(FR)]
    have = set(G0) & set(names)
    hy = P0['Hips'][1] - min(p[1] for p in P0.values()); sc = bp[names.index('Hips'), 1] / hy   # tamanho da animação -> tamanho do Lucas (pela altura do quadril)
    C = {}
    for n in BONES:   # alinhamento de repouso: osso do Lucas -> direção do mesmo osso no repouso da animação
        ch = child_for(n, have) if n in have else None
        C[n] = rot(bp[names.index(ch)] - bp[names.index(n)], P0[ch] - P0[n]) if ch and not n.startswith(('Hips', 'Spine', 'Neck', 'Head')) else np.eye(3)
    # braço, antebraço e mão: além da direção, gira em volta do osso para a palma do Lucas ficar como a do repouso da animação
    # (pose T do Mixamo: palma para baixo). Sem isso, modelos com a mão "em pé" ficam com a mão virada em todas as animações.
    from dedos_3d import palma
    for S in ('Left', 'Right'):
        pm = palma(bp, names, S)
        for b in ('Arm', 'ForeArm', 'Hand'):
            n = S + b
            if n not in C or n not in have: continue
            ch = child_for(n, have); ad = P0[ch] - P0[n]; ad /= np.linalg.norm(ad)
            pc = C[n] @ pm; pc -= ad * (pc @ ad); tg = np.array([0, -1.0, 0]); tg -= ad * (tg @ ad)
            if np.linalg.norm(pc) < 1e-6 or np.linalg.norm(tg) < 1e-6: continue
            C[n] = rot(pc, tg) @ C[n]
    for n in BONES:   # dedo do pé: acompanha o pé
        if n.endswith('ToeBase'): C[n] = C[n.replace('ToeBase', 'Foot')]
    # chão da animação: o pé mais baixo do clipe menos a altura do tornozelo no repouso; quadril de pé = altura do repouso
    ank = min(P0[n][1] for n in ('LeftFoot', 'RightFoot')) - min(p[1] for p in P0.values())
    gnd = min(min(P[n][1] for n in ('LeftFoot', 'RightFoot')) for _, P in FR) - ank
    hips0 = np.array([FR[0][1]['Hips'][0], gnd + hy, FR[0][1]['Hips'][2]])
    OFF, DS = [], []
    for f, (G, P) in enumerate(FR):
        off = (P['Hips'] - hips0) * sc
        if nm != 'dancar': off[0] = off[2] = 0   # quem anda (e pula para a frente) é o jogo
        OFF.append(off); DS.append({n: (G[n] @ G0[n].T @ C[n]) if n in G else np.eye(3) for n in BONES})
    # pés do Lucas em cada quadro (para achar o passo e o pulo)
    def feet(f):
        J, D = {}, DS[f]
        for j in sorted(range(nJ), key=lambda j: (lambda g: g(g, j))(lambda g, j: 0 if par[j] < 0 else 1 + g(g, par[j]))):
            n = names[j]; pj = par[j]
            J[n] = bp[j] + OFF[f] if pj < 0 else J[names[pj]] + D.get(names[pj], np.eye(3)) @ (bp[j] - bp[pj])
        return J
    if abre:   # braço levantado perto da cabeça (o Lucas tem a cabeça e os ombros de outro tamanho): abre o braço para o lado
        for f in range(nF):
            J = feet(f)
            for S, sg in (('Left', 1), ('Right', -1)):
                k = min(1, max(0, (J[S + 'Hand'][1] - J[S + 'Arm'][1]) / 0.25))
                if k <= 0: continue
                Ro = rz(-sg * abre * k); sub = [n for n in BONES if n.startswith(S) and n.replace(S, '') in ('Arm', 'ForeArm', 'Hand')]
                for n in sub: DS[f][n] = Ro @ DS[f][n]
    FT = [feet(f) for f in range(nF)]; info = {'n': nm, 'f': nF, 'loop': nm in LOOP or nm.startswith('quicar')}
    if nm.startswith('quicar'):   # quicar a bola: a mão que quica (a que mais sobe e desce), quadros em que ela solta (mais baixa) e pega (mais alta) a bola
        hs = {S: np.array([J[S + 'Hand'][1] for J in FT]) for S in ('Left', 'Right')}; S = max(hs, key=lambda k: np.ptp(hs[k])); h = hs[S]
        ext = lambda sg: [f for f in range(nF) if sg * h[f] >= sg * h[(f - 1) % nF] and sg * h[f] > sg * h[(f + 1) % nF] and sg * (h[f] - h.mean()) > 0]
        info.update(mao=S, solta=ext(-1), pega=ext(1))
    if nm.startswith('arremesso'):   # arremesso: a mão que arremessa (a que mais sobe) e o quadro em que a bola sai (2 quadros antes de a mão chegar no alto)
        hs = {S: np.array([J[S + 'Hand'][1] for J in FT]) for S in ('Left', 'Right')}; S = max(hs, key=lambda k: hs[k].max()); h = hs[S]
        top = int(np.argmax(h)); info.update(mao=S, solta=max(0, top - 2))
    if nm.startswith('chute'):   # chute: o pé que chuta (o que mais vai para a frente) e o quadro em que ele bate na bola (mais à frente)
        fw = {S: np.array([J[S + 'Foot'][2] - J['Hips'][2] for J in FT]) for S in ('Left', 'Right')}; S = max(fw, key=lambda k: fw[k].max())
        info.update(pe=S, toque=int(np.argmax(fw[S])))
    if nm in ('andar', 'trotar', 'correr', 'comecar'):   # quadro em que o pé direito está mais à frente (= fase 1/4 do passo no jogo)
        info['ph0'] = int(np.argmax([J['RightFoot'][2] - J['Hips'][2] for J in FT])) / nF
    fl = np.array([J['LeftFoot'][1] for J in FT]); fr = np.array([J['RightFoot'][1] for J in FT]); g0 = min(fl.min(), fr.min())
    air = np.where((fl > g0 + 0.06) & (fr > g0 + 0.06))[0]
    if nm.startswith('pular') and len(air):
        a0, a1 = int(air[0]), int(air[-1]); info['air'] = [a0, a1]
        for f in range(a0, a1 + 1): OFF[f][1] = OFF[a0][1] + (OFF[a1][1] - OFF[a0][1]) * (f - a0) / max(1, a1 - a0)   # a altura do pulo vem do jogo
    for f in range(nF):
        data += struct.pack('<3h', *np.clip(np.round(OFF[f] * 1000), -32767, 32767).astype(int))
        for n in BONES: data += struct.pack('<4h', *np.round(quat(DS[f][n]) * 32767).astype(int))
    hdr['clips'].append(info)
    print(nm, nF, 'quadros', round(nF / FPS, 2), 's', {k: v for k, v in info.items() if k in ('ph0', 'air', 'mao', 'solta', 'pega', 'pe', 'toque')})
h = json.dumps(hdr).encode(); out = b'L3DA' + struct.pack('<I', len(h)) + h + bytes((-len(h)) % 2) + data
open(dst, 'wb').write(out); print(len(out) // 1024, 'KB')
