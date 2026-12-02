// Dados de teste por semestre, usados pelos gráficos da Visão geral e pelo texto dos relatórios.
// ATENÇÃO: os números de 2026.2 (e os de qualquer semestre futuro que você acrescentar) são de exemplo.
// Para incluir um semestre novo, adicione uma chave "AAAA.S" em DADOS_PERIODO. Semestre sem chave = "sem dados".
//   meses / exec / meta : evolução mensal das ações executadas e a meta mensal
//   total               : ações executadas no semestre (texto da legenda)
//   fontes              : registros validados por fonte de dados
//   dimensoes           : índice (0 a 100) por dimensão, na ordem: Gestão Ambiental e Territorial, Econômico,
//                         Social/Saúde/Educação, Governança Territorial, Políticas Públicas, Territorial
//   comunidades         : ações por comunidade (2026.1 vem de territorios.js)
window.DADOS_PERIODO = {
  "2026.1": {
    meses: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"],
    exec: [11, 16, 21, 23, 29, 31], meta: [15, 21, 26, 26, 31, 36], total: 128,
    fontes: [["IBGE", 24], ["INPE", 48], ["INMET", 24], ["MapBiomas", 48], ["FUNAI", 96]],
    dimensoes: [72, 68, 81, 75, 64, 78]
  },
  "2026.2": {
    meses: ["Jul", "Ago", "Set", "Out", "Nov", "Dez"],
    exec: [27, 30, 32, 35, 36, 38], meta: [32, 34, 36, 38, 40, 42], total: 198,
    fontes: [["IBGE", 20], ["INPE", 60], ["INMET", 30], ["MapBiomas", 50], ["FUNAI", 100]],
    dimensoes: [75, 71, 83, 77, 69, 80],
    comunidades: { "Aldeia Nova": 41, "Boa Esperança": 36, "Água Clara": 33, "São Miguel": 29, "Pedra Branca": 24, "Vale Dourado": 20, "Monte Alegre": 18, "Cachoeira Azul": 33, "Porto Novo": 27, "Praia Alta": 22 }
  }
};

(function () {
  function acoesDaComunidade(sem, nome) {
    var d = window.DADOS_PERIODO[sem];
    if (!d) return 0;
    if (d.comunidades) return d.comunidades[nome] || 0;
    var T = window.TERRITORIOS || {}, t;
    for (t in T) if (Object.prototype.hasOwnProperty.call(T[t].comunidades, nome)) return T[t].comunidades[nome];
    return 0;
  }
  // Junta os semestres do período escolhido (per.sems). Devolve null se nenhum deles tem dados.
  function agregar(per) {
    var sems = per.sems.filter(function (s) { return window.DADOS_PERIODO[s]; }), r, fontes = {}, ordem = [], n = sems.length;
    if (!n) return null;
    r = { meses: [], exec: [], meta: [], total: 0, fontes: [], dimensoes: [0, 0, 0, 0, 0, 0] };
    sems.forEach(function (s) {
      var d = window.DADOS_PERIODO[s];
      r.meses = r.meses.concat(d.meses); r.exec = r.exec.concat(d.exec); r.meta = r.meta.concat(d.meta); r.total += d.total;
      d.fontes.forEach(function (f) { if (!(f[0] in fontes)) { fontes[f[0]] = 0; ordem.push(f[0]); } fontes[f[0]] += f[1]; });
      d.dimensoes.forEach(function (v, i) { r.dimensoes[i] += v; });
    });
    r.fontes = ordem.map(function (k) { return [k, fontes[k]]; });
    r.dimensoes = r.dimensoes.map(function (v) { return Math.round(v / n); });
    r.comunidade = function (nome) { return sems.reduce(function (t, s) { return t + acoesDaComunidade(s, nome); }, 0); };
    return r;
  }
  window.SISTID_DADOS = { agregar: agregar };
})();
