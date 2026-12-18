const contagem = document.getElementById('contagem');
if (contagem) {
    const botao = document.getElementById('apagar');
    const terminaEm = performance.now() + Number(contagem.dataset.restante);
    function atualizarContagem() {
        const segundos = Math.max(0, Math.ceil((terminaEm - performance.now()) / 1000));
        if (segundos === 0) {
            contagem.textContent = 'Já podes confirmar a desativação.';
            botao.disabled = false;
            return;
        }
        const unidade = segundos === 1 ? 'segundo' : 'segundos';
        contagem.textContent = `Aguarda ${segundos} ${unidade}.`;
        window.setTimeout(atualizarContagem, 250);
    }
    atualizarContagem();
}
