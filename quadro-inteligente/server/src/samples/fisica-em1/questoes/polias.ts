/**
 * Física · 1º ano EM — Questões da aula de polias e blocos ligados por fios.
 * ENEM 2023 (Q109), ENEM 2016 (Q82 e Q66), ENEM 2021 PPL (Q119), ITA 2011 (Q6) e ITA 2012 (Q7).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, spring, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_POLIAS: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: polias e blocos ligados",
    statement:
      "Seis questões de provas reais sobre polias, transmissão e corpos ligados: 1 aquecimento (ENEM 2023), 3 no nível do ENEM (2016, 2016 e 2021 PPL) e 2 no nível do ITA (2011 e 2012).",
    subject: "Física",
    topic: "Polias e blocos ligados — questões de ENEM e ITA",
    subtopics: ["Polia fixa e móvel", "Talha exponencial", "Engrenagens", "Peso aparente no elevador", "Tração máxima e tempo mínimo", "Ação e reação entre corpos"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Resolver problemas de polias, engrenagens e corpos ligados, contando ramos de corda, usando a 2ª lei em sistemas acelerados e a 3ª lei entre corpos (BNCC EM13CNT204).",
    prerequisites: ["Aula de polias e blocos ligados", "Aula 8: leis de Newton", "Aula 3: MUV"],
    finalAnswer: "1-D (2); 2-B (6 polias); 3-B (2 rpm); 4-A; 5: $t = \\sqrt{2nH/((n-1)g)}$ (B no original); 6-E.",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Achar que a balança de pratos marca menos na Lua.",
        why: "Confunde balança de braços iguais (compara massas) com balança de mola (mede força).",
        correction: "A de braços iguais compara pesos dos dois lados — que mudam na mesma proporção. Ela marca a massa em qualquer lugar.",
        stepId: "q4b",
      },
      {
        mistake: "Acelerar e frear com a mesma intensidade no problema do tempo mínimo.",
        why: "Supõe simetria sem olhar os limites.",
        correction: "Subindo, o limite é a tração máxima ($a = (n-1)g$); freando, é a corda frouxa ($a = g$). As acelerações são diferentes.",
        stepId: "q5b",
      },
      {
        mistake: "Usar só a aceleração do bloco como aceleração relativa ao carrinho.",
        why: "Esquece que o carrinho também acelera, em sentido oposto.",
        correction: "Ação e reação: a mola empurra os dois. Relativa = $a_{\\text{bloco}} + a_{\\text{carrinho}}$.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "No elevador do ENEM 2021, qual seria a leitura da balança de plataforma (calibrada na Terra) se o elevador descesse com aceleração de $2\\,\\text{m/s}^2$? E em queda livre?",
      data: ["massa real $5{,}0\\,\\text{kg}$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "$N = m(g - a)$ quando a aceleração aponta para baixo.",
      answer: "$N = 5(10 - 2) = 40\\,\\text{N}$: marca $4{,}0\\,\\text{kg}$. Em queda livre, $N = 0$: marca zero.",
    },
  },
  steps: [
    abertura("Polias e blocos ligados", [
      ["tranquila", "ENEM 2023", "polia fixa × polia móvel"],
      ["enem", "ENEM 2016", "a polia composta de Arquimedes"],
      ["enem", "ENEM 2016", "as engrenagens do cronômetro"],
      ["enem", "ENEM 2021 (PPL)", "balanças na Lua e no elevador"],
      ["ita", "ITA 2011", "tempo mínimo com corda que pode romper"],
      ["ita", "ITA 2012", "mola entre bloco e carrinho"],
    ], [
      "Seis questões sobre forças transmitidas por cordas, polias, engrenagens e molas.",
      "As três primeiras também aparecem em outras listas (Newton e movimento circular); aqui o foco é a transmissão. As do ITA juntam a 2ª e a 3ª lei com MUV.",
      "Regra de ouro: corda ideal tem a mesma tração em todo o comprimento; conte os ramos.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2023 · questão 109", titulo: "Polia fixa e polia móvel",
      enunciado: [
        "Uma academia troca aparelhos. No tipo 1, a carga $M_1$ é erguida por uma corda que passa por uma polia fixa; no tipo 2, a carga $M_2$ é presa a uma polia móvel, combinada com uma fixa. As cargas sobem com velocidade constante; cordas e polias ideais, sem dissipação.",
        "Para que os usuários façam a mesma força nos dois aparelhos, qual deve ser a razão $M_2/M_1$?",
      ],
      alternativas: ["1/4", "1/2", "1", "2", "4"],
      leitura: [
        "Aquecimento do ENEM 2023 (também na lista de Newton). Velocidade constante: equilíbrio.",
        "Conte quantos ramos de corda seguram cada carga.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{tipo 1: } F = M_1 g;\\quad \\text{tipo 2: } 2F = M_2 g", "none", "um ramo × dois ramos"],
          ["M_2/M_1 = 2", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na polia fixa, um ramo de corda segura a carga: força igual ao peso. Na móvel, dois ramos: cada um com metade. Com a mesma força, o aparelho 2 ergue o dobro.", ["q1-d"]],
      ],
      resposta: { latex: "M_2/M_1 = 2", text: "alternativa D" },
      macete: ["conte os ramos", "A força necessária é o peso dividido pelo número de ramos que sustentam a carga."],
      fecho: ["Razão 2: alternativa D.", "Macete: conte os ramos — a polia fixa não conta."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2016 · questão 82", titulo: "A polia composta de Arquimedes",
      enunciado: [
        "Arquimedes teria movido um navio com uma polia composta: polias móveis associadas a uma fixa, cada móvel dobrando a força transmitida. Suponha um navio de $3\\,000\\,\\text{kg}$ sobre a areia de uma praia horizontal, coeficiente de atrito estático $0{,}8$, e Arquimedes puxando a corda com $400\\,\\text{N}$, paralelamente ao movimento. Cordas e polias ideais, $g = 10\\,\\text{m/s}^2$.",
        "Qual o número mínimo de polias móveis?",
      ],
      alternativas: ["3", "6", "7", "8", "10"],
      leitura: [
        "ENEM 2016 (também na lista de Newton). Duas ideias: atrito estático máximo e talha exponencial.",
        "A força que chega ao navio é $400 \\times 2^n$; ela precisa superar o atrito máximo.",
      ],
      resolucao: [
        DER("q2-d", [
          ["f_{\\max} = 0{,}8 \\times 30\\,000 = 24\\,000\\,\\text{N}", "none", "", "data"],
          ["\\dfrac{24\\,000}{400} = 60 \\Rightarrow 2^n > 60 \\Rightarrow n = 6 \\;(2^6 = 64)", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O navio só começa a se mover quando a força passa de 24 mil newtons. A talha precisa multiplicar os 400 N por mais de 60. A menor potência de 2 acima de 60 é 64: seis polias móveis.", ["q2-d"]],
      ],
      resposta: { latex: "n_{\\min} = 6", text: "alternativa B" },
      macete: ["vantagem 2ⁿ", "Divida a força necessária pela aplicada e procure a menor potência de 2 acima do resultado."],
      fecho: ["Seis polias: alternativa B.", "Macete: razão de forças → potência de 2."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2016 · questão 66", titulo: "As engrenagens do cronômetro",
      enunciado: [
        "Num cronômetro, um motor de $18\\,\\text{rpm}$ gira a engrenagem A, que engrena com B; C está no mesmo eixo de B e engrena com D, em cujo eixo está o ponteiro. Dentes: A = 24, B = 72, C = 36 e D = 108.",
        "A frequência de giro do ponteiro, em rpm, é:",
      ],
      alternativas: ["1", "2", "4", "81", "162"],
      leitura: [
        "ENEM 2016 (também na lista de movimento circular). Engrenagens e polias com correia são o mesmo problema de transmissão.",
        "Em contato (ou na mesma correia): mesma velocidade na borda. No mesmo eixo: mesma frequência.",
      ],
      resolucao: [
        DER("q3-d", [
          ["N_A f_A = N_B f_B \\Rightarrow f_B = \\dfrac{24 \\cdot 18}{72} = 6\\,\\text{rpm} = f_C", "none", ""],
          ["f_D = \\dfrac{36 \\cdot 6}{108} = 2\\,\\text{rpm}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["De A para B, o número de dentes triplica: a frequência cai a um terço, 6 rpm. C, no mesmo eixo, também 6. De C para D, triplica de novo: 2 rpm.", ["q3-d"]],
      ],
      resposta: { latex: "f = 2\\,\\text{rpm}", text: "alternativa B" },
      macete: ["polia = engrenagem", "Na correia ou no engate, $R_1 f_1 = R_2 f_2$ (ou $N_1 f_1 = N_2 f_2$). No mesmo eixo, $f$ igual. Polias grandes giram devagar."],
      fecho: ["2 rpm: alternativa B.", "Macete: transmissão por correia é igual à de engrenagens — muda só raio por número de dentes."],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2021 · PPL · questão 119", titulo: "Balanças na Lua e no elevador",
      enunciado: [
        "A balança A é de braços iguais (compara a amostra com massas-padrão) e a balança B é de plataforma (mede a força da mola). Calibradas na Terra, ambas indicam $5{,}0\\,\\text{kg}$ para certo corpo. Situação 1: na superfície da Lua ($g = 1{,}6\\,\\text{m/s}^2$), A indica $m_1$ e B indica $m_2$. Situação 2: num elevador que sobe com aceleração constante de $2\\,\\text{m/s}^2$, perto da superfície da Terra, A indica $m_3$ e B indica $m_4$.",
        "Quais resultados são esperados nas situações 1 e 2, respectivamente?",
      ],
      alternativas: [
        "$m_1 = 5{,}0\\,\\text{kg}$ e $m_2 < 5{,}0\\,\\text{kg}$; $m_3 = 5{,}0\\,\\text{kg}$ e $m_4 > 5{,}0\\,\\text{kg}$",
        "$m_1 = m_2 = 5{,}0\\,\\text{kg}$; $m_3 = m_4 = 5{,}0\\,\\text{kg}$",
        "$m_1 < 5{,}0\\,\\text{kg}$ e $m_2 < 5{,}0\\,\\text{kg}$; $m_3 = m_4 = 5{,}0\\,\\text{kg}$",
        "$m_1 = m_2 = 5{,}0\\,\\text{kg}$; $m_3 < 5{,}0\\,\\text{kg}$ e $m_4 < 5{,}0\\,\\text{kg}$",
        "$m_1 < 5{,}0\\,\\text{kg}$ e $m_2 = 5{,}0\\,\\text{kg}$; $m_3 > 5{,}0\\,\\text{kg}$ e $m_4 = 5{,}0\\,\\text{kg}$",
      ],
      leitura: [
        "ENEM 2021, reaplicação. Duas balanças que medem coisas diferentes: uma compara, a outra mede força.",
        "A de plataforma foi calibrada para dividir a força por $10\\,\\text{m/s}^2$. Pergunte: qual força a plataforma faz em cada situação?",
      ],
      resolucao: [
        DER("q4-d", [
          ["A: \\; m_{\\text{corpo}}\\,g' = m_{\\text{padrão}}\\,g' \\Rightarrow \\text{sempre } 5{,}0\\,\\text{kg}", "none", "$g'$ age nos dois pratos", "intermediate"],
          ["B, Lua: N = 5 \\times 1{,}6 = 8\\,\\text{N} \\Rightarrow \\text{marca } 0{,}8\\,\\text{kg} < 5", "none", ""],
          ["B, elevador: N - mg = ma \\Rightarrow N = 5 \\times 12 = 60\\,\\text{N} \\Rightarrow \\text{marca } 6{,}0\\,\\text{kg} > 5", "none", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A balança de braços iguais compara: a gravidade age igual nos dois pratos, então ela marca 5 kg na Lua e no elevador. A de plataforma mede a normal e divide por 10. Na Lua, a normal é 8 N: marca menos. No elevador subindo acelerado, a normal precisa ser maior que o peso: 60 N, marca 6 kg.", ["q4-d"]],
      ],
      resposta: { latex: "m_1 = m_3 = 5;\\; m_2 < 5;\\; m_4 > 5", text: "alternativa A" },
      macete: ["balança de mola mede a normal", "Elevador acelerando para cima: $N = m(g + a)$; para baixo: $N = m(g - a)$. A balança de pratos é imune a isso: compara dois pesos sob a mesma aceleração."],
      fecho: ["Alternativa A.", "Macete: \"peso aparente\" é a normal; balança de pratos compara massas."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2011 · questão 6 (adaptada)", titulo: "Tempo mínimo com corda que pode romper",
      enunciado: [
        "Um corpo de massa $M$, inicialmente em repouso, é erguido por uma corda de massa desprezível até uma altura $H$, onde fica novamente em repouso. A corda suporta tração máxima $nMg$, com $n > 1$.",
        "Qual o menor tempo possível para essa operação?",
      ],
      leitura: [
        "ITA 2011, adaptada (as alternativas do original estão ilegíveis na fonte consultada; gabarito B). Para ir mais rápido, acelere ao máximo e freie ao máximo.",
        "Atenção às duas restrições diferentes: na subida acelerada, a corda não pode passar de $nMg$; na frenagem, a corda não pode empurrar — no máximo fica frouxa.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{acelerando: } nMg - Mg = Ma_1 \\Rightarrow a_1 = (n - 1)g", "none", "tração máxima"],
          ["\\text{freando: } T = 0 \\Rightarrow a_2 = g", "none", "corda frouxa: só o peso freia"],
          ["\\dfrac{v^2}{2a_1} + \\dfrac{v^2}{2g} = H \\Rightarrow v^2 = \\dfrac{2(n-1)gH}{n}", "implies", "Torricelli nos dois trechos"],
          ["t = \\dfrac{v}{a_1} + \\dfrac{v}{g} = \\dfrac{n\\,v}{(n-1)g} = \\sqrt{\\dfrac{2nH}{(n-1)g}}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Estratégia de tempo mínimo: acelerar o máximo possível e depois frear o máximo possível. Subindo, a tração máxima dá aceleração $(n-1)g$. Freando, a corda pode no máximo afrouxar: o corpo sobe só com o peso freando, aceleração $g$. Torricelli nos dois trechos dá a velocidade máxima, e somando os tempos sai o resultado.", ["q5-d"]],
      ],
      resposta: { latex: "t_{\\min} = \\sqrt{\\dfrac{2nH}{(n-1)\\,g}}", text: "B no original" },
      macete: ["acelera no limite, freia no limite", "Problemas de tempo mínimo: duas fases de MUV com as acelerações máximas permitidas. E corda não empurra: a frenagem máxima com corda é $g$."],
      fecho: [
        "Confere nos extremos: com $n$ enorme, $t \\to \\sqrt{2H/g}$ — o tempo de subir freando só com a gravidade. Com $n \\to 1$, o tempo vai a infinito: a corda mal consegue sustentar o corpo.",
        "Macete: limite de cada fase e Torricelli. E sempre teste os casos extremos.",
      ],
      notas: "Adaptada: as alternativas do original aparecem corrompidas na fonte consultada; o gabarito oficial é B, $\\sqrt{2nH/((n-1)g)}$.",
      pads: [
        pad("q5-r1", "Por que a soma dos tempos dá essa raiz?", "Álgebra final da questão.", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["\\dfrac{1}{(n-1)g} + \\dfrac{1}{g} = \\dfrac{1 + (n-1)}{(n-1)g} = \\dfrac{n}{(n-1)g}", "none", ""],
              ["t = v \\cdot \\dfrac{n}{(n-1)g} = \\sqrt{\\dfrac{2(n-1)gH}{n}} \\cdot \\dfrac{n}{(n-1)g}", "implies", ""],
              ["t = \\sqrt{\\dfrac{2(n-1)gH\\,n^2}{n\\,(n-1)^2 g^2}} = \\sqrt{\\dfrac{2nH}{(n-1)g}}", "therefore", "pus tudo dentro da raiz", "result"],
            ]),
          ],
          say: [
            ["Somando os inversos das acelerações, sai $n/((n-1)g)$. Multiplico pela velocidade e coloco tudo dentro da raiz: um $n$ e um $(n-1)$ se cancelam, e um $g$ também.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2012 · questão 7", titulo: "A mola entre o bloco e o carrinho",
      enunciado: [
        "Um carrinho de massa $M$ está em repouso. Dentro dele, uma mola de constante $k$, comprimida de $x$, tem uma extremidade presa ao carrinho e a outra a um bloco de massa $m$. O sistema é liberado; não há atrito.",
        "Qual a aceleração inicial do bloco em relação ao carrinho?",
      ],
      alternativas: ["$kx/m$", "$kx/M$", "$kx/(m + M)$", "$kx(M - m)/(mM)$", "$kx(M + m)/(mM)$"],
      figura: DIAG("q6-fig", [-0.4, 8.4], [-0.6, 2.6], [
        { kind: "rect", from: [0, 0], to: [8, 2.2], ink: "ink", fill: "none", dashed: false, label: "carrinho $M$" },
        spring([0, 0.8], [4, 0.8], 8, "ink", "$k$"), { kind: "body", shape: "block", at: [4.5, 0.8], size: 1, ink: "data", label: "$m$" },
        vc([5.2, 1.6], [6.6, 1.6], "data", "$kx$"), vc([0.4, 1.6], [-0.3, 1.6], "variable", ""),
      ], "sm", "a mola empurra o bloco e o carrinho"),
      leitura: [
        "ITA 2012. A mola é uma força interna: empurra o bloco para um lado e o carrinho para o outro, com a mesma intensidade $kx$ (3ª lei).",
        "\"Em relação ao carrinho\": é a aceleração que um observador dentro do carrinho mede — e o carrinho também acelera.",
      ],
      resolucao: [
        DER("q6-d", [
          ["a_{\\text{bloco}} = \\dfrac{kx}{m} \\;(\\to),\\quad a_{\\text{carrinho}} = \\dfrac{kx}{M} \\;(\\leftarrow)", "none", "mesma força, sentidos opostos"],
          ["a_{\\text{rel}} = \\dfrac{kx}{m} + \\dfrac{kx}{M} = \\dfrac{kx(M + m)}{mM}", "therefore", "sentidos opostos: somam", "intermediate"],
        ]),
      ],
      fala: [
        ["A mola empurra o bloco com $kx$ e o carrinho com $kx$, ao contrário. Cada um acelera com sua massa. Como as acelerações têm sentidos opostos, a aceleração relativa é a soma.", ["q6-d"]],
      ],
      resposta: { latex: "a_{\\text{rel}} = \\dfrac{kx(M + m)}{mM}", text: "alternativa E" },
      macete: ["relativo = diferença de vetores", "Aceleração relativa é $\\vec a_1 - \\vec a_2$; em sentidos opostos, os módulos se somam. Confira: com $M \\to \\infty$ (carrinho preso), sobra $kx/m$."],
      fecho: ["Alternativa E — e com o carrinho muito pesado ela vira $kx/m$, como esperado.", "Macete: 3ª lei para as forças, diferença de vetores para o relativo, e teste um caso extremo."],
    }),

    fechamento([
      "corda ideal: mesma tração; conte os ramos",
      "talha exponencial: vantagem $2^n$",
      "engrenagem/correia: $R f$ igual; mesmo eixo: $f$ igual",
      "balança de mola mede a normal: $N = m(g \\pm a)$",
      "tempo mínimo: acelera e freia no limite (corda não empurra)",
      "força interna: ação e reação; aceleração relativa = diferença de vetores",
    ], [
      "Juntando: polias e engrenagens transmitem força e movimento com regras simples.",
      "E nos sistemas acelerados, a 2ª e a 3ª lei, com MUV, resolvem do ENEM ao ITA.",
    ]),
  ],
  simulator: {
    kind: "pulleys",
    title: "A talha de Arquimedes",
    goal: "Ver a força cair pela metade a cada polia móvel.",
    params: [{ key: "n", value: 4 }, { key: "m", value: 200 }, { key: "h", value: 1 }, { key: "g", value: 10 }],
    experiments: [
      { id: "e1", title: "Quatro polias", instruction: "Carga de 200 kg com 4 polias móveis.", params: [{ key: "n", value: 4 }, { key: "m", value: 200 }, { key: "h", value: 1 }, { key: "g", value: 10 }], question: "Que força é preciso fazer?", answer: "2 000/16 = 125 N, puxando 16 m de corda para subir 1 m." },
      { id: "e2", title: "Uma polia móvel", instruction: "A mesma carga com uma polia móvel.", params: [{ key: "n", value: 1 }, { key: "m", value: 200 }, { key: "h", value: 1 }, { key: "g", value: 10 }], question: "E agora?", answer: "1 000 N e 2 m de corda — o caso da academia (dois ramos)." },
      { id: "e3", title: "Na Lua", instruction: "Duas polias móveis, carga de 200 kg, na Lua.", params: [{ key: "n", value: 2 }, { key: "m", value: 200 }, { key: "h", value: 1 }, { key: "g", value: 1.6 }], question: "Quanto de força?", answer: "200 × 1,6 / 4 = 80 N: a massa é a mesma, o peso é menor." },
    ],
    studentQuestions: [{ question: "A talha pode ter infinitas polias?", answer: "Em teoria; na prática, cada polia tem massa e atrito, e a corda puxada cresce como 2ⁿ." }],
  },
};
