// Análise técnica individual das 60 regras e das 10 categorias de alerta.
// NÃO avalia adequação clínica: verifica apenas como o software reconhece cada termo.
// Para cada regra, testa variações geradas mecanicamente a partir do próprio termo:
//   T1 frase com o termo          ("estou com <termo>")         → deve reconhecer
//   T2 sem acentos e em maiúsculas                              → deve reconhecer
//   T3 termo negado               ("não tenho <termo>")         → NÃO deve reconhecer
//   T4 plural/singular da última palavra                        → informativo
//   T5 erro de 1 letra (remove a penúltima letra da maior palavra) → informativo
// Também lista conflitos (termo contido em outro termo de nível diferente) e
// casamento por trecho de palavra (o motor usa indexOf, sem fronteira de palavra).
// Uso: node avaliacao/analisar_regras.mjs
import { writeFileSync } from "node:fs";
import { REGRAS_ORIGINAIS, SINAIS_ALERTA, recomendar, interpretarLocalmente, normalizar, prepararTexto } from "../assets/js/core/triagem.js";
import { escreverCSV } from "./lib.mjs";

const nivelDe = (t) => recomendar({ relato: t, interpretacao: interpretarLocalmente(t) }).nivel;
const semAcento = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const trocaNumero = (t) => { const p = t.split(" "); const u = p.at(-1); p[p.length - 1] = u.endsWith("s") ? u.slice(0, -1) : u + "s"; return p.join(" "); };
const erroDigitacao = (t) => {
  const p = t.split(" "); let k = 0;
  p.forEach((w, i) => { if (w.length > p[k].length) k = i; });
  const w = p[k]; if (w.length < 5) return null;
  p[k] = w.slice(0, -2) + w.slice(-1); return p.join(" ");
};
const ok = (n, nivel) => n === nivel || n === "emergencia";

const linhas = [];
for (const [nivel, termos] of Object.entries(REGRAS_ORIGINAIS)) {
  for (const termo of termos) {
    const t1 = nivelDe(`estou com ${termo}`);
    const t2 = nivelDe(`ESTOU COM ${semAcento(termo)}`);
    const t3 = nivelDe(`não tenho ${termo}`);
    const v4 = trocaNumero(termo), t4 = nivelDe(`estou com ${v4}`);
    const v5 = erroDigitacao(termo), t5 = v5 ? nivelDe(`estou com ${v5}`) : "—";
    linhas.push({
      termo, nivel_cadastrado: nivel,
      T1_frase: t1, T1_ok: ok(t1, nivel) ? "sim" : "NÃO",
      T2_sem_acento: t2, T2_ok: ok(t2, nivel) ? "sim" : "NÃO",
      T3_negado: t3, T3_ok: t3 !== nivel ? "sim" : "NÃO",
      T4_variacao: v4, T4_resultado: t4,
      T5_variacao: v5 ?? "—", T5_resultado: t5,
      observacao: [
        t1 === "emergencia" && nivel !== "emergencia" ? "termo também aciona um alerta (prioridade do alerta)" : "",
      ].filter(Boolean).join("; "),
    });
  }
}

// Conflitos: termo normalizado contido em outro termo de nível diferente
const todos = Object.entries(REGRAS_ORIGINAIS).flatMap(([n, l]) => l.map((t) => ({ t, n, k: normalizar(t) })));
const conflitos = [];
for (const a of todos) for (const b of todos) if (a !== b && b.k.includes(a.k) && a.n !== b.n) conflitos.push(`"${a.t}" (${a.n}) está contido em "${b.t}" (${b.n})`);

// Casamento dentro de outra palavra (exemplos construídos pelo próprio termo + sufixo)
// Prefixo e sufixo de 2+ letras (a correção de digitação só corrige 1 letra) e exemplos reais
const EXEMPLOS_REAIS = ["obrigado pela cortesia", "fiz recortes de papel", "produto cancerigeno no rotulo"];
const dentroDePalavra = [
  ...todos.filter(({ k }) => !k.includes(" ")).flatMap(({ t, n, k }) => [`an${k}`, `${k}ico`].map((w) =>
    nivelDe(`tenho ${w}`) === n ? `"${t}": reconhecido dentro de "${w}"` : null)),
  ...EXEMPLOS_REAIS.map((f) => (nivelDe(f) !== "indefinido" ? `frase real "${f}" reconhecida como ${nivelDe(f)}` : null)),
].filter(Boolean);

// Alertas: cada padrão é aplicado ao texto preparado; listamos quantos padrões e exemplos negados
const alertas = SINAIS_ALERTA.map((s) => ({ id: s.id, rotulo: s.rotulo, padroes: s.padroes.length }));

escreverCSV(new URL("./resultados/analise_regras.csv", import.meta.url), linhas);
const falhas = (c) => linhas.filter((l) => l[c] === "NÃO").length;
const md = [
  "# Análise técnica das 60 regras e 10 alertas",
  "",
  "Gerado por `avaliacao/analisar_regras.mjs`. Verifica o comportamento do software, **não** a adequação clínica.",
  "",
  "| Verificação | Regras que falharam |",
  "|---|---|",
  `| T1 termo numa frase | ${falhas("T1_ok")}/60 |`,
  `| T2 sem acentos e em maiúsculas | ${falhas("T2_ok")}/60 |`,
  `| T3 termo negado ("não tenho ...") ainda reconhecido | ${falhas("T3_ok")}/60 |`,
  `| T4 plural/singular reconhecido | ${linhas.filter((l) => ok(l.T4_resultado, l.nivel_cadastrado)).length}/60 (informativo) |`,
  `| T5 erro de 1 letra reconhecido | ${linhas.filter((l) => l.T5_resultado !== "—" && ok(l.T5_resultado, l.nivel_cadastrado)).length}/${linhas.filter((l) => l.T5_resultado !== "—").length} (informativo) |`,
  "",
  "## Conflitos entre regras de níveis diferentes",
  "",
  ...(conflitos.length ? conflitos.map((c) => `- ${c}`) : ["Nenhum termo está contido em outro de nível diferente."]),
  "",
  "## Reconhecimento dentro de outra palavra",
  "",
  `Versão 1.2: o motor usava \`indexOf\` e reconhecia termos dentro de outras palavras ("cortesia" e "recortes" → regra "cortes"; "cancerígeno" → regra "câncer"). Versão 1.3: busca por palavras inteiras, aceitando plural em -s/-es. Casos ainda reconhecidos dentro de outra palavra (prefixo "an", sufixo "ico" e 3 frases reais): ${dentroDePalavra.length}.`,
  "",
  ...dentroDePalavra.map((d) => `- ${d}`),
  "",
  "## Alertas",
  "",
  "| Categoria | Padrões |",
  "|---|---|",
  ...alertas.map((a) => `| ${a.rotulo} | ${a.padroes} |`),
  "",
  "Detalhe por regra: `avaliacao/resultados/analise_regras.csv`.",
].join("\n");
writeFileSync(new URL("../relatorios/analise_regras.md", import.meta.url), md + "\n");
console.log(md.split("\n").slice(4, 13).join("\n"));
console.log("conflitos:", conflitos.length, "| dentro de palavra:", dentroDePalavra.length);
console.log(linhas.filter((l) => l.T1_ok === "NÃO" || l.T2_ok === "NÃO" || l.T3_ok === "NÃO").map((l) => `${l.termo}: T1=${l.T1_frase} T2=${l.T2_sem_acento} T3=${l.T3_negado}`).join("\n"));
