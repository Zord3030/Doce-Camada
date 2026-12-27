// cria o router do express para organizar as rotas das reservas
const router = require('express').Router();
// importa o controlador das reservas e a função que valida o código de segurança token
const reservaController = require('../controllers/reserva.controller');
const { validar } = require('../middleware/pedidos');
// mostra a lista de reservas
router.get('/', reservaController.listar);
// abre a vista de calendário com as reservas organizadas por mês
router.get('/calendario', reservaController.calendario);
// abre a ficha com todos os detalhes de uma reserva específica pelo ID
router.get('/:id', reservaController.detalhe);
// altera o estado de uma reserva protegido pelo "validar" para confirmar o token de segurança
router.post('/:id', validar, reservaController.alterar);

module.exports = router;
