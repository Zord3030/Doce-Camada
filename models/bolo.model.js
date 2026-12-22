const pool = require('./db');
const hist = require('./historico.model');
const { id, falhar, transacao, composicao } = require('./operacoes.model');
const { listarReservas, inserirPedido } = require('./reserva.model');
const { tamanhos, procurarTamanho, calcular, precoGuardado } = require('./preco.model');
const { passos } = require('./estados.model');

function lista(valor) {
    if (valor === undefined)
        return [];
    return Array.isArray(valor) ? valor : [valor];
}

async function guardar(utilizador, dados, editar = null) {
    const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
    const tamanho = procurarTamanho(dados.tamanho);
    const massas = [];
    for (const valor of lista(dados.massa)) massas.push(id(valor));
    const recheios = [];
    for (const valor of lista(dados.recheio)) {
        recheios.push(valor === '' ? null : id(valor));
    }
    const cobertura = id(dados.cobertura);
    const decoracoes = [];
    for (const valor of lista(dados.decoracao)) {
        const numero = id(valor);
        if (!decoracoes.includes(numero))
            decoracoes.push(numero);
    }
    if (!nome || nome.length > 120) {
        falhar('invalido', 'Indica um nome com até 120 caracteres.');
    }
    if (massas.length < 1 || massas.length > 4 || recheios.length > massas.length) {
        falhar('invalido', 'Escolhe entre uma e quatro massas.');
    }
    while (recheios.length < massas.length)
        recheios.push(null);
    if (recheios[recheios.length - 1] !== null) {
        falhar('invalido', 'Escolhe uma massa por cima do recheio ou retira o recheio.');
    }
    return transacao(async (cliente) => {
        if (editar !== null) {
            await bloquearLivre(cliente, editar, utilizador);
            await preservar(cliente, editar);
        }
        const digitos = dados.numeroVelas ?? '';
        const { total, quantidades } = await calcular(cliente, {
            tamanho, cobertura, massas, recheios, decoracoes, digitos
        }, true);
        if (dados.acao === 'reservar' && Number(dados.totalVisto) !== total)
            falhar('conflito', 'O preço mudou. Reabre o configurador e confirma o novo total.');
        const valores = [utilizador, nome, tamanho.codigo, cobertura, tamanho.preco,
            (total / 100).toFixed(2), digitos || null];
        let novoId = editar;
        if (editar === null) {
            const bolo = await cliente.query(`
                INSERT INTO bolos (id_utilizador,nome_bolo,tamanho,id_cobertura,
                    preco_base,preco_total_estimado,numero_velas)
                VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id_bolo`, valores);
            novoId = bolo.rows[0].id_bolo;
        }
        else {
            await cliente.query(`UPDATE bolos SET nome_bolo=$2,tamanho=$3,id_cobertura=$4,
                preco_base=$5,preco_total_estimado=$6,numero_velas=$7
                WHERE id_utilizador=$1 AND id_bolo=$8`, [...valores, editar]);
            await limparCamadas(cliente, editar);
        }
        for (let i = 0; i < massas.length; i++) {
            await cliente.query(`
                INSERT INTO camadas_bolo (id_bolo, numero_camada, id_massa, id_recheio)
                VALUES ($1, $2, $3, $4)
            `, [novoId, i + 1, massas[i], recheios[i]]);
        }
        for (const numero of decoracoes) {
            await cliente.query(`
                INSERT INTO bolo_decoracoes (id_bolo, id_componente, quantidade)
                VALUES ($1, $2, $3)
            `, [novoId, numero, quantidades[numero]]);
        }
        if (editar === null && dados.acao === 'reservar') {
            await inserirPedido(cliente, novoId, utilizador, dados.data, dados.observacoes, (total / 100).toFixed(2));
        }
        return novoId;
    });
}

async function limparCamadas(db, n) {
    await db.query('DELETE FROM bolo_decoracoes WHERE id_bolo=$1', [n]);
    await db.query('DELETE FROM camadas_bolo WHERE id_bolo=$1', [n]);
}

async function bloquearLivre(db, n, dono) {
    const b = await db.query('SELECT id_bolo FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2 FOR UPDATE', [n, dono]);
    if (!b.rowCount || await hist.arquivado(n, dono))
        falhar('inexistente', 'Bolo não encontrado.');
    const r = await db.query("SELECT 1 FROM pre_reservas WHERE id_bolo=$1 AND estado IN ('pendente','confirmada','preparacao','pronta')", [n]);
    if (r.rowCount)
        falhar('conflito', 'Este bolo tem uma pré-reserva ativa.');
}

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

async function listar(dono) {
    const bolos = await pool.query(
        'SELECT * FROM bolos WHERE id_utilizador=$1 ORDER BY id_bolo DESC', [dono]);
    const pedidos = await pool.query(
        'SELECT id_bolo, estado FROM pre_reservas WHERE id_utilizador=$1', [dono]);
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

async function detalhe(n, dono) {
    const doCliente = await pool.query('SELECT 1 FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2', [n, dono]);
    if (!doCliente.rowCount || await hist.arquivado(n, dono))
        falhar('inexistente', 'Bolo não encontrado.');
    const dados = await composicao(pool, n);
    const reservas = await listarReservas(dono, null, n);
    dados.reservas = reservas;
    dados.bloqueado = false;
    for (const pedido of reservas) {
        if (passos[pedido.estado]) dados.bloqueado = true;
    }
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

module.exports = { tamanhos, guardar, listar, detalhe, eliminarBolo };