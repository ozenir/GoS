import { arrow, dashedLine, ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { A: Q.gold, B: Q.cyan, R: Q.coral, comp: Q.sand, axis: "#5b6aa8" };
const rad = (d: number) => (d * Math.PI) / 180;

function calc(v: V) {
  const s = v.op === 1 ? -1 : 1;
  const Ax = v.a * Math.cos(rad(v.angA)), Ay = v.a * Math.sin(rad(v.angA));
  const Bx = s * v.b * Math.cos(rad(v.angB)), By = s * v.b * Math.sin(rad(v.angB));
  const Rx = Ax + Bx, Ry = Ay + By;
  const R = Math.hypot(Rx, Ry);
  const ang = (Math.atan2(Ry, Rx) * 180) / Math.PI;
  return { Ax, Ay, Bx, By, Rx, Ry, R, ang, s };
}

export const vectors: SimModule = {
  action: "Somar",
  duration: () => 2.4,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    const between = Math.abs(((v.angB - v.angA + 540) % 360) - 180);
    return [
      { label: "Componentes de A", value: `(${fmt(c.Ax, 2)}; ${fmt(c.Ay, 2)})`, color: C.A },
      { label: v.op === 1 ? "Componentes de −B" : "Componentes de B", value: `(${fmt(c.Bx, 2)}; ${fmt(c.By, 2)})`, color: C.B },
      { label: "Resultante (Rx; Ry)", value: `(${fmt(c.Rx, 2)}; ${fmt(c.Ry, 2)})`, color: C.R },
      { label: "Módulo |R| = √(Rx² + Ry²)", value: fmt(c.R, 2), color: C.R },
      { label: "Direção de R (com o eixo x)", value: `${fmt(c.ang, 1)}°`, color: C.R },
      { label: "Ângulo entre A e B", value: `${fmt(between, 0)}°`, color: C.comp },
    ];
  },
  live(v, t) {
    const c = calc(v);
    return [
      { label: "etapa", value: t < 1.2 ? (v.op === 1 ? "invertendo B e levando à ponta de A" : "levando B à ponta de A") : "resultante: da origem à ponta", color: C.comp },
      { label: "|R|", value: fmt(c.R, 2), color: C.R },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v);
    plain(ctx, w, h);
    // escala: cabe A, B e R a partir do centro
    const span = Math.max(1, Math.abs(c.Ax) + Math.abs(c.Bx), Math.abs(c.Ay) + Math.abs(c.By), v.a, v.b);
    const k = Math.min(w, h) * 0.36 / span;
    const ox = w / 2 - ((c.Rx) / 2) * k * 0.6, oy = h / 2 + ((c.Ry) / 2) * k * 0.6;
    const X = (x: number) => ox + x * k, Y = (y: number) => oy - y * k;
    // eixos e grade leve
    ctx.strokeStyle = "rgba(91,106,168,.25)"; ctx.lineWidth = 1;
    for (let gx = Math.floor(-ox / k); gx <= (w - ox) / k; gx++) { ctx.beginPath(); ctx.moveTo(X(gx), 0); ctx.lineTo(X(gx), h); ctx.stroke(); }
    for (let gy = Math.floor((oy - h) / k); gy <= oy / k; gy++) { ctx.beginPath(); ctx.moveTo(0, Y(gy)); ctx.lineTo(w, Y(gy)); ctx.stroke(); }
    ctx.strokeStyle = C.axis; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();
    labels.place({ text: "x", color: "#aab4d4", size: 12 }, [[w - 14, oy - 14]]);
    labels.place({ text: "y", color: "#aab4d4", size: 12 }, [[ox + 14, 14]]);
    // componentes de A (tracejadas)
    dashedLine(ctx, X(c.Ax), Y(0), X(c.Ax), Y(c.Ay), C.comp, 1.6);
    dashedLine(ctx, X(0), Y(c.Ay), X(c.Ax), Y(c.Ay), C.comp, 1.6);
    // A
    arrow(ctx, X(0), Y(0), X(c.Ax), Y(c.Ay), C.A, 6);
    labels.reserveLine(X(0), Y(0), X(c.Ax), Y(c.Ay), 8);
    // B: começa na origem e desliza até a ponta de A
    const m = ease(Math.min(1, t / 1.2));
    const bx0 = c.Ax * m, by0 = c.Ay * m;
    if (t > 0 && v.op === 1) arrow(ctx, X(0), Y(0), X(-c.Bx), Y(-c.By), C.B, 3, { dashed: true });
    arrow(ctx, X(bx0), Y(by0), X(bx0 + c.Bx), Y(by0 + c.By), C.B, 6);
    labels.reserveLine(X(bx0), Y(by0), X(bx0 + c.Bx), Y(by0 + c.By), 8);
    // paralelogramo e resultante
    const r = Math.max(0, Math.min(1, (t - 1.2) / 1));
    if (r > 0) {
      dashedLine(ctx, X(c.Bx), Y(c.By), X(c.Rx), Y(c.Ry), "rgba(63,213,242,.45)", 1.6);
      dashedLine(ctx, X(0), Y(0), X(c.Bx), Y(c.By), "rgba(63,213,242,.45)", 1.6);
      arrow(ctx, X(0), Y(0), X(c.Rx * ease(r)), Y(c.Ry * ease(r)), C.R, 7);
      labels.reserveLine(X(0), Y(0), X(c.Rx), Y(c.Ry), 9);
      if (r >= 1) labels.around({ text: "R", vec: true, color: C.R }, X(c.Rx * 0.55), Y(c.Ry * 0.55), 14);
    }
    labels.around({ text: "A", vec: true, color: C.A }, X(c.Ax * 0.5), Y(c.Ay * 0.5), 14);
    labels.around({ text: v.op === 1 ? "−B" : "B", vec: true, color: C.B }, X(bx0 + c.Bx * 0.5), Y(by0 + c.By * 0.5), 14);
    labels.place({ text: v.op === 1 ? "A − B = A + (−B)" : "regra do polígono: ponta com cauda", color: C.comp, size: 13 }, [[w / 2, 22], [w / 2, h - 22]]);
  },
};
