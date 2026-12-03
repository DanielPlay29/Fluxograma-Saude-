"""Gera relatorios/RESUMO_TESTES.md com testes planejados, executados, aprovados,
reprovados e não executados, separados em A (interface), B (servidor) e C (integração).
Só usa os arquivos de saída realmente gerados por scripts/rodar_testes.sh."""
import glob
import os
import re
import sys
import xml.etree.ElementTree as ET

OUT = sys.argv[1] if len(sys.argv) > 1 else "relatorios"
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
linhas = []


def junit(arquivo, planejados_de=None):
    caminho = os.path.join(OUT, arquivo)
    if not os.path.exists(caminho):
        return None
    casos = ET.parse(caminho).getroot().iter("testcase")
    total = falhas = pulados = 0
    for c in casos:
        total += 1
        if c.find("failure") is not None or c.find("error") is not None:
            falhas += 1
        elif c.find("skipped") is not None:
            pulados += 1
    return total, total - pulados, total - falhas - pulados, falhas, pulados


def linha(cat, conjunto, plan, exe, apr, rep, nao, evid):
    linhas.append(f"| {cat} | {conjunto} | {plan} | {exe} | {apr} | {rep} | {nao} | {evid} |")


# ---------------- A. Interface
script = open(os.path.join(RAIZ, "tests/e2e/testar_interface.py"), encoding="utf-8").read()
plan_a = len(re.findall(r'\bpasso\(f?"', script))
txt_a = os.path.join(OUT, "A_interface.txt")
if os.path.exists(txt_a):
    t = open(txt_a, encoding="utf-8").read()
    apr = t.count("✓")
    falhou = 0 if f"{apr} verificações de interface passaram" in t else 1
    linha("A", "Interface (Playwright, servidor simulado)", plan_a, apr + falhou, apr, falhou, plan_a - apr - falhou, "A_interface.txt, capturas/")
else:
    linha("A", "Interface (Playwright, servidor simulado)", plan_a, 0, 0, 0, plan_a, "não executado")
txt_ac = os.path.join(OUT, "A_acessibilidade.txt")
if os.path.exists(txt_ac):
    m = re.search(r"Total de problemas encontrados: (\d+)", open(txt_ac, encoding="utf-8").read())
    prob = int(m.group(1)) if m else -1
    linha("A", "Acessibilidade automatizada (parcial; 5 telas/tamanhos)", 1, 1, 1 if prob == 0 else 0, 0 if prob == 0 else 1, 0, f"A_acessibilidade.txt ({prob} problemas)")

# ---------------- B. Servidor e regras
for arq, nome in [("B_unitarios.xml", "Regras de decisão, indicadores e scripts (unitários)"),
                  ("B_validacao_ia.xml", "Validação da resposta da IA (3 casos × 2 implementações distintas: função pública e módulo compartilhado; sem chamar a IA)")]:
    r = junit(arq)
    if r:
        linha("B", nome, r[0], r[1], r[2], r[3], r[4], arq)
sqls = sorted(glob.glob(os.path.join(RAIZ, "tests/sql/[1-9]*.sql")))
plan_b = sum(len(re.findall(r"^\s*assert\b", open(f, encoding="utf-8").read(), flags=re.M))
             + len(re.findall(r"exception when [a-z_]+ then null", open(f, encoding="utf-8").read())) for f in sqls)
txt_b = os.path.join(OUT, "B_banco.txt")
if os.path.exists(txt_b):
    t = open(txt_b, encoding="utf-8").read()
    ok = t.count("PASSARAM") == len(sqls) and "FALHOU" not in t
    linha("B", f"Banco de dados: permissões (RLS), bloqueio da demonstração, privacidade ({len(sqls)} arquivos)",
          plan_b, plan_b if ok else "parcial", plan_b if ok else "ver relatório", 0 if ok else "≥1", 0 if ok else "?", "B_banco.txt")

# ---------------- C. Integração
r = junit("C_integracao_simulada.xml")
if r:
    linha("C", "API de IA simulada: envio, retorno, falhas, cota, formato inesperado, limite", r[0], r[1], r[2], r[3], r[4], "C_integracao_simulada.xml")
REAIS = [
    "Chamada real à API Gemini com os 40 cenários (com IA)",
    "Leitura real de unidades e regras no Supabase publicado",
    "Recusa real do registro no Supabase publicado (modo demonstração)",
    "Reconhecimento de voz real (Web Speech API) com os cenários lidos em voz alta",
]
for nome in REAIS:
    linha("C", nome + " (real)", 1, 0, 0, 0, 1, "não executado: exige credenciais, internet ou pessoas")

cab = ["# Resumo dos testes", "",
       "Categorias do documento de orientação: A = interface; B = funções do servidor e regras; C = integração.",
       "Contagens lidas dos relatórios desta pasta. Nenhum número é estimado.", "",
       "| Cat. | Conjunto | Planejados | Executados | Aprovados | Reprovados | Não executados | Evidência |",
       "|---|---|---|---|---|---|---|---|"]
amb = os.path.join(OUT, "ambiente.txt")
rodape = ["", "Ambiente da execução:", "", "```", open(amb, encoding="utf-8").read().strip() if os.path.exists(amb) else "(sem ambiente.txt)", "```"]
open(os.path.join(OUT, "RESUMO_TESTES.md"), "w", encoding="utf-8").write("\n".join(cab + linhas + rodape) + "\n")
print("\n".join(cab[5:] + linhas))
