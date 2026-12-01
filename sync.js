// Mostra, no rodapé de cada página, a data e a hora da última sincronização.
//  - Online: a hora é a da entrada no sistema (nova aba/sessão) e é renovada quando você faz uma
//    modificação (por exemplo, gerar um relatório), chamando window.sincronizar().
//  - Offline: a data NÃO muda (os dados exibidos continuam sendo os da última sincronização) e o rodapé avisa isso.
//  - Ao voltar a internet, a moldura (conexao.js) atualiza os arquivos, renova a data e avisa esta página.
// Para atualizar dados próprios quando a conexão voltar: SISTID.aoAtualizar(function () { ...recarregar/redesenhar... });
(function () {
  var CH = "sistid-sincronizacao", SES = "sistid-sessao", ouvintes = [];
  function p(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(d) {
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " · " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function ler() { try { return localStorage.getItem(CH); } catch (e) { return null; } }
  function gravar(v) { try { localStorage.setItem(CH, v); } catch (e) {} }
  function online() {
    try { if (typeof window.top.__sistidOnline === "boolean") return window.top.__sistidOnline; } catch (e) {}
    return navigator.onLine !== false;
  }

  var nova = true;
  try { nova = !sessionStorage.getItem(SES); sessionStorage.setItem(SES, "1"); } catch (e) {}
  var atual = ler();
  if ((nova || !atual) && online()) { atual = new Date().toISOString(); gravar(atual); }

  function mostrar() {
    var txt;
    if (!atual) txt = online() ? "" : "Offline · ainda não há dados sincronizados neste aparelho";
    else txt = (online() ? "Atualizado em " : "Offline · dados da última sincronização em ") + fmt(new Date(atual));
    document.querySelectorAll("[data-sync]").forEach(function (e) { e.textContent = txt; });
  }
  window.sincronizar = function () {
    if (!online()) return;            // sem internet não há sincronização: mantém a data da última
    atual = new Date().toISOString(); gravar(atual); mostrar();
  };
  window.SISTID = {
    get online() { return online(); },
    aoAtualizar: function (fn) { if (typeof fn === "function") ouvintes.push(fn); }
  };

  window.addEventListener("message", function (e) {
    var m = e.data;
    if (e.origin !== location.origin || !m || m.sistid !== "conexao") return;
    atual = ler() || atual; mostrar();
    if (m.online && m.sync) ouvintes.forEach(function (fn) { try { fn(); } catch (x) {} });
  });
  window.addEventListener("storage", function (e) { if (e.key === CH) { atual = ler() || atual; mostrar(); } });
  window.addEventListener("online", mostrar); window.addEventListener("offline", mostrar);
  mostrar();
  // Pergunta à moldura como está a conexão (caso a página abra já offline)
  try { window.parent.postMessage({ sistid: "pergunta" }, location.origin); } catch (e) {}
})();
