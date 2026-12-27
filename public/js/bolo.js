// Desenho da vista em corte, da base para o topo.

function desenharBolo(canvas, camadas, cobertura, extras = [], numero = '', tamanho = 'medio') {
    const ctx = canvas.getContext('2d');
    // mapa de cores conhecidas para cada sabor
    const cores = {
        chocolate: '#70402f', baunilha: '#f1c379', morango: '#da4564',
        chantili: '#fff7ed', 'ovos moles': '#f8ac26', limão: '#ffe379',
        'red velvet': '#a63340', cenoura: '#e69239', coco: '#f8e9c9',
        'frutos vermelhos': '#aa234e', caramelo: '#c46929', pistácio: '#a5b66e',
        ganache: '#482525', 'creme de queijo': '#fff4d7', 'chocolate branco': '#ffedc1'
    };
    // devolve a cor de um sabor (ou gera uma cor consistente se for um sabor novo)
    function cor(nome) {
        if (!nome)
            return '#e8dcd4';
        const conhecida = cores[nome.toLowerCase()];
        if (conhecida) return conhecida;
        // O mesmo sabor recebe sempre a mesma cor.
        let soma = 0;
        for (const letra of nome) soma += letra.charCodeAt(0);
        return 'hsl(' + (soma % 360) + ' 44% 69%)';
    }
    // função auxiliar para desenhar uma elipse preenchida (migalhas, creme, flores, chamas)
    function oval(x, y, a, b, c) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    // ajusta a escala e o centro do desenho no canvas e limpa o frame anterior
    ctx.setTransform(2, 0, 0, 2, 480, 0);
    ctx.clearRect(-240, 0, 480, 346);
    // define a largura (r) do bolo consoante o tamanho escolhido
    let r = 158;
    if (tamanho === 'pequeno') r = 124;
    if (tamanho === 'grande') r = 184;
    const dx = 52, dy = 39, l = -r - 26, d = r - 26;
    // função auxiliar para desenhar um polígono a partir de uma lista de pontos
    function forma(pontos, tinta) {
        ctx.beginPath();
        ctx.moveTo(pontos[0][0], pontos[0][1]);
        for (let i = 1; i < pontos.length; i++) {
            ctx.lineTo(pontos[i][0], pontos[i][1]);
        }
        ctx.closePath();
        ctx.fillStyle = tinta;
        ctx.fill();
    }
    // desenha o prato (sombra, rebordo e topo)
    function prato(b, c) {
        b -= 21;
        forma([[l - 20, b], [d + 14, b], [d + dx + 20, b - dy - 12], [l + dx - 12, b - dy - 12]], c);
    }
    prato(325, '#67292725');
    prato(318, '#bf9887');
    prato(313, '#fffaf3');
    // gradiente de luz para dar volume à frente do bolo
    const luz = ctx.createLinearGradient(l, 0, d, 0);
    luz.addColorStop(0, '#40160417');
    luz.addColorStop(.24, '#ffffff28');
    luz.addColorStop(1, '#44150914');
    // filtra apenas as camadas que têm massa escolhida
    const visiveis = camadas.filter(([massa]) => massa);
    if (!visiveis.length)
        return;
    let y = 276; // altura atual onde a próxima faixa vai ser desenhada, sobe da base para o topo
    // desenha uma fatia horizontal (massa, recheio ou cobertura)
    function faixa(h, c, migalhas = false) {
        const b = y;
        y -= h;
        const frente = [[l, y], [d, y], [d, b + .4], [l, b + .4]];
        const lado = [[d, y], [d + dx, y - dy], [d + dx, b - dy + .4], [d, b + .4]];
        forma(frente, c);
        forma(frente, luz);
        forma(lado, c);
        forma(lado, '#421d1640');
        // adiciona textura de migalhas nas camadas de massa
        if (migalhas)
            for (let k = 0; k < 200; k++) {
                const x = l + 3 + (k * 71.73) % (2 * r - 6);
                const z = y + 2 + ((k + 4) * 39.23) % (h - 4);
                oval(x, z, 1.35, .86, k % 2 ? '#ffffff30' : '#48180828');
            }
    }
    // define a altura de cada camada de massa consoante o número total de camadas
    const altura = [0, 49, 39, 31, 26][visiveis.length];
    let topo;
    // desenha cada par de massa + recheio
    for (const [massa, recheio] of visiveis) {
        faixa(altura, cor(massa), true);
        if (recheio)
            faixa(9, cor(recheio));
        topo = cor(recheio || massa);
    }
    // se existir cobertura, desenha uma faixa fina no topo
    if (cobertura)
        faixa(8, cor(cobertura));
    // desenha a superfície superior do bolo com um ligeiro brilho
    forma([[l, y], [d, y], [d + dx, y - dy], [l + dx, y - dy]], cobertura ? cor(cobertura) : topo);
    forma([[l, y], [d, y], [d + dx, y - dy], [l + dx, y - dy]], '#ffffff24');
    // desenha um pequeno monte de creme nas bordas da cobertura
    function creme(x, b) {
        if (!cobertura)
            return;
        oval(x, b, 8, 4, '#421c1733');
        oval(x, b - 3, 8, 6, cor(cobertura));
        oval(x - 1, b - 6, 4, 2, '#ffffff70');
    }
    // espalha os pequenos montes de creme à volta do topo do bolo
    const qtd = Math.round(2 * r / 15);
    for (let i = 0; i <= qtd; i++) {
        creme(l + dx + i * 2 * r / qtd, y - dy);
        creme(l + i * 2 * r / qtd, y);
    }
    for (let i = 1; i < 5; i++) {
        creme(l + dx * i / 5, y - dy * i / 5);
        creme(d + dx * i / 5, y - dy * i / 5);
    }
    y -= dy / 2; // sobe a ref. vertical para o centro do topo (para as decorações)
  
    // prepara a lista de extras e desenha cada enfeite (exceto a vela)
    const decoracoes = extras.map(e => e.toLowerCase());
    const enfeites = decoracoes.filter(e => e !== 'vela');
    enfeites.forEach((e, i) => {
        const x = (i % 2 ? -1 : 1) * (r - 30 - 24 * Math.floor(i / 2) % 90);
        const b = y + 8 * Math.sin(i * 3);
        if (e === 'granulado') {
            for (let k = 0; k < 54; k++) {
                ctx.fillStyle = ['#a12849', '#ed9640', '#fff8dc', '#714832'][k % 4];
                ctx.fillRect(Math.sin(k * 14) * (r - 22), y + Math.cos(k * 11) * 11, 5, 3);
            }
        }
        else if (e === 'flores') {
            for (let k = 0; k < 6; k++)
                oval(x + 11 * Math.cos(k * 1.047), b - 12 + 11 * Math.sin(k * 1.047), 8, 8, '#e87994');
            oval(x, b - 12, 7, 7, '#ffd57b');
        }
        else if (e === 'macarons') {
            oval(x, b - 13, 18, 14, '#de759c');
            ctx.fillStyle = '#ffecc9';
            ctx.fillRect(x - 18, b - 15, 36, 5);
        }
        else {
            oval(x, b - 9, 15, 14, cor(e));
            oval(x - 4, b - 14, 4, 3, '#ffffff88');
        }
    });
    // se o extra "vela" estiver selecionado, desenha a vela simples ou com os algarismos do número
    if (decoracoes.includes('vela')) {
        const digitos = numero || ' ';
        Array.from(digitos).forEach((d, i) => {
            const x = (i - (digitos.length - 1) / 2) * 41;
            ctx.fillStyle = '#963149';
            ctx.fillRect(x - 3, y - 17, 6, 20);
            if (numero) {
                ctx.font = 'bold 59px Georgia';
                ctx.textAlign = 'center';
                ctx.lineWidth = 6;
                ctx.strokeStyle = '#fff4e0';
                ctx.strokeText(d, x, y - 9);
                ctx.fillText(d, x, y - 9);
            }
            else
                ctx.fillRect(x - 6, y - 51, 12, 52);
            // desenha a chama no topo
            oval(x, y - 61, 6, 10, '#ee811f');
            oval(x, y - 59, 3, 6, '#ffe58f');
        });
    }
}
// desenha automaticamente todos os <canvas> que já trazem os sabores no atributo data-sabores
document.querySelectorAll('canvas[data-sabores]').forEach(canvas => {
    const [m, r, c] = JSON.parse(canvas.dataset.sabores);
    desenharBolo(canvas, [[m, r], [m, null]], c);
});