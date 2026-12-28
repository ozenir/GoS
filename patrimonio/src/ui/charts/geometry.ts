export interface Pt { x: number; y: number }

/** Curva suave que nunca ultrapassa os dados (Fritsch–Carlson). */
export function smoothPath(p: Pt[]): string {
  const n = p.length;
  if (n === 0) return '';
  if (n === 1) return `M${p[0].x},${p[0].y}`;
  if (n === 2) return `M${p[0].x},${p[0].y}L${p[1].x},${p[1].y}`;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x || 1));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  let out = `M${r(p[0].x)},${r(p[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1].x - p[i].x) / 3;
    out += `C${r(p[i].x + h)},${r(p[i].y + m[i] * h)} ${r(p[i + 1].x - h)},${r(p[i + 1].y - m[i + 1] * h)} ${r(p[i + 1].x)},${r(p[i + 1].y)}`;
  }
  return out;
}

const r = (v: number) => Math.round(v * 100) / 100;

/** Escala com marcas redondas (1, 2, 2,5, 5 × 10ⁿ). */
export function niceScale(min: number, max: number, count = 4): { min: number; max: number; ticks: number[] } {
  if (max === min) max = min + (Math.abs(min) || 1);
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v));
  return { min: lo, max: hi, ticks };
}

/**
 * Setor de rosca com espaços paralelos e cantos arredondados. O contorno na mesma cor,
 * com junção redonda, faz o arredondamento; por isso o traçado é recuado em `corner`.
 */
export function sectorPath(cx: number, cy: number, inner: number, outer: number, start: number, end: number, gap: number, corner: number): string {
  const ro = outer - corner;
  const ri = inner + corner;
  const pad = gap / 2 + corner;
  const ao = Math.asin(Math.min(1, pad / ro));
  const ai = Math.asin(Math.min(1, pad / ri));
  const mid = (start + end) / 2;
  const o0 = Math.min(start + ao, mid - 0.001);
  const o1 = Math.max(end - ao, mid + 0.001);
  const i0 = Math.min(start + ai, mid - 0.0005);
  const i1 = Math.max(end - ai, mid + 0.0005);
  const at = (rad: number, a: number) => `${r(cx + rad * Math.sin(a))},${r(cy - rad * Math.cos(a))}`;
  return `M${at(ro, o0)}A${ro},${ro} 0 ${o1 - o0 > Math.PI ? 1 : 0} 1 ${at(ro, o1)}L${at(ri, i1)}A${ri},${ri} 0 ${i1 - i0 > Math.PI ? 1 : 0} 0 ${at(ri, i0)}Z`;
}

export function arcPath(cx: number, cy: number, rad: number, start: number, end: number): string {
  const at = (a: number) => `${r(cx + rad * Math.sin(a))},${r(cy - rad * Math.cos(a))}`;
  return `M${at(start)}A${rad},${rad} 0 ${end - start > Math.PI ? 1 : 0} 1 ${at(end)}`;
}

/** Índices de rótulos bem distribuídos, sempre com o último visível. */
export function pickTicks(count: number, max: number): number[] {
  if (count <= max) return Array.from({ length: count }, (_, i) => i);
  const step = Math.ceil(count / max);
  const out: number[] = [];
  for (let i = count - 1; i >= 0; i -= step) out.unshift(i);
  return out;
}
