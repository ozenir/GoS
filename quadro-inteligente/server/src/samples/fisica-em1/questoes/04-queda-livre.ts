/**
 * Física · 1º ano EM — Questões da Aula 4: queda livre e lançamento vertical.
 * ENEM 2021 (Q100), ENEM 2023 (Q100), ENEM 2011 (Q77), ENEM 2013 (Q87), ITA 2024 (Q2 e Q3).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pad, pt, sg, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_QUEDA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: queda livre e lançamento vertical",
    statement:
      "Seis questões de provas reais sobre queda livre: 1 aquecimento (ENEM 2021), 3 no nível do ENEM (2023, 2011 e 2013) e 2 no nível do ITA (2024).",
    subject: "Física",
    topic: "Queda livre e lançamento vertical — questões de ENEM e ITA",
    subtopics: ["Resistência do ar", "Velocidade e aceleração no ponto mais alto", "Distância proporcional a t²", "Velocidade terminal", "Velocidade de uma sombra", "Coeficiente de restituição"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Usar $h = gt^2/2$, $v^2 = 2gh$ e a simetria do lançamento vertical em questões de prova, e reconhecer quando a resistência do ar muda o resultado (BNCC EM13CNT204).",
    prerequisites: ["Aula 4: queda livre e lançamento vertical", "Aula 3: Torricelli"],
    finalAnswer: "1-B; 2-C; 3-D; 4-B; 5-D ($2\\sqrt{2g(H - 3h/2)}$); 6-C ($\\approx 9{,}3R$).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Dizer que no ponto mais alto a aceleração é zero.",
        why: "Associa \"parado\" a \"sem aceleração\".",
        correction: "No topo $v = 0$, mas a gravidade continua agindo: $a = g$, para baixo. Se $a$ fosse zero, o corpo ficaria parado lá em cima.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que a distância de queda é proporcional ao tempo.",
        why: "Pensa em velocidade constante.",
        correction: "Partindo do repouso, $d = gt^2/2$: o dobro do tempo dá o quádruplo da distância.",
        stepId: "q3b",
      },
      {
        mistake: "Usar a altura do centro geométrico da esfera com cavidade.",
        why: "Esquece que a cavidade desloca o centro de massa.",
        correction: "A cavidade é \"massa negativa\": o centro de massa fica $R/14$ abaixo do centro geométrico.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "Na experiência da régua (ENEM 2011), uma pessoa segurou a régua depois de ela cair $20\\,\\text{cm}$. Qual foi o seu tempo de reação? E se tivesse caído $45\\,\\text{cm}$? ($g = 10\\,\\text{m/s}^2$)",
      data: ["$d = 0{,}20\\,\\text{m}$ e $d = 0{,}45\\,\\text{m}$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "Use $d = gt^2/2$ e isole $t$.",
      answer: "$t = \\sqrt{2d/g}$: $0{,}20\\,\\text{s}$ e $0{,}30\\,\\text{s}$. A distância mais que dobrou (×2,25) para um tempo 1,5 vez maior.",
    },
  },
  steps: [
    abertura("Queda livre", [
      ["tranquila", "ENEM 2021", "por que os corpos caem diferente"],
      ["enem", "ENEM 2023", "velocidade e aceleração no topo"],
      ["enem", "ENEM 2011", "a régua do tempo de reação"],
      ["enem", "ENEM 2013", "o paraquedista"],
      ["ita", "ITA 2024", "a velocidade da sombra"],
      ["ita", "ITA 2024", "esfera com cavidade e restituição"],
    ], [
      "Hoje, as questões da Aula 4. O ENEM adora queda livre conceitual: o que acontece no topo, por que uma pena cai devagar, por que a distância cresce tão depressa.",
      "Três questões são conceituais e uma é de gráfico; as do ITA juntam queda livre com geometria e com colisão.",
      "Lembrete: sem resistência do ar, todo corpo cai com a mesma aceleração $g$, qualquer que seja a massa.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2021 · questão 100", titulo: "Aristóteles e a folha de papel",
      enunciado: [
        "Aristóteles defendia que, soltos da mesma altura, corpos mais pesados chegam antes ao chão. Dois colegas discutem: o colega A solta uma pedra e uma rolha e diz que a mais pesada cai mais rápido. O colega B amassa uma de duas folhas de papel iguais e mostra que a amassada cai mais rápido — embora as duas tenham o mesmo peso.",
        "O aspecto físico comum que explica a diferença de comportamento dos corpos em queda nessa discussão é o(a):",
      ],
      alternativas: ["peso dos corpos", "resistência do ar", "massa dos corpos", "densidade dos corpos", "aceleração da gravidade"],
      leitura: [
        "Aquecimento do ENEM 2021. O colega B fez o experimento decisivo: mesma folha, mesmo peso, mesma massa — e tempos de queda diferentes.",
        "Então peso e massa estão descartados: o que mudou entre a folha lisa e a amassada? A forma — e, com ela, a área que empurra o ar.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{folhas: mesmo peso, mesma massa, tempos diferentes}", "none", "descarta A, C e E"],
          ["\\text{a forma muda a força do ar}", "implies", ""],
          ["\\text{no vácuo, todos cairiam juntos (Galileu)}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["As duas folhas têm o mesmo peso e a mesma massa e estão sob a mesma gravidade, mas caem em tempos diferentes. A única coisa que mudou foi a forma, que muda quanto ar a folha empurra. A causa é a resistência do ar. No vácuo, folha, pedra e rolha cairiam juntas.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{resistência do ar}", text: "alternativa B" },
      macete: ["experimento de controle", "Quando duas situações têm tudo igual menos uma coisa, essa coisa é a causa. O colega B isolou a forma: mesmo peso, resultado diferente."],
      fecho: [
        "Resistência do ar: alternativa B. A densidade parece tentadora, mas a folha amassada tem a mesma massa e quase o mesmo material.",
        "Macete: procure o experimento em que só uma coisa muda — ele entrega a resposta.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2023 · questão 100", titulo: "O ponto mais alto",
      enunciado: [
        "Um professor lança uma esfera verticalmente para cima; ela retorna ao ponto de lançamento alguns segundos depois. Os estudantes analisam as grandezas cinemáticas no instante em que a esfera atinge a altura máxima.",
        "A escolha que corresponde à combinação correta (módulo e sentido da velocidade e da aceleração) é:",
      ],
      alternativas: ["$v = 0$ e $a \\ne 0$ para cima", "$v \\ne 0$ para cima e $a = 0$", "$v = 0$ e $a \\ne 0$ para baixo", "$v \\ne 0$ para cima e $a \\ne 0$ para cima", "$v \\ne 0$ para baixo e $a \\ne 0$ para baixo"],
      leitura: [
        "ENEM 2023. Uma das perguntas conceituais mais clássicas da cinemática.",
        "A velocidade no topo é fácil: a esfera para de subir e vai começar a descer. A pegadinha está na aceleração.",
      ],
      resolucao: [
        DER("q2-d", [
          ["v = v_0 - g\\,t = 0 \\text{ no topo}", "none", "deixa de subir", "intermediate"],
          ["a = -g \\text{ o tempo todo}", "none", "o peso não desliga", "intermediate"],
          ["\\text{se } a = 0 \\text{ no topo, } v \\text{ ficaria } 0 \\text{ e a esfera pararia lá}", "therefore", "absurdo"],
        ]),
      ],
      fala: [
        ["No topo, a velocidade é zero — é o instante em que ela troca de sentido. Mas a aceleração é a da gravidade, o tempo todo, para baixo. Argumento de prova: se a aceleração fosse zero no topo, a velocidade, que é zero, continuaria zero, e a esfera ficaria flutuando lá em cima.", ["q2-d"]],
      ],
      resposta: { latex: "v = 0,\\; a = g \\downarrow", text: "alternativa C" },
      macete: ["v = 0 não é a = 0", "Aceleração é a taxa de variação da velocidade. No topo a velocidade passa de positiva a negativa: está variando, logo $a \\ne 0$."],
      fecho: [
        "Velocidade nula e aceleração para baixo: alternativa C.",
        "Macete: velocidade zero num instante não significa aceleração zero. Pergunte: a velocidade está mudando? Se está, há aceleração.",
      ],
      duvidas: [["E se houver resistência do ar?", "No topo, com $v = 0$, a resistência do ar é nula. A aceleração é exatamente $g$ naquele instante."]],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2011 · questão 77", titulo: "A régua do tempo de reação",
      enunciado: [
        "Para medir o tempo de reação, uma pessoa segura uma régua de 30 cm na vertical, pela extremidade de cima, com o zero embaixo. Outra pessoa deixa os dedos abertos perto do zero, sem tocar. A régua é solta sem aviso e a segunda pessoa a agarra; a distância que a régua caiu indica o tempo de reação.",
        "A distância percorrida pela régua aumenta mais rapidamente que o tempo de reação porque a:",
      ],
      alternativas: [
        "energia mecânica da régua aumenta, o que a faz cair mais rápido",
        "resistência do ar aumenta, o que faz a régua cair com menor velocidade",
        "aceleração de queda da régua varia, o que provoca um movimento acelerado",
        "força peso da régua tem valor constante, o que gera um movimento acelerado",
        "velocidade da régua é constante, o que provoca uma passagem linear de tempo",
      ],
      leitura: [
        "ENEM 2011. Na prova havia uma tabela com as distâncias e os tempos de três pessoas; o importante é o padrão: a distância cresce mais depressa que o tempo.",
        "Duas alternativas se eliminam sozinhas: a energia mecânica não aumenta em queda livre, e a velocidade não é constante. Sobram as que falam de aceleração.",
      ],
      resolucao: [
        DER("q3-d", [
          ["d = \\dfrac{g\\,t^2}{2} = 5\\,t^2", "none", "parte do repouso, $g = 10$"],
          ["t = 0{,}10\\,\\text{s} \\Rightarrow d = 5\\,\\text{cm};\\quad t = 0{,}20\\,\\text{s} \\Rightarrow d = 20\\,\\text{cm}", "implies", "dobrar o tempo quadruplica a distância", "intermediate"],
          ["a = g \\text{ constante, pois o peso é constante}", "therefore", ""],
        ]),
      ],
      fala: [
        ["Partindo do repouso, a distância é $gt^2/2$, que cresce com o quadrado do tempo. Com números: um décimo de segundo, 5 centímetros; dois décimos, 20 centímetros. Isso acontece porque a régua acelera — e acelera de modo constante, porque a força que a puxa, o peso, é constante.", ["q3-d"]],
      ],
      resposta: { latex: "d \\propto t^2", text: "alternativa D" },
      macete: ["do repouso, d ∝ t²", "Em MUV que parte do repouso, as distâncias em tempos iguais e sucessivos seguem 1, 3, 5, 7... (Galileu) e as distâncias acumuladas seguem 1, 4, 9, 16..."],
      fecho: [
        "Alternativa D: peso constante, aceleração constante, distância proporcional a $t^2$. A alternativa C erra ao dizer que a aceleração varia.",
        "Macete de Galileu: a partir do repouso, as distâncias acumuladas são proporcionais a 1, 4, 9, 16 — os quadrados.",
      ],
      notas: "Os números da resolução (5 cm e 20 cm) são exemplos com $g = 10\\,\\text{m/s}^2$; a tabela original da prova trazia os dados de três pessoas.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2013 · questão 87 (adaptada)", titulo: "O paraquedista",
      enunciado: [
        "Num dia sem vento, um paraquedista salta de um avião e cai verticalmente até atingir a velocidade limite. No instante $T_A$ ele abre o paraquedas e sua velocidade diminui; depois de algum tempo, a velocidade fica constante de novo, permitindo um pouso seguro.",
        "Como se comporta a força resultante sobre o paraquedista durante a queda? (A força de resistência do ar cresce com a velocidade.)",
      ],
      alternativas: [
        "para baixo e constante o tempo todo",
        "para baixo e diminuindo até zero; em $T_A$, para cima e intensa; depois diminui até zero de novo",
        "para baixo e crescendo até $T_A$; depois, nula",
        "nula o tempo todo, porque a velocidade fica constante",
        "para cima desde o salto",
      ],
      leitura: [
        "ENEM 2013, adaptado: no original as alternativas são gráficos. A força resultante é o peso, para baixo, menos a resistência do ar, para cima.",
        "Quatro fases: o salto, a velocidade limite, a abertura do paraquedas e a nova velocidade limite. Em cada uma, compare o peso com a força do ar.",
      ],
      resolucao: [
        DER("q4-d", [
          ["F_R = P - F_{\\text{ar}},\\quad F_{\\text{ar}} \\text{ cresce com } v", "none", ""],
          ["\\text{salto: } v = 0 \\Rightarrow F_R = P \\;\\downarrow;\\; v \\text{ cresce} \\Rightarrow F_R \\to 0", "none", "velocidade limite: $F_{\\text{ar}} = P$"],
          ["T_A: \\text{ área enorme} \\Rightarrow F_{\\text{ar}} \\gg P \\Rightarrow F_R \\;\\uparrow \\text{ intensa}", "none", "freia"],
          ["v \\text{ cai} \\Rightarrow F_{\\text{ar}} \\text{ cai} \\Rightarrow F_R \\to 0 \\text{ de novo}", "none", "nova velocidade limite, menor", "intermediate"],
        ]),
      ],
      fala: [
        ["No salto, a velocidade é zero e o ar não faz força: a resultante é o próprio peso. À medida que a velocidade cresce, o ar empurra mais e a resultante diminui, até zerar na velocidade limite. Quando o paraquedas abre, a força do ar fica muito maior que o peso: a resultante aponta para cima e é intensa, e o paraquedista freia. Com a velocidade menor, a força do ar diminui até igualar o peso outra vez.", ["q4-d"]],
      ],
      resposta: { latex: "\\downarrow \\searrow 0 \\;\\Big|\\; T_A\\!: \\uparrow \\searrow 0", text: "alternativa B" },
      macete: ["velocidade constante = resultante nula", "Velocidade limite é exatamente o momento em que a força do ar iguala o peso. Freando, a resultante aponta contra o movimento, mesmo com o corpo ainda descendo."],
      fecho: [
        "Para baixo diminuindo até zero; em $T_A$, para cima e intensa; depois de novo até zero: alternativa B.",
        "Macete: o sentido da resultante é o da aceleração, não o da velocidade. Logo após abrir o paraquedas, ele desce, mas a resultante é para cima.",
      ],
      notas: "Adaptada: no original as alternativas são gráficos de força resultante × tempo; a descrição B corresponde ao gabarito oficial (B). A questão antecipa a 2ª lei de Newton (Aula 7).",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2024 · 1ª fase · questão 2", titulo: "A velocidade da sombra",
      enunciado: [
        "Uma lâmpada pontual presa ao teto, à altura $H$ do chão, se solta e cai em queda livre. Um objeto de altura $h$ ($h < H/2$) está a $2a$ de uma parede vertical, e a lâmpada cai num ponto a $3a$ da parede, do mesmo lado.",
        "Qual é a velocidade da sombra do topo do objeto no instante em que ela começa a ser projetada na parede?",
      ],
      figura: DIAG("q5-fig", [-0.8, 7], [-0.6, 6.2], [
        sg([0, 0], [6.6, 0], "ink"), sg([0, 0], [0, 6], "ink", "none", "", false, "bold"), lbl([0, 6], "parede", "ink", "above", "sm"),
        sg([4, 0], [4, 1.2], "data", "none", "$h$", false, "bold"),
        pt([6, 4.5], "variable", "lâmpada"), sg([6, 4.5], [6, 0], "variable", "end", "", true),
        sg([6, 4.5], [0, 0], "gray", "none", "", true),
        sg([0, -0.35], [4, -0.35], "gray", "both", "$2a$"), sg([0, -0.55], [6, -0.55], "gray", "both", "$3a$"),
      ], "md", "a lâmpada cai; a sombra do topo do objeto sobe pela parede"),
      leitura: [
        "ITA 2024. Uma lâmpada cai, a sombra do objeto se move. É queda livre misturada com semelhança de triângulos.",
        "Enquanto a lâmpada está alta, a sombra do topo do objeto bate no chão antes da parede. Conforme ela desce, a sombra vai se alongando até chegar à base da parede — e então começa a subir por ela.",
      ],
      resolucao: [
        DER("q5-d", [
          ["z = y + (h - y)\\,\\dfrac{3a}{a} = 3h - 2y", "none", "reta lâmpada → topo, prolongada até a parede"],
          ["z = 0 \\iff y = \\dfrac{3h}{2}", "implies", "a sombra chega à base da parede"],
          ["v_z = -2\\,v_y = 2\\,g\\,t", "implies", "a sombra anda o dobro da lâmpada", "intermediate"],
          ["v_{\\text{lâmp}} = \\sqrt{2g\\left(H - \\tfrac{3h}{2}\\right)} \\Rightarrow v_{\\text{sombra}} = 2\\sqrt{2g\\left(H - \\tfrac{3h}{2}\\right)}", "therefore", "Torricelli", "intermediate"],
        ]),
      ],
      fala: [
        ["Com a lâmpada à altura $y$, a reta que passa pela lâmpada e pelo topo do objeto atinge a parede na altura $z = 3h - 2y$: da lâmpada ao objeto a distância horizontal é $a$, e do objeto à parede, $2a$, então o desnível se repete três vezes. A sombra chega à parede quando $z = 0$, ou seja, $y = 3h/2$.", ["q5-d"]],
      ],
      resposta: { latex: "v = 2\\sqrt{2g\\left(H - \\tfrac{3h}{2}\\right)}", text: "alternativa D" },
      macete: ["escreva a posição e derive pelo coeficiente", "Se $z = 3h - 2y$, então a velocidade de $z$ é $-2$ vezes a de $y$. Sombras, imagens e polias: ache a relação linear entre as posições e as velocidades seguem a mesma proporção."],
      fecho: [
        "Como $z = 3h - 2y$, quando a lâmpada desce, a sombra sobe com o dobro da velocidade. A lâmpada caiu $H - 3h/2$, então tem velocidade $\\sqrt{2g(H - 3h/2)}$ pelo Torricelli; a sombra, o dobro. Alternativa D.",
        "Macete: relação linear entre posições vale também para as velocidades — basta olhar o coeficiente.",
      ],
      notas: "O gabarito oficial é D: $2\\sqrt{2g(H - 3h/2)}$. A alternativa E da prova trazia $2\\sqrt{2g(H - h)}$.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2024 · 1ª fase · questão 3", titulo: "A esfera com cavidade",
      enunciado: [
        "Uma esfera maciça e homogênea de raio $R$ tem uma cavidade esférica de raio $R/2$, tangente internamente ao seu ponto mais alto A. O ponto A está a $H = 15R$ acima do ponto S do solo, e A e os centros estão na vertical de S. A esfera é solta do repouso, cai, colide com o solo em S e volta a subir; o coeficiente de restituição é $e = 0{,}80$.",
        "A altura máxima aproximada do centro de massa após a colisão é:",
      ],
      alternativas: ["$7{,}7R$", "$8{,}5R$", "$9{,}3R$", "$10{,}1R$", "$10{,}9R$"],
      figura: DIAG("q6-fig", [-3, 3], [-0.4, 4.6], [
        sg([-2.6, 0], [2.6, 0], "ink"),
        { kind: "circle", center: [0, 2], radius: 2, ink: "data", fill: "none", dashed: false, label: "" },
        { kind: "circle", center: [0, 3], radius: 1, ink: "gray", fill: "none", dashed: true, label: "cavidade" },
        pt([0, 4], "ink", "A"), pt([0, 2], "data", "centro"), pt([0, 1.86], "red", "CM"),
      ], "sm", "a cavidade desloca o centro de massa para baixo"),
      leitura: [
        "Última questão, ITA 2024. Três ideias juntas: centro de massa de um corpo com buraco, queda livre e coeficiente de restituição.",
        "O que sobe e desce é o centro de massa — e ele não está no centro da esfera, porque falta massa na parte de cima.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{cavidade} = \\text{\"massa negativa\" } -\\tfrac{M}{8} \\text{ a } \\tfrac{R}{2} \\text{ acima do centro}", "none", "volume ∝ raio³"],
          ["y_{CM} = \\dfrac{M \\cdot 0 - \\tfrac{M}{8} \\cdot \\tfrac{R}{2}}{M - \\tfrac{M}{8}} = -\\dfrac{R}{14}", "implies", "abaixo do centro", "intermediate"],
          ["\\text{queda do CM: } (14R - \\tfrac{R}{14}) - (R - \\tfrac{R}{14}) = 13R", "none", "centro: de $14R$ até $R$"],
          ["h' = e^2 \\cdot 13R = 0{,}64 \\cdot 13R = 8{,}32R", "implies", "$v' = e\\,v$ e $h \\propto v^2$"],
          ["y_{\\max} = \\tfrac{13R}{14} + 8{,}32R \\approx 9{,}3R", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Truque da massa negativa: a esfera com buraco é uma esfera cheia de massa $M$ mais uma esfera de massa $-M/8$ no lugar do buraco — o raio é a metade, então o volume é um oitavo. O centro de massa fica $R/14$ abaixo do centro. Antes, o centro está a $14R$ do chão; no choque, a $R$. O centro de massa desce $13R$.", ["q6-d"]],
      ],
      resposta: { latex: "y_{\\max} \\approx 9{,}3R", text: "alternativa C" },
      macete: ["e² na altura", "O coeficiente de restituição multiplica a velocidade; como a altura vai com $v^2$, a nova altura é $e^2$ vezes a de queda. E buraco é massa negativa no cálculo do centro de massa."],
      fecho: [
        "A velocidade de volta é 80% da de chegada; como a altura vai com o quadrado da velocidade, o CM sobe 64% de $13R$, ou $8{,}32R$, a partir de $13R/14$. Total: cerca de $9{,}3R$, alternativa C.",
        "Dois macetes: buraco é massa negativa, e a altura depois do quique é $e^2$ vezes a altura de queda.",
      ],
      pads: [
        pad("q6-r1", "Por que a altura depois do quique é e² vezes a de queda?", "Liga o coeficiente de restituição a alturas.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: se o corpo cai de $h$ e volta com $v' = e\\,v$, ele sobe até $e^2 h$."),
            DER("q6-r1-d", [
              ["v^2 = 2gh", "none", "chegada ao chão (Torricelli)"],
              ["v'^2 = 2gh' \\text{ e } v' = e\\,v", "none", "saída do chão"],
              ["h' = \\dfrac{v'^2}{2g} = \\dfrac{e^2 v^2}{2g} = e^2 h", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["O coeficiente de restituição compara a velocidade de saída com a de chegada. Mas a pergunta é sobre alturas.", ["q6-r1-q"]],
            ["Torricelli na descida e na subida: a altura é $v^2/(2g)$ nos dois casos. Como a velocidade foi multiplicada por $e$, a altura fica multiplicada por $e^2$. Com $e = 0{,}8$: 64% da altura.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "sem ar, todos caem juntos; a forma só importa por causa do ar",
      "no topo: $v = 0$, mas $a = g$ para baixo",
      "do repouso: $d = gt^2/2$, distâncias em 1, 4, 9, 16",
      "velocidade limite: força do ar = peso, resultante nula",
      "posições ligadas linearmente: velocidades na mesma proporção",
      "quique: $h' = e^2 h$; buraco = massa negativa",
    ], [
      "Juntando: a queda livre de prova é quase toda conceitual — topo, ar, $t^2$.",
      "E nas do ITA, a queda livre é a parte fácil: o trabalho está na geometria da sombra e no centro de massa da esfera furada.",
    ]),
  ],
  simulator: {
    kind: "projectile",
    title: "Lançamentos das questões",
    goal: "Ver o topo do lançamento vertical e a mangueira da questão como lançamentos.",
    params: [{ key: "v0", value: 10 }, { key: "ang", value: 90 }, { key: "h0", value: 0 }, { key: "g", value: 10 }, { key: "target", value: 0 }],
    experiments: [
      { id: "e1", title: "O ponto mais alto", instruction: "Lance verticalmente a 10 m/s e pause no topo.", params: [{ key: "v0", value: 10 }, { key: "ang", value: 90 }, { key: "h0", value: 0 }, { key: "g", value: 10 }], question: "No topo, quanto valem a velocidade e a aceleração?", answer: "v = 0 e a = 10 m/s² para baixo (questão 2). A altura máxima é 10²/20 = 5 m, atingida em 1 s." },
      { id: "e2", title: "Na Lua", instruction: "Mesmo lançamento com a gravidade da Lua.", params: [{ key: "v0", value: 10 }, { key: "ang", value: 90 }, { key: "h0", value: 0 }, { key: "g", value: 1.6 }], question: "Quanto sobe? Quanto tempo fica no ar?", answer: "h = 100 ÷ 3,2 ≈ 31 m e 2 × 10 ÷ 1,6 = 12,5 s: g 6 vezes menor, altura e tempo 6 vezes maiores." },
      { id: "e3", title: "Uma queda de 45 m", instruction: "Solte do repouso a 45 m de altura (v₀ = 0).", params: [{ key: "v0", value: 0 }, { key: "ang", value: 90 }, { key: "h0", value: 45 }, { key: "g", value: 10 }], question: "Em quanto tempo chega ao chão e com que velocidade?", answer: "t = √(2 · 45/10) = 3 s e v = 30 m/s. Em 1 s caiu 5 m, em 2 s, 20 m: a sequência 1, 4, 9." },
    ],
    studentQuestions: [{ question: "O simulador considera a resistência do ar?", answer: "Não: é queda livre ideal. Por isso todos os corpos caem juntos nele, como no vácuo." }],
  },
};
