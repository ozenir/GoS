/**
 * Física · 1º ano EM — Questões da aula de força elástica e energia potencial elástica.
 * ENEM 2012 (Q50), ENEM 2024 PPL (Q104), ENEM 2019 PPL (Q151), ENEM 2015 (Q70),
 * ITA 2012 (Q3) e ITA 2017 (Q11).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, spring, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_ELASTICA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: força elástica e energia potencial elástica",
    statement:
      "Seis questões de provas reais sobre molas: 1 aquecimento (ENEM 2012), 3 no nível do ENEM (2024 PPL, 2019 PPL e 2015) e 2 no nível do ITA (2012 e 2017).",
    subject: "Física",
    topic: "Força elástica — questões de ENEM e ITA",
    subtopics: ["Conversões de energia elástica", "Constante elástica e comprimento da mola", "Proporcionalidade com potências", "Mesma força × mesma deformação", "Molas em série num elevador", "Cadeia de molas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar a lei de Hooke e a energia potencial elástica em situações de prova, inclusive associações de molas e referenciais acelerados (BNCC EM13CNT101 e EM13CNT204).",
    prerequisites: ["Aula de força elástica e energia potencial elástica", "Aula 10: conservação da energia"],
    finalAnswer: "1-E; 2-B; 3-A ($C_2 = 972\\,C_1$); 4-B (1/2); 5-C; 6-C.",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Achar que encurtar a mola a deixa mais mole.",
        why: "Intuição de que \"menos mola\" é mais fraca.",
        correction: "Uma mola é como pedaços em série: com metade do comprimento, a mesma força deforma só a metade — $k$ dobra.",
        stepId: "q2b",
      },
      {
        mistake: "No elevador acelerado, usar $g$ no lugar de $g + a$.",
        why: "Esquece que, no referencial do elevador, tudo se passa como se a gravidade fosse maior.",
        correction: "Subindo com aceleração $a$, cada mola sustenta $m(g + a)$ por massa abaixo dela.",
        stepId: "q5b",
      },
      {
        mistake: "Achar que todas as molas de uma cadeia esticam igual.",
        why: "Esquece que a de cima segura todas as massas abaixo.",
        correction: "A mola $j$ sustenta as $N - j + 1$ massas abaixo dela: $\\ell_j = \\ell + (N - j + 1)mg/k$.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "Na fórmula do ENEM 2019 PPL, $C = Gd^4/(8D^3N)$, o que acontece com a constante se apenas o diâmetro do fio dobrar? E se apenas o número de espiras dobrar?",
      data: ["$C \\propto d^4$", "$C \\propto 1/N$"],
      hint: "Leia os expoentes.",
      answer: "Fio com o dobro do diâmetro: $C$ fica $2^4 = 16$ vezes maior. Dobro de espiras: $C$ cai à metade — mais espiras, como mais molas em série.",
    },
  },
  steps: [
    abertura("Força elástica", [
      ["tranquila", "ENEM 2012", "o carrinho de corda"],
      ["enem", "ENEM 2024 (PPL)", "a suspensão rebaixada"],
      ["enem", "ENEM 2019 (PPL)", "a fórmula da constante de uma mola"],
      ["enem", "ENEM 2015", "estilingue duro e mole"],
      ["ita", "ITA 2012", "molas em série num elevador"],
      ["ita", "ITA 2017", "a cadeia de N molas"],
    ], [
      "Seis questões sobre molas: conversão de energia, constante elástica, associações e equilíbrio.",
      "Duas delas (o carrinho de corda e o estilingue) também estão na lista de energia; aqui o foco é a mola.",
      "Lembretes: $F = kx$, $E = kx^2/2$, e cada mola sustenta o que está pendurado abaixo dela.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2012 · questão 50", titulo: "O carrinho de corda",
      enunciado: [
        "Nos carrinhos de brinquedo movidos a corda, uma mola é comprimida quando a criança puxa o carrinho para trás; ao ser solto, ele se move enquanto a mola volta à forma inicial.",
        "O processo de conversão de energia desse carrinho também se verifica em:",
      ],
      alternativas: ["um dínamo", "um freio de automóvel", "um motor a combustão", "uma usina hidroelétrica", "uma atiradeira (estilingue)"],
      leitura: ["Aquecimento do ENEM 2012. Qual é a conversão no carrinho?", "Escreva a seta para cada alternativa."],
      resolucao: [
        DER("q1-d", [
          ["\\text{carrinho e estilingue: } E_{\\text{elástica}} \\to E_c", "none", "", "intermediate"],
          ["\\text{dínamo: } E_c \\to \\text{elétrica};\\; \\text{freio: } E_c \\to \\text{térmica}", "none", "as outras"],
        ]),
      ],
      fala: [["A mola deformada guarda energia elástica e a devolve como movimento. O estilingue faz o mesmo com a borracha.", ["q1-d"]]],
      resposta: { latex: "E_{\\text{el}} \\to E_c", text: "alternativa E" },
      macete: ["seta da conversão", "Compare \"de quê → para quê\" em cada alternativa."],
      fecho: ["Alternativa E.", "Macete: a seta da conversão decide."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2024 · PPL · questão 104", titulo: "A suspensão rebaixada",
      enunciado: [
        "A suspensão de um carro funciona como um sistema massa-mola amortecido, com frequência natural $\\omega_0 = \\sqrt{k/m}$. Comparada a um parâmetro fixo $b$: se $\\omega_0 = b$, o carro volta rapidamente à posição sem oscilar; se $\\omega_0 > b$, oscila algumas vezes antes de parar; se $\\omega_0 < b$, volta lentamente sem oscilar. Originalmente, $\\omega_0 = b$. O dono corta as molas pela metade do comprimento e troca rodas e pneus de modo que a massa total não muda.",
        "Como essas mudanças alteram a oscilação?",
      ],
      alternativas: [
        "A constante elástica diminui e o sistema não oscila.",
        "A constante elástica aumenta e o sistema passa a oscilar.",
        "A constante elástica diminui e o sistema volta à posição original lentamente.",
        "A constante elástica diminui e o sistema volta à posição original rapidamente.",
        "A constante elástica aumenta e o sistema volta à posição original lentamente.",
      ],
      leitura: [
        "ENEM 2024, reaplicação. O texto entrega a regra; falta saber o que acontece com $k$ quando a mola é cortada.",
        "Uma mola inteira é como duas metades em série (aula de força elástica).",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{mola inteira} = \\text{duas metades em série}: \\dfrac{1}{k} = \\dfrac{2}{k_{\\text{metade}}} \\Rightarrow k_{\\text{metade}} = 2k", "none", "", "intermediate"],
          ["\\omega_0' = \\sqrt{2k/m} = \\sqrt 2\\,\\omega_0 > b", "implies", "massa igual"],
          ["\\text{passa a oscilar}", "therefore", ""],
        ]),
      ],
      fala: [
        ["Cortar a mola ao meio dobra a constante: a mesma força deforma metade do comprimento, então deforma metade. Com a massa igual, $\\omega_0$ cresce raiz de 2 vezes e passa de $b$: o carro oscila antes de parar — a suspensão fica \"dura e saltitante\".", ["q2-d"]],
      ],
      resposta: { latex: "k' = 2k \\Rightarrow \\omega_0' > b", text: "alternativa B" },
      macete: ["cortar dobra o k", "Mola é uma série de pedacinhos: $k \\propto 1/\\text{comprimento}$. Metade do comprimento, o dobro da rigidez."],
      fecho: ["Alternativa B.", "Macete: cortar a mola ao meio dobra o $k$."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2019 · PPL · questão 151", titulo: "A fórmula da constante de uma mola",
      enunciado: [
        "A constante elástica $C$ de uma mola helicoidal depende do diâmetro médio das espiras $D$, do número de espiras úteis $N$, do diâmetro do fio $d$ e do módulo de cisalhamento do material $G$: $C = \\dfrac{G\\,d^4}{8\\,D^3 N}$. Uma mola $M_1$ é trocada por $M_2$ com $D_2 = D_1/3$, $d_2 = 3d_1$, $N_2 = 9N_1$ e $G_2 = 4G_1$.",
        "Qual é $C_2$ em função de $C_1$?",
      ],
      alternativas: ["$C_2 = 972\\,C_1$", "$C_2 = 108\\,C_1$", "$C_2 = 4\\,C_1$", "$C_2 = \\tfrac{4}{3}\\,C_1$", "$C_2 = \\tfrac{4}{9}\\,C_1$"],
      leitura: [
        "ENEM 2019, reaplicação (prova de Matemática): proporcionalidade com potências.",
        "Faça a razão $C_2/C_1$ e substitua cada fator, respeitando os expoentes.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\dfrac{C_2}{C_1} = \\dfrac{G_2}{G_1}\\left(\\dfrac{d_2}{d_1}\\right)^4 \\left(\\dfrac{D_1}{D_2}\\right)^3 \\dfrac{N_1}{N_2}", "none", "$D$ e $N$ no denominador: invertem"],
          ["= 4 \\cdot 3^4 \\cdot 3^3 \\cdot \\dfrac{1}{9} = 4 \\cdot 81 \\cdot 27 / 9 = 972", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Divido a fórmula de $M_2$ pela de $M_1$. O módulo dá 4; o fio, 3 à quarta, 81; o diâmetro das espiras, que está no denominador, dá 3 ao cubo, 27; as espiras, também no denominador, dão um nono. Produto: 972.", ["q3-d"]],
      ],
      resposta: { latex: "C_2 = 972\\,C_1", text: "alternativa A" },
      macete: ["razão fator a fator", "Em proporcionalidade com potências, monte a razão e trate cada grandeza separadamente; quem está no denominador entra invertido."],
      fecho: ["Alternativa A.", "Macete: razão fator a fator, com os expoentes."],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2015 · questão 70", titulo: "Estilingue duro e mole",
      enunciado: [
        "Um garoto compara dois estilingues: um com borracha \"dura\" e outro com borracha \"mole\", com $k_d = 2\\,k_m$. Ele aplica a mesma força nos dois e lança nas mesmas condições.",
        "Qual a razão $D_d/D_m$ entre os alcances horizontais?",
      ],
      alternativas: ["1/4", "1/2", "1", "2", "4"],
      leitura: [
        "ENEM 2015 (também na lista de energia). O detalhe decisivo: mesma força, não mesma deformação.",
        "Com a mesma força, a borracha mole estica mais.",
      ],
      resolucao: [
        DER("q4-d", [
          ["x = \\dfrac{F}{k} \\Rightarrow E = \\dfrac{kx^2}{2} = \\dfrac{F^2}{2k}", "none", "", "intermediate"],
          ["D \\propto v^2 \\propto E \\propto \\dfrac{1}{k} \\Rightarrow \\dfrac{D_d}{D_m} = \\dfrac{k_m}{k_d} = \\dfrac12", "therefore", ""],
        ]),
      ],
      fala: [
        ["Com a mesma força, a deformação é $F/k$ e a energia guardada é $F^2/(2k)$: a borracha mole guarda o dobro. A energia vira $v^2$, e o alcance é proporcional a $v^2$. A dura alcança a metade.", ["q4-d"]],
      ],
      resposta: { latex: "D_d/D_m = 1/2", text: "alternativa B" },
      macete: ["F²/2k × kx²/2", "Mesma força: energia $F^2/(2k)$, ganha a mola mole. Mesma deformação: $kx^2/2$, ganha a dura."],
      fecho: ["Alternativa B.", "Macete: veja o que é mantido — força ou deformação."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2012 · questão 3", titulo: "Molas em série num elevador",
      enunciado: [
        "Um elevador sobe com aceleração constante $a$. Do teto pendem, em série, uma mola de constante $k_1$, um corpo de massa $m_1$, uma mola de constante $k_2$ e um corpo de massa $m_2$. As molas têm comprimento natural $\\ell$. No equilíbrio em relação ao elevador, a mola $k_1$ está distendida de $y$ e a $k_2$, de $x$.",
        "Quanto vale $y - x$?",
      ],
      alternativas: [
        "$\\dfrac{[(k_2 - k_1)m_2 + k_2 m_1](g - a)}{k_1 k_2}$",
        "$\\dfrac{[(k_2 + k_1)m_2 + k_2 m_1](g - a)}{k_1 k_2}$",
        "$\\dfrac{[(k_2 - k_1)m_2 + k_2 m_1](g + a)}{k_1 k_2}$",
        "$\\dfrac{[(k_2 + k_1)m_2 + k_2 m_1](g + a)}{k_1 k_2} - 2\\ell$",
        "$\\dfrac{[(k_2 - k_1)m_2 + k_2 m_1](g + a)}{k_1 k_2} + 2\\ell$",
      ],
      figura: DIAG("q5-fig", [-1.4, 1.6], [-0.4, 6.4], [
        { kind: "support", from: [-1, 6], to: [1, 6], ink: "ink", side: "above" },
        spring([0, 6], [0, 4.4], 7, "ink", "$k_1$"), { kind: "body", shape: "block", at: [0, 4.1], size: 0.5, ink: "data", label: "$m_1$" },
        spring([0, 3.85], [0, 2.2], 7, "ink", "$k_2$"), { kind: "body", shape: "block", at: [0, 1.9], size: 0.5, ink: "variable", label: "$m_2$" },
      ], "sm", "teto, k₁, m₁, k₂, m₂"),
      leitura: [
        "ITA 2012. Elevador subindo acelerado: no referencial dele, é como se a gravidade valesse $g + a$.",
        "Cada mola sustenta tudo o que está abaixo dela. As alternativas com $\\ell$ são distração: comprimento natural não entra em distensões.",
      ],
      resolucao: [
        DER("q5-d", [
          ["k_2 x = m_2 (g + a)", "none", "$k_2$ segura só $m_2$"],
          ["k_1 y = (m_1 + m_2)(g + a)", "none", "$k_1$ segura as duas"],
          ["y - x = (g + a)\\left[\\dfrac{m_1 + m_2}{k_1} - \\dfrac{m_2}{k_2}\\right] = \\dfrac{[k_2 m_1 + (k_2 - k_1)m_2](g + a)}{k_1 k_2}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A mola de baixo sustenta só $m_2$, com gravidade efetiva $g + a$; a de cima sustenta as duas massas. Escrevo as distensões, subtraio e coloco tudo sobre $k_1 k_2$.", ["q5-d"]],
      ],
      resposta: { latex: "y - x = \\dfrac{[k_2 m_1 + (k_2 - k_1)m_2](g + a)}{k_1 k_2}", text: "alternativa C" },
      macete: ["gravidade efetiva", "Num elevador com aceleração $a$ para cima, troque $g$ por $g + a$ em todo o problema de equilíbrio; para baixo, $g - a$."],
      fecho: ["Alternativa C. As alternativas A e B usam $g - a$, que seria o elevador acelerando para baixo.", "Macete: gravidade efetiva $g \\pm a$ e cada mola segura o que está abaixo dela."],
      pads: [
        pad("q5-r1", "Por que g + a?", "Justifica a gravidade efetiva pela 2ª lei.", {
          anchor: "q5-d",
          elements: [
            T("q5-r1-q", "Do chão: $m_2$ sobe com aceleração $a$ junto com o elevador."),
            DER("q5-r1-d", [
              ["k_2 x - m_2 g = m_2 a", "none", "2ª lei, para cima positivo"],
              ["k_2 x = m_2 (g + a)", "therefore", "como se a gravidade fosse $g + a$", "result"],
            ]),
          ],
          say: [
            ["Vista do chão, a massa não está em equilíbrio: acelera para cima com o elevador.", ["q5-r1-q"]],
            ["A mola precisa sustentar o peso e ainda dar a aceleração: $k_2 x = m_2(g + a)$. É o mesmo que um equilíbrio com gravidade $g + a$.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2017 · questão 11", titulo: "A cadeia de N molas",
      enunciado: [
        "$N$ molas ideais, de comprimento natural $\\ell$ e constante $k$, formam uma cadeia vertical; abaixo de cada mola está presa uma partícula de massa $m$. A cadeia está pendurada pela mola 1 e em equilíbrio.",
        "Qual afirmação sobre os comprimentos das molas é correta?",
      ],
      alternativas: [
        "mola 1: $\\ell + (N - 1)mg/k$",
        "mola 2: $\\ell + Nmg/k$",
        "mola 3: $\\ell + (N - 2)mg/k$",
        "mola $N - 1$: $\\ell + mg/k$",
        "mola $N$: $\\ell$",
      ],
      leitura: [
        "ITA 2017. Cadeia: mola, massa, mola, massa... de cima para baixo.",
        "Teste cada alternativa com a regra: a mola $j$ sustenta as massas $j, j+1, \\dots, N$.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{mola } j \\text{ sustenta } N - j + 1 \\text{ massas}", "none", ""],
          ["\\ell_j = \\ell + (N - j + 1)\\dfrac{mg}{k}", "implies", "", "intermediate"],
          ["j = 3:\\; \\ell + (N - 2)\\dfrac{mg}{k} \\;\\checkmark", "therefore", "as outras falham por uma massa"],
        ]),
      ],
      fala: [
        ["A mola 1 segura todas as $N$ massas; a 2, $N - 1$; a 3, $N - 2$. Então a mola 3 mede $\\ell + (N-2)mg/k$ — alternativa C. As outras erram por uma massa: a mola $N$, por exemplo, ainda segura a última partícula e não fica no comprimento natural.", ["q6-d"]],
      ],
      resposta: { latex: "\\ell_3 = \\ell + (N - 2)\\dfrac{mg}{k}", text: "alternativa C" },
      macete: ["conte as massas abaixo", "Em colunas penduradas, a tração (e a deformação) de cada elemento vem do peso de tudo abaixo dele. Teste com $j = 1$ e $j = N$ para não errar por um."],
      fecho: ["Alternativa C.", "Macete: conte as massas abaixo de cada mola — e confira os extremos."],
    }),

    fechamento([
      "energia elástica → cinética: carrinho de corda, estilingue",
      "cortar a mola ao meio dobra o $k$",
      "proporcionalidade com potências: razão fator a fator",
      "mesma força: $E = F^2/(2k)$; mesma deformação: $E = kx^2/2$",
      "elevador: gravidade efetiva $g \\pm a$",
      "cada mola sustenta o que está abaixo dela",
    ], [
      "Juntando: Hooke e a energia elástica, com atenção ao que é mantido constante.",
      "No ITA, a mola veio com elevador acelerado e com cadeias — e a regra \"cada mola segura o que está abaixo\" resolveu as duas.",
    ]),
  ],
  simulator: {
    kind: "spring",
    title: "Molas das questões",
    goal: "Comparar molas e deformações no lançador.",
    params: [{ key: "k", value: 400 }, { key: "x", value: 10 }, { key: "m", value: 0.5 }],
    experiments: [
      { id: "e1", title: "Mola cortada ao meio", instruction: "Compare k = 400 N/m com k = 800 N/m (a mesma mola cortada ao meio), comprimindo 10 cm.", params: [{ key: "k", value: 800 }, { key: "x", value: 10 }, { key: "m", value: 0.5 }], question: "A velocidade de lançamento dobra?", answer: "Não: cresce √2 vezes (2,8 → 4,0 m/s). A energia dobra." },
      { id: "e2", title: "Mesma força", instruction: "Com F = 40 N: k = 400 N/m comprime 10 cm; k = 200 N/m comprime 20 cm.", params: [{ key: "k", value: 200 }, { key: "x", value: 20 }, { key: "m", value: 0.5 }], question: "Qual guarda mais energia?", answer: "A mole: 4,0 J contra 2,0 J. É o estilingue do ENEM 2015." },
      { id: "e3", title: "Bloco mais pesado", instruction: "Volte a k = 400 N/m e 10 cm, com bloco de 2,0 kg.", params: [{ key: "k", value: 400 }, { key: "x", value: 10 }, { key: "m", value: 2 }], question: "O que muda?", answer: "A energia é a mesma (2,0 J), mas a velocidade cai à metade (1,4 m/s): v = x√(k/m)." },
    ],
    studentQuestions: [{ question: "Por que mais espiras deixam a mola mais mole?", answer: "Cada espira deforma um pouco; com mais espiras em série, a deformação total para a mesma força é maior." }],
  },
};
