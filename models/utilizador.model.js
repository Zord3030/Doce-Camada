// importa o ficheiro de gestão de sessões e a ligação à BD
const gestao = require('./gestao.model');
const pool = require('./db');

// procura uma conta ativa pelo email (usado no login e para confirmar a password)
async function procurarPorEmail(email) {
    const resultado = await pool.query(`
        SELECT id_utilizador, nome, email, password_hash, tipo_perfil
        FROM utilizadores
        WHERE email = $1 AND ativo IS TRUE
    `, [email]);
    return resultado.rows[0]; // devolve o utilizador encontrado (ou undefined se não existir)
}

// procura uma conta ativa pelo ID (usado para carregar os dados do utilizador logado)
async function procurarPorId(id) {
    const resultado = await pool.query(`
        SELECT id_utilizador, nome, email, telefone, tipo_perfil
        FROM utilizadores
        WHERE id_utilizador = $1 AND ativo IS TRUE
    `, [id]);
    return resultado.rows[0];
}

// cria uma nova conta de cliente na BD (entra logo como ativa)
async function criarCliente(nome, email, palavraPasse) {
    await pool.query(`
        INSERT INTO utilizadores (nome, email, password_hash, tipo_perfil, ativo)
        VALUES ($1, $2, $3, 'cliente', TRUE)
    `, [nome, email, palavraPasse]);
}

// desativa a conta de um cliente (não apaga da BD, apenas muda "ativo" para FALSE)
async function desativarCliente(id, email) {
    const resultado = await pool.query(`
        UPDATE utilizadores SET ativo = FALSE
        WHERE id_utilizador = $1
          AND ativo IS TRUE
          AND email = $2
          AND tipo_perfil = 'cliente'
    `, [id, email]);
    // se conseguiu desativar, invalida a sessão para obrigar a fazer logout
    if (resultado.rowCount)
        gestao.invalidar(id);
    return resultado.rowCount; // devolve 1 se desativou ou 0 se falhou
}

// atualiza o nome, email, telefone e a palavra-passe do utilizador
async function alterarPerfil(id, dados, anterior, nova) {
    // se o utilizador escreveu uma nova password usa essa; senão mantém a anterior
    const senha = nova || anterior;
    const resultado = await pool.query(`
        UPDATE utilizadores SET nome=$2, email=$3, telefone=$4, password_hash=$5
        WHERE id_utilizador=$1 AND ativo IS TRUE AND password_hash=$6
        RETURNING id_utilizador`, [id, dados.nome, dados.email, dados.telefone || null, senha, anterior]);
    return resultado.rowCount === 1; // devolve TRUE se conseguir atualizar
}

// exporta estas funções para poderem ser usadas noutros ficheiros
module.exports = {
    alterarPerfil,
    procurarPorEmail,
    procurarPorId,
    criarCliente,
    desativarCliente
};