// ================= arrumação da tela: classe no body enquanto a tela de entrada está aberta =================
// (o CSS do template esconde a ajuda de controles e os botões da câmera por baixo da tela de entrada; os lugares de cada botão
// mudam com a tela: celular em pé = coluna no canto de cima à direita; deitado = linha em cima e botões de ação embaixo, ao lado do mapa)
{ const lob = document.getElementById('lobby'), upd = () => document.body.classList.toggle('inlobby', lob.style.display !== 'none');
  new MutationObserver(upd).observe(lob, { attributes: true, attributeFilter: ['style'] }); upd(); }
