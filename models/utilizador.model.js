const gestao = require('./gestao.model');
const pool = require('./db');

async function procurarPorEmail(email) {
    const resultado = await pool.query(`
        SELECT id_utilizador, nome, email, password_hash, tipo_perfil
        FROM utilizadores
        WHERE email = $1 AND ativo IS TRUE
    `, [email]);
    return resultado.rows[0];
}

async function procurarPorId(id) {
    const resultado = await pool.query(`
        SELECT id_utilizador, nome, email, telefone, tipo_perfil
        FROM utilizadores
        WHERE id_utilizador = $1 AND ativo IS TRUE
    `, [id]);
    return resultado.rows[0];
}

async function procurarPerfilPorId(id) {
    const conta = await procurarPorId(id);
    return conta?.tipo_perfil;
}

async function criarCliente(nome, email, palavraPasse) {
    await pool.query(`
        INSERT INTO utilizadores (nome, email, password_hash, tipo_perfil, ativo)
        VALUES ($1, $2, $3, 'cliente', TRUE)
    `, [nome, email, await gestao.proteger(palavraPasse)]);
}

async function desativarCliente(id, email) {
    const resultado = await pool.query(`
        UPDATE utilizadores SET ativo = FALSE
        WHERE id_utilizador = $1
          AND ativo IS TRUE
          AND email = $2
          AND tipo_perfil = 'cliente'
    `, [id, email]);
    if (resultado.rowCount)
        gestao.invalidar(id);
    return resultado.rowCount;
}

async function alterarPerfil(id, dados, anterior, nova) {
    const senha = nova ? await gestao.proteger(nova) : anterior;
    const resultado = await pool.query(`
        UPDATE utilizadores SET nome=$2, email=$3, telefone=$4, password_hash=$5
        WHERE id_utilizador=$1 AND ativo IS TRUE AND password_hash=$6
        RETURNING id_utilizador`, [id, dados.nome, dados.email, dados.telefone || null, senha, anterior]);
    return resultado.rowCount === 1;
}

module.exports = {
    alterarPerfil,
    procurarPorEmail,
    procurarPorId,
    procurarPerfilPorId,
    criarCliente,
    desativarCliente
};
