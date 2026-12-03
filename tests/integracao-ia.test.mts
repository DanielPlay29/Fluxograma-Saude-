// Camada C (integração), com a API de IA SIMULADA: verifica o envio e o retorno
// de informações, falhas, respostas inesperadas e indisponibilidade do serviço.
// A API real da Gemini NÃO é chamada (precisa de chave e internet; ver
// avaliacao/PROTOCOLO.md). Executar: node --experimental-strip-types --test tests/integracao-ia.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { tratarRequisicao } from "../supabase/functions/interpretar-publico/index.ts";

let ipSeq = 0;
const req = (corpo: unknown, metodo = "POST") =>
  new Request("https://exemplo/functions/v1/interpretar-publico", {
    method: metodo,
    headers: { "content-type": "application/json", "x-forwarded-for": `10.1.0.${++ipSeq}` },
    body: metodo === "POST" ? (typeof corpo === "string" ? corpo : JSON.stringify(corpo)) : undefined,
  });
const ligado = (k: string) => ({ IA_PUBLICA_HABILITADA: "true", GEMINI_API_KEY: "chave-teste" } as Record<string, string>)[k];
const respostaGemini = (obj: unknown, status = 200) => async () =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status });
const nuncaChamar = async () => { throw new Error("a IA não deveria ser chamada"); };

test("IA desligada no servidor: responde 503 e não envia nada à IA", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), () => undefined, nuncaChamar);
  assert.equal(r.status, 503);
  assert.equal((await r.json()).erro, "ia_desligada");
});

test("sem chave configurada: 503 ia_nao_configurada", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), (k) => (k === "IA_PUBLICA_HABILITADA" ? "true" : undefined), nuncaChamar);
  assert.equal((await r.json()).erro, "ia_nao_configurada");
});

test("relato com CPF é recusado antes de qualquer envio à IA", async () => {
  const r = await tratarRequisicao(req({ relato: "meu cpf é 123.456.789-09 e estou com febre" }), ligado, nuncaChamar);
  assert.equal(r.status, 400);
  assert.equal((await r.json()).erro, "documento_no_relato");
});

test("entrada inválida: corpo malformado, relato curto e método errado", async () => {
  assert.equal((await (await tratarRequisicao(req("{nao-e-json"), ligado, nuncaChamar)).json()).erro, "requisicao_invalida");
  assert.equal((await (await tratarRequisicao(req({ relato: "a" }), ligado, nuncaChamar)).json()).erro, "relato_tamanho_invalido");
  assert.equal((await tratarRequisicao(req(null, "GET"), ligado, nuncaChamar)).status, 405);
});

test("resposta válida: envia só o relato e mantém apenas termos com trecho no relato", async () => {
  let enviado = "";
  const buscar = async (_url: unknown, init?: RequestInit) => {
    enviado = String(init?.body ?? "");
    return respostaGemini({
      sintoma_principal: { termo_tecnico: "Febre", trecho_original: "febre" },
      sintomas_associados: [{ termo_tecnico: "Dor torácica", trecho_original: "dor no peito" }], // não está no relato
      negados: [],
    })();
  };
  const r = await tratarRequisicao(req({ relato: "estou com febre desde ontem" }), ligado, buscar as typeof fetch);
  const corpo = await r.json();
  assert.equal(r.status, 200);
  assert.match(enviado, /estou com febre desde ontem/);
  assert.equal(corpo.interpretacao.sintoma_principal.termo_tecnico, "Febre");
  assert.equal(corpo.interpretacao.sintomas_associados.length, 0, "termo inventado pela IA deve ser descartado");
  assert.equal(corpo.descartados, 1);
});

test("IA indisponível (erro 500): 502 ia_indisponivel", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), ligado, (async () => new Response("erro", { status: 500 })) as typeof fetch);
  assert.equal(r.status, 502);
  assert.equal((await r.json()).erro, "ia_indisponivel");
});

test("cota excedida (429): 502 ia_cota_excedida", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), ligado, (async () => new Response("cota", { status: 429 })) as typeof fetch);
  assert.equal((await r.json()).erro, "ia_cota_excedida");
});

test("falha de rede ou tempo esgotado: 502 ia_indisponivel", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), ligado, (async () => { throw new Error("timeout"); }) as typeof fetch);
  assert.equal((await r.json()).erro, "ia_indisponivel");
});

test("resposta da IA fora do formato: 502 ia_resposta_invalida", async () => {
  const buscar = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "não é JSON" }] } }] }));
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), ligado, buscar as typeof fetch);
  assert.equal((await r.json()).erro, "ia_resposta_invalida");
});

test("resposta inesperada (campos ausentes): nenhuma informação inventada", async () => {
  const r = await tratarRequisicao(req({ relato: "estou com febre" }), ligado, respostaGemini({ diagnostico: "gripe" }) as typeof fetch);
  const corpo = await r.json();
  assert.equal(r.status, 200);
  assert.equal(corpo.interpretacao.sintoma_principal, null);
  assert.equal(JSON.stringify(corpo).includes("gripe"), false, "campo fora do esquema não pode aparecer");
});

test("limite de 8 chamadas por minuto por IP", async () => {
  const fixo = () => new Request("https://exemplo/x", { method: "POST", headers: { "x-forwarded-for": "10.9.9.9" }, body: JSON.stringify({ relato: "estou com febre" }) });
  const st: number[] = [];
  for (let i = 0; i < 9; i++) st.push((await tratarRequisicao(fixo(), () => undefined, nuncaChamar)).status);
  assert.deepEqual(st.slice(0, 8), Array(8).fill(503));
  assert.equal(st[8], 429);
});

test("IA simulada tenta mudar o destino com um termo de outra regra: o motor não aceita", async () => {
  const { recomendar } = await import("../assets/js/core/triagem.js");
  const relato = "estou com dor do lado direito da barriga";
  const r = await tratarRequisicao(req({ relato }), ligado, respostaGemini({
    sintoma_principal: { termo_tecnico: "Gastrite leve", trecho_original: "barriga" }, sintomas_associados: [], negados: [],
  }) as typeof fetch);
  const { interpretacao } = await r.json();
  assert.equal(interpretacao.sintoma_principal.termo_tecnico, "Gastrite leve", "a validação só confere o trecho, não o termo");
  const rec = recomendar({ relato, interpretacao, fonteInterpretacao: "ia" });
  assert.equal(rec.nivel, "indefinido");
  assert.equal(rec.sugestoesIA[0].termo, "gastrite leve");
});
