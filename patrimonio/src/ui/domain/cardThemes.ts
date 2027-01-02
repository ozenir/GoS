/** Detalhe do plástico, desenhado em 320 × 190 e recortado pela face. */
export interface Stroke { d: string; color: string; opacity?: number; /** Traço com esta espessura; sem ela a forma é preenchida. */ width?: number }

export interface CardTheme {
  /** De cima (onde fica o nome) para baixo (onde ficam os valores). */
  colors: readonly [string, string];
  ink: string;
  chip: 'ouro' | 'prata';
  art: Stroke[];
  /** Bandeira em uma cor só quando as cores dela brigam com o fundo. */
  monoBrand?: boolean;
}

const W = '#FFFFFF';
const arcs = (cx: number, cy: number, radii: number[], color: string, opacity: number, width: number): Stroke[] =>
  radii.map((r) => ({ d: `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, color, opacity, width }));

/** Cores e grafismos que lembram o cartão de cada instituição, sem reproduzir logotipos. */
const THEMES: Record<string, CardTheme> = {
  // Roxo chapado com arcos largos.
  nubank: { colors: ['#8A12DA', '#6F08B4'], ink: W, chip: 'prata', monoBrand: true, art: [
    { d: 'M150 210V120a46 46 0 0 1 92 0v26a46 46 0 0 0 92 0V-20', color: W, opacity: 0.09, width: 34 },
  ] },
  // Laranja com azul-marinho e um toque de amarelo.
  itau: { colors: ['#FF7A0F', '#EC7000'], ink: '#001B57', chip: 'ouro', art: [
    { d: 'M226 -46h120a34 34 0 0 1 34 34v120a34 34 0 0 1 -34 34h-120a34 34 0 0 1 -34 -34v-120a34 34 0 0 1 34 -34z', color: '#FFD000', opacity: 0.28 },
    { d: 'M282 -34h90v150h-90a30 30 0 0 1 -30 -30v-90a30 30 0 0 1 30 -30z', color: '#FFD000', opacity: 0.3 },
  ] },
  // Laranja vivo com faixas curvas.
  inter: { colors: ['#F56A00', '#C24A00'], ink: W, chip: 'prata', monoBrand: true, art: [
    { d: 'M170 220C200 120 250 60 350 40V-20H300C190 10 130 90 110 220z', color: '#FF9A3D', opacity: 0.38 },
    { d: 'M250 220C262 160 290 120 350 100V62C270 82 226 140 212 220z', color: '#FFB46B', opacity: 0.32 },
  ] },
  // Vermelho que vira vinho, com a copa em arcos.
  bradesco: { colors: ['#DC0A32', '#8E0B4E'], ink: W, chip: 'prata', monoBrand: true, art: arcs(262, 196, [60, 92, 124, 156, 188], W, 0.13, 9) },
  // Vermelho cheio com chamas.
  santander: { colors: ['#EC0000', '#C40000'], ink: W, chip: 'prata', monoBrand: true, art: [
    { d: 'M232 214C176 168 214 116 238 84C258 56 252 22 236 -8C290 20 304 62 280 100C258 134 262 176 300 214z', color: W, opacity: 0.13 },
    { d: 'M306 214C262 176 286 136 304 108C322 80 322 48 306 20C362 48 380 170 340 214z', color: W, opacity: 0.1 },
  ] },
  // Amarelo e azul, com faixas que se cruzam.
  bb: { colors: ['#FDE51F', '#F7D200'], ink: '#002F86', chip: 'prata', art: [
    { d: 'M176 220L340 56', color: '#0038A8', opacity: 0.13, width: 26 },
    { d: 'M176 -30L340 134', color: '#0038A8', opacity: 0.13, width: 26 },
    { d: 'M236 220L372 84', color: '#0038A8', opacity: 0.1, width: 12 },
    { d: 'M236 -30L372 106', color: '#0038A8', opacity: 0.1, width: 12 },
  ] },
  // Azul com o corte laranja.
  caixa: { colors: ['#0072C6', '#004A8C'], ink: W, chip: 'prata', art: [
    { d: 'M130 214L166 -20H228L192 214z', color: W, opacity: 0.09 },
    { d: 'M206 214L242 -20H256L220 214z', color: '#F39200' },
  ] },
  // Carbono: preto com trama diagonal fina.
  c6: { colors: ['#303032', '#101011'], ink: W, chip: 'prata', monoBrand: true, art: Array.from({ length: 34 }, (_, i) => ({ d: `M${i * 16 - 200} 200L${i * 16} -10`, color: W, opacity: 0.045, width: 3 })) },
  // Azul-claro do aplicativo, com ondas.
  mercadopago: { colors: ['#0A8BD0', '#00599B'], ink: W, chip: 'prata', art: [
    { d: 'M-20 150C70 90 130 190 210 130S310 70 350 96V220H-20z', color: '#5CD0FF', opacity: 0.2 },
    { d: 'M90 -20C150 60 250 10 350 60V-20z', color: '#5CD0FF', opacity: 0.22 },
  ] },
  picpay: { colors: ['#0E9A47', '#056B30'], ink: W, chip: 'prata', art: [
    { d: 'M214 30h70a14 14 0 0 1 14 14v70a14 14 0 0 1 -14 14h-70a14 14 0 0 1 -14 -14v-70a14 14 0 0 1 14 -14z', color: '#4BE38A', opacity: 0.26, width: 16 },
    { d: 'M278 104h60v60h-60z', color: '#4BE38A', opacity: 0.22 },
  ] },
  btg: { colors: ['#0D2C63', '#041434'], ink: W, chip: 'prata', art: arcs(330, 20, [70, 110, 150, 190], '#7FA6E8', 0.16, 1.5) },
  xp: { colors: ['#242424', '#050505'], ink: W, chip: 'ouro', art: [
    { d: 'M208 214L244 -20', color: '#FFC709', width: 3, opacity: 0.95 },
    { d: 'M218 214L254 -20', color: '#FFC709', width: 1, opacity: 0.6 },
  ] },
  sicredi: { colors: ['#36850F', '#1F5C08'], ink: W, chip: 'prata', art: arcs(286, 40, [44, 74, 104], '#B7E37A', 0.24, 14) },
  sicoob: { colors: ['#00606B', '#003238'], ink: W, chip: 'prata', art: [
    { d: 'M148 214L184 -20H234L198 214z', color: '#00A091', opacity: 0.45 },
    { d: 'M206 214L242 -20H254L218 214z', color: '#C9D200', opacity: 0.85 },
  ] },
  // Verde-água com um arco amarelo.
  sofisa: { colors: ['#0B8570', '#05564A'], ink: W, chip: 'prata', art: [
    ...arcs(300, 206, [70, 110], W, 0.1, 18),
    ...arcs(300, 206, [150], '#FAB327', 0.8, 5),
  ] },
};

const OTHER: CardTheme['colors'][] = [['#2A6BFF', '#0B1EC8'], ['#1E4BD8', '#04128C'], ['#2A3A9A', '#080D45'], ['#7A34CC', '#3E0A86']];

/** Instituições sem desenho próprio usam os azuis do app, variando pela posição. */
export const cardTheme = (institutionId: string, position: number): CardTheme =>
  THEMES[institutionId] ?? { colors: OTHER[position % OTHER.length], ink: W, chip: 'prata', art: arcs(300, 190, [90, 140], W, 0.09, 26) };
