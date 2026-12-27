// verifica se um email é válido (sem espaços, com @ e com domínio com ponto)
function emailValido(email) {
    if (typeof email !== 'string' || email.length > 100) return false;
    // garante que não existem espaços em branco no meio do email
    for (const letra of email) {
        if (letra.trim() === '') return false;
    }
    // divide pelo "@" e confirma que há texto antes e depois
    const partes = email.split('@');
    if (partes.length !== 2 || !partes[0]) return false;
    // divide o domínio pelo "." e confirma que tem pelo menos 2 partes não vazias - ex: gmail.com
    const dominio = partes[1].split('.');
    if (dominio.length < 2) return false;
    for (const parte of dominio) {
        if (parte === '') return false;
    }
    return true;
}

// verifica se um texto é composto apenas por números (0 a 9)
function algarismos(texto) {
    if (typeof texto !== 'string' || !texto) return false;
    for (const letra of texto) {
        if (letra < '0' || letra > '9') return false;
    }
    return true;
}
// limpa espaços, traços e parênteses de um telefone e valida se tem entre 9 e 12 algarismos
// O indicativo conta para o limite de 12 algarismos.
function telefoneLimpo(texto) {
    if (typeof texto !== 'string') return null;
    texto = texto.trim();
    if (texto === '') return '';
    // remove caracteres de formatação como espaços, "-", "(" e ")"
    let numero = '';
    for (const letra of texto) {
        if (letra !== ' ' && letra !== '-' && letra !== '(' && letra !== ')')
            numero += letra;
    }
    // ignora o "+" inicial ao contar os algarismos
    let digitos = numero;
    if (numero.startsWith('+')) digitos = numero.slice(1);
    if (!algarismos(digitos) || digitos.length < 9 || digitos.length > 12) return null;
    return numero;
}
// permite exportar estas funções no Node.js para que o servidor reutilize as mesmas regras dos formulários.
// O servidor reutiliza as mesmas regras dos formulários.
if (typeof module !== 'undefined') {
    module.exports = { emailValido, telefoneLimpo, algarismos };
}