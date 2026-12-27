// cria e mostra um aviso flutuante no topo do ecrã - sucesso, erro, aviso, etc...
function avisar(texto, tipo) {
    const aviso = document.createElement('div');
    aviso.className = 'alert alert-' + tipo + ' shadow position-fixed top-0 start-50 translate-middle-x mt-3';
    aviso.style.zIndex = '1100';
    aviso.style.width = 'min(92%, 32rem)';
    aviso.setAttribute('role', tipo === 'danger' ? 'alert' : 'status');
    aviso.textContent = texto;
    document.body.append(aviso);
    temporizar(aviso);
}

// adiciona um botão de fechar (X) ao aviso e fecha-o automaticamente ao fim de 5 segundos
function temporizar(aviso) {
    const fechar = document.createElement('button');
    fechar.type = 'button';
    fechar.className = 'btn-close';
    fechar.setAttribute('aria-label', 'Fechar');
    fechar.onclick = () => aviso.remove();
    aviso.classList.add('alert-dismissible');
    if (window.bootstrap) aviso.classList.add('fade','show');
    aviso.append(fechar);
    setTimeout(function () {
        if (!aviso.isConnected) return;
        if (window.bootstrap) bootstrap.Alert.getOrCreateInstance(aviso).close();
        else aviso.remove();
    }, 5000);
}
// cria uma janela de confirmação (modal) para pedir resposta ao utilizador antes de avançar.
// O conteúdo variável entra como texto.
function perguntar(titulo, texto, acao, aceitar, voltar = 'Voltar', recusar) {
    const janela = document.createElement('div');
    janela.className = 'modal fade';
    janela.tabIndex = -1;
    janela.setAttribute('aria-label', titulo);
    janela.innerHTML = '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">' +
        '<div class="modal-content"><div class="modal-header"><h2 class="modal-title fs-4"></h2></div>' +
        '<div class="modal-body" style="white-space:pre-line;overflow-wrap:anywhere"></div>' +
        '<div class="modal-footer"><button type="button" class="btn btn-outline-secondary"></button>' +
        '<button type="button" class="btn btn-primary"></button></div></div></div>';
    janela.querySelector('h2').textContent = titulo;
    janela.querySelector('.modal-body').textContent = texto;
    const [nao, sim] = janela.querySelectorAll('button');
    nao.textContent = voltar;
    sim.textContent = acao;
    const origem = document.activeElement; // guarda onde estava o foco para o devolver ao fechar
    document.body.append(janela);
    let modal;
    let resposta;
    // remove a janela do ecrã, devolve o foco e executa a ação escolhida
    function terminar() {
        if (modal) modal.dispose();
        janela.remove();
        origem?.focus();
        if (resposta) resposta();
    }
    function fechar(funcao) {
        resposta = funcao;
        if (modal) modal.hide();
        else terminar();
    }
    nao.onclick = () => fechar(recusar);
    sim.onclick = () => fechar(aceitar);
    // usa a modal do Bootstrap se estiver disponível; caso contrário, usa um pop-up simples
    if (window.bootstrap) {
        modal = new bootstrap.Modal(janela, { backdrop: 'static', keyboard: !recusar });
        janela.addEventListener('hidden.bs.modal', terminar, { once: true });
        modal.show();
    } else {
        janela.style.cssText = 'display:grid;place-items:center;position:fixed;inset:0;z-index:1100;background:#30112388;opacity:1';
        janela.firstElementChild.style.cssText = 'background:white;color:#41262e;max-width:92vw;padding:1rem;max-height:90vh;overflow:auto;pointer-events:auto';
        nao.focus();
    }
}

// interseta o envio de um formulário para pedir confirmação antes de submeter
function confirmarEnvio(evento, texto, reserva = false) {
    const form = evento.target;
    if (evento.defaultPrevented || form.dataset.confirmado) return;
    evento.preventDefault();
    const botao = evento.submitter;
    perguntar(reserva ? 'Resumo da pré-reserva' : 'Confirmar ação', texto,
        reserva ? 'Confirmar pré-reserva' : 'Confirmar', function () {
            form.dataset.confirmado = 'sim';
            try {
                if (botao) form.requestSubmit(botao);
                else form.requestSubmit();
            } finally {
                delete form.dataset.confirmado;
            }
        }, reserva ? 'Voltar a editar' : 'Voltar');
}

// define a data mínima de levantamento em pelo menos 48 horas a partir de agora, no fuso de Lisboa
function atualizarMinimo(campo) {
    const limite = new Date(Date.now() + 48 * 3600000);
    const dia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(limite);
    const hora = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hourCycle:'h23',
        hour:'2-digit', minute:'2-digit', second:'2-digit' }).format(limite);
    const minimo = new Date(dia + 'T00:00:00Z');
    // se não for exatamente meia-noite, empurra a data mínima para o dia seguinte
    if (hora !== '00:00:00' || limite.getMilliseconds()) minimo.setUTCDate(minimo.getUTCDate()+1);
    campo.min = minimo.toISOString().slice(0,10);
}

// constrói o texto de resumo do pedido - bolo, tamanho, camadas, total, data e observações
function resumoPedido(form, data) {
    const receita = document.getElementById('receita-guardada');
    let linhas = [];
    // A ficha guardada já contém os nomes e o preço final.
    if (receita) {
        linhas.push(document.querySelector('main h1').textContent);
        for (const linha of receita.querySelectorAll('h2,p,li,:scope > strong')) linhas.push(linha.textContent);
    } else {
        // caso contrário, lê o resumo atual diretamente do configurador de bolos
        atualizarResumo();
        const ler = id => document.getElementById(id).textContent;
        linhas.push(ler('resumo-nome'), 'Tamanho · ' + ler('resumo-tamanho'), '', 'Da base para o topo');
        let n = 1;
        for (const item of form.querySelectorAll('#resumo-camadas li'))
            linhas.push('Camada ' + n++ + ' · ' + item.textContent);
        linhas.push('Cobertura · ' + ler('resumo-cobertura'), '', 'Decorações');
        const extras = form.querySelectorAll('#resumo-decoracoes li');
        if (!extras.length) linhas.push('Sem decorações');
        for (const item of extras) linhas.push(item.textContent);
        linhas.push('', 'Total · ' + ler('total'));
    }
    linhas.push('', 'Levantamento · ' + data.value.split('-').reverse().join('/'),
        'Observações · ' + (form.elements.observacoes.value.trim() || 'Sem observações'));
    return linhas.join('\n');
}

// aplica a validação das 48h e a confirmação com resumo a todos os campos de data de levantamento
for (const campo of document.querySelectorAll('input[type=date][name=data]')) {
    atualizarMinimo(campo);
    campo.addEventListener('focus', () => atualizarMinimo(campo));
    campo.form.addEventListener('submit', function (e) {
        if (campo.disabled || e.defaultPrevented) return;
        atualizarMinimo(campo);
        if (!campo.reportValidity()) return e.preventDefault();
        const dados = document.getElementById('dados');
        // se for um visitante sem conta, deixa o envio seguir sem pedir confirmação de reserva
        if (dados && dados.dataset.dono === 'visitante') return;
        if (dados && !e.submitter) {
            e.preventDefault();
            campo.form.requestSubmit(campo.form.querySelector('[value="reservar"]'));
            return;
        }
        confirmarEnvio(e, resumoPedido(campo.form, campo), true);
    });
}

// liga automaticamente a confirmação aos formulários que tenham o atributo data-pergunta
for (const form of document.querySelectorAll('form[data-pergunta]'))
    form.addEventListener('submit', e => confirmarEnvio(e, form.dataset.pergunta));

// faz desaparecer automaticamente os avisos que já vêm renderizados pelo servidor
for (const aviso of document.querySelectorAll('.alert-success:not(#quantos),.alert-info,.alert-warning,.alert-danger[data-temporario]'))
    temporizar(aviso);

// adiciona um botão com ícone de olho para mostrar/esconder o texto em todos os campos de password
for (const campo of document.querySelectorAll('input[type=password]')) {
    const grupo = document.createElement('span');
    grupo.className = 'input-group';
    campo.before(grupo);
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn btn-outline-secondary';
    botao.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="M3 3L21 21"/></svg>';
    function atualizarBotao() {
        const visivel = campo.type === 'text';
        botao.title = visivel ? 'Esconder palavra-passe' : 'Mostrar palavra-passe';
        botao.setAttribute('aria-label', botao.title);
        botao.querySelector('path:last-child').style.display = visivel ? '' : 'none';
    }
    botao.onclick = () => {
        campo.type = campo.type === 'password' ? 'text' : 'password';
        atualizarBotao();
    };
    atualizarBotao();
    grupo.append(campo, botao);
}

// se a página pedir para limpar um rascunho já submetido, remove-o do localStorage do browser
const limparId = document.getElementById('limpar-rascunho')?.dataset.id;
if (limparId) {
    try {
        for (const chave of Object.keys(localStorage)) {
            if (chave.startsWith('doce.v4.') && JSON.parse(localStorage.getItem(chave))?.rascunhoId === limparId)
                localStorage.removeItem(chave);
        }
    } catch { avisar('Não foi possível limpar o rascunho local.', 'warning'); }
}
