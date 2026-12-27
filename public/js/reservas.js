// vai buscar o seletor de filtro por estado e todos os cartões de pedidos
const filtro = document.getElementById('filtroEstado');
const lista = document.querySelectorAll('article[data-estado]');

// mostra ou esconde os pedidos consoante o estado escolhido no filtro
function filtrar() {
    let visiveis = 0;
    for (const artigo of lista) {
        artigo.hidden = filtro.value !== '' && artigo.dataset.estado !== filtro.value;
        if (!artigo.hidden) visiveis++;
    }
    // mostra a mensagem de "vazio" se nenhum pedido ficar visível
    document.getElementById('vazio').hidden = visiveis > 0;
}

// sempre que o utilizador muda o filtro, atualiza a lista (e corre uma vez ao abrir a página)
filtro.addEventListener('change', filtrar);
filtrar();

// vai buscar o seletor de ordenação
const ordem = document.getElementById('ordem');
// reorganiza os pedidos no ecrã consoante o critério escolhido - data, preço, etapa, etc
function ordenar() {
    // limpa o "-" para saber o nome do campo e troca "estado" por "etapa"
    const campo = ordem.value.replace('-', '').replace('estado', 'etapa');
    // se começar por "-", ordena do maior para o menor (-1); senão, do menor para o maior (1)
    const sentido = ordem.value.startsWith('-') ? -1 : 1;
    const pedidos = Array.from(lista);
    pedidos.sort(function (a,b) {
        const diferenca = Number(a.dataset[campo]) - Number(b.dataset[campo]);
        // em caso de empate, desempata pela data
        return sentido * diferenca || Number(a.dataset.data) - Number(b.dataset.data);
    });
    // move cada cartão para o fim do contentor já pela nova ordem
    for (const artigo of pedidos) artigo.parentNode.appendChild(artigo);
}
// sempre que o utilizador muda a ordenação, reorganiza a lista e corre uma vez ao abrir a pág
ordem.addEventListener('change', ordenar);
ordenar();
