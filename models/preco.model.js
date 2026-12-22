const { falhar } = require('./operacoes.model');
const { algarismos } = require('../public/js/validacoes');

const tamanhos = [
    { codigo: 'pequeno', nome: 'Pequeno', preco: 10 },
    { codigo: 'medio', nome: 'Médio', preco: 15 },
    { codigo: 'grande', nome: 'Grande', preco: 20 }
];

function procurarTamanho(codigo) {
    for (const tamanho of tamanhos) {
        if (tamanho.codigo === codigo) return tamanho;
    }
    falhar('invalido', 'Escolhe um tamanho válido.');
}

async function calcular(cliente, opcoes, bloquear) {
    const { tamanho, cobertura, massas, recheios, decoracoes, digitos } = opcoes;
    // O catálogo é pequeno. Os preços ficam estáveis durante a gravação.
    const bloqueio = bloquear ? 'FOR SHARE' : '';
    const resultado = await cliente.query(`
        SELECT id_componente, nome, categoria, preco
        FROM componentes WHERE ativo = true
        ORDER BY id_componente ${bloqueio}
    `);
    const catalogo = {};
    for (const item of resultado.rows) {
        catalogo[item.id_componente] = item;
    }

    function preco(numero, categoria) {
        const item = catalogo[numero];
        if (!item || item.categoria !== categoria) {
            falhar('conflito', 'Uma opção já não está disponível. Volta a abrir o configurador.');
        }
        return Math.round(Number(item.preco) * 100);
    }
    let total = tamanho.preco * 100 + preco(cobertura, 'cobertura');
    for (let i = 0; i < massas.length; i++) {
        total += preco(massas[i], 'massa');
        if (recheios[i]) total += preco(recheios[i], 'recheio');
    }
    let vela = null;
    let numeroDeVelas = 0;
    for (const numero of decoracoes) {
        const item = catalogo[numero];
        if (item && item.nome.trim().toLowerCase() === 'vela') {
            vela = numero;
            numeroDeVelas++;
        }
    }
    if (digitos !== '' && (!algarismos(digitos) || digitos.length > 3 || numeroDeVelas !== 1)) {
        falhar('invalido', 'Seleciona a vela e indica no máximo três algarismos.');
    }
    const quantidades = {};
    for (const numero of decoracoes) {
        // Cada algarismo corresponde a uma vela.
        let quantidade = 1;
        if (numero === vela && digitos) quantidade = digitos.length;
        quantidades[numero] = quantidade;
        total += preco(numero, 'decoracao') * quantidade;
    }
    return { total, quantidades };
}

async function precoGuardado(cliente, ficha, bloquear) {
    const { bolo, camadas, decoracoes } = ficha;
    const opcoes = {
        tamanho: procurarTamanho(bolo.tamanho),
        cobertura: bolo.id_cobertura,
        massas: [], recheios: [], decoracoes: [],
        digitos: bolo.numero_velas || ''
    };
    for (const camada of camadas) {
        opcoes.massas.push(camada.id_massa);
        opcoes.recheios.push(camada.id_recheio);
    }
    for (const item of decoracoes) opcoes.decoracoes.push(item.id_componente);
    const preco = await calcular(cliente, opcoes, bloquear);
    for (const item of decoracoes) {
        if (preco.quantidades[item.id_componente] !== item.quantidade)
            falhar('conflito', 'Revê as decorações antes de reservar.');
    }
    return preco.total;
}

module.exports = { tamanhos, procurarTamanho, calcular, precoGuardado };