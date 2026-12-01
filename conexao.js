// Controle de conexão do SISTID (roda só na moldura index.html).
//  - Registra o service worker (sw.js), que deixa o site funcionar offline.
//  - Detecta quando a internet cai: mostra o aviso no canto inferior direito por 4 segundos (com X para fechar).
//  - Detecta quando ela volta: atualiza os arquivos guardados, renova a data da sincronização
//    e avisa as telas abertas (sync.js) para se atualizarem.
(function () {
  var CH = "sistid-sincronizacao", TEMPO = 4000, INTERVALO = 4000;
  var online = navigator.onLine !== false, timer = null, aviso = null;
  window.__sistidOnline = online;

  // ---- service worker ----
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }

  // ---- aviso (pop-up) ----
  var css = document.createElement("style");
  css.textContent =
    ".aviso-offline{position:fixed;right:24px;bottom:24px;z-index:1000;box-sizing:border-box;width:340px;max-width:calc(100vw - 48px);" +
    "display:flex;align-items:flex-start;gap:12px;padding:16px;background:#FCE6B8;border:1px solid #E5CB94;border-radius:7px;" +
    "box-shadow:0 4px 14px rgba(0,0,0,.12);font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;animation:avOff .25s ease-out}" +
    ".aviso-offline[hidden]{display:none}" +
    ".aviso-offline .av-txt{flex:1;min-width:0}" +
    ".aviso-offline b{display:block;margin:0 0 4px;font-size:16px;font-weight:500;line-height:1.3;color:#000}" +
    ".aviso-offline p{margin:0;font-size:14px;font-weight:400;line-height:1.4;color:#656565}" +
    ".aviso-offline button{flex:none;display:grid;place-items:center;width:20px;height:20px;padding:0;margin:0;border:0;background:none;cursor:pointer;color:#000;border-radius:4px}" +
    ".aviso-offline button svg{width:20px;height:20px;fill:currentColor}" +
    ".aviso-offline button:focus-visible{outline:2px solid #A77C20;outline-offset:2px}" +
    "@keyframes avOff{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
    "@media (max-width:600px){.aviso-offline{right:16px;bottom:16px;max-width:calc(100vw - 32px)}}" +
    "@media (prefers-reduced-motion:reduce){.aviso-offline{animation:none}}";
  document.head.appendChild(css);

  function p(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(d) { return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear() + " · " + p(d.getHours()) + ":" + p(d.getMinutes()); }
  function ultima() { try { var v = localStorage.getItem(CH); return v ? new Date(v) : null; } catch (e) { return null; } }

  function criarAviso() {
    aviso = document.createElement("div");
    aviso.className = "aviso-offline"; aviso.hidden = true;
    aviso.setAttribute("role", "status"); aviso.setAttribute("aria-live", "polite");
    aviso.innerHTML = '<div class="av-txt"><b></b><p></p></div>' +
      '<button type="button" aria-label="Fechar aviso"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>';
    aviso.querySelector("button").addEventListener("click", fechar);
    document.body.appendChild(aviso);
  }
  function fechar() { if (aviso) aviso.hidden = true; clearTimeout(timer); }
  function mostrar(titulo, texto) {
    if (!aviso) criarAviso();
    aviso.querySelector("b").textContent = titulo;
    aviso.querySelector("p").textContent = texto;
    aviso.hidden = false;
    clearTimeout(timer); timer = setTimeout(fechar, TEMPO);
  }
  function textoDados(prefixo) {
    var u = ultima();
    return u && !isNaN(u) ? prefixo + fmt(u) + "." : "Você continua vendo os dados já carregados neste aparelho.";
  }
  function mostrarOffline() { mostrar("Você está desconectado", textoDados("Você continua vendo os dados da última sincronização, de ")); }

  // ---- avisa as telas (iframes) ----
  function avisarTelas(sync, alterados) {
    Array.prototype.forEach.call(document.querySelectorAll("iframe"), function (f) {
      try { f.contentWindow.postMessage({ sistid: "conexao", online: online, sync: !!sync, alterados: alterados || 0 }, location.origin); } catch (e) {}
    });
  }

  // ---- teste real de conexão (o navegador às vezes diz "online" sem internet) ----
  function verificar() {
    if (navigator.onLine === false) return Promise.resolve(false);
    var ctl = window.AbortController ? new AbortController() : null, t = ctl && setTimeout(function () { ctl.abort(); }, 3000);
    return fetch("sw.js?ping=" + Date.now(), { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(t); return r.status < 500; })
      .catch(function () { clearTimeout(t); return false; });
  }

  // ---- ao voltar a internet: atualiza os dados ----
  function pedirAtualizacao() {
    if (!("serviceWorker" in navigator)) return Promise.resolve(0);
    return navigator.serviceWorker.ready.then(function (reg) {
      return new Promise(function (ok) {
        if (!reg.active) return ok(0);
        var canal = new MessageChannel(), fim = setTimeout(function () { ok(0); }, 20000);
        canal.port1.onmessage = function (m) { clearTimeout(fim); ok((m.data && m.data.alterados) || 0); };
        reg.active.postMessage({ tipo: "atualizar" }, [canal.port2]);
      });
    }).catch(function () { return 0; });
  }
  function telaOcupada(f) {
    try {
      var d = f.contentDocument, a = d.activeElement;
      return !!(d.querySelector("dialog[open]") || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
    } catch (e) { return false; }
  }
  function sincronizarAgora() {
    return pedirAtualizacao().then(function (alterados) {
      try { localStorage.setItem(CH, new Date().toISOString()); } catch (e) {}
      avisarTelas(true, alterados);
      // Se algum arquivo do sistema mudou, recarrega a tela aberta (exceto se a pessoa estiver digitando ou com uma janela aberta;
      // nesse caso a versão nova aparece na próxima vez que ela abrir a tela).
      var tela = document.getElementById("tela");
      if (alterados && tela && tela.contentWindow && !telaOcupada(tela)) { try { tela.contentWindow.location.reload(); } catch (e) {} }
    });
  }

  // Caiu: avisa NA HORA (sem esperar teste algum)
  function cair() {
    if (!online) return;
    online = false; window.__sistidOnline = false;
    avisarTelas(false); mostrarOffline();
  }
  // Voltou: avisa NA HORA e confirma/atualiza em seguida (se a confirmação falhar, volta para offline)
  function voltar() {
    if (online) return;
    online = true; window.__sistidOnline = true;
    avisarTelas(false);
    mostrar("Conexão restabelecida", "Atualizando os dados…");
    verificar().then(function (ok) {
      if (!ok) { cair(); return; }
      return sincronizarAgora().then(function () {
        if (online && aviso && !aviso.hidden) aviso.querySelector("p").textContent = textoDados("Dados atualizados em ");
      });
    });
  }
  function checar() { verificar().then(function (ok) { ok ? voltar() : cair(); }); }

  window.addEventListener("offline", cair);
  window.addEventListener("online", voltar);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) checar(); });
  // Rede que cai sem o navegador perceber (Wi-Fi sem internet): teste curto e frequente
  setInterval(function () { if (!document.hidden) checar(); }, INTERVALO);

  // Telas que terminam de carregar perguntam como está a conexão
  window.addEventListener("message", function (e) {
    if (e.origin === location.origin && e.data && e.data.sistid === "pergunta") avisarTelas(false);
  });

  // Abriu o site já sem internet? Mostra o aviso também.
  if (!online) { online = true; window.__sistidOnline = true; var ini = function () { cair(); }; document.body ? ini() : document.addEventListener("DOMContentLoaded", ini); }
  else checar();
})();
