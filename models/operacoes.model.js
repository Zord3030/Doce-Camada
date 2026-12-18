const pool = require('./db');
const hist = require('./historico.model');

function falhar(motivo, mensagem) {
    const erro = new Error(mensagem);
    erro.motivo = motivo;
    throw erro;
}

function id(valor) {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 1 || numero > 2147483647) {
        falhar('invalido', 'Identificador inválido.');
    }
    return numero;
}

// Se uma operação falhar, desfazemos as alterações deste pedido.
async function transacao(operacao) {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const resultado = await operacao(cliente);
        await cliente.query('COMMIT');
        return resultado;
    }
    catch (erro) {
        await cliente.query('ROLLBACK');
        throw erro;
    }
    finally {
        cliente.release();
    }
}

async function composicao(db, numero) {
    const resultado = await db.query(`
        SELECT b.id_bolo,b.nome_bolo,b.tamanho,b.numero_velas,b.preco_total_estimado,
            b.id_cobertura,c.nome AS cobertura
        FROM bolos b JOIN componentes c ON c.id_componente=b.id_cobertura
        WHERE b.id_bolo=$1`, [numero]);
    const bolo = resultado.rows[0];
    if (!bolo)
        falhar('inexistente', 'Bolo não encontrado.');
    const camadas = await db.query(`
        SELECT cb.numero_camada,cb.id_massa,cb.id_recheio,m.nome AS massa,r.nome AS recheio
        FROM camadas_bolo cb JOIN componentes m ON m.id_componente=cb.id_massa
        LEFT JOIN componentes r ON r.id_componente=cb.id_recheio
        WHERE cb.id_bolo=$1 ORDER BY cb.numero_camada`, [numero]);
    const decoracoes = await db.query(`
        SELECT c.id_componente,c.nome,d.quantidade FROM bolo_decoracoes d
        JOIN componentes c ON c.id_componente=d.id_componente
        WHERE d.id_bolo=$1 ORDER BY c.nome`, [numero]);
    return { bolo, camadas: camadas.rows, decoracoes: decoracoes.rows };
}

module.exports = { falhar, id, transacao, composicao };