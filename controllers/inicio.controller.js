const sugestoes = require('../models/sugestao.model');

async function mostrar(req, res) {
    const bolos = await sugestoes.listar();
    const destaques = [];
    const nomes = ['Brisa de limão', 'Bosque branco', 'Coco e pistácio'];
    for (const nome of nomes) {
        for (const bolo of bolos) {
            if (bolo.nome === nome) {
                destaques.push(bolo);
                break;
            }
        }
    }

    // Se faltar um ingrediente, usamos outra sugestão disponível.
    for (const bolo of bolos) {
        if (destaques.length === 3) break;
        if (!destaques.includes(bolo)) destaques.push(bolo);
    }

    const sabores = [];
    for (const bolo of bolos) {
        for (const sabor of bolo.sabores.slice(0, 2)) {
            if (!sabores.includes(sabor)) sabores.push(sabor);
        }
    }
    res.render('inicio', { bolos, sabores, destaques });
}

module.exports = { mostrar };