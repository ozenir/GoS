import { arrow, ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { load: Q.white, F: Q.gold, T: Q.lilac, h: Q.mint, rope: "#e7c79a", d: Q.coral, W: Q.orange };
const DUR = 3;

function calc(v: V) {
  const P = v.m * v.g, k = 2 ** v.n;
  return { P, F: P / k, k, rope: v.h * k, W: P * v.h };
}

export const pulleys: SimModule = {
  action: "Puxar a corda",
  duration: () => DUR,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Peso da carga P = mg", value: `${fmt(c.P, 0)} N`, color: C.load },
      { label: `Força da pessoa F = P/2${v.n ? `^${v.n}` : "⁰"}`, value: `${fmt(c.F, 1)} N`, color: C.F },
      { label: "Vantagem mecânica P/F", value: `${fmt(c.k, 0)} ×`, color: C.T },
      { label: "Corda puxada", value: `${fmt(c.rope, 1)} m (para subir ${fmt(v.h, 1)} m)`, color: C.d },
      { label: "Trabalho da pessoa F·d", value: `${fmt(c.F * c.rope, 0)} J`, color: C.W },
      { label: "Energia ganha pela carga mgh", value: `${fmt(c.W, 0)} J (igual)`, color: C.h },
    ];
  },
  live(v, t) {
    const c = calc(v), f = ease(Math.min(1, t / DUR));
    return [
      { label: "carga subiu", value: `${fmt(v.h * f, 2)} m`, color: C.h },
      { label: "corda puxada", value: `${fmt(c.rope * f, 2)} m`, color: C.d },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v), n = v.n, f = ease(Math.min(1, t / DUR));
    plain(ctx, w, h);
    const ceilY = 34, r = 20;
    ctx.fillStyle = "#24306e"; ctx.fillRect(0, 0, w, ceilY);
    ctx.strokeStyle = "#5b6aa8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, ceilY); ctx.lineTo(w, ceilY); ctx.stroke();
    labels.reserve({ x: 0, y: 0, w, h: ceilY + 4 });
    const s = Math.min(78, (h - ceilY - 190) / Math.max(n, 1));
    const ppm = Math.min(55, 46 / (2 ** Math.max(n - 1, 0) * v.h));
    const x0 = w / 2 - (n * r) / 2 - 60;
    const xs = (k: number) => x0 + (k - 1) * r; // centro da polia móvel k
    const base = (k: number) => ceilY + 70 + (n - k) * s; // altura inicial (tela) da polia k
    const ys = (k: number) => base(k) - v.h * 2 ** (k - 1) * f * ppm;
    const wheel = (x: number, y: number, color: string) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#1a2550"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fillStyle = color; ctx.fill();
      labels.reserveCircle(x, y, r + 4);
    };
    const rope = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = C.rope; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      labels.reserveLine(x1, y1, x2, y2, 5);
    };
    // polia fixa no teto
    const lastX = n ? xs(n) + r : x0, fx = lastX + r, fy = ceilY + 26;
    ctx.strokeStyle = "#8aa6ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, ceilY); ctx.lineTo(fx, fy); ctx.stroke();
    // cordas e polias móveis
    for (let k = 1; k <= n; k++) {
      const x = xs(k), y = ys(k);
      rope(x - r, ceilY, x - r, y); // ponta presa ao teto
      if (k < n) rope(x + r, y, x + r, ys(k + 1) + 16); // vai até o gancho da polia de cima
      ctx.strokeStyle = "#8aa6ff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 16 + (k === 1 ? 10 : 0)); ctx.stroke();
      if (k > 1) { ctx.beginPath(); ctx.moveTo(x, y + r); ctx.lineTo(x, y + 16); ctx.stroke(); }
      labels.place({ text: `T = ${fmt(c.P / 2 ** k, 0)} N`, color: C.T, size: 12 }, [[x - r - 52, y + 8], [x - r - 52, y - 20], [x - r - 52, y + 34]]);
    }
    // corda até a polia fixa e até a mão
    const handY = ceilY + 150 + c.rope * f * ppm;
    if (n) rope(lastX, ys(n), lastX, fy);
    rope(fx + r, fy, fx + r, handY);
    wheel(fx, fy, "#8aa6ff");
    for (let k = 1; k <= n; k++) wheel(xs(k), ys(k), Q.lilac);
    // carga
    const loadTop = n ? ys(1) + 26 : ceilY + 150 - v.h * f * ppm;
    const loadX = n ? xs(1) : fx - r;
    if (!n) rope(fx - r, fy, loadX, loadTop);
    ctx.fillStyle = C.load; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(loadX - 34, loadTop, 68, 52, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#06102a"; ctx.font = "700 14px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${fmt(v.m, 0)} kg`, loadX, loadTop + 31);
    labels.reserve({ x: loadX - 36, y: loadTop - 2, w: 72, h: 56 });
    arrow(ctx, loadX, loadTop + 54, loadX, loadTop + 54 + 46, C.load, 4);
    labels.around({ text: `P = ${fmt(c.P, 0)} N`, color: C.load, size: 12 }, loadX, loadTop + 92, 10);
    // mão e força
    arrow(ctx, fx + r, handY, fx + r, handY + 52, C.F, 6);
    labels.reserveLine(fx + r, handY, fx + r, handY + 52, 9);
    labels.around({ text: `F = ${fmt(c.F, 1)} N`, color: C.F }, fx + r, handY + 40, 12);
    labels.place({ text: n ? `${n} polia${n > 1 ? "s" : ""} móve${n > 1 ? "is" : "l"}: cada uma divide a força por 2` : "só a polia fixa: muda a direção, não a força", color: C.T, size: 13 }, [[w / 2, h - 18], [w / 2, ceilY + 18]]);
  },
};
