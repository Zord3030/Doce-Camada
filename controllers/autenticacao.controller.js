const validacao = require('./validacao');
const gestao = require('../models/gestao.model');
const utilizadoresModel = require('../models/utilizador.model');
const { terminarSessao, nomeCookie } = require('../middleware/sessao');

function mostrarLogin(req, res) {
    if (req.session.utilizador) {
        return res.redirect('/conta');
    }
    let mensagem = '';
    if (req.query.estado === 'alterada') {
        mensagem = 'Palavra-passe alterada. Entra com a nova palavra-passe.';
    }
    else if (req.query.estado === 'criada') {
        mensagem = 'Conta criada. Já podes iniciar sessão.';
    }
    else if (req.query.estado === 'desativada') {
        mensagem = 'A tua conta foi desativada. Os teus dados continuam guardados.';
    }
    res.render('utilizadores/login', { email: '', erro: '', mensagem });
}

async function entrar(req, res, next) {
    try {
        const email = String(req.body.email ?? '').trim().toLowerCase();
        const palavraPasse = String(req.body.palavraPasse ?? '');
        const conta = await utilizadoresModel.procurarPorEmail(email);
        const versao = conta && gestao.versao(conta.id_utilizador);
        if (!conta || !palavraPasse || !await gestao.validar(conta, palavraPasse) || versao !== gestao.versao(conta.id_utilizador)) {
            return res.status(401).render('utilizadores/login', {
                email,
                erro: 'Email ou palavra-passe incorretos.',
                mensagem: ''
            });
        }
        const rascunho = req.session.rascunho;
        req.session.regenerate(function (erro) {
            if (erro)
                return next(erro);
            if (rascunho)
                req.session.rascunho = rascunho;
            if (gestao.temporaria(conta.password_hash)) {
                req.session.troca = {
                    id: conta.id_utilizador,
                    versao,
                    hash: conta.password_hash,
                    prazo: Date.now() + 10 * 60 * 1000,
                    token: require('node:crypto').randomUUID()
                };
                return res.redirect(303, '/alterar-palavra-passe');
            }
            req.session.utilizador = {
                id: conta.id_utilizador,
                nome: conta.nome,
                versao,
                perfil: conta.tipo_perfil
            };
            req.session.save(function (erro) {
                if (erro)
                    return next(erro);
                const destino = conta.tipo_perfil === 'admin' ? '/admin' : '/conta';
                res.redirect(303, rascunho ? '/bolos/novo?retomar=1' : destino);
            });
        });
    }
    catch (erro) {
        next(erro);
    }
}

function sair(req, res, next) {
    terminarSessao(req, res, next, '/login');
}

function mostrarTroca(req, res) {
    if (!req.session.troca)
        return res.redirect(303, '/login');
    res.render('utilizadores/alterarPasse', { token: req.session.troca.token, erro: '' });
}

async function alterarPasse(req, res, next) {
    const troca = req.session.troca;
    if (!troca || req.body?.token !== troca.token) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Pedido inválido. Volta a iniciar sessão.' });
    }
    const { nova, confirmacao } = req.body;
    const falha = erro => res.status(400).render('utilizadores/alterarPasse', { token: troca.token, erro });
    const erroPasse = validacao.palavraPasse(nova, confirmacao);
    if (erroPasse) return falha(erroPasse);
    if (await gestao.validar({ password_hash: troca.hash }, nova)) {
        return falha('Escolhe uma palavra-passe diferente da temporária.');
    }
    if (!await gestao.concluirTroca(troca.id, troca.hash, nova)) {
        return terminarSessao(req, res, next, '/login');
    }
    const rascunho = req.session.rascunho;
    req.session.regenerate(erro => {
        if (erro)
            return next(erro);
        if (rascunho)
            req.session.rascunho = rascunho;
        res.redirect(303, '/login?estado=alterada');
    });
}

module.exports = { mostrarTroca, alterarPasse, mostrarLogin, entrar, sair };