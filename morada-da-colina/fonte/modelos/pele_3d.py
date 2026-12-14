# Pele com textura para um personagem 3D (feito para o Lucas 3D, serve para qualquer um): projeta uma imagem de frente e uma de costas (pose T, fundo branco, feitas a partir do
# próprio modelo) sobre a malha e grava:
#   - personagens/lucas3d.bin no formato L3D3 (o L3D2 + coordenada de textura de cada canto de cada triângulo)
#   - personagens/lucas3d.jpg (textura 2048x1024: frente na metade da esquerda, costas na da direita)
# uso: python3 pele_3d.py ../../personagens/lucas3d.bin frente.jpg costas.jpg ../../personagens/lucas3d.bin ../../personagens/lucas3d.jpg [--ajuste] [--vistas vistas.jpg vistas_lucas3d.json]
# --ajuste: acha sozinho, para cada foto, o ângulo e o comprimento dos braços, a escala e a posição que melhor encaixam o
# contorno do modelo no da foto (use para personagens novos; o Lucas foi feito com os números fixos abaixo).
# --vistas: imagem com 3 vistas em perspectiva (lado, de baixo, de cima; da esquerda para a direita) e as câmeras de cada uma,
# achadas encaixando o contorno do modelo no da imagem (vistas_lucas3d.json: giro, inclinação, rolagem, escala, 1/distância,
# centro x, centro y, ângulo dos braços). Elas cobrem o que frente e costas não mostram (lados, debaixo do queixo e dos braços,
# alto da cabeça); a textura passa a 2048x2048 (frente | costas em cima, as 3 vistas embaixo).
# Cada triângulo usa a foto em que ele aparece de frente (sem nada na frente); os que não aparecem em nenhuma das duas
# (debaixo do braço, entre as pernas...) pegam a cor do vizinho visível mais perto.
import sys, struct, json, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
args = sys.argv[1:]; VIS = None; AJ = '--ajuste' in args
if AJ: args.remove('--ajuste')
if '--vistas' in args: i = args.index('--vistas'); VIS = args[i + 1:i + 3]; del args[i:i + 3]
src, ffr, fbk, dst, dtex = args[:5]
ANG = 0.04          # nas fotos os braços estão quase na horizontal (0,04 rad abaixo); o modelo está em pose A: gira os braços para encaixar
DY = {0: -8, 1: 0}  # ajuste fino vertical (pixels) achado comparando o contorno do modelo com o das fotos
TW, TH = 2048, 1024
OKMIN = float(args[5]) if len(args) > 5 else 0.45   # abaixo disso o triângulo está de lado demais nas duas fotos (a imagem esticaria em listras)

d = open(src, 'rb').read(); assert d[:4] in (b'L3D2', b'L3D3', b'L3D4'); nV, nT, nJ = struct.unpack('<III', d[4:16]); o = 16
head = d[16:16 + nV * 20 + nT * 6]; P = np.frombuffer(d, np.float32, nV * 3, o).reshape(-1, 3).astype(float); o += nV * 12
JI = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4).astype(int); o += nV * 4
JW = np.frombuffer(d, np.uint8, nV * 4, o).reshape(-1, 4) / 255.0; o += nV * 4
IX = np.frombuffer(d, np.uint16, nT * 3, o).reshape(-1, 3).astype(int); o += nT * 6
o += nT * 3 + (nT * 12 if d[:4] in (b'L3D3', b'L3D4') else 0)
tail = d[o:]; par, bp = [], []
for j in range(nJ): par.append(struct.unpack('<b', d[o:o + 1])[0]); bp.append(np.frombuffer(d, np.float32, 3, o + 1).astype(float)); o += 26
names = json.loads(d[o:].decode()); bp = np.array(bp)

# braços girados no ombro até a pose das fotos (pele com os mesmos pesos do jogo)
def rotz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
def pose(ang):   # braços a 'ang' rad abaixo da horizontal
    G = [None] * nJ
    for S, sg in (('Left', 1), ('Right', -1)):
        a = names.index(S + 'Arm'); dv = bp[names.index(S + 'Hand')] - bp[a]; R = rotz(sg * (-ang - np.arctan2(dv[1], abs(dv[0]))))
        for j in range(nJ):
            k = j
            while k not in (-1, a): k = par[k]
            if k == a: G[j] = (R, bp[a])
    Q = np.zeros_like(P)
    for i in range(4):
        for j in np.unique(JI[:, i]):
            s = JI[:, i] == j; w = JW[s, i][:, None]
            Q[s] += w * (P[s] if G[j] is None else (P[s] - G[j][1]) @ G[j][0].T + G[j][1])
    return Q, G
def normais(T3):
    N = np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; c = T3.mean(1)
    return (-N if N[(c[:, 1] > c[:, 1].max() * 0.86) & (c[:, 2] > np.percentile(c[:, 2], 90)), 2].mean() < 0 else N), c   # normais para fora (o rosto olha para +z)
def mascara(im, cheia=False):   # personagem = tudo que não é o fundo branco ligado à borda (roupa branca/clara continua sendo personagem)
    if not AJ: return im.min(2) < 215   # como foi feito o Lucas
    claro = (im.min(2) >= 248).astype(np.uint8); n, lab = cv2.connectedComponents(claro, connectivity=4)
    borda = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    m = ~np.isin(lab, list(borda)); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
    k, lb, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); return lb == 1 + np.argmax(st[1:, 4])   # só o pedaço maior
def linha_util(im):   # última linha com bastante cor (pele, calça...): abaixo dela vêm sapato claro e a sombra no chão, que o encaixe ignora
    im16 = im.astype(np.int16); cor = ((im16.max(2) - im16.min(2)) > 25).sum(1); return int(np.where(cor > 15)[0].max())
def preenche(img, m):   # o fundo vira a cor da borda do personagem (sem branco vazando nas bordas dos triângulos)
    _, (iy, ix) = distance_transform_edt(~m, return_indices=True); return img[iy, ix]
def pose_k(ang, kA):   # pose + braço encolhido/esticado ao longo dele (a partir do ombro)
    Q, G = pose(ang); armw = np.zeros(nV); arms = [j for j in range(nJ) if G[j] is not None]
    for i in range(4): armw += np.isin(JI[:, i], arms) * JW[:, i]
    sh = abs(bp[names.index('LeftArm'), 0]); Q[:, 0] = Q[:, 0] + armw * (kA - 1) * (Q[:, 0] - np.sign(Q[:, 0]) * sh); return Q
def ajusta(mk, sg, ylim=None):   # parâmetros (ângulo dos braços, comprimento, escala, centro x, pé y) que encaixam o contorno
    from scipy.optimize import minimize
    SC = 600 / max(mk.shape); tg = cv2.resize(mk.astype(np.uint8), None, fx=SC, fy=SC, interpolation=cv2.INTER_AREA) > 0
    lim = int(ylim * SC) if ylim else tg.shape[0]; tg = tg[:lim]
    ys, xs = np.where(mk); Q0 = pose_k(0.04, 1)
    p0 = [0.04, 1.0, (ys.max() - ys.min()) / np.ptp(Q0[:, 1]), (xs.max() + xs.min()) / 2, ys.max()]
    def sil(p):
        Q = pose_k(p[0], p[1]); b0 = Q[:, 1].min(); px = (p[3] + sg * Q[:, 0] * p[2]) * SC; py = (p[4] - (Q[:, 1] - b0) * p[2]) * SC
        img = np.zeros(tg.shape, np.uint8); T = np.round(np.stack([px, py], 1)[IX] * 8).astype(np.int32)
        for t in T: cv2.fillConvexPoly(img, t, 1, shift=3)
        return img > 0
    loss = lambda p: (lambda a: 1 - (a & tg).sum() / max(1, (a | tg).sum()))(sil(p)[:lim])
    r = minimize(loss, p0, method='Nelder-Mead', options={'maxiter': 300, 'xatol': 1e-3, 'fatol': 1e-5})
    print('encaixe', round(1 - r.fun, 3), np.round(r.x, 3)); return r.x
Q, G = pose(ANG)
# nas fotos os braços são um pouco mais curtos: encolhe o braço ao longo dele (a partir do ombro) até a ponta dos dedos bater
armw = np.zeros(nV); arms = [j for j in range(nJ) if G[j] is not None]
for i in range(4): armw += np.isin(JI[:, i], arms) * JW[:, i]
_im = np.asarray(Image.open(ffr).convert('RGB')).min(2) < 215; _ys, _xs = np.where(_im)
half = (_xs.max() - _xs.min()) / 2 / ((_ys.max() - _ys.min()) / (Q[:, 1].max() - Q[:, 1].min()))
sh = abs(bp[names.index('LeftArm'), 0]); kA = (half - sh) / (np.abs(Q[:, 0]).max() - sh)
Q[:, 0] = Q[:, 0] + armw * (kA - 1) * (Q[:, 0] - np.sign(Q[:, 0]) * sh)
print('braço x', round(kA, 3))
T3 = Q[IX]; N, cen = normais(T3)

tex = np.full((TH, TW, 3), 255, np.uint8); score = np.zeros((nT, 2)); per = []
for vi, f in enumerate((ffr, fbk)):
    im = np.asarray(Image.open(f).convert('RGB')); mk = mascara(im); ys, xs = np.where(mk)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); b0, b1 = Q[:, 1].min(), Q[:, 1].max(); s = (y1 - y0) / (b1 - b0)
    sg = 1 if vi == 0 else -1   # de frente a esquerda dele (x+) fica à direita da foto; de costas, à esquerda
    if AJ:
        ang, kA, s, cxp, byp = ajusta(mk, sg, linha_util(im)); Qv = pose_k(ang, kA); T3 = Qv[IX]; N, _ = normais(T3); b0 = Qv[:, 1].min()
        px = cxp + sg * T3[..., 0] * s; py = byp - (T3[..., 1] - b0) * s
        # máscara final: fundo branco tirado pela borda (roupa clara inteira) mas só onde o modelo encaixado cobre (tira sombra e chão)
        sil = np.zeros(mk.shape, np.uint8)
        for t in np.round(np.stack([px, py], -1) * 8).astype(np.int32): cv2.fillConvexPoly(sil, t, 1, shift=3)
        mk = mk & (cv2.dilate(sil, np.ones((3, 3), np.uint8)) > 0)
        # entre as pernas e nas sombras do chão o fundo é cinza-claro: abaixo do quadril, claro e sem cor vira fundo (a borda das pernas preenche)
        yq = int(byp - (Qv[names.index('Hips'), 1] - b0) * s * 0.85); im16 = im.astype(np.int16)
        cinza = (im16.min(2) >= 228) & ((im16.max(2) - im16.min(2)) < 14); mk[yq:] &= ~cinza[yq:]
    else:
        px = (x1 + x0) / 2 + sg * T3[..., 0] * s; py = y1 + DY[vi] - (T3[..., 1] - b0) * s
    # quem aparece: desenha os triângulos do mais longe para o mais perto, cada um com o seu número
    ordr = np.argsort(T3[..., 2].mean(1) * sg); idimg = Image.new('I', (im.shape[1], im.shape[0]), -1); dr = ImageDraw.Draw(idimg)
    for t in ordr: dr.polygon([(px[t, k], py[t, k]) for k in range(3)], fill=int(t))
    cnt = np.bincount(np.asarray(idimg).ravel() + 1, minlength=nT + 1)[1:]
    area = np.abs((px[:, 1] - px[:, 0]) * (py[:, 2] - py[:, 0]) - (px[:, 2] - px[:, 0]) * (py[:, 1] - py[:, 0])) / 2
    vis = np.clip(cnt / np.maximum(area, 1), 0, 1); vis[area < 0.5] = (cnt[area < 0.5] > 0)
    score[:, vi] = vis * np.maximum(sg * N[:, 2], 0) ** 0.5
    # recorte do personagem (mesmo enquadramento nas duas fotos) para a metade da textura; o fundo branco vira a cor da borda
    if AJ: cx0, cy0 = max(0, x0 - 20), max(0, y0 - 20); cw, ch = min(im.shape[1], x1 + 21) - cx0, min(im.shape[0], y1 + 21) - cy0
    else: cx0, cy0, cw, ch = 380, 90, 1544, 1590   # enquadramento das fotos do Lucas
    sc = min(TH / ch, (TW // 2) / cw); ox = vi * (TW // 2) + (TW // 2 - cw * sc) / 2
    crop = im[cy0:cy0 + ch, cx0:cx0 + cw]; cm = mk[cy0:cy0 + ch, cx0:cx0 + cw]
    small = cv2.resize(crop, (round(cw * sc), round(ch * sc)), interpolation=cv2.INTER_AREA); sm = cv2.resize(cm.astype(np.uint8), small.shape[1::-1], interpolation=cv2.INTER_NEAREST) > 0
    sm = cv2.erode(sm.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # tira a franja clara do contorno
    halfc = np.zeros((TH, TW // 2, 3), np.uint8); hm = np.zeros((TH, TW // 2), bool); xo = round(ox) - vi * (TW // 2)
    halfc[:small.shape[0], xo:xo + small.shape[1]] = small; hm[:small.shape[0], xo:xo + small.shape[1]] = sm
    _, (iy, ix) = distance_transform_edt(~hm, return_indices=True); tex[:, vi * (TW // 2):(vi + 1) * (TW // 2)] = halfc[iy, ix]
    per.append(np.stack([(ox + (px - cx0) * sc) / TW, (py - cy0) * sc / TH], -1))
if VIS:   # vistas em perspectiva
    TH = TW; t2 = np.zeros((TW, TW, 3), np.uint8); t2[:TW // 2] = tex; tex = t2; per = [q * [1, 0.5] for q in per]
    im = np.asarray(Image.open(VIS[0]).convert('RGB')); mk = (im.min(2) < 215).astype(np.uint8); mk[int(im.shape[0] * 0.89):] = 0   # embaixo: os nomes das vistas
    _, lab, st, _ = cv2.connectedComponentsWithStats(mk, 8); comps = sorted(np.argsort(-st[1:, 4])[:3] + 1, key=lambda i: st[i, 0]); cams = json.load(open(VIS[1]))
    def Rm(yaw, pitch, roll):
        cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
        return np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    CW = TW // 3; sc_add = np.zeros((nT, 3))
    for k, (nm, ci) in enumerate(zip(('lado', 'baixo', 'cima'), comps)):
        yaw, pitch, roll, s, pp, cx, cy, ang = cams[nm]; Qv, _ = pose(ang); R = Rm(yaw, pitch, roll); dist = 1 / pp
        pc = (Qv - [0, 0.9, 0]) @ R.T; dep = dist - pc[:, 2]; uv = np.stack([cx + s * dist * pc[:, 0] / dep, cy - s * dist * pc[:, 1] / dep], 1)
        T2 = uv[IX]; Dt = dep[IX].mean(1); Nv, cv_ = normais(Qv[IX]); cam = R.T @ [0, 0, dist] + [0, 0.9, 0]
        idimg = np.full(im.shape[:2], -1, np.int32)
        for t in np.argsort(-Dt): cv2.fillConvexPoly(idimg, np.round(T2[t] * 8).astype(np.int32), int(t), shift=3)
        cnt = np.bincount(idimg.ravel() + 1, minlength=nT + 1)[1:]
        area = np.abs((T2[:, 1, 0] - T2[:, 0, 0]) * (T2[:, 2, 1] - T2[:, 0, 1]) - (T2[:, 2, 0] - T2[:, 0, 0]) * (T2[:, 1, 1] - T2[:, 0, 1])) / 2
        vis = np.clip(cnt / np.maximum(area, 1), 0, 1); vis[area < 0.5] = cnt[area < 0.5] > 0
        vd = cam - cv_; vd /= np.linalg.norm(vd, axis=1, keepdims=True)
        sc_add[:, k] = 0.85 * vis * np.maximum((Nv * vd).sum(1), 0) ** 0.5   # um pouco abaixo da frente/costas (fotos retas e mais nítidas)
        bx, by, bw, bh = st[ci, :4]; bx -= 12; by -= 12; bw += 24; bh += 24; f = min(CW / bw, (TW // 2) / bh)
        crop = cv2.resize(im[by:by + bh, bx:bx + bw], (int(bw * f), int(bh * f)), interpolation=cv2.INTER_AREA)
        cm = cv2.resize((lab[by:by + bh, bx:bx + bw] == ci).astype(np.uint8), crop.shape[1::-1], interpolation=cv2.INTER_NEAREST)
        cm = cv2.erode(cm, np.ones((3, 3), np.uint8)) > 0
        cell = np.zeros((TW // 2, CW, 3), np.uint8); cmm = np.zeros((TW // 2, CW), bool); cell[:crop.shape[0], :crop.shape[1]] = crop; cmm[:crop.shape[0], :crop.shape[1]] = cm
        tex[TW // 2:, k * CW:(k + 1) * CW] = preenche(cell, cmm)
        per.append(np.stack([(k * CW + (T2[..., 0] - bx) * f) / TW, (TW // 2 + (T2[..., 1] - by) * f) / TW], -1))
    score = np.concatenate([score, sc_add], 1)
    print('vistas:', [(n, int((score.argmax(1) == i).sum())) for i, n in enumerate(('frente', 'costas', 'lado', 'baixo', 'cima'))])
pick = score.argmax(1); UV = np.stack(per, 0)[pick, np.arange(nT)]
best = score.max(1); ok = best > OKMIN * (0.7 if VIS else 1)   # com as vistas, quase tudo aparece bem em alguma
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
