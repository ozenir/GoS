/**
 * Catálogo de simuladores (Física, Matemática, Química e Biologia).
 *
 * Cada aula pode ter UM simulador, escolhido deste catálogo e aberto pelo
 * botão "Simular" da apresentação. Aqui ficam os parâmetros de cada
 * simulador (rótulo, unidade, limites e a cor da grandeza), usados pela
 * IA ao preparar a aula, pela validação e pela interface.
 */

/** Uma cor por grandeza: a mesma no simulador, nos controles e nos resultados. */
export const QCOLOR = {
  white: "#ffffff",
  gold: "#f5b301",
  cyan: "#3fd5f2",
  orange: "#ff9b3d",
  pink: "#ff74c4",
  coral: "#ff6b5e",
  lilac: "#b996ff",
  mint: "#45dc9c",
  periwinkle: "#8aa6ff",
  sand: "#e7c79a",
  lime: "#c6f05a",
  sky: "#7fc8ff",
} as const;

export const SIM_KINDS = [
  "speed_scale",
  "kinematics",
  "projectile",
  "circular",
  "blocks",
  "incline",
  "work",
  "energy_ramp",
  "pendulum",
  "collision",
  "orbit",
  "vectors",
  "pulleys",
  "curve",
  "spring",
  "knot",
  "lever",
  "pressure",
  "buoyancy",
  "flow",
  "quadratic",
  "circle_sector",
  "stoichiometry",
  "photosynthesis",
] as const;
export type SimKind = (typeof SIM_KINDS)[number];

export interface SimParamSpec {
  key: string;
  label: string;
  /** Símbolo exibido (Unicode, sem LaTeX). */
  symbol: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  color: string;
  /** Escolha entre opções fixas (o valor é o número da opção). */
  choices?: { value: number; label: string }[];
  /** Controle deslizante em escala logarítmica. */
  log?: boolean;
}

export interface SimSpec {
  kind: SimKind;
  title: string;
  subject: "Física" | "Matemática" | "Química" | "Biologia";
  /** O que o simulador mostra (texto para a IA escolher e para o professor). */
  description: string;
  params: SimParamSpec[];
}

const C = QCOLOR;
const G_CHOICES = [
  { value: 10, label: "Terra (10)" },
  { value: 9.8, label: "Terra (9,8)" },
  { value: 1.6, label: "Lua" },
  { value: 3.7, label: "Marte" },
  { value: 24.8, label: "Júpiter" },
];

export const SIM_SPECS: Record<SimKind, SimSpec> = {
  speed_scale: {
    kind: "speed_scale",
    title: "Régua de velocidades e ordens de grandeza",
    subject: "Física",
    description:
      "Converte uma velocidade de km/h para m/s (÷ 3,6), escreve em notação científica e a posiciona numa régua logarítmica (potências de 10) ao lado de referências (caracol, pessoa, guepardo, avião, som, satélite, luz). Mostra quantas vezes a referência escolhida é mais rápida e a ordem de grandeza da razão. Use em aulas de grandezas, unidades, notação científica e ordem de grandeza.",
    params: [
      { key: "v", label: "Velocidade", symbol: "v", unit: "km/h", min: 0.01, max: 100000, step: 0.01, default: 108, color: C.gold, log: true },
      { key: "ref", label: "Comparar com", symbol: "ref", unit: "", min: 0, max: 4, step: 1, default: 0, color: C.cyan, choices: [
        { value: 0, label: "Luz" }, { value: 1, label: "Som no ar" }, { value: 2, label: "Avião comercial" }, { value: 3, label: "Pessoa andando" }, { value: 4, label: "Satélite (ISS)" },
      ] },
    ],
  },
  kinematics: {
    kind: "kinematics",
    title: "Movimento retilíneo: MU, MUV e encontro",
    subject: "Física",
    description:
      "Um ou dois móveis numa estrada reta, com posição inicial, velocidade e aceleração constantes. Mostra a animação na estrada e os gráficos s × t e v × t sendo traçados, o instante e a posição de encontro e, na frenagem, o tempo e a distância até parar. Use em MU, MUV, funções horárias, Torricelli e encontro de móveis.",
    params: [
      { key: "units", label: "Unidades", symbol: "", unit: "", min: 0, max: 1, step: 1, default: 0, color: C.white, choices: [{ value: 0, label: "metros e segundos" }, { value: 1, label: "km e horas" }] },
      { key: "sA", label: "Posição inicial de A", symbol: "s₀ᴬ", unit: "m ou km", min: -500, max: 500, step: 1, default: 0, color: C.gold },
      { key: "vA", label: "Velocidade inicial de A", symbol: "v₀ᴬ", unit: "m/s ou km/h", min: -150, max: 150, step: 1, default: 20, color: C.gold },
      { key: "aA", label: "Aceleração de A", symbol: "aᴬ", unit: "m/s² ou km/h²", min: -50, max: 50, step: 0.5, default: 0, color: C.orange },
      { key: "bOn", label: "Segundo móvel (B)", symbol: "", unit: "", min: 0, max: 1, step: 1, default: 0, color: C.cyan, choices: [{ value: 0, label: "Só A" }, { value: 1, label: "A e B" }] },
      { key: "sB", label: "Posição inicial de B", symbol: "s₀ᴮ", unit: "m ou km", min: -500, max: 500, step: 1, default: 100, color: C.cyan },
      { key: "vB", label: "Velocidade inicial de B", symbol: "v₀ᴮ", unit: "m/s ou km/h", min: -150, max: 150, step: 1, default: -10, color: C.cyan },
      { key: "aB", label: "Aceleração de B", symbol: "aᴮ", unit: "m/s² ou km/h²", min: -50, max: 50, step: 0.5, default: 0, color: C.sky },
      { key: "stop", label: "Ao frear", symbol: "", unit: "", min: 0, max: 1, step: 1, default: 0, color: C.coral, choices: [{ value: 0, label: "Segue a função" }, { value: 1, label: "Para ao chegar a v = 0" }] },
      { key: "tMax", label: "Tempo observado", symbol: "t", unit: "s ou h", min: 1, max: 30, step: 0.5, default: 10, color: C.pink },
    ],
  },
  projectile: {
    kind: "projectile",
    title: "Lançamento oblíquo, horizontal e vertical",
    subject: "Física",
    description:
      "Lança uma bola com velocidade inicial, ângulo e altura de saída escolhidos, em vários planetas. Mostra a trajetória, as componentes vₓ (constante) e vᵧ (variável) da velocidade, marcas a cada 0,25 s, tempo de voo, alcance e altura máxima, e guarda os lançamentos anteriores para comparar. Ângulo 90° = lançamento vertical; ângulo 0° com altura = lançamento horizontal; velocidade 0 com altura = queda livre. Pode ter uma bandeira-alvo.",
    params: [
      { key: "v0", label: "Velocidade inicial", symbol: "v₀", unit: "m/s", min: 0, max: 60, step: 1, default: 20, color: C.white },
      { key: "ang", label: "Ângulo de lançamento", symbol: "θ", unit: "°", min: 0, max: 90, step: 1, default: 45, color: C.orange },
      { key: "h0", label: "Altura de saída", symbol: "h₀", unit: "m", min: 0, max: 80, step: 1, default: 0, color: C.sand },
      { key: "g", label: "Gravidade", symbol: "g", unit: "m/s²", min: 1.6, max: 24.8, step: 0.1, default: 10, color: C.periwinkle, choices: G_CHOICES },
      { key: "target", label: "Bandeira-alvo (0 = sem alvo)", symbol: "", unit: "m", min: 0, max: 300, step: 0.1, default: 0, color: C.coral },
    ],
  },
  circular: {
    kind: "circular",
    title: "Movimento circular uniforme",
    subject: "Física",
    description:
      "Roda girando com raio e frequência escolhidos. Mostra um ponto da borda com a velocidade tangencial (v) e a aceleração centrípeta (a꜀, apontando para o centro), o ângulo varrido, o período T, a velocidade angular ω, v = ωR e a꜀ = v²/R. Tem câmera lenta. Use em MCU, período, frequência, radiano e aceleração centrípeta.",
    params: [
      { key: "R", label: "Raio", symbol: "R", unit: "m", min: 0.05, max: 5, step: 0.05, default: 0.35, color: C.white },
      { key: "f", label: "Frequência", symbol: "f", unit: "Hz (voltas/s)", min: 0.1, max: 5, step: 0.1, default: 2, color: C.pink },
      { key: "slow", label: "Câmera lenta", symbol: "", unit: "", min: 0.05, max: 1, step: 0.05, default: 0.25, color: C.sand, choices: [{ value: 1, label: "Tempo real" }, { value: 0.25, label: "4× mais lento" }, { value: 0.1, label: "10× mais lento" }] },
    ],
  },
  blocks: {
    kind: "blocks",
    title: "Leis de Newton: blocos encostados",
    subject: "Física",
    description:
      "Força horizontal F empurrando o bloco A, que empurra o bloco B, com atrito opcional. Mostra a aceleração do conjunto (2ª lei), os diagramas de corpo livre separados de A e de B e o par ação–reação entre eles (3ª lei), com os blocos se movendo. Use em leis de Newton, força resultante e ação e reação.",
    params: [
      { key: "F", label: "Força aplicada em A", symbol: "F", unit: "N", min: 0, max: 100, step: 1, default: 20, color: C.white },
      { key: "mA", label: "Massa de A", symbol: "mᴬ", unit: "kg", min: 0.5, max: 20, step: 0.5, default: 3, color: C.gold },
      { key: "mB", label: "Massa de B", symbol: "mᴮ", unit: "kg", min: 0.5, max: 20, step: 0.5, default: 2, color: C.cyan },
      { key: "mu", label: "Coeficiente de atrito", symbol: "μ", unit: "", min: 0, max: 0.8, step: 0.05, default: 0, color: C.coral },
    ],
  },
  incline: {
    kind: "incline",
    title: "Plano inclinado com atrito",
    subject: "Física",
    description:
      "Bloco num plano inclinado com ângulo, massa e coeficiente de atrito escolhidos. Mostra o peso e suas componentes (paralela e perpendicular ao plano), a normal e o atrito, diz se o bloco desliza ou fica parado (tg θ comparada a μ) e anima a descida com a aceleração resultante. Use em plano inclinado, decomposição de forças e atrito.",
    params: [
      { key: "ang", label: "Inclinação", symbol: "θ", unit: "°", min: 0, max: 60, step: 1, default: 30, color: C.orange },
      { key: "m", label: "Massa do bloco", symbol: "m", unit: "kg", min: 0.5, max: 20, step: 0.5, default: 2, color: C.white },
      { key: "mu", label: "Coeficiente de atrito", symbol: "μ", unit: "", min: 0, max: 1, step: 0.01, default: 0.2, color: C.coral },
      { key: "g", label: "Gravidade", symbol: "g", unit: "m/s²", min: 1.6, max: 24.8, step: 0.1, default: 10, color: C.periwinkle, choices: G_CHOICES },
    ],
  },
  work: {
    kind: "work",
    title: "Trabalho, energia cinética e potência",
    subject: "Física",
    description:
      "Carro que parte do repouso sob uma força resultante constante. Mostra, enquanto ele anda, a distância, a velocidade, o trabalho W = F·d e a energia cinética crescendo juntos (teorema trabalho–energia), e a potência média e instantânea. Use em trabalho, energia cinética e potência.",
    params: [
      { key: "m", label: "Massa do carro", symbol: "m", unit: "kg", min: 100, max: 3000, step: 50, default: 1000, color: C.white },
      { key: "F", label: "Força resultante", symbol: "F", unit: "N", min: 100, max: 10000, step: 100, default: 2000, color: C.gold },
      { key: "t", label: "Tempo de aplicação", symbol: "t", unit: "s", min: 1, max: 30, step: 1, default: 10, color: C.pink },
    ],
  },
  energy_ramp: {
    kind: "energy_ramp",
    title: "Conservação da energia mecânica (rampa de skate)",
    subject: "Física",
    description:
      "Skatista que parte do repouso no alto de uma rampa e desce até o chão. Mostra barras de energia potencial, cinética e dissipada mudando ao longo da descida, a velocidade em cada altura e, com perdas por atrito, quanta energia foi dissipada. Use em energia potencial gravitacional, conservação e dissipação da energia mecânica.",
    params: [
      { key: "h", label: "Altura da rampa", symbol: "h", unit: "m", min: 1, max: 20, step: 0.5, default: 5, color: C.lilac },
      { key: "m", label: "Massa do skatista", symbol: "m", unit: "kg", min: 20, max: 120, step: 1, default: 60, color: C.white },
      { key: "loss", label: "Energia dissipada no percurso", symbol: "perda", unit: "%", min: 0, max: 80, step: 1, default: 0, color: C.coral },
      { key: "g", label: "Gravidade", symbol: "g", unit: "m/s²", min: 1.6, max: 24.8, step: 0.1, default: 10, color: C.periwinkle, choices: G_CHOICES },
    ],
  },
  pendulum: {
    kind: "pendulum",
    title: "Pêndulo simples",
    subject: "Física",
    description:
      "Pêndulo com comprimento, amplitude e gravidade escolhidos, integrado numericamente (vale também para amplitudes grandes). Mostra o ângulo, a velocidade, o gráfico θ × t, o período medido e o período de pequenas oscilações T₀ = 2π√(ℓ/g), evidenciando que T não depende da massa e só depende da amplitude quando ela é grande. Use em pêndulo, MHS e período.",
    params: [
      { key: "L", label: "Comprimento do fio", symbol: "ℓ", unit: "m", min: 0.1, max: 5, step: 0.05, default: 1, color: C.white },
      { key: "amp", label: "Amplitude", symbol: "θ₀", unit: "°", min: 1, max: 170, step: 1, default: 10, color: C.orange },
      { key: "g", label: "Gravidade", symbol: "g", unit: "m/s²", min: 1.6, max: 24.8, step: 0.1, default: 9.8, color: C.periwinkle, choices: G_CHOICES },
    ],
  },
  collision: {
    kind: "collision",
    title: "Colisões e quantidade de movimento",
    subject: "Física",
    description:
      "Dois vagões num trilho, com massas e velocidades escolhidas, num choque elástico, parcialmente elástico ou perfeitamente inelástico (engatam). Mostra as velocidades antes e depois, barras da quantidade de movimento (conservada) e da energia cinética (conservada só no choque elástico) e a energia dissipada. Use em impulso, quantidade de movimento e colisões.",
    params: [
      { key: "mA", label: "Massa de A", symbol: "mᴬ", unit: "t", min: 0.5, max: 10, step: 0.5, default: 2, color: C.gold },
      { key: "vA", label: "Velocidade de A", symbol: "vᴬ", unit: "m/s", min: -6, max: 6, step: 0.5, default: 3, color: C.gold },
      { key: "mB", label: "Massa de B", symbol: "mᴮ", unit: "t", min: 0.5, max: 10, step: 0.5, default: 1, color: C.cyan },
      { key: "vB", label: "Velocidade de B", symbol: "vᴮ", unit: "m/s", min: -6, max: 6, step: 0.5, default: 0, color: C.cyan },
      { key: "e", label: "Tipo de choque", symbol: "e", unit: "", min: 0, max: 1, step: 0.5, default: 0, color: C.coral, choices: [{ value: 1, label: "Elástico" }, { value: 0.5, label: "Parcialmente elástico" }, { value: 0, label: "Engatam (inelástico)" }] },
    ],
  },
  orbit: {
    kind: "orbit",
    title: "Órbitas e leis de Kepler",
    subject: "Física",
    description:
      "Satélite em órbita circular da Terra com raio escolhido, comparado com órbitas de referência (Estação Espacial, GPS, geoestacionária e Lua). Mostra o período (3ª lei de Kepler, T² ∝ r³), a velocidade orbital, a altitude, a gravidade naquela altura e a constante T²/r³. Use em gravitação universal, satélites e leis de Kepler.",
    params: [
      { key: "r", label: "Raio da órbita", symbol: "r", unit: "mil km", min: 6.6, max: 400, step: 0.1, default: 42.2, color: C.white, log: true },
    ],
  },
  vectors: {
    kind: "vectors",
    title: "Soma e decomposição de vetores",
    subject: "Física",
    description:
      "Dois vetores A e B, com módulos e direções (ângulo com o eixo x) escolhidos. Mostra as componentes x e y de cada um, a regra do polígono (B levado para a ponta de A) e do paralelogramo, e a resultante (soma ou diferença) com módulo e direção. Use em vetores, composição de velocidades e decomposição de forças.",
    params: [
      { key: "a", label: "Módulo de A", symbol: "A", unit: "", min: 0, max: 10, step: 0.5, default: 4, color: C.gold },
      { key: "angA", label: "Direção de A", symbol: "α", unit: "°", min: -180, max: 180, step: 5, default: 0, color: C.gold },
      { key: "b", label: "Módulo de B", symbol: "B", unit: "", min: 0, max: 10, step: 0.5, default: 3, color: C.cyan },
      { key: "angB", label: "Direção de B", symbol: "β", unit: "°", min: -180, max: 180, step: 5, default: 90, color: C.cyan },
      { key: "op", label: "Operação", symbol: "", unit: "", min: 0, max: 1, step: 1, default: 0, color: C.coral, choices: [{ value: 0, label: "A + B" }, { value: 1, label: "A − B" }] },
    ],
  },
  pulleys: {
    kind: "pulleys",
    title: "Polias e talhas",
    subject: "Física",
    description:
      "Carga erguida com velocidade constante por uma polia fixa e n polias móveis em série (cada móvel divide a força por 2). Mostra a força que a pessoa faz, a tração em cada trecho de corda, quanto de corda é puxado e o trabalho (igual a mgh: a polia não economiza energia). Use em polias, máquinas simples e trabalho.",
    params: [
      { key: "n", label: "Polias móveis", symbol: "n", unit: "", min: 0, max: 4, step: 1, default: 2, color: C.lilac },
      { key: "m", label: "Massa da carga", symbol: "m", unit: "kg", min: 1, max: 200, step: 1, default: 40, color: C.white },
      { key: "h", label: "Altura a subir", symbol: "h", unit: "m", min: 0.5, max: 5, step: 0.5, default: 2, color: C.mint },
      { key: "g", label: "Gravidade", symbol: "g", unit: "m/s²", min: 1.6, max: 24.8, step: 0.1, default: 10, color: C.periwinkle, choices: G_CHOICES },
    ],
  },
  curve: {
    kind: "curve",
    title: "Carro na curva",
    subject: "Física",
    description:
      "Carro numa curva plana de raio R, visto de cima. Compara a força centrípeta necessária (mv²/R) com o atrito estático máximo (μmg) e mostra se o carro faz a curva ou derrapa pela tangente; calcula a velocidade máxima √(μgR). Use em força centrípeta, curvas e atrito.",
    params: [
      { key: "v", label: "Velocidade", symbol: "v", unit: "km/h", min: 10, max: 180, step: 1, default: 72, color: C.cyan },
      { key: "R", label: "Raio da curva", symbol: "R", unit: "m", min: 10, max: 400, step: 5, default: 80, color: C.white },
      { key: "mu", label: "Coeficiente de atrito", symbol: "μ", unit: "", min: 0.05, max: 1.2, step: 0.05, default: 0.6, color: C.coral },
      { key: "m", label: "Massa do carro", symbol: "m", unit: "kg", min: 500, max: 3000, step: 50, default: 1000, color: C.sand },
    ],
  },
  spring: {
    kind: "spring",
    title: "Lançador de mola",
    subject: "Física",
    description:
      "Mola de constante k comprimida de x lança um bloco de massa m num trilho sem atrito. Mostra a força elástica kx, a energia potencial elástica kx²/2 virando energia cinética (barras de energia) e a velocidade de lançamento x√(k/m). Use em lei de Hooke, energia potencial elástica e conservação da energia.",
    params: [
      { key: "k", label: "Constante elástica", symbol: "k", unit: "N/m", min: 10, max: 2000, step: 10, default: 400, color: C.lilac },
      { key: "x", label: "Compressão", symbol: "x", unit: "cm", min: 1, max: 40, step: 1, default: 10, color: C.orange },
      { key: "m", label: "Massa do bloco", symbol: "m", unit: "kg", min: 0.05, max: 5, step: 0.05, default: 0.5, color: C.white },
    ],
  },
  knot: {
    kind: "knot",
    title: "Equilíbrio de um ponto",
    subject: "Física",
    description:
      "Um peso P pendurado num nó preso ao teto por dois fios, que fazem ângulos α e β com a horizontal. Calcula as trações T₁ e T₂, mostra as forças no nó e o triângulo fechado de forças (resultante nula). Use em equilíbrio do ponto material, decomposição de forças e trações em cordas.",
    params: [
      { key: "P", label: "Peso pendurado", symbol: "P", unit: "N", min: 10, max: 1000, step: 10, default: 100, color: C.white },
      { key: "alpha", label: "Ângulo do fio 1 (esquerda)", symbol: "α", unit: "°", min: 5, max: 85, step: 1, default: 30, color: C.gold },
      { key: "beta", label: "Ângulo do fio 2 (direita)", symbol: "β", unit: "°", min: 5, max: 85, step: 1, default: 60, color: C.cyan },
    ],
  },
  lever: {
    kind: "lever",
    title: "Alavanca e momento de uma força",
    subject: "Física",
    description:
      "Barra de 4 m apoiada no meio, com uma massa de cada lado a distâncias escolhidas. Calcula os momentos (força × braço) de cada lado, diz se a barra fica em equilíbrio ou gira para o lado de maior momento e mostra a força no apoio. Use em momento de uma força, alavancas e equilíbrio do corpo extenso.",
    params: [
      { key: "m1", label: "Massa à esquerda", symbol: "m₁", unit: "kg", min: 0, max: 20, step: 0.5, default: 6, color: C.gold },
      { key: "d1", label: "Distância ao apoio (esquerda)", symbol: "d₁", unit: "m", min: 0, max: 2, step: 0.1, default: 1, color: C.gold },
      { key: "m2", label: "Massa à direita", symbol: "m₂", unit: "kg", min: 0, max: 20, step: 0.5, default: 3, color: C.cyan },
      { key: "d2", label: "Distância ao apoio (direita)", symbol: "d₂", unit: "m", min: 0, max: 2, step: 0.1, default: 2, color: C.cyan },
    ],
  },
  pressure: {
    kind: "pressure",
    title: "Pressão hidrostática e prensa hidráulica",
    subject: "Física",
    description:
      "À esquerda, um tanque com líquido escolhido e um mergulhador na profundidade h: pressão hidrostática ρgh e pressão total (Stevin). À direita, uma prensa hidráulica com razão de áreas A₂/A₁: a força F₁ no êmbolo menor vira F₂ = F₁·A₂/A₁, mas o êmbolo maior sobe menos (Pascal). Use em pressão, Stevin, Pascal e vasos comunicantes.",
    params: [
      { key: "rho", label: "Líquido", symbol: "ρ", unit: "kg/m³", min: 800, max: 13600, step: 1, default: 1000, color: C.sky, choices: [{ value: 800, label: "Óleo (800)" }, { value: 1000, label: "Água (1000)" }, { value: 1030, label: "Água do mar (1030)" }, { value: 13600, label: "Mercúrio (13600)" }] },
      { key: "h", label: "Profundidade", symbol: "h", unit: "m", min: 0, max: 50, step: 0.5, default: 10, color: C.mint },
      { key: "ratio", label: "Razão de áreas A₂/A₁", symbol: "A₂/A₁", unit: "", min: 1, max: 100, step: 1, default: 10, color: C.lilac },
      { key: "F1", label: "Força no êmbolo menor", symbol: "F₁", unit: "N", min: 10, max: 500, step: 10, default: 100, color: C.gold },
    ],
  },
  buoyancy: {
    kind: "buoyancy",
    title: "Empuxo e flutuação",
    subject: "Física",
    description:
      "Um bloco de volume V e densidade escolhida é solto num tanque com um líquido. Calcula o peso, o empuxo máximo (ρ_líq·V·g), diz se afunda ou flutua, a fração submersa (ρ_corpo/ρ_líq) e o peso aparente quando afunda. Use em empuxo, princípio de Arquimedes, densidade e flutuação.",
    params: [
      { key: "V", label: "Volume do bloco", symbol: "V", unit: "L", min: 0.1, max: 10, step: 0.1, default: 2, color: C.white },
      { key: "rhoC", label: "Densidade do bloco", symbol: "ρ_c", unit: "g/cm³", min: 0.1, max: 12, step: 0.05, default: 0.6, color: C.gold },
      { key: "rhoL", label: "Líquido", symbol: "ρ_L", unit: "g/cm³", min: 0.8, max: 13.6, step: 0.01, default: 1, color: C.sky, choices: [{ value: 0.8, label: "Óleo (0,80)" }, { value: 1, label: "Água (1,00)" }, { value: 1.03, label: "Água do mar (1,03)" }, { value: 13.6, label: "Mercúrio (13,6)" }] },
    ],
  },
  flow: {
    kind: "flow",
    title: "Escoamento num tubo: continuidade e Bernoulli",
    subject: "Física",
    description:
      "Água escoando num tubo horizontal com um estrangulamento (tubo de Venturi), com vazão e diâmetros escolhidos. Partículas mostram o escoamento: no trecho estreito elas andam mais depressa (continuidade, A₁v₁ = A₂v₂). Dois manômetros de coluna d'água mostram que onde a velocidade é maior a pressão é menor (Bernoulli): Δp = ½ρ(v₂² − v₁²). Use em vazão, equação da continuidade, Bernoulli, Venturi, mangueira apertada e sustentação.",
    params: [
      { key: "Q", label: "Vazão", symbol: "Q", unit: "L/s", min: 0.1, max: 10, step: 0.1, default: 2, color: C.sky },
      { key: "d1", label: "Diâmetro do tubo largo", symbol: "d₁", unit: "cm", min: 1, max: 15, step: 0.5, default: 5, color: C.gold },
      { key: "d2", label: "Diâmetro do estrangulamento", symbol: "d₂", unit: "cm", min: 0.5, max: 15, step: 0.5, default: 2.5, color: C.coral },
    ],
  },
  quadratic: {
    kind: "quadratic",
    title: "Função quadrática",
    subject: "Matemática",
    description:
      "Gráfico de f(x) = ax² + bx + c com controles para a, b e c. Mostra a concavidade, o discriminante Δ, as raízes, o vértice, o eixo de simetria e o ponto em que a parábola corta o eixo y, atualizando tudo em tempo real. Use em função do 2º grau, raízes, vértice e gráfico.",
    params: [
      { key: "a", label: "Coeficiente a", symbol: "a", unit: "", min: -5, max: 5, step: 0.1, default: 1, color: C.gold },
      { key: "b", label: "Coeficiente b", symbol: "b", unit: "", min: -12, max: 12, step: 0.5, default: -4, color: C.cyan },
      { key: "c", label: "Coeficiente c", symbol: "c", unit: "", min: -12, max: 12, step: 0.5, default: 3, color: C.mint },
    ],
  },
  circle_sector: {
    kind: "circle_sector",
    title: "Arco e setor circular",
    subject: "Matemática",
    description:
      "Círculo com um setor de ângulo central α e raio R ajustáveis. Mostra a fração da volta (α/360), o contorno 2πR, a área πR², o comprimento do arco, a área do setor e o perímetro do setor, com o arco e a fatia destacados no desenho. Use em comprimento da circunferência, área do círculo, comprimento de arco e área de setor circular.",
    params: [
      { key: "R", label: "Raio", symbol: "R", unit: "cm", min: 1, max: 30, step: 0.5, default: 12, color: C.cyan },
      { key: "alpha", label: "Ângulo central", symbol: "α", unit: "°", min: 0, max: 360, step: 1, default: 60, color: C.gold },
    ],
  },
  stoichiometry: {
    kind: "stoichiometry",
    title: "Reações químicas com moléculas",
    subject: "Química",
    description:
      "Moléculas dos reagentes se quebram e os átomos se rearranjam nos produtos, para uma reação escolhida (combustão do metano, formação da água ou síntese da amônia) e quantidades escolhidas de cada reagente. Mostra a equação balanceada, a contagem de átomos antes e depois (conservação da massa, Lavoisier), o reagente limitante e o que sobra em excesso. Use em balanceamento, estequiometria e conservação da massa.",
    params: [
      { key: "reaction", label: "Reação", symbol: "", unit: "", min: 0, max: 2, step: 1, default: 0, color: C.white, choices: [
        { value: 0, label: "Combustão do metano" }, { value: 1, label: "Formação da água" }, { value: 2, label: "Síntese da amônia" },
      ] },
      { key: "n1", label: "Moléculas do 1º reagente", symbol: "n₁", unit: "", min: 1, max: 9, step: 1, default: 1, color: C.gold },
      { key: "n2", label: "Moléculas do 2º reagente", symbol: "n₂", unit: "", min: 1, max: 9, step: 1, default: 2, color: C.cyan },
    ],
  },
  photosynthesis: {
    kind: "photosynthesis",
    title: "Fotossíntese e fatores limitantes",
    subject: "Biologia",
    description:
      "Planta aquática (elódea) num béquer sob uma lâmpada, liberando bolhas de gás oxigênio. A taxa de fotossíntese depende da intensidade de luz, da concentração de CO₂ e da temperatura; o simulador mostra as bolhas, a taxa, qual fator está limitando e o gráfico taxa × luz. Use em fotossíntese e fatores limitantes.",
    params: [
      { key: "light", label: "Intensidade de luz", symbol: "luz", unit: "%", min: 0, max: 100, step: 1, default: 60, color: C.gold },
      { key: "co2", label: "Concentração de CO₂", symbol: "CO₂", unit: "%", min: 0, max: 100, step: 1, default: 50, color: C.cyan },
      { key: "temp", label: "Temperatura", symbol: "T", unit: "°C", min: 0, max: 50, step: 1, default: 25, color: C.coral },
    ],
  },
};

export interface SimParamValue { key: string; value: number }

/** Valores completos de um simulador: padrões + valores informados (limitados aos intervalos). */
export function simValues(kind: SimKind, params: SimParamValue[] = []): Record<string, number> {
  const spec = SIM_SPECS[kind];
  const out: Record<string, number> = {};
  for (const p of spec.params) out[p.key] = p.default;
  for (const { key, value } of params) {
    const p = spec.params.find((q) => q.key === key);
    if (!p || !Number.isFinite(value)) continue;
    out[key] = clampParam(p, value);
  }
  return out;
}

export function clampParam(p: SimParamSpec, value: number): number {
  if (p.choices?.length) {
    return p.choices.reduce((best, c) => (Math.abs(c.value - value) < Math.abs(best - value) ? c.value : best), p.choices[0].value);
  }
  return Math.min(p.max, Math.max(p.min, value));
}

/** Problemas de um conjunto de parâmetros (chave desconhecida ou fora do intervalo). */
export function simParamProblems(kind: SimKind, params: SimParamValue[], where: string): string[] {
  const spec = SIM_SPECS[kind];
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { key, value } of params) {
    const p = spec.params.find((q) => q.key === key);
    if (!p) { problems.push(`${where}: parâmetro "${key}" não existe no simulador "${kind}" (use: ${spec.params.map((q) => q.key).join(", ")}).`); continue; }
    if (seen.has(key)) problems.push(`${where}: parâmetro "${key}" repetido.`);
    seen.add(key);
    if (!Number.isFinite(value)) problems.push(`${where}: valor inválido para "${key}".`);
    else if (p.choices?.length ? !p.choices.some((c) => c.value === value) : value < p.min || value > p.max) {
      problems.push(`${where}: "${key}" = ${value} fora do permitido (${p.choices?.length ? p.choices.map((c) => c.value).join(" | ") : `${p.min} a ${p.max}`}).`);
    }
  }
  return problems;
}

/** Texto do catálogo para o prompt da IA. */
export function simCatalogText(): string {
  return SIM_KINDS.map((k) => {
    const s = SIM_SPECS[k];
    const params = s.params
      .map((p) => `${p.key} (${p.label}${p.unit ? `, ${p.unit}` : ""}; ${p.choices?.length ? `opções ${p.choices.map((c) => `${c.value}=${c.label}`).join(", ")}` : `${p.min} a ${p.max}`}; padrão ${p.default})`)
      .join("; ");
    return `- "${k}" [${s.subject}] ${s.title}: ${s.description}\n  Parâmetros: ${params}`;
  }).join("\n");
}
