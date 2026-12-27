// vai buscar o elemento HTML onde vai aparecer a contagem decrescente
const contagem = document.getElementById('contagem');
// só corre se esse elemento existir na página
if (contagem) {
    // vai buscar o botão de confirmar a desativação da conta
    const botao = document.getElementById('apagar');
    // calcula o momento exato em que a espera termina (agora + tempo restante em milissegundos)
    const terminaEm = performance.now() + Number(contagem.dataset.restante);
    // atualiza o texto dos segundos que faltam no ecrã
    function atualizarContagem() {
        // calcula quantos segundos faltam (arredondado para cima, sem nunca ser menor que 0)
        const segundos = Math.max(0, Math.ceil((terminaEm - performance.now()) / 1000));
        // qd chegar a 0, avisa o utilizador e ativa o botão
        if (segundos === 0) {
            contagem.textContent = 'Já podes confirmar a desativação.';
            botao.disabled = false;
            return;
        }
        // escolhe entre singular ("segundo") e plural ("segundos") e atualiza o texto
        const unidade = segundos === 1 ? 'segundo' : 'segundos';
        contagem.textContent = `Aguarda ${segundos} ${unidade}.`;
        // volta a correr esta função daqui a 250ms (4 vezes por segundo) para manter a contagem certinha
        window.setTimeout(atualizarContagem, 250);
    }
    // inicia a contagem logo que se abre a pág
    atualizarContagem();
}
