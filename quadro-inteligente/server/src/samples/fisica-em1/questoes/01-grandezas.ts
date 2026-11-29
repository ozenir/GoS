/**
 * Física · 1º ano EM — Questões da Aula 1: grandezas, unidades e notação científica.
 * ENEM 2026 (Q113 e Q122), ENEM 2018 (Q103), ENEM 2021 (Q128), ITA 2026 (Q13) e ITA 2027 (Q13).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, EQ, pad, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_GRANDEZAS: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: grandezas, unidades e notação científica",
    statement:
      "Seis questões de provas reais sobre conversão de unidades, notação científica e análise dimensional: 1 aquecimento (ENEM 2026), 3 no nível do ENEM (2018, 2026 e 2021) e 2 no nível do ITA (2026 e 2027).",
    subject: "Física",
    topic: "Grandezas físicas — questões de ENEM e ITA",
    subtopics: ["Conversão km/h ↔ m/s", "Notação científica", "Energia em kWh e em joules", "Análise dimensional"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Resolver questões de vestibular que dependem de unidades: converter com fator de conversão, operar em notação científica e usar a análise dimensional para descobrir ou conferir fórmulas (BNCC EM13CNT301).",
    prerequisites: ["Aula 1: grandezas, unidades e notação científica", "Potências de 10"],
    finalAnswer: "1-E ($5{,}0 \\times 10^{-4}\\,\\text{s}$); 2-C (375 Hz); 3: $90\\,\\text{J}$ por passageiro por metro (2 meios mais eficientes, B); 4-D (5,0 h); 5-B ($I = C\\rho A v$); 6-A ($m = k\\hbar/(c\\,r)$).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Usar só a distância de ida no radar e responder $2{,}5 \\times 10^{-4}\\,\\text{s}$.",
        why: "O aluno esquece que o sinal vai até o avião e volta ao radar.",
        correction: "Em todo problema de eco (radar, sonar, ultrassom), o caminho percorrido é $2d$.",
        stepId: "q1b",
      },
      {
        mistake: "Dividir $108$ por $8$ e marcar 13,5 Hz no sonorizador.",
        why: "Mistura km/h com centímetros: as unidades não se cancelam.",
        correction: "Converta tudo para o SI antes de dividir: $30\\,\\text{m/s} \\div 0{,}08\\,\\text{m} = 375\\,\\text{Hz}$.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que kWh é unidade de potência.",
        why: "O \"W\" no nome engana.",
        correction: "kWh é potência × tempo: é energia. $1\\,\\text{kWh} = 1000\\,\\text{W} \\times 3600\\,\\text{s} = 3{,}6 \\times 10^{6}\\,\\text{J}$.",
        stepId: "q3b",
      },
    ],
    siblingProblem: {
      statement:
        "(ENEM 2013) Na \"ola\" de um estádio, a onda humana se propaga a $45\\,\\text{km/h}$. Em cada período da onda há 16 pessoas, que estão lado a lado separadas por $80\\,\\text{cm}$. Qual é, aproximadamente, a frequência da onda, em hertz? (A) 0,3 (B) 0,5 (C) 1,0 (D) 1,9 (E) 3,7",
      data: ["$v = 45\\,\\text{km/h}$", "16 pessoas por período, separadas por $0{,}80\\,\\text{m}$"],
      hint: "Converta a velocidade para m/s e calcule o comprimento de onda; depois use $f = v/\\lambda$.",
      answer: "$v = 12{,}5\\,\\text{m/s}$; $\\lambda \\approx 16 \\times 0{,}8 \\approx 12{,}8\\,\\text{m}$ (ou 12 m, contando 15 espaços); $f \\approx 1{,}0\\,\\text{Hz}$ — alternativa C.",
    },
  },
  steps: [
    abertura("Grandezas e unidades", [
      ["tranquila", "ENEM 2026", "radar e notação científica"],
      ["enem", "ENEM 2018", "sonorizador: km/h, cm e hertz"],
      ["enem", "ENEM 2026", "energia por passageiro por metro"],
      ["enem", "ENEM 2021", "recarga de carro elétrico em kWh"],
      ["ita", "ITA 2026", "análise dimensional da corrente"],
      ["ita", "ITA 2027", "análise dimensional da massa do méson"],
    ], [
      "Hoje é dia de prova de verdade: seis questões de vestibular sobre o assunto da Aula 1. Todas caíram em provas aplicadas — ENEM e ITA.",
      "A ordem é de dificuldade: um aquecimento, três no nível do ENEM e duas no nível do ITA. Repare que quase todas parecem \"de física\", mas o que decide é a unidade.",
      "O método vale para a lista inteira: leia a pergunta primeiro, converta as unidades antes de fazer conta e, no fim, pergunte se a ordem de grandeza faz sentido.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2026 · questão 113", titulo: "O radar e o avião",
      enunciado: [
        "Um radar emite ondas eletromagnéticas que se propagam a $300$ mil km/s. Um avião fora da rota está a $75\\,\\text{km}$ do radar, e o operador usou o tempo de ida e volta do sinal para localizá-lo.",
        "Qual foi o tempo medido?",
      ],
      alternativas: ["$2{,}0 \\times 10^{3}\\,\\text{s}$", "$4{,}0 \\times 10^{0}\\,\\text{s}$", "$5{,}0 \\times 10^{-1}\\,\\text{s}$", "$1{,}5 \\times 10^{-3}\\,\\text{s}$", "$5{,}0 \\times 10^{-4}\\,\\text{s}$"],
      leitura: [
        "Questão de aquecimento, do ENEM de 2026. O radar manda um pulso, o pulso bate no avião e volta. A pergunta é o tempo dessa viagem.",
        "As alternativas vão de mil segundos a décimos de milésimo. Antes de calcular, pense: a luz dá sete voltas na Terra em um segundo; 75 km é quase nada para ela. A resposta tem de ser minúscula.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\Delta s = 2 \\times 75 = 150\\,\\text{km}", "none", "ida e volta"],
          ["\\Delta t = \\dfrac{\\Delta s}{v} = \\dfrac{1{,}5 \\times 10^{2}\\,\\text{km}}{3{,}0 \\times 10^{5}\\,\\text{km/s}}", "implies", "km com km/s: não precisa converter"],
          ["\\Delta t = 0{,}5 \\times 10^{-3} = 5{,}0 \\times 10^{-4}\\,\\text{s}", "implies", "dividi as mantissas e subtraí os expoentes", "intermediate"],
        ]),
      ],
      fala: [
        ["O sinal vai e volta: são $150$ quilômetros. A velocidade está em km/s e a distância em km, então as unidades já combinam e o resultado sai direto em segundos. Em notação científica: $1{,}5$ dividido por $3$ dá $0{,}5$; $10^{2}$ dividido por $10^{5}$ dá $10^{-3}$. Resultado: $5{,}0 \\times 10^{-4}$ segundo.", ["q1-d"]],
      ],
      resposta: { latex: "\\Delta t = 5{,}0 \\times 10^{-4}\\,\\text{s}", text: "alternativa E" },
      macete: ["eco é ida e volta", "Radar, sonar e ultrassom medem o tempo de ida e volta: use $2d$. E não converta à toa — se a distância está em km e a velocidade em km/s, o tempo já sai em segundos."],
      fecho: [
        "Meio milésimo de segundo: alternativa E. Quem esquece a volta acha $2{,}5 \\times 10^{-4}$, que nem está entre as opções — sinal de que a banca queria testar exatamente isso.",
        "Dois macetes: eco é sempre ida e volta, e só converta unidades quando elas não combinam.",
      ],
      duvidas: [["E se o avião estivesse se movendo?", "Em meio milésimo de segundo um avião a 250 m/s anda só uns 12 cm: dá para considerá-lo parado durante a medida."]],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2018 · questão 103", titulo: "O sonorizador da rodovia",
      enunciado: [
        "O sonorizador é um conjunto de faixas em relevo na pista que faz a suspensão do carro vibrar e produzir som, alertando o motorista. Um veículo passa sobre um sonorizador a $108\\,\\text{km/h}$, constantes; as faixas estão separadas por $8\\,\\text{cm}$.",
        "A frequência da vibração percebida pelo motorista é mais próxima de:",
      ],
      alternativas: ["8,6 hertz", "13,5 hertz", "375 hertz", "1 350 hertz", "4 860 hertz"],
      leitura: [
        "Cada vez que o pneu passa por uma faixa, o carro leva um \"tranco\". Frequência é o número de trancos por segundo.",
        "Olhe as alternativas: 13,5 é $108 \\div 8$ e 1 350 é $108 \\div 0{,}08$. São as respostas de quem não converteu as unidades. A banca colocou as armadilhas na lista.",
      ],
      resolucao: [
        DER("q2-d", [
          ["v = 108\\,\\text{km/h} = \\dfrac{108}{3{,}6} = 30\\,\\text{m/s}", "none", "÷ 3,6", "data"],
          ["d = 8\\,\\text{cm} = 0{,}08\\,\\text{m}", "none", "", "data"],
          ["\\Delta t = \\dfrac{d}{v} = \\dfrac{0{,}08}{30}\\,\\text{s}", "none", "tempo entre duas faixas"],
          ["f = \\dfrac{1}{\\Delta t} = \\dfrac{v}{d} = \\dfrac{30}{0{,}08} = 375\\,\\text{Hz}", "implies", "faixas por segundo", "intermediate"],
        ]),
      ],
      fala: [
        ["Primeiro o SI: $108$ dividido por $3{,}6$ dá $30$ metros por segundo, e $8$ centímetros são $0{,}08$ metro. O carro leva $0{,}08/30$ de segundo para ir de uma faixa à seguinte; o número de faixas por segundo é o inverso: $30/0{,}08 = 375$.", ["q2-d"]],
      ],
      resposta: { latex: "f = 375\\,\\text{Hz}", text: "alternativa C" },
      macete: ["frequência = v/d", "Quando algo passa por marcas igualmente espaçadas, a frequência é velocidade dividida pelo espaçamento. Converta antes: as alternativas erradas são justamente as contas sem conversão."],
      fecho: [
        "375 trancos por segundo, alternativa C — é um som grave e bem audível, exatamente o efeito desejado.",
        "Guarde: frequência é $v$ dividido pelo espaçamento. E desconfie quando a conta \"sem converter\" aparecer entre as alternativas.",
      ],
      duvidas: [["De onde vem o 3,6?", "1 km/h = 1 000 m em 3 600 s = 1/3,6 m/s. Por isso km/h → m/s é dividir por 3,6."]],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2026 · questão 122 (adaptada)", titulo: "Energia por passageiro",
      enunciado: [
        "Um protótipo de veículo elétrico tem autonomia de $1\\,000\\,\\text{km}$ e consome $1\\,\\text{kWh}$ a cada $10\\,\\text{km}$ transportando 4 ocupantes.",
        "Quanta energia ele gasta, em joules, por passageiro e por metro percorrido? No original, compara-se esse valor com um gráfico de vários meios de transporte e pergunta-se quantos são mais eficientes.",
      ],
      leitura: [
        "Questão do ENEM 2026. O texto dá energia em kWh, distância em km e número de pessoas; a pergunta quer joule por passageiro por metro. A questão é toda de unidade.",
        "A autonomia de mil quilômetros é um dado que não serve para nada: o ENEM gosta de colocar dados a mais. A pergunta manda — e ela fala em consumo por metro.",
      ],
      resolucao: [
        DER("q3-d", [
          ["1\\,\\text{kWh} = 10^{3}\\,\\text{W} \\times 3{,}6 \\times 10^{3}\\,\\text{s} = 3{,}6 \\times 10^{6}\\,\\text{J}", "none", "kWh é energia", "data"],
          ["\\dfrac{3{,}6 \\times 10^{6}\\,\\text{J}}{10^{4}\\,\\text{m}} = 360\\,\\text{J/m}", "implies", "10 km = $10^4$ m"],
          ["\\dfrac{360}{4} = 90\\,\\text{J por passageiro por metro}", "implies", "4 ocupantes", "intermediate"],
        ]),
        T("q3-g", "No gráfico da prova, só o velomóvel ($\\approx 18$) e a bicicleta ($\\approx 60$) ficam abaixo de 90: dois meios são mais eficientes (alternativa B do original).", "note", "intermediate"),
      ],
      fala: [
        ["Um quilowatt-hora é mil watts durante 3 600 segundos: $3{,}6 \\times 10^{6}$ joules. Isso é gasto em $10$ quilômetros, que são $10^{4}$ metros: 360 joules por metro. Dividido entre 4 pessoas, 90 joules por passageiro por metro.", ["q3-d"]],
        ["Na prova, esse 90 era comparado com um gráfico: só o velomóvel e a bicicleta gastam menos. São dois meios mais eficientes.", ["q3-g"]],
      ],
      resposta: { latex: "90\\,\\tfrac{\\text{J}}{\\text{passageiro} \\cdot \\text{m}}", text: "no original: 2 meios mais eficientes (B)" },
      macete: ["kWh → joule", "$1\\,\\text{kWh} = 3{,}6 \\times 10^{6}\\,\\text{J}$ — o mesmo 3,6 do km/h, porque uma hora tem 3 600 s. Monte a conta seguindo a unidade pedida: \"por passageiro\" divide pelo número de pessoas; \"por metro\" divide pela distância."],
      fecho: [
        "Resposta: 90 joules por passageiro por metro, o que no original dava a alternativa B.",
        "O macete: escreva a unidade pedida e faça a conta que ela manda. \"Joule por passageiro por metro\" é energia, dividida por pessoas, dividida por metros.",
      ],
      notas: "Adaptada: no original, o valor é comparado com um gráfico de meios de transporte (velomóvel ≈ 18 e bicicleta ≈ 60 J por passageiro por metro, os demais acima de 90).",
      duvidas: [["Por que o kWh aparece na conta de luz?", "Porque a companhia cobra a energia consumida, e o kWh é uma unidade de energia de tamanho prático para uma casa."]],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2021 · questão 128", titulo: "Recarga do carro elétrico",
      enunciado: [
        "Após uma viagem de $110\\,\\text{km}$, um motorista vai recarregar seu carro elétrico, cujo desempenho médio é de $5{,}0\\,\\text{km/kWh}$, num carregador ideal que opera com tensão de $220\\,\\text{V}$ e corrente de $20\\,\\text{A}$.",
        "Quantas horas são necessárias para recarregar a energia utilizada nesse percurso?",
      ],
      alternativas: ["0,005", "0,125", "2,5", "5,0", "8,0"],
      leitura: [
        "Questão de 2021. Dois passos: quanta energia o carro gastou e com que potência o carregador devolve essa energia.",
        "A potência elétrica é tensão vezes corrente, $P = U\\,i$ — vamos usá-la pronta; vocês a estudam no 3º ano. O resto é unidade.",
      ],
      resolucao: [
        DER("q4-d", [
          ["E = \\dfrac{110\\,\\text{km}}{5{,}0\\,\\text{km/kWh}} = 22\\,\\text{kWh}", "none", "km se cancela", "data"],
          ["P = U\\,i = 220 \\times 20 = 4\\,400\\,\\text{W} = 4{,}4\\,\\text{kW}", "none", "", "data"],
          ["t = \\dfrac{E}{P} = \\dfrac{22\\,\\text{kWh}}{4{,}4\\,\\text{kW}} = 5{,}0\\,\\text{h}", "implies", "kW se cancela e sobra h", "intermediate"],
        ]),
      ],
      fala: [
        ["Energia gasta: 110 quilômetros divididos por 5 quilômetros por kWh, 22 kWh. Potência do carregador: 220 vezes 20, 4 400 watts, ou $4{,}4$ quilowatts. Tempo: energia dividida por potência — kWh dividido por kW dá horas direto. 22 dividido por $4{,}4$: 5 horas.", ["q4-d"]],
      ],
      resposta: { latex: "t = 5{,}0\\,\\text{h}", text: "alternativa D" },
      macete: ["deixe as unidades trabalharem", "Energia em kWh e potência em kW: $t = E/P$ sai em horas, sem passar por joules. Converter tudo para o SI também funciona, mas dá mais conta e mais chance de erro."],
      fecho: [
        "Cinco horas de tomada: alternativa D. É exatamente o ponto do texto — recarregar ainda é muito mais lento que abastecer.",
        "Macete: quando as unidades da prova são \"práticas\" (kWh, kW, h), use-as até o fim. Elas se cancelam sozinhas.",
      ],
      duvidas: [["E se eu convertesse para joules?", "$22\\,\\text{kWh} = 7{,}92 \\times 10^{7}\\,\\text{J}$; dividido por 4 400 W dá 18 000 s, que são 5 h. Mesma resposta, com mais conta."]],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2026 · 1ª fase · questão 13", titulo: "A corrente do feixe de elétrons",
      enunciado: [
        "Num microscópio eletrônico, um feixe de elétrons tem seção transversal de área $A$, densidade volumétrica de carga $\\rho$ e os elétrons se movem com velocidade $v$. A corrente $I$ é a carga que atravessa a seção por unidade de tempo, e $C$ é uma constante adimensional.",
        "Qual relação entre $I$, $A$, $\\rho$ e $v$ é a correta?",
      ],
      alternativas: ["$I = C\\rho A^{2} v$", "$I = C\\rho A v$", "$I = C\\rho A v^{2}$", "$I = C\\rho v/A$", "$I = C\\rho A/v$"],
      leitura: [
        "Agora o nível ITA. A questão parece de eletricidade, mas é de grandezas: só precisamos saber as unidades de corrente, densidade de carga, área e velocidade.",
        "As alternativas diferem só nos expoentes de $A$ e de $v$. É o cenário perfeito para a análise dimensional: o lado esquerdo e o lado direito precisam ter a mesma unidade.",
      ],
      resolucao: [
        DER("q5-d", [
          ["I = C\\,\\rho^{x} A^{y} v^{z}", "none", "fórmula procurada"],
          ["[I] = \\tfrac{\\text{C}}{\\text{s}},\\; [\\rho] = \\tfrac{\\text{C}}{\\text{m}^{3}},\\; [A] = \\text{m}^{2},\\; [v] = \\tfrac{\\text{m}}{\\text{s}}", "none", "C aqui é coulomb", "data"],
          ["\\text{coulomb: } x = 1;\\quad \\text{s: } z = 1;\\quad \\text{m: } -3 + 2y + 1 = 0 \\Rightarrow y = 1", "implies", "iguala os expoentes", "intermediate"],
        ]),
        EQ("q5-r", "I = C\\,\\rho\\,A\\,v", "result", "lg"),
      ],
      fala: [
        ["Escrevo $I$ como produto de potências e comparo as unidades. Coulomb só aparece em $\\rho$: expoente 1. Segundo só aparece em $v$, no denominador como em $I$: expoente 1. Para o metro: $-3$ de $\\rho$, $2y$ de $A$ e $+1$ de $v$ têm de somar zero, logo $y = 1$.", ["q5-d"]],
        ["Resultado: $I = C\\rho A v$. E dá para ver sem conta: em um tempo $\\Delta t$ passa pela seção um cilindro de volume $A\\,v\\,\\Delta t$; a carga é $\\rho$ vezes esse volume. Dividindo por $\\Delta t$, sobra $\\rho A v$.", ["q5-r"]],
      ],
      resposta: { latex: "I = C\\rho A v", text: "alternativa B" },
      macete: ["sistema de expoentes", "Na análise dimensional, escreva a grandeza como produto de potências, iguale os expoentes de cada unidade fundamental e resolva o sistema. Uma equação por unidade."],
      fecho: [
        "Alternativa B. No ITA, a análise dimensional costuma ser a forma mais rápida — e às vezes a única — de escolher entre fórmulas que você nunca viu.",
        "Macete: uma incógnita por grandeza, uma equação por unidade fundamental. E confira com um raciocínio físico simples, como o cilindro de carga.",
      ],
      pads: [
        pad("q5-r1", "Por que a carga que passa é ρAvΔt?", "Interpretação física do resultado dimensional.", {
          anchor: "q5-r",
          elements: [
            T("q5-r1-q", "Queremos mostrar: em um intervalo $\\Delta t$, a carga que atravessa a seção é $\\rho A v\\,\\Delta t$."),
            DER("q5-r1-d", [
              ["\\text{comprimento do feixe que passa} = v\\,\\Delta t", "none", "cada elétron anda $v\\,\\Delta t$"],
              ["V = A\\,v\\,\\Delta t", "implies", "cilindro de base $A$"],
              ["Q = \\rho V = \\rho A v\\,\\Delta t \\;\\Rightarrow\\; I = \\dfrac{Q}{\\Delta t} = \\rho A v", "implies", "", "result"],
            ]),
          ],
          say: [
            ["Pense no feixe como um cano cheio de carga andando com velocidade $v$.", ["q5-r1-q"]],
            ["Em $\\Delta t$, toda a carga que estava até $v\\,\\Delta t$ antes da seção atravessa: é um cilindro de base $A$ e altura $v\\,\\Delta t$. Multiplicando pela densidade, a carga é $\\rho A v \\Delta t$; dividindo pelo tempo, a corrente é $\\rho A v$ — com $C = 1$.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2027 · 1ª fase · questão 13", titulo: "A massa do méson",
      enunciado: [
        "A massa $m$ de um méson responsável por uma interação de alcance $r$ depende apenas da constante de Planck reduzida $\\hbar$, da velocidade da luz $c$ e de $r$.",
        "Qual expressão para $m$ é dimensionalmente consistente? ($k$ é adimensional.)",
      ],
      leitura: [
        "Última questão, do ITA aplicado em 2026. Não é preciso saber nada de física de partículas: a pergunta é como combinar $\\hbar$, $c$ e $r$ para dar uma massa.",
        "Dado necessário: $\\hbar$ tem a unidade de energia vezes tempo, joule-segundo. E joule é quilograma metro ao quadrado por segundo ao quadrado.",
      ],
      resolucao: [
        DER("q6-d", [
          ["[\\hbar] = \\text{J}\\cdot\\text{s} = \\text{kg}\\,\\text{m}^{2}\\,\\text{s}^{-1},\\quad [c] = \\text{m}\\,\\text{s}^{-1},\\quad [r] = \\text{m}", "none", "", "data"],
          ["m = k\\,\\hbar^{\\alpha} c^{\\beta} r^{\\gamma}", "none", ""],
          ["\\text{kg: } \\alpha = 1;\\quad \\text{s: } -\\alpha - \\beta = 0 \\Rightarrow \\beta = -1", "implies", ""],
          ["\\text{m: } 2\\alpha + \\beta + \\gamma = 0 \\Rightarrow \\gamma = -1", "implies", "", "intermediate"],
        ]),
        EQ("q6-r", "m = k\\,\\dfrac{\\hbar}{c\\,r}", "result", "lg"),
      ],
      fala: [
        ["Mesmo método. O quilograma só aparece em $\\hbar$: $\\alpha = 1$. O segundo aparece em $\\hbar$ e em $c$, com expoente $-1$ nos dois: para sumir, $\\beta = -1$. O metro: $2 - 1 + \\gamma = 0$, então $\\gamma = -1$.", ["q6-d"]],
        ["A massa é $\\hbar$ dividido por $c$ vezes $r$. Leitura física: quanto menor o alcance da força, mais pesada a partícula que a transmite.", ["q6-r"]],
      ],
      resposta: { latex: "m = k\\,\\dfrac{\\hbar}{c\\,r}", text: "alternativa A" },
      macete: ["comece pela unidade que aparece uma vez só", "Ela fixa um expoente de imediato (aqui, o kg em $\\hbar$). Depois a que aparece duas vezes, e por último a que aparece em todas."],
      fecho: [
        "Alternativa A: $m = k\\hbar/(cr)$. Foi assim que Yukawa estimou, em 1935, a massa do méson a partir do alcance da força nuclear.",
        "Macete de ordem: resolva primeiro a unidade que só aparece em uma grandeza. O sistema se resolve em cascata.",
      ],
      notas: "No original as cinco alternativas combinam $\\hbar$, $c$ e $r$ com expoentes diferentes; o gabarito oficial é A, $m = k\\hbar/(cr)$.",
      duvidas: [["Preciso decorar as unidades de ħ?", "Não: basta lembrar que a constante de Planck multiplica frequência para dar energia ($E = hf$), então tem unidade de energia × tempo."]],
    }),

    fechamento([
      "eco: o caminho é ida e volta, $2d$",
      "converta antes de dividir: as alternativas \"sem conversão\" são armadilhas",
      "$1\\,\\text{kWh} = 3{,}6 \\times 10^{6}\\,\\text{J}$; kWh ÷ kW = h",
      "siga a unidade pedida: \"por passageiro\", \"por metro\"",
      "análise dimensional: um expoente por grandeza, uma equação por unidade",
    ], [
      "Vamos juntar o que resolveu as seis questões. Repare que nenhuma exigiu fórmula difícil: todas dependiam de unidade.",
      "Eco é ida e volta; converta antes de dividir; kWh é energia; a unidade pedida dita a conta; e, quando a fórmula é desconhecida, a análise dimensional decide.",
    ]),
  ],
  simulator: {
    kind: "speed_scale",
    title: "Velocidades das questões",
    goal: "Converter as velocidades das questões para m/s e comparar ordens de grandeza.",
    params: [{ key: "v", value: 108 }, { key: "ref", value: 1 }],
    experiments: [
      { id: "e1", title: "O carro do sonorizador", instruction: "Coloque 108 km/h e compare com o som no ar.", params: [{ key: "v", value: 108 }, { key: "ref", value: 1 }], question: "Quantos m/s são 108 km/h? Quantas faixas de 8 cm o carro cruza por segundo?", answer: "30 m/s; 30 ÷ 0,08 = 375 faixas por segundo, os 375 Hz da questão 2." },
      { id: "e2", title: "O avião e a luz do radar", instruction: "Um avião a 900 km/h, comparado com a luz.", params: [{ key: "v", value: 900 }, { key: "ref", value: 0 }], question: "Quantas vezes a onda do radar é mais rápida que o avião?", answer: "900 km/h = 250 m/s; 3 × 10⁸ ÷ 250 = 1,2 × 10⁶. Durante a medida do radar o avião praticamente não se move." },
      { id: "e3", title: "A estação espacial", instruction: "Troque a referência para a ISS e ponha 27 600 km/h.", params: [{ key: "v", value: 27600 }, { key: "ref", value: 4 }], question: "Quanto é 27 600 km/h em m/s, em notação científica?", answer: "27 600 ÷ 3,6 ≈ 7,7 × 10³ m/s: quase 8 km por segundo." },
    ],
    studentQuestions: [{ question: "Por que a régua é logarítmica?", answer: "Porque as velocidades vão de m/s a centenas de milhões de m/s; numa régua comum, tudo ficaria espremido no começo." }],
  },
};
