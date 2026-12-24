# Tira fotos do jogo de qualquer ponto. Uso:
#   python3 fotos.py '[[olhoX,olhoZ,alturaOlho, alvoX,alvoZ,alturaAlvo], ...]' saida.png [hora]
# As alturas são somadas ao chão naquele ponto. Junta as fotos numa grade de 2 colunas.
import asyncio, sys, json, os, tempfile
from playwright.async_api import async_playwright
from comum import abrir, hora, HIDE
SH = json.loads(sys.argv[1]); OUT = sys.argv[2]; HR = float(sys.argv[3]) if len(sys.argv) > 3 else 13
async def main():
    async with async_playwright() as p:
        b, pg = await abrir(p); await pg.evaluate(HIDE); await hora(pg, HR); files = []
        for k, (ex, ez, eh, tx, tz, th) in enumerate(SH):
            await pg.evaluate(f"""(()=>{{const g=__game.floorAt({ex},{ez}), gt=__game.floorAt({tx},{tz}); const P=__game.player; P.x={ex}+60; P.z={ez}+60;
              window.__camOv={{eye:[{ex},g+{eh},{ez}], tgt:[{tx},gt+{th},{tz}]}};}})()""")
            await pg.wait_for_timeout(1500); f = os.path.join(tempfile.gettempdir(), f'mdc_foto_{k}.png'); await pg.screenshot(path=f); files.append(f)
        await b.close()
    from PIL import Image
    ims = [Image.open(f) for f in files]; W, H = ims[0].size; cols = 1 if len(ims) == 1 else 2; rows = (len(ims) + cols - 1) // cols
    o = Image.new('RGB', (W * cols, H * rows))
    for k, im in enumerate(ims): o.paste(im, ((k % cols) * W, (k // cols) * H))
    o.save(OUT); print(OUT)
asyncio.run(main())
