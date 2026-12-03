# FluxoSaúde: protótipo de orientação sobre caminhos de atendimento no SUS

Protótipo acadêmico do TCC de Engenharia da Computação (Universidade de Uberaba, 2026). Ele mostra como regras de encaminhamento e sinais de alerta podem ser aplicados a relatos de sintomas, e documenta uma **falha de segurança** encontrada na lógica de decisão: relatos graves descritos com palavras não previstas não acionam alerta.

> **Não use para decidir onde buscar atendimento.** As regras não foram validadas por profissionais de saúde. A versão publicada aceita apenas casos fictícios. Em emergência, ligue 192.

## O que o protótipo faz

- **Demonstração pública** (`index.html`): o visitante escolhe um entre 8 casos fictícios e vê a resposta das regras, inclusive nos casos em que elas falham. Não há texto livre, voz, IA nem gravação de dados.
- **Motor de regras** (`assets/js/core/triagem.js`): 10 categorias de sinais de alerta (expressões regulares) e 60 regras de encaminhamento herdadas da versão inicial do site (21 UBS, 20 UPA, 19 hospital). Quando nada é reconhecido, a página responde com **incerteza** (antes: UBS por padrão).
- **IA experimental** (Gemini), **desligada por padrão** no navegador e no servidor. Serve para comparar as versões com e sem IA nos mesmos cenários.
- **Área restrita** com login (Supabase Auth), três perfis, registro de atendimentos por profissionais, painel de indicadores com dados simulados e auditoria.

## O que o protótipo não demonstra

Não há validação clínica, teste com usuários nem evidência de redução de filas, melhora do acesso ou economia. Os valores de economia no painel são estimativas com custos ilustrativos.

## Documentação

| Documento | Conteúdo |
|---|---|
| [VERSAO_AVALIADA.md](VERSAO_AVALIADA.md) | Identificação das versões 1.0 a 1.3 (ver também `MANIFESTO_SHA256.txt`) |
| [CHANGELOG.md](CHANGELOG.md) | O que mudou na revisão |
| [docs/REPRODUTIBILIDADE.md](docs/REPRODUTIBILIDADE.md) | Versões, camadas de teste e como reproduzir |
| [avaliacao/PROTOCOLO.md](avaliacao/PROTOCOLO.md) | Cenários fictícios e métricas; avaliação por profissionais apenas como trabalho futuro (não realizada) |
| [docs/PRIVACIDADE.md](docs/PRIVACIDADE.md) | Por onde os dados passam e o que é guardado |
| [docs/ACESSIBILIDADE.md](docs/ACESSIBILIDADE.md) | O que foi e o que não foi verificado |
| [docs/GOVERNANCA.md](docs/GOVERNANCA.md) | Regras de uso e limites dos testes |
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Componentes, decisão, dependências e configurações |
| [docs/REGRAS.md](docs/REGRAS.md) | Relação das 60 regras e 10 alertas, com situação documental e técnica |
| [docs/RELATORIO_DE_TESTES.md](docs/RELATORIO_DE_TESTES.md) | Testes planejados, executados, aprovados e não executados |
| [avaliacao/casos_ficticios_40.csv](avaliacao/casos_ficticios_40.csv) | Os 40 casos fictícios: categoria, relato, esperado pelos autores (não é referência clínica), obtido e classificação |
| [docs/RISCOS_E_LIMITACOES.md](docs/RISCOS_E_LIMITACOES.md) | Riscos da lógica de decisão, limitações e trabalhos futuros |
| [GUIA_DE_CONFIGURACAO.md](GUIA_DE_CONFIGURACAO.md) | Como publicar |

## Testes

```bash
pip install -r tests/e2e/requirements.txt
export PGHOST=localhost PGPORT=5432 PGUSER=postgres
bash scripts/rodar_testes.sh
```

Categorias (versão 1.3; ver `docs/RELATORIO_DE_TESTES.md`): **A. Interface**, com 30 verificações com servidor simulado e verificação parcial de acessibilidade; **B. Regras e servidor**, com 40 testes unitários, 6 de validação da IA e 58 verificações de banco; **C. Integração**, com 12 testes com a IA **simulada**. São 147 executados e aprovados, de 151 planejados. Os 4 testes de integração real, com 3 serviços (Gemini, Supabase publicado com 2 testes, e voz), **não** foram executados. Os 40 casos fictícios, a autoconsistência e a análise individual das regras também são processados.

## Tecnologia

HTML, CSS e JavaScript (módulos ES, sem etapa de build) · Supabase (PostgreSQL com RLS, Auth e Edge Functions) · Google Gemini API (experimental, só pelo servidor) · Chart.js, jsPDF e SheetJS via CDN com versão fixa.

## Estrutura

```
index.html               Demonstração pública (casos fictícios)
entrar.html, app.html    Área restrita
assets/js/core/          Motor de regras, casos da demonstração e indicadores
assets/js/servicos/      Acesso ao Supabase
assets/js/telas/         Telas da área restrita
supabase/migrations/     Banco, RLS, auditoria, consulta pública e privacidade
supabase/functions/      Funções do servidor (IA e usuários)
avaliacao/               Cenários, regras exportadas, scripts e planilha dos avaliadores
tests/                   Unitários, banco (SQL), interface e acessibilidade (Playwright)
scripts/rodar_testes.sh  Executa todas as camadas e grava relatorios/
docs/                    Privacidade, acessibilidade, governança e reprodutibilidade
```
