# Como reproduzir as verificações

## Versões usadas na execução de referência (03/12/2026, versão 1.3)

| Ferramenta | Versão |
|---|---|
| Node.js | 22.23.5 (mínimo 22.6, por causa de `--experimental-strip-types`) |
| Python | 3.13 |
| Playwright (Python) | 1.63.0 (`tests/e2e/requirements.txt`) |
| Navegador dos testes | Chromium do Playwright, ou Chrome se existir `/usr/bin/google-chrome` (variável `CHROME_PATH`) |
| PostgreSQL | 16.15 (os testes simulam o mínimo do Supabase: `tests/sql/00_simular_supabase.sql`) |
| `@supabase/supabase-js` (navegador e Edge Functions) | 2.45.4, fixada no código (antes: `@2`, que muda sozinha) |
| Chart.js / jsPDF / jspdf-autotable / SheetJS | 4.4.6 / 2.5.2 / 3.8.4 / 0.18.5 (CDN com versão fixa) |
| Modelo de IA | `gemini-3.6-flash` (padrão; pode ser trocado por `GEMINI_MODEL`) |

O arquivo `relatorios/ambiente.txt` é gerado em cada execução com as versões da máquina.

## Comando único

```bash
pip install -r tests/e2e/requirements.txt   # uma vez
export PGHOST=localhost PGPORT=5432 PGUSER=postgres   # PostgreSQL local
bash scripts/rodar_testes.sh
```

## Identificação da versão (1.3)

Sem histórico Git, a versão é identificada por `MANIFESTO_SHA256.txt`, que traz o SHA-256 completo de cada arquivo-fonte e um hash agregado. Para conferir uma cópia, rode `python3 scripts/gerar_manifesto.py 1.3.0` e compare o hash agregado. Se o projeto for enviado ao GitHub, crie a tag `v1.3-tcc-final` e registre o commit.

Esta identificação vale **a partir da versão 1.3**. Ela não comprova qual código estava publicado antes de novembro de 2026.

## Testes

Ver `docs/RELATORIO_DE_TESTES.md` e `relatorios/RESUMO_TESTES.md`.

## Diferenças em relação aos números da primeira versão do TCC

- O TCC informava 26 verificações de interface. O script recebido tinha **24** chamadas de verificação e **falhava na primeira**, porque a cidade dos dados simulados ("Luís Eduardo Magalhães - BA") não era a região padrão do site ("Uberaba - MG"). O script foi corrigido e ampliado (29 na v1.1; 30 na v1.3).
- Os testes de banco não tinham contagem no TCC. Na versão 1.0 havia 27 asserções e 8 bloqueios esperados (35 verificações). Na 1.1 havia 40 asserções e 12 bloqueios (52). Na 1.3 há 42 asserções e 16 bloqueios esperados (58).
