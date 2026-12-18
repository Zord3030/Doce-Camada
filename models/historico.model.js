const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

const pasta = path.join(__dirname, '../dados/historico');
const pastaAntiga = path.join(__dirname, '../dados/historico.model');

function caminho(chave) {
    const nome = encodeURIComponent(chave).replaceAll('%3A', '-');
    return path.join(pasta, nome + '.json');
}

function ficheiros(chave) {
    // Até à V4.2, o nome do ficheiro era calculado a partir da chave.
    const antigo = createHash('sha256').update(chave).digest('hex') + '.json';
    return [caminho(chave), path.join(pasta, antigo), path.join(pastaAntiga, antigo)];
}

async function ler(chave) {
    for (const ficheiro of ficheiros(chave)) {
        try {
            const texto = await fs.readFile(ficheiro, 'utf8');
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
        await fs.rename(temporario, caminho(chave));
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
    for (const ficheiro of ficheiros('pedido:' + codigo).reverse()) {
        await fs.rm(ficheiro, { force: true });
    }
}

module.exports = { arquivado, arquivar, obter, guardar, apagar };