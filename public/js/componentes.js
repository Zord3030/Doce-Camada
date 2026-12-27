// espera que a página carregue toda antes de procurar os elementos HTML
document.addEventListener('DOMContentLoaded', function () {
    // vai buscar a janela de confirmação modal (caixa pop-up) e o botão "Apagar agora"
    const janela = document.getElementById('confirmarRemocao');
    const confirmar = document.getElementById('apagarAgora');
    let selecionado = null; // guarda qual é o formulário que o utilizador quer enviar

    // apanha todos os formulários de apagar e pede confirmação antes de enviar
    for (const formulario of document.querySelectorAll('.form-apagar')) {
        formulario.addEventListener('submit', function (evento) {
            const nome = formulario.dataset.nome;
            // se o Bootstrap não estiver carregado, usa a janela de confirmação normal do browser
            if (!window.bootstrap) {
                confirmarEnvio(evento, 'Apagar definitivamente ' + nome + '?');
                return;
            }
            // pausa o envio imediato, guarda o formulário, escreve o nome e abre a modal
            evento.preventDefault();
            selecionado = formulario;
            document.getElementById('nomeRemocao').textContent = nome;
            bootstrap.Modal.getOrCreateInstance(janela).show();
        });
    }

    // qd o utilizador confirma na modal (caixa pop-up), desativa o botão (para não clicar duas vezes) e envia o formulário
    confirmar.addEventListener('click', function () {
        if (selecionado) {
            confirmar.disabled = true;
            selecionado.submit();
        }
    });
});