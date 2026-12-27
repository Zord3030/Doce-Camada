// importa a funçao que cria códigos de segurança (tokens) e o ficheiro que mexe nas contas
const { tokenFormulario } = require('../middleware/pedidos');
const gestao = require('../models/gestao.model');
//mensagens de aviso para mostrar ao admin consoante a ação que ele faz
const mensagens = {
    reativar: 'Conta reativada.', desativar: 'Conta desativada.',
    repor: 'Palavra-passe reposta. O cliente terá de a alterar ao entrar.', erro: 'Não foi possível aplicar a alteração.'
};

// vai buscar todos os utilizadores à BD e abre a pág de gestão - utilizadores.ejs
async function listar(req, res) {
    // cria um código de segurança/token para proteger os botoes/form da pág
    const token = tokenFormulario(req, 'tokenGestao');
    // vai buscar o aviso (se existir) e apaga-o logo para não repetir se o admin fizer F5
    const aviso = req.session.avisoGestao;
    delete req.session.avisoGestao;
    // abre a página e envia a lista de utilizadores, o token e o aviso
    res.render('admin/utilizadores', { todos: await gestao.listar(), token, aviso });
}
// aplica uma alteração a uma conta (desativar, reativar ou repor a palavra-passe)
async function alterar(req, res) {
    // transforma o ID do url num número
    const id = Number(req.params.id);
    const { acao, token } = req.body;
    // confirma se o token está correto, se o ID é válido, se o admin não está a mexer na própria conta e se a ação existe
    if (!req.session.tokenGestao || token !== req.session.tokenGestao ||
        !Number.isInteger(id) || id < 1 || id > 2147483647 || id === req.conta.id_utilizador ||
        !['desativar', 'reativar', 'repor'].includes(acao)) {
        return res.status(403).render('erro', { codigo: 403, texto: 'Pedido inválido. Volta à gestão de utilizadores.' });
    }
    // se a ação for repor a password, verifica se a password padrão está definida no ficheiro .env
    const padrao = process.env.PALAVRA_PASSE_PADRAO || '';
    if (acao === 'repor' && !padrao.trim()) {
        req.session.avisoGestao = 'Define PALAVRA_PASSE_PADRAO no .env e reinicia o servidor.';
        return res.redirect(303, '/admin/utilizadores');
    }
    // faz a alteração na base de dados
    const resultado = await gestao.alterar(id, acao);
    // prepara a mensagem de sucesso (com o email da conta) ou de erro se falhar
    req.session.avisoGestao = resultado ? mensagens[acao] + ' ' + resultado.email : mensagens.erro;
    // volta à pág de gestão de utilizadores
    res.redirect(303, '/admin/utilizadores');
}
// exporta as funções para serem usadas nas rotas
module.exports = { listar, alterar };