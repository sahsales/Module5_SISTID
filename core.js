// SISTID · Módulo 5 — código comum a todas as telas (junção de anim.js, sino.js e sync.js + exportar + perfis).
//  0. perfis   : perfil de acesso (Gestor do Programa, Liderança Indígena) e troca pela bolinha do canto
//  0b. período : filtro de período por semestre (2026.1, 2026.2, ...), compartilhado pelas telas
//  1. exportar : botão "Exportar resumo" (PDF)
//  2. anim     : animação dos gráficos
//  3. sino     : notificações na barra superior
//  4. sync     : data da última sincronização no rodapé
// Carrega no fim da página (ou antes do script da tela, em Indicadores e na Visão geral, que precisam do perfil
// para montar os links); o que mexe no HTML espera a página ficar pronta.
function pronto(fn) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn); else fn(); }

// ===== Perfis de acesso =====
// O perfil escolhido na bolinha do canto superior direito fica gravado no navegador (chave sistid-perfil).
//  - Gestor do Programa: todas as telas.
//  - Liderança Indígena: só a Visão geral. As outras telas somem do menu, os links "Ver" somem da Visão geral e das
//    notificações, e abrir uma tela bloqueada pelo endereço leva de volta à Visão geral.
// A justificativa de atraso de meta (+60 dias) é exclusiva do Gestor: o campo "justificaAtraso" (true/false) controla isso.
// Para liberar ou bloquear telas de um perfil, mude o campo "telas" (null = todas) na lista abaixo.
// Nas telas: SISTID_PERFIS.pode("indicadores.html") diz se o perfil atual pode abrir aquela tela.
(function () {
  var CH = "sistid-perfil", INICIAL = "gestor", TELAS = ["visao-geral.html", "indicadores.html", "relatorios.html"];
  var LISTA = [
    { id: "gestor", nome: "Gestor do Programa", sigla: "GE", usuario: "gestor.sistid", telas: null, justificaAtraso: true },
    { id: "lideranca", nome: "Liderança Indígena", sigla: "LI", usuario: "lideranca.sistid", telas: ["visao-geral.html"], justificaAtraso: false }
  ];
  function achar(id) { return LISTA.filter(function (p) { return p.id === id; })[0]; }
  function atual() { var id = null; try { id = localStorage.getItem(CH); } catch (e) {} return achar(id) || achar(INICIAL); }
  function nomeTela(url) { return String(url || "").split("#")[0].split("?")[0].split("/").pop(); }
  function pode(tela) { var p = atual(); return !p.telas || p.telas.indexOf(nomeTela(tela)) >= 0; }
  // Grava o novo perfil e recarrega a tela (se ela for bloqueada para o novo perfil, a trava abaixo leva à Visão geral)
  function trocar(id) {
    if (!achar(id) || atual().id === id) return;
    try { localStorage.setItem(CH, id); } catch (e) { return; }
    location.reload();
  }
  function podeJustificar() { return atual().justificaAtraso === true; }
  window.SISTID_PERFIS = { lista: LISTA, atual: atual, pode: pode, podeJustificar: podeJustificar, trocar: trocar, chave: CH };

  // Trava: tela bloqueada para o perfil atual (endereço digitado, favorito, botão voltar) volta para a Visão geral
  var aqui = nomeTela(location.pathname);
  if (aqui && !/\.html$/.test(aqui)) aqui += ".html";
  if (TELAS.indexOf(aqui) >= 0 && !pode(aqui)) {
    document.documentElement.style.display = "none";
    location.replace("visao-geral.html");
    return;
  }
  // Outra aba ou janela trocou o perfil: esta tela se refaz para o perfil novo
  window.addEventListener("storage", function (e) { if (e.key === CH && TELAS.indexOf(aqui) >= 0) location.reload(); });

  // ---- bolinha de perfil na barra superior: clicar abre a lista de perfis ----
  pronto(function () {
    var av = document.querySelector(".topo .avatar");
    if (!av || !av.parentNode) return;
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
    var cur = atual();
    var wrap = el("div", "perfil-troca"), btn = el("button", "avatar avatar-btn", cur.sigla), pop = el("div", "perfil-pop");
    btn.type = "button"; btn.setAttribute("aria-haspopup", "menu"); btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Perfil: " + cur.nome + ". Trocar perfil");
    pop.id = "perfil-pop"; pop.hidden = true; pop.setAttribute("role", "menu"); pop.setAttribute("aria-label", "Trocar perfil");
    pop.setAttribute("data-sem-print", ""); btn.setAttribute("aria-controls", pop.id);
    var cab = el("div", "perfil-cab");
    cab.appendChild(el("b", "", "Trocar perfil"));
    cab.appendChild(el("small", "", "Perfil atual: " + cur.nome));
    pop.appendChild(cab);
    LISTA.forEach(function (p) {
      var op = el("button", "perfil-op"), ok = p.id === cur.id;
      op.type = "button"; op.setAttribute("role", "menuitemradio"); op.setAttribute("aria-checked", ok ? "true" : "false");
      op.appendChild(el("span", "perfil-sg", p.sigla));
      op.appendChild(el("span", "perfil-nm", p.nome));
      if (ok) {
        var chk = el("span", "perfil-ok");
        chk.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
        op.appendChild(chk);
      }
      op.addEventListener("click", function () { if (ok) abrir(false); else trocar(p.id); });
      pop.appendChild(op);
    });
    wrap.appendChild(btn); wrap.appendChild(pop);
    av.parentNode.replaceChild(wrap, av);

    function opcoes() { return [].slice.call(pop.querySelectorAll(".perfil-op")); }
    function abrir(sim) {
      pop.hidden = !sim; btn.setAttribute("aria-expanded", sim ? "true" : "false");
      if (sim) { var o = pop.querySelector('[aria-checked="true"]') || opcoes()[0]; if (o) o.focus(); }
    }
    btn.addEventListener("click", function (e) { e.stopPropagation(); abrir(pop.hidden); });
    pop.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", function () { if (!pop.hidden) abrir(false); });
    window.addEventListener("blur", function () { if (!pop.hidden) abrir(false); }); // clique em outra moldura (menu lateral)
    document.addEventListener("keydown", function (e) {
      if (pop.hidden) return;
      if (e.key === "Escape") { abrir(false); btn.focus(); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        var os = opcoes(), i = os.indexOf(document.activeElement);
        i = e.key === "ArrowDown" ? (i + 1) % os.length : (i - 1 + os.length) % os.length;
        os[i].focus();
      }
    });
  });
})();

// ===== Período (filtro por semestre) =====
// Os períodos são semestres: AAAA.1 (janeiro a junho) e AAAA.2 (julho a dezembro). O filtro oferece, para cada ano
// desde 2026 até o ano atual, "AAAA.1 e AAAA.2" (o ano todo), "AAAA.1" e "AAAA.2". Quando a data avança para um
// ano novo, as opções desse ano aparecem sozinhas e passam a ser o padrão (ambos os semestres do ano atual).
// Uma meta pertence ao período em que foi criada (as pactuadas, que já vêm no sistema, são de 01/01/2026).
// Metas cumpridas continuam aparecendo nas listas de qualquer período; só os números da Visão geral seguem o período.
// Nas telas: var P = SISTID_PERIODO.montar(selectDoFiltro); P.atual() devolve o período escolhido
// ({ valor, rotulo, ano, sems, ini, fim, longo, curto, tudo }); SISTID_PERIODO.contem(P.atual(), data) diz se a data cai nele.
(function () {
  var ANO0 = 2026;
  function anoAtual() { return Math.max(ANO0, new Date().getFullYear()); }
  function opc(ano, sem) {
    var o = { ano: ano, tudo: !sem };
    if (sem === 1) { o.sems = [ano + ".1"]; o.ini = ano + "-01-01"; o.fim = ano + "-06-30"; o.rotulo = ano + ".1 (jan a jun)"; o.longo = "Janeiro a junho de " + ano; o.curto = "Jan – jun " + ano; }
    else if (sem === 2) { o.sems = [ano + ".2"]; o.ini = ano + "-07-01"; o.fim = ano + "-12-31"; o.rotulo = ano + ".2 (jul a dez)"; o.longo = "Julho a dezembro de " + ano; o.curto = "Jul – dez " + ano; }
    else { o.sems = [ano + ".1", ano + ".2"]; o.ini = ano + "-01-01"; o.fim = ano + "-12-31"; o.rotulo = ano + ".1 e " + ano + ".2"; o.longo = "Janeiro a dezembro de " + ano; o.curto = "Jan – dez " + ano; }
    o.valor = sem ? ano + "." + sem : String(ano);
    return o;
  }
  function opcoes() { var l = [], a; for (a = anoAtual(); a >= ANO0; a--) l.push(opc(a, 0), opc(a, 1), opc(a, 2)); return l; }
  function padrao() { return opc(anoAtual(), 0); }
  // "2026" / "2026.1" / "2026.2" -> período (serve também para anos fora da lista, como os de relatórios antigos)
  function achar(valor) {
    var m = /^(\d{4})(?:\.([12]))?$/.exec(String(valor || ""));
    return m ? opc(+m[1], m[2] ? +m[2] : 0) : padrao();
  }
  function paraIso(d) {
    var s = String(d || ""), m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    if (m) return m[3] + "-" + m[2] + "-" + m[1];
    m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
    return m ? m[1] : "";
  }
  // Data sem valor (meta sem prazo) não tem como ser enquadrada: aparece em qualquer período
  function contem(per, data) { var iso = paraIso(data); return !iso || (iso >= per.ini && iso <= per.fim); }
  // Valor da opção "ano todo" que contém a data, ou "" se esse ano ainda não está na lista
  function valorPara(data) {
    var iso = paraIso(data), v = iso && iso.slice(0, 4);
    return v && opcoes().some(function (o) { return o.valor === v; }) ? v : "";
  }
  function montar(sel) {
    sel.innerHTML = "";
    opcoes().forEach(function (o) { sel.appendChild(new Option(o.rotulo, o.valor)); });
    sel.value = padrao().valor;
    return {
      atual: function () { return achar(sel.value); },
      definir: function (v) { sel.value = v; sel.dispatchEvent(new Event("change")); },
      emPadrao: function () { return sel.value === padrao().valor; }
    };
  }
  window.SISTID_PERIODO = { opcoes: opcoes, padrao: padrao, achar: achar, contem: contem, valorPara: valorPara, paraIso: paraIso, montar: montar };
})();

// ===== Exportar resumo em PDF =====
// Qualquer botão com data-exportar="resumo-visao-geral" gera um PDF A4 da tela (cabeçalho com logo,
// sem os controles marcados com data-sem-print). Usa html2canvas + jsPDF (carregados pela própria página).
// As quebras de página caem entre os cards, para nenhum gráfico ser cortado ao meio.
(function () {
  var A4 = { w: 595.28, h: 841.89 }, ESCALA = 2, RODAPE = 30, TOPO_PAG = 20, FUNDO = "#EAF0F1";
  var TIPOS = { "resumo-visao-geral": { arquivo: "resumo-visao-geral", titulo: "Resumo · Visão geral" } };
  var timer;

  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function dataHora(d) { return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear() + " · " + p2(d.getHours()) + ":" + p2(d.getMinutes()); }
  function dataArq(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }

  function toast(texto) {
    var t = document.getElementById("toast-exportar");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast-exportar"; t.className = "toast"; t.hidden = true; t.setAttribute("role", "status"); t.setAttribute("data-sem-print", "");
      t.innerHTML = '<span></span><button type="button" aria-label="Fechar">✕</button>';
      t.querySelector("button").addEventListener("click", function () { t.hidden = true; });
      document.body.appendChild(t);
    }
    t.querySelector("span").textContent = texto; t.hidden = false;
    clearTimeout(timer); timer = setTimeout(function () { t.hidden = true; }, 5000);
  }

  // Mede, no estado de impressão (cabeçalho ligado e controles ocultos), onde começa e termina cada bloco.
  // Tudo acontece na mesma tarefa, então o navegador não chega a desenhar esse estado na tela.
  function medir(raiz, geradoEm) {
    var cab = raiz.querySelector(".so-print"), ocultos = [].slice.call(raiz.querySelectorAll("[data-sem-print]")), antes = [];
    [].forEach.call(raiz.querySelectorAll("[data-gerado]"), function (e) { e.textContent = (window.SISTID_RESUMO_PERIODO ? window.SISTID_RESUMO_PERIODO + " · " : "") + "Gerado em " + geradoEm; });
    if (cab) cab.classList.add("on");
    ocultos.forEach(function (e) { antes.push(e.style.display); e.style.display = "none"; });
    var r0 = raiz.getBoundingClientRect(), blocos = [];
    [].forEach.call(raiz.querySelectorAll(".so-print, .cabeca, .card"), function (e) {
      var r = e.getBoundingClientRect();
      if (r.height > 0) blocos.push({ a: r.top - r0.top, b: r.bottom - r0.top });
    });
    if (cab) cab.classList.remove("on");
    ocultos.forEach(function (e, i) { e.style.display = antes[i]; });
    return { alt: r0.height, blocos: blocos };
  }

  // Posições (em px do canvas) onde cada página termina. Se o limite cai dentro de um card, sobe até o topo dele.
  function cortes(total, capPrimeira, capDemais, blocos) {
    var cs = [0], ini = 0, cap = capPrimeira;
    while (total - ini > cap + 1) {
      var lim = ini + cap, corte = lim, mexeu = true, voltas = 0;
      while (mexeu && voltas++ < 50) {
        mexeu = false;
        blocos.forEach(function (b) { if (b.a > ini && b.a < corte - 1 && b.b > corte + 1) { corte = b.a; mexeu = true; } });
      }
      if (corte - ini < cap * 0.3) corte = lim; // bloco maior que a página: corta no limite
      cs.push(corte); ini = corte; cap = capDemais;
    }
    cs.push(total);
    return cs;
  }

  // Os textos dos gráficos (SVG) ganham estilo da folha de estilos, que o html2canvas não leva para dentro do SVG: copia-se o estilo calculado.
  function embutirTextosSvg(clone) {
    var vivos = document.querySelectorAll("svg text"), copias = clone.querySelectorAll("svg text");
    [].forEach.call(vivos, function (v, i) {
      var c = copias[i]; if (!c) return;
      var cs = getComputedStyle(v);
      ["font-family", "font-size", "font-weight", "fill", "text-anchor"].forEach(function (k) { c.style.setProperty(k, cs.getPropertyValue(k)); });
    });
  }

  function montarPdf(canvas, dados, titulo, geradoEm) {
    var d = new window.jspdf.jsPDF({ unit: "pt", format: "a4" }), W = A4.w, H = A4.h;
    var ptPx = W / canvas.width, f = canvas.height / dados.alt;
    var blocos = dados.blocos.map(function (b) { return { a: b.a * f, b: b.b * f }; });
    var cs = cortes(canvas.height, (H - RODAPE) / ptPx, (H - TOPO_PAG - RODAPE) / ptPx, blocos), N = cs.length - 1;
    d.setProperties({ title: titulo + " · SISTID", subject: "Monitoramento e Avaliação · Módulo 5" });
    for (var i = 0; i < N; i++) {
      var sy = Math.round(cs[i]), sh = Math.round(cs[i + 1]) - sy;
      if (sh < 1) continue;
      var fatia = document.createElement("canvas"); fatia.width = canvas.width; fatia.height = sh;
      fatia.getContext("2d").drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
      if (i > 0) d.addPage();
      d.setFillColor(FUNDO); d.rect(0, 0, W, H, "F");
      d.addImage(fatia.toDataURL("image/jpeg", 0.92), "JPEG", 0, i ? TOPO_PAG : 0, W, sh * ptPx, undefined, "FAST");
      d.setFont("helvetica", "normal"); d.setFontSize(8); d.setTextColor("#78878A");
      d.text("SISTID · Monitoramento e Avaliação · " + titulo, 24, H - 14);
      d.text("Página " + (i + 1) + " de " + N, W - 24, H - 14, { align: "right" });
    }
    return d.output("blob");
  }

  function salvar(blob, nome) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  function exportar(btn, tipo) {
    if (btn.disabled) return;
    if (!window.html2canvas || !window.jspdf) { toast("Não foi possível carregar o gerador de PDF. Verifique a conexão."); return; }
    var raiz = document.querySelector("main"); if (!raiz) return;
    var rotulo = btn.textContent, y0 = window.pageYOffset, agora = new Date(), geradoEm = dataHora(agora), dados;
    btn.disabled = true; btn.textContent = "Gerando PDF…";
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
      window.scrollTo(0, 0);
      // gráficos no estado final (podem estar zerados ou no meio da animação)
      [].forEach.call(raiz.querySelectorAll("svg[data-anim]"), function (s) { if (window.concluirGrafico) window.concluirGrafico(s); });
      dados = medir(raiz, geradoEm);
      return window.html2canvas(raiz, {
        scale: ESCALA, backgroundColor: FUNDO, useCORS: true, logging: false,
        ignoreElements: function (e) { return e.hasAttribute && e.hasAttribute("data-sem-print"); },
        onclone: function (c) {
          var cab = c.querySelector(".so-print"); if (cab) cab.classList.add("on");
          var st = c.createElement("style");
          st.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}"; // barras já no tamanho final
          c.head.appendChild(st);
          embutirTextosSvg(c);
        }
      });
    }).then(function (canvas) {
      salvar(montarPdf(canvas, dados, tipo.titulo, geradoEm), tipo.arquivo + "-" + dataArq(agora) + ".pdf");
      toast("Resumo exportado em PDF.");
    }).catch(function () {
      toast("Não foi possível gerar o PDF. Tente novamente.");
    }).then(function () {
      btn.disabled = false; btn.textContent = rotulo; window.scrollTo(0, y0);
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-exportar]");
    var tipo = b && TIPOS[b.getAttribute("data-exportar")];
    if (tipo) { e.preventDefault(); exportar(b, tipo); }
  });
})();

// ===== Animação dos gráficos =====
// Animações dos gráficos do SISTID.
//  - linha / crescimento : os pontos sobem da base (zero) até o valor correto
//  - rosca (donut)       : gira e desacelera até parar na posição correta
//  - radar (dimensão)    : começa pequeno no centro e expande até o tamanho correto
// As barras horizontais e de progresso usam CSS (ver style.css).
// Uso: window.animarGrafico(svg) — chamado ao abrir a página e a cada vez que um gráfico é redesenhado.
(function () {
  var BASE = 160; // y do eixo zero nos gráficos de linha

  function suave(t) { return 1 - Math.pow(1 - t, 3); }          // easeOutCubic
  function freio(t) { return 1 - Math.pow(1 - t, 4); }          // easeOutQuart: desacelera até parar

  function rodar(svg, dur, passo, soPreparar) {
    if (svg._anim) cancelAnimationFrame(svg._anim);
    svg._passo = passo;
    var ini = null;
    function quadro(agora) {
      if (ini === null) ini = agora;
      var t = Math.min((agora - ini) / dur, 1);
      passo(t);
      svg._anim = t < 1 ? requestAnimationFrame(quadro) : null;
    }
    passo(0);
    if (soPreparar) return;
    svg._anim = requestAnimationFrame(quadro);
  }

  function linha(svg, pre) {
    var pls = [].map.call(svg.querySelectorAll("polyline"), function (p) {
      // guarda os valores reais na 1ª leitura (uma 2ª chamada não pode partir dos pontos já zerados)
      if (!p._pts) p._pts = p.getAttribute("points").trim().split(/\s+/).map(function (s) { var c = s.split(","); return [+c[0], +c[1]]; });
      return { el: p, pts: p._pts };
    });
    var cs = [].map.call(svg.querySelectorAll("circle"), function (c) { if (c._y === undefined) c._y = +c.getAttribute("cy"); return { el: c, y: c._y }; });
    var ms = [].map.call(svg.querySelectorAll("path[stroke-dasharray]"), function (p) {
      var m = /^M\s*[\d.]+\s+([\d.]+)/.exec(p.getAttribute("d") || ""); return m ? { el: p, y: +m[1] } : null;
    }).filter(Boolean);
    function passo(t) {
      var e = suave(t);
      pls.forEach(function (o) { o.el.setAttribute("points", o.pts.map(function (p) { return p[0] + "," + (BASE + (p[1] - BASE) * e).toFixed(1); }).join(" ")); });
      cs.forEach(function (o) { o.el.setAttribute("cy", (BASE + (o.y - BASE) * e).toFixed(1)); });
      ms.forEach(function (o) { o.el.setAttribute("transform", "translate(0 " + ((BASE - o.y) * (1 - e)).toFixed(1) + ")"); });
    }
    rodar(svg, 1100, passo, pre);
  }

  function rosca(svg, pre) {
    var g = svg.querySelector("[data-rosca]"); if (!g) return;
    var cx = g.getAttribute("data-cx") || 60, cy = g.getAttribute("data-cy") || 60;
    var fim = -90, voltas = 2; // gira 2 voltas e para em -90° (posição original: começa no topo)
    rodar(svg, 1800, function (t) {
      g.setAttribute("transform", "rotate(" + (fim - 360 * voltas * (1 - freio(t))).toFixed(2) + " " + cx + " " + cy + ")");
      g.style.opacity = Math.min(t * 5, 1);
    }, pre);
  }

  function radar(svg, pre) {
    var el = svg.querySelector("[data-radar]"); if (!el) return;
    var cx = +el.getAttribute("data-cx"), cy = +el.getAttribute("data-cy");
    rodar(svg, 1200, function (t) {
      var s = Math.max(suave(t), 0.001);
      el.setAttribute("transform", "translate(" + cx + " " + cy + ") scale(" + s.toFixed(4) + ") translate(" + (-cx) + " " + (-cy) + ")");
    }, pre);
  }

  // pre = true: só deixa o gráfico no estado inicial (zerado), sem iniciar a animação
  window.animarGrafico = function (svg, pre) {
    if (!svg) return;
    if (svg.querySelector("[data-rosca]")) rosca(svg, pre);
    else if (svg.querySelector("[data-radar]")) radar(svg, pre);
    else linha(svg, pre);
  };

  // Leva o gráfico direto ao estado final (cancela a animação em andamento); usado ao exportar o PDF
  window.concluirGrafico = function (svg) {
    if (!svg) return;
    if (svg._anim) { cancelAnimationFrame(svg._anim); svg._anim = null; }
    if (svg._passo) svg._passo(1);
  };

  // Páginas com gráficos fixos no HTML: anima ao entrar na página (e quando o card aparece na tela)
  function iniciar() {
    var alvos = document.querySelectorAll("svg[data-anim]");
    if (!alvos.length) return;
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); window.animarGrafico(e.target); } });
    }, { threshold: 0.35 }) : null;
    [].forEach.call(alvos, function (s) {
      if (io) { window.animarGrafico(s, true); io.observe(s); } // estado inicial já zerado: não "pisca" completo
      else window.animarGrafico(s);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();

// ===== Sino de notificações =====
// Sininho de notificações na barra superior: histórico de alertas de metas atrasadas há 30 dias ou mais.
//  - Cada alerta vira uma notificação gravada no navegador no momento em que aparece; depois disso ela
//    NÃO muda mais (mesmo que a meta seja atualizada, concluída ou excluída). É um histórico.
//  - Notificação nova aparece normal; depois que a pessoa abre o sino, na vez seguinte ela fica esmaecida (lida).
//  - A data do alerta é a da última atualização da meta (quando o status "Atrasado" foi registrado).
// Lê o resumo que a tela Indicadores e metas grava no navegador para descobrir novos alertas.
pronto(function () {
  var CH = "sistid-resumo-metas", CH_N = "sistid-notificacoes", DIAS = 30, MAX = 100;
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  // Dados de exemplo, usados enquanto a tela Indicadores e metas ainda não gravou o resumo
  var PADRAO = [
    { id: "faturamento", titulo: "Faturamento anual", cls: "alta", res: "R$ 168 mil", meta: "R$ 480 mil", alc: 35, cat: "Econômico", atual: "30/06/2026" },
    { id: "cursos", titulo: "Quantidade de cursos oferecidos", cls: "alta", res: "7 cursos", meta: "12 cursos", alc: 58, cat: "Social, Saúde e Educação", atual: "29/06/2026" },
    { id: "rondas", titulo: "Rondas de vigilância territorial", cls: "alta", res: "16 rondas", meta: "24 rondas", alc: 67, cat: "Gestão Ambiental e Territorial", atual: "30/06/2026" }
  ];

  var topo = document.querySelector(".topo");
  var alvo = topo && topo.lastElementChild;
  if (!alvo) return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function parseData(s) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s)); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; }
  function dataCurta(d) { return (d.getDate() < 10 ? "0" : "") + d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear(); }

  // ---- histórico (guardado no navegador) ----
  var hist = [];
  function lerHist() { try { var v = JSON.parse(localStorage.getItem(CH_N)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function gravarHist() { try { localStorage.setItem(CH_N, JSON.stringify(hist)); } catch (e) {} }
  function ordenar(l) { l.sort(function (x, y) { return (parseData(y.recebido) || 0) - (parseData(x.recebido) || 0) || String(x.titulo).localeCompare(String(y.titulo), "pt-BR"); }); }

  // Alertas atuais (metas atrasadas há 30 dias ou mais) que ainda não viraram notificação
  function sincronizar() {
    var lista = PADRAO, agora = new Date(), tem = {}, novo = false;
    try { var r = JSON.parse(localStorage.getItem(CH)); if (r && Array.isArray(r.alertas)) lista = r.alertas; } catch (e) {}
    hist = lerHist();
    hist.forEach(function (n) { tem[n.key] = 1; });
    lista.forEach(function (a) {
      var d = a && a.cls === "alta" && typeof a.id === "string" ? parseData(a.atual) : null, key;
      if (!d || Math.floor((agora - d) / 86400000) < DIAS) return;
      key = a.id + "|" + a.atual;
      if (tem[key]) return;
      // cópia fixa dos dados no momento do alerta: não muda mais depois
      hist.push({ key: key, id: a.id, titulo: a.titulo, res: a.res, meta: a.meta, alc: a.alc, cat: a.cat || "", recebido: a.atual, lida: false });
      tem[key] = 1; novo = true;
    });
    if (novo) { ordenar(hist); hist = hist.slice(0, MAX); gravarHist(); }
  }

  // ---- estrutura ----
  var wrap = el("div", "sino"), btn = el("button", "sino-btn"), badge = el("span", "sino-n"), pop = el("div", "sino-pop");
  wrap.setAttribute("data-sem-print", "");
  btn.type = "button"; btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';
  btn.appendChild(badge);
  pop.id = "sino-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Notificações");
  btn.setAttribute("aria-controls", pop.id);
  wrap.appendChild(btn); wrap.appendChild(pop);
  alvo.style.display = "flex"; alvo.style.alignItems = "center";
  alvo.insertBefore(wrap, alvo.firstChild);

  function naoLidas() { return hist.filter(function (n) { return !n.lida; }).length; }
  function marcador() {
    var n = naoLidas();
    badge.textContent = n > 9 ? "9+" : n; badge.hidden = !n;
    btn.setAttribute("aria-label", n ? n + (n === 1 ? " notificação nova" : " notificações novas") : "Notificações");
  }

  // Desenha a lista com o estado de leitura atual (as novas aparecem normais, as já lidas esmaecidas)
  function desenhar() {
    var n = hist.length, novas = naoLidas();
    pop.textContent = "";
    var cab = el("div", "sino-cab");
    cab.appendChild(el("b", "", "Notificações"));
    cab.appendChild(el("small", "", n ? n + (n === 1 ? " notificação" : " notificações") + (novas ? " · " + novas + (novas === 1 ? " nova" : " novas") : "") + " · metas atrasadas há " + DIAS + " dias ou mais" : "Metas atrasadas há " + DIAS + " dias ou mais"));
    pop.appendChild(cab);
    if (!n) { pop.appendChild(el("p", "sino-vazio", "Nenhuma notificação por enquanto.")); return; }
    var ul = el("ul", "sino-lista");
    // Perfil sem acesso a Indicadores e metas (Liderança Indígena) vê a notificação, mas sem o link
    var comLink = !window.SISTID_PERFIS || window.SISTID_PERFIS.pode("indicadores.html");
    hist.forEach(function (o) {
      var li = el("li", o.lida ? "lida" : "nova"), a = el(comLink ? "a" : "div", "sino-item"), t = el("b", "", o.titulo);
      if (comLink) a.href = "indicadores.html#" + encodeURIComponent(o.id);
      if (!o.lida) t.appendChild(el("span", "sino-tag", "Nova"));
      a.appendChild(t);
      a.appendChild(el("span", "sino-det", o.res + " de " + o.meta + " (" + o.alc + "%)" + (o.cat ? " · " + o.cat : "")));
      var rod = el("span", "sino-data"), d = parseData(o.recebido);
      rod.appendChild(document.createTextNode("Alerta recebido em "));
      rod.appendChild(el("b", "", d ? dataCurta(d) : String(o.recebido)));
      a.appendChild(rod);
      li.appendChild(a); ul.appendChild(li);
    });
    pop.appendChild(ul);
  }

  function abrir(sim) {
    if (sim) {
      sincronizar(); desenhar();
      // Ao abrir, as novas são mostradas normais; a partir da próxima vez ficam esmaecidas
      if (naoLidas()) { hist.forEach(function (n) { n.lida = true; }); gravarHist(); }
      marcador();
    }
    pop.hidden = !sim; btn.setAttribute("aria-expanded", sim ? "true" : "false");
  }
  btn.addEventListener("click", function (e) { e.stopPropagation(); abrir(pop.hidden); });
  pop.addEventListener("click", function (e) { e.stopPropagation(); });
  document.addEventListener("click", function () { if (!pop.hidden) abrir(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pop.hidden) { abrir(false); btn.focus(); } });
  window.addEventListener("storage", function (e) { if (e.key === CH || e.key === CH_N) { if (pop.hidden) { sincronizar(); marcador(); } } });
  window.addEventListener("pageshow", function () { if (pop.hidden) { sincronizar(); marcador(); } });
  sincronizar(); marcador();
});

// ===== Última sincronização =====
// Mostra, no rodapé de cada página, a data e a hora da última sincronização.
//  - Online: a hora é a da entrada no sistema (nova aba/sessão) e é renovada quando você faz uma
//    modificação (por exemplo, gerar um relatório), chamando window.sincronizar().
//  - Offline: a data NÃO muda (os dados exibidos continuam sendo os da última sincronização) e o rodapé avisa isso.
//  - Ao voltar a internet, a moldura (index.html) atualiza os arquivos, renova a data e avisa esta página.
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
  pronto(mostrar);
  // Pergunta à moldura como está a conexão (caso a página abra já offline)
  try { window.parent.postMessage({ sistid: "pergunta" }, location.origin); } catch (e) {}
})();
