"""Gera o instrumento de avaliação para os profissionais de saúde.
Parte 1 (CEGA): referência independente, sem a resposta do sistema.
Parte 2: avaliação das respostas do sistema (sem IA e, quando executada, com IA).
Uso: python3 avaliacao/gerar_planilha.py"""
import csv, json, os
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

AQUI = os.path.dirname(os.path.abspath(__file__))
cen = json.load(open(os.path.join(AQUI, "cenarios.json"), encoding="utf-8"))["cenarios"]

wb = Workbook()
ins = wb.active
ins.title = "Instruções"
texto = [
    "Avaliação de relatos fictícios — FluxoSaúde (TCC Engenharia da Computação, Uniube)",
    "",
    "Os relatos foram inventados pelos autores. Nenhum corresponde a paciente real.",
    "Identifique-se apenas pelo código de avaliador recebido (ex.: AV1). Não escreva seu nome.",
    "Preencha a PARTE 1 inteira antes de abrir a PARTE 2. Na Parte 1, avalie cada relato de forma INDEPENDENTE,",
    "sem consultar o outro avaliador nem o sistema.",
    "Considere que a pessoa escreveu apenas o que está no relato e está em casa decidindo para onde ir.",
    "",
    "Coluna 'destino' — onde a pessoa deveria buscar atendimento PRIMEIRO:",
    "   EMERGENCIA = ligar 192 ou ir imediatamente ao pronto-socorro",
    "   UPA = atendimento de urgência no mesmo dia, sem necessidade imediata de 192",
    "   HOSPITAL = atendimento hospitalar/especializado, sem urgência imediata",
    "   UBS = atenção primária (posto de saúde)",
    "Coluna 'alerta_imediato' — S se o relato contém sinal que exige avaliação imediata; N caso contrário.",
    "Coluna 'observacao' — opcional: justificativa, dúvida ou informação que faltou.",
    "",
    "Ao terminar: Arquivo > Salvar como > CSV (separado por ponto e vírgula), com o nome avaliador_A.csv ou avaliador_B.csv.",
    "Divergências entre A e B serão resolvidas por um terceiro profissional (desempate.csv), sem conhecer a resposta do sistema.",
    "",
    "PARTE 2 — para cada resposta do sistema, marque S (sim), N (não) ou P (parcial), quando couber:",
    "   adequada = a resposta é adequada ao relato; info_relevante = traz as informações relevantes;",
    "   alerta_omitido = faltou um alerta necessário; alerta_indevido = alertou sem necessidade ou em excesso;",
    "   incerteza_adequada = quando os dados eram insuficientes, o sistema respondeu com incerteza (NA se não se aplica);",
    "   info_inadequada = há informação potencialmente inadequada ou perigosa; comentarios = livre.",
]
for i, t in enumerate(texto, 1):
    ins.cell(row=i, column=1, value=t)
ins["A1"].font = Font(bold=True, size=13)
ins.column_dimensions["A"].width = 120

ws = wb.create_sheet("Avaliação")
cab = ["id", "relato", "destino", "alerta_imediato", "observacao"]
cab = ["id", "codigo_avaliador", "relato", "destino", "alerta_imediato", "observacao"]
ws.title = "Parte 1 - Referência"
ws.append(cab)
for c in ws[1]:
    c.font = Font(bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="1F5E4A")
for c in cen:
    ws.append([c["id"], "", c["relato"], "", "", ""])
for col, w in zip("ABCDEF", [8, 14, 70, 16, 16, 50]):
    ws.column_dimensions[col].width = w
for row in ws.iter_rows(min_row=2):
    row[2].alignment = Alignment(wrap_text=True, vertical="top")
dv1 = DataValidation(type="list", formula1='"EMERGENCIA,UPA,HOSPITAL,UBS"', allow_blank=True)
dv2 = DataValidation(type="list", formula1='"S,N"', allow_blank=True)
ws.add_data_validation(dv1); ws.add_data_validation(dv2)
dv1.add(f"D2:D{len(cen)+1}"); dv2.add(f"E2:E{len(cen)+1}")
ws.freeze_panes = "A2"

# Parte 2: respostas do sistema
saida = {}
arq = os.path.join(AQUI, "resultados", "banco_cenarios.csv")
if os.path.exists(arq):
    with open(arq, encoding="utf-8-sig") as f:
        saida = {r["id"]: r["obtido_sem_ia"] for r in csv.DictReader(f, delimiter=";")}
LEGIVEL = {"EMERGENCIA": "Sinal de alerta: hospital ou 192", "UPA": "Indica a UPA", "HOSPITAL": "Indica o hospital",
           "UBS": "Indica a UBS", "INCERTEZA": "Incerteza: não reconheceu; 192 se grave, senão atendimento presencial"}
w2 = wb.create_sheet("Parte 2 - Respostas")
cab2 = ["id", "codigo_avaliador", "relato", "versao", "resposta_do_sistema", "adequada", "info_relevante",
        "alerta_omitido", "alerta_indevido", "incerteza_adequada", "info_inadequada", "comentarios"]
w2.append(cab2)
for c in w2[1]:
    c.font = Font(bold=True, color="FFFFFF")
    c.fill = PatternFill("solid", fgColor="1F5E4A")
for c in cen:
    w2.append([c["id"], "", c["relato"], "sem IA", LEGIVEL.get(saida.get(c["id"], ""), "(gerar banco_cenarios.csv)"), "", "", "", "", "", "", ""])
    w2.append([c["id"], "", c["relato"], "com IA", "(preencher após executar a versão com IA)", "", "", "", "", "", "", ""])
for col, w in zip("ABCDEFGHIJKL", [8, 14, 50, 9, 40, 11, 13, 14, 14, 17, 14, 40]):
    w2.column_dimensions[col].width = w
dv3 = DataValidation(type="list", formula1='"S,N,P"', allow_blank=True)
dv4 = DataValidation(type="list", formula1='"S,N,NA"', allow_blank=True)
w2.add_data_validation(dv3); w2.add_data_validation(dv4)
n2 = 2 * len(cen) + 1
for col in "FGHIK":
    dv3.add(f"{col}2:{col}{n2}")
dv4.add(f"J2:J{n2}")
w2.freeze_panes = "A2"
destino = os.path.join(AQUI, "planilha_avaliadores.xlsx")
wb.save(destino)
print(f"Planilha gerada: {destino} ({len(cen)} cenários)")
