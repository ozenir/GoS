/**
 * Física · 1º ano EM — Questões da aula de momento de uma força e alavancas.
 * ENEM 2018 (Q104), ENEM 2015 (Q82), ENEM 2024 (Q96), ENEM 2021 PPL (Q119),
 * ITA 2013 (Q5) e ITA 2018 (Q3).
 */
import type { LessonContentInput } from "@qi/shared";
import { arc, DER, DIAG, pad, poly, pt, sg, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_MOMENTO_ALAVANCAS: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: momento de uma força e alavancas",
    statement:
      "Seis questões de provas reais sobre momento (torque), alavancas e centro de massa: 1 aquecimento (ENEM 2018), 3 no nível do ENEM (2015, 2024 e 2021 PPL) e 2 no nível do ITA (2013 e 2018).",
    subject: "Física",
    topic: "Momento de uma força e alavancas — questões de ENEM e ITA",
    subtopics: ["Tipos de alavanca", "Equilíbrio de rotação", "Peso da própria barra", "Centro de massa", "Balança de braços iguais", "Momento em função do tempo"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Resolver problemas de corpos extensos impondo $\\sum M = 0$ em relação a um ponto bem escolhido, incluindo o peso da própria barra no centro de massa (BNCC EM13CNT204).",
    prerequisites: ["Aula de momento de uma força e alavancas", "Aula de equilíbrio do ponto material"],
    finalAnswer: "1-A (pinça); 2-E (15 kg); 3: o contrapeso vai na borda, do lado oposto ao deslocamento do CM (C no original); 4-A; 5-A; 6-C.",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Esquecer o peso da própria barra.",
        why: "Trata a barra como se não tivesse massa.",
        correction: "O peso da barra age no seu centro (barra homogênea) e entra no balanço de momentos como qualquer outro peso.",
        stepId: "q2b",
      },
      {
        mistake: "Colocar o contrapeso do lado para onde o CM já está deslocado.",
        why: "Confunde \"corrigir\" com \"reforçar\" o desvio.",
        correction: "O CM se move em direção à massa acrescentada; para trazê-lo ao centro, a massa vai do lado oposto.",
        stepId: "q3b",
      },
      {
        mistake: "Escolher um ponto qualquer para calcular os momentos.",
        why: "Aparecem reações desconhecidas nas equações.",
        correction: "Calcule os momentos em relação ao ponto por onde passam as forças desconhecidas: elas têm momento zero.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Na barra do ENEM 2015 (8 partes iguais, apoio a 3 partes da ponta), qual a maior massa que se pode pendurar na ponta do lado curto sem que a barra de 15 kg tombe, se o apoio for levado a 2 partes dessa ponta?",
      data: ["barra homogênea: CM a 4 partes da ponta", "apoio a 2 partes da ponta"],
      hint: "Agora o braço da carga é 2 e o do peso da barra é 2.",
      answer: "$m \\cdot 2 = 15 \\cdot 2 \\Rightarrow m = 15\\,\\text{kg}$. Mais perto da carga, o apoio permite equilibrar mais.",
    },
  },
  steps: [
    abertura("Momento e alavancas", [
      ["tranquila", "ENEM 2018", "qual ferramenta pede mais força?"],
      ["enem", "ENEM 2015", "a barra que pesa o arroz"],
      ["enem", "ENEM 2024", "o contrapeso da roda"],
      ["enem", "ENEM 2021 (PPL)", "a balança de braços iguais na Lua"],
      ["ita", "ITA 2013", "a barra dentro da casca"],
      ["ita", "ITA 2018", "discos que rolam na prancha"],
    ], [
      "Seis questões sobre a tendência de girar. A balança da quarta questão também está na lista de polias; aqui, ela é vista como alavanca.",
      "As do ENEM são de leitura: tipo de alavanca, peso da barra, centro de massa. As do ITA pedem escolher bem o ponto dos momentos.",
      "Regra: $M = F \\cdot d$, com $d$ a distância da linha da força ao ponto. Equilíbrio: soma dos horários igual à soma dos anti-horários.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2018 · questão 104", titulo: "Qual ferramenta pede mais força?",
      enunciado: [
        "Ferramentas do dia a dia funcionam como alavancas: a mão aplica a força potente, e o objeto oferece a força resistente. Dependendo da posição do apoio, da força potente e da resistente, a ferramenta multiplica ou reduz a força.",
        "Em qual das ferramentas a força potente é maior que a força resistente?",
      ],
      alternativas: ["pinça", "alicate", "quebra-nozes", "carrinho de mão", "abridor de garrafa"],
      leitura: [
        "Aquecimento do ENEM 2018. Força potente maior que a resistente: a ferramenta não ajuda na força — ajuda na precisão.",
        "Procure a alavanca em que a mão fica mais perto do apoio do que o objeto: é a interpotente.",
      ],
      resolucao: [
        DER("q1-d", [
          ["F_p\\, d_p = F_r\\, d_r \\Rightarrow F_p > F_r \\iff d_p < d_r", "none", "braço da mão menor que o do objeto", "data"],
          ["\\text{pinça: apoio na ponta de trás, dedos no meio, objeto na ponta}", "implies", "interpotente"],
          ["\\text{alicate, quebra-nozes, carrinho, abridor: } d_p > d_r", "none", "interfixa ou inter-resistente: multiplicam força"],
        ]),
      ],
      fala: [
        ["Pelo equilíbrio de momentos, a força da mão é maior quando o braço dela é menor. Na pinça, o apoio está na junção, os dedos apertam no meio e o objeto está na ponta: braço da mão menor. As outras quatro têm a mão longe do apoio e multiplicam a força.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{pinça (interpotente)}", text: "alternativa A" },
      macete: ["quem fica no meio dá o nome", "Interfixa: apoio no meio (alicate, gangorra). Inter-resistente: objeto no meio (carrinho de mão, quebra-nozes, abridor). Interpotente: força no meio (pinça, braço humano) — essa sempre pede mais força."],
      fecho: ["Pinça: alternativa A.", "Macete: veja o que está no meio; se for a mão, a ferramenta troca força por precisão."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2015 · questão 82", titulo: "A barra que pesa o arroz",
      enunciado: [
        "Para descobrir a massa de uma barra cilíndrica de ferro, homogênea, um aluno a dividiu em oito partes iguais e a apoiou sobre um suporte triangular. Pendurou na ponta da barra um saco de arroz de $5\\,\\text{kg}$ e moveu o apoio até a barra ficar em equilíbrio na horizontal, com o apoio a três partes da ponta onde está o arroz (conforme a figura da prova).",
        "Qual é a massa da barra?",
      ],
      alternativas: ["$3{,}00\\,\\text{kg}$", "$3{,}75\\,\\text{kg}$", "$5{,}00\\,\\text{kg}$", "$6{,}00\\,\\text{kg}$", "$15{,}00\\,\\text{kg}$"],
      figura: DIAG("q2-fig", [-0.6, 8.6], [-2.6, 1.6], [
        { kind: "rect", from: [0, 0], to: [8, 0.35], ink: "ink", fill: "none", dashed: false, label: "" },
        ...[1, 2, 3, 4, 5, 6, 7].map((x) => sg([x, 0], [x, 0.35], "gray", "none", "", false, "thin")),
        poly([[3, 0], [2.6, -0.7], [3.4, -0.7]], "ink", "none", "apoio"),
        sg([0.2, 0], [0.2, -1.1], "ink"), { kind: "rect", from: [-0.25, -2.1], to: [0.65, -1.1], ink: "data", fill: "none", dashed: false, label: "5 kg" },
        pt([4, 0.18], "variable", "CM"), vc([4, 0.18], [4, -1.2], "variable", "$P_b$"),
        sg([0.2, 1.0], [3, 1.0], "gray", "both", "3 partes", false, "thin"), sg([3, 1.0], [4, 1.0], "gray", "both", "1", false, "thin"),
      ], "md", "o peso da barra age no meio dela, a 1 parte do apoio"),
      leitura: [
        "ENEM 2015. O truque é perceber que a barra pesa — e o peso dela age no centro, na marca 4.",
        "Os valores de 5 kg e das distâncias vêm da figura da prova; aqui estão no texto. Escolha o apoio como ponto dos momentos.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{arroz: } 5g \\times 3 \\quad\\text{(anti-horário)}", "none", "3 partes do apoio"],
          ["\\text{barra: } M g \\times 1 \\quad\\text{(horário)}", "none", "o CM está na marca 4, a 1 parte do apoio"],
          ["5 \\times 3 = M \\times 1 \\Rightarrow M = 15\\,\\text{kg}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Em relação ao apoio, o arroz tem braço de 3 partes. O peso da barra age no centro dela, na marca 4: braço de 1 parte, do outro lado. Igualando os momentos, a barra tem 15 kg — três vezes o arroz, porque o braço é três vezes menor.", ["q2-d"]],
      ],
      resposta: { latex: "M = 15\\,\\text{kg}", text: "alternativa E" },
      macete: ["a barra tem peso, e ele mora no meio", "Barra homogênea: o peso inteiro age no centro. Alavanca com a própria barra como \"contrapeso\" é uma balança — e o braço menor pede massa maior."],
      fecho: ["15 kg: alternativa E.", "Macete: em qualquer barra com massa, desenhe o peso dela no centro antes de escrever os momentos."],
      notas: "A massa do arroz (5 kg) e as distâncias (3 partes e 1 parte) aparecem na figura do original; aqui foram passadas para o texto.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2024 · questão 96 (adaptada)", titulo: "O contrapeso da roda",
      enunciado: [
        "Num carro, o centro de massa (CM) de cada conjunto roda-pneu deve coincidir com o centro geométrico. Numa máquina de balanceamento, o conjunto gira com velocidade constante; pelas vibrações, a máquina indica a posição do CM, e pequenas peças de chumbo são fixadas na roda até as vibrações diminuírem.",
        "A máquina indica que o CM está ligeiramente deslocado do centro, em direção a um ponto da borda. Onde deve ser fixado o chumbo para corrigir o CM? Suponha um conjunto de $20\\,\\text{kg}$ com o CM a $1{,}0\\,\\text{mm}$ do centro: que massa de chumbo, presa a $25\\,\\text{cm}$ do centro, corrige o desvio?",
      ],
      figura: DIAG("q3-fig", [-3, 3], [-3, 3], [
        { kind: "circle", center: [0, 0], radius: 2.5, ink: "ink", fill: "none", dashed: false, label: "" },
        { kind: "circle", center: [0, 0], radius: 1.3, ink: "gray", fill: "none", dashed: true, label: "" },
        pt([0, 0], "ink", "O"), pt([0.45, 0.25], "red", "CM"),
        pt([-2.18, -1.21], "variable", "chumbo?"),
      ], "sm", "o CM está deslocado do centro O (exagerado no desenho)"),
      leitura: [
        "ENEM 2024, adaptada: no original, a figura mostra cinco pontos numerados e o gabarito é o ponto 3. Aqui a pergunta é a mesma ideia, mais uma conta.",
        "O CM é a média das posições ponderada pelas massas. Ele se aproxima de onde se acrescenta massa.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{o CM vai na direção da massa acrescentada}", "none", "média ponderada"],
          ["\\Rightarrow \\text{chumbo na borda, do lado oposto ao CM}", "implies", "puxa o CM de volta ao centro", "intermediate"],
          ["m \\cdot 0{,}25 = 20 \\cdot 0{,}001 \\Rightarrow m = 0{,}08\\,\\text{kg} = 80\\,\\text{g}", "therefore", "momentos dos pesos em relação a O", "intermediate"],
        ]),
      ],
      fala: [
        ["O centro de massa é uma média ponderada: ele anda na direção de onde você põe massa. Se está deslocado para um lado, a peça de chumbo vai do lado oposto. E na borda, porque ali o braço é maior e basta pouca massa: 80 gramas a 25 centímetros compensam 20 quilos deslocados de 1 milímetro.", ["q3-d"]],
      ],
      resposta: { latex: "\\text{borda oposta ao CM};\\; m = 80\\,\\text{g}", text: "ponto 3 no original (alternativa C)" },
      macete: ["contrapeso do outro lado, e longe", "Massa × distância é o que conta. Para mover o CM com pouca massa, coloque-a o mais longe possível do centro e do lado oposto ao desvio."],
      fecho: ["Chumbo na borda, do lado oposto: é o ponto 3 da prova, alternativa C. E bastam 80 g.", "Macete: centro de massa é média ponderada; o contrapeso trabalha com o produto massa × distância."],
      notas: "Adaptada: o original pede apenas o ponto (cinco pontos numerados na figura; gabarito oficial C, ponto 3). A parte numérica foi acrescentada.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2021 · PPL · questão 119", titulo: "A balança de braços iguais na Lua",
      enunciado: [
        "A balança A é de braços iguais (compara a amostra com massas-padrão) e a balança B é de plataforma (mede a força da mola). Calibradas na Terra, ambas indicam $5{,}0\\,\\text{kg}$ para certo corpo. Situação 1: na Lua ($g = 1{,}6\\,\\text{m/s}^2$), A indica $m_1$ e B indica $m_2$. Situação 2: num elevador que sobe com aceleração de $2\\,\\text{m/s}^2$, A indica $m_3$ e B indica $m_4$.",
        "Quais resultados são esperados nas situações 1 e 2, respectivamente?",
      ],
      alternativas: [
        "$m_1 = 5{,}0\\,\\text{kg}$ e $m_2 < 5{,}0\\,\\text{kg}$; $m_3 = 5{,}0\\,\\text{kg}$ e $m_4 > 5{,}0\\,\\text{kg}$",
        "$m_1 = m_2 = 5{,}0\\,\\text{kg}$; $m_3 = m_4 = 5{,}0\\,\\text{kg}$",
        "$m_1 < 5{,}0\\,\\text{kg}$ e $m_2 < 5{,}0\\,\\text{kg}$; $m_3 = m_4 = 5{,}0\\,\\text{kg}$",
        "$m_1 = m_2 = 5{,}0\\,\\text{kg}$; $m_3 < 5{,}0\\,\\text{kg}$ e $m_4 < 5{,}0\\,\\text{kg}$",
        "$m_1 < 5{,}0\\,\\text{kg}$ e $m_2 = 5{,}0\\,\\text{kg}$; $m_3 > 5{,}0\\,\\text{kg}$ e $m_4 = 5{,}0\\,\\text{kg}$",
      ],
      leitura: [
        "ENEM 2021, reaplicação (também na lista de polias, onde o foco foi a balança de mola). Aqui o foco é a balança de braços iguais: uma alavanca interfixa.",
        "Escreva o equilíbrio de momentos da balança A com uma gravidade qualquer e veja o que sobra.",
      ],
      resolucao: [
        DER("q4-d", [
          ["A: \\; m\\,g'\\,d = m_{\\text{padrão}}\\,g'\\,d \\Rightarrow m = m_{\\text{padrão}}", "none", "$g'$ e $d$ se cancelam", "intermediate"],
          ["B, Lua: N = 8\\,\\text{N} \\Rightarrow 0{,}8\\,\\text{kg} < 5", "none", "mede força, não massa"],
          ["B, elevador: N = 5(10 + 2) = 60\\,\\text{N} \\Rightarrow 6{,}0\\,\\text{kg} > 5", "none", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na balança de braços iguais, os momentos dos dois pratos têm a mesma gravidade e o mesmo braço: eles se cancelam, e ela compara massas em qualquer lugar — na Lua ou no elevador acelerado. A de plataforma mede a normal: marca menos na Lua e mais no elevador subindo acelerado.", ["q4-d"]],
      ],
      resposta: { latex: "m_1 = m_3 = 5;\\; m_2 < 5;\\; m_4 > 5", text: "alternativa A" },
      macete: ["braços iguais comparam massas", "Na alavanca de braços iguais, $g$ aparece dos dois lados do equilíbrio de momentos e se cancela. Por isso a balança de pratos mede massa, e a de mola mede força."],
      fecho: ["Alternativa A.", "Macete: se a mesma gravidade e o mesmo braço aparecem nos dois lados, eles se cancelam."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2013 · questão 5", titulo: "A barra dentro da casca",
      enunciado: [
        "Duas massas, $m$ e $M$, estão presas às extremidades de uma barra de massa desprezível e comprimento $L$, apoiada dentro de uma casca hemisférica lisa de raio $r$. No equilíbrio, a massa $m$ fica no ponto $P$ da borda da casca e $M$, num ponto $Q$ da superfície interna (conforme a figura).",
        "Qual a razão $m/M$?",
      ],
      alternativas: ["$\\dfrac{L^2 - 2r^2}{2r^2}$", "$\\dfrac{2L^2 - 3r^2}{2r^2}$", "$\\dfrac{L^2 - 2r^2}{r^2 - L^2}$", "$\\dfrac{2L^2 - 3r^2}{r^2 - L^2}$", "$\\dfrac{3L^2 - 2r^2}{L^2 - 2r^2}$"],
      figura: DIAG("q5-fig", [-2.6, 2.6], [-2.4, 0.8], [
        arc([0, 0], 2, 180, 360, "ink"),
        sg([-2.3, 0], [2.3, 0], "gray", "none", "", true, "thin"),
        pt([0, 0], "ink", "O"),
        sg([-2, 0], [0.6, -1.908], "ink", "none", "$L$", false, "bold"),
        pt([-2, 0], "data", "$P$, $m$"), pt([0.6, -1.908], "intermediate", "$Q$, $M$"),
        sg([0, 0], [0.6, -1.908], "gray", "none", "$r$", true, "thin"),
      ], "sm", "as normais da casca passam pelo centro O"),
      leitura: [
        "ITA 2013. Casca lisa: as forças de contato são perpendiculares à superfície — ou seja, radiais, apontando para o centro O.",
        "Essa é a chave: em relação a O, as duas normais têm momento zero. Sobram só os pesos.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\sum M_O = 0: \\; m g \\cdot r = M g \\cdot r\\cos\\alpha", "none", "braços: horizontais até O"],
          ["\\dfrac{m}{M} = \\cos\\alpha", "implies", ""],
          ["L^2 = (r + r\\cos\\alpha)^2 + (r\\sin\\alpha)^2 = 2r^2(1 + \\cos\\alpha)", "none", "a barra é uma corda da circunferência"],
          ["\\cos\\alpha = \\dfrac{L^2 - 2r^2}{2r^2} \\Rightarrow \\dfrac{m}{M} = \\dfrac{L^2 - 2r^2}{2r^2}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A superfície é lisa, então as normais apontam para o centro da esfera. Tomando os momentos em relação a O, as normais somem. O peso de $m$, na borda, tem braço $r$; o de $M$, no ponto $Q$, tem braço $r\\cos\\alpha$, do outro lado. Isso dá $m/M = \\cos\\alpha$. Falta só a geometria: a barra é uma corda de comprimento $L$, e a lei dos cossenos dá o $\\cos\\alpha$.", ["q5-d"]],
      ],
      resposta: { latex: "\\dfrac{m}{M} = \\dfrac{L^2 - 2r^2}{2r^2}", text: "alternativa A" },
      macete: ["momento no ponto das incógnitas", "Escolha o ponto por onde passam as forças desconhecidas. Em superfícies esféricas lisas, todas as normais passam pelo centro: o centro é o ponto mágico."],
      fecho: ["Alternativa A. Confira: com $L = \\sqrt 2\\,r$, $Q$ fica exatamente embaixo de $O$ e $m/M = 0$ — sem $m$, a massa $M$ repousa no fundo.", "Macete: calcule os momentos onde as incógnitas se cruzam."],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2018 · questão 3", titulo: "Discos que rolam na prancha",
      enunciado: [
        "Uma prancha de massa desprezível está apoiada no seu centro. Dois discos, de massas $m_A$ e $m_B$, partem das distâncias $L_A$ e $L_B$ do centro e rolam em direção a ele, em lados opostos, com velocidades constantes $v_A$ e $v_B$. A prancha permanece em equilíbrio o tempo todo, até os discos se encontrarem.",
        "Qual a razão $v_A/v_B$?",
      ],
      alternativas: ["$1$", "$m_A/m_B$", "$m_B/m_A$", "$\\dfrac{L_A m_A}{L_B m_B}$", "$\\dfrac{L_B m_B}{L_A m_A}$"],
      figura: DIAG("q6-fig", [-3.4, 3.4], [-1, 1.4], [
        sg([-3, 0], [3, 0], "ink", "none", "", false, "bold"),
        poly([[0, 0], [-0.3, -0.6], [0.3, -0.6]], "ink"),
        { kind: "body", shape: "ball", at: [-2.4, 0.2], size: 0.35, ink: "data", label: "$A$" },
        { kind: "body", shape: "ball", at: [1.6, 0.27], size: 0.5, ink: "variable", label: "$B$" },
        vc([-2.2, 0.8], [-1.4, 0.8], "data", "$v_A$"), vc([1.3, 0.9], [0.5, 0.9], "variable", "$v_B$"),
      ], "sm", "os discos rolam em direção ao apoio"),
      leitura: [
        "ITA 2018. \"O tempo todo\" é a expressão-chave: o equilíbrio vale para qualquer instante $t$, não só para o início.",
        "Escreva as distâncias como funções do tempo e exija que o balanço de momentos seja uma identidade em $t$.",
      ],
      resolucao: [
        DER("q6-d", [
          ["m_A(L_A - v_A t) = m_B(L_B - v_B t) \\quad \\forall\\, t", "none", "momentos em relação ao apoio"],
          ["t = 0: \\; m_A L_A = m_B L_B", "none", "começa equilibrada"],
          ["\\text{termo em } t: \\; m_A v_A = m_B v_B \\Rightarrow \\dfrac{v_A}{v_B} = \\dfrac{m_B}{m_A}", "therefore", "o mais leve anda mais rápido", "intermediate"],
        ]),
      ],
      fala: [
        ["Em cada instante, a distância de cada disco ao apoio é a inicial menos velocidade vezes tempo. Para o equilíbrio valer sempre, os termos constantes têm de se igualar — a prancha começa equilibrada — e os termos com $t$ também. Isso dá $m_A v_A = m_B v_B$: o disco mais leve precisa andar mais rápido.", ["q6-d"]],
      ],
      resposta: { latex: "\\dfrac{v_A}{v_B} = \\dfrac{m_B}{m_A}", text: "alternativa C" },
      macete: ["\"o tempo todo\" = identidade", "Se uma igualdade vale para todo $t$, iguale os coeficientes de cada potência de $t$. Aqui, isso também diz que o CM do sistema fica parado sobre o apoio."],
      fecho: ["Alternativa C.", "Macete: \"sempre\" no enunciado vira identidade em $t$; compare coeficientes."],
      pads: [
        pad("q6-r1", "Outra leitura: o centro de massa", "Interpretação física do resultado.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["x_{CM} = \\dfrac{-m_A x_A + m_B x_B}{m_A + m_B} = 0 \\;\\; \\forall\\, t", "none", "equilíbrio: CM sobre o apoio"],
              ["v_{CM} = 0 \\Rightarrow m_A v_A = m_B v_B", "therefore", "quantidade de movimento total nula", "result"],
            ]),
          ],
          say: [
            ["A prancha sem massa fica em equilíbrio só se o centro de massa dos discos estiver sempre sobre o apoio. Se o CM não se move, a quantidade de movimento total é zero: $m_A v_A = m_B v_B$. Mesma resposta, por outro caminho.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "$M = F \\cdot d$; equilíbrio: horários = anti-horários",
      "interfixa, inter-resistente, interpotente: veja quem está no meio",
      "barra com massa: o peso age no centro",
      "CM é média ponderada; contrapeso do lado oposto e longe",
      "braços iguais: $g$ se cancela, a balança compara massas",
      "momentos no ponto das incógnitas; \"sempre\" vira identidade",
    ], [
      "Juntando: momento é força vezes braço, e o ponto certo simplifica tudo.",
      "Do ENEM ao ITA, a escolha do ponto e o peso da própria barra fazem a diferença.",
    ]),
  ],
  simulator: {
    kind: "lever",
    title: "Gangorras e balanças",
    goal: "Equilibrar momentos variando massas e braços.",
    params: [{ key: "m1", value: 5 }, { key: "d1", value: 1.5 }, { key: "m2", value: 15 }, { key: "d2", value: 0.5 }],
    experiments: [
      { id: "e1", title: "A barra do arroz", instruction: "5 kg a 1,5 m (3 partes) e o peso da barra, 15 kg, a 0,5 m (1 parte).", params: [{ key: "m1", value: 5 }, { key: "d1", value: 1.5 }, { key: "m2", value: 15 }, { key: "d2", value: 0.5 }], question: "Fica em equilíbrio?", answer: "Sim: 5 × 1,5 = 15 × 0,5 = 7,5 (× g)." },
      { id: "e2", title: "Os discos no início", instruction: "4 kg a 1,5 m e 6 kg a 1,0 m.", params: [{ key: "m1", value: 4 }, { key: "d1", value: 1.5 }, { key: "m2", value: 6 }, { key: "d2", value: 1 }], question: "Está equilibrada?", answer: "Sim: 4 × 1,5 = 6 × 1,0 = 6." },
      { id: "e3", title: "Os discos depois", instruction: "Os discos andaram 0,6 m e 0,4 m (velocidades na razão 6 : 4).", params: [{ key: "m1", value: 4 }, { key: "d1", value: 0.9 }, { key: "m2", value: 6 }, { key: "d2", value: 0.6 }], question: "Continua equilibrada?", answer: "Sim: 4 × 0,9 = 6 × 0,6 = 3,6. O mais leve andou mais, na razão inversa das massas." },
    ],
    studentQuestions: [{ question: "Por que a gangorra é mais fácil de equilibrar com o mais pesado perto do apoio?", answer: "Porque o que conta é massa × distância: braço menor compensa massa maior." }],
  },
};
