// Controle no celular de Streets of São Paulo: botões, conexão (PeerJS) e estado.
(function () {
  var PROTOCOLO = 3, PREFIXO = 'streets-sp-ctl-';
  var $ = function (id) { return document.getElementById(id); };
  var peer = null, ligacao = null, codigo = '', dedos = new Map(), ultimo = '[]', ultimaNoticia = 0, relogio = null, jogador = -1;

  function limpar(t) { return String(t).toUpperCase().replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ2-9]/g, '').slice(0, 5); }
  function situacao(t) { $('situacao').textContent = t; }
  // Jogadores 1 a 4 (amarelo, azul, verde e rosa), como no jogo; lembrado para voltar à mesma vaga ao reconectar.
  function quem() { return jogador < 0 ? '' : 'Jogador ' + (jogador + 1) + ' · '; }
  function lembrar(j) {
    jogador = j;
    $('situacao').style.color = ['#ffe14d', '#49d6ff', '#7dffb0', '#ff7ad9'][j] || '#ffe14d';
    try { sessionStorage.setItem('streets-jogador', String(j)); } catch (e) {}
  }
  function vagaAnterior() {
    try { var v = sessionStorage.getItem('streets-jogador'); return v >= '0' && v <= '3' && v.length === 1 ? Number(v) : -1; } catch (e) { return -1; }
  }

  function pedirCodigo(motivo) {
    fechar();
    $('motivo').textContent = motivo;
    $('codigo').value = codigo;
    $('entrada').hidden = false;
  }
  function fechar() {
    clearInterval(relogio);
    var p = peer; peer = null; ligacao = null;
    if (p) p.destroy();
  }
  function conectar() {
    fechar();
    $('entrada').hidden = true;
    situacao('Conectando à sala ' + codigo + '...');
    if (!window.Peer) { pedirCodigo('Sem acesso ao serviço de conexão. Confira a internet e recarregue.'); return; }
    var meu = peer = new Peer({ config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } });
    var prazo = setTimeout(function () {
      if (peer === meu && !(ligacao && ligacao.open)) pedirCodigo('Não deu para conectar. Use o mesmo Wi-Fi do jogo e confira o código.');
    }, 20000);
    meu.on('open', function () {
      var c = ligacao = meu.connect(PREFIXO + codigo, { reliable: true, serialization: 'raw', metadata: { j: vagaAnterior() } });
      c.on('open', function () {
        clearTimeout(prazo);
        ultimaNoticia = Date.now();
        situacao(quem() + 'Conectado');
        enviar(true);
        relogio = setInterval(bater, 1000);
        bater();
      });
      c.on('data', function (d) {
        var m; try { m = JSON.parse(d); } catch (e) { return; }
        ultimaNoticia = Date.now();
        if (m.t === 'ola') { lembrar(m.j); situacao(quem() + 'Conectado'); }
        if (m.t === 'pong') situacao(quem() + 'Conectado · atraso ' + Math.round((performance.now() - m.i) / 2) + ' ms');
        if (m.t === 'velho') situacao('Versões diferentes. Recarregue o jogo e esta página.');
        if (m.t === 'sessao') {
          window.sessaoDoJogo = { s: String(m.s), u: String(m.u), j: jogador < 0 ? 0 : jogador };
          dispatchEvent(new CustomEvent('sessao-do-jogo', { detail: window.sessaoDoJogo }));
        }
        if (m.t === 'cheia') pedirCodigo('A sala está cheia: já há quatro jogadores.');
      });
      c.on('close', function () { if (ligacao === c) pedirCodigo('A conexão caiu.'); });
    });
    meu.on('error', function (e) {
      if (peer !== meu || (ligacao && ligacao.open)) return;
      pedirCodigo(e.type === 'peer-unavailable' ? 'Sala não encontrada. Confira o código na tela do jogo.'
        : 'Não deu para conectar. Tente de novo.');
    });
  }
  function bater() {
    if (!ligacao || !ligacao.open) return;
    ligacao.send(JSON.stringify({ t: 'ping', v: PROTOCOLO, i: performance.now() }));
    if (Date.now() - ultimaNoticia > 5000) situacao('O jogo não responde. Deixe a tela dele aberta.');
  }

  function apertados() {
    var s = new Set();
    dedos.forEach(function (d) { d.botoes.forEach(function (b) { s.add(b); }); });
    return Array.from(s).sort();
  }
  function enviar(sempre) {
    var lista = apertados(), texto = JSON.stringify(lista);
    document.querySelectorAll('[data-b]').forEach(function (el) { el.classList.toggle('on', lista.indexOf(el.dataset.b) >= 0); });
    [['e', 'esquerda'], ['d', 'direita'], ['c', 'cima'], ['b', 'baixo']].forEach(function (p) {
      document.querySelector('#direcional .' + p[0]).classList.toggle('on', lista.indexOf(p[1]) >= 0);
    });
    if (!sempre && texto === ultimo) return;
    // Vibra só quando aparece um botão novo (o iPhone não permite).
    var antes = JSON.parse(ultimo);
    if (navigator.vibrate && lista.some(function (b) { return antes.indexOf(b) < 0; })) navigator.vibrate(12);
    ultimo = texto;
    if (ligacao && ligacao.open) ligacao.send(JSON.stringify({ t: 'b', v: PROTOCOLO, s: lista }));
  }

  // Direção pelo ângulo a partir do centro, com diagonais.
  function direcoes(x, y) {
    var r = $('direcional').getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
    var dist = Math.hypot(dx, dy), lista = [];
    if (dist < r.width * 0.1) return lista;
    if (Math.abs(dx) > dist * 0.38) lista.push(dx < 0 ? 'esquerda' : 'direita');
    if (Math.abs(dy) > dist * 0.38) lista.push(dy < 0 ? 'cima' : 'baixo');
    return lista;
  }
  function sob(x, y) {
    var el = document.elementFromPoint(x, y), b = el && el.closest('[data-b]');
    return b ? [b.dataset.b] : [];
  }
  addEventListener('pointerdown', function (e) {
    if (!$('entrada').hidden || e.target.closest('#contas')) return;  // o botão de conta é um clique comum
    e.preventDefault();
    var direcional = !!e.target.closest('#direcional');
    dedos.set(e.pointerId, { direcional: direcional, botoes: direcional ? direcoes(e.clientX, e.clientY) : sob(e.clientX, e.clientY) });
    if (e.target.releasePointerCapture && e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
    enviar();
  });
  addEventListener('pointermove', function (e) {
    var d = dedos.get(e.pointerId);
    if (!d) return;
    d.botoes = d.direcional ? direcoes(e.clientX, e.clientY) : sob(e.clientX, e.clientY);
    enviar();
  });
  function levantar(e) { if (dedos.delete(e.pointerId)) enviar(); }
  addEventListener('pointerup', levantar);
  addEventListener('pointercancel', levantar);
  addEventListener('contextmenu', function (e) { e.preventDefault(); });

  var trava = null;
  function manterAcesa() {
    if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(function (t) { trava = t; }, function () {});
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { dedos.clear(); enviar(); } else manterAcesa();
  });
  addEventListener('blur', function () { dedos.clear(); enviar(); });
  addEventListener('pointerup', function () { if (!trava || trava.released) manterAcesa(); });

  $('entrada').addEventListener('submit', function (e) {
    e.preventDefault();
    codigo = limpar($('codigo').value);
    if (codigo.length === 5) conectar(); else $('motivo').textContent = 'O código tem 5 letras ou números.';
  });

  codigo = limpar(new URLSearchParams(location.search).get('sala') || '');
  manterAcesa();
  if (codigo.length === 5) conectar(); else pedirCodigo('Digite o código que aparece na tela do jogo.');
})();
