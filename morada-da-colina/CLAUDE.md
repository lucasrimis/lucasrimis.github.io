# Morada da Colina — guia para o Claude

Jogo 3D em WebGL (pixel art) do bairro Morada da Colina (Resende, RJ). O Lucas fala em português e as respostas são em português.
Tudo está em `fonte/`; a pasta `morada-da-colina/` é o que o GitHub Pages publica.

## Arquivos
- `fonte/src/*.js` — o jogo, dividido em partes por assunto (`00-base`, `01-terreno`, … `17-caes`, `20-online`, `25-quadro`). As partes são pedaços de UMA função async grande: o `build.py` junta todas em ordem pelo número (o `00-base` abre a função e o `25-quadro` fecha). Por isso uma parte sozinha não roda nem passa no `node --check`; tudo o que está numa parte enxerga o que está nas outras. Para achar algo: `grep -n "nome" src/*.js`.
- `fonte/tipos/` — verificação: `globais.d.ts` (o que vem de fora do jogo: `window.*`, Firebase, `mdcIDB`) e `duplicados.cjs` (função declarada duas vezes no mesmo escopo). `fonte/tsconfig.json` liga o verificador do TypeScript no JavaScript. `fonte/.tipos/` é gerado e não vai para o git.
- `fonte/template.html` — página, tela de carregamento (máquinas e casas surgindo), botões, cache em IndexedDB, aviso de atualização.
- `fonte/world.json` — dados do mapa (ruas, áreas, relevo SRTM, casas, árvores, postes, riacho). Gerado por `prep.py`; quase nunca se mexe.
- `fonte/build.py` — junta as partes de `src/`, confere (sintaxe com `node --check`, funções repetidas, `tsc`) e só então monta template + jogo + world em `fonte/index.html`, gera `version.json` e `sw.js`. Erros saem com o arquivo e a linha da parte (`src/17-caes.js:204`). Para pular o tsc: `python3 build.py --sem-tipos`.
- `fonte/testes/` — ferramentas de conferência (ver abaixo).

## Publicar (toda mudança)
```
cd morada-da-colina/fonte && python3 build.py && cp index.html sw.js version.json ..
git add -A morada-da-colina && git commit -m "<o que mudou, em português>" && git push origin main
```
Commit direto na `main`, com as linhas de autoria pedidas na sessão no fim da mensagem.
Copiar sempre os três arquivos juntos: se o `version.json` servido não bater com o `index.html`, o jogo recarrega sozinho (aviso de atualização) e os testes quebram.
Se mudar a altura do terreno perto de ruas, troque o sufixo `rhgN` em `build.py` (hoje `rhg5`) (cache das alturas das ruas no IndexedDB).

## Regras do bairro (pedidas pelo Lucas — não desfazer)
- Nada de modo battle royale/guerra de mamona: o Lucas pediu para tirar (o bairro é fechado por muros e os jogadores ficavam presos em ruas diferentes).
- Calçadas inteiras, sem dente nem buraco; meio-fio com curva arredondada nas esquinas.
- Muro da frente sempre acompanha a calçada (14 cm para dentro da borda), inclusive em curva. Nunca muro em cima da calçada.
- Muros contínuos, sem frestas: cada divisa é uma linha só, compartilhada pelos vizinhos. Em ladeira, topo em degraus com pilar em cada degrau.
- Portão no meio do trecho reto mais comprido da frente do lote, alinhado com o muro (nunca na curva ou na quina).
- Terreno de casa é nivelado (platô) na altura da calçada em frente; morro mais alto é cortado, mais baixo é aterrado, com muro de arrimo.
- Lugares feitos à mão (casa 116, casa da Layca/sobrado9, padaria do Jorge, padoca, posto+sorveteria, AEDB, praça, igreja...) têm área reservada; vizinhos param na divisa.
- Nada de marca real (posto é "Posto Colina", inventado). Nada de personagem/logo protegido.
- Ao lado da casa 116 não há casa: é um terreno de mato com o riozinho (MATO116 / CREEK3).
- O Lucas costuma mandar print do jogo ou do Street View/satélite: seguir a referência real.

## Mapa do jogo (procure pelos nomes em `src/*.js`)
- Terreno: `demRaw` (relevo + planos da AEDB/praça/parque), laço do `LAT` (malha de 2,5 m, `TS`; faixa de lote na altura da calçada; `BBX` evita testes caros longe do lago/riachos), `groundAt`, `buildTerrainMesh` (feita depois dos terrenos nivelados; cor por vértice misturando grama, terra de barranco, grama gasta na beira da rua e lama; duas versões por pedaço de 100 m em `TERRAIN_CH`: fina perto, a cada 2 nós longe, troca em `LOD_R`), `CT_H` (quadra da AEDB plana).
- Visual: estilo refinado só no gráfico HD (`REF_ON()` = `ESTILO_REF` && pixel 1 && !LITE; `?estilo=classico` desliga; `buildHM` roda na 1ª vez que entra no HD): contornos no pós-processo `POST` (somem entre 45 e 110 m), canto escuro no pé das paredes via `HM_TEX`, sombra sem tom azul. Lua: `moonPhase` (fase real; `window.__moonPh` força), `MOON_ALB`, `drawMoon`.
- Ruas: `roadSurf`, `roadGrid`, `roadY`/`roadH` (alturas, cache RHG).
- Calçada única: `// ---- calçada única e quadras` — mapa de distância `FG_E`/`FG_C` (grade 0,5 m, mínimo suave entre ruas), `fieldE`, `fieldEC`, `fieldSnap` (leva ponto para 14 cm da calçada), `fgCells`, `BLOCKS`/`blockAt` (quadras).
- Lotes: `houseLot` (recorta a quadra; `deSpike`), `lotPrep`, `LM_LOTS` (áreas feitas à mão; `.mato = true` = vizinho faz muro), `PLOTS`/`plotAt` (platôs).
- Casas: `houseV2` (guarda estilo de muro e portão em `HOUSE_WALLS`; `GPL` = posição do portão).
- Muros: `// ---------------- muros de todos os terrenos, feitos juntos` (grade de 25 cm com os lotes, bordas viram linhas) e `wallRibbon`/`wallSteps` (muro contínuo em degraus). `DIVISA`/`addWall` guardam os segmentos.
- Posto: `if (lm.type === 'posto')` — totem, bombas, caminhão 3/4, conveniência. `XLIGHTS` = luzes extras que acendem o chão à noite.
- Desempenho: malhas fixas com índice (`weldUpload`: vértices iguais viram um só) e, depois de abrir, `simplifyLater` usa o meshoptimizer num Web Worker (`fonte/vendor/meshopt_simplifier.js`, MIT; o build.py guarda o texto na página em `<script id="mdc-meshopt">` e o worker é criado a partir dele) para juntar triângulos do mesmo plano e cor (~17% menos). Sombra só desenha o que cai no quadro da luz (`boxVisible(SVP, …)`). HD é fixo em até 2,5x a densidade da tela (o usuário não quer resolução variável). Contadores: `window.__perf` (tri, stri, calls, dyn, js). Testes: `comum.py` fixa `__rain=0` e espera `__simp.all`.
- Cães: `buildDog2` (padrão; `?caes=antigos` usa `buildDog`): tronco em fatias, pernas em 3 partes com IK (`ikDog`; `ik2` é do personagem/bicicleta), passo em 4 tempos / trote em diagonal, rabo em gomos, orelhas soltas. Morfologia por raça em `DOG2`. Prévias: `window.__dogShow = [{kind,x,z,a,ph,spd,sit,wag,v2}]`.
- Lucas 3D (`lucas3d` em `CHARS`): modelo do Meshy (versão de mãos abertas, alta resolução reduzida para 14 mil triângulos com o meshoptimizer) com esqueleto do Mixamo (46 ossos, com dedos). O Mixamo só aceita o modelo SEM esqueleto, leve e em pé (OBJ zipado). As cores de cada triângulo ficam em `fonte/modelos/lucas3d_cores.npz` (centro + cor, tiradas do modelo de alta resolução; `oculos_de_sol.py` pintou as lentes de escuro). `fonte/modelos/prep_lucas3d.py` lê o .fbx do Mixamo (FBX 6 ou 7, leitor próprio em `fbx.py`) + essas cores e grava `personagens/lucas3d.bin` (formato L3D2, com o eixo de dobrar de cada dedo); `sprite_lucas3d.py` faz o `personagens/lucas3d.png` da escolha de personagem. Pele com textura: `fonte/modelos/pele_lucas3d.py` projeta as fotos de frente e de costas do personagem (pose T, fundo branco; braços girados e encurtados para encaixar no contorno) e grava `personagens/lucas3d.bin` no formato L3D3 (L3D2 + coordenada de textura de cada canto) e `personagens/lucas3d.jpg` (2048x1024: frente | costas). Com `--vistas fotos_lucas3d/vistas.jpg vistas_lucas3d.json` entram também 3 vistas em perspectiva (lado, de baixo, de cima), com a câmera de cada uma achada encaixando o contorno do modelo no da imagem (giro, inclinação, escala, distância, centro, braços); a textura vira 2048x2048 (frente | costas em cima, as 3 vistas embaixo) e cada triângulo usa a foto em que aparece mais de frente (as retas ganham um pouco de preferência). As fotos ficam em `fonte/modelos/fotos_lucas3d/`. O que nenhuma mostra pega a cor do vizinho. No shader, vértice com `F_SKIN` (242) lê a textura `uSkin` (unidade 3, `SKIN_TEX`): u = cor.r*256 + byte livre depois da normal (`aX`), v = cor.g*256 + cor.b. A pele com textura recebe só um toque da luz do jogo (sem as faixas de luz e sem a redução de cores do resto do mundo), porque as fotos já trazem luz e sombra. No jogo (`m3dGet`, `l3dDraw`) os arquivos baixam só quando alguém usa esse personagem, com `?v=` = hash do .bin e do .jpg (o build.py troca `__M3DV__`; sem isso o service worker continuaria entregando a versão antiga, porque guarda `personagens/` para sempre); o `rigVox` chama `Pt.pose3d` e cada osso copia a rotação da peça equivalente do boneco de cubinhos (anda, corre, pula, senta, pedala, emotes), com a pele calculada na CPU e escrita direto no `dynB`. Transformação Lucas <-> Lucas 3D: tecla T ou botão ✨ na barra de emotes (só aparece com o Lucas; o Lucas 3D não aparece na escolha de personagem da tela inicial, `hide: true` em `CHARS`, e é 10% mais alto que o de cubinhos, `L3D_ALT` em `M.k`; `BASE_OF_3D`/`TO_3D` dizem qual personagem de cubinhos vira qual 3D); `tfToggle` troca `MY_CHAR` (vai no registro online como `k`), `tfBegin`/`tfEnd` em `buildPlayer` detectam a troca em qualquer jogador e fazem 1,6 s de giro, encolher (`p.tfS` escala o frame no `rigVox`), faíscas, anel e coluna de luz, e o outro modelo crescendo. Animações do Mixamo (baixadas "Without Skin", 30 fps, "In Place"; podem ser de outro personagem): `fonte/modelos/anim_lucas3d.py lucas3d.bin lucas3d_anim.bin nome=arquivo.fbx ...` grava `personagens/lucas3d_anim.bin` (L3DA: por quadro, deslocamento do quadril + quatérnio de cada osso fora os dedos, já como o D da pele; cada osso do Lucas é antes alinhado à direção do osso no repouso da animação, pose T; o pulo guarda os quadros no ar em `air`, e a altura vem do jogo). Nomes usados no jogo: `andar`, `trotar`, `correr` (misturados pela velocidade, no passo de `p.walk`, `ph0` = quadro do pé direito na frente), `pular`, `pular_correndo` (o trecho no ar estica no tempo de voo `2*JUMP_V/JUMP_G`, depois amortece) e emotes com o mesmo nome do emote (`dancar`, `rir`, `acenar`; `nome=arquivo.fbx@a:b` corta os quadros parados; `d3` em `EMOTES` = duração maior quando é o 3D). Comando atual: `andar=caminhando.fbx trotar=correndo_devagar.fbx correr=correndo.fbx pular=pulo_parado.fbx pular_correndo=pulo_enquanto_corre.fbx dancar=dança.fbx rir=Laughing.fbx@50:185 acenar=Standing_Greeting1.fbx@32:140+abre=18`. `l3aPose` escolhe e mistura; parado, sentado, bicicleta e os outros emotes continuam copiando o boneco de cubinhos. Dedos: relaxados, fechados no guidão, e no emote `salve` (🖕) a mão direita fecha com o dedo do meio em pé e as costas da mão para a frente.
- Personagens de dono: `DONO` em `14-jogador.js` (Lucas e Lucas 3D só para a conta Google lucasrimis@gmail.com). `N.donoCheck` lê a conta quando o Firebase abre e guarda `mdc_dono` no aparelho; quem não é o dono não vê o Lucas na escolha, não usa a tecla T e cai no morador (`charMeu`/`podeUsar`). No online quem garante de verdade são as regras (`firebase_rules.json`: campo `k` de `players` e `rooms/*/players` só aceita `lucas`/`lucas3d` com esse e-mail confirmado); depois de mudar as regras é preciso colar no console do Firebase (Realtime Database > Regras > Publicar). O nome "Lucas" não dá mais o visual do Lucas (`skinOf`).
- Depuração exposta em `window`: `__houses`, `__lots`, `__divisa`, `__gates2`, `__lmlots`, `__fieldEC`, `__groundAt`, `__roadY`, `__roadSurf`, `__game` (`floorAt`, `player`), `__camOv` (câmera fixa para fotos), `__gameH`/`__timeShift` (hora).

## Conferir (sempre depois de mexer em ruas, calçadas, lotes ou muros)
Precisa de Playwright + Chrome (`MDC_CHROME` muda o caminho). Rode de `fonte/testes/`:
- `./servidor.sh` — servidor local na porta 8765 (sobe de novo se tiver caído).
- `python3 conferir.py` — muro na calçada (0), chão aparecendo no asfalto (0), muros cruzando (0), frestas nos muros, casas sobrepostas/na calçada, erros de JS.
- `python3 fotos.py '[[olhoX,olhoZ,alt, alvoX,alvoZ,alt], ...]' saida.png [hora]` — fotos de qualquer ponto (13 = dia, 20.5 = noite).
- `python3 planta.py X Z RAIO saida.png` — planta de cima (casas, lotes, muros, calçada, áreas feitas à mão).
- `python3 avaliar.py "<expressão JS>"` — consulta qualquer coisa do jogo carregado.
- `python3 tempo_abertura.py` — tempo de abertura (compare antes/depois; aqui sem GPU é ~3x mais lento que num celular bom).
Mostre ao Lucas fotos do resultado (antes/depois quando for correção).

## Cuidados
- Edite as partes com substituições exatas (script Python com `assert s.count(a) == 1`); o `build.py` já confere a sintaxe e os tipos e para se achar erro grave (nome que não existe, função repetida, argumentos a mais).
- Para mudar onde uma parte começa/termina, mova só em fronteira de comando de nível de cima da função grande.
- Variáveis de dentro de blocos `{ }` do houseV2 não existem fora deles (já deu `HW_GATE is not defined`).
- Laços sobre grades grandes travam a abertura: percorra só os blocos ativos (`fgCells`) e evite criar arrays por célula.
- `wallFeat` empurra a peça 4 cm para fora da parede: letreiros/texto por cima precisam de mais de 4 cm.
- Coordenadas: o mundo usa x/z em metros; a "frente" de cada lugar feito à mão costuma ter eixos próprios (u ao longo da rua, v para dentro).
