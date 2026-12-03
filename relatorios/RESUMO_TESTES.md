# Resumo dos testes

Categorias do documento de orientação: A = interface; B = funções do servidor e regras; C = integração.
Contagens lidas dos relatórios desta pasta. Nenhum número é estimado.

| Cat. | Conjunto | Planejados | Executados | Aprovados | Reprovados | Não executados | Evidência |
|---|---|---|---|---|---|---|---|
| A | Interface (Playwright, servidor simulado) | 30 | 30 | 30 | 0 | 0 | A_interface.txt, capturas/ |
| A | Acessibilidade automatizada (parcial; 5 telas/tamanhos) | 1 | 1 | 1 | 0 | 0 | A_acessibilidade.txt (0 problemas) |
| B | Regras de decisão, indicadores e scripts (unitários) | 40 | 40 | 40 | 0 | 0 | B_unitarios.xml |
| B | Validação da resposta da IA (3 casos × 2 implementações distintas: função pública e módulo compartilhado; sem chamar a IA) | 6 | 6 | 6 | 0 | 0 | B_validacao_ia.xml |
| B | Banco de dados: permissões (RLS), bloqueio da demonstração, privacidade (4 arquivos) | 58 | 58 | 58 | 0 | 0 | B_banco.txt |
| C | API de IA simulada: envio, retorno, falhas, cota, formato inesperado, limite | 12 | 12 | 12 | 0 | 0 | C_integracao_simulada.xml |
| C | Chamada real à API Gemini com os 40 cenários (com IA) (real) | 1 | 0 | 0 | 0 | 1 | não executado: exige credenciais, internet ou pessoas |
| C | Leitura real de unidades e regras no Supabase publicado (real) | 1 | 0 | 0 | 0 | 1 | não executado: exige credenciais, internet ou pessoas |
| C | Recusa real do registro no Supabase publicado (modo demonstração) (real) | 1 | 0 | 0 | 0 | 1 | não executado: exige credenciais, internet ou pessoas |
| C | Reconhecimento de voz real (Web Speech API) com os cenários lidos em voz alta (real) | 1 | 0 | 0 | 0 | 1 | não executado: exige credenciais, internet ou pessoas |

Ambiente da execução:

```
data: 2026-12-03T20:00:01-03:00
sha256 triagem.js: 88867b3251357f726b79732e64956358a95cd11846c30eb11f13ff1a49263073
commit: sem git (ver VERSAO_AVALIADA.md)
node: v22.23.5
python: Python 3.13.18
playwright (python): 1.63.0
postgres (cliente): psql (PostgreSQL) 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
sistema: Linux 6.18.44-fc-v1252 x86_64
```
