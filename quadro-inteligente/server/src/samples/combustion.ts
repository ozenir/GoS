/**
 * Aula de exemplo (escrita à mão, sem IA): combustão do metano —
 * balanceamento e oxirredução. Demonstra moléculas, \ce e tabelas.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, pad, T } from "./kit.ts";

const atom = (id: string, element: string, x: number, y: number, ink: "ink" | "data" = "ink") => ({ id, element, at: [x, y], charge: "", ink });
const bond = (from: string, to: string, kind: "single" | "double" = "single") => ({ from, to, kind, ink: "ink" as const });

export const COMBUSTION_LESSON: LessonContentInput = {
  plan: {
    title: "Combustão do metano: balanceamento e oxirredução",
    statement:
      "O gás natural é formado principalmente por metano. Escreva e balanceie a equação da combustão completa do metano, determine os números de oxidação dos elementos e identifique o agente oxidante e o agente redutor.",
    subject: "Química",
    topic: "Reações de oxirredução — combustão do metano",
    subtopics: ["Lei de conservação das massas", "Balanceamento por tentativas", "Número de oxidação", "Agente oxidante e agente redutor"],
    level: "Ensino Médio",
    learningObjective: "Balancear a equação de combustão do metano e classificá-la como reação de oxirredução, identificando as espécies que se oxidam e se reduzem.",
    prerequisites: ["Fórmula molecular", "Ligação covalente", "Eletronegatividade"],
    finalAnswer: "CH₄ + 2 O₂ → CO₂ + 2 H₂O; o carbono passa de −4 a +4 (oxidação) e o oxigênio de 0 a −2 (redução); CH₄ é o agente redutor e O₂ o agente oxidante.",
    estimatedMinutes: 15,
    commonMistakes: [
      {
        mistake: "Balancear alterando os índices das fórmulas (por exemplo, trocar $\\ce{H2O}$ por $\\ce{H2O2}$).",
        why: "O aluno quer igualar o número de átomos de qualquer jeito e esquece que o índice define a substância.",
        correction: "Só os coeficientes estequiométricos podem ser alterados; mudar o índice transforma a substância em outra.",
        stepId: "c2",
      },
      {
        mistake: "Atribuir número de oxidação $-2$ ao oxigênio do $\\ce{O2}$.",
        why: "A regra \"oxigênio vale −2\" é memorizada sem a exceção das substâncias simples.",
        correction: "Em uma substância simples todo elemento tem número de oxidação zero; logo, no $\\ce{O2}$ o oxigênio tem Nox $0$.",
        stepId: "c3",
      },
      {
        mistake: "Chamar de agente redutor a espécie que sofre redução.",
        why: "Confusão entre o processo sofrido e o papel exercido na reação.",
        correction: "O agente redutor é a espécie que sofre OXIDAÇÃO (cede elétrons e provoca a redução da outra). Aqui, o $\\ce{CH4}$.",
        stepId: "c3",
      },
    ],
    siblingProblem: {
      statement: "Balanceie a equação da combustão completa do etanol, $\\ce{C2H5OH + O2 -> CO2 + H2O}$, e determine a variação do número de oxidação (médio) do carbono. Quem é o agente redutor?",
      data: ["$\\ce{C2H5OH}$: etanol", "Combustão completa: produtos $\\ce{CO2}$ e $\\ce{H2O}$"],
      hint: "Balanceie primeiro o carbono, depois o hidrogênio e, por último, o oxigênio — lembrando do oxigênio que já existe no etanol.",
      answer: "$\\ce{C2H5OH + 3O2 -> 2CO2 + 3H2O}$. O Nox médio do carbono vai de $-2$ (no etanol) a $+4$ (no $\\ce{CO2}$): oxidação. O etanol é o agente redutor e o $\\ce{O2}$, o agente oxidante.",
    },
  },
  steps: [
    {
      id: "c1",
      kind: "introduction",
      title: "Quem reage e quem se forma",
      goal: "Escrever a equação química da combustão completa do metano.",
      newPage: false,
      board: [
        { id: "c1-t", type: "text", variant: "title", content: "Combustão completa do metano", ink: "ink", align: "left" },
        {
          id: "c1-row",
          type: "row",
          columns: [
            { weight: 1, elements: [{ id: "c1-m1", type: "molecule", caption: "metano", width: "md", skeletal: false, atoms: [atom("C", "C", 0, 0, "data"), atom("H1", "H", 1, 0), atom("H2", "H", -1, 0), atom("H3", "H", 0, 1), atom("H4", "H", 0, -1)], bonds: [bond("C", "H1"), bond("C", "H2"), bond("C", "H3"), bond("C", "H4")] }] },
            { weight: 1, elements: [{ id: "c1-m2", type: "molecule", caption: "gás oxigênio", width: "md", skeletal: false, atoms: [atom("O1", "O", 0, 0, "data"), atom("O2", "O", 1.1, 0, "data")], bonds: [bond("O1", "O2", "double")] }] },
            { weight: 1, elements: [{ id: "c1-m3", type: "molecule", caption: "gás carbônico", width: "md", skeletal: false, atoms: [atom("Oa", "O", -1.1, 0), atom("Cc", "C", 0, 0), atom("Ob", "O", 1.1, 0)], bonds: [bond("Oa", "Cc", "double"), bond("Cc", "Ob", "double")] }] },
            { weight: 1, elements: [{ id: "c1-m4", type: "molecule", caption: "água", width: "md", skeletal: false, atoms: [atom("Ow", "O", 0, 0), atom("Hw1", "H", -0.8, -0.62), atom("Hw2", "H", 0.8, -0.62)], bonds: [bond("Ow", "Hw1"), bond("Ow", "Hw2")] }] },
          ],
        },
        { id: "c1-eq", type: "equation", latex: "\\ce{CH4 + O2 -> CO2 + H2O}", ink: "ink", size: "lg", align: "left", label: "(não balanceada)", marks: [] },
      ],
      script: [
        { text: "Vamos estudar o que acontece quando o gás de cozinha — no caso do gás natural, o metano — queima. Isso é uma combustão: uma reação de uma substância com o gás oxigênio que libera energia.", elements: ["c1-t"] },
        { text: "Os reagentes são o metano, $\\ce{CH4}$, um carbono ligado a quatro hidrogênios por ligações covalentes simples, e o gás oxigênio, $\\ce{O2}$, dois oxigênios unidos por uma ligação dupla. Na combustão completa, os produtos são o gás carbônico, $\\ce{CO2}$, e a água.", elements: ["c1-m1", "c1-m2", "c1-m3", "c1-m4"] },
        { text: "Escrevendo as fórmulas, temos a equação química. Mas atenção: do jeito que está, ela ainda não respeita a lei de conservação das massas.", elements: ["c1-eq"] },
      ],
      teacherNotes: "Combustão completa produz CO₂; com pouco oxigênio (incompleta) pode formar CO ou fuligem.",
      studentQuestions: [],
    },
    {
      id: "c2",
      kind: "solution",
      title: "Balanceando a equação",
      goal: "Ajustar os coeficientes para que cada elemento tenha o mesmo número de átomos nos dois lados.",
      newPage: false,
      board: [
        { id: "c2-sub", type: "text", variant: "subtitle", content: "Lei de Lavoisier: nenhum átomo some", ink: "ink", align: "left" },
        { id: "c2-tab", type: "table", caption: "contagem de átomos com $\\ce{CH4 + 2O2 -> CO2 + 2H2O}$", headers: ["elemento", "reagentes", "produtos"], rows: [["C", "$1$", "$1$"], ["H", "$4$", "$2\\cdot 2 = 4$"], ["O", "$2\\cdot 2 = 4$", "$2 + 2 = 4$"]], ink: "ink", highlightRow: -1 },
        { id: "c2-res", type: "result", label: "Equação balanceada", latex: "\\ce{CH4 + 2O2 -> CO2 + 2H2O}", text: "", ink: "result" },
      ],
      script: [
        { text: "A lei de conservação das massas, de Lavoisier, diz que na reação os átomos só se rearranjam: o número de átomos de cada elemento tem que ser o mesmo antes e depois. Para isso mudamos apenas os coeficientes — os números na frente das fórmulas.", elements: ["c2-sub"] },
        { text: "Começo pelo carbono: um de cada lado, já está certo. Hidrogênio: quatro no metano, então preciso de duas moléculas de água. Agora o oxigênio: nos produtos ficam dois no $\\ce{CO2}$ mais dois nas duas águas, quatro no total — logo, dois $\\ce{O2}$. Veja a contagem na tabela.", elements: ["c2-tab"] },
        { text: "Pronto: a equação balanceada é $\\ce{CH4 + 2O2 -> CO2 + 2H2O}$.", elements: ["c2-res"] },
      ],
      teacherNotes: "Reforce a ordem prática: elemento que aparece em uma única substância de cada lado primeiro; oxigênio por último.",
      studentQuestions: [{ question: "Posso escrever 1 na frente do CH₄?", answer: "Pode, mas por convenção o coeficiente 1 fica implícito." }],
    },
    {
      id: "c3",
      kind: "concepts",
      title: "Números de oxidação: quem perde e quem ganha elétrons",
      goal: "Calcular os números de oxidação e classificar a reação como oxirredução.",
      newPage: true,
      board: [
        { id: "c3-def", type: "note", tone: "definition", title: "Número de oxidação (Nox)", content: "Carga que o átomo teria se os elétrons de cada ligação ficassem com o átomo mais eletronegativo." },
        { id: "c3-tab", type: "table", caption: "", headers: ["espécie", "C", "H", "O"], rows: [["$\\ce{CH4}$", "$-4$", "$+1$", "—"], ["$\\ce{O2}$", "—", "—", "$0$"], ["$\\ce{CO2}$", "$+4$", "—", "$-2$"], ["$\\ce{H2O}$", "—", "$+1$", "$-2$"]], ink: "ink", highlightRow: -1 },
        {
          id: "c3-der",
          type: "derivation",
          layout: "vertical",
          size: "md",
          lines: [
            { latex: "\\text{C}: -4 \\longrightarrow +4", ink: "intermediate", connector: "none", annotation: "perde 8 elétrons: oxidação" },
            { latex: "\\text{O}: \\quad 0 \\longrightarrow -2", ink: "intermediate", connector: "none", annotation: "cada O ganha 2 elétrons: redução" },
          ],
        },
        { id: "c3-res", type: "result", label: "Conclusão", latex: "", text: "Reação de oxirredução: $\\ce{CH4}$ é o agente redutor e $\\ce{O2}$ é o agente oxidante.", ink: "result" },
      ],
      script: [
        { text: "Para saber se houve transferência de elétrons, usamos o número de oxidação, o Nox. Ele é a carga que o átomo teria se os elétrons de cada ligação ficassem com o átomo mais eletronegativo.", elements: ["c3-def"] },
        { text: "No metano, o carbono é mais eletronegativo que o hidrogênio: cada H fica com $+1$, e como a molécula é neutra, o carbono fica com $-4$. No $\\ce{O2}$, substância simples, o Nox é zero. No $\\ce{CO2}$, cada oxigênio vale $-2$, então o carbono vale $+4$. Na água, H é $+1$ e O é $-2$.", elements: ["c3-tab"] },
        { text: "Compare: o carbono foi de $-4$ para $+4$ — perdeu oito elétrons, sofreu oxidação. O oxigênio foi de zero para $-2$ — ganhou elétrons, sofreu redução.", elements: ["c3-der"] },
        { text: "Logo, é uma reação de oxirredução. Quem se oxida provoca a redução do outro: o metano é o agente redutor; o gás oxigênio, o agente oxidante.", elements: ["c3-res"] },
      ],
      teacherNotes: "Insista na diferença entre o processo (oxidação/redução) e o papel (agente redutor/oxidante).",
      studentQuestions: [],
      scratchpads: [
        pad("c3-r1", "Como sai o Nox $-4$ do carbono no $\\ce{CH4}$?", "O cálculo pela soma dos Nox é feito de cabeça no roteiro, e a regra \"soma zero\" não foi justificada.", {
          anchor: "c3-tab",
          elements: [
            T("c3-r1-q", "Queremos mostrar: no metano, o carbono tem Nox $-4$."),
            {
              id: "c3-r1-f", type: "molecule", caption: "cada par da ligação fica com o carbono (mais eletronegativo)", width: "sm", skeletal: false,
              atoms: [
                { id: "C", element: "C", at: [0, 0], charge: "δ-", ink: "data" },
                { id: "H1", element: "H", at: [1, 0], charge: "δ+", ink: "ink" },
                { id: "H2", element: "H", at: [-1, 0], charge: "δ+", ink: "ink" },
                { id: "H3", element: "H", at: [0, 1], charge: "δ+", ink: "ink" },
                { id: "H4", element: "H", at: [0, -1], charge: "δ+", ink: "ink" },
              ],
              bonds: [
                { from: "C", to: "H1", kind: "single", ink: "ink" },
                { from: "C", to: "H2", kind: "single", ink: "ink" },
                { from: "C", to: "H3", kind: "single", ink: "ink" },
                { from: "C", to: "H4", kind: "single", ink: "ink" },
              ],
            },
            T("c3-r1-r", "Cada H \"perde\" o seu elétron para o C: Nox do H $= +1$. Como a molécula é neutra, as cargas fictícias somam zero."),
            DER("c3-r1-d", [
              ["x + 4\\cdot(+1) = 0", "none", "$x$ = Nox do carbono; quatro hidrogênios"],
              ["x + 4 = 0", "implies", ""],
              ["x = -4", "implies", "subtraí $4$ dos dois lados", "result"],
            ]),
            T("c3-r1-c", "Contagem direta: o C fica com os $8$ elétrons das quatro ligações, mas \"dono\" de apenas $4$ (seus elétrons de valência) → $4 - 8 = -4$ ✓", "note", "intermediate"),
          ],
          say: [
            ["Vamos tirar esse $-4$ do papel, e não da memória.", ["c3-r1-q"]],
            ["Desenho o metano: um carbono ligado a quatro hidrogênios. O carbono é mais eletronegativo que o hidrogênio — puxa mais os elétrons. A definição de Nox manda fazer de conta que cada par de elétrons da ligação vai inteiro para o átomo mais eletronegativo. Então os quatro pares vão para o carbono.", ["c3-r1-f"]],
            ["Cada hidrogênio fica como se tivesse perdido o seu elétron: Nox $+1$. E como ninguém criou nem destruiu carga — a molécula é neutra —, a soma de todas essas cargas fictícias tem de dar zero.", ["c3-r1-r"]],
            ["Chamando de $x$ o Nox do carbono: $x$ mais quatro vezes $+1$ igual a zero. Subtraindo $4$ dos dois lados, $x = -4$.", ["c3-r1-d"]],
            ["E uma conferência por outro caminho: o carbono tem quatro elétrons de valência. Na partilha fictícia, ele fica com oito — os quatro pares. Ganhou quatro a mais do que tinha: carga $-4$. Os dois caminhos concordam.", ["c3-r1-c"]],
          ],
          questions: [
            ["Por que a soma dos Nox é zero?", "Porque o Nox é uma carga fictícia obtida redistribuindo elétrons entre os átomos — nenhum elétron sai da molécula. Numa espécie neutra a soma é zero; num íon, é a carga do íon."],
            ["O carbono tem sempre Nox $-4$?", "Não. No $\\ce{CO2}$ ele vale $+4$, porque o oxigênio é mais eletronegativo e fica com os pares. O Nox depende de com quem o átomo está ligado."],
          ],
        }),
      ],
    },
    {
      id: "c4",
      kind: "verification",
      title: "Conferindo os elétrons",
      goal: "Verificar que os elétrons perdidos são iguais aos ganhos.",
      newPage: false,
      board: [
        {
          id: "c4-der",
          type: "derivation",
          layout: "vertical",
          size: "md",
          lines: [
            { latex: "\\text{perdidos: } 1\\ \\text{C} \\times 8\\,e^- = 8\\,e^-", ink: "data", connector: "none", annotation: "" },
            { latex: "\\text{ganhos: } 4\\ \\text{O} \\times 2\\,e^- = 8\\,e^-", ink: "data", connector: "none", annotation: "2 O₂ = 4 átomos de O" },
          ],
        },
        { id: "c4-res", type: "result", label: "Verificação", latex: "8\\,e^- = 8\\,e^-\\ \\checkmark", text: "", ink: "result" },
      ],
      script: [
        { text: "Uma ótima forma de conferir o balanceamento é contar os elétrons: o único carbono perde oito. Do lado do oxigênio, são quatro átomos — vindos das duas moléculas de $\\ce{O2}$ — e cada um ganha dois: oito no total.", elements: ["c4-der"] },
        { text: "Elétrons perdidos iguais aos ganhos: a equação está correta, e o balanceamento por tentativas foi confirmado pela oxirredução.", elements: ["c4-res"] },
      ],
      teacherNotes: "",
      studentQuestions: [],
    },
  ],
};
