/**
 * Física · 1º ano EM — Aula 12: trabalho, energia cinética e potência.
 * Trabalho de uma força, teorema trabalho–energia cinética (demonstrado
 * a partir da 2ª lei e de Torricelli), potência média e P = F·v.
 * BNCC: EM13CNT101 (transformações e conservação de energia) e EM13CNT106 (uso de energia).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, DER, DIAG, EQ, ground, LIST, NOTE, pad, rect, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_TRABALHO: LessonContentInput = {
  plan: {
    title: "Trabalho, energia cinética e potência",
    statement:
      "Um carro de $1\\,000\\,\\text{kg}$ parte do repouso numa pista reta e horizontal e atinge $20\\,\\text{m/s}$ em $10\\,\\text{s}$, com aceleração constante. Despreze o atrito e a resistência do ar. (a) Qual é o trabalho realizado pela força resultante? (b) Determine a força resultante e a distância percorrida, e confira o trabalho por $W = F\\,d$. (c) Qual é a potência média desenvolvida? Expresse também em cavalos-vapor ($1\\,\\text{cv} \\approx 735\\,\\text{W}$).",
    subject: "Física",
    topic: "Energia — trabalho, energia cinética e potência",
    subtopics: ["Trabalho de uma força", "Joule", "Energia cinética", "Teorema trabalho–energia cinética", "Potência média", "P = F·v"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Definir trabalho e energia cinética, demonstrar o teorema trabalho–energia a partir da 2ª lei de Newton e calcular potências médias, relacionando-as ao consumo de energia de máquinas (BNCC EM13CNT101).",
    prerequisites: ["Leis de Newton", "MUV e Torricelli", "Decomposição de vetores", "Notação científica"],
    finalAnswer: "(a) $W = 2{,}0 \\times 10^5\\,\\text{J}$. (b) $F = 2{,}0 \\times 10^3\\,\\text{N}$, $d = 100\\,\\text{m}$, $F\\,d = 2{,}0 \\times 10^5\\,\\text{J}$. (c) $P_m = 2{,}0 \\times 10^4\\,\\text{W} = 20\\,\\text{kW} \\approx 27\\,\\text{cv}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que dobrar a velocidade dobra a energia cinética.",
        why: "Pensa-se numa relação linear entre $v$ e $E_c$.",
        correction: "$E_c = \\frac12 mv^2$: dobrando $v$, a energia quadruplica. A $40\\,\\text{m/s}$ o carro teria $8{,}0 \\times 10^5\\,\\text{J}$.",
        stepId: "s7",
      },
      {
        mistake: "Calcular o trabalho como $F \\cdot d$ mesmo com a força inclinada em relação ao deslocamento.",
        why: "Esquece-se que só a componente na direção do deslocamento realiza trabalho.",
        correction: "$W = F\\,d\\cos\\theta$. Forças perpendiculares ao deslocamento (como a normal e o peso, num movimento horizontal) não realizam trabalho.",
        stepId: "s2",
      },
      {
        mistake: "Confundir potência com energia (\"o motor tem 20 kW de energia\").",
        why: "As duas palavras são usadas como sinônimos no dia a dia.",
        correction: "Energia (J) é o quanto se transfere; potência (W = J/s) é a rapidez da transferência.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Um carro de $1\\,200\\,\\text{kg}$ acelera de $10\\,\\text{m/s}$ para $30\\,\\text{m/s}$ em $8{,}0\\,\\text{s}$, numa pista horizontal (despreze perdas). Calcule o trabalho da força resultante e a potência média.",
      data: ["$m = 1\\,200\\,\\text{kg}$", "$v_0 = 10\\,\\text{m/s}$, $v = 30\\,\\text{m/s}$", "$\\Delta t = 8{,}0\\,\\text{s}$"],
      hint: "Use o teorema trabalho–energia: $W = E_{c,f} - E_{c,i}$.",
      answer: "$W = \\frac12 \\cdot 1200 \\cdot (30^2 - 10^2) = 4{,}8 \\times 10^5\\,\\text{J}$; $P_m = \\frac{4{,}8 \\times 10^5}{8{,}0} = 6{,}0 \\times 10^4\\,\\text{W} = 60\\,\\text{kW}$.",
    },
  },
  steps: [
    step("s1", "introduction", "Energia em movimento", "Apresentar o problema e a ideia de energia.", [
      T("s1-t", "Trabalho, energia cinética e potência", "title"),
      LIST("s1-dados", ["$m = 1\\,000\\,\\text{kg}$", "$v_0 = 0 \\;\\to\\; v = 20\\,\\text{m/s}$", "$\\Delta t = 10\\,\\text{s}$, pista horizontal, sem perdas"], "bullet", "data"),
      NOTE("s1-n", "info", "Energia", "Capacidade de produzir transformações. Não se cria nem se destrói: transfere-se e transforma-se. Unidade no SI: joule (J)."),
    ], [
      ["Para colocar um carro em movimento, o motor precisa fornecer energia. Hoje vamos medir essa energia: quanto foi transferido, por qual mecanismo e com que rapidez. Os nomes técnicos são trabalho, energia cinética e potência.", ["s1-t"]],
      ["O carro tem uma tonelada, sai do repouso e chega a $20\\,\\text{m/s}$ — $72\\,\\text{km/h}$ — em dez segundos, numa pista horizontal, sem perdas.", ["s1-dados"]],
      ["Energia é a capacidade de produzir transformações. A ideia mais importante: ela nunca some, só muda de forma ou passa de um corpo para outro. É medida em joules.", ["s1-n"]],
    ]),
    step("s2", "definitions", "Trabalho de uma força", "Definir trabalho e entender o papel do ângulo.", [
      ROW("s2-row",
        [DIAG("s2-fig", [-0.6, 7.2], [-0.8, 3.0], [
          ground([-0.4, 0], [7, 0], "below"),
          rect([0.6, 0], [2.2, 1.2], "data", "highlight", ""),
          vc([1.4, 0.6], [3.4, 1.8], "red", "$\\vec F$"),
          vc([1.4, 0.6], [3.4, 0.6], "intermediate", "$F\\cos\\theta$"),
          ang([1.4, 0.6], [3.4, 0.6], [3.4, 1.8], 0.8, "$\\theta$"),
          vc([2.4, -0.45], [6.6, -0.45], "variable", "$d$"),
        ], "md", "só a componente na direção do deslocamento trabalha")],
        [EQ("s2-eq", "W = F\\,d\\cos\\theta", "result", "xl"), T("s2-u", "Unidade: $1\\,\\text{J} = 1\\,\\text{N}\\cdot\\text{m}$", "note")],
      ),
      TAB("s2-t", ["ângulo entre $\\vec F$ e $\\vec d$", "$\\cos\\theta$", "trabalho", "exemplo"], [
        ["$0^\\circ$", "$1$", "$W = Fd > 0$ (motor)", "força que empurra o carro"],
        ["$90^\\circ$", "$0$", "$W = 0$", "peso e normal na pista horizontal"],
        ["$180^\\circ$", "$-1$", "$W = -Fd < 0$ (resistente)", "atrito, freio"],
      ]),
    ], [
      ["Trabalho é a forma de medir a energia transferida por uma força ao longo de um deslocamento. Se a força estiver inclinada, só a parte dela na direção do movimento conta: a componente $F\\cos\\theta$.", ["s2-fig"]],
      ["Então o trabalho é força vezes deslocamento vezes o cosseno do ângulo entre eles. A unidade é newton vezes metro, que chamamos de joule.", ["s2-eq", "s2-u"]],
      ["Três casos para guardar: força a favor do movimento, trabalho positivo — ela fornece energia. Força perpendicular, trabalho zero — como o peso e a normal num carro andando no plano. Força contra o movimento, trabalho negativo — ela retira energia, como o atrito.", ["s2-t"]],
    ], {
      pads: [
        pad("s2-r1", "Por que só a componente paralela ao deslocamento realiza trabalho?", "O fator $\\cos\\theta$ é introduzido sem justificativa.", {
          anchor: "s2-eq",
          elements: [
            T("s2-r1-q", "Queremos mostrar: a componente perpendicular de $\\vec F$ não transfere energia ao movimento."),
            DER("s2-r1-d", [
              ["\\vec F = \\vec F_{\\parallel} + \\vec F_{\\perp}", "none", "decompus a força"],
              ["F_{\\parallel} = F\\cos\\theta \\quad F_{\\perp} = F\\sin\\theta", "implies", "componentes (cateto adjacente e oposto)"],
              ["\\vec F_{\\perp} \\text{ não altera a rapidez: só tenta mudar a direção ou comprimir o apoio}", "none", "aqui, é equilibrada pela normal"],
              ["W = F_{\\parallel}\\,d = F\\,d\\cos\\theta", "therefore", "", "result"],
            ]),
            T("s2-r1-c", "Teste: puxar uma mala com $F = 50\\,\\text{N}$ a $60^\\circ$ por $10\\,\\text{m}$ → $W = 50 \\cdot 10 \\cdot 0{,}5 = 250\\,\\text{J}$, metade do que daria puxando na horizontal ✓", "note", "intermediate"),
          ],
          say: [
            ["Por que entra o cosseno? Porque nem toda a força está ajudando o movimento.", ["s2-r1-q"]],
            ["Decomponho a força em duas: uma paralela ao deslocamento, $F\\cos\\theta$, e uma perpendicular, $F\\sin\\theta$. A perpendicular não acelera o bloco para a frente — ela só alivia ou aperta o bloco contra o chão, e o chão responde com a normal. Quem realmente empurra para a frente, e portanto fornece energia ao movimento, é a parte paralela. Então o trabalho é $F_{\\parallel} \\cdot d$, ou seja, $F d \\cos\\theta$.", ["s2-r1-d"]],
            ["Com uma mala puxada com $50$ newtons, inclinados $60^\\circ$, por dez metros: só metade da força ajuda, porque $\\cos 60^\\circ = 0{,}5$. Trabalho de $250$ joules. Puxar na horizontal renderia $500$.", ["s2-r1-c"]],
          ],
          questions: [["Segurar uma mochila parada é trabalho?", "Para a Física, não: sem deslocamento, $W = 0$. Você se cansa porque os músculos gastam energia internamente, mas nenhuma energia é transferida à mochila."]],
        }),
      ],
    }),
    step("s3", "development", "O teorema trabalho–energia cinética", "Deduzir que o trabalho da resultante é a variação da energia cinética.", [
      DER("s3-d", [
        ["W_R = F_R\\,d = (m\\,a)\\,d", "none", "força constante, na direção do movimento; 2ª lei"],
        ["a\\,d = \\dfrac{v^2 - v_0^2}{2}", "none", "Torricelli: $v^2 = v_0^2 + 2ad$"],
        ["W_R = m\\,\\dfrac{v^2 - v_0^2}{2} = \\dfrac{m v^2}{2} - \\dfrac{m v_0^2}{2}", "implies", "substituí $ad$", "intermediate"],
      ]),
      ROW("s3-row",
        [NOTE("s3-def", "definition", "Energia cinética", "$E_c = \\dfrac{m\\,v^2}{2}$ — energia associada ao movimento.")],
        [RES("s3-r", "Teorema trabalho–energia", "W_R = \\Delta E_c")],
      ),
    ], [
      ["Agora a ponte entre força e energia. O trabalho da força resultante é ela vezes o deslocamento. Pela segunda lei, a resultante é $ma$, então o trabalho é $m$ vezes $a d$. E Torricelli diz quanto vale $ad$: metade de $v^2 - v_0^2$. Substituindo, o trabalho vira $\\frac{mv^2}{2} - \\frac{mv_0^2}{2}$.", ["s3-d"]],
      ["A grandeza $\\frac{mv^2}{2}$ ganha um nome: energia cinética, a energia do movimento. E o resultado é o teorema trabalho–energia: o trabalho da força resultante é igual à variação da energia cinética. Trabalho positivo, o corpo ganha energia de movimento; negativo, perde.", ["s3-def", "s3-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "De onde vem $a\\,d = \\dfrac{v^2 - v_0^2}{2}$?", "A demonstração do teorema usa a equação de Torricelli, deduzida em outra aula.", {
          anchor: "s3-d",
          elements: [
            T("s3-r1-q", "Queremos mostrar (pelo gráfico $v \\times t$): $v^2 - v_0^2 = 2\\,a\\,d$ no MUV."),
            DER("s3-r1-d", [
              ["d = \\dfrac{(v_0 + v)\\,t}{2}", "none", "área do trapézio sob o gráfico $v \\times t$"],
              ["t = \\dfrac{v - v_0}{a}", "none", "de $v = v_0 + at$"],
              ["d = \\dfrac{(v + v_0)(v - v_0)}{2a} = \\dfrac{v^2 - v_0^2}{2a}", "implies", "substituí $t$; produto da soma pela diferença"],
              ["a\\,d = \\dfrac{v^2 - v_0^2}{2}", "implies", "multipliquei por $a$", "result"],
            ]),
            T("s3-r1-c", "No problema: $a = 2\\,\\text{m/s}^2$ e $d = 100\\,\\text{m}$ → $a\\,d = 200$; e $\\frac{20^2 - 0^2}{2} = 200$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A equação de Torricelli já apareceu na aula de MUV; aqui vai um caminho curto para ela, pelo gráfico da velocidade.", ["s3-r1-q"]],
            ["O deslocamento é a área do trapézio sob o gráfico: a média das velocidades vezes o tempo. O tempo, tiro da função da velocidade: $(v - v_0)/a$. Substituindo, em cima aparece $(v + v_0)(v - v_0)$, que é $v^2 - v_0^2$. Multiplicando por $a$: $ad = (v^2 - v_0^2)/2$.", ["s3-r1-d"]],
            ["Com os números do carro: aceleração $2$ e distância $100$ dão $200$; e $400$ sobre $2$ também dá $200$.", ["s3-r1-c"]],
          ],
          questions: [["E se a força não for constante?", "O teorema continua valendo: divide-se o caminho em trechos curtos em que a força é praticamente constante e somam-se os trabalhos (a área sob o gráfico $F \\times d$)."]],
        }),
      ],
    }),
    step("s4", "solution", "Item (a): o trabalho da resultante", "Aplicar o teorema trabalho–energia.", [
      T("s4-s", "(a) Trabalho da resultante", "subtitle"),
      DER("s4-d", [
        ["E_{c,f} = \\dfrac{1\\,000 \\cdot 20^2}{2} = 200\\,000\\,\\text{J}", "none", "", "data"],
        ["E_{c,i} = 0", "none", "parte do repouso"],
        ["W_R = \\Delta E_c = 2{,}0 \\times 10^5\\,\\text{J}", "implies", "", "intermediate"],
      ]),
      RES("s4-r", "Item (a)", "W_R = 2{,}0 \\times 10^5\\,\\text{J}"),
    ], [
      ["Item (a). Pelo teorema, não preciso nem saber a força: basta comparar as energias cinéticas.", ["s4-s"]],
      ["No fim: mil quilos vezes $20$ ao quadrado, $400$, dividido por dois: duzentos mil joules. No início, zero, porque estava parado. O trabalho da resultante é a diferença: $2{,}0 \\times 10^5$ joules.", ["s4-d"]],
      ["Resposta do item (a).", ["s4-r"]],
    ]),
    step("s5", "solution", "Item (b): conferindo com força e distância", "Calcular F e d pela dinâmica e confirmar W = F·d.", [
      T("s5-s", "(b) Pela dinâmica", "subtitle"),
      DER("s5-d", [
        ["a = \\dfrac{\\Delta v}{\\Delta t} = \\dfrac{20}{10} = 2{,}0\\,\\text{m/s}^2", "none", "", "intermediate"],
        ["F_R = m\\,a = 1\\,000 \\cdot 2{,}0 = 2{,}0 \\times 10^3\\,\\text{N}", "none", "2ª lei", "intermediate"],
        ["d = \\dfrac{20 \\cdot 10}{2} = 100\\,\\text{m}", "none", "área do triângulo sob $v \\times t$", "intermediate"],
        ["W = F_R\\,d = 2{,}0 \\times 10^3 \\cdot 100 = 2{,}0 \\times 10^5\\,\\text{J} \\;\\checkmark", "therefore", "o mesmo do item (a)", "result"],
      ]),
    ], [
      ["Item (b): o caminho \"longo\", pela dinâmica, para conferir.", ["s5-s"]],
      ["A aceleração: $20$ dividido por $10$, dois metros por segundo ao quadrado. A força resultante: mil vezes dois, dois mil newtons. A distância: a área do triângulo sob o gráfico da velocidade, $20$ vezes $10$ sobre $2$, cem metros. E o trabalho, força vezes distância: dois mil vezes cem, duzentos mil joules. Exatamente o que o teorema deu sem conta nenhuma de força.", ["s5-d"]],
    ]),
    step("s6", "solution", "Item (c): potência", "Definir potência e calcular a média e a final.", [
      NOTE("s6-def", "definition", "Potência média", "$P_m = \\dfrac{W}{\\Delta t}$ — rapidez com que a energia é transferida. Unidade: watt ($1\\,\\text{W} = 1\\,\\text{J/s}$)."),
      DER("s6-d", [
        ["P_m = \\dfrac{2{,}0 \\times 10^5}{10} = 2{,}0 \\times 10^4\\,\\text{W} = 20\\,\\text{kW}", "none", "", "intermediate"],
        ["P_m \\approx \\dfrac{20\\,000}{735} \\approx 27\\,\\text{cv}", "implies", "$1\\,\\text{cv} \\approx 735\\,\\text{W}$", "intermediate"],
      ]),
      ROW("s6-row",
        [RES("s6-r", "Item (c)", "P_m = 20\\,\\text{kW} \\approx 27\\,\\text{cv}")],
        [EQ("s6-fv", "P = F\\,v \\;\\Rightarrow\\; P_{\\text{final}} = 2\\,000 \\cdot 20 = 40\\,\\text{kW}", "variable", "md")],
      ),
    ], [
      ["Dois motores podem fornecer a mesma energia, mas um em menos tempo: esse é mais potente. Potência é energia por tempo, medida em watts — um joule por segundo.", ["s6-def"]],
      ["Duzentos mil joules em dez segundos: vinte mil watts, $20$ quilowatts. Em cavalos-vapor, unidade dos carros, cerca de $27$ cv.", ["s6-d"]],
      ["Item (c): $20\\,\\text{kW}$ de média. E um detalhe interessante: a potência instantânea é força vezes velocidade. Como a força é constante e a velocidade cresce, no fim o motor está entregando $40$ quilowatts — o dobro da média.", ["s6-r", "s6-fv"]],
    ], {
      newPage: true,
      pads: [
        pad("s6-r1", "Por que a potência também é $P = F\\,v$?", "A relação potência–velocidade é usada sem dedução.", {
          anchor: "s6-fv",
          elements: [
            DER("s6-r1-d", [
              ["P = \\dfrac{W}{\\Delta t} = \\dfrac{F\\,\\Delta s}{\\Delta t}", "none", "força constante, na direção do movimento"],
              ["P = F\\,\\dfrac{\\Delta s}{\\Delta t} = F\\,v", "implies", "intervalo curto: $\\Delta s/\\Delta t$ é a velocidade", "result"],
            ]),
            TAB("s6-r1-t", ["$t$ (s)", "$v$ (m/s)", "$P = F v$ (kW)"], [
              ["$0$", "$0$", "$0$"],
              ["$5$", "$10$", "$20$"],
              ["$10$", "$20$", "$40$"],
            ], "com $F = 2\\,000\\,\\text{N}$: a média de $0$ a $40$ é $20\\,\\text{kW}$ ✓", -1),
          ],
          say: [
            ["Potência é trabalho por tempo; e trabalho é força vezes deslocamento. Num intervalo curto, deslocamento dividido por tempo é a velocidade. Então a potência num instante é a força vezes a velocidade naquele instante.", ["s6-r1-d"]],
            ["No nosso carro, a força é sempre dois mil newtons e a velocidade cresce uniformemente: a potência vai de zero a $40$ quilowatts, passando por $20$ no meio. A média é $20$ — exatamente a potência média que calculamos. Tudo coerente.", ["s6-r1-t"]],
          ],
          questions: [["Por que carros reduzem a marcha para subir ladeiras?", "Com potência limitada, $P = Fv$: para obter mais força, o motor precisa trabalhar com menos velocidade. A marcha reduzida troca velocidade por força."]],
        }),
      ],
    }),
    step("s7", "conclusion", "A velocidade pesa ao quadrado", "Interpretar a dependência de Ec com v² e resumir a aula.", [
      TAB("s7-t", ["$v$ (m/s)", "$E_c$ (J)", "comparação"], [
        ["$10$", "$0{,}5 \\times 10^5$", "$\\times 1$"],
        ["$20$", "$2{,}0 \\times 10^5$", "$\\times 4$"],
        ["$40$", "$8{,}0 \\times 10^5$", "$\\times 16$"],
      ], "carro de $1\\,000\\,\\text{kg}$", -1),
      DER("s7-u", [
        ["[E_c] = \\text{kg}\\cdot\\dfrac{\\text{m}^2}{\\text{s}^2} = \\left(\\text{kg}\\,\\dfrac{\\text{m}}{\\text{s}^2}\\right)\\text{m} = \\text{N}\\cdot\\text{m} = \\text{J} \\;\\checkmark", "none", "energia e trabalho têm a mesma unidade", "intermediate"],
      ]),
      LIST("s7-sum", ["$W = F\\,d\\cos\\theta$", "$E_c = \\frac12 m v^2$", "$W_R = \\Delta E_c$", "$P_m = W/\\Delta t$ e $P = F\\,v$"], "check", "variable"),
    ], [
      ["Uma consequência importante: a energia cinética depende do quadrado da velocidade. Dobrando a velocidade, a energia quadruplica; quadruplicando, multiplica por dezesseis. É por isso que colisões em alta velocidade são tão mais destrutivas — e por isso a distância de frenagem cresce com $v^2$, como vimos no MUV.", ["s7-t"]],
      ["E as unidades fecham: quilograma vezes metro ao quadrado por segundo ao quadrado é newton vezes metro, o joule. Trabalho e energia são medidos na mesma unidade porque trabalho é energia transferida.", ["s7-u"]],
      ["Resumo: trabalho, $Fd\\cos\\theta$; energia cinética, $\\frac12 mv^2$; o teorema, trabalho da resultante igual à variação da energia cinética; e potência, energia por tempo, ou força vezes velocidade.", ["s7-sum"]],
    ]),
  ],
};
