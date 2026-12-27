// vai buscar a secção expansível (<details>) dentro do formulário do perfil
const painel = document.querySelector('.perfil-form details');
// se algum campo lá dentro for inválido ao tentar guardar, abre o painel automaticamente para o utilizador ver o erro
painel.querySelectorAll('input').forEach(campo => campo.addEventListener('invalid', () => painel.open = true));
