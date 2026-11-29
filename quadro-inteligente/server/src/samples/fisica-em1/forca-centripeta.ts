/**
 * Física · 1º ano EM — Dinâmica do movimento circular: força centrípeta.
 * Resultante centrípeta, curvas planas com atrito, lombadas e depressões,
 * looping.
 * BNCC: EM13CNT204.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, LIST, NOTE, pad, pt, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_CENTRIPETA: LessonContentInput = {
  plan: {
    title: "Força centrípeta: curvas, lombadas e looping",
    statement:
      "Um carro de $1\\,000\\,\\text{kg}$ faz curvas e passa por ondulações de uma estrada ($g = 10\\,\\text{m/s}^2$). (a) Numa curva plana de raio $50\\,\\text{m}$, com coeficiente de atrito estático $0{,}80$ entre pneus e asfalto, qual a velocidade máxima sem derrapar? (b) A $36\\,\\text{km/h}$ nessa curva, qual a força de atrito? (c) No topo de uma lombada de raio $40\\,\\text{m}$, a partir de que velocidade o carro perde o contato com o chão? (d) No fundo de uma depressão de raio $40\\,\\text{m}$, a $20\\,\\text{m/s}$, qual a força normal?",
    subject: "Física",
    topic: "Dinâmica — força centrípeta",
    subtopics: ["Resultante centrípeta", "Curvas planas e atrito estático", "Lombadas e depressões", "Looping", "Referencial do chão (sem força centrífuga)"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Identificar qual força (ou combinação de forças) faz o papel de resultante centrípeta e aplicar $F_{cp} = mv^2/R$ em curvas, lombadas e loopings (BNCC EM13CNT204).",
    prerequisites: ["Aula 7: movimento circular uniforme", "Aula 8: leis de Newton", "Aula 9: atrito"],
    finalAnswer: "(a) $20\\,\\text{m/s} = 72\\,\\text{km/h}$; (b) $2\\,000\\,\\text{N}$; (c) $20\\,\\text{m/s}$; (d) $2{,}0 \\times 10^{4}\\,\\text{N}$ (o dobro do peso).",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Desenhar a \"força centrípeta\" como mais uma força, ao lado do atrito.",
        why: "Trata a centrípeta como uma força nova.",
        correction: "Centrípeta é o nome da resultante que aponta para o centro. Na curva plana, quem faz esse papel é o atrito: não se soma nada a ele.",
        stepId: "s2",
      },
      {
        mistake: "Usar o atrito máximo ($8\\,000\\,\\text{N}$) no item (b).",
        why: "Esquece que o atrito estático vale só o necessário.",
        correction: "A $10\\,\\text{m/s}$ o carro precisa de $mv^2/R = 2\\,000\\,\\text{N}$; o atrito vale isso, abaixo do máximo.",
        stepId: "s3",
      },
      {
        mistake: "No topo da lombada, escrever $N - mg = mv^2/R$.",
        why: "Erra o sentido da resultante.",
        correction: "No topo, o centro da curva está abaixo do carro: a resultante aponta para baixo, $mg - N = mv^2/R$.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Num dia de chuva, o coeficiente de atrito na curva do item (a) cai para $0{,}30$. Qual a nova velocidade máxima? E numa curva de raio $200\\,\\text{m}$ com o asfalto seco ($\\mu = 0{,}80$)?",
      data: ["$v_{\\max} = \\sqrt{\\mu g R}$"],
      hint: "A velocidade máxima vai com a raiz de $\\mu$ e de $R$.",
      answer: "Chuva: $\\sqrt{0{,}3 \\cdot 10 \\cdot 50} \\approx 12\\,\\text{m/s} \\approx 44\\,\\text{km/h}$. Raio 200 m: $\\sqrt{0{,}8 \\cdot 10 \\cdot 200} = 40\\,\\text{m/s} = 144\\,\\text{km/h}$ — raio 4 vezes maior, velocidade 2 vezes maior.",
    },
  },
  steps: [
    step("s1", "introduction", "Quem puxa o carro para dentro da curva?", "Mostrar que todo movimento circular precisa de uma resultante para o centro.", [
      T("s1-t", "Força centrípeta", "title"),
      DIAG("s1-fig", [-4.4, 4.4], [-4.4, 4.4], [
        { kind: "circle", center: [0, 0], radius: 3.4, ink: "gray", fill: "none", dashed: true, label: "" },
        pt([0, 0], "ink", "centro"),
        { kind: "body", shape: "block", at: [3.4, 0], size: 0.7, ink: "data", label: "" },
        vc([3.4, 0], [3.4, 2.4], "variable", "$\\vec v$"), vc([3.4, 0], [1.6, 0], "result", "$\\vec F_{cp}$"),
        sg([3.4, 0], [3.4, 4.2], "red", "end", "sem força: reta (inércia)", true),
      ], "md", "sem uma força para o centro, o carro seguiria reto"),
      NOTE("s1-n", "remember", "Da Aula 7", "No MCU a velocidade muda de direção: existe aceleração centrípeta $a_{cp} = v^2/R$, apontando para o centro."),
    ], [
      ["Hoje: a dinâmica do movimento circular.", ["s1-t"]],
      ["Pela inércia, um carro tende a seguir em linha reta. Para fazer a curva, alguma força precisa puxá-lo, a cada instante, para o centro da curva. Sem ela — num trecho de óleo, por exemplo — ele sai pela tangente.", ["s1-fig"]],
      ["Na Aula 7 vimos que o movimento circular tem aceleração centrípeta, $v^2/R$. Pela segunda lei, aceleração exige resultante: é ela que vamos estudar.", ["s1-n"]],
    ]),
    step("s2", "concepts", "A resultante centrípeta", "Definir a resultante centrípeta e identificar quem faz esse papel.", [
      EQ("s2-eq", "F_{cp} = m\\,a_{cp} = \\dfrac{m v^2}{R} = m\\,\\omega^2 R", "result", "lg"),
      TAB("s2-tab", ["Situação", "Quem faz a força centrípeta"], [["carro em curva plana", "atrito estático"], ["pedra girando num barbante", "tração"], ["Lua em órbita", "peso (gravidade)"], ["carro no topo de uma lombada", "peso − normal"], ["roupa na centrífuga", "normal do tambor"]], "a centrípeta não é uma força nova: é um papel"),
      NOTE("s2-n", "warning", "E a força centrífuga?", "No referencial do chão ela não existe. A sensação de ser jogado para fora é a inércia: o corpo tende a seguir reto enquanto o carro curva."),
    ], [
      ["A segunda lei aplicada ao movimento circular: a resultante das forças que apontam para o centro vale massa vezes $v^2/R$ — ou $m\\omega^2R$.", ["s2-eq"]],
      ["Ponto importante: centrípeta não é uma força a mais no desenho. É um papel que alguma força real faz. Na curva, o atrito; no barbante, a tração; na órbita, a gravidade; na lombada, a diferença entre peso e normal.", ["s2-tab"]],
      ["E a \"força centrífuga\" que sentimos numa curva? Vista do chão, não existe: é o nosso corpo querendo seguir em linha reta enquanto o carro vira.", ["s2-n"]],
    ]),
    step("s3", "solution", "Itens (a) e (b): a curva plana", "Calcular a velocidade máxima e o atrito necessário.", [
      T("s3-s", "(a) e (b) Curva plana, R = 50 m", "subtitle"),
      ROW("s3-row",
        [DIAG("s3-fig", [-2.4, 2.4], [-1.6, 2.2], [
          sg([-2.2, -0.6], [2.2, -0.6], "ink", "none", "", false, "bold"),
          { kind: "body", shape: "block", at: [0, 0], size: 1.1, ink: "data", label: "carro" },
          vc([0, 0.6], [0, 1.9], "green", "$N$"), vc([0, -0.2], [0, -1.5], "red", "$P$"),
          vc([-0.4, -0.6], [-2.1, -0.6], "result", "$f_{at}$"),
        ], "sm", "visto de trás; o centro da curva à esquerda")],
        [DER("s3-d", [
          ["f_{at} = \\dfrac{m v^2}{R} \\le \\mu\\,m g", "none", "o atrito faz a centrípeta"],
          ["v_{\\max} = \\sqrt{\\mu g R} = \\sqrt{0{,}8 \\cdot 10 \\cdot 50} = 20\\,\\text{m/s}", "implies", "a massa some!", "intermediate"],
          ["36\\,\\text{km/h} = 10\\,\\text{m/s}:\\; f_{at} = \\dfrac{1\\,000 \\cdot 10^2}{50} = 2\\,000\\,\\text{N}", "none", "só o necessário", "intermediate"],
        ])],
      ),
      RES("s3-r", "Itens (a) e (b)", "v_{\\max} = 20\\,\\text{m/s} = 72\\,\\text{km/h};\\quad f_{at} = 2\\,000\\,\\text{N}"),
    ], [
      ["Na curva plana, peso e normal são verticais e se anulam; a única força horizontal é o atrito, que aponta para o centro e faz a centrípeta.", ["s3-s", "s3-fig"]],
      ["O atrito estático tem um máximo, $\\mu mg$. O carro faz a curva enquanto a centrípeta necessária não passa disso. Igualando, a massa se cancela: $v_{\\max} = \\sqrt{\\mu g R}$, 20 m/s, 72 km/h — para um carro ou para um caminhão. A 36 km/h, o atrito precisa ser só 2 000 newtons, um quarto do máximo.", ["s3-d"]],
      ["Velocidade máxima de 72 km/h; a 36 km/h, atrito de 2 000 N.", ["s3-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s3-r1", "Por que o atrito na curva é estático, se o carro está andando?", "Esclarece um ponto que confunde muitos alunos.", {
          anchor: "s3-d",
          elements: [
            T("s3-r1-q", "Queremos mostrar: o pneu que rola sem derrapar não escorrega em relação ao asfalto — o atrito é estático."),
            DER("s3-r1-d", [
              ["\\text{rolar sem deslizar: o ponto de contato do pneu está parado em relação ao chão}", "none", "Aula 7: $v = \\omega R$"],
              ["\\text{sem escorregar} \\Rightarrow \\text{atrito estático, até } \\mu_e N", "implies", ""],
              ["\\text{derrapar} = \\text{passar para o cinético, menor} \\Rightarrow \\text{perde a curva}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["O carro anda, mas o atrito é estático. Parece contradição.", ["s3-r1-q"]],
            ["O pedaço do pneu que toca o chão, naquele instante, não está escorregando: o pneu rola. Então o atrito entre eles é estático, e pode chegar até $\\mu_e N$. Se o carro derrapa, passa ao atrito cinético, que é menor — e aí a curva fica ainda mais difícil. É o mesmo raciocínio do ABS.", ["s3-r1-d"]],
          ],
        }),
      ],
    }),
    step("s4", "solution", "Itens (c) e (d): lombada e depressão", "Aplicar a centrípeta em trajetórias verticais.", [
      T("s4-s", "(c) e (d) Lombada e depressão, R = 40 m", "subtitle"),
      ROW("s4-row",
        [DIAG("s4-top", [-2.6, 2.6], [-2, 2.4], [
          { kind: "arc", center: [0, -3], radius: 4, startDeg: 60, endDeg: 120, ink: "ink", dashed: false, arrow: "none", label: "" },
          { kind: "body", shape: "block", at: [0, 1.4], size: 0.7, ink: "data", label: "" },
          vc([0, 1.0], [0, -0.6], "red", "$P$"), vc([0.3, 1.0], [0.3, 1.9], "green", "$N$"),
        ], "sm", "topo: centro abaixo")],
        [DIAG("s4-bot", [-2.6, 2.6], [-2.4, 2.2], [
          { kind: "arc", center: [0, 3], radius: 4, startDeg: 240, endDeg: 300, ink: "ink", dashed: false, arrow: "none", label: "" },
          { kind: "body", shape: "block", at: [0, -0.6], size: 0.7, ink: "data", label: "" },
          vc([0, -0.9], [0, -2.2], "red", "$P$"), vc([0.3, -0.25], [0.3, 1.9], "green", "$N$"),
        ], "sm", "fundo: centro acima")],
      ),
      DER("s4-d", [
        ["\\text{topo: } mg - N = \\dfrac{mv^2}{R};\\; N = 0 \\Rightarrow v = \\sqrt{gR} = \\sqrt{400} = 20\\,\\text{m/s}", "none", "perde o contato", "intermediate"],
        ["\\text{fundo: } N - mg = \\dfrac{mv^2}{R} \\Rightarrow N = 10^{4} + \\dfrac{10^{3} \\cdot 400}{40} = 2{,}0 \\times 10^{4}\\,\\text{N}", "none", "o dobro do peso", "intermediate"],
      ]),
      RES("s4-r", "Itens (c) e (d)", "v = 20\\,\\text{m/s};\\quad N = 2{,}0 \\times 10^{4}\\,\\text{N}"),
    ], [
      ["Agora a estrada sobe e desce. No topo da lombada, o centro da curva está abaixo do carro: a resultante aponta para baixo. Peso menos normal é a centrípeta.", ["s4-s", "s4-row"]],
      ["Quanto mais rápido, menor a normal — o carro fica \"leve\". Quando a normal zera, o peso sozinho faz a centrípeta: $v = \\sqrt{gR}$, 20 m/s. Acima disso, o carro decola. No fundo da depressão, o centro está acima: normal menos peso é a centrípeta, e a normal fica o dobro do peso — o carro \"pesa\" mais.", ["s4-d"]],
      ["Perde contato a 20 m/s no topo; no fundo, normal de 20 mil newtons.", ["s4-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s4-r1", "O looping: velocidade mínima no topo", "Extensão do item (c) para uma pista invertida.", {
          anchor: "s4-d",
          elements: [
            T("s4-r1-q", "Num looping vertical de raio $R$, qual a menor velocidade no topo para o carrinho não cair?"),
            DER("s4-r1-d", [
              ["\\text{topo, de cabeça para baixo: } N + mg = \\dfrac{mv^2}{R}", "none", "as duas apontam para o centro (para baixo)"],
              ["N \\ge 0 \\Rightarrow \\dfrac{mv^2}{R} \\ge mg \\Rightarrow v_{\\min} = \\sqrt{gR}", "implies", "", "result"],
            ]),
            T("s4-r1-c", "É a mesma velocidade do item (c): no topo da lombada é a máxima para não decolar; no topo do looping, a mínima para não cair.", "note", "intermediate"),
          ],
          say: [
            ["E se a pista for por cima do carrinho, como num looping?", ["s4-r1-q"]],
            ["No topo, de cabeça para baixo, a normal da pista e o peso apontam ambos para o centro. A normal não pode ser negativa — a pista só empurra. Então a centrípeta precisa ser pelo menos o peso: $v \\ge \\sqrt{gR}$.", ["s4-r1-d"]],
            ["Curioso: o mesmo $\\sqrt{gR}$ é o máximo na lombada e o mínimo no looping.", ["s4-r1-c"]],
          ],
        }),
      ],
    }),
    step("s5", "verification", "Conferindo e resumindo", "Conferir unidades e reunir as regras.", [
      DER("s5-d", [
        ["\\left[\\sqrt{\\mu g R}\\right] = \\sqrt{\\tfrac{\\text{m}}{\\text{s}^2} \\cdot \\text{m}} = \\tfrac{\\text{m}}{\\text{s}} \\;\\checkmark", "none", "$\\mu$ é adimensional"],
        ["\\text{chuva } (\\mu = 0{,}3): v_{\\max} \\approx 12\\,\\text{m/s} \\approx 44\\,\\text{km/h}", "none", "por isso reduzir na chuva", "intermediate"],
      ]),
      LIST("s5-sum", ["centrípeta é um papel: atrito, tração, peso, normal...", "$F_{cp} = mv^2/R$, apontando para o centro", "curva plana: $v_{\\max} = \\sqrt{\\mu g R}$ (não depende da massa)", "topo de lombada: $mg - N = mv^2/R$; fundo: $N - mg = mv^2/R$", "looping: $v_{\\min} = \\sqrt{gR}$ no topo", "força centrífuga não existe no referencial do chão"], "check", "variable"),
    ], [
      ["A unidade de $\\sqrt{\\mu g R}$ é metro por segundo: confere. E com chuva, $\\mu$ cai e a velocidade segura também — cerca de 44 km/h nessa curva.", ["s5-d"]],
      ["Resumo: a centrípeta é o papel de alguma força real; vale $mv^2/R$; numa curva plana o limite é $\\sqrt{\\mu g R}$; no topo e no fundo, compare peso e normal; e no looping, $\\sqrt{gR}$ no topo.", ["s5-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "curve",
    title: "O carro na curva",
    goal: "Comparar a centrípeta necessária com o atrito disponível.",
    params: [{ key: "v", value: 72 }, { key: "R", value: 50 }, { key: "mu", value: 0.8 }, { key: "m", value: 1000 }],
    experiments: [
      { id: "e1", title: "No limite", instruction: "R = 50 m, μ = 0,80, a 72 km/h (item a).", params: [{ key: "v", value: 72 }, { key: "R", value: 50 }, { key: "mu", value: 0.8 }, { key: "m", value: 1000 }], question: "O carro faz a curva?", answer: "Por pouco: precisa de 8 000 N, exatamente o atrito máximo. É a velocidade máxima, 20 m/s." },
      { id: "e2", title: "Um pouco mais rápido", instruction: "Mesma curva a 90 km/h.", params: [{ key: "v", value: 90 }, { key: "R", value: 50 }, { key: "mu", value: 0.8 }, { key: "m", value: 1000 }], question: "E agora?", answer: "Derrapa: precisa de 12 500 N e o atrito só dá 8 000 N. Sai pela tangente." },
      { id: "e3", title: "Chuva", instruction: "Volte a 72 km/h, mas com μ = 0,30.", params: [{ key: "v", value: 72 }, { key: "R", value: 50 }, { key: "mu", value: 0.3 }, { key: "m", value: 1000 }], question: "Qual a velocidade segura com chuva?", answer: "√(0,3·10·50) ≈ 12,2 m/s ≈ 44 km/h. A 72 km/h, derrapa." },
      { id: "e4", title: "Caminhão", instruction: "Asfalto seco (μ = 0,80), a 72 km/h, com massa de 3 000 kg.", params: [{ key: "v", value: 72 }, { key: "R", value: 50 }, { key: "mu", value: 0.8 }, { key: "m", value: 3000 }], question: "O caminhão tem velocidade máxima menor que a do carro?", answer: "Não: a força necessária e o atrito máximo triplicam juntos. A velocidade máxima continua 72 km/h." },
    ],
    studentQuestions: [{ question: "Curvas inclinadas (sobrelevadas) ajudam?", answer: "Sim: a inclinação faz a normal ter uma componente para o centro, que soma com o atrito. É assim nas pistas de corrida." }],
  },
};
