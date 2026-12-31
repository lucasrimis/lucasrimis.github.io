# Coisas em comum dos testes: abre o jogo no Chrome sem tela (swiftshader), pula tutorial/lobby e devolve a página.
import os
CHROME = os.environ.get('MDC_CHROME', '/usr/bin/google-chrome')
URL = os.environ.get('MDC_URL', 'http://localhost:8765/index.html')
INIT = ("window.__rain=0;localStorage.setItem('mdc_tour','1');localStorage.setItem('mdc_lite_asked','1');localStorage.setItem('mdc_px','1');"
        "localStorage.setItem('mdc_grass','0');localStorage.removeItem('mdc_pos');localStorage.setItem('mdc_dono','1');localStorage.setItem('mdc_conta','1')")   # mdc_dono/mdc_conta: os testes podem usar todos os personagens
HIDE = ("document.getElementById('help')&&document.getElementById('help').classList.add('hide');"
        "document.querySelectorAll('#hud,#mini,#online,#btnGear,#btnAlbum,#fps,#btnEmo,#dica,#tbar,#btnJump,#emoBar,#labels,#lobby').forEach(e=>e&&(e.style.visibility='hidden'))")

async def abrir(p, w=600, h=420, erros=None, init=None):
    b = await p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    pg = await b.new_page(viewport={'width': w, 'height': h})
    if erros is not None: pg.on('pageerror', lambda e: erros.append(str(e)))
    await pg.add_init_script(INIT)
    if init: await pg.add_init_script(init)
    for _ in range(3):
        try:
            await pg.goto(URL); await pg.wait_for_function('!!window.__game', timeout=120000, polling=200)
            await pg.evaluate("document.getElementById('btnSolo').click()"); break
        except Exception: pass
    await pg.wait_for_timeout(1200)
    try: await pg.wait_for_function('!window.__simp || window.__simp.all', timeout=60000, polling=300)   # malhas já simplificadas (meshoptimizer)
    except Exception: pass
    return b, pg

async def hora(pg, h):   # muda a hora do jogo (13 = dia, 20.5 = noite)
    await pg.evaluate(f"(()=>{{const a=__gameH(); window.__timeShift=(window.__timeShift||0)+({h}-a)*3600;}})()")
