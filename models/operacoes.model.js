// importa a ligação à BD e o ficheiro do histórico
const pool = require('./db');
const hist = require('./historico.model');

// converte para lançar um erro com um motivo ex: 'invalido', 'inexistente' e uma mensagem
function falhar(motivo, mensagem) {
    const erro = new Error(mensagem);
    erro.motivo = motivo;
    throw erro;
}

// transforma um valor em número inteiro válido para IDs da BD
function id(valor) {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 1 || numero > 2147483647) {
        falhar('invalido', 'Identificador inválido.');
    }
    return numero;
}

// Se uma operação falhar, desfazemos as alterações deste pedido.
// executa várias operações na BD em segurança: ou correm todas bem (COMMIT), ou se uma falhar desfaz tudo (ROLLBACK)
async function transacao(operacao) {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN'); // começa a transação
        const resultado = await operacao(cliente); 
        await cliente.query('COMMIT'); // confirma e guarda tudo
        return resultado;
    }
    catch (erro) {
        await cliente.query('ROLLBACK'); // deu erro, desfaz o que foi feito
        throw erro;
    }
    finally {
        cliente.release(); // liberta a ligação à BD no fim
    }
}

// vai buscar à BD a "receita completa" de um bolo: dados principais + cobertura + camadas (massas e recheios) + decorações
async function composicao(db, numero) {
    // vai buscar os dados do bolo e o nome da cobertura
    const resultado = await db.query(`
        SELECT b.id_bolo,b.nome_bolo,b.tamanho,b.numero_velas,b.preco_total_estimado,
            b.id_cobertura,c.nome AS cobertura
        FROM bolos b JOIN componentes c ON c.id_componente=b.id_cobertura
        WHERE b.id_bolo=$1`, [numero]);
    const bolo = resultado.rows[0];
    if (!bolo)
        falhar('inexistente', 'Bolo não encontrado.');
    // vai buscar as camadas ordenadas (1ª, 2ª, etc.) com os nomes das massas e recheios
    const camadas = await db.query(`
        SELECT cb.numero_camada,cb.id_massa,cb.id_recheio,m.nome AS massa,r.nome AS recheio
        FROM camadas_bolo cb JOIN componentes m ON m.id_componente=cb.id_massa
        LEFT JOIN componentes r ON r.id_componente=cb.id_recheio
        WHERE cb.id_bolo=$1 ORDER BY cb.numero_camada`, [numero]);
    // vai buscar as decorações do bolo e quantidades
    const decoracoes = await db.query(`
        SELECT c.id_componente,c.nome,d.quantidade FROM bolo_decoracoes d
        JOIN componentes c ON c.id_componente=d.id_componente
        WHERE d.id_bolo=$1 ORDER BY c.nome`, [numero]);
    return { bolo, camadas: camadas.rows, decoracoes: decoracoes.rows };
}

// exporta estas funções para poderem ser usadas noutros ficheiros
module.exports = { falhar, id, transacao, composicao };