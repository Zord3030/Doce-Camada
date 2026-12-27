// cria o router do Express para organizar as rotas de gestão de utilizadores
const router = require('express').Router();
// importa o controlador que lista e altera as contas dos utilizadores
const utilizadorController = require('../controllers/utilizador.controller');
// mostra a lista de todos os utilizadores no painel do admin
router.get('/', utilizadorController.listar);
// altera uma conta específica - desativar, reativar ou repor a palavra-passe
router.post('/:id', utilizadorController.alterar);

module.exports = router;
