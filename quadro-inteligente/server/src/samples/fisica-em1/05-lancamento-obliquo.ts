/**
 * Física · 1º ano EM — Aula 5: vetores e lançamento oblíquo.
 * Decomposição de vetores, princípio da independência dos movimentos
 * (Galileu), tempo de voo, alcance, altura máxima e o ângulo de 45°.
 * BNCC: EM13CNT204 (movimentos de objetos na Terra).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, ball, curve, DER, DIAG, EQ, ground, lbl, LIST, NOTE, pad, poly, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

/** Trajetória do problema: x = 10√3·t, y = 10t − 5t², para t = 0…2 s. */
const TRAJ: [number, number][] = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((t) => [+(17.32 * t).toFixed(2), +(10 * t - 5 * t * t).toFixed(3)]);

export const F1_OBLIQUO: LessonContentInput = {
  plan: {
    title: "Lançamento oblíquo: decompor para resolver",
    statement:
      "Uma bola é chutada a partir do chão com velocidade de $20\\,\\text{m/s}$, numa direção que forma $30^\\circ$ com a horizontal. Despreze a resistência do ar e use $g = 10\\,\\text{m/s}^2$, $\\sin 30^\\circ = 0{,}5$ e $\\cos 30^\\circ = \\frac{\\sqrt 3}{2} \\approx 0{,}866$. Determine: (a) as componentes horizontal e vertical da velocidade inicial; (b) o tempo de voo; (c) o alcance horizontal; (d) a altura máxima.",
    subject: "Física",
    topic: "Cinemática vetorial — lançamento oblíquo",
    subtopics: ["Grandezas vetoriais", "Decomposição de vetores", "Princípio da independência dos movimentos", "Tempo de voo", "Alcance e altura máxima", "Ângulo de alcance máximo"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Decompor a velocidade inicial em componentes, tratar o lançamento oblíquo como a composição de um MU horizontal com um MUV vertical e deduzir o alcance $A = \\frac{v_0^2 \\sin 2\\theta}{g}$ (BNCC EM13CNT204).",
    prerequisites: ["Queda livre e lançamento vertical", "Movimento uniforme", "Seno e cosseno no triângulo retângulo", "Teorema de Pitágoras"],
    finalAnswer: "(a) $v_{0x} = 10\\sqrt3 \\approx 17{,}3\\,\\text{m/s}$ e $v_{0y} = 10\\,\\text{m/s}$. (b) $2{,}0\\,\\text{s}$. (c) $A \\approx 34{,}6\\,\\text{m}$. (d) $H = 5{,}0\\,\\text{m}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Usar $v_0 = 20\\,\\text{m/s}$ inteiro nas equações horizontal e vertical.",
        why: "O aluno não percebe que cada direção \"enxerga\" só a sua componente.",
        correction: "Na horizontal entra $v_{0x} = v_0\\cos\\theta$; na vertical, $v_{0y} = v_0 \\sin\\theta$.",
        stepId: "s2",
      },
      {
        mistake: "Afirmar que a velocidade é nula no ponto mais alto da trajetória.",
        why: "Transfere-se o resultado do lançamento vertical sem adaptar.",
        correction: "No topo só a componente vertical se anula; a horizontal continua $v_x \\approx 17{,}3\\,\\text{m/s}$.",
        stepId: "s4",
      },
      {
        mistake: "Pensar que a velocidade horizontal diminui ao longo do voo.",
        why: "Intuição de que \"a bola vai perdendo força\".",
        correction: "Sem ar, nenhuma força age na horizontal: a componente horizontal da velocidade é constante (MU).",
        stepId: "s3",
      },
    ],
    siblingProblem: {
      statement:
        "Um projétil é lançado do chão com $30\\,\\text{m/s}$ a $45^\\circ$ da horizontal ($g = 10\\,\\text{m/s}^2$, $\\sin 45^\\circ = \\cos 45^\\circ \\approx 0{,}71$, sem resistência do ar). Calcule o alcance, a altura máxima e o tempo de voo.",
      data: ["$v_0 = 30\\,\\text{m/s}$", "$\\theta = 45^\\circ$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "Com $45^\\circ$, $\\sin 2\\theta = 1$: use a fórmula do alcance.",
      answer: "$A = \\frac{30^2 \\cdot 1}{10} = 90\\,\\text{m}$; $v_{0y} \\approx 21{,}2\\,\\text{m/s}$, $H = \\frac{v_{0y}^2}{2g} \\approx 22{,}5\\,\\text{m}$; $t = \\frac{2v_{0y}}{g} \\approx 4{,}2\\,\\text{s}$.",
    },
  },
  steps: [
    step("s1", "introduction", "O chute e a trajetória", "Visualizar o problema e as grandezas pedidas.", [
      T("s1-t", "Lançamento oblíquo", "title"),
      DIAG("s1-fig", [-3, 38], [-3.4, 8.2], [
        ground([-2, 0], [37.5, 0], "below"),
        curve(TRAJ, "variable", true, "end"),
        vc([0, 0], [4.33 * 1.6, 2.5 * 1.6], "data", "$\\vec v_0$"),
        ang([0, 0], [1, 0], [4.33, 2.5], 2.6, "$30^\\circ$"),
        sg([17.32, 0], [17.32, 5], "gray", "both", "$H$", true, "thin"),
        sg([0, -1.8], [34.64, -1.8], "red", "both", "", false, "thin"),
        lbl([17.32, -2.1], "alcance $A$", "red", "below", "sm"),
        ball([34.64, 0.35], 0.35, "data"),
      ], "full", "a bola sai do chão a $30^\\circ$ e volta ao chão"),
      LIST("s1-dados", ["$v_0 = 20\\,\\text{m/s}$, $\\theta = 30^\\circ$", "$g = 10\\,\\text{m/s}^2$, sem resistência do ar", "pedidos: componentes, tempo de voo, alcance $A$ e altura máxima $H$"], "bullet", "data"),
    ], [
      ["Até aqui os movimentos eram em linha reta. Agora a bola sai inclinada e descreve uma curva — uma parábola. Parece mais difícil, mas vamos ver que é só a combinação de dois movimentos que já conhecemos.", ["s1-t"]],
      ["No desenho, a velocidade inicial é uma seta inclinada $30^\\circ$ acima da horizontal. A bola sobe até uma altura máxima $H$ e volta ao chão a uma distância $A$, o alcance.", ["s1-fig"]],
      ["Dados: $20\\,\\text{m/s}$ a $30^\\circ$, gravidade $10$, sem ar. Queremos as componentes da velocidade, o tempo de voo, o alcance e a altura máxima.", ["s1-dados"]],
    ]),
    step("s2", "concepts", "Item (a): decompondo o vetor velocidade", "Projetar a velocidade inicial nas direções horizontal e vertical.", [
      ROW("s2-row",
        [DIAG("s2-fig", [-0.6, 5.2], [-0.8, 3.4], [
          vc([0, 0], [4.33, 2.5], "data", "$v_0 = 20$"),
          vc([0, 0], [4.33, 0], "intermediate", "$v_{0x}$"),
          vc([0, 0], [0, 2.5], "intermediate", "$v_{0y}$"),
          sg([4.33, 0], [4.33, 2.5], "gray", "none", "", true, "thin"),
          sg([0, 2.5], [4.33, 2.5], "gray", "none", "", true, "thin"),
          ang([0, 0], [1, 0], [4.33, 2.5], 1.2, "$30^\\circ$"),
          ang([4.33, 0], [0, 0], [4.33, 2.5], 0.35, "", "ink", true),
        ], "md", "o vetor é a soma das componentes")],
        [DER("s2-d", [
          ["v_{0x} = v_0\\cos\\theta = 20\\cdot\\tfrac{\\sqrt3}{2} = 10\\sqrt3", "none", "cateto adjacente", "intermediate"],
          ["v_{0x} \\approx 17{,}3\\,\\text{m/s}", "implies", "", "intermediate"],
          ["v_{0y} = v_0\\sin\\theta = 20 \\cdot 0{,}5 = 10\\,\\text{m/s}", "none", "cateto oposto", "intermediate"],
        ])],
      ),
      RES("s2-r", "Item (a)", "v_{0x} \\approx 17{,}3\\,\\text{m/s} \\qquad v_{0y} = 10\\,\\text{m/s}"),
    ], [
      ["Velocidade é uma grandeza vetorial: tem módulo, direção e sentido. E todo vetor inclinado pode ser trocado por dois vetores perpendiculares — um horizontal e um vertical — que somados dão o original. São as componentes. O vetor de $20\\,\\text{m/s}$ é a diagonal do retângulo formado por elas.", ["s2-fig"]],
      ["O triângulo retângulo dá as contas: a componente horizontal é o cateto adjacente ao ângulo, $v_0 \\cos\\theta$; a vertical é o cateto oposto, $v_0 \\sin\\theta$. Com os números: $10\\sqrt3$, cerca de $17{,}3$, na horizontal; e exatamente $10$ na vertical.", ["s2-d"]],
      ["Resposta do item (a).", ["s2-r"]],
    ], {
      notes: "Peça que verifiquem por Pitágoras que as componentes recompõem os 20 m/s.",
      pads: [
        pad("s2-r1", "Por que $v_{0x} = v_0\\cos\\theta$ e $v_{0y} = v_0\\sin\\theta$?", "A decomposição usa seno e cosseno sem relembrar suas definições.", {
          anchor: "s2-d",
          elements: [
            T("s2-r1-q", "Queremos mostrar: as componentes são os catetos do triângulo cuja hipotenusa é o vetor."),
            DER("s2-r1-d", [
              ["\\cos\\theta = \\dfrac{\\text{cateto adjacente}}{\\text{hipotenusa}} = \\dfrac{v_{0x}}{v_0}", "none", "definição de cosseno"],
              ["v_{0x} = v_0\\cos\\theta", "implies", "multipliquei por $v_0$", "intermediate"],
              ["\\sin\\theta = \\dfrac{\\text{cateto oposto}}{\\text{hipotenusa}} = \\dfrac{v_{0y}}{v_0} \\Rightarrow v_{0y} = v_0\\sin\\theta", "none", "definição de seno", "intermediate"],
            ]),
            DER("s2-r1-c", [
              ["v_{0x}^2 + v_{0y}^2 = (10\\sqrt3)^2 + 10^2 = 300 + 100 = 400", "none", "Pitágoras", "data"],
              ["\\sqrt{400} = 20 = v_0 \\;\\checkmark", "implies", "as componentes recompõem o vetor", "result"],
            ]),
          ],
          say: [
            ["A ideia é simples: o vetor velocidade é a hipotenusa de um triângulo retângulo, e as componentes são os catetos.", ["s2-r1-q"]],
            ["O cosseno de um ângulo é, por definição, o cateto adjacente dividido pela hipotenusa. O cateto adjacente ao ângulo de $30^\\circ$ é a componente horizontal. Multiplicando os dois lados por $v_0$, sai $v_{0x} = v_0 \\cos\\theta$. Com o seno, cateto oposto sobre hipotenusa, sai a vertical.", ["s2-r1-d"]],
            ["E a prova de que nada se perdeu: pelo Teorema de Pitágoras, a soma dos quadrados dos catetos é $300 + 100 = 400$, cuja raiz é $20$. As componentes reconstroem exatamente a velocidade original.", ["s2-r1-c"]],
          ],
          questions: [["Qual componente leva o cosseno?", "A que é adjacente (encostada) ao ângulo dado. Se o ângulo fosse medido a partir da vertical, os papéis de seno e cosseno se inverteriam."]],
          subpads: [
            pad("s2-r1a", "Por que $\\sin 30^\\circ = \\tfrac12$ e $\\cos 30^\\circ = \\tfrac{\\sqrt3}{2}$?", "Os valores notáveis são usados sem dedução.", {
              anchor: "s2-r1-d",
              elements: [
                DIAG("s2-r1a-f", [-1.4, 1.4], [-0.3, 2.0], [
                  poly([[-1, 0], [1, 0], [0, 1.732]], "ink"),
                  sg([0, 0], [0, 1.732], "intermediate", "none", "$\\sqrt3$", true),
                  ang([0, 1.732], [0, 0], [1, 0], 0.45, "$30^\\circ$"),
                  ang([0, 0], [1, 0], [0, 1.732], 0.15, "", "ink", true),
                  lbl([0.5, -0.05], "$1$", "data", "below", "sm"),
                  lbl([0.62, 0.95], "$2$", "data", "right", "sm"),
                ], "sm", "triângulo equilátero de lado $2$, cortado ao meio"),
                DER("s2-r1a-d", [
                  ["h^2 + 1^2 = 2^2 \\Rightarrow h = \\sqrt3", "none", "Pitágoras na metade"],
                  ["\\sin 30^\\circ = \\dfrac{1}{2} \\qquad \\cos 30^\\circ = \\dfrac{\\sqrt3}{2}", "implies", "oposto e adjacente ao ângulo de $30^\\circ$", "result"],
                ]),
              ],
              say: [
                ["Pegue um triângulo equilátero de lado $2$: todos os ângulos valem $60^\\circ$. A altura o divide em dois triângulos retângulos; lá em cima, o ângulo de $60^\\circ$ fica dividido em dois de $30^\\circ$, e a base em dois pedaços de $1$.", ["s2-r1a-f"]],
                ["Por Pitágoras, a altura é $\\sqrt3$. No ângulo de $30^\\circ$, o cateto oposto é $1$ e a hipotenusa é $2$: seno vale meio. O adjacente é a altura, $\\sqrt3$: cosseno vale $\\sqrt3/2$, cerca de $0{,}866$.", ["s2-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s3", "concepts", "Dois movimentos independentes", "Compor um MU horizontal com um lançamento vertical.", [
      NOTE("s3-def", "definition", "Princípio da independência (Galileu)", "Os movimentos horizontal e vertical acontecem ao mesmo tempo, mas um não interfere no outro."),
      ROW("s3-row",
        [T("s3-h", "Horizontal: nenhuma força → MU", "subtitle", "data"), EQ("s3-x", "x = v_{0x}\\,t \\approx 17{,}3\\,t", "data", "md")],
        [T("s3-v", "Vertical: só o peso → MUV ($a = -g$)", "subtitle", "variable"), EQ("s3-y", "y = v_{0y}\\,t - \\dfrac{g t^2}{2} = 10t - 5t^2", "variable", "md")],
      ),
    ], [
      ["Agora a grande ideia, de novo de Galileu: o movimento inclinado é a soma de dois movimentos simultâneos e independentes — um na horizontal e outro na vertical.", ["s3-def"]],
      ["Na horizontal, sem ar, nenhuma força age sobre a bola. Então nada muda a velocidade horizontal: é um movimento uniforme, $x = v_{0x} t$.", ["s3-h", "s3-x"]],
      ["Na vertical, age só o peso: é o lançamento vertical da aula passada, com velocidade inicial $10\\,\\text{m/s}$. A bola sobe e desce como se tivesse sido jogada reto para cima a $10\\,\\text{m/s}$ — enquanto, ao mesmo tempo, anda para o lado.", ["s3-v", "s3-y"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que a gravidade não atrapalha o movimento horizontal?", "O princípio da independência é enunciado; o aluno precisa ver evidência de que ele é verdadeiro.", {
          anchor: "s3-def",
          elements: [
            T("s3-r1-q", "Queremos mostrar: uma bola solta e outra lançada na horizontal, da mesma altura, chegam juntas ao chão."),
            DIAG("s3-r1-f", [-1.2, 6.4], [-3.9, 0.8], [
              ball([0, 0], 0.14, "data"),
              ...[1, 2, 3, 4].flatMap((k) => [
                sg([-0.4, -0.22 * k * k], [5.9, -0.22 * k * k], "gray", "none", "", true, "thin"),
                ball([0, -0.22 * k * k], 0.14, "data"),
                ball([1.3 * k, -0.22 * k * k], 0.14, "variable"),
              ]),
              lbl([-0.3, 0.3], "solta", "data", "left", "sm"),
              lbl([1.3, 0.1], "lançada →", "variable", "above", "sm"),
            ], "md", "fotos tiradas a intervalos iguais de tempo"),
            DER("s3-r1-d", [
              ["\\vec P \\text{ é vertical} \\Rightarrow F_x = 0 \\Rightarrow a_x = 0", "none", "sem força na horizontal, sem aceleração horizontal"],
              ["v_x = \\text{constante}", "implies", "espaçamento horizontal igual entre as fotos", "intermediate"],
              ["\\text{vertical: as duas têm } v_{0y} = 0 \\text{ e } a_y = -g", "none", "mesma queda, foto a foto", "intermediate"],
            ]),
            RES("s3-r1-r", "Conclusão", "", "As alturas são iguais em cada instante: o movimento horizontal não altera a queda, e a queda não altera o movimento horizontal."),
          ],
          say: [
            ["Este é um experimento que você pode fazer na mesa: empurre uma moeda para fora da borda enquanto deixa outra cair reto, no mesmo instante. Escute: as duas batem no chão ao mesmo tempo.", ["s3-r1-q"]],
            ["Na fotografia estroboscópica — várias fotos em intervalos iguais — fica claro. A bola azul é solta; a laranja é lançada para o lado. Em cada foto, as duas estão exatamente na mesma altura: as linhas tracejadas passam pelas duas. A laranja só está mais para a direita, e sempre o mesmo tanto a mais a cada foto.", ["s3-r1-f"]],
            ["O motivo: a única força é o peso, que é vertical. Não há força na horizontal, então não há aceleração horizontal, e a velocidade horizontal fica constante — por isso os passos para o lado são iguais. Na vertical, as duas começam com velocidade vertical zero e têm a mesma aceleração $g$: caem igualzinho.", ["s3-r1-d"]],
            ["É isso que o princípio da independência diz: dá para tratar cada direção separadamente.", ["s3-r1-r"]],
          ],
          questions: [["E se houvesse resistência do ar?", "O ar faz força contra o movimento nas duas direções, e elas deixam de ser independentes. O modelo sem ar é uma boa aproximação para objetos densos e velocidades baixas."]],
        }),
      ],
    }),
    step("s4", "solution", "Itens (b), (c) e (d)", "Calcular tempo de voo, alcance e altura máxima.", [
      DER("s4-b", [
        ["y = 0:\\; 10t - 5t^2 = 0 \\Rightarrow 5t\\,(2 - t) = 0", "none", "volta ao chão"],
        ["t_{\\text{voo}} = 2{,}0\\,\\text{s}", "implies", "a raiz $t = 0$ é o chute", "intermediate"],
      ]),
      DER("s4-c", [
        ["A = v_{0x}\\cdot t_{\\text{voo}} = 10\\sqrt3 \\cdot 2", "none", "MU horizontal durante o voo"],
        ["A = 20\\sqrt3 \\approx 34{,}6\\,\\text{m}", "implies", "", "intermediate"],
      ]),
      DER("s4-d", [
        ["H = \\dfrac{v_{0y}^2}{2g} = \\dfrac{10^2}{20} = 5{,}0\\,\\text{m}", "none", "só a componente vertical", "intermediate"],
      ]),
      RES("s4-r", "Itens (b), (c), (d)", "t_{\\text{voo}} = 2{,}0\\,\\text{s} \\quad A \\approx 34{,}6\\,\\text{m} \\quad H = 5{,}0\\,\\text{m}"),
    ], [
      ["Item (b): o tempo de voo é decidido pelo movimento vertical — a bola fica no ar enquanto não voltar a $y = 0$. Colocando $5t$ em evidência, as raízes são zero, o chute, e $2$ segundos, a chegada.", ["s4-b"]],
      ["Item (c): durante esses dois segundos, a bola anda na horizontal com velocidade constante de $10\\sqrt3$. Alcance: velocidade vezes tempo, $20\\sqrt3$, cerca de $34{,}6$ metros.", ["s4-c"]],
      ["Item (d): a altura máxima também é vertical: usa só os $10\\,\\text{m/s}$ verticais. $100$ sobre $20$: cinco metros.", ["s4-d"]],
      ["Respostas: dois segundos de voo, $34{,}6$ metros de alcance e cinco metros de altura. Repare: no topo, só a velocidade vertical é zero — a horizontal continua $17{,}3\\,\\text{m/s}$.", ["s4-r"]],
    ]),
    step("s5", "development", "Qual ângulo leva mais longe?", "Deduzir a fórmula do alcance e o ângulo de alcance máximo.", [
      DER("s5-d", [
        ["t_{\\text{voo}} = \\dfrac{2\\,v_0\\sin\\theta}{g}", "none", "das contas do item (b), em letras"],
        ["A = v_0\\cos\\theta \\cdot \\dfrac{2\\,v_0\\sin\\theta}{g} = \\dfrac{v_0^2\\,(2\\sin\\theta\\cos\\theta)}{g}", "implies", "$A = v_{0x}\\cdot t_{\\text{voo}}$"],
        ["A = \\dfrac{v_0^2\\,\\sin 2\\theta}{g}", "implies", "$2\\sin\\theta\\cos\\theta = \\sin 2\\theta$", "result"],
      ]),
      TAB("s5-t", ["$\\theta$", "$15^\\circ$", "$30^\\circ$", "$45^\\circ$", "$60^\\circ$", "$75^\\circ$"], [
        ["$\\sin 2\\theta$", "$0{,}50$", "$0{,}87$", "$1$", "$0{,}87$", "$0{,}50$"],
        ["$A$ (m) para $v_0 = 20$", "$20$", "$34{,}6$", "$40$", "$34{,}6$", "$20$"],
      ], "alcance máximo em $45^\\circ$; ângulos complementares empatam", -1),
    ], [
      ["Refazendo as contas com letras: o tempo de voo é $2v_0 \\sin\\theta / g$, e o alcance é a velocidade horizontal vezes esse tempo. Aparece $2\\sin\\theta\\cos\\theta$, que é o seno do ângulo dobrado. Fica $A = v_0^2 \\sin 2\\theta / g$.", ["s5-d"]],
      ["O seno vale no máximo $1$, quando $2\\theta = 90^\\circ$, ou seja, $\\theta = 45^\\circ$: é o ângulo que leva mais longe. E a tabela mostra uma curiosidade: $30^\\circ$ e $60^\\circ$ dão o mesmo alcance, assim como $15^\\circ$ e $75^\\circ$ — ângulos complementares empatam, porque têm o mesmo $\\sin 2\\theta$.", ["s5-t"]],
    ], {
      newPage: true,
      pads: [
        pad("s5-r1", "Por que $2\\sin\\theta\\cos\\theta = \\sin 2\\theta$?", "A fórmula do arco duplo é usada sem demonstração.", {
          anchor: "s5-d",
          elements: [
            T("s5-r1-q", "Queremos mostrar: $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$ (para $0 < 2\\theta < 180^\\circ$)."),
            DIAG("s5-r1-f", [-1.3, 1.3], [-0.25, 1.25], [
              poly([[0, 1], [-0.866, 0.5], [0.866, 0.5]], "ink"),
              sg([0, 1], [0, 0.5], "intermediate", "none", "$\\cos\\theta$", true, "thin"),
              ang([0, 1], [-0.866, 0.5], [0.866, 0.5], 0.28, "$2\\theta$"),
              lbl([0.45, 0.45], "$\\sin\\theta$", "data", "below", "sm"),
              lbl([-0.55, 0.82], "$1$", "ink", "left", "sm"),
              lbl([0.55, 0.82], "$1$", "ink", "right", "sm"),
            ], "sm", "triângulo isósceles de lados $1$ e ângulo $2\\theta$ no topo"),
            DER("s5-r1-d", [
              ["\\text{Área} = \\tfrac12 \\cdot 1 \\cdot (1\\cdot\\sin 2\\theta)", "none", "base: um lado; altura relativa a ele: $\\sin 2\\theta$"],
              ["\\text{Área} = 2\\cdot\\tfrac12\\,\\sin\\theta\\cos\\theta", "none", "as duas metades retângulas: catetos $\\sin\\theta$ e $\\cos\\theta$"],
              ["\\sin 2\\theta = 2\\sin\\theta\\cos\\theta", "therefore", "igualei as duas áreas e multipliquei por $2$", "result"],
            ]),
            T("s5-r1-c", "Conferindo com $\\theta = 30^\\circ$: $\\sin 60^\\circ \\approx 0{,}866$ e $2 \\cdot 0{,}5 \\cdot 0{,}866 = 0{,}866$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Essa identidade sai calculando a mesma área de dois jeitos.", ["s5-r1-q"]],
            ["Desenho um triângulo isósceles com dois lados de comprimento $1$ e ângulo $2\\theta$ entre eles. A altura que desce do topo divide o ângulo em dois de $\\theta$ e o triângulo em duas metades retângulas.", ["s5-r1-f"]],
            ["Primeiro jeito: tomo um dos lados de comprimento $1$ como base. A altura em relação a ele é o outro lado vezes o seno do ângulo entre eles: $\\sin 2\\theta$. Área: metade de $1$ vezes $\\sin 2\\theta$. Segundo jeito: as duas metades retângulas têm hipotenusa $1$, então os catetos são $\\sin\\theta$ e $\\cos\\theta$; cada metade tem área $\\frac12 \\sin\\theta\\cos\\theta$. As duas contas medem a mesma área: igualando, sai $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$.", ["s5-r1-d"]],
            ["Com $30^\\circ$: seno de $60^\\circ$ é $0{,}866$, e duas vezes meio vezes $0{,}866$ também. Confere.", ["s5-r1-c"]],
          ],
          questions: [["Por que $30^\\circ$ e $60^\\circ$ dão o mesmo alcance?", "Porque $\\sin 60^\\circ = \\sin 120^\\circ$. Em geral, $\\sin 2\\theta = \\sin(180^\\circ - 2\\theta) = \\sin 2(90^\\circ - \\theta)$: ângulos complementares têm o mesmo alcance — o de $60^\\circ$ sobe mais, mas anda mais devagar na horizontal."]],
        }),
      ],
    }),
    step("s6", "verification", "Verificação e síntese", "Conferir o alcance pela fórmula geral e resumir o método.", [
      DER("s6-c", [
        ["A = \\dfrac{20^2 \\cdot \\sin 60^\\circ}{10} = 40 \\cdot 0{,}866 \\approx 34{,}6\\,\\text{m} \\;\\checkmark", "none", "a fórmula geral confirma o item (c)", "intermediate"],
        ["[A] = \\dfrac{(\\text{m/s})^2}{\\text{m/s}^2} = \\text{m} \\;\\checkmark", "none", "unidade de comprimento", "intermediate"],
      ]),
      LIST("s6-sum", [
        "decomponha: $v_{0x} = v_0\\cos\\theta$, $v_{0y} = v_0\\sin\\theta$",
        "horizontal: MU; vertical: lançamento vertical",
        "o tempo de voo vem da vertical e é usado na horizontal",
        "no topo, só $v_y = 0$; $v_x$ continua",
        "alcance máximo a $45^\\circ$",
      ], "check", "variable"),
    ], [
      ["A fórmula geral, com $v_0 = 20$ e $\\theta = 30^\\circ$, dá $40 \\cdot 0{,}866$: $34{,}6$ metros, o mesmo do item (c). E as unidades: velocidade ao quadrado sobre aceleração dá metro.", ["s6-c"]],
      ["O método em cinco linhas: decompor; tratar a horizontal como MU e a vertical como lançamento vertical; o tempo, que é comum às duas, sai da vertical; no topo, só a componente vertical zera; e quarenta e cinco graus é o ângulo do alcance máximo.", ["s6-sum"]],
    ]),
  ],
};
