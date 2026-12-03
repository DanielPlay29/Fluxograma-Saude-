# Relação das regras e dos sinais de alerta (versão 1.3)

Regras herdadas da versão inicial do site, **sem fundamentação em protocolo clínico formal e sem revisão por profissionais de saúde**. Nenhuma decisão de encaminhamento foi alterada nesta revisão. Itens sem correspondência documental direta ficam **pendentes de validação** e não devem ser considerados clinicamente adequados.

SHA-256 do motor (`assets/js/core/triagem.js`): `88867b3251357f726b79732e64956358a95cd11846c30eb11f13ff1a49263073`

Colunas: *documental* = correspondência com o Caderno de Atenção Básica nº 28, v. II (2013) e a Portaria nº 1.600/2011 (`avaliacao/analise_documental.csv`); *técnico* = resultado da análise automática do reconhecimento (`avaliacao/resultados/analise_regras.csv`).

## Sinais de alerta (levam à emergência)

| Categoria | Padrões | Documental | Evidência no documento |
|---|---|---|---|
| Dor torácica | 4 | direta | cap. 2.13 Dor torácica |
| Dificuldade respiratória | 9 | direta | p. 19 (atendimento imediato: dificuldade respiratória grave); cap. 2.6 |
| Possíveis sinais de AVC | 7 | parcial | p. 32: AVC citado como causa de hipertensão intracraniana, com encaminhamento à urgência; sem capítulo próprio |
| Desmaio / alteração de consciência | 7 | direta | p. 19 (atendimento imediato: rebaixamento do nível de consciência) |
| Convulsão | 3 | direta | p. 19 (atendimento imediato); cap. 2.3 |
| Sangramento importante | 6 | parcial | p. 19 (hemorragias bucais); cap. 2.19 (sangramento genital) |
| Trauma / acidente grave | 6 | parcial | cap. 2.17 Queimaduras; p. 31 (trauma craniano em cefaleia) |
| Reação alérgica grave | 3 | direta | cap. 2.1 Anafilaxia; p. 26 (acionar o SAMU imediatamente) |
| Risco de autoagressão | 6 | parcial | cap. 2.23 Saúde mental no acolhimento (conteúdo específico não verificado) |
| Intoxicação / envenenamento | 4 | direta | cap. 2.15 Intoxicações agudas |

## Regras de encaminhamento

| Termo | Destino | Documental | Técnico | Situação |
|---|---|---|---|---|
| resfriado | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| dor de garganta | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| diarreia leve | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| cefaleia tensional | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| gripe | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| infecção urinária simples | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| febre baixa | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| hipertensão leve | UBS | parcial | reconhecido | pendente de validação |
| diabetes tipo 2 controlado | UBS | parcial | reconhecido | pendente de validação |
| alergias respiratórias leves | UBS | parcial | reconhecido | pendente de validação |
| pequenas feridas | UBS | não identificada | reconhecido | pendente de validação |
| cortes | UBS | não identificada | reconhecido | pendente de validação |
| dor muscular | UBS | parcial | reconhecido | pendente de validação |
| verminoses | UBS | não identificada | reconhecido | pendente de validação |
| vacinação | UBS | não identificada | reconhecido | pendente de validação |
| planejamento familiar | UBS | não identificada | reconhecido | pendente de validação |
| ansiedade leve | UBS | parcial | reconhecido | pendente de validação |
| conjuntivite | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| gastrite leve | UBS | parcial | reconhecido | pendente de validação |
| otite externa | UBS | direta | reconhecido | base documental direta; sem validação clínica |
| insônia leve | UBS | parcial | reconhecido | pendente de validação |
| apendicite | UPA | parcial | reconhecido | pendente de validação |
| pneumonia | UPA | parcial | reconhecido | pendente de validação |
| depressão moderada | UPA | não identificada | reconhecido | pendente de validação |
| endometriose | UPA | não identificada | reconhecido | pendente de validação |
| diabetes tipo 2 descontrolado | UPA | parcial | reconhecido | pendente de validação |
| hipertensão severa | UPA | parcial | reconhecido | pendente de validação |
| insuficiência cardíaca leve | UPA | não identificada | reconhecido | pendente de validação |
| cálculo renal | UPA | parcial | reconhecido | pendente de validação |
| hérnia de disco | UPA | não identificada | reconhecido | pendente de validação |
| asma grave | UPA | parcial | reconhecido | pendente de validação |
| lúpus leve | UPA | não identificada | reconhecido | pendente de validação |
| distúrbios de tireoide | UPA | não identificada | reconhecido | pendente de validação |
| refluxo crônico | UPA | não identificada | reconhecido | pendente de validação |
| catarata | UPA | não identificada | reconhecido | pendente de validação |
| toc moderado | UPA | não identificada | reconhecido | pendente de validação |
| obesidade mórbida | UPA | não identificada | reconhecido | pendente de validação |
| doença de crohn | UPA | não identificada | reconhecido | pendente de validação |
| transtornos alimentares | UPA | não identificada | reconhecido | pendente de validação |
| insuficiência venosa crônica | UPA | não identificada | reconhecido | pendente de validação |
| dst avançada | UPA | não identificada | reconhecido | pendente de validação |
| transplante de órgãos | Hospital | não identificada | reconhecido | pendente de validação |
| câncer | Hospital | não identificada | reconhecido | pendente de validação |
| avc agudo | Hospital | parcial | reconhecido (termo também aciona um alerta (prioridade do alerta)) | pendente de validação |
| infarto | Hospital | parcial | reconhecido | pendente de validação |
| insuficiência renal | Hospital | não identificada | reconhecido | pendente de validação |
| lesões graves | Hospital | não identificada | reconhecido | pendente de validação |
| cirurgias cardíacas | Hospital | não identificada | reconhecido | pendente de validação |
| transtornos psiquiátricos graves | Hospital | não identificada | reconhecido | pendente de validação |
| sepse | Hospital | não identificada | reconhecido | pendente de validação |
| grandes queimaduras | Hospital | parcial | reconhecido (termo também aciona um alerta (prioridade do alerta)) | pendente de validação |
| dpoc grave | Hospital | não identificada | reconhecido | pendente de validação |
| hemorragias internas | Hospital | não identificada | reconhecido (termo também aciona um alerta (prioridade do alerta)) | pendente de validação |
| lesão medular | Hospital | não identificada | reconhecido | pendente de validação |
| meningite bacteriana | Hospital | parcial | reconhecido | pendente de validação |
| neuropatias severas | Hospital | não identificada | reconhecido | pendente de validação |
| aids avançada | Hospital | não identificada | reconhecido | pendente de validação |
| cirurgias ortopédicas complexas | Hospital | não identificada | reconhecido | pendente de validação |
| cirrose descompensada | Hospital | não identificada | reconhecido | pendente de validação |
| cuidados paliativos | Hospital | não identificada | reconhecido | pendente de validação |

## Divergências que exigem decisão de profissional (não alteradas)

- "meningite bacteriana" leva ao hospital; o Caderno nº 28 (p. 32) orienta acionar o SAMU.
- "infarto" leva ao hospital e não aciona alerta de emergência.
- 14 regras de UPA tratam de condições crônicas ou eletivas (por exemplo, catarata e hérnia de disco), enquanto a Portaria nº 1.600/2011 define a UPA como componente da rede de urgências.
