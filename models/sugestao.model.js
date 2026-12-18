const catalogo = require('./componente.model');
const ideias = [
    ['Baunilha', 'Morango', 'Chantili', 'Jardim de morango'],
    ['Chocolate', 'Chocolate', 'Chantili', 'Duplo chocolate'],
    ['Baunilha', 'Chocolate', 'Ovos Moles', 'Doce de Aveiro'],
    ['Red Velvet', 'Frutos vermelhos', 'Creme de queijo', 'Veludo rubi'],
    ['Limão', 'Limão', 'Chantili', 'Brisa de limão'],
    ['Cenoura', 'Chocolate', 'Ganache', 'Cenoura e cacau'],
    ['Coco', 'Pistácio', 'Chocolate branco', 'Coco e pistácio'],
    ['Chocolate', 'Caramelo', 'Ganache', 'Caramelo intenso'],
    ['Baunilha', 'Frutos vermelhos', 'Chocolate branco', 'Bosque branco']
];

function encontrar(itens, categoria, nome) {
    for (const item of itens) {
        if (item.categoria === categoria && item.nome.trim().toLowerCase() === nome.toLowerCase())
            return item;
    }
    return null;
}

async function listar() {
    const itens = await catalogo.listarComponentes();
    return combinar(itens);
}

function combinar(itens) {
    const sugestoes = [];
    for (let indice = 0; indice < ideias.length; indice++) {
        const [massa, recheio, cobertura, nome] = ideias[indice];
        const m = encontrar(itens, 'massa', massa);
        const r = encontrar(itens, 'recheio', recheio);
        const c = encontrar(itens, 'cobertura', cobertura);
        if (m && r && c) {
            sugestoes.push({ indice, nome, massa: m.id_componente, recheio: r.id_componente, cobertura: c.id_componente, tamanho: 'medio', sabores: [massa, recheio, cobertura] });
        }
    }
    return sugestoes;
}

module.exports = { listar, combinar };