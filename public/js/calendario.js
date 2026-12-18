const diasCalendario = document.querySelectorAll('.dia');
const limpar = document.getElementById('limpar');
let selecionado = '';

function filtrar() {
    const estado = document.querySelector('.filtros input:checked').value;
    let total = 0;
    for (const botao of diasCalendario) {
        botao.setAttribute('aria-pressed', String(botao.dataset.dia === selecionado));
        let n = 0;
        for (const grupo of botao.querySelectorAll('[data-estado]')) {
            grupo.hidden = Boolean(estado && grupo.dataset.estado !== estado);
            if (!grupo.hidden)
                n += Number(grupo.textContent);
        }
        botao.setAttribute('aria-label', 'Dia ' + botao.dataset.dia + ', ' + n + ' pedidos');
    }
    for (const pedido of document.querySelectorAll('.pedido')) {
        const mesmoEstado = !estado || pedido.dataset.estado === estado;
        const mesmoDia = !selecionado || pedido.dataset.numero === selecionado;
        pedido.hidden = !mesmoEstado || !mesmoDia;
        if (!pedido.hidden)
            total++;
    }
    document.getElementById('tituloDia').textContent = (selecionado ? 'Dia ' + selecionado : 'Pedidos do mês') + ' · ' + total;
    limpar.hidden = !selecionado;
    document.getElementById('vazio').hidden = total > 0;
}
for (const botao of diasCalendario) {
    botao.addEventListener('click', function () {
        const dia = botao.dataset.dia;
        selecionado = selecionado === dia ? '' : dia;
        filtrar();
        if (selecionado) document.querySelector('.cabDia').scrollIntoView({ block: 'nearest' });
    });
}
limpar.onclick = () => { selecionado = ''; filtrar(); };
document.querySelector('.filtros').onchange = filtrar;
filtrar();