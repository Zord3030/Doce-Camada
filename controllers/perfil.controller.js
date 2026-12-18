const validacao = require('./validacao');
const { telefoneLimpo } = require('../public/js/validacoes');
const { tokenFormulario } = require('../middleware/pedidos');
const contas = require('../models/utilizador.model');
const gestao = require('../models/gestao.model');

async function mostrar(req, res) {
    req.session.tokenPerfil = tokenFormulario(req, 'tokenPerfil');
    const sucesso = req.session.perfilGuardado === true;
    delete req.session.perfilGuardado;
    res.render('utilizadores/perfil', { dados: req.conta, token: req.session.tokenPerfil, erro: '', sucesso });
}

async function guardar(req, res, next) {
    const b = req.body || {};
    const token = req.session.tokenPerfil;
    if (!token || b.token !== token)
        return res.status(403).render('erro', { codigo: 403, texto: 'Atualiza a página e volta a tentar.' });
    function texto(valor) {
        if (typeof valor !== 'string') return '';
        return valor.trim();
    }
    const dados = {
        nome: texto(b.nome),
        email: texto(b.email).toLowerCase(),
        telefone: texto(b.telefone)
    };
    const erro = (mensagem, estado = 400) => res.status(estado).render('utilizadores/perfil', {
        dados, token, erro: mensagem, sucesso: false
    });
    const problema = validacao.dadosPessoais(dados.nome, dados.email);
    if (problema) return erro(problema);
    const telefone = telefoneLimpo(b.telefone ?? '');
    if (telefone === null) return erro('Indica um telefone com 9 a 12 algarismos.');
    dados.telefone = telefone;
    const nova = b.nova || '';
    if (nova || b.confirmacao) {
        const mensagem = validacao.palavraPasse(nova, b.confirmacao);
        if (mensagem) return erro(mensagem);
    }
    const conta = await contas.procurarPorEmail(req.conta.email);
    if (!conta || conta.id_utilizador !== req.conta.id_utilizador ||
        typeof b.atual !== 'string' || !b.atual || !gestao.validar(conta, b.atual))
        return erro('Confirma a tua palavra-passe atual.', 403);
    if (nova && nova === b.atual)
        return erro('Escolhe uma palavra-passe diferente da atual e da temporária.');
    try {
        const ok = await contas.alterarPerfil(conta.id_utilizador, dados, conta.password_hash, nova);
        if (!ok)
            return erro('A conta foi alterada entretanto. Atualiza a página.', 409);
    }
    catch (e) {
        if (e.code === '23505')
            return erro('Este email já está associado a outra conta.', 409);
        return next(e);
    }
    const u = req.session.utilizador;
    if (nova || dados.email !== conta.email) {
        gestao.invalidar(conta.id_utilizador);
        u.versao = gestao.versao(conta.id_utilizador);
    }
    u.nome = dados.nome;
    delete req.session.desativacao;
    delete req.session.tokenPerfil;
    req.session.perfilGuardado = true;
    res.redirect(303, '/conta/editar');
}

module.exports = { mostrar, guardar };