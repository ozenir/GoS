/**
 * Aula de exemplo (escrita à mão, sem IA): pêndulo simples.
 * Serve como demonstração do motor visual e como referência de estilo.
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, arc, DER, DIAG, GRAPH, lbl, pad, pt, sg, T, TAB } from "./kit.ts";

export const PENDULUM_LESSON: LessonContentInput = {
  plan: {
    title: "Pêndulo simples e o movimento harmônico",
    statement:
      "Uma pequena esfera de massa $m$, presa a um fio ideal de comprimento $\\ell$, oscila sob a ação da gravidade $g$. Mostre que, para pequenas amplitudes, o movimento é um movimento harmônico simples e determine o período $T_0$.",
    subject: "Física",
    topic: "Pêndulo simples — dedução da equação do MHS e do período",
    subtopics: ["Decomposição de forças", "Segunda lei de Newton", "Relação arco–ângulo", "Aproximação de pequenos ângulos", "Movimento harmônico simples"],
    level: "Ensino Médio / Pré-vestibular",
    learningObjective: "Deduzir, a partir das leis de Newton, que o pêndulo simples executa MHS para pequenas oscilações e obter seu período.",
    prerequisites: ["Decomposição de vetores", "Segunda lei de Newton", "Ângulos em radianos", "Noção de derivada como taxa de variação"],
    finalAnswer: "Para pequenas oscilações, θ'' + (g/ℓ)θ = 0, um MHS com ω = √(g/ℓ) e período T₀ = 2π√(ℓ/g).",
    estimatedMinutes: 20,
    commonMistakes: [
      {
        mistake: "Afirmar que a força de tração equilibra a força peso e, portanto, a força resultante é nula.",
        why: "O aluno vê duas forças e supõe equilíbrio, esquecendo que a esfera descreve uma trajetória curva e acelera.",
        correction: "Na direção radial a resultante é a força centrípeta, $T - mg\\cos\\theta = mv^2/\\ell$; na direção tangencial, a componente $mg\\sin\\theta$ é a força restauradora que produz a oscilação.",
        stepId: "s2",
      },
      {
        mistake: "Usar o ângulo em graus na aproximação $\\sin\\theta \\approx \\theta$.",
        why: "A calculadora costuma estar em graus e o aluno não percebe que a relação $x = \\ell\\theta$ define o radiano.",
        correction: "A aproximação de pequenos ângulos e a relação arco–ângulo só valem com $\\theta$ em radianos.",
        stepId: "s5",
      },
      {
        mistake: "Concluir que um corpo de maior massa oscila mais rápido (ou mais devagar).",
        why: "Intuição de que \"o mais pesado cai mais rápido\".",
        correction: "A massa se cancela na segunda lei de Newton; o período $T_0 = 2\\pi\\sqrt{\\ell/g}$ depende apenas do comprimento do fio e da aceleração da gravidade.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement: "Um pêndulo simples de comprimento $\\ell = 2{,}45\\,\\text{m}$ é levado à Lua, onde $g_L = 1{,}6\\,\\text{m/s}^2$. Considerando pequenas oscilações, qual é o seu período? Quantas vezes ele é maior que o período do mesmo pêndulo na Terra ($g = 9{,}8\\,\\text{m/s}^2$)?",
      data: ["$\\ell = 2{,}45\\,\\text{m}$", "$g_L = 1{,}6\\,\\text{m/s}^2$", "$g_T = 9{,}8\\,\\text{m/s}^2$"],
      hint: "O período depende de $g$ por meio de $\\sqrt{\\ell/g}$; compare as duas situações pela razão entre os períodos.",
      answer: "$T_L = 2\\pi\\sqrt{2{,}45/1{,}6} \\approx 7{,}8\\,\\text{s}$. Como $T_L/T_T = \\sqrt{g_T/g_L} = \\sqrt{9{,}8/1{,}6} \\approx 2{,}5$, o período na Lua é cerca de 2,5 vezes maior ($T_T \\approx 3{,}1\\,\\text{s}$).",
    },
  },
  steps: [
    {
      id: "s1",
      kind: "introduction",
      title: "Apresentando o pêndulo",
      goal: "Entender o sistema físico e as grandezas que vamos usar.",
      newPage: false,
      board: [
        { id: "s1-title", type: "text", variant: "title", content: "Pêndulo simples", ink: "ink", align: "left" },
        {
          id: "s1-row",
          type: "row",
          columns: [
            {
              weight: 1.2,
              elements: [
                {
                  id: "s1-txt",
                  type: "list",
                  style: "bullet",
                  ink: "ink",
                  items: ["massa $m$ presa a um fio", "fio de comprimento $\\ell$, sem massa e inextensível", "$\\theta$: ângulo com a vertical", "sem atrito com o ar"],
                },
              ],
            },
            {
              weight: 1,
              elements: [
                {
                  id: "s1-fig",
                  type: "diagram",
                  caption: "",
                  xRange: [-2.6, 3.0],
                  yRange: [-4.3, 0.7],
                  width: "lg",
                  shapes: [
                    { kind: "support", from: [-1.6, 0], to: [1.6, 0], ink: "ink", side: "above" },
                    { kind: "segment", from: [0, 0], to: [0, -3.9], ink: "gray", dashed: true, arrow: "none", label: "", weight: "thin" },
                    { kind: "segment", from: [0, 0], to: [1.75, -3.03], ink: "ink", dashed: false, arrow: "none", label: "", weight: "normal" },
                    { kind: "angle", vertex: [0, 0], from: [0, -1], to: [1.75, -3.03], radius: 1.0, label: "$\\theta$", ink: "ink", arrow: true, right: false },
                    { kind: "body", shape: "ball", at: [1.75, -3.03], size: 0.32, ink: "blue", label: "$m$" },
                    { kind: "arc", center: [0, 0], radius: 2.4, startDeg: -68, endDeg: -42, ink: "ink", dashed: false, arrow: "end", label: "$+$" },
                  ],
                },
              ],
            },
          ],
        },
      ],
      script: [
        {
          text: "Hoje vamos estudar um dos sistemas mais clássicos da Física: o pêndulo simples. Vou escrever o nome no quadro e, ao lado, fazer um desenho bem simples dele.",
          elements: ["s1-title"],
        },
        {
          text: "O modelo tem algumas hipóteses importantes: uma massa $m$ pendurada num fio de comprimento $\\ell$. Esse fio é ideal — não tem massa e não estica. E vamos desprezar a resistência do ar.",
          elements: ["s1-txt"],
        },
        {
          text: "No desenho, o fio está preso no teto, e a linha tracejada é a vertical, que é a posição de equilíbrio. O ângulo $\\theta$ mede o quanto o pêndulo se afastou da vertical. Repare na setinha com o sinal de mais: ela define o sentido positivo de $\\theta$. Isso vai ser importante para entender um sinal de menos daqui a pouco.",
          elements: ["s1-fig"],
        },
      ],
      teacherNotes: "Reforce que o sentido positivo é uma escolha. Ela é que dá sentido ao sinal negativo da força restauradora.",
      studentQuestions: [
        { question: "Por que o fio precisa ser inextensível?", answer: "Porque assim a massa anda sempre sobre um arco de circunferência de raio ℓ, e podemos usar x = ℓθ." },
      ],
    },
    {
      id: "s2",
      kind: "concepts",
      title: "As forças sobre a massa",
      goal: "Identificar e decompor as forças que agem na massa.",
      newPage: false,
      board: [
        { id: "s2-sub", type: "text", variant: "subtitle", content: "Forças na massa", ink: "ink", align: "left" },
        {
          id: "s2-row",
          type: "row",
          columns: [
            {
              weight: 1,
              elements: [
                {
                  id: "s2-fig",
                  type: "diagram",
                  caption: "",
                  xRange: [-2.9, 2.9],
                  yRange: [-2.9, 2.0],
                  width: "lg",
                  shapes: [
                    { kind: "vector", from: [0, 0], to: [-0.85, 1.47], ink: "orange", label: "$T$" },
                    { kind: "vector", from: [0, 0], to: [0, -2.2], ink: "red", label: "$mg$" },
                    { kind: "vector", from: [0, 0], to: [0.95, -1.65], ink: "red", label: "$mg\\cos\\theta$" },
                    { kind: "vector", from: [0, 0], to: [-0.95, -0.55], ink: "red", label: "$mg\\sin\\theta$" },
                    { kind: "angle", vertex: [0, 0], from: [0, -1], to: [0.5, -0.866], radius: 0.8, label: "$\\theta$", ink: "ink", arrow: true, right: false },
                    { kind: "body", shape: "ball", at: [0, 0], size: 0.26, ink: "blue", label: "" },
                    { kind: "label", at: [0.45, 0.45], text: "$(m)$", ink: "blue", size: "md", anchor: "left" },
                  ],
                },
              ],
            },
            {
              weight: 1,
              elements: [
                {
                  id: "s2-list",
                  type: "list",
                  style: "arrow",
                  ink: "ink",
                  items: ["$T$: tração do fio (aponta para o ponto de suspensão)", "$mg$: peso (vertical, para baixo)", "decompomos o peso: ao longo do fio e na direção do movimento"],
                },
                {
                  id: "s2-eq",
                  type: "equation",
                  latex: "T - mg\\cos\\theta = m\\dfrac{v^2}{\\ell}",
                  ink: "ink",
                  size: "md",
                  align: "left",
                  label: "",
                  marks: [],
                },
                {
                  id: "s2-eq2",
                  type: "equation",
                  latex: "\\text{nos extremos } (v=0):\\; T = mg\\cos\\theta",
                  ink: "ink",
                  size: "md",
                  align: "left",
                  label: "",
                  marks: [],
                },
              ],
            },
          ],
        },
      ],
      script: [
        {
          text: "Agora vamos olhar só para a massa e perguntar: quais forças agem nela? São apenas duas.",
          elements: ["s2-sub"],
        },
        {
          text: "A tração $T$, em laranja, puxa a massa ao longo do fio, em direção ao ponto de suspensão. E o peso $mg$, em vermelho, aponta sempre para baixo. O truque é decompor o peso em duas direções que combinam com o movimento: uma ao longo do fio, que vale $mg\\cos\\theta$, e outra perpendicular ao fio, tangente à trajetória, que vale $mg\\sin\\theta$. O ângulo entre o peso e o fio é o mesmo $\\theta$ — são ângulos de lados perpendiculares.",
          elements: ["s2-fig"],
        },
        {
          text: "Vou resumir isso aqui ao lado, para não perdermos o fio da meada.",
          elements: ["s2-list"],
        },
        {
          text: "Na direção do fio, a massa faz uma curva, então a resultante é a força centrípeta: $T - mg\\cos\\theta = m v^2/\\ell$. Nos pontos extremos a velocidade é zero, e aí sobra $T = mg\\cos\\theta$. Para oscilações pequenas, $v$ é sempre pequeno, então essa é uma boa aproximação o tempo todo.",
          elements: ["s2-eq", "s2-eq2"],
        },
      ],
      teacherNotes: "Muitos livros escrevem diretamente T = mg cos θ. Vale mostrar que isso é exato apenas nos extremos; a direção que importa para o movimento é a tangencial.",
      studentQuestions: [
        { question: "Por que o ângulo entre o peso e o fio é θ?", answer: "O fio faz θ com a vertical, e o peso é vertical. Então o ângulo entre o peso e a direção do fio é o mesmo θ." },
      ],
    },
    {
      id: "s3",
      kind: "development",
      title: "Segunda lei de Newton na direção do movimento",
      goal: "Escrever a equação do movimento na direção tangencial e entender o sinal negativo.",
      newPage: false,
      board: [
        {
          id: "s3-eq",
          type: "equation",
          latex: "\\sum F_t = \\qimark{neg}{-}\\,mg\\sin\\theta = m\\,a",
          ink: "ink",
          size: "lg",
          align: "left",
          label: "(1)",
          marks: [{ id: "neg", shape: "circle", ink: "red", note: "este sinal de menos indica que a força aponta no sentido oposto ao de θ crescente" }],
        },
      ],
      script: [
        {
          text: "Quem faz a massa acelerar ao longo da trajetória é só a componente tangencial do peso, $mg\\sin\\theta$. A tração não ajuda nem atrapalha nessa direção, porque é perpendicular ao movimento. Aplicando a segunda lei de Newton nessa direção: a soma das forças tangenciais é igual a massa vezes a aceleração.",
          elements: ["s3-eq"],
        },
        {
          text: "Agora, atenção ao sinal de menos que eu circulei. Se o pêndulo está deslocado para o lado positivo, $\\theta > 0$, a força puxa de volta, no sentido negativo. Se $\\theta < 0$, ela puxa para o lado positivo. Ela sempre tenta trazer a massa de volta ao equilíbrio. Por isso chamamos essa força de restauradora.",
          elements: [],
        },
      ],
      teacherNotes: "O sinal negativo é o coração da oscilação. Pergunte ao aluno o que aconteceria se o sinal fosse positivo (o pêndulo se afastaria cada vez mais).",
      studentQuestions: [],
    },
    {
      id: "s4",
      kind: "development",
      title: "Do arco ao ângulo",
      goal: "Relacionar a aceleração linear com a variação do ângulo.",
      newPage: false,
      board: [
        {
          id: "s4-row",
          type: "row",
          columns: [
            {
              weight: 1,
              elements: [
                {
                  id: "s4-fig",
                  type: "diagram",
                  caption: "",
                  xRange: [-1.5, 3.2],
                  yRange: [-4.1, 0.6],
                  width: "lg",
                  shapes: [
                    { kind: "support", from: [-1.0, 0], to: [1.2, 0], ink: "ink", side: "above" },
                    { kind: "segment", from: [0, 0], to: [0, -3.6], ink: "gray", dashed: true, arrow: "none", label: "", weight: "thin" },
                    { kind: "segment", from: [0, 0], to: [1.5, -2.6], ink: "ink", dashed: false, arrow: "none", label: "", weight: "normal" },
                    { kind: "segment", from: [0.3, 0.05], to: [1.8, -2.55], ink: "red", dashed: false, arrow: "both", label: "$\\ell$", weight: "thin" },
                    { kind: "angle", vertex: [0, 0], from: [0, -1], to: [1.5, -2.6], radius: 0.8, label: "$\\theta$", ink: "ink", arrow: true, right: false },
                    { kind: "body", shape: "ball", at: [1.5, -2.6], size: 0.3, ink: "blue", label: "" },
                    { kind: "arc", center: [0, 0], radius: 3.45, startDeg: -91, endDeg: -61, ink: "red", dashed: false, arrow: "both", label: "$x$" },
                  ],
                },
              ],
            },
            {
              weight: 1,
              elements: [
                {
                  id: "s4-der",
                  type: "derivation",
                  layout: "vertical",
                  size: "lg",
                  lines: [
                    { latex: "x = \\ell\\,\\theta", ink: "ink", connector: "none", annotation: "comprimento do arco ($\\theta$ em radianos)" },
                    { latex: "v = \\ell\\,\\dfrac{d\\theta}{dt}", ink: "ink", connector: "implies", annotation: "derivando no tempo; $\\ell$ é constante" },
                    { latex: "a = \\ell\\,\\dfrac{d^2\\theta}{dt^2}", ink: "ink", connector: "implies", annotation: "derivando mais uma vez" },
                  ],
                },
              ],
            },
          ],
        },
      ],
      script: [
        {
          text: "A equação (1) mistura duas coisas: a aceleração $a$, que é linear, e o ângulo $\\theta$. Precisamos escrever tudo em termos de uma só variável. Para isso, olhe a distância $x$ percorrida pela massa ao longo do arco.",
          elements: ["s4-fig"],
        },
        {
          text: "Da geometria da circunferência: comprimento do arco é igual ao raio vezes o ângulo, desde que o ângulo esteja em radianos. Aqui o raio é o próprio fio: $x = \\ell\\theta$. Derivando no tempo, como $\\ell$ não muda, a velocidade é $\\ell$ vezes a taxa de variação do ângulo. Derivando de novo, a aceleração é $\\ell$ vezes a segunda derivada de $\\theta$.",
          elements: ["s4-der"],
        },
      ],
      teacherNotes: "Se o aluno não conhece derivadas, apresente d/dt como 'taxa de variação no tempo' e mostre que, se x é sempre ℓ vezes θ, então x varia ℓ vezes mais rápido que θ.",
      studentQuestions: [
        { question: "Por que precisa ser em radianos?", answer: "Porque a fórmula do arco, x = ℓθ, só vale com θ em radianos — é justamente assim que o radiano é definido." },
      ],
      scratchpads: [
        pad("s4-r1", "Por que derivar duas vezes dá $a = \\ell\\,\\ddot\\theta$?", "A etapa usa, sem demonstrar, que a derivada de (constante × função) é a constante × a derivada.", {
          anchor: "s4-der",
          elements: [
            T("s4-r1-q", "Queremos mostrar: se $x = \\ell\\,\\theta$ e $\\ell$ é constante, então $v = \\ell\\,\\dot\\theta$ e $a = \\ell\\,\\ddot\\theta$."),
            TAB("s4-r1-t", ["$t$ (s)", "$\\theta$ (rad)", "$x = 2\\theta$ (m)"], [
              ["$0{,}0$", "$0{,}10$", "$0{,}20$"],
              ["$0{,}1$", "$0{,}13$", "$0{,}26$"],
              ["$0{,}2$", "$0{,}15$", "$0{,}30$"],
            ], "exemplo com $\\ell = 2\\,\\text{m}$"),
            T("s4-r1-o", "Em cada intervalo, $\\Delta x = 2\\,\\Delta\\theta$: o arco varia sempre $\\ell$ vezes mais que o ângulo.", "note", "intermediate"),
            DER("s4-r1-d", [
              ["v = \\lim_{\\Delta t\\to 0}\\frac{\\Delta x}{\\Delta t}", "none", "definição de velocidade instantânea"],
              ["v = \\lim_{\\Delta t\\to 0}\\frac{\\ell\\,\\Delta\\theta}{\\Delta t}", "equals", "$\\Delta x = \\ell\\theta_2 - \\ell\\theta_1 = \\ell\\,\\Delta\\theta$"],
              ["v = \\ell\\,\\lim_{\\Delta t\\to 0}\\frac{\\Delta\\theta}{\\Delta t} = \\ell\\,\\dot\\theta", "equals", "$\\ell$ não depende de $\\Delta t$: sai do limite", "intermediate"],
              ["a = \\lim_{\\Delta t\\to 0}\\frac{\\Delta v}{\\Delta t} = \\ell\\,\\lim_{\\Delta t\\to 0}\\frac{\\Delta\\dot\\theta}{\\Delta t} = \\ell\\,\\ddot\\theta", "implies", "o mesmo argumento, aplicado a $v = \\ell\\dot\\theta$", "result"],
            ]),
          ],
          say: [
            ["Vamos justificar a passagem de $x = \\ell\\theta$ para a aceleração. A afirmação é simples: se o arco é sempre $\\ell$ vezes o ângulo, então ele também muda $\\ell$ vezes mais depressa — e a mudança da mudança também.", ["s4-r1-q"]],
            ["Primeiro com números, para você acreditar. Com um fio de $2\\,\\text{m}$, o ângulo vai de $0{,}10$ para $0{,}13$ radiano em um décimo de segundo, e o arco vai de $0{,}20$ para $0{,}26$ metro.", ["s4-r1-t"]],
            ["Repare: o ângulo aumentou $0{,}03$, o arco aumentou $0{,}06$ — o dobro. E no intervalo seguinte, $0{,}02$ contra $0{,}04$: de novo o dobro. Isso acontece sempre, porque $\\ell$ é o mesmo nos dois instantes.", ["s4-r1-o"]],
            ["Agora a prova. A velocidade é o limite de $\\Delta x$ sobre $\\Delta t$ quando o intervalo fica pequeno. Como $\\Delta x = \\ell\\,\\Delta\\theta$, o $\\ell$ aparece multiplicando. E como $\\ell$ não depende do intervalo de tempo, ele pode sair do limite: o que sobra é a taxa de variação do ângulo, $\\dot\\theta$. A aceleração é o mesmo raciocínio aplicado à velocidade, que já é $\\ell$ vezes $\\dot\\theta$: sai $a = \\ell\\,\\ddot\\theta$.", ["s4-r1-d"]],
          ],
          questions: [
            ["E se o fio esticasse durante o movimento?", "Aí $\\ell$ dependeria do tempo e não poderia sair do limite; a aceleração teria termos extras. Por isso a hipótese de fio inextensível é importante."],
            ["O que significam os pontinhos em $\\dot\\theta$ e $\\ddot\\theta$?", "São a notação de Newton para derivadas em relação ao tempo: um ponto é a taxa de variação ($d\\theta/dt$), dois pontos é a taxa de variação da taxa ($d^2\\theta/dt^2$)."],
          ],
          subpads: [
            pad("s4-r1a", "O que é a taxa instantânea $\\dot\\theta$?", "A demonstração usa o limite de $\\Delta\\theta/\\Delta t$ sem explicar o que ele representa.", {
              anchor: "s4-r1-d",
              elements: [
                GRAPH("s4-r1a-g", {
                  caption: "$\\theta(t)$ e retas secantes cada vez mais curtas",
                  x: [0, 1.6], y: [-0.25, 0.25], xLabel: "$t$", yLabel: "$\\theta$", aspect: "wide", width: "md",
                  fns: [{ expr: "0.2*cos(3*x)", ink: "variable", domain: [0, 1.6] }],
                  pts: [{ x: 0.3, y: 0.1243, label: "$t$", ink: "ink" }, { x: 0.7, y: -0.101, label: "", ink: "gray" }, { x: 0.45, y: 0.0438, label: "", ink: "gray" }],
                  segs: [
                    { from: [0.3, 0.1243], to: [0.7, -0.101], ink: "gray", dashed: true },
                    { from: [0.3, 0.1243], to: [0.45, 0.0438], ink: "intermediate" },
                    { from: [0.15, 0.1948], to: [0.5, 0.0303], ink: "result", label: "tangente" },
                  ],
                }),
                DER("s4-r1a-d", [
                  ["\\frac{\\Delta\\theta}{\\Delta t}", "none", "taxa média: inclinação da secante"],
                  ["\\dot\\theta = \\lim_{\\Delta t\\to 0}\\frac{\\Delta\\theta}{\\Delta t}", "implies", "intervalo cada vez menor: inclinação da tangente", "result"],
                ]),
              ],
              say: [
                ["No gráfico do ângulo pelo tempo, $\\Delta\\theta/\\Delta t$ é a inclinação de uma reta que liga dois pontos da curva — a secante tracejada. Se aproximo o segundo ponto do primeiro, a secante gira e encosta na curva.", ["s4-r1a-g"]],
                ["No limite, a secante vira a reta tangente, e a sua inclinação é a taxa instantânea, $\\dot\\theta$: quantos radianos por segundo o ângulo está variando exatamente naquele instante. É a mesma ideia do velocímetro do carro.", ["s4-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    },
    {
      id: "s5",
      kind: "concepts",
      title: "A aproximação de pequenos ângulos",
      goal: "Justificar numérica e graficamente que sen θ ≈ θ para θ pequeno.",
      newPage: false,
      board: [
        { id: "s5-eq", type: "equation", latex: "\\theta \\text{ pequeno} \\;\\Rightarrow\\; \\sin\\theta \\approx \\theta", ink: "ink", size: "lg", align: "left", label: "", marks: [] },
        {
          id: "s5-row",
          type: "row",
          columns: [
            {
              weight: 1,
              elements: [
                {
                  id: "s5-tab",
                  type: "table",
                  caption: "$\\theta$ em radianos",
                  headers: ["$\\theta$", "$\\sin\\theta$", "erro"],
                  rows: [
                    ["$0{,}05$", "$0{,}0500$", "$0{,}04\\%$"],
                    ["$0{,}10$", "$0{,}0998$", "$0{,}17\\%$"],
                    ["$0{,}20$", "$0{,}1987$", "$0{,}67\\%$"],
                    ["$0{,}50$", "$0{,}4794$", "$4{,}3\\%$"],
                  ],
                  ink: "ink",
                  highlightRow: 1,
                },
              ],
            },
            {
              weight: 1,
              elements: [
                {
                  id: "s5-graph",
                  type: "graph",
                  caption: "",
                  xRange: [-1.8, 1.8],
                  yRange: [-1.6, 1.6],
                  xLabel: "$\\theta$",
                  yLabel: "",
                  grid: true,
                  aspect: "square",
                  width: "lg",
                  functions: [
                    { expr: "x", ink: "orange", label: "$y=\\theta$", domain: [-1.5, 1.5], dashed: true },
                    { expr: "sin(x)", ink: "blue", label: "$y=\\sin\\theta$", domain: [-1.8, 1.8], dashed: false },
                  ],
                  points: [],
                  segments: [],
                },
              ],
            },
          ],
        },
      ],
      script: [
        {
          text: "Agora vem o passo que torna o problema solúvel de forma simples. Para ângulos pequenos, o seno do ângulo é praticamente igual ao próprio ângulo — de novo, em radianos.",
          elements: ["s5-eq"],
        },
        {
          text: "Veja os números: para $\\theta = 0{,}10$ rad, que é cerca de $6^\\circ$, o seno vale $0{,}0998$. O erro é menor que $0{,}2\\%$! Mesmo em $0{,}20$ rad, uns $11^\\circ$, o erro não chega a $1\\%$. Só começa a pesar lá pelos $0{,}5$ rad.",
          elements: ["s5-tab"],
        },
        {
          text: "No gráfico dá para ver o porquê: perto da origem, a curva do seno, em azul, praticamente encosta na reta $y = \\theta$, tracejada. A reta é tangente à curva na origem.",
          elements: ["s5-graph"],
        },
      ],
      teacherNotes: "Quem já viu séries de Taylor pode ver sin θ = θ − θ³/6 + ..., o que mostra que o erro relativo é cerca de θ²/6.",
      studentQuestions: [{ question: "E se o ângulo for grande?", answer: "Aí o movimento ainda é periódico, mas não é mais um MHS, e o período aumenta um pouco com a amplitude." }],
      scratchpads: [
        pad("s5-r1", "Por que $\\sin\\theta \\approx \\theta$ para $\\theta$ pequeno?", "A aproximação é mostrada só com números e com o gráfico; falta a prova geométrica de que $\\sin\\theta/\\theta \\to 1$.", {
          anchor: "s5-eq",
          elements: [
            T("s5-r1-q", "Queremos mostrar: $\\dfrac{\\sin\\theta}{\\theta} \\to 1$ quando $\\theta \\to 0$, com $\\theta$ em radianos."),
            DIAG("s5-r1-f", [-0.2, 1.55], [-0.25, 1.35], [
              arc([0, 0], 1, 0, 90, "gray"),
              sg([0, 0], [1.25, 0]),
              sg([0, 0], [1, 1.192]),
              sg([0.643, 0], [0.643, 0.766], "data", "none", "$\\sin\\theta$", false, "bold"),
              sg([1, 0], [1, 1.192], "result", "none", "$\\tan\\theta$", false, "bold"),
              arc([0, 0], 1, 0, 50, "variable", "none", "$\\theta$"),
              ang([0, 0], [1, 0], [0.643, 0.766], 0.2),
              pt([0.643, 0.766], "ink", "$P$"),
              lbl([-0.05, -0.05], "$O$", "ink", "below", "sm"),
              lbl([1, -0.05], "$A$", "ink", "below", "sm"),
            ], "md", "círculo de raio $1$"),
            T("s5-r1-a", "Três regiões encaixadas, de áreas crescentes: triângulo $OAP$ ⊂ setor $OAP$ ⊂ triângulo $OAT$."),
            DER("s5-r1-d", [
              ["\\frac{\\sin\\theta}{2} < \\frac{\\theta}{2} < \\frac{\\tan\\theta}{2}", "none", "áreas: base $1$ × altura ÷ 2; setor = $\\theta/2$"],
              ["\\sin\\theta < \\theta < \\frac{\\sin\\theta}{\\cos\\theta}", "implies", "multipliquei por $2$; $\\tan\\theta = \\sin\\theta/\\cos\\theta$"],
              ["1 < \\frac{\\theta}{\\sin\\theta} < \\frac{1}{\\cos\\theta}", "implies", "dividi por $\\sin\\theta > 0$"],
              ["\\cos\\theta < \\frac{\\sin\\theta}{\\theta} < 1", "implies", "inverti (as desigualdades se invertem)", "intermediate"],
              ["\\theta \\to 0:\\;\\; \\cos\\theta \\to 1 \\;\\Rightarrow\\; \\frac{\\sin\\theta}{\\theta} \\to 1", "therefore", "espremido entre $\\cos\\theta$ e $1$", "result"],
            ]),
            T("s5-r1-c", "Conferindo com $\\theta = 0{,}1$: $\\cos 0{,}1 = 0{,}995 < \\dfrac{0{,}0998}{0{,}1} = 0{,}998 < 1$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A tabela e o gráfico sugerem que o seno de um ângulo pequeno é quase o próprio ângulo. Mas sugerir não é provar. Vamos mostrar que a razão $\\sin\\theta/\\theta$ vai exatamente para $1$.", ["s5-r1-q"]],
            ["Num círculo de raio $1$, marco o ângulo $\\theta$. Aparecem três medidas: a altura do ponto $P$, que é $\\sin\\theta$; o arco de $A$ até $P$, que mede $\\theta$ — porque em radianos o arco é raio vezes ângulo e o raio é $1$; e o segmento tangente em $A$, que mede $\\tan\\theta$.", ["s5-r1-f"]],
            ["Agora olhe as áreas. O triângulo $OAP$ cabe dentro do setor circular, que cabe dentro do triângulo maior $OAT$. Então as áreas estão em ordem crescente.", ["s5-r1-a"]],
            ["O triângulo pequeno tem base $1$ e altura $\\sin\\theta$: área $\\sin\\theta/2$. O setor tem área $\\theta/2$. O triângulo grande, base $1$ e altura $\\tan\\theta$. Multiplico tudo por $2$ e divido por $\\sin\\theta$, que é positivo, então as desigualdades se mantêm. Invertendo as frações, elas trocam de sentido, e fica: $\\cos\\theta < \\sin\\theta/\\theta < 1$. Quando $\\theta$ vai a zero, o cosseno vai a $1$, e a razão fica espremida entre duas coisas que valem $1$. Não tem para onde fugir: ela também vai a $1$.", ["s5-r1-d"]],
            ["E os números confirmam: para $0{,}1$ radiano, a razão vale $0{,}998$, entre $0{,}995$ e $1$. Por isso, para ângulos pequenos, podemos trocar $\\sin\\theta$ por $\\theta$ com erro muito pequeno.", ["s5-r1-c"]],
          ],
          questions: [
            ["Por que precisa ser em radianos?", "Porque a área do setor só vale $\\theta/2$ (e o arco só vale $\\theta$) com o ângulo em radianos. Em graus, $\\sin 5^\\circ = 0{,}087$, muito diferente de $5$."],
            ["Até que ângulo a aproximação é boa?", "O erro relativo é cerca de $\\theta^2/6$: abaixo de $1\\%$ até uns $0{,}24\\,\\text{rad}$ ($\\approx 14^\\circ$)."],
          ],
          subpads: [
            pad("s5-r1b", "Por que a área do setor é $\\dfrac{\\theta}{2}$?", "A demonstração usa a área do setor circular sem dedução.", {
              anchor: "s5-r1-d",
              elements: [
                DER("s5-r1b-d", [
                  ["\\text{volta completa: } 2\\pi \\text{ rad} \\;\\leftrightarrow\\; \\text{área } \\pi r^2 = \\pi", "none", "círculo de raio $1$"],
                  ["\\text{setor de ângulo } \\theta: \\; \\frac{\\theta}{2\\pi}\\cdot\\pi", "implies", "a área é proporcional ao ângulo"],
                  ["A_{\\text{setor}} = \\frac{\\theta}{2}", "equals", "", "result"],
                ]),
                T("s5-r1b-c", "Conferindo: meia volta, $\\theta = \\pi$, dá $\\pi/2$ — metade da área do círculo ✓", "note", "intermediate"),
              ],
              say: [
                ["O círculo inteiro de raio $1$ tem área $\\pi$ e corresponde a uma volta, $2\\pi$ radianos. Um setor é uma fatia de pizza: se o ângulo é uma fração da volta, a área é a mesma fração da pizza. Então a área é $\\theta/(2\\pi)$ vezes $\\pi$, ou seja, $\\theta/2$.", ["s5-r1b-d"]],
                ["Teste rápido: meia volta é $\\pi$ radianos, e a fórmula dá $\\pi/2$, metade do círculo. Faz sentido.", ["s5-r1b-c"]],
              ],
            }),
          ],
        }),
      ],
    },
    {
      id: "s6",
      kind: "solution",
      title: "Chegando à equação do MHS",
      goal: "Combinar os resultados e reconhecer a equação do movimento harmônico simples.",
      newPage: false,
      board: [
        {
          id: "s6-der",
          type: "derivation",
          layout: "horizontal",
          size: "lg",
          lines: [
            { latex: "-mg\\,\\theta = m\\ell\\,\\dfrac{d^2\\theta}{dt^2}", ink: "ink", connector: "none", annotation: "" },
            { latex: "\\dfrac{d^2\\theta}{dt^2} + \\dfrac{g}{\\ell}\\,\\theta = 0", ink: "ink", connector: "implies", annotation: "" },
          ],
        },
        { id: "s6-res", type: "result", label: "Equação do MHS", latex: "\\ddot{\\theta} + \\omega^2\\,\\theta = 0", text: "", ink: "result" },
        { id: "s6-con", type: "connector", from: "s3-eq", to: "s6-der", ink: "red", style: "bracket", label: "" },
      ],
      script: [
        {
          text: "Vamos juntar tudo. Na equação (1), troco $\\sin\\theta$ por $\\theta$ e a aceleração $a$ por $\\ell\\,d^2\\theta/dt^2$. A massa aparece dos dois lados, então dividimos tudo por $m$ — ela não é zero, claro. Depois dividimos por $\\ell$ e passamos tudo para o mesmo lado.",
          elements: ["s6-der"],
        },
        {
          text: "Essa é exatamente a forma da equação do movimento harmônico simples, com $\\omega^2 = g/\\ell$. Os dois pontinhos em cima do $\\theta$ são só uma forma curta de escrever a segunda derivada no tempo.",
          elements: ["s6-res"],
        },
        {
          text: "E repare nesta seta: ela liga a segunda lei de Newton, lá de cima, ao resultado final. Foi dela que tudo saiu.",
          elements: ["s6-con"],
        },
      ],
      teacherNotes: "Destaque que a massa se cancelou: o movimento não depende de m.",
      studentQuestions: [{ question: "Por que chamar g/ℓ de ω²?", answer: "Porque g/ℓ é positivo, e escrever como um quadrado deixa a solução na forma cos(ωt), com ω sendo a frequência angular." }],
    },
    {
      id: "s7",
      kind: "conclusion",
      title: "Frequência e período",
      goal: "Obter as relações finais do pêndulo simples.",
      newPage: false,
      board: [
        { id: "s7-sol", type: "equation", latex: "\\theta(t) = \\theta_0\\cos(\\omega t + \\varphi)", ink: "ink", size: "md", align: "left", label: "", marks: [] },
        {
          id: "s7-list",
          type: "list",
          style: "bullet",
          ink: "variable",
          items: ["$\\omega^2 = \\dfrac{g}{\\ell}$", "$T_0 = \\dfrac{2\\pi}{\\omega} = 2\\pi\\sqrt{\\dfrac{\\ell}{g}}$", "$\\ell = \\dfrac{g}{\\pi^2}\\cdot\\dfrac{T_0^2}{4}$"],
        },
        { id: "s7-note", type: "note", tone: "remember", title: "Repare", content: "O período não depende da massa $m$ nem da amplitude $\\theta_0$ (desde que $\\theta_0$ seja pequeno)." },
      ],
      script: [
        {
          text: "A equação do MHS tem como solução uma função cosseno: o ângulo oscila entre $+\\theta_0$ e $-\\theta_0$. Você pode conferir derivando duas vezes.",
          elements: ["s7-sol"],
        },
        {
          text: "Daí saem as três relações que você vai usar nos exercícios: $\\omega^2 = g/\\ell$; o período, que é o tempo de uma oscilação completa, $T_0 = 2\\pi/\\omega = 2\\pi\\sqrt{\\ell/g}$; e, isolando $\\ell$, a fórmula para descobrir o comprimento a partir do período.",
          elements: ["s7-list"],
        },
        {
          text: "E a grande lição: o período só depende de $\\ell$ e de $g$. Uma massa pesada e uma leve, com o mesmo fio, oscilam no mesmo ritmo.",
          elements: ["s7-note"],
        },
      ],
      teacherNotes: "",
      studentQuestions: [],
    },
    {
      id: "s8",
      kind: "verification",
      title: "Verificação: unidades e um exemplo numérico",
      goal: "Conferir a fórmula do período por análise dimensional e com números reais.",
      newPage: true,
      board: [
        {
          id: "s8-dim",
          type: "derivation",
          layout: "vertical",
          size: "md",
          lines: [
            { latex: "\\left[\\sqrt{\\dfrac{\\ell}{g}}\\right] = \\sqrt{\\dfrac{\\text{m}}{\\text{m/s}^2}}", ink: "intermediate", connector: "none", annotation: "" },
            { latex: "= \\sqrt{\\text{s}^2} = \\text{s}", ink: "intermediate", connector: "equals", annotation: "unidade de tempo ✓" },
          ],
        },
        {
          id: "s8-num",
          type: "derivation",
          layout: "vertical",
          size: "md",
          lines: [
            { latex: "\\ell = 1{,}00\\,\\text{m},\\quad g = 9{,}8\\,\\text{m/s}^2", ink: "data", connector: "none", annotation: "exemplo" },
            { latex: "T_0 = 2\\pi\\sqrt{\\dfrac{1{,}00}{9{,}8}} \\approx 2\\pi\\cdot 0{,}319", ink: "ink", connector: "none", annotation: "" },
          ],
        },
        { id: "s8-res", type: "result", label: "Resultado", latex: "T_0 \\approx 2{,}0\\,\\text{s}", text: "", ink: "result" },
      ],
      script: [
        {
          text: "Antes de confiar numa fórmula, sempre confira as unidades. Dentro da raiz temos metro dividido por metro por segundo ao quadrado. Os metros se cancelam e sobra segundo ao quadrado. Tirando a raiz: segundos. Um período tem que ser um tempo — então a fórmula está coerente.",
          elements: ["s8-dim"],
        },
        {
          text: "Agora um exemplo: um pêndulo de um metro, com $g = 9{,}8$. A raiz de $1/9{,}8$ dá aproximadamente $0{,}319$; multiplicando por $2\\pi$...",
          elements: ["s8-num"],
        },
        {
          text: "...chegamos a cerca de dois segundos. Um segundo para ir e um para voltar. Inclusive, esse é o famoso pêndulo que 'bate o segundo', usado em relógios antigos.",
          elements: ["s8-res"],
        },
      ],
      teacherNotes: "Se houver tempo, proponha medir o período com um fio e um celular e comparar com a fórmula.",
      studentQuestions: [],
    },
  ],
};
