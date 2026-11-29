import { arrow, bar, fmt, plain, Q, sci } from "../kit";
import type { SimModule, V } from "../types";

const C = { m: Q.white, F: Q.gold, t: Q.pink, d: Q.coral, v: Q.cyan, W: Q.orange, Ec: Q.mint, P: Q.sky };
const at = (v: V, t: number) => {
  const a = v.F / v.m, vel = a * t, d = (a * t * t) / 2;
  return { a, v: vel, d, W: v.F * d, Ec: (v.m * vel * vel) / 2, P: v.F * vel };
};
const J = (x: number) => (Math.abs(x) >= 1e4 ? `${sci(x)} J` : `${fmt(x, 0)} J`);
const Wt = (x: number) => (Math.abs(x) >= 1e4 ? `${sci(x)} W` : `${fmt(x, 0)} W`);

export const work: SimModule = {
  action: "Acelerar",
  duration: (v) => v.t,
  results(v) {
    const e = at(v, v.t);
    return [
      { label: "Aceleração a = F/m", value: `${fmt(e.a, 2)} m/s²`, color: Q.orange },
      { label: "Distância d", value: `${fmt(e.d, 1)} m`, color: C.d },
      { label: "Velocidade final", value: `${fmt(e.v, 1)} m/s`, color: C.v },
      { label: "Trabalho W = F·d", value: J(e.W), color: C.W },
      { label: "Energia cinética final", value: J(e.Ec), color: C.Ec },
      { label: "Potência média W/t", value: `${Wt(e.W / v.t)} (${fmt(e.W / v.t / 735, 0)} cv)`, color: C.P },
    ];
  },
  live(v, t) {
    const e = at(v, t);
    return [
      { label: "tempo t", value: `${fmt(t, 1)} s`, color: C.t },
      { label: "distância d", value: `${fmt(e.d, 1)} m`, color: C.d },
      { label: "velocidade v", value: `${fmt(e.v, 1)} m/s`, color: C.v },
      { label: "potência F·v", value: Wt(e.P), color: C.P },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const e = at(v, t), end = at(v, v.t);
    plain(ctx, w, h);
    // pista: câmera fixa, carro se desloca até 85% da largura no fim
    const roadY = h * 0.36, x0 = 70, x1 = w - 90;
    const X = (d: number) => x0 + (d / Math.max(end.d, 1)) * (x1 - x0);
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, roadY - 4, w, 40);
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.setLineDash([14, 12]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, roadY + 16); ctx.lineTo(w, roadY + 16); ctx.stroke(); ctx.setLineDash([]);
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((k) => (k / Math.max(end.d, 1)) * (x1 - x0) >= 64) ?? 2000;
    ctx.font = "600 11px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = "#aab4d4"; ctx.textAlign = "center";
    for (let d = 0; d <= end.d + 1e-6; d += step) { ctx.fillRect(X(d) - 1, roadY + 36, 2, 6); ctx.fillText(`${fmt(d, 0)} m`, X(d), roadY + 56); }
    labels.reserve({ x: 0, y: roadY - 6, w, h: 66 });
    // carro
    const cx = X(e.d);
    ctx.save(); ctx.translate(cx, roadY + 4);
    ctx.fillStyle = C.m; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-30, -14, 60, 20, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-14, -28, 30, 16, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#11182e"; ctx.beginPath(); ctx.arc(-16, 7, 7, 0, 7); ctx.arc(17, 7, 7, 0, 7); ctx.fill();
    ctx.restore();
    // força resultante
    const fl = Math.min(150, 40 + v.F / 60);
    arrow(ctx, cx + 34, roadY - 6, cx + 34 + fl, roadY - 6, C.F, 6);
    labels.reserveLine(cx + 34, roadY - 6, cx + 34 + fl, roadY - 6, 9);
    labels.place({ text: `F = ${fmt(v.F, 0)} N`, color: C.F }, [[cx + 34 + fl / 2, roadY - 36], [cx - 60, roadY - 36]]);
    labels.place({ text: `m = ${fmt(v.m, 0)} kg`, color: C.m }, [[cx, roadY - 62], [cx - 100, roadY - 60]]);
    // medidor de potência (reservado antes dos rótulos)
    const base = h - 52, top = roadY + 96, maxH = base - top - 34;
    const gx = w * 0.74, gy = base - 4, gr = Math.min(105, w * 0.14, maxH);
    labels.reserve({ x: gx - gr - 10, y: gy - gr - 10, w: 2 * gr + 20, h: gr + 14 });
    // barras: trabalho × energia cinética (crescem juntas), valores acima e nomes abaixo
    const scale = maxH / Math.max(end.W, 1);
    const bw = Math.min(64, w * 0.08), gap = 120, bx = Math.max(40, w * 0.18);
    const cols: [string, number, string][] = [["trabalho W", e.W, C.W], ["energia cinética Ec", e.Ec, C.Ec]];
    cols.forEach(([name, val, color], i) => {
      const x = bx + i * gap;
      bar(ctx, x, base, bw, val * scale, color);
      labels.reserve({ x: x - 2, y: base - val * scale - 2, w: bw + 4, h: val * scale + 4 });
      labels.place({ text: J(val), color }, [[x + bw / 2, base - val * scale - 16], [x + bw / 2, top - 4]]);
      ctx.fillStyle = color; ctx.font = "700 11.5px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillText(name, x + bw / 2, base + 18);
    });
    ctx.fillStyle = "#2e3b78"; ctx.fillRect(bx - 16, base, gap + bw + 32, 2);
    labels.reserve({ x: bx - 30, y: base + 4, w: gap + bw + 60, h: 22 });
    // potência
    ctx.strokeStyle = "#2e3b78"; ctx.lineWidth = 12; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI, 2 * Math.PI); ctx.stroke();
    const frac = Math.min(1, e.P / Math.max(end.P, 1));
    ctx.strokeStyle = C.P; ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI, Math.PI + Math.PI * frac); ctx.stroke();
    const mf = Math.min(1, end.W / v.t / Math.max(end.P, 1));
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx + Math.cos(Math.PI + Math.PI * mf) * (gr - 12), gy + Math.sin(Math.PI + Math.PI * mf) * (gr - 12)); ctx.lineTo(gx + Math.cos(Math.PI + Math.PI * mf) * (gr + 12), gy + Math.sin(Math.PI + Math.PI * mf) * (gr + 12)); ctx.stroke();
    ctx.fillStyle = C.P; ctx.font = "700 13px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`P = ${Wt(e.P)}`, gx, gy - 22);
    ctx.fillStyle = "#c3cbe4"; ctx.font = "600 11px Figtree Variable, Figtree, sans-serif";
    ctx.fillText(`traço branco: média ${Wt(end.W / v.t)}`, gx, base + 18);
  },
};
