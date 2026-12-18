const validacao = require('./validacao');
const { randomUUID } = require('node:crypto');
const utilizadoresModel = require('../models/utilizador.model');
const auth = require('../middleware/sessao');
const esperaMs = 15000;

function mostrarRegisto(req, res) {
    if (req.session.utilizador) {
        return res.redirect('/conta');
    }
    res.render('utilizadores/registo', { nome: '', email: '', erro: '' });
}

async function registar(req, res, next) {
    if (req.session.utilizador) {
        return res.redirect(303, '/conta');
    }
    const campos = req.body;
    const nome = typeof campos.nome === 'string' ? campos.nome.trim() : '';
    const email = typeof campos.email === 'string' ? campos.email.trim().toLowerCase() : '';
    function mostrarErro(estado, erro) {
        return res.status(estado).render('utilizadores/registo', { nome, email, erro });
    }
    const erro = validacao.dadosPessoais(nome, email) ||
        validacao.palavraPasse(campos.palavraPasse, campos.confirmacao);
    if (erro) return mostrarErro(400, erro);

    try {
        await utilizadoresModel.criarCliente(nome, email, campos.palavraPasse);
        res.redirect(303, '/login?estado=criada');
    }
    catch (erro) {
        if (erro.code === '23505') {
            return mostrarErro(409, 'Já existe uma conta com esse email.');
        }
        next(erro);
    }
}

function mostrarConta(req, res, opcoes = {}) {
    const pedido = req.session.desativacao;
    const restanteMs = pedido
        ? Math.max(0, pedido.disponivelEm - Date.now())
        : 0;
    res.status(opcoes.estado ?? 200).render('utilizadores/conta', {
        conta: req.conta,
        erro: opcoes.erro ?? '',
        mostrarAviso: opcoes.mostrarAviso ?? false,
        pedido,
        restanteMs
    });
}

function abrirConta(req, res) {
    mostrarConta(req, res);
}

function confirmarEmail(req, res) {
    if (req.conta.tipo_perfil !== 'cliente') {
        return res.status(403).render('erro', { codigo: 403, texto: 'Esta opção está disponível para contas de cliente.' });
    }
    const email = String(req.body.email ?? '').trim().toLowerCase();
    if (email !== req.conta.email.toLowerCase()) {
        delete req.session.desativacao;
        return mostrarConta(req, res, {
            estado: 400,
            mostrarAviso: true,
            erro: 'O email introduzido não corresponde ao da tua conta.'
        });
    }
    req.session.desativacao = {
        id: req.conta.id_utilizador,
        email: req.conta.email,
        disponivelEm: Date.now() + esperaMs,
        token: randomUUID()
    };
    res.redirect(303, '/conta');
}

function cancelarDesativacao(req, res) {
    delete req.session.desativacao;
    res.redirect(303, '/conta');
}

async function desativarConta(req, res, next) {
    try {
        const pedido = req.session.desativacao;
        if (req.conta.tipo_perfil !== 'cliente' ||
            !pedido ||
            pedido.id !== req.conta.id_utilizador ||
            pedido.email !== req.conta.email ||
            pedido.token !== req.body.token) {
            return mostrarConta(req, res, {
                estado: 403,
                mostrarAviso: true,
                erro: 'Volta a confirmar o teu email antes de desativar a conta.'
            });
        }
        if (Date.now() < pedido.disponivelEm) {
            return mostrarConta(req, res, {
                estado: 409,
                erro: 'Aguarda até terminar a contagem.'
            });
        }
        const desativados = await utilizadoresModel.desativarCliente(pedido.id, pedido.email);
        if (desativados === 0) {
            delete req.session.desativacao;
            return res.redirect(303, '/conta');
        }
        auth.terminarSessao(req, res, next, '/login?estado=desativada');
    }
    catch (erro) {
        next(erro);
    }
}

module.exports = {
    mostrarRegisto,
    registar,
    abrirConta,
    confirmarEmail,
    cancelarDesativacao,
    desativarConta
};