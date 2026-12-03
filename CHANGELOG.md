# Histórico de mudanças

## 1.3 (revisão do texto, 03/12/2026)

Sem mudança no código do site nem nos resultados. Documentação: arquivo suplementar `avaliacao/casos_ficticios_40.csv`; critério de contagem dos testes e separação das 4 integrações reais (3 serviços) em `docs/RELATORIO_DE_TESTES.md`; ferramentas de acessibilidade explicitadas; risco de alerta indevido por sugestão da IA em `docs/RISCOS_E_LIMITACOES.md`.

## 1.3: revisão técnica completa (03/12/2026)

Correções comprovadas por teste (cada uma com teste de regressão):
- **Busca por palavras inteiras no motor** (`posicaoTermo`): antes, "cortes" casava em "cortesia" e "recortes", e "câncer" em "cancerígeno" (29 ocorrências na análise da v1.2, 0 na v1.3). O plural em -s/-es continua aceito.
- **IA subordinada ao motor:** termos da IA sem correspondência literal no relato viram "sugestões" e não definem o destino. Antes, a IA podia transformar uma incerteza em UBS só escolhendo o termo técnico. Alertas sugeridos pela IA ainda elevam para emergência.
- **Resposta de incerteza revisada:** não separa casos "graves" de "demais casos", o que podia passar falsa segurança.
- **Logs:** `interpretar-sintomas` deixou de registrar o corpo da resposta da Gemini e os detalhes de erro, que podiam conter o relato.
- **Acessibilidade:** hierarquia de títulos no login (h2 antes do h1) e mensagem de erro do login anunciada a leitores de tela.
- **Textos sem alegações não comprovadas:** a tela de login não fala mais em "otimização dos encaminhamentos"; os indicadores do painel foram renomeados para "Direcionamento a menor complexidade" e o menu para "Fluxo da rede". Os nomes internos no código não mudaram.
- Na demonstração, a lista de unidades aparece como "Unidades cadastradas (demonstração da funcionalidade)".

Documentação e reprodutibilidade:
- `MANIFESTO_SHA256.txt`: SHA-256 completo de cada arquivo e hash agregado (`scripts/gerar_manifesto.py`).
- `avaliacao/analisar_regras.mjs`: análise técnica individual das 60 regras (frase, acentos, negação, plural, digitação, conflitos, palavra parcial).
- `docs/REGRAS.md`, `docs/RELATORIO_DE_TESTES.md`; mapa de privacidade por componente; relatório de acessibilidade com verificações automatizadas e manuais.
- Resultados dos 40 casos da v1.2 preservados em `avaliacao/resultados/v1.2/`; os da v1.3 são idênticos.
- Avaliação por profissionais declarada fora do escopo; o protocolo ficou só como trabalho futuro.

## 1.2: revisão conforme o documento de orientação (26/11/2026)

- **Bloqueio técnico da demonstração no servidor** (migração `20261126000000_bloqueio_demonstracao.sql`): com o modo `demonstracao`, o banco recusa qualquer registro, mesmo chamado direto pela API.
- **Mensagem de segurança** do documento de orientação no aviso da página.
- **Títulos não imperativos na demonstração:** "O protótipo indicaria a UBS" em vez de "Procure uma UBS".
- **Aviso de privacidade** (`privacidade.html`), com link no rodapé.
- **Correção no motor:** "queimaduras" entrou no vocabulário da correção de digitação; antes, a regra "grandes queimaduras" e o alerta correspondente nunca eram reconhecidos. Teste de regressão incluído.
- Fonte mínima de 12 px (marca), detectada na verificação de acessibilidade no celular.
- Função `interpretar-publico` refatorada (`tratarRequisicao`) para testes de integração com a IA simulada: 11 testes de falha, cota, formato inesperado, CPF e limite.
- Testes reorganizados em **A (interface), B (servidor e regras) e C (integração)**, com resumo de planejados, executados, aprovados, reprovados e não executados (`relatorios/RESUMO_TESTES.md`).
- Banco de cenários com esperado (pelos autores), obtido, classificação e observações (`avaliacao/resultados/banco_cenarios.csv`).
- Instrumento de avaliação com a Parte 2 (avaliação das respostas do sistema) e critérios de seleção dos avaliadores.
- Novos documentos: `docs/ARQUITETURA.md` e `docs/RISCOS_E_LIMITACOES.md`; mapa de dados detalhado em `docs/PRIVACIDADE.md`.

## 1.1: revisão após o parecer (nov/2026)

### Segurança da versão publicada
- Página pública em **modo demonstração** por padrão (`MODO_PUBLICO` em `config.js`): só 8 casos fictícios (incluindo os 7 do Quadro 4 do TCC), sem campo de texto livre, sem voz, sem chamada à IA e sem gravação.
- Aviso permanente: "Não use este site para decidir onde buscar atendimento".
- **Resposta padrão revisada**: relato sem correspondência passa a receber "Não conseguimos orientar com segurança", com botão 192 e lista de todas as unidades. Antes, recebia "Procure uma UBS".
- Função `interpretar-publico` desligada no servidor, salvo com `IA_PUBLICA_HABILITADA=true`. Ela também deixou de registrar em log a resposta da Gemini.
- O motor de regras (`triagem.js`) **não foi alterado**, para que o resultado avaliado continue reprodutível.

### Privacidade (migração `20261125000000_privacidade_e_incerteza.sql`)
- Consultas do site sem o texto livre e sem trechos do relato na interpretação.
- Hash do IP com sal secreto e diário (antes: chave fixa publicada no código), apagado após 2 dias.
- Auditoria sem cópia de relato, interpretação, IP e código do paciente; dados antigos limpos.
- Consultas "indefinido" gravadas sem destino (antes: UBS).
- Função `aplicar_retencao(dias)` para agendamento no `pg_cron`.

### Reprodutibilidade
- `VERSAO_AVALIADA.md` com hashes, porque o arquivo recebido não tinha histórico Git.
- `@supabase/supabase-js` fixado em 2.45.4 (antes: `@2`, que muda sozinha).
- `scripts/rodar_testes.sh` e `package.json`: testes separados em unitários, funções do servidor, banco, interface, acessibilidade e cenários, com relatórios JUnit e texto em `relatorios/`.
- Teste de interface corrigido: falhava na primeira verificação (cidade dos dados simulados diferente da região padrão) e tinha 24 verificações, não 26. Agora tem 29 e cobre os modos demonstração e livre.
- Navegador dos testes de interface não depende mais de `/usr/bin/google-chrome`.
- Novo teste SQL `30_testar_privacidade.sql`.

### Avaliação
- `avaliacao/cenarios.json`: 40 relatos fictícios com critério de seleção estratificado.
- `avaliacao/regras_versao_avaliada.json`: regras e padrões de alerta exportados do código, com hash.
- Scripts para rodar os cenários com e sem IA (com repetições), planilha cega para profissionais, cálculo de omissões de alerta, alertas indevidos e incerteza com denominadores e casos discordantes, kappa entre avaliadores e avaliação separada da voz.

### Acessibilidade
- Verificação automatizada parcial (`tests/e2e/verificar_acessibilidade.py`).
- Contraste do texto secundário (3,3:1 → 4,9:1), do cartão de resultado UPA (4,2:1 → 5,3:1) e áreas de toque mínimas de 24 px.

### Documentação
- README e guia reescritos como protótipo acadêmico, sem a alegação de "otimização do fluxo".
- Novos: `docs/PRIVACIDADE.md`, `docs/ACESSIBILIDADE.md`, `docs/GOVERNANCA.md`, `docs/REPRODUTIBILIDADE.md`, `avaliacao/PROTOCOLO.md`.
- O guia citava a migração `20261106000000_regiao_uberaba.sql`, que não está no repositório. Isso agora está sinalizado no guia.

## 1.0: primeira versão do TCC (nov/2026)
Versão descrita na primeira versão do texto. Hashes em `VERSAO_AVALIADA.md`.
