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
- `fonte/guia/` — detalhes de cada assunto (ver "Guia por assunto").

## Guia por assunto (leia ANTES de mexer no assunto)
Aqui ficam só as regras essenciais. Antes de mudar algo de um assunto abaixo, leia o arquivo dele em `fonte/guia/` (só o que precisar); quando algo mudar, atualize esse arquivo, e não este.
- `terreno-ruas-casas.md` — relevo, ruas, calçadas, lotes, casas, muros, posto, postes, pontos de ônibus, colisão.
- `visual-desempenho.md` — gráfico HD, lua, sombras, tempo de abertura, malhas, medidores.
- `personagens-3d.md` — Lucas, Kiko, Manoel, Carlos, Bruno, Camila e Miguel 3D: modelos, texturas, mãos, animações, pele na placa de vídeo, tecla T. Arquivo grande: use `grep -n` pelo nome.
- `contas-online-seguranca.md` — login Google, personagens de dono, regras do Firebase, funções do Cloudflare, ônibus em grupo.
- `moradores-caes.md` — rotinas do Caudinho e do Portela, reações aos gestos, nomes flutuando, cães.
- `parque-exposicoes.md` — Exapicor, palco, cavalos e bois.
- `telao.md` — vídeo do YouTube no telão do palco, fitas VHS.
- `camera-rosto.md` — rosto da câmera no personagem, cabeça, vídeo ao vivo (WebRTC).
- `tela-controle.md` — botões e HUD em cada tamanho de tela, controle de videogame.
- `celular-koe.md` — celular do personagem: mapa, Koé (mensagens em grupo e privadas), bloqueio, gesto de pegar o celular.
- `ceu.md` — relógio na hora real de Resende, Sol, Lua, planetas, estrelas e constelações reais (`10b-astronomia.js`), `?hora=` e `?data=` para testar.
- `natal.md` — Natal brasileiro, só em 24 e 25 de dezembro (`24a-natal-modelos.js`, `24b-natal.js`, `24c-natal-treno.js`, `24d-natal-chegada.js`, `24e-natal-gorros.js`).
- `festas.md` — Ano-Novo, Carnaval e Páscoa, cada um só na sua data (`24f-festas.js`, `24g-ano-novo.js`, `24h-carnaval.js`, `24i-pascoa.js`, `24j-mascara-coelho.js`).

## Publicar (toda mudança)
```
cd morada-da-colina/fonte && python3 build.py && cp index.html sw.js version.json ..
git add -A morada-da-colina && git commit -m "<o que mudou, em português>" && git push origin main
```
Commit direto na `main`, com as linhas de autoria pedidas na sessão no fim da mensagem.
Copiar sempre os três arquivos juntos: se o `version.json` servido não bater com o `index.html`, o jogo recarrega sozinho (aviso de atualização) e os testes quebram.
Se mudar a altura do terreno perto de ruas, troque o sufixo `rhgN` em `build.py` (hoje `rhg6`) (cache das alturas das ruas no IndexedDB).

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

## Outras decisões do Lucas (não desfazer; detalhes no guia)
- Personagens só com conta Google; visitante só usa o Morador. Lucas e Lucas 3D são só do dono.
- Só Portela, Caudinho e os cães têm nome flutuando; nomes de lugares não aparecem na tela.
- Câmera: imagem espelhada como selfie; só o rosto e a cabeça. A captura de braços e mãos foi tirada: não pôr de volta sem ele pedir. O ajuste fino do rosto foi aprovado: manter.
- Só conta Google põe vídeo no telão ou transmite a câmera; todo mundo pode assistir.
- HD em resolução fixa, nunca variável.
- Pele do Lucas 3D bronzeada e olho direito do Miguel 3D caído: repetir se refizer a textura.
- Tudo o que vem de outro jogador vai para a tela com `textContent` ou `esc(...)`, nunca HTML cru. Tokens nunca no código.
- Mudou o que o jogo grava online: atualize `firebase_rules.json` e peça ao Lucas para colar no console do Firebase.

## Depuração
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
