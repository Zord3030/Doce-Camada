// carrega as variáveis secretas do ficheiro .env ex: password da BD, segredo da sessão
require('dotenv').config();

// importa o Express, o gestor de sessões e ferramentas nativas do Node.js
const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
// importa os middlewares filtros de sessão, erros e segurança dos formulários
const auth = require('./middleware/sessao');
const erros = require('./middleware/erros');
const { formularios } = require('./middleware/pedidos');
const path = require('node:path');
// cria a aplicação principal do Express
const app = express()
// deixa as regras de estados das reservas disponíveis em todas as vistas EJS
app.locals.fluxo = require('./models/estados.model');
// configura o EJS como motor de templates e indica onde está a pasta "views"
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// permite aceder aos ficheiros estáticos CSS, JS do browser, imagens através de /static
app.use('/static', express.static(path.join(__dirname, 'public')));
// permite ler os dados enviados por formulários HTML (req.body)
app.use(express.urlencoded({ extended: false }));
// configura o sistema de sessões, guarda quem está logado num cookie seguro por 2 horas
app.use(session({
    name: auth.nomeCookie,
    secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,                 // impede que scripts do browser leiam o cookie
        sameSite: 'strict',             // protege contra ataques vindos de outros sites
        maxAge: 2 * 60 * 60 * 1000      // duracao máx de 2 hrs
    }
}));
// verifica em cada pedido se a sessão do utilizador ainda é válida
app.use(auth.verificarSessao);
// define valores padrão disponíveis em todas as páginas EJS e impede o browser de guardar cache
app.use((req, res, next) => {
    res.locals.pessoa = req.session.utilizador || null;
    res.locals.pendente = Boolean(req.session.rascunho);
    res.locals.inicial = null;
    res.locals.admin = false;
    res.locals.base = '/bolos/reservas';
    res.set('Cache-Control', 'no-store');
    next();
});
// prepara a proteção/token dos formulários
app.use(formularios);
// liga os diferentes ficheiros de rotas aos respetivos endereços do site
app.use('/', require('./routes/autenticacao.route'));
app.use('/conta', auth.exigirConta, require('./routes/conta.route'));
app.use('/bolos', require('./routes/bolo.route'));
app.use('/admin', auth.exigirConta, auth.exigirAdmin, require('./routes/admin.route'));
// se nenhuma rota acima coincidir (404) ou ocorrer um erro interno (500), trata aqui
app.use(erros.naoEncontrado);
app.use(erros.tratar);
// se este ficheiro for corrido diretamente ex: node app.js, arranca o servidor na porta 3000
if (require.main === module) {
    const porta = Number(process.env.PORT) || 3000;
    app.listen(porta, '127.0.0.1', () => console.log('Doce Camada em http://localhost:' + porta));
}

module.exports = app;
