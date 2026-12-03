# Relatório de testes (versão 1.3)

Execução de referência: 03/12/2026, com `bash scripts/rodar_testes.sh` (ambiente em `relatorios/ambiente.txt`). Resumo automático: `relatorios/RESUMO_TESTES.md`. Todos os números abaixo foram lidos dos relatórios dessa execução.

## A. Interface

| Conjunto | O que cobre | Planej. | Exec. | Aprov. | Não exec. |
|---|---|---|---|---|---|
| Interface (Playwright, servidor simulado) | Navegação; demonstração só com casos fictícios; aviso de segurança; resultado por destino; resposta de incerteza; 192; aviso de privacidade; modo de estudo; login; perfis; telas da área restrita; relatórios; ausência de erros de console | 30 | 30 | 30 | 0 |
| Acessibilidade automatizada | Contraste, fonte, teclado, foco, nomes, títulos, mensagens de erro, responsividade (390 px), área de toque | 1 | 1 | 1 | 0 |

## B. Regras e servidor

| Conjunto | O que cobre | Planej. | Exec. | Aprov. | Não exec. |
|---|---|---|---|---|---|
| Unitários: motor, indicadores e scripts | Regras, alertas, negação, incerteza, prioridade, palavras inteiras, subordinação da IA, indicadores, cálculos de avaliação | 40 | 40 | 40 | 0 |
| Validação da resposta da IA | Descarte de termos sem trecho no relato. **3 casos aplicados a 2 implementações distintas** (função pública e módulo compartilhado); contados como 6 porque cada implementação é um código diferente | 6 | 6 | 6 | 0 |
| Banco de dados (PostgreSQL 16) | RLS por perfil, gatilhos, auditoria, bloqueio da demonstração, consulta pública, privacidade, retenção (42 asserções e 16 bloqueios esperados, em 4 arquivos) | 58 | 58 | 58 | 0 |

## C. Integração

| Conjunto | O que cobre | Planej. | Exec. | Aprov. | Não exec. |
|---|---|---|---|---|---|
| IA **simulada** | IA desligada, sem chave, CPF, entradas inválidas, resposta válida, erro 500, cota 429, falha de rede, formato inválido, campos inesperados, limite por IP, termo de outra regra | 12 | 12 | 12 | 0 |
| Integração real: Gemini | Os 40 casos com a IA real | 1 | 0 | 0 | 1 |
| Integração real: Supabase publicado | (1) leitura de unidades e regras; (2) recusa de registro no modo demonstração | 2 | 0 | 0 | 2 |
| Integração real: voz | Reconhecimento de voz (Web Speech API) com os casos lidos em voz alta | 1 | 0 | 0 | 1 |

**Os testes simulados não são testes da API real.** São **4 testes de integração real, envolvendo 3 serviços externos** (Gemini, Supabase publicado e Web Speech API); o Supabase tem 2 testes. Não foram executados porque o ambiente de revisão não tinha credenciais nem acesso à internet, e o teste de voz exige pessoas lendo os casos em voz alta.

## Critério de contagem

| Conjunto | Unidade contada |
|---|---|
| Interface | Cada etapa do roteiro Playwright com resultado conferido (linha com ✓ em `A_interface.txt`) |
| Acessibilidade | Uma execução do script em 5 telas e tamanhos; aprovada só com 0 problemas |
| Unitários, validação da IA e IA simulada | Cada caso de teste (`<testcase>`) nos relatórios JUnit |
| Banco | Cada `assert` (42) e cada operação proibida que precisa ser recusada (`exception when ... then null`, 16), nos 4 arquivos `tests/sql/[1-9]*.sql` |

Cada verificação é contada uma vez. Os 40 casos fictícios e as análises das regras não entram no total.

## Totais

Executados e aprovados: **147** (31 em A, 104 em B e 12 em C). Planejados: **151**. Não executados: **4** (integrações reais com 3 serviços).

## Análises complementares (não contadas como testes)

| Análise | Resultado | Arquivo |
|---|---|---|
| 40 casos fictícios, motor sem IA | Idênticos na v1.2 e na v1.3 | `relatorios/cenarios_classificados.md` |
| Autoconsistência das 60 regras | 57 no próprio nível, 3 elevadas a emergência por um alerta, 0 nunca reconhecidas | `relatorios/autoconsistencia_regras.txt` |
| Análise individual das regras | Frase, acentos e negação: 0 falhas; reconhecimento dentro de outra palavra: 29 (v1.2) → 0 (v1.3) | `relatorios/analise_regras.md` |
| Correspondência documental | 9 diretas, 17 parciais, 34 não identificadas (60 regras) | `avaliacao/analise_documental.csv` |
