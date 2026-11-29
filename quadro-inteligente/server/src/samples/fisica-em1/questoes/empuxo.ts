/**
 * Física · 1º ano EM — Questões da aula de empuxo (princípio de Arquimedes).
 * ENEM 2010 (Q81), ENEM 2011 (Q73), ENEM 2012 (Q77), ENEM 2017 2ª aplicação (Q117),
 * ITA 2025 (Q17) e ITA 2016 (Q14).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, pt, rect, sg, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_EMPUXO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: empuxo e flutuação",
    statement:
      "Seis questões de provas reais sobre o princípio de Arquimedes: 1 aquecimento (ENEM 2010), 3 no nível do ENEM (2011, 2012 e 2017 — 2ª aplicação) e 2 no nível do ITA (2025 e 2016).",
    subject: "Física",
    topic: "Empuxo — questões de ENEM e ITA",
    subtopics: ["Empuxo e volume", "Peso aparente", "Densidade de um líquido", "Flutuação", "Densímetro", "Empuxo com momento", "Dois líquidos"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar $E = \\rho_L V_{sub} g$ para calcular densidades, pesos aparentes e frações submersas, combinando o empuxo com o equilíbrio de forças e de momentos (BNCC EM13CNT204).",
    prerequisites: ["Aula de empuxo", "Aula de hidrostática", "Aula de momento de uma força"],
    finalAnswer: "1-E; 2-B (1,2 g/cm³); 3-D (0,375 kg); 4-E (álcool comercial); 5-B ($L(1 - \\sqrt2/4)$); 6-A (1/2).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Dizer que o empuxo depende da massa ou do material do corpo.",
        why: "Confunde o que o corpo é com o espaço que ele ocupa.",
        correction: "O empuxo depende do volume submerso e da densidade do líquido: $E = \\rho_L V_{sub} g$. Ferro e madeira do mesmo tamanho, totalmente submersos, recebem o mesmo empuxo.",
        stepId: "q1b",
      },
      {
        mistake: "Usar o volume total do cubo quando só metade está submersa.",
        why: "Lê \"cubo de 10 cm\" e esquece o \"até a metade\".",
        correction: "No empuxo entra só o volume submerso.",
        stepId: "q2b",
      },
      {
        mistake: "Pôr o empuxo da barra no centro da barra.",
        why: "Confunde o ponto de aplicação do empuxo com o do peso.",
        correction: "O empuxo age no centro do volume submerso; o peso, no centro de massa. Com momentos, a diferença importa.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Na experiência do ENEM 2011 (cubo de 10 cm de aresta e 3 kg), o que marcaria o dinamômetro com o cubo totalmente submerso na mesma água do lago? E num óleo de densidade $0{,}80\\,\\text{g/cm}^3$?",
      data: ["$V = 1{,}0\\,\\text{L}$", "$\\rho_{\\text{lago}} = 1{,}2\\,\\text{g/cm}^3$", "$P = 30\\,\\text{N}$"],
      hint: "Peso aparente = peso − empuxo, com o volume inteiro.",
      answer: "Lago: $E = 12\\,\\text{N}$, marca $18\\,\\text{N}$. Óleo: $E = 8\\,\\text{N}$, marca $22\\,\\text{N}$.",
    },
  },
  steps: [
    abertura("Empuxo", [
      ["tranquila", "ENEM 2010", "a escultura no fundo da piscina"],
      ["enem", "ENEM 2011", "a densidade da água do lago"],
      ["enem", "ENEM 2012", "os legumes e a balança"],
      ["enem", "ENEM 2017 (2ª aplicação)", "o densímetro de canudinho"],
      ["ita", "ITA 2025", "a barra articulada que boia"],
      ["ita", "ITA 2016", "o corpo entre dois líquidos"],
    ], [
      "Seis questões sobre a força que os líquidos fazem para cima.",
      "As do ENEM usam o empuxo para medir coisas: densidade de um líquido, massa de legumes, a qualidade do álcool. As do ITA juntam empuxo com momento e com dois líquidos.",
      "Uma fórmula só: $E = \\rho_L V_{sub} g$. E duas perguntas: qual líquido? Quanto do corpo está dentro dele?",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2010 · questão 81", titulo: "A escultura no fundo da piscina",
      enunciado: [
        "Durante uma obra num clube, cinco trabalhadores tentaram, com cordas, retirar uma escultura maciça de ferro do fundo de uma piscina vazia, e não conseguiram. Alguém sugeriu encher a piscina de água: assim seria mais fácil retirar a escultura.",
        "Isso é verdade porque:",
      ],
      alternativas: [
        "a escultura flutuará, e os homens não precisarão fazer força para removê-la do fundo",
        "a escultura ficará com peso menor e, por isso, a força necessária para erguê-la será menor",
        "a água exercerá na escultura uma força para cima, proporcional à sua massa, que se somará à força dos trabalhadores",
        "a água exercerá na escultura uma força para baixo, e o piso da piscina a empurrará para cima, ajudando a anular o peso",
        "a água exercerá na escultura uma força para cima, proporcional ao seu volume, que se somará à força dos trabalhadores e pode resultar numa força ascendente maior que o peso",
      ],
      leitura: [
        "Aquecimento do ENEM 2010. Todas as alternativas falam de forças; a diferença está nos detalhes: o peso muda? O empuxo depende do quê?",
        "Ferro é muito mais denso que a água: a escultura não vai boiar. E o peso — a força da Terra — não muda dentro da água.",
      ],
      resolucao: [
        DER("q1-d", [
          ["E = \\rho_{\\text{água}}\\,V\\,g", "none", "proporcional ao volume, não à massa", "data"],
          ["\\text{para erguer: } F + E \\ge P", "implies", "o empuxo ajuda os trabalhadores"],
          ["\\rho_{\\text{ferro}} \\approx 7{,}8\\,\\rho_{\\text{água}} \\Rightarrow E \\approx P/7{,}8", "none", "não flutua, mas fica mais leve de erguer", "intermediate"],
        ]),
      ],
      fala: [
        ["Com água, aparece o empuxo: uma força para cima igual ao peso da água deslocada — que depende do volume da escultura, não da massa. O peso continua o mesmo. O empuxo se soma à força dos trabalhadores, e juntos podem superar o peso. Ferro não boia: o empuxo é só cerca de um oitavo do peso.", ["q1-d"]],
      ],
      resposta: { latex: "E = \\rho_L V g \\;(\\uparrow)", text: "alternativa E" },
      macete: ["empuxo depende do volume", "O empuxo é o peso do líquido deslocado: depende do volume submerso e do líquido, nunca do material do corpo. E o peso não muda na água — o que muda é o peso aparente."],
      fecho: ["Força para cima, proporcional ao volume: alternativa E.", "Macete: \"peso menor\" na água é peso aparente; o peso de verdade não muda."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2011 · questão 73", titulo: "A densidade da água do lago",
      enunciado: [
        "Para determinar a densidade da água de um lago, usou-se um dinamômetro (escala de 0 a 50 N) e um cubo maciço e homogêneo de $10\\,\\text{cm}$ de aresta e $3\\,\\text{kg}$ de massa. Com o cubo pendurado no ar, o dinamômetro marca $30\\,\\text{N}$. Com o cubo mergulhado na água do lago até a metade do seu volume, marca $24\\,\\text{N}$. Use $g = 10\\,\\text{m/s}^2$.",
        "Qual a densidade da água do lago, em $\\text{g/cm}^3$?",
      ],
      alternativas: ["$0{,}6$", "$1{,}2$", "$1{,}5$", "$2{,}4$", "$4{,}8$"],
      figura: DIAG("q2-fig", [-2.4, 2.4], [-2.6, 2.4], [
        sg([0, 2.2], [0, 1.0], "ink"), rect([-0.3, 1.0], [0.3, 1.8], "ink", "none", "D"),
        rect([-0.7, -0.9], [0.7, 0.5], "data", "none", ""), sg([0, 1.0], [0, 0.5], "ink"),
        rect([-2.2, -2.4], [2.2, -0.2], "blue", "highlight"),
        vc([0.95, 0.2], [0.95, -0.9], "red", "$P$"), vc([-0.95, -0.9], [-0.95, -0.3], "intermediate", "$E$"),
      ], "sm", "metade do cubo submersa"),
      leitura: [
        "ENEM 2011. O dinamômetro mede o peso aparente: o que \"sumiu\" da leitura é o empuxo.",
        "Volume do cubo: $10^3\\,\\text{cm}^3$; submerso, só a metade.",
      ],
      resolucao: [
        DER("q2-d", [
          ["E = 30 - 24 = 6\\,\\text{N}", "none", "peso − peso aparente", "intermediate"],
          ["V_{sub} = \\tfrac{1}{2}(0{,}1)^3 = 5 \\times 10^{-4}\\,\\text{m}^3", "none", "só metade"],
          ["\\rho_L = \\dfrac{E}{V_{sub}\\,g} = \\dfrac{6}{5 \\times 10^{-4} \\times 10} = 1\\,200\\,\\text{kg/m}^3 = 1{,}2\\,\\text{g/cm}^3", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A leitura caiu 6 newtons: esse é o empuxo. Ele vem de meio litro de água submerso. Seis newtons para meio litro dá 1 200 quilos por metro cúbico: 1,2 grama por centímetro cúbico — uma água bem salgada ou com muita coisa dissolvida.", ["q2-d"]],
      ],
      resposta: { latex: "\\rho_L = 1{,}2\\,\\text{g/cm}^3", text: "alternativa B" },
      macete: ["o que some da leitura é o empuxo", "Dinamômetro: $E = P - P_{\\text{aparente}}$. Depois, $\\rho_L = E/(V_{sub}\\,g)$. A alternativa A (0,6) é de quem usou o volume inteiro."],
      fecho: ["1,2 g/cm³: alternativa B.", "Macete: empuxo = peso − peso aparente; volume submerso, não o total."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2012 · questão 77", titulo: "Os legumes e a balança",
      enunciado: [
        "Desconfiado da balança do supermercado, um consumidor usou um recipiente com escala de volume, contendo $1{,}0\\,\\text{L}$ de água. Ao colocar uma porção de legumes, a água atingiu a marca de $1{,}5\\,\\text{L}$, com $1/3$ do volume dos legumes fora da água. Ele verificou que a densidade desses legumes é metade da densidade da água ($\\rho_{\\text{água}} = 1\\,\\text{g/cm}^3$). No supermercado, a balança registrara $0{,}500\\,\\text{kg}$.",
        "Que massa a balança deveria ter registrado?",
      ],
      alternativas: ["$0{,}073\\,\\text{kg}$", "$0{,}167\\,\\text{kg}$", "$0{,}250\\,\\text{kg}$", "$0{,}375\\,\\text{kg}$", "$0{,}750\\,\\text{kg}$"],
      leitura: [
        "ENEM 2012. A subida do nível dá o volume submerso — que é só $2/3$ do volume dos legumes.",
        "Com o volume total e a densidade, sai a massa. O $0{,}500\\,\\text{kg}$ é o valor errado da balança, não um dado da conta.",
      ],
      resolucao: [
        DER("q3-d", [
          ["V_{sub} = 1{,}5 - 1{,}0 = 0{,}5\\,\\text{L} = \\tfrac{2}{3}V", "none", "o que entrou na água"],
          ["V = 0{,}75\\,\\text{L} = 750\\,\\text{cm}^3", "implies", ""],
          ["m = \\rho V = 0{,}5 \\times 750 = 375\\,\\text{g}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A água subiu meio litro: esse é o volume submerso, dois terços do total. Então os legumes ocupam 0,75 litro. Com densidade de meio grama por centímetro cúbico, a massa é 375 gramas. A balança marcou a mais.", ["q3-d"]],
      ],
      resposta: { latex: "m = 0{,}375\\,\\text{kg}", text: "alternativa D" },
      macete: ["o nível que sobe é o volume submerso", "Proveta: o aumento do nível mede o volume submerso. Mas atenção: um corpo que flutua livre com $2/3$ submerso tem densidade $2/3$ da água — os dados da questão não são coerentes entre si; a prova esperava apenas $m = \\rho V$."],
      fecho: ["375 g: alternativa D.", "Macete: subida do nível = volume submerso. E, se os dados brigarem, siga o caminho que a pergunta pede."],
      notas: "Pela flutuação, 2/3 submerso daria densidade 2/3 da água, e não 1/2; a incoerência é do enunciado original. O gabarito oficial (D) usa m = ρV com ρ = 0,5 g/cm³.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2017 · 2ª aplicação · questão 117", titulo: "O densímetro de canudinho",
      enunciado: [
        "Um estudante construiu um densímetro com um canudinho e um pouco de massa de modelar na ponta, para ele flutuar em pé. Na água, marcou no canudinho o nível A da superfície; no etanol, marcou o nível B. Depois, colocou o densímetro em outro líquido, e o nível ficou entre as marcas A e B.",
        "Qual era esse líquido?",
      ],
      alternativas: ["vinagre", "gasolina", "leite integral", "soro fisiológico", "álcool comercial"],
      leitura: [
        "ENEM 2017, segunda aplicação. O densímetro flutua sempre com o mesmo peso: o empuxo é sempre igual a ele.",
        "Em líquido menos denso, precisa afundar mais. Entre A e B, a densidade está entre a do etanol e a da água.",
      ],
      resolucao: [
        DER("q4-d", [
          ["E = P \\Rightarrow \\rho_L V_{sub} = \\text{constante}", "none", "flutua sempre"],
          ["\\rho_{\\text{etanol}} \\approx 0{,}79 < \\rho_L < 1{,}00 = \\rho_{\\text{água}}", "implies", "entre B e A"],
          ["\\text{álcool comercial (etanol + água)}", "therefore", "mistura: densidade intermediária", "intermediate"],
        ]),
      ],
      fala: [
        ["O empuxo é igual ao peso do densímetro em qualquer líquido. Então densidade vezes volume submerso é constante: líquido menos denso, mais volume submerso. A marca B, do etanol, está mais alta. Entre A e B, o líquido tem densidade entre 0,79 e 1. Vinagre, leite e soro são mais densos que a água; a gasolina é menos densa que o etanol. Sobra o álcool comercial, mistura de etanol e água.", ["q4-d"]],
      ],
      resposta: { latex: "0{,}79 < \\rho < 1{,}00", text: "alternativa E" },
      macete: ["densímetro: afunda mais no menos denso", "$\\rho_L V_{sub}$ é constante. Misturas têm densidade entre as dos componentes — é assim que o posto testa o álcool."],
      fecho: ["Álcool comercial: alternativa E.", "Macete: densímetro afunda mais no líquido menos denso; mistura fica no meio."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2025 · questão 17", titulo: "A barra articulada que boia",
      enunciado: [
        "Uma barra fina e homogênea, de comprimento $L$ e seção $A$, está articulada numa extremidade, acima da superfície de um líquido, e fica em equilíbrio inclinada, com a outra extremidade mergulhada. (a) Sozinha, ela fica com $25\\%$ do comprimento submerso. (b) Fixa-se na extremidade livre uma massa pontual igual a $50\\%$ da massa da barra.",
        "No novo equilíbrio, qual o comprimento $x$ submerso?",
      ],
      alternativas: ["$L(1 - \\sqrt2/2)$", "$L(1 - \\sqrt2/4)$", "$L/2$", "$3L/8$", "$3L/4$"],
      figura: DIAG("q5-fig", [-0.6, 6], [-2.2, 1.4], [
        rect([1.6, -2], [6, -0.6], "blue", "highlight"),
        sg([0, 0.9], [5.2, -1.4], "ink", "none", "", false, "bold"),
        pt([0, 0.9], "ink", "articulação"),
        pt([2.6, -0.25], "variable", "CM"), pt([4.3, -1.0], "intermediate", ""),
        vc([2.6, -0.25], [2.6, -1.3], "red", "$P$"), vc([4.3, -1.0], [4.3, 0.1], "intermediate", "$E$"),
      ], "sm", "o empuxo age no meio da parte submersa"),
      leitura: [
        "ITA 2025. A barra gira em torno da articulação: equilíbrio de momentos. A reação da articulação some se os momentos forem tomados nela.",
        "Peso no meio da barra; empuxo no meio da parte submersa, a $L - x/2$ da articulação. Todos os braços têm o mesmo $\\cos\\theta$, que se cancela.",
      ],
      resolucao: [
        DER("q5-d", [
          ["(a)\\; \\rho_b L \\cdot \\tfrac{L}{2} = \\rho_L \\tfrac{L}{4}\\left(L - \\tfrac{L}{8}\\right) \\Rightarrow \\dfrac{\\rho_b}{\\rho_L} = \\dfrac{7}{16}", "none", "$A$, $g$ e $\\cos\\theta$ se cancelam"],
          ["(b)\\; \\rho_b L \\cdot \\tfrac{L}{2} + \\tfrac{\\rho_b L}{2} \\cdot L = \\rho_L\\, x\\left(L - \\tfrac{x}{2}\\right)", "none", "massa extra na ponta"],
          ["\\tfrac{7}{16}L^2 = xL - \\tfrac{x^2}{2} \\Rightarrow 8x^2 - 16Lx + 7L^2 = 0", "implies", ""],
          ["x = L\\left(1 - \\tfrac{\\sqrt2}{4}\\right) \\approx 0{,}65\\,L", "therefore", "a outra raiz passa de $L$", "intermediate"],
        ]),
      ],
      fala: [
        ["Em relação à articulação, o peso da barra tem braço $L/2$ e o empuxo, $L - x/2$, todos vezes o mesmo cosseno. No caso (a), com um quarto submerso, sai a razão das densidades: sete dezesseis avos. No caso (b), a massa extra na ponta tem braço $L$. A equação vira uma de segundo grau em $x$, e a raiz que cabe na barra é $L(1 - \\sqrt2/4)$, cerca de 65% da barra.", ["q5-d"]],
      ],
      resposta: { latex: "x = L\\left(1 - \\dfrac{\\sqrt2}{4}\\right)", text: "alternativa B" },
      macete: ["empuxo no centro do submerso", "Com momentos, o ponto de aplicação importa: peso no centro de massa, empuxo no centro do volume submerso. E use a situação (a) para descobrir a densidade — é para isso que ela está no enunciado."],
      fecho: ["Alternativa B — e confere: com mais peso, a barra afunda mais, de 25% para cerca de 65%.", "Macete: momentos na articulação, empuxo no meio do trecho submerso."],
      pads: [
        pad("q5-r1", "A equação do segundo grau", "Resolver 8x² − 16Lx + 7L² = 0.", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["\\Delta = 256L^2 - 224L^2 = 32L^2 \\Rightarrow \\sqrt\\Delta = 4\\sqrt2\\,L", "none", ""],
              ["x = \\dfrac{16L \\pm 4\\sqrt2\\,L}{16} = L\\left(1 \\pm \\tfrac{\\sqrt2}{4}\\right)", "implies", ""],
              ["x \\le L \\Rightarrow x = L\\left(1 - \\tfrac{\\sqrt2}{4}\\right)", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Delta dá 32 $L^2$, cuja raiz é $4\\sqrt2\\,L$. As raízes são $L(1 \\pm \\sqrt2/4)$; com o sinal de mais, o trecho submerso seria maior que a barra. Fica o sinal de menos.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2016 · questão 14", titulo: "O corpo entre dois líquidos",
      enunciado: [
        "Um corpo flutua entre dois líquidos imiscíveis num recipiente: o de baixo tem o dobro da densidade do de cima. As duas interfaces (ar/líquido leve e líquido leve/líquido denso) dividem o volume do corpo em três partes iguais.",
        "Retira-se o líquido de cima. Que fração do volume do corpo fica submersa no novo equilíbrio?",
      ],
      alternativas: ["$1/2$", "$1/4$", "$3/4$", "$2/5$", "$3/5$"],
      figura: DIAG("q6-fig", [-2.4, 2.4], [-2.2, 2], [
        rect([-2.2, -2], [2.2, -0.5], "blue", "highlight", "$2\\rho$"),
        rect([-2.2, -0.5], [2.2, 0.5], "blue", "none", "$\\rho$"),
        rect([-0.6, -1.5], [0.6, 1.5], "ink", "none", ""),
        sg([-2.2, 0.5], [2.2, 0.5], "blue", "none", "", true, "thin"),
      ], "sm", "um terço no ar, um no líquido leve, um no denso"),
      leitura: [
        "ITA 2016. Com dois líquidos, o empuxo é a soma: cada líquido empurra com o peso do volume que o corpo ocupa nele.",
        "Primeiro descubra a densidade do corpo; depois, a flutuação só no líquido denso.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\rho_c V g = \\rho \\tfrac{V}{3} g + 2\\rho \\tfrac{V}{3} g", "none", "dois empuxos somados"],
          ["\\rho_c = \\rho", "implies", "", "intermediate"],
          ["\\text{só no denso: } \\dfrac{V_{sub}}{V} = \\dfrac{\\rho_c}{2\\rho} = \\dfrac{1}{2}", "therefore", "fração submersa = razão das densidades", "intermediate"],
        ]),
      ],
      fala: [
        ["Com os dois líquidos, o peso do corpo é igual à soma dos empuxos: um terço do volume no líquido leve e um terço no denso. Isso dá a densidade do corpo igual à do líquido leve. Sem ele, o corpo flutua só no denso, que tem o dobro da densidade: metade submersa.", ["q6-d"]],
      ],
      resposta: { latex: "V_{sub}/V = 1/2", text: "alternativa A" },
      macete: ["fração submersa = ρ_corpo/ρ_líquido", "Corpo flutuando num só líquido: a fração submersa é a razão das densidades. Com vários líquidos, some os empuxos — cada um com o volume que o corpo ocupa nele."],
      fecho: ["Metade: alternativa A. Repare que a fração submersa diminuiu de dois terços para um meio, mas a parte no líquido denso aumentou — ele agora sustenta sozinho.", "Macete: some os empuxos, ache a densidade do corpo, divida pelas densidades."],
    }),

    fechamento([
      "$E = \\rho_L V_{sub} g$: volume e líquido, nunca o material",
      "empuxo = peso − peso aparente (dinamômetro)",
      "o nível que sobe na proveta é o volume submerso",
      "flutuando: fração submersa = $\\rho_c/\\rho_L$; densímetro afunda mais no menos denso",
      "com momentos: empuxo no centro do volume submerso",
      "vários líquidos: some os empuxos",
    ], [
      "Juntando: o empuxo é o peso do líquido que o corpo tira do lugar.",
      "Do ENEM ao ITA, ele serve para medir densidades — e se combina com equilíbrio de forças e de momentos.",
    ]),
  ],
  simulator: {
    kind: "buoyancy",
    title: "Afunda ou flutua?",
    goal: "Comparar peso e empuxo e prever a fração submersa.",
    params: [{ key: "V", value: 5 }, { key: "rhoC", value: 7.8 }, { key: "rhoL", value: 1 }],
    experiments: [
      { id: "e1", title: "A escultura de ferro", instruction: "5 L de ferro (7,8 g/cm³) na água.", params: [{ key: "V", value: 5 }, { key: "rhoC", value: 7.8 }, { key: "rhoL", value: 1 }], question: "Quanto o empuxo ajuda?", answer: "Peso 390 N, empuxo 50 N: ainda afunda, mas o peso aparente cai para 340 N." },
      { id: "e2", title: "Densidade metade da água", instruction: "0,75 L de legumes com densidade 0,5 na água.", params: [{ key: "V", value: 0.75 }, { key: "rhoC", value: 0.5 }, { key: "rhoL", value: 1 }], question: "Que fração fica submersa?", answer: "Metade — e não 2/3, como diz o enunciado do ENEM 2012." },
      { id: "e3", title: "O corpo do ITA 2016", instruction: "1 L com densidade 0,5 na água (a mesma razão 1 : 2 do ITA); depois mude o volume.", params: [{ key: "V", value: 1 }, { key: "rhoC", value: 0.5 }, { key: "rhoL", value: 1 }], question: "A fração submersa depende do volume?", answer: "Não: só da razão das densidades, 0,5/1 = 1/2." },
    ],
    studentQuestions: [{ question: "Por que um navio de aço flutua?", answer: "Porque o casco é oco: o volume que ele desloca é grande, e a densidade média (aço + ar) fica menor que a da água." }],
  },
};
