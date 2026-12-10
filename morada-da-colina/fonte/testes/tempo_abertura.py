# Mede quanto tempo o jogo leva para abrir (sem cache), duas vezes. Compare antes/depois de uma mudança.
# (Nesta máquina sem placa de vídeo os números são ~3x maiores que num celular bom; o que vale é a diferença.)
import asyncio, time
from playwright.async_api import async_playwright
from comum import CHROME, URL, INIT
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for run in range(2):
            pg = await b.new_page(viewport={'width': 960, 'height': 540}); await pg.add_init_script(INIT)
            t = time.time(); await pg.goto(URL, wait_until='commit'); await pg.wait_for_function('!!window.__game', timeout=180000, polling=100)
            print(f'abertura {run + 1}: {time.time() - t:.2f} s'); await pg.close()
        await b.close()
asyncio.run(main())
