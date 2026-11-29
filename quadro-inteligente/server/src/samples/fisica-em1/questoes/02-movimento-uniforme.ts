/**
 * Física · 1º ano EM — Questões da Aula 2: movimento uniforme.
 * ENEM 2023 (Q135 e Q124), ENEM 2025 (Q120), ENEM 2019 (Q131), ITA 2025 (Q13) e ITA 2020 (Q2).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_MU: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: movimento uniforme",
    statement:
      "Seis questões de provas reais sobre velocidade média e movimento uniforme: 1 aquecimento (ENEM 2023), 3 no nível do ENEM (2023, 2025 e 2019) e 2 no nível do ITA (2025 e 2020).",
    subject: "Física",
    topic: "Movimento uniforme — questões de ENEM e ITA",
    subtopics: ["Velocidade média", "Eco e tempo de ida e volta", "Corpo extenso", "Tempo de parada", "Distância percorrida × deslocamento", "Interceptação"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar $v = \\Delta s/\\Delta t$ a situações de prova — eco, pedágio, sensores, fotografia aérea — e distinguir deslocamento de distância percorrida (BNCC EM13CNT204).",
    prerequisites: ["Aula 2: movimento uniforme", "Conversão km/h ↔ m/s"],
    finalAnswer: "1-D (1 500 m/s); 2-B (42 min); 3-B (70 ms); 4-B (32 s); 5-B ($2(\\sqrt{2}-1)D$); 6-E (F, V, V).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Usar 1,1 s inteiro para atravessar a camada de líquido.",
        why: "O aluno não separa o trecho que interessa: 0,5 s do tempo é gasto acima da camada.",
        correction: "A diferença entre os ecos (0,6 s) é o tempo de ida e volta só dentro da camada: $v = 2 \\cdot 450/0{,}6$.",
        stepId: "q1b",
      },
      {
        mistake: "Tratar o intruso como ponto e usar só os 15 cm do feixe.",
        why: "Corpo extenso: o feixe fica bloqueado do instante em que a frente do corpo entra até a traseira sair.",
        correction: "A distância a percorrer é a soma: $15 + 20 = 35\\,\\text{cm}$.",
        stepId: "q3b",
      },
      {
        mistake: "Concluir que velocidade média nula significa que o móvel ficou parado.",
        why: "Confunde deslocamento (posição final menos inicial) com distância percorrida.",
        correction: "$v_m = 0$ só diz que o móvel voltou à posição inicial. A distância percorrida soma os trechos de ida e de volta.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "(ENEM 2012) Uma empresa precisa entregar uma encomenda o mais rápido possível. O trajeto tem dois trechos: o primeiro, de 80 km, com velocidade máxima de 80 km/h; o segundo, de 60 km, com velocidade máxima de 120 km/h. Andando sempre na velocidade máxima permitida, qual o tempo total, em horas? (A) 0,7 (B) 1,4 (C) 1,5 (D) 2,0 (E) 3,0",
      data: ["Trecho 1: 80 km a 80 km/h", "Trecho 2: 60 km a 120 km/h"],
      hint: "Calcule o tempo de cada trecho separadamente e some. Não use a média das velocidades.",
      answer: "$1\\,\\text{h} + 0{,}5\\,\\text{h} = 1{,}5\\,\\text{h}$ — alternativa C. (A média aritmética, 100 km/h, daria 1,4 h: armadilha.)",
    },
  },
  steps: [
    abertura("Movimento uniforme", [
      ["tranquila", "ENEM 2023", "eco na prospecção de petróleo"],
      ["enem", "ENEM 2023", "pedágio manual × automático"],
      ["enem", "ENEM 2025", "sensor de barreira e corpo extenso"],
      ["enem", "ENEM 2019", "drone fotografando o terreno"],
      ["ita", "ITA 2025", "velocidade média nula e distância percorrida"],
      ["ita", "ITA 2020", "interceptação de um alvo em movimento"],
    ], [
      "Seis questões de prova sobre a nossa Aula 2. A ferramenta é sempre a mesma, $v = \\Delta s / \\Delta t$; o que muda é saber qual $\\Delta s$ e qual $\\Delta t$ a situação pede.",
      "Começamos com um eco, passamos por três situações do cotidiano no nível ENEM e terminamos com duas do ITA, em que deslocamento e distância percorrida deixam de ser a mesma coisa.",
      "Mesmo método de sempre: pergunta primeiro, unidades depois, conta por último.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2023 · questão 135", titulo: "O eco na camada de líquido",
      enunciado: [
        "Na prospecção de petróleo usa-se a velocidade do som para identificar camadas do subsolo. Uma camada de líquido de $450\\,\\text{m}$ de espessura está entre duas camadas de rocha. Um pulso sonoro emitido na superfície produz dois ecos: o da interface superior do líquido chega $0{,}5\\,\\text{s}$ após a emissão; o da interface inferior, $1{,}1\\,\\text{s}$ após.",
        "Qual é a velocidade do som na camada líquida, em metro por segundo?",
      ],
      alternativas: ["270", "540", "818", "1 500", "1 800"],
      figura: DIAG("q1-fig", [-1, 11], [-6.2, 1.2], [
        sg([0, 0], [10, 0], "ink"), lbl([10, 0.1], "superfície", "ink", "above", "sm"),
        sg([0, -2.5], [10, -2.5], "gray"), sg([0, -5.5], [10, -5.5], "gray"),
        lbl([8.5, -1.2], "rocha", "gray", "center", "sm"), lbl([8.5, -4], "líquido", "data", "center", "sm"),
        sg([2, 0], [2, -2.5], "variable", "both", "0,5 s ida e volta", true),
        sg([4.5, 0], [4.5, -5.5], "intermediate", "both", "1,1 s ida e volta", true),
        sg([6.5, -2.5], [6.5, -5.5], "data", "both", "450 m"),
      ], "md", "os dois ecos"),
      leitura: [
        "Aquecimento do ENEM 2023. Um pulso desce, parte dele reflete no topo do líquido e volta; outra parte atravessa o líquido, reflete no fundo e volta.",
        "No desenho, o primeiro eco faz o caminho até o topo da camada; o segundo faz o mesmo caminho e mais a ida e volta dentro do líquido. A diferença entre os dois tempos é só o líquido.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\Delta t_{\\text{líquido}} = 1{,}1 - 0{,}5 = 0{,}6\\,\\text{s}", "none", "ida e volta dentro da camada", "intermediate"],
          ["\\Delta s = 2 \\times 450 = 900\\,\\text{m}", "none", "ida e volta"],
          ["v = \\dfrac{900}{0{,}6} = 1\\,500\\,\\text{m/s}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O trecho acima do líquido é comum aos dois ecos, então ele se cancela na subtração: $1{,}1 - 0{,}5 = 0{,}6$ segundo é o tempo de ida e volta só no líquido. Distância de ida e volta, 900 metros. Velocidade: 900 dividido por $0{,}6$, 1 500 metros por segundo.", ["q1-d"]],
      ],
      resposta: { latex: "v = 1\\,500\\,\\text{m/s}", text: "alternativa D" },
      macete: ["subtraia o trecho comum", "Quando dois sinais fazem o mesmo caminho e um deles vai mais longe, a diferença de tempos isola o trecho extra. E eco é sempre ida e volta: $2d$."],
      fecho: [
        "1 500 m/s, alternativa D — e é mesmo a velocidade do som na água, o que confirma que a camada é líquida.",
        "Macete: subtraia o que é comum e lembre do fator 2 do eco. As alternativas 818 e 270 são de quem usou 1,1 s inteiro ou esqueceu a volta.",
      ],
      duvidas: [["Por que o som é mais rápido no líquido do que no ar?", "Porque o líquido é muito menos compressível: a perturbação passa de molécula a molécula mais depressa. No ar, cerca de 340 m/s; na água, cerca de 1 500 m/s."]],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2023 · questão 124", titulo: "Pedágio manual e automático",
      enunciado: [
        "Uma rodovia de $480\\,\\text{km}$ tem 10 praças de pedágio. Nas cabines com atendente, cada veículo leva em média $3\\,\\text{min}$; com o serviço automático, a cancela abre sem parada. As velocidades máximas são $100\\,\\text{km/h}$ para veículos leves e $80\\,\\text{km/h}$ para pesados.",
        "Um carro e um caminhão percorrem a rodovia com velocidades constantes iguais às máximas; só o caminhão tem o serviço automático. Comparado ao caminhão, quantos minutos a menos o carro leva para percorrer toda a rodovia?",
      ],
      alternativas: ["30", "42", "72", "288", "360"],
      leitura: [
        "Questão de 2023. Dois veículos, mesma estrada: o carro é mais rápido, mas para dez vezes; o caminhão é mais lento, mas não para.",
        "As alternativas já mostram os passos: 288 e 360 são os tempos de viagem em minutos, 72 é a diferença sem paradas e 30 é o tempo total parado. A resposta combina esses números.",
      ],
      resolucao: [
        DER("q2-d", [
          ["t_{\\text{carro}} = \\dfrac{480}{100} = 4{,}8\\,\\text{h} = 288\\,\\text{min}", "none", "andando"],
          ["t_{\\text{caminhão}} = \\dfrac{480}{80} = 6\\,\\text{h} = 360\\,\\text{min}", "none", "sem paradas"],
          ["t_{\\text{carro, total}} = 288 + 10 \\times 3 = 318\\,\\text{min}", "implies", "10 paradas de 3 min"],
          ["360 - 318 = 42\\,\\text{min}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O carro anda 480 km a 100 km/h: $4{,}8$ horas, 288 minutos. O caminhão, a 80: 6 horas, 360 minutos. O carro ainda para 10 vezes por 3 minutos: 30 minutos a mais, total 318. Diferença: 360 menos 318, 42 minutos.", ["q2-d"]],
      ],
      resposta: { latex: "42\\,\\text{min}", text: "alternativa B" },
      macete: ["horas decimais", "$0{,}8\\,\\text{h}$ não é 80 min: é $0{,}8 \\times 60 = 48\\,\\text{min}$. Na dúvida, passe tudo para minutos antes de somar os tempos parados."],
      fecho: [
        "O carro chega 42 minutos antes: alternativa B. As outras alternativas são etapas da conta — típico do ENEM.",
        "Macete: cuidado com hora decimal. $4{,}8$ horas são 4 horas e 48 minutos, não 4 horas e 80.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2025 · questão 120", titulo: "O sensor de barreira",
      enunciado: [
        "Um sensor de barreira ativo detecta intrusos quando o feixe de radiação, de diâmetro $d = 15\\,\\text{cm}$, é interrompido. A espessura típica do perfil de um intruso é $20\\,\\text{cm}$. Entre os movimentos possíveis de um intruso mostrados na prova, o mais rápido tem velocidade típica de $5\\,\\text{m/s}$.",
        "O menor tempo de resposta que garante a detecção do intruso é mais próximo de:",
      ],
      alternativas: ["30 ms", "70 ms", "300 ms", "400 ms", "700 ms"],
      leitura: [
        "Questão do ENEM 2025. O sensor só percebe o intruso enquanto o feixe está interrompido. A pergunta é: quanto tempo, no mínimo, o feixe fica bloqueado?",
        "\"Menor tempo que garante\" significa pensar no pior caso: o intruso mais rápido. E o intruso não é um ponto — tem 20 cm de espessura.",
      ],
      figura: DIAG("q3-fig", [-1, 13], [-1.8, 2.6], [
        sg([0, 0], [12, 0], "gray"),
        { kind: "rect", from: [5, -1], to: [6.5, 2], ink: "data", fill: "highlight", dashed: false, label: "feixe 15 cm" },
        { kind: "rect", from: [1, -0.8], to: [3, 1.8], ink: "variable", fill: "none", dashed: false, label: "intruso 20 cm" },
        vc([3.2, 0.5], [4.6, 0.5], "variable", "$5\\,\\text{m/s}$"),
      ], "md", "corpo extenso atravessando o feixe"),
      resolucao: [
        DER("q3-d", [
          ["\\Delta s = 15 + 20 = 35\\,\\text{cm} = 0{,}35\\,\\text{m}", "none", "da frente entrar à traseira sair", "data"],
          ["\\Delta t = \\dfrac{\\Delta s}{v} = \\dfrac{0{,}35}{5} = 0{,}07\\,\\text{s}", "implies", ""],
          ["\\Delta t = 70\\,\\text{ms}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O feixe começa a ser bloqueado quando a frente do intruso entra nele e só é liberado quando a traseira sai do outro lado. Nesse intervalo o intruso anda o diâmetro do feixe mais a própria espessura: 35 centímetros. A 5 metros por segundo, leva $0{,}07$ segundo: 70 milissegundos. Um sensor mais lento que isso pode deixar o intruso passar.", ["q3-d"]],
      ],
      resposta: { latex: "\\Delta t = 70\\,\\text{ms}", text: "alternativa B" },
      macete: ["corpo extenso soma comprimentos", "Trem atravessando ponte, carro ultrapassando caminhão, intruso cruzando feixe: a distância é a soma dos dois comprimentos. E \"garantir\" é sempre o pior caso."],
      fecho: [
        "70 milissegundos: alternativa B. Quem trata o intruso como ponto usa só 15 cm e acha 30 ms.",
        "Macete: corpo extenso soma comprimentos — o mesmo raciocínio do trem que atravessa uma ponte.",
      ],
      duvidas: [["Por que usar a maior velocidade?", "Porque é o caso em que o feixe fica bloqueado por menos tempo. Se o sensor responde nesse caso, responde em todos."]],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2019 · questão 131", titulo: "O drone fotógrafo",
      enunciado: [
        "Um veículo aéreo não tripulado voa a altitude constante $H = 1\\,000\\,\\text{m}$ e velocidade constante de $50\\,\\text{m/s}$, fotografando o terreno plano. A câmera tem abertura de $90^\\circ$ ($\\operatorname{tg} 45^\\circ = 1$), e cada foto deve se sobrepor à seguinte em $20\\%$.",
        "Com que intervalo de tempo o operador deve adquirir duas imagens consecutivas?",
      ],
      alternativas: ["40 segundos", "32 segundos", "28 segundos", "16 segundos", "8 segundos"],
      figura: DIAG("q4-fig", [-6, 6], [-0.8, 5.2], [
        sg([-5.5, 0], [5.5, 0], "ink"),
        pt([0, 4], "ink", "câmera"),
        sg([0, 4], [-4, 0], "gray", "none", "", true), sg([0, 4], [4, 0], "gray", "none", "", true),
        sg([0, 4], [0, 0], "data", "both", "$H$", true),
        { kind: "angle", vertex: [0, 4], from: [-4, 0], to: [4, 0], radius: 0.8, label: "$90^\\circ$", ink: "variable", arrow: false, right: false },
        sg([-4, -0.4], [4, -0.4], "intermediate", "both", "$2H$"),
      ], "sm", "faixa fotografada: $2H\\,\\operatorname{tg} 45^\\circ$"),
      leitura: [
        "Questão de 2019. Cada foto cobre uma faixa do chão; o drone precisa andar o suficiente para a próxima foto cobrir terreno novo, mas repetindo 20% da anterior.",
        "A figura mostra o cone de visão: com $90^\\circ$ de abertura, cada lado faz $45^\\circ$ com a vertical. Como $\\operatorname{tg} 45^\\circ = 1$, a faixa vista tem largura $2H$.",
      ],
      resolucao: [
        DER("q4-d", [
          ["L = 2\\,H \\operatorname{tg} 45^\\circ = 2\\,000\\,\\text{m}", "none", "largura de cada foto", "data"],
          ["\\Delta s = 0{,}8 \\times 2\\,000 = 1\\,600\\,\\text{m}", "implies", "avança 80% (20% repetidos)"],
          ["\\Delta t = \\dfrac{1\\,600}{50} = 32\\,\\text{s}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Cada foto cobre 2 000 metros de chão. Se 20% devem se repetir, o drone avança 80% disso entre fotos: 1 600 metros. A 50 metros por segundo, são 32 segundos.", ["q4-d"]],
      ],
      resposta: { latex: "\\Delta t = 32\\,\\text{s}", text: "alternativa B" },
      macete: ["sobreposição de 20% = avanço de 80%", "O drone anda a parte nova de cada foto, não a parte repetida. Quem usa 20% como avanço acha 8 s, e quem ignora a sobreposição acha 40 s — ambas estão nas alternativas."],
      fecho: [
        "32 segundos: alternativa B.",
        "O macete: sobrepor 20% é avançar 80%. As alternativas 40 s e 8 s são exatamente os dois erros possíveis.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2025 · 1ª fase · questão 13", titulo: "Velocidade média nula",
      enunciado: [
        "Uma partícula tem posição dada por $x(t) = \\sqrt{D^{2} + (Vt - D)^{2}}$, com $V$ e $D$ constantes positivas. Seja $\\bar v(t)$ a velocidade média entre $t_0 = 0$ e um instante $t$ qualquer.",
        "Qual a distância percorrida desde o início até o instante em que $\\bar v(t) = 0$?",
      ],
      alternativas: ["$(\\sqrt{2} - 1)D$", "$2(\\sqrt{2} - 1)D$", "$\\sqrt{2}\\,D$", "$2D$", "$2\\sqrt{2}\\,D$"],
      leitura: [
        "Nível ITA, prova aplicada em 2024. A função não é a do MU — mas a pergunta é só sobre os conceitos da Aula 2: velocidade média e distância percorrida.",
        "Velocidade média nula quer dizer deslocamento nulo: a partícula voltou ao ponto de partida. Então ela foi e voltou — e a distância percorrida não é zero.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\bar v = 0 \\iff x(t) = x(0) = \\sqrt{2}\\,D", "none", "deslocamento nulo"],
          ["(Vt - D)^{2} = D^{2} \\Rightarrow t = \\dfrac{2D}{V}", "implies", "a outra raiz é $t = 0$"],
          ["x_{\\min} = D \\text{ em } t = \\dfrac{D}{V}", "none", "quando $(Vt - D)^2 = 0$", "intermediate"],
          ["d = (\\sqrt{2}D - D) + (\\sqrt{2}D - D) = 2(\\sqrt{2} - 1)D", "therefore", "ida + volta", "intermediate"],
        ]),
        DIAG("q5-fig", [-0.6, 5.4], [-0.6, 3.2], [
          sg([-0.3, 0], [5.2, 0], "ink", "end"), lbl([5.2, -0.1], "estrada", "ink", "below", "sm"),
          pt([2, 2], "red", "árvore"),
          sg([0, 0], [2, 2], "gray", "none", "$\\sqrt{2}D$", true), sg([2, 0], [2, 2], "intermediate", "none", "$D$", true),
          sg([4, 0], [2, 2], "gray", "none", "", true),
          pt([0, 0], "data", "$t = 0$"), pt([4, 0], "data", "$t = 2D/V$"),
        ], "sm", "$x$ é a distância de um carro, que anda a $V$, até uma árvore"),
      ],
      fala: [
        ["Velocidade média nula é deslocamento nulo: $x(t)$ volta a valer $x(0) = \\sqrt{2}D$, o que acontece em $t = 2D/V$. No meio do caminho, em $t = D/V$, o termo ao quadrado zera e $x$ atinge o mínimo, $D$. A partícula vai de $\\sqrt 2 D$ até $D$ e volta até $\\sqrt 2 D$: a distância é duas vezes $\\sqrt 2 D - D$.", ["q5-d"]],
        ["Um jeito de ver: $x(t)$ é a distância de um carro, andando a $V$ numa estrada reta, até uma árvore que fica a $D$ da estrada. A distância diminui até o carro passar em frente à árvore e depois cresce de novo.", ["q5-fig"]],
      ],
      resposta: { latex: "d = 2(\\sqrt{2} - 1)D", text: "alternativa B" },
      macete: ["ache o ponto de retorno", "Se o movimento inverte de sentido, a distância percorrida é a soma dos módulos dos trechos entre os pontos de retorno — que são os pontos de máximo ou mínimo da posição."],
      fecho: [
        "Alternativa B, $2(\\sqrt 2 - 1)D$, cerca de $0{,}83D$. A alternativa A é só a ida.",
        "Macete: velocidade média zero não é \"parado\"; procure onde a posição inverte de sentido e some os trechos.",
      ],
      duvidas: [["Por que $x(0) = \\sqrt{2}D$?", "Com $t = 0$: $\\sqrt{D^2 + (-D)^2} = \\sqrt{2D^2} = \\sqrt 2 D$."]],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2020 · 1ª fase · questão 2 (adaptada)", titulo: "Interceptando o alvo",
      enunciado: [
        "Dois mísseis são disparados de um mesmo ponto contra alvos que se movem com velocidade constante $v_a$ ao longo de uma reta (eixo $y$) situada à distância $d$ do ponto de lançamento; no disparo, cada alvo está no ponto da reta mais próximo do lançador. O míssil 1 segue trajetória retilínea; o míssil 2 mantém sua velocidade sempre apontada para o alvo. Os dois têm velocidade de mesmo módulo $v > v_a$, constante.",
        "Julgue: I. Os tempos até a colisão podem ser iguais para os dois mísseis. II. Para o míssil 1 acertar, a componente $y$ de sua velocidade deve ter módulo $v_a$. III. O míssil 2 descreve uma trajetória curva.",
      ],
      alternativas: ["V V V", "F F F", "V F V", "F V F", "F V V"],
      figura: DIAG("q6-fig", [-0.8, 6.2], [-0.6, 5.2], [
        sg([5, -0.3], [5, 5], "gray", "end"), lbl([5.1, 5], "$y$", "gray", "right", "sm"),
        pt([0, 0], "ink", "lançador"), pt([5, 0], "red", "alvo"),
        vc([5.3, 0.4], [5.3, 1.6], "red", "$v_a$"),
        sg([0, 0], [5, 3], "data", "end", "míssil 1"),
        { kind: "curve", points: [[0, 0], [2.2, 0.4], [3.8, 1.4], [4.7, 3], [5, 4.4]], ink: "variable", dashed: true, arrow: "end", smooth: true, label: "míssil 2" },
        sg([0, 0], [5, 0], "gray", "none", "$d$", true),
      ], "sm", "interceptação (1) × perseguição (2)"),
      leitura: [
        "ITA 2020, adaptada para deixar a geometria explícita. O alvo desliza pela reta; o míssil 1 \"mira na frente\" e vai em linha reta; o míssil 2 persegue, sempre apontando para onde o alvo está agora.",
        "No desenho, o míssil 1 vai direto ao ponto de encontro; o míssil 2 faz uma curva atrás do alvo. Três afirmações para julgar: tempos, componente da velocidade e forma da trajetória.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{míssil 1: } y_{\\text{míssil}} = y_{\\text{alvo}} \\text{ sempre} \\Rightarrow v_y = v_a", "none", "II verdadeira", "intermediate"],
          ["v_x = \\sqrt{v^{2} - v_a^{2}} \\Rightarrow t_1 = \\dfrac{d}{\\sqrt{v^{2} - v_a^{2}}}", "implies", ""],
          ["\\text{míssil 2: caminho curvo e mais longo, mesma rapidez} \\Rightarrow t_2 > t_1", "none", "I falsa; III verdadeira", "intermediate"],
        ]),
      ],
      fala: [
        ["Míssil 1: se ele vai em linha reta com velocidade constante e encontra o alvo, a altura $y$ dele tem de acompanhar a do alvo o tempo todo — se ficasse para trás ou à frente, nunca mais coincidiria. Logo $v_y = v_a$: a II é verdadeira. A componente $x$ é o que sobra pelo Pitágoras, e o tempo é $d$ dividido por ela.", ["q6-d"]],
      ],
      resposta: { latex: "\\text{F, V, V}", text: "alternativa E" },
      macete: ["interceptar é igualar a componente transversal", "Para interceptar um alvo em MU andando em linha reta, iguale a componente da sua velocidade paralela ao movimento do alvo; o resto da velocidade fecha a distância. Perseguir (apontar para o alvo) é sempre mais lento."],
      fecho: [
        "O míssil 2 começa apontando para o alvo, mas o alvo sai do lugar: ele precisa ir virando, e a trajetória é curva — III verdadeira. Como os dois têm a mesma rapidez e a reta é o caminho mais curto até o encontro, o perseguidor chega depois: I falsa. Sequência F, V, V: alternativa E.",
        "Macete: interceptar é igualar a componente da velocidade do alvo; perseguir gasta mais tempo.",
      ],
      notas: "Adaptada: no original, a geometria (eixos e posições iniciais) e a afirmação III, sobre a concavidade da trajetória do míssil 2, dependem da figura da prova. O gabarito oficial é E (F, V, V).",
      pads: [
        pad("q6-r1", "Por que o perseguidor nunca chega antes?", "A afirmação I é falsa por um argumento de caminho mínimo.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: com a mesma rapidez $v$, o míssil 2 leva mais tempo que o míssil 1."),
            DER("q6-r1-d", [
              ["\\text{encontro do míssil 1 no instante } t_1: \\text{ ponto } P_1", "none", ""],
              ["\\text{se o míssil 2 chegasse em } t \\le t_1, \\text{ andaria } v\\,t \\le v\\,t_1 = \\overline{OP_1}", "none", ""],
              ["\\text{mas o caminho curvo até a reta é mais longo que } \\overline{OP} \\ge d", "none", ""],
              ["\\text{e o alvo só está no ponto do encontro depois} \\Rightarrow t_2 > t_1", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["O argumento é de caminho mínimo. O míssil 1 faz o trajeto mais curto possível até um ponto onde o alvo estará quando ele chegar.", ["q6-r1-q"]],
            ["O míssil 2 percorre uma curva, que é mais longa do que a reta entre os mesmos extremos. Com a mesma rapidez, um caminho mais longo leva mais tempo — e, por isso, ele só alcança o alvo mais adiante na reta, depois do míssil 1. Os tempos nunca podem ser iguais.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "eco: ida e volta; subtraia o trecho comum entre dois ecos",
      "horas decimais: $0{,}8\\,\\text{h} = 48\\,\\text{min}$",
      "corpo extenso: some os comprimentos",
      "sobrepor 20% é avançar 80%",
      "$v_m = 0$ não é parado: some os trechos entre os pontos de retorno",
      "interceptar: iguale a componente da velocidade do alvo",
    ], [
      "Seis questões, uma fórmula. O segredo foi escolher o $\\Delta s$ certo em cada situação.",
      "No eco, ida e volta; no pedágio, as horas decimais; no sensor, o corpo extenso; no drone, só a parte nova da foto; e no ITA, a diferença entre deslocamento e distância percorrida.",
    ]),
  ],
  simulator: {
    kind: "kinematics",
    title: "Carro × caminhão na rodovia",
    goal: "Ver nos gráficos s × t e v × t as situações das questões.",
    params: [{ key: "units", value: 1 }, { key: "sA", value: 0 }, { key: "vA", value: 100 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 0 }, { key: "vB", value: 80 }, { key: "aB", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 7 }],
    experiments: [
      { id: "e1", title: "O pedágio sem paradas", instruction: "Carro (A) a 100 km/h e caminhão (B) a 80 km/h saem juntos do km 0.", params: [{ key: "units", value: 1 }, { key: "sA", value: 0 }, { key: "vA", value: 100 }, { key: "bOn", value: 1 }, { key: "sB", value: 0 }, { key: "vB", value: 80 }, { key: "tMax", value: 7 }], question: "Sem paradas, quanto tempo antes o carro chega ao km 480?", answer: "4,8 h contra 6 h: 1,2 h = 72 min. Com as 10 paradas de 3 min, sobram 42 min (questão 2)." },
      { id: "e2", title: "Velocidade média nula", instruction: "Só A: sai a 20 m/s e desacelera a 5 m/s², sem parar ao chegar a v = 0.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 20 }, { key: "aA", value: -5 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 8 }], question: "Em t = 8 s, qual a velocidade média? E a distância percorrida?", answer: "Volta ao ponto de partida: velocidade média zero. Mas foi 40 m e voltou 40 m: percorreu 80 m (a ideia da questão 5)." },
      { id: "e3", title: "O alcance", instruction: "B sai 100 km à frente, a 80 km/h; A sai do km 0 a 100 km/h.", params: [{ key: "units", value: 1 }, { key: "sA", value: 0 }, { key: "vA", value: 100 }, { key: "bOn", value: 1 }, { key: "sB", value: 100 }, { key: "vB", value: 80 }, { key: "tMax", value: 7 }], question: "Quando A alcança B?", answer: "A ganha 20 km por hora: 100 ÷ 20 = 5 h, no km 500." },
    ],
    studentQuestions: [{ question: "No gráfico s × t, onde vejo o tempo parado no pedágio?", answer: "Seria um trecho horizontal: a posição não muda enquanto o tempo passa." }],
  },
};
