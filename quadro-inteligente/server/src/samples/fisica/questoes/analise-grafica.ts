/**
 * Física · Mecânica — Questões da aula de Análise Gráfica.
 * ENEM 2018 PPL (Q100), ENEM 2017 (Q99), ENEM 2022 (Q134), ITA 2017 (Q14), ITA 2018 (Q8) e ITA 2023 (Q1).
 * Gabaritos conferidos com os oficiais (INEP e ITA). Os gráficos foram redesenhados a partir das provas.
 */
import type { LessonContentInput } from "@qi/shared";
import { axes, curve, DER, DIAG, GRAPH, lbl, pad, pt, sg, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

/** Pico de desaceleração (gaussiana) com a mesma área para todos os cintos: mesma variação de velocidade. */
const cinto = (pico: number, centro: number) => `${pico}*exp(-((x-${centro})/${(4.875 / pico).toFixed(4)})^2)`;
const sinal = (t0: number, y0: number): [number, number][] =>
  [[t0 - 6, y0], [t0 - 1.5, y0], [t0 - 0.8, y0 + 1.0], [t0, y0 - 1.5], [t0 + 0.8, y0 + 1.8], [t0 + 1.6, y0 - 1.2], [t0 + 2.4, y0 + 0.6], [t0 + 3.2, y0], [t0 + 8, y0]];

export const FQ_ANALISE_GRAFICA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: análise gráfica do movimento",
    statement:
      "Seis questões de provas aplicadas sobre gráficos do movimento: 1 aquecimento (ENEM 2018 PPL), 3 no nível do ENEM (ENEM 2017, ENEM 2022 e ITA 2017) e 2 no nível do ITA (2018 e 2023).",
    subject: "Física",
    topic: "Análise Gráfica — questões de ENEM e ITA",
    subtopics: ["Velocidade como inclinação", "Área no gráfico a × t", "Atraso entre dois sinais", "Gráfico v × distância", "Velocidade média de um computador de bordo", "Gráfico v × x de lançamentos"],
    level: "Ensino Médio",
    learningObjective:
      "Interpretar gráficos de posição, velocidade e aceleração em situações de prova, usando inclinação, área e leitura de eixos (BNCC EM13CNT204 e EM13CNT301).",
    prerequisites: ["Aula de Análise Gráfica"],
    finalAnswer: "1-C (M e L); 2-B (cinto 2); 3-D (≈ 5 240 m); 4-B (10 min e 2 km); 5-E; 6-D (II e IV).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Responder \"N\" como ponto de menor velocidade porque lá a velocidade é negativa.",
        why: "Confunde o valor com sinal da velocidade com a rapidez.",
        correction: "\"Menor velocidade\" no ENEM é a menor rapidez: onde a tangente ao s × t é horizontal (v = 0).",
        stepId: "q1b",
      },
      {
        mistake: "Escolher o cinto que freia mais rápido (o pico mais estreito).",
        why: "Acha que \"acabar logo\" é melhor.",
        correction: "A variação de velocidade (a área) é a mesma; o risco vem da força, isto é, do pico de aceleração. O melhor cinto espalha a frenagem: pico mais baixo.",
        stepId: "q2b",
      },
      {
        mistake: "Calcular a velocidade média de trechos de 1 km como a média aritmética das velocidades.",
        why: "Trata trechos de mesmo comprimento como se fossem de mesma duração.",
        correction: "Em trechos de mesma DISTÂNCIA, o tempo total é a soma de $d/v_i$: a média é a harmônica, menor que a aritmética.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Um corredor faz 2 km a 12 km/h e 2 km a 8 km/h. Qual é sua velocidade média? Compare com a média aritmética das velocidades.",
      data: ["2 km a 12 km/h", "2 km a 8 km/h"],
      hint: "Tempo de cada trecho: $d/v$.",
      answer: "$t = 2/12 + 2/8 = 5/12\\,\\text{h}$; $v_m = 4 \\div 5/12 = 9{,}6\\,\\text{km/h}$ — menor que $10\\,\\text{km/h}$, a média aritmética.",
    },
  },
  steps: [
    abertura("Análise Gráfica", [
      ["tranquila", "ENEM 2018 (PPL)", "o carro de teste na reta"],
      ["enem", "ENEM 2017", "o teste dos cintos de segurança"],
      ["enem", "ENEM 2022", "o som da geleira em dois detectores"],
      ["enem", "ITA 2017", "o gráfico v × distância"],
      ["ita", "ITA 2018", "o computador de bordo"],
      ["ita", "ITA 2023", "lançamentos no vácuo e no ar"],
    ], [
      "Seis questões em que o gráfico é o enunciado: posição, velocidade, aceleração — e até velocidade por distância.",
      "O ENEM cobra a leitura: inclinação, área, atraso entre dois registros. O ITA cobra gráficos menos comuns e o que eles escondem.",
      "Regra de ouro: primeiro os eixos, depois a inclinação, depois a área.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2018 · PPL · questão 100", titulo: "O carro de teste na reta",
      enunciado: [
        "Um piloto testa um carro em uma reta longa de um autódromo. A posição do carro nessa reta, em função do tempo, está representada no gráfico.",
        "Os pontos em que a velocidade do carro é menor e maior são, respectivamente,",
      ],
      figura: DIAG("q1-fig", [-0.6, 9.4], [-0.6, 5.8], [
        axes([0, 0], 9.0, 5.4, "tempo", "posição"),
        curve([[0.3, 0.05], [1.4, 0.4], [2.2, 1.1], [2.8, 2.6], [3.2, 4.0], [3.8, 4.9], [4.5, 4.7], [5.6, 3.9], [6.6, 3.1], [7.4, 2.95], [8.6, 3.5]], "data", true),
        pt([2.2, 1.1], "ink", "K"), pt([2.8, 2.6], "ink", "L"), pt([3.8, 4.9], "ink", "M"), pt([6.6, 3.1], "ink", "N"),
      ], "md", "posição × tempo (redesenhado)"),
      alternativas: ["K e M.", "N e K.", "M e L.", "N e L.", "N e M."],
      leitura: [
        "Aquecimento do ENEM 2018 (reaplicação). Gráfico de POSIÇÃO: a velocidade é a inclinação.",
        "Procure onde a curva é mais íngreme e onde a tangente fica horizontal. E pense: \"menor velocidade\" quer dizer o quê, se em N o carro está voltando?",
      ],
      resolucao: [
        DER("q1-d", [
          ["v = \\text{inclinação da tangente ao } s \\times t", "none", ""],
          ["M: \\text{ tangente horizontal} \\Rightarrow v = 0", "none", "o carro para e inverte", "intermediate"],
          ["L: \\text{ trecho mais íngreme} \\Rightarrow v \\text{ máxima}", "none", "", "intermediate"],
          ["N: v < 0, \\text{ mas com rapidez} > 0", "none", "o ENEM compara a rapidez"],
        ]),
      ],
      fala: [
        ["A velocidade é a inclinação da tangente. Em L, a curva está mais íngreme: velocidade máxima. Em M, no topo, a tangente fica horizontal: o carro para por um instante e começa a voltar — velocidade zero.", ["q1-d"]],
        ["E N? Ali a inclinação é negativa — o carro volta —, mas devagar: a rapidez não é zero. A menor velocidade, no sentido de rapidez, é a de M.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{menor: M;}\\;\\; \\text{maior: L}", text: "alternativa C" },
      macete: ["topo e fundo: velocidade zero", "No s × t, pontos de máximo e de mínimo têm tangente horizontal: o móvel para. A maior rapidez está no trecho mais inclinado (subindo ou descendo)."],
      fecho: [
        "Menor em M, maior em L: alternativa C. Quem marca D (N e L) leu o sinal, não a rapidez.",
        "Macete: no s × t, procure os pontos de tangente horizontal — ali $v = 0$.",
      ],
      notas: "Gabarito oficial: C (caderno 19, azul, 2ª aplicação).",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2017 · questão 99", titulo: "O teste dos cintos de segurança",
      enunciado: [
        "Em uma colisão frontal entre dois automóveis, a força que o cinto de segurança exerce sobre o tórax e abdômen do motorista pode causar lesões graves nos órgãos internos. Um fabricante realizou testes em cinco modelos diferentes de cinto, simulando uma colisão de 0,30 segundo de duração; os bonecos foram equipados com acelerômetros, que registram o módulo da desaceleração em função do tempo. Massa dos bonecos, dimensões dos cintos e velocidade imediatamente antes e após o impacto foram os mesmos para todos os testes.",
        "Qual modelo de cinto oferece menor risco de lesão interna ao motorista?",
      ],
      figura: GRAPH("q2-fig", {
        x: [0, 0.3], y: [0, 200], xLabel: "tempo (s)", yLabel: "aceleração (m/s²)", aspect: "wide", width: "lg",
        caption: "módulo da desaceleração × tempo (redesenhado, aproximado)",
        fns: [
          { expr: cinto(150, 0.075), ink: "gray", domain: [0, 0.3], dashed: true },
          { expr: cinto(65, 0.15), ink: "intermediate", domain: [0, 0.3] },
          { expr: cinto(195, 0.14), ink: "red", domain: [0, 0.3] },
          { expr: cinto(85, 0.2), ink: "data", domain: [0, 0.3] },
          { expr: cinto(170, 0.27), ink: "variable", domain: [0, 0.3], dashed: true },
        ],
        // o número de cada cinto no seu pico
        pts: [
          { x: 0.075, y: 150, label: "1", ink: "gray" },
          { x: 0.15, y: 65, label: "2", ink: "intermediate" },
          { x: 0.14, y: 195, label: "3", ink: "red" },
          { x: 0.2, y: 85, label: "4", ink: "data" },
          { x: 0.27, y: 170, label: "5", ink: "variable" },
        ],
      }),
      alternativas: ["1", "2", "3", "4", "5"],
      leitura: [
        "ENEM 2017. Gráfico de ACELERAÇÃO por tempo. O enunciado garante: mesma massa, mesmas velocidades antes e depois.",
        "O que é igual em todas as curvas? E o que machuca: a área ou a altura?",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{área sob } a \\times t = \\Delta v", "none", "igual para os cinco cintos"],
          ["F = m\\,a \\Rightarrow \\text{força máxima no pico}", "none", "o que causa a lesão"],
          ["\\text{menor pico: cinto 2} \\;(\\approx 65\\,\\text{m/s}^2)", "therefore", "frenagem espalhada no tempo", "intermediate"],
        ]),
      ],
      fala: [
        ["A área sob o gráfico de aceleração é a variação de velocidade — e ela é a mesma nos cinco testes, porque as velocidades antes e depois foram iguais. O que muda é COMO essa frenagem se distribui.", ["q2-d"]],
        ["A força no tórax é massa vezes aceleração: o perigo está no pico. O cinto 2 tem a curva mais baixa e larga, com pico perto de 65 m/s²: freia o mesmo tanto, mais devagar. É o mais seguro.", ["q2-d"]],
      ],
      resposta: { latex: "\\text{cinto 2}", text: "alternativa B" },
      macete: ["mesma área, menor pico", "Quando a variação de velocidade é fixa, o que protege é aumentar o tempo da frenagem: o pico de aceleração (e de força) cai. É o princípio do airbag e das zonas de deformação."],
      fecho: [
        "Cinto 2: alternativa B.",
        "Macete: no a × t, a área é o $\\Delta v$ — fixo; a segurança está em achatar o pico.",
      ],
      notas: "Gabarito oficial: B. As curvas foram redesenhadas com a mesma área e os picos aproximados da figura original.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2022 · questão 134", titulo: "O som da geleira em dois detectores",
      enunciado: [
        "O sinal sonoro oriundo da queda de um grande bloco de gelo de uma geleira é detectado por dois dispositivos situados em um barco, sendo que o detector A está imerso em água e o B, na proa da embarcação. Sabe-se que a velocidade do som na água é de $1\\,540\\,\\text{m/s}$ e no ar é de $340\\,\\text{m/s}$.",
        "Os gráficos indicam, em tempo real, o sinal sonoro detectado pelos dois dispositivos, os quais foram ligados simultaneamente em um instante anterior à queda do bloco de gelo. A distância L, em metro, entre o barco e a geleira é mais próxima de",
      ],
      figura: DIAG("q3-fig", [200, 252], [-2.6, 8.4], [
        sg([204, 5.0], [248, 5.0], "gray", "end", "", false, "thin"),
        sg([204, 0], [248, 0], "gray", "end", "", false, "thin"),
        curve(sinal(221, 5.0), "data", true),
        curve(sinal(233, 0), "red", true),
        lbl([246, 6.4], "A (água)", "data", "center", "sm"),
        lbl([246, 1.4], "B (ar)", "red", "center", "sm"),
        ...[208, 220, 232, 244].flatMap((t) => [lbl([t, -2.0], `${t}`, "gray", "center", "sm"), lbl([t, 3.0], `${t}`, "gray", "center", "sm")]),
        lbl([206, 7.6], "tempo (s)", "gray", "center", "sm"),
      ], "lg", "o mesmo sinal, 12 s depois no ar (redesenhado)"),
      alternativas: ["$339\\,000$", "$78\\,900$", "$14\\,400$", "$5\\,240$", "$100$"],
      leitura: [
        "ENEM 2022. Dois registros do mesmo estrondo: pela água e pelo ar. O instante da queda não é conhecido — mas o ATRASO entre os registros é.",
        "Leia no gráfico quanto tempo separa pontos correspondentes dos dois sinais.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\Delta t = t_B - t_A \\approx 12\\,\\text{s}", "none", "lido nos gráficos", "data"],
          ["\\dfrac{L}{340} - \\dfrac{L}{1\\,540} = 12", "none", "mesma distância, velocidades diferentes"],
          ["L \\cdot \\dfrac{1\\,540 - 340}{340 \\cdot 1\\,540} = 12 \\Rightarrow L = \\dfrac{12 \\cdot 523\\,600}{1\\,200}", "implies", ""],
          ["L \\approx 5\\,236\\,\\text{m} \\approx 5\\,240\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Os dois gráficos mostram o mesmo sinal, deslocado: o detector do ar o recebe 12 segundos depois do detector da água. O som percorre a mesma distância L, mas mais devagar no ar.", ["q3-d"]],
        ["Tempo no ar menos tempo na água igual a 12: $L/340 - L/1\\,540 = 12$. Colocando $L$ em evidência, sai $L \\approx 5\\,236$ metros — uns 5 quilômetros.", ["q3-d"]],
      ],
      resposta: { latex: "L \\approx 5\\,240\\,\\text{m}", text: "alternativa D" },
      macete: ["use o atraso, não o instante", "Quando não se sabe o instante do evento, compare dois registros: o atraso entre eles elimina o instante desconhecido. É assim que se localizam terremotos e raios."],
      fecho: [
        "Cerca de 5 240 m: alternativa D.",
        "Macete: dois sinais do mesmo evento → $L/v_{\\text{lento}} - L/v_{\\text{rápido}} = \\Delta t$.",
      ],
      notas: "Gabarito oficial: D.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ITA 2017 · questão 14", titulo: "O gráfico v × distância",
      enunciado: [
        "Um automóvel percorre um trecho retilíneo de uma rodovia. A figura mostra a velocidade do carro em função da distância percorrida, em km, indicada no odômetro. Sabendo que a velocidade escalar média no percurso é de $36\\,\\text{km/h}$,",
        "assinale respectivamente o tempo total dispendido e a distância entre os pontos inicial e final do percurso.",
      ],
      figura: GRAPH("q4-fig", {
        x: [0, 6.5], y: [-70, 70], xLabel: "$d$ (km)", yLabel: "$v$ (km/h)", aspect: "wide", width: "md",
        segs: [
          { from: [0, 30], to: [2, 30], ink: "data" },
          { from: [2, -60], to: [4, -60], ink: "red" },
          { from: [4, 60], to: [5, 60], ink: "data" },
          { from: [5, 30], to: [6, 30], ink: "data" },
        ],
      }),
      alternativas: ["9 min e 2 km.", "10 min e 2 km.", "15 min e 2 km.", "15 min e 3 km.", "20 min e 2 km."],
      leitura: [
        "ITA 2017 — mas no alcance de quem leu a aula. O eixo horizontal NÃO é o tempo: é a distância do odômetro.",
        "Velocidade negativa: o carro anda para trás, e o odômetro continua contando. Depois, compare o tempo calculado trecho a trecho com o da velocidade média.",
      ],
      resolucao: [
        DER("q4-d", [
          ["t = \\dfrac{6\\,\\text{km}}{36\\,\\text{km/h}} = \\dfrac{1}{6}\\,\\text{h} = 10\\,\\text{min}", "none", "o odômetro marcou 6 km", "intermediate"],
          ["\\text{trechos: } \\tfrac{2}{30} + \\tfrac{2}{60} + \\tfrac{1}{60} + \\tfrac{1}{30}\\,\\text{h} = 9\\,\\text{min}", "none", "o minuto que falta: parado na inversão"],
          ["\\Delta s = +2 - 2 + 1 + 1 = 2\\,\\text{km}", "none", "com sinal", "intermediate"],
        ]),
      ],
      fala: [
        ["O odômetro marcou 6 km no total e a velocidade escalar média foi 36 km/h: o tempo total é 6 sobre 36, um sexto de hora, 10 minutos.", ["q4-d"]],
        ["Curioso: somando os trechos, dá só 9 minutos. Onde está o minuto que falta? Num gráfico de velocidade por DISTÂNCIA, um tempo parado não aparece — a distância não muda enquanto o carro está parado. Ele ficou um minuto parado ao inverter o sentido.", ["q4-d"]],
        ["E o deslocamento, com sinal: 2 km para a frente, 2 km de ré, mais 1 e mais 1. Termina a 2 km do início.", ["q4-d"]],
      ],
      resposta: { latex: "10\\,\\text{min e } 2\\,\\text{km}", text: "alternativa B" },
      macete: ["v × distância esconde paradas", "Num gráfico de velocidade por distância, a área não é o deslocamento e o tempo parado não aparece. Para o tempo de cada trecho, faça $d/v$."],
      fecho: [
        "10 minutos e 2 km: alternativa B. Quem soma os trechos marca 9 min, a armadilha.",
        "Macete: antes de usar \"área = deslocamento\", confira se o eixo horizontal é mesmo o tempo.",
      ],
      notas: "Gabarito oficial: B.",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2018 · questão 8", titulo: "O computador de bordo",
      enunciado: [
        "Os pontos no gráfico indicam a velocidade instantânea, quilômetro a quilômetro, de um carro em movimento retilíneo: $10\\,\\text{km/h}$ do km 0 ao km 11 e, a partir daí, $20$, $30$, ..., até $100\\,\\text{km/h}$ no km 20. Por sua vez, o computador de bordo do carro calcula a velocidade média dos últimos $9\\,\\text{km}$ por ele percorridos.",
        "Então, a curva que melhor representa a velocidade média indicada no computador de bordo entre os quilômetros 11 e 20 é",
      ],
      figura: GRAPH("q5-fig", {
        x: [0, 20.5], y: [0, 105], xLabel: "km", yLabel: "km/h", aspect: "wide", width: "lg",
        caption: "velocidade instantânea, km a km (as curvas das alternativas foram omitidas)",
        pts: Array.from({ length: 21 }, (_, k) => ({ x: k, y: k <= 11 ? 10 : 10 * (k - 10), ink: "data" as const })),
      }),
      alternativas: [
        "a tracejada que termina acima de $50\\,\\text{km/h}$.",
        "a cheia que termina acima de $50\\,\\text{km/h}$.",
        "a tracejada que termina abaixo de $50\\,\\text{km/h}$.",
        "a pontilhada.",
        "a cheia que termina abaixo de $50\\,\\text{km/h}$.",
      ],
      leitura: [
        "ITA 2018. No original, as alternativas são cinco curvas; aqui elas estão descritas no texto. O essencial é o valor no km 20: acima ou abaixo de 50 km/h?",
        "A média dos últimos 9 km é \"total ÷ total\". Os trechos têm a mesma DISTÂNCIA, não o mesmo tempo.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{no km 11: } v_m = 10\\,\\text{km/h}", "none", "os 9 km anteriores a 10 km/h"],
          ["\\text{no km 20: } t = \\sum \\dfrac{1}{v_i} = \\dfrac{1}{20} + \\dfrac{1}{30} + \\dots + \\dfrac{1}{100} \\approx 0{,}193\\,\\text{h}", "none", "9 trechos de 1 km"],
          ["v_m = \\dfrac{9}{0{,}193} \\approx 47\\,\\text{km/h} < 50", "therefore", "média harmônica", "intermediate"],
          ["\\text{média aritmética seria } 60\\,\\text{km/h}", "none", "a armadilha"],
        ]),
      ],
      fala: [
        ["No km 11, os últimos 9 km foram todos a 10 km/h: a média começa em 10. No km 20, os últimos 9 km tiveram velocidades de 20 a 100. Cada quilômetro leva $1/v$ horas: somando, uns 0,193 h. Média: 9 sobre 0,193, cerca de 47 km/h — abaixo de 50.", ["q5-d"]],
        ["Quem faz a média aritmética de 20 a 100 acha 60 e marca uma curva que termina acima de 50. Mas os quilômetros lentos demoram mais e pesam mais: a média é harmônica. A curva certa é a cheia que termina abaixo de 50 km/h.", ["q5-d"]],
      ],
      resposta: { latex: "v_m(\\text{km }20) \\approx 47\\,\\text{km/h}", text: "alternativa E" },
      macete: ["mesma distância → média harmônica", "Trechos de mesma distância: $v_m = n / \\sum (1/v_i)$, sempre menor que a média aritmética. Trechos de mesmo tempo: aí sim, média aritmética."],
      fecho: [
        "A cheia que termina abaixo de 50 km/h: alternativa E.",
        "Macete: quilômetros lentos pesam mais. Média por distância é harmônica.",
      ],
      notas: "Gabarito oficial: E. Adaptada na apresentação: as cinco curvas da figura original foram descritas no texto das alternativas, como na própria prova.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2023 · 1ª fase · questão 1", titulo: "Lançamentos no vácuo e no ar",
      enunciado: [
        "Uma partícula é lançada horizontalmente de uma determinada altura em relação ao solo em duas situações: uma em vácuo e outra em ar atmosférico estático, mantendo todas as outras características, como altura e velocidade inicial idênticas. O gráfico do módulo de sua velocidade $v$ em função da distância horizontal $x$, no caso do lançamento no vácuo, é mostrado pela curva em linha tracejada, juntamente com mais outras quatro curvas. O ponto no extremo de cada curva indica a posição em que a partícula atingiu o solo.",
        "Pode(m) descrever de maneira correta o lançamento em ar atmosférico apenas a(s) curva(s)",
      ],
      figura: GRAPH("q6-fig", {
        x: [0, 1.1], y: [0.5, 3.3], xLabel: "$x$", yLabel: "$v$", aspect: "square", width: "md",
        caption: "v × x (redesenhado, aproximado)",
        fns: [
          { expr: "sqrt(1 + 8*x^2)", ink: "gray", label: "vácuo", domain: [0, 1], dashed: true },
          { expr: "sqrt(1 + 16*x^2)", ink: "red", label: "I", domain: [0, 0.71] },
          { expr: "sqrt(1 + 6.3*x^2)", ink: "data", label: "II", domain: [0, 0.62] },
          { expr: "1 + 0.8*x^2", ink: "variable", label: "III", domain: [0, 1] },
          { expr: "1 - 1.5*x", ink: "intermediate", label: "IV", domain: [0, 0.1] },
        ],
        pts: [{ x: 1, y: 3 }, { x: 0.71, y: 3.01 }, { x: 0.62, y: 1.85 }, { x: 1, y: 1.8 }, { x: 0.1, y: 0.85 }],
      }),
      alternativas: ["II.", "II, III e IV.", "II e III.", "II e IV.", "I e III."],
      leitura: [
        "ITA 2023. O gráfico é de velocidade por DISTÂNCIA HORIZONTAL. Duas perguntas para cada curva: onde ela termina (o alcance) e quão alta é.",
        "O ar só tira energia e só freia. O que isso implica para o alcance e para a velocidade em cada posição $x$?",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{ar: freia na horizontal} \\Rightarrow \\text{alcance menor que no vácuo}", "none", "elimina III (mesmo alcance)"],
          ["\\text{ar: dissipa energia} \\Rightarrow v \\text{ abaixo da do vácuo}", "none", "elimina I (acima)"],
          ["\\text{II: abaixo e mais curta} \\;\\checkmark", "none", ""],
          ["\\text{IV: arrasto forte, } v \\text{ cai desde o início e o alcance é mínimo} \\;\\checkmark", "therefore", "corpo leve, muito freado", "intermediate"],
        ]),
      ],
      fala: [
        ["O ar freia o movimento horizontal: com o mesmo tempo de queda ou maior, a partícula avança menos. Então o alcance no ar é MENOR que no vácuo — a curva III, que termina no mesmo $x$, está fora.", ["q6-d"]],
        ["E o ar só dissipa energia: na mesma posição, a velocidade não pode ser maior que no vácuo — a curva I, acima da tracejada, está fora. Sobram II, abaixo e mais curta, e IV: um arrasto forte, de um corpo leve, que freia mais do que a gravidade acelera, a velocidade cai desde o início e a partícula cai quase embaixo do ponto de lançamento.", ["q6-d"]],
      ],
      resposta: { latex: "\\text{II e IV}", text: "alternativa D" },
      macete: ["ar: menos alcance, menos velocidade", "Com resistência do ar, cada curva tem de ficar abaixo e terminar antes da curva do vácuo. Elimine as que violam essas duas condições."],
      fecho: [
        "Curvas II e IV: alternativa D.",
        "Macete: compare com o caso sem perdas — o real fica abaixo e termina antes.",
      ],
      notas: "Gabarito oficial: D. As curvas foram redesenhadas com as mesmas posições relativas da figura original.",
      pads: [
        pad("q6-r1", "Por que a IV é possível se a velocidade diminui?", "A curva IV parece contrariar a queda, em que a velocidade costuma aumentar.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: logo após o lançamento, o arrasto pode ser maior que o efeito da gravidade sobre o módulo da velocidade."),
            DER("q6-r1-d", [
              ["\\text{no início: } \\vec v \\text{ horizontal}, \\; \\vec P \\perp \\vec v", "none", "o peso ainda não muda o módulo"],
              ["\\text{arrasto oposto a } \\vec v \\Rightarrow |\\vec v| \\text{ diminui}", "implies", "", "intermediate"],
              ["\\text{corpo leve e lançado rápido: o arrasto domina até tocar o chão}", "therefore", "", "intermediate"],
            ]),
          ],
          say: [
            ["Parece estranho que um corpo caindo fique mais lento. Mas olhe o começo do movimento.", ["q6-r1-q"]],
            ["No lançamento, a velocidade é horizontal e o peso é vertical: perpendicular. Nesse instante, o peso só curva a trajetória, não aumenta o módulo da velocidade. Já o arrasto é contrário à velocidade e a diminui na hora. Se o arrasto for forte — um corpo leve, rápido —, a velocidade cai e o corpo cai perto. É a curva IV.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "s × t: tangente horizontal = parada; mais inclinado = mais rápido",
      "a × t: área = $\\Delta v$; o perigo está no pico",
      "dois registros do mesmo evento: use o atraso",
      "v × distância: área não é deslocamento; paradas somem",
      "mesma distância por trecho: média harmônica",
      "com ar: abaixo e mais curto que no vácuo",
    ], [
      "Em todas, o gráfico era o enunciado. O ENEM cobrou inclinação, área e atraso; o ITA, gráficos menos comuns — e o que eles não mostram.",
      "O método não muda: eixos, inclinação, área.",
    ]),
  ],
  simulator: {
    kind: "kinematics",
    title: "Lendo s × t e v × t",
    goal: "Ver nos gráficos a parada (tangente horizontal) e a inversão de sentido da questão 1.",
    params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 20 }, { key: "aA", value: -4 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 9 }],
    experiments: [
      { id: "e1", title: "Sobe, para e volta (questão 1)", instruction: "v₀ = 20 m/s e a = −4 m/s², seguindo a função por 9 s.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 20 }, { key: "aA", value: -4 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 9 }], question: "Em que instante a tangente do s × t fica horizontal? E o v × t nesse instante?", answer: "Em t = 5 s (s = 50 m): é o ponto M da questão 1, com v = 0 — o v × t cruza o eixo. Depois o móvel volta, com rapidez crescente." },
      { id: "e2", title: "Área = deslocamento", instruction: "Do repouso, a = 2 m/s², por 10 s.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 0 }, { key: "aA", value: 2 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 10 }], question: "Qual a área do triângulo sob o v × t? Confira com a posição final.", answer: "½ · 10 · 20 = 100 m — exatamente a posição em t = 10 s." },
      { id: "e3", title: "Dois móveis, um atrasado (questão 3)", instruction: "A e B partem do mesmo ponto; B, mais lento.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 30 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 0 }, { key: "vB", value: 10 }, { key: "aB", value: 0 }, { key: "tMax", value: 15 }], question: "Quando cada um chega a 150 m? Qual o atraso?", answer: "A em 5 s, B em 15 s: atraso de 10 s. Com o atraso e as duas velocidades, dá para achar a distância — como na geleira: 150/10 − 150/30 = 10." },
    ],
    studentQuestions: [{ question: "Por que a área do v × t é o deslocamento e não a distância?", answer: "Porque velocidade negativa dá área negativa: o móvel voltou. Para a distância percorrida, some os módulos das áreas." }],
  },
};
