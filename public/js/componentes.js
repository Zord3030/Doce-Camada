document.addEventListener('DOMContentLoaded', function () {
    const janela = document.getElementById('confirmarRemocao');
    const confirmar = document.getElementById('apagarAgora');
    let selecionado = null;

    for (const formulario of document.querySelectorAll('.form-apagar')) {
        formulario.addEventListener('submit', function (evento) {
            const nome = formulario.dataset.nome;
            if (!window.bootstrap) {
                confirmarEnvio(evento, 'Apagar definitivamente ' + nome + '?');
                return;
            }
            evento.preventDefault();
            selecionado = formulario;
            document.getElementById('nomeRemocao').textContent = nome;
            bootstrap.Modal.getOrCreateInstance(janela).show();
        });
    }

    confirmar.addEventListener('click', function () {
        if (selecionado) {
            confirmar.disabled = true;
            selecionado.submit();
        }
    });
});