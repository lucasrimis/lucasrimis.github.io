# Roda uma expressão JavaScript dentro do jogo carregado e imprime o resultado.
# Ex.: python3 avaliar.py "JSON.stringify(__houses.length)"
import asyncio, sys
from playwright.async_api import async_playwright
from comum import abrir
async def main():
    async with async_playwright() as p:
        b, pg = await abrir(p); print(await pg.evaluate(sys.argv[1])); await b.close()
asyncio.run(main())
