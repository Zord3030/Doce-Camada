// As datas recebidas de listarReservas estão no formato DD/MM/AAAA.

module.exports = function calendario(mes, pedidos, agora = new Date()) {
    const hoje = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(agora);
    if (typeof mes !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(mes))
        mes = hoje.slice(0, 7);
    const [ano, m] = mes.split('-').map(Number);
    const data = (deslocamento, dia = 1) => new Date(Date.UTC(ano, m - 1 + deslocamento, dia));
    const iso = d => d.toISOString().slice(0, 7);
    const pedidosMes = [];
    const dias = [];
    const ultimoDia = data(1, 0).getUTCDate();
    for (let numero = 1; numero <= ultimoDia; numero++) {
        const dia = mes + '-' + String(numero).padStart(2, '0');
        dias.push({ numero, hoje: dia === hoje, pedidos: [] });
    }
    for (const p of pedidos) {
        const [dia, mm, aaaa] = p.entrega.split('/');
        if (aaaa + '-' + mm === mes && dias[Number(dia) - 1]) {
            dias[Number(dia) - 1].pedidos.push(p);
            pedidosMes.push(p);
        }
    }
    const titulo = data(0).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return { dias, pedidosMes, mes, titulo, hoje: hoje.slice(0, 7), inicio: (data(0).getUTCDay() + 6) % 7,
        anterior: mes === '1000-01' ? null : iso(data(-1)), seguinte: mes === '9999-12' ? null : iso(data(1)) };
};