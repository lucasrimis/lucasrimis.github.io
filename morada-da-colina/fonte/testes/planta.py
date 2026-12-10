# Planta vista de cima de um trecho: casas (salmão), lotes (azul), lugares feitos à mão (verde tracejado),
# muros (preto) e calçada (cinza claro). Uso: python3 planta.py X Z RAIO [saida.png]
import asyncio, json, sys, math
from playwright.async_api import async_playwright
from comum import abrir
x0, z0, R = [float(v) for v in sys.argv[1:4]]; OUT = sys.argv[4] if len(sys.argv) > 4 else '/tmp/mdc_planta.png'
async def main():
    async with async_playwright() as p:
        b, pg = await abrir(p, 760, 480)
        d = await pg.evaluate(f"""(()=>{{const x0={x0},z0={z0},R={R}; const lots=__lots.filter(l=>Math.abs(l.c[0]-x0)<R&&Math.abs(l.c[1]-z0)<R);
          const hs=__houses.filter(h=>Math.abs(h[0]-x0)<R&&Math.abs(h[1]-z0)<R).map(h=>[h[0],h[1],h[2],h[3],h[4]]);
          const walls=__divisa.filter(w=>Math.abs(w.a[0]-x0)<R&&Math.abs(w.a[1]-z0)<R).map(w=>[w.a,w.b]);
          const g=[]; for(let x=x0-R;x<x0+R;x+=0.7)for(let z=z0-R;z<z0+R;z+=0.7){{const f=__fieldEC(x,z); if(f&&f[0]<=0) g.push([x,z,f[1]<=0?1:0]);}}
          return {{lots,hs,walls,g,lm:__lmlots}};}})()""")
        await b.close()
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    f, ax = plt.subplots(figsize=(10, 10)); g = d['g']
    ax.scatter([p[0] for p in g], [p[1] for p in g], s=4, c=['#999' if p[2] else '#ddd' for p in g], marker='s')
    for cx, cz, W, D, a in d['hs']:
        c, s = math.cos(a), math.sin(a); P = [(cx + c * u - s * v, cz + s * u + c * v) for u, v in [(-W/2, -D/2), (W/2, -D/2), (W/2, D/2), (-W/2, D/2), (-W/2, -D/2)]]
        ax.fill([p[0] for p in P], [p[1] for p in P], color='#e98', alpha=0.8)
    for l in d['lots']:
        if l['L']: L = l['L'] + [l['L'][0]]; ax.plot([p[0] for p in L], [p[1] for p in L], 'b-', lw=0.6)
    for Q in d.get('lm', []): Q2 = Q + [Q[0]]; ax.plot([p[0] for p in Q2], [p[1] for p in Q2], 'g--', lw=2)
    for w in d['walls']: ax.plot([w[0][0], w[1][0]], [w[0][1], w[1][1]], 'k-', lw=2)
    ax.set_aspect('equal'); ax.set_xlim(x0 - R, x0 + R); ax.set_ylim(z0 + R, z0 - R); plt.savefig(OUT, dpi=80); print(OUT)
asyncio.run(main())
