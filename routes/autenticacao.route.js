const router = require('express').Router();
const auth = require('../controllers/autenticacao.controller');
const contaController = require('../controllers/conta.controller');
router.get('/', require('../controllers/inicio.controller').mostrar);
router.get('/alterar-palavra-passe', auth.mostrarTroca); // abre a página
router.post('/alterar-palavra-passe', auth.alterarPasse); // guarda a nova password
router.get('/login', auth.mostrarLogin); // abre formulário de login
router.post('/login', auth.entrar); // verifica os dados e inicia sessão
router.post('/logout', auth.sair);
router.get('/registo', contaController.mostrarRegisto); // abre formulário de registo
router.post('/registo', contaController.registar); // cria a conta na BD

module.exports = router;

// 1 - cria o router do Express para organizar as rotas públicas e de autenticação
// 2 - importa os controladores que tratam do login, troca de password e criação de conta
// 4 - pág inicial do site 
// 5 - pág e ações para trocar password temporária
// 7 - pág e ações de login
// 9 - termina sessão, logout quando o utilizador clica em sair
//10 - pág e ações para criar nova conta (registo)