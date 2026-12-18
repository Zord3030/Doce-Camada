const painel = document.querySelector('.perfil-form details');
painel.querySelectorAll('input').forEach(campo => campo.addEventListener('invalid', () => painel.open = true));
