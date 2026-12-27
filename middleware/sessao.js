// importa outros ficheiros que tratam da segurança e de procurar utilizadores na BD
const gestao = require('../models/gestao.model');
const utilizadoresModel = require('../models/utilizador.model');
// nome do cookie que identifica a sessão do utilizador
const nomeCookie = 'docecamada.sid';

// verifica em todas as pág se o utilizador tem sessão iniciada e se a conta ainda é válida
async function verificarSessao(req, res, next) {
    // verifica se o utilizador está obrigado a trocar uma password temporária
    const troca = req.session.troca;
    if (troca) {
        // impede que o browser guarde esta página em memória por segurança
        res.set('Cache-Control', 'no-store');
        // se passou o prazo de 10 min ou a conta foi alterada, termina a sessão
        if (Date.now() >= troca.prazo || gestao.versao(troca.id) !== troca.versao) {
            return terminarSessao(req, res, next, '/login');
        }
        // enquanto não trocar a password, não deixa ir para mais nenhuma página, só trocar password ou sair
        if (req.path !== '/alterar-palavra-passe' && req.path !== '/logout') {
            return res.redirect(303, '/alterar-palavra-passe');
        }
    }
    // se o utilizador não estiver logado, deixa continuar normalmente enquanto visitante
    if (!req.session.utilizador)
        return next();
    try {
        // vai à BD buscar os dados atualizados da conta
        req.conta = await utilizadoresModel.procurarPorId(req.session.utilizador.id);
        // se a conta deixou de existir ou a versão mudou ex: alteração da password, faz logout
        if (!req.conta || gestao.versao(req.conta.id_utilizador) !== req.session.utilizador.versao)
            return terminarSessao(req, res, next, '/login');
        next(); // está tudo bem, segue para a página pedida
    }
    catch (erro) {
        next(erro);
    }
}

// verificarSessao já procurou a conta ativa antes das rotas.
// bloqueia o acesso se o utilizador não tiver sessão iniciada (manda para o login)
function exigirConta(req, res, next) {
    if (!req.session.utilizador || !req.conta)
        return res.redirect(303, '/login');
    next();
}
// bloqueia o acesso se o utilizador não for admin
function exigirAdmin(req, res, next) {
    if (req.conta.tipo_perfil !== 'admin') {
        return res.status(403).render('erro', { codigo: 403, texto: 'Acesso reservado à administração.' });
    }
    next();
}
// apaga a sessão no servidor, limpa o cookie no browser e redireciona para outra página
function terminarSessao(req, res, next, destino) {
    req.session.destroy(function (erro) {
        if (erro)
            return next(erro);
        res.clearCookie(nomeCookie, { path: '/' });
        res.redirect(303, destino);
    });
}
// exporta estas funções e o nome do cookie para poderem ser usados em outros ficheiros
module.exports = { nomeCookie, verificarSessao, exigirConta, exigirAdmin, terminarSessao };