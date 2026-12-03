// Funções compartilhadas pelos scripts de avaliação (sem dependências externas).
import { readFileSync, writeFileSync, existsSync } from "node:fs";

// ---------------------------------------------------------------- CSV
/** Lê CSV com separador ";" ou "," (detectado na 1ª linha), com aspas. */
export function lerCSV(caminho) {
  let texto = readFileSync(caminho, "utf8").replace(/^﻿/, "");
  const sep = (texto.split("\n")[0].match(/;/g) ?? []).length >= (texto.split("\n")[0].match(/,/g) ?? []).length ? ";" : ",";
  const linhas = [];
  let campo = "", linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((x) => x !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo !== "" || linha.length) { linha.push(campo); if (linha.some((x) => x !== "")) linhas.push(linha); }
  const [cab, ...resto] = linhas;
  return resto.map((l) => Object.fromEntries(cab.map((k, j) => [k.trim(), (l[j] ?? "").trim()])));
}

export function escreverCSV(caminho, registros, colunas = Object.keys(registros[0] ?? {})) {
  const q = (v) => {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const corpo = [colunas.join(";"), ...registros.map((r) => colunas.map((c) => q(r[c])).join(";"))].join("\n");
  writeFileSync(caminho, "﻿" + corpo + "\n", "utf8"); // BOM: o Excel abre com acentos corretos
}

export function lerCenarios(caminho = new URL("./cenarios.json", import.meta.url)) {
  return JSON.parse(readFileSync(caminho, "utf8")).cenarios;
}

export { existsSync };

// ---------------------------------------------------------------- Classes
/** Categorias de destino usadas na referência dos profissionais e na saída do sistema. */
export const DESTINOS = ["EMERGENCIA", "HOSPITAL", "UPA", "UBS"];

/** Converte a saída do motor (nivel) na classe comparável. */
export function classeDoSistema(nivel) {
  return { emergencia: "EMERGENCIA", terciaria: "HOSPITAL", secundaria: "UPA", primaria: "UBS", indefinido: "INCERTEZA" }[nivel] ?? "INCERTEZA";
}

/** Normaliza o que o avaliador digitou na planilha. */
export function normalizarDestino(v) {
  const s = String(v ?? "").trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (!s) return null;
  if (s.startsWith("EMERG") || s.includes("192") || s.includes("PRONTO")) return "EMERGENCIA";
  if (s.startsWith("HOSP")) return "HOSPITAL";
  if (s.startsWith("UPA")) return "UPA";
  if (s.startsWith("UBS") || s.startsWith("POSTO")) return "UBS";
  return null;
}
export function normalizarSimNao(v) {
  const s = String(v ?? "").trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (["S", "SIM", "1", "Y", "YES"].includes(s)) return true;
  if (["N", "NAO", "0", "NO"].includes(s)) return false;
  return null;
}

// ---------------------------------------------------------------- Estatística
/** Kappa de Cohen para dois vetores de rótulos (ignora pares com valor nulo). */
export function kappaCohen(a, b) {
  const pares = a.map((x, i) => [x, b[i]]).filter(([x, y]) => x != null && y != null);
  const n = pares.length;
  if (!n) return { n: 0, concordancia: null, kappa: null };
  const rotulos = [...new Set(pares.flat().map(String))];
  const po = pares.filter(([x, y]) => String(x) === String(y)).length / n;
  let pe = 0;
  for (const r of rotulos) {
    const pa = pares.filter(([x]) => String(x) === r).length / n;
    const pb = pares.filter(([, y]) => String(y) === r).length / n;
    pe += pa * pb;
  }
  const kappa = pe === 1 ? (po === 1 ? 1 : 0) : (po - pe) / (1 - pe);
  return { n, concordancia: po, kappa };
}

export const pct = (num, den) => (den ? `${num}/${den} (${((num / den) * 100).toFixed(1).replace(".", ",")}%)` : `${num}/0 (—)`);
