// importa a ligação à BD e outros ficheiros de apoio
const pool = require('./db'); // ligação à BD
const { precoGuardado } = require('./preco.model'); // recalcular preço do bolo
const hist = require('./historico.model'); // guardar e ler histórico em JSON
const { falhar, transacao, composicao } = require('./operacoes.model'); // funções úteis para BD e erros
const { randomUUID } = require('node:crypto'); // para gerar o código único da reserva

const { estados, passos, podeCancelar } = require('./estados.model'); // regras dos estados de reservas

// verifica se a data de entrega é válida e tem pelo menos 48 horas de antecedência
function validarData(data) {
    if (typeof data !== 'string' || data.length !== 10 || data[0] === '0') {
        falhar('invalido', 'Indica a data pretendida.');
    }
    // confirma se a data existe mesmo no calendário ex: evita 31 de fevereiro
    const dia = new Date(data + 'T00:00:00Z');
    if (isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== data) {
        falhar('invalido', 'Indica uma data que exista no calendário.');
    }
    // O levantamento conta desde a meia-noite de Lisboa.
    // calcula a data/hora daqui a 48 horas no fuso horário de Lisboa
    const limite = new Date(Date.now() + 48 * 3600000);
    const zona = { timeZone: 'Europe/Lisbon' };
    const diaLimite = limite.toLocaleDateString('sv-SE', zona);
    const hora = limite.toLocaleTimeString('en-GB', zona);
    const meiaNoite = hora === '00:00:00' && limite.getMilliseconds() === 0;
    if (data === diaLimite && meiaNoite) return;
    if (data <= diaLimite)
        falhar('invalido', 'Escolhe um dia que comece daqui a pelo menos 48 horas.');
}

// cria o pedido de pré-reserva na BD e guarda uma cópia da "receita" no histórico
async function inserirPedido(cliente, numero, utilizador, data, observacoes, precoFinal, ficha = null) {
    validarData(data);
    // gera um código único para a reserva (começado por "DC-") e grava na BD
    const inserida = await cliente.query(`
        INSERT INTO pre_reservas (id_bolo, id_utilizador, codigo_reserva,
            data_entrega_pretendida, preco_final, observacoes)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING codigo_reserva
    `, [numero, utilizador, 'DC-' + randomUUID().replaceAll('-', '').slice(0, 24),
        data, precoFinal, observacoes || null]);
    // se ainda não tiver a cópia da receita do bolo, vai buscá-la e guarda no ficheiro JSON do histórico
    if (!ficha) ficha = await composicao(cliente, numero);
    await hist.guardar(inserida.rows[0].codigo_reserva, { ficha });
}

// faz a pré-reserva de um bolo que o cliente já tinha guardado
async function reservar(numero, utilizador, data, observacoes, totalVisto) {
    return transacao(async (cliente) => {
        // confirma se o bolo existe, pertence ao cliente e não está arquivado
        const resultado = await cliente.query(`
            SELECT id_bolo FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2
            FOR UPDATE
        `, [numero, utilizador]);
        if (!resultado.rowCount || await hist.arquivado(numero, utilizador))
            falhar('inexistente', 'Bolo não encontrado.');
        // recalcula o preço atual para garantir que não mudou desde que o cliente viu a página
        const ficha = await composicao(cliente, numero);
        const total = await precoGuardado(cliente, ficha, true);
        if (Number(totalVisto) !== total)
            falhar('conflito', 'O preço do bolo mudou. Atualiza a ficha e confirma o novo total.');
        // não deixa fazer uma nova reserva se este bolo já tiver uma reserva ativa
        const existe = await cliente.query(`
            SELECT 1 FROM pre_reservas WHERE id_bolo=$1 AND estado IN ('pendente','confirmada','preparacao','pronta')
        `, [numero]);
        if (existe.rowCount)
            falhar('conflito', 'Este bolo já tem uma pré-reserva ativa.');
        // cria o pedido na BD
        await inserirPedido(cliente, numero, utilizador, data, observacoes, (total / 100).toFixed(2), ficha);
    });
}
// vai buscar as reservas à BD (pode filtrar por cliente, por reserva ou por bolo)
async function listarReservas(dono = null, numero = null, bolo = null) {
    const { rows } = await pool.query(`
        SELECT r.id_reserva,r.id_bolo,r.id_utilizador,r.estado,r.preco_final,r.observacoes,
            r.codigo_reserva,u.nome AS cliente,u.email,b.nome_bolo,
            to_char(r.data_entrega_pretendida,'DD/MM/YYYY') AS entrega
        FROM pre_reservas r JOIN bolos b ON b.id_bolo=r.id_bolo
        JOIN utilizadores u ON u.id_utilizador=r.id_utilizador
        WHERE (r.id_utilizador=$1 OR $1 IS NULL)
          AND (r.id_reserva=$2 OR $2 IS NULL)
          AND (r.id_bolo=$3 OR $3 IS NULL)
        ORDER BY r.data_entrega_pretendida, r.id_reserva DESC`, [dono, numero, bolo]);
    const saida = [];
    for (const r of rows) {
        const arquivo = await hist.obter(r.codigo_reserva);
        r.oculta = Boolean(arquivo.oculta && r.estado === 'cancelada');
        // se for o cliente a ver e ele tiver ocultado esta reserva cancelada, salta-a
        if (dono !== null && r.oculta)
            continue;
        // se existir uma cópia antiga da receita no histórico, usa esse nome do bolo
        if (arquivo.ficha) r.nome_bolo = arquivo.ficha.bolo.nome_bolo;
        // se estiver a abrir uma ficha específica, anexa todos os ingredientes do bolo
        if (numero !== null)
            r.ficha = arquivo.ficha || await composicao(pool, r.id_bolo);
        saida.push(r);
    }
    // Dentro de cada estado mantém-se a ordem das datas.
    // organiza a lista pela ordem dos estados (pendente -> aceite -> preparação -> ...)
    const ordenadas = [];
    for (const estado in estados) {
        for (const pedido of saida) {
            if (pedido.estado === estado) ordenadas.push(pedido);
        }
    }
    return ordenadas;
}

// vai buscar os detalhes completos de uma única reserva
async function ficha(numero, dono) {
    const reservas = await listarReservas(dono, numero);
    const r = reservas[0];
    if (!r)
        falhar('inexistente', 'Pré-reserva não encontrada.');
    return r;
}

// altera o estado de uma reserva, oculta-a do histórico do cliente ou apaga-a definitivamente
async function alterarReserva(n, acao, dono) {
    const admin = dono === null;
    // define que ações o admin e o cliente podem fazer
    const permitidas = admin ? ['confirmar', 'preparar', 'pronto', 'entregar', 'cancelar', 'eliminar'] : ['cancelar', 'ocultar'];
    if (!permitidas.includes(acao))
        falhar('proibido', 'Ação não permitida.');
    const codigo = await transacao(async (db) => {
        const resultado = await db.query(`
            SELECT id_bolo,estado,codigo_reserva FROM pre_reservas
            WHERE id_reserva=$1 AND (id_utilizador=$2 OR $2 IS NULL) FOR UPDATE`, [n, dono]);
        const r = resultado.rows[0];
        if (!r)
            falhar('inexistente', 'Pré-reserva não encontrada.');
        // se for uma mudança de estado normal (confirmar, preparar, pronto, entregar, cancelar)
        if (acao !== 'ocultar' && acao !== 'eliminar') {
            const passo = passos[r.estado];
            let destino = 'cancelada';
            if (acao === 'cancelar') {
                if (!podeCancelar(r.estado, admin))
                    falhar('conflito', 'Já não é possível cancelar este pedido.');
            } else {
                if (!passo || passo.acao !== acao)
                    falhar('conflito', 'O estado mudou. Volta a consultar a pré-reserva.');
                destino = passo.destino;
            }
            await db.query('UPDATE pre_reservas SET estado=$2 WHERE id_reserva=$1', [n, destino]);
            return;
        }
        // só deixa ocultar ou eliminar se a reserva já estiver cancelada
        if (r.estado !== 'cancelada')
            falhar('conflito', 'Cancela a pré-reserva antes de a remover.');
        // se for o cliente a ocultar, apenas marca como oculta no ficheiro JSON
        if (acao === 'ocultar') {
            const dados = await hist.obter(r.codigo_reserva);
            dados.oculta = true;
            await hist.guardar(r.codigo_reserva, dados);
            return;
        }
        // se for o admin a eliminar, apaga mesmo da BD e devolve o código para apagar o ficheiro JSON
        await db.query("DELETE FROM pre_reservas WHERE id_reserva=$1 AND estado='cancelada'", [n]);
        return r.codigo_reserva;
    });
    if (codigo)
        await hist.apagar(codigo);
}

// exporta estas funções para poderem ser usadas nos controladores
module.exports = { inserirPedido, reservar, listarReservas, ficha, alterarReserva };