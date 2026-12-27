// cria o router do express para organizar as rotas da conta do utilizador
const router = require('express').Router();
// importa o controlador que trata das ações da conta
const contaController = require('../controllers/conta.controller');
// liga as sub rotas para editar o perfil (/conta/editar)
router.use('/editar', require('./perfil.route'));
// abre a pág principal da conta do utilizador (/conta)
router.get('/', contaController.abrirConta);
// passos para desativar a conta do cliente:
router.post('/desativar/confirmar-email', contaController.confirmarEmail); // confirma se o email está certo
router.post('/desativar/cancelar', contaController.cancelarDesativacao); // cancela o pedido de desativação
router.post('/desativar', contaController.desativarConta); // desativa a conta e faz logout

module.exports = router;
