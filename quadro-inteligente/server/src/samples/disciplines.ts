/**
 * Aulas modelo (escritas à mão, sem uso da API), uma por disciplina.
 * Servem como demonstração e como referência de estilo para cada área.
 */
import type { BoardEl, Ink, LeafEl, LessonContentInput, ScratchpadInput, Shape, Step } from "@qi/shared";
import { pad, rect } from "./kit.ts";

// ---------------------------------------------------------------------------
// Atalhos de escrita
// ---------------------------------------------------------------------------

const T = (id: string, content: string, variant: "title" | "subtitle" | "body" | "note" | "label" = "body", ink: Ink = "ink"): LeafEl => ({ id, type: "text", variant, content, ink, align: "left" });
const EQ = (id: string, latex: string, ink: Ink = "ink", size: "sm" | "md" | "lg" | "xl" = "lg", label = ""): LeafEl => ({ id, type: "equation", latex, ink, size, align: "left", label, marks: [] });
type Line = [latex: string, connector?: "none" | "implies" | "equals" | "therefore" | "equivalent", annotation?: string, ink?: Ink];
const DER = (id: string, lines: Line[], layout: "vertical" | "horizontal" = "vertical", size: "sm" | "md" | "lg" = "md"): LeafEl => ({
  id, type: "derivation", layout, size,
  lines: lines.map(([latex, connector = "none", annotation = "", ink = "ink"]) => ({ latex, connector, annotation, ink })),
});
const LIST = (id: string, items: string[], style: "bullet" | "number" | "check" | "arrow" = "bullet", ink: Ink = "ink"): LeafEl => ({ id, type: "list", style, ink, items });
const TAB = (id: string, headers: string[], rows: string[][], caption = "", highlightRow = -1): LeafEl => ({ id, type: "table", caption, headers, rows, ink: "ink", highlightRow });
const RES = (id: string, label: string, latex: string, text = ""): LeafEl => ({ id, type: "result", label, latex, text, ink: "result" });
const NOTE = (id: string, tone: "definition" | "tip" | "warning" | "remember" | "info", title: string, content: string): LeafEl => ({ id, type: "note", tone, title, content });
const DIAG = (id: string, xRange: [number, number], yRange: [number, number], shapes: Shape[], width: "sm" | "md" | "lg" | "full" = "lg", caption = ""): LeafEl => ({ id, type: "diagram", caption, xRange, yRange, width, shapes });
const ROW = (id: string, ...columns: LeafEl[][]): BoardEl => ({ id, type: "row", columns: columns.map((elements) => ({ weight: 1, elements })) });

const label = (at: [number, number], text: string, ink: Ink = "ink", anchor: "center" | "left" | "right" | "above" | "below" = "center", size: "sm" | "md" | "lg" = "md"): Shape => ({ kind: "label", at, text, ink, size, anchor });
const seg = (from: [number, number], to: [number, number], ink: Ink = "ink", arrow: "none" | "end" | "start" | "both" = "none", text = "", dashed = false): Shape => ({ kind: "segment", from, to, ink, dashed, arrow, label: text, weight: "normal" });
const vec = (from: [number, number], to: [number, number], ink: Ink, text: string): Shape => ({ kind: "vector", from, to, ink, label: text });
const dot = (at: [number, number], ink: Ink = "ink", text = ""): Shape => ({ kind: "point", at, label: text, ink });

function step(
  id: string,
  kind: Step["kind"],
  title: string,
  goal: string,
  board: BoardEl[],
  script: [string, string[]][],
  extra: { notes?: string; questions?: [string, string][]; scratch?: ScratchpadInput[]; newPage?: boolean } = {},
) {
  return {
    id, kind, title, goal, newPage: extra.newPage ?? false, board,
    script: script.map(([text, elements]) => ({ text, elements })),
    teacherNotes: extra.notes ?? "",
    studentQuestions: (extra.questions ?? []).map(([question, answer]) => ({ question, answer })),
    scratchpads: extra.scratch ?? [],
  };
}

// ---------------------------------------------------------------------------
// MATEMÁTICA — função quadrática
// ---------------------------------------------------------------------------

export const MATH_LESSON: LessonContentInput = {
  plan: {
    title: "Função do 2º grau: raízes, vértice e gráfico",
    statement: "Dada a função quadrática $f(x) = x^2 - 4x + 3$, determine suas raízes, as coordenadas do vértice e esboce o gráfico.",
    subject: "Matemática",
    topic: "Função quadrática — raízes, vértice e concavidade",
    subtopics: ["Coeficientes", "Discriminante", "Fórmula resolutiva", "Vértice da parábola"],
    level: "Ensino Médio",
    learningObjective: "Encontrar raízes e vértice de uma função do 2º grau e relacioná-los ao gráfico (parábola).",
    prerequisites: ["Potências e raízes quadradas", "Equações do 1º grau", "Plano cartesiano"],
    finalAnswer: "Raízes $x = 1$ e $x = 3$; vértice $V(2, -1)$; parábola com concavidade voltada para cima, cortando o eixo $y$ em $3$.",
    estimatedMinutes: 15,
    commonMistakes: [
      { mistake: "Calcular $x_v = -b/2a$ esquecendo o sinal de $b$ (obtendo $x_v = -2$).", why: "Como $b = -4$, o aluno escreve $-4/2$ em vez de $-(-4)/2$.", correction: "Substitua $b$ entre parênteses: $x_v = -(-4)/(2\\cdot 1) = 2$.", stepId: "m3" },
      { mistake: "Concluir que toda função do 2º grau tem duas raízes reais.", why: "O aluno aplica a fórmula sem olhar o discriminante.", correction: "Se $\\Delta < 0$ não há raízes reais (a parábola não toca o eixo $x$); se $\\Delta = 0$, há uma raiz dupla.", stepId: "m2" },
      { mistake: "Trocar as coordenadas do vértice, escrevendo $V(-1, 2)$.", why: "Confusão entre abscissa ($x_v$) e ordenada ($y_v$).", correction: "O vértice é o ponto $(x_v, y_v)$: primeiro a posição horizontal, depois o valor da função.", stepId: "m3" },
    ],
    siblingProblem: {
      statement: "Para $g(x) = -x^2 + 2x + 8$, determine as raízes, o vértice e a concavidade da parábola.",
      data: ["$a = -1$", "$b = 2$", "$c = 8$"],
      hint: "Calcule $\\Delta$ primeiro; o sinal de $a$ indica a concavidade.",
      answer: "$\\Delta = 36$; raízes $x = -2$ e $x = 4$; vértice $V(1, 9)$; concavidade voltada para baixo ($a < 0$), então $9$ é o valor máximo.",
    },
  },
  steps: [
    step("m1", "introduction", "Conhecendo a função", "Identificar a função quadrática e seus coeficientes.", [
      T("m1-t", "Função do 2º grau", "title"),
      EQ("m1-eq", "f(x) = ax^2 + bx + c,\\quad a \\neq 0", "ink", "md"),
      EQ("m1-f", "f(x) = x^2 - 4x + 3", "ink", "lg"),
      LIST("m1-c", ["$a = 1$", "$b = -4$", "$c = 3$"], "bullet", "data"),
    ], [
      ["Uma função do 2º grau, ou função quadrática, tem a forma $ax^2 + bx + c$, com $a$ diferente de zero — se $a$ fosse zero, ela viraria uma função do 1º grau.", ["m1-t", "m1-eq"]],
      ["A nossa função é $x^2 - 4x + 3$. Vou separar os coeficientes, com o sinal de cada um: $a = 1$, $b = -4$ e $c = 3$. Guardar o sinal agora evita erro lá na frente.", ["m1-f", "m1-c"]],
    ], { notes: "Peça ao aluno que leia os coeficientes em voz alta, incluindo o sinal." }),
    step("m2", "solution", "Raízes: onde a parábola corta o eixo x", "Calcular as raízes usando o discriminante e a fórmula resolutiva.", [
      T("m2-s", "Raízes: $f(x) = 0$", "subtitle"),
      DER("m2-d", [
        ["\\Delta = b^2 - 4ac", "none", "discriminante"],
        ["\\Delta = (-4)^2 - 4\\cdot 1\\cdot 3 = 16 - 12 = 4", "equals", "", "intermediate"],
        ["x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a} = \\dfrac{4 \\pm 2}{2}", "implies", "fórmula resolutiva"],
      ]),
      RES("m2-r", "Raízes", "x_1 = 1 \\quad\\text{e}\\quad x_2 = 3"),
    ], [
      ["Raiz é o valor de $x$ que zera a função: os pontos onde o gráfico encosta no eixo $x$.", ["m2-s"]],
      ["Primeiro o discriminante, $\\Delta = b^2 - 4ac$. Atenção ao sinal: $(-4)^2$ dá $16$. Menos $4 \\cdot 1 \\cdot 3$, que é $12$: $\\Delta = 4$. Como é positivo, teremos duas raízes reais. Na fórmula resolutiva, $-b$ vira $+4$ e $\\sqrt{4} = 2$.", ["m2-d"]],
      ["Com o sinal de mais: $6/2 = 3$. Com o de menos: $2/2 = 1$. As raízes são $1$ e $3$.", ["m2-r"]],
    ], {
      questions: [["E se o $\\Delta$ desse negativo?", "Não existiria raiz real: a parábola não tocaria o eixo $x$."]],
      scratch: [pad("m2-r1", "De onde vem a fórmula $x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}$?", "A fórmula resolutiva (Bhaskara) é usada sem demonstração; ela sai de completar quadrados.", {
        anchor: "m2-d",
        elements: [
          T("m2-r1-q", "Queremos mostrar: se $ax^2 + bx + c = 0$ e $a \\neq 0$, então $x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}$."),
          NOTE("m2-r1-i", "tip", "A ideia", "Uma equação do tipo $(\\text{algo})^2 = k$ resolve-se tirando a raiz. Vamos fazer aparecer um quadrado perfeito do lado esquerdo."),
          DER("m2-r1-ex", [
            ["x^2 - 4x + 3 = 0", "none", "a nossa equação"],
            ["x^2 - 4x = -3", "implies", "passei o $3$ para a direita"],
            ["x^2 - 4x + 4 = -3 + 4", "implies", "somei $4$ dos dois lados"],
            ["(x - 2)^2 = 1", "implies", "$x^2 - 4x + 4$ é um quadrado perfeito", "intermediate"],
            ["x - 2 = \\pm 1 \\;\\Rightarrow\\; x = 3 \\text{ ou } x = 1", "implies", "raiz dos dois lados", "intermediate"],
          ]),
          DER("m2-r1-d", [
            ["ax^2 + bx + c = 0", "none", "caso geral, $a \\neq 0$"],
            ["x^2 + \\dfrac{b}{a}x = -\\dfrac{c}{a}", "implies", "dividi tudo por $a$ e isolei os termos com $x$"],
            ["x^2 + 2\\cdot\\dfrac{b}{2a}\\,x + \\left(\\dfrac{b}{2a}\\right)^2 = \\left(\\dfrac{b}{2a}\\right)^2 - \\dfrac{c}{a}", "implies", "somei $\\left(\\frac{b}{2a}\\right)^2$ dos dois lados"],
            ["\\left(x + \\dfrac{b}{2a}\\right)^2 = \\dfrac{b^2 - 4ac}{4a^2} = \\dfrac{\\Delta}{4a^2}", "implies", "produto notável à esquerda; denominador $4a^2$ à direita", "intermediate"],
            ["x + \\dfrac{b}{2a} = \\pm\\dfrac{\\sqrt{\\Delta}}{2a}", "implies", "raiz dos dois lados (se $\\Delta \\geq 0$)"],
            ["x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}", "implies", "subtraí $\\frac{b}{2a}$", "result"],
          ]),
          DER("m2-r1-c", [
            ["a = 1,\\; b = -4,\\; c = 3:\\quad x = \\dfrac{4 \\pm \\sqrt{4}}{2} = \\dfrac{4 \\pm 2}{2}", "none", "conferindo", "data"],
            ["x = 3 \\;\\text{ou}\\; x = 1 \\quad\\checkmark", "implies", "o mesmo que achamos completando o quadrado", "result"],
          ]),
        ],
        say: [
          ["Muita gente decora essa fórmula sem nunca ver de onde ela vem. Vamos provar que ela é verdadeira — e você vai ver que ela é só um truque de álgebra feito uma vez por todas.", ["m2-r1-q"]],
          ["A ideia central é esta: se eu tiver um quadrado igual a um número, $(\\text{algo})^2 = k$, eu resolvo tirando a raiz. Então o plano é transformar o lado esquerdo num quadrado perfeito.", ["m2-r1-i"]],
          ["Antes do caso geral, faço com a nossa própria equação, para você ver o truque funcionando. Passo o $3$ para a direita. Agora somo $4$ dos dois lados — por que $4$? Porque $x^2 - 4x + 4$ é exatamente $(x - 2)^2$. Fica $(x-2)^2 = 1$, então $x - 2$ vale $1$ ou $-1$: $x = 3$ ou $x = 1$. São as mesmas raízes da aula, sem fórmula nenhuma!", ["m2-r1-ex"]],
          ["Agora o mesmo roteiro com letras. Divido tudo por $a$ — posso, porque $a$ não é zero — e deixo os termos com $x$ à esquerda. O número que completa o quadrado é sempre a metade do coeficiente de $x$, ao quadrado: $\\left(\\frac{b}{2a}\\right)^2$. Somo esse número dos dois lados para não alterar a igualdade. À esquerda aparece o quadrado de $x + \\frac{b}{2a}$; à direita, colocando tudo sobre $4a^2$, aparece justamente $b^2 - 4ac$, o nosso $\\Delta$. Tiro a raiz dos dois lados — com o mais ou menos — e isolo o $x$. Pronto: chegamos à fórmula.", ["m2-r1-d"]],
          ["E a prova dos nove: com $a = 1$, $b = -4$ e $c = 3$, a fórmula dá $3$ e $1$, exatamente o que achamos completando o quadrado à mão. A fórmula não é mágica — é o completamento de quadrado já resolvido para qualquer $a$, $b$ e $c$.", ["m2-r1-c"]],
        ],
        questions: [
          ["Por que somar $\\left(\\frac{b}{2a}\\right)^2$ e não outro número?", "Porque $x^2 + 2px + p^2 = (x + p)^2$: com $2p = \\frac{b}{a}$, o termo que falta é $p^2 = \\left(\\frac{b}{2a}\\right)^2$. Somamos dos dois lados para manter a igualdade."],
          ["E se $\\Delta$ for negativo?", "Então $\\left(x + \\frac{b}{2a}\\right)^2$ seria igual a um número negativo, e nenhum número real ao quadrado é negativo: não há raiz real."],
          ["Por que $\\sqrt{4a^2}$ vira $2a$ se $a$ pode ser negativo?", "Na verdade $\\sqrt{4a^2} = 2|a|$. Mas, como já temos o $\\pm$ na frente, o sinal de $a$ não muda o conjunto das duas respostas."],
        ],
        subpads: [
          pad("m2-r1a", "Por que $x^2 + 2px + p^2 = (x + p)^2$?", "O passo central usa o produto notável (quadrado da soma) sem prová-lo.", {
            anchor: "m2-r1-d",
            elements: [
              DIAG("m2-r1a-f", [-0.7, 5.2], [-0.8, 5.0], [
                rect([0, 0], [3, 3], "variable", "highlight", "$x^2$"),
                rect([3, 0], [4.4, 3], "intermediate", "none", "$px$"),
                rect([0, 3], [3, 4.4], "intermediate", "none", "$px$"),
                rect([3, 3], [4.4, 4.4], "data", "none", "$p^2$"),
                { kind: "label", at: [1.5, -0.35], text: "$x$", ink: "ink", size: "md", anchor: "below" },
                { kind: "label", at: [3.7, -0.35], text: "$p$", ink: "ink", size: "md", anchor: "below" },
                { kind: "label", at: [4.75, 1.5], text: "$x$", ink: "ink", size: "md", anchor: "right" },
                { kind: "label", at: [4.75, 3.7], text: "$p$", ink: "ink", size: "md", anchor: "right" },
              ], "sm", "quadrado de lado $x + p$"),
              DER("m2-r1a-d", [
                ["(x + p)^2 = (x + p)(x + p)", "none", "definição de quadrado"],
                ["= x^2 + xp + px + p^2", "none", "distributiva: cada termo vezes cada termo"],
                ["= x^2 + 2px + p^2", "none", "$xp = px$", "result"],
              ]),
              T("m2-r1a-c", "Conferindo com números: $x = 3$, $p = 2$ dá $(3+2)^2 = 25$ e $9 + 12 + 4 = 25$ ✓", "note", "intermediate"),
            ],
            say: [
              ["Desenhe um quadrado de lado $x + p$. A área dele é $(x+p)^2$. Mas esse quadrado se divide em quatro pedaços: um quadrado $x$ por $x$, dois retângulos $p$ por $x$ e um quadradinho $p$ por $p$. Somando as áreas: $x^2 + 2px + p^2$.", ["m2-r1a-f"]],
              ["A álgebra diz o mesmo: multiplicando $(x+p)$ por $(x+p)$ pela distributiva, aparecem $xp$ e $px$, que são iguais e somam $2px$.", ["m2-r1a-d"]],
              ["E com números, para não restar dúvida: $5^2 = 25$ e $9 + 12 + 4$ também dá $25$. Por isso, quando vemos $x^2 + \\frac{b}{a}x$, sabemos que falta só o quadradinho $p^2$ para fechar o quadrado.", ["m2-r1a-c"]],
            ],
            questions: [["Por que não é só $x^2 + p^2$?", "Porque faltariam os dois retângulos $px$ da figura: o erro clássico \"$(x+p)^2 = x^2 + p^2$\" esquece a área $2px$. Teste: $(3+2)^2 = 25$, mas $9 + 4 = 13$."]],
          }),
          pad("m2-r1b", "Por que aparece o $\\pm$ ao tirar a raiz?", "Ao passar de $u^2 = k$ para $u = \\pm\\sqrt{k}$ a demonstração usa que há duas soluções.", {
            anchor: "m2-r1-d",
            elements: [
              DER("m2-r1b-d", [
                ["u^2 = 9", "none", "exemplo"],
                ["3^2 = 9 \\quad\\text{e}\\quad (-3)^2 = 9", "implies", "dois números têm quadrado $9$", "intermediate"],
                ["u = 3 \\;\\text{ou}\\; u = -3 \\;\\Leftrightarrow\\; u = \\pm\\sqrt{9}", "implies", "", "result"],
              ]),
              T("m2-r1b-t", "Em geral, $u^2 = k$ com $k \\geq 0$ tem as soluções $u = \\sqrt{k}$ e $u = -\\sqrt{k}$, porque $(-\\sqrt{k})^2 = k$. Se $k < 0$, não há solução real."),
            ],
            say: [
              ["O símbolo $\\sqrt{9}$ vale só $3$, o número positivo. Mas a equação $u^2 = 9$ tem duas soluções: $3$ e $-3$, porque menos vezes menos dá mais.", ["m2-r1b-d"]],
              ["É por isso que, na fórmula, aparece o $\\pm$: cada sinal dá uma raiz da equação do 2º grau. E se o lado direito fosse negativo — ou seja, $\\Delta < 0$ — nenhum número real elevado ao quadrado daria esse valor.", ["m2-r1b-t"]],
            ],
          }),
        ],
      })],
    }),
    step("m3", "solution", "O vértice da parábola", "Encontrar o ponto de mínimo da função.", [
      T("m3-s", "Vértice $V(x_v, y_v)$", "subtitle"),
      DER("m3-d", [
        ["x_v = -\\dfrac{b}{2a} = -\\dfrac{(-4)}{2\\cdot 1} = 2", "none", "meio caminho entre as raízes", "intermediate"],
        ["y_v = f(2) = 2^2 - 4\\cdot 2 + 3 = -1", "none", "", "intermediate"],
      ]),
      NOTE("m3-n", "remember", "Concavidade", "$a = 1 > 0$: a parábola abre para cima, então o vértice é o ponto de MÍNIMO."),
      RES("m3-r", "Vértice", "V(2,\\,-1)"),
    ], [
      ["O vértice é o ponto em que a parábola muda de direção.", ["m3-s"]],
      ["Sua abscissa é $x_v = -b/2a$. Coloque o $b$ entre parênteses: menos $(-4)$ dá $+4$, dividido por $2$, igual a $2$. Repare: $2$ está exatamente no meio das raízes $1$ e $3$ — a parábola é simétrica. Para a ordenada, basta calcular $f(2)$: $4 - 8 + 3 = -1$.", ["m3-d"]],
      ["Como $a$ é positivo, a parábola abre para cima e o vértice é o ponto mais baixo: o valor mínimo da função é $-1$.", ["m3-n", "m3-r"]],
    ]),
    step("m4", "conclusion", "Esboçando o gráfico", "Reunir raízes, vértice e intercepto no gráfico.", [
      {
        id: "m4-g", type: "graph", caption: "$f(x) = x^2 - 4x + 3$", xRange: [-1, 5], yRange: [-2, 5], xLabel: "$x$", yLabel: "$y$", grid: true, aspect: "square", width: "md",
        functions: [{ expr: "x^2 - 4*x + 3", ink: "variable", label: "", domain: [-0.6, 4.6], dashed: false }],
        points: [
          { x: 1, y: 0, label: "$1$", ink: "data", guides: false },
          { x: 3, y: 0, label: "$3$", ink: "data", guides: false },
          { x: 2, y: -1, label: "$V(2,-1)$", ink: "result", guides: true },
          { x: 0, y: 3, label: "$(0, 3)$", ink: "intermediate", guides: false },
        ],
        segments: [],
      },
    ], [
      ["Agora juntamos tudo: as raízes $1$ e $3$ no eixo $x$, o vértice $(2, -1)$ e o ponto onde a curva corta o eixo $y$, que é sempre $(0, c)$ — aqui, $(0, 3)$. Ligando com uma curva simétrica em relação à reta $x = 2$, temos a parábola.", ["m4-g"]],
    ], { notes: "Destaque o eixo de simetria $x = 2$." }),
  ],
};

// ---------------------------------------------------------------------------
// BIOLOGIA — fotossíntese
// ---------------------------------------------------------------------------

export const BIOLOGY_LESSON: LessonContentInput = {
  plan: {
    title: "Fotossíntese: da luz à glicose",
    statement: "Explique o processo de fotossíntese: escreva a equação global, descreva suas duas etapas e indique a origem do gás oxigênio liberado.",
    subject: "Biologia",
    topic: "Fotossíntese — equação global, fase fotoquímica e ciclo de Calvin",
    subtopics: ["Cloroplasto", "Fase fotoquímica (clara)", "Ciclo de Calvin", "Fotólise da água"],
    level: "Ensino Médio",
    learningObjective: "Compreender a fotossíntese como conversão de energia luminosa em energia química e identificar a origem do oxigênio liberado.",
    prerequisites: ["Célula vegetal", "Noções de energia química (ATP)"],
    finalAnswer: "$6CO_2 + 6H_2O \\to C_6H_{12}O_6 + 6O_2$ (com luz e clorofila); a fase fotoquímica ocorre nos tilacoides e o ciclo de Calvin no estroma; o $O_2$ vem da fotólise da água.",
    estimatedMinutes: 15,
    commonMistakes: [
      { mistake: "Afirmar que o oxigênio liberado vem do gás carbônico.", why: "Na equação global o $CO_2$ tem oxigênio, e o aluno associa entrada e saída diretamente.", correction: "O $O_2$ vem da fotólise da água na fase fotoquímica; os átomos de oxigênio do $CO_2$ vão para a glicose e para a água formada.", stepId: "b3" },
      { mistake: "Dizer que as plantas fazem fotossíntese de dia e respiração só à noite.", why: "Confusão entre os dois processos e o balanço de gases.", correction: "A respiração celular ocorre o tempo todo; de dia, a fotossíntese costuma superar a respiração.", stepId: "b4" },
      { mistake: "Chamar o ciclo de Calvin de \"fase escura\" e concluir que ele só ocorre à noite.", why: "O nome antigo sugere ausência de luz.", correction: "O ciclo de Calvin não usa luz diretamente, mas depende do ATP e do NADPH da fase fotoquímica; ocorre durante o dia.", stepId: "b2" },
    ],
    siblingProblem: {
      statement: "Em um experimento, uma planta recebeu água marcada com o isótopo $^{18}O$ e gás carbônico comum. Em que substância produzida o $^{18}O$ será encontrado? Justifique.",
      data: ["$H_2^{18}O$ fornecida à planta", "$CO_2$ sem marcação"],
      hint: "Lembre-se de qual molécula é quebrada pela luz na fase fotoquímica.",
      answer: "No gás oxigênio liberado ($^{18}O_2$), porque o $O_2$ da fotossíntese vem da fotólise da água.",
    },
  },
  steps: [
    step("b1", "introduction", "O que entra e o que sai", "Escrever a equação global da fotossíntese.", [
      T("b1-t", "Fotossíntese", "title"),
      DIAG("b1-f", [-4.2, 4.2], [-2.4, 2.6], [
        { kind: "circle", center: [0, 0], radius: 1.45, ink: "green", fill: "green", dashed: false, label: "" },
        label([0, 0], "cloroplasto", "green"),
        seg([-3.7, 2.1], [-1.45, 0.82], "variable", "end", "luz"),
        seg([-3.8, -0.1], [-1.65, -0.1], "data", "end", "$CO_2$"),
        seg([-3.5, -2.0], [-1.35, -0.92], "data", "end", "$H_2O$"),
        vec([1.35, 0.75], [3.7, 1.9], "intermediate", "$O_2$"),
        vec([1.5, -0.45], [3.8, -1.4], "result", "glicose"),
      ], "md"),
      EQ("b1-eq", "\\ce{6CO2 + 6H2O ->[luz][clorofila] C6H12O6 + 6O2}", "ink", "md"),
    ], [
      ["Fotossíntese é o processo em que organismos com clorofila transformam energia luminosa em energia química, guardada na glicose. Ele acontece no cloroplasto.", ["b1-t", "b1-f"]],
      ["Entram gás carbônico e água; com luz e clorofila, saem glicose e gás oxigênio. Essa é a equação global — o resumo de muitas reações.", ["b1-eq"]],
    ]),
    step("b2", "concepts", "As duas etapas", "Diferenciar a fase fotoquímica do ciclo de Calvin.", [
      TAB("b2-t", ["etapa", "onde", "entra", "sai"], [
        ["fotoquímica", "tilacoides", "luz, $H_2O$", "$O_2$, ATP, NADPH"],
        ["ciclo de Calvin", "estroma", "$CO_2$, ATP, NADPH", "glicose"],
      ]),
      NOTE("b2-n", "info", "Ligação entre as etapas", "O ATP e o NADPH produzidos com a luz são a \"energia\" usada para fixar o $CO_2$."),
    ], [
      ["A fotossíntese acontece em duas etapas. Na fase fotoquímica, nos tilacoides, a clorofila capta a luz, a água é quebrada e formam-se ATP e NADPH, liberando oxigênio. No ciclo de Calvin, no estroma, o gás carbônico é fixado e transformado em glicose.", ["b2-t"]],
      ["As etapas são encadeadas: o ciclo de Calvin não usa luz diretamente, mas depende do ATP e do NADPH da primeira etapa.", ["b2-n"]],
    ]),
    step("b3", "development", "De onde vem o oxigênio?", "Identificar a fotólise da água como origem do $O_2$.", [
      T("b3-s", "Fotólise da água", "subtitle"),
      EQ("b3-eq", "\\ce{2H2O ->[luz] 4H+ + 4e- + O2}", "intermediate", "md"),
      RES("b3-r", "Conclusão", "", "O $O_2$ liberado vem da água, não do $CO_2$."),
    ], [
      ["Na fase fotoquímica, a energia da luz quebra moléculas de água. É a fotólise.", ["b3-s", "b3-eq"]],
      ["Os elétrons e prótons seguem para formar ATP e NADPH; o oxigênio sobra e é liberado. Portanto, o gás oxigênio que respiramos veio da água, e não do gás carbônico — isso foi demonstrado com experimentos usando oxigênio marcado.", ["b3-r"]],
    ]),
    step("b4", "conclusion", "Fotossíntese e respiração", "Relacionar fotossíntese e respiração celular.", [
      LIST("b4-l", ["fotossíntese: armazena energia na glicose", "respiração celular: libera a energia da glicose", "a planta faz os dois processos — a respiração, o tempo todo"], "arrow"),
    ], [
      ["Para fechar: a fotossíntese guarda energia na glicose, e a respiração celular libera essa energia para a célula usar. A planta respira dia e noite; durante o dia, a fotossíntese costuma ser mais intensa, e por isso o saldo é de liberação de oxigênio.", ["b4-l"]],
    ]),
  ],
};

// ---------------------------------------------------------------------------
// GEOGRAFIA — escala cartográfica
// ---------------------------------------------------------------------------

export const GEOGRAPHY_LESSON: LessonContentInput = {
  plan: {
    title: "Escala cartográfica: do mapa à distância real",
    statement: "Em um mapa de escala $1:250\\,000$, duas cidades estão a $8\\,\\text{cm}$ de distância. Qual é a distância real entre elas, em quilômetros?",
    subject: "Geografia",
    topic: "Cartografia — escala numérica e escala gráfica",
    subtopics: ["Escala numérica", "Escala gráfica", "Conversão de unidades", "Escala grande e pequena"],
    level: "Ensino Médio",
    learningObjective: "Interpretar escalas numérica e gráfica e calcular distâncias reais a partir do mapa.",
    prerequisites: ["Razão e proporção", "Unidades de comprimento"],
    finalAnswer: "$20\\,\\text{km}$ ($8\\,\\text{cm} \\times 250\\,000 = 2\\,000\\,000\\,\\text{cm}$).",
    estimatedMinutes: 12,
    commonMistakes: [
      { mistake: "Considerar $1:1\\,000\\,000$ uma escala \"grande\" porque o número é grande.", why: "Confusão entre o denominador e o tamanho da escala.", correction: "Quanto MAIOR o denominador, MENOR a escala: menos detalhes e área maior representada.", stepId: "g4" },
      { mistake: "Esquecer de converter centímetros em quilômetros.", why: "O resultado da multiplicação fica em centímetros.", correction: "$1\\,\\text{km} = 100\\,000\\,\\text{cm}$: divida por $100\\,000$ para obter quilômetros.", stepId: "g2" },
      { mistake: "Achar que a distância do mapa é a distância a ser percorrida pela estrada.", why: "O mapa mede distância em linha reta.", correction: "A escala dá a distância em linha reta; o caminho por estradas costuma ser maior.", stepId: "g3" },
    ],
    siblingProblem: {
      statement: "Duas cidades distam $45\\,\\text{km}$ em linha reta. Em um mapa, elas aparecem a $9\\,\\text{cm}$ uma da outra. Qual é a escala do mapa?",
      data: ["$D = 45\\,\\text{km}$", "$d = 9\\,\\text{cm}$"],
      hint: "Converta $45\\,\\text{km}$ para centímetros e use $E = d/D$.",
      answer: "$45\\,\\text{km} = 4\\,500\\,000\\,\\text{cm}$; $E = 9 / 4\\,500\\,000 = 1/500\\,000$, ou seja, $1:500\\,000$.",
    },
  },
  steps: [
    step("g1", "definitions", "O que é escala", "Definir escala como razão entre distância no mapa e distância real.", [
      T("g1-t", "Escala cartográfica", "title"),
      NOTE("g1-n", "definition", "Escala", "Razão entre uma distância no mapa ($d$) e a distância correspondente no terreno ($D$)."),
      EQ("g1-eq", "E = \\dfrac{d}{D} \\qquad 1:250\\,000", "ink", "lg"),
    ], [
      ["Um mapa é uma redução da realidade, e a escala diz o tamanho dessa redução.", ["g1-t", "g1-n"]],
      ["Escala é a razão entre a distância no mapa e a distância real. A escala $1:250\\,000$ significa: cada unidade no mapa vale $250\\,000$ unidades iguais no terreno.", ["g1-eq"]],
    ]),
    step("g2", "development", "Quanto vale 1 cm", "Converter a escala para quilômetros.", [
      DER("g2-d", [
        ["1\\,\\text{cm} \\;\\to\\; 250\\,000\\,\\text{cm}", "none", "leitura da escala", "data"],
        ["250\\,000\\,\\text{cm} = 2{,}5\\,\\text{km}", "equals", "$1\\,\\text{km} = 100\\,000\\,\\text{cm}$", "intermediate"],
      ]),
      DIAG("g2-bar", [-0.6, 11.4], [-1.3, 1.2], [
        { kind: "rect", from: [0, -0.15], to: [2.5, 0.15], ink: "ink", fill: "ink", dashed: false, label: "" },
        { kind: "rect", from: [5, -0.15], to: [7.5, 0.15], ink: "ink", fill: "ink", dashed: false, label: "" },
        { kind: "rect", from: [0, -0.15], to: [10, 0.15], ink: "ink", fill: "none", dashed: false, label: "" },
        label([0, -0.5], "0", "ink", "below", "sm"),
        label([2.5, -0.5], "2,5", "ink", "below", "sm"),
        label([5, -0.5], "5", "ink", "below", "sm"),
        label([7.5, -0.5], "7,5", "ink", "below", "sm"),
        label([10, -0.5], "10 km", "ink", "below", "sm"),
        label([1.25, 0.45], "1 cm", "data", "above", "sm"),
      ], "full", "escala gráfica"),
    ], [
      ["Primeiro, quanto vale um centímetro do mapa: $250\\,000\\,\\text{cm}$. Como um quilômetro tem $100\\,000$ centímetros, isso dá $2{,}5\\,\\text{km}$.", ["g2-d"]],
      ["Essa mesma informação pode ser desenhada: é a escala gráfica, em que cada trecho de um centímetro corresponde a $2{,}5$ quilômetros.", ["g2-bar"]],
    ], {
      scratch: [pad("g2-r1", "Por que $1\\,\\text{km} = 100\\,000\\,\\text{cm}$?", "A conversão de centímetros para quilômetros é usada diretamente, sem mostrar a cadeia de prefixos.", {
        anchor: "g2-d",
        elements: [
          T("g2-r1-q", "Queremos mostrar: $1\\,\\text{km}$ cabe $100\\,000$ vezes o comprimento de $1\\,\\text{cm}$."),
          TAB("g2-r1-t", ["prefixo", "significa", "em metros"], [
            ["quilo (k)", "mil", "$1\\,\\text{km} = 1\\,000\\,\\text{m}$"],
            ["centi (c)", "centésimo", "$1\\,\\text{cm} = 0{,}01\\,\\text{m}$"],
          ], "os prefixos do Sistema Internacional"),
          DER("g2-r1-d", [
            ["1\\,\\text{m} = 100\\,\\text{cm}", "none", "cem centésimos formam um inteiro"],
            ["1\\,\\text{km} = 1\\,000\\,\\text{m} = 1\\,000 \\times 100\\,\\text{cm}", "implies", "troquei cada metro por $100\\,\\text{cm}$"],
            ["1\\,\\text{km} = 100\\,000\\,\\text{cm}", "equals", "", "result"],
          ]),
          T("g2-r1-c", "Conferindo: uma régua de $30\\,\\text{cm}$ precisa de pouco mais de $3$ réguas por metro ($100 \\div 30 \\approx 3{,}3$); num quilômetro, cerca de $3\\,300$ réguas — e $3\\,300 \\times 30 \\approx 100\\,000\\,\\text{cm}$ ✓", "note", "intermediate"),
        ],
        say: [
          ["Essa conversão aparece em toda questão de escala, então vale entender de onde vem o número cem mil, em vez de decorar.", ["g2-r1-q"]],
          ["Tudo está no nome das unidades. \"Quilo\" quer dizer mil: um quilômetro são mil metros. \"Centi\" quer dizer centésimo: um centímetro é a centésima parte do metro.", ["g2-r1-t"]],
          ["Se um centímetro é um centésimo do metro, então um metro tem cem centímetros. Agora troco cada um dos mil metros do quilômetro por cem centímetros: mil vezes cem, cem mil centímetros.", ["g2-r1-d"]],
          ["Para sentir o tamanho disso: uma régua escolar de trinta centímetros cabe pouco mais de três vezes num metro, e umas três mil e trezentas vezes num quilômetro. Três mil e trezentas réguas de trinta centímetros dão justamente uns cem mil centímetros.", ["g2-r1-c"]],
        ],
        questions: [
          ["Existe um jeito rápido de converter cm em km?", "Sim: dividir por $100\\,000$ equivale a andar com a vírgula cinco casas para a esquerda. Ex.: $250\\,000\\,\\text{cm} = 2{,}5\\,\\text{km}$."],
          ["E de km para cm?", "Multiplica-se por $100\\,000$ (vírgula cinco casas para a direita): $2\\,\\text{km} = 200\\,000\\,\\text{cm}$."],
        ],
      })],
    }),
    step("g3", "solution", "Calculando a distância real", "Aplicar a escala à distância medida.", [
      DER("g3-d", [
        ["D = 8 \\times 250\\,000 = 2\\,000\\,000\\,\\text{cm}", "none", "", "intermediate"],
        ["D = \\dfrac{2\\,000\\,000}{100\\,000}\\,\\text{km}", "equals", "cm para km"],
      ]),
      RES("g3-r", "Distância real", "D = 20\\,\\text{km}"),
    ], [
      ["As cidades estão a $8\\,\\text{cm}$ no mapa. Multiplicando pelo denominador da escala: $2$ milhões de centímetros. Dividindo por $100\\,000$, temos os quilômetros.", ["g3-d"]],
      ["A distância real, em linha reta, é de $20$ quilômetros. Pela escala gráfica dá o mesmo: $8$ trechos de $2{,}5\\,\\text{km}$.", ["g3-r"]],
    ]),
    step("g4", "conclusion", "Escala grande ou pequena?", "Relacionar o tamanho da escala ao nível de detalhe.", [
      TAB("g4-t", ["escala", "classificação", "detalhe", "área"], [
        ["$1:1\\,000$", "grande", "muito", "pequena (planta de bairro)"],
        ["$1:1\\,000\\,000$", "pequena", "pouco", "grande (mapa de estado)"],
      ]),
    ], [
      ["Para terminar, uma pegadinha clássica: quanto maior o denominador, MENOR é a escala. A escala $1:1\\,000$ é grande — mostra pouca área com muito detalhe. A $1:1\\,000\\,000$ é pequena — mostra muita área com pouco detalhe.", ["g4-t"]],
    ]),
  ],
};

// ---------------------------------------------------------------------------
// HISTÓRIA — Revolução Industrial
// ---------------------------------------------------------------------------

export const HISTORY_LESSON: LessonContentInput = {
  plan: {
    title: "Revolução Industrial: por que começou na Inglaterra?",
    statement: "Por que a Revolução Industrial teve início na Inglaterra, na segunda metade do século XVIII? Cite fatores econômicos, sociais, políticos e naturais, e duas consequências para os trabalhadores.",
    subject: "História",
    topic: "Primeira Revolução Industrial — causas e consequências",
    subtopics: ["Acumulação de capital", "Cercamentos", "Revolução Gloriosa", "Proletariado e movimentos operários"],
    level: "Ensino Médio",
    learningObjective: "Explicar a Revolução Industrial como resultado da combinação de fatores e analisar seus impactos sociais.",
    prerequisites: ["Mercantilismo", "Absolutismo e revoluções inglesas"],
    finalAnswer: "Capital acumulado no comércio, mão de obra liberada pelos cercamentos, burguesia fortalecida após a Revolução Gloriosa (1688), carvão e ferro abundantes e mercado consumidor; consequências: urbanização acelerada e jornadas exaustivas, com reação operária (ludismo, cartismo).",
    estimatedMinutes: 15,
    commonMistakes: [
      { mistake: "Atribuir a Revolução Industrial a uma única invenção, a máquina a vapor.", why: "A máquina a vapor é o símbolo mais lembrado do período.", correction: "Ela foi resultado de uma combinação de fatores econômicos, sociais, políticos e naturais; as máquinas são parte do processo, não a causa única.", stepId: "h2" },
      { mistake: "Confundir os cercamentos (enclosures) com uma reforma agrária.", why: "Ambos mexem na posse da terra.", correction: "Os cercamentos concentraram terras em mãos de grandes proprietários e expulsaram camponeses, que viraram mão de obra nas cidades.", stepId: "h2" },
      { mistake: "Supor que a industrialização melhorou de imediato a vida dos trabalhadores.", why: "Associação direta entre progresso técnico e bem-estar.", correction: "No início houve jornadas de 14 a 16 horas, trabalho infantil e moradias insalubres; direitos vieram depois, com organização operária.", stepId: "h3" },
    ],
    siblingProblem: {
      statement: "O que foi o ludismo e o que esse movimento revela sobre a relação entre os trabalhadores e as máquinas no início da industrialização?",
      data: ["Inglaterra, década de 1810", "Quebra de máquinas têxteis"],
      hint: "Pense no que as máquinas significavam para o emprego e o salário dos artesãos.",
      answer: "O ludismo (c. 1811–1816) foi um movimento de trabalhadores que destruíam máquinas, vistas como causa de desemprego e baixos salários. Revela que a mecanização ameaçava o sustento dos artesãos e que a reação operária, ainda pouco organizada, se voltou contra as máquinas — mais tarde, movimentos como o cartismo buscaram direitos políticos.",
    },
  },
  steps: [
    step("h1", "introduction", "Situando no tempo", "Localizar marcos da Primeira Revolução Industrial.", [
      T("h1-t", "Revolução Industrial (Inglaterra)", "title"),
      DIAG("h1-tl", [1745, 1856], [-6, 6], [
        seg([1750, 0], [1852, 0], "ink", "end"),
        dot([1764, 0], "data"), dot([1769, 0], "data"), dot([1811, 0], "red"), dot([1830, 0], "data"), dot([1838, 0], "red"),
        label([1764, 2], "1764 · máquina de fiar", "data", "above", "sm"),
        label([1769, -2], "1769 · vapor (Watt)", "data", "below", "sm"),
        label([1811, 2], "1811 · ludismo", "red", "above", "sm"),
        label([1830, -2], "1830 · ferrovia", "data", "below", "sm"),
        label([1838, 2], "1838 · cartismo", "red", "above", "sm"),
      ], "full", "linha do tempo"),
    ], [
      ["Revolução Industrial é a passagem da produção artesanal e manufatureira para a produção mecanizada em fábricas. Ela começou na Inglaterra, por volta de 1760.", ["h1-t"]],
      ["Veja alguns marcos: a máquina de fiar em 1764, a máquina a vapor aperfeiçoada por James Watt em 1769, a ferrovia Liverpool–Manchester em 1830. Em vermelho, as reações dos trabalhadores: o ludismo e o cartismo.", ["h1-tl"]],
    ]),
    step("h2", "concepts", "Por que na Inglaterra?", "Relacionar os fatores que explicam o pioneirismo inglês.", [
      TAB("h2-t", ["fator", "explicação"], [
        ["econômico", "capital acumulado no comércio colonial e marítimo"],
        ["social", "cercamentos expulsam camponeses: mão de obra barata"],
        ["político", "Revolução Gloriosa (1688): burguesia fortalecida"],
        ["natural", "grandes reservas de carvão e ferro"],
      ]),
      RES("h2-r", "Ideia central", "", "Não houve uma causa única: foi a combinação desses fatores."),
    ], [
      ["Por que justo na Inglaterra? Vamos por partes. Econômico: o comércio colonial acumulou capital para investir. Social: os cercamentos concentraram as terras e expulsaram camponeses, que foram para as cidades em busca de trabalho. Político: depois da Revolução Gloriosa, de 1688, a burguesia ganhou força no Parlamento. Natural: havia muito carvão e ferro.", ["h2-t"]],
      ["O ponto principal é que nenhum fator sozinho explica: foi a combinação deles.", ["h2-r"]],
    ], { notes: "Peça ao aluno que dê um exemplo de cada fator com as próprias palavras." }),
    step("h3", "development", "Consequências para os trabalhadores", "Analisar os impactos sociais da industrialização.", [
      LIST("h3-l", ["urbanização acelerada e moradias insalubres", "jornadas de 14 a 16 horas, inclusive de crianças", "formação do proletariado", "reação: ludismo (quebra de máquinas) e cartismo (direitos políticos)"], "arrow"),
    ], [
      ["As cidades cresceram depressa, sem saneamento. Nas fábricas, homens, mulheres e crianças trabalhavam até 16 horas por dia. Formou-se o proletariado: trabalhadores que vendem sua força de trabalho em troca de salário. A reação veio com o ludismo, que quebrava máquinas, e depois com o cartismo, que lutava por direitos políticos.", ["h3-l"]],
    ]),
  ],
};

// ---------------------------------------------------------------------------
// LÍNGUA PORTUGUESA — crase
// ---------------------------------------------------------------------------

export const PORTUGUESE_LESSON: LessonContentInput = {
  plan: {
    title: "Crase: quando usar o acento grave",
    statement: "Indique em quais frases deve haver crase e justifique: (a) Vou a escola. (b) Vou a Brasília. (c) Refiro-me aquela aluna. (d) Comprei a prazo.",
    subject: "Língua Portuguesa",
    topic: "Crase — fusão da preposição a com o artigo a",
    subtopics: ["Preposição e artigo", "Teste do masculino", "Nomes de lugar", "Casos proibidos"],
    level: "Ensino Médio",
    learningObjective: "Reconhecer a crase como fusão de preposição e artigo e aplicar testes práticos para decidir o uso do acento grave.",
    prerequisites: ["Regência verbal", "Artigos definidos"],
    finalAnswer: "(a) Vou à escola — crase; (b) Vou a Brasília — sem crase; (c) Refiro-me àquela aluna — crase; (d) Comprei a prazo — sem crase.",
    estimatedMinutes: 15,
    commonMistakes: [
      { mistake: "Usar crase antes de verbo: \"à partir de hoje\".", why: "O aluno coloca o acento em todo \"a\" que soa forte.", correction: "Verbo não admite artigo; logo, não há crase: \"a partir de hoje\".", stepId: "p3" },
      { mistake: "Usar crase antes de palavra masculina: \"à pé\", \"à prazo\".", why: "Generalização da regra.", correction: "Antes de palavra masculina não há artigo feminino \"a\": \"a pé\", \"a prazo\".", stepId: "p3" },
      { mistake: "Chamar o acento grave de \"crase\".", why: "Os termos aparecem sempre juntos.", correction: "Crase é o fenômeno de fusão (a + a); o acento grave (`) é o sinal que a indica.", stepId: "p1" },
    ],
    siblingProblem: {
      statement: "Complete com \"a\" ou \"à\": (1) Entreguei o livro ___ professora. (2) Fui ___ Roma. (3) Saímos ___ uma hora. (4) Ficamos frente ___ frente.",
      data: [],
      hint: "Use o teste do masculino e o teste do \"volto de / volto da\"; lembre que horas determinadas pedem crase.",
      answer: "(1) à professora (ao professor); (2) a Roma (volto de Roma); (3) à uma hora (hora determinada); (4) frente a frente (palavras repetidas, sem crase).",
    },
  },
  steps: [
    step("p1", "definitions", "O que é crase", "Entender a crase como fusão de preposição e artigo.", [
      T("p1-t", "Crase", "title"),
      DER("p1-d", [["\\text{a (preposição)} + \\text{a (artigo)} = \\text{à}", "none", "", "result"]], "horizontal", "lg"),
      NOTE("p1-n", "definition", "Atenção ao nome", "Crase é a FUSÃO; o acento grave (`) é só o sinal que a marca."),
    ], [
      ["Crase é a fusão de duas vogais iguais. No caso mais comum, a preposição \"a\", exigida por uma palavra, se junta ao artigo feminino \"a\". Na escrita, marcamos com o acento grave.", ["p1-t", "p1-d"]],
      ["Cuidado com o nome: crase é o fenômeno; o acento grave é o sinal.", ["p1-n"]],
    ]),
    step("p2", "development", "Testes práticos", "Aplicar o teste do masculino e o do \"volto da\".", [
      TAB("p2-t", ["frase", "teste", "crase?"], [
        ["Vou ___ escola.", "vou AO colégio", "sim: à"],
        ["Vou ___ Brasília.", "volto DE Brasília", "não: a"],
        ["Vou ___ Bahia.", "volto DA Bahia", "sim: à"],
      ], "", 0),
    ], [
      ["Dois testes resolvem a maioria dos casos. Primeiro, troque a palavra feminina por uma masculina: se aparecer \"ao\", havia preposição e artigo — então há crase. \"Vou ao colégio\" leva a \"vou à escola\".", ["p2-t"]],
      ["Com nomes de lugar, use o teste do \"volto\": se você volta \"da\" Bahia, há artigo, então vai \"à\" Bahia. Se volta \"de\" Brasília, não há artigo: vai \"a\" Brasília.", []],
    ]),
    step("p3", "concepts", "Quando nunca há crase", "Memorizar os casos proibidos.", [
      LIST("p3-l", ["antes de palavra masculina: a prazo, a pé", "antes de verbo: a partir de, a começar", "entre palavras repetidas: cara a cara", "antes de pronomes pessoais: a ela, a você"], "check", "red"),
    ], [
      ["Em quatro situações não há crase, porque não existe artigo feminino ali: antes de palavra masculina, antes de verbo, entre palavras repetidas e antes de pronomes pessoais e da maioria dos de tratamento.", ["p3-l"]],
    ]),
    step("p4", "solution", "Resolvendo a questão", "Aplicar as regras a cada frase.", [
      LIST("p4-l", ["(a) Vou à escola. ✓", "(b) Vou a Brasília.", "(c) Refiro-me àquela aluna. ✓", "(d) Comprei a prazo."], "bullet", "ink"),
      RES("p4-r", "Com crase", "", "(a) e (c)"),
    ], [
      ["Na (a), \"ao colégio\": crase. Na (b), \"volto de Brasília\": sem crase. Na (c), a preposição exigida por \"referir-se a\" se funde ao \"a\" inicial de \"aquela\": àquela. Na (d), \"prazo\" é masculino: sem crase.", ["p4-l", "p4-r"]],
    ], {
      scratch: [pad("p4-r1", "Por que \"àquela\" leva crase?", "A fusão da preposição com o pronome demonstrativo é usada sem explicação.", {
        anchor: "p4-l",
        elements: [
          T("p4-r1-q", "Queremos mostrar: em \"refiro-me àquela aluna\" há dois \"a\" que se fundem — e não um artigo."),
          DER("p4-r1-d", [
            ["\\text{refiro-me } \\mathbf{a} \\text{ algo}", "none", "quem se refere, se refere A alguma coisa: preposição"],
            ["\\mathbf{a} + \\mathbf{a}\\text{quela}", "implies", "o pronome já começa com \"a\""],
            ["\\mathbf{à}\\text{quela}", "implies", "duas vogais iguais se fundem: crase", "result"],
          ]),
          TAB("p4-r1-t", ["troca", "frase", "prova"], [
            ["aquela → aquele", "refiro-me àquele aluno", "a crase continua: não vem do artigo"],
            ["refiro-me → vi", "vi aquela aluna", "sem preposição: sem crase"],
          ], "teste: troque o verbo ou o gênero", 0),
          NOTE("p4-r1-n", "remember", "Vale para", "aquele(s), aquela(s), aquilo — sempre que a palavra anterior exigir a preposição \"a\": àquele, àquilo."),
        ],
        say: [
          ["Aqui não há artigo nenhum, e mesmo assim há crase. Vamos ver por quê.", ["p4-r1-q"]],
          ["Primeiro, o verbo: quem se refere, se refere a alguma coisa — \"referir-se\" exige a preposição \"a\". Só que a palavra seguinte, \"aquela\", já começa com a letra \"a\". Juntam-se dois \"a\": o da preposição e o inicial do pronome. Essa fusão é a crase, marcada pelo acento grave.", ["p4-r1-d"]],
          ["Para se convencer, faça dois testes. Troque por \"aquele\", masculino: a crase continua — \"àquele aluno\" —, o que prova que ela não depende de artigo feminino. Agora troque o verbo por \"vi\", que não pede preposição: \"vi aquela aluna\", sem acento. A crase só aparece quando a preposição existe.", ["p4-r1-t"]],
          ["A regra vale para todos os demonstrativos que começam com \"a\": aquele, aquela, aquilo.", ["p4-r1-n"]],
        ],
        questions: [
          ["Então \"àquele\" também tem crase, mesmo sendo masculino?", "Sim. Nesse caso a crase é a fusão da preposição com a vogal inicial do pronome, não com o artigo \"a\"; por isso o gênero não importa."],
        ],
      })],
    }),
  ],
};

// ---------------------------------------------------------------------------
// INGLÊS — present perfect × simple past
// ---------------------------------------------------------------------------

export const ENGLISH_LESSON: LessonContentInput = {
  plan: {
    title: "Present Perfect × Simple Past",
    statement: "Complete com o Present Perfect ou o Simple Past e justifique: (a) She ___ (live) here since 2019. (b) I ___ (lose) my keys yesterday. (c) ___ you ever ___ (be) to London?",
    subject: "Inglês",
    topic: "Tempos verbais — Present Perfect e Simple Past",
    subtopics: ["Estrutura have/has + particípio", "Tempo terminado × não terminado", "Marcadores temporais"],
    level: "Ensino Médio",
    learningObjective: "Escolher entre Present Perfect e Simple Past a partir da relação da ação com o presente.",
    prerequisites: ["Verbos regulares e irregulares", "Particípio passado"],
    finalAnswer: "(a) has lived; (b) lost; (c) Have you ever been.",
    estimatedMinutes: 15,
    commonMistakes: [
      { mistake: "Usar o Present Perfect com tempo passado definido: \"I have seen him yesterday\".", why: "Tradução literal de \"eu o vi ontem\" pensando na forma composta.", correction: "Com tempo terminado e definido (yesterday, in 2020, last week), use o Simple Past: \"I saw him yesterday\".", stepId: "e3" },
      { mistake: "Traduzir \"moro aqui há 5 anos\" por \"I live here for 5 years\".", why: "Em português usamos o presente simples.", correction: "Ação que começou no passado e continua: \"I have lived here for 5 years\".", stepId: "e2" },
      { mistake: "Confundir \"been\" e \"gone\".", why: "Os dois são particípios de verbos de deslocamento.", correction: "\"She has been to Paris\" (foi e voltou); \"She has gone to Paris\" (foi e ainda está lá).", stepId: "e4" },
    ],
    siblingProblem: {
      statement: "Complete: (a) We ___ (not/finish) the project yet. (b) They ___ (visit) Paris in 2018. (c) How long ___ you ___ (know) her?",
      data: [],
      hint: "Procure os marcadores: \"yet\" e \"how long\" ligam ao presente; \"in 2018\" é tempo terminado.",
      answer: "(a) haven't finished; (b) visited; (c) have … known.",
    },
  },
  steps: [
    step("e1", "definitions", "Como se forma", "Montar a estrutura do Present Perfect.", [
      T("e1-t", "Present Perfect", "title"),
      EQ("e1-eq", "\\textit{have / has} + \\text{particípio passado}", "variable", "md"),
      TAB("e1-tb", ["forma", "exemplo"], [
        ["afirmativa", "She has worked."],
        ["negativa", "I haven't worked."],
        ["interrogativa", "Have you worked?"],
      ]),
    ], [
      ["O Present Perfect se forma com o auxiliar \"have\" — ou \"has\", na terceira pessoa do singular — mais o particípio passado do verbo principal.", ["e1-t", "e1-eq"]],
      ["Na negativa, o \"not\" entra depois do auxiliar; na pergunta, o auxiliar vai para o início.", ["e1-tb"]],
    ]),
    step("e2", "concepts", "A diferença está no tempo", "Comparar tempo terminado e tempo ligado ao presente.", [
      DIAG("e2-f", [-0.8, 10.8], [-2.4, 2.6], [
        seg([0, 0], [10.2, 0], "ink", "end"),
        dot([3, 0], "data", ""),
        dot([9, 0], "result", ""),
        label([3, -0.5], "yesterday", "data", "below", "sm"),
        label([9, -0.5], "now", "result", "below", "sm"),
        label([3, 0.6], "Simple Past: ponto fechado", "data", "above", "sm"),
        { kind: "curve", points: [[5, 0.1], [6.5, 1.3], [8, 1.2], [9, 0.2]], ink: "variable", dashed: false, arrow: "end", smooth: true, label: "" },
        label([7, 1.5], "Present Perfect", "variable", "above", "sm"),
      ], "full", "linha do tempo"),
    ], [
      ["O Simple Past fala de uma ação em um momento terminado do passado — um ponto fechado, como \"yesterday\". O Present Perfect liga o passado ao agora: uma experiência, um resultado presente ou algo que ainda continua.", ["e2-f"]],
      ["Por isso \"moro aqui há cinco anos\" vira \"I have lived here for five years\": começou no passado e continua.", []],
    ]),
    step("e3", "concepts", "Marcadores de tempo", "Associar palavras-chave a cada tempo verbal.", [
      ROW("e3-r",
        [T("e3-a", "Simple Past", "subtitle", "data"), LIST("e3-al", ["yesterday", "last week", "in 2018", "ago"], "bullet", "data")],
        [T("e3-b", "Present Perfect", "subtitle", "variable"), LIST("e3-bl", ["since / for", "ever / never", "already / yet", "just"], "bullet", "variable")],
      ),
    ], [
      ["Algumas palavras entregam o tempo. Tempo terminado — yesterday, last week, in 2018, ago — pede Simple Past. Since, for, ever, never, already, yet e just costumam pedir Present Perfect.", ["e3-a", "e3-al", "e3-b", "e3-bl"]],
    ]),
    step("e4", "solution", "Resolvendo a questão", "Aplicar os critérios às frases.", [
      LIST("e4-l", ["(a) She has lived here since 2019.", "(b) I lost my keys yesterday.", "(c) Have you ever been to London?"], "number"),
      RES("e4-r", "Respostas", "", "has lived · lost · have … been"),
    ], [
      ["Na (a), \"since 2019\": começou e continua — has lived. Na (b), \"yesterday\" é tempo terminado — lost. Na (c), \"ever\" pergunta sobre experiência de vida — have you ever been.", ["e4-l", "e4-r"]],
    ], { questions: [["Qual a diferença entre \"been\" e \"gone\"?", "\"Been\": foi e voltou. \"Gone\": foi e ainda está lá."]] }),
  ],
};
