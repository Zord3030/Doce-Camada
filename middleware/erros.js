// ligar um nome simples ao número do erro (código HTTP)
const estados = { invalido: 400, proibido: 403, inexistente: 404, conflito: 409 };

// qd alguém tenta abrir uma página que não existe, mostra a página de erro 404
function naoEncontrado(req, res) {
    res.status(404).render('erro', { codigo: 404, texto: 'Confirma o endereço ou volta ao início.' });
}

// função geral que apanha e trata os erros que acontecem no site
function tratar(erro, req, res, next) {
    // se o site já começou a enviar uma resposta ao utilizador, passa o erro para o próximo sistema tratar
    if (res.headersSent)
        return next(erro);
    // descobre qual é o número do erro; se não reconhecer, usa 500 (erro interno do servidor)
    const codigo = estados[erro.motivo] || (erro.status >= 400 && erro.status < 500 ? erro.status : 500);
    // mensagem padrão para exibir ao utilizador
    let texto = 'Não foi possível concluir o pedido.';
    // se for um erro conhecido da lista acima, usa a mensagem específica desse erro
    if (estados[erro.motivo])
        texto = erro.message;
    // se for um erro grave (500), escreve o detalhe na consola do VSCode para vermos
    if (codigo === 500)
        console.error('Erro interno:', erro.code || erro.name);
    // se for erro 403, 404 ou 500, abre a página geral de erro - erro.ejs
    if ([403,404,500].includes(codigo))
        return res.status(codigo).render('erro', { codigo, texto });
    // em outros erros (ex: 400 ou 409), mostra uma página de aviso com botão para voltar
    res.status(codigo).render('bolos/aviso', { texto, voltar: res.locals.admin ? '/admin' : '/' });
}
// exporta estas funções para poderem ser usadas no ficheiro principal do servidor
module.exports = { naoEncontrado, tratar };
