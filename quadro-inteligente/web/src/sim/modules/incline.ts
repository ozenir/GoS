import { arrow, dashedLine, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { th: Q.orange, P: Q.white, Ppar: Q.sand, Pperp: Q.sky, N: Q.mint, fat: Q.coral, a: Q.gold, t: Q.pink, g: Q.periwinkle };
const RAMP = 4; // comprimento da rampa (m)

function phys(v: V) {
  const th = (v.ang * Math.PI) / 180;
  const P = v.m * v.g, Ppar = P * Math.sin(th), Pperp = P * Math.cos(th);
  const slides = v.ang > 0 && Math.tan(th) > v.mu + 1e-9;
  const fat = slides ? v.mu * Pperp : Ppar;
  const a = slides ? v.g * (Math.sin(th) - v.mu * Math.cos(th)) : 0;
  return { th, P, Ppar, Pperp, N: Pperp, fat, a, slides, tEnd: slides ? Math.sqrt((2 * RAMP) / a) : 2 };
}

export const incline: SimModule = {
  action: "Soltar o bloco",
  duration: (v) => Math.min(8, phys(v).tEnd),
  results(v) {
    const p = phys(v);
    return [
      { label: "Peso P = mg", value: `${fmt(p.P, 1)} N`, color: C.P },
      { label: "Componente paralela P sen θ", value: `${fmt(p.Ppar, 1)} N`, color: C.Ppar },
      { label: "Normal N = P cos θ", value: `${fmt(p.N, 1)} N`, color: C.N },
      { label: p.slides ? "Atrito cinético μN" : "Atrito estático (equilibra)", value: `${fmt(p.fat, 1)} N`, color: C.fat },
      { label: "Aceleração", value: p.slides ? `${fmt(p.a, 2)} m/s² rampa abaixo` : "0 (fica parado)", color: C.a },
      { label: "Desliza?", value: `tg θ = ${fmt(Math.tan(p.th), 2)} ${p.slides ? ">" : "≤"} μ = ${fmt(v.mu, 2)}`, color: C.th },
    ];
  },
  live(v, t) {
    const p = phys(v);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: C.t },
      { label: "velocidade", value: `${fmt(p.a * t, 2)} m/s`, color: C.a },
      { label: "percorrido na rampa", value: `${fmt(Math.min(RAMP, (p.a * t * t) / 2), 2)} m`, color: Q.coral },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const p = phys(v);
    plain(ctx, w, h);
    // rampa: base à direita, topo à esquerda
    const baseY = h - 46, footX = w - 60;
    const Lpx = Math.min((w - 160) / Math.max(0.35, Math.cos(p.th)), (h - 120) / Math.max(0.2, Math.sin(p.th)), w * 0.8);
    const topX = footX - Lpx * Math.cos(p.th), topY = baseY - Lpx * Math.sin(p.th);
    ctx.fillStyle = "#24306e"; ctx.strokeStyle = "#5b6aa8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(footX, baseY); ctx.lineTo(topX, baseY); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (v.mu > 0) { ctx.strokeStyle = "rgba(255,107,94,.45)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(footX, baseY); ctx.stroke(); }
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, baseY, w, h - baseY);
    // ângulo
    ctx.strokeStyle = C.th; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(footX, baseY, 54, Math.PI, Math.PI + p.th); ctx.stroke();
    labels.reserve({ x: footX - 60, y: baseY - 60, w: 64, h: 62 });
    labels.place({ text: `θ = ${v.ang}°`, color: C.th }, [[footX - 104, baseY - 16], [footX - 40, baseY + 22], [footX - 130, baseY + 22]]);
    // bloco
    const s = Math.min(RAMP, (p.a * t * t) / 2);
    const startFrac = 0.12, fr = startFrac + (0.62 - startFrac) * (s / RAMP);
    const ux = Math.cos(p.th), uy = Math.sin(p.th); // descendo a rampa: (ux, uy) na tela
    const nx = Math.sin(p.th), ny = -Math.cos(p.th); // normal para fora do plano (para cima)
    const bs = Math.min(70, Lpx * 0.16);
    const sx = topX + ux * Lpx * fr, sy = topY + uy * Lpx * fr;
    const cx = sx + nx * bs / 2, cy = sy + ny * bs / 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.th);
    ctx.fillStyle = Q.gold; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-bs / 2, -bs / 2, bs, bs, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
    labels.reserveCircle(cx, cy, bs * 0.62);
    // forças (escala comum)
    const k = Math.min(140, h * 0.32) / Math.max(p.P, 1);
    const tip = (dx: number, dy: number, L: number): [number, number] => [cx + dx * L, cy + dy * L];
    const [Px, Py] = tip(0, 1, p.P * k);
    const [ax, ay] = tip(ux, uy, p.Ppar * k);
    const [bx, by] = tip(-nx, -ny, p.Pperp * k);
    dashedLine(ctx, Px, Py, ax, ay, "rgba(255,255,255,.25)", 1.4);
    dashedLine(ctx, Px, Py, bx, by, "rgba(255,255,255,.25)", 1.4);
    arrow(ctx, cx, cy, ax, ay, C.Ppar, 4, { dashed: true });
    arrow(ctx, cx, cy, bx, by, C.Pperp, 4, { dashed: true });
    arrow(ctx, cx, cy, Px, Py, C.P, 6);
    const [Nx, Ny] = tip(nx, ny, p.N * k);
    arrow(ctx, cx, cy, Nx, Ny, C.N, 6);
    // atrito na superfície de contato, rampa acima, a partir da face de trás do bloco
    const fx0 = sx - ux * bs * 0.5, fy0 = sy - uy * bs * 0.5;
    const fx = fx0 - ux * p.fat * k, fy = fy0 - uy * p.fat * k;
    if (p.fat > 0.01) { arrow(ctx, fx0, fy0, fx, fy, C.fat, 5); labels.reserveLine(fx0, fy0, fx, fy, 8); }
    [[Px, Py], [ax, ay], [bx, by], [Nx, Ny]].forEach(([x, y]) => labels.reserveLine(cx, cy, x, y, 8));
    labels.around({ text: "P", vec: true, color: C.P }, Px, Py, 10);
    labels.around({ text: "N", vec: true, color: C.N }, Nx, Ny, 10);
    if (p.fat > 0.01) labels.around({ text: "f", sub: "at", vec: true, color: C.fat }, fx, fy, 10);
    labels.around({ text: "P sen θ", color: C.Ppar, size: 12 }, ax, ay, 10);
    labels.around({ text: "P cos θ", color: C.Pperp, size: 12 }, bx, by, 10);
    labels.place({ text: p.slides ? `desliza: a = ${fmt(p.a, 2)} m/s²` : "fica parado: o atrito equilibra", color: p.slides ? C.a : C.fat }, [[w / 2, 24], [w / 2, 54]]);
  },
};
