"""Gera MANIFESTO_SHA256.txt: SHA-256 completo de cada arquivo-fonte da versão e um
hash agregado (SHA-256 da lista ordenada "hash  caminho"). Identifica formalmente a
versão quando não há histórico Git. Relatórios e resultados gerados ficam de fora,
porque mudam a cada execução. Uso: python3 scripts/gerar_manifesto.py 1.3.0"""
import hashlib, os, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSAO = sys.argv[1] if len(sys.argv) > 1 else "?"
FORA = ("relatorios/", "avaliacao/resultados/", "tests/e2e/capturas/", ".git/", "MANIFESTO_SHA256.txt")
linhas = []
for base, dirs, arqs in os.walk(RAIZ):
    dirs[:] = sorted(d for d in dirs if d != "__pycache__")
    for a in sorted(arqs):
        rel = os.path.relpath(os.path.join(base, a), RAIZ).replace(os.sep, "/")
        if rel.startswith(FORA) or a.endswith(".pyc"):
            continue
        h = hashlib.sha256(open(os.path.join(base, a), "rb").read()).hexdigest()
        linhas.append(f"{h}  {rel}")
linhas.sort(key=lambda l: l.split("  ", 1)[1])
agregado = hashlib.sha256("\n".join(linhas).encode()).hexdigest()
cab = [f"# FluxoSaúde {VERSAO} — manifesto SHA-256", f"# arquivos: {len(linhas)}", f"# hash agregado: {agregado}", ""]
open(os.path.join(RAIZ, "MANIFESTO_SHA256.txt"), "w", encoding="utf-8").write("\n".join(cab + linhas) + "\n")
print(f"{len(linhas)} arquivos; hash agregado {agregado}")
