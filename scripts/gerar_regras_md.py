"""Gera docs/REGRAS.md a partir de avaliacao/regras_versao_avaliada.json,
avaliacao/analise_documental.csv e avaliacao/resultados/analise_regras.csv."""
import csv, json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ler = lambda p: list(csv.DictReader(open(os.path.join(R, p), encoding="utf-8-sig"), delimiter=";"))
doc = {r["item"]: r for r in ler("avaliacao/analise_documental.csv")}
ana = {r["termo"]: r for r in ler("avaliacao/resultados/analise_regras.csv")}
reg = json.load(open(os.path.join(R, "avaliacao/regras_versao_avaliada.json"), encoding="utf-8"))
nome = {"primaria": "UBS", "secundaria": "UPA", "terciaria": "Hospital"}
out = ["# Relação das regras e dos sinais de alerta (versão 1.3)", "",
       "Regras herdadas da versão inicial do site, **sem fundamentação em protocolo clínico formal e sem revisão por profissionais de saúde**. Nenhuma decisão de encaminhamento foi alterada nesta revisão. Itens sem correspondência documental direta ficam **pendentes de validação** e não devem ser considerados clinicamente adequados.", "",
       f"SHA-256 do motor (`assets/js/core/triagem.js`): `{reg['sha256_fonte']}`", "",
       "Colunas: *documental* = correspondência com o Caderno de Atenção Básica nº 28, v. II (2013) e a Portaria nº 1.600/2011 (`avaliacao/analise_documental.csv`); *técnico* = resultado da análise automática do reconhecimento (`avaliacao/resultados/analise_regras.csv`).", "",
       "## Sinais de alerta (levam à emergência)", "", "| Categoria | Padrões | Documental | Evidência no documento |", "|---|---|---|---|"]
for s in reg["sinais_de_alerta"]:
    d = doc.get(s["rotulo"], {})
    out.append(f"| {s['rotulo']} | {len(s['padroes'])} | {d.get('correspondencia', '—')} | {d.get('evidencia_no_documento', '')} |")
out += ["", "## Regras de encaminhamento", "", "| Termo | Destino | Documental | Técnico | Situação |", "|---|---|---|---|---|"]
for nivel, termos in reg["regras_encaminhamento"]["termos"].items():
    for t in termos:
        d, a = doc.get(t, {}), ana.get(t, {})
        tec = "reconhecido" if a.get("T1_ok") == "sim" and a.get("T3_ok") == "sim" else "falha"
        if a.get("observacao"):
            tec += f" ({a['observacao']})"
        sit = "base documental direta; sem validação clínica" if d.get("correspondencia") == "direta" else "pendente de validação"
        out.append(f"| {t} | {nome[nivel]} | {d.get('correspondencia', '—')} | {tec} | {sit} |")
out += ["", "## Divergências que exigem decisão de profissional (não alteradas)", "",
        "- \"meningite bacteriana\" leva ao hospital; o Caderno nº 28 (p. 32) orienta acionar o SAMU.",
        "- \"infarto\" leva ao hospital e não aciona alerta de emergência.",
        "- 14 regras de UPA tratam de condições crônicas ou eletivas (por exemplo, catarata e hérnia de disco), enquanto a Portaria nº 1.600/2011 define a UPA como componente da rede de urgências.", ""]
open(os.path.join(R, "docs/REGRAS.md"), "w", encoding="utf-8").write("\n".join(out))
print("docs/REGRAS.md:", sum(1 for l in out if "pendente de validação" in l), "pendentes")
