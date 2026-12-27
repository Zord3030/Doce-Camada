// importa funções que verificam se o email está escrito corretamente e se um texto só tem nºs
const { emailValido, algarismos } = require('../public/js/validacoes');

// vê se um preço é válido (só números, até 2 casas decimais e no máximo 999999.99)
function precoValido(preco) {
    // separação dos euros dos cêntimos usando o ponto
    const partes = preco.split('.');
    // confirma se a primeira parte só tem números e se não há mais do que um ponto
    if (!algarismos(partes[0]) || partes.length > 2) return false;
    // se tiver cêntimos, confirma se só tem números e no máximo 2 algarismos
    if (partes.length === 2 && (!algarismos(partes[1]) || partes[1].length > 2)) return false;
    // confirma se o valor não passa o limite máximo
    return Number(preco) <= 999999.99;
}
// verifica se o nome não está vazio (até 100 letras) e se o email é válido
function dadosPessoais(nome, email) {
    if (!nome || nome.length > 100) return 'Indica um nome com até 100 caracteres.';
    if (!emailValido(email)) {
        return 'Indica um email válido com até 100 caracteres.';
    }
    return ''; // se estiver tudo certo, não dá nenhum erro
}
// vê se a nova palavra-passe cumpre todas as regras de segurança
function palavraPasse(nova, confirmacao) {
    // tem de ser texto e ter entre 8 e 256 caracteres
    if (typeof nova !== 'string' || nova.trim().length < 8 || nova.length > 256) {
        return 'Escolhe uma palavra-passe com 8 a 256 caracteres.';
    }
    // as duas palavras-passe escritas têm de ser iguais
    if (nova !== confirmacao) return 'As palavras-passe não coincidem.';
    // ñ deixa usar o texto "temporaria:" como password
    if (nova === 'temporaria:') {
        return 'Escolhe outra palavra-passe. Que não seja a temporária.';
    }
    // ñ deixa usar a password padrão que está no ficheiro .env
    if (nova === process.env.PALAVRA_PASSE_PADRAO) {
        return 'Escolhe uma palavra-passe diferente da temporária.';
    }
    return ''; // se estiver tudo certo, não dá nenhum erro
}

// exporta as funções para serem usadas nas rotas
module.exports = { precoValido, dadosPessoais, palavraPasse };