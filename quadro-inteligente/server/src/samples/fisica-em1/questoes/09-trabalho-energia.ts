/**
 * Física · 1º ano EM — Questões da Aula 12: trabalho, energia cinética e potência.
 * ENEM 2015 (Q64 e Q49), ENEM 2016 (Q47), ENEM 2026 (Q119), ITA 2021 (Q2) e ITA 2026 (Q15).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, pad, T } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_TRABALHO: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: trabalho, energia cinética e potência",
    statement:
      "Seis questões de provas reais sobre trabalho, potência e rendimento: 1 aquecimento (ENEM 2015), 3 no nível do ENEM (2015, 2016 e 2026) e 2 no nível do ITA (2021 e 2026).",
    subject: "Física",
    topic: "Trabalho, energia e potência — questões de ENEM e ITA",
    subtopics: ["Teorema da energia cinética", "Potência e rendimento", "Potência de uma usina hidrelétrica", "Energia = potência × tempo", "Trabalho de forças dissipativas"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Usar $W = \\Delta E_c$, $P = E/\\Delta t$ e o rendimento $\\eta = P_{\\text{útil}}/P_{\\text{total}}$ em situações reais, e calcular a energia dissipada por forças de módulo constante (BNCC EM13CNT101 e EM13CNT106).",
    prerequisites: ["Aula 12: trabalho, energia cinética e potência", "Aula 3: MUV"],
    finalAnswer: "1-B ($6{,}5 \\times 10^{3}\\,\\text{J}$); 2-D (33 s); 3-C (116,96 MW); 4-D (3,0%); 5-D ($5{,}3 \\times 10^{2}\\,\\text{N}$); 6-D (37,5 m; 355 J).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Esquecer o $\\tfrac{1}{2}$ da energia cinética e marcar $1{,}3 \\times 10^{4}\\,\\text{J}$ para o Bolt.",
        why: "Escreve $mv^2$ em vez de $mv^2/2$.",
        correction: "$E_c = \\tfrac{1}{2}mv^2$; a alternativa com o dobro é a armadilha para quem esquece o meio.",
        stepId: "q1b",
      },
      {
        mistake: "Usar a potência total do painel, e não a útil, no carro solar.",
        why: "Ignora o rendimento.",
        correction: "Só 30% da potência que chega vira energia cinética: $P_{\\text{útil}} = 0{,}30 \\times 9\\,000 = 2\\,700\\,\\text{W}$.",
        stepId: "q2b",
      },
      {
        mistake: "Confundir potência instalada (MW) com energia (MWh).",
        why: "Potência é energia por tempo; energia é potência vezes tempo.",
        correction: "Em Itaipu tudo é potência: compara-se a potência que a água fornece por unidade com a potência elétrica que ela entrega.",
        stepId: "q3b",
      },
    ],
    siblingProblem: {
      statement:
        "(Baseada no ENEM 2015) Se o painel do carro solar tivesse rendimento de 20% em vez de 30%, quanto tempo o carro de 200 kg levaria para ir do repouso a 108 km/h? E até 54 km/h, com os 30% originais?",
      data: ["$1\\,000\\,\\text{W/m}^2$, $9{,}0\\,\\text{m}^2$", "$m = 200\\,\\text{kg}$"],
      hint: "$t = E_c/P_{\\text{útil}}$.",
      answer: "Com 20%: $P = 1\\,800\\,\\text{W}$, $t = 90\\,000/1\\,800 = 50\\,\\text{s}$. Até 54 km/h (15 m/s) com 30%: $E_c = 22\\,500\\,\\text{J}$, $t \\approx 8{,}3\\,\\text{s}$ — a metade da velocidade em um quarto do tempo.",
    },
  },
  steps: [
    abertura("Trabalho e potência", [
      ["tranquila", "ENEM 2015", "o trabalho na largada do Bolt"],
      ["enem", "ENEM 2015", "o carro solar"],
      ["enem", "ENEM 2016", "a potência desperdiçada em Itaipu"],
      ["enem", "ENEM 2026", "a TV em modo de espera"],
      ["ita", "ITA 2021", "o esforço da locomotiva"],
      ["ita", "ITA 2026", "lançamento com ar e plataforma com mola"],
    ], [
      "Hoje, as questões da Aula 12. Energia é a moeda da física: trabalho é a energia transferida por uma força, e potência é a rapidez dessa transferência.",
      "O ENEM gosta de potência e rendimento em situações reais — atletas, carros, usinas, eletrodomésticos. O ITA, de forças dissipativas.",
      "Três fórmulas resolvem a lista: $W = \\Delta E_c$, $P = E/\\Delta t$ e $\\eta = P_{\\text{útil}}/P_{\\text{total}}$.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2015 · questão 64", titulo: "A largada do Bolt",
      enunciado: [
        "Uma análise da quebra do recorde dos 100 m rasos por Usain Bolt mostra que ele percorreu os primeiros 30 m em $3{,}78\\,\\text{s}$ e, nos 13 primeiros passos, até ficar ereto, atingiu sua velocidade máxima de $12\\,\\text{m/s}$. A massa do atleta é $90\\,\\text{kg}$.",
        "Qual o trabalho total realizado nos 13 primeiros passos, aproximadamente?",
      ],
      alternativas: ["$5{,}4 \\times 10^{2}\\,\\text{J}$", "$6{,}5 \\times 10^{3}\\,\\text{J}$", "$8{,}6 \\times 10^{3}\\,\\text{J}$", "$1{,}3 \\times 10^{4}\\,\\text{J}$", "$3{,}2 \\times 10^{4}\\,\\text{J}$"],
      leitura: [
        "Aquecimento do ENEM 2015. Os 30 m em 3,78 s são um dado que não precisamos: o ENEM adora isso.",
        "Trabalho total é a variação da energia cinética: só importam a massa e as velocidades inicial e final.",
      ],
      resolucao: [
        DER("q1-d", [
          ["W_{\\text{total}} = \\Delta E_c = \\dfrac{m v^2}{2} - 0", "none", "teorema da energia cinética"],
          ["W = \\dfrac{90 \\times 12^2}{2} = 6\\,480\\,\\text{J} \\approx 6{,}5 \\times 10^{3}\\,\\text{J}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Teorema da energia cinética: o trabalho total sobre o corpo é a variação da energia cinética. Bolt sai do repouso e chega a 12 m/s: 90 vezes 144, dividido por 2: 6 480 joules.", ["q1-d"]],
      ],
      resposta: { latex: "W \\approx 6{,}5 \\times 10^{3}\\,\\text{J}", text: "alternativa B" },
      macete: ["trabalho total = ΔEc", "Não precisa saber as forças nem o caminho: o trabalho total é a variação da energia cinética. E cuidado com o $\\tfrac12$ — a alternativa D é exatamente o dobro."],
      fecho: [
        "$6{,}5 \\times 10^{3}$ joules: alternativa B.",
        "Macete: trabalho total é $\\Delta E_c$; descarte os dados de tempo e distância, e não esqueça o meio.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2015 · questão 49", titulo: "O carro solar",
      enunciado: [
        "Um carro solar usa um painel fotovoltaico e um motor elétrico. A insolação é de $1\\,000\\,\\text{W/m}^2$, a área do painel é $9{,}0\\,\\text{m}^2$ e o rendimento do conjunto é de 30%. A massa do carro é $200\\,\\text{kg}$; despreze a resistência do ar.",
        "Qual o tempo, aproximado, para o carro ir do repouso a $108\\,\\text{km/h}$?",
      ],
      alternativas: ["1,0 s", "4,0 s", "10 s", "33 s", "300 s"],
      leitura: [
        "ENEM 2015. Uma cadeia de energia: luz que chega no painel, uma parte vira energia útil, que vira energia cinética.",
        "Primeiro a potência útil; depois a energia cinética final; o tempo é energia dividida por potência.",
      ],
      resolucao: [
        DER("q2-d", [
          ["P_{\\text{total}} = 1\\,000 \\times 9{,}0 = 9\\,000\\,\\text{W};\\quad P_{\\text{útil}} = 0{,}30 \\times 9\\,000 = 2\\,700\\,\\text{W}", "none", "rendimento", "data"],
          ["E_c = \\dfrac{200 \\times 30^2}{2} = 90\\,000\\,\\text{J}", "none", "108 km/h = 30 m/s"],
          ["t = \\dfrac{E_c}{P_{\\text{útil}}} = \\dfrac{90\\,000}{2\\,700} \\approx 33\\,\\text{s}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Chegam mil watts por metro quadrado em 9 metros quadrados: 9 000 W. Só 30% são aproveitados: 2 700 W. A energia cinética a 30 m/s é 90 000 joules. Tempo: 90 000 dividido por 2 700, cerca de 33 segundos.", ["q2-d"]],
      ],
      resposta: { latex: "t \\approx 33\\,\\text{s}", text: "alternativa D" },
      macete: ["t = E/P", "Com potência útil constante, o tempo é a energia necessária dividida pela potência. E rendimento sempre multiplica a potência que entra para dar a que sai."],
      fecho: [
        "33 segundos: alternativa D. Um carro comum faz isso em uns 10 s; o solar é leve, mas a luz do Sol traz pouca potência por metro quadrado.",
        "Macete: rendimento primeiro, depois $t = E/P$.",
      ],
      duvidas: [["A potência fica constante durante a arrancada?", "É a hipótese da questão: a luz que chega não muda. Com potência constante, a força do motor diminui conforme a velocidade aumenta ($P = Fv$)."]],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2016 · questão 47", titulo: "A potência desperdiçada em Itaipu",
      enunciado: [
        "A usina de Itaipu tem 20 unidades geradoras e potência instalada de $14\\,000\\,\\text{MW}$. A queda d'água é de $118{,}4\\,\\text{m}$ e a vazão nominal é de $690\\,\\text{m}^3/\\text{s}$ por unidade. Considere $g = 10\\,\\text{m/s}^2$ e a densidade da água $1\\,000\\,\\text{kg/m}^3$; a potência teórica depende da altura da queda, de $g$ e da densidade.",
        "Qual a potência, em MW, não aproveitada em cada unidade geradora?",
      ],
      alternativas: ["0", "1,18", "116,96", "816,96", "13 183,04"],
      leitura: [
        "ENEM 2016. A potência que a água entrega é a energia potencial que ela perde por segundo. A potência aproveitada é a elétrica, a instalada.",
        "Repare: tudo por unidade geradora. A potência instalada de 14 000 MW é das 20 unidades juntas.",
      ],
      resolucao: [
        DER("q3-d", [
          ["P_{\\text{água}} = \\dfrac{m g h}{\\Delta t} = d\\,Z\\,g\\,h", "none", "massa por segundo = densidade × vazão"],
          ["P_{\\text{água}} = 1\\,000 \\times 690 \\times 10 \\times 118{,}4 = 816{,}96 \\times 10^{6}\\,\\text{W}", "implies", "", "data"],
          ["P_{\\text{útil}} = \\dfrac{14\\,000}{20} = 700\\,\\text{MW}", "none", "por unidade"],
          ["P_{\\text{perdida}} = 816{,}96 - 700 = 116{,}96\\,\\text{MW}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["A cada segundo passam 690 metros cúbicos, ou 690 toneladas de água, por unidade, caindo $118{,}4$ metros. A energia potencial perdida por segundo é $dZgh$: $816{,}96$ megawatts. Cada unidade entrega 14 000 dividido por 20: 700 MW. A diferença, $116{,}96$ MW, não é aproveitada.", ["q3-d"]],
      ],
      resposta: { latex: "P_{\\text{perdida}} = 116{,}96\\,\\text{MW}", text: "alternativa C" },
      macete: ["potência da queda d'água = dZgh", "Vazão (m³/s) × densidade = massa por segundo; vezes $gh$ = energia potencial por segundo. As alternativas D e E são \"a potência total\" e \"instalada menos uma unidade\": leia o que é pedido."],
      fecho: [
        "$116{,}96$ MW por unidade: alternativa C. Isso dá um rendimento de cerca de 86% — usinas hidrelétricas estão entre as máquinas mais eficientes que existem.",
        "Macete: $P = dZgh$ para quedas d'água. E sempre confira se a pergunta é por unidade ou para a usina toda.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2026 · questão 119", titulo: "A TV em modo de espera",
      enunciado: [
        "Segundo o manual de uma TV, ela consome $158\\,\\text{W}$ em uso e $1\\,\\text{W}$ em modo de espera (standby). Num dia, a TV foi usada durante 4 h e ficou em espera nas outras 20 h.",
        "Que porcentagem da energia total consumida no dia foi gasta em modo de espera?",
      ],
      alternativas: ["0,2%", "0,6%", "1,0%", "3,0%", "20%"],
      leitura: [
        "ENEM 2026 — a prova mais recente. A pergunta é sobre energia, não sobre potência: o tempo pesa.",
        "Um watt parece nada perto de 158, mas a espera dura cinco vezes mais. Antes de calcular, chute: será mesmo desprezível?",
      ],
      resolucao: [
        DER("q4-d", [
          ["E_{\\text{uso}} = 158\\,\\text{W} \\times 4\\,\\text{h} = 632\\,\\text{Wh}", "none", "$E = P\\,\\Delta t$"],
          ["E_{\\text{espera}} = 1\\,\\text{W} \\times 20\\,\\text{h} = 20\\,\\text{Wh}", "none", ""],
          ["\\dfrac{20}{632 + 20} = \\dfrac{20}{652} \\approx 3{,}0\\%", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Energia é potência vezes tempo. Em uso: 158 vezes 4, 632 watt-hora. Em espera: 1 vezes 20, 20 watt-hora. A fração da espera é 20 sobre o total, 652: cerca de 3%.", ["q4-d"]],
      ],
      resposta: { latex: "\\approx 3{,}0\\%", text: "alternativa D" },
      macete: ["energia = potência × tempo", "Potências pequenas por tempos longos somam. E a porcentagem é sobre o total (632 + 20), não sobre o consumo em uso — quem divide por 632 acha 3,2%."],
      fecho: [
        "Cerca de 3%: alternativa D. As alternativas pequenas são de quem compara potências em vez de energias.",
        "Macete: compare energias, não potências. Watt-hora é uma unidade ótima para isso — sem precisar converter para joules.",
      ],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2021 · 1ª fase · questão 2", titulo: "O esforço da locomotiva",
      enunciado: [
        "Um trem parte do repouso numa linha horizontal e deve atingir $72\\,\\text{km/h}$; até lá, a aceleração é constante e vale $0{,}50\\,\\text{m/s}^2$. As resistências passivas absorvem 5,0% da energia fornecida pela locomotiva.",
        "Qual o esforço médio, em newtons, que a locomotiva deve exercer para transportar cada $1{,}0\\,\\text{t}$ de carga?",
      ],
      alternativas: ["$2{,}5 \\times 10^{2}$", "$4{,}8 \\times 10^{2}$", "$5{,}0 \\times 10^{2}$", "$5{,}3 \\times 10^{2}$", "$1{,}0 \\times 10^{3}$"],
      leitura: [
        "ITA 2021. \"Esforço\" é força. A locomotiva fornece energia; 5% se perdem nas resistências e 95% viram energia cinética.",
        "A alternativa C, 500 N, é a força sem perdas. A resposta tem de ser um pouco maior.",
      ],
      resolucao: [
        DER("q5-d", [
          ["v = 20\\,\\text{m/s};\\quad d = \\dfrac{v^2}{2a} = \\dfrac{400}{1} = 400\\,\\text{m}", "none", "Torricelli", "data"],
          ["0{,}95\\,F\\,d = \\dfrac{m v^2}{2} = \\dfrac{1\\,000 \\times 400}{2} = 2{,}0 \\times 10^{5}\\,\\text{J}", "none", "95% do trabalho vira $E_c$"],
          ["F = \\dfrac{2{,}0 \\times 10^{5}}{0{,}95 \\times 400} \\approx 526\\,\\text{N} \\approx 5{,}3 \\times 10^{2}\\,\\text{N}", "therefore", "", "intermediate"],
        ]),
        T("q5-c", "Conferência pela 2ª lei: só 95% da força acelera, $0{,}95F = ma = 500\\,\\text{N} \\Rightarrow F \\approx 526\\,\\text{N}$ ✓", "note", "intermediate"),
      ],
      fala: [
        ["72 km/h são 20 m/s; com aceleração $0{,}5$, o trem anda 400 metros até lá. O trabalho da locomotiva é $F$ vezes 400, e 95% disso vira energia cinética: para cada tonelada, 200 000 joules. Isolando: cerca de 526 newtons.", ["q5-d"]],
        ["Pela segunda lei dá o mesmo: as resistências, que consomem 5% da energia ao longo do mesmo caminho, equivalem a uma força de 5% de $F$; o que sobra, 95%, acelera a tonelada a $0{,}5$ m/s².", ["q5-c"]],
      ],
      resposta: { latex: "F \\approx 5{,}3 \\times 10^{2}\\,\\text{N}", text: "alternativa D" },
      macete: ["rendimento no trabalho", "Energia útil = rendimento × energia fornecida. Se a perda é proporcional ao caminho (força constante), dá na mesma aplicar o rendimento à força: $\\eta F = ma$."],
      fecho: [
        "$5{,}3 \\times 10^{2}$ N por tonelada: alternativa D.",
        "Macete: aplique o rendimento onde a energia é fornecida. A alternativa sem perdas (500 N) é a armadilha clássica.",
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2026 · 1ª fase · questão 15", titulo: "Lançamento com ar e plataforma com mola",
      enunciado: [
        "Um objeto de $1{,}00\\,\\text{kg}$ é lançado verticalmente para cima, a partir do solo, a $30{,}0\\,\\text{m/s}$. A resistência do ar tem módulo constante de $2{,}00\\,\\text{N}$ durante todo o voo. Na volta, ele atinge, no nível do lançamento, uma plataforma de massa desprezível apoiada numa mola ideal vertical ($k = 800\\,\\text{N/m}$); durante a compressão, o conjunto desliza em guias verticais que exercem força dissipativa total constante de $410\\,\\text{N}$. ($g = 10\\,\\text{m/s}^2$)",
        "Quais são a altura máxima atingida e a energia dissipada até a compressão máxima da mola?",
      ],
      alternativas: ["45,0 m; 180 J", "45,0 m; 376 J", "37,5 m; 150 J", "37,5 m; 355 J", "37,5 m; 765 J"],
      leitura: [
        "ITA 2026, a prova aplicada em 2025. Três trechos: subida com ar, descida com ar, compressão da mola com atrito nas guias.",
        "Sem resistência, a altura seria $v^2/2g = 45$ m — está nas alternativas A e B como armadilha. Com o ar freando, sobe menos.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\text{subida: } (mg + f)\\,h = \\dfrac{m v_0^2}{2} \\Rightarrow 12\\,h = 450 \\Rightarrow h = 37{,}5\\,\\text{m}", "none", "peso e ar contra o movimento", "intermediate"],
          ["\\text{até a compressão máxima } x\\text{: } \\dfrac{m v_0^2}{2} + m g x = f \\cdot 2h + 410\\,x + \\dfrac{k x^2}{2}", "none", "energia inicial + trabalho do peso na compressão"],
          ["450 + 10x = 150 + 410x + 400x^2 \\Rightarrow 4x^2 + 4x - 3 = 0 \\Rightarrow x = 0{,}5\\,\\text{m}", "implies", ""],
          ["E_{\\text{diss}} = 2 \\times 75 + 410 \\times 0{,}5 = 150 + 205 = 355\\,\\text{J}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Subida: o peso e o ar freiam juntos, 12 newtons ao longo de $h$, consumindo os 450 joules de energia cinética: $h = 37{,}5$ m. Agora o balanço completo até a compressão máxima: a energia inicial, mais o trabalho do peso durante a compressão, vai para três lugares — o ar, ao longo de subida e descida, $2 \\times 37{,}5$ metros; as guias, 410 N vezes $x$; e a mola, $kx^2/2$. Isso dá uma equação do segundo grau com $x = 0{,}5$ m.", ["q6-d"]],
      ],
      resposta: { latex: "h = 37{,}5\\,\\text{m};\\; E_{\\text{diss}} = 355\\,\\text{J}", text: "alternativa D" },
      macete: ["balanço de energia de ponta a ponta", "Energia inicial + trabalho das forças conservativas = energia final + tudo o que foi dissipado. Forças dissipativas constantes dissipam força × caminho percorrido (ida e volta contam)."],
      fecho: [
        "Altura de $37{,}5$ m e 355 J dissipados — 150 no ar e 205 nas guias: alternativa D.",
        "Macete: um único balanço de energia do início ao fim, contando o caminho total de cada força dissipativa. A alternativa C esquece as guias; a E soma demais.",
      ],
      pads: [
        pad("q6-r1", "Resolvendo 4x² + 4x − 3 = 0", "A equação da compressão, passo a passo.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["400x^2 + 400x - 300 = 0 \\Rightarrow 4x^2 + 4x - 3 = 0", "none", "dividi por 100"],
              ["\\Delta = 16 + 48 = 64 \\Rightarrow x = \\dfrac{-4 \\pm 8}{8}", "implies", ""],
              ["x = 0{,}5\\,\\text{m} \\;(\\text{a raiz } -1{,}5 \\text{ não serve})", "therefore", "compressão é positiva", "result"],
            ]),
          ],
          say: [
            ["Juntando os termos: $400x^2 + 400x - 300 = 0$. Divido por 100. Delta igual a 64, raiz 8. As raízes são $0{,}5$ e $-1{,}5$; compressão negativa não tem sentido aqui, então $x = 0{,}5$ metro.", ["q6-r1-d"]],
          ],
        }),
      ],
    }),

    fechamento([
      "trabalho total = $\\Delta E_c$; não esqueça o $\\tfrac12$",
      "rendimento: $P_{\\text{útil}} = \\eta P_{\\text{total}}$; e $t = E/P$",
      "queda d'água: $P = dZgh$",
      "compare energias ($P\\,\\Delta t$), não potências",
      "força dissipativa constante dissipa força × caminho total",
      "balanço de energia do início ao fim resolve o ITA",
    ], [
      "Juntando: energia é a moeda; trabalho, potência e rendimento são as contas dessa moeda.",
      "No ENEM, quase sempre uma cadeia de conversões com rendimento; no ITA, um balanço completo, com tudo o que foi dissipado no caminho.",
    ]),
  ],
  simulator: {
    kind: "work",
    title: "Força, trabalho e potência",
    goal: "Ver que o trabalho vira energia cinética e que a potência cresce com a velocidade.",
    params: [{ key: "m", value: 1000 }, { key: "F", value: 2000 }, { key: "t", value: 10 }],
    experiments: [
      { id: "e1", title: "Arrancada", instruction: "Carro de 1 000 kg, força resultante de 2 000 N por 10 s.", params: [{ key: "m", value: 1000 }, { key: "F", value: 2000 }, { key: "t", value: 10 }], question: "Qual a velocidade final e o trabalho realizado?", answer: "a = 2 m/s², v = 20 m/s, d = 100 m. W = 2 000 × 100 = 200 kJ = ½ · 1 000 · 20²." },
      { id: "e2", title: "O dobro do tempo", instruction: "Mesma força por 20 s.", params: [{ key: "m", value: 1000 }, { key: "F", value: 2000 }, { key: "t", value: 20 }], question: "O trabalho dobra?", answer: "Quadruplica: v = 40 m/s e d = 400 m, W = 800 kJ. A potência média também dobra (40 kW), porque P = Fv e v cresce." },
      { id: "e3", title: "Carro mais leve", instruction: "Volte a 10 s com um carro de 500 kg.", params: [{ key: "m", value: 500 }, { key: "F", value: 2000 }, { key: "t", value: 10 }], question: "Com a mesma força e o mesmo tempo, o que muda?", answer: "a = 4 m/s², v = 40 m/s, d = 200 m: W = 400 kJ. Com a mesma força, o mais leve anda mais e recebe mais trabalho." },
    ],
    studentQuestions: [{ question: "Por que a potência aumenta se a força é constante?", answer: "Porque $P = F v$: com a força constante, a potência cresce junto com a velocidade." }],
  },
};
