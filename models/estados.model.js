// estados do pedido
const estados = {
    pendente: 'Pendente', confirmada: 'Aceite', preparacao: 'Em preparação',
    pronta: 'Por entregar', entregue: 'Entregue', cancelada: 'Cancelada'
};
// define qual é o próximo passo possível para cada estado de uma reserva
const passos = {
    pendente: { acao: 'confirmar', destino: 'confirmada', texto: 'Aceitar pedido' },
    confirmada: { acao: 'preparar', destino: 'preparacao', texto: 'Iniciar preparação' },
    preparacao: { acao: 'pronto', destino: 'pronta', texto: 'Marcar como pronto' },
    pronta: { acao: 'entregar', destino: 'entregue', texto: 'Marcar como entregue' }
};
// verifica se uma reserva ainda pode ser cancelada
function podeCancelar(estado, admin) {
    // o admin pode cancelar enquanto o bolo ainda não tiver sido entregue ou cancelado
    if (admin) return Boolean(passos[estado]);
    // já o cliente só pode cancelar se o pedido ainda estiver pendente ou aceite
    return estado === 'pendente' || estado === 'confirmada';
}
// exporta os estados, os passos e a função para poderem ser usados noutros ficheiros
module.exports = { estados, passos, podeCancelar };
