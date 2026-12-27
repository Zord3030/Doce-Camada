//importa a ligação à base de dados e outros ficheiros de apoio
const pool = require('./db'); // ligação à base de dados
const hist = require('./historico.model'); // para guardar cópias antigas/arquivar bolos
const { id, falhar, transacao, composicao } = require('./operacoes.model'); // funcoes úteis para a BD e erros
const { listarReservas, inserirPedido } = require('./reserva.model'); // mexer nas reservas
const { tamanhos, procurarTamanho, calcular, precoGuardado } = require('./preco.model'); // estados das reservas (pendente, concluido, etc, etc)
const { passos } = require('./estados.model');

// garante que um valor é sempre uma lista (array), mesmo que venha só um item
function lista(valor) {
    if (valor === undefined)
        return [];
    return Array.isArray(valor) ? valor : [valor];
}
// guarda um novo bolo edita um que já existe na BD
async function guardar(utilizador, dados, editar = null) {
    // limpa os espaços do nome e vai buscar o tamanho escolhido
    const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
    const tamanho = procurarTamanho(dados.tamanho);
    // transforma as massas, recheios, cobertura e decorações em números IDs
    const massas = [];
    for (const valor of lista(dados.massa)) massas.push(id(valor));
    const recheios = [];
    for (const valor of lista(dados.recheio)) {
        recheios.push(valor === '' ? null : id(valor));
    }
    const cobertura = id(dados.cobertura);
    // guarda as decorações sem repetir nenhuma
    const decoracoes = [];
    for (const valor of lista(dados.decoracao)) {
        const numero = id(valor);
        if (!decoracoes.includes(numero))
            decoracoes.push(numero);
    }
    // validações básicas nome obrigatório e entre 1 a 4 camadas de massa
    if (!nome || nome.length > 120) {
        falhar('invalido', 'Indica um nome com até 120 caracteres.');
    }
    if (massas.length < 1 || massas.length > 4 || recheios.length > massas.length) {
        falhar('invalido', 'Escolhe entre uma e quatro massas.');
    }
    // preenche com vazio (null) caso falte algum recheio e não deixa pôr recheio no topo sem existir massa por cima
    while (recheios.length < massas.length)
        recheios.push(null);
    if (recheios[recheios.length - 1] !== null) {
        falhar('invalido', 'Escolhe uma massa por cima do recheio ou retira o recheio.');
    }
    // faz tudo dentro de uma transação (ou guarda tudo certo, ou desfaz tudo se der erro)
    return transacao(async (cliente) => {
        // se estiver a editar, confirma se o bolo está livre e guarda o histórico antes de mudar
        if (editar !== null) {
            await bloquearLivre(cliente, editar, utilizador);
            await preservar(cliente, editar);
        }
        // calcula o preço total do bolo com as velas incluídas
        const digitos = dados.numeroVelas ?? '';
        const { total, quantidades } = await calcular(cliente, {
            tamanho, cobertura, massas, recheios, decoracoes, digitos
        }, true);
        // se o cliente ia reservar e o preço mudou entretanto, este para e avisa
        if (dados.acao === 'reservar' && Number(dados.totalVisto) !== total)
            falhar('conflito', 'O preço mudou. Reabre o configurador e confirma o novo total.');
        const valores = [utilizador, nome, tamanho.codigo, cobertura, tamanho.preco,
            (total / 100).toFixed(2), digitos || null];
        let novoId = editar;
        // se for um bolo novo, cria na base de dados (INSERT)
        if (editar === null) {
            const bolo = await cliente.query(`
                INSERT INTO bolos (id_utilizador,nome_bolo,tamanho,id_cobertura,
                    preco_base,preco_total_estimado,numero_velas)
                VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id_bolo`, valores);
            novoId = bolo.rows[0].id_bolo;
        }
        // se for edição, atualiza o bolo (UPDATE) e apaga as camadas/decorações antigas para colocar as novas
        else {
            await cliente.query(`UPDATE bolos SET nome_bolo=$2,tamanho=$3,id_cobertura=$4,
                preco_base=$5,preco_total_estimado=$6,numero_velas=$7
                WHERE id_utilizador=$1 AND id_bolo=$8`, [...valores, editar]);
            await limparCamadas(cliente, editar);
        }
        // guarda cada camada (massa e recheio) do bolo na BD
        for (let i = 0; i < massas.length; i++) {
            await cliente.query(`
                INSERT INTO camadas_bolo (id_bolo, numero_camada, id_massa, id_recheio)
                VALUES ($1, $2, $3, $4)
            `, [novoId, i + 1, massas[i], recheios[i]]);
        }
        // guarda cada decoração escolhida e a quantidade
        for (const numero of decoracoes) {
            await cliente.query(`
                INSERT INTO bolo_decoracoes (id_bolo, id_componente, quantidade)
                VALUES ($1, $2, $3)
            `, [novoId, numero, quantidades[numero]]);
        }
        // se o cliente clicou em "reservar", cria também o pedido de pré-reserva
        if (editar === null && dados.acao === 'reservar') {
            await inserirPedido(cliente, novoId, utilizador, dados.data, dados.observacoes, (total / 100).toFixed(2));
        }
        return novoId;
    });
}
// apaga as decorações e camadas de um bolo na BD
async function limparCamadas(db, n) {
    await db.query('DELETE FROM bolo_decoracoes WHERE id_bolo=$1', [n]);
    await db.query('DELETE FROM camadas_bolo WHERE id_bolo=$1', [n]);
}
// confirma se o bolo existe, pertence ao cliente e não tem nenhuma reserva ativa
async function bloquearLivre(db, n, dono) {
    const b = await db.query('SELECT id_bolo FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2 FOR UPDATE', [n, dono]);
    if (!b.rowCount || await hist.arquivado(n, dono))
        falhar('inexistente', 'Bolo não encontrado.');
    const r = await db.query("SELECT 1 FROM pre_reservas WHERE id_bolo=$1 AND estado IN ('pendente','confirmada','preparacao','pronta')", [n]);
    if (r.rowCount)
        falhar('conflito', 'Este bolo tem uma pré-reserva ativa.');
}
// evita que alterações ou eliminações num bolo afetem reservas antigas, gravando os ingredientes e o preço atuais no histórico de cada reserva associada
async function preservar(db, n) {
    const { rows } = await db.query('SELECT codigo_reserva FROM pre_reservas WHERE id_bolo=$1 FOR UPDATE', [n]);
    for (const r of rows) {
        const antigo = await hist.obter(r.codigo_reserva);
        if (!antigo.ficha) {
            antigo.ficha = await composicao(db, n);
            await hist.guardar(r.codigo_reserva, antigo);
        }
    }
    return rows.length;
}
// apaga um bolo (se já teve reservas, apenas o arquiva para não perder o histórico)
async function eliminarBolo(n, dono) {
    return transacao(async (db) => {
        await bloquearLivre(db, n, dono);
        if (await preservar(db, n)) {
            await hist.arquivar(n, dono);
            return;
        }
        await limparCamadas(db, n);
        await db.query('DELETE FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2', [n, dono]);
    });
}
// vai buscar todos os bolos guardados pelo cliente (sem mostrar os arquivados)
async function listar(dono) {
    const bolos = await pool.query(
        'SELECT * FROM bolos WHERE id_utilizador=$1 ORDER BY id_bolo DESC', [dono]);
    const pedidos = await pool.query(
        'SELECT id_bolo, estado FROM pre_reservas WHERE id_utilizador=$1', [dono]);
    // Marca quais bolos estão bloqueados por terem uma reserva ativa
    const bloqueados = {};
    for (const pedido of pedidos.rows) {
        if (passos[pedido.estado]) bloqueados[pedido.id_bolo] = true;
    }
    const saida = [];
    for (const bolo of bolos.rows) {
        if (await hist.arquivado(bolo.id_bolo, dono)) continue;
        bolo.bloqueado = bloqueados[bolo.id_bolo] === true;
        saida.push(bolo);
    }
    return saida;
}

// vai buscar toda a informação de um bolo específico (ingredientes, reservas e preço atual)
async function detalhe(n, dono) {
    const doCliente = await pool.query('SELECT 1 FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2', [n, dono]);
    if (!doCliente.rowCount || await hist.arquivado(n, dono))
        falhar('inexistente', 'Bolo não encontrado.');
    const dados = await composicao(pool, n);
    const reservas = await listarReservas(dono, null, n);
    dados.reservas = reservas;
    // Vê se o bolo está bloqueado por alguma reserva ativa
    dados.bloqueado = false;
    for (const pedido of reservas) {
        if (passos[pedido.estado]) dados.bloqueado = true;
    }
    // se não estiver bloqueado, recalcula o preço atual em caso de algum ingrediente tenha sofrido alteração de preço
    if (!dados.bloqueado) {
        try {
            dados.totalAtual = await precoGuardado(pool, dados, false);
        } catch (erro) {
            if (erro.motivo !== 'conflito' && erro.motivo !== 'invalido') throw erro;
            dados.totalAtual = null;
        }
    }
    return dados;
}
// exporta estas funções para poderem ser usadas nos controladores
module.exports = { tamanhos, guardar, listar, detalhe, eliminarBolo };