# Pinta as lentes dos óculos de escuro (óculos de sol) no arquivo de cores do modelo: python3 oculos_de_sol.py lucas3d_cores.npz
# As lentes são os triângulos do rosto dentro da armação (no modelo de 1,75 m, de frente para +z).
import sys, numpy as np
Z = np.load(sys.argv[1]); cen, col = Z['cen'], Z['col'].copy()
ax = np.abs(cen[:, 0]); lens = (ax > 0.016) & (ax < 0.08) & (cen[:, 1] > 1.59) & (cen[:, 1] < 1.629) & (cen[:, 2] > 0.07) & (col.max(1) >= 70)
k = np.random.default_rng(3).random(lens.sum()); base = np.array([28, 34, 40]); refl = np.array([70, 88, 104])
col[lens] = (base + np.outer(k ** 3, refl - base)).astype(np.uint8)   # lente escura com alguns reflexos azulados
np.savez_compressed(sys.argv[1], cen=cen, col=col); print('lentes pintadas:', lens.sum(), 'triângulos')
