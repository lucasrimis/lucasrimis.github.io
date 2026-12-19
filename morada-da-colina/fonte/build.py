import pathlib, json, os, sys, time, hashlib, shutil, subprocess, re
d = pathlib.Path(__file__).parent

# ---- código do jogo: as partes em src/ (em ordem pelo número) viram um script só, igual ao antigo engine.js ----
PARTES = sorted((d / 'src').glob('*.js'))
eng = ''.join(p.read_text() for p in PARTES)
ini = []   # linha (1-based) em que cada parte começa no script juntado, para traduzir mensagens de erro
n = 1
for p in PARTES:
    ini.append((n, p.name)); n += p.read_text().count('\n')
def onde(linha):   # linha do script juntado -> 'src/parte.js:linha'
    nome, base = PARTES[0].name, 1
    for l0, nm in ini:
        if l0 <= linha: nome, base = nm, l0
    return f'src/{nome}:{linha - base + 1}'

(d / '.tipos').mkdir(exist_ok=True)
junto = d / '.tipos' / 'engine.js'
junto.write_text(eng)

# 1) sintaxe (node --check): se falhar, não gera nada
if shutil.which('node'):
    r = subprocess.run(['node', '--check', str(junto)], capture_output=True, text=True)
    if r.returncode:
        msg = r.stderr
        m = re.search(r'engine\.js:(\d+)', msg)
        print('ERRO DE SINTAXE' + (' em ' + onde(int(m.group(1))) if m else '') + '\n' + msg[:1500]); sys.exit(1)

# 1b) função declarada duas vezes no mesmo escopo (a segunda apagaria a primeira em silêncio)
if shutil.which('node'):
    r = subprocess.run(['node', str(d / 'tipos' / 'duplicados.cjs'), str(junto)], capture_output=True, text=True)
    if r.returncode == 1:
        print('Função declarada duas vezes no mesmo lugar (renomeie uma delas):')
        for l in r.stdout.split('\n'):
            if l.strip(): ln, nome, ant = l.split(); print(f'  {nome}: {onde(int(ln))} repete {onde(int(ant))}')
        sys.exit(1)
    if 'SEM_ACORN' in r.stdout: print('aviso: acorn não encontrado; pulando a busca de funções repetidas')

# 2) verificador do TypeScript (tsc) em cima do JavaScript: erros que quebram o jogo param o build
#    (nome que não existe, função/variável declarada duas vezes, usada antes de existir, número errado de argumentos...)
GRAVES = {'2304', '2552', '2300', '2393', '2451', '2448', '2449', '2450', '2554', '2555', '2349', '2588', '2630', '2721', '2722'}
if '--sem-tipos' not in sys.argv:
    tsc = shutil.which('tsc')
    if not tsc:
        print('aviso: tsc (TypeScript) não encontrado; pulando a verificação de tipos')
    else:
        r = subprocess.run([tsc, '-p', str(d)], capture_output=True, text=True, cwd=d)
        graves, avisos = [], 0
        for l in (r.stdout + r.stderr).splitlines():
            m = re.match(r'\.tipos/engine\.js\((\d+),(\d+)\): error TS(\d+): (.*)', l)
            if not m:
                if 'error TS' in l: graves.append(l)
                continue
            if m.group(3) in GRAVES: graves.append(f'{onde(int(m.group(1)))}:{m.group(2)} TS{m.group(3)} {m.group(4)}')
            else: avisos += 1
        if graves:
            print('O verificador de tipos achou erros que quebram o jogo:'); print('\n'.join(graves[:40])); sys.exit(1)
        print(f'tipos ok ({avisos} avisos leves)')

html = (d / 'template.html').read_text()
fb = (d / 'firebase.json').read_text() if (d / 'firebase.json').exists() else 'null'
html = html.replace('__FIREBASE__', fb)
html = html.replace('__MESHOPT__', (d / 'vendor' / 'meshopt_simplifier.js').read_text())   # meshoptimizer (MIT, Arseny Kapoulkine): roda num Web Worker e simplifica as malhas depois de abrir
html = html.replace('__WORLD__', (d / 'world.json').read_text()).replace('__ENGINE__', eng)
build = 'v' + time.strftime('%Y%m%d%H%M%S')
html = html.replace('__WORLDHASH__', hashlib.sha1(((d / 'world.json').read_text() + 'rhg6').encode()).hexdigest()[:12])
html = html.replace('__BUILD__', build)
# versão dos arquivos do Lucas 3D (o service worker guarda personagens/ para sempre; o ?v novo força baixar de novo)
html = html.replace('__M3DV__', json.dumps({f.stem: hashlib.sha1(f.read_bytes() + b''.join(g.read_bytes() for g in (f.with_suffix('.jpg'), f.with_name(f.stem + '_anim.bin')) if g.exists())).hexdigest()[:10] for f in sorted((d.parent / 'personagens').glob('*3d.bin'))}))
(d / 'index.html').write_text(html)
(d / 'version.json').write_text(json.dumps({'v': build}))
(d / 'sw.js').write_text((d / 'sw_template.js').read_text().replace('__BUILD__', build))
print('index.html', len(html) // 1024, 'KB')
