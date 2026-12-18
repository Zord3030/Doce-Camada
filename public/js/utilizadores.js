const linhas = document.querySelectorAll('.linha');
const normalizar = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function filtrar() {
    const termo = normalizar(document.querySelector('#pesquisa').value.trim());
    const estado = document.querySelector('#estado').value;
    const perfil = document.querySelector('#perfil').value;
    let n = 0;
    for (const linha of linhas) {
        const nomeEmail = normalizar(linha.querySelector('.identidade').textContent);
        const mesmoEstado = !estado || linha.dataset.estado === estado;
        const mesmoPerfil = !perfil || linha.dataset.perfil === perfil;
        linha.hidden = !nomeEmail.includes(termo) || !mesmoEstado || !mesmoPerfil;
        if (!linha.hidden)
            n++;
    }
    document.querySelector('#quantos').textContent = n ? 'A mostrar ' + n + ' de ' + linhas.length : 'Nenhum utilizador encontrado.';
}
document.querySelector('.filtros').addEventListener('input', filtrar);
filtrar();
const perguntas = { desativar: 'Desativar a conta e terminar as sessões', reativar: 'Reativar a conta',
    repor: 'Repor a palavra-passe, terminar as sessões e exigir a alteração no próximo início de sessão' };
for (const formulario of document.querySelectorAll('.operacoes')) {
    formulario.addEventListener('submit', function (evento) {
        const email = formulario.closest('article').querySelector('.identidade p').textContent;
        const pergunta = perguntas[evento.submitter.value];
        confirmarEnvio(evento, pergunta + ' para ' + email + '?');
    });
}