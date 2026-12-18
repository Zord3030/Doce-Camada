const db = require('./db');
// A versão da sessão só dura até reiniciar o servidor.
const sessoes = {};
const versao = id => sessoes[id] || 0;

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
    // Impede que um valor antigo codificado seja usado como palavra-passe.
    if (/:[a-f0-9]{32}:[a-f0-9]{128}$/.test(conta.password_hash)) return false;
    return conta.password_hash === valor;
}

async function listar() {
    const resultado = await db.query(`
        SELECT u.id_utilizador, u.nome, u.email, u.ativo, u.tipo_perfil,
            to_char(u.data_registo AT TIME ZONE 'Europe/Lisbon','DD/MM/YYYY') AS registo,
            ARRAY(SELECT b.id_bolo FROM bolos b WHERE b.id_utilizador=u.id_utilizador) AS ids_bolos,
            (SELECT count(*) FROM pre_reservas p WHERE p.id_utilizador=u.id_utilizador) AS pedidos
        FROM utilizadores u ORDER BY lower(u.nome),u.id_utilizador`);
    const historico = require('./historico.model');
    for (const u of resultado.rows) {
        u.bolos = 0;
        for (const id of u.ids_bolos) {
            if (!await historico.arquivado(id, u.id_utilizador))
                u.bolos++;
        }
        delete u.ids_bolos;
    }
    return resultado.rows;
}

async function alterar(id, acao) {
    if (acao === 'desativar' || acao === 'reativar') {
        const resultado = await db.query(`
            UPDATE utilizadores SET ativo=$2
            WHERE id_utilizador=$1 AND tipo_perfil='cliente' AND ativo IS DISTINCT FROM $2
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