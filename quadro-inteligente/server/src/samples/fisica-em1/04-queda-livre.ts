/**
 * Física · 1º ano EM — Aula 4: queda livre e lançamento vertical.
 * Aceleração da gravidade, independência da massa (Galileu), funções do
 * MUV com a = −g, altura máxima, tempo de voo e simetria do movimento.
 * BNCC: EM13CNT204 (movimentos na Terra e interações gravitacionais).
 */
import type { LessonContentInput } from "@qi/shared";
import { ball, block, DER, DIAG, EQ, GRAPH, ground, lbl, LIST, NOTE, pad, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_QUEDA: LessonContentInput = {
  plan: {
    title: "Queda livre e lançamento vertical",
    statement:
      "Uma pedra é lançada verticalmente para cima, a partir do chão, com velocidade de $20\\,\\text{m/s}$. Despreze a resistência do ar e adote $g = 10\\,\\text{m/s}^2$. (a) Quanto tempo a pedra leva para atingir o ponto mais alto? (b) Qual é a altura máxima? (c) Em que instante ela volta ao chão e com que velocidade?",
    subject: "Física",
    topic: "Cinemática — queda livre e lançamento vertical",
    subtopics: ["Aceleração da gravidade", "Independência da massa (Galileu)", "MUV com a = −g", "Altura máxima", "Tempo de voo", "Simetria subida–descida"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Tratar a queda livre e o lançamento vertical como MUV de aceleração $-g$, justificar por que a massa não interfere e calcular altura máxima e tempo de voo (BNCC EM13CNT204).",
    prerequisites: ["MUV e equação de Torricelli", "Equações do 2º grau incompletas"],
    finalAnswer: "(a) $t_s = 2{,}0\\,\\text{s}$. (b) $H = 20\\,\\text{m}$. (c) Volta em $t = 4{,}0\\,\\text{s}$, com $v = -20\\,\\text{m/s}$ (20 m/s para baixo).",
    estimatedMinutes: 25,
    commonMistakes: [
      {
        mistake: "Afirmar que um corpo mais pesado cai mais depressa.",
        why: "No dia a dia, a resistência do ar faz a pena cair mais devagar que a pedra.",
        correction: "Sem resistência do ar, todos os corpos caem com a mesma aceleração $g$, qualquer que seja a massa (Galileu; experimento da pena e do martelo na Lua, Apollo 15).",
        stepId: "s2",
      },
      {
        mistake: "Dizer que no ponto mais alto a aceleração é nula.",
        why: "O aluno confunde \"velocidade zero\" com \"aceleração zero\".",
        correction: "No topo $v = 0$, mas a aceleração continua $-g$: é ela que faz a velocidade passar de positiva a negativa. Se $a$ fosse zero ali, a pedra ficaria parada no ar.",
        stepId: "s3",
      },
      {
        mistake: "Usar $a = +10\\,\\text{m/s}^2$ com o eixo orientado para cima.",
        why: "Decora-se \"$g = 10$\" sem pensar no referencial.",
        correction: "Com o eixo para cima, a gravidade aponta para baixo: $a = -g = -10\\,\\text{m/s}^2$. Os sinais de $v$ e $a$ sempre seguem a orientação escolhida.",
        stepId: "s2",
      },
    ],
    siblingProblem: {
      statement:
        "Uma bola é lançada verticalmente para cima, do chão, com $15\\,\\text{m/s}$ ($g = 10\\,\\text{m/s}^2$, sem resistência do ar). Determine o tempo de subida, a altura máxima e o tempo total até voltar ao chão.",
      data: ["$v_0 = 15\\,\\text{m/s}$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "No ponto mais alto $v = 0$; use a simetria para o tempo total.",
      answer: "$t_s = 15/10 = 1{,}5\\,\\text{s}$; $H = \\frac{15^2}{2 \\cdot 10} = 11{,}25\\,\\text{m}$; tempo total $3{,}0\\,\\text{s}$, voltando com $15\\,\\text{m/s}$ para baixo.",
    },
  },
  steps: [
    step("s1", "introduction", "Galileu e a queda dos corpos", "Apresentar o problema e escolher o referencial vertical.", [
      T("s1-t", "Queda livre e lançamento vertical", "title"),
      ROW("s1-row",
        [DIAG("s1-fig", [-2.6, 4.2], [-0.7, 4.9], [
          ground([-2.2, 0], [3.8, 0], "below"),
          sg([0, 0], [0, 4.6], "ink", "end"),
          lbl([0.1, 4.6], "$y$ (m)", "ink", "right", "sm"),
          lbl([-0.15, 0.05], "$0$", "ink", "left", "sm"),
          sg([-0.3, 4], [2.2, 4], "gray", "none", "", true, "thin"),
          lbl([-0.4, 4], "$H = ?$", "variable", "left", "sm"),
          ball([1, 0.25], 0.22, "data"),
          vc([1, 0.55], [1, 2.1], "data", "$v_0 = 20\\,\\text{m/s}$"),
          vc([3.1, 3.4], [3.1, 2.3], "red", "$\\vec g$"),
        ], "md", "eixo $y$ orientado para cima, origem no chão")],
        [LIST("s1-dados", ["$y_0 = 0$ (chão)", "$v_0 = +20\\,\\text{m/s}$ (para cima)", "$a = -g = -10\\,\\text{m/s}^2$", "sem resistência do ar"], "bullet", "data")],
      ),
    ], [
      ["Por quase dois mil anos se acreditou que corpos pesados caem mais rápido. Foi Galileu, por volta de 1600, quem mostrou que, sem a resistência do ar, todos caem do mesmo jeito. É esse movimento que vamos estudar hoje.", ["s1-t"]],
      ["A situação: uma pedra lançada para cima a $20\\,\\text{m/s}$. Oriento o eixo $y$ para cima, com origem no chão. A gravidade, representada pelo vetor $\\vec g$, aponta para baixo — contra a orientação do eixo.", ["s1-fig"]],
      ["Os dados, com sinais: posição inicial zero, velocidade inicial $+20$, e aceleração $-10$, porque a gravidade puxa para baixo e o eixo aponta para cima.", ["s1-dados"]],
    ], {
      questions: [["Por que $g = 10$ e não $9{,}8$?", "O valor medido perto da superfície é cerca de $9{,}8\\,\\text{m/s}^2$. Usar $10$ simplifica as contas e muda o resultado em só 2%."]],
    }),
    step("s2", "concepts", "Queda livre é um MUV", "Reconhecer as funções do MUV com a = −g e entender por que a massa não importa.", [
      NOTE("s2-def", "definition", "Queda livre", "Movimento sob a ação exclusiva da gravidade: aceleração constante, vertical, para baixo, de módulo $g \\approx 9{,}8\\,\\text{m/s}^2$ — a mesma para qualquer massa."),
      DER("s2-eqs", [
        ["v = v_0 - g\\,t", "none", "$v = v_0 + at$ com $a = -g$"],
        ["y = y_0 + v_0\\,t - \\dfrac{g\\,t^2}{2}", "none", "função horária do MUV"],
        ["v^2 = v_0^2 - 2\\,g\\,\\Delta y", "none", "Torricelli"],
      ], "vertical", "md"),
      EQ("s2-num", "v = 20 - 10\\,t \\qquad y = 20\\,t - 5\\,t^2", "data", "lg"),
    ], [
      ["Quando só a gravidade age sobre o corpo, dizemos que ele está em queda livre — mesmo que esteja subindo! A aceleração é constante, para baixo, e vale cerca de $9{,}8$ para qualquer corpo.", ["s2-def"]],
      ["Aceleração constante significa MUV. Então não precisamos de fórmulas novas: são as mesmas da aula passada, trocando $a$ por $-g$.", ["s2-eqs"]],
      ["Com os nossos números: $v = 20 - 10t$ e $y = 20t - 5t^2$. Repare que o $5$ é a metade de $g$.", ["s2-num"]],
    ], {
      notes: "Faça a demonstração clássica: solte uma folha de papel aberta e uma bola; depois amasse a folha e solte de novo. A diferença era o ar.",
      pads: [
        pad("s2-r1", "Por que a massa não interfere na queda?", "A etapa afirma que $g$ é a mesma para qualquer massa, contrariando a intuição do aluno.", {
          anchor: "s2-def",
          elements: [
            T("s2-r1-q", "Queremos mostrar: sem ar, um corpo pesado e um leve caem com a mesma aceleração."),
            DIAG("s2-r1-f", [-0.5, 7.5], [-0.6, 2.6], [
              block([1, 1.6], 0.55, "data", "P"),
              ball([1, 0.4], 0.18, "variable", "L"),
              sg([1, 1.05], [1, 0.58], "ink"),
              lbl([1, -0.25], "juntos: mais rápido ou mais devagar?", "ink", "below", "sm"),
              block([5.5, 1.3], 0.6, "gray", "P+L"),
            ], "md", "o experimento de pensamento de Galileu"),
            LIST("s2-r1-l", [
              "Se pesado caísse mais rápido: $P$ + $L$ amarrados pesam mais → cairiam MAIS rápido que $P$.",
              "Mas $L$, mais lento, \"seguraria\" $P$ → cairiam MAIS DEVAGAR que $P$.",
              "As duas conclusões não podem ser verdadeiras: a hipótese inicial é falsa.",
            ], "number", "ink"),
            DER("s2-r1-d", [
              ["a = \\dfrac{F}{m} = \\dfrac{P}{m} = \\dfrac{m\\,g}{m}", "none", "2ª lei de Newton (aula 7) com o peso $P = mg$"],
              ["a = g", "implies", "a massa se cancela", "result"],
            ]),
            T("s2-r1-c", "Teste real: em 1971, na Lua (sem ar), o astronauta David Scott soltou um martelo e uma pena — chegaram juntos ao chão ✓", "note", "intermediate"),
          ],
          say: [
            ["Esta é a afirmação mais estranha da aula, então vamos convencer de verdade. A pergunta: sem ar, uma pedra pesada e uma leve chegam juntas?", ["s2-r1-q"]],
            ["Galileu respondeu com um raciocínio, sem laboratório. Imagine uma pedra pesada, $P$, e uma leve, $L$, amarradas por um fio.", ["s2-r1-f"]],
            ["Suponha que o pesado cai mais rápido. Então o conjunto amarrado, que pesa mais que $P$ sozinho, deveria cair mais rápido que $P$. Mas, pela mesma suposição, a pedra leve é mais lenta e funcionaria como um freio: o conjunto cairia mais devagar que $P$. Mais rápido e mais devagar ao mesmo tempo é impossível. A única saída é que todos caem igual.", ["s2-r1-l"]],
            ["Mais adiante, com as leis de Newton, isso vira uma conta: o peso é proporcional à massa, $P = mg$, e a aceleração é a força dividida pela massa. A massa aparece em cima e embaixo e se cancela.", ["s2-r1-d"]],
            ["E o teste definitivo foi feito na Lua, onde não há ar: o astronauta soltou um martelo e uma pena, e os dois tocaram o solo juntos. Aqui na Terra, a pena cai devagar por causa do ar — não da massa.", ["s2-r1-c"]],
          ],
          questions: [
            ["Então por que um paraquedista cai devagar?", "Porque a resistência do ar cresce com a velocidade e a área; ela deixa de ser desprezível. A queda livre é o modelo em que o ar é desprezado."],
            ["Um objeto pesado não é puxado com mais força?", "É: o peso é maior. Mas ele também tem mais massa, ou seja, é mais difícil de acelerar. Os dois efeitos se compensam exatamente."],
          ],
        }),
      ],
    }),
    step("s3", "solution", "Itens (a) e (b): o ponto mais alto", "Usar v = 0 no topo para obter o tempo de subida e a altura máxima.", [
      T("s3-s", "(a) e (b): no topo, $v = 0$", "subtitle"),
      DER("s3-a", [
        ["0 = 20 - 10\\,t_s", "none", "$v = v_0 - gt$ com $v = 0$"],
        ["t_s = \\dfrac{v_0}{g} = 2{,}0\\,\\text{s}", "implies", "", "intermediate"],
      ]),
      DER("s3-b", [
        ["0^2 = 20^2 - 2\\cdot 10\\cdot H", "none", "Torricelli, $\\Delta y = H$"],
        ["H = \\dfrac{v_0^2}{2g} = \\dfrac{400}{20} = 20\\,\\text{m}", "implies", "", "intermediate"],
      ]),
      RES("s3-r", "Itens (a) e (b)", "t_s = 2{,}0\\,\\text{s} \\qquad H = 20\\,\\text{m}"),
      T("s3-c", "Conferindo: $y(2) = 20\\cdot 2 - 5\\cdot 2^2 = 40 - 20 = 20\\,\\text{m}$ ✓", "note", "intermediate"),
    ], [
      ["A chave dos dois primeiros itens: no ponto mais alto, a pedra para por um instante — a velocidade é zero. Ela deixa de subir e começa a descer.", ["s3-s"]],
      ["Item (a): na função da velocidade, faço $v = 0$. $0 = 20 - 10t$, então $t = 2$ segundos. Em geral, $t_s = v_0/g$: a gravidade tira $10\\,\\text{m/s}$ por segundo, e em dois segundos tira os vinte.", ["s3-a"]],
      ["Item (b): Torricelli com velocidade final zero. $0 = 400 - 20H$, logo $H = 20$ metros. Em geral, $H = v_0^2/(2g)$.", ["s3-b"]],
      ["Resposta: dois segundos de subida e vinte metros de altura máxima.", ["s3-r"]],
      ["E confiro pela função horária: em $t = 2$, a posição é $40 - 20 = 20$ metros. Os dois caminhos concordam.", ["s3-c"]],
    ], {
      pads: [
        pad("s3-r1", "No ponto mais alto $v = 0$. Então lá a aceleração também é zero?", "A etapa usa $v = 0$ no topo; é o lugar exato onde nasce a confusão entre velocidade e aceleração.", {
          anchor: "s3-s",
          elements: [
            T("s3-r1-q", "Queremos mostrar: no topo $v = 0$, mas $a = -10\\,\\text{m/s}^2$ — como em qualquer outro instante."),
            TAB("s3-r1-t", ["$t$ (s)", "$1{,}0$", "$1{,}5$", "$2{,}0$", "$2{,}5$", "$3{,}0$"], [
              ["$v$ (m/s)", "$10$", "$5$", "$0$", "$-5$", "$-10$"],
            ], "a cada $0{,}5\\,\\text{s}$, $v$ muda $-5\\,\\text{m/s}$ — inclusive passando pelo topo", 0),
            DER("s3-r1-d", [
              ["a = \\dfrac{\\Delta v}{\\Delta t} = \\dfrac{(-5) - 5}{2{,}5 - 1{,}5} = -10\\,\\text{m/s}^2", "none", "intervalo que contém o topo"],
              ["\\text{se } a = 0 \\text{ no topo} \\Rightarrow v \\text{ continuaria } 0", "none", "a pedra ficaria parada no ar — absurdo", "red"],
            ]),
            RES("s3-r1-r", "Conclusão", "", "No topo a velocidade é nula, mas a aceleração é $-g$: é ela que faz $v$ passar de positiva a negativa."),
          ],
          say: [
            ["Pergunta clássica de prova: se no topo a pedra para, a aceleração lá também é zero? Vamos ver que não.", ["s3-r1-q"]],
            ["Olhe a velocidade a cada meio segundo em torno do topo: $10$, $5$, zero, $-5$, $-10$. Ela não para de mudar — passa pelo zero e continua diminuindo, sempre $5$ a cada meio segundo.", ["s3-r1-t"]],
            ["Calculando a aceleração num intervalo que contém o topo, de $1{,}5$ a $2{,}5$ segundos: a velocidade foi de $5$ a $-5$, variação $-10$ em um segundo. Aceleração $-10$, igual a qualquer outro momento. E pense no contrário: se no topo a aceleração fosse zero, a velocidade não mudaria mais — ficaria zero para sempre, e a pedra flutuaria. Não é o que acontece.", ["s3-r1-d"]],
            ["Então: velocidade nula no topo, aceleração $-g$ sempre. Velocidade diz para onde e quão rápido o corpo vai; aceleração diz como a velocidade está mudando.", ["s3-r1-r"]],
          ],
          questions: [["Existe algum instante em que a aceleração da pedra é zero?", "Não, enquanto ela estiver no ar: a única força é o peso, que nunca desaparece. Só ao tocar o chão outras forças entram em jogo."]],
        }),
      ],
    }),
    step("s4", "solution", "Item (c): a volta ao chão", "Resolver y = 0 e calcular a velocidade de chegada.", [
      T("s4-s", "(c) Volta ao chão: $y = 0$", "subtitle"),
      DER("s4-d", [
        ["20\\,t - 5\\,t^2 = 0", "none", "$y = 0$ na função horária"],
        ["5\\,t\\,(4 - t) = 0", "implies", "coloquei $5t$ em evidência"],
        ["t = 0 \\;\\text{(lançamento)} \\quad\\text{ou}\\quad t = 4{,}0\\,\\text{s}", "implies", "produto nulo: um dos fatores é zero", "intermediate"],
      ]),
      DER("s4-v", [
        ["v(4) = 20 - 10\\cdot 4 = -20\\,\\text{m/s}", "none", "sinal negativo: para baixo", "intermediate"],
      ]),
      RES("s4-r", "Item (c)", "t = 4{,}0\\,\\text{s} \\qquad v = -20\\,\\text{m/s}"),
    ], [
      ["Item (c). Voltar ao chão é estar de novo em $y = 0$.", ["s4-s"]],
      ["A equação $20t - 5t^2 = 0$ é do 2º grau, mas incompleta: coloco $5t$ em evidência e fica $5t(4 - t) = 0$. Um produto só é zero se um dos fatores for zero. $t = 0$ é o instante do lançamento — a pedra estava no chão. A outra resposta, $t = 4$ segundos, é a volta.", ["s4-d"]],
      ["E a velocidade de chegada: $20 - 40 = -20$. O módulo é o mesmo do lançamento; o sinal mostra que agora ela desce.", ["s4-v"]],
      ["Resposta: quatro segundos, chegando com $20\\,\\text{m/s}$ para baixo.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "development", "A simetria do movimento", "Entender por que subida e descida são espelhadas.", [
      GRAPH("s5-g", { x: [0, 4.4], y: [0, 24], xLabel: "$t$ (s)", yLabel: "$y$ (m)", aspect: "wide", width: "lg",
        fns: [{ expr: "20*x - 5*x^2", ink: "variable", label: "$y = 20t - 5t^2$", domain: [0, 4] }],
        pts: [
          { x: 2, y: 20, label: "topo $(2;\\,20)$", ink: "result", guides: true },
          { x: 1, y: 15, label: "$15\\,\\text{m}$", ink: "data", guides: true },
          { x: 3, y: 15, label: "$15\\,\\text{m}$", ink: "data", guides: true },
        ] }),
      NOTE("s5-n", "remember", "Simetria (sem ar)", "Tempo de subida = tempo de descida. Em cada altura, a pedra passa com a mesma rapidez subindo e descendo."),
    ], [
      ["O gráfico da altura pelo tempo é uma parábola de boca para baixo. O vértice é o topo: dois segundos, vinte metros. E repare na simetria: em $t = 1$ e em $t = 3$ a pedra está na mesma altura, $15$ metros — uma vez subindo, outra descendo.", ["s5-g"]],
      ["Sem resistência do ar, o movimento é espelhado: sobe em dois segundos, desce em dois segundos, e passa por cada altura com a mesma rapidez nos dois sentidos. Por isso voltou com $20\\,\\text{m/s}$.", ["s5-n"]],
    ], {
      pads: [
        pad("s5-r1", "Por que o tempo de subida é igual ao de descida?", "A simetria é observada no gráfico, mas não demonstrada.", {
          anchor: "s5-g",
          elements: [
            T("s5-r1-q", "Queremos mostrar: a altura num instante $\\tau$ antes do topo é igual à altura $\\tau$ depois do topo."),
            DER("s5-r1-d", [
              ["y = 20t - 5t^2 = 20 - 5\\,(t - 2)^2", "none", "reescrita (completando o quadrado)"],
              ["y(2 + \\tau) = 20 - 5\\tau^2", "none", "$\\tau$ segundos depois do topo"],
              ["y(2 - \\tau) = 20 - 5(-\\tau)^2 = 20 - 5\\tau^2", "none", "$\\tau$ segundos antes do topo"],
              ["y(2 + \\tau) = y(2 - \\tau)", "therefore", "mesma altura, simétricos em torno de $t = 2$", "result"],
            ]),
            T("s5-r1-c", "Com $\\tau = 1$: $y(1) = 20\\cdot 1 - 5\\cdot 1^2 = 15\\,\\text{m}$ e $y(3) = 20\\cdot 3 - 5\\cdot 3^2 = 15\\,\\text{m}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["O gráfico sugere a simetria; vamos prová-la.", ["s5-r1-q"]],
            ["O segredo é reescrever a função como $20 - 5(t - 2)^2$. Nessa forma, $t$ só aparece dentro de um quadrado centrado no topo. Agora compare dois instantes à mesma distância $\\tau$ do topo, um depois e um antes: no primeiro aparece $\\tau^2$; no segundo, $(-\\tau)^2$, que é o mesmo número. As alturas são iguais. Se cada altura é atingida na mesma \"distância de tempo\" antes e depois do topo, a subida e a descida duram o mesmo.", ["s5-r1-d"]],
            ["Conferindo com $\\tau = 1$: um segundo antes do topo, $t = 1$, a altura é $15$; um segundo depois, $t = 3$, também $15$.", ["s5-r1-c"]],
          ],
          questions: [["E com resistência do ar, a simetria continua?", "Não. O ar freia a pedra nos dois sentidos: ela sobe menos e desce mais devagar, então a descida demora mais que a subida."]],
          subpads: [
            pad("s5-r1a", "Por que $20t - 5t^2 = 20 - 5(t - 2)^2$?", "A reescrita (completar quadrado) é usada sem conta.", {
              anchor: "s5-r1-d",
              elements: [
                DER("s5-r1a-d", [
                  ["20 - 5(t - 2)^2 = 20 - 5\\,(t^2 - 4t + 4)", "none", "$(t-2)^2 = t^2 - 4t + 4$"],
                  ["= 20 - 5t^2 + 20t - 20", "none", "distributiva do $-5$"],
                  ["= 20t - 5t^2 \\;\\checkmark", "none", "o $20$ e o $-20$ se cancelam", "result"],
                ]),
                T("s5-r1a-n", "Em geral, o vértice da parábola $y = at^2 + bt + c$ está em $t_v = -\\dfrac{b}{2a}$: aqui $-\\dfrac{20}{2\\cdot(-5)} = 2\\,\\text{s}$ = $t_s$.", "note", "variable"),
              ],
              say: [
                ["É mais fácil conferir de trás para a frente: expando $(t - 2)^2$, que dá $t^2 - 4t + 4$. Multiplico por $-5$: $-5t^2 + 20t - 20$. Somando o $20$ da frente, o $20$ e o $-20$ se cancelam, e sobra exatamente $20t - 5t^2$.", ["s5-r1a-d"]],
                ["É a mesma ideia do vértice da parábola que você vê em Matemática: $t_v = -b/2a$ dá $2$ segundos, que é o tempo de subida.", ["s5-r1a-n"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s6", "verification", "Verificação: unidades e gráfico da velocidade", "Conferir unidades e ver a simetria no gráfico v × t.", [
      ROW("s6-row",
        [GRAPH("s6-g", { x: [0, 4.4], y: [-24, 24], xLabel: "$t$ (s)", yLabel: "$v$ (m/s)", aspect: "wide", width: "md",
          fns: [{ expr: "20 - 10*x", ink: "variable", label: "$v = 20 - 10t$", domain: [0, 4] }],
          pts: [{ x: 2, y: 0, label: "topo", ink: "result" }] })],
        [DER("s6-u", [
          ["[H] = \\dfrac{(\\text{m/s})^2}{\\text{m/s}^2} = \\dfrac{\\text{m}^2/\\text{s}^2}{\\text{m/s}^2} = \\text{m}", "none", "unidade de comprimento ✓", "intermediate"],
          ["\\text{área acima} = \\tfrac{2\\cdot 20}{2} = 20\\,\\text{m}; \\;\\text{abaixo} = -20\\,\\text{m}", "none", "subiu 20, desceu 20: $\\Delta y = 0$ ✓", "intermediate"],
        ])],
      ),
      LIST("s6-sum", ["queda livre: MUV com $a = -g$ (eixo para cima)", "no topo: $v = 0$, mas $a = -g$", "$t_s = \\dfrac{v_0}{g}$ e $H = \\dfrac{v_0^2}{2g}$", "sem ar: subida e descida simétricas"], "check", "variable"),
    ], [
      ["Duas verificações. As unidades de $H = v_0^2/2g$: metro ao quadrado por segundo ao quadrado, dividido por metro por segundo ao quadrado — sobra metro. É um comprimento, como deve ser. E no gráfico da velocidade: a área acima do eixo, de zero a dois segundos, é a subida, $20$ metros; a área abaixo, de dois a quatro, é a descida, $-20$. O deslocamento total é zero: a pedra voltou ao ponto de partida.", ["s6-g", "s6-u"]],
      ["Resumo: queda livre é MUV com $a = -g$; no topo a velocidade é zero mas a aceleração não; tempo de subida $v_0/g$ e altura máxima $v_0^2/2g$; e, sem ar, tudo é simétrico.", ["s6-sum"]],
    ], { newPage: true }),
  ],
};
