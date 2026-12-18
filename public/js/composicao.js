const vista = document.getElementById('vistaBolo');
const desenho = JSON.parse(vista.dataset.bolo);
desenharBolo(vista, desenho.camadas, desenho.cobertura, desenho.extras, desenho.velas, desenho.tamanho);
