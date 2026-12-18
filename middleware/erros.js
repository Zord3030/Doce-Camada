const estados = { invalido: 400, proibido: 403, inexistente: 404, conflito: 409 };

function naoEncontrado(req, res) {
    res.status(404).render('erro', { codigo: 404, texto: 'Confirma o endereço ou volta ao início.' });
}

function tratar(erro, req, res, next) {
    if (res.headersSent)
        return next(erro);
    const codigo = estados[erro.motivo] || (erro.status >= 400 && erro.status < 500 ? erro.status : 500);
    let texto = 'Não foi possível concluir o pedido.';
    if (estados[erro.motivo])
        texto = erro.message;
    if (codigo === 500)
        console.error('Erro interno:', erro.code || erro.name);
    if ([403,404,500].includes(codigo))
        return res.status(codigo).render('erro', { codigo, texto });
    res.status(codigo).render('bolos/aviso', { texto, voltar: res.locals.admin ? '/admin' : '/' });
}

module.exports = { naoEncontrado, tratar };
