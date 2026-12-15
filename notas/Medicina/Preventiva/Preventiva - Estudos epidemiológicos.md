---
title: "PRE2: Estudos epidemiológicos e epidemiologia clínica"
tags: [medicina, preventiva, medcurso]
origem: Notion — grande livro do medcurso
---

## Estudos epidemiológicos

**Classificação**

| Eixo | Situação | Tipo |
| --- | --- | --- |
| **Investigador** | *Só observa* | Observacional |
|  | *Intervém* | Ensaio |
| **Investigado** | *Avaliado individualmente* | Individuado |
|  | *Avaliado coletivamente* | Agregado |
| **Tempo** | *Observa 1 vez* | Transversal |
|  | *Observa > 1 vez* | Longitudinal |

**Nomes específicos para alguns delineamentos** *(em negrito os que mais caem em prova)*

| Investigado | Investigador | Tempo | Nome |
| --- | --- | --- | --- |
| Agregado | Observacional | Transversal | **Estudo ecológico** |
| Agregado | Observacional | Longitudinal | Série temporal |
| Agregado | Ensaio | Longitudinal | Ensaio comunitário |
| Individuado | Observacional | Transversal | Inquérito |
| Individuado | Observacional | Longitudinal | **Coorte ou caso-controle** |
| Individuado | Ensaio | Longitudinal | **Ensaio clínico** |

- **Estudo ecológico**
  - Agregado, observacional e transversal
  - Fácil e barato pois utiliza dados secundários.
  - Útil para gerar suspeitas, mas não confirma relação de causa e efeito
    - *Causalidade reversa*
  - Pode induzir ao erro → **Falácia ecológica**
- **Estudo de coorte**
  - Individuado, observacional e longitudinal
  - Normalmente é prospectivo, ou seja, daqui para a frente.
  - Ruim para causalidades longas ou doenças raras, pois parte do fator de risco/exposição.
  - **Pode** comparar com um grupo de não-expostos.
  - Define fatores de riscos e confirma suspeitas de estudos prévios.
  - Exemplo: Estudo de Framingham.
    - Acompanhou uma cidade por 45 anos para definir os principais fatores de risco cardiovascular.
  - Pode analisar vários desfechos de uma mesma exposição.
- **Estudo de caso-controle**
  - Individuado, observacional e longitudinal.
  - Quase sempre retrospectivo.
  - Compara um grupo de doentes (casos) com um grupo de saudáveis (controles) e observa se foram expostos ou não a fatores de risco.
  - Bom para doenças raras!
  - Estima fatores de risco, mas não os define (devido ao viés de memória)
  - Pode buscar vários fatores de risco a partir de um mesmo desfecho.
- **Ensaio clínico**
  - Mythbusters → se x acontecer, será que y acontece?
  - Individuado, ensaio (intervenção) e longitudinal
  - Sempre prospectivo.
  - Compara o efeito de uma substância com um placebo ou com o tratamento convencional
  - Caro, complexo, longo, vulnerável a perdas, além de custo social e ético
  - **EFEITO HAWTHORNE**: independente do efeito da medicação, as pessoas tendem a melhorar os hábitos somente pelo fato de estarem sendo observadas.
    - O efeito manifesta-se nos dois grupos, se anula e o resultado torna-se aceitável.
  - Deve ser randomizado e mascarado
    - Randomização evita viés de seleção (forma grupos mais homogêneos)
    - Mascaramento evita viés de aferição
      - Aberto (todo mundo sabe quem pertence a cada grupo)
      - Simples-cego (o paciente não sabe a que grupo pertence)
      - Duplo-cego (nem os pacientes, nem os responsáveis pela assistência sabem quem pertence a cada grupo)
      - Triplo-cego (nem os pacientes; nem os responsáveis pela assistência; nem os estatísticos sabem quem pertence a cada grupo)

### Análise

- **Frequência**
  - Indicadores referentes a doença
    - Prevalência: bem avaliada por estudos transversais
    - Incidência: bem avaliada por coorte
    - Caso-controle não avalia medidas de frequência bem.
- **Associação** — tabela de fator × doença

|  | **DOENTE** | **SAUDÁVEL** | **TOTAL** |
| --- | --- | --- | --- |
| **EXPOSTO** | a | b | a+b |
| **NÃO-EXPOSTO** | c | d | c+d |
| **TOTAL** | a+c | b+d | a+b+c+d |

- **Odds Ratio (OR)**
  - Usado em caso-cont**RO**le
  - Fórmula do peixinho: $OR = \frac{ad}{bc}$
  - Indica a proporção de chance que a pessoa exposta tem de apresentar o desfecho em relação à não-exposta
    - Ex: um portador de nefropatia membranosa tem 9x mais chance de apresentar trombose da veia renal do que o paciente que não tem. OR = 9.
- **Risco Relativo (RR)**
  - Razão das incidências: $RR = \frac{\text{incidência em expostos}}{\text{incidência em não expostos}}$
  - Utilizado em estudos Coo**RR**te
  - Interpretação: = 1 sem associação; > 1 fator de risco; < 1 fator protetor
  - Redução do risco relativo: $RRR = 1 - RR$ (também chamada de eficácia)
- **Redução absoluta/atribuída do risco (RAR)**
  - Diferença das incidências: $RAR = |I_{\text{expostos}} - I_{\text{não expostos}}|$
- **Número necessário ao tratamento (NNT)**
  - Inverso do RAR: $NNT = 1 / RAR$ — quanto menor, melhor.

### Estatística

- Aferir a confiabilidade da informação
- Erro sistemático = viés!
  - Se não tem, o estudo tem alta acurácia/validade
  - Viés de seleção; ex: pacientes mais graves com a droga antiga, menos graves com a droga nova.
  - Viés de aferição/informação; ex: esfigmomanômetro com defeito.
  - Viés de confundimento; ex: pacientes, além de tomarem café, fumavam, daí associaram câncer de pulmão ao consumo de café.
- Erro aleatório = acaso
  - Se você repetir o estudo 100x e encontrar a mesma associação 95x, o estudo é preciso.
  - Se p é a probabilidade do acaso, p < 0,05 torna um estudo aceitável.
  - IC95% = 1 − p

## Epidemiologia Clínica

|  | **Doença: sim** | **Doença: não** | **Total** |
| --- | --- | --- | --- |
| **Teste (+)** | a | b | a+b |
| **Teste (−)** | c | d | c+d |
| **Total** | a+c | b+d | a+b+c+d |

**a** = verdadeiro-positivo; **b** = falso-positivo; **c** = falso-negativo; **d** = verdadeiro-negativo. O teste acertou em **a**+**d** e errou em **b**+**c**.

- **Acurácia**: proporção de acertos no teste; (a+d) / (a+b+c+d)
- **Sensibilidade**
  - Nº de verdadeiro-positivos no total de doentes;
  - a / (a+c) ou VP / doentes
  - ⬆️ sensibilidade = ⬇️ falso-negativo;
- **Especificidade**
  - Nº de verdadeiro-negativos no total de não-doentes;
  - b / (b+d) ou VN / não-doentes
  - ⬆️ especificidade = ⬇️ falso-positivo;

> [!warning] Revisar
> No original está "b / (b+d)", mas pela tabela acima a especificidade é **d / (b+d)** (verdadeiro-negativos / não-doentes).

- **Testes diagnósticos**
  - Testes de alta sensibilidade são bons para triagem, pois evitam falso-negativos.
  - Testes de alta especificidade são bons para confirmação diagnóstica, pois evitam falso-positivos, quando este pode gerar iatrogenia ou trauma psicológico.
  - Sensibilidade vs. especificidade quando há mudança no ponto de corte de um teste: *(imagem "Efeito do ponto de corte" no Notion — ainda não importada)*
- **Valores preditivos (VP)**
  - Se o teste der um resultado x, qual a chance desse resultado condizer com a realidade?
  - VP positivo: a / (a+b) ou verdadeiro-positivos / testes positivos
  - VP negativo: d / (c+d) ou verdadeiro-negativos / testes negativos
  - Influenciados pela probabilidade pré-teste (= prevalência)
    - VPP ∝ prevalência; VPN ∝ 1 / prevalência
