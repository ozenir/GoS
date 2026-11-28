/**
 * Física · 1º ano EM — Aula 3: movimento uniformemente variado (MUV).
 * Aceleração, v = v0 + at, função horária pela área do gráfico v×t,
 * equação de Torricelli e distância de frenagem.
 * BNCC: EM13CNT204 e EM13CNT301; tema transversal: segurança no trânsito.
 */
import type { LessonContentInput } from "@qi/shared";
import { axes, block, DER, DIAG, EQ, GRAPH, lbl, LIST, NOTE, pad, poly, rect, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_MUV: LessonContentInput = {
  plan: {
    title: "MUV: aceleração, funções horárias e Torricelli",
    statement:
      "Um carro trafega a $72\\,\\text{km/h}$ quando o motorista aciona os freios. Com desaceleração constante, o carro para em $4{,}0\\,\\text{s}$. (a) Qual é a aceleração do carro? (b) Que distância ele percorre durante a frenagem? (c) Confirme o resultado do item (b) pela equação de Torricelli.",
    subject: "Física",
    topic: "Cinemática — movimento uniformemente variado e distância de frenagem",
    subtopics: ["Aceleração média", "Função da velocidade", "Área sob o gráfico v×t", "Função horária do MUV", "Equação de Torricelli", "Movimento retardado"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Deduzir as funções do MUV a partir da definição de aceleração e da área sob o gráfico v×t, obter a equação de Torricelli e aplicá-las à frenagem de um veículo (BNCC EM13CNT204).",
    prerequisites: ["Movimento uniforme", "Área de retângulo, triângulo e trapézio", "Conversão km/h ↔ m/s", "Produtos notáveis"],
    finalAnswer: "(a) $a = -5{,}0\\,\\text{m/s}^2$. (b) $\\Delta s = 40\\,\\text{m}$. (c) $0 = 20^2 + 2(-5)\\Delta s \\Rightarrow \\Delta s = 40\\,\\text{m}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Usar $72$ diretamente nas fórmulas com o tempo em segundos.",
        why: "As unidades são misturadas: km/h com s.",
        correction: "Antes de tudo, $72\\,\\text{km/h} \\div 3{,}6 = 20\\,\\text{m/s}$. Todas as grandezas no SI.",
        stepId: "s1",
      },
      {
        mistake: "Escrever $a = +5\\,\\text{m/s}^2$ para um carro que freia.",
        why: "O aluno pensa no \"tamanho\" da desaceleração e esquece o sinal.",
        correction: "$a = \\Delta v / \\Delta t = (0 - 20)/4 = -5\\,\\text{m/s}^2$: aceleração com sinal oposto ao da velocidade significa movimento retardado.",
        stepId: "s3",
      },
      {
        mistake: "Calcular a distância como $\\Delta s = v_0 \\cdot t = 80\\,\\text{m}$.",
        why: "Usa a fórmula do MU, como se a velocidade fosse constante.",
        correction: "A velocidade cai de $20$ a $0$: a área sob o gráfico é um triângulo, $\\frac{20 \\cdot 4}{2} = 40\\,\\text{m}$. Equivalente: $\\Delta s = v_0 t + \\frac{a t^2}{2}$.",
        stepId: "s5",
      },
    ],
    siblingProblem: {
      statement:
        "Uma moto parte do repouso e, com aceleração constante, atinge $30\\,\\text{m/s}$ em $6{,}0\\,\\text{s}$. (a) Qual é a aceleração? (b) Que distância ela percorre nesse intervalo? (c) Confira (b) com a equação de Torricelli.",
      data: ["$v_0 = 0$", "$v = 30\\,\\text{m/s}$", "$t = 6{,}0\\,\\text{s}$"],
      hint: "Desta vez o movimento é acelerado: $a$ tem o mesmo sinal de $v$. A área sob o gráfico $v \\times t$ é um triângulo.",
      answer: "(a) $a = 30/6 = 5{,}0\\,\\text{m/s}^2$. (b) $\\Delta s = \\frac{5 \\cdot 6^2}{2} = 90\\,\\text{m}$. (c) $30^2 = 0 + 2 \\cdot 5 \\cdot \\Delta s \\Rightarrow \\Delta s = 90\\,\\text{m}$.",
    },
  },
  steps: [
    step("s1", "introduction", "Quando a velocidade muda", "Organizar os dados da frenagem no SI.", [
      T("s1-t", "Movimento uniformemente variado", "title"),
      ROW("s1-row",
        [DIAG("s1-fig", [-1, 13], [-1.6, 3.6], [
          sg([-0.5, 0], [12.5, 0], "ink", "end"),
          lbl([12.5, -0.3], "$s$", "ink", "below", "sm"),
          block([1.2, 0.75], 0.7, "data", ""),
          vc([2.3, 2.2], [6.5, 2.2], "data", "$\\vec v$"),
          vc([6.3, 1.3], [3.8, 1.3], "red", "$\\vec a$"),
          sg([10.5, -0.2], [10.5, 2.4], "gray", "none", "", true, "thin"),
          lbl([10.5, 2.6], "para aqui", "gray", "above", "sm"),
        ], "lg", "velocidade para a frente, aceleração para trás")],
        [LIST("s1-dados", [
          "$v_0 = 72\\,\\text{km/h} = 20\\,\\text{m/s}$",
          "$v = 0$ (o carro para)",
          "$t = 4{,}0\\,\\text{s}$",
          "incógnitas: $a$ e $\\Delta s$",
        ], "bullet", "data")],
      ),
    ], [
      ["Na aula passada a velocidade era constante. Hoje ela vai mudar: um carro freando. Esse tipo de movimento, em que a velocidade muda sempre no mesmo ritmo, chama-se movimento uniformemente variado, o MUV.", ["s1-t"]],
      ["No desenho, a velocidade aponta para a frente — o carro continua andando para a frente enquanto freia. Mas a aceleração aponta para trás: é ela que vai diminuindo a velocidade até o carro parar.", ["s1-fig"]],
      ["Os dados, já no Sistema Internacional: $72\\,\\text{km/h}$ dividido por $3{,}6$ dá $20\\,\\text{m/s}$. Velocidade final zero, porque o carro para. Tempo de quatro segundos. Queremos a aceleração e a distância de frenagem.", ["s1-dados"]],
    ], {
      notes: "Explore o contexto: a distância de frenagem é tema de educação para o trânsito. No fim da aula aparece que ela cresce com o quadrado da velocidade.",
      questions: [["Se o carro está freando, ele está acelerando?", "Em Física, sim: acelerar é mudar a velocidade, para mais ou para menos. Freando, a aceleração tem sentido oposto ao da velocidade (movimento retardado)."]],
    }),
    step("s2", "concepts", "Aceleração e a função da velocidade", "Definir aceleração e deduzir v = v₀ + at.", [
      NOTE("s2-def", "definition", "Aceleração média", "$a = \\dfrac{\\Delta v}{\\Delta t}$ — quanto a velocidade muda por unidade de tempo. Unidade: $\\dfrac{\\text{m/s}}{\\text{s}} = \\text{m/s}^2$."),
      DER("s2-der", [
        ["a = \\dfrac{v - v_0}{t - 0}", "none", "MUV: $a$ é a mesma em qualquer intervalo"],
        ["v = v_0 + a\\,t", "implies", "multipliquei por $t$ e somei $v_0$", "result"],
      ], "vertical", "lg"),
      NOTE("s2-n", "remember", "Sinais", "$a$ e $v$ com o mesmo sinal: movimento acelerado. Sinais opostos: movimento retardado (freando)."),
    ], [
      ["Aceleração é para a velocidade o que a velocidade é para a posição: quanto a velocidade muda a cada segundo. Por isso a unidade é metro por segundo, por segundo — metro por segundo ao quadrado.", ["s2-def"]],
      ["No MUV, a aceleração é constante. Então vale o mesmo raciocínio da aula passada: pego o intervalo de zero até $t$, $a = (v - v_0)/t$, multiplico por $t$ e somo $v_0$. A velocidade em cada instante é $v = v_0 + at$. É uma função do 1º grau: o gráfico de $v$ contra $t$ é uma reta.", ["s2-der"]],
      ["E o sinal conta a história: aceleração com o mesmo sinal da velocidade, o móvel fica mais rápido; com sinal oposto, ele está freando.", ["s2-n"]],
    ], {
      questions: [["O que significa $1\\,\\text{m/s}^2$?", "Que a velocidade muda $1\\,\\text{m/s}$ a cada segundo. Por exemplo, de $0$ para $1$, $2$, $3\\,\\text{m/s}$ ao fim de cada segundo."]],
    }),
    step("s3", "solution", "Item (a): a aceleração", "Calcular a aceleração e interpretar o sinal.", [
      T("s3-s", "(a) Aceleração", "subtitle"),
      DER("s3-d", [
        ["a = \\dfrac{v - v_0}{t} = \\dfrac{0 - 20}{4{,}0}", "none", "substituindo os dados", "data"],
        ["a = -5{,}0\\,\\text{m/s}^2", "implies", "", "intermediate"],
      ]),
      TAB("s3-tab", ["$t$ (s)", "$0$", "$1$", "$2$", "$3$", "$4$"], [["$v$ (m/s)", "$20$", "$15$", "$10$", "$5$", "$0$"]], "$v = 20 - 5t$: perde $5\\,\\text{m/s}$ a cada segundo", 0),
      RES("s3-r", "Item (a)", "a = -5{,}0\\,\\text{m/s}^2"),
    ], [
      ["Item (a): a definição de aceleração.", ["s3-s"]],
      ["A velocidade foi de $20$ para zero em quatro segundos: variação de $-20$, dividida por $4$, dá $-5$ metros por segundo ao quadrado. O sinal de menos é a frenagem: aceleração contrária à velocidade.", ["s3-d"]],
      ["O que esse número quer dizer: a cada segundo, o carro perde $5\\,\\text{m/s}$. Vinte, quinze, dez, cinco, zero. Quatro segundos e ele para.", ["s3-tab"]],
      ["Resposta do item (a): $-5{,}0\\,\\text{m/s}^2$.", ["s3-r"]],
    ]),
    step("s4", "development", "A posição no MUV: a área do gráfico", "Deduzir a função horária do MUV pela área sob o gráfico v × t.", [
      ROW("s4-row",
        [DIAG("s4-fig", [-0.7, 4.6], [-0.7, 3.1], [
          axes([0, 0], 4.2, 2.8, "$t$", "$v$"),
          poly([[0, 0], [0, 1], [3, 1], [3, 0]], "data", "highlight", "$v_0\\,t$"),
          poly([[0, 1], [3, 2.2], [3, 1]], "intermediate", "none", ""),
          lbl([2.15, 1.38], "$\\tfrac{1}{2}at^2$", "intermediate", "center", "sm"),
          sg([0, 1], [3.6, 2.44], "variable", "none", "", false, "bold"),
          lbl([-0.08, 1], "$v_0$", "data", "left", "sm"),
          lbl([3.08, 2.2], "$v$", "variable", "right", "sm"),
          lbl([3, -0.08], "$t$", "ink", "below", "sm"),
          sg([3.25, 1], [3.25, 2.2], "red", "both", "$at$", false, "thin"),
        ], "md", "área sob $v \\times t$ = deslocamento")],
        [DER("s4-der", [
          ["\\Delta s = \\text{retângulo} + \\text{triângulo}", "none", "dividi a região em duas"],
          ["\\Delta s = v_0\\,t + \\dfrac{t \\cdot a t}{2}", "implies", "triângulo: base $t$, altura $v - v_0 = at$"],
          ["s = s_0 + v_0\\,t + \\dfrac{a\\,t^2}{2}", "implies", "", "result"],
        ])],
      ),
    ], [
      ["Para achar a posição, uso a ideia da aula passada: a área sob o gráfico da velocidade é o deslocamento. No MUV o gráfico é uma reta inclinada, começando em $v_0$. A região até o instante $t$ é um trapézio — e eu divido em duas partes: um retângulo de altura $v_0$ e um triângulo em cima dele.", ["s4-fig"]],
      ["O retângulo tem área $v_0 t$ — é o que o carro andaria se a velocidade não mudasse. O triângulo tem base $t$ e altura igual ao quanto a velocidade mudou, que é $at$; área $t \\cdot at/2$, ou $at^2/2$. Somando: $\\Delta s = v_0 t + at^2/2$. Essa é a função horária do MUV — e repare que nós a deduzimos, não decoramos.", ["s4-der"]],
    ], {
      newPage: true,
      notes: "Se a turma estranhar o triângulo \"em cima\" quando $a < 0$: a área do triângulo entra negativa (a reta desce), e a fórmula continua valendo.",
      pads: [
        pad("s4-r1", "Por que a área continua sendo o deslocamento quando a velocidade muda?", "No MU a área era um retângulo; aqui a etapa usa a mesma propriedade para uma velocidade variável sem justificar.", {
          anchor: "s4-fig",
          elements: [
            T("s4-r1-q", "Queremos mostrar: mesmo com $v$ variando, $\\Delta s$ = área sob o gráfico $v \\times t$."),
            DIAG("s4-r1-f", [-0.5, 4.0], [-0.6, 2.6], [
              axes([0, 0], 3.7, 2.4, "$t$", "$v$"),
              rect([0, 0], [0.5, 1.0], "gray", "highlight"),
              rect([0.5, 0], [1.0, 1.2], "gray", "highlight"),
              rect([1.0, 0], [1.5, 1.4], "gray", "highlight"),
              rect([1.5, 0], [2.0, 1.6], "gray", "highlight"),
              rect([2.0, 0], [2.5, 1.8], "gray", "highlight"),
              rect([2.5, 0], [3.0, 2.0], "gray", "highlight"),
              sg([0, 1.0], [3.0, 2.2], "variable", "none", "", false, "bold"),
            ], "md", "fatias de duração $\\Delta t$"),
            DER("s4-r1-d", [
              ["\\text{em cada fatia: } \\Delta s_i \\approx v_i\\,\\Delta t", "none", "fatia curta: $v$ quase constante (MU)"],
              ["\\Delta s \\approx \\sum v_i\\,\\Delta t = \\text{soma dos retângulos}", "implies", "somei as fatias"],
              ["\\Delta t \\to 0:\\; \\Delta s = \\text{área sob o gráfico}", "therefore", "os degraus somem", "result"],
            ]),
            TAB("s4-r1-t", ["fatias", "soma dos retângulos", "erro"], [
              ["$6$ ($\\Delta t = 0{,}5$)", "$4{,}5$", "$0{,}3$"],
              ["$60$ ($\\Delta t = 0{,}05$)", "$4{,}77$", "$0{,}03$"],
              ["área exata do trapézio", "$4{,}8$", "$0$"],
            ], "conferência numérica para o gráfico desenhado", 2),
          ],
          say: [
            ["No movimento uniforme, a área era um retângulo e a conta saía direta. Agora a velocidade muda o tempo todo. Por que a área ainda daria o deslocamento?", ["s4-r1-q"]],
            ["O truque é fatiar o tempo. Divido o intervalo em pedaços curtos. Em cada pedaço, a velocidade quase não muda, então ali o movimento é praticamente uniforme — e o deslocamento daquele pedaço é a área de um retângulo fino.", ["s4-r1-f"]],
            ["Somando os retângulos, tenho o deslocamento total aproximado. A diferença para a área de verdade são só aqueles degrauzinhos acima da escada. Quanto mais finas as fatias, menores os degraus — e, no limite, a soma vira exatamente a área sob a reta.", ["s4-r1-d"]],
            ["Os números mostram isso acontecendo: com seis fatias, a soma dá $4{,}5$; com sessenta, $4{,}77$; e a área do trapézio é $4{,}8$. O erro cai dez vezes quando as fatias ficam dez vezes mais finas. A soma está chegando na área.", ["s4-r1-t"]],
          ],
          questions: [
            ["Isso vale para qualquer gráfico de velocidade, mesmo curvo?", "Vale. O argumento das fatias não usou o formato da reta. Por isso a área sob $v \\times t$ dá o deslocamento em qualquer movimento — é a ideia de integral, que você verá no ensino superior."],
            ["E quando o gráfico fica abaixo do eixo do tempo?", "A velocidade é negativa e a área conta como negativa: o deslocamento é para trás."],
          ],
          subpads: [
            pad("s4-r1a", "De onde vem a área do trapézio?", "A conferência numérica usa a área do trapézio, $\\frac{(B + b)\\,h}{2}$, sem deduzi-la.", {
              anchor: "s4-r1-t",
              elements: [
                DIAG("s4-r1a-f", [-0.8, 5.6], [-0.6, 3.7], [
                  poly([[0, 0], [0, 1], [3, 2.2], [3, 0]], "ink", "highlight", ""),
                  poly([[0, 1], [0, 3.2], [3, 3.2], [3, 2.2]], "gray", "none", "", true, true),
                  lbl([-0.1, 0.5], "$b$", "data", "left", "sm"),
                  lbl([3.1, 1.1], "$B$", "data", "right", "sm"),
                  lbl([-0.1, 2.1], "$B$", "gray", "left", "sm"),
                  lbl([3.1, 2.7], "$b$", "gray", "right", "sm"),
                  lbl([1.5, -0.1], "$h$", "ink", "below", "sm"),
                  lbl([4.4, 2.9], "cópia girada", "gray", "center", "sm"),
                ], "md", "trapézio + cópia girada = retângulo de base $h$ e altura $B + b$"),
                DER("s4-r1a-d", [
                  ["2\\,A = (B + b)\\,h", "none", "duas cópias encaixadas = retângulo"],
                  ["A = \\dfrac{(B + b)\\,h}{2}", "implies", "", "result"],
                  ["\\text{no MUV: } \\Delta s = \\dfrac{(v_0 + v)\\,t}{2}", "implies", "bases $v_0$ e $v$, altura $t$", "intermediate"],
                ]),
              ],
              say: [
                ["Pegue o trapézio e uma cópia dele girada de cabeça para baixo, encaixada por cima. Do lado esquerdo, empilham-se a base menor e a base maior; do lado direito, a maior e a menor. As duas peças formam um retângulo cuja altura é $B + b$ e cuja largura é a altura $h$ do trapézio.", ["s4-r1a-f"]],
                ["Então duas áreas de trapézio valem $(B + b) \\cdot h$, e uma vale a metade. No gráfico da velocidade, as bases são $v_0$ e $v$ e a altura é o tempo: $\\Delta s = \\frac{(v_0 + v)t}{2}$ — que é a velocidade média vezes o tempo.", ["s4-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s5", "solution", "Item (b): a distância de frenagem", "Aplicar a função horária do MUV.", [
      T("s5-s", "(b) Distância de frenagem", "subtitle"),
      DER("s5-d", [
        ["\\Delta s = v_0\\,t + \\dfrac{a\\,t^2}{2}", "none", ""],
        ["\\Delta s = 20 \\cdot 4 + \\dfrac{(-5)\\cdot 4^2}{2}", "implies", "substituí os dados", "data"],
        ["\\Delta s = 80 - 40", "implies", "$\\frac{-5 \\cdot 16}{2} = -40$"],
      ]),
      ROW("s5-row",
        [GRAPH("s5-g", { x: [0, 4.8], y: [0, 24], xLabel: "$t$ (s)", yLabel: "$v$ (m/s)", aspect: "wide", width: "md",
          fns: [{ expr: "20 - 5*x", ink: "variable", domain: [0, 4] }],
          pts: [{ x: 0, y: 20, label: "$20$", ink: "data" }, { x: 4, y: 0, label: "$4$", ink: "data" }] })],
        [RES("s5-r", "Item (b)", "\\Delta s = 40\\,\\text{m}"), T("s5-tri", "Pelo gráfico: triângulo de base $4$ e altura $20$ → $\\frac{4 \\cdot 20}{2} = 40\\,\\text{m}$ ✓", "note", "intermediate")],
      ),
    ], [
      ["Item (b): a distância percorrida enquanto o carro freia.", ["s5-s"]],
      ["Na função horária, com $v_0 = 20$, $t = 4$ e $a = -5$: o primeiro termo dá $80$ — é o que o carro andaria sem frear. O segundo, $-5$ vezes $16$ sobre $2$, dá $-40$: é o quanto a frenagem \"economiza\". Sobram $40$ metros.", ["s5-d"]],
      ["E dá para ver no gráfico: a velocidade cai em linha reta de $20$ até zero em quatro segundos. A região embaixo é um triângulo de base $4$ e altura $20$: área $40$. Mesmo resultado.", ["s5-g"]],
      ["Resposta do item (b): o carro percorre $40$ metros até parar.", ["s5-r", "s5-tri"]],
    ]),
    step("s6", "development", "Equação de Torricelli", "Eliminar o tempo das funções do MUV.", [
      DER("s6-der", [
        ["t = \\dfrac{v - v_0}{a}", "none", "isolei $t$ em $v = v_0 + at$"],
        ["\\Delta s = v_0\\,\\dfrac{v - v_0}{a} + \\dfrac{a}{2}\\left(\\dfrac{v - v_0}{a}\\right)^2", "implies", "substituí na função horária"],
        ["2a\\,\\Delta s = 2v_0(v - v_0) + (v - v_0)^2", "implies", "multipliquei tudo por $2a$"],
        ["2a\\,\\Delta s = (v - v_0)(v + v_0) = v^2 - v_0^2", "implies", "coloquei $(v - v_0)$ em evidência", "intermediate"],
      ]),
      RES("s6-r", "Equação de Torricelli", "v^2 = v_0^2 + 2\\,a\\,\\Delta s"),
    ], [
      ["Muitas vezes o problema não dá o tempo. Para esses casos, existe uma relação que liga velocidade e deslocamento sem passar pelo tempo: a equação de Torricelli. Vamos construí-la. Primeiro, isolo $t$ na função da velocidade e substituo na função horária.", ["s6-der"]],
      ["Multiplicando tudo por $2a$ para sumir com os denominadores, e colocando $(v - v_0)$ em evidência, aparece o produto da soma pela diferença, que é $v^2 - v_0^2$. Rearranjando: $v^2 = v_0^2 + 2a\\Delta s$.", ["s6-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s6-r1", "Como $2v_0(v - v_0) + (v - v_0)^2$ vira $v^2 - v_0^2$?", "A etapa condensa a fatoração em uma linha.", {
          anchor: "s6-der",
          elements: [
            T("s6-r1-q", "Queremos mostrar: $2v_0(v - v_0) + (v - v_0)^2 = v^2 - v_0^2$."),
            DER("s6-r1-d", [
              ["2v_0(v - v_0) + (v - v_0)^2", "none", "as duas parcelas têm o fator $(v - v_0)$"],
              ["= (v - v_0)\\,[\\,2v_0 + (v - v_0)\\,]", "none", "coloquei $(v - v_0)$ em evidência"],
              ["= (v - v_0)(v + v_0)", "none", "$2v_0 - v_0 = v_0$", "intermediate"],
              ["= v^2 - v_0^2", "none", "produto da soma pela diferença", "result"],
            ]),
            DER("s6-r1-c", [
              ["v = 5,\\; v_0 = 3:\\quad 2\\cdot 3\\cdot 2 + 2^2 = 16", "none", "lado esquerdo", "data"],
              ["5^2 - 3^2 = 25 - 9 = 16 \\;\\checkmark", "none", "lado direito", "intermediate"],
            ]),
          ],
          say: [
            ["Esta passagem foi rápida no quadro; vamos fazer com calma.", ["s6-r1-q"]],
            ["As duas parcelas têm $(v - v_0)$ como fator: a primeira tem ele vezes $2v_0$; a segunda, ele vezes ele mesmo. Coloco em evidência e, dentro do colchete, sobra $2v_0 + v - v_0$, que é $v + v_0$. Fica $(v - v_0)(v + v_0)$ — o produto da soma pela diferença, que vale $v^2 - v_0^2$.", ["s6-r1-d"]],
            ["Teste com números, para não restar dúvida: com $v = 5$ e $v_0 = 3$, o lado esquerdo dá $12 + 4 = 16$ e o direito, $25 - 9 = 16$.", ["s6-r1-c"]],
          ],
          questions: [["Por que não expandir tudo em vez de fatorar?", "Também funciona: $2v_0v - 2v_0^2 + v^2 - 2vv_0 + v_0^2 = v^2 - v_0^2$. A fatoração só é mais curta."]],
          subpads: [
            pad("s6-r1a", "Por que $(a - b)(a + b) = a^2 - b^2$?", "O produto notável é usado sem demonstração.", {
              anchor: "s6-r1-d",
              elements: [
                DER("s6-r1a-d", [
                  ["(a - b)(a + b) = a\\cdot a + a\\cdot b - b\\cdot a - b\\cdot b", "none", "distributiva: cada termo por cada termo"],
                  ["= a^2 + \\cancel{ab} - \\cancel{ab} - b^2 = a^2 - b^2", "none", "$ab$ e $-ba$ se anulam", "result"],
                ]),
                T("s6-r1a-c", "Conta de cabeça: $21 \\times 19 = (20 + 1)(20 - 1) = 400 - 1 = 399$ ✓", "note", "intermediate"),
              ],
              say: [
                ["Multiplico termo a termo: $a$ vezes $a$, $a$ vezes $b$, menos $b$ vezes $a$, menos $b$ vezes $b$. Os termos do meio são iguais e de sinais opostos: se cancelam. Sobra $a^2 - b^2$.", ["s6-r1a-d"]],
                ["Esse produto até ajuda a fazer contas de cabeça: $21$ vezes $19$ é $20$ mais um vezes $20$ menos um, ou seja, $400 - 1 = 399$.", ["s6-r1a-c"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s7", "verification", "Item (c): conferindo com Torricelli", "Confirmar a distância e tirar uma lição de trânsito.", [
      T("s7-s", "(c) Confirmação por Torricelli", "subtitle"),
      DER("s7-d", [
        ["0^2 = 20^2 + 2\\,(-5)\\,\\Delta s", "none", "$v = 0$, $v_0 = 20$, $a = -5$", "data"],
        ["10\\,\\Delta s = 400", "implies", "passei $-10\\,\\Delta s$ para a esquerda"],
        ["\\Delta s = 40\\,\\text{m} \\;\\checkmark", "implies", "o mesmo do item (b)", "result"],
      ]),
      EQ("s7-eq", "\\Delta s_{\\text{frenagem}} = \\dfrac{v_0^2}{2\\,|a|}", "variable", "md"),
      NOTE("s7-n", "warning", "Segurança no trânsito", "A distância de frenagem cresce com o QUADRADO da velocidade: a $40\\,\\text{m/s}$ ($144\\,\\text{km/h}$), com o mesmo freio, o carro precisaria de $160\\,\\text{m}$ — quatro vezes mais."),
    ], [
      ["Item (c): conferindo por um caminho que não usa o tempo.", ["s7-s"]],
      ["Em Torricelli, a velocidade final é zero, a inicial $20$, a aceleração $-5$. Fica $0 = 400 - 10\\Delta s$, logo $\\Delta s = 40$ metros. Bate com o item (b) — dois caminhos diferentes, a mesma resposta.", ["s7-d"]],
      ["E Torricelli revela algo importante: quando o carro para, a distância de frenagem é $v_0^2$ dividido por duas vezes a desaceleração.", ["s7-eq"]],
      ["A velocidade aparece ao quadrado. Dobrar a velocidade não dobra a distância — quadruplica. A $144\\,\\text{km/h}$, o mesmo carro precisaria de $160$ metros para parar. É a Física por trás dos limites de velocidade.", ["s7-n"]],
    ]),
  ],
};
