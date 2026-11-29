/**
 * Física · 1º ano EM — Questões da Aula 3: MUV e Torricelli.
 * ENEM 2012 (Q60), ENEM 2020 (Q99), ENEM 2017 (Q131), ENEM 2016 (Q63), ITA 2023 (Q5) e ITA 2020 (Q6).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, GRAPH, pad, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_MUV: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: MUV e Torricelli",
    statement:
      "Seis questões de provas reais sobre movimento uniformemente variado: 1 aquecimento (ENEM 2012), 3 no nível do ENEM (2020, 2017 e 2016) e 2 no nível do ITA (2023 e 2020).",
    subject: "Física",
    topic: "MUV — questões de ENEM e ITA",
    subtopics: ["Gráficos x × t e v × d", "Movimento em etapas", "Tempo de reação", "Torricelli", "Aceleração e inclinação de líquidos", "Série geométrica de quiques"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Resolver problemas de MUV em etapas, escolher entre as funções horárias e Torricelli e reconhecer as formas dos gráficos (BNCC EM13CNT204).",
    prerequisites: ["Aula 3: MUV, funções horárias e Torricelli", "Aula 2: movimento uniforme"],
    finalAnswer: "1-C; 2-D (30 s, 55 s e 80 s); 3-E (17,4 m); 4-D; 5-C (9,0 m); 6-D ($PV_0^2/(2gF)$).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Tratar o trecho acelerado como se o carro já estivesse a 72 km/h desde a largada.",
        why: "Pula a etapa de MUV e aplica MU no percurso inteiro.",
        correction: "Divida em etapas: até atingir 20 m/s o carro anda 200 m em 20 s (MUV); depois, MU.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que no tempo de reação o carro fica parado ou já está freando.",
        why: "Não separa reação (velocidade mantida) e frenagem.",
        correction: "Durante a reação nada muda no movimento — neste problema o carro até continua acelerando. Só depois começa a frenagem.",
        stepId: "q3b",
      },
      {
        mistake: "Esperar que v × d seja uma reta na frenagem.",
        why: "Confunde com o gráfico v × t, que é reta no MUV.",
        correction: "Torricelli: $v^2 = v_0^2 - 2ad$. É $v^2$ que cai linearmente com $d$; $v$ cai como uma raiz, cada vez mais rápido.",
        stepId: "q4b",
      },
    ],
    siblingProblem: {
      statement:
        "(Baseada no ENEM 2017) Repita a questão do motorista desatento supondo que, durante o segundo de distração, o carro mantém a velocidade de 14,0 m/s em vez de acelerar. Quantos metros a mais ele percorre até parar?",
      data: ["$v = 14{,}0\\,\\text{m/s}$", "atraso de 1,00 s", "frenagem a 5,00 m/s²"],
      hint: "Com a velocidade constante, a distância de frenagem é a mesma do motorista atento.",
      answer: "Só o trecho da distração: $14{,}0 \\times 1{,}00 = 14{,}0\\,\\text{m}$ — a alternativa B do original, que era uma armadilha para quem esquece que o carro estava acelerando.",
    },
  },
  steps: [
    abertura("MUV e Torricelli", [
      ["tranquila", "ENEM 2012", "gráfico x × t do metrô"],
      ["enem", "ENEM 2020", "semáforos sincronizados"],
      ["enem", "ENEM 2017", "motorista desatento"],
      ["enem", "ENEM 2016", "gráfico v × d da frenagem"],
      ["ita", "ITA 2023", "aceleração medida por um líquido"],
      ["ita", "ITA 2020", "quiques com resistência do ar"],
    ], [
      "Hoje as questões da Aula 3. O MUV aparece no ENEM quase sempre em etapas: acelera, mantém, freia. E aparece em gráficos.",
      "Vamos de um gráfico de aquecimento a três situações de trânsito, e terminamos com duas do ITA em que o MUV vem disfarçado.",
      "Regra de ouro do MUV: se o problema não fala de tempo, Torricelli; se fala, funções horárias.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2012 · questão 60 (adaptada)", titulo: "O gráfico do metrô",
      enunciado: [
        "Para reduzir o tempo entre estações, um trem de metrô parte do repouso com aceleração constante durante um terço do tempo de viagem, mantém velocidade constante no terço seguinte e desacelera uniformemente no último terço até parar.",
        "Qual gráfico de posição × tempo representa esse movimento?",
      ],
      alternativas: [
        "três segmentos de reta, cada um mais inclinado que o anterior",
        "parábola côncava para baixo, reta inclinada, parábola côncava para cima",
        "parábola côncava para cima, reta inclinada, parábola côncava para baixo que termina na horizontal",
        "reta horizontal, reta inclinada, reta horizontal",
        "uma única parábola côncava para cima",
      ],
      leitura: [
        "Aquecimento do ENEM 2012, adaptado: na prova as alternativas eram cinco gráficos; aqui estão descritos em palavras. Três etapas: acelera, mantém, freia.",
        "Lembre da Aula 3: no gráfico $x \\times t$, a inclinação é a velocidade. Então a pergunta é: como a inclinação muda em cada etapa?",
      ],
      resolucao: [
        GRAPH("q1-g", { x: [0, 3.5], y: [0, 2.3], xLabel: "$t$", yLabel: "$x$", aspect: "wide", width: "lg",
          fns: [
            { expr: "0.5*x^2", ink: "data", label: "acelera", domain: [0, 1] },
            { expr: "0.5+(x-1)", ink: "intermediate", label: "constante", domain: [1, 2] },
            { expr: "1.5+(x-2)-0.5*(x-2)^2", ink: "variable", label: "freia", domain: [2, 3] },
            { expr: "2", ink: "gray", label: "", domain: [3, 3.4], dashed: true },
          ] }),
      ],
      fala: [
        ["Na primeira etapa, a velocidade cresce: a inclinação aumenta e a curva é uma parábola com a concavidade para cima. Na segunda, velocidade constante: reta. Na terceira, a velocidade diminui até zero: a inclinação vai caindo, a concavidade é para baixo, e a curva chega horizontal, porque no fim a velocidade é nula.", ["q1-g"]],
      ],
      resposta: { latex: "\\cup \\;\\to\\; / \\;\\to\\; \\cap", text: "alternativa C" },
      macete: ["concavidade = sinal da aceleração", "No gráfico $x \\times t$: $a > 0$ dá concavidade para cima, $a < 0$ para baixo, $a = 0$ dá reta. E o gráfico fica horizontal onde $v = 0$."],
      fecho: [
        "Parábola para cima, reta, parábola para baixo terminando horizontal: alternativa C. E repare que as emendas são suaves — a velocidade não dá saltos.",
        "Macete: no $x \\times t$, a concavidade mostra o sinal da aceleração e a inclinação mostra a velocidade.",
      ],
      notas: "Adaptada: no original as alternativas são gráficos; a descrição C corresponde ao gráfico do gabarito oficial (C).",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2020 · questão 99", titulo: "Os semáforos sincronizados",
      enunciado: [
        "Numa avenida, quatro semáforos O, A, B e C estão separados por $500\\,\\text{m}$. Um veículo parte do repouso no semáforo O com aceleração constante de $1\\,\\text{m/s}^2$ até atingir $72\\,\\text{km/h}$, e mantém essa velocidade. Os semáforos A, B e C devem abrir quando o veículo estiver $100\\,\\text{m}$ antes de cada um, para que ele não precise reduzir.",
        "Aproximadamente quanto tempo depois da abertura do semáforo O devem abrir os semáforos A, B e C, respectivamente?",
      ],
      alternativas: ["20 s, 45 s e 70 s", "25 s, 50 s e 75 s", "28 s, 42 s e 53 s", "30 s, 55 s e 80 s", "35 s, 60 s e 85 s"],
      leitura: [
        "ENEM 2020. Duas etapas: MUV até 72 km/h e depois MU. Os semáforos abrem quando o carro está a 100 m de cada um: em 400 m, 900 m e 1 400 m de O.",
        "Repare nas alternativas: os intervalos entre A, B e C são sempre de 25 s. Isso já diz que, quando o carro passa por A, ele está em MU — e 500 m a 20 m/s são 25 s.",
      ],
      resolucao: [
        DER("q2-d", [
          ["72\\,\\text{km/h} = 20\\,\\text{m/s};\\quad t_1 = \\dfrac{20}{1} = 20\\,\\text{s};\\quad d_1 = \\dfrac{20^2}{2 \\cdot 1} = 200\\,\\text{m}", "none", "fim do MUV", "data"],
          ["t_A = 20 + \\dfrac{400 - 200}{20} = 30\\,\\text{s}", "none", "abre a 400 m de O"],
          ["t_B = 30 + \\dfrac{500}{20} = 55\\,\\text{s};\\quad t_C = 55 + 25 = 80\\,\\text{s}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Primeiro a etapa acelerada: 72 km/h são 20 m/s; com aceleração 1, leva 20 segundos e anda, por Torricelli, 200 metros. O semáforo A abre quando o carro está a 400 metros de O: faltam 200 metros a 20 m/s, 10 segundos. Total, 30 segundos. Daí em diante, cada 500 metros levam 25 segundos: 55 e 80.", ["q2-d"]],
      ],
      resposta: { latex: "30\\,\\text{s},\\; 55\\,\\text{s} \\text{ e } 80\\,\\text{s}", text: "alternativa D" },
      macete: ["MUV em etapas", "Ache primeiro onde e quando o MUV termina; a partir daí é MU. A diferença constante entre as alternativas (25 s) já entregava a velocidade de cruzeiro."],
      fecho: [
        "30, 55 e 80 segundos: alternativa D. A alternativa A (20, 45, 70) é de quem esquece que, no fim da aceleração, o carro ainda não chegou a 400 m.",
        "Macete: divida o movimento em etapas e marque o ponto de troca — tempo e posição. É o que mais cai em MUV no ENEM.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2017 · questão 131", titulo: "O motorista desatento",
      enunciado: [
        "Dois carros aceleram a $1{,}00\\,\\text{m/s}^2$. Quando atingem $14{,}0\\,\\text{m/s}$, surge uma emergência: o motorista atento freia imediatamente; o desatento, ao celular, leva $1{,}00\\,\\text{s}$ a mais para iniciar a frenagem e, nesse tempo, continua acelerando. Os dois freiam com desaceleração de $5{,}00\\,\\text{m/s}^2$.",
        "Que distância o motorista desatento percorre a mais do que o atento, até a parada total?",
      ],
      alternativas: ["2,90 m", "14,0 m", "14,5 m", "15,0 m", "17,4 m"],
      leitura: [
        "ENEM 2017, sobre celular ao volante. O atento só freia. O desatento tem duas etapas: mais um segundo acelerando e depois a frenagem, partindo de uma velocidade maior.",
        "Nenhuma pergunta sobre tempo de frenagem: é questão de Torricelli. E atenção — 14,0 e 14,5 estão nas alternativas para pegar quem para no meio do caminho.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{atento: } d_1 = \\dfrac{14^2}{2 \\cdot 5} = 19{,}6\\,\\text{m}", "none", "Torricelli até parar"],
          ["\\text{desatento, distração: } v = 14 + 1 \\cdot 1 = 15\\,\\text{m/s};\\; d' = \\dfrac{15^2 - 14^2}{2 \\cdot 1} = 14{,}5\\,\\text{m}", "none", ""],
          ["\\text{desatento, frenagem: } d'' = \\dfrac{15^2}{2 \\cdot 5} = 22{,}5\\,\\text{m}", "none", ""],
          ["\\Delta d = (14{,}5 + 22{,}5) - 19{,}6 = 17{,}4\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O atento freia de 14 m/s até zero: $14^2$ dividido por 10, $19{,}6$ metros. O desatento ainda acelera um segundo: chega a 15 m/s e anda $14{,}5$ metros nesse segundo. Depois freia de 15 até zero: $22{,}5$ metros. Ele percorre 37 metros, contra $19{,}6$: $17{,}4$ metros a mais.", ["q3-d"]],
      ],
      resposta: { latex: "\\Delta d = 17{,}4\\,\\text{m}", text: "alternativa E" },
      macete: ["frenagem cresce com v²", "A distância de frenagem é $v^2/(2a)$: um pouco mais de velocidade custa muito mais distância. Aqui, 1 m/s a mais virou 2,9 m a mais só na frenagem."],
      fecho: [
        "$17{,}4$ metros a mais — quase quatro carros de comprimento: alternativa E.",
        "Macete: a distância de frenagem cresce com o quadrado da velocidade. Por isso a alternativa A, $2{,}90$ m, é só a diferença de frenagem — e a resposta certa soma o segundo de distração.",
      ],
      duvidas: [["Por que não usar s = s₀ + v₀t + at²/2?", "Também funciona, mas exige calcular os tempos. Como o problema não pergunta tempo, Torricelli vai direto."]],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2016 · questão 63 (adaptada)", titulo: "O gráfico v × d da frenagem",
      enunciado: [
        "Ao avistar um obstáculo, o motorista leva um tempo de reação até acionar o freio; nesse intervalo o carro mantém a velocidade constante. Depois, freia com desaceleração constante até parar.",
        "Qual esboço representa a velocidade do carro em função da distância percorrida até parar?",
      ],
      alternativas: [
        "reta horizontal seguida de reta descendente até zero",
        "reta descendente desde o início",
        "reta horizontal seguida de curva descendente que vai ficando mais suave até zero",
        "reta horizontal seguida de curva descendente que vai ficando mais íngreme até zero",
        "curva descendente desde o início",
      ],
      leitura: [
        "ENEM 2016, adaptado: as alternativas originais são gráficos. Cuidado: o eixo horizontal é distância, não tempo.",
        "No tempo de reação, a velocidade é constante: trecho horizontal. A dúvida é a frenagem. Se fosse $v \\times t$, seria uma reta — mas aqui é $v \\times d$.",
      ],
      resolucao: [
        DER("q4-d", [
          ["v^2 = v_0^2 - 2a\\,d \\;\\Rightarrow\\; v = \\sqrt{v_0^2 - 2a\\,d}", "none", "Torricelli na frenagem"],
          ["\\text{metade da distância de frenagem: } v = \\sqrt{v_0^2 - v_0^2/2} \\approx 0{,}71\\,v_0", "none", "ainda com 71% da velocidade!", "intermediate"],
        ]),
        GRAPH("q4-g", { x: [0, 60], y: [0, 24], xLabel: "$d$ (m)", yLabel: "$v$ (m/s)", aspect: "wide", width: "md",
          fns: [
            { expr: "20", ink: "data", label: "reação", domain: [0, 15] },
            { expr: "sqrt(400-10*(x-15))", ink: "variable", label: "frenagem", domain: [15, 55] },
          ] }),
      ],
      fala: [
        ["Torricelli diz que é $v^2$ que cai linearmente com a distância; $v$ é a raiz disso. Na metade da distância de frenagem, o carro ainda tem 71% da velocidade inicial. Ou seja: a velocidade cai devagar no começo e despenca no final.", ["q4-d"]],
        ["No gráfico: trecho horizontal na reação e depois uma curva que desce cada vez mais íngreme, chegando a zero quase na vertical.", ["q4-g"]],
      ],
      resposta: { latex: "\\text{horizontal} \\to \\text{curva cada vez mais íngreme}", text: "alternativa D" },
      macete: ["v × t é reta; v × d não é", "No MUV, $v$ é função do 1º grau de $t$, mas é raiz de $d$. Por isso os últimos metros de uma frenagem são os mais perigosos: é onde a velocidade ainda é alta e cai depressa."],
      fecho: [
        "Horizontal e depois uma curva que fica cada vez mais íngreme: alternativa D.",
        "Macete: olhe o eixo antes de tudo. Em $v \\times t$ a frenagem é reta; em $v \\times d$ é uma curva, porque o carro anda mais metros enquanto ainda está rápido.",
      ],
      notas: "Adaptada: no original as alternativas são cinco esboços de gráfico; a descrição D corresponde ao gabarito oficial (D).",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2023 · 1ª fase · questão 5 (adaptada)", titulo: "O acelerômetro de líquido",
      enunciado: [
        "Um tubo fino, de seção constante, contém dois líquidos imiscíveis A e B e está preso a um recipiente com hastes verticais separadas por $L = 20\\,\\text{cm}$. Em repouso, a superfície de A fica $80\\,\\text{cm}$ acima da linha de separação. Quando o recipiente entra em MUV, a superfície se inclina e a altura medida passa a $H = 76\\,\\text{cm}$: um desnível de $4\\,\\text{cm}$ ao longo dos $20\\,\\text{cm}$ entre as hastes.",
        "Partindo do repouso, que distância o recipiente percorre em $3{,}0\\,\\text{s}$? ($g = 10\\,\\text{m/s}^2$)",
      ],
      alternativas: ["2,4 m", "4,6 m", "9,0 m", "13 m", "18 m"],
      leitura: [
        "ITA 2023, adaptado para dispensar a figura. O líquido funciona como um acelerômetro: quanto maior a aceleração, mais a superfície se inclina.",
        "Duas partes: descobrir a aceleração pelo desnível do líquido e depois aplicar a função horária do MUV a partir do repouso.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\operatorname{tg}\\theta = \\dfrac{a}{g}", "none", "superfície livre num recipiente acelerado"],
          ["\\operatorname{tg}\\theta = \\dfrac{4}{20} = 0{,}2 \\Rightarrow a = 0{,}2 \\times 10 = 2\\,\\text{m/s}^2", "implies", "", "intermediate"],
          ["d = \\dfrac{a\\,t^2}{2} = \\dfrac{2 \\times 3^2}{2} = 9{,}0\\,\\text{m}", "implies", "parte do repouso", "intermediate"],
        ]),
      ],
      fala: [
        ["A superfície de um líquido num recipiente acelerado se inclina com $\\operatorname{tg}\\theta = a/g$ — vou justificar no rascunho. O desnível de 4 cm em 20 cm dá tangente $0{,}2$, então a aceleração é $0{,}2g = 2$ m/s². Partindo do repouso, em 3 segundos: $2 \\times 9 / 2 = 9$ metros.", ["q5-d"]],
      ],
      resposta: { latex: "d = 9{,}0\\,\\text{m}", text: "alternativa C" },
      macete: ["tg θ = a/g", "Pêndulo pendurado no teto de um ônibus, superfície do café no copo, líquido num tubo: todos se inclinam com $\\operatorname{tg}\\theta = a/g$. É o \"acelerômetro de bolso\" do ITA."],
      fecho: [
        "9 metros: alternativa C. A alternativa E, 18 m, é de quem dobra a aceleração.",
        "Macete: em qualquer coisa que pende ou escoa dentro de um veículo acelerado, $\\operatorname{tg}\\theta = a/g$.",
      ],
      notas: "Adaptada: no original a geometria das hastes e dos líquidos está numa figura; a resolução oficial usa $\\operatorname{tg}\\theta = (80 - 76)/20 = 0{,}2$ e o gabarito é C (9,0 m). A justificativa de tg θ = a/g usa a 2ª lei de Newton (Aula 8).",
      pads: [
        pad("q5-r1", "Por que tg θ = a/g?", "Resultado usado sem demonstração; antecipa a 2ª lei de Newton.", {
          anchor: "q5-d",
          elements: [
            T("q5-r1-q", "Queremos mostrar: num recipiente com aceleração horizontal $a$, a superfície do líquido faz ângulo $\\theta$ com a horizontal tal que $\\operatorname{tg}\\theta = a/g$."),
            DER("q5-r1-d", [
              ["\\text{gota na superfície: peso } mg \\text{ e força } N \\perp \\text{ superfície}", "none", ""],
              ["N\\cos\\theta = mg \\quad\\text{(não sobe nem desce)}", "none", ""],
              ["N\\sin\\theta = m\\,a \\quad\\text{(acelera junto com o recipiente)}", "none", "2ª lei de Newton"],
              ["\\operatorname{tg}\\theta = \\dfrac{a}{g}", "therefore", "dividi uma pela outra", "result"],
            ]),
            T("q5-r1-c", "Confere: $a = 0$ dá superfície horizontal; $a = g$ daria $45^\\circ$.", "note", "intermediate"),
          ],
          say: [
            ["Pegue uma gotinha bem na superfície do líquido. Ela acelera junto com o recipiente.", ["q5-r1-q"]],
            ["Sobre ela agem o peso e a força do resto do líquido, que é perpendicular à superfície. Na vertical, a componente $N\\cos\\theta$ equilibra o peso. Na horizontal, a componente $N\\sin\\theta$ é a que produz a aceleração $a$. Dividindo uma pela outra, a massa some: $\\operatorname{tg}\\theta = a/g$.", ["q5-r1-d"]],
            ["Conferindo os extremos: parado, a superfície é horizontal; com aceleração igual a $g$, ficaria a 45 graus.", ["q5-r1-c"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2020 · 1ª fase · questão 6", titulo: "Quiques com resistência do ar",
      enunciado: [
        "Uma esfera de peso $P$ é lançada verticalmente para cima, a partir do solo, com velocidade $V_0$. Durante todo o movimento atua sobre ela uma força de resistência do ar de módulo $F$ constante. Os choques com o solo são elásticos.",
        "Qual é a distância total percorrida pela esfera até parar?",
      ],
      alternativas: ["$\\dfrac{V_0^2 (P - F)}{2gF}$", "$\\dfrac{V_0^2 (P + F)}{2gF}$", "$\\dfrac{2V_0^2 P}{gF}$", "$\\dfrac{V_0^2 P}{2gF}$", "$\\dfrac{V_0^2 P}{gF}$"],
      leitura: [
        "Última do ITA, prova aplicada em 2019. A esfera sobe, desce, quica, sobe menos... infinitas vezes. A resistência do ar sempre se opõe ao movimento: soma com o peso na subida e subtrai na descida.",
        "Dois caminhos: somar a série de alturas com MUV, ou um atalho de energia que resolve em uma linha. Vamos fazer os dois.",
      ],
      resolucao: [
        DER("q6-d", [
          ["a_{\\uparrow} = g\\,\\dfrac{P + F}{P},\\quad a_{\\downarrow} = g\\,\\dfrac{P - F}{P}", "none", "a massa é $P/g$"],
          ["h_0 = \\dfrac{V_0^2}{2a_{\\uparrow}};\\quad v_1^2 = 2a_{\\downarrow}h_0 \\Rightarrow h_1 = r\\,h_0,\\; r = \\dfrac{P - F}{P + F}", "implies", "Torricelli na subida e na descida"],
          ["D = 2h_0(1 + r + r^2 + \\dots) = \\dfrac{2h_0}{1 - r} = \\dfrac{h_0 (P + F)}{F}", "implies", "série geométrica"],
          ["D = \\dfrac{P\\,V_0^2}{2g\\,F}", "therefore", "", "intermediate"],
        ]),
        T("q6-atalho", "Atalho de energia (Aula 12): no fim a esfera está parada no solo; toda a energia cinética inicial foi gasta pela força $F$ ao longo de $D$: $F\\,D = \\dfrac{1}{2}\\dfrac{P}{g}V_0^2 \\Rightarrow D = \\dfrac{PV_0^2}{2gF}$.", "note", "intermediate"),
      ],
      fala: [
        ["Pelo MUV: a aceleração de subida é maior que $g$ e a de descida, menor. Torricelli na subida dá a altura $h_0$; na descida, a velocidade de volta ao chão. Com choque elástico, a esfera sobe de novo com essa velocidade, e cada altura é a anterior vezes a razão $r = (P - F)/(P + F)$. Cada altura é percorrida duas vezes; somando a série geométrica, a distância total dá $PV_0^2/(2gF)$.", ["q6-d"]],
        ["E o atalho: a esfera termina parada no chão, de onde saiu. Toda a energia cinética inicial foi consumida pela resistência do ar, que fez trabalho $F$ vezes a distância total. Uma linha e pronto.", ["q6-atalho"]],
      ],
      resposta: { latex: "D = \\dfrac{P\\,V_0^2}{2g\\,F}", text: "alternativa D" },
      macete: ["força dissipativa constante: energia ÷ força", "Se uma força de módulo constante se opõe sempre ao movimento, a distância total até parar é a energia mecânica dissipada dividida por essa força. Vale para atrito, resistência constante, freio."],
      fecho: [
        "Alternativa D. E repare como faz sentido: se $F$ for pequena, a esfera quica por muito tempo e $D$ fica enorme.",
        "Macete de prova: quando o MUV vira uma série infinita, procure um atalho de energia. No ITA, quase sempre existe.",
      ],
      duvidas: [["Por que a soma de 1 + r + r² + ... é 1/(1 − r)?", "É a soma da progressão geométrica infinita de razão $|r| < 1$: $S = 1 + rS$, logo $S = 1/(1 - r)$."]],
    }),

    fechamento([
      "sem tempo no problema: Torricelli",
      "movimento em etapas: ache onde e quando cada etapa termina",
      "concavidade do $x \\times t$ = sinal da aceleração",
      "frenagem: distância cresce com $v^2$; $v \\times d$ não é reta",
      "recipiente acelerado: $\\operatorname{tg}\\theta = a/g$",
      "força dissipativa constante: distância total = energia ÷ força",
    ], [
      "Reunindo: o MUV de prova é quase sempre em etapas e quase sempre resolvido por Torricelli.",
      "Guarde também as formas dos gráficos, o acelerômetro de líquido e o atalho de energia — que vamos estudar de verdade na Aula 12.",
    ]),
  ],
  simulator: {
    kind: "kinematics",
    title: "Atento × desatento",
    goal: "Comparar as distâncias de frenagem das questões e ver o efeito do v².",
    params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 14 }, { key: "aA", value: -5 }, { key: "bOn", value: 0 }, { key: "stop", value: 1 }, { key: "tMax", value: 4 }],
    experiments: [
      { id: "e1", title: "O motorista atento", instruction: "A freia de 14 m/s com a = −5 m/s².", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 14 }, { key: "aA", value: -5 }, { key: "bOn", value: 0 }, { key: "stop", value: 1 }, { key: "tMax", value: 4 }], question: "Quanto ele anda até parar?", answer: "19,6 m em 2,8 s: a área do triângulo sob v × t." },
      { id: "e2", title: "O desatento, depois da distração", instruction: "Agora freia de 15 m/s, a velocidade depois do segundo extra acelerando.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 15 }, { key: "aA", value: -5 }, { key: "bOn", value: 0 }, { key: "stop", value: 1 }, { key: "tMax", value: 4 }], question: "Só 1 m/s a mais. Quanto aumenta a distância de frenagem?", answer: "22,5 m contra 19,6 m: quase 3 m a mais, por causa do v²." },
      { id: "e3", title: "Largada do semáforo", instruction: "A parte do repouso com a = 1 m/s² (questão 2).", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 0 }, { key: "aA", value: 1 }, { key: "bOn", value: 0 }, { key: "stop", value: 0 }, { key: "tMax", value: 20 }], question: "Em 20 s, que velocidade e que distância?", answer: "20 m/s (72 km/h) e 200 m: o fim da etapa acelerada da questão dos semáforos." },
    ],
    studentQuestions: [{ question: "Por que o gráfico s × t da frenagem fica horizontal no fim?", answer: "Porque a velocidade chega a zero: a inclinação do s × t é a velocidade." }],
  },
};
