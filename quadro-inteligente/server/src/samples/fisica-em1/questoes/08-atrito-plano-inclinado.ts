/**
 * Física · 1º ano EM — Questões da Aula 8: atrito e plano inclinado.
 * ENEM 2013 (Q76), ENEM 2023 (Q114), ENEM 2025 (Q108), ENEM 2012 (Q78), ITA 2017 (Q3 e Q5).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, GRAPH, pad, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_ATRITO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: atrito e plano inclinado",
    statement:
      "Seis questões de provas reais sobre atrito: 1 aquecimento (ENEM 2013), 3 no nível do ENEM (2023, 2025 e 2012) e 2 no nível do ITA (2017).",
    subject: "Física",
    topic: "Atrito e plano inclinado — questões de ENEM e ITA",
    subtopics: ["Sentido do atrito", "Atrito estático máximo", "Atrito cinético constante", "Freios ABS", "Movimento relativo com atrito", "Tração dianteira e traseira"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Determinar o sentido do atrito pela tendência de deslizamento, distinguir atrito estático (até $\\mu_e N$) e cinético ($\\mu_c N$, constante) e aplicá-los com a 2ª lei (BNCC EM13CNT204).",
    prerequisites: ["Aula 8: plano inclinado com atrito", "Aula 7: leis de Newton", "Aula 3: MUV"],
    finalAnswer: "1-C; 2-A (aceleração: $T_1 = 0$, $T_2 = 200\\,\\text{N}$; frenagem: $T_1 = 600\\,\\text{N}$, $T_2 = 0$); 3-C; 4-A; 5-D; 6-B.",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Achar que o atrito sempre se opõe ao movimento do corpo.",
        why: "Generaliza o caso do bloco que desliza sobre o chão parado.",
        correction: "O atrito se opõe ao deslizamento relativo entre as superfícies. No pé que empurra o chão, ou na roda motriz, ele aponta para a frente — é o que move a pessoa e o carro.",
        stepId: "q1b",
      },
      {
        mistake: "Usar $\\mu N$ como valor do atrito estático em qualquer situação.",
        why: "Esquece que $\\mu_e N$ é só o máximo.",
        correction: "O atrito estático vale o necessário para impedir o deslizamento, até $\\mu_e N$. No caminhão, o enunciado diz que a carga está na iminência: só então ele vale o máximo.",
        stepId: "q2b",
      },
      {
        mistake: "Pensar que o atrito cinético muda com a força aplicada ou com a velocidade.",
        why: "Confunde com o estático.",
        correction: "Com o corpo deslizando, $f = \\mu_c N$: depende só da normal e das superfícies.",
        stepId: "q3b",
      },
    ],
    siblingProblem: {
      statement:
        "No caminhão do ENEM 2023, qual a maior aceleração que ele pode ter, ao partir, sem que a carga de 200 kg escorregue se as cordas forem retiradas? ($\\mu_e = 0{,}2$, $g = 10\\,\\text{m/s}^2$)",
      data: ["$m = 200\\,\\text{kg}$", "$\\mu_e = 0{,}2$"],
      hint: "Só o atrito estático acelera a carga junto com o caminhão.",
      answer: "$\\mu_e m g = m a \\Rightarrow a_{\\max} = \\mu_e g = 2\\,\\text{m/s}^2$ — independe da massa. Com 3 m/s², a corda 2 precisa ajudar.",
    },
  },
  steps: [
    abertura("Atrito", [
      ["tranquila", "ENEM 2013", "o atrito que ajuda a subir a rampa"],
      ["enem", "ENEM 2023", "as cordas que prendem a carga"],
      ["enem", "ENEM 2025", "a caixa arrastada na rampa"],
      ["enem", "ENEM 2012", "freios ABS"],
      ["ita", "ITA 2017", "o bloco que escorrega no vagão"],
      ["ita", "ITA 2017", "atrito nas rodas de um carro"],
    ], [
      "Hoje, as questões da Aula 8. O atrito confunde porque às vezes freia e às vezes empurra, e porque o estático muda de valor conforme a necessidade.",
      "Duas perguntas resolvem cada questão: para que lado a superfície tende a escorregar? E está escorregando ou não?",
      "Se escorrega, atrito cinético, constante, $\\mu_c N$. Se não escorrega, atrito estático: o necessário, até $\\mu_e N$.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2013 · questão 76", titulo: "O atrito que ajuda a subir",
      enunciado: [
        "Uma pessoa precisa da força de atrito em seus pés para se deslocar sobre uma superfície. Quem sobe uma rampa reta é auxiliado pela força de atrito que o chão exerce em seus pés.",
        "Em relação ao movimento, qual a direção e o sentido da força de atrito que auxilia a pessoa?",
      ],
      alternativas: ["perpendicular ao plano e no mesmo sentido do movimento", "paralelo ao plano e no sentido contrário ao movimento", "paralelo ao plano e no mesmo sentido do movimento", "horizontal e no mesmo sentido do movimento", "vertical e sentido para cima"],
      leitura: [
        "Aquecimento do ENEM 2013. O próprio enunciado diz que o atrito \"auxilia\" — então ele não pode ser contra o movimento.",
        "Direção: atrito é sempre tangente às superfícies em contato — aqui, paralelo à rampa. Perpendicular é a normal.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{o pé empurra o chão para trás (rampa abaixo)}", "none", "tendência de escorregar"],
          ["\\text{o chão empurra o pé para a frente (rampa acima)}", "implies", "3ª lei"],
          ["\\vec f_{at} \\parallel \\text{plano, no sentido do movimento}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Ao andar, o pé empurra o chão para trás. Sem atrito, ele escorregaria para trás, como no gelo. O atrito impede isso: o chão empurra o pé para a frente, ao longo da rampa. É essa força que faz a pessoa subir.", ["q1-d"]],
      ],
      resposta: { latex: "\\parallel \\text{ ao plano, a favor do movimento}", text: "alternativa C" },
      macete: ["atrito contra o escorregamento", "Pergunte: sem atrito, para onde a superfície escorregaria? O atrito aponta para o lado oposto. No pé que empurra, isso é para a frente."],
      fecho: [
        "Paralelo ao plano e no sentido do movimento: alternativa C.",
        "Macete: o atrito não é \"contra o movimento\"; é contra o escorregamento entre as superfícies. Andar, correr e o carro arrancar dependem dele a favor.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2023 · questão 114", titulo: "As cordas que prendem a carga",
      enunciado: [
        "Uma carga de $M = 200\\,\\text{kg}$ está sobre a carroceria de um caminhão, presa por duas cordas ideais: a corda 1 a liga à parte de trás da carroceria e a corda 2, à parte da frente; ambas começam sem tensão. Ao partir do repouso, o caminhão tem aceleração constante de $3\\,\\text{m/s}^2$; numa frenagem brusca, desaceleração constante de $5\\,\\text{m/s}^2$. Nos dois casos a carga fica na iminência de escorregar. O coeficiente de atrito estático entre a caixa e o piso é $0{,}2$; $g = 10\\,\\text{m/s}^2$.",
        "Quais as tensões nas cordas 1 e 2, em newton, na aceleração e na frenagem?",
      ],
      figura: DIAG("q2-fig", [-0.4, 10.4], [-0.6, 3], [
        { kind: "rect", from: [0, 0.4], to: [7, 0.7], ink: "ink", fill: "none", dashed: false, label: "" },
        { kind: "rect", from: [7.2, 0.4], to: [9.6, 2.6], ink: "ink", fill: "none", dashed: false, label: "cabine" },
        { kind: "body", shape: "block", at: [3.5, 1.3], size: 1.1, ink: "data", label: "200 kg" },
        sg([0.2, 1.3], [2.95, 1.3], "variable", "none", "corda 1"), sg([4.05, 1.3], [6.8, 1.3], "intermediate", "none", "corda 2"),
        vc([7.6, 2.85], [9.6, 2.85], "ink", "movimento"),
      ], "md", "corda 1 presa atrás; corda 2 presa à frente"),
      leitura: [
        "ENEM 2023, com as cordas descritas: na prova, a posição delas aparece na figura. Uma corda só puxa — nunca empurra.",
        "Na partida, a carga tende a ficar para trás; na freada, a ir para a frente. Em cada caso, uma das cordas fica frouxa e a outra ajuda o atrito.",
      ],
      resolucao: [
        DER("q2-d", [
          ["f_{\\max} = \\mu_e M g = 0{,}2 \\times 2\\,000 = 400\\,\\text{N}", "none", "iminência: atrito máximo", "data"],
          ["\\text{partida: tende a ir para trás} \\Rightarrow T_1 = 0;\\; T_2 + 400 = 200 \\times 3 \\Rightarrow T_2 = 200\\,\\text{N}", "none", "atrito e corda 2 para a frente", "intermediate"],
          ["\\text{freada: tende a ir para a frente} \\Rightarrow T_2 = 0;\\; T_1 + 400 = 200 \\times 5 \\Rightarrow T_1 = 600\\,\\text{N}", "none", "atrito e corda 1 para trás", "intermediate"],
        ]),
      ],
      fala: [
        ["Na partida, a carga precisa acelerar a 3 m/s² junto com o caminhão: precisa de 600 newtons para a frente. O atrito dá no máximo 400; a corda da frente, a 2, completa com 200. A corda 1, de trás, fica frouxa. Na freada, a carga precisa de 1 000 newtons para trás: 400 do atrito, agora para trás, e 600 da corda 1. A corda 2 fica frouxa.", ["q2-d"]],
      ],
      resposta: { latex: "\\text{acel.: } T_1 = 0,\\, T_2 = 200;\\;\\; \\text{fren.: } T_1 = 600,\\, T_2 = 0", text: "alternativa A" },
      macete: ["atrito estático muda de sentido", "O mesmo atrito estático aponta para a frente na partida e para trás na freada: ele sempre se opõe à tendência de escorregar. E corda frouxa tem tensão zero."],
      fecho: [
        "Aceleração: $T_1 = 0$ e $T_2 = 200$ N; frenagem: $T_1 = 600$ N e $T_2 = 0$ — alternativa A.",
        "Macete: some o que o atrito estático máximo consegue fazer e deixe a corda completar. E repare que o atrito trocou de sentido entre as duas situações.",
      ],
      notas: "No original, a posição das cordas está na figura; aqui ela foi descrita no texto. Alternativas omitidas; gabarito oficial A.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2025 · questão 108 (adaptada)", titulo: "A caixa arrastada na rampa",
      enunciado: [
        "Um operário precisa levar uma caixa do primeiro para o segundo andar arrastando-a por um plano inclinado. Ele começa com uma força grande, paralela ao deslocamento; depois reduz a força e passa a arrastar a caixa devagar. A caixa permanece em movimento nas junções da rampa com os andares, e a rugosidade das superfícies é a mesma em todo o percurso.",
        "Como se comporta a força de atrito entre a caixa e a rampa enquanto ela sobe o plano inclinado?",
      ],
      alternativas: [
        "cresce enquanto a força do operário é grande e diminui quando ele a reduz",
        "diminui à medida que a caixa sobe",
        "permanece constante em todo o plano inclinado",
        "é nula enquanto a caixa anda devagar",
        "aumenta à medida que a caixa sobe",
      ],
      leitura: [
        "ENEM 2025, adaptado: no original, as alternativas são gráficos da força de atrito. O texto dá muitos detalhes — força grande, força pequena, devagar — para confundir.",
        "A pergunta é só sobre o trecho inclinado, onde a caixa está sempre se movendo. Movendo-se: atrito cinético.",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{caixa deslizando} \\Rightarrow f = \\mu_c N", "none", "atrito cinético"],
          ["N = P\\cos\\theta \\text{ (força do operário paralela à rampa)}", "none", "não muda com a força aplicada"],
          ["\\mu_c \\text{ e } N \\text{ constantes} \\Rightarrow f \\text{ constante}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Enquanto a caixa desliza, o atrito é cinético: $\\mu_c$ vezes a normal. A rugosidade é a mesma, então $\\mu_c$ não muda. A força do operário é paralela à rampa, então não altera a normal, que é $P\\cos\\theta$. O atrito é constante, não importa se o operário puxa forte ou fraco, rápido ou devagar.", ["q3-d"]],
      ],
      resposta: { latex: "f_{at} = \\mu_c P\\cos\\theta = \\text{constante}", text: "alternativa C" },
      macete: ["cinético não liga para a força aplicada", "Se o corpo desliza, o atrito é $\\mu_c N$ e pronto. O que muda com a força do operário é a aceleração, não o atrito. Só uma força com componente perpendicular à superfície mudaria $N$."],
      fecho: [
        "Constante: alternativa C. Puxar mais forte só faz a caixa acelerar mais.",
        "Macete: deslizando, $f = \\mu_c N$. Antes de achar que o atrito mudou, pergunte se a normal mudou.",
      ],
      notas: "Adaptada: no original as alternativas são gráficos da força de atrito ao longo do percurso; a descrição C corresponde ao gabarito oficial (C).",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2012 · questão 78 (adaptada)", titulo: "Freios ABS",
      enunciado: [
        "Os freios ABS impedem o travamento das rodas: quando a roda está prestes a deslizar, o sistema a libera por instantes. Quando as rodas travam, a força de frenagem passa a ser governada pelo atrito cinético.",
        "Como varia a força de atrito entre pneus e pista em função da pressão no pedal, num carro sem ABS e num carro com ABS?",
      ],
      alternativas: [
        "sem ABS: cresce até um máximo e cai para um valor menor e constante; com ABS: cresce e se mantém perto do máximo",
        "sem ABS: cresce sempre; com ABS: é constante",
        "nos dois casos cresce sempre, da mesma forma",
        "sem ABS: cresce e se mantém no máximo; com ABS: cresce até o máximo e cai",
        "nos dois casos é constante",
      ],
      leitura: [
        "ENEM 2012, adaptado: as alternativas originais são pares de gráficos. A chave é a diferença entre atrito estático e cinético.",
        "Enquanto o pneu rola sem escorregar, o contato com o asfalto é estático. Quando a roda trava, o pneu desliza: atrito cinético, que é menor.",
      ],
      resolucao: [
        GRAPH("q4-g", { x: [0, 2], y: [0, 1.2], xLabel: "pressão no pedal", yLabel: "$f_{at}$", aspect: "wide", width: "md",
          fns: [
            { expr: "x", ink: "gray", label: "", domain: [0, 1] },
            { expr: "0.7", ink: "red", label: "sem ABS (travou)", domain: [1, 2] },
            { expr: "0.95", ink: "data", label: "com ABS", domain: [1, 2], dashed: true },
          ] }),
        DER("q4-d", [
          ["\\text{sem travar: } f \\le \\mu_e N \\text{ (cresce com o pedal)}", "none", ""],
          ["\\text{travou: } f = \\mu_c N < \\mu_e N", "none", "cai e fica constante"],
          ["\\text{ABS: evita o travamento} \\Rightarrow f \\approx \\mu_e N", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["No gráfico: enquanto o pneu não desliza, a força de atrito acompanha a pressão no pedal. No limite, ela atinge o máximo estático. Sem ABS, a roda trava, o pneu desliza e o atrito cai para o valor cinético, menor. Com ABS, o sistema solta a roda a cada vez que ela vai travar, e o atrito fica oscilando perto do máximo.", ["q4-g"]],
        ["Em resumo: travar é trocar o estático máximo pelo cinético, que é menor. O ABS mantém o pneu no regime estático.", ["q4-d"]],
      ],
      resposta: { latex: "f_{\\text{ABS}} \\approx \\mu_e N > \\mu_c N", text: "alternativa A" },
      macete: ["μe > μc", "O atrito estático máximo é maior que o cinético. Por isso é mais difícil começar a empurrar um armário do que mantê-lo deslizando — e por isso freiar sem travar as rodas para o carro em menos espaço (e ainda deixa virar o volante)."],
      fecho: [
        "Alternativa A: sem ABS, o atrito sobe, atinge o máximo e despenca para o cinético; com ABS, fica perto do máximo.",
        "Macete: $\\mu_e > \\mu_c$. Roda que rola sem deslizar usa o atrito estático — o maior que existe.",
      ],
      notas: "Adaptada: no original as alternativas são pares de gráficos; a descrição A corresponde ao gabarito oficial (A).",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2017 · 1ª fase · questão 3", titulo: "O bloco que escorrega no vagão",
      enunciado: [
        "Um vagão parte do repouso com aceleração constante $a$. Um pequeno bloco, sobre o piso do vagão, com coeficiente de atrito $\\mu$, escorrega para trás em relação ao vagão.",
        "Quando o bloco tiver se deslocado $L$ em relação ao vagão, qual será o módulo de sua velocidade em relação a um referencial externo (o solo)?",
      ],
      alternativas: ["$\\sqrt{\\dfrac{gL}{a - \\mu g}}$", "$\\sqrt{\\dfrac{gL}{a + \\mu g}}$", "$\\sqrt{\\dfrac{\\mu g L}{a - \\mu g}}$", "$\\mu g\\sqrt{\\dfrac{2L}{a - \\mu g}}$", "$\\mu g\\sqrt{\\dfrac{2L}{a + \\mu g}}$"],
      leitura: [
        "ITA 2017. O bloco escorrega para trás em relação ao vagão, mas em relação ao solo ele anda para a frente — mais devagar que o vagão.",
        "Quem empurra o bloco para a frente? Só o atrito: o piso desliza para a frente por baixo dele e o arrasta.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{solo: } \\mu m g = m\\,a_b \\Rightarrow a_b = \\mu g \\text{ (para a frente)}", "none", "atrito cinético, a favor"],
          ["\\text{relativa: } a_{\\text{rel}} = a - \\mu g \\text{ (para trás)}", "none", "o vagão acelera mais"],
          ["L = \\dfrac{(a - \\mu g)\\,t^2}{2} \\Rightarrow t = \\sqrt{\\dfrac{2L}{a - \\mu g}}", "implies", "MUV relativo, do repouso"],
          ["v_b = \\mu g\\,t = \\mu g\\sqrt{\\dfrac{2L}{a - \\mu g}}", "therefore", "em relação ao solo", "intermediate"],
        ]),
      ],
      fala: [
        ["O piso escorrega para a frente sob o bloco; o atrito cinético no bloco aponta para a frente e vale $\\mu mg$: em relação ao solo, o bloco acelera a $\\mu g$. O vagão acelera a $a$, maior: em relação ao vagão, o bloco recua com aceleração $a - \\mu g$. O tempo para recuar $L$ sai do MUV relativo. E a velocidade do bloco no solo é $\\mu g$ vezes esse tempo.", ["q5-d"]],
      ],
      resposta: { latex: "v = \\mu g\\sqrt{\\dfrac{2L}{a - \\mu g}}", text: "alternativa D" },
      macete: ["dois referenciais, um tempo", "Use o referencial do vagão para achar o tempo (a distância $L$ é relativa) e o do solo para achar a velocidade pedida. O tempo é o mesmo nos dois."],
      fecho: [
        "Alternativa D. Repare que a fórmula só faz sentido se $a > \\mu g$ — exatamente a condição para o bloco escorregar.",
        "Macete: o atrito no bloco aponta para onde o piso vai, não para trás. E o tempo é a ponte entre os dois referenciais.",
      ],
      duvidas: [["E se a < μg?", "O atrito estático daria conta de acelerar o bloco junto com o vagão: ele não escorregaria e não haveria $L$."]],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2017 · 1ª fase · questão 5", titulo: "Atrito nas rodas do carro",
      enunciado: [
        "Um carro com tração dianteira (o motor gira só as rodas da frente) acelera para a frente numa pista horizontal.",
        "Quais os sentidos das forças de atrito que a pista exerce nas rodas dianteiras e nas traseiras, respectivamente?",
      ],
      alternativas: ["para a frente e para a frente", "para a frente e para trás", "para trás e para a frente", "para trás e para trás", "para a frente e as traseiras não sofrem atrito"],
      figura: DIAG("q6-fig", [-0.6, 7.4], [-1, 2.6], [
        sg([-0.4, -0.5], [7.2, -0.5], "ink"),
        { kind: "rect", from: [0.4, 0.6], to: [6.4, 1.8], ink: "ink", fill: "none", dashed: false, label: "" },
        { kind: "circle", center: [1.4, 0.1], radius: 0.55, ink: "gray", fill: "none", dashed: false, label: "traseira" },
        { kind: "circle", center: [5.4, 0.1], radius: 0.55, ink: "data", fill: "none", dashed: false, label: "motriz" },
        vc([5.4, -0.5], [6.6, -0.5], "intermediate", "$f$"), vc([1.4, -0.5], [0.6, -0.5], "red", "$f$"),
        vc([4, 2.2], [6.2, 2.2], "ink", "$\\vec a$"),
      ], "md", "rodas da frente motrizes"),
      leitura: [
        "ITA 2017. As rodas da frente são empurradas a girar pelo motor; as de trás só são arrastadas pelo carro.",
        "Faça a pergunta de sempre para cada par de rodas: se a pista fosse gelo, para onde o pneu escorregaria no ponto de contato?",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{dianteira: o motor gira a roda; no gelo, patinaria para trás}", "none", "como o pé que empurra"],
          ["\\Rightarrow f_{\\text{diant}} \\text{ para a frente: é a força que acelera o carro}", "implies", "", "intermediate"],
          ["\\text{traseira: arrastada; o atrito precisa acelerar sua rotação}", "none", "a roda livre \"resiste\" a girar mais rápido"],
          ["\\Rightarrow f_{\\text{tras}} \\text{ para trás}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Roda da frente: o motor a faz girar; no gelo, ela patinaria, com o ponto de contato escorregando para trás. O atrito impede, apontando para a frente — e é essa a força que acelera o carro. Roda de trás: ninguém a gira; o carro a empurra pelo eixo. Para ela girar cada vez mais rápido, acompanhando o carro, o chão precisa \"segurá-la\" embaixo: atrito para trás.", ["q6-d"]],
      ],
      resposta: { latex: "\\text{dianteiras: } \\to \\quad \\text{traseiras: } \\leftarrow", text: "alternativa B" },
      macete: ["roda motriz × roda livre", "Roda motriz acelerando: atrito a favor do movimento (é o \"pé\" do carro). Roda livre: atrito contra, o pouco necessário para fazê-la girar mais rápido. Freando, as duas recebem atrito para trás."],
      fecho: [
        "Para a frente nas dianteiras e para trás nas traseiras: alternativa B.",
        "Macete: roda motriz é como o pé que empurra o chão — atrito para a frente. Roda livre só é arrastada — atrito para trás.",
      ],
      notas: "O atrito nas rodas livres é pequeno (só o necessário para aumentar a rotação delas); o resultado do conjunto é para a frente.",
      pads: [
        pad("q6-r1", "Por que o atrito na roda livre aponta para trás?", "A justificativa usa rotação, que vai além da Aula 8; aqui ela é apresentada de forma intuitiva.", {
          anchor: "q6-d",
          elements: [
            T("q6-r1-q", "Queremos mostrar: numa roda livre puxada pelo eixo com aceleração para a frente, o atrito do chão aponta para trás."),
            DER("q6-r1-d", [
              ["\\text{rolar sem escorregar: } v_{\\text{eixo}} = \\omega R", "none", "Aula 6"],
              ["\\text{o eixo acelera} \\Rightarrow \\omega \\text{ precisa crescer}", "implies", ""],
              ["\\text{a única força fora do eixo é o atrito no chão: para girar mais rápido (sentido horário), ele aponta para trás}", "implies", ""],
              ["\\text{sem atrito (gelo): a roda deslizaria sem girar mais rápido}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Pense na roda de trás sendo puxada pelo eixo.", ["q6-r1-q"]],
            ["Para rolar sem escorregar, a rotação tem de acompanhar a velocidade do eixo. Se o eixo acelera, a roda precisa girar cada vez mais rápido, e quem dá esse \"giro\" é o chão: puxando a parte de baixo da roda para trás, ele a faz girar para a frente. No gelo, a roda só seria arrastada, deslizando.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "o atrito se opõe ao escorregamento, não ao movimento",
      "estático: o necessário, até $\\mu_e N$; cinético: $\\mu_c N$, constante",
      "iminência de escorregar = atrito estático máximo",
      "$\\mu_e > \\mu_c$: travar a roda diminui o atrito (ABS)",
      "atrito no corpo aponta para onde a superfície de baixo se move em relação a ele",
      "roda motriz: atrito para a frente; roda livre: para trás",
    ], [
      "Juntando: o sentido do atrito saiu sempre da mesma pergunta — para onde a superfície escorregaria sem ele?",
      "E o valor saiu da outra: está escorregando (cinético, constante) ou não (estático, o necessário)?",
    ]),
  ],
  simulator: {
    kind: "incline",
    title: "O bloco na rampa",
    goal: "Ver quando o bloco desliza e como o atrito cinético depende só da normal.",
    params: [{ key: "ang", value: 30 }, { key: "m", value: 2 }, { key: "mu", value: 0.2 }, { key: "g", value: 10 }],
    experiments: [
      { id: "e1", title: "Desliza", instruction: "Rampa de 30° com μ = 0,2.", params: [{ key: "ang", value: 30 }, { key: "m", value: 2 }, { key: "mu", value: 0.2 }, { key: "g", value: 10 }], question: "O bloco desliza? Com que aceleração?", answer: "Sim, porque tg 30° ≈ 0,58 > 0,2. a = g(sen 30° − 0,2 cos 30°) ≈ 10(0,5 − 0,17) ≈ 3,3 m/s²." },
      { id: "e2", title: "Dobrando a massa", instruction: "Mesma rampa, bloco de 4 kg.", params: [{ key: "ang", value: 30 }, { key: "m", value: 4 }, { key: "mu", value: 0.2 }, { key: "g", value: 10 }], question: "A aceleração muda?", answer: "Não: o atrito dobra, mas o peso também. a = g(sen θ − μ cos θ) não depende da massa." },
      { id: "e3", title: "Não desliza", instruction: "Mesma rampa com μ = 0,6.", params: [{ key: "ang", value: 30 }, { key: "m", value: 2 }, { key: "mu", value: 0.6 }, { key: "g", value: 10 }], question: "Quanto vale o atrito agora?", answer: "O bloco fica parado (tg 30° < 0,6) e o atrito estático vale só o necessário: P sen 30° = 10 N, menos que o máximo μN ≈ 10,4 N." },
    ],
    studentQuestions: [{ question: "Por que o bloco fica parado se μN é maior que a componente do peso?", answer: "Porque o atrito estático não precisa usar todo o seu máximo: ele vale exatamente o necessário para equilibrar." }],
  },
};
