const formatoEuro = new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR'
});

function mostrarPreco(centimos) {
    return formatoEuro.format(centimos / 100);
}

function precoDoElemento(elemento) {
    if (!elemento || !elemento.dataset.centimos) return 0;
    return Number(elemento.dataset.centimos);
}