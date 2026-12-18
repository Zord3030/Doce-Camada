const reservas = require('../models/reserva.model');
const { id } = require('../models/operacoes.model');

const montarCalendario = require('../models/calendario.model');

function proprietario(req, res) {
    if (res.locals.admin) return null;
    return req.conta.id_utilizador;
}

async function listar(req, res) {
    const pedidos = await reservas.listarReservas(proprietario(req, res));
    res.render('reservas/reservas', { reservas: pedidos });
}

async function calendario(req, res) {
    const pedidos = await reservas.listarReservas(proprietario(req, res));
    const dados = montarCalendario(req.query.mes, pedidos);
    res.render('reservas/calendario', dados);
}

async function detalhe(req, res) {
    const r = await reservas.ficha(id(req.params.id), proprietario(req, res));
    res.render('reservas/ficha', { r, ...r.ficha });
}

async function alterar(req, res) {
    const acao = req.body.acao;
    if (!['cancelar', 'confirmar', 'preparar', 'pronto', 'entregar', 'ocultar', 'eliminar'].includes(acao))
        return res.sendStatus(400);
    if (['cancelar', 'ocultar', 'eliminar'].includes(acao) && req.body.confirmacao !== 'sim')
        return res.status(400).send('Falta confirmar a operação.');
    await reservas.alterarReserva(id(req.params.id), acao, proprietario(req, res));
    req.session.avisoBolos = {
        preparar: 'Preparação iniciada.', pronto: 'Bolo pronto para levantamento.',
        entregar: 'Entrega registada.', confirmar: 'Pré-reserva aceite.', cancelar: 'Pré-reserva cancelada.',
        ocultar: 'Removida do teu histórico. A administração mantém o registo.',
        eliminar: 'Pré-reserva eliminada definitivamente.'
    }[acao];
    res.redirect(303, res.locals.base);
}

module.exports = { listar, calendario, detalhe, alterar };