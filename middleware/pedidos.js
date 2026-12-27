// importa a ferramenta que gera códigos aleatórios de segurança
const { randomUUID } = require('node:crypto');

// Cada formulário conserva o seu código durante a sessão.
// cria um código de segurança/token e guarda-o na sessão, se ainda não existir
function tokenFormulario(req, nome) {
    if (!req.session[nome]) req.session[nome] = randomUUID();
    return req.session[nome];
}
// prepara o código de segurança antes de abrir as páginas de bolos
function preparar(req, res, next) {
    // entrega o código 'tokenBolos' à pág para ser usado nos formulários
    res.locals.token = tokenFormulario(req, 'tokenBolos');
    // passa a mensagem de aviso para a pág e apaga-a logo da sessão (para não repetir ao dar F5)
    res.locals.aviso = req.session.avisoBolos || '';
    delete req.session.avisoBolos;
    next(); // continua para o próximo passo
}
// valida se o formulário enviado tem o código de segurança certo, evitando envios falsos
function validar(req, res, next) {
    if (!req.session.tokenBolos || !req.body || req.body.token !== req.session.tokenBolos)
        return res.status(403).render('erro', { codigo: 403, texto: 'Sessão inválida. Atualiza a página e tenta novamente.' });
    next(); // se o código bater certo, deixa continuar
}
// protege os formulários do site com uma "chave" secreta em cada envio (POST)
function formularios(req, res, next) {
    // cria e entrega a chave à página
    res.locals.chave = tokenFormulario(req, 'chave');
    // se o utilizador estiver a enviar um formulário (POST), confirma se a chave bate certo
    if (req.method === 'POST' && (!req.body || req.body.chave !== req.session.chave)) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Atualiza a página e volta a enviar o formulário.', voltar: '/' });
    }
    next();
}
// marca que quem está a usar a página é o admin e define o caminho base das reservas do admin
function contextoAdmin(req, res, next) {
    res.locals.admin = true;
    res.locals.base = '/admin/reservas';
    next();
}
// exporta estas funçoes para poderem ser usadas noutros ficheiros
module.exports = { tokenFormulario, preparar, validar, formularios, contextoAdmin };