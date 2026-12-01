// Service worker do SISTID: offline-first.
// Guarda no aparelho todas as telas, scripts, estilos, a logo, as bibliotecas (jsPDF, html2canvas) e a fonte Inter.
// Sem internet, tudo abre a partir desse armazenamento (dados da última sincronização).
// Com internet, serve o que já está guardado e atualiza o armazenamento em segundo plano.
var VERSAO = "sistid-v2";
var BASE = self.registration.scope;
var LOCAIS = ["index.html", "menu.html", "visao-geral.html", "indicadores.html", "relatorios.html",
  "style.css", "menu.css", "anim.js", "sino.js", "sync.js", "conexao.js", "relatorios.js", "resumo-metas.js",
  "exportar.js", "logo-sistid.png"].map(function (a) { return new URL(a, BASE).href; });
var CDN = [
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"
];
var FONTE_CSS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";
var HOSTS = ["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

// Endereços locais são guardados sem a parte "?..." (index.html?tela=x e index.html são o mesmo arquivo)
function chave(url) {
  var u = new URL(url);
  if (u.origin !== location.origin) return url;
  if (u.pathname.slice(-1) === "/") u.pathname += "index.html";
  u.search = ""; u.hash = "";
  return u.href;
}
function guardavel(r) { return r && (r.ok || r.type === "opaque"); }

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (cache) {
    var tarefas = LOCAIS.map(function (u) { return fetch(u, { cache: "reload" }).then(function (r) { if (r.ok) return cache.put(u, r); }); });
    CDN.forEach(function (u) { tarefas.push(fetch(u, { mode: "cors" }).then(function (r) { if (r.ok) return cache.put(u, r); })); });
    // Fonte Inter: guarda o CSS e os arquivos de fonte que ele aponta
    tarefas.push(fetch(FONTE_CSS).then(function (r) {
      var copia = r.clone();
      return cache.put(FONTE_CSS, r).then(function () { return copia.text(); }).then(function (css) {
        var urls = (css.match(/https:\/\/fonts\.gstatic\.com[^)'"]+/g) || []);
        return Promise.all(urls.map(function (f) { return fetch(f).then(function (x) { if (x.ok) return cache.put(f, x); }); }));
      });
    }));
    // allSettled: se um arquivo faltar (ou a fonte falhar), o resto continua sendo guardado
    return Promise.allSettled(tarefas);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request, u = new URL(req.url);
  if (req.method !== "GET") return;
  if (u.origin !== location.origin && HOSTS.indexOf(u.hostname) < 0) return;
  // Teste de conexão (conexao.js): sempre vai à rede, nunca ao armazenamento
  if (u.searchParams.has("ping")) { e.respondWith(fetch(req)); return; }

  e.respondWith(caches.open(VERSAO).then(function (cache) {
    var k = chave(req.url);
    return cache.match(k).then(function (guardado) {
      var rede = fetch(req).then(function (r) {
        if (guardavel(r)) cache.put(k, r.clone());
        return r;
      });
      if (guardado) { rede.catch(function () {}); return guardado; }   // offline-first
      return rede.catch(function () {
        if (req.mode === "navigate") return cache.match(new URL("index.html", BASE).href);
        return new Response("", { status: 503, statusText: "Offline" });
      });
    });
  }));
});

// Pedido de atualização (ao voltar a internet): baixa de novo os arquivos do sistema e diz quantos mudaram
self.addEventListener("message", function (e) {
  if (!e.data || e.data.tipo !== "atualizar") return;
  var porta = e.ports && e.ports[0];
  e.waitUntil(atualizar().then(function (n) { if (porta) porta.postMessage({ alterados: n }); },
                               function () { if (porta) porta.postMessage({ alterados: 0, erro: true }); }));
});
function atualizar() {
  return caches.open(VERSAO).then(function (cache) {
    return cache.keys().then(function (reqs) {
      var locais = reqs.filter(function (r) { return new URL(r.url).origin === location.origin; });
      return Promise.all(locais.map(function (r) {
        return fetch(r.url, { cache: "reload" }).then(function (nova) {
          if (!nova.ok) return 0;
          return cache.match(r).then(function (velha) {
            var cp = nova.clone();
            var cmp = velha ? Promise.all([velha.clone().arrayBuffer(), nova.clone().arrayBuffer()]).then(function (b) {
              return b[0].byteLength !== b[1].byteLength || new Uint8Array(b[0]).some(function (v, i) { return v !== new Uint8Array(b[1])[i]; });
            }) : Promise.resolve(true);
            return cmp.then(function (mudou) { return cache.put(r, cp).then(function () { return mudou ? 1 : 0; }); });
          });
        }).catch(function () { return 0; });
      })).then(function (rs) { return rs.reduce(function (a, b) { return a + b; }, 0); });
    });
  });
}
