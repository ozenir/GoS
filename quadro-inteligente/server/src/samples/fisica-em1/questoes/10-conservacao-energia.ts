/**
 * Física · 1º ano EM — Questões da Aula 13: energia potencial e conservação da energia mecânica.
 * ENEM 2012 (Q50), ENEM 2018 (Q131), ENEM 2022 (Q112), ENEM 2015 (Q70), ITA 2022 (Q4) e ITA 2025 (Q14).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pt, sg, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_ENERGIA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: conservação da energia mecânica",
    statement:
      "Seis questões de provas reais sobre energia potencial e conservação da energia mecânica: 1 aquecimento (ENEM 2012), 3 no nível do ENEM (2018, 2022 e 2015) e 2 no nível do ITA (2022 e 2025).",
    subject: "Física",
    topic: "Conservação da energia mecânica — questões de ENEM e ITA",
    subtopics: ["Energia potencial elástica", "Proporcionalidade entre deformação e velocidade", "Tração no ponto mais baixo", "Alcance e constante elástica", "Normal no fim de uma rampa curva", "Energia e colisão em sequência"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar a conservação da energia mecânica com energias potenciais gravitacional e elástica e combiná-la com a dinâmica do movimento circular (BNCC EM13CNT101).",
    prerequisites: ["Aula 13: conservação da energia mecânica", "Aula 7: movimento circular", "Aula 8: leis de Newton"],
    finalAnswer: "1-E; 2-B; 3-D (450 N); 4-B (1/2); 5-A ($mg(1 + 2H/R)$); 6-A ($\\tfrac12\\sqrt{2a_0\\ell + 4gR}$).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Achar que, para quadruplicar a velocidade, é preciso deformar a mola 16 vezes mais.",
        why: "Lembra que a energia vai com o quadrado, mas aplica o quadrado do lado errado.",
        correction: "$\\tfrac12 kx^2 = \\tfrac12 mv^2 \\Rightarrow v = x\\sqrt{k/m}$: $v$ é proporcional a $x$. Velocidade ×4 pede deformação ×4.",
        stepId: "q2b",
      },
      {
        mistake: "Usar $T = mg$ no ponto mais baixo do balanço.",
        why: "Esquece que ali a criança está em movimento circular.",
        correction: "No ponto mais baixo, $T - mg = mv^2/L$; com $v^2 = 2gL$ (soltando de 90°), $T = 3mg$.",
        stepId: "q3b",
      },
      {
        mistake: "Esquecer de dividir a carga entre as duas cordas.",
        why: "Calcula a tração total e a compara com a de uma corda só.",
        correction: "Cada um dos dois segmentos sustenta metade: $3mg/2 = 360\\,\\text{N}$; com 25% de folga, 450 N.",
        stepId: "q3b",
      },
    ],
    siblingProblem: {
      statement:
        "No balanço do ENEM 2022, qual seria a tração em cada corda, no ponto mais baixo, se o ângulo máximo com a vertical fosse $60^\\circ$? (Criança de 24 kg, $g = 10\\,\\text{m/s}^2$.)",
      data: ["$m = 24\\,\\text{kg}$", "$\\theta_{\\max} = 60^\\circ$"],
      hint: "A altura de queda é $L(1 - \\cos 60^\\circ) = L/2$.",
      answer: "$v^2 = 2g \\cdot L/2 = gL$; $T_{\\text{total}} = mg + mv^2/L = 2mg = 480\\,\\text{N}$; em cada corda, $240\\,\\text{N}$.",
    },
  },
  steps: [
    abertura("Conservação da energia", [
      ["tranquila", "ENEM 2012", "o carrinho de corda"],
      ["enem", "ENEM 2018", "o lançador de mola"],
      ["enem", "ENEM 2022", "a corda do balanço"],
      ["enem", "ENEM 2015", "estilingue duro e mole"],
      ["ita", "ITA 2022", "a normal no fim do escorregador"],
      ["ita", "ITA 2025", "trilho, looping e colisão"],
    ], [
      "Hoje, as questões da Aula 13. Sem atrito, a energia mecânica só muda de forma: cinética, potencial gravitacional, potencial elástica.",
      "O ENEM explora as conversões e as proporções; o ITA junta a energia com a força centrípeta, que diz quanto a pista ou a corda precisa puxar.",
      "Receita: energia para achar a velocidade; Newton com a centrípeta para achar a força.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2012 · questão 50", titulo: "O carrinho de corda",
      enunciado: [
        "Nos carrinhos de brinquedo movidos a corda, uma mola é comprimida quando a criança puxa o carrinho para trás. Ao ser solto, o carrinho entra em movimento enquanto a mola volta à sua forma inicial.",
        "O processo de conversão de energia que ocorre no carrinho também se verifica em:",
      ],
      alternativas: ["um dínamo", "um freio de automóvel", "um motor a combustão", "uma usina hidroelétrica", "uma atiradeira (estilingue)"],
      leitura: [
        "Aquecimento do ENEM 2012. Primeiro identifique a conversão no carrinho; depois procure o aparelho que faz a mesma.",
        "No carrinho, a energia fica guardada na deformação da mola e depois vira movimento.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{carrinho: } E_{\\text{elástica}} \\to E_c", "none", ""],
          ["\\text{estilingue: } E_{\\text{elástica (borracha)}} \\to E_c \\text{ (pedra)}", "none", "a mesma conversão", "intermediate"],
          ["\\text{dínamo: } E_c \\to \\text{elétrica};\\; \\text{freio: } E_c \\to \\text{térmica};\\; \\text{motor: química} \\to E_c;\\; \\text{usina: } E_{pg} \\to \\text{elétrica}", "none", "as outras"],
        ]),
      ],
      fala: [
        ["No carrinho, a mola deformada guarda energia potencial elástica, que vira energia cinética. No estilingue é igual: a borracha esticada guarda energia elástica e a devolve como energia cinética da pedra. Os outros aparelhos fazem outras conversões: o dínamo gera eletricidade, o freio esquenta, o motor queima combustível, a usina usa a queda d'água.", ["q1-d"]],
      ],
      resposta: { latex: "E_{\\text{elástica}} \\to E_c", text: "alternativa E" },
      macete: ["escreva a seta da conversão", "Em questões de \"mesma transformação\", escreva \"de quê → para quê\" para cada opção. A resposta é a que tem a seta idêntica."],
      fecho: [
        "A atiradeira: alternativa E.",
        "Macete: escreva a seta \"forma inicial → forma final\" de cada alternativa e compare.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2018 · questão 131", titulo: "O lançador de mola",
      enunciado: [
        "Um projetista quer construir um brinquedo que lance um pequeno cubo ao longo de um trilho horizontal, com velocidade de lançamento ajustável. Ele usa uma mola comprimida num trilho em que o atrito pode ser desprezado.",
        "Para que a velocidade de lançamento seja aumentada quatro vezes, o projetista deve:",
      ],
      alternativas: [
        "manter a mesma mola e aumentar duas vezes a sua deformação",
        "manter a mesma mola e aumentar quatro vezes a sua deformação",
        "manter a mesma mola e aumentar dezesseis vezes a sua deformação",
        "trocar a mola por outra de constante elástica duas vezes maior e manter a deformação",
        "trocar a mola por outra de constante elástica quatro vezes maior e manter a deformação",
      ],
      leitura: [
        "ENEM 2018. Questão de proporção: não há números, só \"quantas vezes\".",
        "A energia elástica vira cinética. Escreva a igualdade e isole $v$ — a resposta aparece na forma da fórmula.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\dfrac{k x^2}{2} = \\dfrac{m v^2}{2}", "none", "sem atrito"],
          ["v = x\\,\\sqrt{\\dfrac{k}{m}}", "implies", "", "intermediate"],
          ["v \\propto x \\quad\\text{e}\\quad v \\propto \\sqrt k", "therefore", ""],
        ]),
      ],
      fala: [
        ["Toda a energia da mola vira energia cinética do cubo. Igualando e isolando: $v = x\\sqrt{k/m}$. A velocidade é diretamente proporcional à deformação: quatro vezes mais deformação, quatro vezes mais velocidade. Trocar a mola funciona pior: a velocidade vai com a raiz de $k$ — para quadruplicar, $k$ teria de ser 16 vezes maior.", ["q2-d"]],
      ],
      resposta: { latex: "x \\to 4x", text: "alternativa B" },
      macete: ["isole a grandeza pedida", "Em perguntas de \"quantas vezes\", isole a grandeza pedida e leia os expoentes: $v \\propto x^1$ e $v \\propto k^{1/2}$. Com $k$ ×4, $v$ só dobraria."],
      fecho: [
        "Mesma mola, deformação quatro vezes maior: alternativa B. A C é de quem eleva ao quadrado do lado errado.",
        "Macete: isole $v$ e leia os expoentes — eles dizem quantas vezes cada coisa precisa mudar.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2022 · questão 112", titulo: "A corda do balanço",
      enunciado: [
        "Um pai constrói um balanço com dois segmentos paralelos e iguais da mesma corda, que prendem uma tábua a uma barra horizontal. Por segurança, ele escolhe uma corda com tensão de ruptura 25% maior que a tensão máxima calculada considerando: o ângulo máximo do balanço com a vertical é $90^\\circ$, e as crianças o usarão até atingirem $24\\,\\text{kg}$. Ele trata a criança como uma partícula em movimento circular, usa $g = 10\\,\\text{m/s}^2$ e despreza as forças dissipativas.",
        "Qual é a tensão de ruptura da corda escolhida?",
      ],
      alternativas: ["120 N", "300 N", "360 N", "450 N", "900 N"],
      figura: DIAG("q3-fig", [-3, 3], [-2.8, 0.6], [
        sg([-2.6, 0], [2.6, 0], "ink", "none", "", false, "bold"),
        sg([0, 0], [0, -2.2], "gray", "none", "$L$", true),
        { kind: "arc", center: [0, 0], radius: 2.2, startDeg: 180, endDeg: 270, ink: "variable", dashed: true, arrow: "end", label: "" },
        pt([-2.2, 0], "variable", "solta a $90^\\circ$"), pt([0, -2.2], "red", "$T_{\\max}$"),
        vc([0, -2.2], [0, -1.2], "data", "$T$"),
      ], "sm", "a tração é máxima no ponto mais baixo"),
      leitura: [
        "ENEM 2022. Onde a corda é mais exigida? No ponto mais baixo: ali a velocidade é máxima e a corda precisa, além de sustentar o peso, fazer a força centrípeta.",
        "Três etapas: velocidade no ponto mais baixo (energia), tração total (centrípeta), e a divisão entre as duas cordas com a folga de 25%.",
      ],
      resolucao: [
        DER("q3-d", [
          ["mgL = \\dfrac{m v^2}{2} \\Rightarrow v^2 = 2gL", "none", "desce $L$ a partir de $90^\\circ$"],
          ["T - mg = \\dfrac{m v^2}{L} = 2mg \\Rightarrow T = 3mg = 720\\,\\text{N}", "implies", "centrípeta no ponto mais baixo", "intermediate"],
          ["\\text{cada corda: } \\dfrac{720}{2} = 360\\,\\text{N}", "implies", "dois segmentos"],
          ["T_{\\text{ruptura}} = 1{,}25 \\times 360 = 450\\,\\text{N}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Solta a 90 graus, a criança desce um comprimento de corda $L$: $v^2 = 2gL$. No ponto mais baixo, a tração menos o peso é a centrípeta, $mv^2/L = 2mg$. Então a tração total é três vezes o peso: 720 N. Divididos pelas duas cordas, 360 N em cada; com 25% de folga, 450 N.", ["q3-d"]],
      ],
      resposta: { latex: "T_{\\text{ruptura}} = 450\\,\\text{N}", text: "alternativa D" },
      macete: ["3mg no ponto mais baixo", "Pêndulo solto da horizontal: no ponto mais baixo, $T = 3mg$, qualquer que seja o comprimento. Guarde esse resultado — aparece em várias provas."],
      fecho: [
        "450 newtons: alternativa D. A C (360 N) é de quem esquece a folga; a E, de quem esquece de dividir pelas duas cordas.",
        "Macete: solto da horizontal, $T = 3mg$ no ponto mais baixo. O $L$ sempre se cancela.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2015 · questão 70", titulo: "Estilingue duro e mole",
      enunciado: [
        "Um garoto encontrou dois modelos de estilingue: um com borracha \"dura\" e outro com borracha \"mole\". A constante elástica da borracha dura é o dobro da mole: $k_d = 2\\,k_m$. Ele aplica a mesma força nos dois e lança a pedra nas mesmas condições (mesmo ângulo).",
        "Qual a razão $D_d/D_m$ entre os alcances horizontais?",
      ],
      alternativas: ["1/4", "1/2", "1", "2", "4"],
      leitura: [
        "ENEM 2015. A intuição engana: borracha dura parece mais forte. Mas a força aplicada é a mesma — e com a mesma força, a borracha mole estica mais.",
        "Cadeia de proporções: força → deformação → energia guardada → velocidade → alcance.",
      ],
      resolucao: [
        DER("q4-d", [
          ["F = k\\,x \\Rightarrow x = \\dfrac{F}{k}", "none", "mesma força"],
          ["E_{el} = \\dfrac{k x^2}{2} = \\dfrac{F^2}{2k} \\propto \\dfrac{1}{k}", "implies", "a mole guarda mais energia", "intermediate"],
          ["v^2 \\propto E_{el} \\propto \\dfrac1k;\\quad D = \\dfrac{v^2 \\sin 2\\theta}{g} \\propto v^2", "implies", "Aula 6"],
          ["\\dfrac{D_d}{D_m} = \\dfrac{k_m}{k_d} = \\dfrac12", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Com a mesma força, a deformação é $F/k$: a borracha dura estica a metade. A energia guardada é $kx^2/2 = F^2/(2k)$: a dura guarda metade da energia. Essa energia vira cinética, então $v^2$ da pedra é a metade. E o alcance, para o mesmo ângulo, é proporcional a $v^2$: a metade.", ["q4-d"]],
      ],
      resposta: { latex: "\\dfrac{D_d}{D_m} = \\dfrac12", text: "alternativa B" },
      macete: ["mesma força × mesma deformação", "Com a mesma força, a mola mais mole guarda MAIS energia ($F^2/2k$). Com a mesma deformação, a mais dura guarda mais ($kx^2/2$). Leia qual grandeza é mantida."],
      fecho: [
        "Metade: alternativa B. A borracha dura lança mais longe só se você conseguir esticá-la o mesmo tanto — o que exige força maior.",
        "Macete: veja o que é mantido. Mesma força favorece a mola mole; mesma deformação favorece a dura.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2022 · 1ª fase · questão 4", titulo: "A normal no fim do escorregador",
      enunciado: [
        "Uma criança de massa $m$ desce um escorregador liso, cujo raio de curvatura é constante e igual a $R$. A plataforma de cima está a uma altura $H$ do solo, e a criança chega embaixo deslocando-se praticamente na horizontal.",
        "Qual é a intensidade da força normal da rampa sobre a criança imediatamente antes de chegar ao solo?",
      ],
      alternativas: ["$mg\\left(1 + \\dfrac{2H}{R}\\right)$", "$mg\\left(1 + \\dfrac{H}{R}\\right)$", "$mg$", "$mg\\left(1 - \\dfrac{H}{R}\\right)$", "$mg\\left(1 - \\dfrac{2H}{R}\\right)$"],
      figura: DIAG("q5-fig", [-0.6, 4.8], [-0.4, 4.6], [
        sg([-0.4, 0], [4.6, 0], "ink"),
        { kind: "arc", center: [4, 4], radius: 4, startDeg: 180, endDeg: 270, ink: "data", dashed: false, arrow: "none", label: "" },
        pt([0, 4], "variable", "$H$"), pt([4, 0], "red", ""),
        sg([4, 4], [4, 0.1], "gray", "none", "$R$", true),
        vc([4, 0.05], [4, 1.4], "intermediate", "$N$"),
        lbl([4.2, 4], "centro", "gray", "right", "sm"),
      ], "sm", "no fim, a criança está no ponto mais baixo de um arco de raio $R$"),
      leitura: [
        "ITA 2022. Em baixo, a criança ainda está sobre o arco: é o ponto mais baixo de uma curva de raio $R$, com o centro acima dela.",
        "Energia para a velocidade; centrípeta para a normal. A resposta tem de ser maior que $mg$ — é por isso que a gente se sente \"pesado\" no fundo de uma montanha-russa.",
      ],
      resolucao: [
        DER("q5-d", [
          ["mgH = \\dfrac{m v^2}{2} \\Rightarrow v^2 = 2gH", "none", "sem atrito"],
          ["N - mg = \\dfrac{m v^2}{R}", "none", "centro acima: resultante para cima"],
          ["N = mg + \\dfrac{2mgH}{R} = mg\\left(1 + \\dfrac{2H}{R}\\right)", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Pela energia, a velocidade embaixo é $\\sqrt{2gH}$. No ponto mais baixo do arco, o centro da curva está acima: a resultante, normal menos peso, aponta para cima e é a centrípeta. Substituindo $v^2$: $N = mg(1 + 2H/R)$.", ["q5-d"]],
      ],
      resposta: { latex: "N = mg\\left(1 + \\dfrac{2H}{R}\\right)", text: "alternativa A" },
      macete: ["fundo da curva: N > mg", "No fundo de uma curva (centro acima), $N = mg + mv^2/R$; no alto de uma lombada (centro abaixo), $N = mg - mv^2/R$. E com $v^2 = 2gH$ vindo da energia, as massas e os $g$ se organizam sozinhos."],
      fecho: [
        "Alternativa A. Se o escorregador fosse um quarto de círculo, $H = R$ e $N = 3mg$ — o mesmo $3mg$ do balanço.",
        "Macete: energia dá $v^2$; centrípeta dá a força. No fundo, normal maior que o peso.",
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2025 · 1ª fase · questão 14", titulo: "Trilho, looping e colisão",
      enunciado: [
        "Um pequeno carrinho, num trilho contido num plano vertical, parte do repouso em A e percorre a distância $\\ell$ até B com aceleração constante $a_0$. Em B entra num trecho circular de raio $R$ e, sob a ação apenas da gravidade, desce até C, ponto diametralmente oposto a B ($2R$ abaixo). De C segue em movimento retilíneo uniforme até D, onde colide de forma perfeitamente inelástica com outro carrinho idêntico, em repouso. Não há atrito.",
        "Qual a velocidade dos carrinhos imediatamente após a colisão?",
      ],
      alternativas: ["$\\tfrac12\\sqrt{2a_0\\ell + 4gR}$", "$\\tfrac12\\sqrt{2a_0\\ell + gR}$", "$\\sqrt{a_0\\ell + 2gR}$", "$\\tfrac12\\sqrt{2a_0\\ell + 2gR}$", "$\\sqrt{2a_0\\ell + 2gR}$"],
      leitura: [
        "ITA 2025, aplicado em 2024. Quatro trechos e uma ferramenta para cada: MUV de A a B, energia de B a C, MU de C a D, e a colisão em D.",
        "A colisão é assunto da próxima aula; aqui basta a ideia: dois carrinhos iguais que grudam dividem a mesma quantidade de movimento — a velocidade cai à metade.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{AB (MUV): } v_B^2 = 2a_0\\ell", "none", "Torricelli"],
          ["\\text{BC (energia): } \\dfrac{v_B^2}{2} + g\\,2R = \\dfrac{v_C^2}{2} \\Rightarrow v_C^2 = 2a_0\\ell + 4gR", "none", "desce $2R$", "intermediate"],
          ["\\text{CD (MU): } v_D = v_C", "none", ""],
          ["\\text{D: } m v_D = 2m\\,u \\Rightarrow u = \\dfrac{v_D}{2} = \\dfrac12\\sqrt{2a_0\\ell + 4gR}", "therefore", "quantidade de movimento (Aula 15)", "intermediate"],
        ]),
      ],
      fala: [
        ["De A a B, Torricelli: $v_B^2 = 2a_0\\ell$. De B a C só a gravidade trabalha e o carrinho desce $2R$: a energia cinética ganha $mg \\cdot 2R$, e $v_C^2 = 2a_0\\ell + 4gR$. De C a D a velocidade não muda. Na colisão, a quantidade de movimento $mv$ se conserva e passa a ser dividida por $2m$: a velocidade cai à metade.", ["q6-d"]],
      ],
      resposta: { latex: "u = \\tfrac12\\sqrt{2a_0\\ell + 4gR}", text: "alternativa A" },
      macete: ["uma ferramenta por trecho", "Problemas em etapas: identifique o que vale em cada trecho (MUV, energia, MU, quantidade de movimento) e passe só a velocidade de um para o outro. Energia não se conserva na colisão inelástica — por isso ela é tratada à parte."],
      fecho: [
        "Alternativa A. As erradas são de quem esquece a descida de $2R$ (usa $R$ ou $gR$) ou o fator $\\tfrac12$ da colisão.",
        "Macete: uma ferramenta por trecho e uma única informação passada adiante — a velocidade.",
      ],
      notas: "O trecho BC e a posição de C (2R abaixo de B) vêm da figura da prova; a resolução oficial usa essa queda de 2R.",
    }),

    fechamento([
      "escreva a seta da conversão de energia",
      "$v = x\\sqrt{k/m}$: velocidade proporcional à deformação",
      "pêndulo solto da horizontal: $T = 3mg$ embaixo",
      "mesma força: mola mole guarda mais energia ($F^2/2k$)",
      "fundo de curva: $N = mg + mv^2/R$, com $v^2$ da energia",
      "problemas em etapas: uma ferramenta por trecho",
    ], [
      "Juntando: a conservação da energia deu as velocidades em todas as questões.",
      "E quando a pergunta era uma força — tração no balanço, normal no escorregador —, a segunda lei com a centrípeta fechou a conta.",
    ]),
  ],
  simulator: {
    kind: "energy_ramp",
    title: "A rampa de skate",
    goal: "Ver a energia potencial virar cinética e a velocidade crescer com a raiz da altura.",
    params: [{ key: "h", value: 5 }, { key: "m", value: 24 }, { key: "loss", value: 0 }, { key: "g", value: 10 }],
    experiments: [
      { id: "e1", title: "Descida de 5 m", instruction: "Criança de 24 kg descendo 5 m sem atrito.", params: [{ key: "h", value: 5 }, { key: "m", value: 24 }, { key: "loss", value: 0 }, { key: "g", value: 10 }], question: "Qual a velocidade no ponto mais baixo?", answer: "v = √(2gh) = 10 m/s, com qualquer massa." },
      { id: "e2", title: "Quatro vezes mais alto", instruction: "A mesma criança, de 20 m.", params: [{ key: "h", value: 20 }, { key: "m", value: 24 }, { key: "loss", value: 0 }, { key: "g", value: 10 }], question: "A velocidade quadruplica?", answer: "Não, dobra: 20 m/s. A altura vai com v², como a deformação ao quadrado vai com v² na mola." },
      { id: "e3", title: "Com perdas", instruction: "De novo 5 m, agora dissipando 36% da energia.", params: [{ key: "h", value: 5 }, { key: "m", value: 24 }, { key: "loss", value: 36 }, { key: "g", value: 10 }], question: "Que velocidade sobra embaixo?", answer: "Sobra 64% da energia: v = 10 × √0,64 = 8 m/s." },
    ],
    studentQuestions: [{ question: "Por que a massa não muda a velocidade?", answer: "Porque a energia potencial e a cinética são as duas proporcionais à massa: em $mgh = mv^2/2$, a massa se cancela." }],
  },
};
