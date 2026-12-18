const componentesModel = require('../models/componente.model');
const { precoValido } = require('./validacao');
const categorias = [
    { valor: 'massa', titulo: 'Massas das camadas' },
    { valor: 'recheio', titulo: 'Recheios das camadas' },
    { valor: 'cobertura', titulo: 'Coberturas' },
    { valor: 'decoracao', titulo: 'Decorações' }
];
const mensagens = {
    criado: 'Componente adicionado.',
    atualizado: 'Alterações guardadas.',
    apagado: 'Componente apagado da base de dados.'
};

async function renderizarPagina(res, estado, mensagem, erro = false) {
    const componentes = await componentesModel.listarComponentesAdmin();
    return res.status(estado).render('admin/componentes', {
        categorias,
        componentes,
        mensagem,
        erro
    });
}

async function mostrarPagina(req, res, next) {
    try {
        const acao = req.query.acao;
        const mensagem = Object.hasOwn(mensagens, acao) ? mensagens[acao] : '';
        await renderizarPagina(res, 200, mensagem);
    }
    catch (erro) {
        next(erro);
    }
}

function lerCampos(body) {
    const nome = String(body.nome ?? '').trim();
    const preco = String(body.preco ?? '').trim().replace(',', '.');
    return { nome, preco };
}

function validarCampos(nome, preco) {
    if (!nome) {
        return 'Escreve o nome do componente.';
    }
    if (nome.length > 100) return 'O nome pode ter até 100 caracteres.';
    if (!precoValido(preco)) {
        return 'Indica um preço entre 0 e 999999,99, com até duas casas decimais.';
    }
    return '';
}

function lerId(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
    return id;
}

async function tratarErro(erro, res, next) {
    try {
        if (erro.code === '23505') {
            return await renderizarPagina(res, 409, 'Já existe um componente com esse nome nesta categoria.', true);
        }
        if (erro.code === '23503') {
            return await renderizarPagina(res, 409, 'A base de dados impediu a operação porque o componente está associado a outro registo.', true);
        }
        next(erro);
    }
    catch (erroPagina) {
        next(erroPagina);
    }
}

async function adicionarComponente(req, res, next) {
    try {
        const { nome, preco } = lerCampos(req.body);
        const categoria = req.body.categoria;
        const mensagem = validarCampos(nome, preco);
        if (mensagem) {
            return await renderizarPagina(res, 400, mensagem, true);
        }
        let existe = false;
        for (const item of categorias) {
            if (item.valor === categoria) existe = true;
        }
        if (!existe) {
            return await renderizarPagina(res, 400, 'Categoria inválida.', true);
        }
        await componentesModel.criarComponente(nome, categoria, preco);
        res.redirect(303, '/admin?acao=criado');
    }
    catch (erro) {
        await tratarErro(erro, res, next);
    }
}

async function guardarAlteracoes(req, res, next) {
    try {
        const id = lerId(req);
        const { nome, preco } = lerCampos(req.body);
        const ativo = req.body.ativo === 'on';
        const mensagem = validarCampos(nome, preco);
        if (!id || mensagem) {
            return await renderizarPagina(res, 400, mensagem || 'Identificador inválido.', true);
        }
        const alterados = await componentesModel.atualizarComponente(id, nome, preco, ativo);
        if (alterados === 0) {
            return res.status(404).render('erro', { codigo: 404, texto: 'Componente não encontrado.' });
        }
        res.redirect(303, '/admin?acao=atualizado');
    }
    catch (erro) {
        await tratarErro(erro, res, next);
    }
}

async function apagarComponente(req, res, next) {
    try {
        const id = lerId(req);
        if (!id) {
            return await renderizarPagina(res, 400, 'Identificador inválido.', true);
        }
        const apagados = await componentesModel.apagarComponente(id);
        if (apagados === 0) {
            return res.status(404).render('erro', { codigo: 404, texto: 'Componente não encontrado.' });
        }
        res.redirect(303, '/admin?acao=apagado');
    }
    catch (erro) {
        await tratarErro(erro, res, next);
    }
}

module.exports = {
    mostrarPagina,
    adicionarComponente,
    guardarAlteracoes,
    apagarComponente
};

function redirecionar(req, res) {
    res.redirect('/admin');
}

module.exports.redirecionar = redirecionar;