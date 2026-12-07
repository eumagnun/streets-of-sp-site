// Envia a sugestão ao Firebase. Qualquer pessoa grava; só o responsável pelo jogo lê (firebase/database.rules.json).
(function () {
  var BANCO = 'https://streetsofsp-default-rtdb.firebaseio.com';
  var ESPERA = 60000; // um envio por minuto neste navegador
  var $ = function (id) { return document.getElementById(id); };
  var busca = new URLSearchParams(location.search);
  var versao = (busca.get('v') || '').slice(0, 20);

  function ultimo() { try { return Number(localStorage.getItem('sugestao_em')) || 0; } catch (e) { return 0; } }
  function marcar() { try { localStorage.setItem('sugestao_em', String(Date.now())); } catch (e) {} }

  $('formulario').addEventListener('submit', function (e) {
    e.preventDefault();
    var aviso = $('aviso');
    var texto = $('mensagem').value.trim();
    if (texto.length < 5) { aviso.textContent = 'Escreva um pouco mais.'; return; }
    if ($('site').value) { aviso.textContent = 'Recebido.'; return; } // campo escondido: só robô preenche
    if (Date.now() - ultimo() < ESPERA) { aviso.textContent = 'Espere um minutinho antes de mandar outra.'; return; }
    var corpo = {
      tipo: document.querySelector('input[name=tipo]:checked').value,
      mensagem: texto,
      origem: busca.get('origem') === 'jogo' ? 'jogo' : 'site',
      em: { '.sv': 'timestamp' }
    };
    var contato = $('contato').value.trim();
    if (contato) corpo.contato = contato;
    if (/^[0-9]+\.[0-9]+\.[0-9]+$/.test(versao)) corpo.versao = versao;
    $('enviar').disabled = true;
    aviso.textContent = 'Enviando...';
    fetch(BANCO + '/sugestoes.json', { method: 'POST', body: JSON.stringify(corpo) }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      marcar();
      $('formulario').reset();
      aviso.textContent = 'Valeu! Sua mensagem chegou.';
    }).catch(function () {
      aviso.textContent = 'Não deu para enviar agora. Confira a internet e tente de novo.';
    }).finally(function () { $('enviar').disabled = false; });
  });
})();
