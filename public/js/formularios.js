// percorre todos os formulários da pág para adicionar validações automáticas
for (const formulario of document.forms) {
    const email = formulario.elements.namedItem('email');
    const telefone = formulario.elements.namedItem('telefone');

    // verifica se o email e o telefone estão no formato correto
    function verificarDados() {
        // só valida o formato do email em formulários de registo ou que também peçam telefone
        if (email && email.type === 'email' && (telefone || formulario.action.endsWith('/registo'))) {
            email.setCustomValidity('');
            if (email.value && !emailValido(email.value.trim()))
                email.setCustomValidity('Indica um email no formato nome@dominio.pt.');
        }
        // se existir campo de telefone, verifica se tem entre 9 e 12 algarismos
        if (telefone) {
            telefone.setCustomValidity('');
            if (telefoneLimpo(telefone.value) === null)
                telefone.setCustomValidity('Indica um telefone com 9 a 12 algarismos.');
        }
    }

    // valida enquanto o utilizador escreve e impede o envio se houver erros
    formulario.addEventListener('input', verificarDados);
    formulario.addEventListener('submit', function (evento) {
        verificarDados();
        if (!formulario.reportValidity()) evento.preventDefault();
    });

    // vai buscar os campos de palavra-passe e confirmação, se existirem neste formulário
    const nova = formulario.elements.namedItem('nova') || formulario.elements.namedItem('palavraPasse');
    const confirmar = formulario.elements.namedItem('confirmacao');
    if (!nova || !confirmar || confirmar.type !== 'password') continue;

    // verifica se a palavra-passe tem pelo menos 8 caracteres e se os 2 campos são iguais
    function validarPasse() {
        const curta = nova.value !== '' && nova.value.trim().length < 8;
        nova.setCustomValidity(curta ? 'Indica pelo menos 8 caracteres.' : '');
        confirmar.setCustomValidity(nova.value === confirmar.value ? '' : 'As palavras-passe não coincidem.');
    }

    // valida enquanto o utilizador escreve e impede o envio se houver erros
    nova.addEventListener('input', validarPasse);
    confirmar.addEventListener('input', validarPasse);
    formulario.addEventListener('submit', function (evento) {
        validarPasse();
        if (!formulario.reportValidity()) evento.preventDefault();
    });
}