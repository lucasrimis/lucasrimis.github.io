# Leitor mínimo de FBX binário (versão 7.x), só o que precisamos: árvore de nós com propriedades e arrays.
import struct, zlib, numpy as np
class Node:
    __slots__ = ('name', 'props', 'kids')
    def __init__(s, name, props, kids): s.name, s.props, s.kids = name, props, kids
    def find(s, n): return [k for k in s.kids if k.name == n]
    def one(s, n):
        r = s.find(n); return r[0] if r else None
    def __repr__(s): return f'<{s.name} {[p if not isinstance(p, np.ndarray) else ("arr", len(p)) for p in s.props][:4]} kids={len(s.kids)}>'
def parse(path):
    d = open(path, 'rb').read(); assert d[:20] == b'Kaydara FBX Binary  '
    ver = struct.unpack('<I', d[23:27])[0]; big = ver >= 7500; HF = '<QQQB' if big else '<IIIB'; HS = 25 if big else 13
    AT = {'f': ('f', 4), 'd': ('d', 8), 'l': ('q', 8), 'i': ('i', 4), 'b': ('B', 1)}
    def prop(o):
        t = chr(d[o]); o += 1
        if t == 'Y': return struct.unpack('<h', d[o:o + 2])[0], o + 2
        if t == 'C': return d[o] != 0, o + 1
        if t == 'I': return struct.unpack('<i', d[o:o + 4])[0], o + 4
        if t == 'F': return struct.unpack('<f', d[o:o + 4])[0], o + 4
        if t == 'D': return struct.unpack('<d', d[o:o + 8])[0], o + 8
        if t == 'L': return struct.unpack('<q', d[o:o + 8])[0], o + 8
        if t in 'SR': n = struct.unpack('<I', d[o:o + 4])[0]; v = d[o + 4:o + 4 + n]; return (v.decode('utf8', 'replace') if t == 'S' else v), o + 4 + n
        if t in AT:
            n, enc, cl = struct.unpack('<III', d[o:o + 12]); o += 12; raw = d[o:o + cl]; o += cl
            if enc: raw = zlib.decompress(raw)
            f, sz = AT[t]; return np.frombuffer(raw, dtype='<' + f, count=n), o
        raise ValueError('tipo ' + t)
    def node(o):
        end, np_, pl, nl = struct.unpack(HF, d[o:o + HS]); o += HS
        if end == 0: return None, o
        name = d[o:o + nl].decode(); o += nl; props = []
        for _ in range(np_): v, o = prop(o); props.append(v)
        kids = []
        while o < end:
            k, o2 = node(o)
            if k is None: o = o2; break
            kids.append(k); o = o2
        return Node(name, props, kids), end
    o = 27; top = []
    while o < len(d) - HS:
        n, o = node(o)
        if n is None: break
        top.append(n)
    return Node('root', [], top)
