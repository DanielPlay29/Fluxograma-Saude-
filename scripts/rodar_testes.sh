#!/usr/bin/env bash
# Roda todas as verificações e grava os relatórios em relatorios/.
# Uso: bash scripts/rodar_testes.sh            (tudo)
#      bash scripts/rodar_testes.sh unit db     (só algumas camadas: unit, ia, db, e2e, acessibilidade, cenarios)
#
# Requisitos (ver docs/REPRODUTIBILIDADE.md):
#   Node.js >= 22.6 · Python 3 + Playwright (pip install -r tests/e2e/requirements.txt)
#   PostgreSQL 15+ local para a camada "db" (variáveis PGHOST, PGPORT, PGUSER)
set -u
cd "$(dirname "$0")/.."
OUT=relatorios
mkdir -p "$OUT"
CAMADAS=("$@"); [ ${#CAMADAS[@]} -eq 0 ] && CAMADAS=(unit ia db e2e acessibilidade cenarios)
STATUS=0
tem() { [[ " ${CAMADAS[*]} " == *" $1 "* ]]; }

{
  echo "data: $(date -Iseconds)"
  echo "sha256 triagem.js: $(sha256sum assets/js/core/triagem.js | cut -d' ' -f1)"
  echo "commit: $(git rev-parse HEAD 2>/dev/null || echo 'sem git (ver VERSAO_AVALIADA.md)')"
  echo "node: $(node --version)"
  echo "python: $(python3 --version 2>&1)"
  echo "playwright (python): $(python3 -c 'from importlib.metadata import version; print(version("playwright"))' 2>/dev/null || echo 'não instalado')"
  echo "postgres (cliente): $(psql --version 2>/dev/null || echo 'não instalado')"
  echo "sistema: $(uname -srm)"
} > "$OUT/ambiente.txt"

if tem unit; then
  echo "== B. Servidor/regras: unitários (motor, indicadores, scripts de avaliação)"
  node --test --test-reporter=spec --test-reporter-destination=stdout \
       --test-reporter=junit --test-reporter-destination="$OUT/B_unitarios.xml" \
       tests/triagem.test.mjs tests/indicadores.test.mjs tests/avaliacao.test.mjs | tee "$OUT/B_unitarios.txt" || STATUS=1
fi

if tem ia; then
  echo "== B. Servidor: validação da resposta da IA (sem chamar a IA)"
  node --experimental-strip-types --no-warnings --test --test-reporter=spec --test-reporter-destination=stdout \
       --test-reporter=junit --test-reporter-destination="$OUT/B_validacao_ia.xml" \
       tests/validacao-ia.test.mts | tee "$OUT/B_validacao_ia.txt" || STATUS=1
  echo "== C. Integração com a API de IA SIMULADA (falhas, respostas inesperadas, indisponibilidade)"
  node --experimental-strip-types --no-warnings --test --test-reporter=spec --test-reporter-destination=stdout \
       --test-reporter=junit --test-reporter-destination="$OUT/C_integracao_simulada.xml" \
       tests/integracao-ia.test.mts | tee "$OUT/C_integracao_simulada.txt" || STATUS=1
fi

if tem db; then
  echo "== B. Servidor: banco de dados (migrações, RLS, gatilhos, bloqueio da demonstração, privacidade)"
  BANCO=fluxosaude_teste_$$
  if createdb "$BANCO" 2>/dev/null; then
    {
      for f in tests/sql/00_simular_supabase.sql supabase/migrations/*.sql supabase/seed.sql \
               tests/sql/10_testar_seguranca.sql tests/sql/15_testar_bloqueio_demonstracao.sql tests/sql/20_testar_consulta_publica.sql tests/sql/30_testar_privacidade.sql; do
        echo "--- $f"
        psql -q -v ON_ERROR_STOP=1 -d "$BANCO" -f "$f" 2>&1 | grep -v NOTICE || true
        [ "${PIPESTATUS[0]}" -eq 0 ] || { echo "FALHOU: $f"; exit 1; }
      done
      echo "Asserções por arquivo:"
      grep -c "assert" tests/sql/10_testar_seguranca.sql tests/sql/15_testar_bloqueio_demonstracao.sql tests/sql/20_testar_consulta_publica.sql tests/sql/30_testar_privacidade.sql
    } | tee "$OUT/B_banco.txt"
    [ "${PIPESTATUS[0]}" -eq 0 ] || STATUS=1
    dropdb "$BANCO"
  else
    echo "PostgreSQL indisponível: camada db não executada" | tee "$OUT/B_banco.txt"; STATUS=1
  fi
fi

if tem e2e; then
  echo "== A. Interface no navegador (Playwright, backend simulado)"
  python3 tests/e2e/testar_interface.py "$OUT/capturas" 2>&1 | tee "$OUT/A_interface.txt"
  [ "${PIPESTATUS[0]}" -eq 0 ] || STATUS=1
fi

if tem acessibilidade; then
  echo "== Verificação automatizada e parcial de acessibilidade"
  python3 tests/e2e/verificar_acessibilidade.py "$OUT/A_acessibilidade.txt" > /dev/null 2>&1 || STATUS=1
  tail -1 "$OUT/A_acessibilidade.txt"
fi

if tem cenarios; then
  echo "== Cenários fictícios (motor sem IA)"
  node avaliacao/exportar_regras.mjs && node avaliacao/executar_cenarios.mjs | tee "$OUT/cenarios_sem_ia.txt" || STATUS=1
  node avaliacao/classificar_cenarios.mjs > /dev/null || STATUS=1
  node avaliacao/verificar_autoconsistencia.mjs > "$OUT/autoconsistencia_regras.txt" || STATUS=1
  node avaliacao/analisar_regras.mjs > /dev/null || STATUS=1
  cp avaliacao/resultados/saida_sem_ia.csv avaliacao/resultados/banco_cenarios.csv "$OUT/"
fi

python3 scripts/resumir_testes.py "$OUT" || true
echo
[ $STATUS -eq 0 ] && echo "TODAS AS CAMADAS EXECUTADAS PASSARAM" || echo "HOUVE FALHAS (ver $OUT/)"
exit $STATUS
