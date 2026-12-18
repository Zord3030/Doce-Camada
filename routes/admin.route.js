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
