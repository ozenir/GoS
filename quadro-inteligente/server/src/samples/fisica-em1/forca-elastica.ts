/**
 * Física · 1º ano EM — Força elástica e energia potencial elástica.
 * Lei de Hooke, gráfico F × x, energia como área, lançador de mola,
 * associação de molas.
 * BNCC: EM13CNT101 e EM13CNT204.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, GRAPH, LIST, NOTE, pad, RES, spring, step, T, TAB, vc } from "../kit.ts";

export const F1_ELASTICA: LessonContentInput = {
  plan: {
    title: "Força elástica e energia potencial elástica",
    statement:
      "Uma mola ideal tem constante elástica $k = 400\\,\\text{N/m}$ ($g = 10\\,\\text{m/s}^2$). (a) Que força é preciso fazer para comprimi-la $10\\,\\text{cm}$? (b) Pendurando nela um corpo de $2{,}0\\,\\text{kg}$, quanto ela estica no equilíbrio? (c) Comprimida $10\\,\\text{cm}$, ela lança um bloco de $0{,}50\\,\\text{kg}$ num trilho horizontal sem atrito: que energia estava armazenada e com que velocidade o bloco sai? (d) Qual a constante equivalente de duas dessas molas associadas em série? E em paralelo?",
    subject: "Física",
    topic: "Dinâmica e energia — força elástica e energia potencial elástica",
    subtopics: ["Lei de Hooke", "Constante elástica", "Gráfico F × x", "Energia potencial elástica", "Lançador de mola", "Associação de molas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar a lei de Hooke, calcular a energia potencial elástica como a área sob o gráfico $F \\times x$ e usá-la na conservação da energia; obter a constante equivalente de molas em série e em paralelo (BNCC EM13CNT101).",
    prerequisites: ["Aula 8: leis de Newton", "Aula 13: conservação da energia mecânica", "Área de triângulo"],
    finalAnswer: "(a) $40\\,\\text{N}$; (b) $5{,}0\\,\\text{cm}$; (c) $2{,}0\\,\\text{J}$ e $\\approx 2{,}8\\,\\text{m/s}$; (d) série: $200\\,\\text{N/m}$; paralelo: $800\\,\\text{N/m}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Usar $x$ em centímetros na fórmula.",
        why: "Esquece que $k$ está em N/m.",
        correction: "Converta: $10\\,\\text{cm} = 0{,}10\\,\\text{m}$. Com $x = 10$, a energia daria 100 vezes maior.",
        stepId: "s5",
      },
      {
        mistake: "Calcular a energia como $F \\cdot x = kx^2$, sem o meio.",
        why: "Trata a força elástica como constante.",
        correction: "A força cresce de 0 a $kx$ durante a deformação: o trabalho é a área do triângulo, $kx^2/2$.",
        stepId: "s4",
      },
      {
        mistake: "Somar as constantes de molas em série.",
        why: "Confunde com resistores ou com o caso em paralelo.",
        correction: "Em série, a mesma força estica as duas e as deformações se somam: a associação fica mais \"mole\", $k/2$. Em paralelo, as forças se somam: $2k$.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Com a mesma mola ($k = 400\\,\\text{N/m}$), quanto é preciso comprimi-la para lançar o bloco de $0{,}50\\,\\text{kg}$ com o dobro da velocidade do item (c)?",
      data: ["$k = 400\\,\\text{N/m}$", "$m = 0{,}50\\,\\text{kg}$"],
      hint: "$v = x\\sqrt{k/m}$: a velocidade é proporcional à compressão.",
      answer: "O dobro: $20\\,\\text{cm}$. A energia armazenada fica 4 vezes maior ($8{,}0\\,\\text{J}$), como deve ser para dobrar a velocidade.",
    },
  },
  steps: [
    step("s1", "introduction", "Molas que empurram de volta", "Apresentar a força elástica e a ideia de força restauradora.", [
      T("s1-t", "Força elástica", "title"),
      DIAG("s1-fig", [-0.4, 10], [-0.6, 3.6], [
        { kind: "support", from: [0, 0], to: [0, 3.2], ink: "ink", side: "left" },
        spring([0, 2.4], [3.2, 2.4], 9, "ink", ""), { kind: "body", shape: "block", at: [3.7, 2.4], size: 1, ink: "data", label: "" },
        spring([0, 0.6], [4.8, 0.6], 9, "ink", ""), { kind: "body", shape: "block", at: [5.3, 0.6], size: 1, ink: "data", label: "" },
        vc([6, 0.6], [7.6, 0.6], "variable", "mão puxa"), vc([4.8, 0.6], [3.4, 0.6], "result", "$F_{el}$"),
        { kind: "label", at: [8.6, 2.4], text: "natural", ink: "gray", size: "sm", anchor: "center" },
        { kind: "label", at: [8.6, 0.6], text: "esticada $x$", ink: "gray", size: "sm", anchor: "center" },
      ], "lg", "a mola puxa de volta, contra a deformação"),
      NOTE("s1-n", "definition", "Força restauradora", "Esticada ou comprimida, a mola exerce uma força no sentido de voltar ao comprimento natural."),
    ], [
      ["Hoje: a força das molas e a energia que elas guardam.", ["s1-t"]],
      ["Quando esticamos uma mola, ela puxa de volta; quando comprimimos, empurra de volta. A força é sempre contra a deformação.", ["s1-fig"]],
      ["Por isso se chama força restauradora: ela tenta restaurar o comprimento natural.", ["s1-n"]],
    ]),
    step("s2", "concepts", "A lei de Hooke", "Enunciar a lei de Hooke e interpretar a constante elástica.", [
      EQ("s2-eq", "F_{el} = k\\,x", "result", "xl"),
      GRAPH("s2-g", { x: [0, 0.22], y: [0, 90], xLabel: "$x$ (m)", yLabel: "$F$ (N)", aspect: "wide", width: "md",
        fns: [{ expr: "400*x", ink: "data", label: "$k = 400$", domain: [0, 0.2] }, { expr: "200*x", ink: "variable", label: "$k = 200$", domain: [0, 0.2], dashed: true }],
        pts: [{ x: 0.1, y: 40, label: "", ink: "data", guides: true }] }),
      NOTE("s2-n", "info", "Constante elástica", "$k$ (N/m) diz quantos newtons são necessários para deformar a mola 1 metro. Mola \"dura\": $k$ grande, reta mais inclinada."),
    ], [
      ["Robert Hooke percebeu, em 1676, que dentro de certos limites a força é proporcional à deformação: $F = kx$. O $x$ é quanto a mola foi esticada ou comprimida em relação ao comprimento natural.", ["s2-eq"]],
      ["No gráfico força por deformação, a lei de Hooke é uma reta pela origem, e a inclinação é o $k$. A mola de 400 newtons por metro é mais dura que a de 200: precisa do dobro da força para a mesma deformação.", ["s2-g"]],
      ["Então $k$ mede a rigidez da mola: quantos newtons por metro de deformação.", ["s2-n"]],
    ]),
    step("s3", "solution", "Itens (a) e (b)", "Aplicar a lei de Hooke.", [
      T("s3-s", "(a) e (b)", "subtitle"),
      DER("s3-d", [
        ["F = k\\,x = 400 \\times 0{,}10 = 40\\,\\text{N}", "none", "(a) — 10 cm = 0,10 m", "intermediate"],
        ["\\text{equilíbrio: } k\\,x = m g \\Rightarrow x = \\dfrac{2{,}0 \\times 10}{400} = 0{,}050\\,\\text{m}", "none", "(b)", "intermediate"],
      ]),
      RES("s3-r", "Itens (a) e (b)", "F = 40\\,\\text{N};\\quad x = 5{,}0\\,\\text{cm}"),
    ], [
      ["Item (a): 400 vezes $0{,}10$ metro, 40 newtons. Item (b): pendurado e parado, o corpo está em equilíbrio — a força elástica para cima iguala o peso, 20 newtons. A deformação é 20 sobre 400: 5 centímetros.", ["s3-s", "s3-d"]],
      ["40 newtons e 5 centímetros. É assim que funciona um dinamômetro: a deformação da mola mede a força.", ["s3-r"]],
    ], { newPage: true }),
    step("s4", "development", "A energia guardada na mola", "Deduzir a energia potencial elástica como área do gráfico.", [
      GRAPH("s4-g", { x: [0, 0.14], y: [0, 60], xLabel: "$x$ (m)", yLabel: "$F$ (N)", aspect: "wide", width: "md",
        fns: [{ expr: "400*x", ink: "data", label: "", domain: [0, 0.12] }],
        segs: [{ from: [0.1, 0], to: [0.1, 40], ink: "intermediate", dashed: true, label: "$kx$" }],
        pts: [{ x: 0.1, y: 40, label: "", ink: "data" }] }),
      EQ("s4-eq", "E_{p,el} = \\dfrac{k\\,x^2}{2}", "result", "xl"),
    ], [
      ["Para deformar a mola, a mão faz trabalho. Mas a força não é constante: começa em zero e cresce até $kx$. O trabalho é a área sob o gráfico força por deformação — um triângulo de base $x$ e altura $kx$.", ["s4-g"]],
      ["Área do triângulo: $kx^2/2$. Essa é a energia potencial elástica, guardada na mola e devolvida quando ela volta.", ["s4-eq"]],
    ], {
      pads: [
        pad("s4-r1", "Por que o trabalho é a área do gráfico?", "Generaliza W = F·d para força variável.", {
          anchor: "s4-g",
          elements: [
            T("s4-r1-q", "Queremos mostrar: quando a força varia, o trabalho ainda é a área sob o gráfico $F \\times x$."),
            DER("s4-r1-d", [
              ["\\text{em cada pedacinho } \\Delta x: W \\approx F \\cdot \\Delta x = \\text{área de um retângulo fino}", "none", "força quase constante"],
              ["W = \\text{soma dos retângulos} = \\text{área sob a reta}", "implies", "como na área sob $v \\times t$ (Aula 3)"],
              ["W = \\dfrac{x \\cdot kx}{2} = \\dfrac{kx^2}{2}", "therefore", "triângulo", "result"],
            ]),
          ],
          say: [
            ["$W = F \\cdot d$ vale para força constante. E quando a força cresce?", ["s4-r1-q"]],
            ["Corto a deformação em pedacinhos tão pequenos que, em cada um, a força quase não muda. Cada pedaço dá um retângulo fino de área $F\\Delta x$. Somando todos, sobra a área sob a reta — o mesmo truque da área sob $v \\times t$ na Aula 3. Para a mola, é um triângulo: $kx^2/2$.", ["s4-r1-d"]],
          ],
        }),
      ],
    }),
    step("s5", "solution", "Item (c): o lançador de mola", "Usar a conservação da energia.", [
      T("s5-s", "(c) Lançador sem atrito", "subtitle"),
      DER("s5-d", [
        ["E_{p,el} = \\dfrac{400 \\times 0{,}10^2}{2} = 2{,}0\\,\\text{J}", "none", "x em metros!", "intermediate"],
        ["\\dfrac{k x^2}{2} = \\dfrac{m v^2}{2} \\Rightarrow v = x\\sqrt{\\dfrac{k}{m}} = 0{,}10\\sqrt{800}", "none", "conservação da energia"],
        ["v \\approx 2{,}8\\,\\text{m/s}", "implies", "", "intermediate"],
      ]),
      RES("s5-r", "Item (c)", "E = 2{,}0\\,\\text{J};\\quad v \\approx 2{,}8\\,\\text{m/s}"),
    ], [
      ["Energia guardada: 400 vezes $0{,}01$, dividido por 2: 2 joules. Sem atrito, toda ela vira energia cinética do bloco. Isolando a velocidade: $x$ vezes a raiz de $k$ sobre $m$. Raiz de 800, cerca de $28{,}3$; vezes $0{,}10$: $2{,}8$ m/s.", ["s5-s", "s5-d"]],
      ["2 joules e cerca de $2{,}8$ m/s. E repare na fórmula: a velocidade é proporcional à compressão — o dobro da compressão, o dobro da velocidade.", ["s5-r"]],
    ], { newPage: true }),
    step("s6", "solution", "Item (d): associação de molas", "Calcular a constante equivalente em série e em paralelo.", [
      T("s6-s", "(d) Série e paralelo", "subtitle"),
      TAB("s6-tab", ["Associação", "O que é igual", "O que se soma", "Constante equivalente"], [["série (uma após a outra)", "a força em cada mola", "as deformações", "$\\dfrac{1}{k_{eq}} = \\dfrac{1}{k_1} + \\dfrac{1}{k_2}$"], ["paralelo (lado a lado)", "a deformação", "as forças", "$k_{eq} = k_1 + k_2$"]], ""),
      DER("s6-d", [
        ["\\text{série: } k_{eq} = \\dfrac{400}{2} = 200\\,\\text{N/m}", "none", "mais mole", "intermediate"],
        ["\\text{paralelo: } k_{eq} = 400 + 400 = 800\\,\\text{N/m}", "none", "mais dura", "intermediate"],
      ]),
      RES("s6-r", "Item (d)", "k_{\\text{série}} = 200\\,\\text{N/m};\\quad k_{\\text{paralelo}} = 800\\,\\text{N/m}"),
    ], [
      ["Duas molas podem trabalhar uma depois da outra, em série, ou lado a lado, em paralelo.", ["s6-s", "s6-tab"]],
      ["Em série, a mesma força passa pelas duas e cada uma estica: a deformação total dobra, e a associação fica com metade da rigidez, 200 N/m. Em paralelo, as duas dividem a carga e esticam o mesmo tanto: as forças se somam, 800 N/m.", ["s6-d"]],
      ["200 em série e 800 em paralelo.", ["s6-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s6-r1", "De onde vem 1/k = 1/k₁ + 1/k₂ na série?", "Dedução da constante equivalente em série.", {
          anchor: "s6-tab",
          elements: [
            DER("s6-r1-d", [
              ["\\text{mesma força } F \\text{ em cada mola}: x_1 = \\dfrac{F}{k_1},\\; x_2 = \\dfrac{F}{k_2}", "none", "fio ideal entre elas"],
              ["x = x_1 + x_2 = F\\left(\\dfrac{1}{k_1} + \\dfrac{1}{k_2}\\right)", "implies", ""],
              ["x = \\dfrac{F}{k_{eq}} \\Rightarrow \\dfrac{1}{k_{eq}} = \\dfrac{1}{k_1} + \\dfrac{1}{k_2}", "therefore", "", "result"],
            ]),
            T("s6-r1-c", "Molas iguais: $1/k_{eq} = 2/k$, logo $k_{eq} = k/2$. Com $n$ molas iguais em série, $k/n$ — por isso cortar uma mola ao meio dobra o $k$.", "note", "intermediate"),
          ],
          say: [
            ["Em série, cada mola recebe a força inteira e estica a sua parte. A deformação total é a soma: $F/k_1 + F/k_2$. Comparando com a definição de constante equivalente, $x = F/k_{eq}$, sai a soma dos inversos.", ["s6-r1-d"]],
            ["E a consequência que cai em prova: uma mola é como várias pedacinhos em série. Cortando-a ao meio, cada metade tem o dobro do $k$.", ["s6-r1-c"]],
          ],
        }),
      ],
    }),
    step("s7", "verification", "Resumo", "Reunir as ideias da aula.", [
      LIST("s7-sum", ["Hooke: $F = kx$ (restauradora, contra a deformação)", "$k$ em N/m; use $x$ em metros", "energia elástica: área do triângulo, $kx^2/2$", "lançador: $v = x\\sqrt{k/m}$ — velocidade proporcional à compressão", "série: $1/k_{eq} = \\sum 1/k$; paralelo: $k_{eq} = \\sum k$", "cortar a mola ao meio dobra o $k$"], "check", "variable"),
    ], [
      ["Resumo: Hooke, $F = kx$; energia, $kx^2/2$, que é a área do gráfico; velocidade de lançamento proporcional à compressão; e as associações em série e em paralelo.", ["s7-sum"]],
    ]),
  ],
  simulator: {
    kind: "spring",
    title: "O lançador de mola",
    goal: "Ver a energia elástica virar cinética e a velocidade crescer com a compressão.",
    params: [{ key: "k", value: 400 }, { key: "x", value: 10 }, { key: "m", value: 0.5 }],
    experiments: [
      { id: "e1", title: "O item (c)", instruction: "k = 400 N/m, compressão de 10 cm, bloco de 0,50 kg.", params: [{ key: "k", value: 400 }, { key: "x", value: 10 }, { key: "m", value: 0.5 }], question: "Qual a energia armazenada e a velocidade de lançamento?", answer: "2,0 J e cerca de 2,8 m/s." },
      { id: "e2", title: "O dobro da compressão", instruction: "Comprima 20 cm.", params: [{ key: "k", value: 400 }, { key: "x", value: 20 }, { key: "m", value: 0.5 }], question: "A energia dobra? E a velocidade?", answer: "A energia quadruplica (8,0 J); a velocidade dobra (5,7 m/s)." },
      { id: "e3", title: "Mola quatro vezes mais dura", instruction: "Volte a 10 cm, com k = 1 600 N/m.", params: [{ key: "k", value: 1600 }, { key: "x", value: 10 }, { key: "m", value: 0.5 }], question: "O que acontece com a velocidade?", answer: "Só dobra (5,7 m/s): v é proporcional a √k." },
    ],
    studentQuestions: [{ question: "A lei de Hooke vale para qualquer deformação?", answer: "Não: só até o limite elástico. Esticada demais, a mola se deforma permanentemente e a relação deixa de ser linear." }],
  },
};
