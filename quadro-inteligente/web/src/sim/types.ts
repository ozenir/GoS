import type { Placer } from "./kit";

export type V = Record<string, number>;

/** Valor exibido nos painéis (resultados e valores ao vivo). */
export interface Readout {
  label: string;
  value: string;
  color: string;
}

export interface Frame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Posicionador de rótulos desta imagem (evita sobreposição). */
  labels: Placer;
}

/**
 * Um simulador do catálogo. O desenho é uma função pura do tempo: o
 * hospedeiro controla tocar, pausar, reiniciar e a velocidade.
 */
export interface SimModule {
  /** Texto do botão principal ("Lançar", "Iniciar"...). null = simulador estático. */
  action: string | null;
  /** Duração simulada em segundos (Infinity = contínuo; 0 = estático). */
  duration(v: V): number;
  /** Segundos simulados por segundo real. Padrão: tempo real, comprimido se passar de 8 s. */
  timeScale?(v: V): number;
  /** Resultados calculados (cartões ao lado dos controles). */
  results(v: V): Readout[];
  /** Valores no instante t (faixa acima da cena). */
  live?(v: V, t: number): Readout[];
  /** Desenha o instante t. history: execuções anteriores (para comparar). */
  draw(f: Frame, v: V, t: number, history: V[]): void;
  /** Frase após terminar a execução (ex.: acertou o alvo). */
  verdict?(v: V): string | null;
  /** Guarda as execuções anteriores para comparação. */
  keepHistory?: boolean;
  /** Mostra o controle deste parâmetro? (ex.: dados de B só com dois móveis) */
  visible?(key: string, v: V): boolean;
  /** Unidade exibida de um parâmetro, quando depende de outro (ex.: m ou km). */
  unit?(key: string, v: V): string | null;
}
