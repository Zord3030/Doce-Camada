// cria um formatador para mostrar valores no formato de euros em português (ex: 12,50 €)
const formatoEuro = new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR'
});

// recebe um valor em cêntimos e devolve-o formatado em euros (ex: 1250 -> "12,50 €")
function mostrarPreco(centimos) {
    return formatoEuro.format(centimos / 100);
}

// lê o preço em cêntimos guardado no atributo data-centimos de um elemento HTML (ou devolve 0 se não tiver)
function precoDoElemento(elemento) {
    if (!elemento || !elemento.dataset.centimos) return 0;
    return Number(elemento.dataset.centimos);
}