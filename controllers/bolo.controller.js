// importação de ficheiros que tratam da BD e da lógica dos bolos
const componentesModel = require('../models/componente.model'); // ingredientes bolos
const sugestoes = require('../models/sugestao.model'); // ideias ou sugestões de bolos
const { id } = require('../models/operacoes.model'); // // para converte e valida IDs antes de consultar a BD, cada bolo tem 1 ID único 
const { reservar } = require('../models/reserva.model'); // para fazer as reservas
const boloModel = require('../models/bolo.model'); // para guardar, listar e apagar bolos

// separação dos ingredientes por categoria e abre a página de criar bolo em ejs
function mostrarConfigurador(res, componentes) {
    const massas = [];
    const recheios = [];
    const coberturas = [];
    const decoracoes = [];
    // agarra na lista geral de ingredientes da BD e separa-os por categoria para preencher os menus do formulário
    for (const item of componentes) {
        if (item.categoria === 'massa') massas.push(item);
        if (item.categoria === 'recheio') recheios.push(item);
        if (item.categoria === 'cobertura') coberturas.push(item);
        if (item.categoria === 'decoracao') decoracoes.push(item);
    }
    // abre a página de criar bolo e envia as listas de ingredientes
    res.render('bolos/novo', {
        tamanhos: boloModel.tamanhos, massas, recheios, coberturas, decoracoes
    });
}

// página para criar um bolo novo (com rascunho ou com uma ideia existente)
async function novo(req, res) {
    const componentes = await componentesModel.listarComponentes();
    // se o utilizador voltou do login, recupera o rascunho do bolo que estava a fazer 
    if (req.query.retomar === '1') {
        res.locals.inicial = req.session.rascunho || null;
        delete req.session.rascunho; // apaga o rascunho dps de o recuperar
    } 
    // se escolher uma ideia existente, procura essa ideia para preencher o form
    else if (typeof req.query.ideia === 'string') {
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

// se o utilizador n tiver login, guarda o rascunho do bolo e manda-o pra login
async function rascunho(req, res, next) {
    // se já tiver sessão iniciada, segue normalmente
    if (req.session.utilizador)
        return next();
    // lista dos camposdo form que queremos guardar
    const campos = ['nome', 'tamanho', 'massa', 'recheio', 'cobertura', 'decoracao', 'numeroVelas', 'acao', 'data', 'observacoes', 'rascunhoId'];
    req.session.rascunho = {};
    // copia o que o utilizador preencheu dentro da sessão
    for (const campo of campos)
        req.session.rascunho[campo] = req.body[campo];
    res.redirect(303, '/login');
}
// atalho pra saber o ID do utilizador que está com sessão iniciada
function dono(req) {
    return req.conta.id_utilizador;
}
// mostra a lista com todos os bolos guardados por X utilizador
async function listar(req, res) {
    res.render('bolos/lista', { bolos: await boloModel.listar(dono(req)) });
}
// guarda um bolo novo na BD e envia para a pág de detalhes desse bolo
async function guardar(req, res) {
    const numero = await boloModel.guardar(dono(req), req.body);
    // escolhe a mensagem de aviso conforme o cliente só guardou ou tbm reservou
    req.session.avisoBolos = req.body.acao === 'reservar' ? 'Bolo guardado e pedido enviado.' : 'Bolo guardado.';
    req.session.limpar = req.body.rascunhoId;
    res.redirect(303, '/bolos/' + numero);
}

// abre pág com os detalhes de um bolo específico
async function detalhe(req, res) {
    const dados = await boloModel.detalhe(id(req.params.id), dono(req));
    const limpar = req.session.limpar || '';
    delete req.session.limpar;
    res.render('bolos/detalhe', { ...dados, limpar, admin: false, base: '/bolos/reservas' });
}

// abre o configurador já preenchido com dados de um bolo pra editar ou duplicar
async function preencher(req, res) {
    // vê no url se a ação pretendida é duplicar ou de editar
    const copiar = req.path.toLowerCase().split('/')[2] === 'duplicar';
    const numero = id(req.params.id);
    const { bolo, camadas, decoracoes, bloqueado } = await boloModel.detalhe(numero, dono(req));
    // ñ deixa editar se o bolo já tiver uma reserva ativa, apenas duplicar
    if (bloqueado && !copiar)
        return res.status(409).render('bolos/aviso', {
            texto: 'Este bolo tem uma pré-reserva ativa.', voltar: '/bolos/' + numero
        });
    const componentes = await componentesModel.listarComponentes();
    const ativos = [];
    // guarda os IDs de todos os ingredientes que ainda estão disponiveis
    for (const componente of componentes) {
        ativos.push(componente.id_componente);
    }
    // separa as massas, recheios e decorações que o bolo já tinha
    const massas = [];
    const recheios = [];
    const extras = [];
    for (const camada of camadas) {
        massas.push(camada.id_massa);
        recheios.push(camada.id_recheio || '');
    }
    for (const extra of decoracoes) extras.push(extra.id_componente);

    // junta tudo para verificar se algum ingrediente antigo já foi excluido
    const opcoes = massas.concat(recheios, extras, bolo.id_cobertura);
    res.locals.inativos = false;
    for (const opcao of opcoes) {
        if (opcao && !ativos.includes(opcao)) {
            res.locals.inativos = true;
            break;
        }
    }
    // diz à pág se estamos a editar ou a criar uma cópia do bolo
    res.locals.editarId = copiar ? null : numero;
    res.locals.copiarId = copiar ? numero : null;
    // se for uma cópida, junta "Cópia de " antes do nome do bolo com limite de 120caracteres
    let nome = bolo.nome_bolo;
    if (copiar) nome = ('Cópia de ' + nome).slice(0, 120);

    // envia os dados do bolo para já aparecerem preenchidos no form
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

// guarda alterações feitas a um bolo que já existia
async function editar(req, res) {
    const numero = id(req.params.id);
    await boloModel.guardar(dono(req), req.body, numero);
    req.session.limpar = req.body.rascunhoId;
    req.session.avisoBolos = 'Alterações guardadas.';
    res.redirect(303, '/bolos/' + numero);
}

// apaga um bolo que foi guardado, se o utilizador confirmar com "Sim"
async function eliminar(req, res) {
    if (req.body.confirmacao !== 'sim')
        return res.status(400).send('Confirma a eliminação.');
    await boloModel.eliminarBolo(id(req.params.id), dono(req));
    req.session.avisoBolos = 'Bolo removido dos teus guardados.';
    res.redirect(303, '/bolos');
}

// faz o pedido de reserva de um bolo e envia para a pág de reservas
async function reservarBolo(req, res) {
    const numero = id(req.params.id);
    await reservar(numero, dono(req), req.body.data, req.body.observacoes, req.body.totalVisto);
    req.session.avisoBolos = 'Pedido enviado. Aguarda a confirmação.';
    res.redirect(303, '/bolos/reservas');
}

// exporta todas as funções para poderem ser usadas nas rotas
module.exports = { novo, rascunho, listar, guardar, detalhe, preencher, editar, eliminar, reservarBolo };