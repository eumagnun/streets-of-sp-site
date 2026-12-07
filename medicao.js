// Google Analytics (GA4). Só carrega depois que a pessoa aceita; a escolha fica no navegador dela.
(function () {
  var ID = 'G-3BR4RDQZTS', CHAVE = 'medicao';
  function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }

  function ligar() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  // Cliques que levam à loja: o número que interessa na divulgação.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="play.google.com/store/apps"]');
    if (a && window.gtag) gtag('event', 'clique_google_play', { link_url: a.href, transport_type: 'beacon' });
  });

  function perguntar() {
    var caixa = document.createElement('div');
    caixa.setAttribute('role', 'dialog');
    caixa.setAttribute('aria-label', 'Cookies de medição');
    caixa.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99;max-width:560px;margin:auto;' +
      'padding:14px 16px;background:#14101a;color:#f3f1ff;border:2px solid #49d6ff;border-radius:10px;' +
      'font:15px/1.45 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:10px;align-items:center';
    var raiz = document.querySelector('script[src$="medicao.js"]').getAttribute('src').replace('medicao.js', '');
    caixa.innerHTML = '<span style="flex:1 1 260px">Usamos cookies do Google Analytics para contar visitas. ' +
      '<a style="color:#49d6ff" href="' + raiz + 'privacidade/">Saiba mais</a>.</span>';
    [['Recusar', 'nao'], ['Aceitar', 'sim']].forEach(function (op) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = op[0];
      b.style.cssText = 'font:inherit;font-weight:700;padding:8px 16px;border-radius:8px;cursor:pointer;border:2px solid #ffe14d;' +
        (op[1] === 'sim' ? 'background:#ffe14d;color:#14101a' : 'background:transparent;color:#ffe14d');
      b.onclick = function () { guardar(op[1]); caixa.remove(); if (op[1] === 'sim') ligar(); };
      caixa.appendChild(b);
    });
    document.body.appendChild(caixa);
  }

  var escolha = ler();
  if (escolha === 'sim') ligar();
  else if (escolha !== 'nao') perguntar();
})();
