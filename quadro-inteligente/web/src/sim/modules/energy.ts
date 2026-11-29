import { bar, dashedLine, fmt, Q, sci, sky } from "../kit";
import type { SimModule, V } from "../types";

const C = { h: Q.lilac, m: Q.white, loss: Q.coral, Ep: Q.lilac, Ec: Q.gold, Ed: Q.coral, v: Q.cyan, t: Q.pink, E: Q.white };
const J = (x: number) => (Math.abs(x) >= 1e4 ? `${sci(x)} J` : `${fmt(x, 0)} J`);

/** Rampa: y = h(1 − u)², u ∈ [0, 1] na horizontal de comprimento Lx; depois, chão plano. */
interface Path { t: number[]; s: number[]; x: number[]; y: number[]; v: number[]; Lx: number; tBottom: number; tEnd: number }
const memo = new Map<string, Path>();

function path(v: V): Path {
  const key = `${v.h}|${v.m}|${v.loss}|${v.g}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const h = v.h, Lx = Math.max(4, 1.6 * h), keep = 1 - v.loss / 100;
  // comprimento de arco da rampa (para distribuir a perda ao longo do caminho)
  const N = 400;
  const xs: number[] = [], ys: number[] = [], arc: number[] = [0];
  for (let i = 0; i <= N; i++) { const u = i / N; xs.push(u * Lx); ys.push(h * (1 - u) ** 2); if (i) arc.push(arc[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1])); }
  const S = arc[N];
  // velocidade em função da posição: ½v² = g(h − y) − perda proporcional ao caminho
  const speedAt = (i: number) => Math.sqrt(Math.max(0, 2 * v.g * (h - ys[i]) - 2 * v.g * h * (1 - keep) * (arc[i] / S)));
  const out: Path = { t: [0], s: [0], x: [0], y: [h], v: [0], Lx, tBottom: 0, tEnd: 0 };
  let t = 0;
  for (let i = 1; i <= N; i++) {
    const vm = Math.max(0.15, (speedAt(i) + speedAt(i - 1)) / 2);
    t += (arc[i] - arc[i - 1]) / vm;
    out.t.push(t); out.s.push(arc[i]); out.x.push(xs[i]); out.y.push(ys[i]); out.v.push(speedAt(i));
  }
  out.tBottom = t;
  const vEnd = speedAt(N), flat = Lx * 0.5;
  const tf = vEnd > 0.05 ? flat / vEnd : 0;
  for (let k = 1; k <= 60; k++) { out.t.push(t + (tf * k) / 60); out.s.push(S + (flat * k) / 60); out.x.push(Lx + (flat * k) / 60); out.y.push(0); out.v.push(vEnd); }
  out.tEnd = t + tf;
  memo.set(key, out);
  if (memo.size > 40) memo.delete(memo.keys().next().value!);
  return out;
}

function sample(p: Path, t: number) {
  if (t <= 0) return { x: 0, y: p.y[0], v: 0, i: 0 };
  let lo = 0, hi = p.t.length - 1;
  if (t >= p.t[hi]) return { x: p.x[hi], y: p.y[hi], v: p.v[hi], i: hi };
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (p.t[mid] <= t) lo = mid; else hi = mid; }
  const k = (t - p.t[lo]) / (p.t[hi] - p.t[lo]);
  return { x: p.x[lo] + (p.x[hi] - p.x[lo]) * k, y: p.y[lo] + (p.y[hi] - p.y[lo]) * k, v: p.v[lo] + (p.v[hi] - p.v[lo]) * k, i: lo };
}

const energies = (v: V, y: number, vel: number) => {
  const E0 = v.m * v.g * v.h, Ep = v.m * v.g * y, Ec = (v.m * vel * vel) / 2;
  return { E0, Ep, Ec, Ed: Math.max(0, E0 - Ep - Ec) };
};

export const energyRamp: SimModule = {
  action: "Descer",
  duration: (v) => path(v).tEnd,
  results(v) {
    const E0 = v.m * v.g * v.h, keep = 1 - v.loss / 100;
    const vb = Math.sqrt(2 * v.g * v.h * keep);
    return [
      { label: "Energia potencial no alto (mgh)", value: J(E0), color: C.Ep },
      { label: "Velocidade ao chegar ao chão", value: `${fmt(vb, 1)} m/s`, color: C.v },
      { label: "Energia cinética no chão", value: J(E0 * keep), color: C.Ec },
      { label: "Energia dissipada", value: J(E0 * (1 - keep)), color: C.Ed },
    ];
  },
  live(v, t) {
    const s = sample(path(v), t), e = energies(v, s.y, s.v);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: C.t },
      { label: "altura", value: `${fmt(s.y, 2)} m`, color: C.h },
      { label: "velocidade", value: `${fmt(s.v, 1)} m/s`, color: C.v },
      { label: "Ep", value: J(e.Ep), color: C.Ep },
      { label: "Ec", value: J(e.Ec), color: C.Ec },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const p = path(v), s = sample(p, t), e = energies(v, s.y, s.v);
    sky(ctx, w, h);
    const panelW = Math.min(220, w * 0.26);
    const groundY = h - 48, left = 40, right = w - panelW - 40;
    const totalX = p.x[p.x.length - 1];
    const k = Math.min((right - left) / totalX, (groundY - 50) / v.h);
    const X = (x: number) => left + x * k, Y = (y: number) => groundY - y * k;
    // rampa (concreto)
    ctx.fillStyle = "#3a4688";
    ctx.beginPath(); ctx.moveTo(X(0), groundY);
    for (let i = 0; i <= 80; i++) { const u = i / 80; ctx.lineTo(X(u * p.Lx), Y(v.h * (1 - u) ** 2)); }
    ctx.lineTo(X(p.Lx), groundY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = v.loss > 0 ? "rgba(255,107,94,.7)" : "#8c9ad6"; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80; const xx = X(u * p.Lx), yy = Y(v.h * (1 - u) ** 2); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
    ctx.lineTo(X(totalX), groundY); ctx.stroke();
    ctx.fillStyle = "#1f9a5f"; ctx.fillRect(0, groundY, w, h - groundY);
    labels.reserve({ x: X(0), y: Y(v.h), w: X(p.Lx) - X(0), h: groundY - Y(v.h) });
    // altura da rampa
    dashedLine(ctx, X(0) - 18, Y(v.h), X(0) - 18, groundY, C.h, 2);
    labels.place({ text: `h = ${fmt(v.h, 1)} m`, color: C.h }, [[X(0) + 2, Y(v.h) - 28], [X(0) + 60, Y(v.h) - 26]]);
    // skatista
    const u = Math.min(1, s.x / p.Lx);
    const slope = s.x < p.Lx ? Math.atan(2 * v.h * (1 - u) / p.Lx) : 0;
    const bx = X(s.x), by = Y(s.y);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(slope);
    ctx.fillStyle = "#11182e"; ctx.fillRect(-18, -6, 36, 5);
    ctx.beginPath(); ctx.arc(-11, 0, 3.5, 0, 7); ctx.arc(11, 0, 3.5, 0, 7); ctx.fill();
    ctx.fillStyle = C.m; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-7, -38, 14, 30, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8a5a3c"; ctx.beginPath(); ctx.arc(0, -46, 8, 0, 7); ctx.fill();
    ctx.restore();
    labels.reserveCircle(bx, by - 24, 30);
    // barras de energia
    const px0 = w - panelW - 10, base = groundY - 34, maxH = base - 64;
    ctx.fillStyle = "rgba(6,16,42,.6)"; ctx.beginPath(); ctx.roundRect(px0, 18, panelW, base + 22, 14); ctx.fill();
    labels.reserve({ x: px0, y: 18, w: panelW, h: base + 22 });
    ctx.fillStyle = "#8592b5"; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left"; ctx.fillText("ENERGIA", px0 + 14, 38);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 10.5px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "right"; ctx.fillText(`- - total ${J(e.E0)}`, px0 + panelW - 12, 38);
    const sc = maxH / Math.max(e.E0, 1), bw = (panelW - 60) / 3;
    const items: [string, number, string][] = [["Ep", e.Ep, C.Ep], ["Ec", e.Ec, C.Ec], ["dissipada", e.Ed, C.Ed]];
    items.forEach(([name, val, color], i) => {
      const x = px0 + 15 + i * (bw + 15);
      bar(ctx, x, base, bw, val * sc, color);
      ctx.fillStyle = color; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(name, x + bw / 2, base + 14);
      ctx.fillStyle = "#dfe4f5"; ctx.font = "600 10px Figtree Variable, Figtree, sans-serif";
      ctx.fillText(J(val), x + bw / 2, base + 28);
    });
    dashedLine(ctx, px0 + 10, base - e.E0 * sc, px0 + panelW - 10, base - e.E0 * sc, C.E, 1.5);
  },
};
