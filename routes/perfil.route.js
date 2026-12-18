const router = require('express').Router();
const perfilController = require('../controllers/perfil.controller');
router.get('/', perfilController.mostrar);
router.post('/', perfilController.guardar);

module.exports = router;
