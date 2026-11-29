/**
 * Física · 1º ano EM — Questões da Aula 6: lançamento oblíquo e composição de movimentos.
 * ENEM 2020 (Q113), ENEM 2025 (Q126), ENEM 2024 (Q119), ENEM 2022 (Q100), ITA 2026 (Q14) e ITA 2027 (Q15).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, GRAPH, lbl, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_OBLIQUO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: lançamentos e composição de movimentos",
    statement:
      "Seis questões de provas reais sobre lançamentos e independência dos movimentos: 1 aquecimento (ENEM 2020), 3 no nível do ENEM (2025, 2024 e 2022) e 2 no nível do ITA (2026 e 2027).",
    subject: "Física",
    topic: "Lançamentos e composição de movimentos — questões de ENEM e ITA",
    subtopics: ["Trajetória parabólica", "Velocidade relativa ao ar e à água", "Lançamento horizontal", "Encontro de projéteis", "Lançamento em etapas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Decompor movimentos em direções independentes, somar e subtrair vetores velocidade e resolver lançamentos horizontais e oblíquos de prova (BNCC EM13CNT204).",
    prerequisites: ["Aula 6: lançamento oblíquo", "Aula 4: queda livre", "Vetores e Pitágoras"],
    finalAnswer: "1-D; 2-D (170 km/h L, 220 km/h N, 11 km/h para cima); 3-B (65 min); 4-B (2,25 m); 5-A; 6: rebatida a 0,50 m e apanhada 1,5 s após o lançamento (E no original).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Somar a velocidade do vento à velocidade desejada, em vez de subtrair.",
        why: "Confunde velocidade em relação ao ar com velocidade em relação ao solo.",
        correction: "$\\vec v_{\\text{solo}} = \\vec v_{\\text{ar}} + \\vec v_{\\text{vento}}$, logo $\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}}$, componente a componente.",
        stepId: "q2b",
      },
      {
        mistake: "Usar 50 m/min como velocidade nos lados perpendiculares à correnteza.",
        why: "Esquece que parte da velocidade do nadador é gasta para compensar a correnteza.",
        correction: "Para andar perpendicularmente à correnteza, a resultante é o outro cateto: $\\sqrt{50^2 - 30^2} = 40\\,\\text{m/min}$.",
        stepId: "q3b",
      },
      {
        mistake: "Achar que o projétil precisa mirar abaixo da esfera porque ela vai cair.",
        why: "Não percebe que os dois caem com a mesma aceleração.",
        correction: "No referencial que cai junto, a gravidade some: o projétil vai em linha reta até a esfera. Mira-se direto nela.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Na questão da mangueira (ENEM 2022), suponha que a saída horizontal estivesse a 1,25 m do chão e a água atingisse o chão a 4,0 m de distância. Qual seria a altura atingida com a mangueira apontada para cima? ($g = 10\\,\\text{m/s}^2$)",
      data: ["$h = 1{,}25\\,\\text{m}$", "alcance $4{,}0\\,\\text{m}$"],
      hint: "Tempo de queda de 1,25 m, velocidade horizontal, e depois $H = v^2/2g$.",
      answer: "$t = 0{,}5\\,\\text{s}$, $v = 8\\,\\text{m/s}$, $H = 64/20 = 3{,}2\\,\\text{m}$. Atalho: $H = A^2/(4h) = 16/5 = 3{,}2\\,\\text{m}$.",
    },
  },
  steps: [
    abertura("Lançamentos", [
      ["tranquila", "ENEM 2020", "a bolinha que sai da mesa"],
      ["enem", "ENEM 2025", "o avião e o vento"],
      ["enem", "ENEM 2024", "o nadador e a correnteza"],
      ["enem", "ENEM 2022", "o alcance da mangueira"],
      ["ita", "ITA 2026", "o canhão e a esfera em queda"],
      ["ita", "ITA 2027", "a bola rebatida"],
    ], [
      "Hoje, as questões da Aula 6. A ideia central de todas é a de Galileu: movimentos em direções perpendiculares são independentes.",
      "No ENEM ela aparece com vento, correnteza e mangueira; no ITA, com projéteis que se encontram e uma bola que muda de trajetória no meio do caminho.",
      "Método: separe em eixos, resolva cada eixo como se o outro não existisse e junte no fim.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2020 · questão 113 (adaptada)", titulo: "A bolinha que sai da mesa",
      enunciado: [
        "Em desenhos animados, o personagem corre para fora do penhasco e só começa a cair quando percebe que não há chão embaixo. Num experimento real, uma bolinha é lançada com velocidade constante $V_0$ sobre o tampo de uma mesa e sua queda até o chão é observada.",
        "Qual figura melhor representa a trajetória da bolinha após deixar a mesa?",
      ],
      alternativas: [
        "segue em linha reta horizontal por um tempo e depois cai na vertical",
        "cai na vertical assim que deixa a mesa",
        "segue uma reta inclinada para baixo",
        "descreve um arco de parábola que começa tangente à horizontal",
        "descreve um arco de circunferência",
      ],
      leitura: [
        "Aquecimento do ENEM 2020, adaptado: no original as alternativas são desenhos. O texto já entrega a pegadinha: o desenho animado está errado.",
        "Pense em cada direção separadamente: na horizontal, nada empurra nem freia a bolinha; na vertical, ela começa com velocidade zero e o peso age desde o primeiro instante.",
      ],
      resolucao: [
        DER("q1-d", [
          ["x = V_0\\,t", "none", "horizontal: MU"],
          ["y = \\dfrac{g\\,t^2}{2}", "none", "vertical: queda livre desde a borda"],
          ["y = \\dfrac{g}{2V_0^2}\\,x^2", "therefore", "eliminei $t$: parábola", "intermediate"],
        ]),
      ],
      fala: [
        ["Na horizontal, a bolinha mantém $V_0$: a posição cresce com $t$. Na vertical, cai a partir do repouso: a queda cresce com $t^2$. Eliminando o tempo, a altura caída é proporcional a $x^2$: uma parábola. E ela começa tangente à mesa, porque no instante em que sai a velocidade vertical ainda é zero.", ["q1-d"]],
      ],
      resposta: { latex: "y \\propto x^2", text: "alternativa D" },
      macete: ["lançamento horizontal = MU + queda livre", "Os dois movimentos começam juntos e não interferem um no outro. A gravidade não \"espera\" — e a horizontal não \"acaba\"."],
      fecho: [
        "Arco de parábola tangente à horizontal: alternativa D. A alternativa A é o desenho animado.",
        "Macete: lançamento horizontal é MU na horizontal mais queda livre na vertical, começando no mesmo instante.",
      ],
      notas: "Adaptada: no original as alternativas são cinco desenhos de trajetória; a descrição D corresponde ao gabarito oficial (D).",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2025 · questão 126", titulo: "O avião e o vento",
      enunciado: [
        "Pelo princípio da independência dos movimentos, um piloto planeja chegar, em $6\\,\\text{min}$ após a decolagem, a um ponto situado $20\\,\\text{km}$ a leste, $20\\,\\text{km}$ ao norte e $1\\,\\text{km}$ acima do ponto de partida. O vento tem componentes de $30\\,\\text{km/h}$ para leste, $20\\,\\text{km/h}$ para sul e $1\\,\\text{km/h}$ de cima para baixo.",
        "Quais as componentes da velocidade do avião em relação ao ar para que ele chegue à posição prevista no tempo dado?",
      ],
      alternativas: [
        "230 km/h para leste, 180 km/h para sul e 9 km/h para baixo",
        "230 km/h para leste, 180 km/h para norte e 9 km/h para cima",
        "200 km/h para oeste, 200 km/h para norte e 10 km/h para cima",
        "170 km/h para leste, 220 km/h para norte e 11 km/h para cima",
        "170 km/h para leste, 180 km/h para norte e 11 km/h para cima",
      ],
      leitura: [
        "ENEM 2025. Três direções independentes: leste, norte e vertical. Em cada uma, o avião precisa de uma velocidade em relação ao chão e o vento dá uma \"ajuda\" ou um \"atrapalho\".",
        "As alternativas A e B somam o vento; a C ignora o vento. A conta certa subtrai — componente por componente.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\vec v_{\\text{solo}} = \\dfrac{(20;\\,20;\\,1)\\,\\text{km}}{0{,}1\\,\\text{h}} = (200\\,\\text{L};\\; 200\\,\\text{N};\\; 10\\,\\uparrow)\\,\\text{km/h}", "none", "6 min = 0,1 h", "data"],
          ["\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}}", "none", "o vento carrega o avião"],
          ["\\text{L: } 200 - 30 = 170;\\quad \\text{N: } 200 - (-20) = 220;\\quad \\uparrow: 10 - (-1) = 11", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Em relação ao chão, o avião precisa andar 20 km a leste, 20 ao norte e 1 para cima em um décimo de hora: 200, 200 e 10 km/h. O vento soma-se à velocidade do avião em relação ao ar; então a velocidade em relação ao ar é a do chão menos a do vento. Leste: 200 menos 30, 170. Norte: o vento sopra para o sul, que é norte negativo, $-20$; 200 menos $-20$ dá 220. Vertical: 10 menos $-1$, 11 para cima.", ["q2-d"]],
      ],
      resposta: { latex: "(170\\,\\text{L};\\; 220\\,\\text{N};\\; 11\\,\\uparrow)\\,\\text{km/h}", text: "alternativa D" },
      macete: ["sinal pelo sentido", "Escolha um sentido positivo por eixo (leste, norte, cima) e escreva cada vento com sinal. Vento contra você é negativo — e subtrair negativo soma: é preciso compensá-lo."],
      fecho: [
        "170 leste, 220 norte, 11 para cima: alternativa D. Onde o vento ajuda, o piloto põe menos; onde atrapalha, põe mais.",
        "Macete: um sinal por eixo, e $\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}}$.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2024 · questão 119", titulo: "O nadador e a correnteza",
      enunciado: [
        "Uma prova de natação no mar é um circuito retangular com boias 1, 2, 3 e 4, percorrido no sentido anti-horário. Uma correnteza de $30\\,\\text{m/min}$, paralela à praia, atua em toda a região. Os lados 1→2 e 3→4, de $800\\,\\text{m}$, são perpendiculares à praia, e neles o nadador nada inclinado contra a correnteza para seguir o lado; os lados 2→3 e 4→1, de $400\\,\\text{m}$, são paralelos à praia — o primeiro contra a correnteza e o segundo a favor.",
        "Com velocidade de $50\\,\\text{m/min}$ em relação à água, em quantos minutos o nadador completa a prova?",
      ],
      alternativas: ["42", "65", "72", "105", "120"],
      figura: DIAG("q3-fig", [-1, 9], [-1.2, 5.6], [
        sg([-0.5, -0.6], [8.5, -0.6], "ink", "none", "praia", false, "bold"),
        { kind: "rect", from: [1, 0.5], to: [7, 4.5], ink: "gray", fill: "none", dashed: true, label: "" },
        pt([7, 0.5], "ink", "1"), pt([7, 4.5], "ink", "2"), pt([1, 4.5], "ink", "3"), pt([1, 0.5], "ink", "4"),
        vc([7.3, 2.5], [8.8, 2.5], "red", "correnteza"),
        vc([7, 2], [6.1, 3.3], "data", "$v_n$"),
        lbl([7.4, 1.3], "800 m", "gray", "right", "sm"), lbl([4, 4.8], "400 m", "gray", "above", "sm"),
      ], "md", "circuito anti-horário: 1 → 2 → 3 → 4 → 1"),
      leitura: [
        "ENEM 2024. Quatro lados, quatro situações de velocidade relativa: dois perpendiculares à correnteza, um contra e um a favor.",
        "Nos lados perpendiculares, o nadador aponta um pouco contra a correnteza para não ser arrastado: a velocidade dele em relação à água é a hipotenusa.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\perp: v = \\sqrt{50^2 - 30^2} = 40\\,\\text{m/min} \\Rightarrow t = \\dfrac{800}{40} = 20\\,\\text{min} \\;(\\times 2)", "none", "1→2 e 3→4"],
          ["\\text{contra: } v = 50 - 30 = 20 \\Rightarrow t = \\dfrac{400}{20} = 20\\,\\text{min}", "none", "2→3"],
          ["\\text{a favor: } v = 50 + 30 = 80 \\Rightarrow t = \\dfrac{400}{80} = 5\\,\\text{min}", "none", "4→1"],
          ["t_{\\text{total}} = 20 + 20 + 20 + 5 = 65\\,\\text{min}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Nos lados de 800 metros, a velocidade do nadador em relação à água, 50, é a hipotenusa; a correnteza, 30, é um cateto; a velocidade útil, perpendicular à praia, é o outro cateto: 40 — o triângulo 3-4-5. São 20 minutos em cada um. Contra a correnteza, 20 m/min: mais 20 minutos. A favor, 80 m/min: 5 minutos. Total, 65.", ["q3-d"]],
      ],
      resposta: { latex: "t = 65\\,\\text{min}", text: "alternativa B" },
      macete: ["triângulo 3-4-5", "30, 40 e 50 são o triângulo 3-4-5 multiplicado por 10 — o ENEM adora. Cruzar a correnteza: velocidade própria é a hipotenusa; a favor ou contra: soma ou subtrai."],
      fecho: [
        "65 minutos: alternativa B. Quem usa 50 m/min nos lados longos acha 32 minutos neles e erra o total.",
        "Macete: reconheça o 3-4-5. E lembre: atravessar a correnteza custa velocidade, porque parte do esforço só serve para não ser arrastado.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2022 · questão 100", titulo: "O alcance da mangueira",
      enunciado: [
        "Duas pessoas querem saber a que altura chega o jato de uma mangueira apontada verticalmente para cima. Uma delas propõe: posicionar a saída da mangueira na horizontal, a $1\\,\\text{m}$ do chão, e medir a distância horizontal até onde a água atinge o chão. Essa distância foi de $3\\,\\text{m}$. ($g = 10\\,\\text{m/s}^2$)",
        "Qual foi a altura vertical do jato que eles calcularam?",
      ],
      alternativas: ["1,50 m", "2,25 m", "4,00 m", "4,50 m", "5,00 m"],
      leitura: [
        "ENEM 2022. Ideia esperta: medir a velocidade da água com um lançamento horizontal e usá-la num lançamento vertical.",
        "A velocidade de saída é a mesma nos dois casos — é a mesma mangueira, com a mesma abertura da torneira.",
      ],
      resolucao: [
        DER("q4-d", [
          ["1 = \\dfrac{10\\,t^2}{2} \\Rightarrow t = \\dfrac{1}{\\sqrt 5}\\,\\text{s}", "none", "queda de 1 m"],
          ["v = \\dfrac{3}{t} = 3\\sqrt 5\\,\\text{m/s} \\Rightarrow v^2 = 45", "implies", "MU na horizontal"],
          ["H = \\dfrac{v^2}{2g} = \\dfrac{45}{20} = 2{,}25\\,\\text{m}", "implies", "lançamento vertical", "intermediate"],
        ]),
        T("q4-atalho", "Atalho: $H = \\dfrac{A^2}{4h} = \\dfrac{3^2}{4 \\cdot 1} = 2{,}25\\,\\text{m}$, sem calcular $t$ nem $v$.", "note", "intermediate"),
      ],
      fala: [
        ["Tempo de queda de 1 metro: $t = 1/\\sqrt 5$ segundo. Nesse tempo a água anda 3 metros na horizontal, então $v = 3\\sqrt 5$ e $v^2 = 45$. Apontando para cima, sobe $v^2/2g$: 45 sobre 20, $2{,}25$ metros.", ["q4-d"]],
        ["Atalho: juntando as fórmulas, $v^2 = gA^2/(2h)$ e $H = v^2/(2g) = A^2/(4h)$. O $g$ some! Nove sobre quatro.", ["q4-atalho"]],
      ],
      resposta: { latex: "H = 2{,}25\\,\\text{m}", text: "alternativa B" },
      macete: ["H = A²/(4h)", "Mesma velocidade de saída: a altura do jato vertical é o alcance ao quadrado dividido por quatro vezes a altura da saída horizontal. Não depende de $g$ — valeria na Lua."],
      fecho: [
        "$2{,}25$ metros: alternativa B. Quem trabalha com $t$ aproximado erra a segunda casa; com $v^2$ a conta é exata.",
        "Macete: carregue $v^2$, não $v$ — evita raízes. E guarde $H = A^2/(4h)$.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2026 · 1ª fase · questão 14", titulo: "O canhão e a esfera",
      enunciado: [
        "Uma esfera é solta do repouso de uma altura $H$. No mesmo instante, um canhão situado a uma distância horizontal $D$ da vertical da esfera, a uma altura $h$, dispara um projétil com velocidade $v$ e ângulo $\\theta$ acima da horizontal. O projétil atinge a esfera exatamente quando ela chega ao solo. Despreze a resistência do ar.",
        "Qual é a velocidade de lançamento $v$?",
      ],
      alternativas: [
        "$v = \\sqrt{\\dfrac{g}{2H}}\\,\\sqrt{(H - h)^2 + D^2}$",
        "$v = \\sqrt{\\dfrac{g}{H}}\\,\\sqrt{(H - h)^2 + D^2}$",
        "$v = \\sqrt{\\dfrac{g}{2H}}\\,\\sqrt{(H - h)^2 - D^2}$",
        "$v = \\sqrt{\\dfrac{g}{H}}\\,\\sqrt{(H - h)^2 - D^2}$",
        "$v = \\sqrt{\\dfrac{2g}{H}}\\,\\sqrt{(H - h)^2 + D^2}$",
      ],
      figura: DIAG("q5-fig", [-0.6, 6.4], [-0.4, 5.2], [
        sg([-0.3, 0], [6.2, 0], "ink"),
        pt([5, 4.5], "variable", "esfera"), sg([5, 4.5], [5, 0.1], "variable", "end", "", true),
        pt([0, 1.2], "data", "canhão"),
        sg([0, 1.2], [5, 4.5], "gray", "none", "mira direta", true),
        { kind: "curve", points: [[0, 1.2], [1.5, 2.6], [3, 2.9], [4.2, 1.9], [5, 0.1]], ink: "data", dashed: false, arrow: "end", smooth: true, label: "" },
        sg([0, -0.25], [5, -0.25], "gray", "both", "$D$"), lbl([5.2, 2.2], "$H$", "variable", "right", "sm"), lbl([-0.2, 0.6], "$h$", "data", "left", "sm"),
      ], "sm", "o projétil cai, em relação à mira, o mesmo que a esfera cai"),
      leitura: [
        "ITA 2026. É a versão de prova do famoso experimento \"o caçador e o macaco\": a esfera cai e o projétil também.",
        "Duas condições: o encontro acontece no instante em que a esfera chega ao chão, e o projétil está no mesmo lugar que ela.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{esfera chega ao chão: } \\Delta t = \\sqrt{\\dfrac{2H}{g}}", "none", "queda livre"],
          ["\\text{referencial em queda livre: os dois têm aceleração } g \\Rightarrow \\text{relativo: MU}", "none", "a gravidade some"],
          ["v\\,\\Delta t = \\sqrt{(H - h)^2 + D^2}", "implies", "distância inicial entre eles", "intermediate"],
          ["v = \\sqrt{\\dfrac{g}{2H}}\\,\\sqrt{(H - h)^2 + D^2}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O tempo é o da queda da esfera: $\\sqrt{2H/g}$. Agora o macete: os dois corpos caem com a mesma aceleração. Para quem cai junto com eles, a gravidade desaparece — e o projétil anda em linha reta, com velocidade constante $v$, direto na direção da esfera. Ele precisa cobrir a distância inicial entre os dois, que pelo Pitágoras é $\\sqrt{(H - h)^2 + D^2}$, no tempo da queda.", ["q5-d"]],
      ],
      resposta: { latex: "v = \\sqrt{\\dfrac{g}{2H}}\\,\\sqrt{(H - h)^2 + D^2}", text: "alternativa A" },
      macete: ["referencial em queda livre", "Quando dois corpos estão sob a mesma gravidade, olhe o movimento relativo: a aceleração se cancela e sobra MU em linha reta. Por isso o caçador deve mirar direto no macaco."],
      fecho: [
        "Alternativa A. Pela componente: $v\\cos\\theta\\,\\Delta t = D$ e $v\\sin\\theta\\,\\Delta t = H - h$; elevando ao quadrado e somando, chega-se ao mesmo resultado.",
        "Macete do ITA: mesma gravidade para os dois, gravidade some no movimento relativo. Uma linha de conta.",
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2027 · 1ª fase · questão 15 (adaptada)", titulo: "A bola rebatida",
      enunciado: [
        "Uma bola é lançada horizontalmente a $36\\,\\text{km/h}$ de uma altura de $175\\,\\text{cm}$. Após percorrer $5\\,\\text{m}$ na horizontal, é rebatida e sai a $45\\,\\text{km/h}$, a $30^\\circ$ acima da horizontal. Ela é apanhada na descida, a $175\\,\\text{cm}$ de altura. ($g = 10\\,\\text{m/s}^2$)",
        "No original, pede-se o par de gráficos de $y(t)$ e $v_y(t)$. Aqui: (a) a que altura a bola foi rebatida? (b) quanto tempo depois do primeiro lançamento ela é apanhada?",
      ],
      leitura: [
        "ITA 2027, adaptado: as alternativas originais são gráficos. Dois lançamentos encadeados: um horizontal e um oblíquo, que começa onde o primeiro termina.",
        "Duas armadilhas: a bola é rebatida mais baixo do que saiu, e ela passa pela altura de 175 cm duas vezes depois da rebatida — na subida e na descida.",
      ],
      resolucao: [
        DER("q6-d", [
          ["36\\,\\text{km/h} = 10\\,\\text{m/s} \\Rightarrow t_1 = \\dfrac{5}{10} = 0{,}5\\,\\text{s}", "none", "1º lançamento"],
          ["\\text{queda} = 5 \\cdot 0{,}5^2 = 1{,}25\\,\\text{m} \\Rightarrow y_{\\text{rebate}} = 1{,}75 - 1{,}25 = 0{,}50\\,\\text{m}", "implies", "(a)", "intermediate"],
          ["v_{0y} = 12{,}5 \\sin 30^\\circ = 6{,}25\\,\\text{m/s}", "none", "45 km/h = 12,5 m/s"],
          ["0{,}5 + 6{,}25\\,t - 5\\,t^2 = 1{,}75 \\Rightarrow t = 0{,}25\\,\\text{s} \\text{ ou } t = 1{,}0\\,\\text{s}", "implies", "subida ou descida"],
          ["t_{\\text{total}} = 0{,}5 + 1{,}0 = 1{,}5\\,\\text{s}", "therefore", "(b) descida", "intermediate"],
        ]),
        GRAPH("q6-g", { x: [0, 1.6], y: [0, 2.6], xLabel: "$t$ (s)", yLabel: "$y$ (m)", aspect: "wide", width: "md",
          fns: [
            { expr: "1.75-5*x^2", ink: "data", label: "horizontal", domain: [0, 0.5] },
            { expr: "0.5+6.25*(x-0.5)-5*(x-0.5)^2", ink: "variable", label: "rebatida", domain: [0.5, 1.5] },
          ],
          pts: [{ x: 0.5, y: 0.5, label: "rebate", ink: "intermediate" }, { x: 1.5, y: 1.75, label: "apanhada", ink: "result" }] }),
      ],
      fala: [
        ["Primeiro lançamento: 10 m/s na horizontal, 5 metros, meio segundo. Em meio segundo a bola cai $1{,}25$ metro: é rebatida a 50 cm do chão. Depois da rebatida, a componente vertical é $12{,}5$ vezes seno de 30, $6{,}25$ m/s. A bola passa por $1{,}75$ m em $0{,}25$ s, subindo, e em 1 s, descendo. Como é apanhada na descida, vale 1 s — total de $1{,}5$ s.", ["q6-d"]],
        ["No gráfico de $y \\times t$: uma parábola descendo até 0,5 m em $t = 0{,}5$ s, um bico na rebatida e outra parábola que sobe e desce até 1,75 m em $t = 1{,}5$ s. Em $v_y$: a reta cai de 0 a $-5$ m/s, salta para $+6{,}25$ e volta a cair com a mesma inclinação, $-g$.", ["q6-g"]],
      ],
      resposta: { latex: "y_{\\text{rebate}} = 0{,}50\\,\\text{m};\\; t = 1{,}5\\,\\text{s}", text: "gabarito oficial: E (par de gráficos)" },
      macete: ["duas raízes, duas passagens", "Num lançamento, a equação $y(t) = y_0$ tem duas soluções: a passagem subindo e a descendo. Leia o enunciado para escolher. E a inclinação de $v_y \\times t$ é sempre $-g$, mesmo depois da rebatida."],
      fecho: [
        "Rebatida a 50 cm e apanhada em $1{,}5$ s: são essas as marcas do par de gráficos do gabarito, a alternativa E.",
        "Macete: a equação da altura tem duas raízes — subida e descida. E o $v_y \\times t$ tem a mesma inclinação antes e depois da batida: a gravidade não muda.",
      ],
      notas: "Adaptada: no original as alternativas são cinco pares de gráficos $y \\times t$ e $v_y \\times t$; o gabarito oficial é E.",
      pads: [
        pad("q6-r1", "Resolvendo 5t² − 6,25t + 1,25 = 0", "A equação do 2º grau da resolução, passo a passo.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["5t^2 - 6{,}25\\,t + 1{,}25 = 0", "none", "de $0{,}5 + 6{,}25t - 5t^2 = 1{,}75$"],
              ["t^2 - 1{,}25\\,t + 0{,}25 = 0", "implies", "dividi por 5"],
              ["\\text{soma} = 1{,}25,\\; \\text{produto} = 0{,}25 \\Rightarrow t = 0{,}25 \\text{ e } t = 1", "implies", "soma e produto", "result"],
            ]),
          ],
          say: [
            ["Divido tudo por 5 para simplificar. Procuro dois números com soma $1{,}25$ e produto $0{,}25$: são $0{,}25$ e 1. Soma e produto costuma ser mais rápido que Bhaskara quando as raízes são \"redondas\".", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "movimentos perpendiculares são independentes",
      "$\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}}$, com sinal por eixo",
      "atravessar correnteza: velocidade própria é a hipotenusa (3-4-5)",
      "mangueira: $H = A^2/(4h)$; carregue $v^2$",
      "mesma gravidade: no movimento relativo ela some",
      "$y(t) = y_0$ tem duas raízes: subida e descida",
    ], [
      "Juntando: todas as seis questões se resolvem separando eixos.",
      "No ENEM, vento, correnteza e mangueira; no ITA, o caçador e o macaco e a bola rebatida. Nos dois níveis, a mesma ideia de Galileu.",
    ]),
  ],
  simulator: {
    kind: "projectile",
    title: "A mangueira e os ângulos",
    goal: "Reproduzir a mangueira da questão 4 e comparar alcances.",
    params: [{ key: "v0", value: 7 }, { key: "ang", value: 0 }, { key: "h0", value: 1 }, { key: "g", value: 10 }, { key: "target", value: 3 }],
    experiments: [
      { id: "e1", title: "Mangueira na horizontal", instruction: "Saída a 1 m do chão, na horizontal, com cerca de 7 m/s (na questão, 6,7 m/s).", params: [{ key: "v0", value: 7 }, { key: "ang", value: 0 }, { key: "h0", value: 1 }, { key: "g", value: 10 }, { key: "target", value: 3 }], question: "Onde a água cai?", answer: "Perto de 3,1 m: o tempo de queda de 1 m é 0,45 s, e 7 × 0,45 ≈ 3,1 m. Com 6,7 m/s seriam os 3 m da questão." },
      { id: "e2", title: "Mangueira para cima", instruction: "Mesma velocidade, agora a 90°, saindo do chão.", params: [{ key: "v0", value: 7 }, { key: "ang", value: 90 }, { key: "h0", value: 0 }, { key: "g", value: 10 }, { key: "target", value: 0 }], question: "Que altura o jato atinge?", answer: "49 ÷ 20 ≈ 2,45 m. Com os 6,7 m/s da questão, 2,25 m." },
      { id: "e3", title: "Ângulos complementares", instruction: "Lance a 20 m/s com 30° e depois com 60°.", params: [{ key: "v0", value: 20 }, { key: "ang", value: 30 }, { key: "h0", value: 0 }, { key: "g", value: 10 }, { key: "target", value: 34.6 }], question: "Qual dos dois vai mais longe?", answer: "Empatam (≈ 34,6 m): sen 60° = sen 120°. O de 60° sobe mais e fica mais tempo no ar." },
    ],
    studentQuestions: [{ question: "Por que 45° dá o maior alcance?", answer: "Porque o alcance é $v_0^2 \\sin 2\\theta / g$, e $\\sin 2\\theta$ é máximo (1) em $2\\theta = 90^\\circ$." }],
  },
};
