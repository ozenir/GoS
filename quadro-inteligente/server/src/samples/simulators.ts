/**
 * Simulador de cada aula modelo (um por aula, só em Física, Matemática,
 * Química e Biologia). O primeiro experimento reproduz a questão da aula;
 * os outros mudam um parâmetro de cada vez.
 * As chaves "fisica-em1-*" são os ids das aulas prontas de Física de origem; ao juntá-las por
 * fundamento (fisica/index.ts), a aula do fundamento leva o simulador da sua primeira parte.
 */
import type { LessonSimulatorInput } from "@qi/shared";

type Vals = Record<string, number>;
const P = (v: Vals) => Object.entries(v).map(([key, value]) => ({ key, value }));
const ex = (id: string, title: string, instruction: string, params: Vals, question: string, answer: string) => ({ id, title, instruction, params: P(params), question, answer });

export const SAMPLE_SIMULATORS: Record<string, LessonSimulatorInput> = {
  "fisica-em1-01-grandezas-unidades": {
    kind: "speed_scale",
    title: "Do guepardo à luz",
    goal: "Converter km/h em m/s e comparar velocidades muito diferentes com potências de 10.",
    params: P({ v: 108, ref: 0 }),
    experiments: [
      ex("e1", "O guepardo e a luz", "Coloque 108 km/h, a velocidade do guepardo. A régua divide por 3,6 e marca o valor em m/s.", { v: 108, ref: 0 }, "Quantos m/s são 108 km/h? Quantas vezes a luz é mais rápida?", "108 ÷ 3,6 = 30 m/s. A luz é 3,0 × 10⁸ ÷ 30 = 1,0 × 10⁷ vezes mais rápida: ordem de grandeza 10⁷."),
      ex("e2", "O guepardo e o som", "Troque a referência para o som no ar (340 m/s).", { v: 108, ref: 1 }, "O som é quantas vezes mais rápido que o guepardo?", "340 ÷ 30 ≈ 11,3 = 1,13 × 10¹. Como 1,13 < 3,16, a ordem de grandeza é 10¹."),
      ex("e3", "Uma pessoa andando", "Agora 5 km/h, o passo de uma pessoa, comparado com a luz.", { v: 5, ref: 0 }, "Em m/s, quanto é 5 km/h? Qual a ordem de grandeza da razão com a luz?", "5 ÷ 3,6 ≈ 1,4 m/s. A luz é cerca de 2,2 × 10⁸ vezes mais rápida: ordem de grandeza 10⁸."),
      ex("e4", "Avião × som", "Um avião comercial a 900 km/h, comparado com o som.", { v: 900, ref: 1 }, "O avião é mais rápido que o som?", "Não: 900 km/h = 250 m/s, menos que 340 m/s. A razão é 1,36 (ordem de grandeza 10⁰)."),
    ],
    studentQuestions: [
      { question: "Por que dividir por 3,6?", answer: "1 km/h = 1 000 m em 3 600 s = 1/3,6 m/s." },
      { question: "Por que 3,16 é o critério da ordem de grandeza?", answer: "É √10: a metade do caminho entre duas potências de 10 na escala logarítmica." },
    ],
  },

  "fisica-em1-02-movimento-uniforme": {
    kind: "kinematics",
    title: "Encontro na rodovia",
    goal: "Ver o encontro como o cruzamento das retas s × t dos dois carros.",
    params: P({ units: 1, sA: 0, vA: 80, aA: 0, bOn: 1, sB: 300, vB: -70, aB: 0, stop: 0, tMax: 4 }),
    experiments: [
      ex("e1", "O problema da aula", "A sai do km 0 a 80 km/h; B sai do km 300 a 70 km/h no sentido contrário.", { units: 1, sA: 0, vA: 80, bOn: 1, sB: 300, vB: -70, tMax: 4 }, "Onde e quando eles se encontram?", "Em t = 2 h, no km 160: é onde as duas retas do gráfico s × t se cruzam."),
      ex("e2", "B mais rápido", "Agora B vem a 100 km/h.", { units: 1, sA: 0, vA: 80, bOn: 1, sB: 300, vB: -100, tMax: 4 }, "O encontro acontece antes ou depois? Mais perto de qual cidade?", "Antes: t = 300 ÷ 180 ≈ 1,67 h (1 h 40 min), no km ≈ 133, mais perto do ponto de partida de A."),
      ex("e3", "Os dois no mesmo sentido", "B segue no mesmo sentido de A, a 40 km/h, saindo do km 300.", { units: 1, sA: 0, vA: 80, bOn: 1, sB: 300, vB: 40, tMax: 10 }, "A alcança B? Em quanto tempo?", "Sim: A ganha 40 km/h sobre B; alcança em t = 300 ÷ 40 = 7,5 h, no km 600."),
      ex("e4", "B parado", "B fica parado no km 300.", { units: 1, sA: 0, vA: 80, bOn: 1, sB: 300, vB: 0, tMax: 5 }, "Como fica a reta de B no gráfico s × t?", "Horizontal (s constante). A chega em t = 300 ÷ 80 = 3,75 h."),
    ],
    studentQuestions: [{ question: "Por que a velocidade de B é negativa?", answer: "Porque B anda no sentido contrário ao da orientação da rodovia: sua posição diminui com o tempo." }],
  },

  "fisica-em1-03-muv": {
    kind: "kinematics",
    title: "A frenagem",
    goal: "Ligar a aceleração negativa à reta descendente em v × t e a distância à área sob ela.",
    params: P({ units: 0, sA: 0, vA: 20, aA: -5, bOn: 0, stop: 1, tMax: 6 }),
    experiments: [
      ex("e1", "O problema da aula", "O carro a 72 km/h (20 m/s) freia com a = −5 m/s².", { units: 0, sA: 0, vA: 20, aA: -5, bOn: 0, stop: 1, tMax: 6 }, "Em quanto tempo e em que distância ele para?", "Para em t = 20 ÷ 5 = 4 s, depois de 40 m (área do triângulo sob v × t: 4 · 20 ÷ 2)."),
      ex("e2", "O dobro da velocidade", "Mesma frenagem, mas a 40 m/s (144 km/h).", { units: 0, sA: 0, vA: 40, aA: -5, bOn: 0, stop: 1, tMax: 10 }, "A distância de frenagem dobra?", "Não: quadruplica. Pára em 8 s, depois de 160 m (Torricelli: Δs = v₀²/2|a|)."),
      ex("e3", "Freio mais forte", "Volte a 20 m/s e freie com a = −10 m/s².", { units: 0, sA: 0, vA: 20, aA: -10, bOn: 0, stop: 1, tMax: 6 }, "O que acontece com o tempo e a distância?", "Os dois caem pela metade: para em 2 s, depois de 20 m."),
      ex("e4", "Só a função horária", "Desligue a parada: a função s = 20t − 2,5t² continua valendo depois de v = 0.", { units: 0, sA: 0, vA: 20, aA: -5, bOn: 0, stop: 0, tMax: 8 }, "O que a função prevê depois de 4 s?", "Que o carro andaria de ré e voltaria ao ponto de partida em t = 8 s. Na frenagem real o freio não empurra para trás: a função só vale até o carro parar."),
    ],
    studentQuestions: [{ question: "A aceleração negativa sempre significa frear?", answer: "Não. Freia quando a aceleração tem sentido oposto ao da velocidade. Com v negativa, a < 0 acelera." }],
  },

  "fisica-em1-04-queda-livre": {
    kind: "projectile",
    title: "A pedra que sobe e desce",
    goal: "Ver que a subida e a descida são simétricas e que no topo v = 0, mas a aceleração continua g.",
    params: P({ v0: 20, ang: 90, h0: 0, g: 10, target: 0 }),
    experiments: [
      ex("e1", "O problema da aula", "Lançamento vertical a 20 m/s, com g = 10 m/s².", { v0: 20, ang: 90, h0: 0, g: 10 }, "Quanto tempo até o topo? Que altura? Quando volta?", "Sobe por 2,0 s até 20 m e volta ao chão em 4,0 s, com 20 m/s para baixo."),
      ex("e2", "O dobro da velocidade", "Lance a 40 m/s.", { v0: 40, ang: 90, h0: 0, g: 10 }, "A altura dobra?", "Quadruplica: H = v₀²/2g = 80 m. O tempo de subida dobra (4 s)."),
      ex("e3", "Queda livre", "Solte a pedra do repouso (v₀ = 0) do alto de um prédio de 45 m.", { v0: 0, ang: 90, h0: 45, g: 10 }, "Em quanto tempo ela chega ao chão e com que velocidade?", "45 = 5t² ⇒ t = 3,0 s; v = g·t = 30 m/s."),
      ex("e4", "Na Lua", "Volte ao lançamento de 20 m/s, agora na Lua (g = 1,6 m/s²).", { v0: 20, ang: 90, h0: 0, g: 1.6 }, "Quanto mais alto ela vai?", "H = 400 ÷ 3,2 = 125 m (6,25 vezes mais) e fica 25 s no ar."),
    ],
    studentQuestions: [{ question: "No topo a aceleração é zero?", answer: "Não: a velocidade é zero por um instante, mas a gravidade continua agindo, a = −g." }],
  },

  "fisica-em1-05-lancamento-obliquo": {
    kind: "projectile",
    title: "O chute de 20 m/s",
    goal: "Ver vₓ constante e vᵧ variando, e descobrir que ângulos complementares dão o mesmo alcance.",
    params: P({ v0: 20, ang: 30, h0: 0, g: 10, target: 34.6 }),
    experiments: [
      ex("e1", "O problema da aula", "Chute a 20 m/s e 30°. Repare nas setas e nas marcas a cada 0,25 s.", { v0: 20, ang: 30, h0: 0, g: 10, target: 34.6 }, "Qual o tempo de voo, o alcance e a altura máxima?", "2,0 s de voo, alcance ≈ 34,6 m e altura máxima 5,0 m. A seta dourada (vₓ ≈ 17,3 m/s) não muda."),
      ex("e2", "O ângulo complementar", "Mesma velocidade, agora a 60°.", { v0: 20, ang: 60, h0: 0, g: 10, target: 34.6 }, "Ela vai cair antes, depois ou no mesmo lugar?", "No mesmo lugar: A = v₀² sen 2θ / g, e sen 120° = sen 60°. Mas sobe mais (H = 15 m) e fica mais tempo no ar (≈ 3,5 s)."),
      ex("e3", "O maior alcance", "Agora 45°.", { v0: 20, ang: 45, h0: 0, g: 10, target: 34.6 }, "Passa ou não passa da bandeira?", "Passa: com 45°, sen 2θ = 1 e o alcance é máximo, 40 m."),
      ex("e4", "O mesmo chute na Lua", "Volte a 30° e leve o chute para a Lua.", { v0: 20, ang: 30, h0: 0, g: 1.6, target: 34.6 }, "Quantas vezes mais longe a bola vai?", "10 ÷ 1,6 = 6,25 vezes: alcance ≈ 216 m, altura ≈ 31 m e 12,5 s de voo."),
    ],
    studentQuestions: [
      { question: "Por que a velocidade horizontal não muda?", answer: "Sem resistência do ar, nenhuma força age na horizontal: é movimento uniforme." },
      { question: "No topo a velocidade é zero?", answer: "Não: só vᵧ zera; vₓ continua 17,3 m/s." },
    ],
  },

  "fisica-em1-06-movimento-circular": {
    kind: "circular",
    title: "A roda da bicicleta",
    goal: "Ver a velocidade tangente à roda e a aceleração centrípeta apontando para o centro.",
    params: P({ R: 0.35, f: 2, slow: 0.25 }),
    experiments: [
      ex("e1", "O problema da aula", "Roda de 0,35 m de raio, 2 voltas por segundo, em câmera lenta.", { R: 0.35, f: 2, slow: 0.25 }, "Qual o período, ω, v e a꜀?", "T = 0,50 s, ω ≈ 12,6 rad/s, v ≈ 4,4 m/s (≈ 15,8 km/h) e a꜀ ≈ 55 m/s²."),
      ex("e2", "Pedalando o dobro", "Dobre a frequência para 4 Hz.", { R: 0.35, f: 4, slow: 0.25 }, "O que acontece com v e com a꜀?", "v dobra (≈ 8,8 m/s) e a꜀ quadruplica (≈ 221 m/s²), porque a꜀ = v²/R."),
      ex("e3", "Roda maior", "Volte a 2 Hz e dobre o raio (0,70 m).", { R: 0.7, f: 2, slow: 0.25 }, "O período muda? E a velocidade?", "T continua 0,50 s; v dobra (≈ 8,8 m/s) e a꜀ dobra (≈ 110 m/s²)."),
      ex("e4", "Sem câmera lenta", "Veja a roda em tempo real.", { R: 0.35, f: 2, slow: 1 }, "Os valores calculados mudam?", "Não: a câmera lenta só muda a exibição. Em tempo real, 2 voltas por segundo são rápidas demais para acompanhar as setas."),
    ],
    studentQuestions: [{ question: "Se a velocidade escalar é constante, por que há aceleração?", answer: "Porque a direção da velocidade muda o tempo todo; a aceleração centrípeta é essa mudança de direção." }],
  },

  "fisica-em1-07-leis-de-newton": {
    kind: "blocks",
    title: "A empurra B",
    goal: "Ver a 2ª lei no conjunto e o par ação–reação entre os blocos.",
    params: P({ F: 20, mA: 3, mB: 2, mu: 0 }),
    experiments: [
      ex("e1", "O problema da aula", "20 N em A (3 kg), que empurra B (2 kg), sem atrito.", { F: 20, mA: 3, mB: 2, mu: 0 }, "Qual a aceleração? Que força A faz em B, e B em A?", "a = 20 ÷ 5 = 4,0 m/s². A empurra B com 8,0 N e B empurra A com 8,0 N para trás: mesmo módulo, sentidos opostos (3ª lei)."),
      ex("e2", "Trocando as massas", "Agora A tem 2 kg e B tem 3 kg.", { F: 20, mA: 2, mB: 3, mu: 0 }, "A aceleração muda? E a força entre eles?", "a continua 4,0 m/s² (a massa total é a mesma), mas a força entre eles sobe para 12 N: B, mais pesado, precisa de mais força."),
      ex("e3", "Dobrando a força", "Volte às massas originais e aplique 40 N.", { F: 40, mA: 3, mB: 2, mu: 0 }, "O que dobra?", "Tudo dobra: a = 8,0 m/s² e a força entre os blocos 16 N."),
      ex("e4", "Com atrito", "Volte a 20 N e coloque atrito μ = 0,2 nos dois blocos.", { F: 20, mA: 3, mB: 2, mu: 0.2 }, "A aceleração cai. E a força entre os blocos?", "a cai para 2,0 m/s² (o atrito total é 10 N), mas a força entre os blocos continua 8,0 N: B precisa de 4 N para acelerar e 4 N para vencer o atrito."),
    ],
    studentQuestions: [{ question: "Se ação e reação são iguais, por que os blocos se movem?", answer: "Porque agem em corpos diferentes: o par não se cancela. Quem acelera o conjunto é a força F." }],
  },

  "fisica-em1-08-atrito-plano-inclinado": {
    kind: "incline",
    title: "O bloco na rampa",
    goal: "Decompor o peso e decidir se o bloco desliza comparando tg θ com μ.",
    params: P({ ang: 30, m: 2, mu: 0.2, g: 10 }),
    experiments: [
      ex("e1", "O problema da aula", "Bloco de 2 kg numa rampa de 30°, com μ = 0,20.", { ang: 30, m: 2, mu: 0.2, g: 10 }, "Quanto valem a normal, o atrito e a aceleração?", "N ≈ 17,3 N, atrito ≈ 3,5 N e a ≈ 3,3 m/s² rampa abaixo."),
      ex("e2", "O dobro da massa", "Mesma rampa, bloco de 4 kg.", { ang: 30, m: 4, mu: 0.2, g: 10 }, "Ele desce mais rápido?", "Não: a = g(sen θ − μ cos θ) ≈ 3,3 m/s² não depende da massa. A normal e o atrito dobram."),
      ex("e3", "Muito atrito", "Volte a 2 kg e use μ = 0,70.", { ang: 30, m: 2, mu: 0.7, g: 10 }, "O bloco desliza?", "Não: tg 30° ≈ 0,58 < 0,70. O atrito estático equilibra a componente do peso, 10 N."),
      ex("e4", "Inclinando mais", "Com μ = 0,70, aumente a rampa para 36°.", { ang: 36, m: 2, mu: 0.7, g: 10 }, "Agora desliza?", "Sim, devagar: tg 36° ≈ 0,73 > 0,70, e a ≈ 0,2 m/s²."),
    ],
    studentQuestions: [{ question: "Por que a normal não é igual ao peso?", answer: "No plano inclinado, a normal equilibra só a componente do peso perpendicular ao plano, mg cos θ." }],
  },

  "fisica-em1-09-trabalho-energia-potencia": {
    kind: "work",
    title: "O carro acelerando",
    goal: "Ver o trabalho da força resultante virar energia cinética, joule por joule.",
    params: P({ m: 1000, F: 2000, t: 10 }),
    experiments: [
      ex("e1", "O problema da aula", "Carro de 1 000 kg, força resultante de 2 000 N durante 10 s.", { m: 1000, F: 2000, t: 10 }, "Qual o trabalho, a energia cinética final e a potência média?", "W = 2 000 N × 100 m = 2,0 × 10⁵ J = Ec final (v = 20 m/s). Potência média 2,0 × 10⁴ W ≈ 27 cv."),
      ex("e2", "Metade do tempo", "A mesma força por 5 s.", { m: 1000, F: 2000, t: 5 }, "O trabalho cai pela metade?", "Cai a um quarto: d = 25 m, W = 5,0 × 10⁴ J. A distância cresce com t²."),
      ex("e3", "Carro mais leve", "Volte a 10 s, com um carro de 500 kg.", { m: 500, F: 2000, t: 10 }, "O que muda?", "a = 4 m/s², v = 40 m/s, d = 200 m: W = Ec = 4,0 × 10⁵ J e potência média de 4,0 × 10⁴ W."),
      ex("e4", "Mais força", "1 000 kg com 4 000 N por 10 s.", { m: 1000, F: 4000, t: 10 }, "Dobrar a força dobra a energia?", "Quadruplica: d dobra e F dobra, W = 8,0 × 10⁵ J."),
    ],
    studentQuestions: [{ question: "A potência é constante?", answer: "Não: com força constante, P = F·v cresce com a velocidade. A potência média é W/t." }],
  },

  "fisica-em1-10-conservacao-energia": {
    kind: "energy_ramp",
    title: "O skatista na rampa",
    goal: "Ver a energia potencial virar cinética e, na pista real, parte dela virar calor.",
    params: P({ h: 5, m: 60, loss: 0, g: 10 }),
    experiments: [
      ex("e1", "Sem atrito", "Skatista de 60 kg no alto de uma rampa de 5 m, sem atrito.", { h: 5, m: 60, loss: 0, g: 10 }, "Com que velocidade ele chega ao chão?", "Ep = 3,0 × 10³ J vira toda cinética: v = √(2gh) = 10 m/s."),
      ex("e2", "Pista real", "Coloque 36% de energia dissipada.", { h: 5, m: 60, loss: 36, g: 10 }, "Quanta energia virou calor? Qual a velocidade no chão?", "1,08 × 10³ J dissipados; sobram 1,92 × 10³ J de cinética e ele chega a 8,0 m/s."),
      ex("e3", "Skatista mais pesado", "Sem atrito, skatista de 90 kg.", { h: 5, m: 90, loss: 0, g: 10 }, "Ele chega mais rápido?", "Não: chega a 10 m/s também. A massa aparece dos dois lados de mgh = mv²/2 e se cancela."),
      ex("e4", "Rampa 4 vezes mais alta", "Sem atrito, rampa de 20 m.", { h: 20, m: 60, loss: 0, g: 10 }, "A velocidade quadruplica?", "Só dobra: v = √(2·10·20) = 20 m/s, porque v cresce com √h."),
    ],
    studentQuestions: [{ question: "Para onde vai a energia dissipada?", answer: "Vira principalmente energia térmica (aquecimento das rodas, rolamentos e pista) e um pouco de som." }],
  },

  "fisica-em1-11-quantidade-de-movimento": {
    kind: "collision",
    title: "Os vagões no pátio",
    goal: "Ver a quantidade de movimento se conservar em todo choque, e a energia cinética só no elástico.",
    params: P({ mA: 2, vA: 3, mB: 1, vB: 0, e: 0 }),
    experiments: [
      ex("e1", "O problema da aula", "Vagão de 2 t a 3 m/s engata num de 1 t parado.", { mA: 2, vA: 3, mB: 1, vB: 0, e: 0 }, "Qual a velocidade depois? A energia cinética se conserva?", "v' = 6 000 ÷ 3 000 = 2,0 m/s. A quantidade de movimento se conserva; a energia cinética cai de 9,0 kJ para 6,0 kJ (3,0 kJ dissipados)."),
      ex("e2", "Choque elástico", "Mesmos vagões, agora sem engatar (choque elástico).", { mA: 2, vA: 3, mB: 1, vB: 0, e: 1 }, "Como ficam as velocidades?", "A segue a 1,0 m/s e B sai a 4,0 m/s. Quantidade de movimento (6 000 kg·m/s) e energia cinética (9,0 kJ) se conservam."),
      ex("e3", "Massas iguais", "Dois vagões de 1 t, choque elástico, B parado.", { mA: 1, vA: 3, mB: 1, vB: 0, e: 1 }, "O que acontece com A?", "A para e B sai com 3 m/s: as velocidades se trocam."),
      ex("e4", "De frente, engatando", "A (2 t) a 3 m/s e B (1 t) a 6 m/s em sentido contrário, engatando.", { mA: 2, vA: 3, mB: 1, vB: -6, e: 0 }, "Para onde vão depois?", "Ficam parados: a quantidade de movimento total é 6 000 − 6 000 = 0. Toda a energia cinética (27 kJ) é dissipada."),
    ],
    studentQuestions: [{ question: "Se a energia cinética diminui, a quantidade de movimento não deveria diminuir também?", answer: "Não: a quantidade de movimento é vetorial e só muda com impulso externo; as forças do engate são internas." }],
  },

  "fisica-em1-12-gravitacao-kepler": {
    kind: "orbit",
    title: "Satélites ao redor da Terra",
    goal: "Ver que órbitas maiores têm períodos muito maiores, com T²/r³ constante (3ª lei de Kepler).",
    params: P({ r: 42.2 }),
    experiments: [
      ex("e1", "Satélite geoestacionário", "Órbita de raio 42,2 mil km.", { r: 42.2 }, "Qual o período? A que altitude ele está?", "T ≈ 24 h, por isso ele fica parado em relação ao solo. Altitude ≈ 36 mil km (42,2 − 6,4)."),
      ex("e2", "Estação Espacial", "Órbita baixa, raio 6,8 mil km.", { r: 6.8 }, "Quanto tempo leva uma volta?", "Cerca de 93 minutos, a ≈ 7,7 km/s. Os astronautas veem 16 nasceres do sol por dia."),
      ex("e3", "Satélites de GPS", "Raio de 26,6 mil km.", { r: 26.6 }, "O período é maior ou menor que o do geoestacionário?", "Menor: ≈ 12 h (duas voltas por dia)."),
      ex("e4", "A Lua", "Raio de 384 mil km.", { r: 384 }, "Quanto tempo a Lua leva para dar uma volta?", "≈ 27 dias. E T²/r³ é o mesmo número para todos os satélites da Terra."),
    ],
    studentQuestions: [{ question: "Por que os astronautas flutuam se a gravidade lá é quase 90% da do chão?", answer: "Porque estão em queda livre junto com a estação, caindo em volta da Terra." }],
  },

  "modelo-matematica-funcao-quadratica": {
    kind: "quadratic",
    title: "Mexendo em a, b e c",
    goal: "Relacionar os coeficientes com a concavidade, as raízes e o vértice da parábola.",
    params: P({ a: 1, b: -4, c: 3 }),
    experiments: [
      ex("e1", "A função da aula", "f(x) = x² − 4x + 3.", { a: 1, b: -4, c: 3 }, "Onde estão as raízes e o vértice?", "Δ = 4; raízes x = 1 e x = 3; vértice V(2, −1); corta o eixo y em 3."),
      ex("e2", "Subindo o c", "Mude c para 4.", { a: 1, b: -4, c: 4 }, "Quantas raízes ficam?", "Uma raiz dupla, x = 2: Δ = 0 e o vértice V(2, 0) encosta no eixo x."),
      ex("e3", "Ainda mais alto", "c = 5.", { a: 1, b: -4, c: 5 }, "E agora?", "Nenhuma raiz real: Δ = −4 < 0, a parábola fica toda acima do eixo x, com vértice V(2, 1)."),
      ex("e4", "Concavidade para baixo", "f(x) = −x² + 4x − 3.", { a: -1, b: 4, c: -3 }, "O que muda no gráfico?", "A parábola vira de boca para baixo (a < 0): mesmas raízes 1 e 3, vértice V(2, 1) agora é ponto de máximo."),
    ],
    studentQuestions: [{ question: "O que o c indica no gráfico?", answer: "O ponto em que a parábola corta o eixo y: f(0) = c." }],
  },

  "modelo-matematica-circulo-arco-setor": {
    kind: "circle_sector",
    title: "A fração da volta",
    goal: "Ver que o arco e a área do setor são a mesma fração (α/360) do contorno e da área do círculo.",
    params: P({ R: 12, alpha: 60 }),
    experiments: [
      ex("e1", "O exercício 4", "Raio 12 cm e ângulo de 60°.", { R: 12, alpha: 60 }, "Que fração da volta? Quanto mede o arco?", "1/6 da volta; o arco é 1/6 de 24π, ou seja, 4π ≈ 12,57 cm."),
      ex("e2", "Dobrando o ângulo", "Mesmo raio, ângulo de 120°.", { R: 12, alpha: 120 }, "O que acontece com o arco e com a área do setor?", "Os dois dobram: o arco vai a 8π ≈ 25,1 cm e o setor de 24π para 48π cm². Ângulo e pedaço são proporcionais."),
      ex("e3", "Dobrando o raio", "Volte a 60° e mude o raio para 24 cm.", { R: 24, alpha: 60 }, "O arco dobra? E a área do setor?", "O arco dobra (8π), mas a área do setor fica 4 vezes maior (de 24π para 96π cm²): a área usa o raio ao quadrado."),
      ex("e4", "Um quarto de pizza", "Raio 8 cm, ângulo de 90° (exercício 7).", { R: 8, alpha: 90 }, "Qual é a área do setor?", "1/4 de 64π = 16π ≈ 50,27 cm². Com π ≈ 3,14 dá 50,24 cm²."),
    ],
    studentQuestions: [{ question: "Por que a área do setor cresce mais depressa que o arco quando aumento o raio?", answer: "O arco usa R (comprimento) e a área usa R² (área): dobrando o raio, o arco dobra e a área quadruplica." }],
  },

  "exemplo-pendulo-simples": {
    kind: "pendulum",
    title: "O período do pêndulo",
    goal: "Ver que o período depende do comprimento e da gravidade, e só da amplitude quando ela é grande.",
    params: P({ L: 1, amp: 10, g: 9.8 }),
    experiments: [
      ex("e1", "Pequenas oscilações", "Fio de 1 m, amplitude de 10°.", { L: 1, amp: 10, g: 9.8 }, "Qual o período? Bate com 2π√(ℓ/g)?", "T₀ = 2π√(1/9,8) ≈ 2,01 s; o período medido é praticamente igual (2,01 s)."),
      ex("e2", "Fio 4 vezes maior", "Comprimento de 4 m.", { L: 4, amp: 10, g: 9.8 }, "O período quadruplica?", "Só dobra: T ≈ 4,0 s, porque T cresce com √ℓ."),
      ex("e3", "Amplitude grande", "Volte a 1 m e solte de 60°.", { L: 1, amp: 60, g: 9.8 }, "A fórmula ainda vale?", "Não exatamente: o período medido é ≈ 2,15 s, uns 7% maior. A aproximação sen θ ≈ θ só vale para ângulos pequenos."),
      ex("e4", "Na Lua", "1 m, 10°, na Lua.", { L: 1, amp: 10, g: 1.6 }, "Mais rápido ou mais lento?", "Mais lento: T ≈ 5,0 s, porque a gravidade é menor."),
    ],
    studentQuestions: [{ question: "E a massa da esfera?", answer: "Não aparece no período: a massa se cancela na equação do movimento." }],
  },

  "exemplo-combustao-metano": {
    kind: "stoichiometry",
    title: "Queimando metano, molécula a molécula",
    goal: "Ver os átomos se rearranjarem sem sumir e entender reagente limitante.",
    params: P({ reaction: 0, n1: 1, n2: 2 }),
    experiments: [
      ex("e1", "A equação da aula", "1 molécula de metano e 2 de oxigênio.", { reaction: 0, n1: 1, n2: 2 }, "Quais produtos se formam? Algum átomo some?", "1 CO₂ e 2 H₂O. Nenhum átomo some: 1 C, 4 H e 4 O dos dois lados (conservação da massa)."),
      ex("e2", "Pouco oxigênio", "2 moléculas de metano e só 2 de oxigênio.", { reaction: 0, n1: 2, n2: 2 }, "As duas moléculas de metano queimam?", "Não: o O₂ é o reagente limitante. Só 1 CH₄ queima e sobra 1 CH₄ sem reagir."),
      ex("e3", "Oxigênio em excesso", "1 metano e 5 oxigênios.", { reaction: 0, n1: 1, n2: 5 }, "O que sobra?", "Forma 1 CO₂ e 2 H₂O e sobram 3 O₂ em excesso. Agora o limitante é o metano."),
      ex("e4", "Outra reação: formação da água", "2 H₂ e 1 O₂.", { reaction: 1, n1: 2, n2: 1 }, "Quantas moléculas de água?", "2 H₂O: 2 H₂ + O₂ → 2 H₂O, proporção 2 : 1 : 2."),
    ],
    studentQuestions: [{ question: "Por que não escrever CH₄ + O₂ → CO₂ + H₂O?", answer: "Porque sobrariam átomos de um lado: a equação precisa ter o mesmo número de cada átomo nos dois lados." }],
  },

  "modelo-biologia-fotossintese": {
    kind: "photosynthesis",
    title: "A elódea na luz",
    goal: "Medir a fotossíntese pelas bolhas de O₂ e descobrir qual fator está limitando a taxa.",
    params: P({ light: 60, co2: 50, temp: 25 }),
    experiments: [
      ex("e1", "Situação inicial", "Luz a 60%, CO₂ a 50% e 25 °C. Conte as bolhas.", { light: 60, co2: 50, temp: 25 }, "Qual fator está limitando a fotossíntese?", "A luz: a taxa é de cerca de 60 bolhas/min e sobe se aumentarmos a luz."),
      ex("e2", "Mais luz", "Luz a 100%.", { light: 100, co2: 50, temp: 25 }, "A taxa sobe na mesma proporção?", "Sobe só até ≈ 75 bolhas/min: agora o CO₂ passou a ser o fator limitante."),
      ex("e3", "Mais CO₂", "Luz e CO₂ a 100%.", { light: 100, co2: 100, temp: 25 }, "Ainda dá para aumentar?", "Chega a ≈ 84 bolhas/min e para: o limite agora é a temperatura (a velocidade das enzimas)."),
      ex("e4", "Água quente demais", "Tudo a 100%, mas a 45 °C.", { light: 100, co2: 100, temp: 45 }, "O que acontece com as bolhas?", "Quase param: acima de ≈ 40 °C as enzimas da fotossíntese se desnaturam."),
      ex("e5", "No escuro", "Apague a luz (0%).", { light: 0, co2: 100, temp: 25 }, "Sai alguma bolha?", "Não: sem luz não há fase fotoquímica, nem fotólise da água, nem O₂."),
    ],
    studentQuestions: [{ question: "As bolhas são de quê?", answer: "De gás oxigênio, vindo da fotólise da água na fase fotoquímica." }],
  },
};
