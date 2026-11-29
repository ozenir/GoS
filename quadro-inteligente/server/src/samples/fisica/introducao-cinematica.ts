/**
 * Física · Mecânica — Introdução à Cinemática.
 * O que a cinemática estuda, ponto material, referencial (repouso e movimento
 * relativos, trajetória depende do referencial), posição, deslocamento ×
 * distância percorrida, velocidade escalar média, km/h ↔ m/s e velocidade
 * vetorial média.
 * BNCC: EM13CNT204 (movimentos) e EM13CNT301 (grandezas e unidades).
 */
import type { LessonContentInput } from "@qi/shared";
import { block, DER, DIAG, EQ, lbl, LIST, NOTE, pad, pt, RES, ROWW, sg, step, T, TAB, vc, curve } from "../kit.ts";

export const F_INTRO_CINEMATICA: LessonContentInput = {
  plan: {
    title: "Introdução à Cinemática: referencial, deslocamento e velocidade média",
    statement:
      "Um ônibus sai do km 20 de uma rodovia às 8 h 00, faz uma parada de 30 min no km 110, entre 9 h 00 e 9 h 30, e chega ao km 200 às 10 h 30. (a) Qual foi o deslocamento do ônibus e sua velocidade escalar média na ida? (b) Expresse essa velocidade em m/s. (c) Um passageiro passou a viagem sentado: ele estava em repouso ou em movimento? (d) O ônibus volta pela mesma estrada e chega ao km 20 às 14 h 00. Para a viagem toda, de ida e volta, calcule a velocidade escalar média e o módulo da velocidade vetorial média.",
    subject: "Física",
    topic: "Introdução à Cinemática — referencial, posição, deslocamento e velocidade média",
    subtopics: ["Ponto material", "Referencial", "Repouso e movimento relativos", "Trajetória", "Posição e deslocamento", "Distância percorrida", "Velocidade escalar média", "km/h e m/s", "Velocidade vetorial média"],
    level: "Ensino Médio",
    learningObjective:
      "Descrever movimentos escolhendo um referencial, distinguir deslocamento de distância percorrida e calcular velocidades médias escalar e vetorial, convertendo km/h em m/s (BNCC EM13CNT204 e EM13CNT301).",
    prerequisites: ["Frações e proporções", "Notação de intervalos de tempo (horas e minutos)"],
    finalAnswer:
      "(a) $\\Delta s = 180\\,\\text{km}$ em $2{,}5\\,\\text{h}$: $v_m = 72\\,\\text{km/h}$. (b) $20\\,\\text{m/s}$. (c) Depende do referencial: em repouso em relação ao ônibus, em movimento em relação à estrada. (d) Escalar: $360\\,\\text{km}$ em $6\\,\\text{h}$, $60\\,\\text{km/h}$; vetorial: deslocamento nulo, $|\\vec v_m| = 0$.",
    estimatedMinutes: 35,
    commonMistakes: [
      {
        mistake: "Calcular a velocidade média como a média das velocidades dos trechos.",
        why: "\"Média\" lembra somar e dividir por dois.",
        correction: "Velocidade média é deslocamento total dividido pelo tempo total. Trechos com durações diferentes pesam diferente — e paradas também contam no tempo.",
        stepId: "s5",
      },
      {
        mistake: "Tirar a parada do intervalo de tempo.",
        why: "\"Parado não conta.\"",
        correction: "O tempo é o do relógio: de 8 h 00 a 10 h 30 são 2,5 h, com a parada incluída. Por isso a média (72 km/h) é menor que a velocidade com que o ônibus rodou.",
        stepId: "s5",
      },
      {
        mistake: "Dizer que um corpo \"está em movimento\" sem dizer em relação a quê.",
        why: "No dia a dia o chão é o referencial implícito.",
        correction: "Repouso e movimento são relativos: o passageiro está parado em relação ao ônibus e a 72 km/h em relação à estrada. Sempre declare o referencial.",
        stepId: "s2",
      },
    ],
    siblingProblem: {
      statement:
        "Um ciclista sai do km 12 de uma ciclovia às 7 h 00, vai até o km 36, chegando às 8 h 00, e volta ao km 24, aonde chega às 8 h 30. Calcule a distância percorrida, o deslocamento, a velocidade escalar média e o módulo da velocidade vetorial média, em km/h e em m/s.",
      data: ["ida: km 12 → km 36 em 1 h", "volta: km 36 → km 24 em 0,5 h"],
      hint: "Distância percorrida soma as duas partes; deslocamento é só posição final menos inicial.",
      answer: "Distância $24 + 12 = 36\\,\\text{km}$; deslocamento $24 - 12 = 12\\,\\text{km}$; em $1{,}5\\,\\text{h}$: escalar $24\\,\\text{km/h} \\approx 6{,}7\\,\\text{m/s}$; vetorial $8\\,\\text{km/h} \\approx 2{,}2\\,\\text{m/s}$.",
    },
  },
  steps: [
    step("s1", "introduction", "O que a cinemática estuda", "Apresentar a cinemática, o ponto material e o problema.", [
      T("s1-t", "Introdução à Cinemática", "title"),
      LIST("s1-l", [
        "cinemática: descreve o movimento — onde, quando, com que rapidez — sem perguntar a causa",
        "a causa (as forças) é assunto da dinâmica",
      ], "arrow", "variable"),
      NOTE("s1-p", "definition", "Ponto material", "Corpo cujas dimensões podem ser desprezadas diante das distâncias envolvidas. O ônibus na rodovia é um ponto; o mesmo ônibus manobrando na garagem, não."),
    ], [
      ["Começamos a Mecânica pela cinemática: a parte que DESCREVE o movimento. Onde o corpo está, quando passou ali, com que rapidez. Por que ele se move — as forças — fica para a dinâmica.", ["s1-t", "s1-l"]],
      ["Primeira simplificação: o ponto material. Numa viagem de 180 km, os 12 metros do ônibus não importam: tratamos o ônibus como um ponto. Na garagem, manobrando numa vaga, o tamanho importa — lá ele é um corpo extenso. Não é o objeto que decide, é a situação.", ["s1-p"]],
    ], {
      questions: [["A Terra pode ser um ponto material?", "Sim, ao estudar sua órbita em torno do Sol (150 milhões de km contra 12 mil km de diâmetro). Não, ao estudar o dia e a noite, que dependem da sua rotação."]],
    }),

    step("s2", "concepts", "Referencial: repouso e movimento são relativos", "Mostrar que movimento e trajetória dependem do referencial.", [
      NOTE("s2-r", "definition", "Referencial", "Corpo (ou sistema de eixos) em relação ao qual se descreve a posição dos outros. Um corpo está em movimento em relação a um referencial quando sua posição em relação a ele muda com o tempo."),
      ROWW("s2-row", [
        [1.3, [
          DIAG("s2-f", [-0.4, 8.4], [-0.8, 3.2], [
            sg([0, 0], [8, 0], "gray", "none", "", false, "bold"),
            block([3, 1.1], 1.0, "data", "ônibus"),
            pt([3, 1.6], "variable", "passageiro"),
            vc([4.2, 1.1], [6.0, 1.1], "data", "$72\\,\\text{km/h}$"),
            pt([7.2, 0.4], "red", "poste"),
          ], "md", "quem está parado?"),
        ]],
        [1, [
          TAB("s2-t", ["o passageiro, em relação ao…", "está"], [
            ["ônibus", "em repouso"],
            ["poste da estrada", "em movimento (72 km/h)"],
            ["carro ao lado, a 72 km/h", "em repouso"],
          ], "a resposta muda com o referencial"),
        ]],
      ]),
    ], [
      ["Para dizer se algo se move, precisamos de uma referência: o referencial. Um corpo está em movimento em relação a ele quando a posição em relação a ele muda com o tempo.", ["s2-r"]],
      ["O passageiro sentado está parado ou andando? Em relação ao ônibus, parado: a distância até a poltrona da frente não muda. Em relação ao poste da estrada, a 72 km/h. E em relação a um carro que anda ao lado, na mesma velocidade, parado de novo.", ["s2-f", "s2-t"]],
      ["Não existe \"parado de verdade\": repouso e movimento dependem do referencial. Quando não se diz qual é, subentende-se o chão.", ["s2-t"]],
    ], {
      newPage: true,
      pads: [
        pad("s2-r1", "A trajetória também depende do referencial?", "A etapa trata de repouso e movimento; a forma da trajetória é a outra consequência do referencial.", {
          anchor: "s2-r",
          elements: [
            T("s2-r1-q", "Queremos mostrar: uma moeda solta dentro do ônibus em movimento uniforme cai em linha reta para o passageiro e numa parábola para quem está na calçada."),
            DIAG("s2-r1-f", [-0.4, 8.6], [-0.4, 3.2], [
              sg([0.6, 2.6], [0.6, 0.2], "data", "end", "", true, "thin"),
              lbl([0.6, 2.95], "visto do ônibus", "data", "center", "sm"),
              curve([[3.2, 2.6], [4.4, 2.45], [5.6, 2.0], [6.8, 1.2], [7.9, 0.2]], "red", true, "end", "", true),
              lbl([5.6, 2.95], "visto da calçada", "red", "center", "sm"),
              sg([0, 0], [8.4, 0], "gray", "none", "", false, "thin"),
            ], "md", "mesmo movimento, duas trajetórias"),
            LIST("s2-r1-l", [
              "no ônibus: moeda e passageiro andam juntos para a frente; ele só vê a queda — reta vertical",
              "na calçada: a moeda cai E avança com o ônibus — as duas coisas juntas desenham uma curva",
              "trajetória é a linha que o corpo descreve EM RELAÇÃO a um referencial",
            ], "number"),
          ],
          say: [
            ["A forma do caminho também depende de quem olha. Pense numa moeda que cai da mão de um passageiro, com o ônibus andando em linha reta e velocidade constante.", ["s2-r1-q"]],
            ["Para o passageiro, a moeda cai reto, aos pés dele — ela já andava junto com o ônibus. Para quem está na calçada, enquanto cai, a moeda também avança 20 metros por segundo: o caminho é uma curva, uma parábola.", ["s2-r1-f"]],
            ["Os dois estão certos. A trajetória é sempre \"em relação a\" alguém. Isso volta no estudo dos lançamentos.", ["s2-r1-l"]],
          ],
        }),
      ],
    }),

    step("s3", "concepts", "Posição, deslocamento e distância percorrida", "Definir posição e deslocamento e diferenciá-lo da distância percorrida.", [
      DIAG("s3-f", [-0.6, 10.4], [-1.4, 1.8], [
        sg([0, 0], [10, 0], "gray", "end", "", false, "normal"),
        pt([0, 0], "ink", "km 0"),
        pt([2, 0], "data", "km 20"),
        pt([5.5, 0], "gray", "km 110"),
        pt([9, 0], "red", "km 200"),
        sg([2, 0.75], [9, 0.75], "intermediate", "end", "$\\Delta s = +180\\,\\text{km}$"),
        lbl([1, -0.8], "origem", "gray", "center", "sm"),
      ], "lg", "a rodovia orientada: posição = marco quilométrico"),
      EQ("s3-eq", "\\Delta s = s - s_0", "result", "lg"),
      TAB("s3-t", ["percurso", "distância percorrida", "deslocamento $\\Delta s$"], [
        ["km 20 → km 200", "$180\\,\\text{km}$", "$+180\\,\\text{km}$"],
        ["km 200 → km 20", "$180\\,\\text{km}$", "$-180\\,\\text{km}$"],
        ["ida e volta", "$360\\,\\text{km}$", "$0$"],
      ], "distância soma tudo; deslocamento só olha início e fim", 2),
    ], [
      ["A posição — ou espaço, $s$ — é a medida ao longo da trajetória a partir de uma origem. Na rodovia, é o próprio marco quilométrico: o ônibus parte do km 20 e chega ao km 200. A estrada tem um sentido positivo, o dos marcos crescendo.", ["s3-f"]],
      ["Deslocamento é posição final menos posição inicial: $\\Delta s = s - s_0$. Na ida, $200 - 20 = +180$ km. Na volta, $20 - 200 = -180$ km: o sinal diz o sentido.", ["s3-eq"]],
      ["Distância percorrida é outra coisa: é o caminho efetivamente andado, sempre positivo. Na ida e volta, o ônibus rodou 360 km, mas o deslocamento é zero — terminou onde começou.", ["s3-t"]],
    ], { newPage: true }),

    step("s4", "concepts", "Velocidade escalar média e unidades", "Definir velocidade escalar média e converter km/h em m/s.", [
      EQ("s4-eq", "v_m = \\dfrac{\\Delta s}{\\Delta t}", "result", "xl"),
      LIST("s4-l", [
        "$\\Delta t$ é o tempo do relógio — inclui as paradas",
        "unidades: km/h no velocímetro; m/s no Sistema Internacional",
      ], "check"),
      EQ("s4-c", "\\text{km/h} \\;\\xrightarrow{\\;\\div\\,3{,}6\\;}\\; \\text{m/s}", "intermediate", "lg"),
    ], [
      ["Velocidade escalar média: deslocamento dividido pelo intervalo de tempo. Mede quanto a posição muda, em média, por unidade de tempo.", ["s4-eq"]],
      ["Dois cuidados. O tempo é o do relógio, com paradas e tudo. E as unidades: o velocímetro marca km/h, mas o Sistema Internacional usa m/s.", ["s4-l"]],
      ["Para passar de km/h para m/s, divide por 3,6. De m/s para km/h, multiplica.", ["s4-c"]],
    ], {
      pads: [
        pad("s4-r1", "De onde vem o 3,6?", "A regra de conversão é dada sem justificativa.", {
          anchor: "s4-c",
          elements: [
            DER("s4-r1-d", [
              ["1\\,\\dfrac{\\text{km}}{\\text{h}} = \\dfrac{1\\,000\\,\\text{m}}{3\\,600\\,\\text{s}}", "none", "1 km = 1 000 m; 1 h = 3 600 s"],
              ["= \\dfrac{1}{3{,}6}\\,\\dfrac{\\text{m}}{\\text{s}}", "implies", "simplifiquei por 1 000"],
              ["72\\,\\text{km/h} = \\dfrac{72}{3{,}6} = 20\\,\\text{m/s}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Um quilômetro são mil metros; uma hora, três mil e seiscentos segundos. Então 1 km/h é mil sobre três mil e seiscentos metros por segundo — simplificando, 1 sobre 3,6. Por isso se divide por 3,6. Exemplo: 72 km/h viram 20 m/s.", ["s4-r1-d"]],
          ],
          questions: [["Por que multiplicar por 3,6 no caminho contrário?", "Porque 1 m/s = 3,6 km/h: em uma hora, a 1 m/s, anda-se 3 600 m = 3,6 km."]],
        }),
      ],
    }),

    step("s5", "solution", "Itens (a), (b) e (c): a ida", "Calcular deslocamento e velocidade média da ida e discutir o referencial.", [
      DER("s5-d", [
        ["\\Delta s = 200 - 20 = 180\\,\\text{km}", "none", "", "data"],
        ["\\Delta t = 10\\text{h}30 - 8\\text{h}00 = 2{,}5\\,\\text{h}", "none", "a parada de 30 min está incluída", "data"],
        ["v_m = \\dfrac{180}{2{,}5} = 72\\,\\text{km/h}", "implies", "", "intermediate"],
        ["72\\,\\text{km/h} \\div 3{,}6 = 20\\,\\text{m/s}", "implies", "item (b)", "intermediate"],
      ]),
      RES("s5-r", "Itens (a) e (b)", "\\Delta s = 180\\,\\text{km};\\quad v_m = 72\\,\\text{km/h} = 20\\,\\text{m/s}"),
      NOTE("s5-c", "remember", "Item (c)", "Depende do referencial: em repouso em relação ao ônibus; em movimento em relação à estrada."),
    ], [
      ["Item (a). Deslocamento: 200 menos 20, 180 quilômetros. Tempo: das 8 às 10 e meia, duas horas e meia — com a parada dentro. Velocidade escalar média: 180 sobre 2,5, 72 km/h.", ["s5-d"]],
      ["Item (b): 72 dividido por 3,6, 20 metros por segundo.", ["s5-r"]],
      ["Item (c): a pergunta está incompleta de propósito. Em relação ao ônibus, o passageiro está em repouso; em relação à estrada, em movimento. Sem referencial, não há resposta.", ["s5-c"]],
    ], {
      newPage: true,
      questions: [["Com que velocidade média o ônibus rodou, descontando a parada?", "Rodou 180 km em 2 h: 90 km/h. Mas a velocidade média da viagem é a do relógio, 72 km/h."]],
    }),

    step("s6", "solution", "Item (d): ida e volta", "Comparar a velocidade escalar média com a vetorial numa viagem de ida e volta.", [
      DER("s6-d", [
        ["\\text{distância percorrida} = 180 + 180 = 360\\,\\text{km}", "none", "", "data"],
        ["\\Delta t = 14\\text{h}00 - 8\\text{h}00 = 6\\,\\text{h}", "none", "", "data"],
        ["\\text{escalar: } \\dfrac{360}{6} = 60\\,\\text{km/h}", "implies", "usa a distância percorrida", "intermediate"],
        ["\\text{vetorial: } |\\vec v_m| = \\dfrac{|\\Delta \\vec s|}{\\Delta t} = \\dfrac{0}{6} = 0", "implies", "deslocamento nulo", "intermediate"],
      ]),
      RES("s6-r", "Item (d)", "v_{\\text{escalar}} = 60\\,\\text{km/h};\\quad |\\vec v_m| = 0"),
      NOTE("s6-n", "info", "Atenção", "Em provas, \"velocidade escalar média\" costuma usar a distância percorrida, e \"velocidade vetorial média\", o deslocamento. Leia qual é pedida."),
    ], [
      ["Item (d), a viagem inteira. O ônibus percorreu 180 km na ida e 180 na volta: 360 km, em 6 horas. Velocidade escalar média: 60 km/h.", ["s6-d"]],
      ["Mas o vetor deslocamento é nulo: começou e terminou no km 20. A velocidade vetorial média é zero! Não quer dizer que o ônibus ficou parado — quer dizer que, no balanço, ele não saiu do lugar.", ["s6-r"]],
      ["Nas provas, \"velocidade escalar média\" costuma usar a distância percorrida, e a vetorial, o deslocamento. A primeira pergunta é sempre: qual delas está sendo pedida?", ["s6-n"]],
    ]),

    step("s7", "verification", "Conferindo e resumindo", "Verificar os resultados por outro caminho e resumir os conceitos.", [
      DER("s7-d", [
        ["\\text{ida: } 2{,}5\\,\\text{h a } 72\\,\\text{km/h} \\Rightarrow 180\\,\\text{km} \\;\\checkmark", "none", "distância = velocidade média × tempo"],
        ["\\text{volta: } 180\\,\\text{km em } 14\\text{h} - 10\\text{h}30 = 3{,}5\\,\\text{h} \\Rightarrow \\approx 51\\,\\text{km/h}", "none", "inclui a espera no km 200"],
        ["\\dfrac{180 + 180}{2{,}5 + 3{,}5} = 60\\,\\text{km/h} \\ne \\dfrac{72 + 51}{2}", "therefore", "média das velocidades não serve", "result"],
      ]),
      LIST("s7-sum", [
        "ponto material: tamanho desprezível na situação estudada",
        "referencial: repouso, movimento e trajetória dependem dele",
        "$\\Delta s = s - s_0$; distância percorrida ≥ $|\\Delta s|$",
        "$v_m = \\Delta s/\\Delta t$, com o tempo do relógio; km/h ÷ 3,6 = m/s",
      ], "check", "variable"),
    ], [
      ["Conferindo: na ida, 72 km/h durante 2,5 h dá exatamente os 180 km. A volta inteira, contando a espera no km 200, levou 3,5 h: uns 51 km/h. E a média da viagem é o total sobre o total, 60 km/h — não a média de 72 e 51, que daria 61,5. Os trechos têm durações diferentes.", ["s7-d"]],
      ["Resumo: ponto material, referencial, deslocamento contra distância percorrida, e velocidade média com o tempo do relógio, em km/h ou em m/s.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "kinematics",
    title: "A viagem na rodovia",
    goal: "Ver posição, deslocamento e velocidade média de um móvel numa estrada orientada.",
    params: [{ key: "units", value: 1 }, { key: "sA", value: 20 }, { key: "vA", value: 72 }, { key: "aA", value: 0 }, { key: "bOn", value: 0 }, { key: "tMax", value: 2.5 }],
    experiments: [
      { id: "e1", title: "A ida, sem parar", instruction: "Ônibus no km 20, a 72 km/h, durante 2,5 h.", params: [{ key: "units", value: 1 }, { key: "sA", value: 20 }, { key: "vA", value: 72 }, { key: "aA", value: 0 }, { key: "bOn", value: 0 }, { key: "tMax", value: 2.5 }], question: "Onde ele está no fim? Qual o deslocamento?", answer: "No km 200: Δs = 180 km. A velocidade média da viagem real (com parada) é a mesma, 72 km/h — mas na real ele rodou mais rápido nos trechos em movimento." },
      { id: "e2", title: "A volta", instruction: "Agora do km 200 para o km 20: velocidade −60 km/h por 3 h.", params: [{ key: "units", value: 1 }, { key: "sA", value: 200 }, { key: "vA", value: -60 }, { key: "aA", value: 0 }, { key: "bOn", value: 0 }, { key: "tMax", value: 3 }], question: "Por que a velocidade é negativa? Qual o deslocamento?", answer: "O ônibus anda contra o sentido dos marcos: a posição diminui. Δs = 20 − 200 = −180 km." },
      { id: "e3", title: "Dois referenciais", instruction: "Coloque um carro B ao lado, no km 20, também a 72 km/h.", params: [{ key: "units", value: 1 }, { key: "sA", value: 20 }, { key: "vA", value: 72 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 20 }, { key: "vB", value: 72 }, { key: "aB", value: 0 }, { key: "tMax", value: 2.5 }], question: "Para o motorista do carro B, o ônibus está em movimento?", answer: "Não: as duas retas s × t coincidem, a distância entre eles é sempre zero. Em relação a B, o ônibus está em repouso." },
    ],
    studentQuestions: [{ question: "O gráfico s × t não mostra a parada no km 110?", answer: "Este simulador usa velocidade constante. Com uma parada, o gráfico teria um trecho horizontal — é o assunto da aula de Análise Gráfica." }],
  },
};
