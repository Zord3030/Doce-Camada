document.addEventListener('DOMContentLoaded', function () {
    const galeria = document.getElementById('sugestoes');
    const slides = galeria.querySelectorAll('.carousel-item');
    if (slides.length < 2) return;

    if (window.bootstrap) {
        bootstrap.Carousel.getOrCreateInstance(galeria, { interval: false });
        return;
    }

    let atual = 0;
    function mudar(passo) {
        slides[atual].classList.remove('active');
        atual = (atual + passo + slides.length) % slides.length;
        slides[atual].classList.add('active');
    }
    document.getElementById('antes').onclick = () => mudar(-1);
    document.getElementById('depois').onclick = () => mudar(1);
});

document.querySelector('.filtros')?.addEventListener('change', evento => {
    const sabor = evento.target.value;
    for (const ficha of document.querySelectorAll('.ficha')) {
        const sabores = JSON.parse(ficha.querySelector('canvas').dataset.sabores);
        ficha.hidden = Boolean(sabor && !sabores.includes(sabor));
    }
});