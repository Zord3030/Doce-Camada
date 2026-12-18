const componentesModel = require('../models/componente.model');
const sugestoes = require('../models/sugestao.model');
const { id } = require('../models/operacoes.model');
const { reservar } = require('../models/reserva.model');
const boloModel = require('../models/bolo.model');

function mostrarConfigurador(res, componentes) {
    const massas = [];
    const recheios = [];
    const coberturas = [];
    const decoracoes = [];
    for (const item of componentes) {
        if (item.categoria === 'massa') massas.push(item);
        if (item.categoria === 'recheio') recheios.push(item);
        if (item.categoria === 'cobertura') coberturas.push(item);
        if (item.categoria === 'decoracao') decoracoes.push(item);
    }
    res.render('bolos/novo', {
        tamanhos: boloModel.tamanhos, massas, recheios, coberturas, decoracoes
    });
}

async function novo(req, res) {
    const componentes = await componentesModel.listarComponentes();
    if (req.query.retomar === '1') {
        res.locals.inicial = req.session.rascunho || null;
        delete req.session.rascunho;
    } else if (typeof req.query.ideia === 'string') {
        const ideias = sugestoes.combinar(componentes);
        for (const ideia of ideias) {
            if (String(ideia.indice) === req.query.ideia) {
                res.locals.inicial = ideia;
                break;
            }
        }
    }
    return mostrarConfigurador(res, componentes);
}
// Guarda o rascunho até o cliente iniciar sessão.

async function rascunho(req, res, next) {
    if (req.session.utilizador)
        return next();
    const campos = ['nome', 'tamanho', 'massa', 'recheio', 'cobertura', 'decoracao', 'numeroVelas', 'acao', 'data', 'observacoes', 'rascunhoId'];
    req.session.rascunho = {};
    for (const campo of campos)
        req.session.rascunho[campo] = req.body[campo];
    res.redirect(303, '/login');
}
function dono(req) {
    return req.conta.id_utilizador;
}

async function listar(req, res) {
    res.render('bolos/lista', { bolos: await boloModel.listar(dono(req)) });
}

async function guardar(req, res) {
    const numero = await boloModel.guardar(dono(req), req.body);
    req.session.avisoBolos = req.body.acao === 'reservar' ? 'Bolo guardado e pedido enviado.' : 'Bolo guardado.';
    req.session.limpar = req.body.rascunhoId;
    res.redirect(303, '/bolos/' + numero);
}

async function detalhe(req, res) {
    const dados = await boloModel.detalhe(id(req.params.id), dono(req));
    const limpar = req.session.limpar || '';
    delete req.session.limpar;
    res.render('bolos/detalhe', { ...dados, limpar, admin: false, base: '/bolos/reservas' });
}

async function preencher(req, res) {
    const copiar = req.path.toLowerCase().split('/')[2] === 'duplicar';
    const numero = id(req.params.id);
    const { bolo, camadas, decoracoes, bloqueado } = await boloModel.detalhe(numero, dono(req));
    if (bloqueado && !copiar)
        return res.status(409).render('bolos/aviso', {
            texto: 'Este bolo tem uma pré-reserva ativa.', voltar: '/bolos/' + numero
        });
    const componentes = await componentesModel.listarComponentes();
    const ativos = [];
    for (const componente of componentes) {
        ativos.push(componente.id_componente);
    }
    const massas = [];
    const recheios = [];
    const extras = [];
    for (const camada of camadas) {
        massas.push(camada.id_massa);
        recheios.push(camada.id_recheio || '');
    }
    for (const extra of decoracoes) extras.push(extra.id_componente);

    const opcoes = massas.concat(recheios, extras, bolo.id_cobertura);
    res.locals.inativos = false;
    for (const opcao of opcoes) {
        if (opcao && !ativos.includes(opcao)) {
            res.locals.inativos = true;
            break;
        }
    }
    res.locals.editarId = copiar ? null : numero;
    res.locals.copiarId = copiar ? numero : null;
    let nome = bolo.nome_bolo;
    if (copiar) nome = ('Cópia de ' + nome).slice(0, 120);

    res.locals.inicial = {
        nome,
        tamanho: bolo.tamanho,
        cobertura: bolo.id_cobertura,
        massa: massas,
        recheio: recheios,
        decoracao: extras,
        numeroVelas: bolo.numero_velas || ''
    };
    return mostrarConfigurador(res, componentes);
}

async function editar(req, res) {
    const numero = id(req.params.id);
    await boloModel.guardar(dono(req), req.body, numero);
    req.session.limpar = req.body.rascunhoId;
    req.session.avisoBolos = 'Alterações guardadas.';
    res.redirect(303, '/bolos/' + numero);
}

async function eliminar(req, res) {
    if (req.body.confirmacao !== 'sim')
        return res.status(400).send('Confirma a eliminação.');
    await boloModel.eliminarBolo(id(req.params.id), dono(req));
    req.session.avisoBolos = 'Bolo removido dos teus guardados.';
    res.redirect(303, '/bolos');
}

async function reservarBolo(req, res) {
    const numero = id(req.params.id);
    await reservar(numero, dono(req), req.body.data, req.body.observacoes, req.body.totalVisto);
    req.session.avisoBolos = 'Pedido enviado. Aguarda a confirmação.';
    res.redirect(303, '/bolos/reservas');
}

module.exports = { novo, rascunho, listar, guardar, detalhe, preencher, editar, eliminar, reservarBolo };