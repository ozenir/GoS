/**
 * Ferramentas de desenho dos simuladores (canvas 2D): cenário, setas
 * vetoriais, pílulas de rótulo, gráficos e um posicionador de rótulos que
 * garante que nenhum texto fique por cima de outro (ou de uma seta).
 */
import { QCOLOR } from "@qi/shared";

export const Q = QCOLOR;
export const INK = "#06102a";

// ---------------------------------------------------------------- números
const nf = (d: number) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const cache = new Map<number, Intl.NumberFormat>();
/** Número em pt-BR com d casas (sem "-0"). */
export function fmt(n: number, d = 1): string {
  if (!Number.isFinite(n)) return "—";
  let f = cache.get(d);
  if (!f) { f = nf(d); cache.set(d, f); }
  const s = f.format(Math.abs(n) < 0.5 * 10 ** -d ? 0 : n);
  return s.replace(/^-(0(,0+)?)$/, "$1");
}
/** Casas decimais adequadas ao tamanho do número (3 algarismos significativos). */
export function fmtAuto(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e5 || (a > 0 && a < 0.01)) return sci(n);
  return fmt(n, a >= 100 ? 0 : a >= 10 ? 1 : 2);
}
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const sup = (n: number | string) => String(n).split("").map((c) => SUP[c] ?? c).join("");
/** Notação científica: 3,0 × 10⁸. */
export function sci(n: number, d = 1): string {
  if (n === 0) return "0";
  let e = Math.floor(Math.log10(Math.abs(n)));
  let m = n / 10 ** e;
  if (Math.abs(+m.toFixed(d)) >= 10) { m /= 10; e += 1; }
  return `${fmt(m, d)} × 10${sup(e)}`;
}

// ---------------------------------------------------------------- cenário
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Céu noturno com estrelas fixas. */
export function sky(ctx: CanvasRenderingContext2D, w: number, h: number, horizon = 1) {
  const g = ctx.createLinearGradient(0, 0, 0, h * horizon);
  g.addColorStop(0, "#081538");
  g.addColorStop(0.6, "#1d2a72");
  g.addColorStop(1, "#47368a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  seed = 11;
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.18 + rnd() * 0.5;
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h * 0.6 * horizon, 0.6 + rnd() * 1.2, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Fundo escuro liso (laboratório / caderno). */
export function plain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#0b1736");
  g.addColorStop(1, "#101f48");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** Morro ao fundo + gramado a partir de y. */
export function field(ctx: CanvasRenderingContext2D, w: number, h: number, y: number) {
  ctx.fillStyle = "#26307e";
  ctx.beginPath();
  ctx.moveTo(0, y - 30);
  ctx.bezierCurveTo(w * 0.3, y - 76, w * 0.6, y - 14, w, y - 48);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  ctx.fillStyle = "#1f9a5f";
  ctx.fillRect(0, y, w, h - y);
  ctx.fillStyle = "rgba(95,224,160,.7)";
  ctx.fillRect(0, y, w, 3);
}

// ---------------------------------------------------------------- setas
export function arrowShape(x1: number, y1: number, x2: number, y2: number, w: number) {
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 6) return null;
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
  const head = Math.min(w * 3.1, L * 0.5);
  const at = (s: number, t: number): [number, number] => [x1 + ux * s + nx * t, y1 + uy * s + ny * t];
  return {
    pts: [at(0, w * 0.3), at(L - head * 0.72, w * 0.52), at(L - head * 1.04, w * 1.5), at(L, 0), at(L - head * 1.04, -w * 1.5), at(L - head * 0.72, -w * 0.52), at(0, -w * 0.3)],
    shine: [at(w * 0.8, -w * 0.12), at(Math.max(w, L - head * 0.9), -w * 0.2)] as [number, number][],
  };
}

/** Seta vetorial: haste afinando para a cauda, ponta recortada, contorno, brilho e reflexo. */
export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, w = 5.5, opts: { dashed?: boolean } = {}) {
  const s = arrowShape(x1, y1, x2, y2, w);
  if (!s) return;
  if (opts.dashed) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.setLineDash([6, 6]); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(s.pts[3][0], s.pts[3][1]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(...s.pts[2]); ctx.lineTo(...s.pts[3]); ctx.lineTo(...s.pts[4]); ctx.stroke();
    ctx.restore();
    return;
  }
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  grad.addColorStop(0, color + "73"); grad.addColorStop(0.55, color); grad.addColorStop(1, color);
  ctx.save();
  ctx.beginPath(); s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.globalAlpha = 0.5; ctx.fillStyle = color; ctx.fill();
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  ctx.lineJoin = "round"; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath(); ctx.moveTo(...s.shine[0]); ctx.lineTo(...s.shine[1]);
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.stroke();
  ctx.beginPath(); ctx.arc(x1, y1, Math.max(3, w * 0.75), 0, 7); ctx.fillStyle = color; ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- rótulos
export interface Rect { x: number; y: number; w: number; h: number }
const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export interface Label {
  text: string;
  /** Índice ao lado do símbolo (ex.: "x" em vₓ). */
  sub?: string;
  /** Desenha a setinha de vetor sobre o símbolo. */
  vec?: boolean;
  color: string;
  size?: number;
}

function labelSize(ctx: CanvasRenderingContext2D, l: Label) {
  const size = l.size ?? 13;
  ctx.font = `700 ${size}px Figtree Variable, Figtree, system-ui, sans-serif`;
  let w = ctx.measureText(l.text).width;
  if (l.sub) { ctx.font = `700 ${size * 0.72}px Figtree Variable, Figtree, system-ui, sans-serif`; w += ctx.measureText(l.sub).width + 1; }
  return { w: w + 16, h: size + 11 + (l.vec ? 4 : 0), size };
}

function drawLabel(ctx: CanvasRenderingContext2D, l: Label, cx: number, cy: number) {
  const { w, h, size } = labelSize(ctx, l);
  ctx.save();
  ctx.fillStyle = "rgba(6,16,42,.9)";
  ctx.strokeStyle = l.color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = l.color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `${l.vec ? "italic " : ""}700 ${size}px Figtree Variable, Figtree, system-ui, sans-serif`;
  const x0 = cx - w / 2 + 8;
  const yText = cy + (l.vec ? 3 : 1);
  ctx.fillText(l.text, x0, yText);
  const tw = ctx.measureText(l.text).width;
  if (l.sub) {
    ctx.font = `700 ${size * 0.72}px Figtree Variable, Figtree, system-ui, sans-serif`;
    ctx.fillText(l.sub, x0 + tw + 1, yText + size * 0.28);
  }
  if (l.vec) {
    const ay = cy - h / 2 + 5;
    ctx.strokeStyle = l.color; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x0, ay); ctx.lineTo(x0 + Math.max(9, tw), ay);
    ctx.moveTo(x0 + Math.max(9, tw) - 3.5, ay - 3); ctx.lineTo(x0 + Math.max(9, tw), ay); ctx.lineTo(x0 + Math.max(9, tw) - 3.5, ay + 3);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Posiciona rótulos sem sobreposição: cada rótulo tenta uma lista de
 * posições candidatas e usa a primeira livre; se nenhuma couber, não é
 * desenhado (o valor continua nos painéis de resultados).
 */
export class Placer {
  private taken: Rect[] = [];
  constructor(private ctx: CanvasRenderingContext2D, private bounds: Rect) {}

  reserve(r: Rect) { this.taken.push(r); }
  reserveCircle(x: number, y: number, r: number) { this.taken.push({ x: x - r, y: y - r, w: 2 * r, h: 2 * r }); }
  /** Reserva o caminho de uma seta/segmento (quadradinhos ao longo dele). */
  reserveLine(x1: number, y1: number, x2: number, y2: number, pad = 6) {
    const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(L / 10));
    for (let i = 0; i <= n; i++) {
      const x = x1 + ((x2 - x1) * i) / n, y = y1 + ((y2 - y1) * i) / n;
      this.taken.push({ x: x - pad, y: y - pad, w: 2 * pad, h: 2 * pad });
    }
  }
  free(r: Rect) {
    const b = this.bounds;
    if (r.x < b.x || r.y < b.y || r.x + r.w > b.x + b.w || r.y + r.h > b.y + b.h) return false;
    return !this.taken.some((t) => hit(t, r));
  }
  /** Tenta os candidatos (centros); retorna o retângulo usado ou null. */
  place(l: Label, candidates: [number, number][]): Rect | null {
    const { w, h } = labelSize(this.ctx, l);
    for (const [cx, cy] of candidates) {
      const r = { x: cx - w / 2 - 2, y: cy - h / 2 - 2, w: w + 4, h: h + 4 };
      if (this.free(r)) {
        this.taken.push(r);
        drawLabel(this.ctx, l, cx, cy);
        return r;
      }
    }
    return null;
  }
  /** Candidatos em volta de um ponto (direita, esquerda, acima, abaixo e diagonais). */
  around(l: Label, x: number, y: number, d = 18): Rect | null {
    const { w, h } = labelSize(this.ctx, l);
    const dx = w / 2 + d, dy = h / 2 + d * 0.6;
    return this.place(l, [[x + dx, y], [x - dx, y], [x, y - dy], [x, y + dy], [x + dx, y - dy], [x - dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x + dx * 1.8, y], [x - dx * 1.8, y], [x, y - dy * 2], [x, y + dy * 2]]);
  }
  /** Linha de rótulos (faixa) com deslizamento horizontal. */
  inLanes(l: Label, x: number, lanesY: number[]): Rect | null {
    const { w } = labelSize(this.ctx, l);
    const b = this.bounds;
    const clamp = (v: number) => Math.max(b.x + w / 2 + 4, Math.min(b.x + b.w - w / 2 - 4, v));
    const cands: [number, number][] = [];
    for (const dx of [0, w * 0.6, -w * 0.6, w * 1.2, -w * 1.2]) for (const y of lanesY) cands.push([clamp(x + dx), y]);
    return this.place(l, cands);
  }
}

// ---------------------------------------------------------------- gráficos
export interface Plot {
  x: number; y: number; w: number; h: number;
  x0: number; x1: number; y0: number; y1: number;
}
export const px = (p: Plot, x: number) => p.x + ((x - p.x0) / (p.x1 - p.x0)) * p.w;
export const py = (p: Plot, y: number) => p.y + p.h - ((y - p.y0) / (p.y1 - p.y0)) * p.h;

/** Passo "bonito" (1, 2 ou 5 × 10ⁿ) para cerca de n divisões. */
export function niceStep(span: number, n = 5) {
  const raw = span / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Eixos com grade, marcas e rótulos dos eixos. */
export function axes(ctx: CanvasRenderingContext2D, p: Plot, xLabel: string, yLabel: string, opts: { grid?: boolean } = {}) {
  ctx.save();
  ctx.fillStyle = "rgba(6,16,42,.55)";
  ctx.beginPath(); ctx.roundRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12, 10); ctx.fill();
  const sx = niceStep(p.x1 - p.x0), sy = niceStep(p.y1 - p.y0);
  ctx.font = "600 10.5px Figtree Variable, Figtree, system-ui, sans-serif";
  ctx.fillStyle = "#8592b5";
  ctx.strokeStyle = "rgba(255,255,255,.07)";
  ctx.lineWidth = 1;
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (let v = Math.ceil(p.x0 / sx) * sx; v <= p.x1 + 1e-9; v += sx) {
    const X = px(p, v);
    if (opts.grid !== false) { ctx.beginPath(); ctx.moveTo(X, p.y); ctx.lineTo(X, p.y + p.h); ctx.stroke(); }
    ctx.fillText(fmtTick(v, sx), X, p.y + p.h + 4);
  }
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let v = Math.ceil(p.y0 / sy) * sy; v <= p.y1 + 1e-9; v += sy) {
    const Y = py(p, v);
    if (opts.grid !== false) { ctx.beginPath(); ctx.moveTo(p.x, Y); ctx.lineTo(p.x + p.w, Y); ctx.stroke(); }
    ctx.fillText(fmtTick(v, sy), p.x - 5, Y);
  }
  // eixos zero
  ctx.strokeStyle = "rgba(255,255,255,.45)";
  ctx.lineWidth = 1.4;
  const zx = p.x0 <= 0 && p.x1 >= 0 ? px(p, 0) : p.x;
  const zy = p.y0 <= 0 && p.y1 >= 0 ? py(p, 0) : p.y + p.h;
  ctx.beginPath(); ctx.moveTo(p.x, zy); ctx.lineTo(p.x + p.w, zy); ctx.moveTo(zx, p.y); ctx.lineTo(zx, p.y + p.h); ctx.stroke();
  ctx.fillStyle = "#c3cbe4";
  ctx.font = "700 11.5px Figtree Variable, Figtree, system-ui, sans-serif";
  ctx.textAlign = "right"; ctx.textBaseline = "bottom";
  ctx.fillText(xLabel, p.x + p.w, p.y + p.h - 3);
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText(yLabel, p.x + 4, p.y + 2);
  ctx.restore();
}
function fmtTick(v: number, step: number) {
  const d = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step)));
  return fmt(v, d);
}

/** Linha de uma série (pontos em coordenadas do gráfico). */
export function series(ctx: CanvasRenderingContext2D, p: Plot, pts: [number, number][], color: string, opts: { width?: number; dashed?: boolean; alpha?: number } = {}) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x, p.y - 2, p.w, p.h + 4);
  ctx.clip();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = opts.width ?? 2.5;
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (opts.dashed) ctx.setLineDash([5, 6]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(px(p, x), py(p, y)) : ctx.moveTo(px(p, x), py(p, y))));
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, r = 5) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill();
  ctx.restore();
}

export function dashedLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 2) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([6, 6]); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

/** Barra vertical com rótulo (para barras de energia etc.). */
export function bar(ctx: CanvasRenderingContext2D, x: number, base: number, w: number, hPx: number, color: string) {
  ctx.save();
  const y = hPx >= 0 ? base - hPx : base;
  const g = ctx.createLinearGradient(0, y, 0, y + Math.abs(hPx));
  g.addColorStop(0, color); g.addColorStop(1, color + "99");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, w, Math.max(1, Math.abs(hPx)), 4); ctx.fill();
  ctx.restore();
}

export const ease = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
