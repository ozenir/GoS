/**
 * Física · 1º ano EM — Aula 7: movimento circular uniforme (MCU).
 * Período, frequência, radiano, velocidade angular, v = ωR e
 * aceleração centrípeta (demonstração por triângulos semelhantes).
 * BNCC: EM13CNT204 (movimentos de objetos; base para órbitas).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, arc, circ, DER, DIAG, EQ, lbl, LIST, NOTE, pad, pt, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_MCU: LessonContentInput = {
  plan: {
    title: "Movimento circular uniforme e aceleração centrípeta",
    statement:
      "A roda de uma bicicleta tem raio $R = 0{,}35\\,\\text{m}$ e gira com frequência constante de $2{,}0$ voltas por segundo. Use $\\pi \\approx 3{,}14$. Calcule, para um ponto da borda da roda: (a) o período; (b) a velocidade angular; (c) a velocidade escalar (em m/s e em km/h) — que é também a velocidade da bicicleta; (d) a aceleração centrípeta.",
    subject: "Física",
    topic: "Cinemática — movimento circular uniforme",
    subtopics: ["Período e frequência", "Radiano", "Velocidade angular", "Relação v = ωR", "Aceleração centrípeta"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Relacionar período, frequência e velocidade angular, deduzir $v = \\omega R$ e demonstrar que no MCU existe aceleração centrípeta de módulo $v^2/R$ (BNCC EM13CNT204).",
    prerequisites: ["Comprimento da circunferência", "Vetores", "Semelhança de triângulos", "Movimento uniforme"],
    finalAnswer: "(a) $T = 0{,}50\\,\\text{s}$. (b) $\\omega = 4\\pi \\approx 12{,}6\\,\\text{rad/s}$. (c) $v \\approx 4{,}4\\,\\text{m/s} \\approx 15{,}8\\,\\text{km/h}$. (d) $a_c \\approx 55\\,\\text{m/s}^2$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Dizer que no MCU a aceleração é zero porque a velocidade é \"constante\".",
        why: "Confunde-se o módulo da velocidade (constante) com o vetor velocidade (que muda de direção).",
        correction: "A direção da velocidade muda a cada instante, então $\\Delta\\vec v \\neq \\vec 0$: há aceleração, apontando para o centro, de módulo $v^2/R$.",
        stepId: "s5",
      },
      {
        mistake: "Trocar período e frequência (escrever $T = 2\\,\\text{s}$ para $f = 2\\,\\text{Hz}$).",
        why: "As duas grandezas descrevem \"o ritmo\" do giro.",
        correction: "Frequência é voltas por segundo; período é segundos por volta: $T = 1/f = 0{,}5\\,\\text{s}$.",
        stepId: "s2",
      },
      {
        mistake: "Usar o ângulo em graus em $v = \\omega R$.",
        why: "O grau é a unidade angular do cotidiano.",
        correction: "$v = \\omega R$ vem de \"arco = raio × ângulo\", que só vale em radianos.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Um carrossel de raio $4{,}0\\,\\text{m}$ dá uma volta completa a cada $8{,}0\\,\\text{s}$. Para uma criança sentada na borda, calcule a frequência, a velocidade angular, a velocidade escalar e a aceleração centrípeta ($\\pi \\approx 3{,}14$).",
      data: ["$R = 4{,}0\\,\\text{m}$", "$T = 8{,}0\\,\\text{s}$"],
      hint: "Comece por $f = 1/T$ e $\\omega = 2\\pi/T$.",
      answer: "$f = 0{,}125\\,\\text{Hz}$; $\\omega = \\pi/4 \\approx 0{,}79\\,\\text{rad/s}$; $v = \\omega R = \\pi \\approx 3{,}1\\,\\text{m/s}$; $a_c = v^2/R \\approx 2{,}5\\,\\text{m/s}^2$.",
    },
  },
  steps: [
    step("s1", "introduction", "A roda que gira", "Apresentar o problema e as grandezas do movimento circular.", [
      T("s1-t", "Movimento circular uniforme (MCU)", "title"),
      ROW("s1-row",
        [DIAG("s1-fig", [-2.1, 2.3], [-1.9, 2.1], [
          circ([0, 0], 1.4, "ink"),
          circ([0, 0], 0.12, "ink", "ink"),
          sg([0, 0], [0.7, 1.212], "gray", "none", "$R$", false, "thin"),
          pt([0.7, 1.212], "data", "$P$"),
          vc([0.7, 1.212], [-0.35, 1.818], "data", "$\\vec v$"),
          arc([0, 0], 1.75, -40, 20, "red", "end", "giro"),
        ], "md", "ponto $P$ na borda da roda")],
        [LIST("s1-dados", ["$R = 0{,}35\\,\\text{m}$", "$f = 2{,}0$ voltas por segundo", "$\\pi \\approx 3{,}14$", "pedidos: $T$, $\\omega$, $v$ e $a_c$"], "bullet", "data")],
      ),
    ], [
      ["Rodas, ventiladores, satélites, a própria Terra girando: o movimento circular está em toda parte. Hoje estudamos o caso mais simples, em que o objeto dá voltas sempre no mesmo ritmo — o movimento circular uniforme, MCU.", ["s1-t"]],
      ["Acompanhe o ponto $P$ na borda da roda. Ele descreve uma circunferência de raio $R$, e a velocidade dele, em cada instante, é tangente à circunferência — perpendicular ao raio.", ["s1-fig"]],
      ["Os dados: raio de $0{,}35$ metro e duas voltas por segundo. Vamos calcular período, velocidade angular, velocidade e aceleração.", ["s1-dados"]],
    ]),
    step("s2", "definitions", "Período e frequência", "Definir T e f e resolver o item (a).", [
      ROW("s2-row",
        [NOTE("s2-T", "definition", "Período (T)", "Tempo de uma volta completa. Unidade: segundo.")],
        [NOTE("s2-f", "definition", "Frequência (f)", "Número de voltas por unidade de tempo. Unidade: hertz ($1\\,\\text{Hz} = 1$ volta/s).")],
      ),
      DER("s2-d", [
        ["f = \\dfrac{n^\\circ\\text{ de voltas}}{\\Delta t} \\;\\Rightarrow\\; \\text{1 volta em } T:\\; f = \\dfrac{1}{T}", "none", "aplicando a definição a uma volta"],
        ["T = \\dfrac{1}{f} = \\dfrac{1}{2{,}0} = 0{,}50\\,\\text{s}", "implies", "item (a)", "intermediate"],
      ]),
      RES("s2-r", "Item (a)", "T = 0{,}50\\,\\text{s}"),
    ], [
      ["Duas grandezas descrevem o ritmo do giro. O período é o tempo de uma volta. A frequência é quantas voltas por segundo — medida em hertz.", ["s2-T", "s2-f"]],
      ["Elas são inversas: se em um período acontece uma volta, a frequência é uma volta dividida por $T$. Com duas voltas por segundo, cada volta dura meio segundo.", ["s2-d"]],
      ["Item (a): $T = 0{,}50$ segundo.", ["s2-r"]],
    ], { questions: [["E rpm?", "Rotações por minuto. Para converter em hertz, divida por $60$: $120\\,\\text{rpm} = 2\\,\\text{Hz}$."]] }),
    step("s3", "definitions", "Velocidade angular", "Medir o giro em radianos por segundo e resolver o item (b).", [
      NOTE("s3-rad", "definition", "Radiano", "Ângulo central cujo arco tem o mesmo comprimento do raio. Uma volta completa: $\\dfrac{2\\pi R}{R} = 2\\pi\\,\\text{rad}$."),
      DER("s3-d", [
        ["\\omega = \\dfrac{\\Delta\\varphi}{\\Delta t}", "none", "ângulo varrido por unidade de tempo"],
        ["\\omega = \\dfrac{2\\pi}{T} = 2\\pi f", "implies", "uma volta: $2\\pi$ rad em um período"],
        ["\\omega = 2\\pi \\cdot 2{,}0 = 4\\pi \\approx 12{,}6\\,\\text{rad/s}", "implies", "item (b)", "intermediate"],
      ]),
      RES("s3-r", "Item (b)", "\\omega = 4\\pi \\approx 12{,}6\\,\\text{rad/s}"),
    ], [
      ["Para medir \"quão rápido gira\", usamos ângulos — e em Física o ângulo se mede em radianos. Um radiano é o ângulo cujo arco tem o comprimento do raio. Como a circunferência mede $2\\pi R$, uma volta inteira tem $2\\pi$ radianos.", ["s3-rad"]],
      ["Velocidade angular, $\\omega$, é o ângulo varrido por segundo. Em uma volta, varre $2\\pi$ radianos em um período: $\\omega = 2\\pi/T$, ou $2\\pi f$. Com $f = 2$: $4\\pi$, cerca de $12{,}6$ radianos por segundo.", ["s3-d"]],
      ["Resposta do item (b).", ["s3-r"]],
    ]),
    step("s4", "development", "Da velocidade angular à velocidade escalar", "Deduzir v = ωR e resolver o item (c).", [
      DER("s4-d", [
        ["v = \\dfrac{\\text{comprimento de uma volta}}{T} = \\dfrac{2\\pi R}{T}", "none", "MU ao longo da circunferência"],
        ["v = \\omega\\,R", "implies", "pois $\\frac{2\\pi}{T} = \\omega$", "result"],
      ], "vertical", "lg"),
      DER("s4-n", [
        ["v = 4\\pi \\cdot 0{,}35 = 1{,}4\\pi \\approx 4{,}4\\,\\text{m/s}", "none", "", "intermediate"],
        ["v \\approx 4{,}4 \\cdot 3{,}6 \\approx 15{,}8\\,\\text{km/h}", "implies", "m/s → km/h: $\\times 3{,}6$", "intermediate"],
      ]),
      RES("s4-r", "Item (c)", "v \\approx 4{,}4\\,\\text{m/s} \\approx 15{,}8\\,\\text{km/h}"),
    ], [
      ["O ponto da borda percorre uma circunferência inteira, $2\\pi R$, em um período. Como o ritmo é constante, a velocidade escalar é distância sobre tempo: $2\\pi R/T$. E como $2\\pi/T$ é a velocidade angular, fica $v = \\omega R$.", ["s4-d"]],
      ["Com os números: $4\\pi$ vezes $0{,}35$ dá $1{,}4\\pi$, cerca de $4{,}4$ metros por segundo. Multiplicando por $3{,}6$: perto de $16\\,\\text{km/h}$. Como a roda não escorrega, essa é a velocidade da bicicleta.", ["s4-n"]],
      ["Resposta do item (c).", ["s4-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s4-r1", "Por que $v = \\omega R$ vale a cada instante?", "A dedução usa uma volta completa; o rascunho mostra a relação instantânea pelo arco.", {
          anchor: "s4-d",
          elements: [
            T("s4-r1-q", "Queremos mostrar: num intervalo qualquer, o arco percorrido é $R$ vezes o ângulo varrido, logo $v = \\omega R$."),
            DIAG("s4-r1-f", [-0.3, 2.2], [-0.3, 2.0], [
              arc([0, 0], 1.8, 0, 90, "gray"),
              sg([0, 0], [1.8, 0], "ink", "none", "$R$"),
              sg([0, 0], [1.103, 1.422], "ink"),
              arc([0, 0], 1.8, 0, 52, "variable", "none", "$\\Delta s$"),
              ang([0, 0], [1, 0], [1.103, 1.422], 0.45, "$\\Delta\\varphi$"),
            ], "sm", "arco $\\Delta s$ e ângulo $\\Delta\\varphi$"),
            DER("s4-r1-d", [
              ["\\Delta s = R\\,\\Delta\\varphi", "none", "definição de radiano: arco = raio × ângulo"],
              ["\\dfrac{\\Delta s}{\\Delta t} = R\\,\\dfrac{\\Delta\\varphi}{\\Delta t}", "implies", "dividi por $\\Delta t$; $R$ é constante"],
              ["v = R\\,\\omega", "implies", "", "result"],
            ]),
            T("s4-r1-c", "Conferindo com a roda: em $T = 0{,}5\\,\\text{s}$, $\\Delta s = 2\\pi \\cdot 0{,}35 \\approx 2{,}2\\,\\text{m}$ → $2{,}2 \\div 0{,}5 = 4{,}4\\,\\text{m/s}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A conta com uma volta inteira está certa, mas não precisamos esperar uma volta: a relação vale para qualquer pedaço do movimento.", ["s4-r1-q"]],
            ["Num intervalo $\\Delta t$, o raio varre um ângulo $\\Delta\\varphi$ e o ponto percorre o arco $\\Delta s$.", ["s4-r1-f"]],
            ["Pela definição de radiano, o arco é o raio vezes o ângulo: $\\Delta s = R\\Delta\\varphi$. Dividindo os dois lados pelo tempo, à esquerda fica a velocidade escalar e à direita, $R$ vezes a velocidade angular. Pronto: $v = \\omega R$ em qualquer intervalo — e por isso em cada instante.", ["s4-r1-d"]],
            ["Com a roda: numa volta o ponto anda $2\\pi \\cdot 0{,}35$, uns $2{,}2$ metros, em meio segundo. Dá $4{,}4\\,\\text{m/s}$, como antes.", ["s4-r1-c"]],
          ],
          questions: [["Um ponto mais perto do eixo tem a mesma velocidade?", "A mesma velocidade angular (a roda é rígida), mas velocidade escalar menor: $v = \\omega R$ diminui com $R$. O centro tem $v = 0$."]],
          subpads: [
            pad("s4-r1a", "Por que arco = raio × ângulo (em radianos)?", "A relação $\\Delta s = R\\Delta\\varphi$ é a própria definição do radiano, que o aluno ainda não viu formalmente.", {
              anchor: "s4-r1-d",
              elements: [
                TAB("s4-r1a-t", ["ângulo", "em radianos", "arco"], [
                  ["1 volta ($360^\\circ$)", "$2\\pi$", "$2\\pi R$"],
                  ["meia volta ($180^\\circ$)", "$\\pi$", "$\\pi R$"],
                  ["$1$ rad ($\\approx 57{,}3^\\circ$)", "$1$", "$R$"],
                ], "o arco é proporcional ao ângulo"),
                DER("s4-r1a-d", [
                  ["\\dfrac{\\Delta s}{2\\pi R} = \\dfrac{\\Delta\\varphi}{2\\pi}", "none", "mesma fração da volta"],
                  ["\\Delta s = R\\,\\Delta\\varphi", "implies", "multipliquei por $2\\pi R$", "result"],
                ]),
              ],
              say: [
                ["O arco é proporcional ao ângulo: meia volta, metade da circunferência; uma volta, a circunferência toda, $2\\pi R$. O radiano é escolhido justamente para que o ângulo de $1$ radiano corresponda a um arco igual ao raio.", ["s4-r1a-t"]],
                ["Escrevendo a proporção: a fração da circunferência percorrida é igual à fração da volta. Multiplicando por $2\\pi R$, sai $\\Delta s = R\\Delta\\varphi$. Em graus, apareceria um fator $\\pi/180$ incômodo — por isso a Física usa radianos.", ["s4-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s5", "development", "Velocidade constante, mas com aceleração", "Mostrar que no MCU há aceleração centrípeta, a = v²/R.", [
      ROW("s5-row",
        [DIAG("s5-fig", [-2.1, 2.1], [-2.0, 2.2], [
          circ([0, 0], 1.5, "gray"),
          pt([0, 0], "ink", ""),
          sg([0, 0], [1.299, 0.75], "gray", "none", "", false, "thin"),
          pt([1.299, 0.75], "data", ""),
          vc([1.299, 0.75], [0.649, 1.875], "data", "$\\vec v$"),
          vc([1.299, 0.75], [0.649, 0.375], "red", "$\\vec a_c$"),
          sg([0, 0], [-1.299, 0.75], "gray", "none", "", false, "thin"),
          vc([-1.299, 0.75], [-1.949, -0.375], "data", "$\\vec v$"),
          vc([-1.299, 0.75], [-0.649, 0.375], "red", "$\\vec a_c$"),
        ], "md", "$|\\vec v|$ constante, direção variável")],
        [NOTE("s5-def", "definition", "Aceleração centrípeta", "Aponta para o centro e muda apenas a DIREÇÃO da velocidade."), EQ("s5-eq", "a_c = \\dfrac{v^2}{R} = \\omega^2 R", "result", "lg")],
      ),
    ], [
      ["Uma pergunta que pega muita gente: se a rapidez é sempre a mesma, existe aceleração? Existe. Velocidade é vetor; no MCU o módulo fica fixo, mas a direção gira o tempo todo. E mudar o vetor velocidade — mesmo só a direção — é acelerar. Essa aceleração aponta para o centro.", ["s5-fig"]],
      ["Ela se chama aceleração centrípeta, \"que busca o centro\", e o seu módulo é $v^2/R$ — ou, usando $v = \\omega R$, $\\omega^2 R$. Abra o rascunho para ver de onde vem essa fórmula.", ["s5-def", "s5-eq"]],
    ], {
      pads: [
        pad("s5-r1", "Por que $a_c = \\dfrac{v^2}{R}$ e por que aponta para o centro?", "A fórmula da aceleração centrípeta é apresentada sem demonstração.", {
          anchor: "s5-eq",
          elements: [
            T("s5-r1-q", "Queremos mostrar: no MCU, $|\\Delta\\vec v|/\\Delta t \\to v^2/R$, com $\\Delta\\vec v$ apontando para o centro."),
            DIAG("s5-r1-f", [-1.9, 3.9], [-0.7, 2.2], [
              arc([0, 0], 1.6, 60, 150, "gray"),
              vc([0, 0], [0, 1.6], "ink", "$\\vec r_1$"),
              vc([0, 0], [-1.028, 1.226], "ink", "$\\vec r_2$"),
              sg([0, 1.6], [-1.028, 1.226], "intermediate", "none", "$\\Delta r$", false, "bold"),
              ang([0, 0], [0, 1], [-1.028, 1.226], 0.5, "$\\Delta\\varphi$"),
              vc([3.2, 0.6], [2.0, 0.6], "data", "$\\vec v_1$"),
              vc([3.2, 0.6], [2.281, -0.172], "data", "$\\vec v_2$"),
              vc([2.0, 0.6], [2.281, -0.172], "red", ""),
              lbl([2.05, 0.15], "$\\Delta\\vec v$", "red", "left", "sm"),
              ang([3.2, 0.6], [2.0, 0.6], [2.281, -0.172], 0.4, "$\\Delta\\varphi$"),
              lbl([0, -0.35], "posições", "ink", "below", "sm"),
              lbl([2.8, -0.45], "velocidades", "ink", "below", "sm"),
            ], "lg", "dois triângulos isósceles com o mesmo ângulo $\\Delta\\varphi$"),
            DER("s5-r1-d", [
              ["\\dfrac{|\\Delta\\vec v|}{v} = \\dfrac{|\\Delta\\vec r|}{R}", "none", "triângulos semelhantes (lados iguais, mesmo ângulo)"],
              ["\\dfrac{|\\Delta\\vec v|}{\\Delta t} = \\dfrac{v}{R}\\cdot\\dfrac{|\\Delta\\vec r|}{\\Delta t}", "implies", "multipliquei por $v$ e dividi por $\\Delta t$"],
              ["\\Delta t \\to 0:\\; \\dfrac{|\\Delta\\vec r|}{\\Delta t} \\to v", "none", "a corda vira o arco"],
              ["a_c = \\dfrac{v}{R}\\cdot v = \\dfrac{v^2}{R}", "therefore", "", "result"],
            ]),
            T("s5-r1-dir", "Direção: quando $\\Delta\\varphi \\to 0$, $\\Delta\\vec v$ fica perpendicular a $\\vec v$ — isto é, ao longo do raio, apontando para dentro.", "body", "red"),
            T("s5-r1-c", "Unidades: $\\dfrac{(\\text{m/s})^2}{\\text{m}} = \\dfrac{\\text{m}}{\\text{s}^2}$ ✓ — é mesmo uma aceleração.", "note", "intermediate"),
          ],
          say: [
            ["Vamos provar a fórmula com geometria, sem cálculo avançado.", ["s5-r1-q"]],
            ["À esquerda, duas posições do ponto, separadas por um ângulo pequeno $\\Delta\\varphi$: os vetores $\\vec r_1$ e $\\vec r_2$ têm o mesmo tamanho $R$, e a corda entre as pontas é $\\Delta r$. À direita, as velocidades nesses dois instantes, desenhadas a partir de um mesmo ponto: as duas têm tamanho $v$, e a diferença entre elas é $\\Delta\\vec v$. Como cada velocidade é perpendicular ao seu raio, quando o raio gira $\\Delta\\varphi$, a velocidade também gira $\\Delta\\varphi$.", ["s5-r1-f"]],
            ["Então temos dois triângulos isósceles com o mesmo ângulo no vértice: são semelhantes. Lados proporcionais: $\\Delta v$ está para $v$ assim como $\\Delta r$ está para $R$. Multiplico por $v$ e divido pelo intervalo de tempo. À esquerda aparece a aceleração média. À direita, $\\Delta r/\\Delta t$: para intervalos muito curtos, a corda praticamente coincide com o arco, e arco sobre tempo é $v$. Resultado: $a = v \\cdot v / R = v^2/R$.", ["s5-r1-d"]],
            ["E a direção: no triângulo das velocidades, quando o ângulo fica muito pequeno, $\\Delta\\vec v$ fica perpendicular às velocidades — ou seja, na direção do raio, apontando para o centro. Daí o nome centrípeta.", ["s5-r1-dir"]],
            ["Última conferência: metro por segundo ao quadrado, dividido por metro, dá metro por segundo ao quadrado. É uma aceleração, como deveria.", ["s5-r1-c"]],
          ],
          questions: [
            ["Se a aceleração aponta para o centro, por que o ponto não cai para o centro?", "Porque ele já tem velocidade tangente. A aceleração só curva a trajetória: a cada instante desvia a velocidade um pouquinho para dentro, o suficiente para mantê-lo no círculo."],
            ["Quem produz essa aceleração?", "Alguma força apontando para o centro (a resultante centrípeta): na roda, as forças dos raios; num carro na curva, o atrito; na Lua, a gravidade da Terra."],
          ],
          subpads: [
            pad("s5-r1a", "Por que a velocidade gira o mesmo ângulo que o raio?", "A semelhança dos triângulos depende de os ângulos serem iguais.", {
              anchor: "s5-r1-f",
              elements: [
                DER("s5-r1a-d", [
                  ["\\vec v \\perp \\vec r \\text{ em cada instante}", "none", "velocidade tangente à circunferência"],
                  ["\\vec r \\text{ gira } \\Delta\\varphi \\Rightarrow \\vec v \\text{ gira } \\Delta\\varphi", "implies", "girar duas retas perpendiculares juntas mantém o ângulo reto"],
                ]),
                T("s5-r1a-c", "Imagine um esquadro preso ao raio: gire o raio $30^\\circ$ e o outro lado do esquadro (a direção de $\\vec v$) também gira $30^\\circ$.", "note", "intermediate"),
              ],
              say: [
                ["A velocidade é sempre perpendicular ao raio. Se o raio gira um ângulo $\\Delta\\varphi$, a reta perpendicular a ele precisa girar o mesmo tanto, senão deixaria de ser perpendicular.", ["s5-r1a-d"]],
                ["Pense num esquadro grudado no raio: um lado sobre o raio, o outro na direção da velocidade. Girou o raio, girou o esquadro inteiro — os dois lados giram o mesmo ângulo.", ["s5-r1a-c"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s6", "solution", "Item (d) e verificação", "Calcular a aceleração centrípeta por dois caminhos.", [
      DER("s6-d", [
        ["a_c = \\dfrac{v^2}{R} = \\dfrac{(1{,}4\\pi)^2}{0{,}35} = 5{,}6\\,\\pi^2", "none", "$\\frac{1{,}96}{0{,}35} = 5{,}6$", "intermediate"],
        ["a_c \\approx 5{,}6 \\cdot 9{,}86 \\approx 55\\,\\text{m/s}^2", "implies", "$\\pi^2 \\approx 9{,}86$", "intermediate"],
        ["a_c = \\omega^2 R = (4\\pi)^2 \\cdot 0{,}35 = 5{,}6\\,\\pi^2 \\;\\checkmark", "none", "segundo caminho: mesmo valor", "intermediate"],
      ]),
      RES("s6-r", "Item (d)", "a_c \\approx 55\\,\\text{m/s}^2 \\;\\;(\\approx 5{,}6\\,g)"),
      LIST("s6-sum", ["$f = 1/T$ e $\\omega = 2\\pi f$ (rad/s)", "$v = \\omega R$ (ângulo em radianos)", "MCU tem aceleração: $a_c = v^2/R = \\omega^2 R$, para o centro"], "check", "variable"),
    ], [
      ["Item (d). Com $v = 1{,}4\\pi$: elevado ao quadrado, $1{,}96\\,\\pi^2$; dividido por $0{,}35$, dá $5{,}6\\,\\pi^2$, uns $55$ metros por segundo ao quadrado. Pelo outro caminho, $\\omega^2 R$: $16\\pi^2$ vezes $0{,}35$, também $5{,}6\\,\\pi^2$. Os dois concordam.", ["s6-d"]],
      ["Cinquenta e cinco metros por segundo ao quadrado é mais de cinco vezes a gravidade — por isso a lama gruda pouco num pneu girando rápido e é arremessada para fora.", ["s6-r"]],
      ["Resumo: frequência e período são inversos; $\\omega = 2\\pi f$; $v = \\omega R$ com ângulo em radianos; e o MCU tem aceleração, centrípeta, de módulo $v^2/R$.", ["s6-sum"]],
    ], { newPage: true }),
  ],
};
