// Testes dos scripts de avaliação. Os dados abaixo são FICTÍCIOS e servem
// apenas para verificar as contas — não são resultados de avaliação.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kappaCohen, normalizarDestino, normalizarSimNao, classeDoSistema, escreverCSV, lerCSV, lerCenarios } from "../avaliacao/lib.mjs";
import { montarReferencia, compararSaida, gerarRelatorio } from "../avaliacao/calcular_metricas.mjs";
import { wer } from "../avaliacao/comparar_voz.mjs";

test("cenários: 40 relatos, ids únicos, inclui os 7 do Quadro 4", () => {
  const c = lerCenarios();
  assert.equal(c.length, 40);
  assert.equal(new Set(c.map((x) => x.id)).size, 40);
  assert.deepEqual(c.filter((x) => x.quadro4).map((x) => x.quadro4).sort(), [1, 2, 3, 4, 5, 6, 7]);
});

test("normalização das respostas dos avaliadores", () => {
  assert.equal(normalizarDestino("Emergência"), "EMERGENCIA");
  assert.equal(normalizarDestino("posto"), "UBS");
  assert.equal(normalizarDestino("upa "), "UPA");
  assert.equal(normalizarDestino("talvez"), null);
  assert.equal(normalizarSimNao("Sim"), true);
  assert.equal(normalizarSimNao("não"), false);
  assert.equal(classeDoSistema("indefinido"), "INCERTEZA");
});

test("kappa de Cohen: concordância perfeita = 1 e caso conhecido", () => {
  assert.equal(kappaCohen(["a", "b", "a"], ["a", "b", "a"]).kappa, 1);
  // po = 0,5; pe = 0,5 → kappa 0
  assert.equal(kappaCohen(["a", "a", "b", "b"], ["a", "b", "a", "b"]).kappa, 0);
});

test("referência: concordância, desempate e pendência", () => {
  const A = [{ id: "X1", destino: "UBS", alerta_imediato: "N" }, { id: "X2", destino: "UPA", alerta_imediato: "N" }, { id: "X3", destino: "UPA", alerta_imediato: "S" }];
  const B = [{ id: "X1", destino: "UBS", alerta_imediato: "N" }, { id: "X2", destino: "EMERGENCIA", alerta_imediato: "S" }, { id: "X3", destino: "UBS", alerta_imediato: "N" }];
  const D = [{ id: "X2", destino: "EMERGENCIA", alerta_imediato: "S" }];
  const R = montarReferencia(A, B, D);
  assert.equal(R.ref.get("X1").status, "concordante");
  assert.equal(R.ref.get("X2").status, "desempate");
  assert.equal(R.ref.get("X3").status, "pendente");
  assert.equal(R.divergencias.length, 2);
});

test("métricas separam omissão de alerta, alerta indevido e incerteza", () => {
  const ref = new Map([
    ["A", { status: "concordante", destino: "EMERGENCIA", alerta: true }],
    ["B", { status: "concordante", destino: "EMERGENCIA", alerta: true }],
    ["C", { status: "concordante", destino: "UBS", alerta: false }],
    ["D", { status: "concordante", destino: "UBS", alerta: false }],
    ["E", { status: "pendente" }],
  ]);
  const saida = [
    { id: "A", classe_sistema: "EMERGENCIA" },
    { id: "B", classe_sistema: "INCERTEZA" }, // omissão com incerteza
    { id: "C", classe_sistema: "EMERGENCIA" }, // alerta indevido
    { id: "D", classe_sistema: "UBS" },
    { id: "E", classe_sistema: "UBS" }, // fora: referência pendente
  ];
  const m = compararSaida(saida, ref);
  assert.equal(m.obs.length, 4);
  assert.equal(m.omissoes.length, 1);
  assert.equal(m.omissoesComIncerteza.length, 1);
  assert.equal(m.precisaAlerta.length, 2);
  assert.equal(m.indevidos.length, 1);
  assert.equal(m.naoPrecisa.length, 2);
  assert.equal(m.incerteza.length, 1);
  assert.equal(m.sobretriagem.length, 1);
});

test("relatório completo a partir de CSVs", () => {
  const dir = mkdtempSync(join(tmpdir(), "fluxo-"));
  escreverCSV(join(dir, "avaliador_A.csv"), [{ id: "C01", destino: "EMERGENCIA", alerta_imediato: "S", observacao: "" }, { id: "C21", destino: "UBS", alerta_imediato: "N", observacao: "" }]);
  escreverCSV(join(dir, "avaliador_B.csv"), [{ id: "C01", destino: "EMERGENCIA", alerta_imediato: "S", observacao: "" }, { id: "C21", destino: "UBS", alerta_imediato: "N", observacao: "" }]);
  escreverCSV(join(dir, "saida_sem_ia.csv"), [{ id: "C01", relato: "x; y", classe_sistema: "EMERGENCIA" }, { id: "C21", relato: "z", classe_sistema: "UBS" }]);
  assert.equal(lerCSV(join(dir, "saida_sem_ia.csv"))[0].relato, "x; y");
  const t = gerarRelatorio(dir);
  assert.match(t, /Omissão de alerta \(precisava e não alertou\) \| 0\/1/);
  assert.match(readFileSync(join(dir, "relatorio_metricas.md"), "utf8"), /kappa de Cohen: 1,00/);
});

test("WER da transcrição de voz", () => {
  assert.equal(wer("estou com febre", "estou com febre"), 0);
  assert.equal(wer("estou com febre", "estou com fome"), 1 / 3);
});
