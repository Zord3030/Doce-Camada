// importa outros ficheiros que tratam de validações, BD e sessões
const validacao = require('./validacao'); // verifica se os dados estão corretos
const { randomUUID } = require('node:crypto'); // cria um código de segurança aleatório
const utilizadoresModel = require('../models/utilizador.model'); // cria e desativa utilizadores na BD
const auth = require('../middleware/sessao'); // para fechar a sessão (logout)
const esperaMs = 15000; // tempo de espera obrigatório de 15 seg antes de deixar desativar a conta

// abre a pág pra criar uma conta nova - registo.ejs
function mostrarRegisto(req, res) {
    // se já estiver com sessão iniciada, manda logo pra a pág da conta
    if (req.session.utilizador) {
        return res.redirect('/conta');
    }
    res.render('utilizadores/registo', { nome: '', email: '', erro: '' });
}

// cria uma nova conta de cliente qd o utilizador submete o form de registo
async function registar(req, res, next) {
    // se já estiver logado, manda para a conta
    if (req.session.utilizador) {
        return res.redirect(303, '/conta');
    }
    const campos = req.body;
    // limpaespaço a mais no nome e email e parra o email pra minusculas
    const nome = typeof campos.nome === 'string' ? campos.nome.trim() : '';
    const email = typeof campos.email === 'string' ? campos.email.trim().toLowerCase() : '';
    // atalho pra voltar a mostrar a pág de registo com uma mensagem de erro
    function mostrarErro(estado, erro) {
        return res.status(estado).render('utilizadores/registo', { nome, email, erro });
    }
    // verifica se o nome, email e a password estão conforme os requisitos
    const erro = validacao.dadosPessoais(nome, email) ||
        validacao.palavraPasse(campos.palavraPasse, campos.confirmacao);
    if (erro) return mostrarErro(400, erro);

    try {
        // guarda o novo cliente na BD e manda para o login
        await utilizadoresModel.criarCliente(nome, email, campos.palavraPasse);
        res.redirect(303, '/login?estado=criada');
    }
    catch (erro) {
        // erro 23505: já existe uma conta com esse email na BD
        if (erro.code === '23505') {
            return mostrarErro(409, 'Já existe uma conta com esse email.');
        }
        next(erro);
    }
}

// abre a página da conta do utilizador (conta.ejs) e calcula se há contagem decrescente pra desativar
function mostrarConta(req, res, opcoes = {}) {
    const pedido = req.session.desativacao;
    // calcula qts milissegundos faltam pra terminar a espera de 15 seg
    const restanteMs = pedido
        ? Math.max(0, pedido.disponivelEm - Date.now())
        : 0;
    res.status(opcoes.estado ?? 200).render('utilizadores/conta', {
        conta: req.conta,
        erro: opcoes.erro ?? '',
        mostrarAviso: opcoes.mostrarAviso ?? false,
        pedido,
        restanteMs
    });
}

// atalho para abrir a página da conta
function abrirConta(req, res) {
    mostrarConta(req, res);
}

// 1º passo para desativar a conta: confirma se o email escrito é igual ao da conta
function confirmarEmail(req, res) {
    // só os clientes podem desativar a conta (admins ñ podem)
    if (req.conta.tipo_perfil !== 'cliente') {
        return res.status(403).render('erro', { codigo: 403, texto: 'Esta opção está disponível para contas de cliente.' });
    }
    const email = String(req.body.email ?? '').trim().toLowerCase();
    // se o email ñ coincidir, não estiver certo, cancela o pedido e dá o aviso
    if (email !== req.conta.email.toLowerCase()) {
        delete req.session.desativacao;
        return mostrarConta(req, res, {
            estado: 400,
            mostrarAviso: true,
            erro: 'O email introduzido não corresponde ao da tua conta.'
        });
    }
    // guarda o pedido de desativação na sessão com a hora em que pode concluir e um código de segurança
    req.session.desativacao = {
        id: req.conta.id_utilizador,
        email: req.conta.email,
        disponivelEm: Date.now() + esperaMs,
        token: randomUUID()
    };
    res.redirect(303, '/conta');
}

// cancela o pedido de desativação da conta e volta para a pág da conta
function cancelarDesativacao(req, res) {
    delete req.session.desativacao;
    res.redirect(303, '/conta');
}

// passo final desativa msm a conta na BD e faz logout
async function desativarConta(req, res, next) {
    try {
        const pedido = req.session.desativacao;
        // confirma se é cliente, se o pedido existe e se o código de segurança (token) corresponde
        if (req.conta.tipo_perfil !== 'cliente' ||
            !pedido ||
            pedido.id !== req.conta.id_utilizador ||
            pedido.email !== req.conta.email ||
            pedido.token !== req.body.token) {
            return mostrarConta(req, res, {
                estado: 403,
                mostrarAviso: true,
                erro: 'Volta a confirmar o teu email antes de desativar a conta.'
            });
        }
        // ñ deixa desativar se ainda ñ passaram os 15 seg de espera
        if (Date.now() < pedido.disponivelEm) {
            return mostrarConta(req, res, {
                estado: 409,
                erro: 'Aguarda até terminar a contagem.'
            });
        }
        // desativa a conta na BD
        const desativados = await utilizadoresModel.desativarCliente(pedido.id, pedido.email);
        if (desativados === 0) {
            delete req.session.desativacao;
            return res.redirect(303, '/conta');
        }
        // termina a sessão com logout e manda para o login com aviso de conta desativada
        auth.terminarSessao(req, res, next, '/login?estado=desativada');
    }
    catch (erro) {
        next(erro);
    }
}

// exportas as funções pra poderem ser usadas nas rotas 
module.exports = {
    mostrarRegisto,
    registar,
    abrirConta,
    confirmarEmail,
    cancelarDesativacao,
    desativarConta
};