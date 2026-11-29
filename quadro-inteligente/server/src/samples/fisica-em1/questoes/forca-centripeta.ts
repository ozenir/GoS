/**
 * Física · 1º ano EM — Questões da aula de força centrípeta.
 * ENEM 2016 (2ª aplicação, Q73), ENEM 2020 digital (Q105), ENEM 2022 (Q112), ENEM 2009 (Q17),
 * ITA 2016 (Q6) e ITA 2012 (Q6).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_CENTRIPETA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: força centrípeta",
    statement:
      "Seis questões de provas reais sobre a dinâmica do movimento circular: 1 aquecimento (ENEM 2016, 2ª aplicação), 3 no nível do ENEM (2020 digital, 2022 e 2009) e 2 no nível do ITA (2016 e 2012).",
    subject: "Física",
    topic: "Força centrípeta — questões de ENEM e ITA",
    subtopics: ["Força resultante e trajetória curva", "Aceleração centrípeta", "Tração no ponto mais baixo", "Raio mínimo de curva", "Tombamento em curva", "Cone (funil) girante"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Identificar a resultante centrípeta em curvas, pêndulos e cones e combiná-la com energia e equilíbrio de momentos (BNCC EM13CNT204).",
    prerequisites: ["Aula de força centrípeta", "Aula 6: movimento circular", "Aula de momento de uma força (para o ITA)"],
    finalAnswer: "1-E; 2-B; 3-D (450 N); 4-E (≈ 6 400 m); 5-C (16,0 m/s); 6: $T = 2\\pi\\sqrt{d/(g\\,\\operatorname{tg}\\theta)}$ (C no original).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Achar que trajetória curva exige força no sentido da velocidade.",
        why: "Confunde mudar o módulo com mudar a direção.",
        correction: "Curva exige força com componente perpendicular à velocidade; a componente paralela só muda a rapidez.",
        stepId: "q1b",
      },
      {
        mistake: "No caminhão, verificar só a derrapagem.",
        why: "Esquece que, com centro de gravidade alto, o veículo pode tombar antes de derrapar.",
        correction: "Tomba quando o momento da \"tendência para fora\" ($mv^2/R \\cdot h$) supera o do peso ($mg \\cdot L/2$) em relação à roda de fora.",
        stepId: "q5b",
      },
      {
        mistake: "No funil, usar a normal vertical.",
        why: "Esquece que a normal é perpendicular à superfície inclinada.",
        correction: "A normal faz ângulo $\\theta$ com a vertical: $N\\cos\\theta = mg$ e $N\\sin\\theta = m\\omega^2 d$.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "(ITA 2016, questão 10) Um pêndulo simples oscila com amplitude máxima de $60^\\circ$ em relação à vertical. Na posição extrema, a tração no fio vale $10\\,\\text{N}$. Qual a tração no ponto de maior velocidade? (A) 10 N (B) 20 N (C) 30 N (D) 40 N (E) 50 N",
      data: ["$\\theta_{\\max} = 60^\\circ$", "$T_{\\text{extremo}} = 10\\,\\text{N}$"],
      hint: "No extremo, $v = 0$: $T = mg\\cos 60^\\circ$. Embaixo, energia + centrípeta.",
      answer: "$mg = 20\\,\\text{N}$; $v^2 = 2gL(1 - \\cos 60^\\circ) = gL$; $T = mg + mv^2/L = 2mg = 40\\,\\text{N}$ — alternativa D.",
    },
  },
  steps: [
    abertura("Força centrípeta", [
      ["tranquila", "ENEM 2016 (2ª aplic.)", "a trajetória curva de um asteroide"],
      ["enem", "ENEM 2020 (digital)", "a aceleração no S do Senna"],
      ["enem", "ENEM 2022", "a corda do balanço"],
      ["enem", "ENEM 2009", "o raio das curvas do trem-bala"],
      ["ita", "ITA 2016", "o caminhão que pode tombar"],
      ["ita", "ITA 2012", "a esfera no funil girante"],
    ], [
      "Seis questões sobre o que faz um corpo fazer curva.",
      "Duas delas também aparecem em outras listas (o balanço, na de energia; o trem-bala, na de movimento circular); aqui o foco é a resultante centrípeta.",
      "Pergunta de sempre: quem faz o papel de força centrípeta nesta situação?",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2016 · 2ª aplicação · questão 73", titulo: "A trajetória curva do asteroide",
      enunciado: [
        "Em 27 de junho de 2011, o asteroide 2011 MD, com cerca de $10\\,\\text{m}$ de diâmetro, passou a $12$ mil quilômetros da Terra, numa trajetória curva.",
        "A explicação física para a trajetória curva do asteroide é que ele:",
      ],
      alternativas: [
        "se desloca em um local onde a resistência do ar é nula",
        "se desloca em um ambiente onde não há interação gravitacional",
        "sofre a ação de uma força resultante no mesmo sentido de sua velocidade",
        "sofre a ação de uma força gravitacional resultante no sentido contrário ao de sua velocidade",
        "está sob a ação de uma força resultante cuja direção é diferente da direção de sua velocidade",
      ],
      leitura: [
        "Aquecimento da 2ª aplicação do ENEM 2016. Pergunta conceitual: o que faz uma trajetória deixar de ser reta?",
        "Pense na 1ª lei: sem força, reta. Força na mesma direção da velocidade: continua reta, só acelera ou freia.",
      ],
      resolucao: [
        DIAG("q1-fig", [-0.6, 6], [-0.6, 4], [
          { kind: "curve", points: [[0, 3.6], [2, 2.4], [3, 1.6], [4.2, 1.4], [5.8, 1.8]], ink: "data", dashed: false, arrow: "end", smooth: true, label: "" },
          pt([3, 0], "ink", "Terra"), vc([3, 1.6], [4.4, 1.2], "variable", "$\\vec v$"), vc([3, 1.6], [3, 0.6], "result", "$\\vec F$"),
        ], "sm", "a força puxa para o lado da curva"),
        DER("q1-d", [
          ["\\vec F \\parallel \\vec v \\Rightarrow \\text{só muda a rapidez: trajetória reta}", "none", "elimina C e D"],
          ["\\vec F \\text{ com componente} \\perp \\vec v \\Rightarrow \\text{a direção muda: curva}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A gravidade da Terra puxa o asteroide para o lado, não ao longo da velocidade. Se a força fosse na mesma direção da velocidade — a favor ou contra —, a trajetória seria reta. Só uma componente perpendicular curva a trajetória.", ["q1-fig", "q1-d"]],
      ],
      resposta: { latex: "\\vec F \\not\\parallel \\vec v", text: "alternativa E" },
      macete: ["curva = força de lado", "Componente da força paralela à velocidade muda a rapidez; componente perpendicular muda a direção. Sem a perpendicular, não há curva."],
      fecho: ["Alternativa E.", "Macete: para curvar, alguém tem de puxar de lado."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2020 · digital · questão 105", titulo: "A aceleração no S do Senna",
      enunciado: [
        "Um carro de Fórmula 1 percorre o S do Senna, em Interlagos, numa trajetória curva, com o velocímetro marcando velocidade constante.",
        "Qual a direção e o sentido da aceleração do carro?",
      ],
      alternativas: ["radial, apontada para fora da curva", "radial, apontada para dentro da curva", "aceleração nula", "tangencial, no sentido da velocidade", "tangencial, no sentido contrário à velocidade"],
      leitura: [
        "ENEM 2020, aplicação digital. \"Velocímetro constante\" quer dizer módulo da velocidade constante — não vetor constante.",
        "A alternativa C é a armadilha clássica: em curva, o vetor velocidade muda.",
      ],
      resolucao: [
        DER("q2-d", [
          ["|\\vec v| \\text{ constante} \\Rightarrow a_t = 0", "none", "sem componente tangencial"],
          ["\\text{curva} \\Rightarrow a_{cp} = \\dfrac{v^2}{R} \\ne 0, \\text{ para o centro}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Rapidez constante: a componente tangencial da aceleração é zero. Mas a direção muda: existe aceleração centrípeta, radial e para dentro da curva — produzida pelo atrito dos pneus.", ["q2-d"]],
      ],
      resposta: { latex: "\\vec a \\text{ radial, para dentro}", text: "alternativa B" },
      macete: ["velocímetro mede o módulo", "Velocímetro constante em curva: aceleração toda centrípeta, para o centro. \"Para fora\" (A) é a sensação de inércia, não uma aceleração."],
      fecho: ["Alternativa B.", "Macete: o velocímetro não vê a direção — a aceleração vê."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2022 · questão 112", titulo: "A corda do balanço",
      enunciado: [
        "Um pai constrói um balanço com dois segmentos paralelos e iguais da mesma corda. Escolhe uma corda com tensão de ruptura 25% maior que a tensão máxima calculada para: ângulo máximo de $90^\\circ$ com a vertical e crianças de até $24\\,\\text{kg}$. Ele trata a criança como partícula em movimento circular, usa $g = 10\\,\\text{m/s}^2$ e despreza dissipação.",
        "Qual é a tensão de ruptura da corda escolhida?",
      ],
      alternativas: ["120 N", "300 N", "360 N", "450 N", "900 N"],
      leitura: [
        "ENEM 2022 (também na lista de energia). O ponto crítico é o mais baixo: velocidade máxima e o centro da curva acima.",
        "Energia dá a velocidade; centrípeta dá a tração.",
      ],
      resolucao: [
        DER("q3-d", [
          ["v^2 = 2gL", "none", "solta da horizontal"],
          ["T - mg = \\dfrac{mv^2}{L} = 2mg \\Rightarrow T = 3mg = 720\\,\\text{N}", "implies", "resultante centrípeta", "intermediate"],
          ["\\dfrac{720}{2} \\times 1{,}25 = 450\\,\\text{N}", "therefore", "duas cordas e 25% de folga", "intermediate"],
        ]),
      ],
      fala: [
        ["No ponto mais baixo, tração menos peso é a centrípeta. Com $v^2 = 2gL$, a centrípeta vale $2mg$ e a tração total, $3mg$: 720 N. Dividida pelas duas cordas e com folga de 25%: 450 N.", ["q3-d"]],
      ],
      resposta: { latex: "450\\,\\text{N}", text: "alternativa D" },
      macete: ["3mg embaixo", "Pêndulo solto da horizontal: $T = 3mg$ no ponto mais baixo, para qualquer comprimento."],
      fecho: ["Alternativa D.", "Macete: $T = 3mg$; depois divida pelas cordas e aplique a folga."],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2009 · questão 17", titulo: "O raio das curvas do trem-bala",
      enunciado: [
        "O trem-bala Rio–São Paulo percorreria $403\\,\\text{km}$ em $1\\,\\text{h}\\,25\\,\\text{min}$, com velocidade constante. Considera-se segura uma aceleração lateral de até $0{,}1g$ ($g = 10\\,\\text{m/s}^2$).",
        "Qual o raio mínimo aproximado das curvas?",
      ],
      alternativas: ["80 m", "430 m", "800 m", "1 600 m", "6 400 m"],
      leitura: [
        "ENEM 2009 (também na lista de movimento circular). \"Aceleração lateral\" é a centrípeta.",
        "Quanto mais rápido, maior o raio necessário para manter $v^2/R$ abaixo do limite.",
      ],
      resolucao: [
        DER("q4-d", [
          ["v \\approx \\dfrac{403}{1{,}42}\\,\\text{km/h} \\approx 79\\,\\text{m/s}", "none", ""],
          ["R_{\\min} = \\dfrac{v^2}{0{,}1\\,g} \\approx \\dfrac{6\\,240}{1} \\approx 6\\,200\\,\\text{m}", "implies", "mais próximo: 6 400 m", "intermediate"],
        ]),
      ],
      fala: [
        ["Velocidade média: cerca de 79 m/s. Para a aceleração centrípeta não passar de 1 m/s², o raio tem de ser pelo menos $v^2/1$: uns 6 200 metros — a alternativa mais próxima é 6 400.", ["q4-d"]],
      ],
      resposta: { latex: "R_{\\min} \\approx 6\\,400\\,\\text{m}", text: "alternativa E" },
      macete: ["R = v²/a", "O raio mínimo cresce com o quadrado da velocidade."],
      fecho: ["Alternativa E.", "Macete: dobrar a velocidade quadruplica o raio necessário."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2016 · questão 6", titulo: "O caminhão que pode tombar",
      enunciado: [
        "Um caminhão-baú de $2{,}00\\,\\text{m}$ de largura, com centro de gravidade a $3{,}00\\,\\text{m}$ do chão, percorre uma curva plana de raio $76{,}8\\,\\text{m}$. Considere $g = 10\\,\\text{m/s}^2$ e atrito suficiente para não derrapar.",
        "Qual a velocidade máxima para que o veículo não tombe?",
      ],
      alternativas: ["5,06 m/s", "11,3 m/s", "16,0 m/s", "19,6 m/s", "22,3 m/s"],
      figura: DIAG("q5-fig", [-2.4, 3.4], [-0.6, 4.4], [
        sg([-2.2, 0], [3.2, 0], "ink", "none", "", false, "bold"),
        { kind: "rect", from: [-1, 0.3], to: [1, 4], ink: "gray", fill: "none", dashed: false, label: "" },
        pt([0, 3], "red", "CG"), pt([1, 0], "ink", "roda de fora"),
        vc([0, 3], [0, 1.6], "red", "$mg$"), vc([1, 0.05], [-0.6, 0.05], "result", "$f_{at}$"),
        sg([1.4, 0], [1.4, 3], "gray", "both", "$h = 3$", true), sg([0, -0.3], [1, -0.3], "gray", "both", "$1$"),
        { kind: "label", at: [-1.9, 2], text: "centro da curva ←", ink: "gray", size: "sm", anchor: "center" },
      ], "sm", "visto de trás: o centro da curva à esquerda"),
      leitura: [
        "ITA 2016. Um caminhão alto pode tombar antes de derrapar. A centrípeta vem do atrito, que atua no chão — longe do centro de gravidade.",
        "No limite de tombar, a roda de dentro perde contato: toda a normal e todo o atrito ficam na roda de fora.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{limite: momentos em torno do CG se anulam}", "none", "o caminhão não gira"],
          ["f_{at} \\cdot h = N \\cdot \\dfrac{L}{2}, \\text{ com } f_{at} = \\dfrac{mv^2}{R} \\text{ e } N = mg", "none", "atrito e normal na roda de fora"],
          ["v^2 = \\dfrac{g R L}{2h} = \\dfrac{10 \\times 76{,}8 \\times 2{,}00}{2 \\times 3{,}00} = 256", "implies", "", "intermediate"],
          ["v = 16{,}0\\,\\text{m/s}", "therefore", ""],
        ]),
      ],
      fala: [
        ["No limite, todo o apoio está na roda de fora. Ali atuam a normal, igual ao peso, e o atrito, que faz a centrípeta $mv^2/R$. Para o caminhão não girar, os momentos dessas duas forças em relação ao centro de gravidade se cancelam: o atrito tem braço $h$, a normal tem braço de meia largura. A massa some e sai $v^2 = 256$.", ["q5-d"]],
      ],
      resposta: { latex: "v_{\\max} = 16{,}0\\,\\text{m/s}", text: "alternativa C" },
      macete: ["tomba se v²/(gR) > (L/2)/h", "Comparação rápida: derrapa se $v^2/(gR) > \\mu$; tomba se $v^2/(gR) > L/(2h)$. Centro de gravidade alto e bitola estreita tombam fácil — por isso caminhões altos fazem curvas devagar."],
      fecho: [
        "16 m/s, cerca de 58 km/h: alternativa C.",
        "Macete: o limite de tombamento é $L/(2h)$ no lugar do $\\mu$ da derrapagem — o que for menor manda.",
      ],
      pads: [
        pad("q5-r1", "Por que os momentos são em torno do centro de gravidade?", "Justifica a escolha de polo num corpo acelerado.", {
          anchor: "q5-d",
          elements: [
            T("q5-r1-q", "O caminhão está acelerado (centrípeta), então ele não está em equilíbrio de forças. Mas não gira: os momentos em torno do centro de gravidade se anulam."),
            DER("q5-r1-d", [
              ["\\text{translação: } \\sum \\vec F = m\\,\\vec a_{cp}", "none", "2ª lei"],
              ["\\text{sem girar: } \\sum M_{CG} = 0", "none", "o CG é o polo certo num corpo acelerado"],
              ["\\text{em torno de outro ponto, entraria o termo } m a\\,h", "none", "por isso o CG"],
            ]),
          ],
          say: [
            ["Cuidado: o caminhão não está em equilíbrio — ele acelera para o centro da curva. Mas ele não gira. Para um corpo acelerado, a condição de não girar é escrita com momentos em relação ao centro de gravidade.", ["q5-r1-q"]],
            ["As forças dão a aceleração; os momentos em torno do CG dizem se ele tomba. Em torno de outro ponto, apareceria um termo extra da aceleração.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2012 · questão 6 (adaptada)", titulo: "A esfera no funil girante",
      enunciado: [
        "Um funil gira com velocidade angular constante em torno de seu eixo vertical. Sua superfície cônica faz ângulo $\\theta$ com a horizontal. Uma pequena esfera, sem atrito, gira junto com o funil, apoiada na superfície, à distância $d$ do eixo.",
        "Qual o período de rotação do funil?",
      ],
      figura: DIAG("q6-fig", [-3.4, 3.4], [-0.4, 3.4], [
        sg([0, 0], [-3, 3], "ink"), sg([0, 0], [3, 3], "ink"), sg([0, 0], [0, 3.2], "gray", "none", "eixo", true),
        { kind: "body", shape: "ball", at: [1.8, 2], size: 0.35, ink: "data", label: "" },
        vc([1.8, 2], [1.0, 2.8], "green", "$N$"), vc([1.8, 2], [1.8, 1.0], "red", "$mg$"),
        sg([0, 2], [1.8, 2], "variable", "both", "$d$", true),
        { kind: "angle", vertex: [0, 0], from: [1.4, 0], to: [1.4, 1.4], radius: 0.8, label: "$\\theta$", ink: "variable", arrow: false, right: false },
      ], "sm", "normal perpendicular à parede do funil"),
      leitura: [
        "ITA 2012, adaptada (as alternativas do original estão parcialmente ilegíveis na fonte; gabarito C). Só duas forças: peso e normal.",
        "A normal é perpendicular à parede, que faz $\\theta$ com a horizontal: logo a normal faz $\\theta$ com a vertical.",
      ],
      resolucao: [
        DER("q6-d", [
          ["N\\cos\\theta = mg", "none", "vertical: não sobe nem desce"],
          ["N\\sin\\theta = m\\,\\omega^2 d", "none", "horizontal: centrípeta"],
          ["\\operatorname{tg}\\theta = \\dfrac{\\omega^2 d}{g} \\Rightarrow T = \\dfrac{2\\pi}{\\omega} = 2\\pi\\sqrt{\\dfrac{d}{g\\operatorname{tg}\\theta}}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A componente vertical da normal equilibra o peso; a horizontal faz a centrípeta, $m\\omega^2 d$. Dividindo uma pela outra, a massa e a normal somem: $\\operatorname{tg}\\theta = \\omega^2 d/g$. O período é $2\\pi/\\omega$.", ["q6-d"]],
      ],
      resposta: { latex: "T = 2\\pi\\sqrt{\\dfrac{d}{g\\,\\operatorname{tg}\\theta}}", text: "C no original" },
      macete: ["pêndulo cônico disfarçado", "Funil, curva sobrelevada, pêndulo cônico, miçanga no aro: duas forças, divide a horizontal pela vertical e sai $\\operatorname{tg}\\theta = \\omega^2 r/g$ (ou $v^2/(rg)$)."],
      fecho: [
        "Confere nos extremos: funil quase vertical ($\\theta \\to 90^\\circ$, tangente enorme) permite período curto, girar rápido; funil quase plano exige girar devagar.",
        "Macete: o mesmo $\\operatorname{tg}\\theta = v^2/(rg)$ aparece em muitas questões diferentes.",
      ],
      notas: "Adaptada: as alternativas do original aparecem com radicais perdidos na fonte consultada; o gabarito oficial é C, $2\\pi\\sqrt{d/(g\\operatorname{tg}\\theta)}$.",
    }),

    fechamento([
      "curva exige força com componente perpendicular à velocidade",
      "velocidade constante em curva: aceleração toda centrípeta, para dentro",
      "pêndulo solto da horizontal: $T = 3mg$ embaixo",
      "$R_{\\min} = v^2/a_{\\max}$",
      "tomba se $v^2/(gR) > L/(2h)$; derrapa se $> \\mu$",
      "cone, curva inclinada, pêndulo cônico: $\\operatorname{tg}\\theta = v^2/(rg)$",
    ], [
      "Juntando: em todas, a pergunta foi \"quem faz a centrípeta?\" — gravidade, atrito, tração ou normal.",
      "No ITA, a centrípeta veio junto com momentos e com decomposição em superfícies inclinadas.",
    ]),
  ],
  simulator: {
    kind: "curve",
    title: "Curvas das questões",
    goal: "Comparar a centrípeta necessária com o atrito disponível.",
    params: [{ key: "v", value: 58 }, { key: "R", value: 75 }, { key: "mu", value: 0.4 }, { key: "m", value: 3000 }],
    experiments: [
      { id: "e1", title: "O caminhão do ITA", instruction: "Raio ≈ 77 m (use 75), a 58 km/h (16 m/s), com μ = 0,4.", params: [{ key: "v", value: 58 }, { key: "R", value: 75 }, { key: "mu", value: 0.4 }, { key: "m", value: 3000 }], question: "Ele derrapa?", answer: "Não: precisaria de μ ≥ v²/(gR) ≈ 0,34. Mas, com CG a 3 m, está no limite de tombar (L/2h = 0,33)." },
      { id: "e2", title: "O trem-bala", instruction: "Uma curva de 400 m a 180 km/h.", params: [{ key: "v", value: 180 }, { key: "R", value: 400 }, { key: "mu", value: 0.6 }, { key: "m", value: 3000 }], question: "Qual a aceleração centrípeta?", answer: "50²/400 = 6,25 m/s² — mais de 0,6 g. Por isso o trem-bala precisa de raios de quilômetros." },
      { id: "e3", title: "Asfalto molhado", instruction: "Carro a 72 km/h numa curva de 50 m com μ = 0,3.", params: [{ key: "v", value: 72 }, { key: "R", value: 50 }, { key: "mu", value: 0.3 }, { key: "m", value: 1000 }], question: "Faz a curva?", answer: "Não: precisa de 8 000 N e o atrito dá 3 000 N. A velocidade máxima seria ≈ 44 km/h." },
    ],
    studentQuestions: [{ question: "Por que o simulador não mostra força centrífuga?", answer: "Porque ele é desenhado no referencial do chão, onde só existem forças reais: aqui, o atrito para dentro." }],
  },
};
