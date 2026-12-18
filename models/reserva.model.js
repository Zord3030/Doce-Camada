const pool = require('./db');
const hist = require('./historico.model');
const { id, falhar, transacao, composicao } = require('./operacoes.model');
const { randomUUID } = require('node:crypto');

const { passos, podeCancelar } = require('./estados.model');

function validarData(data) {
    if (typeof data !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(data)) {
        falhar('invalido', 'Indica a data pretendida.');
    }
    const dia = new Date(data + 'T00:00:00Z');
    if (isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== data) {
        falhar('invalido', 'Indica uma data que exista no calendário.');
    }
    // O levantamento conta desde a meia-noite de Lisboa.
    const limite = new Date(Date.now() + 48 * 3600000);
    const diaLimite = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(limite);
    const meiaNoite = limite.getUTCMinutes() === 0 && limite.getUTCSeconds() === 0 &&
        limite.getUTCMilliseconds() === 0 &&
        new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', hour: '2-digit', hourCycle: 'h23' }).format(limite).startsWith('00');
    if (data < diaLimite || (data === diaLimite && !meiaNoite))
        falhar('invalido', 'Escolhe um dia que comece daqui a pelo menos 48 horas.');
}

async function inserirPedido(cliente, numero, utilizador, data, observacoes, precoFinal) {
    validarData(data);
    const inserida = await cliente.query(`
        INSERT INTO pre_reservas (id_bolo, id_utilizador, codigo_reserva,
            data_entrega_pretendida, preco_final, observacoes)
        SELECT $1,$2,$3,$4::date,$5,$6
        WHERE ($4::date::timestamp AT TIME ZONE 'Europe/Lisbon') >= clock_timestamp() + INTERVAL '48 hours' RETURNING codigo_reserva
    `, [numero, utilizador, 'DC-' + randomUUID().replaceAll('-', '').slice(0, 24),
        data, precoFinal, observacoes || null]);
    if (!inserida.rowCount)
        falhar('invalido', 'São necessárias pelo menos 48 horas de antecedência.');
    await hist.guardar(inserida.rows[0].codigo_reserva, { ficha: await composicao(cliente, numero) });
}

async function reservar(numero, utilizador, data, observacoes, totalVisto) {
    validarData(data);
    return transacao(async (cliente) => {
        const resultado = await cliente.query(`
            SELECT preco_total_estimado FROM bolos WHERE id_bolo=$1 AND id_utilizador=$2
            FOR UPDATE
        `, [numero, utilizador]);
        if (!resultado.rowCount || await hist.arquivado(numero, utilizador))
            falhar('inexistente', 'Bolo não encontrado.');
        const total = Math.round(Number(resultado.rows[0].preco_total_estimado) * 100);
        if (Number(totalVisto) !== total)
            falhar('conflito', 'O preço do bolo mudou. Atualiza a ficha e confirma o novo total.');
        const existe = await cliente.query(`
            SELECT 1 FROM pre_reservas WHERE id_bolo=$1 AND estado IN ('pendente','confirmada','preparacao','pronta')
        `, [numero]);
        if (existe.rowCount)
            falhar('conflito', 'Este bolo já tem uma pré-reserva ativa.');
        await inserirPedido(cliente, numero, utilizador, data, observacoes, resultado.rows[0].preco_total_estimado);
    });
}

async function listarReservas(dono = null, numero = null, bolo = null) {
    const { rows } = await pool.query(`
        SELECT r.id_reserva,r.id_bolo,r.id_utilizador,r.estado,r.preco_final,r.observacoes,
            r.codigo_reserva,u.nome AS cliente,u.email,b.nome_bolo,
            to_char(r.data_entrega_pretendida,'DD/MM/YYYY') AS entrega
        FROM pre_reservas r JOIN bolos b ON b.id_bolo=r.id_bolo
        JOIN utilizadores u ON u.id_utilizador=r.id_utilizador
        WHERE ($1::int IS NULL OR r.id_utilizador=$1)
          AND ($2::int IS NULL OR r.id_reserva=$2)
          AND ($3::int IS NULL OR r.id_bolo=$3)
        ORDER BY CASE r.estado WHEN 'pendente' THEN 0 WHEN 'confirmada' THEN 1 WHEN 'preparacao' THEN 2
            WHEN 'pronta' THEN 3 WHEN 'entregue' THEN 4 ELSE 5 END,
            r.data_entrega_pretendida,r.id_reserva DESC`, [dono, numero, bolo]);
    const saida = [];
    for (const r of rows) {
        const arquivo = await hist.obter(r.codigo_reserva);
        r.oculta = Boolean(arquivo.oculta && r.estado === 'cancelada');
        if (dono !== null && r.oculta)
            continue;
        r.nome_bolo = arquivo.ficha?.bolo.nome_bolo || r.nome_bolo;
        if (numero !== null)
            r.ficha = arquivo.ficha || await composicao(pool, r.id_bolo);
        saida.push(r);
    }
    return saida;
}

async function ficha(numero, dono) {
    const reservas = await listarReservas(dono, numero);
    const r = reservas[0];
    if (!r)
        falhar('inexistente', 'Pré-reserva não encontrada.');
    return r;
}

async function alterarReserva(n, acao, dono) {
    const admin = dono === null;
    const permitidas = admin ? ['confirmar', 'preparar', 'pronto', 'entregar', 'cancelar', 'eliminar'] : ['cancelar', 'ocultar'];
    if (!permitidas.includes(acao))
        falhar('proibido', 'Ação não permitida.');
    const codigo = await transacao(async (db) => {
        const resultado = await db.query(`
            SELECT id_bolo,estado,codigo_reserva FROM pre_reservas
            WHERE id_reserva=$1 AND ($2::int IS NULL OR id_utilizador=$2) FOR UPDATE`, [n, dono]);
        const r = resultado.rows[0];
        if (!r)
            falhar('inexistente', 'Pré-reserva não encontrada.');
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
        if (r.estado !== 'cancelada')
            falhar('conflito', 'Cancela a pré-reserva antes de a remover.');
        if (acao === 'ocultar') {
            const dados = await hist.obter(r.codigo_reserva);
            dados.oculta = true;
            await hist.guardar(r.codigo_reserva, dados);
            return;
        }
        await db.query("DELETE FROM pre_reservas WHERE id_reserva=$1 AND estado='cancelada'", [n]);
        return r.codigo_reserva;
    });
    if (codigo)
        await hist.apagar(codigo);
}

module.exports = { inserirPedido, reservar, listarReservas, ficha, alterarReserva };