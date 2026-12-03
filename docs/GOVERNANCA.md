# Governança e limites de uso

## Situação atual

O FluxoSaúde é um **protótipo acadêmico**. Ele não é dispositivo médico, não foi validado clinicamente e não deve orientar decisões reais sobre onde buscar atendimento.

## Regras de uso

| Ambiente | Modo | Pode receber relatos reais? | Condições |
|---|---|---|---|
| Site publicado (GitHub Pages) | `demonstracao` | **Não** | Só casos fictícios, com aviso visível; registro recusado pelo servidor (`configuracao_publica`) |
| Avaliação técnica com cenários | Scripts em `avaliacao/` | **Não** | Só `cenarios.json` |
| Estudo com usuários | `livre` | Só com aprovação do CEP | Projeto próprio, supervisão, termo de consentimento, regras revisadas por profissionais |
| Uso assistencial | — | **Não previsto** | Exigiria validação clínica, integração à regulação local, responsável técnico e avaliação regulatória (Anvisa, RDC nº 657/2022 sobre software como dispositivo médico) |

## Responsabilidades

- **Regras e alertas** (`assets/js/core/triagem.js` e tabela `regras_encaminhamento`): só podem ser alterados para uso não demonstrativo depois de revisão por profissional de saúde, registrada no histórico do repositório e na auditoria.
- **Resposta de incerteza**: o texto é provisório e precisa de revisão profissional antes de qualquer avaliação com usuários.
- **IA**: experimental e desligada por padrão (cliente: `IA_PUBLICA`; servidor: `IA_PUBLICA_HABILITADA`). Só pode ser ligada em ambiente de estudo, com os relatos fictícios ou com aprovação ética e contrato adequado com o fornecedor.
- **Publicação**: antes de cada publicação, rodar `bash scripts/rodar_testes.sh` e confirmar que `MODO_PUBLICO` é `"demonstracao"` em `assets/js/config.js`.

## O que os testes demonstram

| Teste | Demonstra | Não demonstra |
|---|---|---|
| Unitários do motor | As regras se comportam como foram escritas | Que as regras estão clinicamente corretas |
| Validação da IA | Itens sem trecho no relato são descartados | Que a IA interpreta corretamente |
| Banco de dados (RLS, gatilhos) | Políticas de acesso funcionam no banco de teste | Segurança em produção ou conformidade com a LGPD |
| Interface (Playwright) | Telas funcionam com backend simulado | Usabilidade ou compreensão pelos usuários |
| Cenários fictícios | Como o sistema responde a 40 relatos escolhidos | Desempenho na população real |
