const pool = require('./db');

async function listarComponentes() {
    const resultado = await pool.query(`
        SELECT id_componente, nome, categoria, preco
        FROM componentes
        WHERE ativo = true
        ORDER BY id_componente
    `);
    return resultado.rows;
}

async function listarComponentesAdmin() {
    const resultado = await pool.query(`
        SELECT id_componente, nome, categoria, preco, ativo
        FROM componentes
        ORDER BY nome, id_componente
    `);
    return resultado.rows;
}

async function criarComponente(nome, categoria, preco) {
    await pool.query(`
        INSERT INTO componentes (nome, categoria, preco, ativo)
        VALUES ($1, $2, $3, true)
    `, [nome, categoria, preco]);
}

async function atualizarComponente(id, nome, preco, ativo) {
    const resultado = await pool.query(`
        UPDATE componentes
        SET nome = $1, preco = $2, ativo = $3
        WHERE id_componente = $4
    `, [nome, preco, ativo, id]);
    return resultado.rowCount;
}

async function apagarComponente(id) {
    const resultado = await pool.query(`
        DELETE FROM componentes
        WHERE id_componente = $1
    `, [id]);
    return resultado.rowCount;
}

module.exports = {
    listarComponentes,
    listarComponentesAdmin,
    criarComponente,
    atualizarComponente,
    apagarComponente
};
