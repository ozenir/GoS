/**
 * Física · 1º ano EM — Questões da aula de vetores.
 * ENEM 2016 (2ª aplicação, Q83), ENEM 2021 PPL (Q120), ENEM 2014 (Q82), ENEM 2025 (Q126),
 * ITA 2013 (Q1) e ITA 2011 (Q1).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_VETORES: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: vetores e composição de movimentos",
    statement:
      "Seis questões de provas reais sobre vetores: 1 aquecimento (ENEM 2016, 2ª aplicação), 3 no nível do ENEM (2021 PPL, 2014 e 2025) e 2 no nível do ITA (2013 e 2011).",
    subject: "Física",
    topic: "Vetores — questões de ENEM e ITA",
    subtopics: ["Independência dos movimentos", "Soma vetorial", "Componentes da aceleração", "Velocidade relativa", "Distância mínima", "Perseguição"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Somar e decompor vetores em situações de prova — colisões, vento, órbitas e perseguições — e usar a velocidade relativa para simplificar problemas (BNCC EM13CNT204).",
    prerequisites: ["Aula de vetores", "Aula 2: movimento uniforme"],
    finalAnswer: "1-D; 2-E (80 km/h); 3-A; 4-D; 5: $\\delta v^2/(v^2 + u^2)$ (C no original); 6-C (10,0 s e 20,0 m).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Somar as quantidades de movimento como números na colisão em cruz.",
        why: "Esquece que $\\vec Q = m\\vec v$ é vetor.",
        correction: "Antes da colisão, as quantidades de movimento são perpendiculares; saindo a $45^\\circ$, as componentes nos dois eixos têm de ser iguais.",
        stepId: "q2b",
      },
      {
        mistake: "Dizer que um corpo em órbita com velocidade constante não tem aceleração.",
        why: "Confunde velocidade constante em módulo com vetor velocidade constante.",
        correction: "O vetor velocidade muda de direção: a aceleração existe e é toda centrípeta; a tangencial é nula.",
        stepId: "q3b",
      },
      {
        mistake: "Resolver perseguições calculando a trajetória curva.",
        why: "Não percebe a simetria.",
        correction: "No hexágono, a componente da velocidade que aproxima cada objeto do centro é constante: basta dividir a distância ao centro por ela.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "Na questão dos objetos no hexágono (ITA 2011), quanto tempo levariam quatro objetos nos vértices de um quadrado de lado $10\\,\\text{m}$, com $2{,}0\\,\\text{m/s}$, cada um perseguindo o vizinho?",
      data: ["lado $10\\,\\text{m}$", "$v = 2{,}0\\,\\text{m/s}$"],
      hint: "Cada objeto se move na direção do vizinho, perpendicular ao movimento dele: a velocidade de aproximação é a própria $v$.",
      answer: "A distância entre vizinhos diminui a $2{,}0\\,\\text{m/s}$: $t = 10/2{,}0 = 5{,}0\\,\\text{s}$, e cada um percorre $10\\,\\text{m}$.",
    },
  },
  steps: [
    abertura("Vetores", [
      ["tranquila", "ENEM 2016 (2ª aplic.)", "motos saltando de rampas"],
      ["enem", "ENEM 2021 (PPL)", "colisão em cruz de carro e van"],
      ["enem", "ENEM 2014", "a aceleração do coelho em órbita"],
      ["enem", "ENEM 2025", "o avião e o vento"],
      ["ita", "ITA 2013", "helicóptero e avião: distância mínima"],
      ["ita", "ITA 2011", "seis objetos perseguindo-se no hexágono"],
    ], [
      "Seis questões de vetores. Algumas parecem de outros assuntos — colisão, órbita, perseguição —, mas todas se resolvem somando ou decompondo vetores.",
      "Duas delas também aparecem em outras listas (a do avião, na de lançamentos, e a do coelho, na de gravitação); aqui o foco é o raciocínio vetorial.",
      "Método: desenhe os vetores, escolha eixos e trabalhe componente por componente.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2016 · 2ª aplicação · questão 83", titulo: "As motos no Grand Canyon",
      enunciado: [
        "Para um salto no Grand Canyon, dois paraquedistas usam uma moto cada; a massa de uma moto é o triplo da outra. As motos deixam rampas idênticas, na horizontal, no mesmo instante. Desprezando a resistência do ar, elas chegam juntas ao fundo porque:",
      ],
      alternativas: ["possuem a mesma inércia", "estão sujeitas à mesma força resultante", "têm a mesma quantidade de movimento inicial", "adquirem a mesma aceleração durante a queda", "são lançadas com a mesma velocidade horizontal"],
      leitura: [
        "Aquecimento da 2ª aplicação do ENEM 2016. Cada moto tem dois movimentos ao mesmo tempo: um horizontal e um vertical.",
        "O tempo de queda é decidido só pelo movimento vertical. A pergunta é: o que é igual para as duas nessa direção?",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{vertical: partem com } v_y = 0 \\text{ da mesma altura}", "none", "independência dos movimentos"],
          ["a_y = \\dfrac{P}{m} = \\dfrac{m g}{m} = g \\text{ para as duas}", "implies", "a força é diferente; a aceleração, não", "intermediate"],
          ["\\text{mesma } a_y,\\; \\text{mesma altura} \\Rightarrow \\text{mesmo tempo}", "therefore", ""],
        ]),
      ],
      fala: [
        ["Na vertical, as duas partem com velocidade zero, da mesma altura. A moto mais pesada sofre uma força três vezes maior, mas tem massa três vezes maior: a aceleração é a mesma, $g$. Mesma aceleração, mesma altura: mesmo tempo. A velocidade horizontal não interfere na queda.", ["q1-d"]],
      ],
      resposta: { latex: "a = g \\text{ para as duas}", text: "alternativa D" },
      macete: ["o tempo de queda é vertical", "Em lançamentos, o tempo depende só do movimento vertical. A força resultante é diferente (B errada), mas $F/m$ é igual."],
      fecho: [
        "Mesma aceleração: alternativa D. A B é a armadilha — as forças são diferentes.",
        "Macete: cada direção tem sua conta; o tempo de queda sai só da vertical.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2021 · PPL · questão 120", titulo: "Colisão em cruz",
      enunciado: [
        "Um carro e uma van colidem num cruzamento em ângulo reto. A massa da van é o dobro da do carro. Após a colisão, os dois seguem juntos numa direção que faz $45^\\circ$ com as direções iniciais de cada um. Um radar registrou a velocidade da van imediatamente antes da colisão: $40\\,\\text{km/h}$.",
        "Qual era a velocidade do carro imediatamente antes da colisão, em km/h?",
      ],
      alternativas: ["20", "$20\\sqrt{2}$", "40", "$40\\sqrt{2}$", "80"],
      figura: DIAG("q2-fig", [-4.4, 3.4], [-0.6, 4.4], [
        vc([-4, 0], [-1, 0], "data", "carro: $m\\,v$"), vc([0, -0.4], [0, 2.4], "variable", "van: $2m \\cdot 40$"),
        vc([0, 0], [2.4, 2.4], "result", "juntos, $45^\\circ$"),
        pt([0, 0], "ink", ""),
      ], "sm", "as quantidades de movimento são perpendiculares"),
      leitura: [
        "ENEM 2021, reaplicação. Numa colisão, a quantidade de movimento $\\vec Q = m\\vec v$ se conserva — e ela é um vetor.",
        "Saindo a $45^\\circ$, a resultante tem componentes iguais nos dois eixos. É isso que a questão quer que você perceba.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\vec Q_{\\text{depois}} = \\vec Q_{\\text{carro}} + \\vec Q_{\\text{van}}", "none", "conservação (Aula 15)"],
          ["45^\\circ \\Rightarrow Q_x = Q_y \\Rightarrow m\\,v_c = 2m \\cdot 40", "implies", "componentes iguais", "intermediate"],
          ["v_c = 80\\,\\text{km/h}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Antes do choque, o carro leva quantidade de movimento num eixo e a van no outro, perpendicular. Depois, os dois juntos carregam a soma vetorial. Como saem a 45 graus, as duas componentes são iguais: $m v_c = 2m \\cdot 40$. A massa some: o carro vinha a 80 km/h.", ["q2-d"]],
      ],
      resposta: { latex: "v_c = 80\\,\\text{km/h}", text: "alternativa E" },
      macete: ["45° = componentes iguais", "Resultante a $45^\\circ$ de dois eixos perpendiculares significa componentes de mesmo módulo. Serve para forças, velocidades e quantidades de movimento."],
      fecho: [
        "80 km/h: alternativa E. Perícias de trânsito usam exatamente esse raciocínio.",
        "Macete: $45^\\circ$ é a assinatura de componentes iguais.",
      ],
      notas: "Na prova, as alternativas aparecem como imagens; os valores são 20, 20√2, 40, 40√2 e 80. A conservação da quantidade de movimento é tema da Aula 15.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2014 · questão 82", titulo: "A aceleração do coelho em órbita",
      enunciado: [
        "Um professor usa uma história em quadrinhos para discutir o movimento de satélites. No terceiro quadrinho, o personagem — um coelho — está em órbita circular em torno da Terra, com velocidade de módulo constante. Despreze forças dissipativas.",
        "O vetor aceleração tangencial do coelho, no terceiro quadrinho, é:",
      ],
      alternativas: ["nulo", "paralelo à sua velocidade linear e no mesmo sentido", "paralelo à sua velocidade linear e no sentido oposto", "perpendicular à sua velocidade linear e dirigido para o centro da Terra", "perpendicular à sua velocidade linear e dirigido para fora da superfície da Terra"],
      leitura: [
        "ENEM 2014 (também na lista de gravitação). Aqui o foco é vetorial: a aceleração pode ser decomposta em duas componentes, uma ao longo da velocidade e outra perpendicular.",
        "A componente ao longo da velocidade muda o tamanho dela; a perpendicular muda a direção.",
      ],
      resolucao: [
        DIAG("q3-fig", [-3.2, 3.2], [-3.2, 3.2], [
          { kind: "circle", center: [0, 0], radius: 2.4, ink: "gray", fill: "none", dashed: true, label: "" },
          pt([0, 0], "ink", "Terra"), pt([2.4, 0], "data", ""),
          vc([2.4, 0], [2.4, 1.6], "variable", "$\\vec v$"), vc([2.4, 0], [1.0, 0], "result", "$\\vec a_{cp}$"),
        ], "sm", "a aceleração é toda perpendicular a v"),
        DER("q3-d", [
          ["\\vec a = \\vec a_t + \\vec a_{cp}", "none", "decomposição ao longo e perpendicular a $\\vec v$"],
          ["|\\vec v| \\text{ constante} \\Rightarrow a_t = 0", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Decomponho a aceleração: uma parte ao longo da velocidade, que muda o módulo, e outra perpendicular, que muda a direção. O módulo é constante: a componente tangencial é zero. Toda a aceleração é centrípeta, para o centro da Terra.", ["q3-fig", "q3-d"]],
      ],
      resposta: { latex: "\\vec a_t = \\vec 0", text: "alternativa A" },
      macete: ["tangencial × centrípeta", "Componente da aceleração ao longo de $\\vec v$ muda a rapidez; a perpendicular muda a direção. Velocidade de módulo constante em curva: só a perpendicular."],
      fecho: [
        "Nula: alternativa A. A D descreve a centrípeta, que existe, mas não foi o que se perguntou.",
        "Macete: decomponha a aceleração em relação à velocidade e leia qual componente a questão pede.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2025 · questão 126", titulo: "O avião e o vento",
      enunciado: [
        "Um piloto planeja chegar, em $6\\,\\text{min}$, a um ponto $20\\,\\text{km}$ a leste, $20\\,\\text{km}$ ao norte e $1\\,\\text{km}$ acima do ponto de partida. O vento tem componentes de $30\\,\\text{km/h}$ para leste, $20\\,\\text{km/h}$ para sul e $1\\,\\text{km/h}$ de cima para baixo.",
        "Quais as componentes da velocidade do avião em relação ao ar?",
      ],
      alternativas: [
        "230 km/h para leste, 180 km/h para sul e 9 km/h para baixo",
        "230 km/h para leste, 180 km/h para norte e 9 km/h para cima",
        "200 km/h para oeste, 200 km/h para norte e 10 km/h para cima",
        "170 km/h para leste, 220 km/h para norte e 11 km/h para cima",
        "170 km/h para leste, 180 km/h para norte e 11 km/h para cima",
      ],
      leitura: [
        "ENEM 2025 (também na lista de lançamentos). Velocidade relativa em três dimensões — o vetor em componentes no seu melhor.",
        "Relação básica: velocidade em relação ao solo = velocidade em relação ao ar + velocidade do vento.",
      ],
      resolucao: [
        DER("q4-d", [
          ["\\vec v_{\\text{solo}} = (200\\,\\text{L};\\, 200\\,\\text{N};\\, 10\\,\\uparrow)\\,\\text{km/h}", "none", "deslocamento ÷ 0,1 h", "data"],
          ["\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}} = (200 - 30;\\; 200 + 20;\\; 10 + 1)", "none", "sul é norte negativo; para baixo é negativo"],
          ["\\vec v_{\\text{ar}} = (170\\,\\text{L};\\, 220\\,\\text{N};\\, 11\\,\\uparrow)", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Velocidade necessária em relação ao chão: 20 km em um décimo de hora, 200 km/h para leste e para norte, 10 para cima. Subtraio o vento, componente por componente, com sinais: leste $200 - 30$; norte $200 - (-20)$; vertical $10 - (-1)$.", ["q4-d"]],
      ],
      resposta: { latex: "(170\\,\\text{L};\\; 220\\,\\text{N};\\; 11\\,\\uparrow)\\,\\text{km/h}", text: "alternativa D" },
      macete: ["vetor = lista de componentes", "Em 3D, trate cada eixo como um problema separado de MU, com sinal. Subtrair vetores é subtrair componente a componente."],
      fecho: [
        "Alternativa D.",
        "Macete: componentes com sinal, um eixo de cada vez.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2013 · questão 1 (adaptada)", titulo: "Helicóptero e avião",
      enunciado: [
        "No instante $t = 0$, um helicóptero passa pelo ponto O voando para o norte com velocidade constante $v$; no mesmo instante, um avião passa pelo ponto P, situado a uma distância $\\delta$ a leste de O, voando para oeste, em direção a O, com velocidade constante $u$.",
        "No instante em que a distância entre eles é mínima, a que distância de O está o avião? Qual é essa distância mínima?",
      ],
      figura: DIAG("q5-fig", [-0.6, 6], [-0.6, 4.4], [
        pt([0, 0], "ink", "O"), pt([5, 0], "ink", "P"),
        vc([0, 0], [0, 2], "data", "helicóptero $v$"), vc([5, 0], [3.2, 0], "variable", "avião $u$"),
        sg([0, -0.3], [5, -0.3], "gray", "both", "$\\delta$"),
      ], "sm", "um vai para o norte, o outro para oeste"),
      leitura: [
        "ITA 2013, adaptada (no original, cinco afirmações sobre esse instante; a correta é a da distância do avião a O). Dois móveis em direções perpendiculares.",
        "Truque: em vez de olhar os dois se movendo, olhe o avião do ponto de vista do helicóptero. A velocidade relativa é constante: o movimento relativo é uma reta.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\vec v_{\\text{rel}} = \\vec u - \\vec v,\\quad |\\vec v_{\\text{rel}}| = \\sqrt{u^2 + v^2}", "none", "avião visto do helicóptero"],
          ["d_{\\min} = \\delta \\sin\\alpha = \\delta\\,\\dfrac{v}{\\sqrt{u^2 + v^2}}", "none", "distância de O à reta relativa", "intermediate"],
          ["t^* = \\dfrac{\\delta\\cos\\alpha}{\\sqrt{u^2 + v^2}} = \\dfrac{\\delta u}{u^2 + v^2}", "implies", "$\\cos\\alpha = u/\\sqrt{u^2+v^2}$"],
          ["x_{\\text{avião}} = \\delta - u\\,t^* = \\dfrac{\\delta v^2}{u^2 + v^2}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Do helicóptero, o avião parece vir com velocidade $\\vec u - \\vec v$: para oeste e para o sul ao mesmo tempo, com módulo $\\sqrt{u^2 + v^2}$, em linha reta a partir de P. A menor distância é a perpendicular dessa reta até o helicóptero: $\\delta v/\\sqrt{u^2+v^2}$. O instante sai do trecho percorrido até o pé da perpendicular, e a posição do avião, de $\\delta - ut^*$.", ["q5-d"]],
      ],
      resposta: { latex: "x = \\dfrac{\\delta v^2}{u^2 + v^2};\\quad d_{\\min} = \\dfrac{\\delta v}{\\sqrt{u^2 + v^2}}", text: "C no original" },
      macete: ["fique em cima de um dos móveis", "Distância mínima entre dois móveis em MU: passe para o referencial de um deles. O outro anda em linha reta com a velocidade relativa, e a distância mínima é a perpendicular."],
      fecho: [
        "O avião está a $\\delta v^2/(u^2 + v^2)$ de O — a afirmação correta do original (C).",
        "Macete: referencial de um dos móveis transforma o problema em \"distância de um ponto a uma reta\".",
      ],
      notas: "Adaptada: no original há cinco afirmações (A–E) sobre o instante de distância mínima; uma delas está corrompida na fonte consultada, por isso a questão foi convertida em resposta aberta. Gabarito oficial: C.",
      pads: [
        pad("q5-r1", "Conferindo pelo cálculo direto", "Minimização de d² sem o truque do referencial.", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["d^2 = (\\delta - u t)^2 + (v t)^2", "none", "Pitágoras"],
              ["\\text{vértice da parábola em } t: \\; t^* = \\dfrac{\\delta u}{u^2 + v^2}", "implies", "$-b/2a$ com $a = u^2+v^2$, $b = -2\\delta u$"],
              ["d^2_{\\min} = \\dfrac{\\delta^2 v^2}{u^2 + v^2} \\;\\checkmark", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Sem truque: a distância ao quadrado é uma parábola em $t$. O mínimo está no vértice, $t^* = \\delta u/(u^2+v^2)$. Substituindo, sai a mesma distância mínima. O referencial relativo só poupou a álgebra.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2011 · questão 1", titulo: "Perseguição no hexágono",
      enunciado: [
        "Seis objetos partem dos vértices de um hexágono regular de lado $10{,}0\\,\\text{m}$. Cada um se move com velocidade de módulo constante $2{,}00\\,\\text{m/s}$, sempre apontando para a posição instantânea do vizinho.",
        "Depois de quanto tempo eles se encontram, e que distância cada um percorre?",
      ],
      alternativas: ["5,8 s e 11,5 m", "11,5 s e 5,8 m", "10,0 s e 20,0 m", "20,0 s e 10,0 m", "20,0 s e 40,0 m"],
      figura: DIAG("q6-fig", [-3.4, 3.4], [-3.2, 3.2], [
        { kind: "polygon", points: [[2.6, 0], [1.3, 2.25], [-1.3, 2.25], [-2.6, 0], [-1.3, -2.25], [1.3, -2.25]], closed: true, ink: "gray", fill: "none", dashed: true, label: "" },
        pt([0, 0], "ink", "centro"),
        vc([2.6, 0], [1.95, 1.13], "data", "$v$"),
        sg([0, 0], [2.6, 0], "variable", "none", "$R = 10$", true),
      ], "sm", "por simetria, o hexágono encolhe girando"),
      leitura: [
        "ITA 2011. Os seis descrevem espirais — mas ninguém precisa calcular espiral nenhuma.",
        "Pela simetria, os seis estão sempre nos vértices de um hexágono regular, que encolhe e gira. Basta saber com que rapidez cada um se aproxima do centro.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{hexágono regular: distância do vértice ao centro} = \\text{lado} = 10{,}0\\,\\text{m}", "none", ""],
          ["\\text{a velocidade aponta para o vizinho: faz } 60^\\circ \\text{ com a direção do centro}", "none", "ângulo interno de $120^\\circ$, metade é $60^\\circ$"],
          ["v_{\\text{radial}} = v\\cos 60^\\circ = 1{,}00\\,\\text{m/s}", "implies", "componente que aproxima do centro", "intermediate"],
          ["t = \\dfrac{10{,}0}{1{,}00} = 10{,}0\\,\\text{s};\\quad s = 2{,}00 \\times 10{,}0 = 20{,}0\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Num hexágono regular, o vértice está à distância de um lado do centro: 10 metros. A velocidade de cada objeto aponta para o vizinho, fazendo 60 graus com a reta que leva ao centro. Só a componente nessa direção o aproxima do centro: $2 \\cos 60^\\circ$, 1 metro por segundo, sempre. Chegam ao centro em 10 segundos, tendo percorrido 20 metros cada.", ["q6-d"]],
      ],
      resposta: { latex: "t = 10{,}0\\,\\text{s};\\; s = 20{,}0\\,\\text{m}", text: "alternativa C" },
      macete: ["decomponha na direção que importa", "Em perseguições simétricas, a componente da velocidade na direção do centro é constante. Tempo = distância ao centro ÷ essa componente; distância percorrida = rapidez × tempo."],
      fecho: [
        "10 segundos e 20 metros: alternativa C. A trajetória é uma espiral, mas só uma componente da velocidade interessava.",
        "Macete: decomponha a velocidade na direção que \"fecha\" o problema — aqui, a radial.",
      ],
    }),

    fechamento([
      "cada direção tem sua conta: o tempo de queda é vertical",
      "quantidade de movimento é vetor: $45^\\circ$ = componentes iguais",
      "aceleração: tangencial muda a rapidez, centrípeta muda a direção",
      "$\\vec v_{\\text{ar}} = \\vec v_{\\text{solo}} - \\vec v_{\\text{vento}}$, componente a componente",
      "distância mínima: referencial de um dos móveis",
      "perseguição simétrica: use a componente radial",
    ], [
      "Seis questões, uma ferramenta: o vetor em componentes.",
      "Do ENEM ao ITA, a pergunta-chave foi sempre a mesma: qual componente decide o problema?",
    ]),
  ],
  simulator: {
    kind: "vectors",
    title: "Vetores das questões",
    goal: "Somar e subtrair os vetores das questões.",
    params: [{ key: "a", value: 4 }, { key: "angA", value: 0 }, { key: "b", value: 4 }, { key: "angB", value: 90 }, { key: "op", value: 0 }],
    experiments: [
      { id: "e1", title: "A colisão em cruz", instruction: "A = quantidade de movimento do carro (4, a 0°), B = da van (4, a 90°).", params: [{ key: "a", value: 4 }, { key: "angA", value: 0 }, { key: "b", value: 4 }, { key: "angB", value: 90 }, { key: "op", value: 0 }], question: "Com módulos iguais, qual a direção da resultante?", answer: "45°: componentes iguais. Na questão, m·v_carro = 2m·40 dá v_carro = 80 km/h." },
      { id: "e2", title: "Vento e avião", instruction: "A = velocidade desejada (velocidade em relação ao solo), B = vento; operação A − B.", params: [{ key: "a", value: 6 }, { key: "angA", value: 45 }, { key: "b", value: 2 }, { key: "angB", value: 0 }, { key: "op", value: 1 }], question: "O que representa A − B?", answer: "A velocidade que o avião precisa ter em relação ao ar: v_ar = v_solo − v_vento." },
      { id: "e3", title: "Velocidade relativa", instruction: "A = avião (5, a 180°), B = helicóptero (3, a 90°); operação A − B.", params: [{ key: "a", value: 5 }, { key: "angA", value: 180 }, { key: "b", value: 3 }, { key: "angB", value: 90 }, { key: "op", value: 1 }], question: "Como o avião se move visto do helicóptero?", answer: "Com velocidade u − v: módulo √34 ≈ 5,8, para oeste e para o sul — em linha reta." },
    ],
    studentQuestions: [{ question: "Por que subtrair vetores dá a velocidade relativa?", answer: "Porque o que se vê de um referencial móvel é a própria velocidade menos a do observador." }],
  },
};
