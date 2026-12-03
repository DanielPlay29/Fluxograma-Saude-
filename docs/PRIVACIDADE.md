# Privacidade, segurança e fluxo de dados (versão 1.3)

**Natureza deste documento:** auditoria **técnica e documental** feita sobre o código-fonte em 03/12/2026. Ela **não** é avaliação jurídica e **não** declara conformidade com a LGPD (Lei nº 13.709/2018). A conformidade depende de análise jurídica, base legal, relatório de impacto e contratos com fornecedores, que estão fora do alcance deste trabalho. Os itens "a confirmar" dependem do painel dos serviços ou dos fornecedores.

## 1. Mapa por componente

| Componente | Informações processadas | Informações transmitidas | Onde ocorre | Armazena? Finalidade | Prazo | A confirmar com o fornecedor |
|---|---|---|---|---|---|---|
| **Navegador do usuário** | Caso fictício escolhido (demonstração); relato digitado (só no modo de estudo) | Pedidos a Supabase, jsDelivr e Google Fonts; Google Maps só ao clicar | Aparelho do usuário | Só a cidade escolhida (`localStorage`), para listar unidades | Até o usuário limpar os dados do site | — |
| **Web Speech API** | Áudio do relato | Áudio enviado pelo navegador ao fornecedor (Google, no Chrome) | Servidores do fornecedor do navegador | Pelo fornecedor | Desconhecido | Retenção e uso do áudio. **Desligada na demonstração** |
| **Google Gemini** | Texto do relato | Relato enviado pela Edge Function | Servidores da Google | Pelo fornecedor; no plano gratuito, os termos permitem uso para melhorar produtos | Desconhecido | Termos do plano contratado. **Desligada na demonstração** (navegador e servidor) |
| **Supabase (plataforma)** | Pedidos de leitura e de login; IP e navegador | — | Região do projeto (a confirmar) | Registros de acesso do provedor | Política do provedor | Região do projeto e prazo dos registros |
| **PostgreSQL** | Unidades, regras, atendimentos, auditoria, configuração | — | Banco do projeto Supabase | Unidades e regras (públicas); atendimentos da área restrita; consultas do site (só no modo de estudo, sem texto livre) | Site: `aplicar_retencao(180)`, se agendada; área restrita: **sem prazo definido** | Se a retenção foi agendada no `pg_cron` |
| **Edge Functions** | Relato (IA); dados de usuários (gerenciamento) | Relato à Gemini; nada mais | Supabase (Deno) | Não gravam o relato; `interpretar-sintomas` grava a saída da IA em `ia_interpretacoes` (área restrita) | Sem prazo definido para `ia_interpretacoes` | Retenção dos logs da plataforma |
| **GitHub Pages** | IP e navegador do visitante | — | GitHub | Registros de acesso | Política do GitHub | Prazo de guarda |
| **Serviços externos** (jsDelivr, Google Fonts, Google Maps) | IP e navegador; endereço da unidade (Maps) | — | Fornecedores | Registros de acesso | Políticas dos fornecedores | Prazos de guarda |

## 2. Revisão por tema

| Tema | Situação no código (v1.3) | Evidência |
|---|---|---|
| **IP** | Nunca é gravado. No modo de estudo, só um HMAC-SHA-256 do IP com chave secreta diária, apagado após 2 dias | `30_testar_privacidade.sql` |
| **Hash e chaves** | Antes da v1.1: SHA-256 com chave fixa publicada no código (reversível por força bruta). Agora: chave aleatória diária no esquema `privado`, sem acesso para visitantes; a chave do dia anterior é destruída | `30_` |
| **Logs** | A v1.2 corrigiu `interpretar-publico`. **v1.3:** `interpretar-sintomas` também deixou de registrar o corpo da resposta da Gemini e os detalhes do erro, que podiam repetir o relato do paciente | Inspeção do código |
| **Auditoria** | Não copia relato, interpretação, IP nem código do paciente (desde a v1.1) | `30_` |
| **Dados pessoais** | CPF e Cartão SUS bloqueados no relato e no servidor. Outros identificadores (nome, endereço) **não** são detectados | `20_`; `integracao-ia.test.mts` |
| **Texto livre** | Não existe na demonstração. No modo de estudo, não é armazenado | `A_interface.txt`; `20_` |
| **Credenciais** | Só a chave pública (*anon*) está no código, o que é esperado. As chaves da Gemini e do serviço ficam em segredos das Edge Functions. Uma varredura do repositório não encontrou chave `service_role` nem chave de API | Busca no código |
| **Permissões do banco** | RLS por perfil; visitantes só executam `unidades_publicas`, `regras_publicas` e `registrar_consulta_publica`, e esta última é recusada na demonstração (`configuracao_publica`) | `10_`, `15_` |
| **Contorno pela API** | Chamar `registrar_consulta_publica` direto é recusado no modo demonstração; `interpretar-publico` responde `ia_desligada` sem o segredo `IA_PUBLICA_HABILITADA` | `15_`; `integracao-ia.test.mts` |

## 3. Riscos que continuam

- Relatos e saídas de IA da área restrita sem prazo de retenção definido.
- O limite de chamadas da IA pública fica em memória (por instância da função) e se perde ao reiniciar. Na demonstração isso não importa, porque a função está desligada.
- Fornecedores fora do Brasil: transferência internacional não avaliada.
- Google Fonts e jsDelivr recebem o IP de todos os visitantes. Hospedar a fonte e a biblioteca no próprio site eliminaria isso.
- Os testes de RLS mostram que as políticas funcionam **no banco de teste**. Não provam segurança em produção (não houve teste de intrusão) nem conformidade legal.
