/**
 * Física · 1º ano EM — Questões da Aula 15: impulso, quantidade de movimento e colisões.
 * ENEM 2024 (Q91), ENEM 2022 (Q105), ENEM 2019 (Q111), ENEM 2026 (Q111), ITA 2022 (Q2) e ITA 2018 (Q11).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, pt, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_MOMENTO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: impulso, quantidade de movimento e colisões",
    statement:
      "Seis questões de provas reais sobre impulso e colisões: 1 aquecimento (ENEM 2024), 3 no nível do ENEM (2022, 2019 e 2026) e 2 no nível do ITA (2022 e 2018).",
    subject: "Física",
    topic: "Impulso e colisões — questões de ENEM e ITA",
    subtopics: ["Zona de deformação", "Impulso e força média", "Colisão com retorno", "Divisão de energia numa reação", "Coeficiente de restituição", "Colisão elástica"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Usar o teorema do impulso ($F\\,\\Delta t = \\Delta Q$), a conservação da quantidade de movimento e o coeficiente de restituição para analisar colisões (BNCC EM13CNT101).",
    prerequisites: ["Aula 15: impulso e quantidade de movimento", "Aula 13: energia", "Aula 4: queda livre"],
    finalAnswer: "1-B; 2-A; 3-A (2 tijolos); 4-E (16 MeV); 5-D (11); 6-E (7/5).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Dizer que a zona de deformação \"consome a quantidade de movimento\" do sistema.",
        why: "Confunde quantidade de movimento (que se conserva no sistema isolado) com energia cinética (que é dissipada).",
        correction: "No sistema isolado carro + ocupantes + parede, a quantidade de movimento total se conserva; o que a deformação faz é absorver energia cinética e alongar o tempo do choque.",
        stepId: "q1b",
      },
      {
        mistake: "Achar que a colisão que para o carro exerce mais força que a que o faz voltar.",
        why: "Pensa que \"parar de vez\" é mais violento.",
        correction: "Voltando, a variação da quantidade de movimento é maior ($Q$ inverte o sinal). Com o mesmo $\\Delta t$, a força média é maior nos pneus.",
        stepId: "q2b",
      },
      {
        mistake: "Errar o sinal das velocidades na colisão vertical.",
        why: "Usa módulos em vez de componentes com sinal.",
        correction: "Fixe um eixo (para cima positivo) e escreva cada velocidade com sinal: $v_A = -2v$, $v_B = +v$.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "(Baseada no ENEM 2016) Num trilho de ar, um carrinho de 150,0 g a 15 cm/s colide com outro em repouso, e os dois seguem juntos a 5 cm/s. Qual a massa do segundo carrinho? Que fração da energia cinética se perdeu?",
      data: ["$m_1 = 150{,}0\\,\\text{g}$, $v_1 = 15\\,\\text{cm/s}$", "juntos: $v' = 5\\,\\text{cm/s}$"],
      hint: "Quantidade de movimento antes = depois.",
      answer: "$150 \\times 15 = (150 + m_2) \\times 5 \\Rightarrow m_2 = 300{,}0\\,\\text{g}$. A energia cai de $\\tfrac12 \\cdot 150 \\cdot 15^2$ para $\\tfrac12 \\cdot 450 \\cdot 5^2$: sobra $1/3$, perdem-se $2/3$.",
    },
  },
  steps: [
    abertura("Impulso e colisões", [
      ["tranquila", "ENEM 2024", "a zona de deformação dos carros"],
      ["enem", "ENEM 2022", "barreira de pneus × barreira deformável"],
      ["enem", "ENEM 2019", "o tijolo e o capacete"],
      ["enem", "ENEM 2026", "a energia do nêutron na fusão"],
      ["ita", "ITA 2022", "colisão no ar com restituição"],
      ["ita", "ITA 2018", "colisão elástica entre massas em órbita"],
    ], [
      "Hoje, as questões da Aula 15. O ENEM adora segurança no trânsito: cinto, airbag, zona de deformação. E todas se explicam com o impulso: $F\\,\\Delta t = \\Delta Q$.",
      "Depois vêm as colisões: a quantidade de movimento do sistema se conserva; a energia, só nas elásticas.",
      "Em toda colisão, escolha um sentido positivo e escreva as velocidades com sinal. Metade dos erros vem daí.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2024 · questão 91", titulo: "A zona de deformação",
      enunciado: [
        "Muita gente acha que carros rígidos são mais seguros, mas desde 1958 os carros são projetados com partes que se deformam facilmente. Além de cinto e airbag, os carros modernos têm uma \"zona de deformação\" na frente.",
        "Considerando o carro, seus ocupantes e a parede como um sistema isolado, a zona de deformação aumenta a segurança porque, durante a colisão, a deformação da estrutura:",
      ],
      alternativas: ["aciona os airbags do veículo", "absorve a energia cinética do sistema", "consome a quantidade de movimento do sistema", "cria uma barreira de proteção para seus ocupantes", "diminui a velocidade do centro de massa do sistema"],
      leitura: [
        "Aquecimento do ENEM 2024. A expressão-chave é \"sistema isolado\": ela diz o que se conserva e o que não.",
        "Num sistema isolado a quantidade de movimento total não muda — então as alternativas C e E, que falam em consumi-la ou mudar o centro de massa, já caem.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{sistema isolado} \\Rightarrow Q_{\\text{total}} \\text{ constante}", "none", "elimina C e E"],
          ["\\text{colisão inelástica} \\Rightarrow E_c \\text{ vira deformação e calor}", "none", ""],
          ["\\text{a lataria absorve a energia; o choque dura mais} \\Rightarrow F \\text{ menor nos ocupantes}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Em sistema isolado, a quantidade de movimento total se conserva — nada a \"consome\". O que desaparece numa batida é a energia cinética, que vira deformação, som e calor. A zona de deformação faz esse trabalho na lataria, e não nos corpos dos ocupantes; e, ao amassar, ela alonga o tempo da colisão, diminuindo a força.", ["q1-d"]],
      ],
      resposta: { latex: "\\text{absorve } E_c", text: "alternativa B" },
      macete: ["conserva Q, dissipa Ec", "Em colisões, a quantidade de movimento do sistema isolado se conserva sempre; a energia cinética se conserva só nas elásticas. Alternativa que diz \"consome a quantidade de movimento\" está errada por definição."],
      fecho: [
        "Absorve a energia cinética: alternativa B.",
        "Macete: sistema isolado conserva a quantidade de movimento. O que se perde numa batida é energia cinética — melhor que a lataria a absorva do que as pessoas.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2022 · questão 105", titulo: "Pneus ou blocos deformáveis?",
      enunciado: [
        "Num autódromo, um carro pode derrapar e bater num muro. Opção 1: uma barreira de pneus, que aumenta a duração da colisão e faz o carro voltar com velocidade reduzida. Opção 2: uma barreira de blocos de material deformável, que aumenta a duração da colisão tanto quanto os pneus, mas o carro não volta.",
        "Comparando as duas situações, como ficam a força média exercida sobre o carro e a energia mecânica dissipada?",
      ],
      alternativas: [
        "a força é maior na colisão com a barreira de pneus, e a energia dissipada é maior na colisão com a barreira de blocos",
        "a força é maior na colisão com a barreira de blocos, e a energia dissipada é maior na colisão com a barreira de pneus",
        "a força é maior na colisão com a barreira de blocos, e a energia dissipada é a mesma nas duas situações",
        "a força é maior na colisão com a barreira de pneus, e a energia dissipada é maior na colisão com a barreira de pneus",
        "a força é maior na colisão com a barreira de blocos, e a energia dissipada é maior na colisão com a barreira de blocos",
      ],
      leitura: [
        "ENEM 2022. Mesmo carro, mesma velocidade de chegada, mesmo tempo de colisão. A diferença: com pneus ele volta; com blocos, para.",
        "Força média vem do impulso, $F\\,\\Delta t = \\Delta Q$. Energia dissipada é a energia cinética que some. São duas contas diferentes — e dão respostas \"opostas\".",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{blocos: } \\Delta Q = 0 - (m v) = -m v", "none", "para"],
          ["\\text{pneus: } \\Delta Q = (-m v') - m v = -m(v + v')", "none", "volta: $Q$ troca de sinal"],
          ["|\\Delta Q|_{\\text{pneus}} > |\\Delta Q|_{\\text{blocos}},\\; \\text{mesmo } \\Delta t \\Rightarrow F_{\\text{pneus}} > F_{\\text{blocos}}", "therefore", "", "intermediate"],
          ["E_{\\text{diss}}: \\text{blocos} = \\tfrac12 m v^2;\\; \\text{pneus} = \\tfrac12 m (v^2 - v'^2) \\Rightarrow \\text{maior nos blocos}", "none", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Força: nos blocos, a quantidade de movimento vai de $mv$ a zero. Nos pneus, vai de $mv$ a $-mv'$: a variação é maior, porque é preciso parar o carro e ainda mandá-lo de volta. Com o mesmo tempo, a força média é maior nos pneus. Energia: nos blocos, toda a energia cinética some; nos pneus, sobra a do retorno. Dissipa mais nos blocos.", ["q2-d"]],
      ],
      resposta: { latex: "F_{\\text{pneus}} > F_{\\text{blocos}};\\; E_{\\text{diss, blocos}} > E_{\\text{diss, pneus}}", text: "alternativa A" },
      macete: ["quicar dói mais", "Voltar exige mais impulso que parar: $\\Delta Q$ inclui a parada e o retorno. Por isso um corpo que quica recebe mais força média que um que \"morre\" no choque — e por isso a energia dissipada é menor quando ele quica."],
      fecho: [
        "Força maior nos pneus e energia dissipada maior nos blocos: alternativa A.",
        "Macete: quicar aumenta o impulso e diminui a energia dissipada. Parece contraditório, mas são grandezas diferentes.",
      ],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2019 · questão 111", titulo: "O tijolo e o capacete",
      enunciado: [
        "Um tijolo de $2{,}5\\,\\text{kg}$ cai em queda livre de uma altura de $5\\,\\text{m}$ sobre o capacete de um operário. O impacto dura até $0{,}5\\,\\text{s}$. Use $g = 10\\,\\text{m/s}^2$ e despreze a resistência do ar.",
        "A força impulsiva média gerada por esse impacto equivale ao peso de quantos tijolos iguais?",
      ],
      alternativas: ["2", "5", "10", "20", "50"],
      leitura: [
        "ENEM 2019. Duas etapas: queda livre para achar a velocidade de chegada, e teorema do impulso para a força.",
        "O tijolo chega com uma velocidade e para no capacete em meio segundo. A força média é a variação da quantidade de movimento dividida pelo tempo.",
      ],
      resolucao: [
        DER("q3-d", [
          ["v = \\sqrt{2gh} = \\sqrt{2 \\times 10 \\times 5} = 10\\,\\text{m/s}", "none", "Torricelli"],
          ["F\\,\\Delta t = m v \\Rightarrow F = \\dfrac{2{,}5 \\times 10}{0{,}5} = 50\\,\\text{N}", "implies", "para em 0,5 s", "intermediate"],
          ["\\dfrac{F}{P} = \\dfrac{50}{25} = 2", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Caindo 5 metros, o tijolo chega a 10 m/s. Sua quantidade de movimento, 25 kg·m/s, é anulada em meio segundo: força média de 50 newtons. O peso de um tijolo é 25 N. A força equivale a dois tijolos.", ["q3-d"]],
      ],
      resposta: { latex: "F = 50\\,\\text{N} = 2P", text: "alternativa A" },
      macete: ["F = ΔQ/Δt", "Força média de impacto é a quantidade de movimento perdida dividida pelo tempo do choque. Meio segundo é um choque muito \"macio\" — em choques reais, de milésimos de segundo, a força seria centenas de vezes maior."],
      fecho: [
        "Dois tijolos: alternativa A. Com um choque de 5 milésimos de segundo, seriam 200 tijolos — é a função do capacete alongar esse tempo.",
        "Macete: $F = \\Delta Q/\\Delta t$. Tempo maior, força menor: a mesma ideia do cinto, do airbag e da zona de deformação.",
      ],
      notas: "A resolução oficial despreza o peso do tijolo durante o impacto; incluindo-o, a força do capacete seria 75 N (3 pesos), que não está entre as alternativas.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2026 · questão 111", titulo: "A energia do nêutron na fusão",
      enunciado: [
        "Num reator de fusão, o plasma contém deutério $D^+$ (1 próton e 1 nêutron) e trítio $T^+$ (1 próton e 2 nêutrons), que reagem: $D^+ + T^+ \\to \\alpha + n$, sendo a partícula alfa formada por 2 prótons e 2 nêutrons. A energia liberada é dividida, como energia cinética, entre a alfa e o nêutron. Considere iguais as massas do próton e do nêutron, nula a quantidade de movimento total dos reagentes e $20\\,\\text{MeV}$ a energia cinética total dos produtos.",
        "Qual a energia cinética do nêutron, em MeV?",
      ],
      alternativas: ["4,0 MeV", "10 MeV", "13 MeV", "15 MeV", "16 MeV"],
      leitura: [
        "ENEM 2026, a prova mais recente. Parece física nuclear, mas é colisão ao contrário: uma \"explosão\" a partir do repouso, como um canhão que recua.",
        "Quantidade de movimento total zero antes, zero depois: a alfa e o nêutron saem em sentidos opostos com quantidades de movimento de mesmo módulo.",
      ],
      resolucao: [
        DER("q4-d", [
          ["Q_\\alpha = Q_n = Q", "none", "total nulo"],
          ["E_c = \\dfrac{Q^2}{2m} \\Rightarrow \\dfrac{E_\\alpha}{E_n} = \\dfrac{m_n}{m_\\alpha} = \\dfrac{1}{4}", "implies", "mesmo $Q$: energia inversa à massa", "intermediate"],
          ["E_n + \\dfrac{E_n}{4} = 20 \\Rightarrow E_n = 16\\,\\text{MeV}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Como a quantidade de movimento total é zero, a alfa e o nêutron têm quantidades de movimento iguais em módulo. A energia cinética pode ser escrita como $Q^2/(2m)$: com o mesmo $Q$, a energia é inversamente proporcional à massa. A alfa tem 4 vezes a massa do nêutron e leva um quarto da energia dele. Então o nêutron leva quatro quintos de 20: 16 MeV.", ["q4-d"]],
      ],
      resposta: { latex: "E_n = 16\\,\\text{MeV}", text: "alternativa E" },
      macete: ["Ec = Q²/2m", "Em \"explosões\" a partir do repouso (recuo de arma, decaimento, fusão), os pedaços têm o mesmo $Q$ e dividem a energia na razão inversa das massas: o mais leve leva a maior parte."],
      fecho: [
        "16 MeV: alternativa E. O nêutron, leve, leva 80% da energia — é ele que os reatores de fusão aproveitam.",
        "Macete: mesmo $Q$, energia inversa à massa, graças a $E_c = Q^2/(2m)$. Também explica por que a bala tem muito mais energia que a arma que recua.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2022 · 1ª fase · questão 2", titulo: "Colisão no ar com restituição",
      enunciado: [
        "A bola A, de massa $m$, é solta do repouso do alto de um prédio no mesmo instante em que a bola B, de massa $3m$, é lançada verticalmente para cima a partir do solo, na mesma vertical. Elas colidem quando a velocidade de A tem o dobro do módulo da de B e sentido oposto. O coeficiente de restituição é $e = 0{,}5$.",
        "Qual o módulo de $v_A/v_B$ imediatamente após a colisão?",
      ],
      alternativas: ["0", "1", "5", "11", "13"],
      figura: DIAG("q5-fig", [-2.4, 2.4], [-0.2, 4.4], [
        { kind: "body", shape: "ball", at: [0, 3.4], size: 0.35, ink: "data", label: "A ($m$)" },
        vc([0.6, 3.6], [0.6, 2.4], "data", "$2v$"),
        { kind: "body", shape: "ball", at: [0, 0.9], size: 0.5, ink: "variable", label: "B ($3m$)" },
        vc([0.6, 0.7], [0.6, 1.3], "variable", "$v$"),
        vc([-1.8, 0.6], [-1.8, 2.6], "gray", "$+$"),
      ], "sm", "imediatamente antes do choque"),
      leitura: [
        "ITA 2022. A queda livre é só cenário: o que interessa é o instante do choque, com A descendo a $2v$ e B subindo a $v$.",
        "Duas equações para duas incógnitas: conservação da quantidade de movimento e a definição do coeficiente de restituição.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{para cima } +:\\; v_A = -2v,\\; v_B = +v", "none", "antes", "data"],
          ["m v_A' + 3m v_B' = m(-2v) + 3m(v) = m v", "none", "conservação de $Q$"],
          ["v_A' - v_B' = e\\,(v_B - v_A) = 0{,}5 \\times 3v = 1{,}5v", "none", "afastamento = $e$ × aproximação"],
          ["v_B' = -0{,}125\\,v,\\quad v_A' = 1{,}375\\,v \\Rightarrow \\left|\\dfrac{v_A'}{v_B'}\\right| = 11", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Eixo para cima. Antes: $v_A = -2v$, $v_B = +v$. A quantidade de movimento total é $mv$. A velocidade de aproximação é $3v$, e a de afastamento é $e$ vezes isso: A, que está em cima, passa a subir $1{,}5v$ mais rápido que B. Resolvendo o sistema: $v_B' = -0{,}125v$ e $v_A' = 1{,}375v$. A razão é 11.", ["q5-d"]],
      ],
      resposta: { latex: "\\left|\\dfrac{v_A'}{v_B'}\\right| = 11", text: "alternativa D" },
      macete: ["duas equações padrão", "Toda colisão unidimensional: (1) $\\sum m v$ antes = depois; (2) velocidade relativa de afastamento = $e$ × de aproximação. Com $e = 1$, elástica; com $e = 0$, grudam."],
      fecho: [
        "11: alternativa D. A bola leve volta para cima rápido; a pesada quase para.",
        "Macete: conservação de $Q$ mais a equação do coeficiente de restituição resolvem qualquer choque frontal. E sinais sempre pelo eixo escolhido.",
      ],
      notas: "A gravidade age durante o choque, mas ele é instantâneo: o impulso do peso nesse intervalo é desprezível.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2018 · 1ª fase · questão 11", titulo: "Colisão elástica entre massas em órbita",
      enunciado: [
        "Duas massas $m_1$ e $m_2$, presas a fios de massa desprezível, descrevem movimentos circulares num plano horizontal liso, com a mesma velocidade angular $\\omega$, em circunferências de raios $r_1$ e $r_2 = r_1/2$. Elas chegam juntas ao ponto em que as trajetórias se tocam, com velocidades opostas, e colidem frontal e elasticamente. Depois, cada uma volta a girar presa ao seu fio, e os módulos das velocidades são iguais.",
        "Qual a razão $m_2/m_1$?",
      ],
      alternativas: ["1", "3/2", "4/3", "5/4", "7/5"],
      leitura: [
        "ITA 2018. O movimento circular só serve para dar as velocidades no instante do choque: $v = \\omega r$. Mesma $\\omega$, raio da metade: velocidade da metade.",
        "Elástica: além da quantidade de movimento, a velocidade relativa se inverte sem perder módulo ($e = 1$). E depois os módulos são iguais.",
      ],
      resolucao: [
        DER("q6-d", [
          ["u_1 = \\omega r_1 = 2u,\\quad u_2 = -\\omega r_2 = -u", "none", "$u = \\omega r_2$", "data"],
          ["v_2' - v_1' = u_1 - u_2 = 3u", "none", "elástica: $e = 1$"],
          ["|v_1'| = |v_2'| \\Rightarrow v_1' = -1{,}5u,\\; v_2' = +1{,}5u", "implies", "", "intermediate"],
          ["2m_1 - m_2 = -1{,}5\\,m_1 + 1{,}5\\,m_2 \\Rightarrow 3{,}5\\,m_1 = 2{,}5\\,m_2", "implies", "conservação de $Q$ (÷u)"],
          ["\\dfrac{m_2}{m_1} = \\dfrac{7}{5}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Antes do choque: $m_1$ a $2u$ e $m_2$ a $-u$, com $u = \\omega r_2$. Elástica significa que a velocidade relativa se inverte: elas se afastam a $3u$. Se os módulos finais são iguais e a diferença é $3u$, as velocidades são $-1{,}5u$ e $+1{,}5u$. Agora a conservação: $2m_1 - m_2 = -1{,}5m_1 + 1{,}5m_2$, e a razão sai 7/5.", ["q6-d"]],
      ],
      resposta: { latex: "\\dfrac{m_2}{m_1} = \\dfrac75", text: "alternativa E" },
      macete: ["elástica: velocidade relativa se inverte", "Em vez de igualar energias (que dá equação do 2º grau), use $e = 1$: a velocidade relativa de afastamento é igual à de aproximação. Fica tudo linear."],
      fecho: [
        "7/5: alternativa E.",
        "Macete: nunca use a conservação da energia diretamente numa colisão elástica de prova — use $e = 1$. É a mesma informação, sem quadrados.",
      ],
      notas: "A geometria (circunferências tangentes, massas chegando juntas ao ponto de contato) está na figura da prova; a resolução usa as velocidades $\\omega r_1$ e $\\omega r_2$ em sentidos opostos.",
      pads: [
        pad("q6-r1", "Por que, na colisão elástica, a velocidade relativa se inverte?", "Justifica o uso de e = 1 no lugar da conservação da energia.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: se $Q$ e $E_c$ se conservam, então $v_2' - v_1' = -(u_2 - u_1)$."),
            DER("q6-r1-d", [
              ["m_1(u_1 - v_1') = m_2(v_2' - u_2)", "none", "conservação de $Q$"],
              ["m_1(u_1^2 - v_1'^2) = m_2(v_2'^2 - u_2^2)", "none", "conservação de $E_c$ (× 2)"],
              ["u_1 + v_1' = v_2' + u_2", "implies", "dividi a 2ª pela 1ª: $a^2 - b^2 = (a - b)(a + b)$"],
              ["v_2' - v_1' = u_1 - u_2", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Esse atalho vem das duas conservações juntas.", ["q6-r1-q"]],
            ["Escrevo as duas com os termos de cada corpo de um lado. A da energia tem diferenças de quadrados, que fatoram como $(a - b)(a + b)$. Dividindo uma pela outra, os fatores iguais somem e sobra uma equação linear: a velocidade relativa de afastamento é igual à de aproximação.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "sistema isolado conserva $Q$; a energia cinética só nas elásticas",
      "$F = \\Delta Q/\\Delta t$: tempo maior, força menor",
      "quicar aumenta o impulso e diminui a energia dissipada",
      "\"explosão\" do repouso: mesmo $Q$, energia inversa à massa",
      "choque frontal: $\\sum mv$ conservado + afastamento = $e$ × aproximação",
      "elástica: use $e = 1$, não a energia",
    ], [
      "Juntando: o impulso explicou a segurança no trânsito, e a conservação da quantidade de movimento resolveu as colisões.",
      "As duas equações padrão — conservação e restituição — valem do trilho de ar do ENEM à colisão no ar do ITA.",
    ]),
  ],
  simulator: {
    kind: "collision",
    title: "Choques das questões",
    goal: "Comparar choques inelásticos, parcialmente elásticos e elásticos.",
    params: [{ key: "mA", value: 1 }, { key: "vA", value: 4 }, { key: "mB", value: 3 }, { key: "vB", value: -2 }, { key: "e", value: 0.5 }],
    experiments: [
      { id: "e1", title: "A colisão do ITA 2022", instruction: "A (1 t) a 4 m/s contra B (3 t) a −2 m/s, com e = 0,5 — as mesmas proporções da questão 5.", params: [{ key: "mA", value: 1 }, { key: "vA", value: 4 }, { key: "mB", value: 3 }, { key: "vB", value: -2 }, { key: "e", value: 0.5 }], question: "Quais as velocidades depois? Qual a razão entre elas?", answer: "Q total = −2; afastamento = 0,5 × 6 = 3. vA' = −2,75 e vB' = 0,25 m/s: razão 11." },
      { id: "e2", title: "Grudam", instruction: "Dois carrinhos iguais, um a 3 m/s e outro parado, engatando.", params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 2 }, { key: "vB", value: 0 }, { key: "e", value: 0 }], question: "Com que velocidade seguem? Quanto da energia sobra?", answer: "1,5 m/s, a metade (como no ITA 2025). Sobra metade da energia cinética." },
      { id: "e3", title: "Elástica entre iguais", instruction: "Mesmos carrinhos, agora com choque elástico.", params: [{ key: "mA", value: 2 }, { key: "vA", value: 3 }, { key: "mB", value: 2 }, { key: "vB", value: 0 }, { key: "e", value: 1 }], question: "O que acontece?", answer: "Trocam de velocidade: A para e B sai a 3 m/s, como no pêndulo de Newton." },
    ],
    studentQuestions: [{ question: "Por que na colisão inelástica a energia some, mas a quantidade de movimento não?", answer: "Porque as forças internas do choque são ação e reação: seus impulsos se anulam (Q conservado), mas o trabalho delas deforma e aquece os corpos (energia dissipada)." }],
  },
};
