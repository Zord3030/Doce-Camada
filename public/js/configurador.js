// elementos principais da pré-visualização do bolo e das velas
const miniatura = document.querySelector('#miniatura');
const canvas = miniatura.querySelector('canvas');
const numeroVelas = document.querySelector('#numeroVelas');
const vela = Array.from(document.querySelectorAll('[name="decoracao"]'))
    .find(c => c.dataset.nome.trim().toLowerCase() === 'vela');
const estreito = matchMedia('(max-width: 760px)');

// em ecrãs pequenos, põe a miniatura antes do formulário; em ecrãs grandes, no painel do resumo
function posicionar() {
    if (estreito.matches)
        document.querySelector('.configurador').before(miniatura);
    else
        document.getElementById('titulo-resumo').after(miniatura);
}
posicionar();
estreito.addEventListener('change', posicionar);
// garante que o campo do nº das velas só aceita algarismos (até 3 dígitos)
numeroVelas.addEventListener('input', () => {
    numeroVelas.value = numeroVelas.value.replace(/[^0-9]/g, '').slice(0, 3);
});
// ref ao formulário e à secção de pré-reserva (data e observações)
const formulario = document.querySelector('.configurador');
const abrirPedido = document.getElementById('abrir-pedido');
const pedido = document.getElementById('pedido');
const dataPedido = document.getElementById('data-pedido');
const guardar = formulario.querySelector('[value="guardar"]');
// abre ou fecha a secção de pré-reserva e ativa/desativa os respetivos campos
abrirPedido.addEventListener('click', function () {
    pedido.hidden = !pedido.hidden;
    abrirPedido.setAttribute('aria-expanded', String(!pedido.hidden));
    abrirPedido.textContent = pedido.hidden ? 'Pedir pré-reserva' : 'Cancelar pré-reserva';
    guardar.disabled = !pedido.hidden;
    pedido.querySelectorAll('input, textarea').forEach(function (campo) {
        campo.disabled = pedido.hidden;
    });
    dataPedido.required = !pedido.hidden;
    if (!pedido.hidden) {

        dataPedido.focus();
    }
});

// elementos para gerir as camadas dinâmicas do bolo
const escolhas = document.getElementById('escolhas');
const camadas = document.getElementById('camadas');
const modelo = document.getElementById('modelo-camada');
const adicionar = document.getElementById('adicionar-camada');
const semIngredientes = adicionar.disabled;

// função auxiliar para acrescentar um item <li> a uma lista
function adicionarLinha(lista, texto) {
    const linha = document.createElement('li');
    linha.textContent = texto;
    lista.appendChild(linha);
}

// A cobertura só pode ficar sobre massa.
function validarTopo() {
    const ultima = camadas.lastElementChild;
    const faltaMassa = camadas.querySelector('.massa:invalid');
    const pronto = Boolean(ultima && !faltaMassa && !ultima.querySelector('.recheio').value);
    const campo = document.getElementById('cobertura');
    if (!campo) return pronto;

    campo.disabled = !pronto;
    const aviso = document.getElementById('estado-cobertura');
    const estado = document.getElementById('estado-topo');
    estado.hidden = pronto;
    aviso.hidden = pronto;
    if (pronto) {
        aviso.textContent = '';
        return true;
    }

    // mostra o motivo pelo qual a cobertura ainda está bloqueada
    estado.textContent = 'A aguardar massa';
    if (campo.value) {
        aviso.textContent = 'A cobertura escolhida volta a ser aplicada quando completares as camadas.';
    } else if (camadas.children.length === 1 && !ultima.querySelector('.massa').value) {
        aviso.textContent = 'Escolhe a primeira massa para ativar a cobertura.';
    } else {
        aviso.textContent = 'Completa as camadas para escolher a cobertura.';
    }
    return false;
}

// impede o envio do formulário se o topo do bolo não terminar em massa
formulario.addEventListener('submit', evento => {
    if (!validarTopo()) {
        evento.preventDefault();
        const vazia = camadas.querySelector('.massa:invalid');
        (vazia || document.getElementById('adicionar-camada')).focus();
    }
});

// preenche a lista de camadas no resumo, guarda os pares [massa, recheio] e devolve o subtotal
function resumoCamadas(pares) {
    const lista = document.getElementById('resumo-camadas');
    lista.replaceChildren();
    let total = 0;
    for (const camada of camadas.children) {
        const massa = camada.querySelector('.massa').selectedOptions[0];
        const recheio = camada.querySelector('.recheio').selectedOptions[0];
        if (!massa || !massa.value) continue;

        const nomeMassa = massa.dataset.nome;
        const nomeRecheio = recheio && recheio.value ? recheio.dataset.nome : '';
        const preco = precoDoElemento(massa) + precoDoElemento(recheio);
        let texto = nomeMassa;
        if (nomeRecheio) texto += ' + ' + nomeRecheio;
        adicionarLinha(lista, texto + ' · ' + mostrarPreco(preco));
        pares.push([nomeMassa, nomeRecheio]);
        total += preco;
    }
    return total;
}

// atualiza o texto da cobertura no resumo e devolve a <option> escolhida
function resumoCobertura(pronto) {
    const resumo = document.getElementById('resumo-cobertura');
    const campo = document.getElementById('cobertura');
    if (!campo) resumo.textContent = 'Indisponível';
    else if (!pronto) resumo.textContent = 'A aguardar massa';
    else if (!campo.value) resumo.textContent = 'Por escolher';
    else {
        const opcao = campo.selectedOptions[0];
        resumo.textContent = opcao.dataset.nome + ' · ' + mostrarPreco(precoDoElemento(opcao));
        return opcao;
    }
    return null;
}

// preenche a lista de decorações no resumo (multiplicando o preço da vela pelo n.º de algarismos) e devolve o subtotal
function resumoDecoracoes(extras, digitos) {
    const lista = document.getElementById('resumo-decoracoes');
    const marcadas = escolhas.querySelectorAll('input[name="decoracao"]:checked');
    lista.replaceChildren();
    lista.hidden = marcadas.length === 0;
    document.getElementById('sem-decoracoes').hidden = !lista.hidden;
    let total = 0;
    for (const item of marcadas) {
        let texto = item.dataset.nome.trim();
        extras.push(texto);
        let preco = precoDoElemento(item);
        if (item === vela && digitos) {
            preco *= digitos.length;
            texto = digitos.length + ' × Vela (' + digitos + ')';
        }
        adicionarLinha(lista, texto + ' · ' + mostrarPreco(preco));
        total += preco;
    }
    return total;
}

// recalcula o preço total, atualiza todo o resumo lateral e redesenha o bolo no canvas
function atualizarResumo() {
    const nome = document.getElementById('nome-bolo').value.trim();
    document.getElementById('resumo-nome').textContent = nome || 'O meu bolo';
    const tamanho = document.getElementById('tamanho').selectedOptions[0];
    const resumo = document.getElementById('resumo-tamanho');
    let total = precoDoElemento(tamanho);
    resumo.textContent = 'Por escolher';
    if (tamanho && tamanho.value) resumo.textContent = tamanho.dataset.nome + ' · ' + mostrarPreco(total);

    numeroVelas.disabled = !vela || !vela.checked;
    document.getElementById('opcaoVelas').hidden = numeroVelas.disabled;
    const digitos = numeroVelas.disabled ? '' : numeroVelas.value;
    const pares = [];
    const extras = [];
    const pronto = validarTopo();
    const cobertura = resumoCobertura(pronto);

    total += resumoCamadas(pares);
    total += precoDoElemento(cobertura);
    total += resumoDecoracoes(extras, digitos);
    formulario.elements.totalVisto.value = total;
    document.getElementById('total').textContent = mostrarPreco(total);
    const nomeCobertura = cobertura ? cobertura.dataset.nome : '';
    desenharBolo(canvas, pares, nomeCobertura, pronto ? extras : [], digitos, tamanho && tamanho.value);
}

// atualiza a numeração, botões de remover, visibilidade dos recheios e avisos de cada camada
function atualizarCamadas() {
    const linhas = camadas.children;
    const limite = linhas.length >= 4;
    let incompleta = false;
    let faltaTopo = false;
    let temRecheio = false;

    for (let i = 0; i < linhas.length; i++) {
        const camada = linhas[i];
        const massa = camada.querySelector('.massa');
        const recheio = camada.querySelector('.recheio');
        const remover = camada.querySelector('.remover');
        camada.querySelector('legend').textContent = 'Camada ' + (i + 1);
        remover.hidden = linhas.length === 1;
        remover.setAttribute('aria-label', 'Remover camada ' + (i + 1));

        // se a camada anterior tem recheio, esta precisa obrigatoriamente de massa
        const precisaMassa = temRecheio && !massa.value;
        if (!massa.value) incompleta = true;
        if (precisaMassa) faltaTopo = true;
        massa.setCustomValidity(precisaMassa ? 'Escolhe uma massa por cima do recheio.' : '');

        // na última camada 4.ª ou sem massa escolhida, esconde e limpa o recheio
        const ocultar = i === 3 || !massa.value || recheio.options.length < 2;
        recheio.closest('label').hidden = ocultar;
        if (ocultar) recheio.value = '';
        temRecheio = Boolean(recheio.value);
    }
    adicionar.hidden = limite;
    adicionar.disabled = limite || semIngredientes || incompleta;
    const avisoMassa = document.getElementById('aviso-massa');
    avisoMassa.hidden = !faltaTopo;
    avisoMassa.textContent = faltaTopo ? 'Escolhe a massa que vai por cima do recheio.' : '';
    atualizarResumo();
}

// clona o modelo HTML de uma camada e adiciona-a ao formulário
function adicionarCamada() {
    const camada = modelo.content.firstElementChild.cloneNode(true);
    camadas.appendChild(camada);
    atualizarCamadas();
    return camada;
}
adicionar.addEventListener('click', function () {
    const camada = adicionarCamada();
    camada.querySelector('.massa').focus();
});
// remove uma camada quando o utilizador clica no respetivo botão
camadas.addEventListener('click', function (evento) {
    const botao = evento.target.closest('.remover');
    if (!botao || camadas.children.length <= 1)
        return;
    const linha = botao.closest('fieldset');
    // se apagar a última camada, limpa o recheio da anterior para o topo continuar válido
    if (!linha.nextElementSibling)
        linha.previousElementSibling.querySelector('.recheio').value = '';
    linha.remove();
    atualizarCamadas();
    if (!adicionar.disabled)
        adicionar.focus();
});

// cria ou remove automaticamente a camada seguinte ao escolher/limpar um recheio
camadas.addEventListener('input', evento => {
    const campo = evento.target;
    const linha = campo.closest('fieldset');
    const seguinte = linha.nextElementSibling;
    if (campo.matches('.recheio')) {
        if (campo.value && !seguinte && camadas.children.length < 4) {
            const nova = adicionarCamada();
            nova.dataset.automatica = 'sim';
            nova.querySelector('.massa').focus();
        }
        else if (!campo.value && seguinte && seguinte.dataset.automatica === 'sim'
            && !seguinte.querySelector('.massa').value) {
            seguinte.remove();
        }
    }
    else if (campo.value)
        delete linha.dataset.automatica;
    atualizarCamadas();
});
escolhas.addEventListener('input', atualizarResumo);
adicionarCamada();
// carrega os dados iniciais vindos do servidor (ex: ao editar/duplicar um bolo ou continuar um rascunho)
const inicio = JSON.parse(document.getElementById('dados').dataset.bolo);
// preenche todo o formulário com os dados de um objeto de bolo
function preencherBolo(inicio) {
    camadas.replaceChildren();
    adicionarCamada();
    function lista(valor) {
        if (Array.isArray(valor)) return valor;
        return [valor];
    }
    const massas = inicio.sabores ? [inicio.massa, inicio.massa] : lista(inicio.massa).slice(0, 4);
    const recheios = lista(inicio.recheio);
    massas.forEach((v, i) => {
        const linha = i ? adicionarCamada() : camadas.firstElementChild;
        linha.querySelector('.massa').value = v;
        linha.querySelector('.recheio').value = recheios[i] || '';
    });
    for (const chave of ['nome', 'tamanho', 'cobertura', 'data', 'observacoes', 'numeroVelas']) {
        const campo = formulario.elements.namedItem(chave);
        if (campo)
            campo.value = inicio[chave] || '';
    }
    const selecionadas = lista(inicio.decoracao).map(String);
    for (const opcao of formulario.querySelectorAll('[name="decoracao"]')) {
        opcao.checked = selecionadas.includes(opcao.value);
    }
    if (camadas.children.length < 4 && camadas.lastElementChild.querySelector('.recheio').value)
        adicionarCamada();
    atualizarCamadas();
    if ((inicio.acao === 'reservar') !== !pedido.hidden)
        abrirPedido.click();
    atualizarResumo();
}
if (inicio) preencherBolo(inicio);

// gestão de rascunhos locais (localStorage) para não perder o bolo a meio
document.addEventListener('DOMContentLoaded', function () {
    const dados = document.getElementById('dados').dataset;
    const chaveLocal = 'doce.v4.' + dados.dono + '.' + dados.modo;
    const campos = formulario.elements;
    let anterior;
    try {
        anterior = JSON.parse(localStorage.getItem(chaveLocal));
    } catch {
        avisar('O navegador não conseguiu ler o rascunho.', 'warning');
    }

    let aRecuperar = false;
    // guarda o estado atual do formulário no localStorage do browser
    function guardarLocal() {
        if (aRecuperar) return;
        const bolo = {
            rascunhoId: campos.rascunhoId.value,
            nome: campos.nome.value, tamanho: campos.tamanho.value,
            massa: [], recheio: [], decoracao: [],
            cobertura: campos.cobertura?.value || '',
            numeroVelas: numeroVelas.disabled ? '' : numeroVelas.value,
            acao: pedido.hidden ? 'guardar' : 'reservar',
            data: dataPedido.value, observacoes: campos.observacoes.value
        };
        for (const linha of camadas.children) {
            bolo.massa.push(linha.querySelector('.massa').value);
            bolo.recheio.push(linha.querySelector('.recheio').value);
        }
        for (const item of formulario.querySelectorAll('[name="decoracao"]:checked'))
            bolo.decoracao.push(item.value);
        try {
            localStorage.setItem(chaveLocal, JSON.stringify(bolo));
            return true;
        } catch {
            if (!formulario.dataset.avisei) avisar('Não foi possível guardar neste navegador.', 'warning');
            formulario.dataset.avisei = 'sim';
        }
    }

    // restaura um rascunho guardado e avisa se algum ingrediente deixou de estar disponível
    function recuperar(bolo) {
        campos.rascunhoId.value = bolo.rascunhoId;
        aRecuperar = true;
        preencherBolo(bolo);
        aRecuperar = false;
        let falta = false;
        for (const nome of ['massa','recheio','cobertura','decoracao','tamanho']) {
            const valores = Array.isArray(bolo[nome]) ? bolo[nome] : [bolo[nome]];
            const opcoes = formulario.querySelectorAll('[name="'+nome+'"] option, input[name="'+nome+'"]');
            for (const valor of valores)
                if (valor && !Array.from(opcoes).some(o => o.value === String(valor))) falta = true;
        }
        if (falta) {
            const aviso = document.createElement('p');
            aviso.className = 'alert alert-warning';
            aviso.textContent = 'Há opções indisponíveis. Revê as camadas, a cobertura e as decorações.';
            formulario.before(aviso);
        } else avisar('Bolo recuperado com os preços atuais.', 'info');
        return guardarLocal();
    }

    // gera um identificador único para este rascunho
    campos.rascunhoId.value = crypto.randomUUID ? crypto.randomUUID() :
        Date.now() + '-' + Math.random().toString(36).slice(2);
    const temAnterior = anterior && Array.isArray(anterior.massa) &&
        anterior.massa.length >= 1 && anterior.massa.length <= 4;

    // aplica o rascunho criado como visitante e apaga a cópia temporária de visitante
    function usarVisitante() {
        if (!recuperar(inicio)) return;
        const visitante = 'doce.v4.visitante.novo';
        try {
            const origem = JSON.parse(localStorage.getItem(visitante));
            if (origem && origem.rascunhoId === inicio.rascunhoId)
                localStorage.removeItem(visitante);
        } catch {
            avisar('Não foi possível limpar o rascunho de visitante.', 'warning');
        }
    }

    // decide automaticamente ou pergunta ao utilizador qual rascunho quer manter
    if (inicio && inicio.rascunhoId) {
        if (temAnterior && anterior.rascunhoId !== inicio.rascunhoId) {
            perguntar('Tens dois bolos por terminar',
                'O bolo de visitante vai substituir o rascunho da conta se o escolheres. Qual queres continuar?',
                'Usar bolo de visitante', usarVisitante,
                'Manter bolo da conta', () => recuperar(anterior));
        } else {
            usarVisitante();
        }
    } else if (temAnterior) {
        perguntar('Bolo por terminar', 'Queres continuar o bolo que deixaste por terminar?',
            'Continuar bolo', () => recuperar(anterior), 'Começar de novo', function () {
                try { localStorage.removeItem(chaveLocal); } catch {}
                if (inicio) guardarLocal();
            });
    } else if (inicio) guardarLocal();

    // guarda o rascunho sempre que o utilizador altera o formulário
    formulario.addEventListener('input', guardarLocal);
    formulario.addEventListener('change', guardarLocal);
    formulario.addEventListener('click', function (e) {
        if (e.target.closest('.remover, #adicionar-camada, #abrir-pedido')) guardarLocal();
    });
    formulario.addEventListener('submit', guardarLocal);
});
