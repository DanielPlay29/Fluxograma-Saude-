// Verifica se cada uma das 60 regras reconhece o próprio termo e chega ao nível
// em que está cadastrada. Uso: node avaliacao/verificar_autoconsistencia.mjs
import { REGRAS_ORIGINAIS, recomendar, interpretarLocalmente, normalizar, corrigirDigitacao } from "../assets/js/core/triagem.js";
let ok = 0, alerta = 0;
const linhas = [];
for (const [nivel, termos] of Object.entries(REGRAS_ORIGINAIS)) {
  for (const termo of termos) {
    const r = recomendar({ relato: termo, interpretacao: interpretarLocalmente(termo) });
    if (r.nivel === nivel) { ok++; continue; }
    if (r.nivel === "emergencia") alerta++;
    const corrigido = corrigirDigitacao(normalizar(termo));
    linhas.push(`- "${termo}" [${nivel}] → ${r.nivel}${corrigido !== normalizar(termo) ? ` (texto após correção de digitação: "${corrigido}")` : ""}`);
  }
}
const total = Object.values(REGRAS_ORIGINAIS).flat().length;
console.log(`Regras que reconhecem o próprio termo no nível cadastrado: ${ok}/${total}`);
console.log(`Regras elevadas a emergência por um alerta (prioridade dos alertas): ${alerta}/${total}`);
console.log(`Regras nunca reconhecidas: ${total - ok - alerta}/${total}`);
console.log(linhas.length ? "Divergências:\n" + linhas.join("\n") : "Sem divergências.");
