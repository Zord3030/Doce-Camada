// importa ferramentas do node.js para ler e escrever ficheiros, tratar caminhos e gerar nomes aleatórios
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

// define a pasta onde ficam guardados os ficheiros JSON
const pasta = path.join(__dirname, '../dados/historico');

// transforma uma chave ex: "bolo:1:5" num nome de ficheiro válido ex: "bolo-1-5.json"
function caminho(chave) {
    const nome = encodeURIComponent(chave).replaceAll('%3A', '-');
    return path.join(pasta, nome + '.json');
}

// lê um ficheiro JSON do histórico, se o ficheiro ainda não existir, devolve um objeto vazio
async function ler(chave) {
    try {
        const texto = await fs.readFile(caminho(chave), 'utf8');
        return JSON.parse(texto);
    } catch (erro) {
        if (erro.code === 'ENOENT') return {}; // ficheiro ñ encontrado
        throw erro;
    }
}
// grava dados num ficheiro JSON de forma segura (cria a pasta se não existir)
async function gravar(chave, dados) {
    await fs.mkdir(pasta, { recursive: true, mode: 0o700 });
    // Só substitui a ficha depois de terminar a escrita.
    // grava primeiro num ficheiro temporário e só depois substitui o original evita ficheiros corrompidos
    const temporario = path.join(pasta, randomUUID() + '.tmp');
    try {
        await fs.writeFile(temporario, JSON.stringify(dados), { flag: 'wx', mode: 0o600 });
        await fs.rename(temporario, caminho(chave));
    } finally {
        // apaga o ficheiro temporário caso tenha sobrado
        await fs.rm(temporario, { force: true });
    }
}

// cria o nome de identificação de um bolo ex: "bolo:id_dono:id_bolo"
function chaveBolo(id, dono) {
    return 'bolo:' + dono + ':' + id;
}

// verifica se um bolo está marcado como arquivado
async function arquivado(id, dono) {
    const dados = await ler(chaveBolo(id, dono));
    return dados.arquivado === true;
}

// marca um bolo como arquivado no histórico
function arquivar(id, dono) {
    return gravar(chaveBolo(id, dono), { arquivado: true });
}

// vai buscar os dados guardados de uma reserva/pedido pelo código
function obter(codigo) {
    return ler('pedido:' + codigo);
}

// guarda os dados de uma reserva/pedido no histórico
function guardar(codigo, dados) {
    return gravar('pedido:' + codigo, dados);
}

// apaga o ficheiro de histórico de uma reserva/pedido
async function apagar(codigo) {
    await fs.rm(caminho('pedido:' + codigo), { force: true });
}

// exporta estas funções para poderem ser usadas noutros ficheiros
module.exports = { arquivado, arquivar, obter, guardar, apagar };