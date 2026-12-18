const { randomBytes } = require('node:crypto');
const gestao = require('../models/gestao.model');
const mensagens = {
    reativar: 'Conta reativada.', desativar: 'Conta desativada.',
    repor: 'Palavra-passe reposta. O cliente terá de a alterar ao entrar.', erro: 'Não foi possível aplicar a alteração.'
};

async function listar(req, res) {
    req.session.tokenGestao ??= randomBytes(24).toString('hex');
    const aviso = req.session.avisoGestao;
    delete req.session.avisoGestao;
    res.render('admin/utilizadores', { todos: await gestao.listar(), token: req.session.tokenGestao, aviso });
}

async function alterar(req, res) {
    const id = Number(req.params.id);
    const { acao, token } = req.body;
    if (!req.session.tokenGestao || token !== req.session.tokenGestao ||
        !Number.isInteger(id) || id < 1 || id > 2147483647 || id === req.conta.id_utilizador ||
        !['desativar', 'reativar', 'repor'].includes(acao)) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Pedido inválido. Volta à gestão de utilizadores.' });
    }
    if (acao === 'repor' && !process.env.PALAVRA_PASSE_PADRAO?.trim()) {
        req.session.avisoGestao = 'Define PALAVRA_PASSE_PADRAO no .env e reinicia o servidor.';
        return res.redirect(303, '/admin/utilizadores');
    }
    const resultado = await gestao.alterar(id, acao);
    req.session.avisoGestao = resultado ? mensagens[acao] + ' ' + resultado.email : mensagens.erro;
    res.redirect(303, '/admin/utilizadores');
}

module.exports = { listar, alterar };
