/**
 * Física · 1º ano EM — Aula 12: gravitação universal e leis de Kepler.
 * Lei da gravitação, teste da Lua (inverso do quadrado), g na superfície,
 * 3ª lei de Kepler deduzida para órbitas circulares e o satélite
 * geoestacionário.
 * BNCC: EM13CNT204 (movimentos na Terra, no Sistema Solar e no Universo
 * com base nas interações gravitacionais).
 */
import type { LessonContentInput } from "@qi/shared";
import { ball, circ, DER, DIAG, EQ, lbl, LIST, NOTE, pad, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_GRAVITACAO: LessonContentInput = {
  plan: {
    title: "Gravitação universal e as leis de Kepler",
    statement:
      "Dados: $G = 6{,}7 \\times 10^{-11}\\,\\text{N·m}^2/\\text{kg}^2$, massa da Terra $M = 6{,}0 \\times 10^{24}\\,\\text{kg}$, raio da Terra $R = 6{,}4 \\times 10^{6}\\,\\text{m}$, $\\pi \\approx 3{,}14$. (a) Calcule a aceleração da gravidade na superfície da Terra. (b) Mostre que, para um satélite em órbita circular de raio $r$, vale $T^2 = \\frac{4\\pi^2}{GM}\\,r^3$ (3ª lei de Kepler). (c) Um satélite geoestacionário tem período de $24\\,\\text{h}$. Qual é o raio da sua órbita e a que altitude ele está?",
    subject: "Física",
    topic: "Gravitação universal — lei de Newton e leis de Kepler",
    subtopics: ["Leis de Kepler", "Lei da gravitação universal", "Inverso do quadrado da distância", "Aceleração da gravidade", "Órbitas circulares", "Satélite geoestacionário"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Compreender a lei da gravitação universal e suas evidências, calcular $g$ a partir dela e deduzir a 3ª lei de Kepler para órbitas circulares, aplicando-a a satélites (BNCC EM13CNT204).",
    prerequisites: ["Movimento circular e aceleração centrípeta", "Leis de Newton", "Notação científica e potências"],
    finalAnswer: "(a) $g \\approx 9{,}8\\,\\text{m/s}^2$. (b) De $\\frac{GMm}{r^2} = \\frac{m v^2}{r}$ e $v = \\frac{2\\pi r}{T}$ obtém-se $T^2 = \\frac{4\\pi^2}{GM} r^3$. (c) $r \\approx 4{,}2 \\times 10^7\\,\\text{m}$ (≈ 42 000 km); altitude ≈ $3{,}6 \\times 10^7\\,\\text{m}$ (≈ 36 000 km).",
    estimatedMinutes: 35,
    commonMistakes: [
      {
        mistake: "Dizer que os astronautas flutuam porque \"no espaço não há gravidade\".",
        why: "A sensação de imponderabilidade parece ausência de peso.",
        correction: "A 400 km de altitude a gravidade ainda é cerca de 90% da da superfície. Os astronautas flutuam porque estão em queda livre junto com a estação: ambos \"caem\" em órbita.",
        stepId: "s3",
      },
      {
        mistake: "Achar que, dobrando a distância, a força gravitacional cai pela metade.",
        why: "Supõe-se proporcionalidade inversa simples.",
        correction: "A força é inversamente proporcional ao QUADRADO da distância: dobrando $d$, ela fica $4$ vezes menor.",
        stepId: "s2",
      },
      {
        mistake: "Pensar que um satélite mais pesado precisa de velocidade maior para ficar na mesma órbita.",
        why: "Intuição de que é preciso \"mais esforço\" para sustentar mais massa.",
        correction: "A massa do satélite se cancela em $\\frac{GMm}{r^2} = \\frac{mv^2}{r}$: velocidade e período dependem só de $M$ e de $r$.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Marte tem massa $M = 6{,}4 \\times 10^{23}\\,\\text{kg}$ e raio $R = 3{,}4 \\times 10^{6}\\,\\text{m}$. Usando $G = 6{,}7 \\times 10^{-11}\\,\\text{N·m}^2/\\text{kg}^2$, calcule a aceleração da gravidade na superfície de Marte. Quanto pesaria lá um astronauta de $80\\,\\text{kg}$?",
      data: ["$M = 6{,}4 \\times 10^{23}\\,\\text{kg}$", "$R = 3{,}4 \\times 10^{6}\\,\\text{m}$"],
      hint: "Use $g = GM/R^2$, separando coeficientes e potências de dez.",
      answer: "$g = \\frac{6{,}7\\times10^{-11} \\cdot 6{,}4 \\times 10^{23}}{(3{,}4\\times10^6)^2} \\approx 3{,}7\\,\\text{m/s}^2$; peso $\\approx 80 \\cdot 3{,}7 \\approx 3{,}0 \\times 10^2\\,\\text{N}$ (contra $\\approx 790\\,\\text{N}$ na Terra).",
    },
  },
  steps: [
    step("s1", "introduction", "Do céu de Kepler à maçã de Newton", "Apresentar as leis de Kepler e o problema.", [
      T("s1-t", "Gravitação universal", "title"),
      LIST("s1-k", [
        "1ª lei (órbitas): os planetas descrevem elipses, com o Sol num dos focos.",
        "2ª lei (áreas): o raio Sol–planeta varre áreas iguais em tempos iguais.",
        "3ª lei (períodos): $T^2/r^3$ é o mesmo para todos os planetas.",
      ], "number", "ink"),
      NOTE("s1-n", "info", "A pergunta de Newton", "A força que faz a maçã cair é a mesma que mantém a Lua em órbita? Se for, ela deve explicar as leis de Kepler."),
    ], [
      ["No início do século XVII, Kepler analisou décadas de observações astronômicas e descobriu três regularidades no movimento dos planetas — as leis de Kepler. Mas ele não sabia POR QUE os planetas obedeciam a elas.", ["s1-t"]],
      ["Primeira: as órbitas são elipses com o Sol num foco. Segunda: o planeta anda mais rápido perto do Sol, varrendo áreas iguais em tempos iguais. Terceira: o quadrado do período dividido pelo cubo do raio da órbita é igual para todos os planetas. Hoje vamos DEDUZIR essa terceira lei.", ["s1-k"]],
      ["Newton fez a pergunta decisiva: a força que derruba a maçã é a mesma que segura a Lua? Se for, ela tem de explicar Kepler. Vamos seguir o raciocínio dele.", ["s1-n"]],
    ], {
      notes: "Para órbitas quase circulares (como as dos planetas e de muitos satélites), r é o raio médio da órbita.",
    }),
    step("s2", "concepts", "A lei da gravitação universal", "Enunciar a lei e entender o inverso do quadrado.", [
      ROW("s2-row",
        [DIAG("s2-fig", [-0.6, 7.0], [-1.2, 1.4], [
          ball([0.5, 0], 0.45, "data", "$M$"),
          ball([5.8, 0], 0.25, "variable", "$m$"),
          vc([5.55, 0], [4.2, 0], "red", "$\\vec F$"),
          vc([0.95, 0], [2.3, 0], "red", "$-\\vec F$"),
          sg([0.5, -0.8], [5.8, -0.8], "gray", "both", "$d$", false, "thin"),
        ], "md", "atração mútua: par ação–reação")],
        [EQ("s2-eq", "F = G\\,\\dfrac{M\\,m}{d^2}", "result", "xl"), T("s2-G", "$G = 6{,}7 \\times 10^{-11}\\,\\text{N·m}^2/\\text{kg}^2$ (constante universal)", "note")],
      ),
      TAB("s2-t", ["distância", "$d$", "$2d$", "$3d$", "$10d$"], [["força", "$F$", "$F/4$", "$F/9$", "$F/100$"]], "inverso do quadrado", -1),
    ], [
      ["Dois corpos quaisquer se atraem. A força aparece aos pares, iguais e opostas — terceira lei — e aponta ao longo da linha que une os centros.", ["s2-fig"]],
      ["Newton propôs: a força é proporcional ao produto das massas e inversamente proporcional ao quadrado da distância entre os centros. $G$ é uma constante universal, muito pequena — por isso não sentimos a atração entre duas pessoas.", ["s2-eq", "s2-G"]],
      ["\"Inverso do quadrado\" quer dizer: dobrou a distância, a força cai para um quarto; triplicou, um nono; dez vezes mais longe, cem vezes mais fraca.", ["s2-t"]],
    ], {
      pads: [
        pad("s2-r1", "Como Newton soube que a força cai com o quadrado da distância?", "A lei é enunciada sem a evidência; o \"teste da Lua\" mostra como ela foi confirmada.", {
          anchor: "s2-eq",
          elements: [
            T("s2-r1-q", "Queremos mostrar: a aceleração da Lua é exatamente $g/60^2$ — e a Lua está a $60$ raios terrestres."),
            DER("s2-r1-v", [
              ["r_L = 3{,}84 \\times 10^{8}\\,\\text{m} \\approx 60\\,R", "none", "distância Terra–Lua", "data"],
              ["T_L = 27{,}3 \\text{ dias} \\approx 2{,}36 \\times 10^{6}\\,\\text{s}", "none", "período orbital", "data"],
              ["v = \\dfrac{2\\pi r_L}{T_L} \\approx \\dfrac{2{,}41 \\times 10^{9}}{2{,}36 \\times 10^{6}} \\approx 1{,}02 \\times 10^{3}\\,\\text{m/s}", "none", "MCU", "intermediate"],
              ["a_L = \\dfrac{v^2}{r_L} \\approx \\dfrac{1{,}04 \\times 10^{6}}{3{,}84 \\times 10^{8}} \\approx 2{,}7 \\times 10^{-3}\\,\\text{m/s}^2", "implies", "aceleração centrípeta medida", "intermediate"],
            ]),
            DER("s2-r1-p", [
              ["\\dfrac{g}{60^2} = \\dfrac{9{,}8}{3\\,600} \\approx 2{,}7 \\times 10^{-3}\\,\\text{m/s}^2", "none", "previsão do inverso do quadrado"],
              ["a_L \\approx \\dfrac{g}{60^2} \\;\\checkmark", "therefore", "a mesma força: gravidade, enfraquecida com $1/d^2$", "result"],
            ]),
          ],
          say: [
            ["Este é um dos cálculos mais bonitos da história da ciência. Newton comparou a queda da maçã com a \"queda\" da Lua.", ["s2-r1-q"]],
            ["A Lua está a $384$ mil quilômetros, cerca de $60$ raios da Terra, e dá uma volta em $27{,}3$ dias. Com isso calculo a velocidade orbital: uns mil metros por segundo. E a aceleração centrípeta, $v^2/r$: cerca de $2{,}7$ milésimos de metro por segundo ao quadrado. Isso é medido, não suposto.", ["s2-r1-v"]],
            ["Agora a previsão: se a gravidade cai com o quadrado da distância, a sessenta raios ela deveria ser $g$ dividido por $60^2$, ou seja, por $3\\,600$. $9{,}8$ dividido por $3\\,600$ dá... $2{,}7$ milésimos. Exatamente o valor medido! A mesma força derruba a maçã e segura a Lua — enfraquecida pelo quadrado da distância.", ["s2-r1-p"]],
          ],
          questions: [["E se a força caísse só com $1/d$?", "A previsão seria $g/60 \\approx 0{,}16\\,\\text{m/s}^2$, sessenta vezes maior que a aceleração medida da Lua. Os dados descartam essa hipótese."]],
          subpads: [
            pad("s2-r1a", "Lembrete: por que a aceleração no MCU é $v^2/r$?", "O teste usa a aceleração centrípeta, demonstrada na aula de movimento circular.", {
              anchor: "s2-r1-v",
              elements: [
                DER("s2-r1a-d", [
                  ["\\dfrac{|\\Delta \\vec v|}{v} = \\dfrac{|\\Delta \\vec r|}{r}", "none", "triângulos semelhantes (posições e velocidades)"],
                  ["\\dfrac{|\\Delta \\vec v|}{\\Delta t} = \\dfrac{v}{r}\\,\\dfrac{|\\Delta \\vec r|}{\\Delta t} \\to \\dfrac{v}{r}\\,v", "implies", "intervalo curto: $|\\Delta \\vec r|/\\Delta t \\to v$"],
                  ["a_c = \\dfrac{v^2}{r} \\text{, apontando para o centro}", "therefore", "", "result"],
                ]),
              ],
              say: [
                ["Recapitulando a aula de movimento circular: o triângulo das posições e o triângulo das velocidades são isósceles com o mesmo ângulo, logo semelhantes. Daí $\\Delta v/v = \\Delta r/r$. Dividindo pelo tempo e fazendo o intervalo encolher, $\\Delta r/\\Delta t$ vira $v$, e a aceleração fica $v^2/r$, apontando para o centro. É essa aceleração que a gravidade da Terra fornece à Lua.", ["s2-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),
    step("s3", "solution", "Item (a): a gravidade na superfície", "Obter g = GM/R² e calcular seu valor.", [
      DER("s3-d", [
        ["P = F_g \\;\\Rightarrow\\; m\\,g = G\\,\\dfrac{M\\,m}{R^2}", "none", "o peso é a força gravitacional da Terra"],
        ["g = \\dfrac{G\\,M}{R^2}", "implies", "a massa $m$ do corpo se cancela", "intermediate"],
        ["g = \\dfrac{6{,}7 \\times 10^{-11} \\cdot 6{,}0 \\times 10^{24}}{(6{,}4 \\times 10^{6})^2} = \\dfrac{4{,}02 \\times 10^{14}}{4{,}10 \\times 10^{13}}", "implies", "coeficientes e potências separados", "data"],
        ["g \\approx 9{,}8\\,\\text{m/s}^2", "implies", "", "intermediate"],
      ]),
      RES("s3-r", "Item (a)", "g = \\dfrac{GM}{R^2} \\approx 9{,}8\\,\\text{m/s}^2"),
    ], [
      ["Item (a). O peso de um corpo na superfície É a força gravitacional da Terra sobre ele. Igualando $mg$ com $GMm/R^2$, a massa do corpo se cancela — de novo a razão de todos caírem com a mesma aceleração, como Galileu tinha descoberto. Sobra $g = GM/R^2$.", ["s3-d"]],
      ["Fazendo a conta em notação científica: em cima, $6{,}7$ vezes $6{,}0$ dá $40{,}2$, e as potências, $10^{-11+24} = 10^{13}$ — ou seja, $4{,}02 \\times 10^{14}$. Embaixo, $6{,}4$ ao quadrado é $40{,}96$, e $10^{12}$: $4{,}10 \\times 10^{13}$. Dividindo: $9{,}8$. A lei da gravitação reproduz o valor de $g$ que medimos com um pêndulo ou um cronômetro!", ["s3-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que usamos a distância até o CENTRO da Terra?", "A etapa usa $d = R$; o aluno pode perguntar por que não a distância até o chão.", {
          anchor: "s3-d",
          elements: [
            T("s3-r1-q", "Queremos mostrar: uma esfera atrai um corpo externo como se toda a sua massa estivesse no centro."),
            DIAG("s3-r1-f", [-2.6, 4.6], [-2.4, 2.4], [
              circ([0, 0], 2, "gray"),
              ball([3.6, 0], 0.18, "variable", "$m$"),
              ball([1.2, 1.2], 0.14, "data", "1"),
              ball([1.2, -1.2], 0.14, "data", "2"),
              sg([3.6, 0], [1.2, 1.2], "data", "none", "", true, "thin"),
              sg([3.6, 0], [1.2, -1.2], "data", "none", "", true, "thin"),
              vc([3.6, 0], [2.85, 0], "red", "soma"),
              ball([0, 0], 0.1, "ink", "centro"),
            ], "md", "pedaços simétricos: as componentes laterais se cancelam"),
            LIST("s3-r1-l", [
              "simetria: para cada pedaço acima do eixo há um igual abaixo → as forças laterais se anulam e a soma aponta para o centro",
              "pedaços próximos puxam mais forte, mas são poucos; os distantes puxam menos, mas são muitos",
              "Newton provou (com cálculo integral, nos Principia) que a compensação é exata: equivale a toda a massa no centro",
            ], "number", "ink"),
            T("s3-r1-c", "Teste experimental: com $d = R$, a fórmula dá $g \\approx 9{,}8\\,\\text{m/s}^2$ — o valor medido. Com $d = 0$ (\"distância ao chão\") daria infinito ✓", "note", "intermediate"),
          ],
          say: [
            ["Ao calcular $g$, usamos como distância o raio da Terra — do corpo até o centro, e não até o chão. Por quê?", ["s3-r1-q"]],
            ["Imagine a Terra feita de pedacinhos. Cada um puxa o corpo na direção dele. Para cada pedaço acima da linha que passa pelo centro há um pedaço igual, simétrico, abaixo. As componentes \"para cima\" e \"para baixo\" se cancelam, e a soma aponta para o centro da Terra.", ["s3-r1-f"]],
            ["Mas a intensidade? Os pedaços perto do corpo puxam mais forte, porém são poucos; os do outro lado da Terra puxam pouco, mas são muitos. Newton provou, com o cálculo integral que ele mesmo inventou, que essa compensação é exata: uma esfera atrai como se toda a massa estivesse no centro. A conta completa é de nível universitário, mas o resultado é exato.", ["s3-r1-l"]],
            ["E o teste experimental decide: usando a distância ao centro, a fórmula dá $9{,}8$, o valor que medimos. Usar a \"distância até o chão\", zero, daria uma força infinita — absurdo.", ["s3-r1-c"]],
          ],
          questions: [["E dentro da Terra, a gravidade aumenta?", "Não: diminui. As camadas acima de você puxam para fora e só a parte da Terra mais interna puxa para dentro; no centro, $g = 0$ (modelo de densidade uniforme)."]],
        }),
      ],
    }),
    step("s4", "development", "Item (b): deduzindo a 3ª lei de Kepler", "Igualar a força gravitacional à resultante centrípeta.", [
      DER("s4-d", [
        ["G\\,\\dfrac{M\\,m}{r^2} = m\\,\\dfrac{v^2}{r}", "none", "a gravidade é a resultante centrípeta"],
        ["v^2 = \\dfrac{G M}{r}", "implies", "cancelei $m$ e um $r$", "intermediate"],
        ["\\dfrac{4\\pi^2 r^2}{T^2} = \\dfrac{G M}{r}", "implies", "$v = \\frac{2\\pi r}{T}$ (uma volta em um período)"],
      ]),
      RES("s4-r", "3ª lei de Kepler (órbita circular)", "T^2 = \\dfrac{4\\pi^2}{G M}\\,r^3"),
      NOTE("s4-n", "remember", "Consequência", "$T^2/r^3 = 4\\pi^2/GM$ depende só da massa central: é o mesmo para todos os planetas do Sol — exatamente o que Kepler observou."),
    ], [
      ["Item (b). Num satélite em órbita circular, a única força é a gravidade da Terra, e ela faz o papel de resultante centrípeta: $GMm/r^2 = mv^2/r$. A massa do satélite se cancela — satélites leves e pesados na mesma órbita têm a mesma velocidade. Sobra $v^2 = GM/r$. Agora troco $v$ por $2\\pi r/T$, já que em um período o satélite percorre uma circunferência.", ["s4-d"]],
      ["Rearranjando: $T^2 = (4\\pi^2/GM)\\,r^3$. É a terceira lei de Kepler, deduzida da lei de Newton!", ["s4-r"]],
      ["E o mais bonito: a razão $T^2/r^3$ depende só da massa do corpo central. Para os planetas, é a massa do Sol — por isso Kepler encontrou o mesmo número para todos eles.", ["s4-n"]],
    ], {
      newPage: true,
      pads: [
        pad("s4-r1", "Como passar de $\\dfrac{4\\pi^2 r^2}{T^2} = \\dfrac{GM}{r}$ para $T^2 = \\dfrac{4\\pi^2}{GM} r^3$?", "A última manipulação algébrica é feita de uma vez.", {
          anchor: "s4-d",
          elements: [
            DER("s4-r1-d", [
              ["\\dfrac{4\\pi^2 r^2}{T^2} = \\dfrac{G M}{r}", "none", ""],
              ["4\\pi^2 r^2 \\cdot r = G M\\,T^2", "implies", "multipliquei os dois lados por $T^2$ e por $r$"],
              ["4\\pi^2 r^3 = G M\\,T^2", "implies", "$r^2 \\cdot r = r^3$"],
              ["T^2 = \\dfrac{4\\pi^2}{G M}\\,r^3", "implies", "dividi por $GM$", "result"],
            ]),
            DER("s4-r1-u", [
              ["\\left[\\dfrac{4\\pi^2 r^3}{GM}\\right] = \\dfrac{\\text{m}^3}{\\frac{\\text{N·m}^2}{\\text{kg}^2}\\cdot\\text{kg}} = \\dfrac{\\text{m}^3\\,\\text{kg}}{\\text{kg·m/s}^2 \\cdot \\text{m}^2} = \\text{s}^2 \\;\\checkmark", "none", "o lado direito tem unidade de tempo ao quadrado", "intermediate"],
            ]),
          ],
          say: [
            ["Vamos devagar. Multiplico os dois lados por $T^2$ para tirar o $T$ do denominador, e por $r$ para tirar o $r$ do outro lado. À esquerda fica $4\\pi^2 r^3$; à direita, $GMT^2$. Divido por $GM$ e isolo $T^2$.", ["s4-r1-d"]],
            ["E a conferência das unidades: metro ao cubo dividido por newton vezes metro quadrado por quilograma, que no fim dá segundo ao quadrado. É mesmo um período ao quadrado.", ["s4-r1-u"]],
          ],
        }),
      ],
    }),
    step("s5", "solution", "Item (c): o satélite geoestacionário", "Calcular o raio e a altitude da órbita de 24 h.", [
      DER("s5-d", [
        ["T = 24\\,\\text{h} = 24 \\cdot 3\\,600 = 8{,}64 \\times 10^{4}\\,\\text{s}", "none", "", "data"],
        ["r^3 = \\dfrac{G M\\,T^2}{4\\pi^2} = \\dfrac{4{,}02 \\times 10^{14} \\cdot 7{,}46 \\times 10^{9}}{39{,}4}", "none", "isolei $r^3$; $4\\pi^2 \\approx 39{,}4$"],
        ["r^3 \\approx 7{,}6 \\times 10^{22}\\,\\text{m}^3 = 76 \\times 10^{21}\\,\\text{m}^3", "implies", "expoente múltiplo de $3$"],
        ["r \\approx \\sqrt[3]{76} \\times 10^{7} \\approx 4{,}2 \\times 10^{7}\\,\\text{m}", "implies", "$4{,}2^3 \\approx 74$", "intermediate"],
        ["h = r - R \\approx 4{,}2 \\times 10^{7} - 0{,}64 \\times 10^{7} \\approx 3{,}6 \\times 10^{7}\\,\\text{m}", "implies", "altitude acima da superfície", "intermediate"],
      ]),
      RES("s5-r", "Item (c)", "r \\approx 42\\,000\\,\\text{km} \\qquad \\text{altitude} \\approx 36\\,000\\,\\text{km}"),
    ], [
      ["Item (c). Um satélite geoestacionário gira junto com a Terra: período de $24$ horas, ou $86\\,400$ segundos. Isolando $r^3$ na lei de Kepler: $GM$ vezes $T^2$, dividido por $4\\pi^2$. Fazendo as contas, $r^3$ dá cerca de $7{,}6 \\times 10^{22}$ metros cúbicos. Para tirar a raiz cúbica, reescrevo com expoente múltiplo de três: $76 \\times 10^{21}$. A raiz cúbica de $10^{21}$ é $10^7$; a de $76$ é pouco mais de $4{,}2$. Então $r \\approx 4{,}2 \\times 10^7$ metros.", ["s5-d"]],
      ["São cerca de $42$ mil quilômetros do centro da Terra; descontando o raio, uns $36$ mil quilômetros de altitude. É lá que ficam os satélites de TV e de meteorologia — parados em relação ao chão.", ["s5-r"]],
    ], {
      pads: [
        pad("s5-r1", "Como se tira a raiz cúbica de um número em notação científica?", "A passagem de $76 \\times 10^{21}$ para $4{,}2 \\times 10^{7}$ usa propriedades de potências não revisadas.", {
          anchor: "s5-d",
          elements: [
            DER("s5-r1-d", [
              ["\\sqrt[3]{a \\times 10^{3k}} = \\sqrt[3]{a} \\times 10^{k}", "none", "pois $(10^{k})^3 = 10^{3k}$"],
              ["7{,}6 \\times 10^{22} = 76 \\times 10^{21}", "none", "andei uma casa: o expoente vira múltiplo de $3$"],
              ["\\sqrt[3]{76} \\approx 4{,}2 \\quad (4{,}2^3 = 74{,}1;\\; 4{,}3^3 = 79{,}5)", "none", "por tentativas", "intermediate"],
              ["r \\approx 4{,}2 \\times 10^{7}\\,\\text{m}", "therefore", "", "result"],
            ]),
            T("s5-r1-c", "Conferindo: $(4{,}24 \\times 10^7)^3 = 76{,}2 \\times 10^{21} \\approx 7{,}6 \\times 10^{22}$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A raiz cúbica de uma potência de dez é fácil quando o expoente é múltiplo de três: basta dividir o expoente por três. Então primeiro ajusto: $7{,}6 \\times 10^{22}$ é o mesmo que $76 \\times 10^{21}$ — aumentei o coeficiente dez vezes e diminuí o expoente em um.", ["s5-r1-d"]],
            ["A raiz cúbica de $10^{21}$ é $10^7$. E a de $76$, por tentativas: $4$ ao cubo é $64$, pouco; $4{,}2$ ao cubo é $74$; $4{,}3$ ao cubo, $79{,}5$. Fica perto de $4{,}24$. Elevando de volta ao cubo, recuperamos os $7{,}6 \\times 10^{22}$.", ["s5-r1-c"]],
          ],
        }),
      ],
    }),
    step("s6", "verification", "A Lua confirma Kepler", "Comparar T²/r³ da Lua com a previsão 4π²/GM.", [
      TAB("s6-t", ["", "$r$ (m)", "$T$ (s)", "$T^2/r^3$ (s²/m³)"], [
        ["Lua (observado)", "$3{,}84 \\times 10^{8}$", "$2{,}36 \\times 10^{6}$", "$9{,}8 \\times 10^{-14}$"],
        ["geoestacionário", "$4{,}24 \\times 10^{7}$", "$8{,}64 \\times 10^{4}$", "$9{,}8 \\times 10^{-14}$"],
        ["previsão $4\\pi^2/GM$", "—", "—", "$9{,}8 \\times 10^{-14}$"],
      ], "mesma razão para tudo o que orbita a Terra", 2),
      LIST("s6-sum", [
        "$F = G\\dfrac{Mm}{d^2}$: atração mútua, inverso do quadrado",
        "$g = \\dfrac{GM}{R^2}$ (distância ao centro)",
        "órbita circular: gravidade = resultante centrípeta",
        "$T^2 = \\dfrac{4\\pi^2}{GM} r^3$ — a massa do satélite não importa",
      ], "check", "variable"),
    ], [
      ["A verificação final usa a própria Lua, que não entrou em nenhuma conta do item (c). Com o raio e o período observados, $T^2/r^3$ dá $9{,}8 \\times 10^{-14}$. O satélite geoestacionário dá o mesmo, e a previsão teórica $4\\pi^2/GM$ também. Uma única lei explica a maçã, a Lua e os satélites.", ["s6-t"]],
      ["Resumo: a gravitação é uma atração mútua que cai com o quadrado da distância; dela sai o valor de $g$; numa órbita circular a gravidade é a resultante centrípeta; e daí vem a terceira lei de Kepler, em que a massa do satélite não importa.", ["s6-sum"]],
    ], { newPage: true }),
  ],
};
