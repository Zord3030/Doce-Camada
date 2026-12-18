const { randomUUID } = require('node:crypto');

function preparar(req, res, next) {
    if (!req.session.tokenBolos) req.session.tokenBolos = randomUUID();
    res.locals.token = req.session.tokenBolos;
    res.locals.aviso = req.session.avisoBolos || '';
    delete req.session.avisoBolos;
    next();
}

function validar(req, res, next) {
    if (!req.session.tokenBolos || req.body?.token !== req.session.tokenBolos)
        return res.status(403).render('erro', { codigo: 403, texto: 'Sessão inválida. Atualiza a página e tenta novamente.' });
    next();
}

function formularios(req, res, next) {
    if (!req.session.chave)
        req.session.chave = randomUUID();
    res.locals.chave = req.session.chave;
    if (req.method === 'POST' && req.body?.chave !== req.session.chave) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Atualiza a página e volta a enviar o formulário.', voltar: '/' });
    }
    next();
}

function contextoAdmin(req, res, next) {
    res.locals.admin = true;
    res.locals.base = '/admin/reservas';
    next();
}

module.exports = { preparar, validar, formularios, contextoAdmin };