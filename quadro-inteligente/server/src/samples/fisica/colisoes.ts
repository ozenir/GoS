/**
 * Física · Mecânica — Colisões.
 * Choque como interação curta e intensa (sistema isolado), conservação da
 * quantidade de movimento, coeficiente de restituição, colisões elástica,
 * parcialmente elástica e perfeitamente inelástica, energia dissipada.
 * BNCC: EM13CNT101 (conservação) e EM13CNT204.
 */
import type { LessonContentInput } from "@qi/shared";
import { block, DER, DIAG, EQ, ground, LIST, NOTE, pad, RES, step, T, TAB, vc } from "../kit.ts";

export const F_COLISOES: LessonContentInput = {
  plan: {
    title: "Colisões: quantidade de movimento e coeficiente de restituição",
    statement:
      "Num trilho horizontal, o vagão A, de massa $2{,}0\\,\\text{t}$ e velocidade $3{,}0\\,\\text{m/s}$, alcança o vagão B, de $1{,}0\\,\\text{t}$, parado. Despreze o atrito. (a) Se os vagões engatam, qual a velocidade do conjunto e quanta energia cinética é dissipada? (b) Se a colisão for elástica, quais as velocidades depois do choque? (c) E se o coeficiente de restituição for $0{,}5$?",
    subject: "Física",
    topic: "Colisões — conservação da quantidade de movimento e coeficiente de restituição",
    subtopics: ["Sistema isolado no choque", "Quantidade de movimento", "Conservação de Q", "Coeficiente de restituição", "Colisão elástica", "Parcialmente elástica", "Perfeitamente inelástica", "Energia dissipada"],
    level: "Ensino Médio",
    learningObjective:
      "Aplicar a conservação da quantidade de movimento e o coeficiente de restituição para prever o resultado de colisões unidimensionais e calcular a energia dissipada (BNCC EM13CNT101 e EM13CNT204).",
    prerequisites: ["Impulso e Quantidade de Movimento", "Energia cinética"],
    finalAnswer:
      "(a) $v = 2{,}0\\,\\text{m/s}$; dissipa $3\\,000\\,\\text{J}$ (um terço da energia). (b) $v_A' = 1{,}0\\,\\text{m/s}$, $v_B' = 4{,}0\\,\\text{m/s}$. (c) $v_A' = 1{,}5\\,\\text{m/s}$, $v_B' = 3{,}0\\,\\text{m/s}$ (dissipa $2\\,250\\,\\text{J}$).",
    estimatedMinutes: 40,
    commonMistakes: [
      {
        mistake: "Achar que a energia cinética se conserva em toda colisão.",
        why: "Confunde as duas leis de conservação.",
        correction: "A quantidade de movimento se conserva em todo choque (sistema isolado); a energia cinética, só no elástico. Nos demais, parte vira calor, som e deformação.",
        stepId: "s4",
      },
      {
        mistake: "Somar as quantidades de movimento sem os sinais.",
        why: "Trata velocidade como número positivo.",
        correction: "$Q$ é vetor: escolha um sentido positivo e dê sinal negativo a quem anda ao contrário.",
        stepId: "s2",
      },
      {
        mistake: "Calcular o coeficiente de restituição com as velocidades de cada corpo, e não com as relativas.",
        why: "Lembra de \"depois sobre antes\" sem saber de quê.",
        correction: "$e$ compara a velocidade com que se AFASTAM com a velocidade com que se APROXIMAVAM: diferenças de velocidade.",
        stepId: "s3",
      },
    ],
    siblingProblem: {
      statement:
        "Uma bola de $0{,}20\\,\\text{kg}$ a $6{,}0\\,\\text{m/s}$ bate de frente numa bola igual, parada. Calcule as velocidades depois do choque se ele for (a) elástico e (b) perfeitamente inelástico. Quanta energia se perde em (b)?",
      data: ["massas iguais, $0{,}20\\,\\text{kg}$", "$v_A = 6{,}0\\,\\text{m/s}$, $v_B = 0$"],
      hint: "Massas iguais em choque elástico trocam de velocidade.",
      answer: "(a) A para e B sai a $6{,}0\\,\\text{m/s}$. (b) Ambas a $3{,}0\\,\\text{m/s}$; perde-se metade da energia: $3{,}6 - 1{,}8 = 1{,}8\\,\\text{J}$.",
    },
  },
  steps: [
    step("s1", "introduction", "O que acontece num choque", "Caracterizar a colisão e por que o sistema pode ser tratado como isolado.", [
      T("s1-t", "Colisões", "title"),
      DIAG("s1-f", [-0.4, 10.4], [-0.8, 2.6], [
        ground([0, 0], [10, 0], "below"),
        block([2.2, 0.75], 1.4, "data", "A · 2,0 t"),
        block([6.6, 0.55], 1.0, "variable", "B · 1,0 t"),
        vc([3.1, 1.85], [5.0, 1.85], "data", "$3{,}0\\,\\text{m/s}$"),
      ], "md", "antes do choque: B está parado"),
      LIST("s1-l", [
        "choque: interação muito curta e muito intensa",
        "forças internas (entre A e B) ≫ forças externas (atrito, por exemplo)",
        "durante o choque, o sistema A + B se comporta como isolado",
      ], "arrow", "variable"),
    ], [
      ["Uma colisão é uma interação curta e intensa: em milésimos de segundo, os corpos trocam forças enormes. No nosso problema, o vagão A, de duas toneladas, alcança o vagão B, parado.", ["s1-t", "s1-f"]],
      ["Durante esse instante, as forças entre A e B são muito maiores que qualquer força de fora — atrito, por exemplo. Por isso, durante o choque, tratamos o sistema A mais B como isolado. É isso que permite prever o resultado.", ["s1-l"]],
    ]),

    step("s2", "concepts", "A quantidade de movimento se conserva", "Enunciar a conservação de Q no choque.", [
      EQ("s2-q", "\\vec Q = m\\,\\vec v", "ink", "lg"),
      EQ("s2-eq", "\\vec Q_{\\text{antes}} = \\vec Q_{\\text{depois}} \\;\\Rightarrow\\; m_A v_A + m_B v_B = m_A v_A' + m_B v_B'", "result", "lg"),
      NOTE("s2-n", "warning", "Sinais", "Escolha um sentido positivo. Velocidade no sentido contrário entra com sinal negativo."),
    ], [
      ["A grandeza que se conserva é a quantidade de movimento, massa vezes velocidade — um vetor.", ["s2-q"]],
      ["Num sistema isolado, a quantidade de movimento total antes é igual à total depois. Em uma dimensão: a soma de massa vezes velocidade dos dois, antes, igual à mesma soma depois.", ["s2-eq"]],
      ["Cuidado com os sinais: escolha um sentido como positivo; quem anda ao contrário entra negativo.", ["s2-n"]],
    ], {
      newPage: true,
      pads: [
        pad("s2-r1", "Por que $Q$ se conserva no choque?", "A conservação é enunciada; vale ligá-la à 3ª lei de Newton.", {
          anchor: "s2-eq",
          elements: [
            DER("s2-r1-d", [
              ["\\vec F_{BA} = -\\vec F_{AB}", "none", "3ª lei: ação e reação"],
              ["\\Delta \\vec Q_A = \\vec F_{BA}\\,\\Delta t, \\quad \\Delta \\vec Q_B = \\vec F_{AB}\\,\\Delta t", "none", "teorema do impulso, mesmo $\\Delta t$"],
              ["\\Delta \\vec Q_A + \\Delta \\vec Q_B = \\vec 0", "therefore", "o que um ganha, o outro perde", "result"],
            ]),
          ],
          say: [
            ["Durante o choque, A empurra B e B empurra A com forças iguais e opostas, pelo mesmo tempo. O impulso que A recebe é o oposto do que B recebe. Então a variação da quantidade de movimento de A cancela a de B: o total não muda.", ["s2-r1-d"]],
          ],
          questions: [["E as forças externas, como o atrito?", "Existem, mas são pequenas perto das forças do choque e agem por um tempo curtíssimo: o impulso delas durante a colisão é desprezível."]],
        }),
      ],
    }),

    step("s3", "concepts", "O coeficiente de restituição", "Definir e e classificar as colisões.", [
      EQ("s3-e", "e = \\dfrac{\\text{velocidade relativa de afastamento}}{\\text{velocidade relativa de aproximação}} = \\dfrac{v_B' - v_A'}{v_A - v_B}", "result", "md"),
      TAB("s3-t", ["tipo", "$e$", "energia cinética", "exemplo"], [
        ["elástica", "$1$", "conservada", "bolas de bilhar (quase)"],
        ["parcialmente elástica", "$0 < e < 1$", "parte dissipada", "bola de futebol no chão"],
        ["perfeitamente inelástica", "$0$", "máxima perda", "vagões que engatam"],
      ], "$Q$ se conserva nas três", 1),
    ], [
      ["Para saber COMO os corpos saem do choque, falta uma informação: o coeficiente de restituição. Ele compara a rapidez com que os corpos se afastam depois com a rapidez com que se aproximavam antes.", ["s3-e"]],
      ["Com $e = 1$, saem tão rápido quanto chegaram: colisão elástica, energia cinética conservada. Com $e = 0$, não se afastam — grudam: perfeitamente inelástica, a maior perda de energia. Entre os dois, parcialmente elástica. Em todas, a quantidade de movimento se conserva.", ["s3-t"]],
    ]),

    step("s4", "solution", "Item (a): os vagões engatam", "Usar Q e calcular a energia dissipada.", [
      DER("s4-d", [
        ["2{,}0 \\cdot 3{,}0 + 1{,}0 \\cdot 0 = (2{,}0 + 1{,}0)\\,v", "none", "massas em toneladas; Q conservada", "data"],
        ["v = \\dfrac{6{,}0}{3{,}0} = 2{,}0\\,\\text{m/s}", "implies", "", "intermediate"],
        ["E_c^{\\text{antes}} = \\tfrac{1}{2}\\cdot 2\\,000 \\cdot 3^2 = 9\\,000\\,\\text{J}", "none", ""],
        ["E_c^{\\text{depois}} = \\tfrac{1}{2}\\cdot 3\\,000 \\cdot 2^2 = 6\\,000\\,\\text{J}", "none", ""],
        ["E_{\\text{diss}} = 3\\,000\\,\\text{J}", "therefore", "um terço da energia", "intermediate"],
      ]),
      RES("s4-r", "Item (a)", "v = 2{,}0\\,\\text{m/s};\\quad E_{\\text{diss}} = 3\\,000\\,\\text{J}"),
    ], [
      ["Item (a). Engatados, saem juntos com uma velocidade só. Quantidade de movimento antes: 2 toneladas vezes 3, mais zero. Depois: 3 toneladas vezes $v$. Então $v$ = 2 m/s. Posso deixar as massas em toneladas porque elas aparecem nos dois lados.", ["s4-d"]],
      ["E a energia? Antes, 9 000 joules; depois, 6 000. Sumiram 3 000 joules — um terço —, que viraram calor, som e a deformação do engate. A quantidade de movimento se conservou; a energia cinética, não.", ["s4-r"]],
    ], { newPage: true }),

    step("s5", "solution", "Item (b): colisão elástica", "Resolver o sistema com Q e e = 1.", [
      DER("s5-d", [
        ["2 v_A' + 1 v_B' = 6", "none", "conservação de $Q$ (t, m/s)", "data"],
        ["v_B' - v_A' = 1 \\cdot (3 - 0) = 3", "none", "$e = 1$", "data"],
        ["3 v_A' = 3 \\Rightarrow v_A' = 1{,}0\\,\\text{m/s}; \\quad v_B' = 4{,}0\\,\\text{m/s}", "implies", "subtraí as equações", "intermediate"],
        ["E_c' = \\tfrac{1}{2}(2\\,000 \\cdot 1^2 + 1\\,000 \\cdot 4^2) = 9\\,000\\,\\text{J} \\;\\checkmark", "therefore", "nada se perde", "result"],
      ]),
      RES("s5-r", "Item (b)", "v_A' = 1{,}0\\,\\text{m/s};\\quad v_B' = 4{,}0\\,\\text{m/s}"),
    ], [
      ["Item (b). Duas incógnitas, duas equações. A conservação: $2v_A' + v_B' = 6$. A restituição com $e = 1$: B se afasta de A com a mesma rapidez com que A se aproximava, 3 m/s.", ["s5-d"]],
      ["Subtraindo, $v_A' = 1$ m/s e $v_B' = 4$ m/s: o vagão leve dispara, o pesado continua devagar. E conferindo a energia: 1 000 mais 8 000, os mesmos 9 000 joules. Elástica de verdade.", ["s5-r"]],
    ], {
      pads: [
        pad("s5-r1", "E se as massas fossem iguais?", "O caso de massas iguais aparece muito em provas (pêndulo de Newton, bilhar).", {
          anchor: "s5-d",
          elements: [
            DER("s5-r1-d", [
              ["v_A' + v_B' = v_A", "none", "$Q$ com $m_A = m_B$"],
              ["v_B' - v_A' = v_A", "none", "$e = 1$"],
              ["v_A' = 0, \\quad v_B' = v_A", "therefore", "trocam de velocidade", "result"],
            ]),
            T("s5-r1-c", "Bilhar: a bola branca para e a outra sai com a velocidade dela. Pêndulo de Newton: uma bola entra, uma sai.", "note", "intermediate"),
          ],
          say: [
            ["Com massas iguais, as duas equações ficam $v_A' + v_B' = v_A$ e $v_B' - v_A' = v_A$. Somando, $v_B' = v_A$; e $v_A' = 0$. Numa colisão elástica frontal entre massas iguais, elas trocam de velocidade.", ["s5-r1-d"]],
            ["É a tacada seca do bilhar, em que a branca para; e o pêndulo de Newton, em que uma bola entra e uma bola sai do outro lado.", ["s5-r1-c"]],
          ],
        }),
      ],
    }),

    step("s6", "solution", "Item (c): restituição 0,5", "Resolver uma colisão parcialmente elástica.", [
      DER("s6-d", [
        ["2 v_A' + v_B' = 6", "none", "$Q$", "data"],
        ["v_B' - v_A' = 0{,}5 \\cdot 3 = 1{,}5", "none", "$e = 0{,}5$", "data"],
        ["v_A' = 1{,}5\\,\\text{m/s}; \\quad v_B' = 3{,}0\\,\\text{m/s}", "implies", "", "intermediate"],
        ["E_c' = \\tfrac{1}{2}(2\\,000 \\cdot 1{,}5^2 + 1\\,000 \\cdot 3^2) = 6\\,750\\,\\text{J}", "implies", "dissipa $2\\,250\\,\\text{J}$"],
      ]),
      RES("s6-r", "Item (c)", "v_A' = 1{,}5\\,\\text{m/s};\\quad v_B' = 3{,}0\\,\\text{m/s}"),
    ], [
      ["Item (c). Mesma conservação; mas agora eles se afastam a metade de 3, 1,5 m/s. Resolvendo: A fica com 1,5 e B com 3 m/s.", ["s6-d"]],
      ["A energia depois é 6 750 joules: perdeu 2 250 — menos que no engate, mais que no elástico. É o caso intermediário.", ["s6-r"]],
    ]),

    step("s7", "verification", "Os três choques lado a lado", "Comparar Q e energia nos três casos e resumir.", [
      TAB("s7-t", ["choque", "$e$", "$v_A'$", "$v_B'$", "$Q$ (kg·m/s)", "$E_c$ (J)"], [
        ["engatam", "$0$", "$2{,}0$", "$2{,}0$", "$6\\,000$", "$6\\,000$"],
        ["parcial", "$0{,}5$", "$1{,}5$", "$3{,}0$", "$6\\,000$", "$6\\,750$"],
        ["elástico", "$1$", "$1{,}0$", "$4{,}0$", "$6\\,000$", "$9\\,000$"],
      ], "Q sempre 6 000; a energia depende de e", -1),
      LIST("s7-sum", [
        "choque: sistema isolado → $Q_{\\text{antes}} = Q_{\\text{depois}}$ (com sinais)",
        "$e$ = afastamento ÷ aproximação (velocidades relativas)",
        "elástico: $E_c$ conservada; inelástico: grudam e perdem o máximo",
        "massas iguais em choque elástico: trocam de velocidade",
      ], "check", "variable"),
    ], [
      ["Os três casos lado a lado. A coluna da quantidade de movimento é sempre 6 000 — ela não depende do tipo de choque. A energia sim: quanto maior o $e$, menos se perde. E confira o caso parcial: está entre os outros dois em tudo.", ["s7-t"]],
      ["Resumo: no choque, conserve a quantidade de movimento, com sinais; o coeficiente de restituição dá a segunda equação; só o elástico conserva a energia cinética.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "collision",
    title: "Os vagões do problema",
    goal: "Comparar o mesmo choque com e = 0, 0,5 e 1: Q sempre igual, energia diferente.",
    params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 0 }],
    experiments: [
      { id: "e1", title: "Item (a): engatam", instruction: "A (2 t, 3 m/s) contra B (1 t, parado), choque inelástico.", params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 0 }], question: "Qual a velocidade do conjunto? Quanto de energia se perde?", answer: "2,0 m/s; a barra de energia cai de 9 kJ para 6 kJ — 3 kJ dissipados. A barra de Q não muda." },
      { id: "e2", title: "Item (b): elástico", instruction: "Mesmos vagões, choque elástico.", params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 1 }], question: "Com que velocidades eles saem?", answer: "A com 1,0 m/s e B com 4,0 m/s; a energia cinética fica nos 9 kJ." },
      { id: "e3", title: "Item (c): parcialmente elástico", instruction: "Mesmos vagões, e = 0,5.", params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 0.5 }], question: "E agora?", answer: "A com 1,5 m/s e B com 3,0 m/s; perdem-se 2,25 kJ." },
      { id: "e4", title: "Massas iguais", instruction: "Dois vagões de 1 t; A a 3 m/s contra B parado, elástico.", params: [{ key: "mA", value: 1 }, { key: "vA", value: 3 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 1 }], question: "O que acontece com A?", answer: "Para: os vagões trocam de velocidade, como no bilhar." },
    ],
    studentQuestions: [{ question: "Para onde vai a energia que some no choque inelástico?", answer: "Para a deformação do engate, o aquecimento das peças e o som da batida: a energia total se conserva, só deixa de ser cinética." }],
  },
};
