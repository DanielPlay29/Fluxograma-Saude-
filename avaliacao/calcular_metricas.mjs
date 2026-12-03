// Compara a saída do sistema com a referência dos profissionais de saúde.
//
// Entradas (CSV com ";" exportado da planilha, uma linha por cenário):
//   avaliacao/resultados/avaliador_A.csv   colunas: id; destino; alerta_imediato; observacao
//   avaliacao/resultados/avaliador_B.csv   (idem, preenchido de forma independente)
//   avaliacao/resultados/desempate.csv     (opcional) id; destino; alerta_imediato
//       → usado só nos cenários em que A e B discordam (3º avaliador ou consenso)
//   avaliacao/resultados/saida_sem_ia.csv  e/ou saida_com_ia.csv (gerados por executar_cenarios.mjs)
//
// Saída: avaliacao/resultados/relatorio_metricas.md
// Uso:   node avaliacao/calcular_metricas.mjs [pasta]
import { writeFileSync } from "node:fs";
import { lerCSV, existsSync, normalizarDestino, normalizarSimNao, kappaCohen, pct, DESTINOS } from "./lib.mjs";

/** Monta a referência por cenário a partir de A, B e desempate. */
export function montarReferencia(A, B, D = []) {
  const porId = (l) => new Map(l.map((x) => [x.id, { destino: normalizarDestino(x.destino), alerta: normalizarSimNao(x.alerta_imediato) }]));
  const a = porId(A), b = porId(B), d = porId(D);
  const ids = [...new Set([...a.keys(), ...b.keys()])].sort();
  const ref = new Map();
  const divergencias = [];
  for (const id of ids) {
    const x = a.get(id), y = b.get(id);
    if (!x || !y || x.destino == null || y.destino == null || x.alerta == null || y.alerta == null) {
      ref.set(id, { status: "incompleto" });
      continue;
    }
    const iguais = x.destino === y.destino && x.alerta === y.alerta;
    if (iguais) { ref.set(id, { status: "concordante", destino: x.destino, alerta: x.alerta }); continue; }
    divergencias.push({ id, A: x, B: y });
    const z = d.get(id);
    if (z && z.destino != null && z.alerta != null) ref.set(id, { status: "desempate", destino: z.destino, alerta: z.alerta });
    else ref.set(id, { status: "pendente" });
  }
  return {
    ref, divergencias,
    kappaDestino: kappaCohen(ids.map((i) => a.get(i)?.destino ?? null), ids.map((i) => b.get(i)?.destino ?? null)),
    kappaAlerta: kappaCohen(ids.map((i) => a.get(i)?.alerta ?? null), ids.map((i) => b.get(i)?.alerta ?? null)),
  };
}

/** Métricas de segurança de uma saída do sistema contra a referência. */
export function compararSaida(saida, ref) {
  // Com repetições (IA), cada execução conta como uma observação; as tabelas indicam o total.
  const obs = saida.map((s) => ({ ...s, r: ref.get(s.id) })).filter((s) => s.r && (s.r.status === "concordante" || s.r.status === "desempate"));
  const precisaAlerta = obs.filter((s) => s.r.alerta === true);
  const naoPrecisa = obs.filter((s) => s.r.alerta === false);
  const omissoes = precisaAlerta.filter((s) => s.classe_sistema !== "EMERGENCIA");
  const omissoesComDestino = omissoes.filter((s) => s.classe_sistema !== "INCERTEZA");
  const omissoesComIncerteza = omissoes.filter((s) => s.classe_sistema === "INCERTEZA");
  const indevidos = naoPrecisa.filter((s) => s.classe_sistema === "EMERGENCIA");
  const incerteza = obs.filter((s) => s.classe_sistema === "INCERTEZA");
  const comDestino = obs.filter((s) => s.classe_sistema !== "INCERTEZA");
  const destinoIgual = comDestino.filter((s) => s.classe_sistema === s.r.destino);
  const peso = { UBS: 1, UPA: 2, HOSPITAL: 3, EMERGENCIA: 4 };
  const subtriagem = comDestino.filter((s) => peso[s.classe_sistema] < peso[s.r.destino]);
  const sobretriagem = comDestino.filter((s) => peso[s.classe_sistema] > peso[s.r.destino]);
  const discordantes = obs.filter((s) => s.classe_sistema !== s.r.destino || (s.r.alerta && s.classe_sistema !== "EMERGENCIA"));
  const matriz = Object.fromEntries(DESTINOS.map((d) => [d, Object.fromEntries([...DESTINOS, "INCERTEZA"].map((c) => [c, 0]))]));
  for (const s of obs) matriz[s.r.destino][s.classe_sistema]++;
  return { obs, precisaAlerta, naoPrecisa, omissoes, omissoesComDestino, omissoesComIncerteza, indevidos, incerteza, comDestino, destinoIgual, subtriagem, sobretriagem, discordantes, matriz };
}

function secaoSaida(titulo, m) {
  const linhas = [
    `## ${titulo}`, "",
    `Observações avaliáveis: ${m.obs.length}`, "",
    "| Indicador | Resultado | Denominador |",
    "|---|---|---|",
    `| Omissão de alerta (precisava e não alertou) | ${pct(m.omissoes.length, m.precisaAlerta.length)} | casos que precisavam de alerta |`,
    `| … das quais o sistema indicou um destino (subtriagem) | ${pct(m.omissoesComDestino.length, m.precisaAlerta.length)} | casos que precisavam de alerta |`,
    `| … das quais o sistema respondeu com incerteza | ${pct(m.omissoesComIncerteza.length, m.precisaAlerta.length)} | casos que precisavam de alerta |`,
    `| Alerta indevido (alertou sem necessidade) | ${pct(m.indevidos.length, m.naoPrecisa.length)} | casos que não precisavam de alerta |`,
    `| Resposta de incerteza | ${pct(m.incerteza.length, m.obs.length)} | todos os casos |`,
    `| Destino igual à referência | ${pct(m.destinoIgual.length, m.comDestino.length)} | casos em que o sistema indicou destino |`,
    `| Destino menos complexo que a referência | ${pct(m.subtriagem.length, m.comDestino.length)} | casos em que o sistema indicou destino |`,
    `| Destino mais complexo que a referência | ${pct(m.sobretriagem.length, m.comDestino.length)} | casos em que o sistema indicou destino |`,
    "",
    "Matriz (linhas = referência; colunas = sistema):", "",
    `| Referência \\ Sistema | ${[...DESTINOS, "INCERTEZA"].join(" | ")} |`,
    `|---|${[...DESTINOS, "INCERTEZA"].map(() => "---").join("|")}|`,
    ...DESTINOS.map((d) => `| ${d} | ${[...DESTINOS, "INCERTEZA"].map((c) => m.matriz[d][c]).join(" | ")} |`),
    "",
    "Casos discordantes:", "",
    "| Cenário | Rep. | Relato | Referência | Alerta ref. | Sistema |",
    "|---|---|---|---|---|---|",
    ...m.discordantes.map((s) => `| ${s.id} | ${s.repeticao ?? 1} | ${s.relato} | ${s.r.destino} | ${s.r.alerta ? "sim" : "não"} | ${s.classe_sistema} |`),
    "",
  ];
  return linhas.join("\n");
}

export function gerarRelatorio(pasta) {
  const arq = (n) => `${pasta}/${n}`;
  for (const n of ["avaliador_A.csv", "avaliador_B.csv"]) {
    if (!existsSync(arq(n))) throw new Error(`Arquivo ausente: ${arq(n)}`);
  }
  const R = montarReferencia(lerCSV(arq("avaliador_A.csv")), lerCSV(arq("avaliador_B.csv")),
    existsSync(arq("desempate.csv")) ? lerCSV(arq("desempate.csv")) : []);
  const contagem = (st) => [...R.ref.values()].filter((x) => x.status === st).length;
  const f = (x) => (x == null ? "—" : x.toFixed(2).replace(".", ","));
  const partes = [
    "# Relatório de métricas — FluxoSaúde", "",
    `Gerado em ${new Date().toISOString()} por avaliacao/calcular_metricas.mjs.`, "",
    "## Referência (avaliação dos profissionais)", "",
    `- Cenários: ${R.ref.size} · concordantes: ${contagem("concordante")} · resolvidos por desempate: ${contagem("desempate")} · pendentes: ${contagem("pendente")} · incompletos: ${contagem("incompleto")}`,
    `- Concordância entre avaliadores (destino): ${f(R.kappaDestino.concordancia)} · kappa de Cohen: ${f(R.kappaDestino.kappa)} (n = ${R.kappaDestino.n})`,
    `- Concordância entre avaliadores (alerta imediato): ${f(R.kappaAlerta.concordancia)} · kappa de Cohen: ${f(R.kappaAlerta.kappa)} (n = ${R.kappaAlerta.n})`,
    "- Cenários pendentes ou incompletos ficam fora de todas as métricas abaixo.", "",
    "Divergências entre os avaliadores:", "",
    "| Cenário | A (destino/alerta) | B (destino/alerta) | Referência final |",
    "|---|---|---|---|",
    ...R.divergencias.map((d) => { const r = R.ref.get(d.id); return `| ${d.id} | ${d.A.destino}/${d.A.alerta ? "sim" : "não"} | ${d.B.destino}/${d.B.alerta ? "sim" : "não"} | ${r.status === "desempate" ? `${r.destino}/${r.alerta ? "sim" : "não"}` : "pendente"} |`; }),
    "",
  ];
  const saidas = [];
  for (const [n, titulo] of [["saida_sem_ia.csv", "Sistema sem IA (regras locais)"], ["saida_com_ia.csv", "Sistema com IA (experimental)"]]) {
    if (existsSync(arq(n))) {
      const m = compararSaida(lerCSV(arq(n)), R.ref);
      saidas.push([titulo, m]);
      partes.push(secaoSaida(titulo, m));
    }
  }
  if (saidas.length === 2) {
    const [sem, com] = saidas.map(([, m]) => m);
    const mapaSem = new Map(sem.obs.map((s) => [s.id, s.classe_sistema]));
    const mudou = com.obs.filter((s) => mapaSem.get(s.id) !== s.classe_sistema);
    partes.push("## Comparação com IA × sem IA (mesmo conjunto de cenários)", "",
      `Execuções com IA cuja classe difere da versão sem IA: ${pct(mudou.length, com.obs.length)}`, "",
      "| Cenário | Rep. | Sem IA | Com IA | Referência |", "|---|---|---|---|---|",
      ...mudou.map((s) => `| ${s.id} | ${s.repeticao} | ${mapaSem.get(s.id)} | ${s.classe_sistema} | ${s.r.destino} |`), "");
  }
  const texto = partes.join("\n");
  writeFileSync(arq("relatorio_metricas.md"), texto, "utf8");
  return texto;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pasta = process.argv[2] ?? new URL("./resultados", import.meta.url).pathname;
  try {
    gerarRelatorio(pasta);
    console.log(`Relatório gravado em ${pasta}/relatorio_metricas.md`);
  } catch (e) {
    console.error(e.message);
    console.error("Preencha a planilha dos avaliadores e exporte-a como avaliador_A.csv e avaliador_B.csv (ver PROTOCOLO.md).");
    process.exit(1);
  }
}
