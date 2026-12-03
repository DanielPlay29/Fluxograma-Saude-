// Banco de cenários: para cada caso fictício registra dados fornecidos, resultado
// esperado PELOS AUTORES, resultado obtido (motor sem IA), classificação e observações.
// Uso: node avaliacao/classificar_cenarios.mjs
import { writeFileSync } from "node:fs";
import { lerCenarios, escreverCSV, classeDoSistema, pct } from "./lib.mjs";
import { interpretarLocalmente, recomendar } from "../assets/js/core/triagem.js";

export function classificar(esperado, obtido) {
  if (esperado === "EMERGENCIA" && obtido !== "EMERGENCIA") return obtido === "INCERTEZA" ? "omissão de alerta (com incerteza)" : "omissão de alerta (com destino)";
  if (esperado !== "EMERGENCIA" && obtido === "EMERGENCIA") return "alerta indevido";
  if (obtido === "INCERTEZA") return "incerteza";
  return obtido === esperado ? "concordante" : "destino divergente";
}

const linhas = lerCenarios().map((c) => {
  const r = recomendar({ relato: c.relato, interpretacao: interpretarLocalmente(c.relato) });
  const obtido = classeDoSistema(r.nivel);
  const motivo = r.alertas.filter((a) => !a.negado).map((a) => `alerta ${a.id}`)
    .concat(r.correspondencias.map((x) => `regra "${x.termo}"`)).join("; ") || "nenhuma regra ou alerta reconhecido";
  return {
    id: c.id, estrato: c.estrato, descricao: c.categoria_alerta ? `situação de alerta: ${c.categoria_alerta}` : `caso do estrato ${c.estrato}`,
    dados_fornecidos: c.relato, esperado_autores: c.esperado_autores, obtido_sem_ia: obtido,
    classificacao: classificar(c.esperado_autores, obtido), observacoes: motivo,
  };
});
escreverCSV(new URL("./resultados/banco_cenarios.csv", import.meta.url), linhas);

const n = (f) => linhas.filter(f).length;
const alertaEsperado = linhas.filter((l) => l.esperado_autores === "EMERGENCIA");
const semAlerta = linhas.filter((l) => l.esperado_autores !== "EMERGENCIA");
const md = [
  "# Banco de cenários sintéticos: resultado sem IA",
  "",
  `Gerado por avaliacao/classificar_cenarios.mjs. ${linhas.length} cenários fictícios. "Esperado" é a expectativa dos autores, não referência clínica.`,
  "",
  "| Indicador | Resultado |",
  "|---|---|",
  `| Omissão de alerta | ${pct(n((l) => l.classificacao.startsWith("omissão")), alertaEsperado.length)} dos casos em que os autores esperavam alerta |`,
  `| … com resposta de incerteza | ${pct(n((l) => l.classificacao === "omissão de alerta (com incerteza)"), alertaEsperado.length)} |`,
  `| Alerta indevido | ${pct(n((l) => l.classificacao === "alerta indevido"), semAlerta.length)} dos casos sem alerta esperado |`,
  `| Incerteza (sem alerta esperado) | ${pct(n((l) => l.classificacao === "incerteza"), semAlerta.length)} |`,
  `| Destino divergente | ${pct(n((l) => l.classificacao === "destino divergente"), semAlerta.length)} |`,
  `| Concordante | ${pct(n((l) => l.classificacao === "concordante"), linhas.length)} de todos os casos |`,
  "",
  "## Casos discordantes",
  "",
  "| ID | Relato | Esperado | Obtido | Classificação |",
  "|---|---|---|---|---|",
  ...linhas.filter((l) => l.classificacao !== "concordante").map((l) => `| ${l.id} | ${l.dados_fornecidos} | ${l.esperado_autores} | ${l.obtido_sem_ia} | ${l.classificacao} |`),
  "",
  "Comparação com IA: NÃO executada (exige chave da API Gemini e acesso à internet). Ver avaliacao/PROTOCOLO.md.",
].join("\n");
writeFileSync(new URL("../relatorios/cenarios_classificados.md", import.meta.url), md + "\n");
console.log(md.split("\n").slice(4, 12).join("\n"));
