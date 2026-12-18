const filtro = document.getElementById('filtroEstado');
const lista = document.querySelectorAll('article[data-estado]');

function filtrar() {
    let visiveis = 0;
    for (const artigo of lista) {
        artigo.hidden = filtro.value !== '' && artigo.dataset.estado !== filtro.value;
        if (!artigo.hidden) visiveis++;
    }
    document.getElementById('vazio').hidden = visiveis > 0;
}

filtro.addEventListener('change', filtrar);
filtrar();
const ordem = document.getElementById('ordem');
function ordenar() {
    const campo = ordem.value.replace('-', '').replace('estado', 'etapa');
    const sentido = ordem.value.startsWith('-') ? -1 : 1;
    const pedidos = Array.from(lista);
    pedidos.sort(function (a,b) {
        const diferenca = Number(a.dataset[campo]) - Number(b.dataset[campo]);
        return sentido * diferenca || Number(a.dataset.data) - Number(b.dataset.data);
    });
    for (const artigo of pedidos) artigo.parentNode.appendChild(artigo);
}
ordem.addEventListener('change', ordenar);
ordenar();
