import { arrow, dashedLine, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { P: Q.white, T1: Q.gold, T2: Q.cyan, rope: "#e7c79a", comp: Q.sand };
const rad = (d: number) => (d * Math.PI) / 180;

function calc(v: V) {
  const a = rad(v.alpha), b = rad(v.beta), s = Math.sin(a + b);
  const T1 = (v.P * Math.cos(b)) / s, T2 = (v.P * Math.cos(a)) / s;
  return { a, b, T1, T2 };
}

export const knot: SimModule = {
  action: null,
  duration: () => 0,
  results(v) {
    const c = calc(v);
    return [
      { label: "Tração no fio 1 (esquerda)", value: `${fmt(c.T1, 1)} N`, color: C.T1 },
      { label: "Tração no fio 2 (direita)", value: `${fmt(c.T2, 1)} N`, color: C.T2 },
      { label: "Horizontal: T₁ cos α = T₂ cos β", value: `${fmt(c.T1 * Math.cos(c.a), 1)} = ${fmt(c.T2 * Math.cos(c.b), 1)} N`, color: C.comp },
      { label: "Vertical: T₁ sen α + T₂ sen β = P", value: `${fmt(c.T1 * Math.sin(c.a) + c.T2 * Math.sin(c.b), 1)} N`, color: C.P },
      { label: "Fio mais tracionado", value: Math.abs(c.T1 - c.T2) < 0.05 ? "iguais (ângulos iguais)" : c.T1 > c.T2 ? "fio 1 (o mais inclinado)" : "fio 2 (o mais inclinado)", color: C.comp },
    ];
  },
  draw({ ctx, w, h, labels }, v) {
    const c = calc(v);
    plain(ctx, w, h);
    const ceilY = 40;
    ctx.fillStyle = "#24306e"; ctx.fillRect(0, 0, w, ceilY);
    labels.reserve({ x: 0, y: 0, w, h: ceilY + 4 });
    // nó: altura que faz os dois fios caberem, centrado à esquerda do triângulo de forças
    const cot = 1 / Math.tan(c.a) + 1 / Math.tan(c.b);
    const dy = Math.min(190, h * 0.34, (w * 0.56) / cot);
    const ky = ceilY + dy, kx = w * 0.36 + (dy / Math.tan(c.a) - dy / Math.tan(c.b)) / 2;
    const L = kx - dy / Math.tan(c.a), R = kx + dy / Math.tan(c.b);
    ctx.strokeStyle = C.rope; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(L, ceilY); ctx.lineTo(kx, ky); ctx.lineTo(R, ceilY); ctx.moveTo(kx, ky); ctx.lineTo(kx, ky + 80); ctx.stroke();
    labels.reserveLine(L, ceilY, kx, ky, 5); labels.reserveLine(R, ceilY, kx, ky, 5); labels.reserveLine(kx, ky, kx, ky + 80, 5);
    ctx.fillStyle = Q.white; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(kx - 28, ky + 80, 56, 44, 6); ctx.fill(); ctx.stroke();
    labels.reserve({ x: kx - 30, y: ky + 78, w: 60, h: 48 });
    // ângulos
    ctx.strokeStyle = C.T1; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(L, ceilY, 36, 0, c.a); ctx.stroke();
    ctx.strokeStyle = C.T2; ctx.beginPath(); ctx.arc(R, ceilY, 36, Math.PI - c.b, Math.PI); ctx.stroke();
    labels.place({ text: `α = ${v.alpha}°`, color: C.T1, size: 12 }, [[L + 58, ceilY + 16], [L + 70, ceilY + 30]]);
    labels.place({ text: `β = ${v.beta}°`, color: C.T2, size: 12 }, [[R - 58, ceilY + 16], [R - 70, ceilY + 30]]);
    // forças no nó (escala comum)
    const k = Math.min(110, h * 0.25) / Math.max(v.P, c.T1, c.T2);
    const t1x = kx - Math.cos(c.a) * c.T1 * k, t1y = ky - Math.sin(c.a) * c.T1 * k;
    const t2x = kx + Math.cos(c.b) * c.T2 * k, t2y = ky - Math.sin(c.b) * c.T2 * k;
    dashedLine(ctx, t1x, t1y, t1x, ky, C.comp, 1.4); dashedLine(ctx, t2x, t2y, t2x, ky, C.comp, 1.4);
    arrow(ctx, kx, ky, t1x, t1y, C.T1, 6); arrow(ctx, kx, ky, t2x, t2y, C.T2, 6);
    arrow(ctx, kx + 70, ky + 4, kx + 70, ky + 4 + v.P * k, C.P, 6);
    labels.reserveLine(kx, ky, t1x, t1y, 8); labels.reserveLine(kx, ky, t2x, t2y, 8);
    labels.around({ text: "T", sub: "1", vec: true, color: C.T1 }, t1x, t1y, 10);
    labels.around({ text: "T", sub: "2", vec: true, color: C.T2 }, t2x, t2y, 10);
    labels.around({ text: "P", vec: true, color: C.P }, kx + 70, ky + 4 + v.P * k, 10);
    // triângulo de forças: P, T₂ e T₁ ponta com cauda fecham (resultante nula)
    const s2 = Math.min(130, h * 0.3) / Math.max(v.P, c.T1 * Math.sin(c.a) + 1, 1);
    const ox = w - 120 - Math.cos(c.b) * c.T2 * s2 / 2, oy = h - 44;
    const top = [ox, oy - v.P * s2] as const;
    const ax = ox + Math.cos(c.b) * c.T2 * s2, ay = oy - Math.sin(c.b) * c.T2 * s2;
    arrow(ctx, top[0], top[1], ox, oy, C.P, 4);
    arrow(ctx, ox, oy, ax, ay, C.T2, 4);
    arrow(ctx, ax, ay, top[0], top[1], C.T1, 4);
    labels.reserve({ x: Math.min(ox, ax) - 10, y: top[1] - 10, w: Math.abs(ax - ox) + 20, h: oy - top[1] + 20 });
    labels.place({ text: "forças em sequência: o triângulo fecha", color: C.comp, size: 12 }, [[w - 150, oy + 22], [w - 150, top[1] - 18]]);
  },
};
