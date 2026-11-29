/**
 * Física · Mecânica — Questões da aula de Colisões.
 * ITA 2015 (Q25), ITA 2012 (Q21), ITA 2010 (Q23), ITA 2009 (Q10), ITA 2013 (Q7) e ITA 2017 (Q23).
 * As colisões que o ENEM cobrou já estão na lista de Impulso e Quantidade de Movimento; aqui, todas
 * as questões vêm do ITA — as mais acessíveis no aquecimento e no nível intermediário. As objetivas
 * têm gabarito oficial conferido; nas dissertativas o ITA não publica gabarito, e a resolução é nossa,
 * conferida pela conservação da quantidade de movimento e da energia.
 */
import type { LessonContentInput } from "@qi/shared";
import { ball, block, DER, DIAG, ground, lbl, pad, pt, sg, spring, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const FQ_COLISOES: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: colisões",
    statement:
      "Seis questões de provas aplicadas do ITA sobre colisões: 1 aquecimento (2015), 3 no nível do ENEM (2012, 2010 e 2009) e 2 no nível do ITA (2013 e 2017).",
    subject: "Física",
    topic: "Colisões — questões do ITA",
    subtopics: ["Moderação de nêutrons", "Força média de um jato de cápsulas", "Colisão com sistema massa-mola", "Bolas empilhadas", "Restituição numa parede", "Choque elástico no topo da trajetória"],
    level: "Ensino Médio",
    learningObjective:
      "Resolver colisões combinando conservação da quantidade de movimento, coeficiente de restituição e energia, inclusive em situações com lançamento oblíquo e com molas (BNCC EM13CNT101 e EM13CNT204).",
    prerequisites: ["Aula de Colisões", "Lançamentos", "Energia potencial elástica"],
    finalAnswer: "1: a fração de energia transferida $4mM/(m+M)^2$ é máxima para $M = m$ (hidrogênio). 2: $F = 10\\,\\text{N}$. 3: $x_{\\max} = V_0\\sqrt{\\frac{m_1 m_2}{k(m_1+m_2)}}$. 4-E (≈ 35 m). 5-A. 6: $m_1/m_2 = 5/3$; $4L/3$; $5L/3$.",
    estimatedMinutes: 55,
    commonMistakes: [
      {
        mistake: "Pensar que um nêutron perde mais energia batendo em núcleos pesados, \"porque são mais duros\".",
        why: "Intuição de parede: bater em algo pesado parece mais violento.",
        correction: "Contra um núcleo muito mais pesado, o nêutron volta com quase a mesma rapidez — perde pouca energia. A transferência é máxima com massas iguais.",
        stepId: "q1b",
      },
      {
        mistake: "Usar a conservação da energia mecânica num choque em que os corpos se movem juntos (compressão máxima) esquecendo a energia cinética do conjunto.",
        why: "Supõe que toda a energia vira energia elástica.",
        correction: "Na compressão máxima as velocidades se igualam, mas não são zero: $Q$ se conserva e só a diferença de energia cinética fica na mola.",
        stepId: "q3b",
      },
      {
        mistake: "Aplicar o coeficiente de restituição à velocidade total numa parede lisa, num lançamento oblíquo.",
        why: "Não decompõe a velocidade.",
        correction: "A parede lisa só age na componente normal: $e$ multiplica a componente perpendicular à parede; a paralela não muda.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Uma bola de borracha cai de $1{,}25\\,\\text{m}$ e quica no chão com coeficiente de restituição $0{,}8$. A que altura ela sobe no primeiro quique? E no segundo?",
      data: ["$h_0 = 1{,}25\\,\\text{m}$", "$e = 0{,}8$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "A altura é proporcional ao quadrado da velocidade: $h' = e^2 h$.",
      answer: "$h_1 = 0{,}64 \\cdot 1{,}25 = 0{,}80\\,\\text{m}$; $h_2 = 0{,}64 \\cdot 0{,}80 \\approx 0{,}51\\,\\text{m}$.",
    },
  },
  steps: [
    abertura("Colisões", [
      ["tranquila", "ITA 2015", "por que a água freia nêutrons"],
      ["enem", "ITA 2012", "cápsulas de água contra uma placa"],
      ["enem", "ITA 2010", "um bloco contra um sistema massa-mola"],
      ["enem", "ITA 2009", "a bola de tênis sobre a de basquete"],
      ["ita", "ITA 2013", "a bola que volta ao ponto de partida"],
      ["ita", "ITA 2017", "o choque no ponto mais alto"],
    ], [
      "Seis questões de colisões, todas do ITA: as colisões que o ENEM cobrou já estão na lista de Impulso e Quantidade de Movimento. As primeiras são conceituais e diretas; as últimas, de nível ITA.",
      "Três são dissertativas: o ITA não publica gabarito delas, então a resolução é nossa, conferida pelas leis de conservação.",
      "Regra de ouro: no choque, conserve a quantidade de movimento; a segunda equação vem do coeficiente de restituição — ou da energia, se for elástico.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ITA 2015 · questão 25", titulo: "Por que a água freia nêutrons",
      enunciado: [
        "Nêutrons podem atravessar uma fina camada de chumbo, mas têm sua energia cinética absorvida com alta eficiência na água ou em materiais com elevada concentração de hidrogênio.",
        "Explique este efeito considerando um nêutron de massa $m$ e velocidade $v_0$ que efetua uma colisão elástica e central com um átomo qualquer de massa $M$ inicialmente em repouso.",
      ],
      leitura: [
        "ITA 2015, dissertativa e conceitual. A questão já diz o modelo: colisão elástica e central com um núcleo parado.",
        "Compare dois alvos: o chumbo, muito mais pesado que o nêutron, e o hidrogênio, de massa quase igual. Quanto da energia o nêutron entrega em cada caso?",
      ],
      resolucao: [
        DER("q1-d", [
          ["m v_0 = m v' + M V, \\quad V - v' = v_0", "none", "$Q$ e $e = 1$"],
          ["v' = \\dfrac{m - M}{m + M}\\,v_0, \\quad V = \\dfrac{2m}{m + M}\\,v_0", "implies", "", "intermediate"],
          ["\\dfrac{E_{\\text{transferida}}}{E_0} = \\dfrac{4\\,m M}{(m + M)^2}", "implies", "fração da energia entregue ao núcleo", "intermediate"],
          ["M = m: \\; 100\\%; \\quad M \\approx 207\\,m \\;(\\text{chumbo}): \\; \\approx 2\\%", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["Conservação da quantidade de movimento e restituição igual a um dão as velocidades depois do choque. A fração da energia que o nêutron entrega ao núcleo sai $4mM/(m+M)^2$.", ["q1-d"]],
        ["Agora os dois casos. Com o hidrogênio, $M \\approx m$: a fração dá 1 — o nêutron para, como a bola branca do bilhar. Com o chumbo, $M \\approx 207m$: menos de 2% por choque — o nêutron quica e segue quase com a mesma energia. Por isso a água, rica em hidrogênio, freia nêutrons, e o chumbo não.", ["q1-d"]],
      ],
      resposta: { latex: "\\dfrac{\\Delta E}{E_0} = \\dfrac{4mM}{(m+M)^2} \\text{, máxima para } M = m", text: "dissertativa — resolução nossa" },
      macete: ["massas iguais trocam tudo", "Numa colisão elástica frontal, a transferência de energia é máxima quando as massas são iguais. Alvo muito pesado: o projétil volta. Alvo muito leve: o projétil segue quase sem perder nada."],
      fecho: [
        "O hidrogênio tem quase a massa do nêutron: num choque frontal, absorve quase toda a sua energia. O chumbo, pesado, só o rebate.",
        "Macete: para frear um projétil por choques, use alvos de massa parecida com a dele. É por isso que reatores usam água como moderador.",
      ],
      notas: "Questão dissertativa: o ITA não publica gabarito. Resolução conferida pela conservação da quantidade de movimento e da energia.",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ITA 2012 · questão 21", titulo: "Cápsulas de água contra uma placa",
      enunciado: [
        "100 cápsulas com água, cada uma de massa $m = 1{,}0\\,\\text{g}$, são disparadas à velocidade de $10{,}0\\,\\text{m/s}$ perpendicularmente a uma placa vertical com a qual colidem inelasticamente.",
        "Sendo as cápsulas enfileiradas com espaçamento de $1{,}0\\,\\text{cm}$, determine a força média exercida pelas mesmas sobre a placa.",
      ],
      figura: DIAG("q2-fig", [-0.4, 9.4], [-1.0, 1.6], [
        ...[0, 1, 2, 3, 4, 5, 6].map((k) => ball([0.6 + k * 1.1, 0], 0.22, "data")),
        sg([8.6, -0.9], [8.6, 1.3], "ink", "none", "", false, "bold"),
        sg([0.6, -0.6], [1.7, -0.6], "gray", "both", "$1{,}0\\,\\text{cm}$", false, "thin"),
        vc([5.0, 0.8], [7.2, 0.8], "red", "$10\\,\\text{m/s}$"),
      ], "md", "fila de cápsulas contra a placa"),
      leitura: [
        "ITA 2012, dissertativa — uma conta de impulso. \"Inelasticamente\": cada cápsula para na placa.",
        "Quantas cápsulas chegam por segundo? Use a velocidade e o espaçamento.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{cápsulas por segundo: } \\dfrac{10\\,\\text{m/s}}{0{,}01\\,\\text{m}} = 1\\,000\\,\\text{s}^{-1}", "none", "", "data"],
          ["\\Delta Q \\text{ de cada uma} = m v = 10^{-3} \\cdot 10 = 10^{-2}\\,\\text{N·s}", "none", "param na placa"],
          ["F = \\dfrac{\\Delta Q}{\\Delta t} = 1\\,000 \\cdot 10^{-2} = 10\\,\\text{N}", "therefore", "durante $0{,}1\\,\\text{s}$ (100 cápsulas)", "intermediate"],
        ]),
      ],
      fala: [
        ["A fila anda a 10 m/s, com uma cápsula a cada centímetro: chegam mil cápsulas por segundo. Cada uma tem quantidade de movimento $mv$, um centésimo de newton-segundo, e para na placa.", ["q2-d"]],
        ["A força média é a quantidade de movimento retirada por segundo: mil vezes um centésimo, 10 newtons. As 100 cápsulas chegam em 0,1 s, e durante esse tempo a placa sente, em média, 10 N.", ["q2-d"]],
      ],
      resposta: { latex: "F = 10\\,\\text{N}", text: "dissertativa — resolução nossa" },
      macete: ["força = Q por segundo", "Para um fluxo de partículas (água, areia, granizo), a força média é a quantidade de movimento que chega por segundo: $F = \\dot n\\, m v$ (o dobro, se ricochetearem)."],
      fecho: [
        "Força média de 10 N.",
        "Macete: jato de partículas que param → $F$ = (partículas por segundo) × $mv$. Se voltassem com a mesma rapidez, a força dobraria.",
      ],
      notas: "Questão dissertativa: o ITA não publica gabarito. Resolução nossa, pelo teorema do impulso.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ITA 2010 · questão 23", titulo: "Um bloco contra um sistema massa-mola",
      enunciado: [
        "Uma massa $m_1$ com velocidade inicial $V_0$ colide com um sistema massa-mola $m_2$ e constante elástica $k$, inicialmente em repouso sobre uma superfície sem atrito, conforme ilustra a figura.",
        "Determine o máximo comprimento de compressão da mola, considerando desprezível a sua massa.",
      ],
      figura: DIAG("q3-fig", [-0.4, 9.4], [-0.8, 2.0], [
        ground([0, 0], [9, 0], "below"),
        block([1.4, 0.5], 1.0, "data", "$m_1$"),
        vc([2.0, 1.4], [3.4, 1.4], "data", "$V_0$"),
        spring([4.6, 0.5], [6.6, 0.5], 7, "gray"),
        block([7.2, 0.5], 1.0, "variable", "$m_2$"),
      ], "md", "a mola está presa a $m_2$"),
      leitura: [
        "ITA 2010, dissertativa. A mola torna o choque \"lento\": dá para acompanhar a compressão.",
        "Na compressão máxima, os blocos se afastam ou se aproximam? Qual a velocidade de um em relação ao outro nesse instante?",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{compressão máxima: } v_1 = v_2 = v", "none", "velocidade relativa nula"],
          ["m_1 V_0 = (m_1 + m_2)\\,v", "none", "$Q$ conservada", "data"],
          ["\\tfrac{1}{2} m_1 V_0^2 = \\tfrac{1}{2}(m_1 + m_2) v^2 + \\tfrac{1}{2} k x^2", "none", "sem atrito: energia mecânica conservada"],
          ["x_{\\max} = V_0 \\sqrt{\\dfrac{m_1 m_2}{k\\,(m_1 + m_2)}}", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["Enquanto a mola é comprimida, $m_1$ é freado e $m_2$ acelerado. A compressão para de aumentar quando os dois têm a mesma velocidade — nesse instante, um não se aproxima mais do outro. É como um choque perfeitamente inelástico momentâneo: $m_1V_0 = (m_1+m_2)v$.", ["q3-d"]],
        ["Mas aqui não há perda: a energia \"que sumiria\" fica guardada na mola. Energia inicial igual à cinética do conjunto mais a elástica. Substituindo $v$ e simplificando, a compressão máxima é $V_0\\sqrt{m_1m_2/(k(m_1+m_2))}$.", ["q3-d"]],
      ],
      resposta: { latex: "x_{\\max} = V_0 \\sqrt{\\dfrac{m_1 m_2}{k\\,(m_1 + m_2)}}", text: "dissertativa — resolução nossa" },
      macete: ["compressão máxima = velocidades iguais", "Em choques com mola (ou qualquer deformação), o instante de deformação máxima é o de velocidades iguais. Use $Q$ para achar essa velocidade e a energia para achar a deformação."],
      fecho: [
        "$x_{\\max} = V_0\\sqrt{m_1m_2/[k(m_1+m_2)]}$. Conferindo um limite: se $m_2$ for enorme (parede), sobra $V_0\\sqrt{m_1/k}$ — toda a energia de $m_1$ na mola.",
        "Macete: deformação máxima ⇔ velocidade relativa zero. A energia \"perdida\" do choque inelástico é a que a mola guarda.",
      ],
      notas: "Questão dissertativa: o ITA não publica gabarito. Resolução nossa; o limite $m_2 \\to \\infty$ confere com $\\tfrac12 k x^2 = \\tfrac12 m_1 V_0^2$.",
      pads: [
        pad("q3-r1", "Como sai a raiz?", "A álgebra entre as duas equações e o resultado foi resumida.", {
          anchor: "q3-d",
          elements: [
            DER("q3-r1-d", [
              ["k x^2 = m_1 V_0^2 - (m_1 + m_2)\\dfrac{m_1^2 V_0^2}{(m_1 + m_2)^2}", "none", "troquei $v = m_1V_0/(m_1+m_2)$"],
              ["k x^2 = m_1 V_0^2\\left(1 - \\dfrac{m_1}{m_1 + m_2}\\right) = \\dfrac{m_1 m_2}{m_1 + m_2}\\,V_0^2", "implies", ""],
              ["x = V_0\\sqrt{\\dfrac{m_1 m_2}{k(m_1 + m_2)}}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Multiplico a equação da energia por 2 e troco $v$. Coloco $m_1V_0^2$ em evidência: sobra $1 - m_1/(m_1+m_2)$, que é $m_2/(m_1+m_2)$. Divido por $k$ e tiro a raiz.", ["q3-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ITA 2009 · questão 10", titulo: "A bola de tênis sobre a de basquete",
      enunciado: [
        "Considere uma bola de basquete de $600\\,\\text{g}$ a $5\\,\\text{m}$ de altura e, logo acima dela, uma de tênis de $60\\,\\text{g}$. A seguir, num dado instante, ambas as bolas são deixadas cair.",
        "Supondo choques perfeitamente elásticos e ausência de eventuais resistências, e considerando $g = 10\\,\\text{m/s}^2$, assinale o valor que mais se aproxima da altura máxima alcançada pela bola de tênis em sua ascensão após o choque.",
      ],
      figura: DIAG("q4-fig", [-1.6, 3.6], [-0.4, 6.4], [
        ground([-1.4, 0], [3.4, 0], "below"),
        ball([0, 5.0], 0.45, "variable", "basquete"),
        ball([0, 5.7], 0.2, "intermediate", "tênis"),
        sg([1.4, 0], [1.4, 5.0], "gray", "both", "$5\\,\\text{m}$", false, "thin"),
      ], "sm", "as duas bolas caem juntas"),
      alternativas: ["$5\\,\\text{m}$", "$10\\,\\text{m}$", "$15\\,\\text{m}$", "$25\\,\\text{m}$", "$35\\,\\text{m}$"],
      leitura: [
        "ITA 2009 — um clássico de feira de ciências. São dois choques: a de basquete com o chão, e logo depois com a de tênis.",
        "No instante do segundo choque, a de basquete já está subindo e a de tênis ainda está descendo. Com que velocidades?",
      ],
      resolucao: [
        DER("q4-d", [
          ["v = \\sqrt{2 g h} = \\sqrt{2 \\cdot 10 \\cdot 5} = 10\\,\\text{m/s}", "none", "as duas chegam ao chão a 10 m/s", "data"],
          ["\\text{basquete sobe a } 10 \\uparrow; \\text{ tênis desce a } 10 \\downarrow", "none", "o 1º choque inverte a de basquete"],
          ["v_t' = \\dfrac{(60 - 600)(-10) + 2 \\cdot 600 \\cdot 10}{660} = \\dfrac{17\\,400}{660} \\approx 26{,}4\\,\\text{m/s}", "implies", "choque elástico (para cima +)", "intermediate"],
          ["h = \\dfrac{v_t'^2}{2g} = \\dfrac{26{,}4^2}{20} \\approx 35\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["As duas caem 5 metros: chegam ao chão a 10 m/s. A de basquete bate primeiro e volta, elástica, a 10 m/s para cima — encontrando a de tênis, que ainda desce a 10 m/s.", ["q4-d"]],
        ["Choque elástico entre elas: pela fórmula, a de tênis sai a uns 26,4 m/s para cima. Truque para conferir: se a de basquete fosse infinitamente mais pesada, no referencial dela a de tênis chega a 20 e volta a 20 — no chão, 30 m/s. Com massa 10 vezes maior, um pouco menos: 26,4. Altura: $26{,}4^2/20$, uns 35 metros!", ["q4-d"]],
      ],
      resposta: { latex: "h \\approx 35\\,\\text{m}", text: "alternativa E" },
      macete: ["troque para o referencial da bola pesada", "Choque elástico com um corpo muito mais pesado: no referencial dele, o leve volta com a mesma rapidez. Some de volta a velocidade do pesado. Com massa muito maior, o leve sairia a $3v$ (9 vezes a altura); com $M = 10m$, sai a $2{,}64v$ (cerca de 7 vezes)."],
      fecho: [
        "Cerca de 35 m, sete vezes a altura da queda: alternativa E. Na prática, com perdas, sobe bem menos — mas muito acima de 5 m.",
        "Macete: no referencial do corpo pesado, o leve só inverte a velocidade; depois volte ao referencial do chão.",
      ],
      notas: "Gabarito oficial: E. Com $M \\gg m$, a de tênis sairia a $3v = 30\\,\\text{m/s}$ ($45\\,\\text{m}$); com $M = 10m$, $\\approx 26{,}4\\,\\text{m/s}$ ($\\approx 35\\,\\text{m}$).",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2013 · questão 7", titulo: "A bola que volta ao ponto de partida",
      enunciado: [
        "Uma pequena bola de massa $m$ é lançada de um ponto P contra uma parede vertical lisa com uma certa velocidade $v_0$, numa direção de ângulo $\\alpha$ em relação à horizontal. Considere que após a colisão a bola retorna ao seu ponto de lançamento, a uma distância $d$ da parede, como mostra a figura.",
        "Nestas condições, o coeficiente de restituição deve ser",
      ],
      figura: DIAG("q5-fig", [-0.6, 7.4], [-0.6, 3.4], [
        sg([6.4, -0.3], [6.4, 3.2], "ink", "none", "", false, "bold"),
        ground([-0.4, 0], [6.4, 0], "below"),
        pt([0.4, 0], "ink", "P"),
        { kind: "curve", points: [[0.4, 0], [2.0, 1.7], [3.8, 2.5], [5.4, 2.4], [6.4, 2.0]], ink: "data", dashed: false, arrow: "end", smooth: true, label: "" },
        { kind: "curve", points: [[6.4, 2.0], [4.4, 2.3], [2.6, 1.6], [0.4, 0]], ink: "red", dashed: true, arrow: "end", smooth: true, label: "" },
        vc([0.4, 0], [1.3, 1.0], "data", "$v_0$"),
        sg([0.4, -0.45], [6.4, -0.45], "gray", "both", "$d$", false, "thin"),
      ], "md", "parede lisa: a componente vertical não muda no choque"),
      alternativas: [
        "$e = gd/(v_0^2 \\sin 2\\alpha - gd)$.",
        "$e = 2gd/(v_0^2 \\cos 2\\alpha - 2gd)$.",
        "$e = 3gd/(2v_0^2 \\sin 2\\alpha - 2gd)$.",
        "$e = 4gd/(v_0^2 \\cos 2\\alpha - gd)$.",
        "$e = 2gd/(v_0^2 \\tan 2\\alpha - gd)$.",
      ],
      leitura: [
        "ITA 2013. Lançamento oblíquo com uma colisão no meio. \"Parede lisa\": sem atrito, ela só empurra na direção perpendicular a ela — a horizontal.",
        "O tempo total de voo não depende da parede (a vertical não muda no choque). E o tempo é a soma da ida com a volta, na horizontal.",
      ],
      resolucao: [
        DER("q5-d", [
          ["T = \\dfrac{2 v_0 \\sin\\alpha}{g}", "none", "tempo de voo: a vertical ignora a parede"],
          ["T = \\dfrac{d}{v_0 \\cos\\alpha} + \\dfrac{d}{e\\,v_0 \\cos\\alpha}", "none", "ida e volta na horizontal"],
          ["1 + \\dfrac{1}{e} = \\dfrac{2 v_0^2 \\sin\\alpha\\cos\\alpha}{g d} = \\dfrac{v_0^2 \\sin 2\\alpha}{g d}", "implies", "igualei os tempos"],
          ["e = \\dfrac{g d}{v_0^2 \\sin 2\\alpha - g d}", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["A parede lisa só mexe na componente horizontal da velocidade — multiplica por $e$ e inverte. A vertical segue como se a parede não existisse: o tempo para voltar à altura de P é o tempo de voo normal, $2v_0\\sin\\alpha/g$.", ["q5-d"]],
        ["Na horizontal: ida com $v_0\\cos\\alpha$, volta com $e\\,v_0\\cos\\alpha$, a mesma distância $d$. Igualo a soma dos tempos ao tempo de voo e uso $2\\sin\\alpha\\cos\\alpha = \\sin 2\\alpha$. Isolando $e$: $gd/(v_0^2\\sin 2\\alpha - gd)$.", ["q5-d"]],
      ],
      resposta: { latex: "e = \\dfrac{gd}{v_0^2\\sin 2\\alpha - gd}", text: "alternativa A" },
      macete: ["parede lisa: só a componente normal", "Numa superfície lisa, o choque altera só a componente perpendicular a ela (multiplica por $e$); a paralela passa intacta. Decomponha antes de aplicar $e$."],
      fecho: [
        "$e = gd/(v_0^2\\sin 2\\alpha - gd)$: alternativa A. Limite de conferência: com $e = 1$, $v_0^2\\sin 2\\alpha = 2gd$ — o alcance normal seria $2d$, como espelhado na parede ✓.",
        "Macete: em choque com superfície lisa, decomponha — $e$ só age na normal.",
      ],
      notas: "Gabarito oficial: A.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2017 · questão 23", titulo: "O choque no ponto mais alto",
      enunciado: [
        "De uma planície horizontal, duas partículas são lançadas de posições opostas perfazendo trajetórias num mesmo plano vertical e se chocando elasticamente no ponto de sua altitude máxima — a mesma para ambas. A primeira partícula é lançada a $30^\\circ$ e aterriza a $90^\\circ$, também em relação ao solo, a uma distância $L$ de seu lançamento. A segunda é lançada a $60^\\circ$ em relação ao solo.",
        "Desprezando a resistência do ar, determine: a) a relação entre as massas das partículas, b) a distância entre os pontos de lançamento e c) a distância horizontal percorrida pela segunda partícula.",
      ],
      figura: DIAG("q6-fig", [-0.6, 9.0], [-0.8, 3.4], [
        ground([-0.4, 0], [8.8, 0], "below"),
        { kind: "curve", points: [[0, 0], [2.0, 1.85], [4.0, 2.6]], ink: "data", dashed: false, arrow: "none", smooth: true, label: "" },
        { kind: "curve", points: [[5.33, 0], [4.85, 1.85], [4.0, 2.6]], ink: "variable", dashed: false, arrow: "none", smooth: true, label: "" },
        sg([4.0, 2.6], [4.0, 0], "data", "end", "", true, "thin"),
        pt([4.0, 2.6], "red", "choque"),
        lbl([0.9, 0.35], "$30^\\circ$", "data", "center", "sm"),
        lbl([5.0, 0.4], "$60^\\circ$", "variable", "center", "sm"),
        sg([0, -0.5], [4.0, -0.5], "gray", "both", "$L$", false, "thin"),
      ], "md", "a partícula 1 cai na vertical: perdeu toda a velocidade horizontal"),
      leitura: [
        "ITA 2017, dissertativa. Duas pistas: no topo, as velocidades são horizontais; e a partícula 1 \"aterriza a 90°\" — cai na vertical.",
        "Cair na vertical depois do choque significa velocidade horizontal nula logo após a colisão. Use isso com $Q$ e $e = 1$.",
      ],
      resolucao: [
        DER("q6-d", [
          ["v_1 \\sin 30^\\circ = v_2 \\sin 60^\\circ \\Rightarrow v_2 = \\dfrac{v_1}{\\sqrt 3}", "none", "mesma altura máxima"],
          ["u_1 = \\dfrac{\\sqrt3}{2}v_1, \\quad u_2 = -\\dfrac{v_1}{2\\sqrt3}", "none", "velocidades horizontais no topo"],
          ["u_1' = 0 \\;\\&\\; e = 1 \\Rightarrow \\dfrac{m_1}{m_2} = \\dfrac{5}{3}", "implies", "item (a)", "result"],
          ["x_2 = \\dfrac{L}{3} \\Rightarrow D = L + \\dfrac{L}{3} = \\dfrac{4L}{3}", "implies", "item (b): mesmo tempo de subida", "result"],
          ["u_2' = \\dfrac{2v_1}{\\sqrt3} \\Rightarrow \\text{volta } \\dfrac{4L}{3}; \\; \\text{total } \\dfrac{L}{3} + \\dfrac{4L}{3} = \\dfrac{5L}{3}", "therefore", "item (c)", "result"],
        ]),
      ],
      fala: [
        ["Mesma altura máxima: as componentes verticais iniciais são iguais, $v_1\\sin30^\\circ = v_2\\sin60^\\circ$, logo $v_2 = v_1/\\sqrt3$. No topo, sobram as horizontais: $\\frac{\\sqrt3}{2}v_1$ para a direita e $\\frac{v_1}{2\\sqrt3}$ para a esquerda.", ["q6-d"]],
        ["A partícula 1 cai na vertical: depois do choque, sua velocidade horizontal é zero. Com a conservação de $Q$ e a restituição igual a 1, sai $m_1/m_2 = 5/3$. Item (b): as duas sobem no mesmo tempo; a 1 avançou $L$, a 2, com velocidade horizontal três vezes menor, $L/3$. Distância entre os lançamentos: $4L/3$.", ["q6-d"]],
        ["Item (c): depois do choque, a partícula 2 volta com $2v_1/\\sqrt3$ e cai no mesmo tempo da descida: anda $4L/3$ de volta. No total, $L/3$ na ida e $4L/3$ na volta: $5L/3$ — e ela pousa a $L$ além do próprio ponto de lançamento.", ["q6-d"]],
      ],
      resposta: { latex: "\\dfrac{m_1}{m_2} = \\dfrac53;\\quad \\dfrac{4L}{3};\\quad \\dfrac{5L}{3}", text: "dissertativa — resolução nossa" },
      macete: ["no topo, o choque é unidimensional", "No ponto mais alto, só há velocidades horizontais: o choque vira um problema de uma dimensão. E o tempo de queda depois do choque é igual ao de subida — a vertical não foi afetada."],
      fecho: [
        "Massas na razão 5/3, lançamentos a $4L/3$ um do outro, e a segunda partícula percorre $5L/3$ na horizontal.",
        "Macete: decomponha no instante do choque. Se ele acontece no topo, é um choque frontal comum, e o resto é lançamento oblíquo.",
      ],
      notas: "Questão dissertativa: o ITA não publica gabarito. Resolução nossa, conferida: $Q$ antes $= 2\\sqrt3\\,v_1$ (com $m_1 = 5$, $m_2 = 3$) $=$ $Q$ depois; energia cinética horizontal $4 = 4$ (unidades de $\\tfrac12 v_1^2$). No item (c) interpretamos \"distância horizontal percorrida\" como o caminho total (ida e volta).",
      pads: [
        pad("q6-r1", "Como sai $m_1/m_2 = 5/3$?", "A combinação de $Q$ e $e = 1$ com $u_1' = 0$ foi resumida.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["u_1' = \\dfrac{(m_1 - m_2)u_1 + 2m_2 u_2}{m_1 + m_2} = 0", "none", "velocidade de 1 após choque elástico"],
              ["(m_1 - m_2)\\dfrac{\\sqrt3}{2} = 2m_2\\,\\dfrac{1}{2\\sqrt3} = \\dfrac{m_2}{\\sqrt3}", "implies", "cancelei $v_1$"],
              ["\\tfrac32(m_1 - m_2) = m_2 \\Rightarrow 3m_1 = 5m_2", "therefore", "multipliquei por $\\sqrt3$", "result"],
            ]),
            T("q6-r1-c", "Conferindo com $m_1 = 5$, $m_2 = 3$: $Q$ antes $= 5\\cdot\\tfrac{\\sqrt3}{2} - 3\\cdot\\tfrac{1}{2\\sqrt3} = 2\\sqrt3$; depois $= 3\\cdot\\tfrac{2}{\\sqrt3} = 2\\sqrt3$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Uso a fórmula da velocidade depois de um choque elástico em uma dimensão e imponho que ela seja zero para a partícula 1. O $v_1$ se cancela; multiplicando por $\\sqrt3$, fica $\\tfrac32(m_1 - m_2) = m_2$, ou seja, $3m_1 = 5m_2$.", ["q6-r1-d"]],
            ["Conferindo com massas 5 e 3: quantidade de movimento antes, $2\\sqrt3$; depois, só a partícula 2, $3 \\cdot 2/\\sqrt3 = 2\\sqrt3$. Confere.", ["q6-r1-c"]],
          ],
        }),
      ],
    }),

    fechamento([
      "transferência de energia máxima: massas iguais",
      "fluxo de partículas: $F$ = (partículas/s) × $mv$",
      "deformação máxima ⇔ velocidades iguais",
      "corpo muito pesado: no referencial dele, o leve só inverte",
      "parede lisa: $e$ só na componente normal",
      "choque no topo: problema de uma dimensão",
    ], [
      "Todas as colisões se resolveram com as mesmas duas ferramentas: conservação da quantidade de movimento e restituição (ou energia, no elástico).",
      "O que muda de uma questão para outra é o \"embrulho\": nêutrons, cápsulas, molas, lançamentos. Desembrulhe, e é um choque.",
    ]),
  ],
  simulator: {
    kind: "collision",
    title: "Colisões das questões",
    goal: "Ver os casos das questões 1 e 4 com os vagões.",
    params: [{ key: "mA", value: 1 }, { key: "vA", value: 4 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 1 }],
    experiments: [
      { id: "e1", title: "Nêutron contra hidrogênio (questão 1)", instruction: "Massas iguais (1 t e 1 t), elástico, B parado.", params: [{ key: "mA", value: 1 }, { key: "vA", value: 4 }, { key: "mB", value: 1 }, { key: "vB", value: 0 }, { key: "e", value: 1 }], question: "Quanto da energia cinética de A passa para B?", answer: "Toda: A para. É por isso que o hidrogênio da água freia nêutrons." },
      { id: "e2", title: "Nêutron contra núcleo pesado (questão 1)", instruction: "A com 0,5 t contra B com 10 t, elástico.", params: [{ key: "mA", value: 0.5 }, { key: "vA", value: 4 }, { key: "mB", value: 10 }, { key: "vB", value: 0 }, { key: "e", value: 1 }], question: "Com que rapidez A volta? Quanto de energia ele perdeu?", answer: "Volta a ≈ 3,6 m/s: perde só ≈ 18% (4·0,5·10/10,5² ≈ 0,18). Com o chumbo (207 vezes), seria menos de 2%." },
      { id: "e3", title: "As bolas da questão 4", instruction: "\"Tênis\" de 0,5 t descendo a 4 m/s contra \"basquete\" de 5 t subindo a 4 m/s (velocidades opostas), elástico.", params: [{ key: "mA", value: 5 }, { key: "vA", value: 4 }, { key: "mB", value: 0.5 }, { key: "vB", value: -4 }, { key: "e", value: 1 }], question: "Com que velocidade a leve sai?", answer: "≈ 10,5 m/s: 2,64 vezes os 4 m/s — a mesma razão da questão (26,4 m/s para 10 m/s)." },
    ],
    studentQuestions: [{ question: "Por que a questão 4 sobe tão alto se nada ganha energia do nada?", answer: "A bola de basquete entrega parte da sua energia à de tênis: ela sobe bem menos depois do choque. A energia total se conserva." }],
  },
};
