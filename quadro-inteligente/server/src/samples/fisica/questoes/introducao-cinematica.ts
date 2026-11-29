/**
 * Física · Mecânica — Questões da aula de Introdução à Cinemática.
 * ENEM 2013 (Q65), ENEM 2012 (Q72), ENEM 2023 PPL (Q106), ITA 2009 (Q4), ITA 2009 (Q3) e ITA 2018 (Q7).
 * Gabaritos conferidos com os oficiais (INEP e ITA).
 */
import type { LessonContentInput } from "@qi/shared";
import { curve, DER, DIAG, lbl, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const FQ_INTRO_CINEMATICA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: introdução à cinemática",
    statement:
      "Seis questões de provas aplicadas sobre referencial, deslocamento e velocidade média: 1 aquecimento (ENEM 2013), 3 no nível do ENEM (ENEM 2012, ENEM 2023 PPL e ITA 2009) e 2 no nível do ITA (2009 e 2018).",
    subject: "Física",
    topic: "Introdução à Cinemática — questões de ENEM e ITA",
    subtopics: ["O que se move numa onda", "Tempo por trechos", "Encontro na ida e volta", "Velocidade escalar × vetorial", "Velocidade relativa à água", "Referencial do ar"],
    level: "Ensino Médio",
    learningObjective:
      "Aplicar os conceitos de referencial, deslocamento, distância percorrida e velocidade média (escalar e vetorial) a situações de prova (BNCC EM13CNT204).",
    prerequisites: ["Aula de Introdução à Cinemática"],
    finalAnswer: "1-C; 2-C (1,5 h); 3-C ($4D/3$); 4-A (12,0 km/h); 5-B (13 h 20 min); 6-B.",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Somar velocidades e dividir por dois para obter a média.",
        why: "Confunde média das velocidades com velocidade média.",
        correction: "Use tempo total = soma dos tempos de cada trecho; velocidade média = total ÷ total.",
        stepId: "q2b",
      },
      {
        mistake: "Usar a distância percorrida no cálculo da velocidade vetorial média.",
        why: "Não separa os dois conceitos.",
        correction: "A vetorial usa o deslocamento — a flecha do início ao fim; a escalar, a distância percorrida (ou o deslocamento escalar).",
        stepId: "q4b",
      },
      {
        mistake: "Somar as velocidades do barco e da correnteza sem fixar o referencial.",
        why: "Mistura velocidades medidas em relação à água e em relação à margem.",
        correction: "Em relação à margem: $v_{barco} \\pm v_{água}$. Escreva cada velocidade dizendo \"em relação a quê\".",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Uma escada rolante leva 30 s para subir uma pessoa parada nela. Andando sobre a escada desligada, a pessoa sobe em 60 s. Quanto tempo leva subindo a pé com a escada ligada?",
      data: ["escada sozinha: 30 s", "pessoa sozinha: 60 s"],
      hint: "Chame o comprimento de $L$ e some as velocidades em relação ao chão.",
      answer: "$v = L/30 + L/60 = L/20$: leva $20\\,\\text{s}$.",
    },
  },
  steps: [
    abertura("Introdução à Cinemática", [
      ["tranquila", "ENEM 2013", "a ola mexicana"],
      ["enem", "ENEM 2012", "a entrega da transportadora"],
      ["enem", "ENEM 2023 (PPL)", "caminhada e corrida de ida e volta"],
      ["enem", "ITA 2009", "o ciclista e a velocidade vetorial"],
      ["ita", "ITA 2009", "o barco no rio Amazonas"],
      ["ita", "ITA 2018", "lançamentos no vácuo e no vento"],
    ], [
      "Seis questões sobre os conceitos de base da Mecânica: o que se move, deslocamento e velocidade média.",
      "O ENEM cobra a velocidade média por trechos e a leitura do que se desloca. O ITA cobra o referencial: velocidade em relação à água, em relação ao ar.",
      "Regra de ouro: velocidade média = total ÷ total, e toda velocidade vem com um \"em relação a\".",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2013 · questão 65", titulo: "A ola mexicana",
      enunciado: [
        "Uma manifestação comum das torcidas em estádios de futebol é a ola mexicana. Os espectadores de uma linha, sem sair do lugar e sem se deslocarem lateralmente, ficam de pé e se sentam, sincronizados com os da linha adjacente. O efeito coletivo se propaga pelos espectadores do estádio, formando uma onda progressiva.",
        "Calcula-se que a velocidade de propagação dessa \"onda humana\" é $45\\,\\text{km/h}$, e que cada período de oscilação contém 16 pessoas, que se levantam e sentam organizadamente e distanciadas entre si por $80\\,\\text{cm}$. Nessa ola mexicana, a frequência da onda, em hertz, é um valor mais próximo de",
      ],
      figura: DIAG("q1-fig", [-0.4, 9.4], [-0.6, 2.2], [
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => pt([k + 0.5, [0.4, 0.9, 1.5, 1.8, 1.5, 0.9, 0.4, 0.4, 0.4][k]], "data")),
        curve([[0.5, 0.4], [1.5, 0.9], [2.5, 1.5], [3.5, 1.8], [4.5, 1.5], [5.5, 0.9], [6.5, 0.4]], "data", true, "none", "", true),
        vc([6.2, 1.6], [8.6, 1.6], "red", "onda"),
        sg([0, 0], [9, 0], "gray", "none", "", false, "thin"),
      ], "md", "as pessoas só sobem e descem; a forma é que anda"),
      alternativas: ["$0{,}3$", "$0{,}5$", "$1{,}0$", "$1{,}9$", "$3{,}7$"],
      leitura: [
        "Aquecimento do ENEM 2013. Primeiro, o conceito: ninguém sai do lugar — o que viaja pelo estádio é a forma da onda.",
        "Os dados: velocidade em km/h (converta!) e o tamanho de um ciclo, 16 pessoas a 80 cm.",
      ],
      resolucao: [
        DER("q1-d", [
          ["v = 45\\,\\text{km/h} \\div 3{,}6 = 12{,}5\\,\\text{m/s}", "none", "", "data"],
          ["\\lambda = 16 \\times 0{,}80\\,\\text{m} = 12{,}8\\,\\text{m}", "none", "um ciclo inteiro", "data"],
          ["f = \\dfrac{v}{\\lambda} = \\dfrac{12{,}5}{12{,}8} \\approx 1{,}0\\,\\text{Hz}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Converto a velocidade: 45 dividido por 3,6, 12,5 m/s. Um ciclo da onda ocupa 16 pessoas a 80 cm: 12,8 metros. A onda anda um ciclo por período, então a frequência é a velocidade sobre o comprimento do ciclo: cerca de 1 por segundo. Cada torcedor se levanta e senta uma vez por segundo.", ["q1-d"]],
      ],
      resposta: { latex: "f \\approx 1{,}0\\,\\text{Hz}", text: "alternativa C" },
      macete: ["o que anda é a forma", "Na onda, o meio (as pessoas) oscila no lugar; quem se desloca é a perturbação. É o referencial certo para ler a velocidade de 45 km/h."],
      fecho: [
        "Cerca de 1 Hz: alternativa C.",
        "Macete: numa onda, ninguém vai junto com ela — e a primeira conta da prova quase sempre é km/h ÷ 3,6.",
      ],
      notas: "Gabarito oficial: C.",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2012 · questão 72", titulo: "A entrega da transportadora",
      enunciado: [
        "Uma empresa de transportes precisa efetuar a entrega de uma encomenda o mais breve possível. O trajeto apresenta dois trechos de distâncias diferentes e velocidades máximas permitidas diferentes. No primeiro trecho, a velocidade máxima permitida é de $80\\,\\text{km/h}$ e a distância a ser percorrida é de $80\\,\\text{km}$. No segundo trecho, cujo comprimento vale $60\\,\\text{km}$, a velocidade máxima permitida é $120\\,\\text{km/h}$.",
        "Supondo que as condições de trânsito sejam favoráveis para que o veículo da empresa ande continuamente na velocidade máxima permitida, qual será o tempo necessário, em horas, para a realização da entrega?",
      ],
      alternativas: ["$0{,}7$", "$1{,}4$", "$1{,}5$", "$2{,}0$", "$3{,}0$"],
      leitura: [
        "ENEM 2012. Dois trechos, cada um com sua velocidade. A armadilha é fazer a média de 80 e 120.",
        "Calcule o tempo de cada trecho separadamente e some.",
      ],
      resolucao: [
        DER("q2-d", [
          ["t_1 = \\dfrac{80}{80} = 1{,}0\\,\\text{h}", "none", "", "data"],
          ["t_2 = \\dfrac{60}{120} = 0{,}5\\,\\text{h}", "none", "", "data"],
          ["t = t_1 + t_2 = 1{,}5\\,\\text{h}", "therefore", "", "intermediate"],
        ]),
        T("q2-c", "Velocidade média do trajeto: $140/1{,}5 \\approx 93\\,\\text{km/h}$ — e não $(80 + 120)/2 = 100$.", "note", "red"),
      ],
      fala: [
        ["Cada trecho tem a sua conta: 80 km a 80 km/h, uma hora; 60 km a 120 km/h, meia hora. Total: uma hora e meia.", ["q2-d"]],
        ["E veja a velocidade média do trajeto: 140 km em 1,5 h, uns 93 km/h. Não é a média de 80 e 120, porque o carro passa mais tempo no trecho lento.", ["q2-c"]],
      ],
      resposta: { latex: "t = 1{,}5\\,\\text{h}", text: "alternativa C" },
      macete: ["tempo por trecho", "Com trechos de velocidades diferentes, nunca tire a média das velocidades: calcule o tempo de cada trecho e some."],
      fecho: [
        "Uma hora e meia: alternativa C.",
        "Macete: trechos diferentes, tempos separados. A média das velocidades só vale quando os tempos são iguais.",
      ],
      notas: "Gabarito oficial: C.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2023 · PPL · questão 106", titulo: "Caminhada e corrida de ida e volta",
      enunciado: [
        "Duas pessoas saem de suas casas para se exercitarem numa pista retilínea cujo comprimento é $D$. Elas percorrem todo o percurso e, ao final dele, retornam ao ponto de partida pelo mesmo caminho. A primeira delas caminha com velocidade de módulo $v$, e a segunda corre com uma velocidade de módulo $2v$. As duas partem do mesmo ponto, no mesmo instante.",
        "A distância percorrida pela segunda pessoa até o ponto em que as duas se encontram pela primeira vez é",
      ],
      figura: DIAG("q3-fig", [-0.6, 7.0], [-1.0, 1.6], [
        sg([0, 0], [6, 0], "gray", "none", "", false, "normal"),
        pt([0, 0], "ink", "partida"), pt([6, 0], "ink", "fim ($D$)"),
        pt([4, 0], "red", "encontro"),
        vc([0, 0.6], [3.9, 0.6], "data", "caminhante: $x$"),
        curve([[0, 1.1], [5.9, 1.1], [6.1, 0.85], [4.1, 0.85]], "variable", false, "end", ""),
        lbl([3.0, 1.4], "corredor: $D + (D - x)$", "variable", "center", "sm"),
      ], "md", "no mesmo tempo, o corredor anda o dobro"),
      alternativas: ["$\\dfrac{2D}{3}$", "$\\dfrac{5D}{4}$", "$\\dfrac{4D}{3}$", "$\\dfrac{5D}{3}$", "$\\dfrac{7D}{4}$"],
      leitura: [
        "ENEM 2023, reaplicação. O corredor chega ao fim, vira e volta; o encontro acontece com ele já voltando.",
        "Pergunta-se a DISTÂNCIA PERCORRIDA pelo corredor — não a posição do encontro.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{caminhante: } x; \\quad \\text{corredor: } D + (D - x) = 2D - x", "none", "até o encontro"],
          ["\\text{mesmo tempo, velocidade dupla: } 2D - x = 2x", "none", "", "intermediate"],
          ["x = \\dfrac{2D}{3} \\Rightarrow d_{\\text{corredor}} = 2x = \\dfrac{4D}{3}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Seja $x$ a posição do encontro. O caminhante percorreu $x$. O corredor foi até o fim e voltou $D - x$: andou $2D - x$. No mesmo tempo, com o dobro da velocidade, o corredor anda o dobro: $2D - x = 2x$. Então $x = 2D/3$, e o corredor percorreu $2x = 4D/3$.", ["q3-d"]],
      ],
      resposta: { latex: "\\dfrac{4D}{3}", text: "alternativa C" },
      macete: ["mesmo tempo → distâncias proporcionais às velocidades", "Quando dois móveis partem juntos com velocidades constantes, as distâncias percorridas até um instante qualquer estão na razão das velocidades. Escreva cada uma e iguale a razão."],
      fecho: [
        "O corredor percorreu $4D/3$: alternativa C. Quem marca $2D/3$ respondeu a posição do encontro.",
        "Macete: com velocidades constantes e mesma largada, as distâncias percorridas estão na razão das velocidades.",
      ],
      notas: "Gabarito oficial: C.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ITA 2009 · questão 4", titulo: "O ciclista e a velocidade vetorial",
      enunciado: [
        "Na figura, um ciclista percorre o trecho AB com velocidade escalar média de $22{,}5\\,\\text{km/h}$ e, em seguida, o trecho BC de $3{,}00\\,\\text{km}$ de extensão. No retorno, ao passar em B, verifica ser de $20{,}0\\,\\text{km/h}$ sua velocidade escalar média no percurso então percorrido, ABCB. Finalmente, ele chega em A perfazendo todo o percurso de ida e volta em $1{,}00\\,\\text{h}$, com velocidade escalar média de $24{,}0\\,\\text{km/h}$.",
        "Assinale o módulo $v$ do vetor velocidade média referente ao percurso ABCB.",
      ],
      figura: DIAG("q4-fig", [-0.6, 8.2], [-0.6, 3.4], [
        sg([0, 0], [5, 0], "ink", "none", ""),
        sg([5, 0], [7.4, 2.4], "ink", "none", "$3{,}00\\,\\text{km}$"),
        pt([0, 0], "ink", "A"), pt([5, 0], "ink", "B"), pt([7.4, 2.4], "ink", "C"),
      ], "md", "AB reto; BC é outro trecho reto"),
      alternativas: ["$v = 12{,}0\\,\\text{km/h}$", "$v = 12{,}00\\,\\text{km/h}$", "$v = 20{,}0\\,\\text{km/h}$", "$v = 20{,}00\\,\\text{km/h}$", "$v = 36{,}0\\,\\text{km/h}$"],
      leitura: [
        "ITA 2009 — acessível, mas cheio de dados. Três informações de velocidade escalar média e uma pergunta sobre a VETORIAL.",
        "Use a última informação primeiro: ela dá o comprimento de AB. Repare também que A e B, C e D só diferem nos algarismos significativos.",
      ],
      resolucao: [
        DER("q4-d", [
          ["24{,}0 \\times 1{,}00 = 24{,}0\\,\\text{km} = 2\\,AB + 2 \\times 3{,}00", "none", "percurso total ABCBA", "data"],
          ["AB = 9{,}00\\,\\text{km}", "implies", "", "intermediate"],
          ["t_{ABCB} = \\dfrac{9{,}00 + 3{,}00 + 3{,}00}{20{,}0} = 0{,}750\\,\\text{h}", "none", "escalar média de ABCB"],
          ["|\\vec v_m| = \\dfrac{|\\overrightarrow{AB}|}{t} = \\dfrac{9{,}00}{0{,}750} = 12{,}0\\,\\text{km/h}", "therefore", "deslocamento de A até B", "result"],
        ]),
      ],
      fala: [
        ["A ida e volta completa tem 24 km, em uma hora. Esse percurso é AB, BC, CB e BA: duas vezes AB mais seis. Então AB mede 9 km.", ["q4-d"]],
        ["No percurso ABCB ele andou 9 + 3 + 3 = 15 km, a 20 km/h de média escalar: 0,75 h. Mas o deslocamento de ABCB é só a flecha de A até B — 9 km. Velocidade vetorial média: 9 sobre 0,75, 12,0 km/h. Com três algarismos significativos, como os dados.", ["q4-d"]],
      ],
      resposta: { latex: "|\\vec v_m| = 12{,}0\\,\\text{km/h}", text: "alternativa A" },
      macete: ["vetorial: só início e fim", "A velocidade vetorial média ignora o vai e volta: deslocamento (flecha do início ao fim) ÷ tempo. E a resposta tem o número de algarismos significativos dos dados."],
      fecho: [
        "12,0 km/h: alternativa A — a B tem algarismos significativos demais.",
        "Macete: para a vetorial, desenhe a flecha do ponto inicial ao final; o caminho no meio não importa.",
      ],
      notas: "Gabarito oficial: A.",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2009 · questão 3", titulo: "O barco no rio Amazonas",
      enunciado: [
        "Um barco leva 10 horas para subir e 4 horas para descer um mesmo trecho do rio Amazonas, mantendo constante o módulo de sua velocidade em relação à água.",
        "Quanto tempo o barco leva para descer esse trecho com os motores desligados?",
      ],
      alternativas: ["14 horas e 30 minutos", "13 horas e 20 minutos", "7 horas e 20 minutos", "10 horas", "Não é possível resolver porque não foi dada a distância percorrida pelo barco."],
      leitura: [
        "ITA 2009. Duas velocidades em jogo: a do barco EM RELAÇÃO À ÁGUA e a da água em relação à margem.",
        "Com os motores desligados, o barco é levado só pela correnteza. A distância não foi dada — chame-a de $L$ e veja se ela some.",
      ],
      resolucao: [
        DER("q5-d", [
          ["v - c = \\dfrac{L}{10}, \\quad v + c = \\dfrac{L}{4}", "none", "em relação à margem", "data"],
          ["2c = \\dfrac{L}{4} - \\dfrac{L}{10} = \\dfrac{3L}{20} \\Rightarrow c = \\dfrac{3L}{40}", "implies", "subtraí as equações"],
          ["t = \\dfrac{L}{c} = \\dfrac{40}{3}\\,\\text{h} = 13\\,\\text{h}\\,20\\,\\text{min}", "therefore", "$L$ se cancelou", "intermediate"],
        ]),
      ],
      fala: [
        ["Em relação à margem, subindo o barco anda $v - c$; descendo, $v + c$, em que $c$ é a velocidade da correnteza. Com o trecho $L$: $v - c = L/10$ e $v + c = L/4$.", ["q5-d"]],
        ["Subtraindo, $2c = 3L/20$, então $c = 3L/40$. Motor desligado: só a correnteza leva o barco. Tempo: $L$ dividido por $3L/40$, $40/3$ horas — 13 horas e 20 minutos. O $L$ se cancelou: dava para resolver sim.", ["q5-d"]],
      ],
      resposta: { latex: "t = \\tfrac{40}{3}\\,\\text{h} = 13\\,\\text{h}\\,20\\,\\text{min}", text: "alternativa B" },
      macete: ["chame a distância de L", "Quando falta um dado que parece essencial, dê nome a ele e siga: muitas vezes ele se cancela. E a velocidade de quem está à deriva é a da correnteza."],
      fecho: [
        "13 horas e 20 minutos: alternativa B. A E é a armadilha para quem desiste.",
        "Macete: dado que falta vira letra. Em rio, sempre $v \\pm c$ em relação à margem.",
      ],
      notas: "Gabarito oficial: B.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2018 · questão 7", titulo: "Lançamentos no vácuo, no ar e no vento",
      enunciado: [
        "A partir de um mesmo ponto a uma certa altura do solo, uma partícula é lançada sequencialmente em três condições diferentes, mas sempre com a mesma velocidade inicial horizontal $\\vec v_0$. O primeiro lançamento é feito no vácuo e o segundo, na atmosfera com ar em repouso. O terceiro é feito na atmosfera com ar em movimento cuja velocidade em relação ao solo é igual em módulo, direção e sentido à velocidade $\\vec v_0$.",
        "Para os três lançamentos, designando-se respectivamente de $t_1$, $t_2$ e $t_3$ os tempos de queda da partícula e de $v_1$, $v_2$ e $v_3$ os módulos de suas respectivas velocidades ao atingir o solo, assinale a alternativa correta.",
      ],
      alternativas: [
        "$t_1 < t_3 < t_2$; $v_1 > v_3 > v_2$",
        "$t_1 < t_2 = t_3$; $v_1 > v_3 > v_2$",
        "$t_1 = t_3 < t_2$; $v_1 = v_3 > v_2$",
        "$t_1 < t_2 < t_3$; $v_1 = v_3 > v_2$",
        "$t_1 < t_2 = t_3$; $v_1 > v_2 = v_3$",
      ],
      leitura: [
        "ITA 2018. A resistência do ar depende da velocidade da partícula EM RELAÇÃO AO AR — é aqui que o referencial decide.",
        "No terceiro caso, o ar anda junto com a partícula na horizontal. Qual é a velocidade horizontal da partícula em relação a esse ar?",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{caso 3: } v_x^{\\text{(rel. ao ar)}} = v_0 - v_0 = 0", "none", "sem arrasto horizontal"],
          ["\\text{vertical: casos 2 e 3 iguais} \\Rightarrow t_2 = t_3 > t_1", "implies", "o ar freia a queda nos dois"],
          ["\\text{caso 2 perde } v_x;\\; \\text{caso 3 mantém } v_0 \\Rightarrow v_3 > v_2", "implies", ""],
          ["\\text{vácuo: sem perdas} \\Rightarrow v_1 > v_3 > v_2", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O arrasto depende da velocidade da partícula em relação ao ar. No terceiro lançamento o ar anda com $v_0$, igual à da partícula na horizontal: em relação ao ar, ela não tem velocidade horizontal, e não sofre arrasto horizontal.", ["q6-d"]],
        ["Na vertical, os casos 2 e 3 são idênticos: ar parado na vertical, mesma frenagem da queda. Então $t_2 = t_3$, maiores que no vácuo. Na horizontal, o caso 2 perde velocidade e o 3 mantém $v_0$: $v_3 > v_2$. E no vácuo nada se perde: $v_1$ é a maior.", ["q6-d"]],
      ],
      resposta: { latex: "t_1 < t_2 = t_3;\\; v_1 > v_3 > v_2", text: "alternativa B" },
      macete: ["o ar vê a velocidade relativa", "Atrito com o ar, vento, correnteza: tudo depende da velocidade EM RELAÇÃO AO MEIO. Troque de referencial para o meio e veja o que sobra."],
      fecho: [
        "$t_1 < t_2 = t_3$ e $v_1 > v_3 > v_2$: alternativa B.",
        "Macete: para resistência do ar, pense no referencial do ar. Vento a favor com a mesma velocidade é como não ter ar na horizontal.",
      ],
      notas: "Gabarito oficial: B.",
      pads: [
        pad("q6-r1", "Por que o ar em movimento não muda o tempo de queda?", "A igualdade $t_2 = t_3$ é o ponto delicado da questão.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: o movimento vertical, nos casos 2 e 3, é exatamente o mesmo."),
            DER("q6-r1-d", [
              ["\\vec v_{\\text{rel}} = \\vec v - \\vec v_{\\text{ar}}", "none", "velocidade em relação ao ar"],
              ["\\text{caso 2: } \\vec v_{\\text{rel}} = (v_x, v_y); \\quad \\text{caso 3: } (0, v_y)", "none", ""],
              ["\\text{força vertical do ar depende de } v_y \\text{ — igual nos dois}", "implies", "modelo de arrasto em cada direção", "intermediate"],
            ]),
          ],
          say: [
            ["O ponto mais delicado é o tempo igual nos casos 2 e 3.", ["q6-r1-q"]],
            ["A velocidade que o ar \"sente\" é a relativa. No caso 2, ela tem as duas componentes; no 3, só a vertical. A componente vertical é a mesma nos dois — o vento é horizontal. No modelo usado pela questão, o freio vertical do ar depende dessa componente, então a queda é idêntica e os tempos são iguais.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "numa onda, o que anda é a forma, não o meio",
      "trechos diferentes: tempo de cada um, depois total ÷ total",
      "mesmo tempo: distâncias na razão das velocidades",
      "vetorial média: flecha do início ao fim ÷ tempo",
      "rio: $v \\pm c$ em relação à margem; à deriva, só $c$",
      "resistência do ar: velocidade em relação ao ar",
    ], [
      "Os conceitos da primeira aula de Mecânica resolveram questões de verdade: o ENEM cobrou velocidade média por trechos e encontro; o ITA, o referencial.",
      "Se só uma coisa ficar: toda velocidade é \"em relação a\" alguma coisa — e média é total dividido por total.",
    ]),
  ],
  simulator: {
    kind: "kinematics",
    title: "Encontros e velocidades relativas",
    goal: "Reproduzir as questões de encontro e de correnteza com gráficos s × t.",
    params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 1 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 60 }, { key: "vB", value: -2 }, { key: "aB", value: 0 }, { key: "tMax", value: 30 }],
    experiments: [
      { id: "e1", title: "A pista de ida e volta (questão 3)", instruction: "Pista de 30 m. A caminha a 1 m/s. A volta do corredor equivale a um móvel B que sai de 60 m (2D) a −2 m/s.", params: [{ key: "units", value: 0 }, { key: "sA", value: 0 }, { key: "vA", value: 1 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 60 }, { key: "vB", value: -2 }, { key: "aB", value: 0 }, { key: "tMax", value: 30 }], question: "Onde eles se encontram? Quanto o corredor andou?", answer: "Em t = 20 s, a 20 m (2D/3). O corredor andou 2 m/s × 20 s = 40 m = 4D/3." },
      { id: "e2", title: "À deriva no rio (questão 5)", instruction: "Trecho de 40 km; correnteza de 3 km/h (o barco sobe a 4 e desce a 10 km/h).", params: [{ key: "units", value: 1 }, { key: "sA", value: 0 }, { key: "vA", value: 3 }, { key: "aA", value: 0 }, { key: "bOn", value: 0 }, { key: "tMax", value: 14 }], question: "Quanto tempo o barco à deriva leva para descer os 40 km?", answer: "40 ÷ 3 ≈ 13,3 h = 13 h 20 min — o mesmo resultado da questão, para qualquer comprimento de trecho." },
      { id: "e3", title: "Média por trechos (questão 2)", instruction: "Carro A a 80 km/h e carro B a 120 km/h, saindo juntos do km 0.", params: [{ key: "units", value: 1 }, { key: "sA", value: 0 }, { key: "vA", value: 80 }, { key: "aA", value: 0 }, { key: "bOn", value: 1 }, { key: "sB", value: 0 }, { key: "vB", value: 120 }, { key: "aB", value: 0 }, { key: "tMax", value: 1.5 }], question: "Quanto tempo A leva para os primeiros 80 km? E B para 60 km?", answer: "1 h e 0,5 h: somando os trechos da questão, 1,5 h." },
    ],
    studentQuestions: [{ question: "Por que a volta do corredor vira um móvel saindo de 2D?", answer: "Porque, depois de virar em D, a posição dele é $D - 2v(t - D/2v) = 2D - 2vt$: a mesma reta de um móvel que tivesse saído de $2D$ com velocidade $-2v$." }],
  },
};
