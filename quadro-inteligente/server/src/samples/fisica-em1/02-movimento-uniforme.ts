/**
 * Física · 1º ano EM — Aula 2: movimento uniforme (MU).
 * Referencial, posição, deslocamento, velocidade média, função horária,
 * gráficos s×t e v×t, encontro de móveis.
 * BNCC: EM13CNT204 (movimentos de objetos) e EM13CNT301 (representação de dados).
 */
import type { LessonContentInput } from "@qi/shared";
import { block, DER, DIAG, EQ, GRAPH, lbl, LIST, NOTE, pad, poly, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_MU: LessonContentInput = {
  plan: {
    title: "Movimento uniforme: função horária e encontro de móveis",
    statement:
      "Numa rodovia retilínea, o carro A passa pelo km 0 a $80\\,\\text{km/h}$, rumo ao km 300. No mesmo instante, o carro B passa pelo km 300 a $70\\,\\text{km/h}$, em sentido contrário. Ambos mantêm velocidades constantes. (a) Escreva as funções horárias das posições. (b) Determine o instante e a posição do encontro. (c) Represente a situação num gráfico $s \\times t$.",
    subject: "Física",
    topic: "Cinemática — movimento uniforme e encontro de móveis",
    subtopics: ["Referencial e trajetória orientada", "Posição e deslocamento", "Velocidade média", "Função horária do MU", "Gráficos s×t e v×t", "Velocidade relativa"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Deduzir a função horária do movimento uniforme a partir da definição de velocidade e usá-la, com sinais coerentes com o referencial, para resolver problemas de encontro (BNCC EM13CNT204).",
    prerequisites: ["Equações do 1º grau", "Plano cartesiano", "Conversão km/h ↔ m/s"],
    finalAnswer: "$s_A = 80t$ e $s_B = 300 - 70t$ (km, h). Encontro em $t = 2\\,\\text{h}$, no km $160$.",
    estimatedMinutes: 25,
    commonMistakes: [
      {
        mistake: "Usar $v_B = +70\\,\\text{km/h}$ para o carro que anda no sentido contrário à orientação da trajetória.",
        why: "O aluno pensa em velocidade só como \"rapidez\" e esquece que o sinal indica o sentido.",
        correction: "No referencial escolhido (km crescendo de A para B), B anda para trás: $v_B = -70\\,\\text{km/h}$ e $s_B = 300 - 70t$.",
        stepId: "s4",
      },
      {
        mistake: "Confundir a posição do encontro ($s = 160\\,\\text{km}$) com a distância percorrida por B ($140\\,\\text{km}$).",
        why: "Posição e deslocamento são tratados como sinônimos.",
        correction: "Posição é um endereço na trajetória (o \"marco do km\"); deslocamento é a diferença entre duas posições: $\\Delta s_B = 160 - 300 = -140\\,\\text{km}$.",
        stepId: "s5",
      },
      {
        mistake: "Somar as velocidades e dividir a distância pelo resultado sem saber por quê, ou somá-las quando os carros andam no mesmo sentido.",
        why: "A \"regra da velocidade relativa\" é decorada sem o raciocínio.",
        correction: "A distância entre os carros muda $80 + 70 = 150\\,\\text{km}$ a cada hora quando se aproximam em sentidos opostos; no mesmo sentido, muda $|v_A - v_B|$ por hora.",
        stepId: "s7",
      },
    ],
    siblingProblem: {
      statement:
        "Um trem A passa pelo km 0 a $90\\,\\text{km/h}$. No mesmo instante, um trem B passa pelo km 60 a $60\\,\\text{km/h}$, no mesmo sentido. Os dois mantêm velocidades constantes na mesma via reta. Em que instante e em que posição A alcança B?",
      data: ["$s_{0A} = 0$, $v_A = 90\\,\\text{km/h}$", "$s_{0B} = 60\\,\\text{km}$, $v_B = 60\\,\\text{km/h}$"],
      hint: "Agora os dois têm velocidade positiva. Iguale $s_A$ e $s_B$.",
      answer: "$90t = 60 + 60t \\Rightarrow t = 2\\,\\text{h}$; posição $s = 180\\,\\text{km}$. (A distância entre eles diminui $90 - 60 = 30\\,\\text{km}$ por hora: $60/30 = 2\\,\\text{h}$.)",
    },
  },
  steps: [
    step("s1", "introduction", "A situação e o referencial", "Representar o problema numa trajetória orientada.", [
      T("s1-t", "Movimento uniforme", "title"),
      DIAG("s1-fig", [-3, 33], [-3.4, 6], [
        sg([-1.5, 0], [32, 0], "ink", "end", "", false, "normal"),
        lbl([32, -0.6], "$s$ (km)", "ink", "below", "sm"),
        lbl([0, -0.9], "$0$", "data", "below", "sm"),
        lbl([30, -0.9], "$300$", "data", "below", "sm"),
        sg([0, -0.35], [0, 0.35], "ink"),
        sg([30, -0.35], [30, 0.35], "ink"),
        block([0, 1.2], 0.9, "data", "A"),
        block([30, 1.2], 0.9, "variable", "B"),
        vc([1.2, 3.6], [8.5, 3.6], "data", "$80\\,\\text{km/h}$"),
        vc([28.8, 3.6], [22.4, 3.6], "variable", "$70\\,\\text{km/h}$"),
      ], "full", "trajetória orientada: os quilômetros crescem de A para B"),
      LIST("s1-l", ["referencial: a própria rodovia, origem no km 0", "sentido positivo: de A para B", "$t = 0$: instante em que A passa pelo km 0"], "arrow", "ink"),
    ], [
      ["Vamos estudar o movimento mais simples que existe: aquele em que a velocidade não muda. Começo desenhando a situação.", ["s1-t"]],
      ["A rodovia vira uma reta com uma seta: é a trajetória orientada. O km 0 é a origem e os quilômetros crescem para a direita, do carro A para o carro B. O carro A vai para a direita a $80\\,\\text{km/h}$; o B vem para a esquerda a $70\\,\\text{km/h}$.", ["s1-fig"]],
      ["Antes de qualquer conta, fixo três escolhas: o referencial é a rodovia, o sentido positivo é de A para B, e o relógio começa a contar quando os dois passam pelos marcos 0 e 300. Toda a resolução depende dessas escolhas — e elas vão decidir os sinais.", ["s1-l"]],
    ], {
      notes: "Peça aos alunos que proponham outro referencial (por exemplo, origem no km 300). As respostas físicas (instante e local do encontro) não mudam.",
      questions: [["Poderia escolher o sentido positivo de B para A?", "Sim. Então $v_A$ seria negativa e $v_B$ positiva. Os números das funções mudam, mas o encontro continua no mesmo ponto da estrada e no mesmo instante."]],
    }),
    step("s2", "concepts", "Posição, deslocamento e velocidade", "Definir as grandezas do movimento.", [
      NOTE("s2-def", "definition", "Velocidade média", "$v_m = \\dfrac{\\Delta s}{\\Delta t} = \\dfrac{s - s_0}{t - t_0}$ — quanto a posição muda por unidade de tempo."),
      TAB("s2-tab", ["$t$ (h)", "$0$", "$1$", "$2$", "$3$"], [["$s_A$ (km)", "$0$", "$80$", "$160$", "$240$"]], "carro A: posições a cada hora", 0),
      NOTE("s2-mu", "remember", "Movimento uniforme (MU)", "Velocidade constante e não nula: deslocamentos iguais em intervalos de tempo iguais."),
    ], [
      ["Posição é o \"endereço\" do carro na estrada — o marco do quilômetro. Deslocamento é a diferença entre duas posições, $\\Delta s = s - s_0$. E velocidade média é o deslocamento dividido pelo tempo gasto.", ["s2-def"]],
      ["Veja o carro A, hora a hora: $0$, $80$, $160$, $240$ quilômetros. A cada hora, a posição aumenta exatamente $80$. É isso que significa andar a $80\\,\\text{km/h}$ constantes.", ["s2-tab"]],
      ["Esse é o movimento uniforme: deslocamentos iguais em tempos iguais. Nele a velocidade média de qualquer trecho é sempre a mesma — e igual à velocidade em cada instante.", ["s2-mu"]],
    ], {
      questions: [["Velocidade pode ser negativa?", "Pode. O sinal indica o sentido em relação à orientação escolhida: negativa significa que a posição diminui com o tempo (movimento retrógrado)."]],
    }),
    step("s3", "development", "A função horária do MU", "Deduzir a função horária s = s₀ + vt e interpretar o gráfico s × t.", [
      DER("s3-der", [
        ["v = \\dfrac{s - s_0}{t - 0}", "none", "definição, com $t_0 = 0$"],
        ["v\\,t = s - s_0", "implies", "multipliquei os dois lados por $t$"],
        ["s = s_0 + v\\,t", "implies", "somei $s_0$ dos dois lados", "result"],
      ], "vertical", "lg"),
      ROW("s3-row",
        [EQ("s3-eq", "s_A = 0 + 80\\,t", "data", "md"), T("s3-obs", "$s_0$ = posição inicial (onde estava em $t = 0$); $v$ = velocidade, com sinal.", "note")],
        [GRAPH("s3-g", { x: [0, 3.6], y: [0, 300], xLabel: "$t$ (h)", yLabel: "$s$ (km)", aspect: "square", width: "md",
          fns: [{ expr: "80*x", ink: "data", label: "$s_A$", domain: [0, 3.5] }],
          pts: [{ x: 1, y: 80, label: "", ink: "data", guides: true }, { x: 2, y: 160, label: "", ink: "data", guides: true }],
          segs: [{ from: [1, 80], to: [2, 80], ink: "intermediate", label: "$\\Delta t = 1$" }, { from: [2, 80], to: [2, 160], ink: "intermediate", label: "$\\Delta s = 80$" }] })],
      ),
    ], [
      ["Agora a dedução. Se a velocidade é constante, ela vale o mesmo em qualquer intervalo. Pego o intervalo que vai do instante zero até um instante $t$ qualquer: $v = (s - s_0)/t$. Multiplico os dois lados por $t$ e somo $s_0$: chego a $s = s_0 + vt$. Essa é a função horária do MU — ela dá a posição em qualquer instante.", ["s3-der"]],
      ["Para o carro A: começou no km zero e anda a $80$: $s_A = 80t$. O $s_0$ é onde o móvel estava quando o relógio foi zerado, e o $v$ entra com o sinal do sentido.", ["s3-eq", "s3-obs"]],
      ["No gráfico posição por tempo, a função do 1º grau vira uma reta. E a inclinação da reta é a velocidade: a cada $1$ hora para a direita, a reta sobe $80$ quilômetros.", ["s3-g"]],
    ], {
      notes: "Relacione com a função afim da Matemática: $s_0$ é o coeficiente linear e $v$ o coeficiente angular.",
      pads: [
        pad("s3-r1", "Por que a função horária vale em todos os instantes, e não só nos da tabela?", "A dedução usa um único intervalo $[0, t]$; o aluno pode achar que ela só vale para os horários da tabela.", {
          anchor: "s3-der",
          elements: [
            T("s3-r1-q", "Queremos mostrar: no MU, $s = s_0 + vt$ acerta a posição em qualquer instante, inclusive \"quebrados\" como $t = 1{,}5\\,\\text{h}$."),
            DER("s3-r1-d", [
              ["\\text{MU} \\Rightarrow \\dfrac{\\Delta s}{\\Delta t} = v \\text{ em qualquer intervalo}", "none", "é a própria definição de velocidade constante"],
              ["\\text{intervalo } [0,\\,t]:\\; \\dfrac{s(t) - s_0}{t} = v", "implies", "$t$ é qualquer instante, não um número escolhido"],
              ["s(t) = s_0 + v\\,t \\;\\text{ para todo } t \\ge 0", "therefore", "", "result"],
            ]),
            DER("s3-r1-c", [
              ["t = 1{,}5\\,\\text{h}:\\; s_A = 80 \\cdot 1{,}5 = 120\\,\\text{km}", "none", "pela função", "data"],
              ["\\text{em } 1\\,\\text{h}: 80\\,\\text{km};\\text{ em } 0{,}5\\,\\text{h}: 40\\,\\text{km} \\;\\Rightarrow\\; 120\\,\\text{km} \\;\\checkmark", "none", "pelo raciocínio direto", "intermediate"],
            ]),
          ],
          say: [
            ["Você pode desconfiar: a fórmula foi feita olhando uma tabela de hora em hora. Será que ela acerta a posição às duas e quinze, ou a uma e meia?", ["s3-r1-q"]],
            ["A dedução não usou a tabela. Usou só uma coisa: no MU, a razão $\\Delta s/\\Delta t$ é a mesma em qualquer intervalo — essa é a definição de velocidade constante. Então posso escolher o intervalo do zero até um instante $t$ qualquer, e a conta dá $s_0 + vt$ para esse $t$, seja ele inteiro ou não.", ["s3-r1-d"]],
            ["Conferindo com uma hora e meia: a fórmula dá $120$ quilômetros. E pelo raciocínio direto, $80$ na primeira hora mais $40$ na meia hora seguinte: também $120$.", ["s3-r1-c"]],
          ],
          questions: [["E se a velocidade mudasse no meio do caminho?", "Então não seria MU e a razão $\\Delta s/\\Delta t$ dependeria do intervalo. A função $s = s_0 + vt$ só vale enquanto $v$ for constante."]],
          subpads: [
            pad("s3-r1a", "Por que a inclinação da reta $s \\times t$ é a velocidade?", "O gráfico é interpretado pela inclinação sem justificar.", {
              anchor: "s3-r1-d",
              elements: [
                GRAPH("s3-r1a-g", { x: [0, 3.2], y: [0, 260], xLabel: "$t$", yLabel: "$s$", aspect: "square", width: "sm",
                  fns: [{ expr: "80*x", ink: "data", domain: [0, 3.1] }],
                  segs: [
                    { from: [0.5, 40], to: [2.5, 40], ink: "intermediate", label: "$\\Delta t$" },
                    { from: [2.5, 40], to: [2.5, 200], ink: "intermediate", label: "$\\Delta s$" },
                  ] }),
                DER("s3-r1a-d", [
                  ["\\text{inclinação} = \\dfrac{\\text{subida}}{\\text{avanço}} = \\dfrac{\\Delta s}{\\Delta t}", "none", "cateto vertical ÷ cateto horizontal"],
                  ["= v", "none", "definição de velocidade", "result"],
                ]),
              ],
              say: [
                ["Escolha dois pontos da reta e desenhe o triângulo retângulo entre eles: o lado horizontal mede o intervalo de tempo $\\Delta t$; o vertical, a variação de posição $\\Delta s$.", ["s3-r1a-g"]],
                ["A inclinação de uma reta é justamente quanto ela sobe dividido por quanto ela avança — $\\Delta s$ sobre $\\Delta t$. E isso é a definição de velocidade. Reta mais inclinada, carro mais rápido; reta descendo, velocidade negativa.", ["s3-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s4", "solution", "Item (a): as funções horárias", "Escrever as funções de A e de B com sinais coerentes.", [
      T("s4-s", "(a) Funções horárias ($s$ em km, $t$ em h)", "subtitle"),
      EQ("s4-a", "s_A = 0 + 80\\,t", "data", "lg"),
      EQ("s4-b", "s_B = 300 \\qimark{neg}{-\\,70}\\,t", "variable", "lg"),
      { id: "s4-b-note", type: "text", variant: "note", content: "B anda contra a orientação: $v_B = -70\\,\\text{km/h}$", ink: "red", align: "left" },
    ], [
      ["Item (a). Para o carro A já temos: começa no zero, velocidade $+80$.", ["s4-s", "s4-a"]],
      ["O carro B começa no km 300. E a velocidade dele? Ele anda para a esquerda, contra a seta da trajetória. Então, no nosso referencial, a posição dele diminui $70$ quilômetros a cada hora: $v_B = -70$. A função é $300 - 70t$.", ["s4-b"]],
      ["Esse sinal de menos é o detalhe mais importante do problema. Confira: depois de $1$ hora, B estará no km $230$ — de fato, mais perto do km zero.", ["s4-b-note"]],
    ], { newPage: true }),
    step("s5", "solution", "Item (b): o encontro", "Igualar as posições e resolver.", [
      T("s5-s", "(b) Encontro: mesma posição no mesmo instante", "subtitle"),
      DER("s5-d", [
        ["s_A = s_B", "none", "condição de encontro"],
        ["80\\,t = 300 - 70\\,t", "implies", ""],
        ["150\\,t = 300", "implies", "somei $70t$ dos dois lados"],
        ["t = 2\\,\\text{h}", "implies", "dividi por $150$", "intermediate"],
      ]),
      DER("s5-p", [
        ["s_A(2) = 80 \\cdot 2 = 160\\,\\text{km}", "none", "posição do encontro", "intermediate"],
      ]),
      RES("s5-r", "Item (b)", "t = 2\\,\\text{h} \\quad\\text{no km } 160"),
    ], [
      ["Encontrar-se significa estar no mesmo lugar ao mesmo tempo. Então a condição é: as duas funções dão a mesma posição.", ["s5-s"]],
      ["Igualo: $80t = 300 - 70t$. Somo $70t$ dos dois lados para juntar os termos com $t$: $150t = 300$. Divido por $150$: $t = 2$ horas.", ["s5-d"]],
      ["E onde? Substituo $t = 2$ em qualquer uma das funções. Na de A: $80 \\times 2 = 160$ quilômetros.", ["s5-p"]],
      ["Os carros se encontram duas horas depois, no km 160.", ["s5-r"]],
    ]),
    step("s6", "solution", "Item (c): o gráfico s × t", "Visualizar o encontro como o cruzamento das retas.", [
      GRAPH("s6-g", { x: [0, 4.4], y: [0, 320], xLabel: "$t$ (h)", yLabel: "$s$ (km)", aspect: "wide", width: "lg",
        fns: [
          { expr: "80*x", ink: "data", label: "$s_A = 80t$", domain: [0, 3.75] },
          { expr: "300 - 70*x", ink: "variable", label: "$s_B = 300 - 70t$", domain: [0, 4.28] },
        ],
        pts: [{ x: 2, y: 160, label: "encontro $(2;\\,160)$", ink: "result", guides: true }] }),
      NOTE("s6-n", "info", "Leitura do gráfico", "Reta subindo: $v > 0$. Reta descendo: $v < 0$. Cruzamento: mesma posição no mesmo instante."),
    ], [
      ["No gráfico, cada carro é uma reta. A de A sobe, com inclinação $80$; a de B começa em $300$ e desce, com inclinação $-70$. O encontro é o ponto onde as retas se cruzam: $t = 2$ e $s = 160$. O gráfico confirma a álgebra.", ["s6-g"]],
      ["Guarde a leitura: reta subindo é velocidade positiva, reta descendo é velocidade negativa, e o cruzamento é o encontro.", ["s6-n"]],
    ], {
      pads: [
        pad("s6-r1", "Por que a área sob o gráfico $v \\times t$ é o deslocamento?", "Propriedade gráfica muito usada no MU e no MUV, apresentada aqui com demonstração.", {
          anchor: "s6-g",
          elements: [
            T("s6-r1-q", "Queremos mostrar: no gráfico $v \\times t$, a área entre a linha e o eixo do tempo é igual a $\\Delta s$."),
            DIAG("s6-r1-f", [-0.6, 4.2], [-0.9, 2.9], [
              { kind: "axes", origin: [0, 0], xLength: 3.9, yLength: 2.6, xLabel: "$t$", yLabel: "$v$", ink: "ink" },
              poly([[0, 0], [0, 1.6], [2.5, 1.6], [2.5, 0]], "data", "highlight", "$\\Delta s$"),
              sg([0, 1.6], [3.4, 1.6], "data", "none", "", false, "bold"),
              lbl([-0.1, 1.6], "$v$", "data", "left", "sm"),
              lbl([2.5, -0.1], "$t$", "ink", "below", "sm"),
            ], "sm", "retângulo de base $t$ e altura $v$"),
            DER("s6-r1-d", [
              ["\\text{área} = \\text{base} \\times \\text{altura} = t \\cdot v", "none", ""],
              ["s - s_0 = v\\,t", "none", "da função horária"],
              ["\\text{área} = \\Delta s", "therefore", "as duas expressões são iguais", "result"],
            ]),
            T("s6-r1-c", "Carro A até $t = 2\\,\\text{h}$: área $= 2 \\times 80 = 160\\,\\text{km} = \\Delta s_A$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Esta é uma das ideias mais úteis da cinemática, e vale ver por que ela funciona.", ["s6-r1-q"]],
            ["No MU, o gráfico da velocidade pelo tempo é uma reta horizontal na altura $v$. A região entre ela e o eixo, do zero até $t$, é um retângulo.", ["s6-r1-f"]],
            ["A área do retângulo é base vezes altura: $t$ vezes $v$. E a função horária diz que $s - s_0 = vt$. As duas coisas são o mesmo produto, então a área é o deslocamento.", ["s6-r1-d"]],
            ["Com o carro A: duas horas vezes $80$ dá $160$ quilômetros, exatamente o que ele andou até o encontro. Na próxima aula, a velocidade vai mudar e o gráfico não será mais um retângulo — mas a ideia da área vai continuar valendo, e vai nos dar a função do MUV de presente.", ["s6-r1-c"]],
          ],
          questions: [["E se a velocidade for negativa?", "A região fica abaixo do eixo e a \"área\" conta como negativa: o deslocamento é negativo. Para B, $-70 \\times 2 = -140\\,\\text{km}$."]],
        }),
      ],
    }),
    step("s7", "verification", "Conferindo por outro caminho", "Verificar o encontro com a velocidade relativa e com as distâncias percorridas.", [
      DER("s7-d", [
        ["d(t) = s_B - s_A = 300 - 150\\,t", "none", "distância entre os carros"],
        ["d = 0 \\Rightarrow t = \\dfrac{300}{150} = 2\\,\\text{h} \\;\\checkmark", "implies", "a distância diminui $150\\,\\text{km}$ por hora", "intermediate"],
      ]),
      DER("s7-e", [
        ["|\\Delta s_A| + |\\Delta s_B| = 160 + 140 = 300\\,\\text{km} \\;\\checkmark", "none", "juntos, cobriram a distância inicial", "intermediate"],
      ]),
      LIST("s7-sum", ["MU: $s = s_0 + vt$", "o sinal de $v$ vem do referencial", "encontro: $s_A = s_B$", "gráfico $s \\times t$: inclinação $= v$; gráfico $v \\times t$: área $= \\Delta s$"], "check", "variable"),
    ], [
      ["Duas conferências independentes. Primeira: a distância entre os carros é $s_B - s_A = 300 - 150t$. Ela diminui $150$ quilômetros por hora — é por isso que se fala em somar as velocidades quando os carros vêm em sentidos opostos. Zera em $t = 2$. Confere.", ["s7-d"]],
      ["Segunda: A andou $160$ quilômetros e B andou $140$. Somados, $300$: exatamente a distância que os separava. Confere de novo.", ["s7-e"]],
      ["Resumo da aula: função horária $s = s_0 + vt$; o sinal da velocidade vem do referencial; encontro é igualar posições; e nos gráficos, inclinação é velocidade e área é deslocamento.", ["s7-sum"]],
    ], { newPage: true }),
  ],
};
