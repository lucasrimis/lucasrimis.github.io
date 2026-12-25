# Celular do personagem e Koé (`20b-celular.js`; HTML e CSS no `template.html`)

Pedido do Lucas: o mapa e as mensagens ficam num celular dentro do jogo. O aplicativo de mensagens chama **Koé** (com K), tem o jeito do WhatsApp, mas nome, ícone e cores próprios (nada de marca real).

- Estado em `FONE`. Abre no botão do canto (`#btnFone`), na tecla K, ou M (direto no mapa; Start no controle). Telas (`FONE.tela`): `casa`, `mapa`, `koe` (lista), `conv` (`FONE.conv` = `grupo` ou o uid da pessoa). Só `foneAbre`/`foneFecha`/`foneTela` trocam de tela.
- AJUSTES (tela `cfg`, pedido do Lucas): são as configurações do jogo com cara de ajustes de celular; não há mais engrenagem na tela. `foneCfg` mostra o menu (`#cfgMenu`) ou a categoria em `FONE.conv` (`tela`, `som`, `ctl`, `conta` = as `<section data-c>` do `#gearPanel`) e escreve o valor atual em cada linha. Os botões são ligados no `12-controles-mapas.js` (`__cfgMark` marca o escolhido). Opção nova: ponha na `section` da categoria. `foneAbre('cfg', 'conta')` abre direto na conta.
- Mapa: é o canvas `#mini` de sempre (`drawMini`, `bigMapOverlay`, `mapSideRender` em `12-controles-mapas.js`), agora dentro do celular; a classe `big` quer dizer "mapa aberto" e só então ele é desenhado. `foneMapaPos` centra no jogador; arrastar, + e −, ◎. No esconde-esconde os outros jogadores não aparecem nele. Na Serrinha: "sem sinal".
- Grupo do Koé = o chat do online (`chat` ou `rooms/X/chat`), o mesmo do Enter e do botão CHAT (`N.sendChat`, `N.hist`).
- Conversa privada: `koe/{quem recebe}/{id}` = `{ u, n, m, t }` (até 300 letras). Só quem recebe lê; o aparelho apaga do servidor ao receber. O histórico fica no `sessionStorage` (some ao fechar a aba). Não vai para o Telegram.
- Bloqueio: `koeBloq/{eu}/{pessoa}` = true (as regras recusam a mensagem) e `mdc_koe_bloq` no aparelho; quem foi bloqueado some também do grupo.
- Sem as regras novas no Firebase (`koe` e `koeBloq` em `firebase_rules.json`), o grupo funciona e a conversa privada avisa que ainda não foi ligada (`FONE.sem`).
- Gesto: `foneEstado(p)` leva `p.foQ` de 0 a 1 (mão no bolso, tira, segura na altura do peito) e volta ao fechar; `foneBraco` dá os ângulos do braço direito, `foneVox` é o celular em cubinhos e `fone3d` o realista (no `l3dDraw`, só o braço direito sai da animação do Mixamo). Não aparece na bicicleta, com emote nem com arma. Online: campo `fo` do jogador.
- Cuidado com nomes de classe no CSS: `.kb` é da caixa de ajuda; os balões do Koé são `.kbal`.
