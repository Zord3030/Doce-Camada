for (const formulario of document.forms) {
    const email = formulario.elements.namedItem('email');
    const telefone = formulario.elements.namedItem('telefone');

    function verificarDados() {
        if (email && email.type === 'email' && (telefone || formulario.action.endsWith('/registo'))) {
            email.setCustomValidity('');
            if (email.value && !emailValido(email.value.trim()))
                email.setCustomValidity('Indica um email no formato nome@dominio.pt.');
        }
        if (telefone) {
            telefone.setCustomValidity('');
            if (telefoneLimpo(telefone.value) === null)
                telefone.setCustomValidity('Indica um telefone com 9 a 12 algarismos.');
        }
    }

    formulario.addEventListener('input', verificarDados);
    formulario.addEventListener('submit', function (evento) {
        verificarDados();
        if (!formulario.reportValidity()) evento.preventDefault();
    });

    const nova = formulario.elements.namedItem('nova') || formulario.elements.namedItem('palavraPasse');
    const confirmar = formulario.elements.namedItem('confirmacao');
    if (!nova || !confirmar || confirmar.type !== 'password') continue;

    function validarPasse() {
        const curta = nova.value !== '' && nova.value.trim().length < 8;
        nova.setCustomValidity(curta ? 'Indica pelo menos 8 caracteres.' : '');
        confirmar.setCustomValidity(nova.value === confirmar.value ? '' : 'As palavras-passe não coincidem.');
    }

    nova.addEventListener('input', validarPasse);
    confirmar.addEventListener('input', validarPasse);
    formulario.addEventListener('submit', function (evento) {
        validarPasse();
        if (!formulario.reportValidity()) evento.preventDefault();
    });
}