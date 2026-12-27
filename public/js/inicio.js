// espera que a pág carregue toda antes de iniciar o carrossel de sugestões
document.addEventListener('DOMContentLoaded', function () {
    const galeria = document.getElementById('sugestoes');
    const slides = galeria.querySelectorAll('.carousel-item');
    // se houver menos de 2 imagens, não precisa de rodar o carrossel
    if (slides.length < 2) return;

    // se o Bootstrap estiver carregado, usa o carrossel do Bootstrap sem passar automaticamente
    if (window.bootstrap) {
        bootstrap.Carousel.getOrCreateInstance(galeria, { interval: false });
        return;
    }

    // alternativa manual caso o Bootstrap falhe, controla qual slide está ativo
    let atual = 0;
    function mudar(passo) {
        slides[atual].classList.remove('active');
        // calcula o próximo índice e volta ao início/fim qd chega aos limites
        atual = (atual + passo + slides.length) % slides.length;
        slides[atual].classList.add('active');
    }
    document.getElementById('antes').onclick = () => mudar(-1);
    document.getElementById('depois').onclick = () => mudar(1);
});

// qd o utilizador muda o filtro de sabor, esconde as fichas de bolos que não têm esse sabor
document.querySelector('.filtros')?.addEventListener('change', evento => {
    const sabor = evento.target.value;
    for (const ficha of document.querySelectorAll('.ficha')) {
        // lê a lista de sabores guardada no atributo data-sabores do <canvas> (tela em branco)
        const sabores = JSON.parse(ficha.querySelector('canvas').dataset.sabores);
        ficha.hidden = Boolean(sabor && !sabores.includes(sabor));
    }
});