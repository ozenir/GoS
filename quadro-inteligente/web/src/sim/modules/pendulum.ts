import { arrow, axes, dot, fmt, plain, Q, series, type Plot, px, py } from "../kit";
import type { SimModule, V } from "../types";

const C = { L: Q.white, amp: Q.orange, g: Q.periwinkle, T0: Q.sky, T: Q.pink, th: Q.orange, v: Q.gold, small: Q.white };

interface Orbit { T: number; t: number[]; th: number[]; w: number[] }
const memo = new Map<string, Orbit>();

/** Integra θ'' = −(g/ℓ) sen θ (RK4) durante um período completo. */
function solve(v: V): Orbit {
  const key = `${v.L}|${v.amp}|${v.g}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const k = v.g / v.L, th0 = (v.amp * Math.PI) / 180;
  const T0 = 2 * Math.PI * Math.sqrt(v.L / v.g);
  const dt = T0 / 4000;
  const f = (th: number) => -k * Math.sin(th);
  let th = th0, w = 0, t = 0;
  const ts = [0], ths = [th0], ws = [0];
  let half = 0;
  for (let i = 0; i < 400000; i++) {
    const k1t = w, k1w = f(th);
    const k2t = w + (dt / 2) * k1w, k2w = f(th + (dt / 2) * k1t);
    const k3t = w + (dt / 2) * k2w, k3w = f(th + (dt / 2) * k2t);
    const k4t = w + dt * k3w, k4w = f(th + dt * k3t);
    const nth = th + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    const nw = w + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    // meio período: a velocidade angular volta a zero (passa de negativa a positiva)
    if (w < 0 && nw >= 0) { half = t + dt * (-w / (nw - w)); th = nth; w = nw; t += dt; ts.push(t); ths.push(th); ws.push(w); break; }
    th = nth; w = nw; t += dt;
    ts.push(t); ths.push(th); ws.push(w);
  }
  // segunda metade por simetria: θ(t + T/2) = −θ(t)
  const n = ts.length;
  for (let i = 1; i < n; i++) { ts.push(half + ts[i]); ths.push(-ths[i]); ws.push(-ws[i]); }
  const out = { T: 2 * half, t: ts, th: ths, w: ws };
  memo.set(key, out);
  if (memo.size > 30) memo.delete(memo.keys().next().value!);
  return out;
}

function at(o: Orbit, t: number) {
  const tt = ((t % o.T) + o.T) % o.T;
  let lo = 0, hi = o.t.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (o.t[mid] <= tt) lo = mid; else hi = mid; }
  const k = (tt - o.t[lo]) / Math.max(1e-12, o.t[hi] - o.t[lo]);
  return { th: o.th[lo] + (o.th[hi] - o.th[lo]) * k, w: o.w[lo] + (o.w[hi] - o.w[lo]) * k };
}

export const pendulum: SimModule = {
  action: null,
  duration: () => Infinity,
  results(v) {
    const o = solve(v), T0 = 2 * Math.PI * Math.sqrt(v.L / v.g);
    return [
      { label: "Período de pequenas oscilações T₀ = 2π√(ℓ/g)", value: `${fmt(T0, 3)} s`, color: C.T0 },
      { label: "Período medido", value: `${fmt(o.T, 3)} s`, color: C.T },
      { label: "Diferença", value: `${fmt(((o.T - T0) / T0) * 100, 1)}%`, color: C.amp },
      { label: "Frequência", value: `${fmt(1 / o.T, 3)} Hz`, color: C.T },
    ];
  },
  live(v, t) {
    const s = at(solve(v), t);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: Q.pink },
      { label: "ângulo θ", value: `${fmt((s.th * 180) / Math.PI, 1)}°`, color: C.th },
      { label: "velocidade", value: `${fmt(Math.abs(s.w) * v.L, 2)} m/s`, color: C.v },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const o = solve(v), s = at(o, t);
    plain(ctx, w, h);
    const graphH = Math.min(170, h * 0.32);
    const sceneH = h - graphH - 30;
    const ox = w / 2, oy = 30;
    const Lpx = Math.min(sceneH - 60, w * 0.42) * (v.amp > 90 ? 0.6 : 1);
    // suporte
    ctx.fillStyle = "#5b6aa8"; ctx.fillRect(ox - 70, oy - 10, 140, 8);
    // amplitude (arco tracejado) e vertical
    const th0 = (v.amp * Math.PI) / 180;
    ctx.strokeStyle = "rgba(255,155,61,.35)"; ctx.setLineDash([4, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, Lpx, Math.PI / 2 - th0, Math.PI / 2 + th0); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy + Lpx + 20); ctx.stroke(); ctx.setLineDash([]);
    // fio e esfera
    const bx = ox + Math.sin(s.th) * Lpx, by = oy + Math.cos(s.th) * Lpx;
    ctx.strokeStyle = C.L; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
    labels.reserveLine(ox, oy, bx, by, 6);
    // ângulo atual
    ctx.strokeStyle = C.th; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ox, oy, 46, Math.PI / 2, Math.PI / 2 - s.th, s.th > 0); ctx.stroke();
    // velocidade (tangente)
    const vel = s.w * v.L, k = Math.min(18, 120 / Math.max(0.5, Math.sqrt(2 * v.g * v.L * (1 - Math.cos(th0)))));
    if (Math.abs(vel * k) > 10) {
      const ex = bx + Math.cos(s.th) * vel * k, ey = by - Math.sin(s.th) * vel * k;
      arrow(ctx, bx, by, ex, ey, C.v, 5);
      labels.reserveLine(bx, by, ex, ey, 8);
      if (Math.abs(vel * k) > 40) labels.around({ text: "v", vec: true, color: C.v }, ex, ey, 8);
    }
    const r = 16;
    const g = ctx.createRadialGradient(bx - 5, by - 5, 2, bx, by, r);
    g.addColorStop(0, "#ffe6a8"); g.addColorStop(1, "#e09e00");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
    ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2.5; ctx.stroke();
    labels.reserveCircle(bx, by, r + 4);
    labels.place({ text: `θ = ${fmt((s.th * 180) / Math.PI, 0)}°`, color: C.th }, [[ox - 90, oy + 40], [ox + 90, oy + 40]]);
    labels.place({ text: `ℓ = ${fmt(v.L, 2)} m`, color: C.L }, [[ox + 120, oy + 12], [ox - 120, oy + 12]]);
    // gráfico θ × t (duas oscilações) com a aproximação de pequenas oscilações
    const T0 = 2 * Math.PI * Math.sqrt(v.L / v.g);
    const span = 2 * o.T, t0 = Math.max(0, t - span * 0.75);
    const pl: Plot = { x: 56, y: h - graphH - 8, w: w - 84, h: graphH - 22, x0: t0, x1: t0 + span, y0: -v.amp * 1.15, y1: v.amp * 1.15 };
    axes(ctx, pl, "t (s)", "θ (°)");
    const real: [number, number][] = [], small: [number, number][] = [];
    for (let i = 0; i <= 300; i++) {
      const tt = t0 + (span * i) / 300;
      if (tt <= t) real.push([tt, (at(o, tt).th * 180) / Math.PI]);
      small.push([tt, v.amp * Math.cos((2 * Math.PI * tt) / T0)]);
    }
    series(ctx, pl, small, C.small, { dashed: true, alpha: 0.45, width: 1.6 });
    series(ctx, pl, real, C.th, { width: 2.8 });
    dot(ctx, px(pl, t), py(pl, (s.th * 180) / Math.PI), C.th, 4.5);
    labels.reserve({ x: pl.x - 6, y: pl.y - 6, w: pl.w + 12, h: pl.h + 30 });
  },
};
