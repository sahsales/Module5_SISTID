// Territórios e comunidades do SISTID (dados de teste), usados pelas telas Visão geral, Indicadores e metas e Relatórios.
// Para incluir outro território, adicione uma chave aqui: os filtros e o gráfico das três telas se atualizam sozinhos.
//   pop        = população abrangida
//   demandas   = [atendidas, total]
//   comunidades = { "nome da comunidade": ações executadas no semestre }  (os nomes não podem se repetir entre territórios)
window.TERRITORIOS = {
  "TI Rio Verde": {
    pop: 1280, demandas: [42, 50],
    comunidades: { "Aldeia Nova": 38, "Boa Esperança": 34, "Água Clara": 30, "São Miguel": 26 }
  },
  "Serra Amarela": {
    pop: 640, demandas: [24, 30],
    comunidades: { "Pedra Branca": 22, "Vale Dourado": 18, "Monte Alegre": 15 }
  },
  "Rio Azul": {
    pop: 910, demandas: [31, 36],
    comunidades: { "Cachoeira Azul": 31, "Porto Novo": 24, "Praia Alta": 19 }
  }
};

// Onde cada meta pactuada (as que já vêm no sistema) está aplicada: lista de comunidades por indicador.
// As metas criadas pelo usuário guardam a própria lista, escolhida em "Adicionar meta".
// Um indicador sem entrada aqui vale para todos os territórios e comunidades.
(function () {
  var T = window.TERRITORIOS;
  function todas() {                       // todas as comunidades dos territórios informados
    var l = [];
    Array.prototype.slice.call(arguments).forEach(function (t) { l = l.concat(Object.keys(T[t].comunidades)); });
    return l;
  }
  var RV = "TI Rio Verde", SA = "Serra Amarela", RA = "Rio Azul";
  window.LOCAIS_PACTUADAS = {
    // Gestão Ambiental e Territorial
    cobertura:     todas(RV, SA, RA),
    agua:          todas(RV, RA),
    areas:         ["Aldeia Nova", "Boa Esperança", "Água Clara", "Pedra Branca", "Monte Alegre"],
    rondas:        todas(RV, SA),
    // Econômico
    familias:      ["Aldeia Nova", "São Miguel", "Cachoeira Azul", "Porto Novo"],
    faturamento:   todas(RA).concat(["Vale Dourado"]),
    // Social, Saúde e Educação
    saneamento:    ["Boa Esperança", "Água Clara", "São Miguel"].concat(todas(SA)),
    alunos:        ["Aldeia Nova", "Boa Esperança", "Praia Alta"],
    cursos:        ["São Miguel", "Pedra Branca", "Vale Dourado"],
    // Governança Territorial
    reunioes:      todas(RV, SA, RA),
    // Políticas Públicas
    investimento:  todas(RV, RA),
    beneficiarios: todas(RV).concat(["Pedra Branca", "Monte Alegre", "Praia Alta"])
  };
})();
