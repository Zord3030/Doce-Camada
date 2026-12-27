// cria o router do express para organizar as rotas de edição do perfil
const router = require('express').Router();
// importa o controlador que mostra e guarda as alterações do perfil
const perfilController = require('../controllers/perfil.controller');
// abre a pág para editar os dados do perfil (/conta/editar)
router.get('/', perfilController.mostrar);
// guarda as alterações que o utilizador fez no formulário
router.post('/', perfilController.guardar);

module.exports = router;
