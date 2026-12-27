// As datas recebidas de listarReservas estão no formato DD/MM/AAAA.
// importa a função que verifica se um texto só tem números
const { algarismos } = require('../public/js/validacoes');

// verifica se o mês está escrito no formato pretendido 
function mesValido(mes) {
    if (typeof mes !== 'string' || mes.length !== 7 || mes[4] !== '-') return false;
    const ano = mes.slice(0, 4);
    const numero = mes.slice(5);
    // confirma se o ano é pelo menos 1000 e o mês está entre 01 e 12
    return algarismos(ano) && Number(ano) >= 1000 && algarismos(numero)
        && Number(numero) >= 1 && Number(numero) <= 12;
}
// monta os dados todos para desenhar o calendário de um mês
module.exports = function calendario(mes, pedidos, agora = new Date()) {
    // descobre a data de hoje no fuso horário de Lisboa com formato AAAA-MM-DD
    const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(agora);
    // se não for passado um mês válido, usa o mês atual
    if (!mesValido(mes)) mes = hoje.slice(0, 7);
    const ano = Number(mes.slice(0, 4));
    const m = Number(mes.slice(5));
    // atalho para criar datas sem problemas de fuso horário
    function data(deslocamento, dia = 1) {
        return new Date(Date.UTC(ano, m - 1 + deslocamento, dia));
    }
    // converte uma data para o formato "AAAA-MM"
    function iso(dia) {
        return dia.toISOString().slice(0, 7);
    }
    const pedidosMes = [];
    const dias = [];
    // descobre quantos dias tem este mês (28, 29, 30 ou 31)
    const ultimoDia = data(1, 0).getUTCDate();
    // cria a lista com todos os dias do mês (1 até ao último dia)
    for (let numero = 1; numero <= ultimoDia; numero++) {
        const dia = mes + '-' + String(numero).padStart(2, '0');
        dias.push({ numero, hoje: dia === hoje, pedidos: [] });
    }
    // percorre todas as reservas e mete cada uma no dia certo do calendário
    for (const p of pedidos) {
        const [dia, mm, aaaa] = p.entrega.split('/');
        if (aaaa + '-' + mm === mes && dias[Number(dia) - 1]) {
            dias[Number(dia) - 1].pedidos.push(p);
            pedidosMes.push(p);
        }
    }
    // cria o título do mês em português ( janeiro, fevereiro, março, etc)
    const titulo = data(0).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    // devolve tudo pronto para a página do calendário desenhar a grelha e os botões de mês anterior/seguinte
    return { dias, pedidosMes, mes, titulo, hoje: hoje.slice(0, 7), inicio: (data(0).getUTCDay() + 6) % 7,
        anterior: mes === '1000-01' ? null : iso(data(-1)), seguinte: mes === '9999-12' ? null : iso(data(1)) };
};
// Dia da semana em que o mês começa (0 = Segunda; 1 = Terça; etc)