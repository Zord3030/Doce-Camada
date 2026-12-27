// cria o router do Express para organizar as rotas dos bolos
const router = require('express').Router();
// importa o controlador dos bolos e as funções de segurança/sessão
const boloController = require('../controllers/bolo.controller');
const { exigirConta } = require('../middleware/sessao');
const { preparar, validar } = require('../middleware/pedidos');
// rotas públicas (não precisam de login): abrir o configurador e guardar um rascunho
router.get('/novo', boloController.novo);
router.post('/', boloController.rascunho);
// a partir daqui, todas as rotas obrigam a ter sessão iniciada e preparam o token de segurança
router.use(exigirConta, preparar);
// liga as sub-rotas das reservas do cliente (/bolos/reservas)
router.use('/reservas', require('./reserva.route'));
// lista os bolos guardados pelo cliente e permite guardar um bolo novo
router.get('/', boloController.listar);
router.post('/', boloController.guardar);
// abre a página de detalhes de um bolo específico pelo ID
router.get('/:id', boloController.detalhe);
// abre o configurador já preenchido para editar ou duplicar um bolo existente
router.get(['/:id/editar', '/:id/duplicar'], boloController.preencher);
// ações que alteram dados todas protegidas pelo "validar" para confirmar o token de segurança:
router.post('/:id/editar', validar, boloController.editar); // guarda edição do bolo
router.post('/:id/eliminar', validar, boloController.eliminar); // apaga ou arquiva o bolo
router.post('/:id/reservas', validar, boloController.reservarBolo); // faz a pre reserva deste bolo

module.exports = router;
