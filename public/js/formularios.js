for (const formulario of document.forms) {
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