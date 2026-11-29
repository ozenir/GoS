/**
 * Física · 1º ano EM — Questões da Aula 6: movimento circular uniforme.
 * ENEM 2019 (Q109), ENEM 2016 (Q66), ENEM 2018 (Q122), ENEM 2009 (Q17), ITA 2027 (Q16) e ITA 2024 (Q4).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, lbl, pad, pt, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_MCU: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: movimento circular uniforme",
    statement:
      "Seis questões de provas reais sobre movimento circular: 1 aquecimento (ENEM 2019), 3 no nível do ENEM (2016, 2018 e 2009) e 2 no nível do ITA (2027 e 2024).",
    subject: "Física",
    topic: "Movimento circular uniforme — questões de ENEM e ITA",
    subtopics: ["Velocidade angular", "Engrenagens e eixos", "Velocímetro e raio da roda", "Aceleração centrípeta em curvas", "Atrito como força centrípeta", "Rotação da Terra e lançamento de foguetes"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Usar $v = \\omega R$, as regras de transmissão (mesmo eixo: mesmo $\\omega$; correia ou dentes: mesmo $v$) e $a_c = v^2/R = \\omega^2 R$ em questões de prova (BNCC EM13CNT204).",
    prerequisites: ["Aula 6: movimento circular uniforme", "Aula 2: velocidade média"],
    finalAnswer: "1-B; 2-B (2 rpm); 3-A; 4-E (≈ 6 400 m); 5-B (I e III); 6-B (0,98).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Dar a mesma frequência a engrenagens que se tocam.",
        why: "Confunde as duas regras de transmissão.",
        correction: "Engrenagens em contato (ou ligadas por correia) têm a mesma velocidade na borda: $N_A f_A = N_B f_B$. Mesma frequência só para as que estão no mesmo eixo.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que o velocímetro mede a velocidade do carro diretamente.",
        why: "Não sabe que ele conta as voltas da roda.",
        correction: "O velocímetro mede a rotação e multiplica pela circunferência da roda original. Roda maior: anda mais por volta, e o carro vai mais rápido do que o indicado.",
        stepId: "q3b",
      },
      {
        mistake: "Tomar o raio da órbita do pêndulo como $R$, a distância do suporte ao eixo.",
        why: "Esquece que a massa pendurada se afasta do eixo quando o fio se inclina.",
        correction: "O raio é $R + \\ell\\sin\\alpha$; por isso a afirmação II do ITA é falsa.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "No cronômetro do ENEM 2016, o motor gira a 18 rpm no eixo de A. Se as engrenagens C e D fossem trocadas entre si (C com 108 dentes e D com 36), qual seria a frequência do ponteiro?",
      data: ["$f_A = 18\\,\\text{rpm}$", "dentes: A = 24, B = 72, C = 108, D = 36"],
      hint: "A → B pelos dentes; B e C no mesmo eixo; C → D pelos dentes.",
      answer: "$f_B = 24 \\cdot 18/72 = 6\\,\\text{rpm} = f_C$; $f_D = 108 \\cdot 6/36 = 18\\,\\text{rpm}$: o ponteiro giraria tão rápido quanto o motor.",
    },
  },
  steps: [
    abertura("Movimento circular", [
      ["tranquila", "ENEM 2019", "o foguete que caiu no Atlântico"],
      ["enem", "ENEM 2016", "as engrenagens do cronômetro"],
      ["enem", "ENEM 2018", "rodas maiores e o velocímetro"],
      ["enem", "ENEM 2009", "a curva do trem-bala"],
      ["ita", "ITA 2027", "o bloco e o pêndulo na plataforma"],
      ["ita", "ITA 2024", "por que lançar foguetes no equador"],
    ], [
      "Hoje, as questões da Aula 6. O movimento circular aparece em engrenagens, rodas, curvas e no próprio planeta girando.",
      "Duas regras resolvem quase tudo: no mesmo eixo, a mesma velocidade angular; em contato, a mesma velocidade na borda. E a aceleração centrípeta, $v^2/R$.",
      "As duas questões do ITA mostram que a Terra girando e uma plataforma girando são o mesmo problema.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2019 · questão 109", titulo: "O foguete sobre o Rio",
      enunciado: [
        "Um foguete soviético reentrou na atmosfera sobre o Rio de Janeiro e caiu no Oceano Atlântico, a leste da cidade; poucos minutos de diferença na reentrada e ele teria caído sobre a cidade.",
        "Comparada à velocidade angular de rotação da Terra, a velocidade angular do foguete em torno do eixo terrestre, no ponto de reentrada, era:",
      ],
      alternativas: ["igual à da Terra e no mesmo sentido", "superior à da Terra e no mesmo sentido", "inferior à da Terra e no sentido oposto", "igual à da Terra e no sentido oposto", "superior à da Terra e no sentido oposto"],
      leitura: [
        "Aquecimento do ENEM 2019. A Terra gira de oeste para leste; o foguete, em órbita, também dá voltas em torno do eixo da Terra.",
        "A pista está no fato: ele passou sobre o Rio e foi cair a leste, no Atlântico. Ou seja, em relação ao chão, ele andava para o leste.",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{Terra: gira de oeste para leste}", "none", ""],
          ["\\text{foguete: andava para leste em relação ao solo}", "none", "do Rio para o Atlântico"],
          ["\\omega_{\\text{foguete}} > \\omega_{\\text{Terra}},\\; \\text{mesmo sentido}", "therefore", "ultrapassava o chão", "intermediate"],
        ]),
      ],
      fala: [
        ["Se o foguete tivesse a mesma velocidade angular da Terra, ficaria parado sobre o Rio. Se girasse ao contrário, ou mais devagar, iria para o oeste em relação ao chão. Ele avançou para o leste: girava no mesmo sentido que a Terra e mais depressa — como todo satélite em órbita baixa, que dá uma volta em cerca de hora e meia.", ["q1-d"]],
      ],
      resposta: { latex: "\\omega_{\\text{foguete}} > \\omega_{\\text{Terra}}", text: "alternativa B" },
      macete: ["movimento relativo angular", "Em relação ao chão, um corpo que gira em torno do eixo da Terra avança para o leste se $\\omega > \\omega_{\\text{Terra}}$, fica parado se for igual (geoestacionário) e recua se for menor."],
      fecho: [
        "Mais rápido e no mesmo sentido: alternativa B.",
        "Macete: compare com o satélite geoestacionário, que tem exatamente a velocidade angular da Terra e por isso parece parado no céu.",
      ],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2016 · questão 66", titulo: "As engrenagens do cronômetro",
      enunciado: [
        "Um relojoeiro monta um cronômetro com engrenagens. Um motor de $18\\,\\text{rpm}$ gira o eixo da engrenagem A, que engrena com B; a engrenagem C está no mesmo eixo de B e engrena com D, em cujo eixo está o ponteiro. Números de dentes: A = 24, B = 72, C = 36 e D = 108.",
        "A frequência de giro do ponteiro, em rpm, é:",
      ],
      alternativas: ["1", "2", "4", "81", "162"],
      figura: DIAG("q2-fig", [-1.4, 9.4], [-2.6, 2.6], [
        { kind: "circle", center: [0, 0], radius: 0.6, ink: "red", fill: "none", dashed: false, label: "A" },
        { kind: "circle", center: [2.4, 0], radius: 1.8, ink: "data", fill: "none", dashed: false, label: "B" },
        { kind: "circle", center: [2.4, 0], radius: 0.9, ink: "intermediate", fill: "none", dashed: true, label: "C" },
        { kind: "circle", center: [6, 0], radius: 2.7, ink: "variable", fill: "none", dashed: false, label: "D" },
        pt([2.4, 0], "ink", ""), pt([6, 0], "ink", "ponteiro"),
      ], "md", "A toca B; C (mesmo eixo de B) toca D"),
      leitura: [
        "ENEM 2016. Uma cadeia de transmissão com dois tipos de ligação: engrenagens que se tocam (A–B e C–D) e engrenagens no mesmo eixo (B–C).",
        "As alternativas 81 e 162 são de quem multiplica onde deveria dividir: a engrenagem maior gira mais devagar.",
      ],
      resolucao: [
        DER("q2-d", [
          ["\\text{em contato: } v_{\\text{borda}} \\text{ igual} \\Rightarrow N_A f_A = N_B f_B", "none", "dentes por minuto iguais"],
          ["f_B = \\dfrac{24 \\cdot 18}{72} = 6\\,\\text{rpm} = f_C", "implies", "B e C no mesmo eixo", "intermediate"],
          ["f_D = \\dfrac{36 \\cdot 6}{108} = 2\\,\\text{rpm}", "implies", "C engrena com D", "intermediate"],
        ]),
      ],
      fala: [
        ["Engrenagens em contato trocam dentes um a um: o número de dentes que passa por minuto é o mesmo nas duas. A tem 24 dentes a 18 rpm; B, com 72, gira três vezes mais devagar: 6 rpm. C está no mesmo eixo de B: 6 rpm. C, com 36 dentes, empurra D, com 108: três vezes mais devagar outra vez, 2 rpm.", ["q2-d"]],
      ],
      resposta: { latex: "f_{\\text{ponteiro}} = 2\\,\\text{rpm}", text: "alternativa B" },
      macete: ["dentes × frequência = constante", "Em engrenagens que se tocam, $N f$ é igual nas duas (o número de dentes faz o papel do raio). No mesmo eixo, $f$ igual. Siga a cadeia trocando de regra a cada ligação."],
      fecho: [
        "O ponteiro gira a 2 rpm: alternativa B.",
        "Macete: em contato, $N_1 f_1 = N_2 f_2$; no mesmo eixo, $f_1 = f_2$. E a engrenagem maior sempre gira mais devagar.",
      ],
      notas: "Os números de dentes estão num quadro da prova; a figura aqui é um esquema da cadeia.",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2018 · questão 122", titulo: "Rodas maiores e o velocímetro",
      enunciado: [
        "Visando melhorar um veículo, uma loja sugere trocar as rodas de aro 15 por rodas de aro 17, o que aumenta o diâmetro do conjunto roda e pneu.",
        "Duas consequências dessa troca são:",
      ],
      alternativas: [
        "elevar o centro de massa, tornando o carro menos estável, e a velocidade real ficar maior que a indicada no velocímetro",
        "baixar o centro de massa, tornando o carro menos estável, e a velocidade real ficar menor que a indicada",
        "elevar o centro de massa, tornando o carro mais estável, e a velocidade real ficar maior que a indicada",
        "baixar o centro de massa, tornando o carro mais estável, e a velocidade real ficar menor que a indicada",
        "elevar o centro de massa, tornando o carro mais estável, e a velocidade real ficar menor que a indicada",
      ],
      leitura: [
        "ENEM 2018. Duas consequências: uma sobre estabilidade e outra sobre o velocímetro.",
        "Chave: o velocímetro não mede a velocidade do carro — ele mede quantas voltas a roda dá e foi calibrado para a roda original.",
      ],
      resolucao: [
        DER("q3-d", [
          ["v = \\omega R", "none", "a roda anda $2\\pi R$ por volta"],
          ["\\text{velocímetro: } v_{\\text{ind}} = \\omega R_{15} \\text{ (calibrado)}", "none", ""],
          ["R_{17} > R_{15} \\Rightarrow v_{\\text{real}} = \\omega R_{17} > v_{\\text{ind}}", "implies", "", "intermediate"],
          ["\\text{carroceria mais alta} \\Rightarrow \\text{centro de massa mais alto} \\Rightarrow \\text{menos estável}", "none", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O velocímetro mede a rotação da roda e multiplica pelo raio original. Com a roda maior, cada volta leva o carro mais longe: para a mesma rotação, a velocidade real é maior que a indicada. E, como o carro fica mais alto, o centro de massa sobe e o carro tomba mais fácil numa curva.", ["q3-d"]],
      ],
      resposta: { latex: "v_{\\text{real}} > v_{\\text{indicada}}", text: "alternativa A" },
      macete: ["velocímetro conta voltas", "Qualquer mudança no raio da roda engana o velocímetro e o hodômetro: $v = \\omega R$, e o aparelho só conhece $\\omega$. Pneu gasto (raio menor) faz o contrário: indica mais do que a velocidade real."],
      fecho: [
        "Centro de massa mais alto, menos estável, e velocidade real maior que a indicada: alternativa A. Quem passa no radar \"a 80\" no velocímetro pode estar a mais.",
        "Macete: o velocímetro só conhece a velocidade angular; a velocidade real é $\\omega R$ com o raio verdadeiro.",
      ],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2009 · questão 17", titulo: "A curva do trem-bala",
      enunciado: [
        "O trem-bala Rio–São Paulo percorreria $403\\,\\text{km}$ em $1\\,\\text{h}\\,25\\,\\text{min}$. No projeto das curvas, considera-se confortável e segura uma aceleração lateral de $0{,}1g$, com $g = 10\\,\\text{m/s}^2$, e supõe-se a velocidade do trem constante em todo o percurso.",
        "Qual deve ser, aproximadamente, o raio mínimo das curvas?",
      ],
      alternativas: ["80 m", "430 m", "800 m", "1 600 m", "6 400 m"],
      leitura: [
        "ENEM 2009. A \"aceleração lateral\" numa curva é a centrípeta, $v^2/R$. Para ela não passar de $0{,}1g$, o raio não pode ser pequeno.",
        "Primeiro a velocidade, que sai da distância e do tempo de viagem. Depois o raio.",
      ],
      resolucao: [
        DER("q4-d", [
          ["v = \\dfrac{403\\,\\text{km}}{1{,}42\\,\\text{h}} \\approx 284\\,\\text{km/h} \\approx 79\\,\\text{m/s}", "none", "1 h 25 min ≈ 1,42 h", "data"],
          ["a_c = \\dfrac{v^2}{R} \\le 0{,}1 \\cdot 10 = 1\\,\\text{m/s}^2", "none", ""],
          ["R \\ge \\dfrac{79^2}{1} \\approx 6\\,200\\,\\text{m}", "implies", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Velocidade média: 403 km em 1 hora e 25 minutos, cerca de 284 km/h, ou 79 m/s. A aceleração centrípeta não pode passar de 1 m/s². Como $a_c = v^2/R$, o raio mínimo é $v^2$ dividido por 1: cerca de 6 200 metros. A alternativa mais próxima é 6 400 m.", ["q4-d"]],
      ],
      resposta: { latex: "R_{\\min} \\approx 6\\,400\\,\\text{m}", text: "alternativa E" },
      macete: ["aceleração lateral = v²/R", "Em curvas, a aceleração que o passageiro sente é a centrípeta. Como depende de $v^2$, dobrar a velocidade exige raio quatro vezes maior — por isso trens rápidos têm curvas tão abertas."],
      fecho: [
        "Mais de 6 km de raio: alternativa E. Com curvas mais fechadas o passageiro seria jogado contra a parede do vagão.",
        "Macete: $R = v^2/a$. Velocidade dobra, raio quadruplica.",
      ],
      duvidas: [["Por que 1 h 25 min não é 1,25 h?", "Porque 25 minutos são $25/60 \\approx 0{,}42$ hora."]],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2027 · 1ª fase · questão 16", titulo: "A plataforma giratória",
      enunciado: [
        "Uma plataforma horizontal gira em torno de um eixo vertical com velocidade angular $\\omega$, aumentada lentamente a partir do repouso. Um bloco de massa $m$ está a $R = 2{,}0\\,\\text{m}$ do eixo, com coeficiente de atrito estático $\\mu_e = 0{,}40$. Um pêndulo simples de comprimento $\\ell = 1{,}0\\,\\text{m}$ pende de um suporte preso à plataforma, também a $R$ do eixo. ($g = 10\\,\\text{m/s}^2$)",
        "I. O bloco começa a deslizar quando $\\omega = \\sqrt 2\\,\\text{rad/s}$. II. No referencial da plataforma, o pêndulo fica em equilíbrio sob peso, tração e força centrífuga, com $\\operatorname{tg}\\alpha = \\omega^2 R/g$. III. No referencial do solo, a resultante da tração e do peso é horizontal, aponta para o eixo e é a força centrípeta. IV. Com $\\omega = 1{,}0\\,\\text{rad/s}$, o bloco fica em repouso e $\\operatorname{tg}\\alpha = 0{,}2$. Estão corretas:",
      ],
      alternativas: ["I e II", "I e III", "II e III", "I, II e III", "I, II, III e IV"],
      figura: DIAG("q5-fig", [-3.2, 3.6], [-0.6, 3.4], [
        sg([0, -0.4], [0, 3.2], "gray", "none", "eixo", true),
        sg([-3, 0], [3, 0], "ink", "none", "", false, "bold"),
        { kind: "body", shape: "block", at: [-2, 0.25], size: 0.45, ink: "data", label: "bloco" },
        sg([2, 0], [2, 2.6], "ink"), sg([2, 2.6], [2.55, 2.6], "ink"),
        sg([2.55, 2.6], [2.95, 1.45], "variable"), pt([2.95, 1.45], "variable", "$m$"),
        lbl([-1, -0.3], "$R$", "gray", "below", "sm"), lbl([2.9, 2.2], "$\\alpha$", "variable", "right", "sm"),
      ], "sm", "o bloco e o pêndulo giram com a plataforma"),
      leitura: [
        "ITA 2027. Quatro afirmações sobre duas coisas girando: um bloco que pode escorregar e um pêndulo que se inclina para fora.",
        "Atenção ao detalhe da figura: quando o pêndulo se inclina, a massa se afasta do eixo — o raio da órbita dela não é mais $R$.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\text{I: } m\\omega^2 R \\le \\mu_e m g \\Rightarrow \\omega_{\\max} = \\sqrt{\\dfrac{0{,}4 \\cdot 10}{2}} = \\sqrt 2\\,\\text{rad/s}", "none", "V: o atrito é a força centrípeta", "intermediate"],
          ["\\text{II: } r = R + \\ell\\sin\\alpha \\Rightarrow \\operatorname{tg}\\alpha = \\dfrac{\\omega^2 (R + \\ell\\sin\\alpha)}{g} \\ne \\dfrac{\\omega^2 R}{g}", "none", "F"],
          ["\\text{III: } T\\cos\\alpha = mg,\\; T\\sin\\alpha = m\\omega^2 r \\text{ (resultante horizontal, para o eixo)}", "none", "V", "intermediate"],
          ["\\text{IV: } \\operatorname{tg}\\alpha = 0{,}2 \\Rightarrow \\sin\\alpha \\approx 0{,}20 \\Rightarrow \\tfrac{1 \\cdot 2{,}2}{10} = 0{,}22 \\ne 0{,}2", "none", "F (o bloco fica, mas o ângulo não confere)"],
        ]),
      ],
      fala: [
        ["I: no bloco, quem faz a força centrípeta é o atrito estático, que tem um máximo. Ele escorrega quando $m\\omega^2 R$ passa de $\\mu_e mg$: $\\omega = \\sqrt 2$ rad/s. Verdadeira. II: o raio da massa do pêndulo é $R + \\ell\\sin\\alpha$, não $R$. Falsa. III: visto do chão, a resultante é centrípeta — horizontal, para o eixo. Verdadeira. IV: com $\\omega = 1$ o bloco não escorrega, mas a conta com $\\operatorname{tg}\\alpha = 0{,}2$ não fecha. Falsa.", ["q5-d"]],
      ],
      resposta: { latex: "\\text{I e III}", text: "alternativa B" },
      macete: ["raio verdadeiro da órbita", "No MCU, o raio é a distância do corpo ao eixo de rotação, não do ponto de apoio. Pêndulo em carrossel, cadeira de balanço do parque: o raio cresce quando o corpo se inclina."],
      fecho: [
        "I e III: alternativa B. A afirmação IV é a mais traiçoeira: a primeira metade é verdadeira (1 é menor que $\\sqrt 2$), a segunda não.",
        "Macete: o raio da órbita é medido até o eixo. Quem usa $R$ no pêndulo aceita a II — e erra.",
      ],
      pads: [
        pad("q5-r1", "O ângulo real do pêndulo com ω = 1 rad/s", "Verificação numérica da afirmação IV.", {
          anchor: "q5-d",
          elements: [
            T("q5-r1-q", "Queremos resolver $\\operatorname{tg}\\alpha = \\dfrac{\\omega^2(R + \\ell\\sin\\alpha)}{g} = \\dfrac{2 + \\sin\\alpha}{10}$."),
            DER("q5-r1-d", [
              ["\\alpha = 11{,}3^\\circ:\\; \\operatorname{tg} = 0{,}200,\\; \\tfrac{2 + 0{,}196}{10} = 0{,}220", "none", "o lado direito é maior: aumente $\\alpha$"],
              ["\\alpha = 12{,}3^\\circ:\\; \\operatorname{tg} = 0{,}218,\\; \\tfrac{2 + 0{,}213}{10} = 0{,}221", "none", "quase igual"],
              ["\\alpha \\approx 12{,}4^\\circ \\Rightarrow \\operatorname{tg}\\alpha \\approx 0{,}22", "therefore", "não 0,2", "result"],
            ]),
          ],
          say: [
            ["A equação do pêndulo não tem solução por fórmula fechada, mas dá para testar valores.", ["q5-r1-q"]],
            ["Com tangente $0{,}2$, o lado direito dá $0{,}22$: o ângulo tem de ser maior. Por volta de 12 graus os dois lados se igualam, com tangente perto de $0{,}22$. A afirmação IV erra o ângulo.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2024 · 1ª fase · questão 4", titulo: "Lançar foguetes no equador",
      enunciado: [
        "Há dois locais de lançamento de foguetes: um no equador e outro na latitude de $60^\\circ$. Lançando sempre para leste, qual a melhor estimativa da razão entre os impulsos necessários para mandar um foguete ao espaço a partir de cada local (equador ÷ $60^\\circ$)?",
        "Use: raio da Terra $6{,}4 \\times 10^{6}\\,\\text{m}$, dia de $24\\,\\text{h}$ e velocidade de escape $\\approx 11{,}2\\,\\text{km/s}$.",
      ],
      alternativas: ["1,08", "0,98", "0,87", "0,76", "0,68"],
      figura: DIAG("q6-fig", [-3, 3], [-2.8, 2.8], [
        { kind: "circle", center: [0, 0], radius: 2.4, ink: "ink", fill: "none", dashed: false, label: "" },
        sg([0, -2.7], [0, 2.7], "gray", "none", "eixo", true),
        sg([0, 0], [2.4, 0], "data", "none", "$R$"),
        sg([0, 2.08], [1.2, 2.08], "variable", "none", "$R\\cos 60^\\circ$"),
        sg([0, 0], [1.2, 2.08], "gray", "none", "", true),
        pt([2.4, 0], "data", "equador"), pt([1.2, 2.08], "variable", "$60^\\circ$"),
      ], "sm", "na latitude 60°, o raio de giro é a metade"),
      leitura: [
        "ITA 2024. A Terra gira, e um foguete parado na base já tem a velocidade do chão. Lançando para leste, essa velocidade é um \"bônus\".",
        "O bônus depende do raio do círculo que o ponto descreve: no equador é o raio da Terra; na latitude $60^\\circ$, a metade.",
      ],
      resolucao: [
        DER("q6-d", [
          ["v_{\\text{eq}} = \\dfrac{2\\pi R}{T} = \\dfrac{2\\pi \\cdot 6{,}4 \\times 10^{6}}{86\\,400} \\approx 465\\,\\text{m/s}", "none", "$v = \\omega R$", "data"],
          ["v_{60} = v_{\\text{eq}}\\cos 60^\\circ \\approx 233\\,\\text{m/s}", "none", "raio de giro $R\\cos 60^\\circ$", "data"],
          ["\\dfrac{I_{\\text{eq}}}{I_{60}} \\approx \\dfrac{11\\,200 - 465}{11\\,200 - 233} \\approx 0{,}98", "implies", "impulso ∝ velocidade que falta", "intermediate"],
        ]),
      ],
      fala: [
        ["Velocidade de um ponto do equador: a circunferência da Terra dividida por um dia, cerca de 465 m/s. Na latitude 60°, o ponto gira num círculo de raio $R\\cos 60^\\circ$, metade: 233 m/s. O foguete precisa chegar à velocidade de escape; o impulso que o motor fornece é proporcional ao que falta. A razão dá $0{,}98$: o equador economiza uns 2%.", ["q6-d"]],
      ],
      resposta: { latex: "\\dfrac{I_{\\text{eq}}}{I_{60^\\circ}} \\approx 0{,}98", text: "alternativa B" },
      macete: ["raio de giro na latitude φ", "Um ponto na latitude $\\varphi$ gira num círculo de raio $R\\cos\\varphi$: tem a mesma $\\omega$ da Terra, mas velocidade $\\omega R\\cos\\varphi$. Por isso as bases de lançamento ficam perto do equador (Alcântara, no Maranhão, está a 2° de latitude)."],
      fecho: [
        "Razão $0{,}98$: alternativa B. Pouco? Em foguetes, 2% de combustível é muita coisa.",
        "Macete: mesma velocidade angular em toda a Terra, mas o raio de giro é $R\\cos\\varphi$. É o $v = \\omega R$ aplicado ao planeta.",
      ],
      notas: "Os dados numéricos (raio da Terra e velocidade de escape) vêm da tabela de constantes; a estimativa supõe lançamento para leste e impulso proporcional à variação de velocidade.",
    }),

    fechamento([
      "mesmo eixo: mesma $\\omega$; em contato: mesma $v$ na borda ($N_1 f_1 = N_2 f_2$)",
      "a engrenagem maior gira mais devagar",
      "velocímetro só conhece $\\omega$: $v_{\\text{real}} = \\omega R_{\\text{real}}$",
      "curvas: $R = v^2/a$ — velocidade dobra, raio quadruplica",
      "raio da órbita é a distância até o eixo",
      "latitude $\\varphi$: raio de giro $R\\cos\\varphi$",
    ], [
      "Juntando: duas regras de transmissão, $v = \\omega R$ e $a_c = v^2/R$ resolveram as seis questões.",
      "E a ideia que une o ENEM e o ITA: o raio certo é sempre a distância até o eixo de rotação — da roda, da plataforma ou do planeta.",
    ]),
  ],
  simulator: {
    kind: "circular",
    title: "Rodas, plataformas e engrenagens",
    goal: "Calcular velocidade e aceleração centrípeta nas situações das questões.",
    params: [{ key: "R", value: 2 }, { key: "f", value: 0.2 }, { key: "slow", value: 1 }],
    experiments: [
      { id: "e1", title: "A plataforma do ITA", instruction: "Raio de 2,0 m e frequência de 0,2 Hz (ω ≈ 1,26 rad/s).", params: [{ key: "R", value: 2 }, { key: "f", value: 0.2 }, { key: "slow", value: 1 }], question: "A aceleração centrípeta passa de μg = 4 m/s²? O bloco escorrega?", answer: "a = ω²R ≈ 1,58 × 2 ≈ 3,2 m/s² < 4 m/s²: o bloco fica. Ele só escorrega acima de ω = √2 ≈ 1,41 rad/s (f ≈ 0,23 Hz)." },
      { id: "e2", title: "A roda do carro", instruction: "Roda de 0,35 m de raio a 5 voltas por segundo.", params: [{ key: "R", value: 0.35 }, { key: "f", value: 5 }, { key: "slow", value: 0.1 }], question: "Com f = 5 Hz, qual a velocidade do carro?", answer: "v = 2πRf ≈ 11 m/s ≈ 40 km/h. Com uma roda maior, a mesma rotação daria mais velocidade (questão 3)." },
      { id: "e3", title: "Dobrando a frequência", instruction: "Volte a R = 2 m e use f = 0,4 Hz.", params: [{ key: "R", value: 2 }, { key: "f", value: 0.4 }, { key: "slow", value: 1 }], question: "O que acontece com v e com a aceleração centrípeta?", answer: "v dobra e a aceleração quadruplica (≈ 12,6 m/s²): ela depende de ω²." },
    ],
    studentQuestions: [{ question: "Por que a aceleração centrípeta depende de ω²?", answer: "Porque $a_c = v^2/R$ e $v = \\omega R$: $a_c = \\omega^2 R$. Girar mais rápido aumenta a velocidade e também a rapidez com que ela muda de direção." }],
  },
};
