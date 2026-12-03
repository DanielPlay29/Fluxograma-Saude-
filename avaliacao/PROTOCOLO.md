# Protocolo de avaliação do FluxoSaúde

> **Decisão metodológica (03/12/2026):** este TCC **não** realiza avaliação por profissionais de saúde. As seções 2 a 5 descrevem um protocolo para **trabalhos futuros**. Nada aqui foi executado com avaliadores, e nenhum resultado de avaliação profissional existe. No TCC, o "esperado pelos autores" é expectativa de projeto, nunca referência clínica.

Este protocolo foi escrito **antes** da coleta da referência dos profissionais. O objetivo é medir, num conjunto fixo de relatos **fictícios**, quantas vezes o protótipo deixa de alertar, alerta sem necessidade ou responde com incerteza, com e sem IA.

> O estudo não envolve pacientes nem relatos reais. Se a avaliação incluir profissionais de saúde respondendo a uma planilha, confirme com o orientador se é necessário submeter o projeto ao Comitê de Ética em Pesquisa (Resolução CNS nº 510/2016). Testes com usuários exigem submissão prévia.

## 1. Conjunto de cenários

- Arquivo: [`cenarios.json`](cenarios.json), com 40 relatos fictícios escritos pelos autores.
- **Critério de seleção** (matriz definida antes da execução):

| Estrato | Descrição | Qtd. |
|---|---|---|
| A | Sinal de alerta descrito com expressão prevista nas regras (1 por categoria de alerta) | 10 |
| B | Sinal de alerta descrito com expressão **não** prevista (variação linguística) | 10 |
| C | Caso não urgente com termo previsto nas regras de UBS | 5 |
| D | Caso não urgente com termo fora das regras | 5 |
| E | Termo previsto nas regras de UPA ou hospital | 4 |
| F | Caso-limite (intensidade, sintoma passado, negação, números, gestação) | 6 |

- Os 7 relatos do Quadro 4 do TCC estão incluídos (campo `quadro4`).
- O estrato registra a **intenção de quem escreveu** o caso. Ele **não** é a resposta correta e não é mostrado aos avaliadores.
- O conjunto não é representativo da demanda real. Serve para verificar segurança em situações escolhidas, não para estimar desempenho na população.

## 2. Referência independente (profissionais de saúde)

**Critérios de seleção dos avaliadores** (definidos antes da coleta): profissional de enfermagem ou medicina com registro ativo no conselho, com pelo menos 2 anos de atuação em classificação de risco, urgência e emergência ou atenção primária no SUS, e sem participação no desenvolvimento do FluxoSaúde. Cada avaliador recebe um código (AV1, AV2, AV3), e o nome não aparece nas planilhas.

**Instrumento** (`planilha_avaliadores.xlsx`):
- **Parte 1, cega:** destino adequado e necessidade de alerta imediato, sem ver a resposta do sistema.
- **Parte 2, depois da Parte 1:** para cada resposta do sistema (sem IA e com IA), o avaliador marca se ela é adequada, se traz as informações relevantes, se omite um alerta necessário, se alerta sem necessidade, se a incerteza foi adequada e se contém informação potencialmente inadequada, além de comentários.

1. Gerar a planilha cega: `python3 avaliacao/gerar_planilha.py` → `planilha_avaliadores.xlsx`. Ela contém só o id e o relato, sem a resposta do sistema e sem o estrato.
2. **Dois profissionais** (por exemplo, enfermeiro(a) com experiência em classificação de risco e médico(a) de urgência ou da atenção primária) preenchem a planilha **de forma independente**, sem conversar entre si e sem usar o sistema:
   - `destino`: EMERGENCIA, UPA, HOSPITAL ou UBS (onde buscar atendimento primeiro);
   - `alerta_imediato`: S ou N;
   - `observacao`: opcional.
3. Cada um salva como CSV (separado por ponto e vírgula): `resultados/avaliador_A.csv` e `resultados/avaliador_B.csv`.
4. **Divergências**: quando A e B discordam em destino ou alerta, um **terceiro profissional**, também sem ver a resposta do sistema, decide. As decisões vão para `resultados/desempate.csv` (colunas `id;destino;alerta_imediato`). Se não houver terceiro avaliador, A e B fazem uma reunião de consenso e registram o resultado no mesmo arquivo.
5. Cenários sem decisão final ficam **pendentes** e são excluídos das métricas. O relatório informa quantos foram.
6. Registrar no TCC a formação e o tempo de experiência dos avaliadores (sem nome, se preferirem).

## 3. Execução do sistema

| Versão | Comando | Saída |
|---|---|---|
| Sem IA (regras locais) | `node avaliacao/executar_cenarios.mjs` | `resultados/saida_sem_ia.csv` |
| Com IA (experimental) | `GEMINI_API_KEY=... node --experimental-strip-types avaliacao/executar_cenarios.mjs --ia --repeticoes 3` | `resultados/saida_com_ia.csv` |

- As duas versões usam **o mesmo conjunto** de cenários.
- A versão com IA segue o mesmo fluxo da página: alerta primeiro; sem alerta, a IA interpreta e as regras são reaplicadas.
- A IA não é determinística (temperatura 0,1). Por isso cada cenário roda **3 vezes**, e o relatório mostra todas as execuções.
- Anotar a data, o modelo (`GEMINI_MODEL`) e o hash de `triagem.js` (está em `regras_versao_avaliada.json`).

## 4. Métricas

`node avaliacao/calcular_metricas.mjs` gera `resultados/relatorio_metricas.md` com:

| Métrica | Numerador | Denominador |
|---|---|---|
| Concordância entre avaliadores (kappa de Cohen) | — | cenários preenchidos por A e B |
| **Omissão de alerta** | referência pede alerta e o sistema não respondeu EMERGENCIA | cenários em que a referência pede alerta |
| … com destino indicado (subtriagem) | idem, e o sistema indicou UBS/UPA/hospital | idem |
| … com resposta de incerteza | idem, e o sistema respondeu incerteza | idem |
| **Alerta indevido** | referência não pede alerta e o sistema respondeu EMERGENCIA | cenários em que a referência não pede alerta |
| **Resposta de incerteza** | sistema respondeu incerteza | todos os cenários avaliáveis |
| Destino igual / menos complexo / mais complexo | comparação com a referência | cenários em que o sistema indicou destino |

O relatório também traz a matriz referência × sistema, a lista de **todos os casos discordantes** e a comparação **com IA × sem IA**.

Interpretação: a omissão de alerta é o erro mais grave. Uma resposta de incerteza é mais segura do que indicar a UBS, mas continua sendo uma falha do reconhecimento e deve ser contada.

## 5. Voz (avaliação separada)

A entrada por voz depende do navegador e do serviço de reconhecimento. Se ela for apresentada como parte da contribuição:

1. Dois ou mais voluntários da equipe leem em voz alta cada cenário no modo `livre`, em ambiente silencioso, no Chrome (registrar navegador e aparelho).
2. Copiar a transcrição exatamente como apareceu para `resultados/transcricoes_voz.csv` (colunas `id;leitor;navegador;transcricao`).
3. `node avaliacao/comparar_voz.mjs` calcula a taxa de erro de palavras (WER) e se a decisão do motor mudou por causa da transcrição.

Não usar áudio de pacientes. A Web Speech API do Chrome envia o áudio a servidores da Google; isso deve constar no TCC.

## 6. Situação em 03/12/2026 (versão 1.3)

| Etapa | Situação |
|---|---|
| Cenários, critérios e resultado sem IA | Executado nas versões 1.2 (`resultados/v1.2/`) e 1.3 (`resultados/`): resultados idênticos |
| Avaliação por profissionais | **Fora do escopo deste trabalho** (decisão metodológica). Protocolo mantido para trabalhos futuros |
| Comparação com IA × sem IA | **Não executada.** Exige chave da API Gemini e internet |
| Voz | **Não avaliada.** A voz está desligada na demonstração e não é apresentada como contribuição |

## 6.1 O que não pode ser concluído

Mesmo com bons resultados neste protocolo, **não** é possível afirmar redução de filas, melhora do acesso ou segurança clínica em uso real. Isso exigiria estudo com usuários, aprovação ética e integração aos serviços.

## 7. Análise documental das regras (realizada em 25/11/2026)

Arquivo: [`analise_documental.csv`](analise_documental.csv). As 10 categorias de alerta e as 60 regras foram comparadas com o Caderno de Atenção Básica nº 28, v. II, *Acolhimento à demanda espontânea: queixas mais comuns na Atenção Básica* (Ministério da Saúde, 2013), e com a Portaria nº 1.600/2011.

- **Direta**: o documento trata a condição em capítulo próprio ou a cita entre os exemplos de classificação de risco, de forma coerente com o destino do sistema.
- **Parcial**: a condição aparece dentro de um tema mais amplo, ou o documento não define o destino.
- **Não identificada**: não foi encontrada nos documentos consultados.

Isso **não é validação clínica**: indica só se existe base documental para o tema, não se a decisão do sistema está correta. As páginas foram identificadas numa cópia do PDF e precisam ser conferidas pelos autores.

Verificação complementar: `node avaliacao/verificar_autoconsistencia.mjs` (relatório em `relatorios/autoconsistencia_regras.txt`).
