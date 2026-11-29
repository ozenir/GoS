/**
 * Física · 1º ano EM — Aula 13: energia potencial gravitacional e
 * conservação da energia mecânica; energia dissipada pelo atrito.
 * BNCC: EM13CNT101 (transformações e conservação de energia).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, ball, curve, DER, DIAG, EQ, lbl, LIST, NOTE, pad, poly, pt, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

const RAMP: [number, number][] = [[0, 5], [1, 4.7], [2, 3.9], [3, 2.6], [4, 1.3], [5, 0.4], [6, 0], [9.2, 0]];

export const F1_ENERGIA: LessonContentInput = {
  plan: {
    title: "Energia potencial e conservação da energia mecânica",
    statement:
      "Um skatista de $60\\,\\text{kg}$ parte do repouso no alto de uma rampa de $5{,}0\\,\\text{m}$ de altura e desce até o chão. Despreze atritos e use $g = 10\\,\\text{m/s}^2$. (a) Qual é a energia potencial gravitacional do skatista no alto, em relação ao chão? (b) Com que velocidade ele chega ao chão? (c) Em que altura a sua velocidade é de $6{,}0\\,\\text{m/s}$? (d) Numa pista real, ele chega ao chão a $8{,}0\\,\\text{m/s}$. Quanta energia mecânica foi dissipada?",
    subject: "Física",
    topic: "Energia — energia potencial gravitacional e conservação da energia mecânica",
    subtopics: ["Energia potencial gravitacional", "Nível de referência", "Trabalho do peso", "Energia mecânica", "Princípio da conservação", "Energia dissipada"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Deduzir a energia potencial gravitacional a partir do trabalho do peso, demonstrar a conservação da energia mecânica em sistemas sem atrito e quantificar a energia dissipada quando há atrito (BNCC EM13CNT101).",
    prerequisites: ["Trabalho e energia cinética", "Teorema trabalho–energia", "Seno no triângulo retângulo"],
    finalAnswer: "(a) $E_p = 3{,}0 \\times 10^3\\,\\text{J}$. (b) $v = 10\\,\\text{m/s}$. (c) $h = 3{,}2\\,\\text{m}$. (d) $1{,}08 \\times 10^3\\,\\text{J}$ dissipados (convertidos principalmente em energia térmica).",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que um skatista mais pesado chega mais rápido ao chão.",
        why: "Ele tem mais energia potencial no alto.",
        correction: "Tem mais energia, mas também precisa de mais energia para cada m/s: $mgh = \\frac12 mv^2 \\Rightarrow v = \\sqrt{2gh}$, sem $m$.",
        stepId: "s4",
      },
      {
        mistake: "Pensar que a velocidade final depende do formato da rampa.",
        why: "Rampas diferentes parecem \"acelerar\" de modos diferentes.",
        correction: "Sem atrito, só importa o desnível: o trabalho do peso é $mgh$ em qualquer caminho. O formato muda o TEMPO de descida, não a velocidade final.",
        stepId: "s7",
      },
      {
        mistake: "Dizer que, com atrito, a energia \"se perde\" ou \"desaparece\".",
        why: "Linguagem do cotidiano.",
        correction: "A energia mecânica diminui, mas a energia total se conserva: a parte dissipada vira energia térmica (aquecimento) e som.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "A esfera de um pêndulo é solta, a partir do repouso, de um ponto $0{,}80\\,\\text{m}$ acima do ponto mais baixo da trajetória. Desprezando a resistência do ar ($g = 10\\,\\text{m/s}^2$), com que velocidade ela passa pelo ponto mais baixo?",
      data: ["$h = 0{,}80\\,\\text{m}$", "$v_0 = 0$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "A tração do fio é sempre perpendicular ao movimento: não realiza trabalho.",
      answer: "$mgh = \\frac12 mv^2 \\Rightarrow v = \\sqrt{2 \\cdot 10 \\cdot 0{,}80} = 4{,}0\\,\\text{m/s}$.",
    },
  },
  steps: [
    step("s1", "introduction", "A rampa de skate", "Apresentar a situação e as perguntas.", [
      T("s1-t", "Conservação da energia mecânica", "title"),
      DIAG("s1-fig", [-1.9, 10], [-0.9, 6.3], [
        sg([-1, 0], [9.6, 0], "ink"),
        curve(RAMP, "ink", true),
        ball([0.15, 5.32], 0.3, "data", "$60\\,\\text{kg}$"),
        sg([-0.7, 0], [-0.7, 5], "red", "both", "$h = 5{,}0\\,\\text{m}$", false, "thin"),
        sg([-0.9, 5], [0, 5], "gray", "none", "", true, "thin"),
        pt([2.54, 3.2], "variable", "$v = 6{,}0\\,\\text{m/s}$?"),
        vc([7, 0.45], [8.8, 0.45], "data", "$v = ?$"),
        lbl([4.5, -0.15], "nível de referência: o chão", "gray", "below", "sm"),
      ], "full", "parte do repouso no alto"),
    ], [
      ["Um skatista no alto de uma rampa ainda está parado, mas já \"guarda\" energia: basta soltá-lo para que ele ganhe velocidade. Hoje vamos dar nome a essa energia guardada e descobrir uma das leis mais poderosas da Física: a conservação da energia.", ["s1-t"]],
      ["Ele tem $60$ quilos e começa a $5$ metros de altura em relação ao chão. Vamos calcular a energia guardada no alto, a velocidade lá embaixo, a altura em que ele passa a $6\\,\\text{m/s}$ e, numa pista com atrito, quanta energia é dissipada.", ["s1-fig"]],
    ]),
    step("s2", "definitions", "Energia potencial gravitacional", "Definir Ep = mgh a partir do trabalho do peso.", [
      ROW("s2-row",
        [EQ("s2-eq", "E_p = m\\,g\\,h", "result", "xl"), T("s2-h", "$h$: altura em relação a um nível de referência escolhido (aqui, o chão).", "note")],
        [NOTE("s2-def", "definition", "Energia potencial gravitacional", "Energia armazenada por um corpo devido à sua posição no campo gravitacional: é o trabalho que o peso pode realizar ao trazê-lo de volta ao nível de referência.")],
      ),
    ], [
      ["Um corpo erguido tem energia de posição: a energia potencial gravitacional. Ela vale massa vezes gravidade vezes altura, medida a partir de um nível de referência — que escolhemos; aqui, o chão.", ["s2-eq", "s2-h"]],
      ["Por quê? Porque, se o corpo descer até o nível de referência, o peso realiza um trabalho igual a $mgh$, e esse trabalho vira energia de movimento. A energia potencial é esse trabalho \"em estoque\".", ["s2-def"]],
    ], {
      pads: [
        pad("s2-r1", "Por que $E_p = mgh$, qualquer que seja o caminho da descida?", "A definição usa o trabalho do peso como $mgh$, sem mostrar que ele não depende da trajetória.", {
          anchor: "s2-eq",
          elements: [
            T("s2-r1-q", "Queremos mostrar: o trabalho do peso numa descida de altura $h$ é sempre $mgh$ — reto, inclinado ou curvo."),
            DER("s2-r1-v", [
              ["\\text{queda vertical: } W_P = P\\,h\\cos 0^\\circ = mgh", "none", "peso e deslocamento na mesma direção"],
            ]),
            DIAG("s2-r1-f", [-0.4, 5.6], [-0.5, 3.4], [
              poly([[0, 3], [5.196, 0], [0, 0]], "gray"),
              sg([0, 3], [5.196, 0], "data", "none", "$L$", false, "bold"),
              sg([-0.2, 0], [-0.2, 3], "red", "both", "$h$", false, "thin"),
              vc([2.0, 1.85], [2.0, 0.85], "red", "$\\vec P$"),
              ang([5.196, 0], [0, 0], [0, 3], 0.9, "$\\theta$"),
              ang([2.0, 1.845], [2.0, 0.845], [2.866, 1.345], 0.5, "$90^\\circ\\!-\\!\\theta$", "variable"),
            ], "md", "descida por uma rampa de comprimento $L$"),
            DER("s2-r1-d", [
              ["W_P = mg\\,L\\cos(90^\\circ - \\theta) = mg\\,L\\sin\\theta", "none", "ângulo entre $\\vec P$ e a rampa"],
              ["L\\sin\\theta = h", "none", "cateto oposto = altura"],
              ["W_P = mgh", "therefore", "o mesmo da queda vertical", "result"],
            ]),
            T("s2-r1-c", "Caminho curvo = muitas rampinhas: cada uma contribui $mg\\,\\Delta h_i$, e a soma dos $\\Delta h_i$ é o desnível total $h$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A definição só faz sentido se o trabalho do peso depender apenas da altura, e não do caminho. Vamos verificar.", ["s2-r1-q"]],
            ["Caindo na vertical: o peso aponta para baixo e o deslocamento também, ângulo zero. Trabalho: $mg$ vezes $h$.", ["s2-r1-v"]],
            ["Agora descendo uma rampa de comprimento $L$, inclinada $\\theta$. O deslocamento é maior, $L$, mas o peso fica inclinado em relação a ele: o ângulo entre eles é $90^\\circ - \\theta$.", ["s2-r1-f"]],
            ["O trabalho é $mgL\\cos(90^\\circ - \\theta)$, que é $mgL\\sin\\theta$. E no triângulo da rampa, $L\\sin\\theta$ é justamente a altura $h$. O caminho mais longo é compensado pelo ângulo: o trabalho é de novo $mgh$.", ["s2-r1-d"]],
            ["E uma rampa curva? Pense nela como uma escada de rampinhas retas. Cada uma contribui $mg$ vezes o seu pedacinho de altura. Somando, os pedacinhos de altura dão o desnível total. Resultado: sempre $mgh$.", ["s2-r1-c"]],
          ],
          questions: [
            ["E na subida?", "O peso aponta contra o deslocamento vertical: o trabalho do peso é $-mgh$. A energia cinética diminui e a potencial aumenta do mesmo tanto."],
            ["A energia potencial pode ser negativa?", "Pode: abaixo do nível de referência, $h < 0$. O que importa fisicamente são as diferenças de $E_p$, que não dependem da referência escolhida."],
          ],
          subpads: [
            pad("s2-r1a", "Por que $\\cos(90^\\circ - \\theta) = \\sin\\theta$?", "A demonstração troca cosseno por seno do ângulo complementar.", {
              anchor: "s2-r1-d",
              elements: [
                DIAG("s2-r1a-f", [-0.3, 3.6], [-0.4, 2.4], [
                  poly([[0, 0], [3, 0], [3, 1.8]], "ink"),
                  ang([0, 0], [3, 0], [3, 1.8], 0.6, "$\\theta$"),
                  ang([3, 1.8], [0, 0], [3, 0], 0.45, "$90^\\circ\\!-\\!\\theta$", "variable"),
                  ang([3, 0], [0, 0], [3, 1.8], 0.25, "", "ink", true),
                  lbl([3.1, 0.9], "$a$", "data", "right", "sm"),
                  lbl([1.4, 1.05], "$c$", "ink", "above", "sm"),
                ], "sm", "o cateto $a$ é oposto a $\\theta$ e adjacente a $90^\\circ - \\theta$"),
                DER("s2-r1a-d", [
                  ["\\sin\\theta = \\dfrac{a}{c} = \\cos(90^\\circ - \\theta)", "none", "o mesmo cateto, visto dos dois ângulos agudos", "result"],
                ]),
              ],
              say: [
                ["Num triângulo retângulo, os dois ângulos agudos somam $90^\\circ$: se um é $\\theta$, o outro é $90^\\circ - \\theta$. O cateto $a$ é oposto ao ângulo $\\theta$ e, ao mesmo tempo, adjacente ao outro ângulo.", ["s2-r1a-f"]],
                ["Então $a/c$ é o seno de $\\theta$ e também o cosseno de $90^\\circ - \\theta$. É daí que vem o nome co-seno: o seno do ângulo complementar.", ["s2-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s3", "development", "Conservação da energia mecânica", "Demonstrar que, sem atrito, Ec + Ep é constante.", [
      DER("s3-d", [
        ["W_R = W_P + W_N = \\Delta E_c", "none", "teorema trabalho–energia"],
        ["W_N = 0", "none", "a normal é perpendicular ao movimento"],
        ["W_P = -\\Delta E_p", "none", "descer $h$: $W_P = mgh$ e $E_p$ diminui $mgh$"],
        ["\\Delta E_c + \\Delta E_p = 0", "implies", "", "intermediate"],
      ]),
      RES("s3-r", "Energia mecânica", "E_m = E_c + E_p = \\text{constante}"),
      NOTE("s3-n", "warning", "Condição", "Vale quando só o peso (ou outras forças conservativas) realiza trabalho. Atrito e resistência do ar dissipam energia mecânica."),
    ], [
      ["Agora a lei. Pelo teorema trabalho–energia, o trabalho de todas as forças é a variação da energia cinética. Sobre o skatista agem o peso e a normal. A normal é sempre perpendicular à pista: não trabalha. E o trabalho do peso é exatamente o que a energia potencial perde. Então o que se perde de potencial se ganha de cinética: a soma das variações é zero.", ["s3-d"]],
      ["Ou seja, a energia mecânica — cinética mais potencial — fica constante. Ela só troca de forma: no alto, toda potencial; embaixo, toda cinética.", ["s3-r"]],
      ["A condição é importante: isso só vale se não houver atrito nem resistência do ar realizando trabalho.", ["s3-n"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que a normal não realiza trabalho numa rampa curva?", "A demonstração afirma $W_N = 0$; numa pista curva a normal muda de direção a cada ponto.", {
          anchor: "s3-d",
          elements: [
            T("s3-r1-q", "Queremos mostrar: em cada trecho da pista, a normal é perpendicular ao deslocamento, então cada pedacinho de trabalho é zero."),
            DIAG("s3-r1-f", [-0.4, 6.6], [-0.4, 5.4], [
              curve(RAMP.slice(0, 7), "gray", true),
              vc([2, 3.9], [2.65, 4.52], "intermediate", "$\\vec N$"),
              vc([2, 3.9], [2.62, 3.25], "data", "$\\Delta\\vec s$"),
              ang([2, 3.9], [2.62, 3.25], [2.65, 4.52], 0.3, "", "ink", true),
              vc([4, 1.3], [4.67, 1.91], "intermediate", "$\\vec N$"),
              vc([4, 1.3], [4.61, 0.63], "data", "$\\Delta\\vec s$"),
              ang([4, 1.3], [4.61, 0.63], [4.67, 1.91], 0.3, "", "ink", true),
            ], "md", "a normal acompanha a curva, sempre a $90^\\circ$ da pista"),
            DER("s3-r1-d", [
              ["W_{N,i} = N_i\\,\\Delta s_i\\cos 90^\\circ = 0", "none", "em cada trecho curto"],
              ["W_N = \\sum W_{N,i} = 0", "therefore", "soma de zeros", "result"],
            ]),
            T("s3-r1-c", "O mesmo vale para a tração no fio de um pêndulo: ela é sempre perpendicular à trajetória circular e não realiza trabalho ✓", "note", "intermediate"),
          ],
          say: [
            ["Numa pista curva, a normal muda de direção o tempo todo. Será que ela não trabalha mesmo?", ["s3-r1-q"]],
            ["A normal é, por definição, perpendicular à superfície. E o skatista anda ao longo da superfície: em cada trechinho, o deslocamento é tangente à pista. Então, ponto a ponto, normal e deslocamento formam $90^\\circ$ — veja nos dois pontos marcados.", ["s3-r1-f"]],
            ["Cada pedacinho de trabalho é $N$ vezes $\\Delta s$ vezes cosseno de $90^\\circ$, que é zero. Somando zeros, o trabalho total da normal é zero, por mais curva que seja a pista.", ["s3-r1-d"]],
            ["É o mesmo argumento para a tração do fio de um pêndulo — por isso o problema irmão desta aula também se resolve só com energia.", ["s3-r1-c"]],
          ],
          questions: [["Então a normal não influencia nada no movimento?", "Influencia a direção: é ela que curva a trajetória e impede o skatista de atravessar a pista. Só não muda a rapidez, porque não transfere energia."]],
        }),
      ],
    }),
    step("s4", "solution", "Itens (a) e (b)", "Calcular a energia no alto e a velocidade no chão.", [
      DER("s4-a", [
        ["E_p = m g h = 60 \\cdot 10 \\cdot 5{,}0 = 3{,}0 \\times 10^3\\,\\text{J}", "none", "item (a)", "intermediate"],
      ]),
      DER("s4-b", [
        ["E_{m,\\text{alto}} = E_{m,\\text{chão}}:\\quad m g h = \\dfrac{m v^2}{2}", "none", "parte do repouso; no chão $h = 0$"],
        ["v = \\sqrt{2 g h} = \\sqrt{2\\cdot 10 \\cdot 5{,}0} = \\sqrt{100}", "implies", "a massa se cancela"],
        ["v = 10\\,\\text{m/s}", "implies", "item (b)", "intermediate"],
      ]),
      RES("s4-r", "Itens (a) e (b)", "E_p = 3{,}0\\times 10^3\\,\\text{J} \\qquad v = 10\\,\\text{m/s}"),
    ], [
      ["Item (a): $mgh$, $60$ vezes $10$ vezes $5$: três mil joules guardados no alto.", ["s4-a"]],
      ["Item (b): igualo a energia mecânica no alto com a do chão. No alto ele está parado: só potencial. No chão, altura zero: só cinética. $mgh = \\frac12 mv^2$. A massa aparece dos dois lados e se cancela! Sobra $v = \\sqrt{2gh}$, raiz de $100$: dez metros por segundo.", ["s4-b"]],
      ["Respostas dos itens (a) e (b). E repare: a velocidade não depende da massa — um skatista mais leve chegaria com a mesma velocidade.", ["s4-r"]],
    ]),
    step("s5", "solution", "Item (c): uma posição intermediária", "Usar a conservação num ponto qualquer da rampa.", [
      DER("s5-d", [
        ["m g h_0 = m g h + \\dfrac{m v^2}{2}", "none", "energia no alto = energia no ponto procurado"],
        ["10 \\cdot 5{,}0 = 10\\,h + \\dfrac{6{,}0^2}{2}", "implies", "dividi tudo por $m$", "data"],
        ["50 = 10\\,h + 18 \\;\\Rightarrow\\; h = 3{,}2\\,\\text{m}", "implies", "", "intermediate"],
      ]),
      RES("s5-r", "Item (c)", "h = 3{,}2\\,\\text{m}"),
    ], [
      ["Item (c): num ponto intermediário, o skatista tem um pouco de cada energia. A energia mecânica ali é igual à do alto.", ["s5-d"]],
      ["Dividindo tudo pela massa: $50 = 10h + 18$. Então $10h = 32$ e $h = 3{,}2$ metros. Ele está a $6\\,\\text{m/s}$ quando já desceu $1{,}8$ metro.", ["s5-r"]],
    ]),
    step("s6", "solution", "Item (d): quando há atrito", "Calcular a energia mecânica dissipada.", [
      DER("s6-d", [
        ["E_{m,i} = 3{,}0 \\times 10^3\\,\\text{J}", "none", "no alto", "data"],
        ["E_{m,f} = \\dfrac{60 \\cdot 8{,}0^2}{2} = 1{,}92 \\times 10^3\\,\\text{J}", "none", "no chão, a $8{,}0\\,\\text{m/s}$", "data"],
        ["E_{\\text{dissipada}} = 3\\,000 - 1\\,920 = 1{,}08 \\times 10^3\\,\\text{J}", "implies", "", "intermediate"],
      ]),
      RES("s6-r", "Item (d)", "E_{\\text{dissipada}} \\approx 1{,}1 \\times 10^3\\,\\text{J}"),
      NOTE("s6-n", "remember", "A energia não some", "A energia mecânica diminuiu, mas a energia total se conservou: os $1\\,080\\,\\text{J}$ viraram energia térmica (rodas e pista aquecem) e som."),
    ], [
      ["Item (d): numa pista real, ele chega a $8\\,\\text{m/s}$, não a $10$. A energia mecânica no início era três mil joules; no fim, só cinética: $60$ vezes $64$ sobre $2$, mil novecentos e vinte. A diferença, mil e oitenta joules, foi dissipada pelo atrito e pelo ar.", ["s6-d"]],
      ["Resposta do item (d).", ["s6-r"]],
      ["Mas cuidado com a palavra \"perdida\": a energia não desapareceu. Ela virou energia térmica — as rodas, o rolamento e a pista esquentam — e um pouco de som. A energia total do universo se conserva; a mecânica é que diminui.", ["s6-n"]],
    ], { newPage: true }),
    step("s7", "verification", "A contabilidade da energia", "Verificar a conservação ponto a ponto e comparar com a queda livre.", [
      TAB("s7-t", ["posição", "$h$ (m)", "$v$ (m/s)", "$E_p$ (J)", "$E_c$ (J)", "$E_m$ (J)"], [
        ["alto", "$5{,}0$", "$0$", "$3\\,000$", "$0$", "$3\\,000$"],
        ["intermediária", "$3{,}2$", "$6{,}0$", "$1\\,920$", "$1\\,080$", "$3\\,000$"],
        ["chão", "$0$", "$10$", "$0$", "$3\\,000$", "$3\\,000$"],
      ], "sem atrito: a última coluna não muda", -1),
      DER("s7-q", [
        ["\\text{queda livre de } 5\\,\\text{m}:\\; v^2 = 0 + 2\\cdot 10\\cdot 5 \\Rightarrow v = 10\\,\\text{m/s} \\;\\checkmark", "none", "Torricelli dá o mesmo: só o desnível importa", "intermediate"],
      ]),
      LIST("s7-sum", ["$E_p = mgh$ (trabalho do peso não depende do caminho)", "sem atrito: $E_c + E_p$ = constante", "$v = \\sqrt{2gh}$ não depende da massa nem da forma da rampa", "com atrito: a energia mecânica vira energia térmica"], "check", "variable"),
    ], [
      ["A contabilidade: no alto, três mil de potencial e zero de cinética. Na posição intermediária, mil novecentos e vinte de potencial e mil e oitenta de cinética. No chão, tudo cinético. A soma, a energia mecânica, é sempre três mil joules.", ["s7-t"]],
      ["E uma comparação reveladora: se ele caísse em queda livre dos mesmos cinco metros, Torricelli daria os mesmos $10\\,\\text{m/s}$. A rampa só muda o caminho e o tempo; a velocidade final depende apenas do desnível.", ["s7-q"]],
      ["Resumo da aula: energia potencial $mgh$; sem atrito, cinética mais potencial é constante; a velocidade final $\\sqrt{2gh}$ não depende da massa nem do formato da rampa; e o atrito transforma energia mecânica em térmica.", ["s7-sum"]],
    ]),
  ],
};
