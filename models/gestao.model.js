const db = require('./db');
// A versão da sessão só dura até reiniciar o servidor.
const sessoes = {};
function versao(id) {
    return sessoes[id] || 0;
}

function invalidar(id) {
    sessoes[id] = versao(id) + 1;
}

// A reposição fica assinalada até o cliente escolher uma nova palavra-passe.
function temporaria(senha) {
    return senha === 'temporaria:';
}

function validar(conta, valor) {
    if (typeof valor !== 'string' || !valor) return false;
    if (temporaria(conta.password_hash)) {
        return conta.tipo_perfil === 'cliente' && valor === process.env.PALAVRA_PASSE_PADRAO;
    }
    return conta.password_hash === valor;
}

async function listar() {
    const historico = require('./historico.model');
    const contas = await db.query(`
        SELECT id_utilizador, nome, email, ativo, tipo_perfil,
               to_char(data_registo AT TIME ZONE 'Europe/Lisbon', 'DD/MM/YYYY') AS registo
        FROM utilizadores ORDER BY lower(nome), id_utilizador`);
    const bolos = await db.query('SELECT id_utilizador, id_bolo FROM bolos');
    const pedidos = await db.query(`
        SELECT id_utilizador, COUNT(*) AS total
        FROM pre_reservas GROUP BY id_utilizador`);

    const porId = {};
    for (const conta of contas.rows) {
        conta.bolos = 0;
        conta.pedidos = 0;
        porId[conta.id_utilizador] = conta;
    }
    for (const pedido of pedidos.rows) {
        const conta = porId[pedido.id_utilizador];
        if (conta) conta.pedidos = Number(pedido.total);
    }
    for (const bolo of bolos.rows) {
        const conta = porId[bolo.id_utilizador];
        if (conta && !await historico.arquivado(bolo.id_bolo, bolo.id_utilizador))
            conta.bolos++;
    }
    return contas.rows;
}

async function alterar(id, acao) {
    if (acao === 'desativar' || acao === 'reativar') {
        const resultado = await db.query(`
            UPDATE utilizadores SET ativo=$2
            WHERE id_utilizador=$1 AND tipo_perfil='cliente' AND ativo <> $2
            RETURNING email`, [id, acao === 'reativar']);
        if (resultado.rowCount)
            invalidar(id);
        return resultado.rows[0];
    }
    if (acao !== 'repor')
        return null;
    const padrao = process.env.PALAVRA_PASSE_PADRAO;
    if (!padrao || !padrao.trim())
        return null;
    const resultado = await db.query(`
        UPDATE utilizadores SET password_hash=$2
        WHERE id_utilizador=$1 AND tipo_perfil='cliente' AND ativo IS TRUE
        RETURNING email`, [id, 'temporaria:']);
    if (resultado.rowCount)
        invalidar(id);
    return resultado.rows[0];
}

async function concluirTroca(id, anterior, nova) {
    if (!temporaria(anterior))
        return false;
    const resultado = await db.query(`
        UPDATE utilizadores SET password_hash=$2
        WHERE id_utilizador=$1 AND password_hash=$3
          AND ativo IS TRUE AND tipo_perfil='cliente'
        RETURNING id_utilizador`, [id, nova, anterior]);
    if (resultado.rowCount)
        invalidar(id);
    return resultado.rowCount === 1;
}

module.exports = { temporaria, concluirTroca, listar, alterar, validar, versao, invalidar };