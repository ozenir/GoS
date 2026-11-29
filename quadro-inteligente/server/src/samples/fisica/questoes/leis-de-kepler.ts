/**
 * Física · Mecânica — Questões da aula de leis de Kepler.
 * ENEM 2012 (Q74), ITA 2010 (Q3), ITA 2008 (Q2), ENEM 2024 PPL (Q115), ITA 2011 (Q4) e ITA 2013 (Q20).
 * O ENEM quase não cobra Kepler: duas questões mais acessíveis do ITA ocupam o nível intermediário
 * (a fonte de cada questão é a real; o nível indica a dificuldade).
 */
import type { LessonContentInput } from "@qi/shared";
import { circ, curve, DER, DIAG, lbl, pad, poly, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

type P = [number, number];
const elipse = (a: number, b: number, cx = 0, n = 64): P[] =>
  Array.from({ length: n }, (_, k) => [Math.round((cx + a * Math.cos((2 * Math.PI * k) / n)) * 1000) / 1000, Math.round(b * Math.sin((2 * Math.PI * k) / n) * 1000) / 1000] as P);

export const FQ_KEPLER: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: leis de Kepler",
    statement:
      "Seis questões de provas aplicadas sobre as leis de Kepler: 1 aquecimento (ENEM 2012), 3 no nível do ENEM (ITA 2010, ITA 2008 e ENEM 2024 PPL) e 2 no nível do ITA (2011 e 2013).",
    subject: "Física",
    topic: "Leis de Kepler — questões de ENEM e ITA",
    subtopics: ["Movimento retrógrado", "Lei das áreas sem gravidade", "3ª lei para outra estrela", "Energia de órbitas e transferência", "3ª lei em dois sistemas", "Energia da órbita elíptica"],
    level: "Ensino Médio",
    learningObjective:
      "Aplicar as três leis de Kepler a situações de prova: interpretar o movimento aparente dos planetas, usar a lei das áreas e a 3ª lei por comparação e relacionar o semieixo maior com a energia da órbita (BNCC EM13CNT204).",
    prerequisites: ["Aula de Leis de Kepler", "Gravitação universal", "Conservação da energia"],
    finalAnswer: "1-A; 2-A; 3-D ($\\approx 0{,}3$ massa solar); 4-A ($E_2 > E_E > E_1$); 5-B; 6-A ($E = -GMm/2a$).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Achar que a lei das áreas só vale com gravidade.",
        why: "Ela foi descoberta para planetas, então parece uma propriedade da força do Sol.",
        correction: "Ela vale para qualquer força central — e também para força nenhuma: em linha reta e velocidade constante, os triângulos varridos têm mesma base e mesma altura.",
        stepId: "q2b",
      },
      {
        mistake: "Comparar, pela 3ª lei, corpos que giram em torno de astros diferentes sem corrigir a massa central.",
        why: "Esquece que a constante $T^2/a^3$ depende da massa do corpo central.",
        correction: "$T^2/a^3 = 4\\pi^2/(GM)$: para outra estrela, a razão entre as constantes dá a razão entre as massas.",
        stepId: "q3b",
      },
      {
        mistake: "Pensar que uma órbita maior tem menos energia porque o satélite é mais lento.",
        why: "Olha só a energia cinética.",
        correction: "A energia mecânica é $E = -GMm/(2a)$: cresce (fica menos negativa) com o semieixo maior. Para subir de órbita é preciso gastar combustível.",
        stepId: "q4b",
      },
    ],
    siblingProblem: {
      statement:
        "Um exoplaneta gira em órbita circular em torno de uma estrela com o dobro da massa do Sol, a $2\\,\\text{UA}$ dela. Qual o seu período, em anos terrestres?",
      data: ["$M = 2\\,M_\\odot$", "$r = 2\\,\\text{UA}$", "Terra: $1\\,\\text{UA}$, $1$ ano, em torno de $M_\\odot$"],
      hint: "$T^2 \\propto r^3/M$: compare com a Terra.",
      answer: "$T^2 = \\dfrac{2^3}{2} = 4 \\Rightarrow T = 2$ anos.",
    },
  },
  steps: [
    abertura("Leis de Kepler", [
      ["tranquila", "ENEM 2012", "o laço de Marte no céu"],
      ["enem", "ITA 2010", "a lei das áreas sem gravidade"],
      ["enem", "ITA 2008", "a massa da estrela Gliese 581"],
      ["enem", "ENEM 2024 (PPL)", "energias na transferência de órbita"],
      ["ita", "ITA 2011", "a Terra e a Lua em novas órbitas"],
      ["ita", "ITA 2013", "a energia de uma órbita elíptica"],
    ], [
      "Seis questões de provas aplicadas sobre as leis de Kepler. O ENEM quase não cobra o tema; por isso, duas questões mais acessíveis do ITA ocupam o nível intermediário.",
      "As do ITA juntam Kepler com gravitação e energia: comparar sistemas diferentes e descobrir a energia de uma elipse.",
      "Regra de ouro: na 3ª lei, compare com um sistema conhecido — a Terra em volta do Sol, ou a Lua em volta da Terra.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2012 · questão 74", titulo: "O laço de Marte",
      enunciado: [
        "A característica que permite identificar um planeta no céu é o seu movimento relativo às estrelas fixas. Se observarmos a posição de um planeta por vários dias, verificaremos que sua posição em relação às estrelas fixas se modifica regularmente. A figura destaca o movimento de Marte observado em intervalos de 10 dias, registrado da Terra.",
        "Qual a causa da forma da trajetória do planeta Marte registrada na figura?",
      ],
      figura: DIAG("q1-fig", [-3.8, 3.8], [-2.0, 2.0], [
        curve([[-3.4, -1.5], [-2.2, -0.9], [-1, -0.3], [0.4, 0.5], [1.8, 1.1], [2.9, 1.3], [3.1, 1.0], [2.2, 0.55], [0.6, 0.25], [-1.2, 0.2], [-1.7, 0.45], [-1.2, 0.05], [0.4, -0.15], [2.0, -0.2], [3.5, 0.1]], "red", true, "end"),
        sg([-3.6, -1.85], [3.6, -0.6], "gray", "none", "", true, "thin"),
        lbl([-3.2, -1.1], "Marte", "red", "above", "sm"),
        pt([-2.6, 1.4], "gray"), pt([-1.4, 1.7], "gray"), pt([1.0, -1.3], "gray"), pt([2.8, -0.8], "gray"),
        lbl([-3.4, 1.8], "$155^\\circ$", "gray", "center", "sm"), lbl([3.3, 1.8], "$130^\\circ$", "gray", "center", "sm"),
      ], "md", "Marte a cada 10 dias, entre as estrelas fixas (redesenhado)"),
      alternativas: [
        "A maior velocidade orbital da Terra faz com que, em certas épocas, ela ultrapasse Marte.",
        "A presença de outras estrelas faz com que sua trajetória seja desviada por meio da atração gravitacional.",
        "A órbita de Marte, em torno do Sol, possui uma forma elíptica mais acentuada que a dos demais planetas.",
        "A atração gravitacional entre a Terra e Marte faz com que este planeta apresente uma órbita irregular em torno do Sol.",
        "A proximidade de Marte com Júpiter, em algumas épocas do ano, faz com que a atração gravitacional de Júpiter interfira em seu movimento.",
      ],
      leitura: [
        "Aquecimento do ENEM 2012. É o laço que Ptolomeu explicava com epiciclos — lembra do início da aula?",
        "A pergunta é sobre a causa da FORMA vista daqui. Quem observa está numa Terra que também se move.",
      ],
      resolucao: [
        DER("q1-d", [
          ["T_{\\text{Terra}} = 1 \\text{ ano} < T_{\\text{Marte}} \\approx 1{,}9 \\text{ ano}", "none", "3ª lei: órbita menor, período menor"],
          ["\\text{a Terra alcança e ultrapassa Marte}", "implies", "como na pista de dentro"],
          ["\\text{a linha de visada recua: laço aparente}", "therefore", "nenhuma força extra", "intermediate"],
        ]),
      ],
      fala: [
        ["A Terra está mais perto do Sol e, pela terceira lei, dá a volta mais depressa: 1 ano contra 1,9 de Marte. De tempos em tempos ela alcança Marte e passa por ele. Durante a ultrapassagem, a direção em que vemos Marte recua em relação às estrelas do fundo — e ele parece fazer um laço. Nada de forças extras ou órbitas irregulares: é efeito de perspectiva.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{a Terra ultrapassa Marte}", text: "alternativa A" },
      macete: ["movimento aparente = movimento de quem observa", "Antes de procurar uma força estranha, lembre que o observador também se move. Laço de planeta externo = ultrapassagem pela Terra."],
      fecho: [
        "A Terra, mais rápida, ultrapassa Marte: alternativa A.",
        "Macete: quando o céu parece fazer algo estranho, pergunte primeiro o que a Terra está fazendo.",
      ],
      notas: "Gabarito oficial: A.",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ITA 2010 · questão 3", titulo: "A lei das áreas sem gravidade",
      enunciado: [
        "Considere um segmento de reta que liga o centro de qualquer planeta do sistema solar ao centro do Sol. De acordo com a 2ª Lei de Kepler, tal segmento percorre áreas iguais em tempos iguais. Considere, então, que em dado instante deixasse de existir o efeito da gravitação entre o Sol e o planeta.",
        "Assinale a alternativa correta.",
      ],
      alternativas: [
        "O segmento de reta em questão continuaria a percorrer áreas iguais em tempos iguais.",
        "A órbita do planeta continuaria a ser elíptica, porém com focos diferentes e a 2ª Lei de Kepler continuaria válida.",
        "A órbita do planeta deixaria de ser elíptica e a 2ª Lei de Kepler não seria mais válida.",
        "A 2ª Lei de Kepler só é válida quando se considera uma força que depende do inverso do quadrado das distâncias entre os corpos e, portanto, deixaria de ser válida.",
        "O planeta iria se dirigir em direção ao Sol.",
      ],
      figura: DIAG("q2-fig", [-0.6, 6.4], [-0.6, 2.4], [
        pt([0, 0], "variable", "Sol"),
        sg([0.6, 1.8], [6.0, 1.8], "data", "end", "", false, "thin"),
        poly([[0, 0], [1.6, 1.8], [3.0, 1.8]], "intermediate", "intermediate", "$A_1$"),
        poly([[0, 0], [4.2, 1.8], [5.6, 1.8]], "purple", "purple", "$A_2$"),
        sg([1.6, 2.05], [3.0, 2.05], "gray", "both", "$v\\,\\Delta t$", false, "thin"),
        sg([4.2, 2.05], [5.6, 2.05], "gray", "both", "$v\\,\\Delta t$", false, "thin"),
      ], "md", "sem gravidade: linha reta, velocidade constante"),
      leitura: [
        "ITA 2010, conceitual. O que acontece com um corpo que deixa de sofrer força? E a área varrida por ele, vista do Sol?",
        "Desenhe a nova trajetória e dois intervalos de tempo iguais. Compare as áreas dos triângulos.",
      ],
      resolucao: [
        DER("q2-d", [
          ["F = 0 \\Rightarrow \\text{MRU: reta com } v \\text{ constante}", "none", "1ª lei de Newton"],
          ["A = \\tfrac{1}{2} \\cdot \\underbrace{v\\,\\Delta t}_{\\text{base}} \\cdot \\underbrace{h}_{\\text{distância Sol–reta}}", "none", "mesma base, mesma altura"],
          ["A_1 = A_2 \\text{ em tempos iguais}", "therefore", "a 2ª lei continua valendo", "intermediate"],
        ]),
      ],
      fala: [
        ["Sem gravidade, nenhuma força: o planeta sai em linha reta com velocidade constante, pela primeira lei de Newton — nada de elipse, nem de ir em direção ao Sol. Agora a surpresa: em tempos iguais ele percorre segmentos iguais, $v\\,\\Delta t$, sobre a mesma reta. Os triângulos com vértice no Sol têm a mesma base e a mesma altura — a distância do Sol à reta. Áreas iguais! A lei das áreas continua valendo.", ["q2-d"]],
      ],
      resposta: { latex: "A_1 = A_2", text: "alternativa A" },
      macete: ["força central (ou nenhuma) conserva as áreas", "A lei das áreas não depende de a força ser $1/d^2$: vale sempre que a força aponta para o ponto fixo — e também quando não há força. Triângulos de mesma base e mesma altura têm a mesma área."],
      fecho: [
        "O segmento continuaria varrendo áreas iguais em tempos iguais: alternativa A.",
        "Macete: lei das áreas = força central. Sem força nenhuma, ela vale de graça.",
      ],
      notas: "Gabarito oficial: A. A lei das áreas equivale à conservação do momento angular em relação ao Sol, que vale para qualquer força central.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ITA 2008 · questão 2", titulo: "A massa da estrela Gliese 581",
      enunciado: [
        "A estrela anã vermelha Gliese 581 possui um planeta que, num período de 13 dias terrestres, realiza em torno da estrela uma órbita circular, cujo raio é igual a 1/14 da distância média entre o Sol e a Terra.",
        "Sabendo que a massa do planeta é aproximadamente igual à da Terra, pode-se dizer que a razão entre as massas da Gliese 581 e do nosso Sol é de aproximadamente",
      ],
      alternativas: ["$0{,}05$", "$0{,}1$", "$0{,}6$", "$0{,}3$", "$4{,}0$"],
      leitura: [
        "ITA 2008. Outra estrela, outro planeta. A 3ª lei vale lá também — mas com outra constante.",
        "Dados: $T = 13$ dias, $r = 1/14$ UA. Compare com a Terra: $T = 365$ dias, $r = 1$ UA. A massa do planeta não entra.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\dfrac{T^2}{r^3} = \\dfrac{4\\pi^2}{G M} \\Rightarrow M \\propto \\dfrac{r^3}{T^2}", "none", "a constante depende da massa central"],
          ["\\dfrac{M_G}{M_\\odot} = \\left(\\dfrac{1}{14}\\right)^3 \\left(\\dfrac{365}{13}\\right)^2", "implies", "comparando com a Terra"],
          ["= \\dfrac{788}{2\\,744} \\approx 0{,}29 \\approx 0{,}3", "implies", "$28^2 \\approx 788$; $14^3 = 2\\,744$", "intermediate"],
        ]),
      ],
      fala: [
        ["A constante da terceira lei é $4\\pi^2/GM$, com $M$ a massa da estrela. Então a massa é proporcional a $r^3/T^2$. Comparo com a Terra em volta do Sol: o raio é 1/14 — ao cubo, 1 sobre 2 744 — e o período é 365/13, cerca de 28 — ao quadrado, uns 788. Dividindo, $0{,}29$: a Gliese 581 tem cerca de 0,3 massa solar. Faz sentido: anãs vermelhas são estrelas pequenas.", ["q3-d"]],
      ],
      resposta: { latex: "\\dfrac{M_G}{M_\\odot} \\approx 0{,}3", text: "alternativa D" },
      macete: ["$M \\propto r^3/T^2$", "A 3ª lei \"pesa\" estrelas: com o raio e o período de um planeta, compare com a Terra ($1\\,\\text{UA}$, $1$ ano, $1\\,M_\\odot$)."],
      fecho: [
        "Cerca de 0,3 massa solar: alternativa D.",
        "Macete: é assim que os astrônomos medem a massa de estrelas e de planetas com luas — pelo período e pelo raio da órbita de quem gira em volta.",
      ],
      notas: "Gabarito oficial: D.",
      pads: [
        pad("q3-r1", "De onde vem $T^2/r^3 = 4\\pi^2/(GM)$?", "A constante da 3ª lei é usada com a massa da estrela.", {
          anchor: "q3-d",
          elements: [
            DER("q3-r1-d", [
              ["\\dfrac{G M m}{r^2} = m\\,\\dfrac{v^2}{r}", "none", "a gravidade é a resultante centrípeta"],
              ["v = \\dfrac{2\\pi r}{T} \\Rightarrow \\dfrac{G M}{r} = \\dfrac{4\\pi^2 r^2}{T^2}", "implies", "uma volta por período"],
              ["\\dfrac{T^2}{r^3} = \\dfrac{4\\pi^2}{G M}", "therefore", "a massa $m$ do planeta se cancela", "result"],
            ]),
          ],
          say: [
            ["Na órbita circular a gravidade é a resultante centrípeta. Troco a velocidade por $2\\pi r/T$ e reorganizo: $T^2/r^3 = 4\\pi^2/GM$. A massa do planeta some — por isso o enunciado pôde dizer só que ela é \"parecida com a da Terra\". A constante depende só da estrela.", ["q3-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2024 · PPL · questão 115", titulo: "Subindo para a órbita geoestacionária",
      enunciado: [
        "Os satélites em órbitas geoestacionárias ocupam uma posição fixa em relação à superfície da Terra e, por isso, podem ser usados como sistemas de comunicação. O lançamento de um satélite geoestacionário envolve três etapas: lança-se o satélite até uma órbita circular próxima (órbita $R_1$); aplica-se um impulso tangencial à trajetória no ponto A, mudando-se para uma órbita elíptica até o satélite atingir o ponto B, que coincide com o raio da órbita geoestacionária; no ponto B, efetua-se uma mudança para a órbita circular $R_2$, aplicando-se um impulso tangente à trajetória.",
        "Sendo $E_1$, $E_2$ e $E_E$ as energias mecânicas do satélite nas órbitas $R_1$, $R_2$ e na elíptica, a relação entre elas é",
      ],
      figura: DIAG("q4-fig", [-4.6, 4.6], [-3.2, 3.2], [
        circ([0, 0], 1.2, "data"),
        circ([0, 0], 3.0, "variable"),
        poly(elipse(2.1, 1.9, 0.9), "red", "none", "", true, true),
        { kind: "body", shape: "ball", at: [0, 0], size: 0.35, ink: "blue", label: "Terra" },
        pt([-1.2, 0], "data", "A"),
        pt([3.0, 0], "variable", "B"),
        lbl([0, -0.8], "$R_1$", "data", "center", "sm"),
        lbl([-2.45, 2.45], "$R_2$", "variable", "center", "sm"),
        lbl([2.2, -1.7], "E", "red", "center", "sm"),
      ], "md", "órbita de transferência: elipse tangente às duas circunferências"),
      alternativas: ["$E_2 > E_E > E_1$", "$E_2 < E_E < E_1$", "$E_1 = E_E < E_2$", "$E_1 < E_E = E_2$", "$E_1 > E_E = E_2$"],
      leitura: [
        "ENEM 2024, reaplicação. Um satélite sobe em três etapas, com dois \"empurrões\" do motor.",
        "O que um impulso tangencial, no sentido do movimento, faz com a energia mecânica? Pense no trabalho do motor.",
      ],
      resolucao: [
        DER("q4-d", [
          ["\\text{impulso no sentido do movimento} \\Rightarrow W_{\\text{motor}} > 0", "none", "o motor aumenta a energia"],
          ["E_1 \\xrightarrow{\\;+W\\;} E_E \\xrightarrow{\\;+W\\;} E_2", "implies", "dois empurrões"],
          ["E = -\\dfrac{G M m}{2a}: \\; a_1 < a_E < a_2", "none", "mesma conclusão pelo semieixo", "intermediate"],
          ["E_2 > E_E > E_1", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["Entre um impulso e outro, só a gravidade age e a energia mecânica se conserva. Cada impulso é dado no sentido do movimento: o motor realiza trabalho positivo e aumenta a energia. Dois empurrões, dois aumentos: $E_1 < E_E < E_2$. A fórmula da energia de órbita confirma: $E = -GMm/2a$ fica menos negativa quando o semieixo maior aumenta — e $a$ cresce de $R_1$ para a elipse e da elipse para $R_2$.", ["q4-d"]],
      ],
      resposta: { latex: "E_2 > E_E > E_1", text: "alternativa A" },
      macete: ["órbita maior, energia maior", "A energia mecânica de órbita é $-GMm/2a$: negativa e crescente com o semieixo maior. O satélite fica mais lento lá em cima, mas tem MAIS energia — por isso subir custa combustível."],
      fecho: [
        "$E_2 > E_E > E_1$: alternativa A.",
        "Macete: na mesma órbita a energia não muda; cada empurrão para a frente sobe de órbita e de energia.",
      ],
      notas: "Gabarito oficial: A. A elipse tangente às duas circunferências é a órbita de transferência de Hohmann.",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2011 · questão 4", titulo: "A Terra e a Lua em novas órbitas",
      enunciado: [
        "Na ficção científica \"A Estrela\", de H. G. Wells, um grande asteroide passa próximo à Terra que, em consequência, fica com sua nova órbita mais próxima do Sol e tem seu ciclo lunar alterado para 80 dias.",
        "Pode-se concluir que, após o fenômeno, o ano terrestre e a distância Terra-Lua vão tornar-se, respectivamente,",
      ],
      alternativas: [
        "mais curto — aproximadamente a metade do que era antes.",
        "mais curto — aproximadamente duas vezes o que era antes.",
        "mais curto — aproximadamente quatro vezes o que era antes.",
        "mais longo — aproximadamente a metade do que era antes.",
        "mais longo — aproximadamente um quarto do que era antes.",
      ],
      leitura: [
        "ITA 2011. Duas órbitas mudam: a da Terra em volta do Sol e a da Lua em volta da Terra. Cada uma com a sua terceira lei.",
        "O ciclo lunar era de cerca de 27 a 29 dias. Passou para 80: quase o triplo.",
      ],
      resolucao: [
        DER("q5-d", [
          ["r_{\\text{Terra}} \\downarrow \\Rightarrow T_{\\text{ano}} \\downarrow", "none", "3ª lei em volta do Sol: ano mais curto"],
          ["\\dfrac{r'}{r} = \\left(\\dfrac{T'}{T}\\right)^{2/3} \\approx \\left(\\dfrac{80}{28}\\right)^{2/3}", "none", "3ª lei em volta da Terra"],
          ["\\approx 2{,}86^{2/3} \\approx 2{,}0", "implies", "$2^{3/2} \\approx 2{,}83$", "intermediate"],
        ]),
      ],
      fala: [
        ["Primeira parte: a Terra ficou mais perto do Sol. Pela terceira lei, órbita menor, período menor — o ano fica mais curto. Isso já elimina D e E.", ["q5-d"]],
        ["Segunda parte: a Lua gira em torno da Terra, com outra constante, mas a mesma lei: $r^3 \\propto T^2$. O período passou de uns 28 dias para 80, multiplicado por cerca de 2,86. O raio fica multiplicado por $2{,}86^{2/3}$. Truque: $2^{3/2} = 2{,}83$, praticamente o mesmo número. Então o raio dobra.", ["q5-d"]],
      ],
      resposta: { latex: "\\text{ano mais curto;}\\; d_{\\text{Terra–Lua}} \\approx 2\\times", text: "alternativa B" },
      macete: ["período ×2,83 ⇔ raio ×2", "Guarde o par da 3ª lei: dobrar o raio multiplica o período por $2\\sqrt2 \\approx 2{,}83$ — e vice-versa. Quadruplicar o raio multiplica o período por 8."],
      fecho: [
        "Ano mais curto e distância Terra–Lua cerca de duas vezes maior: alternativa B.",
        "Macete: decore os pares da 3ª lei — raio ×2 ↔ período ×2,83; raio ×4 ↔ período ×8.",
      ],
      notas: "Gabarito oficial: B. Com o período sideral (27,3 d) a razão dá 2,05; com o sinódico (29,5 d), 1,94 — nos dois casos, cerca de 2.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2013 · questão 20", titulo: "A energia de uma órbita elíptica",
      enunciado: [
        "Uma lua de massa $m$ de um planeta distante, de massa $M \\gg m$, descreve uma órbita elíptica com semieixo maior $a$ e semieixo menor $b$, perfazendo um sistema de energia $E$. A lei das áreas de Kepler relaciona a velocidade $v$ da lua no apogeu com sua velocidade $v'$ no perigeu, isto é, $v'(a - e) = v(a + e)$, em que $e$ é a medida do centro ao foco da elipse.",
        "Nessas condições, podemos afirmar que",
      ],
      figura: DIAG("q6-fig", [-3.6, 3.6], [-2.4, 2.4], [
        poly(elipse(3, 2), "gray"),
        { kind: "body", shape: "ball", at: [2.24, 0], size: 0.22, ink: "blue", label: "$M$" },
        pt([3, 0], "data", "perigeu"),
        pt([-3, 0], "red", "apogeu"),
        vc([3, 0], [3, 1.4], "data", "$v'$"),
        vc([-3, 0], [-3, -0.6], "red", "$v$"),
        sg([2.24, -0.35], [3, -0.35], "data", "both", "$a - e$", false, "thin"),
        sg([-3, -0.35], [2.24, -0.35], "red", "both", "$a + e$", false, "thin"),
      ], "md", "perigeu a $a - e$ e apogeu a $a + e$ do planeta"),
      alternativas: [
        "$E = -GMm/(2a)$.",
        "$E = -GMm/(2b)$.",
        "$E = -GMm/(2e)$.",
        "$E = -GMm/\\sqrt{a^2 + b^2}$.",
        "$v' = \\sqrt{2GM/(a - e)}$.",
      ],
      leitura: [
        "ITA 2013. O enunciado já dá a lei das áreas no apogeu e no perigeu. Falta uma segunda equação para as duas velocidades.",
        "A energia mecânica se conserva ao longo da órbita: escreva-a no perigeu e no apogeu.",
      ],
      resolucao: [
        DER("q6-d", [
          ["r_P = a - e,\\quad r_A = a + e,\\quad v = v'\\,\\dfrac{r_P}{r_A}", "none", "lei das áreas (dada)", "data"],
          ["\\tfrac{1}{2}m v'^2 - \\dfrac{GMm}{r_P} = \\tfrac{1}{2}m v^2 - \\dfrac{GMm}{r_A}", "none", "energia no perigeu = no apogeu"],
          ["v'^2 = \\dfrac{2GM\\,r_A}{r_P\\,(r_A + r_P)} = \\dfrac{GM\\,r_A}{a\\,r_P}", "implies", "$r_A + r_P = 2a$", "intermediate"],
          ["E = \\dfrac{GMm\\,r_A}{2a\\,r_P} - \\dfrac{GMm}{r_P} = \\dfrac{GMm}{r_P}\\cdot\\dfrac{r_A - 2a}{2a}", "implies", ""],
          ["r_A - 2a = -r_P \\Rightarrow E = -\\dfrac{GMm}{2a}", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["Duas equações: a lei das áreas, que o enunciado dá, e a conservação da energia entre o perigeu e o apogeu. Substituindo $v$ pela lei das áreas, sobra só $v'$. Depois de simplificar — e usando que perigeu mais apogeu é o eixo maior, $2a$ —, $v'^2 = GM\\,r_A/(a\\,r_P)$.", ["q6-d"]],
        ["Agora a energia no perigeu: a cinética menos a potencial. Coloco $GMm/r_P$ em evidência e aparece $r_A - 2a$, que é exatamente $-r_P$. O $r_P$ se cancela e fica $E = -GMm/2a$: a energia da órbita só depende do semieixo maior! A alternativa E é a velocidade de escape no perigeu — maior que a da lua, que fica presa.", ["q6-d"]],
      ],
      resposta: { latex: "E = -\\dfrac{GMm}{2a}", text: "alternativa A" },
      macete: ["energia e período só enxergam $a$", "Na elipse, $E = -GMm/(2a)$ e $T^2 \\propto a^3$: órbitas com o mesmo semieixo maior têm a mesma energia e o mesmo período, qualquer que seja o achatamento."],
      fecho: [
        "$E = -GMm/(2a)$: alternativa A.",
        "Macete: energia e período dependem só do semieixo maior. Na circular, $a = r$ e $E = -GMm/(2r)$ — metade da energia potencial.",
      ],
      notas: "Gabarito oficial: A.",
      duvidas: [["Por que a energia é negativa?", "Porque a energia potencial gravitacional é tomada como zero no infinito. Energia negativa = órbita presa; energia zero ou positiva = o corpo escapa."]],
      pads: [
        pad("q6-r1", "Como sai $v'^2 = \\dfrac{GM\\,r_A}{a\\,r_P}$?", "A álgebra entre a conservação da energia e o resultado foi resumida.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["v'^2 - v'^2\\dfrac{r_P^2}{r_A^2} = 2GM\\left(\\dfrac{1}{r_P} - \\dfrac{1}{r_A}\\right)", "none", "dividi por $m/2$ e troquei $v$"],
              ["v'^2\\,\\dfrac{(r_A - r_P)(r_A + r_P)}{r_A^2} = 2GM\\,\\dfrac{r_A - r_P}{r_P\\,r_A}", "implies", "diferença de quadrados"],
              ["v'^2 = \\dfrac{2GM\\,r_A}{r_P\\,(r_A + r_P)} = \\dfrac{GM\\,r_A}{a\\,r_P}", "implies", "cancelei $r_A - r_P$; $r_A + r_P = 2a$", "result"],
            ]),
            T("q6-r1-c", "Conferindo na circular ($r_A = r_P = a$): $v'^2 = GM/a$, a velocidade orbital de sempre ✓", "note", "intermediate"),
          ],
          say: [
            ["Divido a equação da energia por $m/2$ e troco $v$ por $v'\\,r_P/r_A$. À esquerda, $v'^2$ vezes $1 - r_P^2/r_A^2$ — diferença de quadrados. À direita, $2GM$ vezes $(r_A - r_P)/(r_P r_A)$. O fator $r_A - r_P$ aparece dos dois lados e se cancela.", ["q6-r1-d"]],
            ["E a conferência: se a órbita for circular, $r_A = r_P = a$ e sobra $v'^2 = GM/a$, a velocidade orbital que já conhecíamos.", ["q6-r1-c"]],
          ],
        }),
      ],
    }),

    fechamento([
      "laço de planeta: a Terra ultrapassando — o observador também se move",
      "lei das áreas: vale para força central e até sem força",
      "$M \\propto r^3/T^2$: a 3ª lei pesa estrelas",
      "órbita maior, energia maior: $E = -GMm/(2a)$",
      "raio ×2 ↔ período ×2,83; raio ×4 ↔ período ×8",
      "energia e período só dependem do semieixo maior",
    ], [
      "Kepler nas provas: o ENEM cobra o significado — o laço de Marte, a energia para subir de órbita. O ITA cobra a comparação entre sistemas e a energia da elipse.",
      "Em quase todas, o caminho foi o mesmo: comparar com um sistema conhecido, em vez de fazer a conta com $G$.",
    ]),
  ],
  simulator: {
    kind: "orbit",
    title: "A 3ª lei em volta da Terra",
    goal: "Ver os pares raio × período da 3ª lei de Kepler usados nas questões.",
    params: [{ key: "r", value: 42.2 }],
    experiments: [
      { id: "e1", title: "Raio ÷ 4, período ÷ 8", instruction: "Compare o geoestacionário (42,2 mil km) com um satélite a 10,55 mil km, um quarto do raio.", params: [{ key: "r", value: 10.55 }], question: "Se o geoestacionário leva 24 h, quanto leva este satélite?", answer: "3 h: um quarto do raio, um oitavo do período — o mesmo par do planeta a 4 UA (8 anos) da aula." },
      { id: "e2", title: "A Lua mais perto", instruction: "Coloque a Lua na metade da distância real: 192 mil km.", params: [{ key: "r", value: 192 }], question: "O período real é 27,3 dias. Quanto seria agora?", answer: "≈ 9,7 dias: metade do raio divide o período por 2,83 — o par da questão 5, ao contrário." },
      { id: "e3", title: "A Lua real", instruction: "Raio de 384 mil km.", params: [{ key: "r", value: 384 }], question: "Confira o período e a constante T²/r³.", answer: "≈ 27 dias, com o mesmo T²/r³ de todos os satélites da Terra: a constante depende só da massa da Terra (questão 3)." },
    ],
    studentQuestions: [{ question: "O simulador só mostra órbitas circulares. E as elípticas?", answer: "Para uma elipse, troque o raio pelo semieixo maior: o período e a energia são os mesmos de uma circular com $r = a$ (questão 6)." }],
  },
};
