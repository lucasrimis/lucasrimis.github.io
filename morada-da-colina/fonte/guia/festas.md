# Festas: Ano-Novo, Carnaval e Páscoa

Mesma ideia do Natal (`natal.md`): ligam e desligam sozinhas todo ano, no horário de Brasília. Fora da data nada é montado. Tudo em cubinhos (só os chapéus dos personagens 3D são realistas), tradição brasileira, fogos sem estampido.

## Datas (`24f-festas.js`: `festaPascoaDia`, `festaDoDia`)
- Ano-Novo: 31/12 0h até o fim de 1/1.
- Carnaval: sábado a terça (Páscoa − 50 a − 47 dias).
- Páscoa: Sexta-Feira Santa a domingo (Páscoa − 2 a 0).
- Conferido de 2027 a 2037, nas viradas de cada data. Páscoa: 28/3/2027, 16/4/2028, 1/4/2029, 21/4/2030.

## Ver fora da data e testar
- Endereço: `?festa=anonovo`, `virada`, `carnaval`, `desfile`, `pascoa`, `coelho`, `mascara` (`virada`, `desfile` e `coelho` começam 8 s depois de entrar); `?festa=0` desliga.
- No console: `window.__festa='carnaval'`, `__virada=T`, `__desfile=T` (0 a 240), `__coelho=T` (segundos do evento); `window.__festas`.

## Arquivos
- `24f-festas.js` — datas, chapéus (cúbicos, 3D, NPCs e cães), pessoas (`festaPessoa`), circuito de caminhada (`festaCircuito`), muros/portões/postes/entrada, música, `festaMonta` e `festaFrame`.
- `24g-ano-novo.js` — telão da contagem, mesa, sete ondas (piscina na areia do vôlei), barquinho de flores, virada (`VIRADA_FIM` = 420 s) com o ano escrito no céu. Na virada já é noite de verdade; o céu só é forçado na demonstração.
- `24h-carnaval.js` — coreto do Rei Momo, barraca, Bloco da Colina (circuito parque ↔ Exposições, pelo relógio, igual para todos) e a escola Unidos da Colina: desfila às 18h30, 19h30, 20h30, 22h30 e 23h30 e em gala às 21h (hora de verdade, ver `ceu.md`).
- `24i-pascoa.js` — estado em `PSQ`. Ovo gigante, coelho, 20 ovos nas calçadas (guardados no aparelho, `mdc_ovos`, e na conta; um jogo por ano), almoço, toca, tapete de serragem na igreja, pano na cruz (roxo; branco no domingo). Domingo, 10h: o coelho vai ao Parque de Exposições e deixa 8 ovos dourados.

- `24j-mascara-coelho.js` — prêmio de quem acha os 28 ovos (20 coloridos + 8 dourados): máscara de coelho até a Páscoa acabar. Cúbica (placa na medida do rosto; nariz e óculos ficam guardados) ou realista nos 3D (`mascaraMolde`). Sai com a câmera ligada, para o rosto aparecer. Os outros veem pelo campo `mo` (0 ou 1) do jogador, que as regras do Firebase já aceitam (`$outro`).

## Decisões do Lucas (não desfazer)
- Gente das festas (Carnaval, Ano-Novo e Páscoa, inclusive os bonecos gigantes): o rosto e a pele do Morador (`festaRosto`, `SKIN`), com olhos lisos, rentes ao rosto. Nunca olhos saltados. Muda só cabelo, roupa, chapéu e pintura.
- Carnaval: chapéu de bobo da corte como o da foto que ele mandou (faixa amarela com estrela e hexágono roxos, seis pontas verdes e roxas com bolinha amarela), e não o de palha: `festaBobo`; nos 3D, `festaMoldeBobo`. A gente do bloco e da escola de samba mantém o chapéu da fantasia.
- Ano-Novo: tiara com o ano que está chegando (`festaPecaAno`; nos 3D, `festaMoldeAno`), e não chapeuzinho. Nos 3D (redesenhada em 31/12/2026, porque a plaquinha azul parecia placa de carro: não voltar a ela): arco fino rente ao cabelo (contorno medido na fatia do meio da cabeça), leque de plumas brancas com estrelinhas douradas e algarismos gordinhos em curva; `peso` faz o alto balançar. Todos usam: jogadores, Portela, Caudinho, convidados e cães. O ano sai de `viradaAno()` e se lê de frente e de costas.

## Cuidados
- O Natal divide funções com as festas (`natalMuroPt`, `natalPortaoT`, `natalGenteFrame`, `natalFogosNoCeu`, `natalCorteCabeca`): mexeu numa, confira o outro.
- Bloco e coelho usam o caminho do Papai Noel (`NTP_CAM`): se mudar muros ou portões entre os dois parques, refaça.
- `vxPart` não aceita cor `null` (só `ntCubos`).
- Online, só o campo `mo` da máscara. Os ovos vão para a conta Google (ou código de recuperação) no campo `o` de `saves/{uid}` = `{ y: ano, a: [ovos] }`: mesmo ano soma os aparelhos, ano diferente vale o atual (`ovosJunta`, em `20-online.js`); `window.__ovosNuvem` atualiza a caça aberta. As regras do Firebase já aceitam. Sem conta, ficam só no aparelho. A caça de teste (`?festa=…`) usa outra chave (`mdc_ovos_teste`).
