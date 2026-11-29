/**
 * Física · Mecânica — Leis de Kepler.
 * Panorama histórico (geocêntrico × heliocêntrico), as três leis com o
 * enunciado em destaque, a elipse e a excentricidade, velocidade areolar,
 * periélio × afélio, T²/a³ constante (a = R; a = (dP + dA)/2) e o exemplo
 * do planeta a 4 UA. Sequência inspirada no material de aula do professor
 * (panorama → enunciado → observação → consequência → fórmula → exemplo).
 * BNCC: EM13CNT204 (movimentos no Sistema Solar) e EM13CNT201 (modelos
 * explicativos ao longo da história).
 */
import type { LessonContentInput, Shape } from "@qi/shared";
import { circ, DER, DIAG, EQ, lbl, LIST, NOTE, pad, poly, pt, RES, ROWW, sg, step, T, TAB, vc } from "../kit.ts";

type P = [number, number];
const r2 = (v: number) => Math.round(v * 1000) / 1000;
/** Pontos de uma elipse de semieixos a (horizontal) e b, do ângulo t0 ao t1 (graus, parametrização). */
const arcoElipse = (a: number, b: number, t0 = 0, t1 = 360, n = 48, cx = 0): P[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = ((t0 + ((t1 - t0) * k) / n) * Math.PI) / 180;
    return [r2(cx + a * Math.cos(t)), r2(b * Math.sin(t))] as P;
  });
const elipse = (a: number, b: number, ink: Shape["ink"] = "gray", cx = 0): Shape => poly(arcoElipse(a, b, 0, 360, 64, cx).slice(0, 64), ink);

// Elipse "exagerada" das figuras (como nos livros): a = 3, b = 2, c = √5 ≈ 2,24
const A = 3, B = 2, C = r2(Math.sqrt(A * A - B * B));
const SOL: P = [C, 0];

export const F_KEPLER: LessonContentInput = {
  plan: {
    title: "Leis de Kepler: as órbitas, as áreas e os períodos",
    statement:
      "(a) Um planeta do Sistema Solar se encontra a uma distância média de $4\\,\\text{UA}$ do Sol. Quanto tempo dura o ano nesse planeta? ($1\\,\\text{UA} \\approx 150$ milhões de km é a distância média Terra–Sol.) (b) Um cometa passa a $1\\,\\text{UA}$ do Sol no periélio e a $7\\,\\text{UA}$ no afélio. Qual é o semieixo maior da sua órbita e o seu período? (c) Quantas vezes o cometa é mais rápido no periélio do que no afélio?",
    subject: "Física",
    topic: "Leis de Kepler — órbitas elípticas, lei das áreas e lei dos períodos",
    subtopics: ["Modelos geocêntrico e heliocêntrico", "1ª lei: órbitas elípticas", "Elipse, focos e excentricidade", "2ª lei: velocidade areolar", "Periélio e afélio", "3ª lei: T²/a³ constante", "Semieixo maior a = (dP + dA)/2"],
    level: "Ensino Médio",
    learningObjective:
      "Enunciar e interpretar as três leis de Kepler, relacioná-las com a história dos modelos do Sistema Solar e aplicá-las a planetas e cometas: velocidade maior no periélio, $T^2/a^3$ constante e o semieixo maior como média das distâncias extremas (BNCC EM13CNT204 e EM13CNT201).",
    prerequisites: ["Movimento circular uniforme", "Potências e raízes", "Área de triângulo"],
    finalAnswer:
      "(a) $T^2 = 4^3 = 64 \\Rightarrow T = 8$ anos terrestres. (b) $a = \\frac{1 + 7}{2} = 4\\,\\text{UA}$ e, de novo, $T = 8$ anos. (c) Pela lei das áreas, $v_P\\,d_P = v_A\\,d_A$: o cometa é $7$ vezes mais rápido no periélio.",
    estimatedMinutes: 40,
    commonMistakes: [
      {
        mistake: "Dizer que o planeta é mais rápido no afélio, \"porque lá a órbita é mais aberta\".",
        why: "Confunde a área varrida com o comprimento do arco percorrido.",
        correction: "Áreas iguais em tempos iguais: longe do Sol o triângulo varrido é comprido e fino, então o arco é curto — o planeta anda devagar. A velocidade é máxima no periélio e mínima no afélio.",
        stepId: "s3",
      },
      {
        mistake: "Usar na 3ª lei a distância do planeta num instante qualquer (ou a distância do periélio).",
        why: "Em órbitas circulares qualquer distância serve, e o aluno generaliza.",
        correction: "Na 3ª lei entra o SEMIEIXO MAIOR $a$, a média entre a menor e a maior distância ao Sol: $a = (d_P + d_A)/2$.",
        stepId: "s6",
      },
      {
        mistake: "Explicar as estações do ano pela distância da Terra ao Sol.",
        why: "A 1ª lei fala em elipse, e a figura do livro exagera o achatamento.",
        correction: "A órbita da Terra é quase um círculo ($e = 0{,}0167$): a distância varia só 3%. A Terra está mais perto do Sol no começo de janeiro — verão no Sul e inverno no Norte ao mesmo tempo. As estações vêm da inclinação do eixo.",
        stepId: "s2",
      },
    ],
    siblingProblem: {
      statement:
        "Um asteroide passa a $2\\,\\text{UA}$ do Sol no periélio e a $16\\,\\text{UA}$ no afélio. Qual é o seu período? Quantas vezes ele é mais rápido no periélio do que no afélio?",
      data: ["$d_P = 2\\,\\text{UA}$", "$d_A = 16\\,\\text{UA}$", "Terra: $a = 1\\,\\text{UA}$, $T = 1$ ano"],
      hint: "Primeiro o semieixo maior: $a = (d_P + d_A)/2$. Depois $T^2 = a^3$ em anos e UA.",
      answer: "$a = 9\\,\\text{UA}$, $T^2 = 9^3 = 729 \\Rightarrow T = 27$ anos. Pela lei das áreas, $v_P/v_A = d_A/d_P = 8$.",
    },
  },
  steps: [
    step("s1", "introduction", "Da Terra no centro ao Sol no centro", "Contar como os modelos do céu evoluíram até Kepler.", [
      T("s1-t", "Leis de Kepler", "title"),
      ROWW("s1-row", [
        [1, [
          DIAG("s1-geo", [-2.4, 2.6], [-2.2, 2.9], [
            circ([0, 0], 1.7, "gray"),
            circ([1.2, 1.2], 0.5, "data", "none", "", true),
            pt([0, 0], "data", "Terra"),
            pt([1.2, 1.7], "red", "planeta"),
            sg([0, 0], [1.2, 1.2], "gray", "none", "", true, "thin"),
          ], "sm", "geocêntrico: círculo sobre círculo (epiciclo)"),
        ]],
        [1.6, [
          TAB("s1-tab", ["", "Geocêntrico", "Heliocêntrico"], [
            ["centro", "a Terra", "o Sol"],
            ["quem", "Ptolomeu (c. 150 d.C.)", "Copérnico (1473–1543)"],
            ["obra", "Almagesto", "Das revoluções das esferas celestes (1543)"],
            ["órbitas", "círculos e epiciclos, em MCU", "círculos, em MCU"],
          ], "dois modelos, a mesma crença nos círculos"),
        ]],
      ]),
      LIST("s1-k", [
        "Tycho Brahe (1546–1601): 20 anos de medições precisas, a olho nu",
        "Johannes Kepler (1571–1630): “Astronomia Nova” (1609) — leis 1 e 2",
        "“Harmonia do Mundo” (1619) — lei 3",
      ], "arrow", "variable"),
    ], [
      ["Antes das leis, um pouco de história. Por quase 1 500 anos o modelo aceito foi o de Ptolomeu, escrito no Almagesto por volta do ano 150: a Terra parada no centro, e o Sol, a Lua e os planetas girando em círculos, com movimento uniforme. O Almagesto ainda era usado na navegação no tempo de Colombo, treze séculos depois.", ["s1-t", "s1-tab"]],
      ["Só que os planetas às vezes parecem andar para trás no céu. Para explicar, Ptolomeu colocou o planeta num círculo menor — o epiciclo — cujo centro gira em volta da Terra. Círculo sobre círculo. Funcionava, mas era complicado.", ["s1-geo"]],
      ["Em 1543 Copérnico publicou o modelo heliocêntrico: o Sol no centro. Galileu o defendeu com o telescópio. Mas Copérnico manteve as órbitas circulares — e as previsões continuaram com erros.", ["s1-tab"]],
      ["Quem resolveu foi Kepler, usando as medições de Tycho Brahe, as mais precisas da época. Depois de anos tentando encaixar círculos na órbita de Marte, ele desistiu do círculo. Em 1609 publicou as duas primeiras leis; em 1619, a terceira. São elas que vamos estudar.", ["s1-k"]],
    ], {
      notes: "Copérnico morreu em 1543, ano da publicação de “De revolutionibus orbium coelestium” (há materiais que datam o livro de 1540, quando o manuscrito já circulava). Kepler trabalhou com Tycho em Praga a partir de 1600; a órbita de Marte, de excentricidade 0,093, foi a que \"não coube\" no círculo.",
      questions: [
        ["Se o modelo de Ptolomeu previa o céu, por que trocá-lo?", "Ele exigia cada vez mais epiciclos para acompanhar medições melhores. O de Kepler explica tudo com uma curva só, a elipse — e depois Newton mostrou por quê."],
        ["Kepler explicou por que os planetas seguem essas leis?", "Não: ele descobriu as regularidades nos dados. A causa — a gravitação universal — veio com Newton, em 1687."],
      ],
      pads: [
        pad("s1-r1", "Por que Marte parece andar para trás no céu?", "O laço de Marte motivou os epiciclos; o modelo heliocêntrico o explica de forma simples.", {
          anchor: "s1-geo",
          elements: [
            T("s1-r1-q", "Queremos mostrar: o \"laço\" de Marte é uma ultrapassagem — a Terra, mais rápida e mais perto do Sol, passa Marte."),
            DIAG("s1-r1-f", [-4.2, 6.4], [-3.4, 3.4], [
              circ([0, 0], 1.4, "data"),
              circ([0, 0], 3.0, "red"),
              pt([0, 0], "variable", "Sol"),
              pt([1.4, 0], "data", "Terra"),
              pt([3.0, 0], "red", "Marte"),
              sg([1.4, 0], [6.0, 0], "gray", "end", "", true, "thin"),
              pt([0.7, 1.21], "data", ""),
              pt([2.6, 1.5], "red", ""),
              sg([0.7, 1.21], [6.0, 3.0], "gray", "end", "", true, "thin"),
              lbl([6.0, -0.4], "estrelas fixas", "gray", "above", "sm"),
            ], "md", "a linha de visada Terra → Marte gira para trás durante a ultrapassagem"),
            LIST("s1-r1-l", [
              "a Terra dá uma volta em 1 ano; Marte, em 1,9 ano",
              "na ultrapassagem, a direção em que vemos Marte recua em relação às estrelas",
              "visto da Terra, Marte desenha um laço — sem epiciclo nenhum",
            ], "number"),
          ],
          say: [
            ["No modelo com o Sol no centro, o laço tem uma explicação simples: a Terra está mais perto do Sol e é mais rápida.", ["s1-r1-q"]],
            ["Imagine duas pistas de corrida. A Terra, na pista de dentro, alcança Marte e passa por ele. Durante a ultrapassagem, a linha que liga a Terra a Marte gira para trás em relação às estrelas do fundo.", ["s1-r1-f"]],
            ["Por isso, para nós, Marte parece recuar por algumas semanas e depois voltar a avançar: um laço. É a mesma sensação de ver um carro mais lento \"andar para trás\" quando você o ultrapassa na estrada.", ["s1-r1-l"]],
          ],
        }),
      ],
    }),

    step("s2", "concepts", "1ª lei: a lei das órbitas", "Enunciar a 1ª lei e entender a elipse e a excentricidade.", [
      NOTE("s2-l", "definition", "1ª lei de Kepler (lei das órbitas)", "As órbitas dos planetas são elipses, das quais o Sol ocupa um dos focos."),
      DIAG("s2-f", [-3.6, 3.6], [-2.6, 2.6], [
        elipse(A, B),
        sg([-A, 0], [A, 0], "gray", "none", "", true, "thin"),
        pt([-C, 0], "ink", "$F_2$"),
        { kind: "body", shape: "ball", at: SOL, size: 0.2, ink: "variable", label: "Sol ($F_1$)" },
        pt([-1.2, 1.83], "data", "P"),
        sg(SOL, [-1.2, 1.83], "red", "none", "$d_1$"),
        sg([-C, 0], [-1.2, 1.83], "red", "none", "$d_2$"),
        lbl([0, -2.35], "$d_1 + d_2 = 2a$ para qualquer ponto P", "red", "above", "sm"),
      ], "md", "a elipse: soma das distâncias aos dois focos constante"),
      TAB("s2-e", ["órbita", "excentricidade $e$"], [
        ["circunferência", "$0$"],
        ["Terra", "$0{,}0167$"],
        ["Marte", "$0{,}093$"],
        ["cometa Halley", "$0{,}967$"],
      ], "$0 \\le e < 1$: quanto maior, mais achatada", 1),
    ], [
      ["Primeira lei, a lei das órbitas: as órbitas dos planetas são elipses, e o Sol ocupa um dos focos. Não é o centro: é um foco.", ["s2-l"]],
      ["O que é uma elipse? É o conjunto de pontos cuja soma das distâncias a dois pontos fixos, os focos, é constante. Escolha qualquer ponto P da curva: $d_1 + d_2$ dá sempre o mesmo valor — o eixo maior, $2a$. O Sol fica num foco; o outro foco é só um ponto geométrico, vazio.", ["s2-f"]],
      ["O achatamento é medido pela excentricidade $e$, entre zero e um. Zero é a circunferência. A da Terra é $0{,}0167$ — praticamente um círculo! A figura do quadro está exagerada, como nos livros. Marte, com $0{,}093$, foi a órbita que denunciou a elipse. E cometas como o Halley têm órbitas muito alongadas.", ["s2-e"]],
    ], {
      newPage: true,
      notes: "Excentricidade: $e = c/a$, em que $c$ é a distância do centro ao foco. Periélio da Terra no começo de janeiro (≈ 147 milhões de km); afélio no começo de julho (≈ 152 milhões de km).",
      questions: [["Se a órbita da Terra é elíptica, é por isso que existe verão e inverno?", "Não. A distância varia só cerca de 3%, e a Terra está mais perto do Sol em janeiro, quando é verão no Hemisfério Sul e inverno no Norte. As estações vêm da inclinação do eixo de rotação."]],
      pads: [
        pad("s2-r1", "Por que a soma $d_1 + d_2$ é igual ao eixo maior $2a$?", "A observação \"soma constante\" é dada sem mostrar que o valor é $2a$.", {
          anchor: "s2-f",
          elements: [
            T("s2-r1-q", "Queremos mostrar: a constante da elipse é o eixo maior, $d_1 + d_2 = 2a$."),
            LIST("s2-r1-j", [
              "construção do jardineiro: um barbante de comprimento $L$ preso nos dois focos, esticado por um lápis — o lápis desenha a elipse, e $d_1 + d_2 = L$ o tempo todo",
              "no vértice da direita: $d_1 = a - c$ e $d_2 = a + c$",
            ], "number"),
            DER("s2-r1-d", [
              ["d_1 + d_2 = (a - c) + (a + c)", "none", "medindo no vértice"],
              ["d_1 + d_2 = 2a", "therefore", "vale para todo ponto da curva", "result"],
              ["e = \\dfrac{c}{a}", "none", "$c = 0$: os focos coincidem, circunferência", "intermediate"],
            ]),
          ],
          say: [
            ["Como a soma é a mesma para todos os pontos, basta calculá-la num ponto fácil.", ["s2-r1-q"]],
            ["Pense no jardineiro que desenha um canteiro: crava duas estacas, os focos, amarra um barbante nelas e corre um graveto mantendo o barbante esticado. O comprimento do barbante é a soma das distâncias, e ele não muda. No vértice da direita, a distância ao foco mais perto é $a - c$ e ao mais longe é $a + c$.", ["s2-r1-j"]],
            ["Somando, o $c$ se cancela: dá $2a$, o eixo maior. E a excentricidade compara a distância do centro ao foco com o semieixo: se os focos se juntam no centro, $c = 0$ e temos uma circunferência.", ["s2-r1-d"]],
          ],
        }),
      ],
    }),

    step("s3", "concepts", "2ª lei: a lei das áreas", "Enunciar a 2ª lei e tirar a consequência para a velocidade.", [
      NOTE("s3-l", "definition", "2ª lei de Kepler (lei das áreas)", "A linha que une o Sol a um planeta varre áreas iguais em tempos iguais — a velocidade areolar é constante."),
      ROWW("s3-row", [
        [1.5, [
          DIAG("s3-f", [-3.6, 3.6], [-2.4, 2.4], [
            elipse(A, B),
            poly([SOL, ...arcoElipse(A, B, -38, 38, 10)], "intermediate", "intermediate", "$A_1$"),
            poly([SOL, ...arcoElipse(A, B, 168, 192, 8)], "purple", "purple", "$A_2$"),
            { kind: "body", shape: "ball", at: SOL, size: 0.18, ink: "variable", label: "" },
            lbl([3.2, 0], "P", "ink", "left", "sm"),
            lbl([-3.2, 0], "A", "ink", "right", "sm"),
          ], "md", "$A_1 = A_2$ em tempos iguais $t_1 = t_2$"),
        ]],
        [1, [
          EQ("s3-va", "v_A = \\dfrac{\\Delta A}{\\Delta t} = \\dfrac{A_1}{t_1} = \\dfrac{A_2}{t_2} = \\text{constante}", "result", "md"),
          NOTE("s3-c", "remember", "Consequência", "A velocidade orbital NÃO é constante: máxima no periélio (P), mínima no afélio (A)."),
        ]],
      ]),
    ], [
      ["Segunda lei, a das áreas: o segmento que liga o Sol ao planeta varre áreas iguais em intervalos de tempo iguais. Dizemos que a velocidade areolar — a área varrida por unidade de tempo — é constante.", ["s3-l"]],
      ["Veja as duas regiões. Perto do Sol, no periélio P, a área é curta e larga; longe, no afélio A, é comprida e fina. As duas têm a mesma área e foram varridas no mesmo tempo.", ["s3-f"]],
      ["Escrevendo: $v_A = \\Delta A/\\Delta t$, e $A_1/t_1 = A_2/t_2$. Agora olhe o arco de cada região: perto do Sol ele é muito maior. Mesmo tempo, arco maior: o planeta anda mais depressa. A velocidade orbital não é constante — é máxima no periélio e mínima no afélio.", ["s3-va", "s3-c"]],
    ], {
      newPage: true,
      questions: [["O planeta acelera quando se aproxima do Sol?", "Sim: do afélio para o periélio o movimento é acelerado, e do periélio para o afélio, retardado. A atração do Sol puxa um pouco \"para a frente\" na ida e \"para trás\" na volta."]],
      pads: [
        pad("s3-r1", "Quantas vezes mais rápido no periélio?", "A consequência é qualitativa; o rascunho a transforma numa relação de cálculo usada no exemplo.", {
          anchor: "s3-c",
          elements: [
            T("s3-r1-q", "Queremos mostrar: no periélio e no afélio, $v_P\\,d_P = v_A\\,d_A$."),
            DIAG("s3-r1-f", [-0.4, 5.2], [-0.6, 2.0], [
              pt([0, 0], "variable", "Sol"),
              sg([0, 0], [4.6, 0], "gray", "none", "$d$", false, "thin"),
              vc([4.6, 0], [4.6, 1.4], "red", "$v\\,\\Delta t$"),
              poly([[0, 0], [4.6, 0], [4.6, 1.4]], "intermediate", "intermediate"),
            ], "md", "num intervalo curto, a área varrida é um triângulo fino"),
            DER("s3-r1-d", [
              ["\\Delta A \\approx \\tfrac{1}{2}\\,d \\cdot v\\,\\Delta t", "none", "base $d$, altura $v\\,\\Delta t$ (velocidade ⟂ raio)"],
              ["\\dfrac{\\Delta A}{\\Delta t} = \\tfrac{1}{2}\\,d\\,v = \\text{constante}", "implies", "2ª lei"],
              ["v_P\\,d_P = v_A\\,d_A \\;\\Rightarrow\\; \\dfrac{v_P}{v_A} = \\dfrac{d_A}{d_P}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Dá para ir além do \"mais rápido\" e dizer QUANTO mais rápido.", ["s3-r1-q"]],
            ["No periélio e no afélio, a velocidade é perpendicular à linha Sol–planeta. Num intervalo curto, o planeta anda $v\\,\\Delta t$, e a área varrida é praticamente um triângulo de base $d$ e altura $v\\,\\Delta t$.", ["s3-r1-f"]],
            ["Área: metade de $d$ vezes $v\\,\\Delta t$. Dividindo pelo tempo, a velocidade areolar é $\\tfrac{1}{2} d v$, constante. Igualando no periélio e no afélio, $v_P d_P = v_A d_A$: a velocidade é inversamente proporcional à distância. Se o afélio é sete vezes mais longe, o planeta é sete vezes mais lento lá.", ["s3-r1-d"]],
          ],
        }),
      ],
    }),

    step("s4", "concepts", "3ª lei: a lei dos períodos", "Enunciar a 3ª lei e identificar o semieixo maior.", [
      NOTE("s4-l", "definition", "3ª lei de Kepler (lei dos períodos)", "A razão entre o quadrado do período e o cubo do semieixo maior da órbita é a mesma para todos os planetas."),
      EQ("s4-eq", "\\dfrac{T^2}{a^3} = \\text{constante}", "result", "xl"),
      ROWW("s4-row", [
        [1, [
          DIAG("s4-c", [-1.8, 1.8], [-1.8, 1.8], [
            circ([0, 0], 1.4, "gray"),
            { kind: "body", shape: "ball", at: [0, 0], size: 0.16, ink: "variable", label: "" },
            sg([0, 0], [1.4, 0], "data", "none", "$R$"),
          ], "md", "órbita circular: $a = R$"),
        ]],
        [1.6, [
          DIAG("s4-e", [-3.6, 3.6], [-2.4, 2.4], [
            elipse(A, B),
            { kind: "body", shape: "ball", at: SOL, size: 0.16, ink: "variable", label: "" },
            sg([C, -0.25], [A, -0.25], "data", "both", "$d_P$", false, "thin"),
            sg([-A, -0.25], [C, -0.25], "red", "both", "$d_A$", false, "thin"),
          ], "md", "órbita elíptica: $a = \\dfrac{d_P + d_A}{2}$"),
        ]],
      ]),
      TAB("s4-t", ["planeta", "$a$ (UA)", "$T$ (anos)", "$T^2/a^3$"], [
        ["Mercúrio", "$0{,}387$", "$0{,}241$", "$1{,}00$"],
        ["Terra", "$1$", "$1$", "$1$"],
        ["Marte", "$1{,}52$", "$1{,}88$", "$1{,}00$"],
        ["Júpiter", "$5{,}20$", "$11{,}9$", "$1{,}00$"],
      ], "em UA e anos, a constante do Sol vale 1"),
    ], [
      ["Terceira lei, a dos períodos: o quadrado do período dividido pelo cubo do semieixo maior dá o mesmo número para todos os planetas.", ["s4-l", "s4-eq"]],
      ["Quem é $a$? Na órbita circular, é o próprio raio. Na elíptica, é o semieixo maior — a média entre a menor distância ao Sol, no periélio, e a maior, no afélio: $(d_P + d_A)/2$.", ["s4-c", "s4-e"]],
      ["Os dados confirmam. Medindo distâncias em unidades astronômicas — a distância média Terra–Sol, uns 150 milhões de quilômetros — e tempos em anos, a razão dá 1 para a Terra... e 1 para Mercúrio, Marte e Júpiter. Foi essa regularidade que Kepler achou em 1619.", ["s4-t"]],
    ], {
      newPage: true,
      notes: "A constante depende só da massa do corpo central (aula de Gravitação: $T^2/a^3 = 4\\pi^2/GM$). Satélites da Terra obedecem à 3ª lei com outra constante.",
      pads: [
        pad("s4-r1", "Por que $a = \\dfrac{d_P + d_A}{2}$?", "A expressão do semieixo maior é usada no exemplo sem justificativa.", {
          anchor: "s4-e",
          elements: [
            DER("s4-r1-d", [
              ["d_P + d_A = \\text{eixo maior} = 2a", "none", "o Sol está entre o periélio e o afélio"],
              ["a = \\dfrac{d_P + d_A}{2}", "therefore", "", "result"],
              ["d_P = a - c, \\quad d_A = a + c", "none", "o foco está a $c$ do centro", "intermediate"],
            ]),
            T("s4-r1-c", "Conferindo com a Terra: $d_P = 147$ e $d_A = 152$ milhões de km $\\Rightarrow a \\approx 149{,}5$ milhões de km $\\approx 1\\,\\text{UA}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["O periélio e o afélio ficam nas duas pontas do eixo maior, com o Sol entre eles. Então a distância do periélio mais a do afélio é o eixo maior inteiro, $2a$. Dividindo por dois, o semieixo é a média das duas distâncias.", ["s4-r1-d"]],
            ["Conferindo com a Terra: 147 milhões de quilômetros no começo de janeiro, 152 no começo de julho. A média, 149,5 — a unidade astronômica.", ["s4-r1-c"]],
          ],
        }),
      ],
    }),

    step("s5", "solution", "Item (a): o ano de um planeta a 4 UA", "Aplicar a 3ª lei comparando o planeta com a Terra.", [
      ROWW("s5-row", [
        [1, [
          DIAG("s5-f", [-4.6, 4.6], [-4.6, 4.6], [
            circ([0, 0], 1, "data"),
            circ([0, 0], 4, "intermediate"),
            { kind: "body", shape: "ball", at: [0, 0], size: 0.25, ink: "variable", label: "" },
            pt([0.71, 0.71], "data", "T"),
            pt([3.46, 2.0], "intermediate", "P"),
            sg([0, 0], [0.71, -0.71], "data", "none", "$1\\,\\text{UA}$", false, "thin"),
            sg([0, 0], [2.83, -2.83], "intermediate", "none", "$4\\,\\text{UA}$", false, "thin"),
          ], "sm", "Terra (T) e planeta (P), órbitas quase circulares"),
        ]],
        [1.5, [
          DER("s5-d", [
            ["\\dfrac{T_T^2}{R_T^3} = \\dfrac{T_P^2}{R_P^3}", "none", "mesma constante para os dois", "data"],
            ["\\dfrac{(1\\,\\text{ano})^2}{(1\\,\\text{UA})^3} = \\dfrac{T_P^2}{(4\\,\\text{UA})^3}", "therefore", "", "data"],
            ["T_P^2 = 4^3 = (2^2)^3 = 2^6", "implies", "em anos e UA"],
            ["T_P = \\sqrt{2^6} = 2^3 = 8", "implies", "", "intermediate"],
          ]),
          RES("s5-r", "Item (a)", "T_P = 8 \\text{ anos terrestres}"),
        ]],
      ]),
    ], [
      ["Item (a), o exemplo clássico. Um planeta a 4 UA do Sol. A Terra e ele giram em torno do mesmo Sol, então a razão $T^2/R^3$ é a mesma para os dois.", ["s5-f"]],
      ["Do lado da Terra: 1 ano ao quadrado sobre 1 UA ao cubo. Do lado do planeta: $T_P^2$ sobre 4 ao cubo. Usando anos e UA, a conta fica limpa: $T_P^2 = 4^3 = 64$. Para tirar a raiz com elegância, escrevo $4$ como $2^2$: $4^3 = 2^6$, e a raiz de $2^6$ é $2^3$.", ["s5-d"]],
      ["O ano nesse planeta dura 8 anos terrestres. Repare: a distância quadruplicou, mas o período ficou oito vezes maior — o caminho é quatro vezes mais longo e o planeta ainda anda mais devagar.", ["s5-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s5-r1", "Por que $\\sqrt{2^6} = 2^3$?", "A raiz é feita com propriedades de potência.", {
          anchor: "s5-d",
          elements: [
            DER("s5-r1-d", [
              ["\\sqrt{x} = x^{1/2}", "none", "raiz quadrada como expoente"],
              ["\\sqrt{2^6} = (2^6)^{1/2} = 2^{6 \\cdot \\frac{1}{2}} = 2^3", "implies", "potência de potência: multiplica"],
              ["2^3 = 8 \\quad (8^2 = 64 \\;\\checkmark)", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Raiz quadrada é o mesmo que elevar a meio. Potência de potência, multiplico os expoentes: seis vezes meio, três. $2^3 = 8$. E conferindo: 8 ao quadrado é 64, que é $4^3$.", ["s5-r1-d"]],
          ],
        }),
      ],
    }),

    step("s6", "solution", "Itens (b) e (c): o cometa", "Usar o semieixo maior na 3ª lei e a lei das áreas no periélio e no afélio.", [
      DIAG("s6-f", [-4.4, 4.8], [-3.0, 3.0], [
        poly(arcoElipse(4, Math.sqrt(7), 0, 360, 64, 0).slice(0, 64), "gray"),
        { kind: "body", shape: "ball", at: [3, 0], size: 0.2, ink: "variable", label: "Sol" },
        pt([4, 0], "data", "P"),
        pt([-4, 0], "red", "A"),
        sg([3, -0.35], [4, -0.35], "data", "both", "$1$", false, "thin"),
        sg([-4, -0.35], [3, -0.35], "red", "both", "$7\\,\\text{UA}$", false, "thin"),
        vc([4, 0], [4, 1.75], "data", "$v_P$"),
        vc([-4, 0], [-4, -0.25], "red", "$v_A$"),
      ], "md", "periélio a 1 UA, afélio a 7 UA (fora de escala na vertical)"),
      DER("s6-d", [
        ["a = \\dfrac{d_P + d_A}{2} = \\dfrac{1 + 7}{2} = 4\\,\\text{UA}", "none", "semieixo maior", "data"],
        ["T^2 = a^3 = 4^3 \\;\\Rightarrow\\; T = 8 \\text{ anos}", "implies", "mesmo $a$ do item (a)", "intermediate"],
        ["v_P\\,d_P = v_A\\,d_A \\;\\Rightarrow\\; \\dfrac{v_P}{v_A} = \\dfrac{7}{1} = 7", "none", "lei das áreas", "intermediate"],
      ]),
      RES("s6-r", "Itens (b) e (c)", "a = 4\\,\\text{UA},\\; T = 8 \\text{ anos};\\quad v_P = 7\\,v_A"),
    ], [
      ["Itens (b) e (c). O cometa chega a 1 UA do Sol e se afasta até 7. Na 3ª lei não entra nem uma nem outra distância: entra o semieixo maior, a média, 4 UA.", ["s6-f"]],
      ["Semieixo 4 UA: o mesmo do planeta do item (a)! Então o período é o mesmo, 8 anos. A 3ª lei só enxerga o tamanho da órbita, não o seu formato. E pela lei das áreas, velocidade vezes distância é igual no periélio e no afélio: o cometa é sete vezes mais rápido passando perto do Sol.", ["s6-d"]],
      ["Resumindo: semieixo de 4 UA, período de 8 anos, e no periélio ele anda 7 vezes mais depressa que no afélio.", ["s6-r"]],
    ], {
      questions: [["Qual é a excentricidade dessa órbita?", "O foco está a $c = a - d_P = 3\\,\\text{UA}$ do centro: $e = c/a = 3/4 = 0{,}75$ — bem achatada, como a de muitos cometas."]],
    }),

    step("s7", "verification", "O cometa Halley confere", "Testar a 3ª lei com dados reais e resumir as três leis.", [
      DER("s7-d", [
        ["a_{\\text{Halley}} \\approx 17{,}8\\,\\text{UA}", "none", "periélio 0,59 UA; afélio 35 UA", "data"],
        ["T = a^{3/2} = \\sqrt{17{,}8^3} \\approx \\sqrt{5\\,640} \\approx 75 \\text{ anos}", "implies", "", "intermediate"],
        ["\\text{observado: retorno a cada } 75 \\text{ a } 76 \\text{ anos} \\;\\checkmark", "therefore", "passagens em 1910 e 1986; próxima em 2061", "result"],
      ]),
      LIST("s7-sum", [
        "1ª lei: órbitas elípticas, com o Sol num dos focos",
        "2ª lei: áreas iguais em tempos iguais — mais rápido no periélio ($v_P d_P = v_A d_A$)",
        "3ª lei: $T^2/a^3$ igual para todos os planetas; $a = (d_P + d_A)/2$",
      ], "check", "variable"),
    ], [
      ["Verificação com um astro de verdade. O cometa Halley tem semieixo maior de cerca de 17,8 UA. Pela 3ª lei, o período é 17,8 elevado a três meios: cerca de 75 anos. E é isso que se observa: ele passou em 1910, em 1986, e volta em 2061.", ["s7-d"]],
      ["Resumo das três leis: as órbitas são elipses com o Sol num foco; a linha Sol–planeta varre áreas iguais em tempos iguais, por isso o planeta corre mais perto do Sol; e $T^2/a^3$ é o mesmo para todos os planetas, com $a$ igual à média entre periélio e afélio.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "orbit",
    title: "A 3ª lei de Kepler com satélites da Terra",
    goal: "Ver que T²/r³ é constante para tudo o que gira em torno do mesmo corpo, e reproduzir o par \"raio ×4, período ×8\" do exemplo.",
    params: [{ key: "r", value: 42.2 }],
    experiments: [
      { id: "e1", title: "O satélite geoestacionário", instruction: "Órbita de raio 42,2 mil km.", params: [{ key: "r", value: 42.2 }], question: "Qual o período? E a constante T²/r³?", answer: "24 h — por isso ele parece parado no céu. Anote a constante: ela vai se repetir em todos os experimentos." },
      { id: "e2", title: "Um quarto do raio", instruction: "Agora 10,55 mil km: um quarto do raio do geoestacionário.", params: [{ key: "r", value: 10.55 }], question: "Pelo exemplo da aula (4 UA → 8 anos), qual deve ser o período?", answer: "Raio dividido por 4, período dividido por 8: 3 h. E T²/r³ não mudou." },
      { id: "e3", title: "A Estação Espacial", instruction: "Órbita baixa, raio de 6,8 mil km.", params: [{ key: "r", value: 6.8 }], question: "Quanto tempo leva uma volta?", answer: "Cerca de 93 minutos, com a mesma constante T²/r³ — a 3ª lei vale para tudo o que gira em torno da Terra." },
      { id: "e4", title: "A Lua", instruction: "Raio de 384 mil km.", params: [{ key: "r", value: 384 }], question: "A Lua está a cerca de 9,1 vezes o raio do geoestacionário. Quanto deve durar o seu período?", answer: "9,1^1,5 ≈ 27,5 vezes 24 h ≈ 27 dias — o mês sideral." },
    ],
    studentQuestions: [
      { question: "Por que a constante aqui não é 1, como para os planetas em UA e anos?", answer: "Porque o corpo central é a Terra, não o Sol: a constante $T^2/r^3 = 4\\pi^2/GM$ depende da massa central." },
      { question: "E se a órbita for elíptica?", answer: "Troque o raio pelo semieixo maior: $a = (d_P + d_A)/2$. O período é o mesmo de uma órbita circular com $r = a$." },
    ],
  },
};
