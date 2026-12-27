const sugestoes = require('../models/sugestao.model'); // importa o ficheiro que tem a lista de sugestões de bolos

// prepara os dados e abre a página inicial do site - inicio.ejs
async function mostrar(req, res) {
    // vai byscar todas as sugestoes de bolos disponíveis
    const bolos = await sugestoes.listar();
    // lista para guardar os 3 bolos em destaue na pág inicial
    const destaques = [];
    // os nomes dos 3 bolos fav que queremos mostrar primeiro
    const nomes = ['Brisa de limão', 'Bosque branco', 'Coco e pistácio'];
    // procura esse 3 bolos na lista e adiciona-os aos destaques
    for (const nome of nomes) {
        for (const bolo of bolos) {
            if (bolo.nome === nome) {
                destaques.push(bolo);
                break; // já encontrou este bolo, passa para o próximo nome
            }
        }
    }

    // se algum dos 3 fav ñ existir, por ex por falta de ingredientes, completa com outros bolos até ter os 3 necessários
    for (const bolo of bolos) {
        if (destaques.length === 3) break;
        if (!destaques.includes(bolo)) destaques.push(bolo);
    }

    // cria uma lista de sabores sem repetir a partir dos 2 primeiros sabores de cada bolo
    const sabores = [];
    for (const bolo of bolos) {
        for (const sabor of bolo.sabores.slice(0, 2)) {
            if (!sabores.includes(sabor)) sabores.push(sabor);
        }
    }
    // abre a pág inicial - inicio.ejs - e envia os bolos, os sabores e os destaques 
    res.render('inicio', { bolos, sabores, destaques });
}

// exporta a função para poder ser usada nas rotas
module.exports = { mostrar };