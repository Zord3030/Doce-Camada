const { emailValido, algarismos } = require('../public/js/validacoes');

function precoValido(preco) {
    const partes = preco.split('.');
    if (!algarismos(partes[0]) || partes.length > 2) return false;
    if (partes.length === 2 && (!algarismos(partes[1]) || partes[1].length > 2)) return false;
    return Number(preco) <= 999999.99;
}

function dadosPessoais(nome, email) {
    if (!nome || nome.length > 100) return 'Indica um nome com até 100 caracteres.';
    if (!emailValido(email)) {
        return 'Indica um email válido com até 100 caracteres.';
    }
    return '';
}

function palavraPasse(nova, confirmacao) {
    if (typeof nova !== 'string' || nova.trim().length < 8 || nova.length > 256) {
        return 'Escolhe uma palavra-passe com 8 a 256 caracteres.';
    }
    if (nova !== confirmacao) return 'As palavras-passe não coincidem.';
    if (nova === 'temporaria:') {
        return 'Escolhe outra palavra-passe. Que não seja a temporária.';
    }
    if (nova === process.env.PALAVRA_PASSE_PADRAO) {
        return 'Escolhe uma palavra-passe diferente da temporária.';
    }
    return '';
}

module.exports = { precoValido, dadosPessoais, palavraPasse };