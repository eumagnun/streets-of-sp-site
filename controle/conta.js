// Login opcional com o Google na página do controle (Firebase Authentication).
// Grava em contas/<uid> o nome e a ligação com a sessão do jogo; as regras do banco só deixam
// cada pessoa escrever na própria conta. Sem apiKey em firebase-config.json, o botão não aparece.
const VERSAO = 'https://www.gstatic.com/firebasejs/13.4.0/';
const botao = document.getElementById('conta');
const apagar = document.getElementById('apagar-conta');
let config, auth, firebase, sessao = null, ligada = '';

async function ligar() {
  const usuario = auth && auth.currentUser;
  if (!usuario) return;
  const dados = { nome: (usuario.displayName || '').slice(0, 80), ultimo: { '.sv': 'timestamp' } };
  const chave = sessao && usuario.uid + sessao.s;
  if (sessao && chave !== ligada) {
    dados['sessoes/' + sessao.s] = { jogo: sessao.u, jogador: sessao.j, em: { '.sv': 'timestamp' } };
  }
  try {
    const token = await usuario.getIdToken();
    const r = await fetch(`${config.databaseURL}/contas/${usuario.uid}.json?print=silent&auth=${token}`,
      { method: 'PATCH', body: JSON.stringify(dados) });
    if (r.ok && chave) ligada = chave;
  } catch (e) { /* sem rede: tenta na próxima mensagem do jogo */ }
}

// A página do controle avisa quando o jogo informa a sessão.
addEventListener('sessao-do-jogo', (e) => { sessao = e.detail; ligar(); });

function mostrar(usuario) {
  const nome = usuario && (usuario.displayName || '').split(' ')[0];
  botao.textContent = usuario ? `Olá, ${nome || 'jogador'} · sair` : 'Entrar com Google';
  botao.hidden = false;
  apagar.hidden = !usuario;
  apagar.textContent = 'apagar meus dados';
}

// Dois toques para confirmar: apaga o registro da conta no banco e sai.
async function apagarDados() {
  if (apagar.textContent !== 'toque de novo para apagar') { apagar.textContent = 'toque de novo para apagar'; return; }
  const usuario = auth.currentUser;
  try {
    const token = await usuario.getIdToken();
    const r = await fetch(`${config.databaseURL}/contas/${usuario.uid}.json?auth=${token}`, { method: 'DELETE' });
    if (!r.ok) throw new Error(r.status);
    sessao = null; window.sessaoDoJogo = null; ligada = '';
    await firebase.signOut(auth);
    botao.textContent = 'Dados apagados · entrar';
  } catch (e) { apagar.textContent = 'não foi possível; tentar de novo'; }
}

(async function () {
  try {
    config = await (await fetch('firebase-config.json', { cache: 'no-cache' })).json();
    if (!config.apiKey) return;
    const [app, a] = await Promise.all([import(VERSAO + 'firebase-app.js'), import(VERSAO + 'firebase-auth.js')]);
    firebase = a;
    auth = a.getAuth(app.initializeApp(config));
    a.onAuthStateChanged(auth, (u) => { mostrar(u); ligar(); });
    apagar.addEventListener('click', apagarDados);
    botao.addEventListener('click', async () => {
      if (auth.currentUser) { ligada = ''; await a.signOut(auth); return; }
      try {
        await a.signInWithPopup(auth, new a.GoogleAuthProvider());
      } catch (e) {
        if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
          botao.textContent = 'Não entrou. Tentar de novo';
        }
      }
    });
    if (sessao === null && window.sessaoDoJogo) { sessao = window.sessaoDoJogo; ligar(); }
  } catch (e) { /* o controle funciona sem login */ }
})();
