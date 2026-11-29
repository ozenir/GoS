/**
 * Física · 1º ano EM — Aula 9: força normal, atrito e plano inclinado.
 * Decomposição do peso, 2ª lei por eixos, coeficiente de atrito e
 * verificação por casos-limite.
 * BNCC: EM13CNT204 (previsão de movimentos) e EM13CNT301 (modelos).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, DER, DIAG, EQ, lbl, LIST, NOTE, pad, poly, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

/** Geometria da figura: rampa de 30°, bloco centrado em C. */
const C: [number, number] = [2.625, 2.469];
const BLOCK: [number, number][] = [[2.01, 2.304], [2.79, 1.854], [3.24, 2.634], [2.46, 3.084]];

export const F1_ATRITO: LessonContentInput = {
  plan: {
    title: "Plano inclinado com atrito",
    statement:
      "Um bloco de $2{,}0\\,\\text{kg}$ é abandonado sobre um plano inclinado de $30^\\circ$ e desliza para baixo. O coeficiente de atrito cinético entre o bloco e o plano é $\\mu_c = 0{,}20$. Use $g = 10\\,\\text{m/s}^2$, $\\sin 30^\\circ = 0{,}50$ e $\\cos 30^\\circ \\approx 0{,}87$. Determine: (a) a força normal; (b) a força de atrito; (c) a aceleração do bloco.",
    subject: "Física",
    topic: "Dinâmica — plano inclinado com atrito",
    subtopics: ["Força peso", "Força normal", "Atrito estático e cinético", "Decomposição do peso", "2ª lei de Newton por eixos", "Casos-limite"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Decompor o peso num plano inclinado, justificar geometricamente o ângulo da decomposição e aplicar a 2ª lei em cada eixo para obter $a = g(\\sin\\theta - \\mu_c\\cos\\theta)$ (BNCC EM13CNT204).",
    prerequisites: ["Leis de Newton", "Decomposição de vetores", "Seno e cosseno", "Soma dos ângulos de um triângulo"],
    finalAnswer: "(a) $N \\approx 17\\,\\text{N}$ ($17{,}4\\,\\text{N}$). (b) $f_{at} \\approx 3{,}5\\,\\text{N}$. (c) $a \\approx 3{,}3\\,\\text{m/s}^2$, para baixo ao longo do plano.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Considerar a normal igual ao peso: $N = mg = 20\\,\\text{N}$.",
        why: "Generaliza-se o caso do chão horizontal.",
        correction: "No plano inclinado, a normal equilibra só a componente perpendicular do peso: $N = mg\\cos\\theta$.",
        stepId: "s4",
      },
      {
        mistake: "Trocar seno e cosseno nas componentes do peso.",
        why: "Decora-se \"x é cosseno\" do lançamento oblíquo, onde o ângulo era medido de outra reta.",
        correction: "Aqui o ângulo $\\theta$ aparece entre o peso e a perpendicular ao plano: a componente perpendicular é $P\\cos\\theta$ e a paralela é $P\\sin\\theta$. Teste: com $\\theta = 0$ (plano horizontal), a paralela deve ser nula.",
        stepId: "s3",
      },
      {
        mistake: "Usar $f_{at} = \\mu N$ mesmo quando o bloco está parado.",
        why: "Confunde-se o atrito estático (que se ajusta) com o cinético.",
        correction: "Parado, o atrito estático vale o necessário para o equilíbrio, até o máximo $\\mu_e N$. A expressão $\\mu_c N$ vale quando há deslizamento.",
        stepId: "s2",
      },
    ],
    siblingProblem: {
      statement:
        "Um bloco de $5{,}0\\,\\text{kg}$ desliza para baixo num plano inclinado de $37^\\circ$, com $\\mu_c = 0{,}25$. Use $g = 10\\,\\text{m/s}^2$, $\\sin 37^\\circ = 0{,}60$ e $\\cos 37^\\circ = 0{,}80$. Calcule a normal, o atrito e a aceleração.",
      data: ["$m = 5{,}0\\,\\text{kg}$", "$\\theta = 37^\\circ$", "$\\mu_c = 0{,}25$"],
      hint: "Use $a = g(\\sin\\theta - \\mu_c\\cos\\theta)$ ou faça a 2ª lei eixo a eixo.",
      answer: "$N = 50 \\cdot 0{,}80 = 40\\,\\text{N}$; $f_{at} = 0{,}25 \\cdot 40 = 10\\,\\text{N}$; $P_x = 30\\,\\text{N}$; $a = (30 - 10)/5 = 4{,}0\\,\\text{m/s}^2$.",
    },
  },
  steps: [
    step("s1", "introduction", "O bloco na rampa", "Desenhar a situação e as forças.", [
      T("s1-t", "Plano inclinado com atrito", "title"),
      ROW("s1-row",
        [DIAG("s1-fig", [-0.5, 6.8], [-0.6, 4.3], [
          poly([[0, 0], [6, 0], [0, 3.464]], "ink"),
          ang([6, 0], [0, 0], [0, 3.464], 0.9, "$30^\\circ$"),
          poly(BLOCK, "data", "highlight"),
          vc(C, [C[0], C[1] - 1.6], "red", "$\\vec P$"),
          vc(C, [C[0] + 0.6, C[1] + 1.039], "intermediate", "$\\vec N$"),
          vc(C, [C[0] - 0.953, C[1] + 0.55], "variable", "$\\vec f_{at}$"),
          vc([3.75, 1.95], [4.55, 1.49], "gray", "desce"),
        ], "lg", "forças no bloco")],
        [LIST("s1-dados", ["$m = 2{,}0\\,\\text{kg}$ → $P = mg = 20\\,\\text{N}$", "$\\theta = 30^\\circ$", "$\\mu_c = 0{,}20$", "pedidos: $N$, $f_{at}$ e $a$"], "bullet", "data")],
      ),
    ], [
      ["Planos inclinados estão em rampas, escorregadores, estradas de serra. Vamos entender o que faz um bloco descer uma rampa e com que aceleração.", ["s1-t"]],
      ["Três forças agem no bloco. O peso, vertical, para baixo. A força normal, que a rampa faz empurrando o bloco, perpendicular à superfície. E o atrito, ao longo da superfície, contra o deslizamento — como o bloco desce, o atrito aponta rampa acima.", ["s1-fig"]],
      ["Dados: massa de $2$ quilos, então peso de $20$ newtons; rampa de $30^\\circ$; coeficiente de atrito cinético $0{,}20$.", ["s1-dados"]],
    ]),
    step("s2", "concepts", "Normal e atrito", "Definir as forças de contato e o coeficiente de atrito.", [
      ROW("s2-row",
        [NOTE("s2-N", "definition", "Força normal (N)", "Força de contato perpendicular à superfície; impede que o corpo a atravesse. Vale o necessário para isso — não é sempre igual ao peso.")],
        [NOTE("s2-f", "definition", "Atrito cinético", "Força de contato paralela à superfície, contrária ao deslizamento: $f_{at} = \\mu_c\\,N$.")],
      ),
      NOTE("s2-e", "info", "Atrito estático", "Enquanto o corpo não desliza, o atrito estático se ajusta ao que for preciso, até o máximo $\\mu_e N$."),
    ], [
      ["A normal é a força com que uma superfície empurra o que está apoiado nela. Ela é perpendicular à superfície e vale só o necessário para o objeto não afundar — por isso nem sempre é igual ao peso.", ["s2-N"]],
      ["O atrito cinético aparece quando uma superfície escorrega sobre a outra. Ele é contrário ao deslizamento e vale $\\mu_c$ vezes a normal: quanto mais as superfícies são apertadas uma contra a outra, maior o atrito.", ["s2-f"]],
      ["E quando o corpo está parado? Aí age o atrito estático, que se ajusta: vale exatamente o que é preciso para manter o equilíbrio, até um valor máximo. O nosso bloco desliza, então usamos o cinético.", ["s2-e"]],
    ], {
      pads: [
        pad("s2-r1", "Por que o atrito depende da normal, e não do peso?", "A lei $f_{at} = \\mu N$ é apresentada sem a evidência experimental.", {
          anchor: "s2-f",
          elements: [
            T("s2-r1-q", "Queremos mostrar: o atrito é proporcional à força que comprime as superfícies — a normal."),
            TAB("s2-r1-t", ["normal $N$ (N)", "atrito medido (N)", "$f_{at}/N$"], [
              ["$10$", "$2{,}0$", "$0{,}20$"],
              ["$20$", "$4{,}0$", "$0{,}20$"],
              ["$30$", "$6{,}0$", "$0{,}20$"],
            ], "bloco puxado com velocidade constante, com massas extras em cima"),
            DER("s2-r1-d", [
              ["f_{at} \\propto N \\Rightarrow f_{at} = \\mu_c\\,N", "none", "a razão é constante: é o coeficiente", "result"],
            ]),
            T("s2-r1-c", "No plano inclinado o bloco \"pesa menos\" sobre a rampa: $N < P$. Se usássemos o peso, superestimaríamos o atrito.", "note", "red"),
          ],
          say: [
            ["Essa relação é experimental — foi medida por Amontons e Coulomb nos séculos XVII e XVIII. Vamos refazer a medida.", ["s2-r1-q"]],
            ["Puxo um bloco sobre a mesa com velocidade constante, usando um dinamômetro. Pela primeira lei, a força do dinamômetro é igual ao atrito. Coloco massas extras em cima, aumentando a força com que o bloco aperta a mesa: a normal dobra, o atrito dobra; triplica, triplica. A razão fica sempre $0{,}20$.", ["s2-r1-t"]],
            ["Então o atrito é proporcional à normal, e a constante de proporcionalidade é o coeficiente de atrito, que depende dos materiais.", ["s2-r1-d"]],
            ["Na rampa, isso importa: a rampa não sustenta o peso inteiro do bloco, só uma parte dele. A normal fica menor que o peso — e o atrito também.", ["s2-r1-c"]],
          ],
          questions: [["O atrito depende da área de contato?", "Para superfícies secas comuns, quase não: um tijolo deitado ou em pé tem praticamente o mesmo atrito. A área maior distribui a mesma normal."]],
        }),
      ],
    }),
    step("s3", "development", "Decompondo o peso", "Projetar o peso nas direções paralela e perpendicular ao plano.", [
      ROW("s3-row",
        [DIAG("s3-fig", [0.6, 4.2], [0.4, 3.9], [
          poly(BLOCK, "data", "highlight"),
          vc(C, [C[0], C[1] - 1.6], "red", "$P$"),
          vc(C, [C[0] + 0.693, C[1] - 0.4], "intermediate", "$P\\sin\\theta$"),
          vc(C, [C[0] - 0.693, C[1] - 1.2], "intermediate", "$P\\cos\\theta$"),
          sg([C[0] + 0.693, C[1] - 0.4], [C[0], C[1] - 1.6], "gray", "none", "", true, "thin"),
          sg([C[0] - 0.693, C[1] - 1.2], [C[0], C[1] - 1.6], "gray", "none", "", true, "thin"),
          ang(C, [C[0], C[1] - 1], [C[0] - 0.5, C[1] - 0.866], 0.75, "$\\theta$"),
        ], "md", "componentes do peso")],
        [DER("s3-d", [
          ["P_x = P\\sin\\theta = 20 \\cdot 0{,}50 = 10\\,\\text{N}", "none", "paralela ao plano (puxa rampa abaixo)", "intermediate"],
          ["P_y = P\\cos\\theta = 20 \\cdot 0{,}87 \\approx 17{,}4\\,\\text{N}", "none", "perpendicular ao plano (aperta o bloco na rampa)", "intermediate"],
        ])],
      ),
    ], [
      ["O truque do plano inclinado é escolher os eixos certos: um paralelo à rampa, que é a direção do movimento, e outro perpendicular a ela. Normal e atrito já estão nessas direções; só o peso está torto. Então decomponho o peso: uma componente ao longo da rampa e outra perpendicular.", ["s3-fig"]],
      ["O ângulo entre o peso e a perpendicular ao plano é o próprio $\\theta$ da rampa. Por isso a componente perpendicular é $P\\cos\\theta$, cerca de $17{,}4$ newtons, e a paralela é $P\\sin\\theta$, $10$ newtons. É a componente paralela que puxa o bloco rampa abaixo.", ["s3-d"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que o ângulo entre o peso e a perpendicular à rampa é $\\theta$?", "A decomposição depende desse ângulo, afirmado sem demonstração; é a origem da troca seno/cosseno.", {
          anchor: "s3-fig",
          elements: [
            T("s3-r1-q", "Queremos mostrar: o ângulo entre $\\vec P$ (vertical) e a normal à rampa é igual à inclinação $\\theta$."),
            DIAG("s3-r1-f", [-0.4, 6.6], [-0.5, 3.9], [
              poly([[0, 0], [6, 0], [0, 3.464]], "gray"),
              sg([2.4, 2.079], [2.4, 0], "red", "end", "", false),
              ang([6, 0], [0, 0], [2.4, 2.079], 0.8, "$\\theta$"),
              ang([2.4, 0], [6, 0], [2.4, 2.079], 0.3, "", "ink", true),
              ang([2.4, 2.079], [6, 0], [2.4, 0], 0.55, "$90^\\circ\\!-\\!\\theta$", "variable"),
              sg([2.4, 2.079], [1.4, 0.347], "intermediate", "none", "normal", true),
              ang([2.4, 2.079], [2.4, 0], [1.4, 0.347], 1.0, "$\\theta$", "intermediate"),
            ], "lg", "a vertical do peso, a rampa e o chão formam um triângulo retângulo"),
            DER("s3-r1-d", [
              ["\\theta + 90^\\circ + \\alpha = 180^\\circ \\Rightarrow \\alpha = 90^\\circ - \\theta", "none", "ângulos do triângulo (vertical, rampa, chão)"],
              ["\\beta = 90^\\circ - \\alpha = 90^\\circ - (90^\\circ - \\theta) = \\theta", "implies", "a normal faz $90^\\circ$ com a rampa", "result"],
            ]),
            T("s3-r1-c", "Teste rápido: rampa horizontal ($\\theta = 0$) → peso e normal alinhados, $P\\sin 0 = 0$ ✓. Rampa vertical ($\\theta = 90^\\circ$) → a componente paralela é o peso inteiro ✓", "note", "intermediate"),
          ],
          say: [
            ["Este ângulo é onde quase todo mundo erra, então vale demonstrar.", ["s3-r1-q"]],
            ["Prolongo a linha do peso, vertical, até o chão. Ela forma um triângulo retângulo com a rampa e com o chão: o ângulo reto está no chão, o ângulo $\\theta$ está na base da rampa, e o terceiro ângulo, lá em cima, entre a vertical e a rampa, eu chamo de $\\alpha$.", ["s3-r1-f"]],
            ["A soma dos ângulos de um triângulo é $180^\\circ$: então $\\alpha = 90^\\circ - \\theta$. Agora, a direção normal faz $90^\\circ$ com a rampa. O ângulo entre a vertical e a normal é o que falta de $\\alpha$ para $90^\\circ$: $90^\\circ - (90^\\circ - \\theta)$, que é exatamente $\\theta$.", ["s3-r1-d"]],
            ["Teste de sanidade, para nunca mais trocar seno e cosseno: se a rampa for horizontal, a parte do peso que puxa ao longo dela tem de ser zero — e $\\sin 0 = 0$. Se a rampa for vertical, o peso inteiro puxa ao longo dela — e $\\sin 90^\\circ = 1$.", ["s3-r1-c"]],
          ],
          questions: [["Existe um jeito mais rápido de lembrar?", "Duas retas perpendiculares a outras duas formam entre si o mesmo ângulo que estas: a vertical é perpendicular ao chão, a normal é perpendicular à rampa; chão e rampa fazem $\\theta$, logo vertical e normal também."]],
          subpads: [
            pad("s3-r1a", "Por que os ângulos de um triângulo somam $180^\\circ$?", "A demonstração usa a soma dos ângulos internos.", {
              anchor: "s3-r1-d",
              elements: [
                DIAG("s3-r1a-f", [-0.4, 5.4], [-0.5, 3.0], [
                  poly([[0, 0], [5, 0], [1.8, 2.4]], "ink"),
                  sg([-0.3, 2.4], [5.2, 2.4], "gray", "none", "paralela", true),
                  ang([0, 0], [5, 0], [1.8, 2.4], 0.5, "$a$", "data"),
                  ang([5, 0], [1.8, 2.4], [0, 0], 0.5, "$b$", "variable"),
                  ang([1.8, 2.4], [0, 0], [5, 0], 0.35, "$c$", "intermediate"),
                  ang([1.8, 2.4], [-0.3, 2.4], [0, 0], 0.55, "$a$", "data"),
                  ang([1.8, 2.4], [5, 0], [5.2, 2.4], 0.55, "$b$", "variable"),
                ], "md", "reta paralela à base passando pelo vértice de cima"),
                DER("s3-r1a-d", [
                  ["a + c + b = 180^\\circ", "none", "os três formam um ângulo raso na reta paralela", "result"],
                ]),
              ],
              say: [
                ["Pelo vértice de cima, traço uma reta paralela à base. Os ângulos alternos internos entre paralelas são iguais: à esquerda aparece de novo o ângulo $a$, e à direita, o ângulo $b$.", ["s3-r1a-f"]],
                ["Lá em cima, $a$, $c$ e $b$ ficam lado a lado e completam a reta — um ângulo raso, $180^\\circ$. Então a soma dos três ângulos do triângulo é sempre $180^\\circ$.", ["s3-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s4", "development", "2ª lei de Newton em cada eixo", "Montar as equações perpendicular e paralela ao plano.", [
      DER("s4-y", [
        ["\\perp:\\quad N - P\\cos\\theta = 0", "none", "não há aceleração perpendicular ao plano"],
        ["N = mg\\cos\\theta", "implies", "", "intermediate"],
      ]),
      DER("s4-x", [
        ["\\parallel:\\quad P\\sin\\theta - f_{at} = m\\,a", "none", "rampa abaixo positivo"],
        ["mg\\sin\\theta - \\mu_c\\,mg\\cos\\theta = m\\,a", "implies", "$f_{at} = \\mu_c N$"],
        ["a = g\\,(\\sin\\theta - \\mu_c\\cos\\theta)", "implies", "dividi por $m$", "result"],
      ]),
    ], [
      ["Agora a segunda lei, eixo por eixo. Na direção perpendicular à rampa, o bloco não afunda nem descola: aceleração zero. Então a normal equilibra a componente perpendicular do peso: $N = mg\\cos\\theta$. Repare: menor que o peso.", ["s4-y"]],
      ["Na direção da rampa, orientando para baixo como positivo: a componente do peso puxa para baixo e o atrito, para cima. A resultante é $mg\\sin\\theta - \\mu_c mg\\cos\\theta$, igual a $ma$. A massa aparece em todos os termos e se cancela: $a = g(\\sin\\theta - \\mu_c\\cos\\theta)$. A aceleração não depende da massa!", ["s4-x"]],
    ]),
    step("s5", "solution", "Itens (a), (b) e (c)", "Substituir os valores.", [
      DER("s5-d", [
        ["N = 20 \\cdot 0{,}87 \\approx 17{,}4\\,\\text{N}", "none", "item (a)", "intermediate"],
        ["f_{at} = 0{,}20 \\cdot 17{,}4 \\approx 3{,}5\\,\\text{N}", "none", "item (b)", "intermediate"],
        ["a = 10\\,(0{,}50 - 0{,}20 \\cdot 0{,}87) = 10 \\cdot 0{,}326", "none", "item (c)"],
        ["a \\approx 3{,}3\\,\\text{m/s}^2", "implies", "", "intermediate"],
      ]),
      DER("s5-c", [
        ["\\text{conferindo: } \\dfrac{P_x - f_{at}}{m} = \\dfrac{10 - 3{,}5}{2{,}0} \\approx 3{,}3\\,\\text{m/s}^2 \\;\\checkmark", "none", "pela resultante, sem a fórmula", "data"],
      ]),
      RES("s5-r", "Respostas", "N \\approx 17\\,\\text{N} \\quad f_{at} \\approx 3{,}5\\,\\text{N} \\quad a \\approx 3{,}3\\,\\text{m/s}^2"),
    ], [
      ["Item (a): normal, $20$ vezes $0{,}87$, cerca de $17{,}4$ newtons. Item (b): atrito, $0{,}20$ vezes isso, cerca de $3{,}5$ newtons. Item (c): $10$ vezes $0{,}50$ menos $0{,}174$, ou seja, $10$ vezes $0{,}326$: aproximadamente $3{,}3$ metros por segundo ao quadrado.", ["s5-d"]],
      ["Conferindo pelo caminho direto: a resultante ao longo da rampa é $10 - 3{,}5 = 6{,}5$ newtons; dividindo pela massa, $3{,}3$. Confere.", ["s5-c"]],
      ["Respostas: normal de cerca de $17$ newtons, atrito de $3{,}5$ e aceleração de $3{,}3\\,\\text{m/s}^2$ rampa abaixo.", ["s5-r"]],
    ], { newPage: true }),
    step("s6", "verification", "Casos-limite: a fórmula faz sentido?", "Testar a expressão da aceleração em situações conhecidas.", [
      TAB("s6-t", ["situação", "a fórmula dá", "faz sentido?"], [
        ["sem atrito ($\\mu_c = 0$)", "$a = g\\sin\\theta = 5\\,\\text{m/s}^2$", "✓ só a componente do peso"],
        ["rampa vertical, sem atrito ($\\theta = 90^\\circ$)", "$a = g$", "✓ queda livre"],
        ["rampa horizontal ($\\theta = 0$)", "$a = -\\mu_c g < 0$", "✓ não começa a descer sozinho"],
        ["massa dobrada", "mesmo $a$", "✓ $m$ se cancelou"],
      ], "", -1),
      NOTE("s6-n", "tip", "Começa a deslizar quando…", "$\\tan\\theta > \\mu_e$: a componente $mg\\sin\\theta$ supera o atrito estático máximo $\\mu_e\\,mg\\cos\\theta$."),
      LIST("s6-sum", ["eixos paralelo e perpendicular ao plano", "$P_x = P\\sin\\theta$, $P_y = P\\cos\\theta$", "$N = mg\\cos\\theta$ (não $mg$)", "$a = g(\\sin\\theta - \\mu_c\\cos\\theta)$"], "check", "variable"),
    ], [
      ["Uma fórmula boa passa nos casos que já conhecemos. Sem atrito: $g\\sin\\theta$, metade de $g$ na nossa rampa. Rampa vertical sem atrito: $g$, a queda livre. Rampa horizontal: dá negativo — o bloco não desceria sozinho, e na verdade nem se moveria. E a massa não aparece, como já tínhamos visto.", ["s6-t"]],
      ["De quebra, dá para saber quando o bloco começa a escorregar: quando a tangente do ângulo passa o coeficiente de atrito estático. É assim que se mede $\\mu_e$ na prática: inclinando a rampa aos poucos.", ["s6-n"]],
      ["Resumo: eixos paralelo e perpendicular; peso decomposto com seno e cosseno; normal igual a $mg\\cos\\theta$; e a aceleração $g(\\sin\\theta - \\mu_c\\cos\\theta)$.", ["s6-sum"]],
    ]),
  ],
};
