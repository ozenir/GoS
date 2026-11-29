/**
 * Física · Mecânica — Análise Gráfica do movimento.
 * Gráficos s × t, v × t e a × t: o que a inclinação e a área significam,
 * velocidade instantânea como inclinação da tangente, área com sinal
 * (deslocamento × distância), e a passagem de um gráfico para os outros.
 * BNCC: EM13CNT204 (movimentos) e EM13CNT301 (representações gráficas).
 */
import type { LessonContentInput } from "@qi/shared";
import { axes, DER, DIAG, GRAPH, lbl, LIST, NOTE, pad, poly, pt, RES, ROWW, sg, step, T, TAB } from "../kit.ts";

export const F_ANALISE_GRAFICA: LessonContentInput = {
  plan: {
    title: "Análise Gráfica: inclinação e área nos gráficos do movimento",
    statement:
      "O gráfico da velocidade de um carro numa pista reta é formado por três segmentos: de $t = 0$ a $10\\,\\text{s}$ a velocidade sobe de $0$ a $20\\,\\text{m/s}$; de $10$ a $30\\,\\text{s}$ fica em $20\\,\\text{m/s}$; de $30$ a $40\\,\\text{s}$ cai de $20\\,\\text{m/s}$ a zero. (a) Qual a aceleração em cada trecho? (b) Qual o deslocamento total? (c) Qual a velocidade média nos $40\\,\\text{s}$? (d) Esboce os gráficos $s \\times t$ e $a \\times t$, com $s_0 = 0$.",
    subject: "Física",
    topic: "Análise Gráfica — gráficos s × t, v × t e a × t",
    subtopics: ["Gráfico s × t", "Inclinação e velocidade", "Tangente e velocidade instantânea", "Gráfico v × t", "Área e deslocamento", "Área com sinal", "Gráfico a × t", "Área e variação de velocidade"],
    level: "Ensino Médio",
    learningObjective:
      "Ler e construir os gráficos do movimento, interpretando a inclinação (velocidade, aceleração) e a área (deslocamento, variação de velocidade), e passar de um gráfico para os outros (BNCC EM13CNT204 e EM13CNT301).",
    prerequisites: ["Movimento Retilíneo Uniforme", "Movimento Retilíneo Uniformemente Variado", "Área de retângulo, triângulo e trapézio"],
    finalAnswer:
      "(a) $+2\\,\\text{m/s}^2$, $0$ e $-2\\,\\text{m/s}^2$. (b) Área do trapézio: $\\Delta s = \\frac{(40 + 20)\\cdot 20}{2} = 600\\,\\text{m}$. (c) $v_m = 600/40 = 15\\,\\text{m/s}$. (d) $s \\times t$: parábola com concavidade para cima até $100\\,\\text{m}$, reta até $500\\,\\text{m}$, parábola com concavidade para baixo até $600\\,\\text{m}$; $a \\times t$: degraus $+2$, $0$, $-2$.",
    estimatedMinutes: 40,
    commonMistakes: [
      {
        mistake: "Ler a posição no gráfico v × t (\"o carro está em 20\").",
        why: "Não olha o eixo vertical antes de ler.",
        correction: "Primeiro pergunte o que está nos eixos. No v × t, a altura é velocidade; a posição (o deslocamento) é a ÁREA.",
        stepId: "s3",
      },
      {
        mistake: "Achar que o trecho decrescente do s × t é o carro freando.",
        why: "Associa \"descer\" a \"diminuir a velocidade\".",
        correction: "No s × t, descer significa posição diminuindo: o móvel volta. Freando é a curva ficando cada vez menos inclinada.",
        stepId: "s2",
      },
      {
        mistake: "Somar áreas abaixo do eixo como positivas no cálculo do deslocamento.",
        why: "Área de figura é sempre positiva na geometria.",
        correction: "No v × t, área abaixo do eixo é deslocamento negativo. Para o deslocamento, subtraia; para a distância percorrida, some os módulos.",
        stepId: "s3",
      },
    ],
    siblingProblem: {
      statement:
        "Um elevador parte do repouso, acelera a $1\\,\\text{m/s}^2$ por $3\\,\\text{s}$, sobe com velocidade constante por $10\\,\\text{s}$ e freia uniformemente até parar em $3\\,\\text{s}$. Desenhe o gráfico v × t e calcule a altura subida e a velocidade média.",
      data: ["acelera 3 s a 1 m/s²", "constante 10 s", "freia 3 s"],
      hint: "A velocidade máxima é $1 \\cdot 3 = 3\\,\\text{m/s}$; a altura é a área do trapézio.",
      answer: "$v_{\\max} = 3\\,\\text{m/s}$; área $= \\frac{(16 + 10)\\cdot 3}{2} = 39\\,\\text{m}$; $v_m = 39/16 \\approx 2{,}4\\,\\text{m/s}$.",
    },
  },
  steps: [
    step("s1", "introduction", "Duas perguntas para qualquer gráfico", "Apresentar os três gráficos do movimento e o método de leitura.", [
      T("s1-t", "Análise Gráfica do movimento", "title"),
      NOTE("s1-n", "info", "O método", "Antes de qualquer conta: (1) o que está em cada eixo? (2) o que a INCLINAÇÃO significa? (3) o que a ÁREA significa?"),
      TAB("s1-tab", ["gráfico", "inclinação", "área sob a curva"], [
        ["$s \\times t$", "velocidade $v$", "— (sem significado)"],
        ["$v \\times t$", "aceleração $a$", "deslocamento $\\Delta s$"],
        ["$a \\times t$", "—", "variação de velocidade $\\Delta v$"],
      ], "a tabela que resolve as questões de gráfico"),
    ], [
      ["Um gráfico é o movimento inteiro numa figura. As provas adoram gráficos porque eles cobram entendimento, não decoreba.", ["s1-t"]],
      ["O método tem três perguntas. Primeiro, o que está em cada eixo — metade dos erros vem de ler posição num gráfico de velocidade. Depois, o que significa a inclinação. Por fim, o que significa a área sob a curva.", ["s1-n"]],
      ["E as respostas cabem numa tabela. No $s \\times t$, inclinação é velocidade. No $v \\times t$, inclinação é aceleração e área é deslocamento. No $a \\times t$, área é variação de velocidade. Hoje vamos entender cada linha.", ["s1-tab"]],
    ]),

    step("s2", "concepts", "O gráfico s × t: a inclinação é a velocidade", "Ler velocidade como inclinação, inclusive a instantânea.", [
      ROWW("s2-row", [
        [1.4, [
          GRAPH("s2-g", {
            x: [0, 10], y: [0, 10], xLabel: "$t$", yLabel: "$s$", aspect: "square", width: "md",
            fns: [
              { expr: "2", ink: "gray", label: "repouso", domain: [0, 10] },
              { expr: "1 + 0.8*x", ink: "data", label: "MU, $v > 0$", domain: [0, 10] },
              { expr: "9 - 0.6*x", ink: "red", label: "MU, $v < 0$", domain: [0, 10] },
              { expr: "0.09*x^2", ink: "intermediate", label: "MUV", domain: [0, 10] },
            ],
          }),
        ]],
        [1, [
          LIST("s2-l", [
            "horizontal: posição não muda — repouso",
            "reta subindo: velocidade constante positiva",
            "reta descendo: o móvel VOLTA ($v < 0$)",
            "curva: a velocidade muda — mais inclinada, mais rápida",
          ], "arrow"),
          T("s2-v", "$v = \\dfrac{\\Delta s}{\\Delta t}$ = inclinação da reta", "body", "result"),
        ]],
      ]),
    ], [
      ["No gráfico posição por tempo, a inclinação é a velocidade: quanto a posição muda por unidade de tempo.", ["s2-g"]],
      ["Leitura: reta horizontal, a posição não muda — repouso. Reta subindo, velocidade constante e positiva — movimento uniforme. Reta descendo: o móvel volta, velocidade negativa — não é \"frear\"! E curva: a inclinação muda, então a velocidade muda. A curva verde fica cada vez mais inclinada: o móvel está acelerando.", ["s2-l"]],
      ["Na reta, a inclinação é $\\Delta s/\\Delta t$, a própria velocidade.", ["s2-v"]],
    ], {
      newPage: true,
      pads: [
        pad("s2-r1", "E a velocidade num instante, numa curva?", "A inclinação de uma curva não é constante; é preciso definir a inclinação num ponto.", {
          anchor: "s2-g",
          elements: [
            T("s2-r1-q", "Queremos mostrar: a velocidade instantânea é a inclinação da reta tangente à curva $s \\times t$ naquele instante."),
            GRAPH("s2-r1-g", {
              x: [0, 10], y: [0, 10], xLabel: "$t$", yLabel: "$s$", aspect: "square", width: "sm",
              fns: [
                { expr: "0.09*x^2", ink: "intermediate", domain: [0, 10] },
                { expr: "0.9*x - 2.25", ink: "red", label: "tangente", domain: [3, 9], dashed: true },
              ],
              pts: [{ x: 5, y: 2.25, label: "P", ink: "red" }],
            }),
            LIST("s2-r1-l", [
              "velocidade média entre P e um ponto vizinho: inclinação da reta secante",
              "aproximando o vizinho de P, a secante gira até virar a tangente",
              "inclinação da tangente = velocidade em P",
            ], "number"),
          ],
          say: [
            ["Numa curva, a inclinação muda de ponto para ponto. Qual é a velocidade exatamente no ponto P?", ["s2-r1-q"]],
            ["Pegue um ponto vizinho: a reta que passa pelos dois tem inclinação igual à velocidade média naquele intervalo. Agora aproxime o vizinho de P: o intervalo encolhe, e a reta gira até encostar na curva só em P — a tangente.", ["s2-r1-g"]],
            ["A inclinação dessa tangente é a velocidade instantânea. É o que o velocímetro mostra.", ["s2-r1-l"]],
          ],
          questions: [["E onde a tangente fica horizontal?", "Ali a velocidade é zero: o móvel para (ou inverte o sentido). É o ponto mais alto ou mais baixo da curva s × t."]],
        }),
      ],
    }),

    step("s3", "concepts", "O gráfico v × t: inclinação e área", "Ler a aceleração pela inclinação e o deslocamento pela área, com sinal.", [
      ROWW("s3-row", [
        [1.2, [
          DIAG("s3-f", [-0.8, 9.6], [-2.6, 4.4], [
            axes([0, 0], 9.2, 4.0, "$t$", "$v$"),
            poly([[0, 0], [0, 3], [4, 3], [4, 0]], "intermediate", "intermediate", "$A_1 > 0$"),
            poly([[5, 0], [5, -2], [8, -2], [8, 0]], "red", "red", "$A_2 < 0$"),
            sg([0, 3], [4, 3], "intermediate", "none", "", false, "bold"),
            sg([5, -2], [8, -2], "red", "none", "", false, "bold"),
          ], "md", "acima do eixo: avança; abaixo: volta"),
        ]],
        [1, [
          T("s3-a", "inclinação: $a = \\dfrac{\\Delta v}{\\Delta t}$", "body", "result"),
          T("s3-s", "área: $\\Delta s$ (com sinal)", "body", "result"),
          LIST("s3-l", [
            "deslocamento: $A_1 + A_2$ (a negativa subtrai)",
            "distância percorrida: $|A_1| + |A_2|$",
          ], "check"),
        ]],
      ]),
    ], [
      ["No gráfico velocidade por tempo, a inclinação é a aceleração: quanto a velocidade muda por segundo.", ["s3-a"]],
      ["E a área sob a curva é o deslocamento. Num retângulo, é fácil ver: velocidade constante vezes tempo — exatamente o deslocamento do movimento uniforme.", ["s3-f", "s3-s"]],
      ["Atenção ao sinal. Acima do eixo, a velocidade é positiva e o móvel avança; abaixo, ele volta, e a área conta como negativa. Para o deslocamento, somam-se as áreas com sinal; para a distância percorrida, somam-se os módulos.", ["s3-l"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que a área é o deslocamento mesmo quando a velocidade varia?", "A área = deslocamento é evidente no retângulo, mas é usada em trapézios e triângulos.", {
          anchor: "s3-s",
          elements: [
            DIAG("s3-r1-f", [-0.8, 9.6], [-0.8, 4.6], [
              axes([0, 0], 9.2, 4.2, "$t$", "$v$"),
              sg([0, 0.6], [8, 3.8], "data", "none", "", false, "bold"),
              ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => poly([[k, 0], [k, 0.6 + 0.4 * k], [k + 1, 0.6 + 0.4 * k], [k + 1, 0]], "intermediate", "intermediate")),
            ], "md", "fatias finas: em cada uma a velocidade é quase constante"),
            LIST("s3-r1-l", [
              "em cada fatia de tempo, a velocidade quase não muda: deslocamento ≈ $v \\cdot \\Delta t$ = área do retângulo",
              "somando as fatias, a escada de retângulos cobre a região sob a reta",
              "fatias cada vez mais finas: a soma tende à área exata",
            ], "number"),
          ],
          say: [
            ["Corte o tempo em fatias finas. Em cada uma, a velocidade quase não muda; o deslocamento nela é velocidade vezes tempo — a área de um retângulo fino.", ["s3-r1-f"]],
            ["Somando todos os retângulos, temos o deslocamento total; e a escadinha cobre a região sob a reta. Quanto mais finas as fatias, menor o erro: no limite, o deslocamento é a área exata. Vale para qualquer forma de curva.", ["s3-r1-l"]],
          ],
        }),
      ],
    }),

    step("s4", "concepts", "O gráfico a × t: a área é a variação de velocidade", "Interpretar a área no gráfico de aceleração.", [
      DIAG("s4-f", [-0.8, 9.6], [-0.8, 3.8], [
        axes([0, 0], 9.2, 3.4, "$t$", "$a$"),
        poly([[1, 0], [1, 2.5], [5, 2.5], [5, 0]], "variable", "variable", "$\\Delta v$"),
        sg([1, 2.5], [5, 2.5], "variable", "none", "", false, "bold"),
      ], "md", "$\\Delta v = a \\cdot \\Delta t$ = área"),
      NOTE("s4-n", "remember", "Para que serve", "Colisões, frenagens e testes de segurança medem a aceleração ao longo do tempo: a área diz quanto a velocidade mudou; a altura diz quão violento foi."),
    ], [
      ["No gráfico aceleração por tempo, a área é a variação de velocidade: aceleração vezes tempo.", ["s4-f"]],
      ["Ele aparece em testes de segurança: um boneco com acelerômetro numa batida. Se a velocidade antes e depois do choque é a mesma em todos os testes, as áreas são iguais — e o melhor equipamento é o que espalha a desaceleração no tempo, com o pico mais baixo. Vamos ver isso na lista.", ["s4-n"]],
    ]),

    step("s5", "solution", "Itens (a), (b) e (c): o carro na pista", "Usar inclinação e área no v × t do problema.", [
      ROWW("s5-row", [
        [1.2, [
          DIAG("s5-f", [-4, 45], [-4, 29], [
            axes([0, 0], 43, 24, "$t$ (s)", "$v$ (m/s)"),
            poly([[0, 0], [10, 20], [30, 20], [40, 0]], "intermediate", "highlight"),
            sg([0, 0], [10, 20], "data", "none", "$a = +2$", false, "bold"),
            sg([10, 20], [30, 20], "data", "none", "$a = 0$", false, "bold"),
            sg([30, 20], [40, 0], "data", "none", "$a = -2$", false, "bold"),
            lbl([10, -2], "10", "gray", "center", "sm"), lbl([30, -2], "30", "gray", "center", "sm"), lbl([40, -2], "40", "gray", "center", "sm"),
            lbl([-2, 20], "20", "gray", "center", "sm"),
          ], "md", "área do trapézio = deslocamento"),
        ]],
        [1.3, [
          DER("s5-d", [
            ["a_1 = \\dfrac{20 - 0}{10} = +2\\,\\text{m/s}^2", "none", "inclinação", "intermediate"],
            ["a_2 = 0, \\quad a_3 = \\dfrac{0 - 20}{10} = -2\\,\\text{m/s}^2", "none", "", "intermediate"],
            ["\\Delta s = \\dfrac{(40 + 20) \\cdot 20}{2} = 600\\,\\text{m}", "none", "área: bases 40 e 20", "intermediate"],
            ["v_m = \\dfrac{600}{40} = 15\\,\\text{m/s}", "implies", "", "intermediate"],
          ]),
          RES("s5-r", "Itens (a), (b) e (c)", "a = +2,\\,0,\\,-2\\,\\text{m/s}^2;\\;\\; \\Delta s = 600\\,\\text{m};\\;\\; v_m = 15\\,\\text{m/s}"),
        ]],
      ]),
    ], [
      ["Item (a): inclinação de cada segmento. No primeiro, a velocidade sobe 20 m/s em 10 s: mais 2 m/s². No segundo, horizontal: aceleração zero. No terceiro, cai 20 em 10 s: menos 2 m/s².", ["s5-f", "s5-d"]],
      ["Item (b): a área. A figura é um trapézio de base maior 40 s, base menor 20 s e altura 20 m/s: 600 metros. Item (c): velocidade média, 600 sobre 40, 15 m/s.", ["s5-r"]],
    ], { newPage: true }),

    step("s6", "development", "Item (d): os outros dois gráficos", "Construir s × t e a × t a partir do v × t.", [
      ROWW("s6-row", [
        [1, [
          GRAPH("s6-s", {
            x: [0, 40], y: [0, 650], xLabel: "$t$ (s)", yLabel: "$s$ (m)", aspect: "square", width: "md",
            fns: [
              { expr: "x^2", ink: "intermediate", domain: [0, 10] },
              { expr: "100 + 20*(x - 10)", ink: "data", domain: [10, 30] },
              { expr: "500 + 20*(x - 30) - (x - 30)^2", ink: "red", domain: [30, 40] },
            ],
            pts: [{ x: 10, y: 100, label: "100", guides: true }, { x: 30, y: 500, label: "500", guides: true }, { x: 40, y: 600, label: "600", guides: true }],
          }),
        ]],
        [1, [
          GRAPH("s6-a", {
            x: [0, 40], y: [-3, 3], xLabel: "$t$ (s)", yLabel: "$a$ (m/s²)", aspect: "square", width: "md",
            segs: [
              { from: [0, 2], to: [10, 2], ink: "intermediate" },
              { from: [10, 0], to: [30, 0], ink: "data" },
              { from: [30, -2], to: [40, -2], ink: "red" },
            ],
          }),
        ]],
      ]),
      LIST("s6-l", [
        "acelerando: parábola cada vez mais inclinada (concavidade para cima)",
        "velocidade constante: reta",
        "freando: parábola cada vez menos inclinada, até ficar horizontal em $t = 40\\,\\text{s}$ (parou)",
      ], "arrow"),
    ], [
      ["Item (d). Para o $s \\times t$, uso as áreas acumuladas: nos primeiros 10 s, o triângulo vale 100 m; até 30 s, mais 20 vezes 20, 400 — chega a 500; no final, mais o triângulo de 100 — 600 m.", ["s6-s"]],
      ["E a forma de cada trecho: acelerando, a curva fica cada vez mais inclinada, uma parábola com concavidade para cima. Velocidade constante: reta. Freando, a inclinação diminui até a tangente ficar horizontal em 40 s, quando o carro para.", ["s6-l"]],
      ["O $a \\times t$ são três degraus: mais 2, zero e menos 2. E confira: a área do primeiro degrau, 2 vezes 10, dá 20 m/s — a velocidade que o carro ganhou.", ["s6-a"]],
    ]),

    step("s7", "verification", "Conferindo por outro caminho", "Verificar os resultados com as funções do MUV e resumir.", [
      DER("s7-d", [
        ["\\text{trecho 1: } \\Delta s = \\dfrac{v^2}{2a} = \\dfrac{20^2}{2 \\cdot 2} = 100\\,\\text{m} \\;\\checkmark", "none", "Torricelli = área do triângulo"],
        ["\\text{trecho 3: } \\Delta s = v_0 t + \\tfrac{1}{2} a t^2 = 200 - 100 = 100\\,\\text{m} \\;\\checkmark", "none", ""],
        ["100 + 400 + 100 = 600\\,\\text{m} \\;\\checkmark", "therefore", "", "result"],
      ]),
      LIST("s7-sum", [
        "primeiro os eixos; depois inclinação; depois área",
        "$s \\times t$: inclinação = $v$ (tangente para a instantânea)",
        "$v \\times t$: inclinação = $a$; área = $\\Delta s$, com sinal",
        "$a \\times t$: área = $\\Delta v$",
      ], "check", "variable"),
    ], [
      ["Conferência com as fórmulas do MUV. No primeiro trecho, Torricelli: 20 ao quadrado sobre 4, 100 metros — a área do triângulo. No terceiro, função horária: 200 menos 100, 100 metros. Somando com os 400 do meio, os 600 metros da área total.", ["s7-d"]],
      ["Resumo: eixos, inclinação, área. No $s \\times t$, inclinação é velocidade; no $v \\times t$, inclinação é aceleração e área é deslocamento; no $a \\times t$, área é variação de velocidade.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "kinematics",
    title: "Gráficos s × t e v × t ao vivo",
    goal: "Ver as formas dos gráficos nos trechos do problema: acelerando, constante e freando.",
    params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 0 }, { key: "aA", value: 2 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 10 }],
    experiments: [
      { id: "e1", title: "Trecho 1: acelerando", instruction: "Parte do repouso com a = 2 m/s², por 10 s.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 0 }, { key: "aA", value: 2 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 10 }], question: "Qual a forma do s × t? E do v × t? Onde ele está em 10 s?", answer: "s × t: parábola com concavidade para cima; v × t: reta inclinada. Em 10 s, s = 100 m e v = 20 m/s — a área do triângulo." },
      { id: "e2", title: "Trecho 2: velocidade constante", instruction: "De s = 100 m, a 20 m/s constante, por 20 s.", params: [{ key: "units", value: 0 }, { key: "sA", value: 100 }, { key: "vA", value: 20 }, { key: "aA", value: 0 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 20 }], question: "Como ficam os gráficos? Onde ele está no fim?", answer: "s × t: reta; v × t: horizontal. Termina em 100 + 400 = 500 m." },
      { id: "e3", title: "Trecho 3: freando até parar", instruction: "De s = 500 m, a 20 m/s, com a = −2 m/s², parando ao chegar a v = 0.", params: [{ key: "units", value: 0 }, { key: "sA", value: 500 }, { key: "vA", value: 20 }, { key: "aA", value: -2 }, { key: "bOn", value: 0 }, { key: "stop", value: 1 }, { key: "tMax", value: 12 }], question: "Em quanto tempo e em que posição ele para?", answer: "Em 10 s, na posição 600 m: o s × t chega com tangente horizontal (velocidade zero)." },
      { id: "e4", title: "Sem a opção de parar", instruction: "Repita o trecho 3, mas seguindo a função depois de v = 0.", params: [{ key: "units", value: 0 }, { key: "sA", value: 500 }, { key: "vA", value: 20 }, { key: "aA", value: -2 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 16 }], question: "O que acontece depois de 10 s? O que o v × t mostra?", answer: "O carro passaria a andar para trás: o s × t desce e o v × t cruza o eixo — a área abaixo do eixo é deslocamento negativo." },
    ],
    studentQuestions: [{ question: "O simulador não junta os três trechos num só gráfico?", answer: "Não: cada experimento é um trecho com aceleração constante. Junte mentalmente os finais: 100 m, 500 m e 600 m, como no gráfico do item (d)." }],
  },
};
