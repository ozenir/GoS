import { arrow, ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { m1: Q.gold, m2: Q.cyan, N: Q.mint, tau: Q.lilac, bar: "#e7c79a" };
const G = 10, HALF = 2, MAXTILT = (14 * Math.PI) / 180;

function calc(v: V) {
  const t1 = v.m1 * G * v.d1, t2 = v.m2 * G * v.d2;
  const net = t2 - t1; // > 0: gira no sentido horário (lado direito desce)
  return { t1, t2, net, N: (v.m1 + v.m2) * G, eq: Math.abs(net) < 1e-6 };
}

export const lever: SimModule = {
  action: "Soltar a barra",
  duration: () => 1.8,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Momento à esquerda m₁g·d₁", value: `${fmt(c.t1, 1)} N·m`, color: C.m1 },
      { label: "Momento à direita m₂g·d₂", value: `${fmt(c.t2, 1)} N·m`, color: C.m2 },
      { label: "Momento resultante", value: c.eq ? "zero: equilíbrio" : `${fmt(Math.abs(c.net), 1)} N·m (${c.net > 0 ? "lado direito desce" : "lado esquerdo desce"})`, color: C.tau },
      { label: "Força no apoio (equilíbrio)", value: `${fmt(c.N, 0)} N`, color: C.N },
      { label: "Para equilibrar, d₂ deveria ser", value: v.m2 > 0 ? `${fmt((v.m1 * v.d1) / v.m2, 2)} m` : "—", color: C.m2 },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v);
    plain(ctx, w, h);
    const px = w / 2, py = h * 0.6, ppm = Math.min(w * 0.42, 360) / HALF;
    const ang = c.eq ? 0 : Math.sign(c.net) * MAXTILT * ease(Math.min(1, t / 1.2));
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, py + 70, w, h);
    // apoio
    ctx.fillStyle = "#5b6aa8"; ctx.beginPath(); ctx.moveTo(px, py + 4); ctx.lineTo(px - 34, py + 70); ctx.lineTo(px + 34, py + 70); ctx.closePath(); ctx.fill();
    labels.reserve({ x: px - 36, y: py, w: 72, h: 72 });
    // barra girada
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const P = (d: number): [number, number] => [px + d * ppm * cos, py + d * ppm * sin];
    const [x0, y0] = P(-HALF), [x1, y1] = P(HALF);
    ctx.strokeStyle = C.bar; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineCap = "butt";
    labels.reserveLine(x0, y0, x1, y1, 10);
    // marcas de 0,5 m
    ctx.fillStyle = "#06102a";
    for (let d = -HALF; d <= HALF + 1e-6; d += 0.5) { const [mx, my] = P(d); ctx.beginPath(); ctx.arc(mx, my, 2, 0, 7); ctx.fill(); }
    // massas
    const hang = (d: number, m: number, color: string, label: string) => {
      if (m <= 0) return;
      const [ax, ay] = P(d);
      const size = 22 + Math.sqrt(m) * 7;
      ctx.strokeStyle = "#aab4d4"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + 30); ctx.stroke();
      ctx.fillStyle = color; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(ax - size / 2, ay + 30, size, size, 5); ctx.fill(); ctx.stroke();
      labels.reserve({ x: ax - size / 2 - 2, y: ay + 28, w: size + 4, h: size + 4 });
      arrow(ctx, ax, ay + 30 + size + 4, ax, ay + 30 + size + 4 + 20 + m * 3, color, 4);
      labels.around({ text: `${label} = ${fmt(m, 1)} kg`, color, size: 12 }, ax, ay + 30 + size / 2, size / 2 + 8);
    };
    hang(-v.d1, v.m1, C.m1, "m₁");
    hang(v.d2, v.m2, C.m2, "m₂");
    // braços
    const lane = py - 46;
    if (v.d1 > 0) { ctx.strokeStyle = C.m1; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, lane); ctx.lineTo(px - v.d1 * ppm, lane); ctx.stroke(); labels.place({ text: `d₁ = ${fmt(v.d1, 1)} m`, color: C.m1, size: 12 }, [[px - (v.d1 * ppm) / 2, lane - 14]]); }
    if (v.d2 > 0) { ctx.strokeStyle = C.m2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, lane); ctx.lineTo(px + v.d2 * ppm, lane); ctx.stroke(); labels.place({ text: `d₂ = ${fmt(v.d2, 1)} m`, color: C.m2, size: 12 }, [[px + (v.d2 * ppm) / 2, lane - 14]]); }
    if (c.eq) { arrow(ctx, px, py - 6, px, py - 6 - 60, C.N, 5); labels.around({ text: "N", vec: true, color: C.N }, px, py - 66, 10); }
    labels.place({ text: c.eq ? "m₁·d₁ = m₂·d₂: a barra fica em equilíbrio" : `gira para o lado de maior momento`, color: c.eq ? C.N : C.tau }, [[w / 2, 26], [w / 2, h - 16]]);
  },
};
