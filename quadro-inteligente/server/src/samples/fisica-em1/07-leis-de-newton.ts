/**
 * Física · 1º ano EM — Aula 8: as três leis de Newton.
 * Inércia, princípio fundamental da dinâmica, ação e reação,
 * diagramas de corpo livre e sistemas de blocos em contato.
 * BNCC: EM13CNT204 e EM13CNT101 (interações e previsão de movimentos).
 */
import type { LessonContentInput } from "@qi/shared";
import { ang, ball, DER, DIAG, EQ, ground, lbl, LIST, NOTE, pad, rect, RES, ROW, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_NEWTON: LessonContentInput = {
  plan: {
    title: "As três leis de Newton em ação",
    statement:
      "Dois blocos, A ($3{,}0\\,\\text{kg}$) e B ($2{,}0\\,\\text{kg}$), estão encostados um no outro sobre uma superfície horizontal sem atrito. Uma força horizontal constante de $20\\,\\text{N}$ é aplicada em A, que empurra B. (a) Qual é a aceleração do conjunto? (b) Qual é a intensidade da força que A exerce em B? E da força que B exerce em A?",
    subject: "Física",
    topic: "Dinâmica — leis de Newton e blocos em contato",
    subtopics: ["Força e interação", "1ª lei: inércia", "2ª lei: F = ma", "3ª lei: ação e reação", "Diagrama de corpo livre", "Forças internas e externas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Compreender as três leis de Newton com suas bases experimentais e aplicá-las, por meio de diagramas de corpo livre, a um sistema de blocos em contato (BNCC EM13CNT204).",
    prerequisites: ["Vetores", "MUV e aceleração", "Massa × peso (noção)"],
    finalAnswer: "(a) $a = 4{,}0\\,\\text{m/s}^2$. (b) $F_{AB} = 8{,}0\\,\\text{N}$ (para a frente, em B) e $F_{BA} = 8{,}0\\,\\text{N}$ (para trás, em A).",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que é preciso uma força resultante para manter um corpo em movimento com velocidade constante.",
        why: "No cotidiano o atrito sempre freia, e parece que o movimento \"acaba\" sem força.",
        correction: "1ª lei: sem força resultante, o corpo mantém a velocidade (inclusive em movimento). A força é necessária para MUDAR a velocidade.",
        stepId: "s2",
      },
      {
        mistake: "Dizer que ação e reação se anulam e, por isso, nada se move.",
        why: "Duas forças iguais e opostas parecem \"se cancelar\".",
        correction: "O par ação–reação age em corpos DIFERENTES ($F_{AB}$ em B e $F_{BA}$ em A); só forças no mesmo corpo se somam na resultante desse corpo.",
        stepId: "s4",
      },
      {
        mistake: "Afirmar que A empurra B com os mesmos $20\\,\\text{N}$ aplicados em A.",
        why: "Imagina-se que a força \"se transmite inteira\".",
        correction: "B só precisa da força que lhe dá $4\\,\\text{m/s}^2$: $F_{AB} = m_B\\,a = 8\\,\\text{N}$. O restante ($12\\,\\text{N}$) acelera o próprio A.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Os mesmos blocos A ($3{,}0\\,\\text{kg}$) e B ($2{,}0\\,\\text{kg}$), sem atrito, agora são empurrados pelo lado de B: a força de $20\\,\\text{N}$ é aplicada em B, que empurra A. Qual é a aceleração e qual é a força de contato entre os blocos?",
      data: ["$m_A = 3{,}0\\,\\text{kg}$", "$m_B = 2{,}0\\,\\text{kg}$", "$F = 20\\,\\text{N}$ aplicada em B"],
      hint: "A aceleração do conjunto não muda; isole agora o bloco que é empurrado.",
      answer: "$a = 20/5 = 4{,}0\\,\\text{m/s}^2$; força de contato $= m_A\\,a = 12\\,\\text{N}$ (maior que antes, porque agora o bloco empurrado é o mais pesado).",
    },
  },
  steps: [
    step("s1", "introduction", "Força: a causa das mudanças de movimento", "Apresentar o problema e o conceito de força.", [
      T("s1-t", "Leis de Newton", "title"),
      DIAG("s1-fig", [-2.4, 7.4], [-0.9, 2.9], [
        ground([-2.2, 0], [7.2, 0], "below"),
        rect([0.8, 0], [3.2, 2.0], "data", "none", "$A$ · $3\\,\\text{kg}$"),
        rect([3.2, 0], [5.0, 1.5], "variable", "none", "$B$ · $2\\,\\text{kg}$"),
        vc([-2.0, 1.0], [0.8, 1.0], "red", "$F = 20\\,\\text{N}$"),
        lbl([6.3, 1.2], "sem atrito", "gray", "center", "sm"),
      ], "lg", "A empurra B; o chão é liso"),
      NOTE("s1-def", "definition", "Força", "Interação entre dois corpos, capaz de alterar a velocidade (acelerar) ou deformar. Grandeza vetorial; unidade: newton (N)."),
    ], [
      ["Até agora descrevemos movimentos: posição, velocidade, aceleração. Hoje vamos perguntar POR QUE os corpos aceleram. A resposta são as forças — e as três leis de Newton dizem como elas funcionam.", ["s1-t"]],
      ["O problema: dois blocos encostados num chão liso. Uma força de $20$ newtons empurra o bloco A, que por sua vez empurra o B. Queremos a aceleração e a força que um bloco faz no outro.", ["s1-fig"]],
      ["Força é sempre uma interação entre dois corpos — alguém empurra, puxa ou atrai alguém. É um vetor, e a unidade é o newton.", ["s1-def"]],
    ]),
    step("s2", "concepts", "1ª lei: inércia", "Entender que sem força resultante a velocidade não muda.", [
      NOTE("s2-l1", "remember", "1ª lei de Newton (inércia)", "Se a força resultante sobre um corpo é nula, ele permanece em repouso ou em movimento retilíneo uniforme."),
      LIST("s2-ex", ["ônibus freia → o passageiro continua indo para a frente", "toalha puxada rápido → a louça fica na mesa", "nave no espaço com motores desligados → segue em linha reta"], "arrow", "ink"),
    ], [
      ["A primeira lei diz que todo corpo tende a manter o que já está fazendo. Parado, fica parado. Andando em linha reta com velocidade constante, continua assim — a menos que uma força resultante o obrigue a mudar.", ["s2-l1"]],
      ["Você sente isso no ônibus: quando ele freia, ninguém empurra você para a frente — o seu corpo simplesmente continua com a velocidade que tinha. A mesma ideia explica o truque da toalha e a nave que segue sem motor.", ["s2-ex"]],
    ], {
      notes: "Desfaça a ideia aristotélica de que \"o movimento precisa de força para continuar\".",
      pads: [
        pad("s2-r1", "Como se descobriu a inércia, se na Terra tudo para sozinho?", "A 1ª lei contraria a experiência diária; o rascunho mostra o raciocínio de Galileu com rampas.", {
          anchor: "s2-l1",
          elements: [
            T("s2-r1-q", "Queremos mostrar: sem atrito, um corpo em movimento não pararia nunca."),
            DIAG("s2-r1-f", [-0.4, 11.4], [-0.6, 3.0], [
              sg([0, 2.4], [2, 0], "ink"),
              sg([2, 0], [4.0, 2.4], "ink"),
              sg([2, 0], [7.0, 2.4], "gray", "none", "", true),
              sg([2, 0], [11.0, 0], "data", "end", "nunca para?", false),
              ball([0.25, 2.25], 0.18, "variable"),
              lbl([4.0, 2.6], "1", "ink", "above", "sm"),
              lbl([7.0, 2.6], "2", "gray", "above", "sm"),
              sg([-0.3, 2.4], [8, 2.4], "gray", "none", "", true, "thin"),
            ], "lg", "a bola sobe até a altura de onde saiu, qualquer que seja a rampa"),
            LIST("s2-r1-l", [
              "rampa 1 (íngreme): sobe até quase a mesma altura, em pouco caminho",
              "rampa 2 (suave): mesma altura, caminho mais longo",
              "rampa horizontal: nunca alcança a altura → segue para sempre",
            ], "number", "ink"),
            T("s2-r1-c", "Quanto mais lisas as superfícies, mais perto da altura inicial a bola chega — o que mostra que é o atrito que a faz parar ✓", "note", "intermediate"),
          ],
          say: [
            ["Aristóteles ensinava que, sem força, o movimento acaba. Faz sentido no dia a dia: uma bola chutada acaba parando. Galileu mostrou que o culpado é o atrito, não a falta de força.", ["s2-r1-q"]],
            ["O experimento: uma bola desce uma rampa e sobe em outra. Com superfícies bem lisas, ela sobe quase até a altura de onde partiu. Se a segunda rampa for mais suave, ela continua subindo até a mesma altura — só que percorre um caminho maior.", ["s2-r1-f"]],
            ["Agora o salto genial: e se a segunda rampa for horizontal? A bola nunca chega à altura de partida... então nunca para. Sem atrito, seguiria para sempre em linha reta e com velocidade constante. Essa é a lei da inércia.", ["s2-r1-l"]],
            ["E a parte experimental confirma: quanto mais polidas as rampas, mais perto da altura inicial a bola chega. A perda vem do atrito.", ["s2-r1-c"]],
          ],
          questions: [["Então por que o carro precisa do motor ligado para andar em velocidade constante?", "Porque o atrito e a resistência do ar o freiam. O motor só compensa essas forças: a resultante fica nula, e a velocidade não muda — exatamente a 1ª lei."]],
        }),
      ],
    }),
    step("s3", "concepts", "2ª lei: força resultante e aceleração", "Relacionar força, massa e aceleração.", [
      EQ("s3-eq", "\\vec F_R = m\\,\\vec a", "result", "xl"),
      LIST("s3-l", [
        "$\\vec F_R$: soma vetorial de todas as forças NO corpo",
        "$m$: massa (inércia) — quanto maior, mais difícil acelerar",
        "$1\\,\\text{N} = 1\\,\\text{kg}\\cdot\\text{m/s}^2$",
      ], "arrow", "ink"),
    ], [
      ["A segunda lei diz quanto um corpo acelera: a força resultante é igual à massa vezes a aceleração. E a aceleração tem a mesma direção e sentido da força resultante.", ["s3-eq"]],
      ["Três detalhes. A força que entra é a resultante — a soma de todas as forças que agem no corpo. A massa mede a inércia: o quanto o corpo resiste a mudar de velocidade. E a unidade newton é definida por essa lei: um newton acelera um quilograma a um metro por segundo ao quadrado.", ["s3-l"]],
    ], {
      pads: [
        pad("s3-r1", "Por que $F = m\\,a$ — e não $F = m\\,v$?", "A 2ª lei é apresentada como fórmula; o rascunho mostra a evidência experimental.", {
          anchor: "s3-eq",
          elements: [
            T("s3-r1-q", "Queremos mostrar: a aceleração é proporcional à força e inversamente proporcional à massa."),
            TAB("s3-r1-t", ["massa (kg)", "força (N)", "aceleração medida (m/s²)", "$F/(m\\,a)$"], [
              ["$1$", "$1$", "$1$", "$1$"],
              ["$1$", "$2$", "$2$", "$1$"],
              ["$1$", "$4$", "$4$", "$1$"],
              ["$2$", "$4$", "$2$", "$1$"],
              ["$4$", "$4$", "$1$", "$1$"],
            ], "carrinho num trilho de ar (sem atrito)", -1),
            DER("s3-r1-d", [
              ["a \\propto F \\quad\\text{e}\\quad a \\propto \\dfrac{1}{m}", "none", "dobrar $F$ dobra $a$; dobrar $m$ divide $a$ por $2$"],
              ["a = k\\,\\dfrac{F}{m}", "implies", "as duas proporções juntas"],
              ["k = 1 \\text{ (definição do newton)} \\Rightarrow F = m\\,a", "implies", "", "result"],
            ]),
            T("s3-r1-c", "E não é $F = mv$: um corpo a $100\\,\\text{km/h}$ constantes, sem atrito, não precisa de força nenhuma (1ª lei). A força muda a velocidade — causa aceleração.", "note", "red"),
          ],
          say: [
            ["Essa lei veio de medidas. Num trilho de ar, sem atrito, puxamos um carrinho com forças conhecidas e medimos a aceleração.", ["s3-r1-q"]],
            ["Com um quilograma: força $1$, aceleração $1$; força $2$, aceleração $2$; força $4$, aceleração $4$. Dobrou a força, dobrou a aceleração. Agora mantenho a força em $4$ newtons e aumento a massa: com $2$ quilos a aceleração cai para $2$; com $4$, para $1$. Dobrou a massa, a aceleração caiu pela metade. E repare na última coluna: força dividida por massa vezes aceleração dá sempre $1$.", ["s3-r1-t"]],
            ["Juntando: a aceleração é proporcional à força e inversamente proporcional à massa, $a = kF/m$. O newton foi definido justamente para que essa constante seja $1$. Daí, $F = ma$.", ["s3-r1-d"]],
            ["E por que não força igual a massa vezes velocidade? Porque um corpo pode ter velocidade enorme sem força nenhuma, como na primeira lei. A força não sustenta a velocidade — ela a muda.", ["s3-r1-c"]],
          ],
          questions: [["Massa e peso são a mesma coisa?", "Não. Massa ($\\text{kg}$) mede a inércia e é a mesma em qualquer lugar; peso ($\\text{N}$) é a força gravitacional, $P = mg$, e muda de planeta para planeta."]],
        }),
      ],
    }),
    step("s4", "concepts", "3ª lei: ação e reação", "Identificar pares de forças e desenhar diagramas de corpo livre.", [
      NOTE("s4-l3", "remember", "3ª lei de Newton (ação e reação)", "Se A exerce uma força em B, então B exerce em A uma força de mesma intensidade, mesma direção e sentido oposto: $\\vec F_{BA} = -\\vec F_{AB}$. Elas agem em corpos diferentes."),
      DIAG("s4-fbd", [-2.6, 9.4], [-1.9, 3.3], [
        rect([0, 0], [2.4, 2.0], "data", "none", "$A$"),
        vc([-2.3, 1.0], [0, 1.0], "red", "$F$"),
        vc([3.4, 1.0], [2.4, 1.0], "intermediate", "$F_{BA}$"),
        vc([1.2, 0], [1.2, -1.5], "gray", "$P_A$"),
        vc([1.2, 2.0], [1.2, 3.1], "gray", "$N_A$"),
        rect([6.0, 0.25], [7.8, 1.75], "variable", "none", "$B$"),
        vc([5.0, 1.0], [6.0, 1.0], "intermediate", "$F_{AB}$"),
        vc([6.9, 0.25], [6.9, -1.0], "gray", "$P_B$"),
        vc([6.9, 1.75], [6.9, 2.8], "gray", "$N_B$"),
      ], "lg", "diagramas de corpo livre: cada bloco separado, com as forças que AGEM NELE"),
      T("s4-n", "Na vertical, $N$ e $P$ se equilibram em cada bloco (não há aceleração vertical).", "note"),
    ], [
      ["A terceira lei: forças sempre aparecem aos pares. Se A empurra B, B empurra A de volta, com a mesma intensidade e sentido oposto. E o detalhe que decide as provas: cada força do par age num corpo diferente.", ["s4-l3"]],
      ["Para enxergar isso, separo os blocos e desenho em cada um só as forças que agem nele — é o diagrama de corpo livre. Em A: a força $F$ de $20\\,\\text{N}$ para a frente e a força $F_{BA}$, de B em A, para trás. Em B: só $F_{AB}$, de A em B, para a frente. $F_{AB}$ e $F_{BA}$ são o par ação–reação: iguais em módulo, opostas — mas uma está em B e a outra em A, então não se cancelam.", ["s4-fbd"]],
      ["Na vertical, em cada bloco o peso é equilibrado pela força normal do chão, porque nenhum bloco acelera para cima ou para baixo.", ["s4-n"]],
    ], {
      newPage: true,
      questions: [
        ["Peso e normal são um par ação–reação?", "Não. Os dois agem no mesmo bloco. A reação do peso (a Terra puxa o bloco) é o bloco puxando a Terra; a reação da normal (o chão empurra o bloco) é o bloco empurrando o chão."],
      ],
    }),
    step("s5", "solution", "Item (a): a aceleração do conjunto", "Aplicar a 2ª lei ao sistema A + B.", [
      T("s5-s", "(a) Sistema A + B", "subtitle"),
      DER("s5-d", [
        ["F = (m_A + m_B)\\,a", "none", "forças internas se cancelam no sistema"],
        ["20 = (3{,}0 + 2{,}0)\\,a", "implies", "", "data"],
        ["a = \\dfrac{20}{5{,}0} = 4{,}0\\,\\text{m/s}^2", "implies", "", "intermediate"],
      ]),
      RES("s5-r", "Item (a)", "a = 4{,}0\\,\\text{m/s}^2"),
    ], [
      ["Item (a). Os blocos andam juntos, com a mesma aceleração. Então posso olhar para os dois como um único corpo de $5$ quilos. A única força horizontal externa é a de $20$ newtons; as forças entre os blocos são internas e se cancelam no conjunto.", ["s5-s"]],
      ["Segunda lei: $20 = 5a$, logo a aceleração é de $4$ metros por segundo ao quadrado.", ["s5-d"]],
      ["Resposta do item (a).", ["s5-r"]],
    ], {
      pads: [
        pad("s5-r1", "Por que posso tratar A e B como um bloco só?", "A etapa afirma que as forças internas se cancelam; o rascunho demonstra a partir das equações de cada bloco.", {
          anchor: "s5-d",
          elements: [
            T("s5-r1-q", "Queremos mostrar: somando as equações de A e B, as forças de contato desaparecem."),
            DER("s5-r1-d", [
              ["\\text{A:}\\quad F - F_{BA} = m_A\\,a", "none", "resultante em A (diagrama de corpo livre)"],
              ["\\text{B:}\\quad F_{AB} = m_B\\,a", "none", "resultante em B"],
              ["F - F_{BA} + F_{AB} = (m_A + m_B)\\,a", "implies", "somei as duas equações"],
              ["F_{AB} = F_{BA} \\Rightarrow F = (m_A + m_B)\\,a", "implies", "3ª lei: o par se cancela", "result"],
            ]),
            T("s5-r1-c", "Vale para qualquer sistema: as forças internas aparecem aos pares (3ª lei) e somem na soma; só as externas aceleram o conjunto.", "note", "intermediate"),
          ],
          say: [
            ["Tratar os dois como um bloco só é um atalho. Vamos provar que ele é legítimo.", ["s5-r1-q"]],
            ["Escrevo a segunda lei para cada bloco, usando os diagramas de corpo livre. Em A, a resultante é $F$ menos $F_{BA}$. Em B, é só $F_{AB}$. Os dois têm a mesma aceleração, porque andam juntos. Somando as equações, à direita aparece a massa total vezes $a$. À esquerda, sobra $F - F_{BA} + F_{AB}$. Mas a terceira lei garante que $F_{AB}$ e $F_{BA}$ têm a mesma intensidade: um cancela o outro. Sobra $F = (m_A + m_B)a$ — exatamente a equação do \"bloco único\".", ["s5-r1-d"]],
            ["Isso vale sempre: forças internas vêm em pares de ação e reação e se anulam na soma. Só as forças externas aceleram o sistema como um todo.", ["s5-r1-c"]],
          ],
          questions: [["E se os blocos tivessem acelerações diferentes?", "Então não poderíamos somar com um único $a$; seria preciso resolver um sistema de equações, uma por bloco. O atalho só vale quando eles se movem juntos."]],
        }),
      ],
    }),
    step("s6", "solution", "Item (b): a força de contato", "Isolar B para achar a força entre os blocos e conferir em A.", [
      T("s6-s", "(b) Isolando o bloco B", "subtitle"),
      DER("s6-d", [
        ["F_{AB} = m_B\\,a = 2{,}0 \\cdot 4{,}0", "none", "única força horizontal em B"],
        ["F_{AB} = 8{,}0\\,\\text{N}", "implies", "", "intermediate"],
      ]),
      DER("s6-c", [
        ["\\text{em A: } F - F_{BA} = 20 - 8{,}0 = 12\\,\\text{N}", "none", "resultante em A", "data"],
        ["m_A\\,a = 3{,}0 \\cdot 4{,}0 = 12\\,\\text{N} \\;\\checkmark", "none", "confere com a 2ª lei", "intermediate"],
      ]),
      RES("s6-r", "Item (b)", "F_{AB} = F_{BA} = 8{,}0\\,\\text{N} \\quad(\\text{sentidos opostos})"),
    ], [
      ["Item (b). Para descobrir quanto A empurra B, olho só para B. A única força horizontal nele é $F_{AB}$, e ela tem de dar a B a aceleração de $4\\,\\text{m/s}^2$.", ["s6-s"]],
      ["$F_{AB} = m_B a = 2 \\cdot 4 = 8$ newtons. Não são os $20$! B só precisa de $8$ newtons para acompanhar.", ["s6-d"]],
      ["Confiro no bloco A: ele recebe $20$ para a frente e, pela terceira lei, $8$ para trás, de B. Resultante: $12$ newtons. E $m_A a = 3 \\cdot 4 = 12$. Fecha.", ["s6-c"]],
      ["Resposta: A empurra B com $8$ newtons, e B empurra A com $8$ newtons no sentido oposto.", ["s6-r"]],
    ]),
    step("s7", "conclusion", "O que as três leis nos dizem", "Sintetizar e explorar uma variação do problema.", [
      TAB("s7-t", ["lei", "ideia central", "neste problema"], [
        ["1ª (inércia)", "sem resultante, $\\vec v$ constante", "na vertical: $N = P$, sem aceleração"],
        ["2ª ($F_R = ma$)", "resultante causa aceleração", "$20 = 5a \\Rightarrow a = 4\\,\\text{m/s}^2$"],
        ["3ª (ação e reação)", "pares iguais e opostos, em corpos diferentes", "$F_{AB} = F_{BA} = 8\\,\\text{N}$"],
      ]),
      NOTE("s7-n", "tip", "E se empurrássemos por B?", "A aceleração seria a mesma ($4\\,\\text{m/s}^2$), mas a força de contato seria $m_A\\,a = 12\\,\\text{N}$: ela depende de QUEM está sendo empurrado."),
    ], [
      ["As três leis trabalharam juntas: a primeira explica o equilíbrio vertical; a segunda deu a aceleração; a terceira ligou as forças entre os blocos.", ["s7-t"]],
      ["Uma variação para pensar: se a força de $20$ newtons fosse aplicada do outro lado, em B, a aceleração seria a mesma. Mas agora B empurraria A, que tem $3$ quilos: a força de contato seria $12$ newtons. A força de contato depende de quanta massa precisa ser arrastada.", ["s7-n"]],
    ], { newPage: true }),
  ],
};
