# Análise técnica das 60 regras e 10 alertas

Gerado por `avaliacao/analisar_regras.mjs`. Verifica o comportamento do software, **não** a adequação clínica.

| Verificação | Regras que falharam |
|---|---|
| T1 termo numa frase | 0/60 |
| T2 sem acentos e em maiúsculas | 0/60 |
| T3 termo negado ("não tenho ...") ainda reconhecido | 0/60 |
| T4 plural/singular reconhecido | 47/60 (informativo) |
| T5 erro de 1 letra reconhecido | 15/60 (informativo) |

## Conflitos entre regras de níveis diferentes

Nenhum termo está contido em outro de nível diferente.

## Reconhecimento dentro de outra palavra

Versão 1.2: o motor usava `indexOf` e reconhecia termos dentro de outras palavras ("cortesia" e "recortes" → regra "cortes"; "cancerígeno" → regra "câncer"). Versão 1.3: busca por palavras inteiras, aceitando plural em -s/-es. Casos ainda reconhecidos dentro de outra palavra (prefixo "an", sufixo "ico" e 3 frases reais): 0.


## Alertas

| Categoria | Padrões |
|---|---|
| Dor torácica | 4 |
| Dificuldade respiratória | 9 |
| Possíveis sinais de AVC | 7 |
| Desmaio / alteração de consciência | 7 |
| Convulsão | 3 |
| Sangramento importante | 6 |
| Trauma / acidente grave | 6 |
| Reação alérgica grave | 3 |
| Risco de autoagressão | 6 |
| Intoxicação / envenenamento | 4 |

Detalhe por regra: `avaliacao/resultados/analise_regras.csv`.
