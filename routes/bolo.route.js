const router = require('express').Router();
const boloController = require('../controllers/bolo.controller');
const { exigirConta } = require('../middleware/sessao');
const { preparar, validar } = require('../middleware/pedidos');
router.get('/novo', boloController.novo);
router.post('/', boloController.rascunho);
router.use(exigirConta, preparar);
router.use('/reservas', require('./reserva.route'));
router.get('/', boloController.listar);
router.post('/', boloController.guardar);
router.get('/:id', boloController.detalhe);
router.get(['/:id/editar', '/:id/duplicar'], boloController.preencher);
router.post('/:id/editar', validar, boloController.editar);
router.post('/:id/eliminar', validar, boloController.eliminar);
router.post('/:id/reservas', validar, boloController.reservarBolo);

module.exports = router;
