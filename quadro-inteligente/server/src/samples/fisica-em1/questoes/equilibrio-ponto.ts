/**
 * Física · 1º ano EM — Questões da aula de equilíbrio do ponto material.
 * ENEM 2024 PPL (Q133), ENEM 2019 (Q106), ENEM 2022 (Q103), ENEM 2023 (Q114),
 * ITA 2016 (Q2) e ITA 2010 (Q6).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, ground, pad, pt, sg, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_EQUILIBRIO_PONTO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: equilíbrio do ponto material",
    statement:
      "Seis questões de provas reais sobre forças em equilíbrio: 1 aquecimento (ENEM 2024 PPL), 3 no nível do ENEM (2019, 2022 e 2023) e 2 no nível do ITA (2016 e 2010).",
    subject: "Física",
    topic: "Equilíbrio do ponto material — questões de ENEM e ITA",
    subtopics: ["Conceito de força", "Trações em fios", "Diagrama de forças", "Equilíbrio × aceleração", "Treliças", "Fio sobre um pino"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Resolver problemas de equilíbrio isolando o ponto (ou o corpo), desenhando todas as forças e impondo $\\sum F_x = 0$ e $\\sum F_y = 0$; reconhecer quando a resultante não é nula (BNCC EM13CNT204).",
    prerequisites: ["Aula de equilíbrio do ponto material", "Aula de vetores: decomposição", "Aula 8: leis de Newton"],
    finalAnswer: "1-E; 2-D ($\\approx 2{,}4 \\times 10^{3}$ N); 3: $P$ no CM, $N$ e $f_e$ na ponta de apoio (E no original); 4-A; 5-C ($8{,}0 \\times 10^{2}$ kg); 6: $L_{\\min} = 2Fl\\sqrt{1+\\beta\\Delta T}/\\sqrt{4F^2 - m^2g^2}$ (E no original).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Desenhar o peso da muleta na ponta de apoio.",
        why: "Confunde onde a força age com onde o corpo toca o chão.",
        correction: "O peso age no centro de massa; normal e atrito agem no ponto de contato com o chão.",
        stepId: "q3b",
      },
      {
        mistake: "Usar $\\sum \\vec F = \\vec 0$ na carga do caminhão que acelera.",
        why: "A carga está parada em relação ao caminhão, mas o caminhão acelera.",
        correction: "Em relação ao chão a carga acelera junto: $\\sum \\vec F = m\\vec a$. Equilíbrio é aceleração nula, não \"parado em cima de algo\".",
        stepId: "q4b",
      },
      {
        mistake: "Verificar só a tração máxima na treliça.",
        why: "Esquece que cada barra tem o seu limite (tração ou compressão).",
        correction: "Calcule a força em cada barra em função de $M$ e imponha todos os limites; vale o mais restritivo.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "Na treliça do ITA 2016, se a barra horizontal suportasse só $2{,}0 \\times 10^{3}\\,\\text{N}$ de tração (e as inclinadas, os mesmos $5{,}0 \\times 10^{3}\\,\\text{N}$ de compressão), qual seria a maior massa?",
      data: ["compressão nas inclinadas: $5Mg/8$", "tração na horizontal: $3Mg/8$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "Imponha os dois limites e fique com o menor $M$.",
      answer: "Tração: $3Mg/8 \\le 2\\,000 \\Rightarrow M \\le 533\\,\\text{kg}$. Compressão: $M \\le 800\\,\\text{kg}$. Vale o menor: cerca de $5{,}3 \\times 10^{2}\\,\\text{kg}$.",
    },
  },
  steps: [
    abertura("Equilíbrio do ponto material", [
      ["tranquila", "ENEM 2024 (PPL)", "o sentido científico de força"],
      ["enem", "ENEM 2019", "a tração no slackline"],
      ["enem", "ENEM 2022", "as forças na muleta"],
      ["enem", "ENEM 2023", "as cordas que prendem a carga"],
      ["ita", "ITA 2016", "a treliça que pode quebrar"],
      ["ita", "ITA 2010", "o quadro pendurado no pino"],
    ], [
      "Seis questões sobre forças que se equilibram. O slackline também está na lista de Newton e o caminhão na de atrito: aqui, o olhar é o do equilíbrio.",
      "O caminhão entra de propósito, como contraexemplo: a carga parece parada, mas não está em equilíbrio. As do ITA pedem o limite de cada fio ou barra.",
      "Método: isole o ponto, desenhe todas as forças, escolha eixos e anule a soma em cada eixo.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2024 · PPL · questão 133", titulo: "O sentido científico de força",
      enunciado: [
        "A palavra \"força\" aparece em cinco frases: (1) as Forças Armadas protegem o território; (2) o contrato foi cancelado por motivo de força maior; (3) ela venceu pela força do pensamento; (4) o jogador devolveu a bola com mais força ainda; (5) a gravidade puxa tudo em direção ao centro da Terra.",
        "Em qual frase a palavra é usada no sentido científico?",
      ],
      alternativas: ["1", "2", "3", "4", "5"],
      leitura: [
        "Aquecimento do ENEM 2024, reaplicação. A pergunta é sobre o conceito, não sobre cálculo.",
        "Na Física, força é uma interação entre dois corpos que pode mudar o movimento. Procure a frase que tem dois corpos interagindo — e cuidado com a 4, que fala de movimento.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{força} = \\text{interação entre dois corpos}", "none", "tem agente e tem alvo", "data"],
          ["\\text{frase 5: Terra (agente)} \\to \\text{corpos (alvo)}", "implies", "interação gravitacional"],
          ["\\text{frase 4: \"mais força\" = mais velocidade, mais energia}", "none", "uso do dia a dia"],
        ]),
      ],
      fala: [
        ["Força, na Física, sempre tem dois corpos: quem puxa ou empurra e quem é puxado ou empurrado. Na frase 5, a Terra puxa os corpos: é a força peso. Na 4, \"devolveu com mais força\" quer dizer mais rápido, mais energia — a bola, depois de sair do pé, não carrega força nenhuma.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{frase 5}", text: "alternativa E" },
      macete: ["força tem dois corpos", "Pergunte \"quem faz a força em quem?\". Se não houver dois corpos interagindo, não é força no sentido físico. E nenhum corpo \"carrega\" força consigo."],
      fecho: ["Frase 5: alternativa E.", "Macete: força é interação; sem agente e alvo, não é força."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2019 · questão 106", titulo: "A tração no slackline",
      enunciado: [
        "No slackline, uma atleta de $80\\,\\text{kg}$ está parada no meio de uma fita presa a duas árvores. A fita cede, e cada lado faz um ângulo de $10^\\circ$ com a horizontal. ($g = 10\\,\\text{m/s}^2$, $\\cos 10^\\circ = 0{,}98$, $\\sin 10^\\circ = 0{,}17$)",
        "Qual a força que a fita exerce em cada uma das árvores por causa da presença da atleta?",
      ],
      alternativas: ["$4{,}0 \\times 10^{2}\\,\\text{N}$", "$4{,}1 \\times 10^{2}\\,\\text{N}$", "$8{,}0 \\times 10^{2}\\,\\text{N}$", "$2{,}4 \\times 10^{3}\\,\\text{N}$", "$4{,}7 \\times 10^{3}\\,\\text{N}$"],
      figura: DIAG("q2-fig", [-5.4, 5.4], [-2.0, 1.4], [
        sg([-5, 0.8], [0, 0], "ink"), sg([0, 0], [5, 0.8], "ink"),
        pt([0, 0], "ink", ""),
        vc([0, 0], [-2.4, 0.38], "data", "$T$"), vc([0, 0], [2.4, 0.38], "data", "$T$"),
        vc([0, 0], [0, -1.3], "red", "$P$"),
        { kind: "angle", vertex: [0, 0], from: [3, 0], to: [3, 0.48], radius: 1.6, label: "$10^\\circ$", ink: "variable", arrow: false, right: false },
      ], "md", "forças no ponto onde a atleta está"),
      leitura: [
        "ENEM 2019 (também na lista de Newton). É o exemplo clássico do ponto material: três forças num ponto parado.",
        "Pegadinha: as alternativas A e C são \"metade do peso\" e \"o peso inteiro\" — como se a fita fosse vertical.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\sum F_x = 0: \\; T\\cos 10^\\circ = T\\cos 10^\\circ", "none", "trações iguais (simetria)"],
          ["\\sum F_y = 0: \\; 2\\,T\\sin 10^\\circ = 800", "none", ""],
          ["T = \\dfrac{800}{2 \\times 0{,}17} \\approx 2{,}35 \\times 10^{3}\\,\\text{N}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na horizontal, as trações se cancelam. Na vertical, só a componente $T\\sin 10^\\circ$ de cada lado sustenta a atleta. Como o seno de 10 graus é pequeno, a tração fica enorme: quase três vezes o peso.", ["q2-d"]],
      ],
      resposta: { latex: "T \\approx 2{,}4 \\times 10^{3}\\,\\text{N}", text: "alternativa D" },
      macete: ["fio quase reto, tração enorme", "Dois fios simétricos a um ângulo $\\theta$ da horizontal: $T = P/(2\\sin\\theta)$. Com $\\theta$ pequeno, $T \\gg P$."],
      fecho: ["Cerca de $2{,}4 \\times 10^{3}$ N: alternativa D.", "Macete: $T = P/(2\\sin\\theta)$ — e é por isso que nenhum varal fica reto com roupa pendurada."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2022 · questão 103 (adaptada)", titulo: "As forças na muleta",
      enunciado: [
        "Para testar a aderência de uma muleta, ela é pressionada contra o chão com uma força $\\vec F$ sempre paralela à própria muleta. A inclinação em relação à vertical aumenta devagar até o instante anterior ao deslizamento — o ângulo crítico. O centro de massa da muleta é o ponto CM.",
        "No ângulo crítico, além de $\\vec F$, quais forças agem na muleta, onde estão aplicadas e para onde apontam?",
      ],
      figura: DIAG("q3-fig", [-1.4, 4.2], [-0.8, 5.4], [
        ground([-1.2, 0], [4, 0]),
        sg([0, 0], [2.4, 4], "ink", "none", "", false, "bold"),
        pt([0.9, 1.5], "variable", "CM"),
        vc([3.0, 5.0], [2.4, 4.0], "data", "$F$"),
      ], "sm", "a muleta inclinada; a ponta de apoio está à esquerda"),
      leitura: [
        "ENEM 2022, adaptada: no original, as cinco alternativas são desenhos; aqui você mesmo monta o diagrama (gabarito oficial: E).",
        "Pense em três perguntas: onde age o peso? Onde o chão toca a muleta? Para que lado a ponta tende a escorregar?",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\vec P: \\text{ no CM, vertical para baixo}", "none", "a Terra puxa o corpo inteiro; o CM resume isso"],
          ["\\vec N: \\text{ na ponta, vertical para cima}", "none", "o chão empurra perpendicular à superfície"],
          ["F_x \\text{ empurra a ponta para a esquerda} \\Rightarrow \\vec f_e \\text{ para a direita}", "implies", "atrito contra a tendência de escorregar", "intermediate"],
          ["\\sum F_x = 0: f_e = F\\sin\\theta;\\quad \\sum F_y = 0: N = P + F\\cos\\theta", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O peso age no centro de massa, não na ponta. O chão faz duas forças na ponta: a normal, para cima, e o atrito estático. A força $F$ está inclinada e sua componente horizontal empurra a ponta para a esquerda; o atrito aponta para a direita e a equilibra. Na vertical, a normal sustenta o peso mais a componente vertical de $F$.", ["q3-d"]],
      ],
      resposta: { latex: "\\vec P \\text{ no CM};\\; \\vec N \\uparrow \\text{ e } \\vec f_e \\rightarrow \\text{ na ponta}", text: "alternativa E no original" },
      macete: ["cada força no seu ponto", "Peso: no centro de massa. Normal e atrito: no ponto de contato. O atrito aponta contra o lado para onde a superfície escorregaria."],
      fecho: ["O peso no CM, normal e atrito na ponta, atrito para a direita: é o desenho da alternativa E.", "Macete: quem faz a força e onde ela toca — o peso é o único que não precisa de contato."],
      notas: "Adaptada: no original as alternativas são diagramas; o gabarito oficial é E (P no CM para baixo, N para cima na ponta, atrito para a direita).",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2023 · questão 114 (adaptada)", titulo: "Quando não é equilíbrio: a carga no caminhão",
      enunciado: [
        "Uma carga de $200\\,\\text{kg}$ está sobre a carroceria de um caminhão, presa por duas cordas ideais: a corda 1 a liga à parte de trás e a corda 2, à parte da frente; ambas começam sem tensão. Na partida, o caminhão acelera a $3\\,\\text{m/s}^2$; numa frenagem brusca, desacelera a $5\\,\\text{m/s}^2$. Nos dois casos a carga fica na iminência de escorregar. Atrito estático $0{,}2$; $g = 10\\,\\text{m/s}^2$.",
        "Quais as tensões nas cordas 1 e 2 na partida e na frenagem?",
      ],
      leitura: [
        "ENEM 2023 (também na lista de atrito). Aqui ela serve de contraexemplo: a carga está parada em relação ao caminhão, mas acelera em relação ao chão.",
        "Então não vale $\\sum \\vec F = \\vec 0$, e sim $\\sum \\vec F = m\\vec a$. E corda só puxa: em cada situação, uma delas fica frouxa.",
      ],
      resolucao: [
        DER("q4-d", [
          ["f_{\\max} = 0{,}2 \\times 2\\,000 = 400\\,\\text{N}", "none", "iminência", "data"],
          ["\\text{partida: } T_1 = 0;\\; T_2 + 400 = 200 \\times 3 \\Rightarrow T_2 = 200\\,\\text{N}", "none", "precisa de 600 N para a frente", "intermediate"],
          ["\\text{freada: } T_2 = 0;\\; T_1 + 400 = 200 \\times 5 \\Rightarrow T_1 = 600\\,\\text{N}", "none", "precisa de 1 000 N para trás", "intermediate"],
        ]),
      ],
      fala: [
        ["A carga acelera junto com o caminhão, então a resultante não é zero. Na partida, precisa de 600 N para a frente: 400 do atrito e 200 da corda da frente. Na freada, de 1 000 N para trás: 400 do atrito e 600 da corda de trás.", ["q4-d"]],
      ],
      resposta: { latex: "\\text{partida: } T_1 = 0,\\, T_2 = 200;\\;\\; \\text{freada: } T_1 = 600,\\, T_2 = 0", text: "alternativa A" },
      macete: ["equilíbrio = aceleração nula", "\"Parado em cima de algo que acelera\" não é equilíbrio. Antes de escrever $\\sum \\vec F = \\vec 0$, pergunte: a velocidade do corpo, em relação ao chão, é constante?"],
      fecho: ["Partida: 0 e 200 N; freada: 600 N e 0 — alternativa A.", "Macete: confira a aceleração antes de impor equilíbrio."],
      notas: "No original, a posição das cordas está na figura e as alternativas são combinações de valores; o gabarito oficial é A.",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2016 · questão 2", titulo: "A treliça que pode quebrar",
      enunciado: [
        "Uma treliça é formada por três barras leves articuladas que formam um triângulo isósceles $PQR$, de base horizontal $PR = 6{,}0\\,\\text{m}$ e altura $4{,}0\\,\\text{m}$. O vértice $P$ é articulado num apoio fixo e $R$ apoia-se num rolete (só reação vertical). Uma massa $M$ é pendurada no vértice superior $Q$.",
        "As barras suportam no máximo $1{,}5 \\times 10^{4}\\,\\text{N}$ de tração e $5{,}0 \\times 10^{3}\\,\\text{N}$ de compressão. Qual a maior massa $M$? ($g = 10\\,\\text{m/s}^2$)",
      ],
      alternativas: ["$3{,}0 \\times 10^{2}\\,\\text{kg}$", "$4{,}0 \\times 10^{2}\\,\\text{kg}$", "$8{,}0 \\times 10^{2}\\,\\text{kg}$", "$2{,}4 \\times 10^{3}\\,\\text{kg}$", "$4{,}0 \\times 10^{3}\\,\\text{kg}$"],
      figura: DIAG("q5-fig", [-4, 4], [-1.4, 5.2], [
        sg([-3, 0], [0, 4], "ink", "none", "", false, "bold"), sg([0, 4], [3, 0], "ink", "none", "", false, "bold"), sg([-3, 0], [3, 0], "ink", "none", "", false, "bold"),
        pt([-3, 0], "ink", "$P$"), pt([3, 0], "ink", "$R$"), pt([0, 4], "ink", "$Q$"),
        ground([-3.6, -0.3], [-2.4, -0.3]), ground([2.4, -0.3], [3.6, -0.3]),
        vc([0, 4], [0, 2.6], "red", "$Mg$"),
        sg([0, 0], [0, 4], "gray", "none", "4 m", true, "thin"),
      ], "sm", "triângulo 3-4-5: cada barra inclinada mede 5 m"),
      leitura: [
        "ITA 2016. A treliça é um conjunto de pontos materiais: cada nó está em equilíbrio, e as barras só empurram ou puxam ao longo delas.",
        "Comece pelo nó $Q$, onde está a carga; depois vá para $P$ ou $R$ para achar a força na barra de baixo. Repare no triângulo 3-4-5.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{nó } Q: \\; 2C\\cdot\\tfrac{4}{5} = Mg \\Rightarrow C = \\tfrac{5}{8}Mg", "none", "as inclinadas são comprimidas"],
          ["\\text{nó } R: \\; T_{PR} = C\\cdot\\tfrac{3}{5} = \\tfrac{3}{8}Mg", "none", "a base é tracionada"],
          ["\\tfrac{5}{8}M \\cdot 10 \\le 5{,}0 \\times 10^{3} \\Rightarrow M \\le 800\\,\\text{kg}", "none", "limite de compressão", "intermediate"],
          ["\\tfrac{3}{8}M \\cdot 10 \\le 1{,}5 \\times 10^{4} \\Rightarrow M \\le 4\\,000\\,\\text{kg}", "none", "limite de tração (folgado)"],
        ]),
      ],
      fala: [
        ["No nó de cima, as duas barras inclinadas empurram o nó para cima com componentes verticais de quatro quintos: cada uma com cinco oitavos do peso. No rolete, a componente horizontal dessa compressão, três quintos, é equilibrada pela barra de baixo, que fica tracionada com três oitavos do peso. A compressão é o limite mais apertado: 800 kg.", ["q5-d"]],
      ],
      resposta: { latex: "M_{\\max} = 8{,}0 \\times 10^{2}\\,\\text{kg}", text: "alternativa C" },
      macete: ["nó por nó, limite por limite", "Em treliças: equilíbrio em cada nó, força ao longo de cada barra. Calcule todas em função da carga e use o limite mais restritivo. O 3-4-5 dá seno e cosseno de graça: $4/5$ e $3/5$."],
      fecho: ["A compressão limita: 800 kg, alternativa C.", "Macete: cada barra tem o seu limite; vale o menor $M$."],
      pads: [
        pad("q5-r1", "Por que o rolete muda a conta?", "Reações externas da treliça.", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["\\text{rolete: só força vertical} \\Rightarrow H_P = 0", "none", "nada mais empurra na horizontal"],
              ["\\text{vertical: } V_P + V_R = Mg,\\; V_P = V_R = Mg/2", "implies", "simetria"],
              ["\\text{nó } R: \\; C\\cdot\\tfrac{4}{5} = \\tfrac{Mg}{2} \\Rightarrow C = \\tfrac{5}{8}Mg", "therefore", "confere com o nó Q", "result"],
            ]),
          ],
          say: [
            ["O rolete só empurra na vertical. Então a única coisa que impede os pés da treliça de se abrirem é a barra de baixo: por isso ela fica tracionada. E as reações verticais são metade do peso cada, o que confere com o nó de cima.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2010 · questão 6 (adaptada)", titulo: "O quadro pendurado no pino",
      enunciado: [
        "Um quadro quadrado de lado $l$ e massa $m$ é pendurado num pino por uma corda de comprimento $L$, presa aos dois vértices superiores; o quadro fica simétrico, com o lado de cima horizontal. A corda suporta tração máxima $F$ e o atrito no pino é desprezível.",
        "O quadro é feito de um material de coeficiente de dilatação superficial $\\beta$ e é aquecido de $\\Delta T$. Qual o menor comprimento $L$ da corda para que ela não arrebente depois do aquecimento?",
      ],
      figura: DIAG("q6-fig", [-2.4, 2.4], [-3.2, 1.8], [
        sg([-1.6, 0], [0, 1.4], "ink"), sg([0, 1.4], [1.6, 0], "ink"),
        pt([0, 1.4], "ink", "pino"),
        { kind: "rect", from: [-1.6, -3], to: [1.6, 0], ink: "variable", fill: "none", dashed: false, label: "" },
        { kind: "label", at: [1.95, -1.5], text: "$l$", ink: "variable", size: "md", anchor: "center" },
        vc([0, -1.5], [0, -2.7], "red", ""), { kind: "label", at: [0.45, -2.3], text: "$mg$", ink: "red", size: "md", anchor: "center" },
        { kind: "angle", vertex: [0, 1.4], from: [0, 0.4], to: [-0.6, 0.875], radius: 0.7, label: "$\\alpha$", ink: "variable", arrow: false, right: false },
      ], "sm", "cada metade da corda mede L/2"),
      leitura: [
        "ITA 2010, adaptada (resposta aberta; gabarito oficial E). Dois assuntos: o equilíbrio do ponto (o pino) e a dilatação do quadro.",
        "Primeiro ache a tração em função de $l$ e $L$; depois veja que, aquecido, o lado cresce e a corda \"abre\" — a tração aumenta.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\sin\\alpha = \\dfrac{l/2}{L/2} = \\dfrac{l}{L}", "none", "ângulo de cada metade com a vertical"],
          ["2T\\cos\\alpha = mg \\Rightarrow T = \\dfrac{mgL}{2\\sqrt{L^2 - l^2}}", "implies", "equilíbrio vertical do quadro"],
          ["T \\le F \\Rightarrow L^2(4F^2 - m^2g^2) \\ge 4F^2 l^2", "implies", "elevei ao quadrado"],
          ["l' = l\\sqrt{1 + \\beta\\Delta T} \\Rightarrow L_{\\min} = \\dfrac{2Fl\\sqrt{1 + \\beta\\Delta T}}{\\sqrt{4F^2 - m^2g^2}}", "therefore", "a área cresce $(1+\\beta\\Delta T)$, o lado, a raiz", "intermediate"],
        ]),
      ],
      fala: [
        ["Cada metade da corda faz um ângulo alfa com a vertical, com seno igual a $l$ sobre $L$. Na vertical, duas componentes $T\\cos\\alpha$ sustentam o peso. Quanto mais curta a corda, mais aberto o ângulo e maior a tração. Impondo $T \\le F$, sai o comprimento mínimo. Aquecido, o lado do quadro cresce pela raiz de $1 + \\beta\\Delta T$, porque $\\beta$ é superficial.", ["q6-d"]],
      ],
      resposta: { latex: "L_{\\min} = \\dfrac{2Fl\\sqrt{1 + \\beta\\Delta T}}{\\sqrt{4F^2 - m^2g^2}}", text: "E no original" },
      macete: ["confira os limites", "Com $F \\to \\infty$, $L_{\\min} \\to l$: a corda pode ficar quase reta. Com $2F \\to mg$, $L_{\\min} \\to \\infty$: só a corda vertical aguenta. E coeficiente superficial dá o lado com raiz."],
      fecho: [
        "O resultado só existe se $2F > mg$: duas cordas verticais teriam de aguentar pelo menos o peso.",
        "Macete: depois de achar a fórmula, teste os casos extremos — eles pegam erros de sinal e de raiz.",
      ],
      notas: "Adaptada: apresentada como resposta aberta; o gabarito oficial é E, $L = 2Fl\\sqrt{1+\\beta\\Delta T}/\\sqrt{4F^2 - m^2g^2}$.",
      duvidas: [["Por que $\\sqrt{1 + \\beta\\Delta T}$ e não $1 + \\beta\\Delta T$?", "Porque $\\beta$ é o coeficiente superficial: a área vira $A(1 + \\beta\\Delta T)$ e o lado é a raiz da área. Com o linear $\\alpha = \\beta/2$, daria aproximadamente $l(1 + \\alpha\\Delta T)$, o mesmo valor."]],
    }),

    fechamento([
      "força é interação: sempre há quem faz e quem sofre",
      "dois fios simétricos: $T = P/(2\\sin\\theta)$ com $\\theta$ medido da horizontal",
      "peso no CM; normal e atrito no contato",
      "equilíbrio é aceleração nula — confira antes de usar $\\sum \\vec F = \\vec 0$",
      "treliça: nó por nó, e vale o limite mais restritivo",
      "corda curta abre o ângulo e aumenta a tração",
    ], [
      "O roteiro é sempre o mesmo: isolar, desenhar, decompor e anular as somas.",
      "E a pergunta que evita o erro mais comum: a aceleração é mesmo zero?",
    ]),
  ],
  simulator: {
    kind: "knot",
    title: "O nó e os dois fios",
    goal: "Ver as trações crescerem quando os fios ficam quase horizontais.",
    params: [{ key: "P", value: 800 }, { key: "alpha", value: 10 }, { key: "beta", value: 10 }],
    experiments: [
      { id: "e1", title: "O slackline", instruction: "Peso de 800 N, os dois lados a 10°.", params: [{ key: "P", value: 800 }, { key: "alpha", value: 10 }, { key: "beta", value: 10 }], question: "Quanto vale cada tração?", answer: "Cerca de 2 300 N: quase três vezes o peso." },
      { id: "e2", title: "Fita mais frouxa", instruction: "Os dois lados a 30°.", params: [{ key: "P", value: 800 }, { key: "alpha", value: 30 }, { key: "beta", value: 30 }], question: "E agora?", answer: "800 N cada: o peso inteiro em cada lado." },
      { id: "e3", title: "Fios assimétricos", instruction: "Um fio a 20° e o outro a 70°.", params: [{ key: "P", value: 800 }, { key: "alpha", value: 20 }, { key: "beta", value: 70 }], question: "Qual fio carrega mais?", answer: "O mais em pé (70°): ele sustenta a maior parte do peso." },
    ],
    studentQuestions: [{ question: "Dá para esticar o slackline até ficar reto com a atleta em cima?", answer: "Não: com ângulo zero, nenhuma componente vertical sustentaria o peso; a tração teria de ser infinita." }],
  },
};
