const router = require('express').Router();
const componenteController = require('../controllers/componente.controller');
const { preparar, contextoAdmin } = require('../middleware/pedidos');
router.use(contextoAdmin);
router.use('/utilizadores', require('./utilizador.route'));
router.use('/reservas', preparar, require('./reserva.route'));
router.get('/', componenteController.mostrarPagina);
router.get('/componentes', componenteController.redirecionar);
router.post('/componentes', componenteController.adicionarComponente);
router.post('/componentes/:id', componenteController.guardarAlteracoes);
router.post('/componentes/:id/apagar', componenteController.apagarComponente);

module.exports = router;

// 1 - cria o router do express para organizar as rotas da área de admni
// 2 - importa o controlador que gere os componentes/ingredientes e as funções de apoio
// 4 - marca que todas as rotas deste ficheiro pertencem ao admin
// 5 - liga as sub rotas para gerir utilizadores (/admin/utilizadores) e reservas (/admin/reservas)
// 7 - pág principal do painel de admin (/admin)
// 8 - se alguém aceder a /admin/componentes, redireciona para a página certa
// 9 - adiciona um ingrediente novo quando o admin envia o formulário
// 10 - guarda as alterações feitas a um ingrediente específico pelo ID
// 11 - apaga um ingrediente específico da base de dados pelo ID