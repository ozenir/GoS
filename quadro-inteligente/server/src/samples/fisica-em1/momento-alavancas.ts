/**
 * Física · 1º ano EM — Estática do corpo extenso: momento de uma força e alavancas.
 * Momento (torque), braço da força, condições de equilíbrio do corpo
 * extenso, gangorra, alavancas e centro de massa.
 * BNCC: EM13CNT204 e EM13CNT301.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, LIST, NOTE, pad, poly, RES, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_MOMENTO_ALAVANCAS: LessonContentInput = {
  plan: {
    title: "Momento de uma força, alavancas e equilíbrio do corpo extenso",
    statement:
      "Uma gangorra de $4{,}0\\,\\text{m}$, de massa desprezível, está apoiada no meio. A criança A, de $30\\,\\text{kg}$, senta-se a $1{,}6\\,\\text{m}$ do apoio. (a) A que distância do apoio, do outro lado, deve sentar-se a criança B, de $40\\,\\text{kg}$, para a gangorra ficar em equilíbrio na horizontal? (b) Qual a força que o apoio exerce? (c) Com um pé de cabra de $1{,}0\\,\\text{m}$, apoiado a $10\\,\\text{cm}$ da ponta que fica sob uma pedra, que força mínima é preciso aplicar na outra ponta para equilibrar uma carga de $900\\,\\text{N}$? Use $g = 10\\,\\text{m/s}^2$.",
    subject: "Física",
    topic: "Estática — momento de uma força e equilíbrio do corpo extenso",
    subtopics: ["Momento (torque) de uma força", "Braço de alavanca", "Condições de equilíbrio do corpo extenso", "Gangorra", "Tipos de alavanca", "Centro de massa"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Calcular o momento de uma força, aplicar as duas condições de equilíbrio do corpo extenso ($\\sum \\vec F = \\vec 0$ e $\\sum M = 0$) e reconhecer o funcionamento das alavancas (BNCC EM13CNT204).",
    prerequisites: ["Aula de equilíbrio do ponto material", "Aula 7: leis de Newton"],
    finalAnswer: "(a) $1{,}2\\,\\text{m}$; (b) $700\\,\\text{N}$; (c) $100\\,\\text{N}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que a criança mais pesada deve sentar mais longe do apoio.",
        why: "Intuição invertida.",
        correction: "Momento é força × braço: para compensar um peso maior, o braço tem de ser menor. $400 \\times d = 300 \\times 1{,}6$ dá $d = 1{,}2\\,\\text{m}$.",
        stepId: "s4",
      },
      {
        mistake: "Usar a distância até o ponto de aplicação mesmo com a força inclinada.",
        why: "Esquece que o braço é a distância perpendicular à linha de ação.",
        correction: "Com a força fazendo ângulo $\\theta$ com a barra, o momento é $F\\,d\\sin\\theta$: só a componente perpendicular gira.",
        stepId: "s2",
      },
      {
        mistake: "Esquecer a força do apoio ao verificar o equilíbrio de forças.",
        why: "Pensa só em momentos.",
        correction: "O corpo extenso exige as duas condições: momentos nulos e forças nulas. O apoio empurra para cima com o peso total, $700\\,\\text{N}$.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Uma barra homogênea de $2{,}0\\,\\text{m}$ e $5{,}0\\,\\text{kg}$ está apoiada a $0{,}50\\,\\text{m}$ de uma extremidade. Que massa deve ser pendurada nessa extremidade para a barra ficar em equilíbrio?",
      data: ["$L = 2{,}0\\,\\text{m}$, $M = 5{,}0\\,\\text{kg}$", "apoio a $0{,}50\\,\\text{m}$ da ponta"],
      hint: "O peso da barra age no centro, a $0{,}50\\,\\text{m}$ do apoio, do outro lado.",
      answer: "$m \\cdot 0{,}50 = 5{,}0 \\cdot 0{,}50 \\Rightarrow m = 5{,}0\\,\\text{kg}$. (É a ideia da questão do saco de arroz do ENEM 2015.)",
    },
  },
  steps: [
    step("s1", "introduction", "Por que a maçaneta fica longe da dobradiça?", "Mostrar que o efeito de girar depende da força e da distância.", [
      T("s1-t", "Momento de uma força", "title"),
      DIAG("s1-fig", [-0.6, 7], [-0.6, 3.6], [
        sg([0, 0], [0, 3.2], "ink", "none", "dobradiça", false, "bold"),
        { kind: "rect", from: [0, 0.4], to: [6, 2.8], ink: "gray", fill: "none", dashed: false, label: "" },
        vc([5.6, 1.6], [5.6, 3.3], "data", "longe: fácil"), vc([1, 1.6], [1, 3.3], "red", "perto: difícil"),
      ], "md", "porta vista de cima"),
      NOTE("s1-n", "info", "Corpo extenso", "Até agora tratamos corpos como pontos. Mas uma porta, uma gangorra ou uma ponte podem girar: o ponto de aplicação das forças passa a importar."),
    ], [
      ["Hoje: o que faz um corpo girar.", ["s1-t"]],
      ["Tente abrir uma porta empurrando perto da dobradiça: é difícil. Longe dela, na maçaneta, é fácil. A mesma força tem efeito de rotação diferente conforme a distância ao eixo.", ["s1-fig"]],
      ["Quando o corpo pode girar, não basta somar as forças: importa onde cada uma atua. São os corpos extensos.", ["s1-n"]],
    ]),
    step("s2", "concepts", "Momento de uma força", "Definir momento, braço e sentido.", [
      EQ("s2-eq", "M = F \\cdot d", "result", "xl"),
      DIAG("s2-fig", [-0.6, 7], [-1, 3.4], [
        sg([0, 0], [6, 0], "ink", "none", "", false, "bold"), { kind: "point", at: [0, 0], label: "O (eixo)", ink: "ink" },
        vc([5, 0], [6.2, 2.4], "data", "$\\vec F$"),
        sg([0, 0], [5, 0], "gray", "both", "$r$", true),
        { kind: "angle", vertex: [5, 0], from: [6, 0], to: [6.2, 2.4], radius: 0.7, label: "$\\theta$", ink: "variable", arrow: false, right: false },
        vc([5, 0], [5, 2.15], "intermediate", "$F\\sin\\theta$"),
      ], "md", "só a componente perpendicular gira"),
      TAB("s2-tab", ["", ""], [["$d$ (braço)", "distância do eixo à linha de ação da força; com força inclinada, $d = r\\sin\\theta$"], ["unidade", "$\\text{N} \\cdot \\text{m}$"], ["sinal", "anti-horário $+$, horário $-$ (convenção)"]], ""),
    ], [
      ["O momento — ou torque — mede a capacidade de uma força girar um corpo: força vezes braço. O braço é a distância do eixo até a linha de ação da força.", ["s2-eq"]],
      ["Se a força é inclinada, só a componente perpendicular à barra gira; a outra puxa a barra ao longo de si mesma. Por isso o momento é $F\\,r\\sin\\theta$: máximo com a força perpendicular, zero com a força apontando para o eixo.", ["s2-fig"]],
      ["Unidade: newton vezes metro. E o sentido: costuma-se tomar anti-horário como positivo e horário como negativo.", ["s2-tab"]],
    ]),
    step("s3", "development", "As duas condições de equilíbrio", "Enunciar as condições de equilíbrio do corpo extenso.", [
      DER("s3-d", [
        ["\\sum \\vec F = \\vec 0", "none", "não translada (equilíbrio do ponto)"],
        ["\\sum M = 0 \\text{ (em relação a qualquer ponto)}", "none", "não gira", "result"],
      ], "vertical", "lg"),
      NOTE("s3-n", "tip", "Escolha o polo esperto", "Os momentos podem ser calculados em relação a qualquer ponto. Escolha o ponto onde atua uma força desconhecida: ela some da equação (braço zero)."),
      NOTE("s3-cm", "definition", "Centro de massa", "O peso de um corpo extenso age como se estivesse todo no centro de massa. Barra homogênea: no meio."),
    ], [
      ["Para um corpo extenso ficar em equilíbrio, duas condições: a resultante das forças é zero — senão ele se desloca — e a soma dos momentos é zero — senão ele gira.", ["s3-d"]],
      ["Truque de prova: como os momentos podem ser calculados em relação a qualquer ponto, escolha o ponto de uma força que você não conhece. Ela tem braço zero e desaparece da conta.", ["s3-n"]],
      ["E o peso do próprio corpo? Ele age no centro de massa — numa barra homogênea, bem no meio.", ["s3-cm"]],
    ], {
      pads: [
        pad("s3-r1", "Por que o polo pode ser qualquer ponto?", "Justifica a liberdade de escolha do polo quando a resultante é nula.", {
          anchor: "s3-d",
          elements: [
            T("s3-r1-q", "Queremos mostrar: se $\\sum \\vec F = \\vec 0$ e $\\sum M_O = 0$ em relação a um ponto O, então $\\sum M = 0$ em relação a qualquer outro ponto O'."),
            DER("s3-r1-d", [
              ["\\text{trocar O por O', a } \\Delta x \\text{ ao lado: cada braço muda de } \\Delta x", "none", "forças verticais, para simplificar"],
              ["\\sum M_{O'} = \\sum M_O - \\Delta x \\sum F", "implies", "cada momento ganha $-F\\,\\Delta x$"],
              ["\\sum F = 0 \\Rightarrow \\sum M_{O'} = \\sum M_O = 0", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Por que posso escolher qualquer ponto para calcular os momentos?", ["s3-r1-q"]],
            ["Se mudo o polo de lugar, todos os braços mudam da mesma quantidade, e cada momento muda de força vezes essa distância. A soma muda de $\\Delta x$ vezes a soma das forças — que é zero no equilíbrio. Então a soma dos momentos é zero em relação a qualquer ponto.", ["s3-r1-d"]],
          ],
        }),
      ],
    }),
    step("s4", "solution", "Itens (a) e (b): a gangorra", "Aplicar as condições de equilíbrio à gangorra.", [
      T("s4-s", "(a) e (b) A gangorra", "subtitle"),
      DIAG("s4-fig", [-2.6, 2.6], [-0.8, 1.8], [
        sg([-2, 0.6], [2, 0.6], "ink", "none", "", false, "bold"),
        poly([[0, 0.6], [-0.3, 0], [0.3, 0]], "ink", "gray"),
        vc([-1.6, 0.6], [-1.6, -0.5], "data", "$300\\,\\text{N}$"), vc([1.2, 0.6], [1.2, -0.85], "variable", "$400\\,\\text{N}$"), vc([0, 0.6], [0, 1.7], "green", "$N$"),
        sg([-1.6, 1.0], [0, 1.0], "data", "both", "$1{,}6$", true), sg([0, 1.0], [1.2, 1.0], "variable", "both", "$d$", true),
      ], "md", "polo no apoio: N não gira"),
      DER("s4-d", [
        ["\\sum M_{\\text{apoio}} = 0:\\; 300 \\times 1{,}6 = 400 \\times d", "none", "anti-horário = horário"],
        ["d = \\dfrac{480}{400} = 1{,}2\\,\\text{m}", "implies", "(a)", "intermediate"],
        ["\\sum F = 0:\\; N = 300 + 400 = 700\\,\\text{N}", "none", "(b)", "intermediate"],
      ]),
      RES("s4-r", "Itens (a) e (b)", "d = 1{,}2\\,\\text{m};\\quad N = 700\\,\\text{N}"),
    ], [
      ["Escolho o polo no apoio: a força $N$, que ainda não conheço, tem braço zero e some. A criança A gira a gangorra num sentido com momento 300 vezes $1{,}6$; a B, no outro, com 400 vezes $d$.", ["s4-s", "s4-fig"]],
      ["Igualando: $d = 1{,}2$ m. A criança mais pesada senta mais perto. Para as forças: o apoio sustenta tudo, 700 newtons.", ["s4-d"]],
      ["$1{,}2$ metro e 700 newtons.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "solution", "Item (c): alavancas", "Classificar alavancas e resolver o pé de cabra.", [
      T("s5-s", "(c) O pé de cabra", "subtitle"),
      TAB("s5-tab", ["Tipo", "O que fica no meio", "Exemplos"], [["interfixa", "o apoio", "gangorra, tesoura, pé de cabra, alicate"], ["inter-resistente", "a resistência (carga)", "carrinho de mão, quebra-nozes, abridor de garrafa"], ["interpotente", "a força potente (a mão)", "pinça, antebraço, vara de pescar"]], "três tipos de alavanca"),
      DER("s5-d", [
        ["F_{\\text{potente}} \\cdot d_p = F_{\\text{resistente}} \\cdot d_r", "none", "equilíbrio de momentos"],
        ["F \\times 0{,}90 = 900 \\times 0{,}10 \\Rightarrow F = 100\\,\\text{N}", "implies", "braços 0,90 m e 0,10 m", "intermediate"],
      ]),
      RES("s5-r", "Item (c)", "F = 100\\,\\text{N}"),
    ], [
      ["As alavancas se classificam pelo que fica no meio. No pé de cabra, o apoio fica no meio: interfixa. No carrinho de mão, a carga fica no meio. Na pinça, a mão fica no meio — e aí a força da mão é maior que a da ponta.", ["s5-s", "s5-tab"]],
      ["No pé de cabra, o braço da mão é 90 centímetros e o da pedra, 10: nove vezes menor. A mão precisa de só um nono da força: 100 newtons para equilibrar 900.", ["s5-d"]],
      ["100 newtons. \"Dê-me um ponto de apoio e moverei o mundo\", dizia Arquimedes.", ["s5-r"]],
    ], { newPage: true }),
    step("s6", "verification", "Resumo", "Reunir as ideias da aula.", [
      LIST("s6-sum", ["momento: $M = F\\,d$ (braço perpendicular); força inclinada: $F\\,r\\sin\\theta$", "corpo extenso em equilíbrio: $\\sum \\vec F = 0$ e $\\sum M = 0$", "polo esperto: no ponto da força desconhecida", "peso no centro de massa (barra homogênea: no meio)", "alavanca: $F_p\\,d_p = F_r\\,d_r$ — braço maior, força menor", "interfixa, inter-resistente, interpotente"], "check", "variable"),
    ], [
      ["Resumo: momento é força vezes braço; equilíbrio de corpo extenso exige forças e momentos nulos; escolha o polo onde está a força desconhecida; o peso age no centro de massa; e alavanca troca força por braço.", ["s6-sum"]],
    ]),
  ],
  simulator: {
    kind: "lever",
    title: "A gangorra",
    goal: "Equilibrar momentos e ver a barra girar quando eles diferem.",
    params: [{ key: "m1", value: 6 }, { key: "d1", value: 1.6 }, { key: "m2", value: 8 }, { key: "d2", value: 1.2 }],
    experiments: [
      { id: "e1", title: "A gangorra do item (a)", instruction: "Em escala: 6 kg a 1,6 m de um lado e 8 kg a 1,2 m do outro (proporção 30 : 40).", params: [{ key: "m1", value: 6 }, { key: "d1", value: 1.6 }, { key: "m2", value: 8 }, { key: "d2", value: 1.2 }], question: "A gangorra fica em equilíbrio?", answer: "Sim: 6 × 1,6 = 8 × 1,2 = 9,6 (× g). O mais pesado fica mais perto." },
      { id: "e2", title: "Mesma distância", instruction: "Agora os dois a 1,6 m.", params: [{ key: "m1", value: 6 }, { key: "d1", value: 1.6 }, { key: "m2", value: 8 }, { key: "d2", value: 1.6 }], question: "Para que lado gira?", answer: "Para o lado do mais pesado (direita): seu momento é maior." },
      { id: "e3", title: "O pé de cabra", instruction: "Carga de 18 kg a 0,2 m de um lado; quanto, a 1,8 m do outro, equilibra?", params: [{ key: "m1", value: 18 }, { key: "d1", value: 0.2 }, { key: "m2", value: 2 }, { key: "d2", value: 1.8 }], question: "2 kg equilibram 18 kg?", answer: "Sim: 18 × 0,2 = 2 × 1,8. Braço nove vezes maior, força nove vezes menor." },
    ],
    studentQuestions: [{ question: "Por que a barra não gira para sempre quando desequilibrada?", answer: "No simulador ela para ao encostar no chão. Sem chão, giraria até outra força (o apoio no solo, por exemplo) equilibrar os momentos." }],
  },
};
