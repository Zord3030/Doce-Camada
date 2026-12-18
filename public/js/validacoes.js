function emailValido(email) {
    if (typeof email !== 'string' || email.length > 100) return false;
    for (const letra of email) {
        if (letra.trim() === '') return false;
    }
    const partes = email.split('@');
    if (partes.length !== 2 || !partes[0]) return false;
    const dominio = partes[1].split('.');
    if (dominio.length < 2) return false;
    for (const parte of dominio) {
        if (parte === '') return false;
    }
    return true;
}

function algarismos(texto) {
    if (typeof texto !== 'string' || !texto) return false;
    for (const letra of texto) {
        if (letra < '0' || letra > '9') return false;
    }
    return true;
}

// O indicativo conta para o limite de 12 algarismos.
function telefoneLimpo(texto) {
    if (typeof texto !== 'string') return null;
    texto = texto.trim();
    if (texto === '') return '';
    let numero = '';
    for (const letra of texto) {
        if (letra !== ' ' && letra !== '-' && letra !== '(' && letra !== ')')
            numero += letra;
    }
    let digitos = numero;
    if (numero.startsWith('+')) digitos = numero.slice(1);
    if (!algarismos(digitos) || digitos.length < 9 || digitos.length > 12) return null;
    return numero;
}

// O servidor reutiliza as mesmas regras dos formulários.
if (typeof module !== 'undefined') {
    module.exports = { emailValido, telefoneLimpo, algarismos };
}