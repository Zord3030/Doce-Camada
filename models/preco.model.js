// importa a função para lançar erros e a função que verifica se um texto só tem nºs
const { falhar } = require('./operacoes.model');
const { algarismos } = require('../public/js/validacoes');
// lista dos tamanhos de bolos que existem e o preço base de cada um
const tamanhos = [
    { codigo: 'pequeno', nome: 'Pequeno', preco: 10 },
    { codigo: 'medio', nome: 'Médio', preco: 15 },
    { codigo: 'grande', nome: 'Grande', preco: 20 }
];

// procura um tamanho pelo código ex: 'medio' se não existir, dá erro
function procurarTamanho(codigo) {
    for (const tamanho of tamanhos) {
        if (tamanho.codigo === codigo) return tamanho;
    }
    falhar('invalido', 'Escolhe um tamanho válido.');
}

// calcula o preço total do bolo (em cêntimos para evitar erros com casas decimais)
async function calcular(cliente, opcoes, bloquear) {
    const { tamanho, cobertura, massas, recheios, decoracoes, digitos } = opcoes;
    // O catálogo é pequeno. Os preços ficam estáveis durante a gravação.
    // fe for para guardar o bolo, bloqueia os preços por um instante para não mudarem a meio da gravação
    const bloqueio = bloquear ? 'FOR SHARE' : '';
    const resultado = await cliente.query(`
        SELECT id_componente, nome, categoria, preco
        FROM componentes WHERE ativo = true
        ORDER BY id_componente ${bloqueio}
    `);
    // organiza todos os ingredientes ativos pelo ID para ser fácil e rápido encontrá-los
    const catalogo = {};
    for (const item of resultado.rows) {
        catalogo[item.id_componente] = item;
    }

    // verifica se o ingrediente ainda está disponível e devolve o preço em cêntimos
    function preco(numero, categoria) {
        const item = catalogo[numero];
        if (!item || item.categoria !== categoria) {
            falhar('conflito', 'Uma opção já não está disponível. Volta a abrir o configurador.');
        }
        return Math.round(Number(item.preco) * 100);
    }
    // soma o preço do tamanho + cobertura + todas as massas e recheios
    let total = tamanho.preco * 100 + preco(cobertura, 'cobertura');
    for (let i = 0; i < massas.length; i++) {
        total += preco(massas[i], 'massa');
        if (recheios[i]) total += preco(recheios[i], 'recheio');
    }
    // verifica se o cliente escolheu a decoração "vela"
    let vela = null;
    let numeroDeVelas = 0;
    for (const numero of decoracoes) {
        const item = catalogo[numero];
        if (item && item.nome.trim().toLowerCase() === 'vela') {
            vela = numero;
            numeroDeVelas++;
        }
    }
    // se escreveu algarismos para as velas, confirma se são só números, até 3, e se escolheu a vela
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

// recalcula o preço de um bolo que já estava guardado na base de dados
async function precoGuardado(cliente, ficha, bloquear) {
    const { bolo, camadas, decoracoes } = ficha;
    // Organiza os dados do bolo guardado no formato que a função calcular() espera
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
    // calcula o preço atual e confirma se a quantidade de decorações ainda bate certo
    const preco = await calcular(cliente, opcoes, bloquear);
    for (const item of decoracoes) {
        if (preco.quantidades[item.id_componente] !== item.quantidade)
            falhar('conflito', 'Revê as decorações antes de reservar.');
    }
    return preco.total;
}

// exporta estas funções e a lista de tamanhos para poderem ser usadas noutros ficheiros
module.exports = { tamanhos, procurarTamanho, calcular, precoGuardado };