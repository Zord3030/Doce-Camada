// vai buscar todas as linhas/cartões de utilizadores
const linhas = document.querySelectorAll('.linha');
// função auxiliar que coloca o texto em minúsculas e remove os acentos de modo a facilitar a pesquisa
const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// filtra a lista de utilizadores consoante a pesquisa, o estado e o tipo de perfil
function filtrar() {
    const termo = normalizar(document.querySelector('#pesquisa').value.trim());
    const estado = document.querySelector('#estado').value;
    const perfil = document.querySelector('#perfil').value;
    let n = 0;
    for (const linha of linhas) {
        // verifica se o nome/email contém o texto pesquisado e se bate com os filtros escolhidos
        const nomeEmail = normalizar(linha.querySelector('.identidade').textContent);
        const mesmoEstado = !estado || linha.dataset.estado === estado;
        const mesmoPerfil = !perfil || linha.dataset.perfil === perfil;
        // esconde a linha se não cumprir todos os critérios
        linha.hidden = !nomeEmail.includes(termo) || !mesmoEstado || !mesmoPerfil;
        if (!linha.hidden)
            n++;
    }
    // atualiza o contador com quantos utilizadores ficaram visíveis
    document.querySelector('#quantos').textContent = n ? 'A mostrar ' + n + ' de ' + linhas.length : 'Nenhum utilizador encontrado.';
}
// sempre que o utilizador escrever ou mudar um filtro, volta a filtrar e corre logo ao abrir
document.querySelector('.filtros').addEventListener('input', filtrar);
filtrar();
// textos das mensagens de confirmação para cada ação do administrador
const perguntas = { desativar: 'Desativar a conta e terminar as sessões', reativar: 'Reativar a conta',
    repor: 'Repor a palavra-passe, terminar as sessões e exigir a alteração no próximo início de sessão' };
// antes de enviar qualquer ação sobre um utilizador, pede confirmação com o email respetivo
for (const formulario of document.querySelectorAll('.operacoes')) {
    formulario.addEventListener('submit', function (evento) {
        const email = formulario.closest('article').querySelector('.identidade p').textContent;
        const pergunta = perguntas[evento.submitter.value];
        confirmarEnvio(evento, pergunta + ' para ' + email + '?');
    });
}