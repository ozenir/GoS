/**
 * Física · 1º ano EM — Polias e blocos ligados por fios.
 * Polia ideal, tração ao longo do fio, sistemas de blocos, polias fixas e
 * móveis, talhas e conservação do trabalho.
 * BNCC: EM13CNT204 e EM13CNT101.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, ground, lbl, LIST, NOTE, pad, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_POLIAS: LessonContentInput = {
  plan: {
    title: "Polias e blocos ligados por fios",
    statement:
      "Um bloco A de $6{,}0\\,\\text{kg}$, sobre uma mesa horizontal sem atrito, está ligado por um fio ideal, que passa por uma polia fixa ideal na borda da mesa, a um bloco B de $2{,}0\\,\\text{kg}$ pendurado. (a) Qual a aceleração do sistema? (b) Qual a tração no fio? (c) Num outro arranjo, um operário ergue com velocidade constante uma carga de $80\\,\\text{kg}$ usando uma polia fixa e duas polias móveis, cada uma dividindo a força por 2. Que força ele faz e quanto de corda precisa puxar para a carga subir $1{,}5\\,\\text{m}$? Use $g = 10\\,\\text{m/s}^2$.",
    subject: "Física",
    topic: "Dinâmica — polias e blocos ligados por fios",
    subtopics: ["Fio e polia ideais", "Tração", "Sistemas de blocos", "Polia fixa e polia móvel", "Talhas", "Vantagem mecânica e trabalho"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar a 2ª lei de Newton a blocos ligados por fios e polias ideais e explicar por que polias móveis reduzem a força sem economizar trabalho (BNCC EM13CNT204 e EM13CNT101).",
    prerequisites: ["Aula 8: leis de Newton", "Aula 12: trabalho"],
    finalAnswer: "(a) $a = 2{,}5\\,\\text{m/s}^2$; (b) $T = 15\\,\\text{N}$; (c) $F = 200\\,\\text{N}$ e $6{,}0\\,\\text{m}$ de corda (trabalho $1\\,200\\,\\text{J} = mgh$).",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que a tração no fio é igual ao peso de B (20 N).",
        why: "Esquece que B está acelerando para baixo.",
        correction: "Se B acelera para baixo, o peso é maior que a tração: $T = m_B(g - a) = 15\\,\\text{N}$.",
        stepId: "s4",
      },
      {
        mistake: "Usar só a massa de A para calcular a aceleração.",
        why: "Esquece que a força que move o sistema (peso de B) precisa acelerar as duas massas.",
        correction: "Sistema: $P_B = (m_A + m_B)\\,a$.",
        stepId: "s4",
      },
      {
        mistake: "Pensar que a polia móvel diminui o trabalho necessário.",
        why: "Confunde força com energia.",
        correction: "A força cai pela metade a cada polia móvel, mas a corda puxada dobra: $F \\cdot d = mgh$ não muda.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Repita os itens (a) e (b) supondo que haja atrito entre A e a mesa, com coeficiente cinético $0{,}20$.",
      data: ["$m_A = 6{,}0\\,\\text{kg}$, $m_B = 2{,}0\\,\\text{kg}$", "$\\mu_c = 0{,}20$"],
      hint: "O atrito em A vale $\\mu m_A g$ e se opõe ao movimento.",
      answer: "$f = 12\\,\\text{N}$; $a = (20 - 12)/8 = 1{,}0\\,\\text{m/s}^2$; $T = m_B(g - a) = 18\\,\\text{N}$ (confere: $T - 12 = 6 \\times 1$).",
    },
  },
  steps: [
    step("s1", "introduction", "Blocos, fios e polias", "Apresentar o sistema e o que é um fio e uma polia ideais.", [
      T("s1-t", "Polias e blocos ligados por fios", "title"),
      DIAG("s1-fig", [-0.5, 9], [-4.6, 2.6], [
        ground([-0.3, 0], [6.6, 0], "below"),
        sg([6.6, 0], [6.6, -4.4], "ink"),
        { kind: "body", shape: "block", at: [2.5, 0.55], size: 1.1, ink: "data", label: "A · 6 kg" },
        { kind: "circle", center: [6.9, 0.3], radius: 0.35, ink: "ink", fill: "none", dashed: false, label: "" },
        sg([3.1, 0.65], [6.9, 0.65], "ink"), sg([7.25, 0.3], [7.25, -2.2], "ink"),
        { kind: "body", shape: "block", at: [7.25, -2.7], size: 0.9, ink: "variable", label: "B · 2 kg" },
        vc([4.2, 1.6], [5.6, 1.6], "intermediate", "$\\vec a$"), vc([8.2, -1.6], [8.2, -3], "intermediate", "$\\vec a$"),
      ], "lg", "A desliza sobre a mesa; B desce"),
      LIST("s1-l", ["fio ideal: massa desprezível e não estica — mesma tração em todo o fio e mesma aceleração nas pontas", "polia ideal: massa e atrito desprezíveis — só muda a direção do fio, sem mudar a tração"], "arrow", "ink"),
    ], [
      ["Hoje: polias e corpos ligados por fios — o caminho das forças quando elas passam por cordas.", ["s1-t"]],
      ["Na mesa, o bloco A; pendurado, o B; um fio passa pela polia e liga os dois. Sem atrito, o peso de B puxa o conjunto: A desliza, B desce, juntos.", ["s1-fig"]],
      ["Duas idealizações tornam tudo simples. Fio ideal: não tem massa e não estica — a tração é a mesma em todo ele, e os blocos têm a mesma aceleração em módulo. Polia ideal: só muda a direção do fio, sem mudar a tração.", ["s1-l"]],
    ]),
    step("s2", "concepts", "Isolando os corpos", "Desenhar as forças em cada bloco.", [
      ROW("s2-row",
        [DIAG("s2-a", [-2.2, 2.6], [-2, 2], [
          { kind: "body", shape: "block", at: [0, 0], size: 1.2, ink: "data", label: "A" },
          vc([0.6, 0], [2.2, 0], "intermediate", "$T$"), vc([0, -0.6], [0, -1.9], "red", "$P_A$"), vc([0, 0.6], [0, 1.9], "green", "$N$"),
        ], "sm", "bloco A")],
        [DIAG("s2-b", [-2, 2], [-2.2, 2], [
          { kind: "body", shape: "block", at: [0, 0], size: 1.1, ink: "variable", label: "B" },
          vc([0, 0.55], [0, 1.7], "intermediate", "$T$"), vc([0, -0.55], [0, -2.1], "red", "$P_B$"),
        ], "sm", "bloco B")],
      ),
      DER("s2-d", [
        ["A: \\; T = m_A\\,a", "none", "$N$ e $P_A$ se anulam"],
        ["B: \\; P_B - T = m_B\\,a", "none", "B desce: o peso vence"],
      ]),
    ], [
      ["O método é o da Aula 8: separar os corpos. Em A agem o peso e a normal, que se anulam, e a tração, para a direita. Em B, o peso para baixo e a tração para cima.", ["s2-row"]],
      ["Escrevo a segunda lei para cada um, no sentido do movimento. Em A, só a tração acelera. Em B, o peso menos a tração. Duas equações, duas incógnitas: $a$ e $T$.", ["s2-d"]],
    ], {
      pads: [
        pad("s2-r1", "Por que a tração é a mesma dos dois lados da polia ideal?", "Justifica a idealização usada em toda a aula.", {
          anchor: "s2-d",
          elements: [
            T("s2-r1-q", "Queremos mostrar: numa polia de massa desprezível e sem atrito, as trações nos dois lados são iguais."),
            DER("s2-r1-d", [
              ["\\text{momento das trações em torno do eixo: } (T_1 - T_2)\\,r", "none", "braço = raio"],
              ["\\text{polia sem massa: não precisa de momento para girar}", "none", "como $F = ma$ com $m = 0$"],
              ["(T_1 - T_2)\\,r = 0 \\Rightarrow T_1 = T_2", "therefore", "", "result"],
            ]),
            T("s2-r1-c", "Pedaço de fio sem massa: o mesmo argumento ($F_R = m\\,a = 0$) mostra que a tração não muda ao longo do fio.", "note", "intermediate"),
          ],
          say: [
            ["Esse \"a tração é a mesma\" merece uma justificativa.", ["s2-r1-q"]],
            ["As duas trações tentam girar a polia em sentidos opostos, cada uma com braço igual ao raio. Se a polia não tem massa, qualquer diferença entre elas a faria girar com aceleração infinita — como uma força resultante num corpo de massa zero. Então a diferença tem de ser zero.", ["s2-r1-d"]],
            ["O mesmo vale para cada pedacinho do fio: sem massa, a resultante nele é zero, e a tração se transmite inteira de uma ponta à outra.", ["s2-r1-c"]],
          ],
        }),
      ],
    }),
    step("s3", "development", "O atalho do sistema", "Tratar os blocos como um só corpo.", [
      EQ("s3-eq", "P_B = (m_A + m_B)\\,a", "ink", "lg"),
      NOTE("s3-n", "tip", "Sistema", "Somando as equações dos blocos, a tração some (é força interna). Sobra: força externa que move o conjunto = massa total × aceleração."),
    ], [
      ["Somando as duas equações, $T$ aparece com sinais opostos e se cancela. Fica: o peso de B acelera a massa total.", ["s3-eq"]],
      ["É o atalho do sistema: as forças internas se cancelam, e para achar a aceleração basta olhar as forças externas e a massa total. Depois, para achar a tração, volta-se a um dos blocos.", ["s3-n"]],
    ]),
    step("s4", "solution", "Itens (a) e (b): aceleração e tração", "Resolver o sistema de blocos.", [
      T("s4-s", "(a) e (b)", "subtitle"),
      DER("s4-d", [
        ["a = \\dfrac{P_B}{m_A + m_B} = \\dfrac{2{,}0 \\times 10}{8{,}0} = 2{,}5\\,\\text{m/s}^2", "none", "sistema", "intermediate"],
        ["T = m_A\\,a = 6{,}0 \\times 2{,}5 = 15\\,\\text{N}", "none", "bloco A", "intermediate"],
        ["\\text{confere em B: } 20 - 15 = 2{,}0 \\times 2{,}5 \\;\\checkmark", "none", ""],
      ]),
      RES("s4-r", "Itens (a) e (b)", "a = 2{,}5\\,\\text{m/s}^2;\\quad T = 15\\,\\text{N}"),
    ], [
      ["O peso de B é 20 newtons e acelera 8 quilos: $2{,}5$ m/s². A tração é o que acelera só o bloco A: 6 vezes $2{,}5$, 15 newtons.", ["s4-s", "s4-d"]],
      ["Repare: a tração, 15 N, é menor que o peso de B, 20 N. Tem de ser, porque B está acelerando para baixo.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "development", "Polia fixa e polia móvel", "Ver como a polia móvel divide a força.", [
      ROW("s5-row",
        [DIAG("s5-f", [-1.4, 1.6], [-3, 1.2], [
          sg([-1.2, 1], [1.4, 1], "ink", "none", "", false, "bold"),
          { kind: "circle", center: [0, 0.4], radius: 0.4, ink: "ink", fill: "none", dashed: false, label: "" },
          sg([-0.4, 0.4], [-0.4, -2], "ink"), sg([0.4, 0.4], [0.4, -1.6], "ink"),
          { kind: "body", shape: "block", at: [-0.4, -2.4], size: 0.6, ink: "data", label: "" },
          vc([0.4, -1.6], [0.4, -2.8], "intermediate", "$F = P$"),
        ], "sm", "fixa: muda a direção")],
        [DIAG("s5-m", [-1.6, 1.8], [-3, 1.2], [
          sg([-1.4, 1], [1.6, 1], "ink", "none", "", false, "bold"),
          { kind: "circle", center: [0, -0.8], radius: 0.4, ink: "variable", fill: "none", dashed: false, label: "" },
          sg([-0.4, -0.8], [-0.4, 1], "ink"), sg([0.4, -0.8], [0.4, 0.2], "ink"),
          vc([0.4, 0.2], [0.4, 0.9], "intermediate", "$F = P/2$"),
          sg([0, -1.2], [0, -1.8], "ink"),
          { kind: "body", shape: "block", at: [0, -2.2], size: 0.6, ink: "data", label: "" },
        ], "sm", "móvel: dois ramos sustentam")],
      ),
      TAB("s5-tab", ["Polias móveis", "Força", "Corda puxada para subir $h$"], [["0", "$P$", "$h$"], ["1", "$P/2$", "$2h$"], ["2", "$P/4$", "$4h$"], ["$n$", "$P/2^n$", "$2^n h$"]], "talha em série (cada móvel divide por 2)", 2),
    ], [
      ["A polia fixa só muda a direção: puxar para baixo é mais cômodo que levantar, mas a força é o peso inteiro. A polia móvel sobe junto com a carga, pendurada em dois ramos da mesma corda: cada ramo segura metade.", ["s5-row"]],
      ["Em série, cada polia móvel divide a força por 2 — mas a corda puxada dobra, porque cada ramo precisa encurtar. Com $n$ polias, a força cai $2^n$ vezes e a corda aumenta $2^n$ vezes.", ["s5-tab"]],
    ], {
      newPage: true,
      pads: [
        pad("s5-r1", "Por que a corda puxada dobra na polia móvel?", "Relação geométrica entre o deslocamento da carga e o da corda.", {
          anchor: "s5-tab",
          elements: [
            T("s5-r1-q", "Queremos mostrar: se a polia móvel sobe $h$, a ponta livre da corda percorre $2h$."),
            DER("s5-r1-d", [
              ["\\text{a polia sobe } h \\Rightarrow \\text{os dois ramos encurtam } h \\text{ cada um}", "none", ""],
              ["\\text{corda liberada} = h + h = 2h", "implies", "toda ela sai pela ponta livre", "intermediate"],
              ["F \\cdot 2h = \\dfrac{P}{2} \\cdot 2h = P\\,h", "therefore", "trabalho igual ao sem polia", "result"],
            ]),
          ],
          say: [
            ["A metade da força tem um preço, e ele é geométrico.", ["s5-r1-q"]],
            ["Para a polia subir $h$, os dois ramos que a seguram precisam ficar $h$ mais curtos, cada um. Essa corda toda sai pela ponta que a pessoa puxa: $2h$. Força pela metade, caminho em dobro: o trabalho é o mesmo, $Ph$. A polia troca força por distância; não cria energia.", ["s5-r1-d"]],
          ],
        }),
      ],
    }),
    step("s6", "solution", "Item (c): a talha do operário", "Aplicar a talha com duas polias móveis.", [
      T("s6-s", "(c) Talha com duas polias móveis", "subtitle"),
      DER("s6-d", [
        ["F = \\dfrac{P}{2^2} = \\dfrac{800}{4} = 200\\,\\text{N}", "none", "velocidade constante: equilíbrio", "intermediate"],
        ["d = 2^2 \\times 1{,}5 = 6{,}0\\,\\text{m}", "none", "corda puxada", "intermediate"],
        ["F \\cdot d = 200 \\times 6{,}0 = 1\\,200\\,\\text{J} = mgh = 800 \\times 1{,}5 \\;\\checkmark", "none", "trabalho conservado"],
      ]),
      RES("s6-r", "Item (c)", "F = 200\\,\\text{N};\\quad d = 6{,}0\\,\\text{m}"),
    ], [
      ["A carga pesa 800 newtons. Duas polias móveis dividem por 4: o operário faz 200 newtons — força de quem levanta 20 quilos. Mas para a carga subir $1{,}5$ m, ele puxa 4 vezes isso: 6 metros de corda.", ["s6-s", "s6-d"]],
      ["Trabalho: 200 vezes 6, 1 200 joules — exatamente a energia potencial que a carga ganha. A talha facilita, mas não economiza energia.", ["s6-r"]],
    ], { newPage: true }),
    step("s7", "verification", "Resumo", "Reunir as regras da aula.", [
      LIST("s7-sum", ["fio ideal: mesma tração em todo o fio; mesma aceleração nas pontas", "isole cada corpo; ou use o sistema (a tração é interna e some)", "corpo pendurado que acelera para baixo: $T < P$", "polia fixa muda a direção; cada polia móvel divide a força por 2", "força ÷ $2^n$, corda × $2^n$: o trabalho não muda"], "check", "variable"),
    ], [
      ["Resumo: fio ideal transmite a mesma tração; isole os corpos ou use o sistema; quem desce acelerando tem tração menor que o peso; e as polias móveis trocam força por distância, sem mudar o trabalho.", ["s7-sum"]],
    ]),
  ],
  simulator: {
    kind: "pulleys",
    title: "A talha do operário",
    goal: "Ver a força cair e a corda puxada aumentar com as polias móveis.",
    params: [{ key: "n", value: 2 }, { key: "m", value: 80 }, { key: "h", value: 1.5 }, { key: "g", value: 10 }],
    experiments: [
      { id: "e1", title: "O item (c)", instruction: "Carga de 80 kg, duas polias móveis, subir 1,5 m.", params: [{ key: "n", value: 2 }, { key: "m", value: 80 }, { key: "h", value: 1.5 }, { key: "g", value: 10 }], question: "Que força o operário faz? Quanto de corda puxa?", answer: "200 N e 6,0 m. Trabalho 1 200 J = mgh." },
      { id: "e2", title: "Só a polia fixa", instruction: "Mesma carga, sem polias móveis.", params: [{ key: "n", value: 0 }, { key: "m", value: 80 }, { key: "h", value: 1.5 }, { key: "g", value: 10 }], question: "E agora?", answer: "800 N e 1,5 m de corda: mesmo trabalho, força quatro vezes maior." },
      { id: "e3", title: "Quatro polias móveis", instruction: "Agora com 4 polias móveis.", params: [{ key: "n", value: 4 }, { key: "m", value: 80 }, { key: "h", value: 1.5 }, { key: "g", value: 10 }], question: "Quanto de força e de corda?", answer: "800/16 = 50 N, mas 24 m de corda: força 16 vezes menor, caminho 16 vezes maior." },
    ],
    studentQuestions: [{ question: "Então por que usar polias, se o trabalho é o mesmo?", answer: "Porque a força que uma pessoa consegue fazer é limitada. A talha permite erguer cargas pesadas com força pequena, pagando com mais corda puxada." }],
  },
};
