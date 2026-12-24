# Natal brasileiro (24 e 25 de dezembro)

- Pedido do Lucas (24/12/2026): só nos dias 24 e 25 de dezembro, todo ano, e **sempre um Natal de verão do Brasil**: nada de neve, boneco de neve, trenó ou roupa de frio (só como piada do Papai Noel).
- Tudo está em `src/24b-natal.js`; o estado é o `NATAL` (00-base). `natalOn()` usa o relógio do servidor no horário de Brasília (UTC-3): liga à 0h do dia 24 e desliga à 0h do dia 26, mesmo com o jogo aberto. Fora da data nada é montado.
- Ver fora da data: `?natal=1` no endereço (`?natal=0` desliga) ou `window.__natal = true` no console. Medidas: `window.__natalInfo` (tri, ms, malhas).
- O que tem: árvore grande, faixa FELIZ NATAL, Papai Noel de bermuda (guarda-sol, isopor, ventilador) e mesa da ceia no Parque Colina; presépio, Folia de Reis e estrela na torre da igreja; pisca-pisca nos muros (`MUROS[].pts` = linha do trecho do muro), guirlanda nos portões, desenhos de luz nos postes; gorro no Portela e no Caudinho (`NATAL.cabecas`, posto pelo `npcPose`); falas de Natal no 13-falas.
- Meia-noite do jogo (a cada 24 min): faixa, 6 badaladas (Missa do Galo) e fogos em cima do Parque Colina; na virada de verdade de 24 para 25, 3 minutos de fogos. Os fogos são sem estampido (por causa dos cachorros). Com chuva forte não tem fogos.
- Música: "Noite Feliz" (domínio público) feita com osciladores, perto da Folia, no mesmo ponto para todos. Não usar gravação nem música com direitos.
- Malhas: por pedaço de 50 m e por tipo em `natalMalhas()`: `solido` (faz sombra), `enfeite` (só até 90 m), `luz0..2` (piscam, só à noite), `brilho` (sempre aceso). A lâmpada apagada fica no `enfeite` e a acesa é um cubo um pouco maior por cima.
- Colisão: círculos em `NATAL.col` empurram o jogador (21-loop); a `MASK` não muda, então nada fica bloqueado depois do Natal. Luz no chão: `NATAL.luz` (`w` = força; perto de 1 e com vários juntos a areia do parque estoura).
- Gente do Natal fica em `NATAL.gente`, fora de `NPCS` (não entra na sincronização online); só mostra balão de fala, sem nome flutuando.
