const gestao = require('../models/gestao.model');
const utilizadoresModel = require('../models/utilizador.model');
const nomeCookie = 'docecamada.sid';

async function verificarSessao(req, res, next) {
    const troca = req.session.troca;
    if (troca) {
        res.set('Cache-Control', 'no-store');
        if (Date.now() >= troca.prazo || gestao.versao(troca.id) !== troca.versao) {
            return terminarSessao(req, res, next, '/login');
        }
        if (req.path !== '/alterar-palavra-passe' && req.path !== '/logout') {
            return res.redirect(303, '/alterar-palavra-passe');
        }
    }
    if (!req.session.utilizador)
        return next();
    try {
        req.conta = await utilizadoresModel.procurarPorId(req.session.utilizador.id);
        if (!req.conta || gestao.versao(req.conta.id_utilizador) !== req.session.utilizador.versao)
            return terminarSessao(req, res, next, '/login');
        next();
    }
    catch (erro) {
        next(erro);
    }
}

async function exigirConta(req, res, next) {
    try {
        const utilizador = req.session.utilizador;
        if (!utilizador) {
            return res.redirect(303, '/login');
        }
        const conta = req.conta || await utilizadoresModel.procurarPorId(utilizador.id);
        if (!conta) {
            return terminarSessao(req, res, next, '/login');
        }
        req.conta = conta;
        next();
    }
    catch (erro) {
        next(erro);
    }
}

function exigirAdmin(req, res, next) {
    if (req.conta.tipo_perfil !== 'admin') {
        return res.status(403).render('erro', { codigo: 403, texto: 'Acesso reservado à administração.' });
    }
    next();
}

function terminarSessao(req, res, next, destino) {
    req.session.destroy(function (erro) {
        if (erro)
            return next(erro);
        res.clearCookie(nomeCookie, { path: '/' });
        res.redirect(303, destino);
    });
}

module.exports = { nomeCookie, verificarSessao, exigirConta, exigirAdmin, terminarSessao };
