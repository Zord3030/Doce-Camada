// vai buscar o elemento HTML onde o bolo vai ser desenhado
const vista = document.getElementById('vistaBolo');
// lê os dados do bolo (guardados no atributo data-bolo) e transforma de texto JSON para objeto JavaScript
const desenho = JSON.parse(vista.dataset.bolo);
// desenha o bolo no ecrã usando as camadas, cobertura, extras, velas e tamanho
desenharBolo(vista, desenho.camadas, desenho.cobertura, desenho.extras, desenho.velas, desenho.tamanho);
