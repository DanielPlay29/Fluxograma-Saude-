// Avaliação separada da entrada por voz.
// Cada cenário é lido em voz alta por voluntários da equipe (sem dados reais),
// a transcrição da Web Speech API é copiada para um CSV e este script mede:
//  - a taxa de erro de palavras (WER) entre o texto original e a transcrição;
//  - se a decisão do motor mudou por causa da transcrição.
//
// Entrada: avaliacao/resultados/transcricoes_voz.csv   colunas: id; leitor; navegador; transcricao
// Saída:   avaliacao/resultados/voz_resultado.csv e resumo no terminal
// Uso:     node avaliacao/comparar_voz.mjs
import { lerCSV, escreverCSV, lerCenarios, existsSync, classeDoSistema, pct } from "./lib.mjs";
import { normalizar, interpretarLocalmente, recomendar } from "../assets/js/core/triagem.js";

/** Word Error Rate = (substituições + inserções + remoções) / palavras da referência. */
export function wer(referencia, hipotese) {
  const r = normalizar(referencia).split(" ").filter(Boolean);
  const h = normalizar(hipotese).split(" ").filter(Boolean);
  const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]);
  for (let j = 1; j <= h.length; j++) d[0][j] = j;
  for (let i = 1; i <= r.length; i++)
    for (let j = 1; j <= h.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1));
  return r.length ? d[r.length][h.length] / r.length : 0;
}

const classe = (t) => classeDoSistema(recomendar({ relato: t, interpretacao: interpretarLocalmente(t) }).nivel);

if (import.meta.url === `file://${process.argv[1]}`) {
  const arq = new URL("./resultados/transcricoes_voz.csv", import.meta.url).pathname;
  if (!existsSync(arq)) {
    console.error(`Arquivo ausente: ${arq}\nColunas esperadas: id;leitor;navegador;transcricao (ver PROTOCOLO.md, seção Voz).`);
    process.exit(1);
  }
  const cen = new Map(lerCenarios().map((c) => [c.id, c]));
  const linhas = lerCSV(arq).filter((l) => cen.has(l.id)).map((l) => {
    const c = cen.get(l.id);
    const original = classe(c.relato), voz = classe(l.transcricao);
    return { ...l, relato: c.relato, wer: wer(c.relato, l.transcricao).toFixed(3), classe_texto: original, classe_voz: voz, mudou: original === voz ? "não" : "sim" };
  });
  escreverCSV(new URL("./resultados/voz_resultado.csv", import.meta.url), linhas);
  const media = linhas.reduce((s, l) => s + Number(l.wer), 0) / (linhas.length || 1);
  console.log(`Transcrições: ${linhas.length} · WER médio: ${(media * 100).toFixed(1)}%`);
  console.log(`Decisão alterada pela transcrição: ${pct(linhas.filter((l) => l.mudou === "sim").length, linhas.length)}`);
}
