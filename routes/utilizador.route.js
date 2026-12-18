const router = require('express').Router();
const utilizadorController = require('../controllers/utilizador.controller');
router.get('/', utilizadorController.listar);
router.post('/:id', utilizadorController.alterar);

module.exports = router;
