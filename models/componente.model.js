// importa a ligação à base de dados
const pool = require('./db');

// trás só os ingredientes ativos (para mostrar aos clientes no configurador)
async function listarComponentes() {
    const resultado = await pool.query(`
        SELECT id_componente, nome, categoria, preco
        FROM componentes
        WHERE ativo = true
        ORDER BY id_componente
    `);
    return resultado.rows; // devolve a lista de ingredientes
}
// vai buscar todos os ingredientes, mesmo os desativados (para o admin gerir)
async function listarComponentesAdmin() {
    const resultado = await pool.query(`
        SELECT id_componente, nome, categoria, preco, ativo
        FROM componentes
        ORDER BY nome, id_componente
    `);
    return resultado.rows;
}
// adiciona um ingrediente novo na base de dados (entra logo como ativo)
async function criarComponente(nome, categoria, preco) {
    await pool.query(`
        INSERT INTO componentes (nome, categoria, preco, ativo)
        VALUES ($1, $2, $3, true)
    `, [nome, categoria, preco]);
}
// atualiza o nome, o preço e se um ingrediente está ativo ou não
async function atualizarComponente(id, nome, preco, ativo) {
    const resultado = await pool.query(`
        UPDATE componentes
        SET nome = $1, preco = $2, ativo = $3
        WHERE id_componente = $4
    `, [nome, preco, ativo, id]);
    return resultado.rowCount; // devolve quantas linhas foram alteradas (0 se não encontrou)
}
// apaga um ingrediente da base de dados pelo ID
async function apagarComponente(id) {
    const resultado = await pool.query(`
        DELETE FROM componentes
        WHERE id_componente = $1
    `, [id]);
    return resultado.rowCount; // devolve qts linhas foram apagadas, 0 se não encontrou
}

// exporta estas funções para poderem ser usadas nos controladores
module.exports = {
    listarComponentes,
    listarComponentesAdmin,
    criarComponente,
    atualizarComponente,
    apagarComponente
};
