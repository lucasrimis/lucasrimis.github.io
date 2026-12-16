# Junta clipes de animação (L3DA) sem refazer os outros: os clipes do segundo arquivo entram no primeiro (o de mesmo nome é trocado).
# uso: python3 junta_anim_3d.py personagem_anim.bin novos.bin saida.bin
# (novos.bin sai do anim_3d.py rodado só com os clipes novos, para o mesmo personagem)
import sys, struct, json

def ler(p):
    d = open(p, 'rb').read(); assert d[:4] == b'L3DA'; hl = struct.unpack('<I', d[4:8])[0]; H = json.loads(d[8:8 + hl]); o = 8 + hl + hl % 2
    per = (3 + len(H['bones']) * 4) * 2; out = {}
    for c in H['clips']: out[c['n']] = (c, d[o:o + per * c['f']]); o += per * c['f']
    return H, out

HA, A = ler(sys.argv[1]); HB, B = ler(sys.argv[2])
assert HA['bones'] == HB['bones'], 'os ossos dos dois arquivos não batem (rode o anim_3d.py com o mesmo personagem)'
A.update(B)
HA['clips'] = [c for c, _ in A.values()]; h = json.dumps(HA).encode()
out = b'L3DA' + struct.pack('<I', len(h)) + h + bytes((-len(h)) % 2) + b''.join(x for _, x in A.values())
open(sys.argv[3], 'wb').write(out); print(', '.join(A), '-', len(out) // 1024, 'KB')
