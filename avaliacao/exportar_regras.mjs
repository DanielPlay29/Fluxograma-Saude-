// Exporta, em JSON legível, as regras e os sinais de alerta EXATAMENTE como
// estão no código avaliado (assets/js/core/triagem.js), com o hash do arquivo.
// Uso: node avaliacao/exportar_regras.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { REGRAS_ORIGINAIS, SINAIS_ALERTA } from "../assets/js/core/triagem.js";

const arquivo = new URL("../assets/js/core/triagem.js", import.meta.url);
const sha256 = createHash("sha256").update(readFileSync(arquivo)).digest("hex");

const saida = {
  gerado_em: new Date().toISOString(),
  fonte: "assets/js/core/triagem.js",
  sha256_fonte: sha256,
  observacao: "Regras herdadas da versão inicial do site. Não derivam de protocolo clínico formal e não foram revisadas por profissionais de saúde.",
  regras_encaminhamento: {
    total: Object.values(REGRAS_ORIGINAIS).flat().length,
    por_nivel: Object.fromEntries(Object.entries(REGRAS_ORIGINAIS).map(([n, l]) => [n, l.length])),
    termos: REGRAS_ORIGINAIS,
  },
  sinais_de_alerta: SINAIS_ALERTA.map((s) => ({ id: s.id, rotulo: s.rotulo, padroes: s.padroes.map((p) => p.source) })),
  logica_de_decisao: [
    "1. Sinal de alerta não negado (até 3 palavras antes) → emergência.",
    "2. Termos das regras: vale o nível de maior complexidade encontrado.",
    "3. Nenhuma correspondência → 'indefinido'. Na página pública: resposta de incerteza (antes: UBS por padrão).",
    "O texto é normalizado (minúsculas, sem acentos e pontuação) e erros de digitação de 1 letra são corrigidos para um vocabulário fixo.",
  ],
};
const destino = new URL("./regras_versao_avaliada.json", import.meta.url);
writeFileSync(destino, JSON.stringify(saida, null, 2) + "\n", "utf8");
console.log(`Regras exportadas: ${saida.regras_encaminhamento.total} termos, ${saida.sinais_de_alerta.length} categorias de alerta.`);
console.log(`SHA-256 de triagem.js: ${sha256}`);
