require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { randomBytes } = require('node:crypto');
const auth = require('./middleware/sessao');
const erros = require('./middleware/erros');
const { formularios } = require('./middleware/pedidos');
const path = require('node:path');
const app = express();
app.locals.fluxo = require('./models/estados.model');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use('/static', express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(session({
    name: auth.nomeCookie,
    secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'strict',
        maxAge: 2 * 60 * 60 * 1000
    }
}));
app.use(auth.verificarSessao);
app.use((req, res, next) => {
    res.locals.pessoa = req.session.utilizador || null;
    res.locals.pendente = Boolean(req.session.rascunho);
    res.locals.inicial = null;
    res.locals.admin = false;
    res.locals.base = '/bolos/reservas';
    res.set('Cache-Control', 'no-store');
    next();
});
app.use(formularios);
app.use('/', require('./routes/autenticacao.route'));
app.use('/conta', auth.exigirConta, require('./routes/conta.route'));
app.use('/bolos', require('./routes/bolo.route'));
app.use('/admin', auth.exigirConta, auth.exigirAdmin, require('./routes/admin.route'));
app.use(erros.naoEncontrado);
app.use(erros.tratar);
if (require.main === module) {
    const porta = Number(process.env.PORT) || 3000;
    app.listen(porta, '127.0.0.1', () => console.log('Doce Camada em http://localhost:' + porta));
}

module.exports = app;
