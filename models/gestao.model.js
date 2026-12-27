// importa a ligação à BD
const db = require('./db');
// guarda na memória um número de versão para a sessão de cada utilizador
// A versão da sessão só dura até reiniciar o servidor.
const sessoes = {};
// diz qual é a versão atual da sessão de um utilizador, se não existir começa em 0
function versao(id) {
    return sessoes[id] || 0;
}
// aumenta o número da versão para obrigar o utilizador a fazer login de novo
function invalidar(id) {
    sessoes[id] = versao(id) + 1;
}

// A reposição fica assinalada até o cliente escolher uma nova palavra-passe.
// verifica se a password está marcada como temporária, depois de o admin repor
function temporaria(senha) {
    return senha === 'temporaria:';
}
// verifica se a password que o utilizador escreveu está certa
function validar(conta, valor) {
    if (typeof valor !== 'string' || !valor) return false;
    // se for temporária, só deixa clientes entrar com a password padrão do ficheiro .env
    if (temporaria(conta.password_hash)) {
        return conta.tipo_perfil === 'cliente' && valor === process.env.PALAVRA_PASSE_PADRAO;
    }
    // caso normal compara o que escreveu com a password guardada na base de dados
    return conta.password_hash === valor;
}
// vai buscar todas as contas para o admin gerir, contando quantos bolos e reservas cada uma tem
async function listar() {
    const historico = require('./historico.model');
    // vai buscar os dados básicos de todas as contas
    const contas = await db.query(`
        SELECT id_utilizador, nome, email, ativo, tipo_perfil,
               to_char(data_registo AT TIME ZONE 'Europe/Lisbon', 'DD/MM/YYYY') AS registo
        FROM utilizadores ORDER BY lower(nome), id_utilizador`);
    const bolos = await db.query('SELECT id_utilizador, id_bolo FROM bolos');
    const pedidos = await db.query(`
        SELECT id_utilizador, COUNT(*) AS total
        FROM pre_reservas GROUP BY id_utilizador`);

    // organiza as contas pelo ID e começa os contadores de bolos e pedidos a 0
    const porId = {};
    for (const conta of contas.rows) {
        conta.bolos = 0;
        conta.pedidos = 0;
        porId[conta.id_utilizador] = conta;
    }
    // soma o total de pedidos (reservas) a cada conta
    for (const pedido of pedidos.rows) {
        const conta = porId[pedido.id_utilizador];
        if (conta) conta.pedidos = Number(pedido.total);
    }
    // soma os bolos guardados a cada conta (sem contar com os que já foram arquivados)
    for (const bolo of bolos.rows) {
        const conta = porId[bolo.id_utilizador];
        if (conta && !await historico.arquivado(bolo.id_bolo, bolo.id_utilizador))
            conta.bolos++;
    }
    return contas.rows;
}
// desativa, reativa ou repõe a palavra-passe de uma conta de cliente
async function alterar(id, acao) {
    // se for para desativar ou reativar a conta
    if (acao === 'desativar' || acao === 'reativar') {
        const resultado = await db.query(`
            UPDATE utilizadores SET ativo=$2
            WHERE id_utilizador=$1 AND tipo_perfil='cliente' AND ativo <> $2
            RETURNING email`, [id, acao === 'reativar']);
        if (resultado.rowCount)
            invalidar(id); // termina a sessão atual do cliente
        return resultado.rows[0];
    }
    // se não for repor a password, para por aqui
    if (acao !== 'repor')
        return null;
    // confirma se a password padrão está configurada no ficheiro .env
    const padrao = process.env.PALAVRA_PASSE_PADRAO;
    if (!padrao || !padrao.trim())
        return null;
    // marca a password como "temporaria:" na base de dados
    const resultado = await db.query(`
        UPDATE utilizadores SET password_hash=$2
        WHERE id_utilizador=$1 AND tipo_perfil='cliente' AND ativo IS TRUE
        RETURNING email`, [id, 'temporaria:']);
    if (resultado.rowCount)
        invalidar(id); // termina a sessão atual para obrigar o cliente a entrar de novo e trocar
    return resultado.rows[0];
}
// guarda a nova palavra-passe escolhida pelo cliente depois de usar a temporária
async function concluirTroca(id, anterior, nova) {
    if (!temporaria(anterior))
        return false;
    const resultado = await db.query(`
        UPDATE utilizadores SET password_hash=$2
        WHERE id_utilizador=$1 AND password_hash=$3
          AND ativo IS TRUE AND tipo_perfil='cliente'
        RETURNING id_utilizador`, [id, nova, anterior]);
    if (resultado.rowCount)
        invalidar(id); // invalida a sessão temporária
    return resultado.rowCount === 1; // devolve true se conseguiu trocar
}

// exporta estas funções para poderem ser usadas noutros ficheiros
module.exports = { temporaria, concluirTroca, listar, alterar, validar, versao, invalidar };