/**
 * Física · 1º ano EM — Aula 11: impulso, quantidade de movimento e colisões.
 * Teorema do impulso (a partir da 2ª lei), conservação da quantidade de
 * movimento (a partir da 3ª lei) e energia nas colisões.
 * BNCC: EM13CNT101 (conservação da quantidade de movimento e da energia).
 */
import type { LessonContentInput } from "@qi/shared";
import { axes, DER, DIAG, EQ, ground, lbl, LIST, NOTE, pad, poly, rect, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_MOMENTO: LessonContentInput = {
  plan: {
    title: "Impulso, quantidade de movimento e colisões",
    statement:
      "Num pátio ferroviário, um vagão A de $2{,}0\\,\\text{t}$, a $3{,}0\\,\\text{m/s}$, colide com um vagão B de $1{,}0\\,\\text{t}$ em repouso, e os dois ficam engatados. Despreze o atrito com os trilhos durante a colisão. (a) Qual é a velocidade dos vagões logo após o engate? (b) Compare a energia cinética antes e depois da colisão. (c) Qual é o impulso recebido por cada vagão? Se o choque durou $0{,}40\\,\\text{s}$, qual foi a força média entre eles?",
    subject: "Física",
    topic: "Dinâmica — impulso, quantidade de movimento e colisões",
    subtopics: ["Quantidade de movimento", "Impulso de uma força", "Teorema do impulso", "Sistema isolado", "Conservação da quantidade de movimento", "Colisões elásticas e inelásticas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Demonstrar o teorema do impulso a partir da 2ª lei e a conservação da quantidade de movimento a partir da 3ª lei, aplicando-as a uma colisão e analisando a energia dissipada (BNCC EM13CNT101).",
    prerequisites: ["Leis de Newton", "Energia cinética", "Vetores (sinais em uma dimensão)"],
    finalAnswer: "(a) $v' = 2{,}0\\,\\text{m/s}$. (b) $E_c$: $9{,}0\\,\\text{kJ}$ antes e $6{,}0\\,\\text{kJ}$ depois ($3{,}0\\,\\text{kJ}$ dissipados). (c) $I_B = +2{,}0 \\times 10^3\\,\\text{N·s}$, $I_A = -2{,}0 \\times 10^3\\,\\text{N·s}$; força média $5{,}0 \\times 10^3\\,\\text{N}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Supor que a energia cinética também se conserva em toda colisão.",
        why: "Confunde-se a conservação da quantidade de movimento com a da energia cinética.",
        correction: "Num sistema isolado, $\\vec p$ total sempre se conserva; a energia cinética só se conserva nas colisões elásticas. Quando os corpos ficam juntos, ela sempre diminui.",
        stepId: "s5",
      },
      {
        mistake: "Somar quantidades de movimento sem considerar o sentido (sinal).",
        why: "Trata-se $p$ como escalar.",
        correction: "$\\vec p = m\\vec v$ é vetor: escolha um sentido positivo e use sinais. Dois corpos em sentidos opostos podem ter $p$ total nulo.",
        stepId: "s2",
      },
      {
        mistake: "Achar que o vagão maior exerce força maior no menor do que recebe dele.",
        why: "Intuição de que \"o mais pesado bate mais forte\".",
        correction: "Pela 3ª lei as forças são iguais e opostas a cada instante; o vagão leve muda MAIS a velocidade porque tem menos massa ($\\Delta v = I/m$).",
        stepId: "s3",
      },
    ],
    siblingProblem: {
      statement:
        "Dois patinadores, de $60\\,\\text{kg}$ e $40\\,\\text{kg}$, estão parados no gelo, um de frente para o outro, e se empurram. O de $60\\,\\text{kg}$ sai a $2{,}0\\,\\text{m/s}$. Com que velocidade sai o outro? De onde veio a energia cinética do sistema?",
      data: ["$m_1 = 60\\,\\text{kg}$, $v_1 = 2{,}0\\,\\text{m/s}$", "$m_2 = 40\\,\\text{kg}$", "inicialmente em repouso"],
      hint: "A quantidade de movimento total antes do empurrão é zero.",
      answer: "$0 = 60 \\cdot 2{,}0 + 40\\,v_2 \\Rightarrow v_2 = -3{,}0\\,\\text{m/s}$ (sentido oposto). A energia cinética final, $120 + 180 = 300\\,\\text{J}$, veio da energia química dos músculos.",
    },
  },
  steps: [
    step("s1", "introduction", "O engate dos vagões", "Apresentar a colisão e os dados.", [
      T("s1-t", "Quantidade de movimento e colisões", "title"),
      DIAG("s1-fig", [-0.6, 11.4], [-1.0, 3.2], [
        ground([-0.4, 0], [11.2, 0], "below"),
        rect([0.4, 0.15], [3.6, 1.9], "data", "none", "$A$ · $2{,}0\\,\\text{t}$"),
        rect([6.4, 0.15], [8.4, 1.6], "variable", "none", "$B$ · $1{,}0\\,\\text{t}$"),
        vc([1.0, 2.55], [4.4, 2.55], "data", "$3{,}0\\,\\text{m/s}$"),
        lbl([7.4, 2.4], "repouso", "variable", "center", "sm"),
        lbl([10.2, 1.0], "engatam", "gray", "center", "sm"),
      ], "full", "antes da colisão"),
      LIST("s1-dados", ["$m_A = 2\\,000\\,\\text{kg}$, $v_A = +3{,}0\\,\\text{m/s}$", "$m_B = 1\\,000\\,\\text{kg}$, $v_B = 0$", "depois: juntos, com velocidade $v'$", "duração do choque: $\\Delta t = 0{,}40\\,\\text{s}$"], "bullet", "data"),
    ], [
      ["Numa colisão, as forças entre os corpos são enormes e duram pouquíssimo — difíceis de medir. Mesmo assim, conseguimos prever o resultado com uma grandeza nova: a quantidade de movimento.", ["s1-t"]],
      ["O vagão A, de duas toneladas, vem a $3\\,\\text{m/s}$ e engata no vagão B, de uma tonelada, parado.", ["s1-fig"]],
      ["Em unidades do SI: dois mil e mil quilogramas; sentido positivo para a direita. Depois do engate, eles andam juntos com uma velocidade $v'$ que queremos descobrir.", ["s1-dados"]],
    ]),
    step("s2", "definitions", "Quantidade de movimento e impulso", "Definir p e I e deduzir o teorema do impulso.", [
      ROW("s2-row",
        [NOTE("s2-p", "definition", "Quantidade de movimento", "$\\vec p = m\\,\\vec v$ — vetor, mesmo sentido de $\\vec v$. Unidade: $\\text{kg}\\cdot\\text{m/s}$.")],
        [NOTE("s2-i", "definition", "Impulso de uma força", "$\\vec I = \\vec F\\,\\Delta t$ (força constante). Unidade: $\\text{N}\\cdot\\text{s}$.")],
      ),
      DER("s2-d", [
        ["\\vec F_R = m\\,\\vec a = m\\,\\dfrac{\\Delta \\vec v}{\\Delta t}", "none", "2ª lei com a definição de aceleração"],
        ["\\vec F_R\\,\\Delta t = m\\,\\vec v - m\\,\\vec v_0", "implies", "multipliquei por $\\Delta t$"],
      ]),
      RES("s2-r", "Teorema do impulso", "\\vec I_R = \\Delta\\vec p"),
    ], [
      ["Duas definições. A quantidade de movimento é massa vezes velocidade: um caminhão lento e uma bala rápida podem ter a mesma. É um vetor, com o sentido da velocidade. O impulso de uma força é ela vezes o tempo durante o qual ela age.", ["s2-p", "s2-i"]],
      ["E a ligação entre os dois sai direto da segunda lei: a força resultante é $m$ vezes a variação da velocidade dividida pelo tempo. Multiplicando pelo tempo, à esquerda fica o impulso e à direita, a variação de $mv$.", ["s2-d"]],
      ["Esse é o teorema do impulso: o impulso da resultante é igual à variação da quantidade de movimento. É a segunda lei de Newton escrita em outra forma.", ["s2-r"]],
    ], {
      pads: [
        pad("s2-r1", "E se a força variar durante o choque?", "O teorema foi deduzido com força constante; numa colisão real a força cresce e decresce rapidamente.", {
          anchor: "s2-d",
          elements: [
            T("s2-r1-q", "Queremos mostrar: com força variável, o impulso é a área sob o gráfico $F \\times t$, e o teorema continua valendo."),
            DIAG("s2-r1-f", [-0.6, 5.6], [-0.7, 3.4], [
              axes([0, 0], 5.2, 3.0, "$t$", "$F$"),
              poly([[0.4, 0], [1.2, 1.6], [2.0, 2.6], [2.8, 2.2], [3.6, 0.9], [4.2, 0]], "variable", "highlight", ""),
              sg([0.4, 1.4], [4.2, 1.4], "data", "none", "$F_m$", true),
              lbl([2.3, 0.7], "$I$ = área", "red", "center", "sm"),
            ], "md", "força de um choque real e sua força média"),
            DER("s2-r1-d", [
              ["I \\approx \\sum F_i\\,\\Delta t_i = \\sum m\\,\\Delta v_i", "none", "em cada fatia curta, $F$ quase constante"],
              ["I = m\\,(v - v_0) = \\Delta p", "implies", "as variações de velocidade se somam", "result"],
              ["F_m = \\dfrac{I}{\\Delta t}", "none", "força média: retângulo de mesma área", "intermediate"],
            ]),
          ],
          say: [
            ["Num choque de verdade, a força começa em zero, sobe muito e volta a zero. O impulso continua tendo sentido: é a área sob o gráfico da força pelo tempo — a mesma ideia de fatiar que usamos para o deslocamento.", ["s2-r1-q"]],
            ["Em cada fatia de tempo curtinha, a força é praticamente constante, e vale o teorema que acabamos de deduzir: $F_i \\Delta t_i = m\\Delta v_i$. Somando as fatias, à esquerda temos a área; à direita, todas as pequenas variações de velocidade somadas, que dão a variação total. E a força média é a altura de um retângulo com a mesma área e a mesma duração.", ["s2-r1-f", "s2-r1-d"]],
          ],
          questions: [["Por que o airbag protege?", "O impulso para frear a cabeça é fixo ($\\Delta p$ fixo). O airbag aumenta o tempo do choque, então a força média $F_m = \\Delta p/\\Delta t$ fica bem menor."]],
        }),
      ],
    }),
    step("s3", "development", "Conservação da quantidade de movimento", "Demonstrar, pela 3ª lei, que p total não muda na colisão.", [
      DER("s3-d", [
        ["\\vec F_{AB} = -\\vec F_{BA}", "none", "3ª lei, a cada instante do choque"],
        ["\\vec F_{AB}\\,\\Delta t = -\\vec F_{BA}\\,\\Delta t", "implies", "mesma duração para as duas forças"],
        ["\\Delta \\vec p_B = -\\Delta \\vec p_A", "implies", "teorema do impulso em cada vagão"],
        ["\\Delta \\vec p_A + \\Delta \\vec p_B = \\vec 0", "implies", "", "intermediate"],
      ]),
      RES("s3-r", "Sistema isolado", "\\vec p_{\\text{antes}} = \\vec p_{\\text{depois}}"),
      NOTE("s3-n", "warning", "Sistema isolado", "Vale quando a resultante das forças EXTERNAS é nula ou desprezível durante a interação (choques rápidos: atrito e outras forças externas mal têm tempo de agir)."),
    ], [
      ["Agora a lei de conservação. Durante o choque, A empurra B e B empurra A: pela terceira lei, essas forças são iguais e opostas a cada instante. E agem durante o mesmo intervalo de tempo — o tempo do contato. Então os impulsos também são iguais e opostos. Pelo teorema do impulso, o que um vagão ganha de quantidade de movimento, o outro perde.", ["s3-d"]],
      ["Somando: a variação total é zero. A quantidade de movimento do sistema antes do choque é igual à de depois.", ["s3-r"]],
      ["A condição é o sistema ser isolado: forças externas, como o atrito, desprezíveis durante a interação. Num choque rápido isso é uma ótima aproximação.", ["s3-n"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que podemos desprezar o atrito durante o choque?", "A conservação exige forças externas desprezíveis; o aluno pode objetar que há atrito e peso.", {
          anchor: "s3-n",
          elements: [
            T("s3-r1-q", "Queremos mostrar: o impulso do atrito durante os $0{,}40\\,\\text{s}$ do choque é pequeno perto do impulso trocado entre os vagões."),
            DER("s3-r1-d", [
              ["I_{\\text{atrito}} \\approx \\mu\\,m\\,g\\,\\Delta t \\approx 0{,}002 \\cdot 3\\,000 \\cdot 10 \\cdot 0{,}40 = 24\\,\\text{N·s}", "none", "atrito de rolamento de vagões é muito pequeno ($\\mu \\sim 0{,}002$)"],
              ["I_{\\text{choque}} = 2\\,000\\,\\text{N·s}", "none", "calculado no item (c)", "intermediate"],
              ["\\dfrac{24}{2\\,000} \\approx 1\\%", "therefore", "o erro da aproximação", "result"],
            ]),
            T("s3-r1-c", "Peso e normal são verticais e se equilibram: não alteram a quantidade de movimento horizontal.", "note", "intermediate"),
          ],
          say: [
            ["Você pode objetar: e o atrito com os trilhos? Vamos estimar o tamanho dele.", ["s3-r1-q"]],
            ["O atrito de rolamento de um vagão é muito pequeno — o coeficiente é da ordem de dois milésimos. Durante os $0{,}40$ segundos do choque, o impulso do atrito sobre os dois vagões é cerca de $24$ newtons-segundo. O impulso que um vagão dá no outro é de dois mil. O atrito altera o resultado em uns $1\\%$: desprezá-lo é uma aproximação excelente.", ["s3-r1-d"]],
            ["E o peso e a normal? São verticais e se cancelam; não mexem na quantidade de movimento horizontal, que é a que estamos usando.", ["s3-r1-c"]],
          ],
          questions: [["E depois do choque, o atrito importa?", "Sim: ao longo de muitos segundos, ele vai freando os vagões. Por isso a conservação se aplica \"imediatamente antes\" e \"imediatamente depois\" do choque."]],
        }),
      ],
    }),
    step("s4", "solution", "Item (a): a velocidade após o engate", "Aplicar a conservação.", [
      T("s4-s", "(a) Conservação de $p$", "subtitle"),
      DER("s4-d", [
        ["m_A v_A + m_B v_B = (m_A + m_B)\\,v'", "none", "antes = depois (engatados)"],
        ["2\\,000 \\cdot 3{,}0 + 1\\,000 \\cdot 0 = 3\\,000\\,v'", "implies", "", "data"],
        ["v' = \\dfrac{6\\,000}{3\\,000} = 2{,}0\\,\\text{m/s}", "implies", "", "intermediate"],
      ]),
      RES("s4-r", "Item (a)", "v' = 2{,}0\\,\\text{m/s}"),
    ], [
      ["Item (a). Antes: só A se move, com quantidade de movimento de $2\\,000 \\cdot 3 = 6\\,000$. Depois: os dois juntos, três mil quilos, com velocidade $v'$.", ["s4-s"]],
      ["Igualando: $6\\,000 = 3\\,000\\,v'$, então $v' = 2$ metros por segundo, no mesmo sentido em que A vinha.", ["s4-d"]],
      ["Resposta do item (a).", ["s4-r"]],
    ]),
    step("s5", "solution", "Item (b): e a energia?", "Comparar a energia cinética antes e depois e classificar a colisão.", [
      DER("s5-d", [
        ["E_{c,\\text{antes}} = \\dfrac{2\\,000 \\cdot 3{,}0^2}{2} = 9{,}0\\,\\text{kJ}", "none", "", "data"],
        ["E_{c,\\text{depois}} = \\dfrac{3\\,000 \\cdot 2{,}0^2}{2} = 6{,}0\\,\\text{kJ}", "none", "", "data"],
        ["\\Delta E_c = -3{,}0\\,\\text{kJ}", "implies", "um terço virou calor, som e deformação", "intermediate"],
      ]),
      TAB("s5-t", ["tipo de colisão", "$\\vec p$ total", "$E_c$ total", "exemplo"], [
        ["elástica", "conserva", "conserva", "bolas de bilhar (quase)"],
        ["parcialmente inelástica", "conserva", "diminui", "bola que quica"],
        ["perfeitamente inelástica", "conserva", "diminui o máximo", "corpos ficam juntos (nosso caso)"],
      ], "", 2),
    ], [
      ["Item (b). Antes, a energia cinética era nove mil joules. Depois, com três mil quilos a $2\\,\\text{m/s}$, seis mil. Sumiram três mil joules de energia cinética — um terço. Viraram calor, som e a deformação do engate.", ["s5-d"]],
      ["Isso classifica a colisão. Em toda colisão de um sistema isolado a quantidade de movimento se conserva; a energia cinética só se conserva nas elásticas. Quando os corpos ficam grudados, a colisão é perfeitamente inelástica, e a perda de energia cinética é a maior possível.", ["s5-t"]],
    ], { newPage: true }),
    step("s6", "verification", "Item (c): impulsos e força média", "Calcular os impulsos, conferir a 3ª lei e a força média.", [
      DER("s6-d", [
        ["I_B = \\Delta p_B = 1\\,000\\,(2{,}0 - 0) = +2{,}0 \\times 10^3\\,\\text{N·s}", "none", "B é empurrado para a frente", "intermediate"],
        ["I_A = \\Delta p_A = 2\\,000\\,(2{,}0 - 3{,}0) = -2{,}0 \\times 10^3\\,\\text{N·s}", "none", "A é freado", "intermediate"],
        ["I_A + I_B = 0 \\;\\checkmark", "therefore", "iguais e opostos: 3ª lei", "result"],
      ]),
      DER("s6-f", [
        ["F_m = \\dfrac{|I|}{\\Delta t} = \\dfrac{2{,}0 \\times 10^3}{0{,}40} = 5{,}0 \\times 10^3\\,\\text{N}", "none", "força média entre os vagões", "intermediate"],
      ]),
      LIST("s6-sum", ["$\\vec p = m\\vec v$ e $\\vec I = \\vec F\\Delta t$", "teorema do impulso: $\\vec I_R = \\Delta \\vec p$", "sistema isolado: $\\vec p$ total se conserva (3ª lei)", "$E_c$ só se conserva em colisões elásticas"], "check", "variable"),
    ], [
      ["Item (c). O vagão B ganhou dois mil de quantidade de movimento: esse é o impulso que recebeu. O vagão A perdeu dois mil: impulso de menos dois mil. Somados, zero — a terceira lei confirmada nos números. Repare que B, mais leve, mudou mais a velocidade (de zero a dois) do que A (de três a dois): mesmo impulso, massas diferentes.", ["s6-d"]],
      ["Se o choque durou $0{,}40$ segundo, a força média entre os vagões foi de dois mil dividido por $0{,}40$: cinco mil newtons — o peso de meia tonelada.", ["s6-f"]],
      ["Resumo: quantidade de movimento e impulso; o teorema do impulso vem da segunda lei; a conservação, da terceira; e a energia cinética só se conserva em colisões elásticas.", ["s6-sum"]],
    ]),
  ],
};
