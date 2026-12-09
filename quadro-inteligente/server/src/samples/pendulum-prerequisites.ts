/**
 * Aula de pré-requisitos do pêndulo simples (escrita à mão, sem IA).
 *
 * Experimento pedagógico: antes da aula do pêndulo, diagnosticar e assentar
 * os "tijolos" de que ela depende. A sequência segue, passo a passo, a
 * metodologia combinada com o professor:
 *
 *   A. achar e assentar o tijolo que falta
 *      1. mapa de pré-requisitos + diagnóstico rápido ............ etapas 1, 3
 *      2. perguntas de "por quê" (não só "quanto dá") ............ abertura das etapas 6–11
 *      3. derivar as regras em vez de entregá-las ................ quadro + rascunhos das etapas 6–11
 *      4. análise de erro com rastreio para trás ................. etapa 4 (gabarito) e etapa 14
 *   B. combater a ilusão de fluência
 *      5. tentar antes de ver (falha produtiva) .................. etapa 5 + simulador
 *      6. retirar o apoio aos poucos (exemplos com lacunas) ...... etapas 6–11
 *      7. fazer o aluno explicar ................................. fecho das etapas 6–11 e etapa 13
 *      8. recuperação sem consulta, espaçada ..................... etapa 2 (e o ticket na aula seguinte)
 *      9. exercícios misturados (intercalação) ................... etapa 12
 *     10. ticket de saída ........................................ etapa 14
 *
 * Notação, a mesma em todas as etapas — arco x, raio R, ângulo θ em
 * radianos, peso mg, período T. Só quando chegamos ao pêndulo o raio do arco
 * é o fio, de comprimento ℓ (R = ℓ), e o período de pequenas oscilações é T₀.
 *
 * Os seis tijolos (o que a aula do pêndulo usa sem ensinar):
 *   1 seno e cosseno · 2 decompor forças · 3 2ª lei numa direção, com sinal ·
 *   4 radiano (x = Rθ) · 5 taxa de variação · 6 período, frequência e ω.
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, arc, ball, block, circ, DER, DIAG, EQ, GRAPH, ground, LIST, lbl, NOTE, pad, pt, ROWW, sg, step, T, TAB, vc } from "./kit.ts";

/** Lacuna do exemplo com apoio retirado (o aluno completa). */
const BLANK = "$\\square$";

export const PENDULUM_PREREQ_LESSON: LessonContentInput = {
  plan: {
    title: "Pré-requisitos do pêndulo simples",
    statement:
      "Antes da aula do pêndulo simples ($T_0 = 2\\pi\\sqrt{\\ell/g}$): descobrir, com um diagnóstico rápido, quais tijolos o aluno ainda não assentou — seno e cosseno, decomposição de forças, 2ª lei de Newton com sinal, radiano, taxa de variação e período — e revisar só esses, até ele conseguir aplicá-los sozinho.",
    subject: "Física",
    topic: "Pré-requisitos — pêndulo simples",
    subtopics: [
      "Seno e cosseno como razões",
      "Decomposição de forças",
      "2ª lei de Newton numa direção, com sinal",
      "Radiano e comprimento de arco",
      "Taxa de variação",
      "Período, frequência e velocidade angular",
    ],
    level: "Ensino Médio / Pré-vestibular",
    learningObjective:
      "Identificar e consolidar os seis conhecimentos que a dedução do período do pêndulo usa sem ensinar, de modo que o aluno consiga aplicá-los sozinho, sem consulta, num problema que mistura todos eles.",
    prerequisites: ["Razão e proporção", "Comprimento da circunferência", "Velocidade e aceleração médias"],
    finalAnswer:
      "Ticket de saída: (a) $mg\\sin\\theta \\approx 0{,}20\\,\\text{N}$; (b) negativa, $a \\approx -1{,}0\\,\\text{m/s}^2$; (c) $x = R\\theta = 5\\,\\text{cm}$; (d) $v = R\\dot\\theta = 0{,}20\\,\\text{m/s}$; (e) $T = 1{,}4\\,\\text{s}$ e $\\omega = 2\\pi/T \\approx 4{,}5\\,\\text{rad/s}$.",
    estimatedMinutes: 60,
    commonMistakes: [
      {
        mistake: "Usar o cosseno para achar o cateto oposto ao ângulo (ou o seno para o adjacente).",
        why: "O aluno decorou \"horizontal é cosseno, vertical é seno\" sem olhar qual lado encosta no ângulo.",
        correction: "O cosseno acompanha o lado ADJACENTE (o que encosta no ângulo); o seno, o OPOSTO. Antes de escolher, marque o ângulo no desenho e pergunte: este lado encosta nele?",
        stepId: "t1",
      },
      {
        mistake: "Somar as componentes como números: $F_x + F_y = F$.",
        why: "Trata o vetor como um número e esquece que as componentes são os catetos de um triângulo.",
        correction: "A força é a hipotenusa do triângulo das componentes: $F_x^2 + F_y^2 = F^2$. Com $F = 10\\,\\text{N}$ a $60^\\circ$: $5^2 + 8{,}7^2 \\approx 100$ ✓, mas $5 + 8{,}7 = 13{,}7 \\neq 10$.",
        stepId: "t2",
      },
      {
        mistake: "Escrever toda força como positiva, \"porque força não pode ser negativa\".",
        why: "Confunde o módulo (sempre positivo) com o valor algébrico numa direção com sentido escolhido.",
        correction: "O sinal não diz se a força é forte ou fraca: diz o SENTIDO em relação ao positivo que você escolheu. $-16\\,\\text{N}$ é uma força de 16 N apontando para o lado negativo.",
        stepId: "t3",
      },
      {
        mistake: "Calcular o arco com o ângulo em graus: $x = 2 \\cdot 30 = 60\\,\\text{m}$.",
        why: "A fórmula $x = R\\theta$ parece valer para qualquer unidade de ângulo.",
        correction: "$x = R\\theta$ é a própria definição de radiano: só vale com $\\theta$ em radianos. Converta antes: $30^\\circ = \\pi/6 \\approx 0{,}52\\,\\text{rad}$.",
        stepId: "t4",
      },
      {
        mistake: "Achar que, se $x = 2\\theta$, a taxa de variação de $x$ é a mesma de $\\theta$.",
        why: "Pensa que \"as duas mudam juntas\" significa \"mudam igual\".",
        correction: "Em cada intervalo, $\\Delta x = 2\\,\\Delta\\theta$: $x$ muda sempre o dobro. Logo a taxa de $x$ é o dobro da taxa de $\\theta$ — e a taxa da taxa também.",
        stepId: "t5",
      },
      {
        mistake: "Confundir período com frequência, ou esquecer o $2\\pi$ em $\\omega = 2\\pi/T$.",
        why: "As três grandezas descrevem a mesma repetição e o aluno não sabe o que cada uma conta.",
        correction: "$T$ conta segundos por volta; $f$ conta voltas por segundo ($f = 1/T$); $\\omega$ conta radianos por segundo — e uma volta tem $2\\pi$ radianos.",
        stepId: "t6",
      },
    ],
    siblingProblem: {
      statement:
        "Uma criança de $30\\,\\text{kg}$ num balanço de correntes com $2{,}5\\,\\text{m}$ está afastada $0{,}2\\,\\text{rad}$ da vertical ($g = 10\\,\\text{m/s}^2$, $\\sin 0{,}2 \\approx 0{,}199$). (a) Qual a componente do peso perpendicular às correntes? (b) Com o lado em que ela está como positivo, qual a aceleração nessa direção? (c) Quanto ela anda, ao longo do arco, até a vertical? (d) Se o ângulo diminui à taxa de $0{,}3\\,\\text{rad/s}$, qual é a sua velocidade? (e) Ela faz 10 idas e voltas em $31{,}4\\,\\text{s}$: qual o período e $\\omega$?",
      data: ["$m = 30\\,\\text{kg}$", "$R = 2{,}5\\,\\text{m}$ (as correntes)", "$\\theta = 0{,}2\\,\\text{rad}$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "Use um tijolo por item: (a) componente do peso; (b) 2ª lei com sinal; (c) $x = R\\theta$, com o raio $R$ igual ao comprimento das correntes; (d) a taxa do arco é $R$ vezes a taxa do ângulo; (e) $T$ e $\\omega = 2\\pi/T$.",
      answer:
        "(a) $mg\\sin\\theta \\approx 300 \\cdot 0{,}199 \\approx 60\\,\\text{N}$; (b) negativa: $a \\approx -60/30 \\approx -2{,}0\\,\\text{m/s}^2$ (a massa se cancela: $a = -g\\sin\\theta$); (c) $x = 2{,}5 \\cdot 0{,}2 = 0{,}5\\,\\text{m}$; (d) $v = 2{,}5 \\cdot 0{,}3 = 0{,}75\\,\\text{m/s}$; (e) $T = 3{,}14\\,\\text{s}$ e $\\omega = 2\\pi/3{,}14 = 2\\,\\text{rad/s}$.",
    },
  },
  steps: [
    // ------------------------------------------------------------------
    // 1. Mapa de pré-requisitos
    // ------------------------------------------------------------------
    step("p1", "introduction", "Antes do pêndulo: os tijolos", "Mostrar de quais conhecimentos a aula do pêndulo depende e como esta aula vai funcionar.", [
      T("p1-t", "Antes do pêndulo: os tijolos", "title"),
      DIAG("p1-map", [0, 12], [-0.1, 6.1], [
        { kind: "rect", from: [3.0, 5.0], to: [9.0, 6.0], ink: "result", fill: "none", dashed: false, label: "pêndulo: $T_0 = 2\\pi\\sqrt{\\ell/g}$" },
        { kind: "rect", from: [0.1, 0.2], to: [3.9, 1.2], ink: "data", fill: "none", dashed: false, label: "1 · seno e cosseno" },
        { kind: "rect", from: [0.1, 1.8], to: [3.9, 2.8], ink: "data", fill: "none", dashed: false, label: "2 · decompor forças" },
        { kind: "rect", from: [0.1, 3.4], to: [3.9, 4.4], ink: "data", fill: "none", dashed: false, label: "3 · 2ª lei com sinal" },
        { kind: "rect", from: [4.1, 0.2], to: [7.9, 1.2], ink: "variable", fill: "none", dashed: false, label: "4 · radiano" },
        { kind: "rect", from: [4.1, 1.8], to: [7.9, 2.8], ink: "variable", fill: "none", dashed: false, label: "5 · taxa de variação" },
        { kind: "rect", from: [8.1, 1.8], to: [11.9, 2.8], ink: "variable", fill: "none", dashed: false, label: "6 · período e $\\omega$" },
        sg([2, 1.2], [2, 1.8], "gray", "end"),
        sg([2, 2.8], [2, 3.4], "gray", "end"),
        sg([3.0, 4.4], [4.0, 5.0], "gray", "end"),
        sg([6, 1.2], [6, 1.8], "gray", "end"),
        sg([6, 2.8], [6, 5.0], "gray", "end"),
        sg([7.9, 0.9], [9.0, 1.8], "gray", "end"),
        sg([10, 2.8], [8.0, 5.0], "gray", "end"),
      ], "full", "cada seta: \"é usado para construir\""),
    ], [
      ["Antes de estudar o pêndulo, vamos fazer uma coisa diferente: olhar para trás. Quase sempre que alguém entende a aula, mas não consegue fazer o exercício sozinho, o problema não está na aula: está num tijolinho antes dela que não ficou bem assentado.", ["p1-t"],
        "Use esta aula ANTES da aula do pêndulo (o botão \"Ir para a aula\", no topo, leva até ela). Recomendo o modo Manual: cada clique revela uma fala, e o aluno responde antes de você mostrar a resposta. Princípio (Ausubel): o que o aluno já sabe é o fator que mais influencia o que ele aprende."],
      ["Este é o mapa da aula do pêndulo. Lá em cima está o resultado que vamos deduzir: o período $T_0 = 2\\pi\\sqrt{\\ell/g}$. Para chegar nele, a aula usa — sem explicar de novo — seis coisas. Do lado esquerdo, a parte das forças: seno e cosseno, que servem para decompor forças, que entram na 2ª lei de Newton. Do lado direito, a parte do movimento: o radiano, a taxa de variação e o período. Cada seta quer dizer: este tijolo é usado para construir aquele.", ["p1-map"]],
      ["E esta é a ordem de hoje. Primeiro, um aquecimento sem consulta. Depois, um diagnóstico com uma pergunta por tijolo, para descobrir qual está solto. Aí um desafio sobre o pêndulo, antes de qualquer fórmula. Em seguida, revisamos só os tijolos que falharam, um por etapa. E fechamos com exercícios misturados, com você explicando com as suas palavras e com um ticket de saída que você resolve sozinho.", [],
        "Roteiro de cerca de 60 min (só para você): aquecimento (5 min) → diagnóstico e gabarito (8) → desafio (5) → só os tijolos que falharam (25) → exercícios misturados (7) → explicar e ticket de saída (10). Pelo diagnóstico (etapas 3 e 4), pule os tijolos que o aluno já domina: clique no número da etapa na barra de progresso. Guarde o mapa: na etapa 13, peça para o aluno desenhá-lo de memória."],
    ], {
      questions: [
        ["Por que não começar direto pelo pêndulo?", "Dá para começar, e você vai entender a aula. Mas, se um tijolo estiver solto, você não vai conseguir refazer a dedução sozinho. É mais rápido achar o buraco agora do que tropeçar nele no meio da aula."],
        ["E se eu já souber tudo isso?", "Ótimo: o diagnóstico mostra em 5 minutos, e você pula direto para os exercícios misturados (etapa 12) e o ticket de saída."],
      ],
    }),

    // ------------------------------------------------------------------
    // 2. Aquecimento: recuperação sem consulta
    // ------------------------------------------------------------------
    step("p2", "interpretation", "Aquecimento: puxando da memória", "Recuperar, sem consulta, três ideias que os tijolos usam.", [
      T("p2-t", "Aquecimento: puxando da memória", "subtitle"),
      LIST("p2-q", [
        "Um carro vai de $0$ a $20\\,\\text{m/s}$ em $4\\,\\text{s}$. Qual é a aceleração média?",
        "Uma força resultante de $12\\,\\text{N}$ age num bloco de $3\\,\\text{kg}$. Qual é a aceleração?",
        "Quanto mede o contorno de uma circunferência de raio $R = 2\\,\\text{m}$?",
      ], "number"),
      LIST("p2-a", [
        "$a = \\dfrac{\\Delta v}{\\Delta t} = \\dfrac{20}{4} = 5\\,\\text{m/s}^2$ — base da taxa de variação (tijolo 5)",
        "$a = \\dfrac{F_R}{m} = \\dfrac{12}{3} = 4\\,\\text{m/s}^2$ — base da 2ª lei (tijolo 3)",
        "$C = 2\\pi R = 4\\pi \\approx 12{,}6\\,\\text{m}$ — base do radiano (tijolo 4)",
      ], "check", "intermediate"),
    ], [
      ["Vamos aquecer. Regra: nada de caderno. Se você não lembrar, tudo bem — tentar lembrar já é o exercício.", ["p2-t"],
        "Recuperação ativa (retrieval practice): lembrar sem consulta fixa mais que reler — reler dá a sensação de saber, mas fixa pouco. Peça que o aluno feche o caderno."],
      ["Três perguntas rápidas. Leia, pense e responda no papel. Você tem um minuto.", ["p2-q"]],
      ["Vamos conferir. A aceleração é quanto a velocidade muda por segundo: $20$ dividido por $4$, $5\\,\\text{m/s}^2$. Na segunda, a 2ª lei: $12$ dividido por $3$, $4\\,\\text{m/s}^2$. E o contorno da circunferência é $2\\pi R$: $4\\pi$, mais ou menos $12{,}6$ metros. Repare que cada uma é a base de um dos tijolos de hoje.", ["p2-a"],
        "Pare antes desta fala e espere a resposta escrita do aluno. Erro na 1ª pergunta sugere que ele vai tropeçar no tijolo 5; na 2ª, no tijolo 3; na 3ª, no tijolo 4. Anote nas anotações privadas para cruzar com o diagnóstico."],
    ], {
      newPage: true,
      questions: [
        ["Por que não posso olhar o caderno?", "Porque o objetivo não é acertar, é puxar da memória. Olhar dá a sensação de saber; tentar lembrar é o que faz o conteúdo ficar."],
      ],
    }),

    // ------------------------------------------------------------------
    // 3. Diagnóstico
    // ------------------------------------------------------------------
    step("p3", "interpretation", "Diagnóstico: onde está o tijolo solto?", "Uma pergunta curta por tijolo, sem consulta, para descobrir o que precisa ser revisado.", [
      T("p3-t", "Diagnóstico: uma pergunta por tijolo", "subtitle"),
      LIST("p3-q", [
        "D1 · Triângulo retângulo com hipotenusa $10$ e um ângulo de $30^\\circ$: quanto mede o cateto oposto a esse ângulo? ($\\sin 30^\\circ = 0{,}5$)",
        "D2 · Uma força de $10\\,\\text{N}$ faz $60^\\circ$ com o eixo $x$. Quanto valem $F_x$ e $F_y$? ($\\cos 60^\\circ = 0{,}5$; $\\sin 60^\\circ \\approx 0{,}87$)",
        "D3 · Num bloco de $2\\,\\text{kg}$ agem $10\\,\\text{N}$ para a direita e $16\\,\\text{N}$ para a esquerda. Com a direita positiva, qual é a aceleração, com sinal?",
        "D4 · Numa circunferência de raio $R = 2\\,\\text{m}$, um arco $x = 3\\,\\text{m}$ corresponde a que ângulo, em radianos? E $180^\\circ$ são quantos radianos?",
        "D5 · O arco é sempre o dobro do ângulo: $x = 2\\theta$. Se $\\theta$ aumenta $0{,}3\\,\\text{rad}$ por segundo, quão rápido aumenta $x$?",
        "D6 · Uma roda dá $4$ voltas em $2\\,\\text{s}$. Qual é o período? E a velocidade angular $\\omega$?",
      ], "arrow"),
    ], [
      ["Agora o diagnóstico. Não é prova: é um exame para descobrir onde está o buraco.", ["p3-t"],
        "Diagnóstico rápido: cada pergunta testa UM tijolo do mapa e é curta de propósito. Errar a conta não importa tanto; importa ver se o aluno sabe o que fazer."],
      ["São seis perguntas, uma para cada tijolo do mapa. D1 e D2 testam o lado das forças: o seno num triângulo e a decomposição de uma força. D3, a 2ª lei com sinal. D4, o radiano. D5, a taxa de variação. E D6, período e velocidade angular.", ["p3-q"]],
      ["Responda sem consulta. Se não souber nem por onde começar, escreva \"não sei\" — para mim, isso vale tanto quanto uma resposta. Você tem uns cinco minutos.", [],
        "Peça que ele escreva o raciocínio, não só o número: é isso que você vai analisar na próxima etapa. Enquanto ele resolve, não dê dicas — o diagnóstico só funciona sem ajuda."],
    ], {
      newPage: true,
      questions: [
        ["Posso usar a calculadora?", "Pode, para as contas. Mas os valores de seno e cosseno de que você precisa já estão no enunciado."],
      ],
    }),

    // ------------------------------------------------------------------
    // 4. Gabarito e análise dos erros
    // ------------------------------------------------------------------
    step("p4", "verification", "Gabarito do diagnóstico e análise dos erros", "Corrigir o diagnóstico classificando cada erro e decidir quais tijolos revisar.", [
      T("p4-t", "Gabarito: o erro diz onde voltar", "subtitle"),
      TAB("p4-tab", ["", "Tijolo", "Resolução"], [
        ["D1", "1", "oposto $= h\\sin 30^\\circ = 10 \\cdot 0{,}5 = 5$"],
        ["D2", "2", "$F_x = F\\cos 60^\\circ = 10 \\cdot 0{,}5 = 5\\,\\text{N}$; $F_y = F\\sin 60^\\circ \\approx 10 \\cdot 0{,}87 = 8{,}7\\,\\text{N}$"],
        ["D3", "3", "$F_R = (+10) + (-16) = -6\\,\\text{N}$; $a = \\dfrac{-6}{2} = -3\\,\\text{m/s}^2$ (para a esquerda)"],
        ["D4", "4", "$\\theta = \\dfrac{x}{R} = \\dfrac{3}{2} = 1{,}5\\,\\text{rad}$; $180^\\circ = \\pi\\,\\text{rad}$"],
        ["D5", "5", "$\\Delta x = 2\\,\\Delta\\theta$: $2 \\cdot 0{,}3 = 0{,}6\\,\\text{m/s}$"],
        ["D6", "6", "$T = \\dfrac{2\\,\\text{s}}{4} = 0{,}5\\,\\text{s}$; $\\omega = \\dfrac{2\\pi}{T} = 4\\pi\\,\\text{rad/s}$"],
      ], "gabarito do diagnóstico, passo a passo"),
    ], [
      ["Vamos corrigir, mas de um jeito diferente: o que me interessa não é só se acertou — é COMO errou. Compare a sua folha com cada resolução, linha por linha, e não só o número final.", ["p4-t"],
        "Análise de erro: o erro mostra para onde voltar. Corrija com a folha do aluno ao lado."],
      ["Na D1, o cateto oposto é a hipotenusa vezes o seno: $5$. Quem respondeu $8{,}7$ usou o cosseno. Na D2, $F_x$ é $F$ vezes o cosseno de $60^\\circ$, $5\\,\\text{N}$, e $F_y$ é $F$ vezes o seno, uns $8{,}7\\,\\text{N}$. Na D3, $10$ menos $16$ dá $-6\\,\\text{N}$, e a aceleração é $-3\\,\\text{m/s}^2$: o sinal de menos diz que ela aponta para a esquerda. Na D4, ângulo é arco dividido pelo raio: $1{,}5$ radiano; e $180^\\circ$ é $\\pi$. Na D5, se $x$ é sempre o dobro de $\\theta$, ele cresce o dobro: $0{,}6\\,\\text{m/s}$. E na D6, uma volta a cada meio segundo: $T = 0{,}5\\,\\text{s}$, e $\\omega = 2\\pi/T = 4\\pi$ radianos por segundo.", ["p4-tab"],
        "Erros típicos para procurar na folha: D1 = $8{,}7$ (usou o cosseno) → etapa 6; D2 com seno e cosseno trocados → etapa 7; D3 = $+3$ ou $13$ (sem sinal) → etapa 8; D4 respondida em graus → etapa 9; D5 = $0{,}3$ (\"mudam igual\") → etapa 10; D6 com $T$ e $f$ trocados, ou sem o $2\\pi$ → etapa 11."],
      ["Agora me diga, em cada uma que você errou: você não sabia o que fazer, sabia mas errou um passo, ou só errou a conta?", [],
        "Classifique cada erro. Conceito (não sabe o que fazer) → volte ao tijolo. Procedimento (sabe, mas errou um passo) → refaça junto. Atenção (errou a conta) → só confira. Só o erro de conceito pede revisão. Um acerto que o aluno não consegue explicar conta como dúvida."],
      ["Com isso, já sei por onde seguimos hoje: só pelos tijolos que precisam de reforço.", [],
        "Rastreio para trás: siga as setas do mapa de cima para baixo até o tijolo mais baixo que falhou e comece por ele (errou D2 e também D1? comece pela etapa 6). Acertou tudo, explicando o raciocínio? Pule para a etapa 12. Anote os tijolos a revisar nas anotações privadas — elas ficam salvas na aula."],
    ], {
      newPage: true,
      questions: [
        ["Errei só a conta da D2. Preciso revisar?", "Não. Se você sabia que era $F\\cos 60^\\circ$ e $F\\sin 60^\\circ$, o tijolo está no lugar; o erro foi de atenção."],
      ],
    }),

    // ------------------------------------------------------------------
    // 5. Desafio antes da teoria (falha produtiva)
    // ------------------------------------------------------------------
    step("p5", "interpretation", "Desafio antes da teoria", "Fazer previsões sobre o pêndulo antes de qualquer fórmula, para criar a necessidade dos tijolos.", [
      T("p5-t", "Desafio: preveja antes de saber", "subtitle"),
      ROWW("p5-row", [
        [1, [
          DIAG("p5-fig", [-2.2, 2.6], [-3.8, 0.6], [
            ground([-1.4, 0], [1.4, 0], "above"),
            sg([0, 0], [0, -3.4], "gray", "none", "", true, "thin"),
            sg([0, 0], [1.2, -3.0], "ink"),
            ball([1.2, -3.0], 0.26, "blue", "porca"),
            arc([0, 0], 3.2, -112, -68, "gray", "both", "", true),
          ], "sm", "um fio, uma porca e um cronômetro"),
        ]],
        [1.7, [
          T("p5-q", "O tempo de uma ida e volta aumenta, diminui ou não muda se..."),
          TAB("p5-tab", ["Mudança", "Palpite", "Por quê?"], [
            ["porca 4 vezes mais pesada", BLANK, BLANK],
            ["fio 4 vezes mais comprido", BLANK, BLANK],
            ["soltar de $10^\\circ$ em vez de $5^\\circ$", BLANK, BLANK],
            ["levar tudo para a Lua", BLANK, BLANK],
          ]),
        ]],
      ]),
    ], [
      ["Agora um desafio, antes de qualquer fórmula. Imagine um fio amarrado no teto e uma porca de parafuso pendurada nele. Você solta a porca de lado e mede, com o cronômetro do celular, quanto tempo ela leva para ir e voltar.", ["p5-t", "p5-fig"],
        "Falha produtiva (Manu Kapur): tentar resolver ANTES da explicação, mesmo errando, prepara o aluno para ela. Não corrija nada nesta etapa."],
      ["A pergunta: esse tempo aumenta, diminui ou fica igual em cada uma destas situações? Uma porca quatro vezes mais pesada. Um fio quatro vezes mais comprido. Soltar de um pouco mais alto. E levar tudo para a Lua.", ["p5-q", "p5-tab"]],
      ["Escreva um palpite e, principalmente, o porquê. Você provavelmente vai travar em algum — e tudo bem: é exatamente esse travamento que vai fazer a explicação, depois, fazer sentido. Guarde os palpites: vamos testá-los no simulador.", [],
        "Anote os palpites (e os porquês) nas anotações privadas. Para fechar o ciclo já, use o botão Simular: cada experimento testa um palpite. A resposta da massa (não muda) é o gancho do tijolo 3 — repare que o simulador nem tem controle de massa e pergunte ao aluno por quê."],
    ], {
      newPage: true,
      questions: [
        ["Professor, qual é a resposta?", "Vamos testar no simulador e, na aula do pêndulo, você vai conseguir provar. Por enquanto, o que vale é o seu porquê."],
        ["Mais pesado não cai mais rápido?", "Boa pergunta para guardar. Galileu mostrou que, sem o ar, não: no tijolo 3 você vai ver por que a massa se cancela."],
      ],
    }),

    // ------------------------------------------------------------------
    // 6. Tijolo 1: seno e cosseno
    // ------------------------------------------------------------------
    step("t1", "concepts", "Tijolo 1: seno e cosseno são razões", "Entender seno e cosseno como razões entre lados e usá-los para achar catetos.", [
      T("t1-t", "Tijolo 1 · Seno e cosseno: razões de um triângulo", "subtitle"),
      NOTE("t1-why", "info", "Para pensar", "Por que $\\sin 30^\\circ = 0{,}5$ num triângulo pequeno e também num triângulo enorme?"),
      ROWW("t1-row", [
        [1, [
          DIAG("t1-fig", [-0.6, 5.2], [-0.7, 3.4], [
            sg([0, 0], [4, 0], "intermediate", "none", "adjacente", false, "bold"),
            sg([4, 0], [4, 3], "data", "none", "oposto", false, "bold"),
            sg([0, 0], [4, 3], "ink", "none", "hipotenusa $h$"),
            ang([0, 0], [1, 0], [4, 3], 0.9, "$\\theta$"),
            ang([4, 0], [0, 0], [4, 3], 0.35, "", "ink", true),
          ], "md"),
        ]],
        [1.1, [
          DER("t1-def", [
            ["\\sin\\theta = \\dfrac{\\text{oposto}}{h}", "none", "o seno mede uma razão"],
            ["\\cos\\theta = \\dfrac{\\text{adjacente}}{h}", "none", "adjacente: o lado que encosta em $\\theta$"],
            ["\\text{oposto} = h\\sin\\theta,\\quad \\text{adjacente} = h\\cos\\theta", "implies", "multiplicando por $h$", "result"],
          ]),
        ]],
      ]),
      TAB("t1-fade", ["", "$h$", "ângulo", "oposto", "adjacente"], [
        ["resolvido", "$10$", "$30^\\circ$", "$10 \\cdot 0{,}5 = 5$", "$10 \\cdot 0{,}87 = 8{,}7$"],
        ["completa", "$4$", "$30^\\circ$", "$4 \\cdot 0{,}5 = 2$", BLANK],
        ["sua vez", "$6$", "$60^\\circ$", BLANK, BLANK],
      ], "use $\\sin 60^\\circ = \\cos 30^\\circ \\approx 0{,}87$ e $\\cos 60^\\circ = \\sin 30^\\circ = 0{,}5$", 0),
      LIST("t1-ans", ["completa: $4 \\cdot 0{,}87 \\approx 3{,}5$", "sua vez: oposto $6 \\cdot 0{,}87 \\approx 5{,}2$; adjacente $6 \\cdot 0{,}5 = 3$"], "check", "intermediate"),
    ], [
      ["Primeiro tijolo. Começo com uma pergunta de por quê, não de quanto dá: por que o seno de $30^\\circ$ vale $0{,}5$ num triângulo pequeno e também num enorme? Se você souber responder isso, o tijolo está firme.", ["t1-t", "t1-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Num triângulo retângulo, marco o ângulo $\\theta$. O lado em frente a ele é o oposto; o lado que encosta nele, sem ser a hipotenusa, é o adjacente.", ["t1-fig"]],
      ["O seno é a razão entre o oposto e a hipotenusa; o cosseno, entre o adjacente e a hipotenusa. São razões — por isso não dependem do tamanho do triângulo, só do ângulo. E multiplicando pela hipotenusa: o oposto é $h\\sin\\theta$ e o adjacente é $h\\cos\\theta$. É isso que vamos usar para decompor forças.", ["t1-def"],
        "Se o aluno não souber dizer por que a razão não depende do tamanho, abra o rascunho que aparece logo abaixo desta fala (semelhança de triângulos). Se ele travar até no rascunho, o tijolo de baixo é razão e proporção."],
      ["Agora a prática, com o apoio sumindo aos poucos. A primeira linha está toda resolvida. Na segunda, eu fiz o oposto e você faz o adjacente. Na terceira, é tudo seu.", ["t1-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito."],
      ["Conferindo: o adjacente da segunda linha é $4$ vezes $0{,}87$, uns $3{,}5$. Na terceira, o oposto é $6$ vezes $0{,}87$, uns $5{,}2$, e o adjacente é $6$ vezes $0{,}5$, ou seja, $3$.", ["t1-ans"]],
      ["Para fechar, explique em voz alta, como se fosse para um colega que faltou: o que o seno de um ângulo mede? Sem usar a palavra seno.", [],
        "Autoexplicação: não ajude. Resposta esperada: \"é a fração da hipotenusa que fica em frente ao ângulo\"."],
    ], {
      newPage: true,
      questions: [
        ["Por que $\\sin 30^\\circ$ é exatamente $0{,}5$?", "Corte um triângulo equilátero ao meio: a hipotenusa é o lado inteiro e o cateto em frente ao ângulo de $30^\\circ$ é metade do lado. Está no sub-rascunho."],
        ["E se o triângulo não for retângulo?", "Aí seno e cosseno não são mais \"oposto sobre hipotenusa\" direto; para decompor forças, sempre montamos um triângulo retângulo."],
      ],
      pads: [
        pad("t1-r1", "Por que a razão não depende do tamanho do triângulo?", "A etapa afirma que seno e cosseno só dependem do ângulo; a justificativa é a semelhança de triângulos.", {
          anchor: "t1-def",
          elements: [
            T("t1-r1-q", "Queremos mostrar: dois triângulos retângulos com o mesmo ângulo $\\theta$ têm a mesma razão oposto/hipotenusa."),
            DIAG("t1-r1-f", [-0.3, 8.6], [-0.6, 6.4], [
              sg([0, 0], [8, 0], "gray"),
              sg([4, 0], [4, 3], "data", "none", "$3$", false, "bold"),
              sg([8, 0], [8, 6], "data", "none", "$6$", false, "bold"),
              sg([0, 0], [8, 6], "ink"),
              ang([0, 0], [1, 0], [8, 6], 1.1, "$\\theta$"),
              lbl([1.8, 1.9], "$5$", "ink", "center", "sm"),
              lbl([4.4, 4.0], "$10$", "ink", "center", "sm"),
            ], "md", "o triângulo grande é o pequeno ampliado 2 vezes"),
            DER("t1-r1-d", [
              ["\\text{oposto}' = k\\cdot\\text{oposto},\\quad h' = k\\cdot h", "none", "ampliar: todos os lados vezes $k$"],
              ["\\dfrac{\\text{oposto}'}{h'} = \\dfrac{k\\cdot\\text{oposto}}{k\\cdot h} = \\dfrac{\\text{oposto}}{h}", "implies", "o $k$ se cancela", "result"],
            ]),
            T("t1-r1-c", "Conferindo: $\\dfrac{3}{5} = \\dfrac{6}{10} = 0{,}6$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A pergunta de por quê: por que a razão não depende do tamanho?", ["t1-r1-q"]],
            ["Olhe estes dois triângulos com o mesmo ângulo $\\theta$. O grande é o pequeno ampliado duas vezes: o oposto passa de $3$ para $6$, e a hipotenusa, de $5$ para $10$.", ["t1-r1-f"]],
            ["Ampliar um triângulo multiplica todos os lados pelo mesmo número $k$. Na razão, o $k$ aparece em cima e embaixo, e se cancela. A razão fica igual. Por isso ela só depende do ângulo — e ganhou um nome: seno.", ["t1-r1-d"]],
            ["Com os números: $3$ sobre $5$ e $6$ sobre $10$ dão o mesmo $0{,}6$.", ["t1-r1-c"]],
          ],
          questions: [["E se eu ampliar só um lado?", "Aí o ângulo muda: o triângulo deixa de ser semelhante. Mesmo ângulo é o mesmo que mesma forma."]],
          subpads: [
            pad("t1-r1a", "De onde vem $\\sin 30^\\circ = 0{,}5$?", "O diagnóstico e os exemplos usam o valor sem justificar.", {
              anchor: "t1-r1-d",
              elements: [
                DIAG("t1-r1a-f", [-2.6, 2.6], [-0.5, 3.9], [
                  { kind: "polygon", points: [[-2, 0], [2, 0], [0, 3.464]], closed: true, ink: "gray", fill: "none", dashed: false, label: "" },
                  sg([0, 0], [0, 3.464], "ink", "none", "", true),
                  sg([0, 0], [2, 0], "data", "none", "$1$", false, "bold"),
                  sg([0, 3.464], [2, 0], "ink", "none", "$2$"),
                  ang([0, 3.464], [0, 0], [2, 0], 0.7, "$30^\\circ$"),
                ], "sm", "triângulo equilátero de lado $2$, cortado ao meio"),
                DER("t1-r1a-d", [
                  ["\\text{ângulos do equilátero: } 60^\\circ;\\ \\text{metade no topo: } 30^\\circ", "none", "a altura divide o ângulo do topo"],
                  ["\\sin 30^\\circ = \\dfrac{1}{2} = 0{,}5", "implies", "oposto $1$, hipotenusa $2$", "result"],
                ]),
              ],
              say: [
                ["Pegue um triângulo equilátero de lado $2$: todos os ângulos têm $60^\\circ$. A altura o corta em dois triângulos retângulos. No topo, o ângulo de $60^\\circ$ fica dividido em dois de $30^\\circ$.", ["t1-r1a-f"]],
                ["Em frente ao ângulo de $30^\\circ$ está a metade da base: $1$. A hipotenusa é o lado inteiro: $2$. Então $\\sin 30^\\circ = 1/2$. Não é decoreba: é metade de um triângulo equilátero.", ["t1-r1a-d"]],
              ],
            }),
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 7. Tijolo 2: decompor forças
    // ------------------------------------------------------------------
    step("t2", "concepts", "Tijolo 2: decompor uma força", "Decompor uma força em duas direções escolhidas, inclusive inclinadas, como o peso num plano.", [
      T("t2-t", "Tijolo 2 · Decompor uma força", "subtitle"),
      NOTE("t2-why", "info", "Para pensar", "Por que trocar uma força por duas? E por que o ângulo entre o peso $mg$ e a perpendicular ao plano é o mesmo $\\theta$ da rampa?"),
      ROWW("t2-row", [
        [1, [
          DIAG("t2-f1", [-0.6, 4.6], [-0.7, 2.7], [
            sg([0, 0], [4.3, 0], "gray", "end", "$x$", false, "thin"),
            vc([0, 0], [3.46, 2], "red", "$F$"),
            sg([0, 0], [3.46, 0], "red", "end", "$F\\cos\\theta$", true),
            sg([3.46, 0], [3.46, 2], "red", "end", "$F\\sin\\theta$", true),
            ang([0, 0], [1, 0], [3.46, 2], 0.9, "$\\theta$"),
          ], "md", "a força é a hipotenusa"),
        ]],
        [1, [
          DIAG("t2-f2", [-0.4, 5.4], [-0.9, 3.2], [
            { kind: "polygon", points: [[0, 0], [5, 0], [5, 2.887]], closed: true, ink: "gray", fill: "none", dashed: false, label: "" },
            block([2.005, 1.527], 0.5, "blue"),
            vc([2.005, 1.527], [2.005, -0.473], "red", "$mg$"),
            vc([2.005, 1.527], [1.139, 1.027], "red", "$mg\\sin\\theta$"),
            vc([2.005, 1.527], [2.871, 0.027], "red", "$mg\\cos\\theta$"),
            ang([2.005, 1.527], [2.005, -0.473], [2.871, 0.027], 0.8, "$\\theta$"),
            ang([0, 0], [1, 0], [5, 2.887], 0.7, "$\\theta$"),
          ], "md", "peso num plano inclinado"),
        ]],
      ]),
      DER("t2-d", [
        ["F_x = F\\cos\\theta,\\qquad F_y = F\\sin\\theta", "none", "tijolo 1: a força é a hipotenusa"],
        ["\\text{ao longo: } mg\\sin\\theta,\\qquad \\text{perpendicular: } mg\\cos\\theta", "none", "no plano: $\\theta$ fica junto da perpendicular", "result"],
      ]),
      TAB("t2-fade", ["", "peso $mg$", "rampa", "ao longo: $mg\\sin\\theta$", "perpendicular: $mg\\cos\\theta$"], [
        ["resolvido", "$20\\,\\text{N}$", "$30^\\circ$", "$20 \\cdot 0{,}5 = 10\\,\\text{N}$", "$20 \\cdot 0{,}87 \\approx 17\\,\\text{N}$"],
        ["completa", "$40\\,\\text{N}$", "$30^\\circ$", "$40 \\cdot 0{,}5 = 20\\,\\text{N}$", BLANK],
        ["sua vez", "$10\\,\\text{N}$", "$60^\\circ$", BLANK, BLANK],
      ], "", 0),
      LIST("t2-ans", ["completa: $40 \\cdot 0{,}87 \\approx 35\\,\\text{N}$", "sua vez: ao longo $10 \\cdot 0{,}87 \\approx 8{,}7\\,\\text{N}$; perpendicular $10 \\cdot 0{,}5 = 5\\,\\text{N}$"], "check", "intermediate"),
    ], [
      ["Segundo tijolo, que se apoia no primeiro. A pergunta de por quê: por que trocar uma força por duas? Porque cada direção tem a sua própria equação de Newton — e nós escolhemos as direções que deixam o problema mais fácil.", ["t2-t", "t2-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Uma força $F$ fazendo um ângulo $\\theta$ com o eixo $x$. Ela é a hipotenusa de um triângulo retângulo. O cateto que encosta no ângulo é a componente $x$: $F\\cos\\theta$. O cateto em frente é a componente $y$: $F\\sin\\theta$. É o tijolo 1, sem nada de novo.", ["t2-f1"]],
      ["Agora o caso que mais importa para o pêndulo: o peso num plano inclinado. Não decompomos na horizontal e na vertical, e sim ao longo do plano — a direção em que o bloco anda — e perpendicular a ele. E o ângulo entre o peso e a perpendicular ao plano é o mesmo $\\theta$ da rampa. O rascunho mostra por quê.", ["t2-f2"],
        "Se o aluno estranhar que o ângulo entre o peso e a perpendicular é o mesmo $\\theta$ da rampa, abra o rascunho logo abaixo desta fala."],
      ["Resumindo: no caso geral, $F\\cos\\theta$ e $F\\sin\\theta$. No plano, como o $\\theta$ fica encostado na componente perpendicular, ela é $mg\\cos\\theta$, e a componente ao longo do plano é $mg\\sin\\theta$. Guarde: no pêndulo, o fio faz o papel da perpendicular ao plano.", ["t2-d"],
        "Erro clássico: somar as componentes ($F_x + F_y = F$). Teste com o aluno: com $10\\,\\text{N}$ a $60^\\circ$, $5 + 8{,}7 = 13{,}7$ — maior que a própria força! As componentes são catetos: vale Pitágoras, $F_x^2 + F_y^2 = F^2$."],
      ["Prática com o apoio sumindo. A primeira linha está resolvida. Na segunda, falta a perpendicular. Na terceira, é tudo com você — atenção, a rampa é de $60^\\circ$.", ["t2-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito."],
      ["Conferindo: na segunda, $40$ vezes $0{,}87$, uns $35\\,\\text{N}$. Na terceira, ao longo do plano, $10$ vezes o seno de $60^\\circ$, uns $8{,}7\\,\\text{N}$, e perpendicular, $10$ vezes $0{,}5$, $5\\,\\text{N}$. Repare: numa rampa mais íngreme, a parte que puxa ladeira abaixo ficou maior.", ["t2-ans"]],
      ["Explique com as suas palavras: numa rampa mais íngreme, qual componente do peso cresce, e por quê?", [],
        "Autoexplicação: não ajude. Resposta esperada: cresce a componente ao longo do plano, $mg\\sin\\theta$, porque o seno aumenta com o ângulo; no limite de $90^\\circ$ (parede), o peso todo puxa para baixo."],
    ], {
      newPage: true,
      questions: [
        ["Posso decompor em qualquer direção?", "Pode, desde que as duas direções sejam perpendiculares entre si. Escolha as que combinam com o movimento: ao longo do plano e perpendicular a ele."],
        ["As componentes somadas dão a força?", "Não como números: elas são catetos, e a força é a hipotenusa. Vale $F_x^2 + F_y^2 = F^2$."],
      ],
      pads: [
        pad("t2-r1", "Por que o ângulo entre o peso e a perpendicular é $\\theta$?", "A etapa usa, sem provar, que o ângulo entre o peso e a perpendicular ao plano é o ângulo da rampa.", {
          anchor: "t2-f2",
          elements: [
            T("t2-r1-q", "Queremos mostrar: se a rampa faz $\\theta$ com a horizontal, o peso faz $\\theta$ com a perpendicular à rampa."),
            DER("t2-r1-d", [
              ["\\text{peso} \\perp \\text{horizontal}", "none", "o peso é vertical: $90^\\circ$ com o chão"],
              ["\\angle(\\text{peso}, \\text{rampa}) = 90^\\circ - \\theta", "implies", "a rampa já \"subiu\" $\\theta$ desde o chão"],
              ["\\text{perpendicular} \\perp \\text{rampa}", "none", "$90^\\circ$ com a rampa, por definição"],
              ["\\angle(\\text{peso}, \\text{perp.}) = 90^\\circ - (90^\\circ - \\theta) = \\theta", "therefore", "", "result"],
            ]),
            TAB("t2-r1-t", ["rampa $\\theta$", "peso × rampa", "peso × perpendicular"], [
              ["$0^\\circ$ (chão)", "$90^\\circ$", "$0^\\circ$: o peso é todo perpendicular"],
              ["$30^\\circ$", "$60^\\circ$", "$30^\\circ$"],
              ["$90^\\circ$ (parede)", "$0^\\circ$", "$90^\\circ$: o peso é todo ao longo"],
            ], "conferindo nos casos extremos"),
          ],
          say: [
            ["Vamos provar que o ângulo é o mesmo $\\theta$ da rampa.", ["t2-r1-q"]],
            ["O peso é vertical: faz $90^\\circ$ com o chão. A rampa já subiu $\\theta$ a partir do chão, então o ângulo entre o peso e a rampa é o que falta: $90^\\circ - \\theta$. A perpendicular faz $90^\\circ$ com a rampa. Então, entre o peso e a perpendicular, sobra $90^\\circ - (90^\\circ - \\theta)$, que é $\\theta$. Quando os dois lados de um ângulo giram $90^\\circ$, o ângulo não muda.", ["t2-r1-d"]],
            ["Conferindo nos extremos: no chão plano, o peso é todo perpendicular; numa parede, é todo ao longo dela. Os ângulos da tabela batem com isso.", ["t2-r1-t"]],
          ],
          questions: [["Isso vale no pêndulo?", "Vale: o fio faz $\\theta$ com a vertical, então o peso faz $\\theta$ com o fio. A componente ao longo do fio é $mg\\cos\\theta$ e a perpendicular a ele, $mg\\sin\\theta$."]],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 8. Tijolo 3: 2ª lei com sinal
    // ------------------------------------------------------------------
    step("t3", "concepts", "Tijolo 3: a 2ª lei numa direção, com sinal", "Aplicar a 2ª lei numa direção com sentido positivo escolhido, reconhecer a força restauradora e ver a massa se cancelar.", [
      T("t3-t", "Tijolo 3 · A 2ª lei numa direção, com sinal", "subtitle"),
      NOTE("t3-why", "info", "Para pensar", "Como uma força pode ser negativa? E por que, às vezes, a massa nem aparece na resposta?"),
      ROWW("t3-row", [
        [1, [
          DIAG("t3-fig", [-4.2, 4.2], [-0.6, 2.0], [
            ground([-3.8, 0], [3.8, 0]),
            block([0, 0.4], 0.8, "blue", "$2\\,\\text{kg}$"),
            vc([0.4, 0.4], [2.6, 0.4], "data", "$10\\,\\text{N}$"),
            vc([-0.4, 0.4], [-3.9, 0.4], "red", "$16\\,\\text{N}$"),
            sg([1.6, 1.6], [3.6, 1.6], "ink", "end", "$+$"),
          ], "md", "escolhemos: direita é positivo"),
        ]],
        [1, [
          DER("t3-d", [
            ["F_R = (+10) + (-16) = -6\\,\\text{N}", "none", "cada força com o seu sinal"],
            ["a = \\dfrac{F_R}{m} = \\dfrac{-6}{2} = -3\\,\\text{m/s}^2", "implies", "o sinal diz: para a esquerda", "result"],
          ]),
        ]],
      ]),
      TAB("t3-rest", ["posição $x$", "a força aponta para", "sinal de $F$"], [
        ["$+3\\,\\text{cm}$ (à direita)", "a esquerda", "$-$"],
        ["$-3\\,\\text{cm}$ (à esquerda)", "a direita", "$+$"],
        ["$0$ (no fundo)", "— (equilíbrio)", "$0$"],
      ], "bolinha numa tigela: a força sempre aponta para o fundo"),
      EQ("t3-eq", "F = -k\\,x \\qquad \\text{(o sinal de menos: puxa de volta)}", "variable", "md"),
      NOTE("t3-mass", "definition", "Quando a massa se cancela", "Se a força é uma parte do peso, $F = m\\,g\\cdot(\\ldots)$, então $a = F/m = g\\cdot(\\ldots)$: a massa some. Corpo leve e pesado aceleram igual."),
      TAB("t3-fade", ["", "massa", "forças", "$F_R$", "$a$"], [
        ["resolvido", "$2\\,\\text{kg}$", "$+10$ e $-16\\,\\text{N}$", "$-6\\,\\text{N}$", "$-3\\,\\text{m/s}^2$"],
        ["completa", "$4\\,\\text{kg}$", "$-20$ e $+8\\,\\text{N}$", "$-12\\,\\text{N}$", BLANK],
        ["sua vez", "$5\\,\\text{kg}$", "$+15$ e $-15\\,\\text{N}$", BLANK, BLANK],
      ], "", 0),
      LIST("t3-ans", ["completa: $a = -12/4 = -3\\,\\text{m/s}^2$", "sua vez: $F_R = 0$ e $a = 0$ (parado ou em velocidade constante)"], "check", "intermediate"),
    ], [
      ["Terceiro tijolo. Duas perguntas de por quê: como uma força pode ser negativa? E por que, às vezes, a massa nem aparece na resposta?", ["t3-t", "t3-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Um bloco de $2\\,\\text{kg}$ com $10\\,\\text{N}$ para a direita e $16\\,\\text{N}$ para a esquerda. O primeiro passo é ESCOLHER um sentido positivo — aqui, a direita. A partir daí, a força para a esquerda entra com sinal de menos. O sinal não diz se a força é fraca: diz para onde ela aponta.", ["t3-fig"]],
      ["Somando com os sinais: $10$ menos $16$, $-6\\,\\text{N}$. Dividindo pela massa: $-3\\,\\text{m/s}^2$. O menos diz que a aceleração aponta para a esquerda.", ["t3-d"]],
      ["Agora uma força especial. Uma bolinha numa tigela: se ela está à direita do fundo, a força a empurra para a esquerda; se está à esquerda, para a direita; no fundo, nada. A força tem sempre o sinal oposto ao da posição. Isso tem nome: força restauradora.", ["t3-rest"]],
      ["Em fórmula: $F = -kx$. O sinal de menos é a frase \"puxa de volta\". No pêndulo, ele vai aparecer exatamente assim.", ["t3-eq"],
        "Este sinal de menos é o coração da oscilação na aula do pêndulo (etapa 3 dela). Teste a compreensão: \"e se fosse $F = +kx$?\" — a bolinha seria empurrada para longe, como no topo de uma bola, e não oscilaria."],
      ["E o segredo da massa: quando a força é uma parte do peso, ela já tem a massa dentro. Na hora de dividir pela massa, para achar a aceleração, ela se cancela. Por isso um corpo leve e um pesado caem juntos — e por isso a porca mais pesada do desafio...", ["t3-mass"],
        "Retome o palpite da porca mais pesada (etapa 5). Se o aluno duvidar de que a massa se cancela, abra o rascunho logo abaixo desta fala."],
      ["Prática, com o apoio sumindo. A primeira linha é o exemplo. Na segunda, falta a aceleração. Na terceira, tudo com você.", ["t3-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito."],
      ["Conferindo: na segunda, $-12$ dividido por $4$, $-3\\,\\text{m/s}^2$. Na terceira, $15$ menos $15$ dá zero: sem força resultante, sem aceleração — o bloco fica parado ou segue com velocidade constante.", ["t3-ans"]],
      ["Explique: o que o sinal de menos em $F = -kx$ está dizendo?", [],
        "Autoexplicação: não ajude. Resposta esperada: \"a força aponta sempre para o lado contrário do deslocamento, de volta ao equilíbrio\"."],
    ], {
      newPage: true,
      questions: [
        ["Posso escolher a esquerda como positiva?", "Pode. Os sinais trocam, mas a conclusão física é a mesma: $a = +3\\,\\text{m/s}^2$ com a esquerda positiva é a mesma aceleração para a esquerda."],
        ["E se $F_R = 0$, o corpo está parado?", "Não necessariamente: ele não acelera. Pode estar parado ou andando em linha reta com velocidade constante (1ª lei)."],
      ],
      pads: [
        pad("t3-r1", "Por que a massa se cancela quando a força vem do peso?", "A etapa afirma que, se a força é proporcional à massa, a aceleração não depende dela.", {
          anchor: "t3-mass",
          elements: [
            T("t3-r1-q", "Queremos mostrar: se $F$ é proporcional a $m$, a aceleração $a = F/m$ não depende de $m$."),
            TAB("t3-r1-t", ["massa", "peso $mg$", "$a = F/m$"], [
              ["$1\\,\\text{kg}$", "$10\\,\\text{N}$", "$10/1 = 10\\,\\text{m/s}^2$"],
              ["$3\\,\\text{kg}$", "$30\\,\\text{N}$", "$30/3 = 10\\,\\text{m/s}^2$"],
              ["$50\\,\\text{kg}$", "$500\\,\\text{N}$", "$500/50 = 10\\,\\text{m/s}^2$"],
            ], "queda livre, sem ar, $g = 10\\,\\text{m/s}^2$"),
            DER("t3-r1-d", [
              ["F = m\\,g\\sin\\theta", "none", "uma parte do peso (rampa ou pêndulo)"],
              ["a = \\dfrac{m\\,g\\sin\\theta}{m} = g\\sin\\theta", "implies", "o $m$ de cima cancela o de baixo", "result"],
            ]),
          ],
          say: [
            ["Vamos ver por que a massa some da resposta quando a força vem do peso.", ["t3-r1-q"]],
            ["Com números, em queda livre: um corpo de $1\\,\\text{kg}$ tem peso de $10\\,\\text{N}$; um de $3\\,\\text{kg}$, $30\\,\\text{N}$; um de $50\\,\\text{kg}$, $500\\,\\text{N}$. O mais pesado é puxado com mais força — mas também é mais difícil de acelerar, na mesma proporção. A aceleração dá sempre $10$.", ["t3-r1-t"]],
            ["Em geral: se a força é uma parte do peso, como $mg\\sin\\theta$ na rampa — ou no pêndulo —, a massa está em cima e embaixo, e se cancela. Sobra $g\\sin\\theta$, que não depende da massa.", ["t3-r1-d"]],
          ],
          questions: [["Então uma pena e uma pedra caem juntas?", "No vácuo, sim (foi feito na Lua, em 1971). No ar, a resistência do ar não é proporcional à massa, e a pena perde."]],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 9. Tijolo 4: radiano
    // ------------------------------------------------------------------
    step("t4", "definitions", "Tijolo 4: o radiano", "Definir o radiano como arco sobre raio e usar x = Rθ.", [
      T("t4-t", "Tijolo 4 · O radiano", "subtitle"),
      NOTE("t4-why", "info", "Para pensar", "Por que a calculadora tem o modo RAD? O que é, afinal, um ângulo de $1$ radiano?"),
      ROWW("t4-row", [
        [1, [
          DIAG("t4-fig", [-2.5, 2.7], [-2.4, 2.5], [
            circ([0, 0], 2, "gray"),
            sg([0, 0], [2, 0], "ink", "none", "$R$"),
            sg([0, 0], [1.081, 1.683], "ink", "none", "$R$"),
            arc([0, 0], 2, 0, 57.3, "result", "none", "$x = R$"),
            ang([0, 0], [1, 0], [1.081, 1.683], 0.6, "$1\\,\\text{rad}$"),
            pt([0, 0], "ink"),
          ], "md", "arco do tamanho do raio: $1$ radiano"),
        ]],
        [1.2, [
          DER("t4-d", [
            ["\\theta = \\dfrac{x}{R}", "none", "definição: arco medido em raios"],
            ["\\text{volta: } \\theta = \\dfrac{2\\pi R}{R} = 2\\pi", "implies", "o arco da volta é o contorno"],
            ["360^\\circ = 2\\pi\\,\\text{rad},\\quad 180^\\circ = \\pi\\,\\text{rad}", "implies", "$1\\,\\text{rad} \\approx 57{,}3^\\circ$"],
            ["x = R\\,\\theta", "therefore", "só com $\\theta$ em radianos", "result"],
          ]),
        ]],
      ]),
      TAB("t4-fade", ["", "raio $R$", "ângulo", "arco $x = R\\theta$"], [
        ["resolvido", "$2\\,\\text{m}$", "$1{,}5\\,\\text{rad}$", "$2 \\cdot 1{,}5 = 3\\,\\text{m}$"],
        ["completa", "$0{,}5\\,\\text{m}$", "$\\pi\\,\\text{rad}$", "$0{,}5 \\cdot \\pi \\approx$ " + BLANK],
        ["sua vez", "$1\\,\\text{m}$", "$30^\\circ$", BLANK],
      ], "", 0),
      LIST("t4-ans", ["completa: $0{,}5\\pi \\approx 1{,}57\\,\\text{m}$ (meia volta)", "sua vez: $30^\\circ = \\pi/6 \\approx 0{,}52\\,\\text{rad}$, então $x \\approx 0{,}52\\,\\text{m}$"], "check", "intermediate"),
    ], [
      ["Quarto tijolo, o do lado do movimento. Pergunta de por quê: por que a calculadora tem o modo RAD? O que é um ângulo de um radiano?", ["t4-t", "t4-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Uma combinação de letras, que vai valer até o fim da aula: o raio se chama $R$ e o comprimento do arco se chama $x$. Agora pegue o raio $R$ de uma circunferência e \"entorte\" esse pedaço de fio sobre ela. O ângulo que esse arco abre, no centro, é $1$ radiano. Ou seja: o radiano mede o ângulo contando quantos raios cabem no arco.", ["t4-fig"],
        "Combinação de letras: arco $x$ e raio $R$ em todas as etapas; só no pêndulo o raio vira o fio, $\\ell$. Se o aluno estranhar a troca de letra, diga que a letra é só um nome."],
      ["Então o ângulo em radianos é o arco dividido pelo raio. Numa volta inteira, o arco é o contorno, $2\\pi R$; dividindo por $R$, a volta tem $2\\pi$ radianos. Por isso $360^\\circ$ são $2\\pi$ e $180^\\circ$ são $\\pi$. Um radiano dá uns $57^\\circ$. E, invertendo a definição: arco é raio vezes ângulo, $x = R\\theta$ — que só vale em radianos, porque foi assim que o radiano foi definido.", ["t4-d"],
        "Se o aluno não souber de onde vem o $2\\pi R$, abra o rascunho logo abaixo desta fala."],
      ["Prática, com o apoio sumindo. A primeira está pronta. Na segunda, é só fazer a conta. Na terceira, cuidado: o ângulo está em graus.", ["t4-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito. A 3ª linha tem uma armadilha de propósito: o ângulo está em graus."],
      ["Conferindo: meia volta num raio de meio metro dá $0{,}5\\pi$, uns $1{,}57\\,\\text{m}$. Na terceira, primeiro converta: $30^\\circ$ é um sexto de $180^\\circ$, ou seja, $\\pi/6$, uns $0{,}52$ radiano. Aí o arco é $0{,}52\\,\\text{m}$. Quem fez $1$ vezes $30$ e achou $30$ metros caiu na armadilha dos graus.", ["t4-ans"],
        "Teste rápido na calculadora, junto com o aluno: $\\sin(0{,}1)$ em RAD dá $0{,}0998$ — quase $0{,}1$; em DEG dá $0{,}0017$. Na aula do pêndulo, o radiano aparece duas vezes: em $x = \\ell\\theta$ (etapa 4 dela — lá $R = \\ell$) e em $\\sin\\theta \\approx \\theta$ (etapa 5)."],
      ["Explique com as suas palavras: o que é um radiano, e por que $x = R\\theta$ não funciona em graus?", [],
        "Autoexplicação: não ajude. Resposta esperada: \"$1$ radiano é o ângulo cujo arco tem o tamanho do raio; $x = R\\theta$ é a própria definição do radiano, por isso só vale em radianos\"."],
    ], {
      newPage: true,
      questions: [
        ["Radiano tem unidade?", "É uma razão entre dois comprimentos (arco sobre raio), então é um número puro. Escrevemos \"rad\" só para lembrar que é ângulo."],
        ["Por que a Física prefere radianos?", "Porque fórmulas como $x = R\\theta$, $v = \\omega R$ e $\\sin\\theta \\approx \\theta$ ficam simples, sem fatores de conversão."],
      ],
      pads: [
        pad("t4-r1", "Por que o contorno da circunferência é $2\\pi R$?", "A definição do radiano usa o comprimento da circunferência sem justificá-lo.", {
          anchor: "t4-d",
          elements: [
            T("t4-r1-q", "Queremos mostrar: o contorno de qualquer circunferência de raio $R$ é $C = 2\\pi R$."),
            TAB("t4-r1-t", ["objeto", "diâmetro $d$", "contorno $C$ (barbante)", "$C/d$"], [
              ["tampa", "$8{,}0\\,\\text{cm}$", "$25{,}1\\,\\text{cm}$", "$3{,}14$"],
              ["prato", "$24\\,\\text{cm}$", "$75{,}4\\,\\text{cm}$", "$3{,}14$"],
              ["roda de bicicleta", "$66\\,\\text{cm}$", "$207\\,\\text{cm}$", "$3{,}14$"],
            ], "medidas com um barbante"),
            DER("t4-r1-d", [
              ["\\dfrac{C}{d} = \\pi \\approx 3{,}14", "none", "a mesma razão em todo círculo"],
              ["C = \\pi\\,d = 2\\pi R", "implies", "o diâmetro são dois raios", "result"],
            ]),
          ],
          say: [
            ["De onde vem o $2\\pi R$?", ["t4-r1-q"]],
            ["Faça a experiência: passe um barbante em volta de uma tampa, de um prato, de uma roda. Meça o contorno e divida pelo diâmetro. Dá sempre a mesma coisa: $3{,}14$. Todo círculo é uma ampliação de outro, então a razão não muda — é o mesmo argumento do seno.", ["t4-r1-t"]],
            ["Essa razão fixa ganhou um nome: $\\pi$. Então o contorno é $\\pi$ vezes o diâmetro, e como o diâmetro são dois raios, $C = 2\\pi R$.", ["t4-r1-d"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 10. Tijolo 5: taxa de variação
    // ------------------------------------------------------------------
    step("t5", "concepts", "Tijolo 5: taxa de variação", "Entender velocidade e aceleração como taxas e ver que, se x = Rθ, as taxas também ficam multiplicadas por R.", [
      T("t5-t", "Tijolo 5 · Taxa de variação", "subtitle"),
      NOTE("t5-why", "info", "Para pensar", "Se uma grandeza é sempre o dobro de outra, o que acontece com a rapidez com que cada uma muda?"),
      ROWW("t5-row", [
        [1, [
          TAB("t5-tab", ["$t$ (s)", "$\\theta$ (rad)", "$x = 2\\theta$ (m)"], [
            ["$0$", "$0$", "$0$"],
            ["$1$", "$0{,}3$", "$0{,}6$"],
            ["$2$", "$0{,}6$", "$1{,}2$"],
            ["$3$", "$0{,}9$", "$1{,}8$"],
          ], "arco de raio $R = 2\\,\\text{m}$"),
        ]],
        [1.2, [
          GRAPH("t5-g", {
            x: [0, 3.3], y: [0, 2.0], xLabel: "$t$", yLabel: "", aspect: "wide", width: "md",
            fns: [
              { expr: "0.6*x", ink: "variable", label: "$x$", domain: [0, 3.2] },
              { expr: "0.3*x", ink: "data", label: "$\\theta$", domain: [0, 3.2] },
            ],
          }),
        ]],
      ]),
      DER("t5-d", [
        ["\\dfrac{\\Delta\\theta}{\\Delta t} = 0{,}3\\,\\text{rad/s},\\qquad \\dfrac{\\Delta x}{\\Delta t} = 0{,}6\\,\\text{m/s}", "none", "inclinações das duas retas"],
        ["x = R\\,\\theta \\;\\Rightarrow\\; \\Delta x = R\\,\\Delta\\theta", "implies", "em cada intervalo"],
        ["v = R\\,\\dot\\theta,\\qquad a = R\\,\\ddot\\theta", "therefore", "a taxa e a taxa da taxa", "result"],
      ]),
      NOTE("t5-not", "definition", "Notação", "$\\dot\\theta$ (um ponto): taxa de variação de $\\theta$, em rad/s. $\\ddot\\theta$ (dois pontos): taxa de variação de $\\dot\\theta$, em rad/s². Como $v$ é a taxa de $x$ e $a$ é a taxa de $v$."),
      TAB("t5-fade", ["", "relação", "taxa do ângulo", "taxa do arco"], [
        ["resolvido", "$x = 2\\theta$", "$0{,}3\\,\\text{rad/s}$", "$2 \\cdot 0{,}3 = 0{,}6\\,\\text{m/s}$"],
        ["completa", "$x = 0{,}5\\,\\theta$", "$2\\,\\text{rad/s}$", "$0{,}5 \\cdot 2 = $ " + BLANK],
        ["sua vez", "raio de $1{,}5\\,\\text{m}$", "$0{,}4\\,\\text{rad/s}$", BLANK],
      ], "", 0),
      LIST("t5-ans", ["completa: $1\\,\\text{m/s}$", "sua vez: $v = 1{,}5 \\cdot 0{,}4 = 0{,}6\\,\\text{m/s}$; e se $\\ddot\\theta = 0{,}2\\,\\text{rad/s}^2$, então $a = 1{,}5 \\cdot 0{,}2 = 0{,}3\\,\\text{m/s}^2$"], "check", "intermediate"),
    ], [
      ["Quinto tijolo. Pergunta de por quê: se uma grandeza é sempre o dobro de outra, o que acontece com a rapidez com que cada uma muda?", ["t5-t", "t5-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Uma bolinha num arco de raio $R = 2\\,\\text{m}$ — as mesmas letras do tijolo 4: arco $x$, raio $R$. O ângulo cresce $0{,}3$ radiano a cada segundo, e o arco, que é sempre o dobro, cresce $0{,}6$ metro a cada segundo.", ["t5-tab"],
        "Não é preciso falar em derivada: \"taxa de variação\" e \"inclinação\" bastam para a aula do pêndulo (que usa $d\\theta/dt$ e $d^2\\theta/dt^2$ na etapa 4)."],
      ["No gráfico, as duas retas: a do arco é duas vezes mais inclinada que a do ângulo. Inclinação é taxa de variação — é isso que a velocidade é: quanto a posição muda por segundo.", ["t5-g"],
        "Se o aluno não reconhecer a velocidade como inclinação do gráfico posição × tempo, o tijolo de baixo é o MU (Análise Gráfica)."],
      ["Em geral: se $x = R\\theta$, em qualquer intervalo $\\Delta x = R\\,\\Delta\\theta$. Dividindo pelo tempo, a velocidade é $R$ vezes a taxa do ângulo. E o mesmo raciocínio, aplicado mais uma vez, dá a aceleração: $R$ vezes a taxa da taxa do ângulo.", ["t5-d"],
        "Se a passagem de $x = R\\theta$ para $\\Delta x = R\\,\\Delta\\theta$ não ficar clara, abra o rascunho logo abaixo desta fala."],
      ["Os pontinhos são só notação. Um ponto em cima do $\\theta$: a taxa de variação dele. Dois pontos: a taxa de variação da taxa. Exatamente como a velocidade é a taxa da posição e a aceleração, a taxa da velocidade.", ["t5-not"]],
      ["Prática, com o apoio sumindo. A primeira linha é a da tabela. Na segunda, é só multiplicar. Na terceira, você monta tudo.", ["t5-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito."],
      ["Conferindo: na segunda, $0{,}5$ vezes $2$, $1\\,\\text{m/s}$. Na terceira, o raio é $1{,}5\\,\\text{m}$: $1{,}5$ vezes $0{,}4$, $0{,}6\\,\\text{m/s}$. E se o ângulo estivesse acelerando $0{,}2\\,\\text{rad/s}^2$, a aceleração da bolinha seria $1{,}5$ vezes isso, $0{,}3\\,\\text{m/s}^2$.", ["t5-ans"]],
      ["Explique com as suas palavras: se $x = R\\theta$, por que a velocidade é $R$ vezes a taxa do ângulo?", [],
        "Autoexplicação: não ajude. Resposta esperada: \"em cada intervalo o arco muda $R$ vezes mais que o ângulo, então muda $R$ vezes mais depressa\"."],
    ], {
      newPage: true,
      questions: [
        ["E se o raio mudasse durante o movimento?", "Aí $\\Delta x$ não seria só $R\\,\\Delta\\theta$: apareceriam termos extras. Por isso, no pêndulo, o fio precisa ser inextensível."],
        ["Os pontinhos são a mesma coisa que $d\\theta/dt$?", "São: $\\dot\\theta = d\\theta/dt$ e $\\ddot\\theta = d^2\\theta/dt^2$. É a notação de Newton para derivadas no tempo."],
      ],
      pads: [
        pad("t5-r1", "Por que $\\Delta x = R\\,\\Delta\\theta$?", "A etapa passa de $x = R\\theta$ para $\\Delta x = R\\Delta\\theta$ sem mostrar a conta.", {
          anchor: "t5-d",
          elements: [
            T("t5-r1-q", "Queremos mostrar: se $x = R\\theta$ e $R$ é constante, a variação de $x$ é $R$ vezes a variação de $\\theta$."),
            DER("t5-r1-d", [
              ["\\Delta x = x_2 - x_1 = R\\,\\theta_2 - R\\,\\theta_1", "none", "variação: final menos inicial"],
              ["\\Delta x = R\\,(\\theta_2 - \\theta_1) = R\\,\\Delta\\theta", "equals", "$R$ em evidência (o mesmo nos dois)", "result"],
            ]),
            T("t5-r1-c", "Conferindo com a tabela: de $t = 1$ a $t = 3$, $\\Delta\\theta = 0{,}6$ e $\\Delta x = 1{,}2 = 2 \\cdot 0{,}6$ ✓", "note", "intermediate"),
          ],
          say: [
            ["A passagem que parece óbvia, mas vale ver: por que $\\Delta x = R\\,\\Delta\\theta$?", ["t5-r1-q"]],
            ["A variação é o valor final menos o inicial. Os dois têm o mesmo $R$, porque o raio não muda. Coloco o $R$ em evidência, e o que sobra dentro do parêntese é a variação do ângulo.", ["t5-r1-d"]],
            ["E a tabela confirma: entre $1$ e $3$ segundos, o ângulo variou $0{,}6$ e o arco, $1{,}2$, o dobro.", ["t5-r1-c"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 11. Tijolo 6: período, frequência e ω
    // ------------------------------------------------------------------
    step("t6", "definitions", "Tijolo 6: período, frequência e ω", "Definir período, frequência e velocidade angular e passar de ω² para T.", [
      T("t6-t", "Tijolo 6 · Período, frequência e $\\omega$", "subtitle"),
      NOTE("t6-why", "info", "Para pensar", "O que quer dizer \"oscilar com período de $2\\,\\text{s}$\"? E por que tanta fórmula tem um $2\\pi$?"),
      ROWW("t6-row", [
        [1.2, [
          GRAPH("t6-g", {
            caption: "algo que se repete: $\\theta(t) = 0{,}2\\cos(\\pi t)$",
            x: [0, 4.2], y: [-0.3, 0.36], xLabel: "$t$ (s)", yLabel: "$\\theta$", aspect: "wide", width: "md",
            fns: [{ expr: "0.2*cos(pi*x)", ink: "variable", domain: [0, 4.1] }],
            pts: [{ x: 0, y: 0.2, ink: "ink" }, { x: 2, y: 0.2, ink: "ink" }],
            segs: [{ from: [0, 0.29], to: [2, 0.29], ink: "result", arrow: "both", label: "$T = 2\\,\\text{s}$" }],
          }),
        ]],
        [1, [
          DER("t6-d", [
            ["T = \\dfrac{\\text{tempo}}{\\text{n}^\\circ\\text{ de voltas}}", "none", "segundos por volta (ou ida e volta)"],
            ["f = \\dfrac{1}{T}", "none", "voltas por segundo (Hz)"],
            ["\\omega = \\dfrac{2\\pi}{T} = 2\\pi f", "none", "radianos por segundo"],
            ["T = \\dfrac{2\\pi}{\\omega}", "therefore", "", "result"],
          ]),
        ]],
      ]),
      TAB("t6-fade", ["", "dado", "$T$", "$f$", "$\\omega$"], [
        ["resolvido", "$4$ voltas em $2\\,\\text{s}$", "$0{,}5\\,\\text{s}$", "$2\\,\\text{Hz}$", "$2\\pi/0{,}5 = 4\\pi\\,\\text{rad/s}$"],
        ["completa", "$10$ oscilações em $20\\,\\text{s}$", "$2\\,\\text{s}$", BLANK, BLANK],
        ["sua vez", "$\\omega^2 = 9\\,\\text{s}^{-2}$", BLANK, BLANK, BLANK],
      ], "", 0),
      LIST("t6-ans", ["completa: $f = 0{,}5\\,\\text{Hz}$ e $\\omega = 2\\pi/2 = \\pi \\approx 3{,}1\\,\\text{rad/s}$", "sua vez: $\\omega = 3\\,\\text{rad/s}$, $T = 2\\pi/3 \\approx 2{,}1\\,\\text{s}$ e $f \\approx 0{,}48\\,\\text{Hz}$"], "check", "intermediate"),
    ], [
      ["Último tijolo. Pergunta de por quê: o que quer dizer oscilar com período de dois segundos? E por que tanta fórmula de movimento tem um $2\\pi$?", ["t6-t", "t6-why"],
        "Pergunta de por quê: deixe o aluno tentar responder antes de seguir. Se ele já souber explicar, o tijolo está firme — acelere."],
      ["Este gráfico mostra algo que se repete: vai, volta, e recomeça igual. O tempo para repetir uma vez é o período. Aqui, de um pico ao próximo, são $2\\,\\text{s}$.", ["t6-g"]],
      ["Três grandezas para a mesma repetição, cada uma contando uma coisa. O período $T$ conta segundos por volta. A frequência $f$ conta voltas por segundo: é o inverso. E a velocidade angular $\\omega$ conta radianos por segundo — e como uma volta tem $2\\pi$ radianos, é $2\\pi$ dividido pelo período. Daí o $2\\pi$. Invertendo: $T = 2\\pi/\\omega$. Um aviso de letras: na aula do pêndulo, o período de pequenas oscilações aparece como $T_0$, porque lá o $T$ sozinho é a tração do fio.", ["t6-d"],
        "Faça em voz alta o aviso de letras do fim desta fala: aqui $T$ é o período; na aula do pêndulo, o período de pequenas oscilações é $T_0$ e o $T$ sozinho é a tração do fio."],
      ["Prática com o apoio sumindo. Na terceira linha, atenção: você não recebe o período, e sim $\\omega^2$. É exatamente o tipo de passagem que acontece no fim da aula do pêndulo.", ["t6-fade"],
        "Exemplo com apoio retirado: linha resolvida → linha para completar → linha toda do aluno. No modo Manual, pare depois desta fala e espere ele preencher as lacunas antes de revelar o gabarito. A 3ª linha treina a passagem do fim da aula do pêndulo: a dedução termina com $\\omega^2 = g/\\ell$ (etapa 6 dela) e o aluno precisa chegar sozinho a $T_0 = 2\\pi/\\omega = 2\\pi\\sqrt{\\ell/g}$ (etapa 7)."],
      ["Conferindo: dez oscilações em vinte segundos, período de $2\\,\\text{s}$, frequência de meia oscilação por segundo, e $\\omega = 2\\pi/2 = \\pi$, uns $3{,}1\\,\\text{rad/s}$. Na terceira: se $\\omega^2 = 9$, então $\\omega = 3$, e o período é $2\\pi/3$, uns $2{,}1$ segundos.", ["t6-ans"]],
      ["Explique com as suas palavras: qual a diferença entre período, frequência e $\\omega$? O que cada um conta?", [],
        "Autoexplicação: não ajude. Resposta esperada: \"$T$ é quanto dura uma volta, $f$ quantas voltas cabem em um segundo, $\\omega$ quantos radianos se percorrem por segundo\"."],
    ], {
      newPage: true,
      questions: [
        ["No pêndulo, uma \"volta\" é o quê?", "Uma oscilação completa: sair de um lado, ir até o outro e voltar ao ponto de partida."],
        ["Por que se usa $\\omega$ e não só $f$?", "Porque, com $\\omega$, a função que descreve a oscilação fica $\\cos(\\omega t)$, sem fatores extras: em um período, $\\omega t$ anda exatamente $2\\pi$."],
      ],
      pads: [
        pad("t6-r1", "Por que $\\omega = 2\\pi/T$?", "A etapa apresenta a relação entre velocidade angular e período como definição.", {
          anchor: "t6-d",
          elements: [
            T("t6-r1-q", "Queremos mostrar: se uma volta leva $T$ segundos, a velocidade angular é $\\omega = 2\\pi/T$."),
            DER("t6-r1-d", [
              ["\\omega = \\dfrac{\\Delta\\theta}{\\Delta t}", "none", "taxa de variação do ângulo (tijolo 5)"],
              ["\\Delta\\theta = 2\\pi \\text{ (uma volta)},\\quad \\Delta t = T", "none", "tijolo 4: a volta tem $2\\pi$ rad"],
              ["\\omega = \\dfrac{2\\pi}{T}", "therefore", "", "result"],
            ]),
            T("t6-r1-c", "Conferindo: um ponteiro de segundos, $T = 60\\,\\text{s}$: $\\omega = 2\\pi/60 \\approx 0{,}105\\,\\text{rad/s}$, e em $15\\,\\text{s}$ ele gira $0{,}105 \\cdot 15 \\approx 1{,}57 = \\pi/2$ — um quarto de volta ✓", "note", "intermediate"),
          ],
          say: [
            ["De onde vem $\\omega = 2\\pi/T$? Ele junta dois tijolos.", ["t6-r1-q"]],
            ["A velocidade angular é a taxa de variação do ângulo: tijolo 5. Em uma volta, o ângulo varia $2\\pi$ radianos — tijolo 4 — e o tempo gasto é o período. Dividindo, $\\omega = 2\\pi/T$.", ["t6-r1-d"]],
            ["Teste com o ponteiro de segundos de um relógio: uma volta em $60\\,\\text{s}$. Em $15\\,\\text{s}$, ele deve girar um quarto de volta, $\\pi/2$. E a conta dá isso mesmo.", ["t6-r1-c"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // 12. Mistura (intercalação)
    // ------------------------------------------------------------------
    step("p12", "solution", "Mistura: escolha a ferramenta", "Resolver exercícios misturados, decidindo primeiro qual tijolo cada um pede.", [
      T("p12-t", "Mistura: primeiro escolha a ferramenta", "subtitle"),
      T("p12-i", "Antes de resolver, escreva ao lado de cada item o número do tijolo que ele pede.", "note", "gray"),
      LIST("p12-q", [
        "Uma corda puxa um trenó com $50\\,\\text{N}$, a $60^\\circ$ da horizontal. Quanto da força puxa para a frente?",
        "Um ventilador dá $5$ voltas por segundo. Qual é o seu $\\omega$?",
        "Uma bola de $0{,}5\\,\\text{kg}$ está à direita do fundo de uma tigela, e a força resultante sobre ela vale $2\\,\\text{N}$. Com a direita positiva, qual é a aceleração, com sinal?",
        "A ponta de um ponteiro de $15\\,\\text{cm}$ gira $0{,}2\\,\\text{rad}$. Quanto ela anda?",
        "No mesmo ponteiro, o ângulo cresce $0{,}1\\,\\text{rad/s}$. Qual é a velocidade da ponta?",
        "Num triângulo retângulo, o cateto oposto a $\\theta$ mede $3$ e a hipotenusa, $6$. Quanto vale $\\sin\\theta$? Que ângulo é esse?",
      ], "number"),
      TAB("p12-a", ["", "Tijolo", "Resposta"], [
        ["1", "2 (decompor)", "$50\\cos 60^\\circ = 25\\,\\text{N}$"],
        ["2", "6 (período e $\\omega$)", "$\\omega = 2\\pi f = 10\\pi \\approx 31\\,\\text{rad/s}$"],
        ["3", "3 (2ª lei com sinal)", "restauradora, $F = -2\\,\\text{N}$: $a = -4\\,\\text{m/s}^2$"],
        ["4", "4 (radiano)", "$x = R\\theta = 15 \\cdot 0{,}2 = 3\\,\\text{cm}$"],
        ["5", "5 (taxa)", "$v = R\\,\\dot\\theta = 15 \\cdot 0{,}1 = 1{,}5\\,\\text{cm/s}$"],
        ["6", "1 (seno)", "$\\sin\\theta = 3/6 = 0{,}5 \\Rightarrow \\theta = 30^\\circ$"],
      ], "gabarito"),
    ], [
      ["Agora os exercícios vêm misturados, fora de ordem — como na prova. A habilidade nova aqui não é fazer a conta: é reconhecer qual ferramenta usar.", ["p12-t"],
        "Intercalação (interleaving): misturar os tipos obriga o aluno a decidir QUAL ferramenta usar — exatamente o que falta quando ele \"entende a aula, mas não consegue fazer sozinho\"."],
      ["Então, antes de resolver qualquer coisa, escreva ao lado de cada item o número do tijolo que ele pede.", ["p12-i"]],
      ["São seis itens. Primeiro classifique todos; depois resolva. Você tem uns cinco minutos.", ["p12-q"],
        "O item 3 tem uma armadilha de sinal de propósito. Depois desta fala, pare e espere uns 5 minutos, sem dar dicas."],
      ["Gabarito. O trenó é decomposição: a parte para a frente é $50\\cos 60^\\circ$, $25\\,\\text{N}$. O ventilador é período e $\\omega$: $2\\pi$ vezes $5$, uns $31\\,\\text{rad/s}$. A tigela é a 2ª lei com sinal: a bola está à direita, então a força restauradora aponta para a esquerda, $-2\\,\\text{N}$, e $a = -4\\,\\text{m/s}^2$. O ponteiro é radiano: $3\\,\\text{cm}$. A velocidade da ponta é taxa: $1{,}5\\,\\text{cm/s}$. E o triângulo é seno: $0{,}5$, ou seja, $30^\\circ$. Confira também se a classificação bateu — ela é tão importante quanto a resposta.", ["p12-a"],
        "Corrija primeiro a classificação. Classificação errada com conta certa = o aluno sabe o procedimento, mas não reconhece quando usá-lo: dê mais exercícios misturados, não mais exercícios do mesmo tijolo."],
    ], {
      newPage: true,
      questions: [
        ["Por que não fazer um bloco de exercícios de cada tijolo?", "Porque aí você sabe de antemão qual ferramenta usar. Na prova — e na aula do pêndulo — ninguém avisa. Misturar treina justamente essa escolha."],
      ],
    }),

    // ------------------------------------------------------------------
    // 13. Explicar e conectar
    // ------------------------------------------------------------------
    step("p13", "conclusion", "Explique e conecte: onde cada tijolo entra", "Explicar cada tijolo com as próprias palavras e ligar cada um ao ponto da aula do pêndulo em que ele será usado.", [
      T("p13-t", "Onde cada tijolo entra na aula do pêndulo", "subtitle"),
      TAB("p13-tab", ["Tijolo", "Na aula do pêndulo", "Etapa"], [
        ["1 · seno e cosseno", "as componentes $mg\\sin\\theta$ e $mg\\cos\\theta$ do peso", "2"],
        ["2 · decompor forças", "o peso decomposto ao longo do fio e na direção do movimento", "2"],
        ["3 · 2ª lei com sinal", "$\\sum F_t = -mg\\sin\\theta = ma$ e a massa que se cancela", "3 e 6"],
        ["4 · radiano", "$x = \\ell\\theta$ e $\\sin\\theta \\approx \\theta$", "4 e 5"],
        ["5 · taxa de variação", "$v = \\ell\\,\\dot\\theta$ e $a = \\ell\\,\\ddot\\theta$", "4"],
        ["6 · período e $\\omega$", "$\\omega^2 = g/\\ell \\Rightarrow T_0 = 2\\pi\\sqrt{\\ell/g}$", "7"],
      ], "o mapa da etapa 1, agora com endereço"),
      NOTE("p13-let", "definition", "As letras na aula do pêndulo", "$\\theta$: ângulo (em rad) · $x$: arco · $R$: raio do arco (no pêndulo, o raio é o fio: $R = \\ell$) · $mg$: peso · $\\dot\\theta$, $\\ddot\\theta$: taxas de $\\theta$ · $\\omega$: rad/s · período: $T_0$ (lá, o $T$ sozinho é a tração do fio)."),
      T("p13-n", "Explique com suas palavras — sem fórmula decorada:", "body"),
      LIST("p13-q", [
        "O que o seno de um ângulo mede?",
        "Por que uma força pode ter sinal negativo?",
        "O que é um ângulo de $1$ radiano?",
        "Se $x = R\\theta$, por que $v = R\\,\\dot\\theta$?",
        "Por que a massa às vezes se cancela?",
      ], "number", "variable"),
    ], [
      ["Antes do ticket de saída, vamos conectar. Esta tabela é o mapa do começo da aula, agora com endereço: cada tijolo, e o ponto exato da aula do pêndulo em que ele vai ser usado. O seno e a decomposição aparecem logo na etapa 2, quando decompomos o peso. A 2ª lei com sinal é a etapa 3, com o famoso sinal de menos. O radiano e a taxa de variação, nas etapas 4 e 5. E o período, no fim.", ["p13-t", "p13-tab"],
        "Ligar cada tijolo ao ponto exato em que ele será usado dá ao aluno uma âncora para a aula seguinte (Ausubel)."],
      ["E as letras quase não mudam: o ângulo é $\\theta$, o arco é $x$, o peso é $mg$. Duas novidades: no pêndulo, o raio do arco é o próprio fio, e por isso lá ele ganha o nome do fio, $\\ell$ — ou seja, $R = \\ell$. E o período de pequenas oscilações se chama $T_0$, porque a letra $T$ sozinha vai ser a tração do fio.", ["p13-let"]],
      ["Agora a parte mais importante: você explica. Como se fosse para um colega que faltou hoje. Sem fórmula decorada: o que cada coisa significa.", ["p13-n"],
        "Autoexplicação (Chi) / técnica de Feynman: explicar revela os buracos que o \"entendi\" esconde. Critério: a explicação não pode ser só repetir a fórmula."],
      ["Cinco perguntas. Responda em voz alta, uma de cada vez. Se você travar em alguma, ótimo: achamos mais um tijolo para firmar.", ["p13-q"],
        "Se o aluno travar numa pergunta, volte ao tijolo correspondente (etapas 6 a 11) e repita só o exemplo com apoio retirado. Desafio extra: peça que ele desenhe o mapa da etapa 1 de memória."],
    ], {
      newPage: true,
      questions: [
        ["E se eu souber fazer a conta, mas não souber explicar?", "Então o tijolo ainda está meio solto. Você decorou o procedimento, e é isso que trava quando o problema muda um pouco. Volte ao exemplo resolvido e explique cada linha."],
      ],
    }),

    // ------------------------------------------------------------------
    // 14. Ticket de saída
    // ------------------------------------------------------------------
    step("p14", "verification", "Ticket de saída", "Resolver sozinho, sem consulta, um problema que usa os seis tijolos, e decidir se o aluno está pronto para a aula do pêndulo.", [
      T("p14-t", "Ticket de saída", "subtitle"),
      ROWW("p14-row", [
        [1, [
          DIAG("p14-fig", [-1.6, 2.2], [-3.4, 0.5], [
            ground([-1.0, 0], [1.0, 0], "above"),
            sg([0, 0], [0, -3.1], "gray", "none", "", true, "thin"),
            sg([0, 0], [0.299, -2.985], "ink", "none", "$0{,}5\\,\\text{m}$"),
            ang([0, 0], [0, -1], [0.299, -2.985], 1.3, "$0{,}1\\,\\text{rad}$"),
            ball([0.299, -2.985], 0.2, "blue", "$0{,}2\\,\\text{kg}$"),
          ], "sm", "a bolinha afastada da vertical"),
        ]],
        [1.8, [
          T("p14-e", "Uma bolinha de $0{,}2\\,\\text{kg}$, presa a um fio de $0{,}5\\,\\text{m}$, está afastada $0{,}1\\,\\text{rad}$ da vertical. Use $g = 10\\,\\text{m/s}^2$ e $\\sin 0{,}1 \\approx 0{,}1$."),
        ]],
      ]),
      LIST("p14-q", [
        "(a) Quanto vale a componente do peso perpendicular ao fio?",
        "(b) Só essa componente age na direção do movimento. Com o lado em que a bolinha está como positivo, qual é a aceleração, com sinal?",
        "(c) Quanto a bolinha anda, ao longo do arco, até chegar à vertical?",
        "(d) Num instante, o ângulo diminui $0{,}4\\,\\text{rad}$ por segundo. Qual é a velocidade da bolinha?",
        "(e) Ela faz $10$ idas e voltas em $14\\,\\text{s}$. Qual é o período? E $\\omega$?",
      ], "arrow"),
      TAB("p14-a", ["", "Resolução", "Tijolo"], [
        ["(a)", "$mg\\sin\\theta = 0{,}2 \\cdot 10 \\cdot 0{,}1 = 0{,}20\\,\\text{N}$", "1, 2"],
        ["(b)", "$a = \\dfrac{F}{m} = -\\dfrac{0{,}20}{0{,}2} = -1{,}0\\,\\text{m/s}^2$", "3"],
        ["(c)", "raio $=$ fio: $x = R\\theta = 0{,}5 \\cdot 0{,}1 = 0{,}05\\,\\text{m}$", "4"],
        ["(d)", "$v = R\\,\\dot\\theta = 0{,}5 \\cdot 0{,}4 = 0{,}20\\,\\text{m/s}$", "5"],
        ["(e)", "$T = \\dfrac{14\\,\\text{s}}{10} = 1{,}4\\,\\text{s}$; $\\omega = \\dfrac{2\\pi}{1{,}4} \\approx 4{,}5\\,\\text{rad/s}$", "6"],
      ], "gabarito"),
    ], [
      ["Para terminar, o ticket de saída. Este você resolve sozinho, sem consulta e sem a minha ajuda, em cinco minutos. É ele que diz se os tijolos estão no lugar.", ["p14-t"],
        "Ticket de saída: o único critério confiável de aprendizagem é o aluno fazer sozinho, sem dicas — não o \"entendeu?\". Não ajude durante os 5 minutos."],
      ["Uma bolinha de $0{,}2\\,\\text{kg}$ num fio de meio metro, afastada $0{,}1$ radiano da vertical. Repare: é um pêndulo — mas você já consegue analisá-lo só com os tijolos de hoje.", ["p14-fig", "p14-e"]],
      ["Cinco itens, um por tijolo. Pode começar.", ["p14-q"]],
      ["Gabarito. (a) A componente perpendicular ao fio é $mg\\sin\\theta$: $0{,}2$ vezes $10$ vezes $0{,}1$, $0{,}20\\,\\text{N}$. (b) Ela puxa de volta, para o lado negativo: a aceleração é $-1{,}0\\,\\text{m/s}^2$ — e repare que a massa se cancelou, deu $-g\\sin\\theta$. (c) Arco é raio vezes ângulo, e o raio é o fio, $0{,}5\\,\\text{m}$: $5\\,\\text{cm}$. (d) A velocidade é o fio vezes a taxa do ângulo: $0{,}20\\,\\text{m/s}$. (e) Dez idas e voltas em $14\\,\\text{s}$: período de $1{,}4\\,\\text{s}$, e $\\omega = 2\\pi/1{,}4$, uns $4{,}5\\,\\text{rad/s}$. Na aula do pêndulo, vamos provar que esse $1{,}4\\,\\text{s}$ sai direto da fórmula $2\\pi\\sqrt{\\ell/g}$.", ["p14-a"],
        "Confira antes de falar: com $\\ell = 0{,}5\\,\\text{m}$ e $g = 10$, a fórmula do pêndulo dá $T_0 = 2\\pi\\sqrt{0{,}05} \\approx 1{,}40\\,\\text{s}$, o mesmo do item (e) — guarde como gancho para o fim da aula do pêndulo."],
      ["Acertou os cinco, explicando o raciocínio? Está pronto para a aula do pêndulo. Errou algum? A última coluna diz qual tijolo revisar antes. E uma combinação: a próxima aula começa com três perguntas desta, sem consulta.", [],
        "Decisão: 5 de 5, explicando o raciocínio → pronto para a aula do pêndulo. Errou (a): etapas 6–7; (b): etapa 8; (c): etapa 9; (d): etapa 10; (e): etapa 11. Recuperação espaçada: abra a próxima aula com os itens (b), (c) e (e), sem consulta. O problema irmão (botão no topo) é um segundo ticket, para outro dia."],
    ], {
      newPage: true,
      questions: [
        ["Por que a aceleração do item (b) não depende da massa?", "Porque a força é uma parte do peso, $mg\\sin\\theta$; dividindo pela massa, sobra $g\\sin\\theta$. É o tijolo 3 — e a resposta do desafio da porca mais pesada."],
        ["Por que podemos usar $\\sin 0{,}1 \\approx 0{,}1$?", "Porque o ângulo é pequeno e está em radianos: $\\sin 0{,}1 = 0{,}0998$. Na aula do pêndulo você vai ver por que essa aproximação funciona."],
      ],
    }),
  ],
  simulator: {
    kind: "pendulum",
    title: "Testando os palpites do desafio",
    goal: "Conferir, sem fórmula, os palpites da etapa 5: o que muda (e o que não muda) o tempo de uma ida e volta.",
    params: [
      { key: "L", value: 1 },
      { key: "amp", value: 5 },
      { key: "g", value: 9.8 },
    ],
    experiments: [
      {
        id: "e1",
        title: "A referência",
        instruction: "Fio de 1 m, soltando de 5°, na Terra. Meça o tempo de uma ida e volta.",
        params: [{ key: "L", value: 1 }, { key: "amp", value: 5 }, { key: "g", value: 9.8 }],
        question: "Quanto tempo leva uma ida e volta?",
        answer: "Cerca de 2,0 s. É a referência para comparar os próximos testes.",
      },
      {
        id: "e2",
        title: "Fio 4 vezes mais comprido",
        instruction: "Mude o comprimento para 4 m, sem mexer no resto.",
        params: [{ key: "L", value: 4 }, { key: "amp", value: 5 }, { key: "g", value: 9.8 }],
        question: "Seu palpite era 4 vezes mais tempo? Quanto deu?",
        answer: "Cerca de 4,0 s: só dobrou. O tempo cresce com a raiz quadrada do comprimento — a aula do pêndulo vai mostrar de onde vem essa raiz.",
      },
      {
        id: "e3",
        title: "Soltando de mais alto",
        instruction: "Volte a 1 m e solte de 10° em vez de 5°.",
        params: [{ key: "L", value: 1 }, { key: "amp", value: 10 }, { key: "g", value: 9.8 }],
        question: "Indo mais longe, ela demora mais?",
        answer: "Praticamente não: continua ≈ 2,0 s. Ela vai mais longe, mas também mais depressa. Para ângulos pequenos, o período não depende da amplitude.",
      },
      {
        id: "e4",
        title: "Na Lua",
        instruction: "1 m, 5°, com a gravidade da Lua (1,6 m/s²).",
        params: [{ key: "L", value: 1 }, { key: "amp", value: 5 }, { key: "g", value: 1.6 }],
        question: "Mais rápido ou mais devagar?",
        answer: "Bem mais devagar: ≈ 5,0 s. A força que puxa de volta é uma parte do peso, e na Lua o peso é menor.",
      },
      {
        id: "e5",
        title: "E a porca mais pesada?",
        instruction: "Procure o controle de massa no simulador. Ele não existe — de propósito.",
        params: [{ key: "L", value: 1 }, { key: "amp", value: 5 }, { key: "g", value: 9.8 }],
        question: "Por que o simulador nem tem um controle de massa?",
        answer: "Porque a massa não muda o período: a força que puxa de volta é uma parte do peso, $mg\\sin\\theta$, e na 2ª lei a massa se cancela (tijolo 3).",
      },
    ],
    studentQuestions: [
      { question: "Por que o tempo só dobra se o fio fica 4 vezes maior?", answer: "Porque o período é proporcional a $\\sqrt{\\ell}$, e $\\sqrt{4} = 2$. A dedução é o assunto da aula do pêndulo." },
      { question: "E se eu soltar de 60°?", answer: "Aí o período aumenta um pouco (uns 7%): a aproximação de ângulos pequenos deixa de valer. Experimente no simulador." },
    ],
  },
};
