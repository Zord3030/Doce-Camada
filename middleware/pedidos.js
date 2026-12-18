const { randomUUID } = require('node:crypto');

// Cada formulário conserva o seu código durante a sessão.
function tokenFormulario(req, nome) {
    if (!req.session[nome]) req.session[nome] = randomUUID();
    return req.session[nome];
}

function preparar(req, res, next) {
    res.locals.token = tokenFormulario(req, 'tokenBolos');
    res.locals.aviso = req.session.avisoBolos || '';
    delete req.session.avisoBolos;
    next();
}

function validar(req, res, next) {
    if (!req.session.tokenBolos || !req.body || req.body.token !== req.session.tokenBolos)
        return res.status(403).render('erro', { codigo: 403, texto: 'Sessão inválida. Atualiza a página e tenta novamente.' });
    next();
}

function formularios(req, res, next) {
    res.locals.chave = tokenFormulario(req, 'chave');
    if (req.method === 'POST' && (!req.body || req.body.chave !== req.session.chave)) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Atualiza a página e volta a enviar o formulário.', voltar: '/' });
    }
    next();
}

function contextoAdmin(req, res, next) {
    res.locals.admin = true;
    res.locals.base = '/admin/reservas';
    next();
}

module.exports = { tokenFormulario, preparar, validar, formularios, contextoAdmin };