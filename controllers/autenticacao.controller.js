// importação de ficheiros do projeto que sao uteis
const validacao = require('./validacao'); // verifica se os dados estão corretos
const gestao = require('../models/gestao.model'); // funções de password e de segurança
const utilizadoresModel = require('../models/utilizador.model'); // procurar utilizadores na BD
const { terminarSessao } = require('../middleware/sessao'); // logout, sair da sessão

// pagina de login
function mostrarLogin(req, res) {
    // condiçao, se a sessão já estiver iniciada, envia para a página da conta
    if (req.session.utilizador) {
        return res.redirect('/conta');
    }

    // escolha da mensagem para apresentar no ecrã, conforme o que aconteceu antes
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
    // abre a página de login e envia os dados para o login.ejs
    res.render('utilizadores/login', { email: '', erro: '', mensagem });
}

// faz o login quando o utilizador carrega no botão entrar
async function entrar(req, res, next) {
    try {
        // limpa os espaços no email e passa tudo para letras minúsculas
        const email = String(req.body.email ?? '').trim().toLowerCase();
        const palavraPasse = req.body.palavraPasse;
        // procura pela conta na base de dados através do email inserido
        const conta = await utilizadoresModel.procurarPorEmail(email);
        const versao = conta && gestao.versao(conta.id_utilizador);
        // se a conta não existir, faltar a password ou estiver errada, mostra erro 401 com falha de credenciais de autenticação válidas
        if (!conta || !palavraPasse || !gestao.validar(conta, palavraPasse)) {
            return res.status(401).render('utilizadores/login', {
                email,
                erro: 'Email ou palavra-passe incorretos.',
                mensagem: ''
            });
        }
        // guarda um rascunho do bolo se o utilizador já estivesse a personalizar antes de entrar
        const rascunho = req.session.rascunho;
        // renova a sessão, apaga a antiga e cria uma nova por segurança
        req.session.regenerate(function (erro) {
            if (erro)
                return next(erro);
            // recupera o rascunho se houver
            if (rascunho)
                req.session.rascunho = rascunho;
            // se a password for temporária, o utilizador é obrigado a trocá-la primeiro
            if (gestao.temporaria(conta.password_hash)) {
                req.session.troca = {
                    id: conta.id_utilizador,
                    versao,
                    anterior: conta.password_hash,
                    prazo: Date.now() + 10 * 60 * 1000, // 10 minutos para a trocar, JS trabalha com milisegundos (1000 é 1 segundo, 60*1000 é um minuto x 10 )
                    token: require('node:crypto').randomUUID() // código de segurança gerado e aleatório, único e seguro para troca
                };
                return res.redirect(303, '/alterar-palavra-passe'); // direcionado para trocar a password
            }
            // guarda os dados principais do utilizador na sessão (fica logado)
            req.session.utilizador = {
                id: conta.id_utilizador,
                nome: conta.nome,
                versao,
                perfil: conta.tipo_perfil
            };
            // garante que os dados da sessão ficam guardados no servidor antes de enviar o utilizador para a página seguinte
            req.session.save(function (erro) {
                if (erro)
                    return next(erro);
                // se for admin vai para '/admin', senão vai para '/conta'
                const destino = conta.tipo_perfil === 'admin' ? '/admin' : '/conta';
                // se já tinha um rascunho, volta para a página de criar e personalizar o bolo
                res.redirect(303, rascunho ? '/bolos/novo?retomar=1' : destino);
            });
        });
    }
    catch (erro) {
        // se alguma coisa falhar (base de dados, etc), mostra a página de erro
        next(erro);
    }
}
// logout e envia de volta para a página de login
function sair(req, res, next) {
    terminarSessao(req, res, next, '/login');
}
// mostra a página para trocar a palavra-passe temporária
function mostrarTroca(req, res) {
    // se não houver um pedido de troca de password ativo, envia para o login
    if (!req.session.troca)
        return res.redirect(303, '/login');
    res.render('utilizadores/alterarPasse', { token: req.session.troca.token, erro: '' });
}

// guarda a nova password quando o utilizador submete
async function alterarPasse(req, res, next) {
    const troca = req.session.troca;
    // valida se o pedido é válido usando o código de segurança (token)
    if (!troca || !req.body || req.body.token !== troca.token) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Pedido inválido. Volta a iniciar sessão.' });
    }
    const { nova, confirmacao } = req.body;
    // atalho para voltar à mesma página se houver erro
    const falha = erro => res.status(400).render('utilizadores/alterarPasse', { token: troca.token, erro });
    const erroPasse = validacao.palavraPasse(nova, confirmacao);
    // verifica se a nova password cumpre todos os parametros e se coincide com a confirmação
    if (erroPasse) return falha(erroPasse);
    // tenta atualizar a password na base de dados; se falhar, termina a sessão
    if (!await gestao.concluirTroca(troca.id, troca.anterior, nova)) {
        return terminarSessao(req, res, next, '/login');
    }
    // guarda o rascunho se este existir, renova a sessão e manda para o login com mensagem de sucesso
    const rascunho = req.session.rascunho;
    req.session.regenerate(erro => {
        if (erro)
            return next(erro);
        if (rascunho)
            req.session.rascunho = rascunho;
        res.redirect(303, '/login?estado=alterada');
    });
}

// exportação destas funções para poderem ser usadas nas rotas
module.exports = { mostrarTroca, alterarPasse, mostrarLogin, entrar, sair };