// importa o ficheiro que vai buscar os ingredientes disponíveis à BD
const catalogo = require('./componente.model');
// lista fixa de combinações pré-feitas de bolos com massa, recheio, cobertura e nome do bolo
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

// procura um ingrediente na lista pelo tipo (categoria) e pelo nome, sem ligar a maiúsculas/minúsculas
function encontrar(itens, categoria, nome) {
    for (const item of itens) {
        if (item.categoria === categoria && item.nome.trim().toLowerCase() === nome.toLowerCase())
            return item;
    }
    return null; // se ñ encontrar devolve null
}

// vai buscar os ingredientes ativos à BD e cria a lista de sugestões disponíveis
async function listar() {
    const itens = await catalogo.listarComponentes();
    return combinar(itens);
}

// cruza as ideias pré-feitas com os ingredientes que existem na base de dados
function combinar(itens) {
    const sugestoes = [];
    for (let indice = 0; indice < ideias.length; indice++) {
        // separa os 4 valores de cada ideia
        const [massa, recheio, cobertura, nome] = ideias[indice];
        // tenta encontrar cada um dos 3 ingredientes na lista de ativos
        const m = encontrar(itens, 'massa', massa);
        const r = encontrar(itens, 'recheio', recheio);
        const c = encontrar(itens, 'cobertura', cobertura);
        // só adiciona a sugestão se todos os 3 ingredientes estiverem disponíveis/ativos
        if (m && r && c) {
            sugestoes.push({ indice, nome, massa: m.id_componente, recheio: r.id_componente, cobertura: c.id_componente, tamanho: 'medio', sabores: [massa, recheio, cobertura] });
        }
    }
    // todas as sugestoes começam com tamanho médio por defeito
    return sugestoes;
}
// Exporta estas funções para poderem ser usadas noutros ficheiros
module.exports = { listar, combinar };