# Riscos, limitações conhecidas e trabalhos futuros (versão 1.3)

## Riscos da lógica de decisão

| Risco | Evidência | Situação na v1.3 |
|---|---|---|
| Omissão de alerta com palavras não previstas | 11 de 21 casos com alerta esperado pelos autores (`relatorios/cenarios_classificados.md`) | **Não corrigido.** Mitigado pela resposta de incerteza; exige revisão profissional dos padrões |
| Alerta indevido (sobretriagem) | 2 de 19 casos | Mantido; erro menos grave |
| Regras sem fundamentação documental | 51 de 60 sem correspondência direta; 34 sem nenhuma (`docs/REGRAS.md`) | Pendentes de validação; não alteradas |
| Termo reconhecido dentro de outra palavra ("cortesia" → "cortes"; "cancerígeno" → "câncer") | 29 ocorrências na v1.2; 0 na v1.3 (`relatorios/analise_regras.md`) | **Corrigido na v1.3** (busca por palavras inteiras) |
| Regra nunca reconhecida ("grandes queimaduras") | `autoconsistencia_regras.txt` | Corrigido na v1.2 |
| IA definir sozinha o destino (ex.: transformar incerteza em UBS com um termo como "gastrite leve") | Testes `triagem.test.mjs` e `integracao-ia.test.mts` | **Corrigido na v1.3:** termos da IA sem correspondência literal viram sugestões e não definem o destino; alertas sugeridos pela IA ainda elevam para emergência |
| IA inventar sintomas | A validação descarta termos cujo trecho não está no relato | Implementado; testado só com IA simulada |
| Alerta indevido gerado por sugestão da IA (IA associa uma queixa leve a um sinal de alerta) | Por projeto, alertas sugeridos pela IA elevam para emergência mesmo sem correspondência literal | **Risco aceito e não medido:** reduz omissões, mas pode indicar atendimento imediato sem necessidade (sobretriagem). A frequência só pode ser medida com a IA real, que não foi testada. A IA segue desligada por padrão |
| IA mudar o sentido de um trecho (termo técnico livre) | A validação confere o trecho, não o termo | **Limitação:** mitigada pela subordinação acima; só a IA real permitiria medir |
| Falsa segurança na resposta de incerteza | Texto da v1.2 separava casos "graves" de "demais casos" | **Revisado na v1.3:** não classifica a gravidade; remete a um profissional e ao 192 |
| Confiança excessiva nas respostas | Títulos imperativos | Corrigido na v1.2 ("O protótipo indicaria...") |
| Destinos divergentes de documentos oficiais (meningite, infarto) | `docs/REGRAS.md` | Pendente: decisão clínica fora do escopo técnico |
| Uso com dados reais na demonstração | Bloqueio no navegador e no servidor | Implementado e testado (v1.2) |

## Limitações do estudo

- **Sem avaliação por profissionais de saúde** (decisão metodológica), sem validação clínica e sem testes com usuários.
- O "esperado pelos autores" nos 40 casos é expectativa de projeto, **não** padrão clínico de referência.
- A comparação com IA × sem IA **não foi executada**: exige a chave da API Gemini e acesso à internet. Só o comportamento do software diante de respostas simuladas foi testado.
- Integrações reais não testadas: Gemini, Supabase publicado e voz.
- Acessibilidade verificada de forma automatizada e parcial; sem leitor de tela.
- Sem teste de intrusão; os testes de RLS rodaram num banco de teste.
- Não há histórico Git: a versão é identificada pelo manifesto SHA-256 (`MANIFESTO_SHA256.txt`).
- UBS de Uberaba não cadastradas; a migração `20261106000000_regiao_uberaba.sql`, citada no guia, não está no repositório.
- Os indicadores do painel usam dados de teste e não medem efeito real sobre o fluxo de pacientes.

## Trabalhos futuros

1. Revisão das regras e dos alertas por profissionais habilitados.
2. Avaliação independente (protocolo em `avaliacao/PROTOCOLO.md`).
3. Validação clínica, se futuramente proposta e devidamente autorizada.
4. Comparação com IA × sem IA nos 40 casos, com a API real.
5. Testes de integração real (Supabase publicado, Gemini, voz).
6. Testes de usabilidade e avaliação com usuários, observadas as exigências éticas.
7. Substituir o texto livre por perguntas de sim/não e opções pré-definidas.
8. Avaliação de impacto no fluxo de pacientes.
