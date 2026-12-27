// vai buscar todos os botoes dos dias do calendario e o botao de limpar
const diasCalendario = document.querySelectorAll('.dia');
const limpar = document.getElementById('limpar');
let selecionado = ''; // guarda o dia que o utilizador escolheu (vazio = mês inteiro)

// filtra os contadores nos dias do calendário e a lista de pedidos abaixo
function filtrar() {
    // vê qual o estado selecionado nos filtros ex: pendente, aceite ...
    const estado = document.querySelector('.filtros input:checked').value;
    let total = 0;

    // atualiza cada botão de dia no calendário
    for (const botao of diasCalendario) {
        botao.setAttribute('aria-pressed', String(botao.dataset.dia === selecionado));
        let n = 0;
        // esconde os contadores de estados que não batem com o filtro e soma os visíveis
        for (const grupo of botao.querySelectorAll('[data-estado]')) {
            grupo.hidden = Boolean(estado && grupo.dataset.estado !== estado);
            if (!grupo.hidden)
                n += Number(grupo.textContent);
        }
        // atualiza a etiqueta de acessibilidade com o total de pedidos daquele dia
        botao.setAttribute('aria-label', 'Dia ' + botao.dataset.dia + ', ' + n + ' pedidos');
    }

    // mostra ou esconde cada pedido da lista consoante o estado e o dia selecionados
    for (const pedido of document.querySelectorAll('.pedido')) {
        const mesmoEstado = !estado || pedido.dataset.estado === estado;
        const mesmoDia = !selecionado || pedido.dataset.numero === selecionado;
        pedido.hidden = !mesmoEstado || !mesmoDia;
        if (!pedido.hidden)
            total++;
    }

    // atualiza o título com o dia ou mês inteiro e o total de pedidos encontrados
    document.getElementById('tituloDia').textContent = (selecionado ? 'Dia ' + selecionado : 'Pedidos do mês') + ' · ' + total;
    limpar.hidden = !selecionado;
    document.getElementById('vazio').hidden = total > 0;
}
// qd o utilizador clica num dia, seleciona-o (ou desmarca se já estiver selecionado)
for (const botao of diasCalendario) {
    botao.addEventListener('click', function () {
        const dia = botao.dataset.dia;
        selecionado = selecionado === dia ? '' : dia;
        filtrar();
        if (selecionado) document.querySelector('.cabDia').scrollIntoView({ block: 'nearest' });
    });
}
// botão para limpar o dia selecionado e voltar a ver o mês inteiro
limpar.onclick = () => { selecionado = ''; filtrar(); };
document.querySelector('.filtros').onchange = filtrar;
// corre a função uma vez logo ao abrir a página para aplicar o estado inicial
filtrar();