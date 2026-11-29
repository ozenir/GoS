/**
 * Física · 1º ano EM — Questões da Aula 7: leis de Newton.
 * ENEM 2014 (Q67), ENEM 2019 (Q106), ENEM 2023 (Q109), ENEM 2016 (Q82), ITA 2027 (Q18) e ITA 2018 (Q16).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pad, pt, sg, spring, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_NEWTON: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: leis de Newton",
    statement:
      "Seis questões de provas reais sobre as leis de Newton: 1 aquecimento (ENEM 2014), 3 no nível do ENEM (2019, 2023 e 2016) e 2 no nível do ITA (2027 e 2018).",
    subject: "Física",
    topic: "Leis de Newton — questões de ENEM e ITA",
    subtopics: ["Inércia", "Decomposição da tração", "Polias fixas e móveis", "Atrito estático máximo", "Dinâmica do movimento circular", "Molas em série"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Isolar corpos, desenhar as forças e aplicar $\\vec F_R = m\\vec a$ em equilíbrio, em polias, em molas e no movimento circular (BNCC EM13CNT204).",
    prerequisites: ["Aula 7: leis de Newton", "Aula 6: movimento circular", "Decomposição de vetores"],
    finalAnswer: "1-A; 2-D ($2{,}4 \\times 10^{3}\\,\\text{N}$); 3-D (2); 4-B (6 polias móveis); 5-A ($\\Omega > \\sqrt{g/R}$); 6-A (2).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Dividir o peso da atleta por 2 e achar 400 N em cada lado da fita.",
        why: "Esquece que a fita quase horizontal só sustenta com sua pequena componente vertical.",
        correction: "$2T\\sin 10^\\circ = P$: com ângulo pequeno, a tração fica muito maior que o peso — cerca de $2{,}4 \\times 10^{3}\\,\\text{N}$.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que uma polia fixa reduz a força.",
        why: "Confunde polia fixa com móvel.",
        correction: "A polia fixa só muda a direção da força. É a móvel que divide a carga entre dois ramos de corda.",
        stepId: "q3b",
      },
      {
        mistake: "Pensar que a bola de Galileu para porque \"acaba o impulso\".",
        why: "Ideia aristotélica: movimento precisa de força para continuar.",
        correction: "Com resultante nula, a velocidade é constante (1ª lei). Força muda a velocidade; não é preciso força para mantê-la.",
        stepId: "q1b",
      },
    ],
    siblingProblem: {
      statement:
        "Na questão do slackline (ENEM 2019), qual seria a tração na fita se o ângulo com a horizontal fosse $30^\\circ$? E se fosse $5^\\circ$ ($\\sin 5^\\circ \\approx 0{,}087$)? A mesma atleta de 80 kg, $g = 10\\,\\text{m/s}^2$.",
      data: ["$P = 800\\,\\text{N}$", "$\\sin 30^\\circ = 0{,}5$, $\\sin 5^\\circ \\approx 0{,}087$"],
      hint: "$T = P/(2\\sin\\theta)$.",
      answer: "$30^\\circ$: $T = 800\\,\\text{N}$. $5^\\circ$: $T \\approx 4{,}6 \\times 10^{3}\\,\\text{N}$. Quanto mais esticada (ângulo menor), maior a tração — por isso não existe fita perfeitamente horizontal com alguém em cima.",
    },
  },
  steps: [
    abertura("Leis de Newton", [
      ["tranquila", "ENEM 2014", "Galileu e os planos inclinados"],
      ["enem", "ENEM 2019", "a tração no slackline"],
      ["enem", "ENEM 2023", "polia fixa × polia móvel"],
      ["enem", "ENEM 2016", "Arquimedes move um navio"],
      ["ita", "ITA 2027", "a miçanga no aro que gira"],
      ["ita", "ITA 2018", "massas entre três molas"],
    ], [
      "Hoje, as questões da Aula 7. As três leis aparecem de formas diferentes: a inércia em Galileu, o equilíbrio no slackline e nas polias, a segunda lei no aro que gira.",
      "O método é sempre o mesmo, do ENEM ao ITA: isole o corpo, desenhe todas as forças, escolha eixos e escreva $F_R = ma$ em cada um.",
      "Se o corpo está em equilíbrio ou com velocidade constante, a resultante é zero. Se gira, a resultante aponta para o centro.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2014 · questão 67", titulo: "Galileu e os planos inclinados",
      enunciado: [
        "Para entender o movimento dos corpos, Galileu discutiu o de uma esfera de metal em dois planos inclinados sem atrito e com inclinações ajustáveis: solta de uma altura no primeiro plano, a esfera sobe o segundo até a mesma altura. Se o ângulo do segundo plano for reduzido a zero, a esfera:",
      ],
      alternativas: [
        "manterá sua velocidade constante, pois o impulso resultante sobre ela será nulo",
        "manterá sua velocidade constante, pois o impulso da descida continuará a empurrá-la",
        "diminuirá gradativamente a sua velocidade, pois não haverá mais impulso para empurrá-la",
        "diminuirá gradativamente a sua velocidade, pois o impulso resultante será contrário ao seu movimento",
        "aumentará gradativamente a sua velocidade, pois não haverá nenhum impulso contrário ao seu movimento",
      ],
      leitura: [
        "Aquecimento do ENEM 2014: é o experimento mental que levou à primeira lei de Newton.",
        "Duas alternativas dizem que a velocidade fica constante; as diferenças estão no \"porquê\". Cuidado com a B: \"o impulso da descida continua a empurrá-la\" é a física de Aristóteles.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{plano horizontal sem atrito: } \\vec P + \\vec N = \\vec 0", "none", "peso e normal se anulam"],
          ["\\vec F_R = \\vec 0 \\Rightarrow \\vec a = \\vec 0", "implies", ""],
          ["\\vec v \\text{ constante para sempre}", "therefore", "1ª lei: inércia", "intermediate"],
        ]),
      ],
      fala: [
        ["No plano horizontal sem atrito, o peso e a normal se anulam. A resultante é zero, a aceleração é zero e a velocidade não muda: a esfera segue para sempre, procurando a altura de onde saiu e nunca a alcançando. É a inércia. Ninguém precisa empurrá-la.", ["q1-d"]],
      ],
      resposta: { latex: "\\vec v = \\text{constante}", text: "alternativa A" },
      macete: ["força muda a velocidade, não a mantém", "Se a resultante é nula, a velocidade fica constante — em módulo e direção. Alternativa que diz \"precisa de força para continuar\" é Aristóteles, e está errada."],
      fecho: [
        "Velocidade constante porque o impulso resultante é nulo: alternativa A.",
        "Macete: força não mantém movimento, força muda movimento. Toda alternativa que diz o contrário cai.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2019 · questão 106", titulo: "A tração no slackline",
      enunciado: [
        "No slackline, uma atleta de $80\\,\\text{kg}$ está parada no meio de uma fita presa a duas árvores. A fita cede, e cada lado faz um ângulo de $10^\\circ$ com a horizontal. ($g = 10\\,\\text{m/s}^2$, $\\cos 10^\\circ = 0{,}98$, $\\sin 10^\\circ = 0{,}17$)",
        "Qual a força que a fita exerce em cada uma das árvores por causa da presença da atleta?",
      ],
      alternativas: ["$4{,}0 \\times 10^{2}\\,\\text{N}$", "$4{,}1 \\times 10^{2}\\,\\text{N}$", "$8{,}0 \\times 10^{2}\\,\\text{N}$", "$2{,}4 \\times 10^{3}\\,\\text{N}$", "$4{,}7 \\times 10^{3}\\,\\text{N}$"],
      figura: DIAG("q2-fig", [-5.4, 5.4], [-1.6, 1.4], [
        sg([-5, 0.8], [0, 0], "ink"), sg([0, 0], [5, 0.8], "ink"),
        pt([0, 0], "ink", ""),
        vc([0, 0], [-2.4, 0.38], "data", "$T$"), vc([0, 0], [2.4, 0.38], "data", "$T$"),
        vc([0, 0], [0, -1.3], "red", "$P$"),
        { kind: "angle", vertex: [0, 0], from: [3, 0], to: [3, 0.48], radius: 1.6, label: "$10^\\circ$", ink: "variable", arrow: false, right: false },
      ], "md", "forças no ponto onde a atleta está"),
      leitura: [
        "ENEM 2019. A atleta está parada: equilíbrio. No ponto onde ela pisa, três forças: o peso para baixo e as duas trações ao longo da fita.",
        "As alternativas A e C são \"metade do peso\" e \"o peso inteiro\". A pegadinha é achar que a tração é da ordem do peso.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{horizontal: } T\\cos 10^\\circ = T\\cos 10^\\circ", "none", "as trações são iguais (simetria)"],
          ["\\text{vertical: } 2\\,T\\sin 10^\\circ = P = 800\\,\\text{N}", "none", ""],
          ["T = \\dfrac{800}{2 \\times 0{,}17} \\approx 2{,}35 \\times 10^{3}\\,\\text{N}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na horizontal, as componentes das trações se cancelam: são iguais por simetria. Na vertical, só as componentes $T\\sin 10^\\circ$ sustentam a atleta: duas delas valem o peso, 800 newtons. Como $\\sin 10^\\circ$ é só $0{,}17$, cada tração precisa ser enorme: cerca de 2 350 newtons.", ["q2-d"]],
      ],
      resposta: { latex: "T \\approx 2{,}4 \\times 10^{3}\\,\\text{N}", text: "alternativa D" },
      macete: ["ângulo pequeno, tração grande", "Fio quase horizontal sustentando um peso: $T = P/(2\\sin\\theta)$. Quanto menor o ângulo, maior a tração — é por isso que varais e fios de poste arrebentam quando muito esticados."],
      fecho: [
        "Cerca de $2{,}4 \\times 10^{3}$ newtons: três vezes o peso da atleta, alternativa D.",
        "Macete: com a fita quase reta, só uma pequena componente sustenta o peso. $T = P/(2\\sin\\theta)$ — e o seno de ângulo pequeno é pequeno.",
      ],
      duvidas: [["Por que não usei o cosseno?", "O cosseno dá as componentes horizontais, que se cancelam entre si. Só a vertical equilibra o peso."]],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2023 · questão 109", titulo: "Polia fixa e polia móvel",
      enunciado: [
        "Uma academia troca alguns aparelhos. No tipo 1, a carga $M_1$ é erguida por uma corda que passa por uma polia fixa; no tipo 2, a carga $M_2$ é presa a uma polia móvel, combinada com uma fixa. As cargas sobem com velocidade constante. Cordas inextensíveis e de massa desprezível, polias de massa desprezível e sem dissipação.",
        "Para que os usuários façam a mesma força $F$ nos dois aparelhos, qual deve ser a razão $M_2/M_1$?",
      ],
      alternativas: ["1/4", "1/2", "1", "2", "4"],
      figura: DIAG("q3-fig", [-0.6, 8.6], [-0.6, 4.6], [
        sg([0, 4.2], [3, 4.2], "ink", "none", "", false, "bold"), sg([5, 4.2], [8, 4.2], "ink", "none", "", false, "bold"),
        { kind: "circle", center: [1.5, 3.6], radius: 0.45, ink: "ink", fill: "none", dashed: false, label: "" },
        sg([1.05, 3.6], [1.05, 1.4], "ink"), sg([1.95, 3.6], [1.95, 1.8], "data", "end", "$F$"),
        { kind: "body", shape: "block", at: [1.05, 1], size: 0.6, ink: "variable", label: "$M_1$" },
        { kind: "circle", center: [6.5, 1.9], radius: 0.45, ink: "ink", fill: "none", dashed: false, label: "" },
        sg([6.05, 1.9], [6.05, 4.2], "ink"), sg([6.95, 1.9], [6.95, 4.2], "ink"),
        sg([6.5, 1.45], [6.5, 1], "ink"),
        { kind: "body", shape: "block", at: [6.5, 0.6], size: 0.6, ink: "variable", label: "$M_2$" },
        lbl([1.5, -0.2], "tipo 1: fixa", "ink", "center", "sm"), lbl([6.5, -0.2], "tipo 2: móvel", "ink", "center", "sm"),
      ], "md", "esquema: dois ramos de corda sustentam a polia móvel"),
      leitura: [
        "ENEM 2023. Velocidade constante: equilíbrio. A pergunta é quantos ramos de corda sustentam cada carga.",
        "Na polia fixa, um ramo só segura a carga. Na móvel, a carga pendura na polia, e a polia está apoiada em dois ramos da mesma corda.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{tipo 1: } F = M_1 g", "none", "a polia fixa só muda a direção"],
          ["\\text{tipo 2: } 2F = M_2 g", "none", "dois ramos, cada um com $F$"],
          ["\\dfrac{M_2}{M_1} = \\dfrac{2F}{F} = 2", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["No tipo 1, a corda tem a mesma tração dos dois lados da polia fixa: a força do usuário é o peso. No tipo 2, a polia móvel está pendurada em dois ramos da mesma corda, cada um com tração $F$: juntos sustentam $2F$. Com a mesma força, o aparelho 2 ergue o dobro da massa.", ["q3-d"]],
      ],
      resposta: { latex: "\\dfrac{M_2}{M_1} = 2", text: "alternativa D" },
      macete: ["conte os ramos", "Numa corda ideal a tração é a mesma em todo o comprimento. Conte quantos ramos sustentam a carga: a força necessária é o peso dividido por esse número. Polia fixa não conta."],
      fecho: [
        "Razão 2: alternativa D. E nada é de graça — o usuário puxa o dobro de corda para subir a carga a mesma altura.",
        "Macete: conte os ramos que sustentam a carga. Cada ramo carrega a mesma tração.",
      ],
      notas: "A figura é um esquema das duas montagens descritas no enunciado.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2016 · questão 82", titulo: "Arquimedes move um navio",
      enunciado: [
        "Conta-se que Arquimedes moveu um navio usando uma polia composta: polias móveis associadas a uma fixa, de modo que cada polia móvel dobra a força transmitida. Suponha um navio de $3\\,000\\,\\text{kg}$ sobre a areia de uma praia horizontal, com coeficiente de atrito estático $0{,}8$, e que Arquimedes puxe a corda com $400\\,\\text{N}$, paralelamente ao movimento. Cordas e polias ideais; $g = 10\\,\\text{m/s}^2$.",
        "Qual o número mínimo de polias móveis usadas?",
      ],
      alternativas: ["3", "6", "7", "8", "10"],
      leitura: [
        "ENEM 2016. Duas ideias: o navio só começa a se mover quando a força passa do atrito estático máximo; e cada polia móvel dobra a força.",
        "\"Número mínimo\" significa: a menor quantidade de polias que já supera o atrito máximo.",
      ],
      resolucao: [
        DER("q4-d", [
          ["f_{\\max} = \\mu N = 0{,}8 \\times 30\\,000 = 24\\,000\\,\\text{N}", "none", "praia horizontal: $N = P$", "data"],
          ["F_n = 400 \\times 2^{n}", "none", "cada polia móvel dobra"],
          ["2^{5} \\times 400 = 12\\,800 < 24\\,000;\\quad 2^{6} \\times 400 = 25\\,600 > 24\\,000", "implies", "", "intermediate"],
          ["n_{\\min} = 6", "therefore", ""],
        ]),
      ],
      fala: [
        ["Atrito estático máximo: $0{,}8$ vezes 30 000 newtons, 24 000. A força chega ao navio multiplicada por 2 a cada polia móvel: 400, 800, 1 600... Com cinco polias, 12 800 — ainda não move. Com seis, 25 600 — move.", ["q4-d"]],
      ],
      resposta: { latex: "n_{\\min} = 6", text: "alternativa B" },
      macete: ["potências de 2", "Em talhas em que cada polia móvel dobra a força, a vantagem é $2^n$. Calcule a razão necessária ($24\\,000/400 = 60$) e procure a menor potência de 2 acima dela: $2^6 = 64$."],
      fecho: [
        "Seis polias móveis: alternativa B.",
        "Macete: divida a força necessária pela aplicada (60) e ache a primeira potência de 2 que passa: 64, ou seja, 6 polias.",
      ],
      duvidas: [["Por que usar o atrito estático e não o cinético?", "Porque o navio está parado: o que impede o movimento começar é o estático máximo, $\\mu_e N$."]],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2027 · 1ª fase · questão 18", titulo: "A miçanga no aro que gira",
      enunciado: [
        "Um aro fino de raio $R$ e massa desprezível gira em torno de seu diâmetro vertical com velocidade angular constante $\\Omega$. Uma miçanga de massa $m$ desliza sem atrito ao longo do aro, sob a gravidade $g$.",
        "Qual o maior intervalo de $\\Omega$ em que sempre existe uma posição de equilíbrio estável num ângulo $\\theta_0 > 0$ (medido a partir do ponto mais baixo), vista do referencial que gira com o aro?",
      ],
      alternativas: ["$\\left]\\sqrt{g/R},\\, +\\infty\\right[$", "$\\left]\\sqrt{2g/R},\\, +\\infty\\right[$", "$\\left]0,\\, \\sqrt{g/R}\\right[$", "$\\left]0,\\, \\sqrt{2g/R}\\right[$", "$\\left]0,\\, +\\infty\\right[$"],
      figura: DIAG("q5-fig", [-2.8, 2.8], [-2.6, 2.8], [
        { kind: "circle", center: [0, 0], radius: 2, ink: "ink", fill: "none", dashed: false, label: "" },
        sg([0, -2.5], [0, 2.6], "gray", "none", "", true),
        { kind: "arc", center: [0, 2.3], radius: 0.4, startDeg: 200, endDeg: 340, ink: "gray", dashed: false, arrow: "end", label: "$\\Omega$" },
        pt([1.29, -1.53], "data", "$m$"),
        sg([0, 0], [1.29, -1.53], "gray", "none", "$R$", true),
        { kind: "angle", vertex: [0, 0], from: [0, -2], to: [1.29, -1.53], radius: 0.7, label: "$\\theta$", ink: "variable", arrow: false, right: false },
        vc([1.29, -1.53], [0.6, -0.71], "intermediate", "$N$"), vc([1.29, -1.53], [1.29, -2.5], "red", "$P$"),
      ], "sm", "a miçanga gira num círculo de raio $R\\sin\\theta$"),
      leitura: [
        "ITA 2027. A miçanga gira junto com o aro: descreve um círculo horizontal de raio $R\\sin\\theta$ em torno do eixo.",
        "Só duas forças: o peso e a normal do aro, que aponta para o centro do aro. A resultante tem de ser a força centrípeta, horizontal.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{vertical: } N\\cos\\theta = mg", "none", "não sobe nem desce"],
          ["\\text{horizontal: } N\\sin\\theta = m\\,\\Omega^2 R\\sin\\theta", "none", "centrípeta, raio $R\\sin\\theta$"],
          ["\\theta \\ne 0:\\; \\cos\\theta_0 = \\dfrac{g}{\\Omega^2 R}", "implies", "dividi uma pela outra", "intermediate"],
          ["\\cos\\theta_0 < 1 \\iff \\Omega > \\sqrt{g/R}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na vertical, a componente da normal equilibra o peso. Na horizontal, a outra componente faz a centrípeta do círculo de raio $R\\sin\\theta$. Dividindo, para $\\theta$ diferente de zero, o $\\sin\\theta$ se cancela e sobra $\\cos\\theta_0 = g/(\\Omega^2 R)$. Esse cosseno só é menor que 1 — ou seja, só existe ângulo fora do fundo — se $\\Omega^2 R > g$.", ["q5-d"]],
      ],
      resposta: { latex: "\\Omega > \\sqrt{\\dfrac{g}{R}}", text: "alternativa A" },
      macete: ["corte o fator comum, mas guarde a solução trivial", "Ao dividir por $\\sin\\theta$, você perde a solução $\\theta = 0$ (o fundo). As duas existem; a pergunta decide qual interessa. Acima de $\\sqrt{g/R}$, o fundo fica instável e a miçanga sobe para $\\theta_0$."],
      fecho: [
        "Para $\\Omega > \\sqrt{g/R}$ existe o equilíbrio em $\\theta_0$, e ele é estável — alternativa A. Abaixo disso, a única posição é o fundo do aro.",
        "Macete: na dinâmica circular, escreva a resultante igual à centrípeta com o raio certo — aqui, $R\\sin\\theta$ — e só então simplifique.",
      ],
      pads: [
        pad("q5-r1", "Por que o equilíbrio em θ₀ é estável?", "A questão pede estabilidade; a resolução principal só mostra a existência.", {
          anchor: "q5-d",
          elements: [
            T("q5-r1-q", "No referencial do aro, a força ao longo do aro (tangencial) sobre a miçanga é $F_t = mR\\sin\\theta\\,(\\Omega^2\\cos\\theta - g/R)$, positiva quando empurra para $\\theta$ maior."),
            DER("q5-r1-d", [
              ["\\theta \\text{ um pouco menor que } \\theta_0: \\cos\\theta > \\cos\\theta_0 \\Rightarrow F_t > 0", "none", "empurra para cima, em direção a $\\theta_0$"],
              ["\\theta \\text{ um pouco maior que } \\theta_0: \\cos\\theta < \\cos\\theta_0 \\Rightarrow F_t < 0", "none", "empurra para baixo, em direção a $\\theta_0$"],
              ["\\text{a força sempre devolve a miçanga a } \\theta_0 \\Rightarrow \\text{estável}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["No referencial que gira, aparece a força centrífuga. Somando com o peso e projetando ao longo do aro, a força tangencial tem o sinal de $\\Omega^2\\cos\\theta - g/R$.", ["q5-r1-q"]],
            ["Abaixo de $\\theta_0$ ela empurra a miçanga para cima; acima, para baixo. Ou seja, sempre de volta para $\\theta_0$: o equilíbrio é estável. E no fundo, para $\\Omega > \\sqrt{g/R}$, a força empurra para longe — o fundo virou instável.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2018 · 1ª fase · questão 16", titulo: "Massas entre três molas",
      enunciado: [
        "Três molas idênticas, de constante $k$ e comprimento natural $\\ell$, e duas pequenas massas iguais $m$ estão alinhadas na vertical entre o teto e o chão, que distam $3\\ell$: mola, massa, mola, massa, mola. O sistema está em equilíbrio. Retira-se a mola de baixo, e as massas descem $d_1$ (a de cima) e $d_2$ (a de baixo) até o novo equilíbrio.",
        "Quanto vale $d_2/d_1$?",
      ],
      alternativas: ["2", "3/2", "5/3", "4/3", "5/4"],
      figura: DIAG("q6-fig", [-1.6, 1.6], [-0.4, 6.4], [
        sg([-1.2, 6], [1.2, 6], "ink", "none", "teto", false, "bold"), sg([-1.2, 0], [1.2, 0], "ink", "none", "chão", false, "bold"),
        spring([0, 6], [0, 4.3], 7, "ink", "1"), { kind: "body", shape: "block", at: [0, 4.05], size: 0.45, ink: "data", label: "$m$" },
        spring([0, 3.8], [0, 2.2], 7, "ink", "2"), { kind: "body", shape: "block", at: [0, 1.95], size: 0.45, ink: "data", label: "$m$" },
        spring([0, 1.7], [0, 0], 7, "gray", "3"),
      ], "sm", "a mola 3 será retirada"),
      leitura: [
        "ITA 2018. Molas idênticas, e a soma dos comprimentos naturais é exatamente a distância entre teto e chão: $3\\ell$.",
        "Estratégia: chame de $e_1$, $e_2$ e $e_3$ as deformações (alongamento positivo) e escreva o equilíbrio de cada massa. A soma das deformações é zero, porque o comprimento total é fixo.",
      ],
      resolucao: [
        DER("q6-d", [
          ["e_1 + e_2 + e_3 = 0", "none", "comprimento total $= 3\\ell$"],
          ["\\text{massa de cima: } k e_1 = mg + k e_2;\\quad \\text{de baixo: } k e_2 = mg + k e_3", "none", "mola esticada puxa"],
          ["e_2 = 0,\\; e_1 = \\dfrac{mg}{k},\\; e_3 = -\\dfrac{mg}{k}", "implies", "antes", "intermediate"],
          ["\\text{sem a mola 3: } e_2' = \\dfrac{mg}{k},\\; e_1' = \\dfrac{2mg}{k}", "none", "cada mola sustenta o que está abaixo"],
          ["d_1 = e_1' - e_1 = \\dfrac{mg}{k};\\quad d_2 = d_1 + (e_2' - e_2) = \\dfrac{2mg}{k}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Antes: a soma das deformações é zero; e cada massa está em equilíbrio entre a mola de cima, que puxa para cima, e o peso mais a mola de baixo. Resolvendo, a mola do meio fica no comprimento natural, a de cima esticada de $mg/k$ e a de baixo comprimida de $mg/k$, empurrando para cima.", ["q6-d"]],
      ],
      resposta: { latex: "\\dfrac{d_2}{d_1} = 2", text: "alternativa A" },
      macete: ["cada mola segura o que está pendurado abaixo dela", "Numa coluna de molas e massas presa só em cima, a tração em cada mola é o peso de tudo o que está abaixo. Deslocamentos se somam de cima para baixo."],
      fecho: [
        "Depois de retirar a mola de baixo, cada mola sustenta o que está abaixo dela: a do meio segura $m$ e estica $mg/k$; a de cima segura $2m$ e estica $2mg/k$. A massa de cima desce $mg/k$; a de baixo desce isso mais o alongamento extra da mola do meio: $2mg/k$. Razão 2 — alternativa A.",
        "Macete: numa coluna pendurada, cada mola sustenta o peso de tudo abaixo dela, e os deslocamentos vão se somando para baixo.",
      ],
      notas: "A figura é um esquema da montagem descrita (massas pequenas, de dimensões desprezíveis).",
    }),

    fechamento([
      "força muda a velocidade; não é preciso força para mantê-la",
      "fio quase horizontal: $T = P/(2\\sin\\theta)$ — tração enorme",
      "polias: conte os ramos que sustentam a carga; a fixa só muda a direção",
      "atrito estático máximo $\\mu N$ é o limiar para começar a mover",
      "circular: resultante = centrípeta, com o raio até o eixo",
      "molas em coluna: cada uma sustenta o que está abaixo",
    ], [
      "Juntando: em todas, o primeiro passo foi o mesmo — isolar o corpo e desenhar as forças.",
      "Depois, equilíbrio é resultante zero e movimento circular é resultante centrípeta. Com isso se vai do slackline do ENEM à miçanga do ITA.",
    ]),
  ],
  simulator: {
    kind: "blocks",
    title: "Blocos empurrados",
    goal: "Ver a 2ª e a 3ª leis em dois blocos encostados.",
    params: [{ key: "F", value: 20 }, { key: "mA", value: 3 }, { key: "mB", value: 2 }, { key: "mu", value: 0 }],
    experiments: [
      { id: "e1", title: "Sem atrito", instruction: "F = 20 N empurra A (3 kg), que empurra B (2 kg).", params: [{ key: "F", value: 20 }, { key: "mA", value: 3 }, { key: "mB", value: 2 }, { key: "mu", value: 0 }], question: "Qual a aceleração e a força de contato entre A e B?", answer: "a = 20 ÷ 5 = 4 m/s²; o contato empurra B com 2 × 4 = 8 N, e B empurra A com 8 N para trás (3ª lei)." },
      { id: "e2", title: "Trocando a ordem", instruction: "Agora o bloco empurrado diretamente é o de 2 kg.", params: [{ key: "F", value: 20 }, { key: "mA", value: 2 }, { key: "mB", value: 3 }, { key: "mu", value: 0 }], question: "A aceleração muda? E a força de contato?", answer: "A aceleração continua 4 m/s², mas o contato passa a 3 × 4 = 12 N: quem está na frente precisa ser empurrado pelo que leva." },
      { id: "e3", title: "Com atrito", instruction: "Volte à ordem inicial com μ = 0,2.", params: [{ key: "F", value: 20 }, { key: "mA", value: 3 }, { key: "mB", value: 2 }, { key: "mu", value: 0.2 }], question: "Quanto vale a aceleração agora?", answer: "O atrito total é 0,2 × 50 = 10 N: a = (20 − 10) ÷ 5 = 2 m/s²." },
    ],
    studentQuestions: [{ question: "Se A empurra B com 8 N e B empurra A com 8 N, por que eles se movem?", answer: "Porque essas forças agem em corpos diferentes e não se cancelam. O conjunto acelera por causa da força externa F." }],
  },
};
