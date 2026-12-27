// importa outros ficheiros que tratam de validações, segurança e base de dados
const validacao = require('./validacao'); // verifica se os dados estão certos
const { telefoneLimpo } = require('../public/js/validacoes'); // limpa e valida o nº de telefone
const { tokenFormulario } = require('../middleware/pedidos'); // para criar código de segurança no form
const contas = require('../models/utilizador.model'); // procura e altera dados da conta na BD
const gestao = require('../models/gestao.model'); // funções de passwords e sessões

// abre a página para editar o perfil - perfil.ejs
async function mostrar(req, res) {
    // cria um código de segurança (token) para proteger o form
    tokenFormulario(req, 'tokenPerfil');
    // valida se o perfil acabou de ser guardado com sucesso
    const sucesso = req.session.perfilGuardado === true;
    delete req.session.perfilGuardado; // apaga o aviso para não voltar a aparecer se der refresh
    // abre a página de editar perfil e envia os dados atuais da conta
    res.render('utilizadores/perfil', { dados: req.conta, token: req.session.tokenPerfil, erro: '', sucesso });
}
// guarda as alterações que o utilizador fez no seu perfil
async function guardar(req, res, next) {
    const b = req.body || {};
    const token = req.session.tokenPerfil;
    // confirma se o código de segurança do form bate certo (evita pedidos falsos)
    if (!token || b.token !== token)
        return res.status(403).render('erro', { codigo: 403, texto: 'Atualiza a página e volta a tentar.' });
    // garante que é texto e tirar espaços a mais
    function texto(valor) {
        if (typeof valor !== 'string') return '';
        return valor.trim();
    }
    // recolhe o nome, email e telefone que o utilizador escreveu
    const dados = {
        nome: texto(b.nome),
        email: texto(b.email).toLowerCase(),
        telefone: texto(b.telefone)
    };
    // atalho para voltar à mesma pág se houver algum erro
    const erro = (mensagem, estado = 400) => res.status(estado).render('utilizadores/perfil', {
        dados, token, erro: mensagem, sucesso: false
    });
    // verifica se o nome e o email estão corretos
    const problema = validacao.dadosPessoais(dados.nome, dados.email);
    if (problema) return erro(problema);
    // verifica se o nº de telefone tem entre 9 e 12 números
    const telefone = telefoneLimpo(b.telefone ?? '');
    if (telefone === null) return erro('Indica um telefone com 9 a 12 algarismos.');
    dados.telefone = telefone;
    // se o utilizador preencheu uma nova password, confirma se é válida e igual na confirmação
    const nova = b.nova || '';
    if (nova || b.confirmacao) {
        const mensagem = validacao.palavraPasse(nova, b.confirmacao);
        if (mensagem) return erro(mensagem);
    }
    // vai buscar a conta à BD e confirma se a password atual está certa
    const conta = await contas.procurarPorEmail(req.conta.email);
    if (!conta || conta.id_utilizador !== req.conta.id_utilizador ||
        typeof b.atual !== 'string' || !b.atual || !gestao.validar(conta, b.atual))
        return erro('Confirma a tua palavra-passe atual.', 403);
        // ñ deixa escolher uma nova password igual à antiga
    if (nova && nova === b.atual)
        return erro('Escolhe uma palavra-passe diferente da atual e da temporária.');
    try {
        // guarda os novos dados na BD
        const ok = await contas.alterarPerfil(conta.id_utilizador, dados, conta.password_hash, nova);
        if (!ok)
            return erro('A conta foi alterada entretanto. Atualiza a página.', 409);
    }
    catch (e) {
        // erro 23505: já existe outra conta a usar esse email
        if (e.code === '23505')
            return erro('Este email já está associado a outra conta.', 409);
        return next(e);
    }
    // se alterou a password ou o email, invalida sessões antigas por segurança
    const u = req.session.utilizador;
    if (nova || dados.email !== conta.email) {
        gestao.invalidar(conta.id_utilizador);
        u.versao = gestao.versao(conta.id_utilizador);
    }
    // atualiza o nome guardado na sessão e limpa os tokens antigos
    u.nome = dados.nome;
    delete req.session.desativacao;
    delete req.session.tokenPerfil;
    // marca que foi guardado com sucesso e recarrega a pág de editar perfil
    req.session.perfilGuardado = true;
    res.redirect(303, '/conta/editar');
}
// exporta as funções para serem usadas nas rotas
module.exports = { mostrar, guardar };