const router = require('express').Router();
const contaController = require('../controllers/conta.controller');
router.use('/editar', require('./perfil.route'));
router.get('/', contaController.abrirConta);
router.post('/desativar/confirmar-email', contaController.confirmarEmail);
router.post('/desativar/cancelar', contaController.cancelarDesativacao);
router.post('/desativar', contaController.desativarConta);

module.exports = router;
