/**
 * Aula de exercícios de Matemática: área do círculo, comprimento do arco e
 * área do setor circular (escrita à mão, sem IA), para aula particular com
 * alunos com dificuldade de aprendizagem.
 *
 * Segue o método de docs/METODO-DE-AULA.md, na variante "aula de exercícios":
 *   - 4 encontros curtos (~45 min), cada um aberto por revisão relâmpago;
 *   - quatro ideias, cada uma em duas etapas (entender tN → praticar tNp),
 *     e o "exemplo pensado em voz alta" de cada ideia já é um exercício
 *     resolvido;
 *   - 10 exercícios resolvidos numerados (1 em t1, 2–3, 4 em t2, 5–6, 7 em t3,
 *     8, 9 em t4, 10), cada um com item gêmeo para o aluno;
 *   - mistura (intercalação), 5 desafios (d1–d5) cuja resolução fica SÓ nas
 *     orientações do roteiro, e ticket de saída.
 *
 * Notação, a mesma em todas as etapas — raio R, diâmetro d, contorno
 * (comprimento da circunferência) C, área A, ângulo central α em graus,
 * comprimento do arco ℓ, área do setor A_s; π ≈ 3,14. A ideia que une tudo é
 * a FRAÇÃO DA VOLTA: α/360 do contorno dá o arco; α/360 da área dá o setor.
 *
 * Etapas: p1 p2 t1 t1p x2 x3 | e2 t2 t2p x5 x6 t3 t3p x8 | e3 t4 t4p x10 m1 |
 *         e4 d1 d2 d3 d4 d5 fim.
 */
import type { LessonContentInput, Shape } from "@qi/shared";
import { ang, arc, ball, circ, DER, DIAG, ground, LIST, lbl, NOTE, pad, poly, pt, rect, ROWW, sg, step, T, TAB } from "./kit.ts";
import { CARD, CHALLENGE, CHECK, CRA, explain, FADE, hints, ME, RESOLVED, REVIEW, REVIEW_FIX, solution, TWIN, WHY } from "./metodo.ts";

/** Lacuna (o aluno completa). */
const BLANK = "$\\square$";

type P = [number, number];
const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** Pontos de um arco de circunferência (graus, sentido anti-horário). */
const arcPts = (c: P, r: number, a0: number, a1: number, n = 24): P[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    return [r3(c[0] + r * Math.cos(a)), r3(c[1] + r * Math.sin(a))] as P;
  });
/** Setor circular como polígono (centro + arco). */
const sector = (c: P, r: number, a0: number, a1: number, fill: "highlight" | "none" = "highlight"): Shape =>
  poly([c, ...arcPts(c, r, a0, a1)], "ink", fill);
/** Ponto na circunferência. */
const at = (c: P, r: number, deg: number): P => [r3(c[0] + r * Math.cos((deg * Math.PI) / 180)), r3(c[1] + r * Math.sin((deg * Math.PI) / 180))];

/** Pizza rearrumada: 8 fatias alternadas formando um "quase retângulo" de base πR e altura R. */
const pizzaShapes = (): Shape[] => {
  const R = 1.4, w = (Math.PI * R) / 4, x0 = 0.7, cx = -1.9, cy = 0.7;
  const out: Shape[] = [circ([cx, cy], R, "ink")];
  for (let k = 0; k < 4; k++) out.push(sg(at([cx, cy], R, 45 * k), at([cx, cy], R, 45 * k + 180), "gray", "none", "", false, "thin"));
  out.push(sg([cx + R + 0.15, cy], [x0 - 0.2, cy], "gray", "end"));
  for (let i = 0; i < 4; i++) {
    out.push(poly([[r3(x0 + i * w), 0], [r3(x0 + (i + 1) * w), 0], [r3(x0 + (i + 0.5) * w), R]], "ink", "highlight"));
    out.push(poly([[r3(x0 + (i + 0.5) * w), R], [r3(x0 + (i + 1.5) * w), R], [r3(x0 + (i + 1) * w), 0]], "ink", "none"));
  }
  out.push(sg([x0, -0.35], [r3(x0 + 4 * w), -0.35], "result", "both", "base: metade da volta, $\\pi R$"));
  out.push(sg([r3(x0 + 4.5 * w + 0.3), 0], [r3(x0 + 4.5 * w + 0.3), R], "result", "both", "$R$"));
  return out;
};

export const MATH_CIRCLE_LESSON: LessonContentInput = {
  plan: {
    title: "Círculo: área, arco e setor — exercícios",
    statement:
      "Aula de exercícios: calcular o comprimento da circunferência e a área do círculo, o comprimento de um arco e a área de um setor circular — sempre pela fração da volta — e a área de regiões formadas por círculos, setores e polígonos. São 10 exercícios resolvidos passo a passo e 5 desafios.",
    subject: "Matemática",
    topic: "Círculo — área, comprimento do arco e área do setor",
    subtopics: [
      "Comprimento da circunferência e área do círculo",
      "Comprimento do arco: fração da volta",
      "Área do setor circular",
      "Regiões compostas: coroa e segmento circular",
    ],
    level: "Ensino Fundamental II (9º ano) / Ensino Médio",
    learningObjective:
      "Resolver sozinho, sem consulta, problemas de contorno e área do círculo, comprimento de arco e área de setor, escolhendo a fórmula pela fração da volta e pela unidade (cm ou cm²), e calcular áreas de regiões compostas somando e subtraindo peças.",
    prerequisites: ["Área do retângulo e do triângulo", "Frações e simplificação", "Potências e raiz quadrada"],
    finalAnswer:
      "$C = 2\\pi R$, $A = \\pi R^2$, $\\ell = \\tfrac{\\alpha}{360^\\circ}\\cdot 2\\pi R$, $A_s = \\tfrac{\\alpha}{360^\\circ}\\cdot \\pi R^2$; região composta = soma ou diferença de peças. Ticket de saída ($R = 10\\,\\text{cm}$, $\\alpha = 36^\\circ$): (a) $\\tfrac{1}{10}$ da volta; (b) $\\ell = 2\\pi \\approx 6{,}28\\,\\text{cm}$; (c) $A_s = 10\\pi \\approx 31{,}4\\,\\text{cm}^2$; (d) $90\\pi \\approx 282{,}6\\,\\text{cm}^2$.",
    estimatedMinutes: 180,
    commonMistakes: [
      {
        mistake: "Usar o diâmetro no lugar do raio: com $d = 10\\,\\text{cm}$, calcular $A = \\pi \\cdot 10^2 = 100\\pi$.",
        why: "O enunciado dá o diâmetro e o aluno coloca na fórmula o primeiro número que aparece.",
        correction: "As fórmulas usam o RAIO. Antes de tudo, se vier o diâmetro, divida por 2: $R = 5$ e $A = 25\\pi \\approx 78{,}5\\,\\text{cm}^2$ (quatro vezes menos!).",
        stepId: "t1p",
      },
      {
        mistake: "Multiplicar o ângulo pelo raio, em graus: arco de $60^\\circ$ com $R = 12$ dá $\\ell = 60 \\cdot 12 = 720\\,\\text{cm}$.",
        why: "Lembra vagamente de \"arco = ângulo × raio\" (que só vale em radianos) e usa o ângulo em graus.",
        correction: "Em graus, o arco é uma FRAÇÃO do contorno: $\\tfrac{60}{360} = \\tfrac16$ de $2\\pi \\cdot 12 = 24\\pi$, ou seja, $4\\pi \\approx 12{,}6\\,\\text{cm}$. Confira: o arco nunca passa do contorno.",
        stepId: "t2p",
      },
      {
        mistake: "Trocar arco e setor: calcular a área da fatia com $2\\pi R$ (ou a borda com $\\pi R^2$).",
        why: "As duas fórmulas usam a mesma fração $\\tfrac{\\alpha}{360}$ e o aluno não pergunta se a grandeza é comprimento ou área.",
        correction: "Pergunte primeiro: é borda (cm) ou é fatia (cm²)? Borda usa o contorno $2\\pi R$; fatia usa a área $\\pi R^2$.",
        stepId: "t3p",
      },
      {
        mistake: "Na coroa, subtrair os raios antes de elevar ao quadrado: $\\pi(5 - 3)^2 = 4\\pi$.",
        why: "Acha que \"tirar o furo\" pode ser feito nos raios.",
        correction: "Subtraia ÁREAS, não raios: $\\pi \\cdot 5^2 - \\pi \\cdot 3^2 = 25\\pi - 9\\pi = 16\\pi \\approx 50{,}2\\,\\text{cm}^2$.",
        stepId: "t4p",
      },
      {
        mistake: "Na área do segmento circular, esquecer de tirar o triângulo (dar só a área do setor).",
        why: "Não pinta a região pedida e confunde o segmento (entre a corda e o arco) com a fatia inteira.",
        correction: "Pinte a região. O setor é o segmento mais o triângulo; então segmento $=$ setor $-$ triângulo: $9\\pi - 18 \\approx 10{,}3\\,\\text{cm}^2$.",
        stepId: "t4p",
      },
    ],
    siblingProblem: {
      statement:
        "Um leque aberto tem a forma de um setor circular de raio $20\\,\\text{cm}$ e ângulo central de $135^\\circ$. (a) Que fração da volta ele ocupa? (b) Quanto mede a borda curva? (c) Qual é a área do leque? (d) O papel só começa a $5\\,\\text{cm}$ do centro (perto do centro só há varetas). Qual é a área de papel? Use $\\pi \\approx 3{,}14$.",
      data: ["$R = 20\\,\\text{cm}$", "$\\alpha = 135^\\circ$", "papel a partir de $r = 5\\,\\text{cm}$"],
      hint: "Tudo é fração da volta: $\\tfrac{135}{360}$ simplifica para $\\tfrac38$. Em (d), o papel é um pedaço de coroa: setor grande menos setor pequeno.",
      answer:
        "(a) $\\tfrac{135}{360} = \\tfrac38$; (b) $\\ell = \\tfrac38 \\cdot 40\\pi = 15\\pi \\approx 47{,}1\\,\\text{cm}$; (c) $A_s = \\tfrac38 \\cdot 400\\pi = 150\\pi \\approx 471\\,\\text{cm}^2$; (d) $\\tfrac38 \\cdot (400\\pi - 25\\pi) = 140{,}625\\pi \\approx 441{,}6\\,\\text{cm}^2$.",
    },
  },
  steps: [
    // ==================================================================
    // ENCONTRO 1 · contorno e área do círculo
    // ==================================================================
    step("p1", "introduction", "O círculo e suas partes", "Apresentar as partes do círculo, as letras da aula e o que vamos calcular.", [
      T("p1-t", "Círculo: contorno, área, arco e setor", "subtitle"),
      ROWW("p1-row", [
        [1, [
          DIAG("p1-fig", [-3.4, 3.6], [-3.3, 3.4], [
            sector([0, 0], 2.8, 25, 85),
            circ([0, 0], 2.8, "ink"),
            sg([-2.8, 0], [2.8, 0], "gray", "none", "diâmetro $d$", true),
            arc([0, 0], 2.8, 25, 85, "red", "none", "arco $\\ell$"),
            ang([0, 0], at([0, 0], 1, 25), at([0, 0], 1, 85), 0.7, "$\\alpha$"),
            lbl(at([0, 0], 1.9, 60), "setor", "ink", "center", "sm"),
            sg([0, 0], at([0, 0], 2.8, 230), "ink", "none", "raio $R$"),
            pt([0, 0], "ink", "$O$"),
          ], "md", "centro $O$, raio $R$ e ângulo central $\\alpha$"),
        ]],
        [1.2, [
          TAB("p1-tab", ["", "o que mede", "unidade"], [
            ["contorno $C$", "o comprimento da volta inteira", "cm"],
            ["área $A$", "o espaço dentro do círculo", "$\\text{cm}^2$"],
            ["arco $\\ell$", "um pedaço do contorno", "cm"],
            ["setor", "uma fatia do círculo", "$\\text{cm}^2$"],
          ], "duas são comprimentos, duas são áreas"),
          NOTE("p1-pi", "remember", "Combinado", "Primeiro a resposta com $\\pi$ (exata); depois, se pedir, use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("p1-plan", "Nesta aula: 10 exercícios resolvidos, passo a passo, e 5 desafios para você.", "body", "variable"),
    ], [
      ["Hoje a aula é de exercícios: vamos calcular contorno e área do círculo, arcos e fatias. Tudo passo a passo, e com calma.", ["p1-t"],
        "Aula de exercícios em 4 encontros de ~45 min: (1) contorno e área, etapas 1–6; (2) arco e setor, 7–14; (3) regiões compostas e mistura, 15–19; (4) desafios e ticket de saída, 20–26. Se o aluno já domina contorno e área (aquecimento sem erros), pule direto para a etapa 7."],
      ["Primeiro, os nomes das partes. Este ponto no meio é o centro. Do centro até a borda é o raio, $R$. Atravessando o círculo inteiro, passando pelo centro, é o diâmetro, $d$ — que vale dois raios. Um pedaço da borda é um arco; vamos chamar o comprimento dele de $\\ell$. E a fatia entre dois raios é o setor; o ângulo dela no centro é o ângulo central, $\\alpha$.", ["p1-fig"],
        "Vocabulário: fale devagar e peça para o aluno apontar cada parte no desenho (\"onde está o raio? e o arco?\"). As letras ficam as mesmas na aula toda: $R$ raio, $d$ diâmetro, $C$ contorno, $A$ área, $\\alpha$ ângulo central em graus, $\\ell$ comprimento do arco."],
      ["Repare nesta tabela: o contorno e o arco são comprimentos, medidos em centímetros. A área e o setor são áreas, medidas em centímetros quadrados. Essa diferença vai nos salvar de muitos erros.", ["p1-tab"],
        "A confusão entre comprimento e área é o erro que mais aparece neste assunto. Peça que o aluno diga, para cada linha, se é \"borda\" ou \"recheio\"."],
      ["Um combinado: primeiro deixamos a resposta com $\\pi$, que é a resposta exata. Só no fim, se o exercício pedir, trocamos $\\pi$ por $3{,}14$.", ["p1-pi"]],
      ["Serão dez exercícios resolvidos, sempre com um parecido para você fazer logo depois, e, no último encontro, cinco desafios.", ["p1-plan"],
        "Cada exercício resolvido é feito com o aluno prevendo o próximo passo; em seguida vem um item gêmeo que ele faz sozinho. Os desafios só têm a resolução aqui no roteiro."],
    ], { newPage: true }),

    step("p2", "interpretation", "Aquecimento: puxando da memória", "Conferir, sem consulta, as contas que a aula usa: área do retângulo, frações de 360°, potência e raio a partir do diâmetro.", [
      T("p2-t", "Aquecimento · sem consulta", "subtitle"),
      LIST("p2-q", [
        "Um retângulo mede $5\\,\\text{cm}$ por $3\\,\\text{cm}$. Qual é a área?",
        "Quanto é $\\tfrac14$ de $360^\\circ$? E $60^\\circ$ é que fração de $360^\\circ$?",
        "Calcule $3{,}14 \\cdot 10^2$.",
        "Um círculo tem $12\\,\\text{cm}$ de diâmetro. Quanto mede o raio?",
      ], "number"),
      LIST("p2-a", [
        "$5 \\cdot 3 = 15\\,\\text{cm}^2$",
        "$360 \\div 4 = 90^\\circ$; $\\tfrac{60}{360} = \\tfrac16$",
        "primeiro a potência: $10^2 = 100$; depois $3{,}14 \\cdot 100 = 314$",
        "$R = 12 \\div 2 = 6\\,\\text{cm}$",
      ], "check", "intermediate"),
    ], [
      ["Antes de começar, quatro perguntas rápidas, sem caderno de consulta. Elas mostram se as contas que vamos usar estão firmes.", ["p2-t", "p2-q"],
        "Diagnóstico dos pré-requisitos, sem consulta, uns 4 minutos. Não ajude: o objetivo é descobrir o que falta, não acertar."],
      ["Conferindo. Área do retângulo: base vezes altura, $15\\,\\text{cm}^2$. Um quarto de $360$ é $90$; e $60$ sobre $360$ simplifica para um sexto. Em $3{,}14$ vezes $10$ ao quadrado, primeiro a potência — $100$ —, depois a multiplicação: $314$. E o raio é metade do diâmetro: $6$.", ["p2-a"],
        "Errou 1: revise área do retângulo (a área do círculo vai nascer de um \"quase retângulo\"). Errou 2: faça frações de uma pizza antes da etapa 8 (meia, um quarto, um sexto, um oitavo). Errou 3: reforce \"potência antes da multiplicação\" — é o erro clássico de $\\pi R^2$. Errou 4: insista em sublinhar \"diâmetro\" nos enunciados. Anote nas anotações privadas."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Ideia 1 · entender: contorno e área
    // ------------------------------------------------------------------
    step("t1", "concepts", "Ideia 1 · Entender: contorno e área do círculo", "Ver, recortando uma pizza de papel, por que a área do círculo é πR²; relembrar C = 2πR; acompanhar o exercício resolvido 1.", [
      T("t1-t", "Ideia 1 · Contorno e área do círculo", "subtitle"),
      NOTE("t1-why", "info", "Para pensar", "Uma pizza com o dobro do raio rende o dobro? Ou mais que isso?"),
      ROWW("t1-row", [
        [1.35, [
          T("t1-c", "Recorte um círculo de papel em 8 fatias e monte-as alternando: uma para cima, outra para baixo."),
          DIAG("t1-fig", [-3.5, 6.6], [-0.9, 2.2], pizzaShapes(), "full", "as fatias formam um quase retângulo"),
        ]],
        [1, [
          DER("t1-d", [
            ["C = \\pi\\, d = 2\\pi R", "none", "a volta mede $\\pi$ diâmetros"],
            ["\\text{base} = \\tfrac{C}{2} = \\pi R", "implies", "metade das fatias fica embaixo"],
            ["A = \\text{base} \\cdot \\text{altura} = \\pi R \\cdot R", "implies", "área do quase retângulo"],
            ["A = \\pi R^2", "therefore", "", "result"],
          ]),
        ]],
      ]),
      T("t1-ext", "Exercício resolvido 1 · Uma pizza tem $20\\,\\text{cm}$ de raio. Quanto mede a borda? E a área?", "body", "variable"),
      DER("t1-ex", [
        ["\\text{dados: } R = 20\\,\\text{cm}", "none", "os dados"],
        ["C = 2\\pi \\cdot 20 = 40\\pi \\approx 125{,}6\\,\\text{cm}", "implies", "a borda é o contorno: cm"],
        ["A = \\pi \\cdot 20^2 = 400\\pi \\approx 1256\\,\\text{cm}^2", "implies", "primeiro $20^2 = 400$, depois o $\\pi$"],
        ["C \\text{ em cm},\\ A \\text{ em cm}^2", "therefore", "confira as unidades ✓", "result"],
      ]),
    ], [
      ["Primeira ideia. Começo com uma pergunta: uma pizza com o dobro do raio rende o dobro de pizza? Ou mais? Dê o seu palpite; não precisa acertar agora.", ["t1-t", "t1-why"], WHY],
      ["Vamos descobrir de onde vem a área do círculo. Recorte um círculo de papel em oito fatias iguais. Agora monte as fatias lado a lado, alternando: uma com a ponta para cima, a outra com a ponta para baixo. Que figura apareceu?", ["t1-c", "t1-fig"],
        CRA + " Material: papel, compasso (ou um prato para contornar) e tesoura. Dê uns 5 minutos. Se der, corte depois uma das fatias ao meio: com mais fatias, a figura fica ainda mais parecida com um retângulo."],
      ["Apareceu quase um retângulo. A altura dele é o raio, $R$. E a base? Metade das fatias ficou embaixo, então a base é metade da borda da pizza. A borda inteira é o contorno, $C = 2\\pi R$; metade dela, $\\pi R$. Área do retângulo: base vezes altura, $\\pi R$ vezes $R$. Então a área do círculo é $\\pi R^2$.", ["t1-d"],
        "Se o aluno perguntar de onde vem o $C = 2\\pi R$, abra o rascunho logo abaixo desta fala (o barbante em volta da tampa)."],
      ["Pergunta relâmpago: um círculo tem raio $3\\,\\text{cm}$. Qual é a área, deixando com $\\pi$?", [],
        "Checagem de entendimento — resposta: $9\\pi\\,\\text{cm}^2$. Se ele responder $6\\pi$, ele multiplicou por $2$ em vez de elevar ao quadrado: peça para ler $R^2$ em voz alta (\"$R$ vezes $R$\"). Elogie a estratégia, não só o acerto."],
      ["Exercício resolvido 1, pensando em voz alta. Pizza de raio $20\\,\\text{cm}$. Primeiro escrevo os dados. A borda é um comprimento: é o contorno, $2\\pi$ vezes $20$, $40\\pi$, uns $125{,}6\\,\\text{cm}$. A área: primeiro elevo o raio ao quadrado — $20$ vezes $20$, $400$ — e só depois coloco o $\\pi$: $400\\pi$, uns $1256\\,\\text{cm}^2$. Por último confiro as unidades: borda em centímetros, área em centímetros quadrados.", ["t1-ext", "t1-ex"], ME],
    ], {
      newPage: true,
      questions: [
        ["O que é o $\\pi$, afinal?", "É quantas vezes o diâmetro cabe no contorno: um pouco mais de $3$ vezes ($3{,}14159\\ldots$), em qualquer círculo."],
        ["Por que não posso usar o diâmetro em $\\pi R^2$?", "Porque a altura do quase retângulo é o raio. Com o diâmetro, a área sai $4$ vezes maior."],
      ],
      pads: [
        pad("t1-r1", "De onde vem $C = 2\\pi R$?", "A dedução da área usa o contorno sem justificá-lo.", {
          anchor: "t1-d",
          elements: [
            T("t1-r1-q", "Queremos mostrar: o contorno de qualquer círculo é $C = \\pi\\,d = 2\\pi R$."),
            TAB("t1-r1-t", ["objeto", "diâmetro $d$", "contorno $C$ (barbante)", "$C \\div d$"], [
              ["tampa", "$8{,}0\\,\\text{cm}$", "$25{,}1\\,\\text{cm}$", "$3{,}14$"],
              ["prato", "$24\\,\\text{cm}$", "$75{,}4\\,\\text{cm}$", "$3{,}14$"],
              ["roda de bicicleta", "$66\\,\\text{cm}$", "$207\\,\\text{cm}$", "$3{,}14$"],
            ], "medidas com um barbante"),
            DER("t1-r1-d", [
              ["\\dfrac{C}{d} = \\pi \\approx 3{,}14", "none", "a mesma divisão em todo círculo"],
              ["C = \\pi\\,d = 2\\pi R", "implies", "o diâmetro são dois raios", "result"],
            ]),
          ],
          say: [
            ["De onde vem o $2\\pi R$?", ["t1-r1-q"]],
            ["Passe um barbante em volta de uma tampa, de um prato, de uma roda. Meça o contorno e divida pelo diâmetro. Dá sempre a mesma coisa: uns $3{,}14$. Todo círculo é uma ampliação de outro, então essa divisão não muda.", ["t1-r1-t"]],
            ["Esse número fixo se chama $\\pi$. O contorno é $\\pi$ vezes o diâmetro; como o diâmetro são dois raios, $C = 2\\pi R$.", ["t1-r1-d"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // Ideia 1 · praticar
    // ------------------------------------------------------------------
    step("t1p", "solution", "Ideia 1 · Praticar: contorno e área", "Calcular contorno e área seguindo o cartão, com o apoio diminuindo até resolver sozinho.", [
      T("t1p-t", "Ideia 1 · Praticar: contorno e área", "subtitle"),
      T("t1-pt", "Cartão do procedimento", "body", "variable"),
      LIST("t1-proc", [
        "Ache o raio $R$. Veio o diâmetro? Divida por $2$.",
        "Contorno (comprimento, cm): $C = 2\\pi R$.",
        "Área (cm²): $A = \\pi R^2$ — eleve o raio ao quadrado ANTES de pôr o $\\pi$.",
        "Deixe com $\\pi$; se pedir, use $\\pi \\approx 3{,}14$.",
        "Confira a unidade: contorno em cm, área em cm².",
      ], "number"),
      TAB("t1-fade", ["", "dado", "raio $R$", "$C = 2\\pi R$", "$A = \\pi R^2$"], [
        ["resolvido", "$R = 20\\,\\text{cm}$", "$20$", "$40\\pi \\approx 125{,}6\\,\\text{cm}$", "$400\\pi \\approx 1256\\,\\text{cm}^2$"],
        ["juntos", "$R = 3\\,\\text{cm}$", "$3$", "$6\\pi \\approx 18{,}8\\,\\text{cm}$", BLANK],
        ["com o cartão", "$d = 10\\,\\text{cm}$", BLANK, BLANK, BLANK],
        ["sem o cartão", "$d = 2\\,\\text{m}$", BLANK, BLANK, BLANK],
      ], "use $\\pi \\approx 3{,}14$", 0),
      LIST("t1-ans", [
        "juntos: $A = \\pi \\cdot 3^2 = 9\\pi \\approx 28{,}3\\,\\text{cm}^2$",
        "com o cartão: $R = 5$; $C = 10\\pi \\approx 31{,}4\\,\\text{cm}$; $A = 25\\pi \\approx 78{,}5\\,\\text{cm}^2$",
        "sem o cartão: $R = 1$; $C = 2\\pi \\approx 6{,}28\\,\\text{m}$; $A = \\pi \\approx 3{,}14\\,\\text{m}^2$",
      ], "check", "intermediate"),
      NOTE("t1-warn", "warning", "Cuidado", "Veio o diâmetro? Divida por $2$ antes. E $\\pi R^2$ é $\\pi \\cdot R \\cdot R$: não é $2R$ nem $(\\pi R)^2$."),
    ], [
      ["Agora é a sua vez. Este é o cartão do procedimento: os mesmos passos do exercício 1, sempre na mesma ordem. Pode olhar para ele quantas vezes quiser.", ["t1p-t", "t1-pt", "t1-proc"], CARD],
      ["A primeira linha é o exercício que já fizemos. A segunda fazemos juntos: eu fiz o contorno, você faz a área. A terceira é sua, com o cartão — repare que veio o diâmetro. Na última, eu cubro o cartão e você resolve sozinho.", ["t1-fade"],
        FADE + " " + hints("pergunte \"qual é o passo 1 do cartão?\"", "pergunte \"esse número é o raio ou o diâmetro?\"", "peça que ele leia $\\pi R^2$ em voz alta: \"pi vezes raio vezes raio\"")],
      ["Conferindo, linha por linha. Juntos: $3$ ao quadrado é $9$, área $9\\pi$, uns $28{,}3\\,\\text{cm}^2$. Com o cartão: diâmetro $10$, raio $5$; contorno $10\\pi$, uns $31{,}4\\,\\text{cm}$; área $25\\pi$, uns $78{,}5\\,\\text{cm}^2$. Sem o cartão: diâmetro $2\\,\\text{m}$, raio $1\\,\\text{m}$; contorno $2\\pi$, uns $6{,}28\\,\\text{m}$; área $\\pi$, uns $3{,}14\\,\\text{m}^2$.", ["t1-ans"], CHECK],
      ["O cuidado desta ideia: usar o diâmetro como se fosse o raio. A área sai quatro vezes maior! E lembre: raio ao quadrado é raio vezes raio.", ["t1-warn"]],
      ["Para fechar, explique em voz alta, como se fosse para um colega: a pizza com o dobro do raio rende o dobro? Por quê?", [],
        explain("\"não: rende 4 vezes mais, porque a área usa o raio ao quadrado — dobrando o raio, $R \\cdot R$ fica $2 \\cdot 2 = 4$ vezes maior\".")],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 2
    // ------------------------------------------------------------------
    step("x2", "solution", "Exercício resolvido 2 · Quantas voltas dá a roda?", "Usar o contorno como a distância de uma volta da roda.", [
      T("x2-t", "Exercício resolvido 2 · Quantas voltas dá a roda?", "subtitle"),
      ROWW("x2-row", [
        [1, [
          DIAG("x2-fig", [-1.6, 5.4], [-0.9, 2.3], [
            ground([-1.5, 0], [5.3, 0], "below"),
            circ([0, 1], 1, "ink"),
            sg([0, 0], [0, 2], "data", "both", "$60\\,\\text{cm}$"),
            pt([0, 1], "ink"),
            sg([1.4, 0.35], [5.1, 0.35], "result", "end", "$942\\,\\text{m}$"),
          ], "full", "uma volta anda um contorno"),
        ]],
        [1.3, [
          T("x2-st", "Uma roda de bicicleta tem $60\\,\\text{cm}$ de diâmetro. Quantas voltas completas ela dá para andar $942\\,\\text{m}$? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("x2-rt", "Resolução", "body", "variable"),
      DER("x2-d", [
        ["R = 60 \\div 2 = 30\\,\\text{cm} = 0{,}3\\,\\text{m}", "none", "raio, na mesma unidade da distância"],
        ["C = 2\\pi \\cdot 0{,}3 = 0{,}6\\pi \\approx 1{,}884\\,\\text{m}", "implies", "uma volta anda um contorno"],
        ["\\text{voltas} = 942 \\div 1{,}884 = 500", "implies", "distância ÷ contorno"],
        ["500 \\text{ voltas}", "therefore", "", "result"],
      ]),
      T("x2-you", "Agora você: uma roda de $50\\,\\text{cm}$ de diâmetro anda $157\\,\\text{m}$. Quantas voltas?"),
      T("x2-ya", "$R = 0{,}25\\,\\text{m}$; $C = 0{,}5\\pi \\approx 1{,}57\\,\\text{m}$; $157 \\div 1{,}57 = 100$ voltas", "note", "intermediate"),
    ], [
      ["Exercício resolvido 2. Leia comigo: uma roda de bicicleta com $60\\,\\text{cm}$ de diâmetro. Quantas voltas ela dá para andar $942$ metros? Sublinhe os dados. E pense: numa volta completa, quanto a bicicleta anda?", ["x2-t", "x2-fig", "x2-st"], RESOLVED],
      ["Resolução. Primeiro o raio: metade de $60$, $30\\,\\text{cm}$. A distância está em metros, então passo o raio para metros: $0{,}3\\,\\text{m}$. Numa volta, a roda anda exatamente o seu contorno: $2\\pi$ vezes $0{,}3$, uns $1{,}884\\,\\text{m}$. Quantos contornos cabem em $942\\,\\text{m}$? Divido: $500$ voltas.", ["x2-rt", "x2-d"],
        "Ponto-chave para conferir com o aluno: as unidades têm de ser as mesmas antes de dividir. Se ele dividir $942$ por $188{,}4$ (em cm), o resultado sai $5$ — pergunte se faz sentido uma roda andar quase um quilômetro em $5$ voltas."],
      ["Agora você, sozinho: uma roda de $50\\,\\text{cm}$ de diâmetro anda $157$ metros. Quantas voltas?", ["x2-you"], TWIN],
      ["Conferindo: raio $0{,}25\\,\\text{m}$; contorno $0{,}5\\pi$, uns $1{,}57\\,\\text{m}$; $157$ dividido por $1{,}57$ dá $100$ voltas.", ["x2-ya"],
        "Acertou? Peça que ele diga a regra numa frase: \"cada volta anda um contorno\". Errou a unidade? Volte à primeira linha da resolução."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 3
    // ------------------------------------------------------------------
    step("x3", "solution", "Exercício resolvido 3 · Da área para o raio", "Fazer o caminho de volta: da área achar o raio e, com ele, o contorno.", [
      T("x3-t", "Exercício resolvido 3 · Da área para o raio", "subtitle"),
      ROWW("x3-row", [
        [1, [
          DIAG("x3-fig", [-2.4, 2.4], [-2.3, 2.3], [
            circ([0, 0], 2, "ink", "highlight"),
            sg([0, 0], [2, 0], "ink", "none", "$R = ?$"),
            pt([0, 0], "ink"),
            lbl([0, 0.9], "$78{,}5\\,\\text{m}^2$", "ink", "center", "md"),
          ], "full", "canteiro circular"),
        ]],
        [1.3, [
          T("x3-st", "Um canteiro circular tem $78{,}5\\,\\text{m}^2$ de área. Qual é o raio? E quantos metros de cerca são precisos para contorná-lo? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("x3-rt", "Resolução", "body", "variable"),
      DER("x3-d", [
        ["\\pi R^2 = 78{,}5", "none", "a área é o dado; o raio é a incógnita"],
        ["R^2 = 78{,}5 \\div 3{,}14 = 25", "implies", "desfaz o $\\pi$: divide"],
        ["R = \\sqrt{25} = 5\\,\\text{m}", "implies", "desfaz o quadrado: raiz"],
        ["C = 2 \\cdot 3{,}14 \\cdot 5 = 31{,}4\\,\\text{m}", "therefore", "a cerca é o contorno", "result"],
      ]),
      T("x3-you", "Agora você: um círculo tem $12{,}56\\,\\text{cm}^2$ de área. Qual é o raio?"),
      T("x3-ya", "$R^2 = 12{,}56 \\div 3{,}14 = 4$, então $R = 2\\,\\text{cm}$", "note", "intermediate"),
    ], [
      ["Exercício resolvido 3, o caminho de volta. Um canteiro redondo tem $78{,}5\\,\\text{m}^2$ de área. Qual é o raio? E quanto de cerca vai em volta? O que o exercício dá, e o que ele pede?", ["x3-t", "x3-fig", "x3-st"], RESOLVED],
      ["Resolução. Escrevo a fórmula da área com o que eu sei: $\\pi R^2 = 78{,}5$. Para achar o raio, desfaço as contas de trás para a frente. O $\\pi$ está multiplicando: divido $78{,}5$ por $3{,}14$, dá $25$. O raio está ao quadrado: tiro a raiz, $R = 5\\,\\text{m}$. A cerca é o contorno: $2$ vezes $3{,}14$ vezes $5$, $31{,}4\\,\\text{m}$.", ["x3-rt", "x3-d"],
        "Ideia nova deste exercício: desfazer as operações na ordem contrária (primeiro divide pelo $\\pi$, depois tira a raiz). Se o aluno tirar a raiz de $78{,}5$ primeiro, mostre que $\\sqrt{78{,}5} \\approx 8{,}9$ não volta para $78{,}5$ quando fazemos $\\pi R^2$."],
      ["Agora você: um círculo com $12{,}56\\,\\text{cm}^2$ de área. Qual é o raio?", ["x3-you"], TWIN],
      ["Conferindo: $12{,}56$ dividido por $3{,}14$ é $4$; a raiz de $4$ é $2$. Raio de $2\\,\\text{cm}$. Prova real: $3{,}14$ vezes $2^2$ dá $12{,}56$.", ["x3-ya"],
        "Fim do encontro 1. Termine com a prova real feita pelo aluno: substituir o raio encontrado na fórmula e ver a área voltar. Anote o que precisou de ajuda para a revisão do próximo encontro."],
    ], { newPage: true }),

    // ==================================================================
    // ENCONTRO 2 · arco e setor
    // ==================================================================
    step("e2", "introduction", "Encontro 2 · Revisão relâmpago", "Abrir o encontro puxando da memória contorno e área, sem consulta.", [
      T("e2-t", "Revisão relâmpago · sem consulta", "subtitle"),
      LIST("e2-q", [
        "Um círculo tem raio $4\\,\\text{cm}$. Quanto mede o contorno? E a área?",
        "Um círculo tem $10\\,\\text{m}$ de diâmetro. Qual é a área?",
        "O raio triplicou. A área ficou quantas vezes maior?",
      ], "number"),
      LIST("e2-a", [
        "$C = 8\\pi \\approx 25{,}1\\,\\text{cm}$; $A = 16\\pi \\approx 50{,}2\\,\\text{cm}^2$",
        "$R = 5\\,\\text{m}$, então $A = 25\\pi \\approx 78{,}5\\,\\text{m}^2$",
        "$3 \\cdot 3 = 9$ vezes maior",
      ], "check", "intermediate"),
    ], [
      ["Que bom te ver de novo. Três perguntas do último encontro, sem caderno: tentar lembrar já é o exercício.", ["e2-t", "e2-q"], REVIEW],
      ["Conferindo. Raio $4$: contorno $8\\pi$, uns $25{,}1\\,\\text{cm}$; área $16\\pi$, uns $50{,}2\\,\\text{cm}^2$. Diâmetro $10$: raio $5$, área $25\\pi$. E com o raio três vezes maior, a área fica $3$ vezes $3$, nove vezes maior.", ["e2-a"], REVIEW_FIX],
      ["Hoje: pedaços do círculo. O arco, que é um pedaço da borda, e o setor, que é uma fatia. As duas coisas saem da mesma ideia: que fração da volta inteira é o pedaço.", [],
        "Plano do encontro (~45 min): ideia 2 (arco) com os exercícios 4–6, pausa curta, ideia 3 (setor) com os exercícios 7–8. Se o tempo acabar, a ideia 3 abre o próximo encontro."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Ideia 2 · entender: arco
    // ------------------------------------------------------------------
    step("t2", "concepts", "Ideia 2 · Entender: o comprimento do arco", "Ver, dobrando uma tampa de papel, que o arco é a mesma fração do contorno que o ângulo é da volta; acompanhar o exercício resolvido 4.", [
      T("t2-t", "Ideia 2 · O comprimento do arco", "subtitle"),
      NOTE("t2-why", "info", "Para pensar", "Em $15$ minutos, que parte da volta a ponta do ponteiro dos minutos percorre? E em $20$ minutos?"),
      T("t2-c", "Contorno de um círculo de papel $= \\square\\,\\text{cm}$. Dobre em 4: o arco de um quarto mede $\\square\\,\\text{cm}$."),
      ROWW("t2-row", [
        [1, [
          DIAG("t2-fig", [-2.5, 2.7], [-2.4, 2.6], [
            circ([0, 0], 2, "gray"),
            sg([0, 0], [2, 0], "ink", "none", "$R$"),
            sg([0, 0], at([0, 0], 2, 70), "ink"),
            arc([0, 0], 2, 0, 70, "red", "none", "$\\ell$"),
            ang([0, 0], [1, 0], at([0, 0], 1, 70), 0.6, "$\\alpha$"),
            pt([0, 0], "ink"),
          ], "md", "o arco é um pedaço do contorno"),
        ]],
        [1.5, [
          DER("t2-d", [
            ["\\text{fração da volta} = \\dfrac{\\alpha}{360^\\circ}", "none", "que pedaço da volta o ângulo abre"],
            ["\\ell = \\dfrac{\\alpha}{360^\\circ}\\cdot 2\\pi R", "implies", "a mesma fração do contorno", "result"],
          ]),
          T("t2-fr", "Frações da volta: $180^\\circ \\to \\tfrac12$; $90^\\circ \\to \\tfrac14$; $60^\\circ \\to \\tfrac16$; $45^\\circ \\to \\tfrac18$; $30^\\circ \\to \\tfrac1{12}$", "note"),
        ]],
      ]),
      T("t2-ext", "Exercício resolvido 4 · Raio $12\\,\\text{cm}$ e ângulo central de $60^\\circ$. Quanto mede o arco?", "body", "variable"),
      DER("t2-ex", [
        ["\\dfrac{60}{360} = \\dfrac16", "none", "fração da volta, simplificada"],
        ["C = 2\\pi \\cdot 12 = 24\\pi", "implies", "o contorno inteiro"],
        ["\\ell = \\dfrac{24\\pi}{6} = 4\\pi \\approx 12{,}56\\,\\text{cm}", "implies", "um sexto do contorno"],
        ["12{,}56 < 75{,}36", "therefore", "confira: o arco é menor que a volta ✓", "result"],
      ]),
    ], [
      ["Segunda ideia. Uma pergunta de relógio: em $15$ minutos, que parte da volta a ponta do ponteiro dos minutos anda? E em $20$ minutos?", ["t2-t", "t2-why"], WHY],
      ["Vamos medir. Passe o barbante em volta do círculo de papel e meça o contorno. Agora dobre o círculo em quatro e meça, com o barbante, a borda de um dos quartos. Compare os dois números.", ["t2-c"],
        CRA + " Material: o círculo de papel do encontro anterior (ou um novo), barbante e régua. O arco de um quarto deve dar um quarto do contorno; deixe o aluno descobrir dividindo os dois números."],
      ["O arco de um quarto de volta mediu um quarto do contorno. No desenho: o pedaço da borda é o arco, $\\ell$, e o ângulo no centro é $\\alpha$.", ["t2-fig"],
        "Vocabulário: o ângulo central tem o vértice no centro; o arco é o pedaço da borda entre os dois raios. Peça que ele aponte os dois no desenho."],
      ["Então a regra é: primeiro descubro que fração da volta o ângulo abre — $\\alpha$ sobre $360$. O arco é essa mesma fração do contorno: $\\alpha$ sobre $360$ vezes $2\\pi R$. Aqui embaixo, as frações que mais aparecem.", ["t2-d", "t2-fr"],
        "Se o aluno perguntar por que a fração é a mesma, abra o rascunho logo abaixo desta fala (regra de três). Para quem está no Ensino Médio, o rascunho também mostra a versão em radianos."],
      ["Pergunta relâmpago: um círculo tem contorno de $60\\,\\text{cm}$. Quanto mede o arco de $90^\\circ$?", [],
        "Checagem de entendimento — resposta: $90^\\circ$ é um quarto da volta, então $60 \\div 4 = 15\\,\\text{cm}$. Se travar, pergunte \"que pedaço da volta é $90^\\circ$?\" e aponte a lista de frações."],
      ["Exercício resolvido 4, pensando em voz alta. Raio $12$, ângulo de $60^\\circ$. Primeiro: que fração da volta é $60^\\circ$? $60$ sobre $360$, simplifico: um sexto. Depois o contorno inteiro: $2\\pi$ vezes $12$, $24\\pi$. O arco é um sexto disso: $4\\pi$, uns $12{,}56\\,\\text{cm}$. Confiro: é bem menor que a volta inteira, uns $75\\,\\text{cm}$. Faz sentido.", ["t2-ext", "t2-ex"], ME],
    ], {
      newPage: true,
      questions: [
        ["E se o ângulo for maior que $360^\\circ$?", "Aí dá mais de uma volta: o \"arco\" passa do contorno. Em problemas de geometria, o ângulo central fica entre $0^\\circ$ e $360^\\circ$."],
        ["Tem fórmula com radianos?", "Tem: com o ângulo $\\theta$ em radianos, $\\ell = \\theta R$. Está no rascunho."],
      ],
      pads: [
        pad("t2-r1", "Por que o arco é a mesma fração do contorno?", "A regra do arco usa a proporção entre ângulo e arco sem justificá-la.", {
          anchor: "t2-d",
          elements: [
            T("t2-r1-q", "Ângulo e arco crescem juntos: dobrando o ângulo, o arco dobra. É uma regra de três."),
            TAB("t2-r1-t", ["ângulo central", "arco"], [
              ["$360^\\circ$ (volta inteira)", "$2\\pi R$"],
              ["$\\alpha$", "$\\ell$"],
            ], "grandezas diretamente proporcionais"),
            DER("t2-r1-d", [
              ["\\dfrac{\\ell}{2\\pi R} = \\dfrac{\\alpha}{360^\\circ}", "none", "mesma fração nos dois lados"],
              ["\\ell = \\dfrac{\\alpha}{360^\\circ}\\cdot 2\\pi R", "implies", "multiplicando por $2\\pi R$", "result"],
            ]),
            T("t2-r1-rad", "Em radianos (Ensino Médio): a volta tem $2\\pi$ rad, e a regra vira $\\ell = \\theta R$.", "note", "intermediate"),
          ],
          say: [
            ["Por que a fração é a mesma? Porque ângulo e arco crescem juntos: dobro o ângulo, dobra o arco.", ["t2-r1-q"]],
            ["Uma regra de três: a volta inteira, $360^\\circ$, corresponde ao contorno, $2\\pi R$. O ângulo $\\alpha$ corresponde ao arco $\\ell$.", ["t2-r1-t"]],
            ["As frações são iguais: arco sobre contorno é igual a ângulo sobre $360$. Multiplicando pelo contorno, sai a regra.", ["t2-r1-d"]],
            ["Quem já estudou radianos: a volta tem $2\\pi$ radianos, e a mesma conta dá $\\ell = \\theta R$.", ["t2-r1-rad"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // Ideia 2 · praticar
    // ------------------------------------------------------------------
    step("t2p", "solution", "Ideia 2 · Praticar: o arco", "Calcular arcos pela fração da volta seguindo o cartão, com o apoio diminuindo até resolver sozinho.", [
      T("t2p-t", "Ideia 2 · Praticar: o arco", "subtitle"),
      T("t2-pt", "Cartão do procedimento", "body", "variable"),
      LIST("t2-proc", [
        "Fração da volta: $\\dfrac{\\alpha}{360}$ — simplifique.",
        "Contorno inteiro: $C = 2\\pi R$.",
        "Arco $=$ fração $\\times$ contorno.",
        "Confira: o arco é menor que o contorno? Meia volta dá metade?",
      ], "number"),
      TAB("t2-fade", ["", "raio $R$", "ângulo $\\alpha$", "fração", "arco $\\ell$"], [
        ["resolvido", "$12\\,\\text{cm}$", "$60^\\circ$", "$\\tfrac16$", "$\\tfrac{24\\pi}{6} = 4\\pi \\approx 12{,}6\\,\\text{cm}$"],
        ["juntos", "$10\\,\\text{cm}$", "$90^\\circ$", "$\\tfrac14$", BLANK],
        ["com o cartão", "$6\\,\\text{cm}$", "$120^\\circ$", BLANK, BLANK],
        ["sem o cartão", "$9\\,\\text{cm}$", "$40^\\circ$", BLANK, BLANK],
      ], "", 0),
      LIST("t2-ans", [
        "juntos: $\\tfrac14$ de $20\\pi$ $= 5\\pi \\approx 15{,}7\\,\\text{cm}$",
        "com o cartão: $\\tfrac{120}{360} = \\tfrac13$; $\\tfrac13$ de $12\\pi$ $= 4\\pi \\approx 12{,}6\\,\\text{cm}$",
        "sem o cartão: $\\tfrac{40}{360} = \\tfrac19$; $\\tfrac19$ de $18\\pi$ $= 2\\pi \\approx 6{,}28\\,\\text{cm}$",
      ], "check", "intermediate"),
      NOTE("t2-warn", "warning", "Cuidado", "O arco é um PEDAÇO do contorno: use a fração $\\tfrac{\\alpha}{360}$. Fazer $60 \\cdot 12 = 720$ ou esquecer o $2$ de $2\\pi R$ dá errado."),
    ], [
      ["Sua vez, com o cartão. São só três contas: fração, contorno, e fração vezes contorno.", ["t2p-t", "t2-pt", "t2-proc"], CARD],
      ["A primeira linha é o exercício 4. Na segunda, juntos: a fração já está pronta. A terceira é sua, com o cartão. Na última, sem o cartão — e a fração não é das redondinhas.", ["t2-fade"],
        FADE + " " + hints("pergunte \"que pedaço da volta é esse ângulo?\"", "escreva $\\alpha$ sobre $360$ e peça para ele simplificar (dividindo os dois por $10$, depois por $4$)", "pergunte \"e quanto mede a volta inteira?\"")],
      ["Conferindo. Juntos: um quarto de $20\\pi$, $5\\pi$, uns $15{,}7\\,\\text{cm}$. Com o cartão: $120$ sobre $360$ é um terço; um terço de $12\\pi$ é $4\\pi$, uns $12{,}6\\,\\text{cm}$. Sem o cartão: $40$ sobre $360$ é um nono; um nono de $18\\pi$ é $2\\pi$, uns $6{,}28\\,\\text{cm}$.", ["t2-ans"], CHECK],
      ["O cuidado desta ideia: multiplicar o ângulo pelo raio, em graus. Com $60^\\circ$ e raio $12$, isso daria $720\\,\\text{cm}$ — muito mais que a volta inteira! O arco é sempre um pedaço do contorno.", ["t2-warn"]],
      ["Explique com as suas palavras: por que um arco de $90^\\circ$ mede um quarto do contorno?", [],
        explain("\"porque $90^\\circ$ é um quarto de $360^\\circ$; o arco é a mesma fração do contorno que o ângulo é da volta\".")],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 5
    // ------------------------------------------------------------------
    step("x5", "solution", "Exercício resolvido 5 · O ponteiro do relógio", "Achar a fração da volta a partir do tempo e calcular o arco.", [
      T("x5-t", "Exercício resolvido 5 · O ponteiro do relógio", "subtitle"),
      ROWW("x5-row", [
        [1, [
          DIAG("x5-fig", [-2.6, 2.6], [-2.5, 2.6], [
            circ([0, 0], 2, "ink"),
            ...Array.from({ length: 12 }, (_, k) => sg(at([0, 0], 1.8, 30 * k), at([0, 0], 2, 30 * k), "gray", "none", "", false, "thin")),
            sg([0, 0], [0, 2], "gray", "none", "", true),
            sg([0, 0], at([0, 0], 2, -30), "ink", "none", "$10\\,\\text{cm}$"),
            arc([0, 0], 2, -30, 90, "red", "start", "$\\ell$"),
            lbl([0, 2.35], "12", "ink", "center", "sm"),
            lbl(at([0, 0], 2.35, -30), "4", "ink", "center", "sm"),
            pt([0, 0], "ink"),
          ], "full", "de 12 até 4: 20 minutos"),
        ]],
        [1.3, [
          T("x5-st", "O ponteiro dos minutos de um relógio tem $10\\,\\text{cm}$. Quanto a ponta dele percorre em $20$ minutos? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("x5-rt", "Resolução", "body", "variable"),
      DER("x5-d", [
        ["\\dfrac{20}{60} = \\dfrac13 \\text{ da volta}", "none", "uma volta leva 60 minutos"],
        ["\\alpha = 360^\\circ \\div 3 = 120^\\circ", "implies", "o ângulo, se quiser"],
        ["C = 2\\pi \\cdot 10 = 20\\pi\\,\\text{cm}", "implies", "o ponteiro é o raio"],
        ["\\ell = \\dfrac{20\\pi}{3} \\approx 20{,}9\\,\\text{cm}", "therefore", "um terço do contorno", "result"],
      ]),
      T("x5-you", "Agora você: e em $45$ minutos? Quanto a ponta percorre?"),
      T("x5-ya", "$\\tfrac{45}{60} = \\tfrac34$ da volta; $\\tfrac34$ de $20\\pi$ $= 15\\pi \\approx 47{,}1\\,\\text{cm}$", "note", "intermediate"),
    ], [
      ["Exercício resolvido 5 — a resposta da pergunta do relógio. O ponteiro dos minutos tem $10\\,\\text{cm}$. Quanto a ponta anda em $20$ minutos? Quem é o raio aqui?", ["x5-t", "x5-fig", "x5-st"], RESOLVED],
      ["Resolução. O ponteiro dá uma volta em $60$ minutos; $20$ minutos é um terço da volta — em ângulo, $120^\\circ$. O raio é o próprio ponteiro, $10\\,\\text{cm}$, então o contorno é $20\\pi$. A ponta anda um terço disso: $20\\pi$ sobre $3$, uns $20{,}9\\,\\text{cm}$.", ["x5-rt", "x5-d"],
        "Ideia nova: a fração da volta pode vir do tempo, sem ângulo nenhum ($20$ de $60$ minutos). Mostre que não é preciso achar os $120^\\circ$: a fração $\\tfrac13$ já basta."],
      ["Agora você: e em $45$ minutos?", ["x5-you"], TWIN],
      ["Conferindo: $45$ de $60$ minutos são três quartos da volta. Três quartos de $20\\pi$: $15\\pi$, uns $47{,}1\\,\\text{cm}$.", ["x5-ya"],
        "Se ele errou a fração, desenhe o relógio e pinte os 45 minutos: três quartos ficam visíveis."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 6
    // ------------------------------------------------------------------
    step("x6", "solution", "Exercício resolvido 6 · Do arco para o ângulo", "Fazer o caminho de volta: do arco achar a fração da volta e o ângulo central.", [
      T("x6-t", "Exercício resolvido 6 · Do arco para o ângulo", "subtitle"),
      ROWW("x6-row", [
        [1, [
          DIAG("x6-fig", [-2.5, 2.7], [-2.4, 2.6], [
            circ([0, 0], 2, "gray"),
            sg([0, 0], [2, 0], "ink", "none", "$10\\,\\text{cm}$"),
            sg([0, 0], [0, 2], "ink"),
            arc([0, 0], 2, 0, 90, "red", "none", "$5\\pi\\,\\text{cm}$"),
            ang([0, 0], [1, 0], [0, 1], 0.6, "$\\alpha = ?$"),
            pt([0, 0], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("x6-st", "Num círculo de raio $10\\,\\text{cm}$, um arco mede $5\\pi\\,\\text{cm}$. Qual é o ângulo central desse arco?"),
        ]],
      ]),
      T("x6-rt", "Resolução", "body", "variable"),
      DER("x6-d", [
        ["C = 2\\pi \\cdot 10 = 20\\pi", "none", "o contorno inteiro"],
        ["\\text{fração} = \\dfrac{5\\pi}{20\\pi} = \\dfrac14", "implies", "arco ÷ contorno; o $\\pi$ se cancela"],
        ["\\alpha = \\tfrac14 \\cdot 360^\\circ = 90^\\circ", "implies", "a mesma fração da volta", "result"],
        ["\\tfrac{90}{360} \\cdot 20\\pi = 5\\pi", "therefore", "prova real ✓"],
      ]),
      T("x6-you", "Agora você: raio $6\\,\\text{cm}$ e arco de $2\\pi\\,\\text{cm}$. Qual é o ângulo central?"),
      T("x6-ya", "$C = 12\\pi$; fração $\\tfrac{2\\pi}{12\\pi} = \\tfrac16$; $\\alpha = 360^\\circ \\div 6 = 60^\\circ$", "note", "intermediate"),
    ], [
      ["Exercício resolvido 6, o caminho de volta. Raio $10\\,\\text{cm}$ e um arco de $5\\pi\\,\\text{cm}$. Qual é o ângulo? Agora o que falta é o ângulo, não o arco.", ["x6-t", "x6-fig", "x6-st"], RESOLVED],
      ["Resolução. Primeiro o contorno inteiro: $20\\pi$. Que fração dele é o arco? $5\\pi$ sobre $20\\pi$ — o $\\pi$ de cima cancela com o de baixo — um quarto. O ângulo é a mesma fração da volta: um quarto de $360^\\circ$, $90^\\circ$. Prova real: $90$ sobre $360$ vezes $20\\pi$ volta a dar $5\\pi$.", ["x6-rt", "x6-d"],
        "Ideia nova: a fração da volta pode ser achada pelo arco (arco ÷ contorno) e depois virar ângulo. O cancelamento do $\\pi$ assusta alguns alunos: mostre que é como $\\tfrac{5 \\cdot 3}{20 \\cdot 3}$."],
      ["Agora você: raio $6\\,\\text{cm}$ e arco de $2\\pi\\,\\text{cm}$. Qual é o ângulo?", ["x6-you"], TWIN],
      ["Conferindo: contorno $12\\pi$; o arco é $2\\pi$ sobre $12\\pi$, um sexto; um sexto de $360^\\circ$ é $60^\\circ$.", ["x6-ya"],
        "Pausa de 2–3 minutos antes da ideia 3. Se o tempo do encontro acabou, a ideia 3 abre o próximo encontro, depois da revisão."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Ideia 3 · entender: setor
    // ------------------------------------------------------------------
    step("t3", "concepts", "Ideia 3 · Entender: a área do setor", "Ver, dobrando um círculo de papel em fatias, que o setor é a mesma fração da área que o ângulo é da volta; acompanhar o exercício resolvido 7.", [
      T("t3-t", "Ideia 3 · A área do setor circular", "subtitle"),
      NOTE("t3-why", "info", "Para pensar", "Uma pizza cortada em $8$ fatias iguais: que fração da pizza é cada fatia? E que ângulo cada fatia tem no centro?"),
      T("t3-c", "Dobre um círculo de papel ao meio três vezes. Quantas fatias? $\\square$ · Ângulo de cada uma: $\\square$ · Fração da área: $\\square$"),
      ROWW("t3-row", [
        [1, [
          DIAG("t3-fig", [-2.5, 2.7], [-2.4, 2.6], [
            sector([0, 0], 2, 0, 70),
            circ([0, 0], 2, "gray"),
            ang([0, 0], [1, 0], at([0, 0], 1, 70), 0.6, "$\\alpha$"),
            lbl(at([0, 0], 1.35, 35), "$A_s$", "ink", "center", "md"),
            sg([0, 0], [2, 0], "ink", "none", "$R$"),
            pt([0, 0], "ink"),
          ], "md", "o setor é uma fatia da área"),
        ]],
        [1.5, [
          DER("t3-d", [
            ["\\text{fração da volta} = \\dfrac{\\alpha}{360^\\circ}", "none", "a mesma ideia do arco"],
            ["A_s = \\dfrac{\\alpha}{360^\\circ}\\cdot \\pi R^2", "implies", "agora a fração é da ÁREA", "result"],
          ]),
          TAB("t3-cmp", ["", "arco $\\ell$ (borda)", "setor $A_s$ (fatia)"], [
            ["fração de", "$2\\pi R$", "$\\pi R^2$"],
            ["unidade", "cm", "$\\text{cm}^2$"],
          ], "", -1),
        ]],
      ]),
      T("t3-ext", "Exercício resolvido 7 · Raio $8\\,\\text{cm}$ e ângulo central de $90^\\circ$. Qual é a área do setor?", "body", "variable"),
      DER("t3-ex", [
        ["\\dfrac{90}{360} = \\dfrac14", "none", "fração da volta"],
        ["A = \\pi \\cdot 8^2 = 64\\pi", "implies", "a área inteira"],
        ["A_s = \\dfrac{64\\pi}{4} = 16\\pi \\approx 50{,}24\\,\\text{cm}^2", "implies", "um quarto da área", "result"],
        ["\\text{área} \\Rightarrow \\text{cm}^2", "therefore", "confira a unidade ✓"],
      ]),
    ], [
      ["Terceira ideia: a fatia. Pergunta: numa pizza com $8$ fatias iguais, que fração da pizza é cada fatia? E qual é o ângulo de cada fatia no centro?", ["t3-t", "t3-why"], WHY],
      ["Vamos ver no papel. Dobre um círculo ao meio, de novo ao meio, e mais uma vez. Abra: quantas fatias apareceram? Qual é o ângulo de cada uma no centro? E que fração da área cada fatia é?", ["t3-c"],
        CRA + " Material: um círculo de papel novo. Três dobras dão 8 fatias de $45^\\circ$, cada uma $\\tfrac18$ da área. Deixe o aluno preencher os quadradinhos antes de seguir."],
      ["Oito fatias de $45^\\circ$, cada uma um oitavo da pizza. É a mesma ideia do arco: a fatia — o setor — é a mesma fração da área que o ângulo é da volta. Só que agora a fração é da área, $\\pi R^2$. Compare com o arco: o arco é fração da borda, em centímetros; o setor é fração da área, em centímetros quadrados.", ["t3-fig", "t3-d", "t3-cmp"],
        "A tabelinha de comparação é a ferramenta contra o erro mais comum (trocar arco e setor). Peça que ele diga: \"borda usa $2\\pi R$, fatia usa $\\pi R^2$\". Se ele quiser ver a regra de três, abra o rascunho logo abaixo desta fala."],
      ["Pergunta relâmpago: a área de um círculo é $100\\,\\text{cm}^2$. Qual é a área de um setor de $180^\\circ$? E de um setor de $36^\\circ$?", [],
        "Checagem de entendimento — resposta: $50\\,\\text{cm}^2$ (metade) e $10\\,\\text{cm}^2$ ($\\tfrac{36}{360} = \\tfrac1{10}$). Se travar no segundo, pergunte quantos ângulos de $36^\\circ$ cabem na volta."],
      ["Exercício resolvido 7, pensando em voz alta. Raio $8$, ângulo de $90^\\circ$. Pergunto primeiro: é borda ou fatia? Fatia — área. Fração da volta: $90$ sobre $360$, um quarto. Área inteira: $8$ ao quadrado é $64$, então $64\\pi$. Um quarto disso: $16\\pi$, uns $50{,}24\\,\\text{cm}^2$. Confiro a unidade: é área, centímetros quadrados.", ["t3-ext", "t3-ex"], ME],
    ], {
      newPage: true,
      questions: [
        ["Tem fórmula com radianos para o setor?", "Tem: $A_s = \\tfrac{\\theta R^2}{2}$, com $\\theta$ em radianos. É a mesma regra de três, com a volta valendo $2\\pi$."],
        ["Por que o setor não usa o $2$ do $2\\pi R$?", "Porque é fração da ÁREA, $\\pi R^2$, e não do contorno."],
      ],
      pads: [
        pad("t3-r1", "Por que o setor é a mesma fração da área?", "A regra do setor usa a proporção entre ângulo e área sem justificá-la.", {
          anchor: "t3-d",
          elements: [
            TAB("t3-r1-t", ["ângulo central", "área"], [
              ["$360^\\circ$ (círculo inteiro)", "$\\pi R^2$"],
              ["$\\alpha$", "$A_s$"],
            ], "dobrando o ângulo, a fatia dobra"),
            DER("t3-r1-d", [
              ["\\dfrac{A_s}{\\pi R^2} = \\dfrac{\\alpha}{360^\\circ}", "none", "mesma fração nos dois lados"],
              ["A_s = \\dfrac{\\alpha}{360^\\circ}\\cdot \\pi R^2", "implies", "multiplicando por $\\pi R^2$", "result"],
            ]),
          ],
          say: [
            ["Dobrando o ângulo da fatia, a fatia fica com o dobro da área: são proporcionais. Regra de três: o círculo inteiro, $360^\\circ$, tem área $\\pi R^2$; o ângulo $\\alpha$ tem área $A_s$.", ["t3-r1-t"]],
            ["Igualando as frações e multiplicando pela área inteira, sai a regra do setor.", ["t3-r1-d"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // Ideia 3 · praticar
    // ------------------------------------------------------------------
    step("t3p", "solution", "Ideia 3 · Praticar: a área do setor", "Calcular áreas de setores seguindo o cartão, com o apoio diminuindo até resolver sozinho.", [
      T("t3p-t", "Ideia 3 · Praticar: a área do setor", "subtitle"),
      T("t3-pt", "Cartão do procedimento", "body", "variable"),
      LIST("t3-proc", [
        "É borda (cm) ou fatia (cm²)? Fatia: setor.",
        "Fração da volta: $\\dfrac{\\alpha}{360}$ — simplifique.",
        "Área inteira: $A = \\pi R^2$.",
        "Setor $=$ fração $\\times$ área. Unidade ao quadrado.",
      ], "number"),
      TAB("t3-fade", ["", "raio $R$", "ângulo $\\alpha$", "fração", "área do setor"], [
        ["resolvido", "$8\\,\\text{cm}$", "$90^\\circ$", "$\\tfrac14$", "$\\tfrac{64\\pi}{4} = 16\\pi \\approx 50{,}2\\,\\text{cm}^2$"],
        ["juntos", "$6\\,\\text{cm}$", "$60^\\circ$", "$\\tfrac16$", BLANK],
        ["com o cartão", "$10\\,\\text{cm}$", "$72^\\circ$", BLANK, BLANK],
        ["sem o cartão", "$3\\,\\text{cm}$", "$120^\\circ$", BLANK, BLANK],
      ], "", 0),
      LIST("t3-ans", [
        "juntos: $\\tfrac16$ de $36\\pi$ $= 6\\pi \\approx 18{,}8\\,\\text{cm}^2$",
        "com o cartão: $\\tfrac{72}{360} = \\tfrac15$; $\\tfrac15$ de $100\\pi$ $= 20\\pi \\approx 62{,}8\\,\\text{cm}^2$",
        "sem o cartão: $\\tfrac{120}{360} = \\tfrac13$; $\\tfrac13$ de $9\\pi$ $= 3\\pi \\approx 9{,}42\\,\\text{cm}^2$",
      ], "check", "intermediate"),
      NOTE("t3-warn", "warning", "Cuidado", "Arco é borda (cm): fração de $2\\pi R$. Setor é fatia (cm²): fração de $\\pi R^2$. Decida pela unidade antes de escolher a fórmula."),
    ], [
      ["Sua vez. Repare no passo 1 do cartão: antes de tudo, pergunte se o exercício quer a borda ou a fatia.", ["t3p-t", "t3-pt", "t3-proc"], CARD],
      ["Primeira linha: o exercício 7. Segunda, juntos. Terceira com o cartão; quarta, sem o cartão.", ["t3-fade"],
        FADE + " " + hints("pergunte \"é borda ou fatia?\"", "pergunte \"que pedaço da volta é esse ângulo?\" (para $72^\\circ$: quantos cabem em $360^\\circ$?)", "pergunte \"quanto é a área da pizza inteira?\"")],
      ["Conferindo. Juntos: um sexto de $36\\pi$, $6\\pi$, uns $18{,}8\\,\\text{cm}^2$. Com o cartão: $72$ sobre $360$ é um quinto; um quinto de $100\\pi$ é $20\\pi$, uns $62{,}8\\,\\text{cm}^2$. Sem o cartão: um terço de $9\\pi$, $3\\pi$, uns $9{,}42\\,\\text{cm}^2$.", ["t3-ans"], CHECK],
      ["O cuidado desta ideia: trocar arco e setor. Antes de escolher, pergunte: a resposta é em centímetros ou em centímetros quadrados?", ["t3-warn"]],
      ["Explique: numa fatia de pizza, qual é a diferença entre o arco e o setor? O que os dois têm em comum?", [],
        explain("\"o arco é a borda da fatia (a casca), um comprimento em cm; o setor é a fatia toda, uma área em cm²; os dois usam a mesma fração da volta, $\\tfrac{\\alpha}{360}$\".")],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 8
    // ------------------------------------------------------------------
    step("x8", "solution", "Exercício resolvido 8 · A fatia de pizza", "Juntar arco e setor no mesmo problema, decidindo em cada item se é borda ou fatia.", [
      T("x8-t", "Exercício resolvido 8 · A fatia de pizza", "subtitle"),
      ROWW("x8-row", [
        [1, [
          DIAG("x8-fig", [-2.5, 2.6], [-2.4, 2.5], [
            sector([0, 0], 2, 0, 45),
            circ([0, 0], 2, "ink"),
            ...[0, 45, 90, 135].map((a) => sg(at([0, 0], 2, a), at([0, 0], 2, a + 180), "gray", "none", "", false, "thin")),
            arc([0, 0], 2, 0, 45, "red", "none", "casca"),
            pt([0, 0], "ink"),
          ], "full", "8 fatias iguais"),
        ]],
        [1.3, [
          T("x8-st", "Uma pizza de $30\\,\\text{cm}$ de diâmetro é cortada em $8$ fatias iguais. Para uma fatia: (a) qual é o ângulo no centro? (b) qual é a área? (c) quanto mede a casca (a borda)? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("x8-rt", "Resolução", "body", "variable"),
      DER("x8-d", [
        ["R = 15\\,\\text{cm};\\ \\text{fração} = \\tfrac18", "none", "diâmetro ÷ 2; 8 fatias iguais"],
        ["\\text{(a) } \\alpha = 360^\\circ \\div 8 = 45^\\circ", "implies", "a volta dividida em 8"],
        ["\\text{(b) } A_s = \\tfrac18 \\cdot 225\\pi \\approx 88{,}3\\,\\text{cm}^2", "implies", "fatia: fração da área $\\pi \\cdot 15^2$", "result"],
        ["\\text{(c) } \\ell = \\tfrac18 \\cdot 30\\pi = 3{,}75\\pi \\approx 11{,}8\\,\\text{cm}", "implies", "casca: fração do contorno", "result"],
      ]),
      T("x8-you", "Agora você: uma pizza de $40\\,\\text{cm}$ de diâmetro, em $6$ fatias. Qual é a área de uma fatia?"),
      T("x8-ya", "$R = 20$; $\\tfrac16$ de $400\\pi$ $= \\tfrac{200\\pi}{3} \\approx 209{,}3\\,\\text{cm}^2$", "note", "intermediate"),
    ], [
      ["Exercício resolvido 8: uma pizza de $30\\,\\text{cm}$ de diâmetro, em $8$ fatias. Três perguntas sobre uma fatia. Antes de calcular: qual item é borda e qual é fatia?", ["x8-t", "x8-fig", "x8-st"], RESOLVED],
      ["Resolução. Raio: metade de $30$, $15$. Oito fatias iguais: cada uma é um oitavo da volta. (a) O ângulo: $360$ dividido por $8$, $45^\\circ$. (b) A área da fatia é um oitavo da área da pizza: $15$ ao quadrado é $225$, então um oitavo de $225\\pi$, uns $88{,}3\\,\\text{cm}^2$. (c) A casca é um oitavo do contorno, $30\\pi$: $3{,}75\\pi$, uns $11{,}8\\,\\text{cm}$.", ["x8-rt", "x8-d"],
        "Ideia nova: o mesmo problema pede arco E setor. Peça que, antes de cada item, ele diga a unidade da resposta. Note que \"$8$ fatias\" já é a fração ($\\tfrac18$): o ângulo nem é necessário para (b) e (c)."],
      ["Agora você: pizza de $40\\,\\text{cm}$ de diâmetro, em $6$ fatias. Qual é a área de uma fatia?", ["x8-you"], TWIN],
      ["Conferindo: raio $20$; a pizza tem $400\\pi$; um sexto disso é $200\\pi$ sobre $3$, uns $209{,}3\\,\\text{cm}^2$.", ["x8-ya"],
        "Fim do encontro 2. Pergunta de saída rápida, oral: \"o arco usa a fração de quê? E o setor?\". Anote o que precisou de ajuda para a revisão."],
    ], { newPage: true }),

    // ==================================================================
    // ENCONTRO 3 · regiões compostas e mistura
    // ==================================================================
    step("e3", "introduction", "Encontro 3 · Revisão relâmpago", "Abrir o encontro puxando da memória arco e setor, sem consulta.", [
      T("e3-t", "Revisão relâmpago · sem consulta", "subtitle"),
      LIST("e3-q", [
        "Num círculo de raio $6\\,\\text{cm}$, quanto mede o arco de $60^\\circ$?",
        "E a área do setor de $60^\\circ$ desse mesmo círculo?",
        "Arco e setor: qual se mede em cm e qual em $\\text{cm}^2$?",
      ], "number"),
      LIST("e3-a", [
        "$\\tfrac16$ de $12\\pi$ $= 2\\pi \\approx 6{,}28\\,\\text{cm}$",
        "$\\tfrac16$ de $36\\pi$ $= 6\\pi \\approx 18{,}8\\,\\text{cm}^2$",
        "arco (borda): cm; setor (fatia): $\\text{cm}^2$",
      ], "check", "intermediate"),
    ], [
      ["Bem-vindo de volta. Três perguntas do último encontro, sem consulta.", ["e3-t", "e3-q"], REVIEW],
      ["Conferindo. Sessenta graus é um sexto da volta. O arco é um sexto do contorno, $12\\pi$: $2\\pi$. O setor é um sexto da área, $36\\pi$: $6\\pi$. O arco é borda, em centímetros; o setor é fatia, em centímetros quadrados.", ["e3-a"], REVIEW_FIX],
      ["Hoje: figuras que não têm fórmula pronta. A gente monta a área com peças — somando ou tirando. Depois, uma mistura de exercícios.", [],
        "Plano do encontro (~45 min): ideia 4 (regiões compostas) com os exercícios 9 e 10, e a mistura no fim."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Ideia 4 · entender: regiões compostas
    // ------------------------------------------------------------------
    step("t4", "concepts", "Ideia 4 · Entender: regiões compostas", "Ver, recortando um furo num círculo de papel, que a área de uma região é a soma ou a diferença das peças; acompanhar o exercício resolvido 9.", [
      T("t4-t", "Ideia 4 · Regiões compostas: somar e tirar peças", "subtitle"),
      NOTE("t4-why", "info", "Para pensar", "Como calcular a área de uma figura que não tem fórmula pronta — como a de um CD, que tem um furo no meio?"),
      T("t4-c", "Recorte um círculo de papel e, no centro dele, um círculo menor. O anel que sobrou $=$ círculo grande $-$ $\\square$"),
      ROWW("t4-row", [
        [1, [
          DIAG("t4-fig", [-2.4, 2.6], [-2.3, 2.4], [
            poly([...arcPts([0, 0], 2, 0, 360, 48), ...arcPts([0, 0], 1.1, 360, 0, 36)], "ink", "highlight"),
            sg([0, 0], [2, 0], "ink", "none", "$R$"),
            sg([0, 0], at([0, 0], 1.1, 130), "ink", "none", "$r$"),
            pt([0, 0], "ink"),
          ], "md", "coroa circular: o anel"),
        ]],
        [1.5, [
          DER("t4-d", [
            ["A_{\\text{coroa}} = A_{\\text{grande}} - A_{\\text{furo}}", "none", "o que sobra = tudo − o que saiu"],
            ["A_{\\text{coroa}} = \\pi R^2 - \\pi r^2", "implies", "cada círculo com o seu raio"],
            ["A_{\\text{coroa}} = \\pi\\,(R^2 - r^2)", "implies", "$\\pi$ em evidência", "result"],
          ]),
          T("t4-sum", "Vale também somar: figura $=$ peça $+$ peça.", "note"),
        ]],
      ]),
      T("t4-ext", "Exercício resolvido 9 · Uma coroa circular tem raios $R = 5\\,\\text{cm}$ e $r = 3\\,\\text{cm}$. Qual é a área?", "body", "variable"),
      DER("t4-ex", [
        ["A_{\\text{grande}} = \\pi \\cdot 5^2 = 25\\pi", "none", "o círculo inteiro"],
        ["A_{\\text{furo}} = \\pi \\cdot 3^2 = 9\\pi", "implies", "o pedaço que saiu"],
        ["A_{\\text{coroa}} = 25\\pi - 9\\pi = 16\\pi \\approx 50{,}24\\,\\text{cm}^2", "implies", "tudo menos o furo", "result"],
        ["16\\pi < 25\\pi", "therefore", "confira: menor que o círculo grande ✓"],
      ]),
    ], [
      ["Quarta ideia. Pergunta: como calcular a área de uma figura que não tem fórmula pronta — por exemplo, um CD, que tem um furo no meio?", ["t4-t", "t4-why"], WHY],
      ["Experimente: recorte um círculo de papel e, do centro dele, recorte um círculo menor. O que sobrou na sua mão — o anel — é o círculo grande menos o quê?", ["t4-c"],
        CRA + " Material: papel, compasso (ou dois copos de tamanhos diferentes para contornar) e tesoura. Deixe o aluno segurar as duas peças: anel + furo juntos refazem o círculo grande."],
      ["É o círculo grande menos o furo. Esse anel se chama coroa circular. A área dela é a área do grande, $\\pi R^2$, menos a do furo, $\\pi r^2$. E às vezes a gente soma em vez de tirar: a figura pode ser uma peça mais outra.", ["t4-fig", "t4-d", "t4-sum"],
        "Se o aluno perguntar por que pode subtrair, abra o rascunho logo abaixo desta fala. Atenção: $R^2 - r^2$ NÃO é $(R - r)^2$; o rascunho mostra com números."],
      ["Pergunta relâmpago: um quadrado de área $100\\,\\text{cm}^2$ tem um furo redondo de $30\\,\\text{cm}^2$. Quanto sobra?", [],
        "Checagem de entendimento — resposta: $100 - 30 = 70\\,\\text{cm}^2$. É a ideia toda, sem $\\pi$: se ele acertar, diga que a coroa é a mesma conta."],
      ["Exercício resolvido 9, pensando em voz alta. Coroa de raios $5$ e $3$. Primeiro o círculo inteiro: $5$ ao quadrado, $25\\pi$. Depois o furo: $3$ ao quadrado, $9\\pi$. A coroa é o que sobra: $25\\pi$ menos $9\\pi$, $16\\pi$, uns $50{,}24\\,\\text{cm}^2$. Confiro: é menor que o círculo grande. Faz sentido.", ["t4-ext", "t4-ex"], ME],
    ], {
      newPage: true,
      questions: [
        ["Posso fazer $\\pi \\cdot (5 - 3)^2$?", "Não: isso dá $4\\pi$, a área de um círculo de raio $2$ — muito menor que o anel. Subtraia as áreas, não os raios."],
      ],
      pads: [
        pad("t4-r1", "Por que posso subtrair as áreas?", "A ideia de região composta usa sem justificar que a área se soma por peças.", {
          anchor: "t4-d",
          elements: [
            DER("t4-r1-d", [
              ["A_{\\text{grande}} = A_{\\text{coroa}} + A_{\\text{furo}}", "none", "anel e furo juntos refazem o círculo"],
              ["A_{\\text{coroa}} = A_{\\text{grande}} - A_{\\text{furo}}", "implies", "passando o furo para o outro lado", "result"],
            ]),
            TAB("t4-r1-t", ["", "conta", "resultado"], [
              ["certo", "$\\pi \\cdot 5^2 - \\pi \\cdot 3^2$", "$16\\pi$"],
              ["errado", "$\\pi \\cdot (5 - 3)^2$", "$4\\pi$"],
            ], "com $R = 5$ e $r = 3$"),
          ],
          say: [
            ["Juntando o anel e o furo, você refaz o círculo grande. Então a área do grande é a do anel mais a do furo; passando o furo para o outro lado, a do anel é a do grande menos a do furo.", ["t4-r1-d"]],
            ["E cuidado: tirar os raios antes não funciona. Com $5$ e $3$, o certo dá $16\\pi$; o errado, $4\\pi$ — quatro vezes menos.", ["t4-r1-t"]],
          ],
        }),
      ],
    }),

    // ------------------------------------------------------------------
    // Ideia 4 · praticar
    // ------------------------------------------------------------------
    step("t4p", "solution", "Ideia 4 · Praticar: regiões compostas", "Calcular áreas de regiões compostas seguindo o cartão, com o apoio diminuindo até resolver sozinho.", [
      T("t4p-t", "Ideia 4 · Praticar: regiões compostas", "subtitle"),
      T("t4-pt", "Cartão do procedimento", "body", "variable"),
      LIST("t4-proc", [
        "Desenhe e pinte a região pedida.",
        "Escreva a região com peças que você sabe calcular: grande $-$ pequena, ou peça $+$ peça.",
        "Calcule cada peça separada, deixando com $\\pi$.",
        "Some ou tire; só no fim use $\\pi \\approx 3{,}14$.",
        "Confira: a região é menor que a figura grande?",
      ], "number"),
      TAB("t4-fade", ["", "região", "peças", "área"], [
        ["resolvido", "coroa: $R = 5$, $r = 3$", "$25\\pi - 9\\pi$", "$16\\pi \\approx 50{,}2$"],
        ["juntos", "coroa: $R = 4$, $r = 2$", "$16\\pi - 4\\pi$", BLANK],
        ["com o cartão", "quadrado de lado $10$ com furo de raio $3$", BLANK, BLANK],
        ["sem o cartão", "quadrado de lado $6$ menos o círculo que encosta nos lados", BLANK, BLANK],
      ], "medidas em cm; áreas em $\\text{cm}^2$", 0),
      LIST("t4-ans", [
        "juntos: $12\\pi \\approx 37{,}7\\,\\text{cm}^2$",
        "com o cartão: $100 - 9\\pi \\approx 100 - 28{,}3 = 71{,}7\\,\\text{cm}^2$",
        "sem o cartão: o raio é metade do lado, $3$: $36 - 9\\pi \\approx 7{,}74\\,\\text{cm}^2$",
      ], "check", "intermediate"),
      NOTE("t4-warn", "warning", "Cuidado", "Tire ÁREAS, não raios: $\\pi(R^2 - r^2)$ não é $\\pi(R - r)^2$. E pinte a região antes de calcular, para não esquecer uma peça."),
    ], [
      ["Sua vez. O cartão começa pelo desenho: pinte a região antes de fazer qualquer conta.", ["t4p-t", "t4-pt", "t4-proc"], CARD],
      ["Primeira linha: o exercício 9. Segunda, juntos. Na terceira e na quarta, a peça grande é um quadrado — a área dele é lado vezes lado.", ["t4-fade"],
        FADE + " " + hints("peça que ele desenhe e pinte a região", "pergunte \"qual é a peça grande? e qual saiu dela?\"", "na última, pergunte \"se o círculo encosta nos lados, quanto mede o diâmetro?\"")],
      ["Conferindo. Juntos: $16\\pi$ menos $4\\pi$, $12\\pi$, uns $37{,}7\\,\\text{cm}^2$. Com o cartão: o quadrado tem $100$; o furo, $9\\pi$, uns $28{,}3$; sobram uns $71{,}7\\,\\text{cm}^2$. Sem o cartão: o círculo encosta nos lados, então o diâmetro é o lado, $6$, e o raio é $3$; $36$ menos $9\\pi$, uns $7{,}74\\,\\text{cm}^2$.", ["t4-ans"], CHECK],
      ["O cuidado desta ideia: tirar os raios em vez das áreas. E sempre pinte a região: é o desenho que mostra quais peças entram.", ["t4-warn"]],
      ["Explique: por que dá para calcular a área do anel subtraindo?", [],
        explain("\"porque o anel mais o furo formam o círculo grande; tirando o furo do círculo grande, sobra o anel\".")],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Exercício resolvido 10
    // ------------------------------------------------------------------
    step("x10", "solution", "Exercício resolvido 10 · O segmento circular", "Calcular a área entre uma corda e o arco: setor menos triângulo.", [
      T("x10-t", "Exercício resolvido 10 · O segmento circular", "subtitle"),
      ROWW("x10-row", [
        [1, [
          DIAG("x10-fig", [-0.7, 2.8], [-0.6, 2.7], [
            poly(arcPts([0, 0], 2, 0, 90), "ink", "highlight"),
            sg([0, 0], [2, 0], "ink", "none", "$6\\,\\text{cm}$"),
            sg([0, 0], [0, 2], "ink", "none", "$6\\,\\text{cm}$"),
            ang([0, 0], [1, 0], [0, 1], 0.35, "", "ink", true),
            pt([0, 0], "ink", "$O$"),
            pt([2, 0], "ink", "$A$"),
            pt([0, 2], "ink", "$B$"),
          ], "full", "setor de $90^\\circ$ e a corda $AB$"),
        ]],
        [1.3, [
          T("x10-st", "Num círculo de raio $6\\,\\text{cm}$, a corda $AB$ liga as pontas de um setor de $90^\\circ$. Qual é a área do segmento circular — a região pintada, entre a corda e o arco? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
      T("x10-rt", "Resolução", "body", "variable"),
      DER("x10-d", [
        ["A_s = \\tfrac14 \\cdot \\pi \\cdot 6^2 = 9\\pi", "none", "o setor: um quarto do círculo"],
        ["A_{\\triangle} = \\dfrac{6 \\cdot 6}{2} = 18", "implies", "triângulo $OAB$, retângulo em $O$"],
        ["A_{\\text{seg}} = 9\\pi - 18", "implies", "setor menos triângulo"],
        ["A_{\\text{seg}} \\approx 28{,}26 - 18 = 10{,}26\\,\\text{cm}^2", "therefore", "", "result"],
      ]),
      T("x10-you", "Agora você: o mesmo desenho, com raio $4\\,\\text{cm}$. Qual é a área do segmento?"),
      T("x10-ya", "setor $\\tfrac14 \\cdot 16\\pi = 4\\pi$; triângulo $\\tfrac{4 \\cdot 4}{2} = 8$; segmento $4\\pi - 8 \\approx 4{,}56\\,\\text{cm}^2$", "note", "intermediate"),
    ], [
      ["Exercício resolvido 10, o último. Raio $6$, um setor de $90^\\circ$, e uma corda ligando as pontas $A$ e $B$. A região pintada, entre a corda e o arco, se chama segmento circular. Que peças você enxerga no desenho?", ["x10-t", "x10-fig", "x10-st"], RESOLVED],
      ["Resolução. A fatia inteira — o setor — é a região pintada mais o triângulo $OAB$. Então a região pintada é o setor menos o triângulo. Setor: um quarto de $36\\pi$, $9\\pi$. Triângulo: retângulo em $O$, base $6$ e altura $6$, metade de $36$, $18$. Segmento: $9\\pi$ menos $18$, uns $10{,}26\\,\\text{cm}^2$.", ["x10-rt", "x10-d"],
        "Ideia nova: a peça que sai não é um círculo — é um triângulo. Peça que ele passe o dedo no contorno do triângulo $OAB$ e diga por que a área é base vezes altura sobre dois (os dois raios são perpendiculares)."],
      ["Agora você: o mesmo desenho, com raio $4$.", ["x10-you"], TWIN],
      ["Conferindo: setor, um quarto de $16\\pi$, $4\\pi$; triângulo, $4$ vezes $4$ sobre $2$, $8$; segmento, $4\\pi$ menos $8$, uns $4{,}56\\,\\text{cm}^2$.", ["x10-ya"],
        "Pronto: os 10 exercícios resolvidos. Antes da mistura, pergunte quais dos dez ele achou mais difícil e anote — é por eles que a próxima revisão começa."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Mistura
    // ------------------------------------------------------------------
    step("m1", "solution", "Mistura: qual é a ferramenta?", "Resolver exercícios misturados, decidindo primeiro o que cada um pede: contorno, área, arco, setor ou região composta.", [
      T("m1-t", "Mistura: qual é a ferramenta?", "subtitle"),
      T("m1-i", "Para cada um: 1) diga o que se pede (contorno, área, arco, setor ou composta) e a unidade; 2) só depois calcule.", "body", "variable"),
      LIST("m1-q", [
        "Quantos metros de cerca contornam um canteiro redondo de raio $3\\,\\text{m}$?",
        "Qual é a área de uma fatia de $30^\\circ$ de um bolo redondo de raio $12\\,\\text{cm}$?",
        "A ponta de um limpador de para-brisa de $45\\,\\text{cm}$ gira $120^\\circ$. Quanto ela percorre?",
        "Qual é a área de uma arruela de raios $2\\,\\text{cm}$ e $1\\,\\text{cm}$?",
      ], "number"),
      TAB("m1-a", ["", "ferramenta", "resposta"], [
        ["1", "contorno (m)", "$C = 6\\pi \\approx 18{,}8\\,\\text{m}$"],
        ["2", "setor ($\\text{cm}^2$)", "$\\tfrac1{12} \\cdot 144\\pi = 12\\pi \\approx 37{,}7\\,\\text{cm}^2$"],
        ["3", "arco (cm)", "$\\tfrac13 \\cdot 90\\pi = 30\\pi \\approx 94{,}2\\,\\text{cm}$"],
        ["4", "coroa ($\\text{cm}^2$)", "$4\\pi - \\pi = 3\\pi \\approx 9{,}42\\,\\text{cm}^2$"],
      ], "gabarito"),
    ], [
      ["Agora uma mistura, sem avisar qual ideia cada exercício usa. A primeira tarefa é decidir: o que ele pede e em que unidade? Só depois você calcula.", ["m1-t", "m1-i"],
        "Intercalação: misturar tipos de exercício obriga o aluno a ESCOLHER a ferramenta — que é exatamente o que ele não consegue fazer sozinho numa prova. Cartão permitido, mas peça a decisão (ferramenta e unidade) antes de qualquer conta."],
      ["Quatro exercícios. Uns dez minutos.", ["m1-q"],
        hints("pergunte \"a resposta é uma borda ou um espaço?\"", "pergunte \"é o círculo inteiro ou um pedaço? que fração?\"", "peça que ele desenhe a situação e pinte o que se pede")],
      ["Gabarito. Um: cerca é contorno, $6\\pi$, uns $18{,}8$ metros. Dois: fatia é setor; $30^\\circ$ é um doze avos da volta; um doze avos de $144\\pi$, $12\\pi$, uns $37{,}7\\,\\text{cm}^2$. Três: o caminho da ponta é um arco; $120^\\circ$ é um terço; um terço de $90\\pi$, $30\\pi$, uns $94{,}2\\,\\text{cm}$. Quatro: a arruela é uma coroa: $4\\pi$ menos $\\pi$, $3\\pi$, uns $9{,}42\\,\\text{cm}^2$.", ["m1-a"],
        CHECK + " Se errou a FERRAMENTA (não a conta), volte à etapa da ideia correspondente: contorno — etapa 3; arco — etapa 8; setor — etapa 12; composta — etapa 16."],
      ["Para fechar o encontro, explique: como você decide se usa $2\\pi R$ ou $\\pi R^2$?", [],
        explain("\"pela pergunta e pela unidade: se é borda ou caminho (cm), uso o contorno $2\\pi R$; se é espaço ou fatia ($\\text{cm}^2$), uso a área $\\pi R^2$; se é só um pedaço, multiplico pela fração da volta\".")],
    ], { newPage: true }),

    // ==================================================================
    // ENCONTRO 4 · desafios e ticket de saída
    // ==================================================================
    step("e4", "introduction", "Encontro 4 · Revisão relâmpago", "Abrir o encontro puxando da memória arco, coroa e segmento, sem consulta.", [
      T("e4-t", "Revisão relâmpago · sem consulta", "subtitle"),
      LIST("e4-q", [
        "Num círculo de raio $4\\,\\text{cm}$, quanto mede o arco de $90^\\circ$?",
        "Qual é a área de uma coroa de raios $3\\,\\text{cm}$ e $1\\,\\text{cm}$?",
        "O segmento circular é o setor menos o quê?",
      ], "number"),
      LIST("e4-a", [
        "$\\tfrac14$ de $8\\pi$ $= 2\\pi \\approx 6{,}28\\,\\text{cm}$",
        "$9\\pi - \\pi = 8\\pi \\approx 25{,}1\\,\\text{cm}^2$",
        "menos o triângulo formado pelos dois raios e a corda",
      ], "check", "intermediate"),
    ], [
      ["Último encontro. Três perguntas para aquecer, sem consulta.", ["e4-t", "e4-q"], REVIEW],
      ["Conferindo. Noventa graus é um quarto: um quarto de $8\\pi$, $2\\pi$. A coroa: $9\\pi$ menos $\\pi$, $8\\pi$. E o segmento é o setor menos o triângulo.", ["e4-a"], REVIEW_FIX],
      ["Hoje são cinco desafios. Agora sem o cartão: você decide o caminho. Pode desenhar, pintar, separar em peças. Se travar, eu dou uma dica de cada vez.", [],
        "Desafios: o aluno trabalha sem o cartão; as resoluções completas estão só nas orientações de cada desafio (nunca no quadro), para você conferir o raciocínio dele. Se o tempo acabar, deixe os desafios que faltarem como tarefa e faça o ticket de saída no começo do próximo encontro."],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Desafios — só enunciado e figura no quadro; a resolução fica no roteiro
    // ------------------------------------------------------------------
    step("d1", "solution", "Desafio 1 · O contorno da fatia", "Calcular o perímetro de um setor: dois raios mais o arco.", [
      T("d1-t", "Desafio 1 · O contorno da fatia", "subtitle"),
      ROWW("d1-row", [
        [1, [
          DIAG("d1-fig", [-0.6, 3.2], [-0.5, 2.9], [
            sector([0, 0], 3, 0, 60, "none"),
            ang([0, 0], [1, 0], at([0, 0], 1, 60), 0.6, "$60^\\circ$"),
            lbl([1.5, -0.3], "$12\\,\\text{cm}$", "ink", "center", "sm"),
            pt([0, 0], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("d1-st", "Um setor circular tem raio $12\\,\\text{cm}$ e ângulo central de $60^\\circ$. Quanto mede o perímetro desse setor — o contorno todo da figura? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
    ], [
      ["Desafio 1. Um setor de raio $12\\,\\text{cm}$ e ângulo de $60^\\circ$. Quanto mede o contorno todo da figura? Sem o cartão; pode desenhar.", ["d1-t", "d1-fig", "d1-st"], CHALLENGE],
      ["Pode começar. Se travar, me diga o que você já sabe.", [],
        hints("peça que ele passe o dedo pelo contorno da figura: por quantas partes o dedo passa?", "duas partes são retas: quanto mede cada uma?", "a parte curva é um arco: que fração da volta?")],
      ["Vamos conferir: me explica o caminho que você fez.", [],
        solution("o contorno do setor tem 3 partes — dois raios e o arco. Arco: $\\tfrac{60}{360} = \\tfrac16$ de $2\\pi \\cdot 12 = 24\\pi$, ou seja, $\\ell = 4\\pi \\approx 12{,}56\\,\\text{cm}$. Perímetro $= 12 + 12 + 4\\pi = 24 + 4\\pi \\approx 36{,}6\\,\\text{cm}$. Erros esperados: dar só o arco ($12{,}56$) ou calcular a área ($24\\pi$, em $\\text{cm}^2$). Peça que ele diga por que a resposta é em cm.")],
    ], { newPage: true }),

    step("d2", "solution", "Desafio 2 · A sobra do quadrado", "Calcular a área de um quadrado fora de um quarto de círculo.", [
      T("d2-t", "Desafio 2 · A sobra do quadrado", "subtitle"),
      ROWW("d2-row", [
        [1, [
          DIAG("d2-fig", [-0.6, 3.4], [-0.6, 3.3], [
            poly([[3, 0], [3, 3], [0, 3], ...arcPts([0, 0], 3, 90, 0)], "ink", "highlight"),
            rect([0, 0], [3, 3], "ink"),
            arc([0, 0], 3, 0, 90, "ink"),
            lbl([1.5, -0.3], "$10\\,\\text{cm}$", "ink", "center", "sm"),
            pt([0, 0], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("d2-st", "Num quadrado de lado $10\\,\\text{cm}$, desenha-se um quarto de círculo com centro num vértice e raio $10\\,\\text{cm}$. Qual é a área da parte pintada — a do quadrado que fica fora do quarto de círculo? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
    ], [
      ["Desafio 2. Um quadrado de lado $10$ e, dentro dele, um quarto de círculo de raio $10$, com o centro num canto. Qual é a área da parte pintada?", ["d2-t", "d2-fig", "d2-st"], CHALLENGE],
      ["Pode começar. Pense em peças.", [],
        hints("pergunte \"qual é a peça grande? e qual saiu dela?\"", "quanto é a área do quadrado?", "o quarto de círculo é que fração do círculo inteiro de raio 10?")],
      ["Conferindo: como você pensou?", [],
        solution("pintado $=$ quadrado $-$ quarto de círculo. Quadrado: $10 \\cdot 10 = 100$. Quarto de círculo: $\\tfrac14 \\cdot \\pi \\cdot 10^2 = 25\\pi \\approx 78{,}5$. Pintado $= 100 - 25\\pi \\approx 21{,}5\\,\\text{cm}^2$. Confira com ele: é bem menor que o quadrado, e o desenho mostra uma \"pontinha\" pequena. Erro esperado: usar o círculo inteiro ($100 - 100\\pi$, que dá negativo — ótimo para discutir).")],
    ], { newPage: true }),

    step("d3", "solution", "Desafio 3 · A cabra no canto do galpão", "Reconhecer que a região alcançada é três quartos de um círculo.", [
      T("d3-t", "Desafio 3 · A cabra no canto do galpão", "subtitle"),
      ROWW("d3-row", [
        [1, [
          DIAG("d3-fig", [-4.2, 3.6], [-3.6, 4.2], [
            sector([0, 0], 3, 180, 450),
            rect([-4.1, 0], [0, 4.1], "ink", "gray", "galpão"),
            sg([0, 0], at([0, 0], 3, 300), "ink", "none", "corda $6\\,\\text{m}$"),
            ball(at([0, 0], 3, 300), 0.18, "blue"),
            pt([0, 0], "ink"),
          ], "full", "vista de cima"),
        ]],
        [1.3, [
          T("d3-st", "Uma cabra está presa por uma corda de $6\\,\\text{m}$ num canto, do lado de fora, de um galpão retangular grande (as duas paredes têm mais de $6\\,\\text{m}$). Ela não entra no galpão. Qual é a área de pasto que ela alcança? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
    ], [
      ["Desafio 3. Uma cabra presa por uma corda de $6\\,\\text{m}$ no canto de um galpão grande, por fora. Ela não entra no galpão. Que área de pasto ela alcança?", ["d3-t", "d3-fig", "d3-st"], CHALLENGE],
      ["Pode começar. Desenhe o caminho da cabra esticando a corda.", [],
        hints("pergunte \"se não houvesse galpão, que figura a cabra cobriria?\"", "pergunte \"que pedaço desse círculo o galpão tapa? que ângulo tem o canto?\"", "que fração da volta sobra para a cabra?")],
      ["Conferindo: me conte como você chegou lá.", [],
        solution("sem o galpão, a cabra cobriria um círculo de raio $6$. O canto do galpão tem $90^\\circ$ e tapa um quarto do círculo; sobram $270^\\circ$, ou seja, $\\tfrac34$ da volta. Área $= \\tfrac34 \\cdot \\pi \\cdot 6^2 = \\tfrac34 \\cdot 36\\pi = 27\\pi \\approx 84{,}8\\,\\text{m}^2$. As paredes terem mais de $6\\,\\text{m}$ garante que a corda não dobra a esquina. Extensão (se sobrar tempo): e se uma parede tivesse só $4\\,\\text{m}$? A corda dobraria a esquina com $2\\,\\text{m}$ sobrando — um quarto de círculo extra de raio 2.")],
    ], { newPage: true }),

    step("d4", "solution", "Desafio 4 · Descubra o ângulo", "Partir da área do setor para achar o ângulo central e, com ele, o arco.", [
      T("d4-t", "Desafio 4 · Descubra o ângulo", "subtitle"),
      ROWW("d4-row", [
        [1, [
          DIAG("d4-fig", [-1.4, 2.6], [-0.5, 2.5], [
            sector([0, 0], 2.2, 0, 120),
            ang([0, 0], [1, 0], at([0, 0], 1, 120), 0.45, "$\\alpha = ?$"),
            lbl(at([0, 0], 1.45, 60), "$12\\pi\\,\\text{cm}^2$", "ink", "center", "sm"),
            lbl([1.1, -0.25], "$6\\,\\text{cm}$", "ink", "center", "sm"),
            pt([0, 0], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("d4-st", "Um setor circular de raio $6\\,\\text{cm}$ tem área de $12\\pi\\,\\text{cm}^2$. Qual é o ângulo central? E quanto mede o arco desse setor?"),
        ]],
      ]),
    ], [
      ["Desafio 4, o caminho de volta. Um setor de raio $6\\,\\text{cm}$ tem área $12\\pi$. Qual é o ângulo? E quanto mede o arco?", ["d4-t", "d4-fig", "d4-st"], CHALLENGE],
      ["Pode começar.", [],
        hints("pergunte \"qual é a área do círculo inteiro de raio 6?\"", "pergunte \"que fração do círculo é esse setor?\"", "se é essa fração da área, é a mesma fração da volta: quanto de 360°?")],
      ["Conferindo: me explique o seu caminho.", [],
        solution("círculo inteiro: $\\pi \\cdot 6^2 = 36\\pi$. Fração $= \\tfrac{12\\pi}{36\\pi} = \\tfrac13$ (o $\\pi$ se cancela). Ângulo $= \\tfrac13 \\cdot 360^\\circ = 120^\\circ$. Arco: a mesma fração do contorno, $\\tfrac13 \\cdot 12\\pi = 4\\pi \\approx 12{,}6\\,\\text{cm}$. É o exercício 6 de trás para a frente, agora com a área. Erro esperado: tentar \"isolar\" $\\alpha$ na fórmula sem a ideia de fração — se ele fizer certo assim, ótimo, mas peça a prova real.")],
    ], { newPage: true }),

    step("d5", "solution", "Desafio 5 · A folha dentro do quadrado", "Calcular a área comum a dois quartos de círculo dentro de um quadrado.", [
      T("d5-t", "Desafio 5 · A folha dentro do quadrado", "subtitle"),
      ROWW("d5-row", [
        [1, [
          DIAG("d5-fig", [-0.6, 3.4], [-0.6, 3.3], [
            poly([...arcPts([0, 0], 3, 0, 90), ...arcPts([3, 3], 3, 180, 270).slice(1, -1)], "ink", "highlight"),
            rect([0, 0], [3, 3], "ink"),
            arc([0, 0], 3, 0, 90, "ink"),
            arc([3, 3], 3, 180, 270, "ink"),
            lbl([1.5, -0.3], "$4\\,\\text{cm}$", "ink", "center", "sm"),
            pt([0, 0], "ink"),
            pt([3, 3], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("d5-st", "Num quadrado de lado $4\\,\\text{cm}$ desenham-se dois quartos de círculo. Cada um tem raio igual ao lado do quadrado e centro num de dois cantos opostos. Qual é a área da \"folha\" pintada, a região comum aos dois? Use $\\pi \\approx 3{,}14$."),
        ]],
      ]),
    ], [
      ["Desafio 5, o mais difícil. Um quadrado de lado $4$ e dois quartos de círculo, com centros em cantos opostos. Qual é a área da folha pintada?", ["d5-t", "d5-fig", "d5-st"], CHALLENGE],
      ["Pode começar. Este é para pensar com calma.", [],
        hints("pinte um quarto de círculo de uma cor e o outro de outra: onde as cores se sobrepõem?", "some as áreas dos dois quartos de círculo: quanto dá? é mais ou menos que o quadrado?", "o que foi contado duas vezes nessa soma?")],
      ["Conferindo: me conte como você enxergou a folha.", [],
        solution("cada quarto de círculo tem $\\tfrac14 \\cdot \\pi \\cdot 4^2 = 4\\pi$. Os dois juntos cobrem o quadrado inteiro, e a folha fica coberta duas vezes: $4\\pi + 4\\pi = 16 + \\text{folha}$. Folha $= 8\\pi - 16 \\approx 25{,}12 - 16 = 9{,}12\\,\\text{cm}^2$. Outro caminho, que liga ao exercício 10: a diagonal corta a folha em dois segmentos circulares, cada um $=$ setor $-$ triângulo $= 4\\pi - 8$; folha $= 2(4\\pi - 8)$, o mesmo resultado. Elogie qualquer um dos dois caminhos.")],
    ], { newPage: true }),

    // ------------------------------------------------------------------
    // Ticket de saída
    // ------------------------------------------------------------------
    step("fim", "verification", "Ticket de saída", "Resolver sozinho, sem consulta, um problema que usa fração da volta, arco, setor e região composta.", [
      T("fim-t", "Ticket de saída", "subtitle"),
      ROWW("fim-row", [
        [1, [
          DIAG("fim-fig", [-2.4, 2.5], [-2.3, 2.4], [
            sector([0, 0], 2, 0, 36),
            circ([0, 0], 2, "ink"),
            sg([0, 0], at([0, 0], 2, 200), "ink", "none", "$10\\,\\text{cm}$"),
            ang([0, 0], [1, 0], at([0, 0], 1, 36), 0.7, "$36^\\circ$"),
            pt([0, 0], "ink"),
          ], "full"),
        ]],
        [1.3, [
          T("fim-e", "Uma pizza de raio $10\\,\\text{cm}$. Alguém cortou uma fatia de $36^\\circ$. Use $\\pi \\approx 3{,}14$."),
          LIST("fim-q", [
            "(a) Que fração da pizza é a fatia?",
            "(b) Quanto mede a casca (o arco) da fatia?",
            "(c) Qual é a área da fatia?",
            "(d) Qual é a área do que sobrou da pizza?",
          ], "arrow"),
        ]],
      ]),
      TAB("fim-a", ["", "Resolução", "Ideia"], [
        ["(a)", "$\\tfrac{36}{360} = \\tfrac1{10}$", "2, 3"],
        ["(b)", "$\\tfrac1{10} \\cdot 20\\pi = 2\\pi \\approx 6{,}28\\,\\text{cm}$", "2"],
        ["(c)", "$\\tfrac1{10} \\cdot 100\\pi = 10\\pi \\approx 31{,}4\\,\\text{cm}^2$", "3"],
        ["(d)", "$100\\pi - 10\\pi = 90\\pi \\approx 282{,}6\\,\\text{cm}^2$", "4"],
      ], "gabarito"),
    ], [
      ["Para terminar, o ticket de saída. Você resolve sozinho, sem consulta e sem a minha ajuda, em cinco minutos. É ele que diz se as ideias estão firmes.", ["fim-t"],
        "Ticket de saída: o único critério confiável de aprendizagem é o aluno fazer sozinho, sem dicas — não o \"entendeu?\". Não ajude durante os 5 minutos."],
      ["Uma pizza de raio $10\\,\\text{cm}$, e uma fatia de $36^\\circ$. Quatro perguntas. Pode começar.", ["fim-fig", "fim-e", "fim-q"]],
      ["Gabarito. (a) $36$ sobre $360$ é um décimo. (b) A casca é um décimo do contorno, $20\\pi$: $2\\pi$, uns $6{,}28\\,\\text{cm}$. (c) A fatia é um décimo da área, $100\\pi$: $10\\pi$, uns $31{,}4\\,\\text{cm}^2$. (d) O que sobrou é a pizza menos a fatia: $90\\pi$, uns $282{,}6\\,\\text{cm}^2$ — ou, direto, nove décimos da pizza.", ["fim-a"],
        "Repare se ele usou cm em (b) e $\\text{cm}^2$ em (c) e (d): a unidade certa mostra que ele escolheu a fórmula pela grandeza, não por sorte."],
      ["Acertou os quatro, explicando o raciocínio? Ótimo: você domina arco e setor. Errou algum? A última coluna diz qual ideia revisar. E a próxima aula começa com duas perguntas destas, sem consulta.", [],
        "Decisão: 4 de 4, explicando → conteúdo dominado; proponha o problema irmão (botão no topo) num outro dia como segundo ticket. Errou (a): ideia 2, etapas 8–9; (b): ideia 2, etapas 8–11; (c): ideia 3, etapas 12–14; (d): ideia 4, etapas 16–17. Recuperação espaçada: abra a próxima aula com os itens (b) e (c), com outros números, sem consulta."],
    ], {
      newPage: true,
      questions: [
        ["Em (d), posso fazer $\\tfrac{9}{10}$ da pizza direto?", "Pode: o que sobrou é $324^\\circ$, nove décimos da volta, e $\\tfrac9{10} \\cdot 100\\pi = 90\\pi$. Os dois caminhos dão o mesmo resultado."],
      ],
    }),
  ],
  // o simulador (raio e ângulo ajustáveis) fica em simulators.ts
  simulator: null,
};
