/**
 * Física · 1º ano EM — Questões da Aula 12: gravitação universal e leis de Kepler.
 * ENEM 2022 (Q123), ENEM 2009 (Q27), ENEM 2014 (Q82), ENEM 2013 (Q154), ITA 2025 (Q15) e ITA 2024 (Q5).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pad, pt, sg, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_GRAVITACAO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: gravitação universal e leis de Kepler",
    statement:
      "Seis questões de provas reais sobre gravitação: 1 aquecimento (ENEM 2022), 3 no nível do ENEM (2009, 2014 e 2013) e 2 no nível do ITA (2025 e 2024).",
    subject: "Física",
    topic: "Gravitação e leis de Kepler — questões de ENEM e ITA",
    subtopics: ["A força só depende da massa e da distância", "Imponderabilidade em órbita", "Aceleração no MCU orbital", "Força × raio da órbita", "3ª lei de Kepler com fases", "Tamanho aparente e distância"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar $F = GMm/d^2$, a gravidade como força centrípeta e a 3ª lei de Kepler a situações de prova, inclusive estimativas astronômicas (BNCC EM13CNT204).",
    prerequisites: ["Aula 12: gravitação universal e leis de Kepler", "Aula 6: movimento circular", "Notação científica"],
    finalAnswer: "1-E; 2-D; 3-A; 4-B; 5-B ($\\approx 1 \\times 10^{9}\\,\\text{m}$); 6-B (18 meses).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Achar que os planetas seriam \"engolidos\" se o Sol virasse um buraco negro de mesma massa.",
        why: "Associa buraco negro a uma atração maior em qualquer distância.",
        correction: "Fora do corpo, a força gravitacional só depende da massa e da distância ao centro: mesma massa, mesmas órbitas.",
        stepId: "q1b",
      },
      {
        mistake: "Dizer que os astronautas flutuam porque lá \"não há gravidade\".",
        why: "Confunde imponderabilidade com ausência de peso.",
        correction: "A 560 km de altura, $g$ ainda é cerca de 85% do valor na superfície. Os astronautas flutuam porque eles e a nave caem juntos, em órbita.",
        stepId: "q2b",
      },
      {
        mistake: "Usar o intervalo entre lua cheia e lua nova como período orbital.",
        why: "Não percebe que as duas fases são posições opostas na órbita.",
        correction: "De cheia a nova é meia volta: o período é o dobro, 116 dias.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Com a 3ª lei de Kepler, estime o período de Júpiter, que está a cerca de 5,2 UA do Sol. E o raio da órbita de um planeta cujo ano dura 8 anos terrestres?",
      data: ["Terra: 1 UA, 1 ano", "$T^2 \\propto r^3$"],
      hint: "Em UA e anos, $T^2 = r^3$.",
      answer: "$T = 5{,}2^{3/2} \\approx 11{,}9$ anos (o valor real é 11,86). Para $T = 8$ anos: $r = 8^{2/3} = 4\\,\\text{UA}$.",
    },
  },
  steps: [
    abertura("Gravitação", [
      ["tranquila", "ENEM 2022", "se o Sol virasse um buraco negro"],
      ["enem", "ENEM 2009", "massa e peso do telescópio Hubble"],
      ["enem", "ENEM 2014", "a aceleração do coelho em órbita"],
      ["enem", "ENEM 2013", "forças sobre cinco satélites"],
      ["ita", "ITA 2025", "a lua de um planeta exótico"],
      ["ita", "ITA 2024", "o período de Marte segundo Galileu"],
    ], [
      "Última lista do curso: as questões da Aula 12. O ENEM cobra gravitação de forma conceitual — o que a força depende, por que astronautas flutuam.",
      "O ITA cobra estimativas: com uma observação simples e a 3ª lei de Kepler, calcular distâncias e períodos de astros.",
      "Duas ideias resolvem tudo: $F = GMm/d^2$ e, para órbitas circulares, a gravidade é a força centrípeta.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2022 · questão 123", titulo: "Se o Sol virasse um buraco negro",
      enunciado: [
        "Um buraco negro tem tanta matéria numa região tão pequena que nem a luz escapa dele; o raio do seu horizonte de eventos é a superfície a partir da qual nada escapa. Suponha que o Sol fosse substituído instantaneamente por um buraco negro de mesma massa, cujo horizonte de eventos teria cerca de $3{,}0\\,\\text{km}$ de raio.",
        "Após a substituição, o que aconteceria aos planetas do Sistema Solar?",
      ],
      alternativas: ["Eles se moveriam em órbitas espirais, aproximando-se sucessivamente do buraco negro.", "Eles oscilariam aleatoriamente em torno de suas órbitas elípticas originais.", "Eles se moveriam em direção ao centro do buraco negro.", "Eles passariam a precessionar mais rapidamente.", "Eles manteriam suas órbitas inalteradas."],
      leitura: [
        "Aquecimento do ENEM 2022. O texto descreve o buraco negro de um jeito assustador. A pergunta, porém, é sobre a Terra, a 150 milhões de km.",
        "O que muda na fórmula da gravitação quando o Sol vira buraco negro? Veja cada letra de $F = GMm/d^2$.",
      ],
      resolucao: [
        DER("q1-d", [
          ["F = \\dfrac{G\\,M\\,m}{d^2}", "none", ""],
          ["M \\text{ igual},\\; m \\text{ igual},\\; d \\text{ igual}", "none", "a distância é até o centro"],
          ["F \\text{ igual} \\Rightarrow \\text{órbitas inalteradas}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na fórmula da gravitação entram a massa do Sol, a do planeta, a distância entre os centros e a constante $G$. Nada disso muda: a massa é a mesma e a distância ao centro também. A força é a mesma, e as órbitas não mudam. O buraco negro só é diferente perto dele, onde antes havia o interior do Sol.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{órbitas inalteradas}", text: "alternativa E" },
      macete: ["fora, só importam massa e distância", "Para quem está fora de um corpo esférico, a gravidade é a mesma que a de um ponto com toda a massa no centro. Encolher o corpo não muda nada lá fora."],
      fecho: [
        "Órbitas inalteradas: alternativa E. Ficaria escuro e frio, mas a Terra continuaria girando no mesmo lugar.",
        "Macete: olhe as letras da fórmula. Se nenhuma muda, a força não muda.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2009 · questão 27", titulo: "Massa e peso do Hubble",
      enunciado: [
        "O ônibus espacial Atlantis foi lançado com cinco astronautas e uma câmera nova para substituir uma danificada do telescópio Hubble, numa órbita a $560\\,\\text{km}$ de altitude. Dois astronautas saíram da nave e se aproximaram do Hubble; diante da porta de acesso, um deles disse: \"Esse telescópio tem a massa grande, mas o peso é pequeno.\"",
        "Considerando o texto e as leis de Kepler, pode-se afirmar que a frase dita pelo astronauta:",
      ],
      alternativas: [
        "se justifica, porque o tamanho do telescópio determina a sua massa, enquanto seu pequeno peso decorre da falta de ação da aceleração da gravidade",
        "se justifica, porque a inércia do telescópio é grande, enquanto seu peso é pequeno por causa da pequena atração gravitacional de sua própria massa",
        "não se justifica, porque a avaliação da massa e do peso em órbita é feita pelas leis de Kepler, que não se aplicam a satélites artificiais",
        "não se justifica, porque o peso é a força de atração gravitacional da Terra sobre o telescópio, e é essa força que o mantém em órbita",
        "não se justifica, porque o peso implica uma força de reação que não existe nesse ambiente, e a massa poderia ser obtida só pelo volume",
      ],
      leitura: [
        "ENEM 2009. Parece que o astronauta tem razão: lá em cima tudo flutua. A questão quer saber se isso significa \"peso pequeno\".",
        "Faça a conta de cabeça: 560 km é menos de um décimo do raio da Terra, 6 400 km. A gravidade lá não pode ser tão menor.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\dfrac{g_{560}}{g_0} = \\left(\\dfrac{6\\,400}{6\\,960}\\right)^2 \\approx 0{,}85", "none", "$g \\propto 1/d^2$", "intermediate"],
          ["\\text{o peso é a força centrípeta da órbita: } P = \\dfrac{m v^2}{r}", "none", ""],
          ["\\text{flutuar} = \\text{cair junto com a nave, não \"não ter peso\"}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A 560 km de altitude, a distância ao centro da Terra é cerca de 6 960 km. A gravidade cai com o quadrado da distância: ainda é uns 85% da superfície. O peso do Hubble é grande — e é justamente essa força que o mantém girando: ela é a centrípeta da órbita. Astronautas e telescópio parecem sem peso porque estão todos em queda livre juntos, como num elevador com o cabo cortado.", ["q2-d"]],
      ],
      resposta: { latex: "P = \\text{força centrípeta da órbita}", text: "alternativa D" },
      macete: ["em órbita, o peso é a centrípeta", "Imponderabilidade não é falta de peso: é queda livre. Se não houvesse peso, o satélite sairia pela tangente em linha reta (1ª lei)."],
      fecho: [
        "A frase não se justifica: o peso é a atração da Terra e é ele que mantém o Hubble em órbita. Alternativa D.",
        "Macete: sem peso, nada de órbita. Quem flutua em órbita está caindo o tempo todo — só que andando de lado depressa o bastante para nunca chegar ao chão.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2014 · questão 82", titulo: "A aceleração do coelho em órbita",
      enunciado: [
        "Um professor usa uma história em quadrinhos para discutir o movimento de satélites. No terceiro quadrinho, o personagem — um coelho — está em órbita circular em torno da Terra, com velocidade de módulo constante. Despreze forças dissipativas.",
        "Nessas condições, o vetor aceleração tangencial do coelho no terceiro quadrinho é:",
      ],
      alternativas: ["nulo", "paralelo à sua velocidade linear e no mesmo sentido", "paralelo à sua velocidade linear e no sentido oposto", "perpendicular à sua velocidade linear e dirigido para o centro da Terra", "perpendicular à sua velocidade linear e dirigido para fora da superfície da Terra"],
      leitura: [
        "ENEM 2014. A palavra-chave é \"tangencial\". No movimento circular, a aceleração tem duas partes: a tangencial, que muda o módulo da velocidade, e a centrípeta, que muda a direção.",
        "A alternativa D descreve a aceleração centrípeta — correta como física, mas não é o que a pergunta pede.",
      ],
      resolucao: [
        DER("q3-d", [
          ["a_t \\text{ muda o módulo de } v;\\quad a_c \\text{ muda a direção}", "none", "Aula 6"],
          ["|v| \\text{ constante} \\Rightarrow a_t = 0", "implies", "MCU", "intermediate"],
          ["\\vec a = \\vec a_c = \\vec g \\text{ local, para o centro da Terra}", "none", "a gravidade é a centrípeta"],
        ]),
      ],
      fala: [
        ["Aceleração tangencial é a que muda o módulo da velocidade. Se o módulo é constante, ela é nula. A aceleração do coelho existe — é a centrípeta, que aponta para o centro da Terra e é causada pela gravidade —, mas a pergunta é sobre a componente tangencial.", ["q3-d"]],
      ],
      resposta: { latex: "\\vec a_t = \\vec 0", text: "alternativa A" },
      macete: ["leia o adjetivo", "\"Aceleração tangencial\", \"centrípeta\" e \"resultante\" são respostas diferentes para o mesmo movimento. No MCU: tangencial nula, centrípeta $v^2/r$ para o centro."],
      fecho: [
        "Nula: alternativa A. Quem lê \"aceleração\" e não lê \"tangencial\" marca a D.",
        "Macete: no MCU, a tangencial é zero e a centrípeta aponta para o centro. Leia sempre qual delas a questão pede.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2013 · 2º dia · questão 154 (adaptada)", titulo: "Forças sobre cinco satélites",
      enunciado: [
        "A lei da gravitação de Newton estabelece que a força de atração entre dois corpos é $F = G\\dfrac{m_1 m_2}{d^2}$. Cinco satélites de mesma massa, A, B, C, D e E, giram em órbitas circulares em torno da Terra, com raios $d_A > d_B > d_C > d_D > d_E$.",
        "Como são as intensidades das forças que a Terra exerce sobre cada satélite ao longo do tempo?",
      ],
      alternativas: [
        "iguais para todos e constantes no tempo",
        "constantes no tempo, maiores para os satélites de órbita menor ($F_E > F_D > F_C > F_B > F_A$)",
        "constantes no tempo, maiores para os satélites de órbita maior",
        "variando periodicamente no tempo, com o período de cada órbita",
        "crescendo com o tempo, à medida que os satélites caem",
      ],
      leitura: [
        "ENEM 2013, da prova de Matemática — gravitação também cai lá! Adaptada: no original, as alternativas são gráficos de força × tempo.",
        "Duas perguntas: a força de cada satélite muda com o tempo? E como se comparam entre si?",
      ],
      resolucao: [
        DER("q4-d", [
          ["\\text{órbita circular} \\Rightarrow d \\text{ constante} \\Rightarrow F \\text{ constante no tempo}", "none", "retas horizontais"],
          ["\\text{mesma massa} \\Rightarrow F \\propto \\dfrac{1}{d^2}", "none", ""],
          ["d_A > \\dots > d_E \\Rightarrow F_A < \\dots < F_E", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Em órbita circular, a distância não muda, então a força de cada satélite é constante no tempo: no gráfico, retas horizontais. Como as massas são iguais, a força só depende de $1/d^2$: o satélite mais próximo, o E, sofre a maior força; o mais distante, o A, a menor.", ["q4-d"]],
      ],
      resposta: { latex: "F_E > F_D > F_C > F_B > F_A", text: "alternativa B" },
      macete: ["órbita circular = força constante em módulo", "Em órbita circular o módulo da força é constante (só a direção gira). Para comparar satélites de mesma massa, basta $1/d^2$: mais perto, mais força."],
      fecho: [
        "Constantes e maiores para as órbitas menores: alternativa B.",
        "Macete: na órbita circular, a força tem módulo constante; entre satélites de mesma massa, ganha quem está mais perto.",
      ],
      notas: "Adaptada: no original, as alternativas são cinco gráficos de força × tempo; a descrição B corresponde ao gabarito oficial (B).",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2025 · 1ª fase · questão 15", titulo: "A lua de um planeta exótico",
      enunciado: [
        "Num planeta exótico com um único satélite natural, um explorador mede $58$ dias terrestres entre a fase cheia e a fase nova do satélite. A massa do planeta é igual à da Terra e muito maior que a do satélite.",
        "Estime a distância entre o planeta e o satélite. ($G = 6{,}67 \\times 10^{-11}\\,\\text{N·m}^2/\\text{kg}^2$, $M_T = 6 \\times 10^{24}\\,\\text{kg}$)",
      ],
      alternativas: ["$8 \\times 10^{8}\\,\\text{m}$", "$1 \\times 10^{9}\\,\\text{m}$", "$2 \\times 10^{9}\\,\\text{m}$", "$4 \\times 10^{9}\\,\\text{m}$", "$6 \\times 10^{9}\\,\\text{m}$"],
      figura: DIAG("q5-fig", [-4.4, 4.4], [-2, 2], [
        { kind: "circle", center: [0, 0], radius: 1.6, ink: "gray", fill: "none", dashed: true, label: "" },
        pt([0, 0], "data", "planeta"),
        pt([1.6, 0], "variable", "nova"), pt([-1.6, 0], "variable", "cheia"),
        sg([4.2, 0.4], [2.2, 0.4], "orange", "end", "luz da estrela"),
        lbl([0, 1.8], "meia volta", "intermediate", "above", "sm"),
      ], "sm", "cheia e nova são posições opostas da órbita"),
      leitura: [
        "ITA 2025, aplicado em 2024. Primeiro a astronomia: em que posições o satélite aparece cheio e novo?",
        "Cheia: o satélite está do lado oposto à estrela; nova: está entre o planeta e a estrela. São pontos diametralmente opostos da órbita — meia volta.",
      ],
      resolucao: [
        DER("q5-d", [
          ["T = 2 \\times 58 = 116\\,\\text{dias} \\approx 1{,}0 \\times 10^{7}\\,\\text{s}", "none", "cheia → nova é meia volta", "data"],
          ["\\dfrac{G M m}{r^2} = m\\,\\dfrac{4\\pi^2}{T^2}\\,r \\Rightarrow r^3 = \\dfrac{G M T^2}{4\\pi^2}", "none", "gravidade = centrípeta"],
          ["r^3 = \\dfrac{6{,}67 \\times 10^{-11} \\times 6 \\times 10^{24} \\times 10^{14}}{39{,}5} \\approx 1{,}0 \\times 10^{27}", "implies", ""],
          ["r \\approx 1 \\times 10^{9}\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O período é o dobro de 58 dias: 116 dias, cerca de 10 milhões de segundos. Gravidade igual à centrípeta dá a 3ª lei de Kepler: $r^3 = GMT^2/(4\\pi^2)$. Em notação científica: $6{,}67 \\times 6$ dá cerca de 40, vezes $10^{13}$; vezes $10^{14}$ do $T^2$; dividido por 40: $10^{27}$. A raiz cúbica é $10^{9}$ metros.", ["q5-d"]],
      ],
      resposta: { latex: "r \\approx 1 \\times 10^{9}\\,\\text{m}", text: "alternativa B" },
      macete: ["compare com a Lua", "A nossa Lua tem período de 27 dias e está a $3{,}8 \\times 10^{8}$ m. Período 4,3 vezes maior: raio $4{,}3^{2/3} \\approx 2{,}6$ vezes maior, cerca de $1 \\times 10^{9}$ m. Kepler por comparação evita contas com $G$."],
      fecho: [
        "Cerca de um milhão de quilômetros: alternativa B. Quem usa 58 dias como período acha $6 \\times 10^{8}$ m, perto da alternativa A.",
        "Macete: compare com um sistema conhecido. Mesma massa central, $T^2 \\propto r^3$ — e a Terra–Lua é a referência perfeita.",
      ],
      pads: [
        pad("q5-r1", "Raiz cúbica de 1,0 × 10²⁷", "A raiz cúbica em notação científica (revisão da Aula 12).", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["\\sqrt[3]{1{,}0 \\times 10^{27}} = \\sqrt[3]{1{,}0} \\times 10^{27/3}", "none", "o expoente divisível por 3"],
              ["= 1{,}0 \\times 10^{9}\\,\\text{m}", "therefore", "", "result"],
            ]),
            T("q5-r1-c", "Se o expoente não for múltiplo de 3, mude a mantissa: $4 \\times 10^{26} = 400 \\times 10^{24}$, e $\\sqrt[3]{400} \\approx 7{,}4$.", "note", "intermediate"),
          ],
          say: [
            ["Para a raiz cúbica em notação científica, o truque é deixar o expoente divisível por 3. Aqui $10^{27}$ já é: vira $10^{9}$.", ["q5-r1-d"]],
            ["Quando não for, passe potências de 10 para a mantissa até o expoente ficar múltiplo de 3.", ["q5-r1-c"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2024 · 1ª fase · questão 5", titulo: "O período de Marte segundo Galileu",
      enunciado: [
        "Galileu observou que Marte parece 60 vezes maior quando está mais próximo da Terra do que quando está mais afastado; considere que essa razão se refere à área aparente do disco do planeta. Suponha órbitas circulares e coplanares.",
        "Qual a melhor estimativa do período orbital de Marte, em meses terrestres?",
      ],
      alternativas: ["13 meses", "18 meses", "30 meses", "42 meses", "55 meses"],
      figura: DIAG("q6-fig", [-3.4, 3.4], [-3, 3], [
        pt([0, 0], "red", "Sol"),
        { kind: "circle", center: [0, 0], radius: 1.3, ink: "data", fill: "none", dashed: true, label: "" },
        { kind: "circle", center: [0, 0], radius: 2.6, ink: "variable", fill: "none", dashed: true, label: "" },
        pt([1.3, 0], "data", "Terra"), pt([2.6, 0], "variable", "Marte (perto)"), pt([-2.6, 0], "variable", "Marte (longe)"),
        sg([1.3, -0.25], [2.6, -0.25], "intermediate", "both", "$r - 1$"),
      ], "sm", "distâncias mínima e máxima: $r - 1$ e $r + 1$ (em UA)"),
      leitura: [
        "ITA 2024. Uma observação a olho de luneta vira um período orbital. Três passos: área aparente → distância; distâncias → raio da órbita; raio → período.",
        "Com órbitas circulares, Marte fica mais perto quando está do mesmo lado do Sol que a Terra, e mais longe quando está do lado oposto.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{área aparente} \\propto \\dfrac{1}{d^2} \\Rightarrow \\dfrac{d_{\\max}}{d_{\\min}} = \\sqrt{60} \\approx 7{,}75", "none", "diâmetro aparente $\\propto 1/d$"],
          ["\\dfrac{r + 1}{r - 1} = 7{,}75 \\Rightarrow r = \\dfrac{8{,}75}{6{,}75} \\approx 1{,}30\\,\\text{UA}", "implies", "", "intermediate"],
          ["T = r^{3/2} \\approx 1{,}30^{1{,}5} \\approx 1{,}48\\,\\text{ano} \\approx 18\\,\\text{meses}", "therefore", "Kepler em UA e anos", "intermediate"],
        ]),
      ],
      fala: [
        ["O diâmetro aparente é inversamente proporcional à distância, e a área, ao quadrado dela. Área 60 vezes maior: distância $\\sqrt{60} \\approx 7{,}75$ vezes menor. Em UA, as distâncias mínima e máxima são $r - 1$ e $r + 1$; igualando a razão, $r \\approx 1{,}3$ UA. Kepler, em UA e anos, diz $T^2 = r^3$: cerca de $1{,}5$ ano, 18 meses.", ["q6-d"]],
      ],
      resposta: { latex: "T_{\\text{Marte}} \\approx 18\\,\\text{meses}", text: "alternativa B" },
      macete: ["Kepler em UA e anos", "Para planetas do Sistema Solar, use unidades da Terra: com $r$ em UA e $T$ em anos, $T^2 = r^3$, sem $G$ nem massa do Sol. E área aparente vai com $1/d^2$, diâmetro com $1/d$."],
      fecho: [
        "Cerca de 18 meses: alternativa B — o valor real é 22,6 meses, porque a órbita de Marte é bem elíptica. Para uma estimativa de luneta do século XVII, está ótimo.",
        "Macete: em problemas do Sistema Solar, $T^2 = r^3$ em anos e UA. Quem usa 60 como razão de distâncias acha um raio absurdo.",
      ],
    }),

    fechamento([
      "fora de um corpo esférico: só a massa e a distância ao centro importam",
      "em órbita, o peso é a força centrípeta; flutuar é cair junto",
      "MCU: aceleração tangencial nula, centrípeta para o centro",
      "órbita circular: força de módulo constante, $\\propto 1/d^2$",
      "cheia → nova é meia volta; Kepler por comparação com a Lua",
      "Sistema Solar: $T^2 = r^3$ em anos e UA",
    ], [
      "Fechamos o curso com a gravitação. O ENEM cobrou os conceitos: o que a força depende, por que se flutua em órbita, qual aceleração existe no MCU.",
      "O ITA cobrou estimativas com Kepler — e as duas se resolveram por comparação com sistemas conhecidos: a Lua e a Terra.",
    ]),
  ],
  simulator: {
    kind: "orbit",
    title: "Órbitas e Kepler",
    goal: "Comparar períodos e raios de órbita em torno da Terra.",
    params: [{ key: "r", value: 42.2 }],
    experiments: [
      { id: "e1", title: "Geoestacionário", instruction: "Raio de 42,2 mil km.", params: [{ key: "r", value: 42.2 }], question: "Qual o período? Por que esse satélite parece parado no céu?", answer: "24 h: gira junto com a Terra, com a mesma velocidade angular (compare com o foguete da lista da Aula 6)." },
      { id: "e2", title: "A estação espacial", instruction: "Raio de 6,8 mil km (cerca de 400 km de altitude).", params: [{ key: "r", value: 6.8 }], question: "Qual o período? A gravidade lá é pequena?", answer: "Cerca de 1 h 33 min. A gravidade é ~89% da superfície: os astronautas flutuam porque estão em queda livre (questão 2)." },
      { id: "e3", title: "A Lua", instruction: "Raio de 384 mil km.", params: [{ key: "r", value: 384 }], question: "Qual o período? Confira com Kepler.", answer: "Cerca de 27 dias. Raio ~9,1 vezes o do geoestacionário: período 9,1^1,5 ≈ 27,5 vezes maior, ≈ 27 dias." },
    ],
    studentQuestions: [{ question: "Por que o período não depende da massa do satélite?", answer: "Porque em $GMm/r^2 = m\\omega^2 r$ a massa do satélite se cancela: só a massa central importa." }],
  },
};
