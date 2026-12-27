// importa ficheiros que tratam das reservas, IDs e do calendário
const reservas = require('../models/reserva.model'); // funçao para ir buscar e alterar reservas na BD
const { id } = require('../models/operacoes.model'); // limpa/valida o número de ID
const montarCalendario = require('../models/calendario.model'); // para organizar as reservas em calendário

// ve quem está a pedir os dados; se for admin devolve null (para ver tudo), se for cliente devolve o ID dele
function proprietario(req, res) {
    if (res.locals.admin) return null;
    return req.conta.id_utilizador;
}

// vai buscar a lista de reservas e abre a página das reservas - reservas.ejs
async function listar(req, res) {
    const pedidos = await reservas.listarReservas(proprietario(req, res));
    res.render('reservas/reservas', { reservas: pedidos });
}

// vai buscar as reservas, organiza-as por mês e abre a página do calendário - calendario.ejs
async function calendario(req, res) {
    const pedidos = await reservas.listarReservas(proprietario(req, res));
    const dados = montarCalendario(req.query.mes, pedidos);
    res.render('reservas/calendario', dados);
}

// abre a página com os detalhes completos de uma reserva específica - ficha.ejs
async function detalhe(req, res) {
    const r = await reservas.ficha(id(req.params.id), proprietario(req, res));
    res.render('reservas/ficha', { r, ...r.ficha });
}
 // muda o estado de uma reserva 
async function alterar(req, res) {
    const acao = req.body.acao;
    // confirma se a ação pedida é uma das que existem no sistema
    if (!['cancelar', 'confirmar', 'preparar', 'pronto', 'entregar', 'ocultar', 'eliminar'].includes(acao))
        return res.sendStatus(400);
    // se a ação for cancelar, ocultar ou eliminar obriga o utilizador a confirmar com "sim"
    if (['cancelar', 'ocultar', 'eliminar'].includes(acao) && req.body.confirmacao !== 'sim')
        return res.status(400).send('Falta confirmar a operação.');
    // guarda a alteração na BD
    await reservas.alterarReserva(id(req.params.id), acao, proprietario(req, res));
    // escolhe a mensagem de aviso certa consoante a ação que foi realizada anteriormente
    req.session.avisoBolos = {
        preparar: 'Preparação iniciada.', pronto: 'Bolo pronto para levantamento.',
        entregar: 'Entrega registada.', confirmar: 'Pré-reserva aceite.', cancelar: 'Pré-reserva cancelada.',
        ocultar: 'Removida do teu histórico. A administração mantém o registo.',
        eliminar: 'Pré-reserva eliminada definitivamente.'
    }[acao];
    // volta para a página anterior - lista de reservas
    res.redirect(303, res.locals.base);
}
// exporta as funções para serem usadas nas rotas
module.exports = { listar, calendario, detalhe, alterar };