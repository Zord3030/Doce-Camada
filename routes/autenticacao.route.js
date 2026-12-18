const router = require('express').Router();
const auth = require('../controllers/autenticacao.controller');
const contaController = require('../controllers/conta.controller');
router.get('/', require('../controllers/inicio.controller').mostrar);
router.get('/alterar-palavra-passe', auth.mostrarTroca);
router.post('/alterar-palavra-passe', auth.alterarPasse);
router.get('/login', auth.mostrarLogin);
router.post('/login', auth.entrar);
router.post('/logout', auth.sair);
router.get('/registo', contaController.mostrarRegisto);
router.post('/registo', contaController.registar);

module.exports = router;
