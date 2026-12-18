const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

const pasta = path.join(__dirname, '../dados/historico');
const pastaAntiga = path.join(__dirname, '../dados/historico.model');

function caminho(local, chave) {
    // Mantém os nomes usados nas versões anteriores.
    const nome = createHash('sha256').update(chave).digest('hex');
    return path.join(local, nome + '.json');
}

async function ler(chave) {
    for (const local of [pasta, pastaAntiga]) {
        try {
            const texto = await fs.readFile(caminho(local, chave), 'utf8');
            return JSON.parse(texto);
        } catch (erro) {
            if (erro.code !== 'ENOENT') throw erro;
        }
    }
    return {};
}

async function gravar(chave, dados) {
    await fs.mkdir(pasta, { recursive: true, mode: 0o700 });
    // Só substitui a ficha depois de terminar a escrita.
    const temporario = path.join(pasta, randomUUID() + '.tmp');
    try {
        await fs.writeFile(temporario, JSON.stringify(dados), { flag: 'wx', mode: 0o600 });
        await fs.rename(temporario, caminho(pasta, chave));
    } finally {
        await fs.rm(temporario, { force: true });
    }
}

function chaveBolo(id, dono) {
    return 'bolo:' + dono + ':' + id;
}

async function arquivado(id, dono) {
    const dados = await ler(chaveBolo(id, dono));
    return dados.arquivado === true;
}

function arquivar(id, dono) {
    return gravar(chaveBolo(id, dono), { arquivado: true });
}

function obter(codigo) {
    return ler('pedido:' + codigo);
}

function guardar(codigo, dados) {
    return gravar('pedido:' + codigo, dados);
}

async function apagar(codigo) {
    for (const local of [pastaAntiga, pasta]) {
        await fs.rm(caminho(local, 'pedido:' + codigo), { force: true });
    }
}

module.exports = { arquivado, arquivar, obter, guardar, apagar };