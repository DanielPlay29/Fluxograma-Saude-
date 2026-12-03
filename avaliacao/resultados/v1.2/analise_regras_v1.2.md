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

Versão 1.2: o motor usava `indexOf` e reconhecia termos dentro de outras palavras ("cortesia" e "recortes" → regra "cortes"; "cancerígeno" → regra "câncer"). Versão 1.3: busca por palavras inteiras, aceitando plural em -s/-es. Casos ainda reconhecidos dentro de outra palavra (prefixo "an", sufixo "ico" e 3 frases reais): 29.

- "resfriado": reconhecido dentro de "anresfriado"
- "resfriado": reconhecido dentro de "resfriadoico"
- "gripe": reconhecido dentro de "angripe"
- "gripe": reconhecido dentro de "gripeico"
- "cortes": reconhecido dentro de "ancortes"
- "cortes": reconhecido dentro de "cortesico"
- "verminoses": reconhecido dentro de "anverminoses"
- "verminoses": reconhecido dentro de "verminosesico"
- "vacinação": reconhecido dentro de "anvacinacao"
- "vacinação": reconhecido dentro de "vacinacaoico"
- "conjuntivite": reconhecido dentro de "anconjuntivite"
- "conjuntivite": reconhecido dentro de "conjuntiviteico"
- "apendicite": reconhecido dentro de "anapendicite"
- "apendicite": reconhecido dentro de "apendiciteico"
- "pneumonia": reconhecido dentro de "anpneumonia"
- "pneumonia": reconhecido dentro de "pneumoniaico"
- "endometriose": reconhecido dentro de "anendometriose"
- "endometriose": reconhecido dentro de "endometrioseico"
- "catarata": reconhecido dentro de "ancatarata"
- "catarata": reconhecido dentro de "catarataico"
- "câncer": reconhecido dentro de "ancancer"
- "câncer": reconhecido dentro de "cancerico"
- "infarto": reconhecido dentro de "aninfarto"
- "infarto": reconhecido dentro de "infartoico"
- "sepse": reconhecido dentro de "ansepse"
- "sepse": reconhecido dentro de "sepseico"
- frase real "obrigado pela cortesia" reconhecida como primaria
- frase real "fiz recortes de papel" reconhecida como primaria
- frase real "produto cancerigeno no rotulo" reconhecida como terciaria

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
