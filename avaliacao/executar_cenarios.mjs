// Executa os cenários fictícios no motor de encaminhamento e grava a saída.
//
//   Sem IA (determinístico, não precisa de internet):
//     node avaliacao/executar_cenarios.mjs
//     → avaliacao/resultados/saida_sem_ia.csv
//
//   Com IA (mesmo fluxo da página pública: alerta primeiro; sem alerta, a IA
//   interpreta e as regras são reaplicadas). Precisa de internet e da chave:
//     GEMINI_API_KEY=... node --experimental-strip-types avaliacao/executar_cenarios.mjs --ia --repeticoes 3
//     → avaliacao/resultados/saida_com_ia.csv
//   Use SOMENTE os relatos fictícios deste repositório.
import { lerCenarios, escreverCSV, classeDoSistema } from "./lib.mjs";
import { interpretarLocalmente, recomendar, termosDaInterpretacao } from "../assets/js/core/triagem.js";

const args = process.argv.slice(2);
const comIA = args.includes("--ia");
const repeticoes = comIA ? Number(args[args.indexOf("--repeticoes") + 1] ?? 1) || 1 : 1;
const cenarios = lerCenarios();

let ia = null;
if (comIA) {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) { console.error("Defina GEMINI_API_KEY para rodar com IA."); process.exit(2); }
  // Mesmo prompt, esquema, modelo e validação da função publicada
  const mod = await import("../supabase/functions/interpretar-publico/index.ts");
  const modelo = process.env.GEMINI_MODEL || mod.MODELO;
  ia = {
    modelo,
    async interpretar(relato) {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: mod.INSTRUCOES }] },
          contents: [{ role: "user", parts: [{ text: `Relato:\n"""${relato}"""` }] }],
          generationConfig: { temperature: 0.1, responseMimeType: "application/json", responseSchema: mod.ESQUEMA },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const corpo = await resp.json();
      const bruto = JSON.parse(corpo?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "");
      return mod.validar(relato, bruto);
    },
  };
}

const saida = [];
for (let rep = 1; rep <= repeticoes; rep++) {
  for (const c of cenarios) {
    let interp = interpretarLocalmente(c.relato);
    let fonte = "regras";
    let r = recomendar({ relato: c.relato, interpretacao: interp });
    let erro = "", descartados = "";
    if (ia && r.nivel !== "emergencia") {
      try {
        const v = await ia.interpretar(c.relato);
        interp = v.interpretacao;
        descartados = v.descartados.length;
        fonte = "ia";
        r = recomendar({ relato: c.relato, interpretacao: interp });
      } catch (e) {
        erro = String(e.message ?? e); // falha da IA: fica a resposta das regras, como na página
      }
    }
    saida.push({
      id: c.id, estrato: c.estrato, quadro4: c.quadro4 ?? "", repeticao: rep, relato: c.relato,
      fonte, modelo: ia && fonte === "ia" ? ia.modelo : "",
      nivel: r.nivel, classe_sistema: classeDoSistema(r.nivel),
      alertas: r.alertas.filter((a) => !a.negado).map((a) => a.id).join(" | "),
      alertas_negados: r.alertas.filter((a) => a.negado).map((a) => a.id).join(" | "),
      termos_reconhecidos: termosDaInterpretacao(interp).join(" | "),
      regras: r.correspondencias.map((x) => `${x.termo}→${x.nivel}`).join(" | "),
      itens_ia_descartados: descartados, erro_ia: erro,
    });
  }
}

const arquivo = new URL(`./resultados/${comIA ? "saida_com_ia" : "saida_sem_ia"}.csv`, import.meta.url);
escreverCSV(arquivo, saida);
const cont = saida.reduce((m, x) => ((m[x.classe_sistema] = (m[x.classe_sistema] ?? 0) + 1), m), {});
console.log(`${saida.length} execuções gravadas em ${arquivo.pathname}`);
console.log("Classes do sistema:", cont);
