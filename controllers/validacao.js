function dadosPessoais(nome, email) {
    if (!nome || nome.length > 100) return 'Indica um nome com até 100 caracteres.';
    if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return 'Indica um email válido com até 100 caracteres.';
    }
    return '';
}

function palavraPasse(nova, confirmacao) {
    if (typeof nova !== 'string' || nova.trim().length < 8 || nova.length > 256) {
        return 'Escolhe uma palavra-passe com 8 a 256 caracteres.';
    }
    if (nova !== confirmacao) return 'As palavras-passe não coincidem.';
    if (nova === 'temporaria:' || /:[a-f0-9]{32}:[a-f0-9]{128}$/.test(nova)) {
        return 'Escolhe outra palavra-passe. Este formato está reservado.';
    }
    if (nova === process.env.PALAVRA_PASSE_PADRAO) {
        return 'Escolhe uma palavra-passe diferente da temporária.';
    }
    return '';
}

module.exports = { dadosPessoais, palavraPasse };