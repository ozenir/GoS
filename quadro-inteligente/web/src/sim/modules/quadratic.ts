import { axes, dashedLine, dot, fmt, plain, Q, series, type Plot, px, py } from "../kit";
import type { SimModule, V } from "../types";

const C = { a: Q.gold, b: Q.cyan, c: Q.mint, f: Q.white, D: Q.orange, root: Q.coral, V: Q.lilac };
const n = (x: number) => fmt(x, Number.isInteger(Math.round(x * 100) / 100) ? 0 : 2);

function phys(v: V) {
  const a = Math.abs(v.a) < 1e-9 ? 1e-9 : v.a;
  const D = v.b * v.b - 4 * a * v.c;
  const xv = -v.b / (2 * a), yv = -D / (4 * a);
  const roots = D > 1e-12 ? [(-v.b - Math.sqrt(D)) / (2 * a), (-v.b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q) : Math.abs(D) <= 1e-12 ? [xv] : [];
  return { a, D, xv, yv, roots };
}

export const quadratic: SimModule = {
  action: null,
  duration: () => 0,
  results(v) {
    const p = phys(v);
    return [
      { label: "Discriminante Δ = b² − 4ac", value: n(p.D), color: C.D },
      { label: "Raízes", value: p.roots.length === 2 ? `x₁ = ${n(p.roots[0])} e x₂ = ${n(p.roots[1])}` : p.roots.length === 1 ? `x = ${n(p.roots[0])} (raiz dupla)` : "não há raízes reais (Δ < 0)", color: C.root },
      { label: "Vértice", value: `V(${n(p.xv)}; ${n(p.yv)}) — ${v.a > 0 ? "mínimo" : "máximo"}`, color: C.V },
      { label: "Concavidade", value: v.a > 0 ? "para cima (a > 0)" : v.a < 0 ? "para baixo (a < 0)" : "a = 0: não é quadrática", color: C.a },
      { label: "Corta o eixo y em", value: `(0; ${n(v.c)})`, color: C.c },
    ];
  },
  draw({ ctx, w, h, labels }, v) {
    const p = phys(v);
    plain(ctx, w, h);
    // janela centrada no vértice, incluindo raízes e o ponto (0, c)
    const xs = [p.xv, 0, ...p.roots];
    let x0 = Math.min(...xs), x1 = Math.max(...xs);
    const span = Math.max(6, (x1 - x0) * 1.6);
    const mid = (x0 + x1) / 2;
    x0 = mid - span / 2; x1 = mid + span / 2;
    const f = (x: number) => v.a * x * x + v.b * x + v.c;
    let y0 = Math.min(0, p.yv, v.c), y1 = Math.max(0, p.yv, v.c);
    const ys = [f(x0), f(x1)];
    y0 = Math.min(y0, ...ys.map((y) => Math.max(y, p.yv - 12 - Math.abs(p.yv)))); y1 = Math.max(y1, ...ys.map((y) => Math.min(y, p.yv + 12 + Math.abs(p.yv))));
    const pad = Math.max(1, (y1 - y0) * 0.12); y0 -= pad; y1 += pad;
    const pl: Plot = { x: 56, y: 56, w: w - 90, h: h - 100, x0, x1, y0, y1 };
    axes(ctx, pl, "x", "f(x)");
    // equação
    // f(x) = ax² + bx + c sem "1x²", "+ −" nem termos nulos
    const term = (k: number, x: string, first: boolean) => {
      if (k === 0) return "";
      const mag = Math.abs(k) === 1 && x ? "" : n(Math.abs(k));
      return `${first ? (k < 0 ? "−" : "") : k < 0 ? " − " : " + "}${mag}${x}`;
    };
    const eq = `f(x) = ${term(v.a, "x²", true)}${term(v.b, "x", false)}${term(v.c, "", false)}`;
    ctx.font = "700 16px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = C.f; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(eq, 60, 26);
    labels.reserve({ x: 56, y: 10, w: ctx.measureText(eq).width + 12, h: 32 });
    // eixo de simetria
    if (p.xv >= x0 && p.xv <= x1) { dashedLine(ctx, px(pl, p.xv), pl.y, px(pl, p.xv), pl.y + pl.h, C.V, 1.6); labels.reserveLine(px(pl, p.xv), pl.y, px(pl, p.xv), pl.y + pl.h, 3); }
    const pts: [number, number][] = [];
    for (let i = 0; i <= 400; i++) { const x = x0 + ((x1 - x0) * i) / 400; pts.push([x, f(x)]); }
    series(ctx, pl, pts, C.f, { width: 3.2 });
    for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40; const y = f(x); if (y >= y0 && y <= y1) labels.reserveCircle(px(pl, x), py(pl, y), 5); }
    // pontos notáveis
    const mark = (x: number, y: number, color: string, text: string) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return;
      const X = px(pl, x), Y = py(pl, y);
      dot(ctx, X, Y, color, 6);
      labels.reserveCircle(X, Y, 8);
      labels.around({ text, color }, X, Y, 12);
    };
    mark(p.xv, p.yv, C.V, `V(${n(p.xv)}; ${n(p.yv)})`);
    p.roots.forEach((r, i) => mark(r, 0, C.root, p.roots.length === 2 ? `x${i ? "₂" : "₁"} = ${n(r)}` : `x = ${n(r)}`));
    if (!p.roots.some((r) => Math.abs(r) < 1e-9) && Math.abs(p.xv) > 1e-9) mark(0, v.c, C.c, `(0; ${n(v.c)})`);
    labels.place({ text: `Δ = ${n(p.D)}`, color: C.D }, [[w - 70, 26], [w - 70, 60]]);
  },
};
