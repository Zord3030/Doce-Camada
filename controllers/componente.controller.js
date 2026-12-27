const componentesModel = require('../models/componente.model'); //importa o ficheiro que mexe nos ingredientes (componentes) na BD
const { precoValido } = require('./validacao'); // importa a função que verifica se o preço está bem escrito
// lista das categorias que aparecem na pág e o nome de cada uma
const categorias = [
    { valor: 'massa', titulo: 'Massas das camadas' },
    { valor: 'recheio', titulo: 'Recheios das camadas' },
    { valor: 'cobertura', titulo: 'Coberturas' },
    { valor: 'decoracao', titulo: 'Decorações' }
];
// mensagens de sucesso para mostrar ao admin conforme o que acabou de fazer
const mensagens = {
    criado: 'Componente adicionado.',
    atualizado: 'Alterações guardadas.',
    apagado: 'Componente apagado da base de dados.'
};

// vai buscar todos os ingredientes à base de dados e abre a pág do admin (componentes.ejs)
async function renderizarPagina(res, estado, mensagem, erro = false) {
    const componentes = await componentesModel.listarComponentesAdmin();
    return res.status(estado).render('admin/componentes', {
        categorias,
        componentes,
        mensagem,
        erro
    });
}

// abre a pág principal de gestão de ingredientes do admin
async function mostrarPagina(req, res, next) {
    try {
        // consulta no url se há alguma ação pra mostrar a mensagem certa
        const acao = req.query.acao;
        const mensagem = Object.hasOwn(mensagens, acao) ? mensagens[acao] : '';
        await renderizarPagina(res, 200, mensagem);
    }
    catch (erro) {
        next(erro);
    }
}

// tira os espaços a mais do nome e troca vírgulas por pontos no preço, para o computador perceber
function lerCampos(body) {
    const nome = String(body.nome ?? '').trim();
    const preco = String(body.preco ?? '').trim().replace(',', '.');
    return { nome, preco };
}

// verifica se o nome ñ está vazio, ñ é grande dmais e se o preço é valido
function validarCampos(nome, preco) {
    if (!nome) {
        return 'Escreve o nome do componente.';
    }
    if (nome.length > 100) return 'O nome pode ter até 100 caracteres.';
    if (!precoValido(preco)) {
        return 'Indica um preço entre 0 e 999999,99, com até duas casas decimais.';
    }
    return ''; // se ñ houver erro, devolve texto vazio
}

// transforma o ID do url em um número e confirma o que é nº inteiro válido
function lerId(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;
    return id;
}

// transforma erros da BD em mensagens fáceis de perceber p/ admin
async function tratarErro(erro, res, next) {
    try {
        // 23505 ja existe um ingrediente igual nessa categoria
        if (erro.code === '23505') {
            return await renderizarPagina(res, 409, 'Já existe um componente com esse nome nesta categoria.', true);
        }
        // 23503 o ingrediente ñ pode ser apagado pq já está a ser usado em 1 bolo
        if (erro.code === '23503') {
            return await renderizarPagina(res, 409, 'A base de dados impediu a operação porque o componente está associado a outro registo.', true);
        }
        next(erro);
    }
    catch (erroPagina) {
        next(erroPagina);
    }
}

// adiciona um novo ingrediente na BD
async function adicionarComponente(req, res, next) {
    try {
        const { nome, preco } = lerCampos(req.body);
        const categoria = req.body.categoria;
        // se o nome ou o preço estiverem errados, mostra a mensagem de erro na pág
        const mensagem = validarCampos(nome, preco);
        if (mensagem) {
            return await renderizarPagina(res, 400, mensagem, true);
        }
        // confirma se a categoria escolhida existe na lista de categorias a cima
        let existe = false;
        for (const item of categorias) {
            if (item.valor === categoria) existe = true;
        }
        if (!existe) {
            return await renderizarPagina(res, 400, 'Categoria inválida.', true);
        }
        // cria o ingrediente na BD e recarrega a pág com mensagem de sucesso
        await componentesModel.criarComponente(nome, categoria, preco);
        res.redirect(303, '/admin?acao=criado');
    }
    catch (erro) {
        await tratarErro(erro, res, next);
    }
}

// guarda alterações (nome, preço ou se está disponível) de um ingrediente que já existe
async function guardarAlteracoes(req, res, next) {
    try {
        const id = lerId(req);
        const { nome, preco } = lerCampos(req.body);
        // a checkbox HTML envia "on" qd está marcada
        const ativo = req.body.ativo === 'on';
        const mensagem = validarCampos(nome, preco);
        if (!id || mensagem) {
            return await renderizarPagina(res, 400, mensagem || 'Identificador inválido.', true);
        }
        // att na BD; se ñ encontrar nada (0), mostra erro 404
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
// apaga ingrediente da base de dados
async function apagarComponente(req, res, next) {
    try {
        const id = lerId(req);
        if (!id) {
            return await renderizarPagina(res, 400, 'Identificador inválido.', true);
        }
        // tenta apagar, se ñ encontrar esse ingrediente (0), mostra erro 404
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

// exposta estas funçoes para poderem ser usadas nas rotas
module.exports = {
    mostrarPagina,
    adicionarComponente,
    guardarAlteracoes,
    apagarComponente
};
// manda o utilizador de voltar para a pág principal do admin
function redirecionar(req, res) {
    res.redirect('/admin');
}
// exporta tbm a função de redirecionar
module.exports.redirecionar = redirecionar;