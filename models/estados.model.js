const estados = {
    pendente: 'Pendente', confirmada: 'Aceite', preparacao: 'Em preparação',
    pronta: 'Por entregar', entregue: 'Entregue', cancelada: 'Cancelada'
};

const passos = {
    pendente: { acao: 'confirmar', destino: 'confirmada', texto: 'Aceitar pedido' },
    confirmada: { acao: 'preparar', destino: 'preparacao', texto: 'Iniciar preparação' },
    preparacao: { acao: 'pronto', destino: 'pronta', texto: 'Marcar como pronto' },
    pronta: { acao: 'entregar', destino: 'entregue', texto: 'Marcar como entregue' }
};

function podeCancelar(estado, admin) {
    if (admin) return Boolean(passos[estado]);
    return estado === 'pendente' || estado === 'confirmada';
}

module.exports = { estados, passos, podeCancelar };
