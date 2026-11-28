/**
 * Física · 1º ano EM — Aula 1: grandezas físicas, unidades do SI,
 * conversão de unidades, notação científica e ordem de grandeza.
 * BNCC: EM13CNT301 (medições, estimativas e representação de dados).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, EQ, LIST, NOTE, pad, RES, step, T, TAB } from "../kit.ts";

export const F1_GRANDEZAS: LessonContentInput = {
  plan: {
    title: "Grandezas, unidades e notação científica",
    statement:
      "Um guepardo atinge $108\\,\\text{km/h}$ em uma corrida. (a) Expresse essa velocidade em metros por segundo. (b) A luz se propaga no vácuo a $3{,}0 \\times 10^8\\,\\text{m/s}$. Quantas vezes a luz é mais rápida que o guepardo? Dê a resposta em notação científica e indique a ordem de grandeza.",
    subject: "Física",
    topic: "Grandezas físicas, Sistema Internacional, conversão de unidades e notação científica",
    subtopics: ["Grandeza e unidade", "Sistema Internacional (SI)", "Fator de conversão", "km/h e m/s", "Notação científica", "Ordem de grandeza"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Converter unidades com fatores de conversão, escrever números em notação científica e estimar ordens de grandeza, justificando cada regra (BNCC EM13CNT301).",
    prerequisites: ["Frações", "Potências de base 10", "Multiplicação e divisão de decimais"],
    finalAnswer: "(a) $108\\,\\text{km/h} = 30\\,\\text{m/s}$. (b) A luz é $1{,}0 \\times 10^7$ vezes mais rápida; ordem de grandeza $10^7$.",
    estimatedMinutes: 25,
    commonMistakes: [
      {
        mistake: "Multiplicar por $3{,}6$ para passar de km/h para m/s (obtendo $388{,}8\\,\\text{m/s}$).",
        why: "O aluno decora \"o número 3,6\" sem saber o sentido da conversão.",
        correction: "$1\\,\\text{km/h} = \\frac{1000\\,\\text{m}}{3600\\,\\text{s}} = \\frac{1}{3{,}6}\\,\\text{m/s}$: de km/h para m/s divide-se por $3{,}6$. Teste de sanidade: o valor em m/s é sempre menor.",
        stepId: "s2",
      },
      {
        mistake: "Escrever $30 \\times 10^6$ ou $0{,}3 \\times 10^8$ como notação científica.",
        why: "Confunde \"qualquer produto por potência de 10\" com a forma padronizada.",
        correction: "Na notação científica o coeficiente fica entre $1$ e $10$: $1 \\le a < 10$. Assim, $3{,}0 \\times 10^7$.",
        stepId: "s4",
      },
      {
        mistake: "Achar a ordem de grandeza apenas \"olhando o expoente\", sem comparar o coeficiente com $\\sqrt{10} \\approx 3{,}16$.",
        why: "Parece natural arredondar pelo expoente, mas $9 \\times 10^5$ está mais perto de $10^6$ do que de $10^5$.",
        correction: "Se $a < 3{,}16$ a ordem é $10^n$; se $a \\ge 3{,}16$, é $10^{n+1}$.",
        stepId: "s5",
      },
    ],
    siblingProblem: {
      statement:
        "Um avião comercial voa a $900\\,\\text{km/h}$. (a) Qual é sua velocidade em m/s? (b) Quantas vezes a luz ($3{,}0 \\times 10^8\\,\\text{m/s}$) é mais rápida que o avião? Responda em notação científica e dê a ordem de grandeza.",
      data: ["$v_{\\text{avião}} = 900\\,\\text{km/h}$", "$c = 3{,}0 \\times 10^8\\,\\text{m/s}$"],
      hint: "Divida por $3{,}6$ e, depois, escreva os dois números em notação científica antes de dividir.",
      answer: "(a) $900 \\div 3{,}6 = 250\\,\\text{m/s} = 2{,}5 \\times 10^2\\,\\text{m/s}$. (b) $\\frac{3{,}0 \\times 10^8}{2{,}5 \\times 10^2} = 1{,}2 \\times 10^6$ vezes; como $1{,}2 < 3{,}16$, a ordem de grandeza é $10^6$.",
    },
  },
  steps: [
    step("s1", "introduction", "Medir é comparar", "Entender o que é uma grandeza física e conhecer as unidades do SI.", [
      T("s1-t", "Grandezas físicas e unidades", "title"),
      EQ("s1-eq", "\\text{grandeza} = \\underbrace{108}_{\\text{número}}\\;\\underbrace{\\text{km/h}}_{\\text{unidade}}", "ink", "lg"),
      TAB("s1-tab", ["grandeza", "unidade (SI)", "símbolo"], [
        ["comprimento", "metro", "m"],
        ["massa", "quilograma", "kg"],
        ["tempo", "segundo", "s"],
        ["temperatura", "kelvin", "K"],
        ["corrente elétrica", "ampere", "A"],
      ], "algumas unidades de base do Sistema Internacional"),
      NOTE("s1-n", "definition", "Grandeza física", "Tudo o que pode ser medido, isto é, comparado com um padrão (a unidade)."),
    ], [
      ["Quando dizemos que o guepardo corre a $108\\,\\text{km/h}$, estamos dando duas informações: um número e uma unidade. Sem a unidade, o número não diz nada — $108$ o quê?", ["s1-t", "s1-eq"]],
      ["Medir é comparar com um padrão. Para que todos no mundo usem os mesmos padrões, existe o Sistema Internacional de Unidades, o SI. Comprimento em metro, massa em quilograma, tempo em segundo... São as unidades de base; as outras, como metro por segundo, são combinações delas.", ["s1-tab"]],
      ["Então, grandeza física é tudo o que pode ser medido. Velocidade é uma grandeza; a unidade dela no SI é o metro por segundo — e é por isso que, em Física, quase sempre precisaremos converter o km/h do dia a dia.", ["s1-n"]],
    ], {
      notes: "Mostre um objeto da sala e pergunte \"quanto ele mede?\": a resposta sempre precisa de unidade. Comente que o quilograma, embora tenha prefixo, é a unidade de base de massa.",
      questions: [["Por que o quilograma, e não o grama, é a unidade de base?", "Por razão histórica: o padrão de massa adotado foi um cilindro de 1 kg. Hoje o quilograma é definido a partir da constante de Planck, mas continua sendo a unidade de base."]],
    }),
    step("s2", "development", "De km/h para m/s", "Deduzir o fator 3,6 a partir dos significados de quilômetro e hora.", [
      T("s2-s", "Convertendo $1\\,\\text{km/h}$", "subtitle"),
      DER("s2-d", [
        ["1\\,\\dfrac{\\text{km}}{\\text{h}} = \\dfrac{1000\\,\\text{m}}{3600\\,\\text{s}}", "none", "$1\\,\\text{km} = 1000\\,\\text{m}$; $1\\,\\text{h} = 3600\\,\\text{s}$"],
        ["= \\dfrac{1}{3{,}6}\\,\\dfrac{\\text{m}}{\\text{s}}", "none", "simplifiquei por $1000$", "intermediate"],
      ]),
      EQ("s2-rule", "\\text{km/h} \\xrightarrow{\\;\\div\\, 3{,}6\\;} \\text{m/s} \\qquad \\text{m/s} \\xrightarrow{\\;\\times\\, 3{,}6\\;} \\text{km/h}", "variable", "md"),
    ], [
      ["Em vez de decorar, vamos descobrir de onde vem a regra. Começo pelo caso mais simples: quanto vale um quilômetro por hora em metros por segundo?", ["s2-s"]],
      ["Um quilômetro são mil metros, e uma hora são três mil e seiscentos segundos — sessenta minutos de sessenta segundos. Então $1\\,\\text{km/h}$ é andar mil metros em três mil e seiscentos segundos. Dividindo em cima e embaixo por mil, fica $1$ metro a cada $3{,}6$ segundos: $\\frac{1}{3{,}6}$ de metro por segundo.", ["s2-d"]],
      ["Daí sai a regra: de km/h para m/s, divide por $3{,}6$; no caminho de volta, multiplica. E um teste para nunca errar o sentido: em m/s o número fica sempre menor, porque um metro por segundo é mais rápido que um quilômetro por hora.", ["s2-rule"]],
    ], {
      notes: "O teste de sanidade (\"em m/s o número é menor\") evita o erro mais comum desta aula.",
      questions: [["Por que uma hora tem 3600 segundos?", "Uma hora tem 60 minutos, e cada minuto tem 60 segundos: $60 \\times 60 = 3600$."]],
      pads: [
        pad("s2-r1", "Por que podemos trocar $\\text{km}$ por $1000\\,\\text{m}$ dentro de uma fração?", "A conversão usa \"fatores de conversão\" sem justificar que eles não alteram a grandeza.", {
          anchor: "s2-d",
          elements: [
            T("s2-r1-q", "Queremos mostrar: multiplicar por um fator de conversão não muda a grandeza — só a forma de escrevê-la."),
            DER("s2-r1-f", [
              ["\\dfrac{1000\\,\\text{m}}{1\\,\\text{km}} = 1", "none", "numerador e denominador são o mesmo comprimento"],
              ["\\dfrac{1\\,\\text{h}}{3600\\,\\text{s}} = 1", "none", "o mesmo intervalo de tempo"],
            ]),
            DER("s2-r1-d", [
              ["36\\,\\dfrac{\\text{km}}{\\text{h}} \\cdot \\dfrac{1000\\,\\text{m}}{1\\,\\text{km}} \\cdot \\dfrac{1\\,\\text{h}}{3600\\,\\text{s}}", "none", "multipliquei duas vezes por $1$"],
              ["= \\dfrac{36\\,000}{3600}\\,\\dfrac{\\text{m}}{\\text{s}} = 10\\,\\dfrac{\\text{m}}{\\text{s}}", "none", "km com km e h com h se cancelam", "result"],
            ]),
            T("s2-r1-c", "Conferindo pelo sentido: $10\\,\\text{m}$ a cada segundo dão $10 \\times 3600 = 36\\,000\\,\\text{m}$ por hora, ou seja, $36\\,\\text{km/h}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Pode parecer truque trocar \"km\" por \"mil metros\" no meio de uma conta. Vamos ver que não é.", ["s2-r1-q"]],
            ["A fração mil metros sobre um quilômetro tem em cima e embaixo o mesmo comprimento, escrito de dois jeitos. Então ela vale exatamente $1$. O mesmo para uma hora sobre três mil e seiscentos segundos.", ["s2-r1-f"]],
            ["E multiplicar qualquer coisa por $1$ não muda o seu valor. Então pego $36\\,\\text{km/h}$ e multiplico por esses dois \"uns\". As unidades se comportam como letras na álgebra: quilômetro em cima cancela com quilômetro embaixo, hora com hora. Sobra metro por segundo, e a conta dá $10$.", ["s2-r1-d"]],
            ["E a prova pelo bom senso: quem anda dez metros a cada segundo, em uma hora — três mil e seiscentos segundos — anda trinta e seis mil metros, que são trinta e seis quilômetros. Bate.", ["s2-r1-c"]],
          ],
          questions: [
            ["Posso usar esse método para qualquer conversão?", "Sim. Escreva cada igualdade entre unidades como uma fração que vale $1$, orientada de modo que a unidade indesejada se cancele. Funciona para área, volume, densidade etc."],
            ["E se eu colocar a fração de cabeça para baixo?", "Ela ainda vale $1$, mas as unidades não se cancelam (aparece $\\text{km}^2$ ou $\\text{h}^2$). As próprias unidades avisam o erro."],
          ],
        }),
      ],
    }),
    step("s3", "solution", "Resolvendo o item (a)", "Aplicar a conversão à velocidade do guepardo.", [
      T("s3-s", "(a) Velocidade do guepardo em m/s", "subtitle"),
      DER("s3-d", [
        ["v = 108\\,\\dfrac{\\text{km}}{\\text{h}}", "none", "dado", "data"],
        ["v = \\dfrac{108}{3{,}6}\\,\\dfrac{\\text{m}}{\\text{s}}", "implies", "de km/h para m/s: divide por $3{,}6$"],
      ]),
      RES("s3-r", "Item (a)", "v = 30\\,\\text{m/s}"),
    ], [
      ["Agora é aplicar. O dado é $108\\,\\text{km/h}$.", ["s3-s"]],
      ["De km/h para m/s, dividimos por $3{,}6$. Uma forma fácil de fazer a conta de cabeça: multiplique em cima e embaixo por dez — $1080$ dividido por $36$.", ["s3-d"]],
      ["Dá $30$: o guepardo corre $30$ metros a cada segundo. Número menor que $108$, como o teste de sanidade exigia.", ["s3-r"]],
    ]),
    step("s4", "definitions", "Notação científica", "Escrever números muito grandes e muito pequenos de forma padronizada.", [
      NOTE("s4-def", "definition", "Notação científica", "$N = a \\times 10^{n}$, com $1 \\le a < 10$ e $n$ inteiro."),
      DER("s4-ex", [
        ["300\\,000\\,000 = 3{,}0 \\times 10^{8}", "none", "a vírgula andou $8$ casas para a esquerda", "intermediate"],
        ["30 = 3{,}0 \\times 10^{1}", "none", "", "intermediate"],
        ["0{,}000\\,52 = 5{,}2 \\times 10^{-4}", "none", "a vírgula andou $4$ casas para a direita", "intermediate"],
      ]),
      LIST("s4-rules", ["$10^{a} \\cdot 10^{b} = 10^{a+b}$", "$\\dfrac{10^{a}}{10^{b}} = 10^{a-b}$"], "arrow", "variable"),
    ], [
      ["A velocidade da luz é trezentos milhões de metros por segundo. Escrever todos esses zeros é cansativo e perigoso — é fácil perder um. A notação científica resolve isso: o número vira um coeficiente entre $1$ e $10$ vezes uma potência de dez.", ["s4-def"]],
      ["Para escrever, contamos quantas casas a vírgula precisa andar até sobrar um único algarismo antes dela. Trezentos milhões: oito casas para a esquerda, então $3{,}0 \\times 10^8$. O $30$ do guepardo: uma casa, $3{,}0 \\times 10^1$. E números pequenos ganham expoente negativo: $0{,}00052$ é $5{,}2 \\times 10^{-4}$.", ["s4-ex"]],
      ["E duas regras que vamos usar já: na multiplicação de potências de dez, somamos os expoentes; na divisão, subtraímos.", ["s4-rules"]],
    ], {
      notes: "Reforce que expoente negativo não significa número negativo: $10^{-4}$ é um número positivo pequeno.",
      pads: [
        pad("s4-r1", "Por que $10^{a}\\cdot 10^{b} = 10^{a+b}$ e $\\dfrac{10^{a}}{10^{b}} = 10^{a-b}$?", "As propriedades das potências são usadas sem demonstração.", {
          anchor: "s4-rules",
          elements: [
            T("s4-r1-q", "Queremos mostrar: multiplicar potências de mesma base soma os expoentes; dividir subtrai."),
            DER("s4-r1-m", [
              ["10^{3}\\cdot 10^{2} = (10\\cdot 10\\cdot 10)\\cdot(10\\cdot 10)", "none", "$10^n$ = produto de $n$ fatores $10$"],
              ["= 10^{5} = 10^{3+2}", "none", "contei os fatores: $3 + 2$", "intermediate"],
            ]),
            DER("s4-r1-d", [
              ["\\dfrac{10^{5}}{10^{2}} = \\dfrac{10\\cdot 10\\cdot 10\\cdot \\cancel{10}\\cdot \\cancel{10}}{\\cancel{10}\\cdot \\cancel{10}}", "none", "dois fatores se cancelam"],
              ["= 10^{3} = 10^{5-2}", "none", "", "intermediate"],
            ]),
            RES("s4-r1-r", "Em geral", "10^{a}\\cdot 10^{b} = 10^{a+b} \\qquad \\dfrac{10^{a}}{10^{b}} = 10^{a-b}"),
            T("s4-r1-c", "Conferindo: $1000 \\times 100 = 100\\,000$ ✓ e $100\\,000 \\div 100 = 1000$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Vamos ver por que essas regras são verdadeiras, e não só decorá-las.", ["s4-r1-q"]],
            ["Dez elevado a três é dez vezes dez vezes dez: três fatores. Dez elevado a dois tem dois fatores. Multiplicando, ficam todos lado a lado: cinco fatores dez. Ou seja, dez elevado a três mais dois. Somar expoentes é só contar fatores.", ["s4-r1-m"]],
            ["Na divisão, cada fator dez de baixo cancela um de cima. Em $10^5$ dividido por $10^2$, dois fatores somem e sobram três: cinco menos dois.", ["s4-r1-d"]],
            ["O raciocínio não depende de quais números são $a$ e $b$, então vale sempre.", ["s4-r1-r"]],
            ["E a conferência sem potências: mil vezes cem é cem mil, e cem mil dividido por cem é mil. As regras batem com as contas comuns.", ["s4-r1-c"]],
          ],
          questions: [["Isso vale para outras bases, como $2^3 \\cdot 2^4$?", "Sim: $2^3 \\cdot 2^4 = 2^7$. O argumento de contar fatores funciona para qualquer base, desde que seja a mesma nos dois termos."]],
          subpads: [
            pad("s4-r1a", "E de onde vêm $10^{0} = 1$ e $10^{-n} = \\dfrac{1}{10^{n}}$?", "A notação científica usa expoentes zero e negativos, que não são \"quantidade de fatores\".", {
              anchor: "s4-r1-r",
              elements: [
                TAB("s4-r1a-t", ["potência", "valor"], [
                  ["$10^{2}$", "$100$"],
                  ["$10^{1}$", "$10$"],
                  ["$10^{0}$", "$1$"],
                  ["$10^{-1}$", "$0{,}1 = \\frac{1}{10}$"],
                  ["$10^{-2}$", "$0{,}01 = \\frac{1}{100}$"],
                ], "descendo uma linha: expoente $-1$, valor $\\div 10$", 2),
                DER("s4-r1a-d", [
                  ["\\dfrac{10^{n}}{10^{n}} = 10^{n-n} = 10^{0}", "none", "regra da divisão"],
                  ["\\dfrac{10^{n}}{10^{n}} = 1 \\;\\Rightarrow\\; 10^{0} = 1", "implies", "todo número não nulo dividido por ele mesmo", "result"],
                ]),
              ],
              say: [
                ["Olhe a tabela de cima para baixo: cada vez que o expoente diminui uma unidade, o valor é dividido por dez. Continuando o padrão abaixo de $10^1$, o próximo é $1$, depois um décimo, depois um centésimo. É assim que os expoentes zero e negativos são definidos: para manter o padrão.", ["s4-r1a-t"]],
                ["E a regra da divisão confirma: um número dividido por ele mesmo dá $1$, mas pela regra dá dez elevado a zero. Para as duas coisas serem verdade ao mesmo tempo, $10^0$ tem de valer $1$.", ["s4-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s5", "solution", "Resolvendo o item (b)", "Dividir em notação científica e determinar a ordem de grandeza.", [
      T("s5-s", "(b) Quantas vezes a luz é mais rápida?", "subtitle"),
      DER("s5-d", [
        ["\\dfrac{c}{v} = \\dfrac{3{,}0 \\times 10^{8}}{3{,}0 \\times 10^{1}}", "none", "os dois na mesma unidade (m/s)", "data"],
        ["= \\dfrac{3{,}0}{3{,}0} \\times 10^{8-1}", "none", "coeficientes com coeficientes, potências com potências"],
        ["= 1{,}0 \\times 10^{7}", "none", "", "intermediate"],
      ]),
      NOTE("s5-og", "definition", "Ordem de grandeza", "A potência de $10$ mais próxima do número. Para $a \\times 10^{n}$: se $a < \\sqrt{10} \\approx 3{,}16$, a ordem é $10^{n}$; se $a \\ge 3{,}16$, é $10^{n+1}$."),
      RES("s5-r", "Item (b)", "\\dfrac{c}{v} = 1{,}0 \\times 10^{7} \\quad\\Rightarrow\\quad \\text{OG} = 10^{7}"),
    ], [
      ["Para comparar duas velocidades, dividimos uma pela outra. Atenção: as duas precisam estar na mesma unidade — por isso convertemos o guepardo para metros por segundo antes.", ["s5-s"]],
      ["Escrevo os dois em notação científica: $3{,}0 \\times 10^8$ sobre $3{,}0 \\times 10^1$. Divido coeficiente por coeficiente, $3$ por $3$ dá $1$; e potência por potência, oito menos um, $10^7$. A luz é dez milhões de vezes mais rápida.", ["s5-d"]],
      ["E a ordem de grandeza é a potência de dez mais próxima do número. O critério compara o coeficiente com a raiz de dez, cerca de $3{,}16$.", ["s5-og"]],
      ["Aqui o coeficiente é $1{,}0$, menor que $3{,}16$, então a ordem de grandeza é $10^7$.", ["s5-r"]],
    ], {
      pads: [
        pad("s5-r1", "Por que o limite é $\\sqrt{10} \\approx 3{,}16$ e não $5$?", "O critério de ordem de grandeza é enunciado sem justificativa.", {
          anchor: "s5-og",
          elements: [
            T("s5-r1-q", "Queremos mostrar: \"o meio do caminho\" entre $10^{n}$ e $10^{n+1}$, em potências, é $10^{n+0{,}5} = \\sqrt{10}\\times 10^{n}$."),
            DER("s5-r1-d", [
              ["10^{0} = 1 \\quad\\cdots\\quad 10^{0{,}5} \\quad\\cdots\\quad 10^{1} = 10", "none", "expoente no meio: $0{,}5$"],
              ["10^{0{,}5} = \\sqrt{10} \\approx 3{,}16", "implies", "$x^{1/2}$ é a raiz quadrada", "intermediate"],
              ["\\dfrac{3{,}16}{1} \\approx \\dfrac{10}{3{,}16} \\approx 3{,}16", "therefore", "de $1$ a $3{,}16$ e de $3{,}16$ a $10$: o mesmo fator", "result"],
            ]),
            T("s5-r1-c", "Exemplo: $4 \\times 10^{5}$ está a um fator $4$ de $10^{5}$, mas só a um fator $2{,}5$ de $10^{6}$ — então OG $= 10^{6}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Ordem de grandeza mede \"quantas vezes\", não \"quanto a mais\". Então o meio do caminho entre $1$ e $10$ não é a média $5{,}5$: é o número que fica a um mesmo fator de cada extremo.", ["s5-r1-q"]],
            ["Em potências de dez, o meio do caminho é o expoente $0{,}5$. E dez elevado a meio é a raiz quadrada de dez, cerca de $3{,}16$. Repare: de $1$ até $3{,}16$ multiplicamos por $3{,}16$; de $3{,}16$ até $10$, multiplicamos de novo por $3{,}16$. Está exatamente no meio, em termos de vezes.", ["s5-r1-d"]],
            ["Teste: $4 \\times 10^5$. Até $10^5$ falta um fator $4$; até $10^6$, só um fator $2{,}5$. Então ele está mais perto de $10^6$ — e o critério, $4 \\ge 3{,}16$, dá justamente $10^6$.", ["s5-r1-c"]],
          ],
          questions: [["Por que $10^{0{,}5}$ é a raiz de $10$?", "Porque $10^{0{,}5} \\cdot 10^{0{,}5} = 10^{0{,}5+0{,}5} = 10^{1} = 10$. O número que multiplicado por ele mesmo dá $10$ é $\\sqrt{10}$."]],
        }),
      ],
    }),
    step("s6", "verification", "Conferindo e concluindo", "Verificar o resultado pelo caminho inverso e resumir as regras.", [
      DER("s6-chk", [
        ["30\\,\\text{m/s} \\times 1{,}0\\times 10^{7} = 3{,}0 \\times 10^{1}\\times 10^{7}", "none", "caminho inverso"],
        ["= 3{,}0 \\times 10^{8}\\,\\text{m/s} = c \\quad\\checkmark", "none", "", "intermediate"],
      ]),
      LIST("s6-sum", [
        "converter = multiplicar por frações que valem $1$",
        "km/h $\\div 3{,}6$ → m/s (o número diminui)",
        "notação científica: $a \\times 10^{n}$, $1 \\le a < 10$",
        "ordem de grandeza: compare $a$ com $3{,}16$",
      ], "check", "variable"),
    ], [
      ["Antes de encerrar, a prova real: se a luz é dez milhões de vezes mais rápida, então trinta metros por segundo vezes dez milhões tem de dar a velocidade da luz. Somando os expoentes, $10^1$ vezes $10^7$ dá $10^8$: três vezes dez à oitava. Confere.", ["s6-chk"]],
      ["Resumindo o que aprendemos: converter é multiplicar por frações que valem um; de km/h para m/s divide por $3{,}6$; notação científica tem coeficiente entre um e dez; e a ordem de grandeza compara o coeficiente com $3{,}16$.", ["s6-sum"]],
    ], { newPage: true }),
  ],
};
