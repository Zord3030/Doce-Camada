const router = require('express').Router();
const reservaController = require('../controllers/reserva.controller');
const { validar } = require('../middleware/pedidos');
router.get('/', reservaController.listar);
router.get('/calendario', reservaController.calendario);
router.get('/:id', reservaController.detalhe);
router.post('/:id', validar, reservaController.alterar);

module.exports = router;
