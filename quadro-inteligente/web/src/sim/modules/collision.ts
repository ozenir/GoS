import { arrow, bar, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { A: Q.gold, B: Q.cyan, e: Q.coral, t: Q.pink, Ed: Q.coral, p: Q.white };
const T_APPROACH = 2.2, T_AFTER = 2.8;

function phys(v: V) {
  const mA = v.mA * 1000, mB = v.mB * 1000;
  const collide = v.vA > v.vB;
  const P = mA * v.vA + mB * v.vB;
  const uA = collide ? (P + mB * v.e * (v.vB - v.vA)) / (mA + mB) : v.vA;
  const uB = collide ? (P + mA * v.e * (v.vA - v.vB)) / (mA + mB) : v.vB;
  const Ek0 = (mA * v.vA ** 2 + mB * v.vB ** 2) / 2, Ek1 = (mA * uA ** 2 + mB * uB ** 2) / 2;
  return { mA, mB, collide, P, uA, uB, Ek0, Ek1, gap: collide ? (v.vA - v.vB) * T_APPROACH : 6 };
}
const kJ = (x: number) => `${fmt(x / 1000, 1)} kJ`;

export const collision: SimModule = {
  action: "Soltar os vagões",
  duration: () => T_APPROACH + T_AFTER,
  results(v) {
    const p = phys(v);
    if (!p.collide) return [{ label: "Choque", value: "não ocorre: B não está sendo alcançado", color: C.e }];
    return [
      { label: "Velocidade de A depois", value: `${fmt(p.uA, 2)} m/s`, color: C.A },
      { label: "Velocidade de B depois", value: `${fmt(p.uB, 2)} m/s`, color: C.B },
      { label: "Quantidade de movimento (antes = depois)", value: `${fmt(p.P, 0)} kg·m/s`, color: C.p },
      { label: "Energia cinética antes → depois", value: `${kJ(p.Ek0)} → ${kJ(p.Ek1)}`, color: Q.mint },
      { label: "Energia dissipada", value: kJ(p.Ek0 - p.Ek1), color: C.Ed },
    ];
  },
  live(v, t) {
    const p = phys(v), after = p.collide && t >= T_APPROACH;
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: C.t },
      { label: "velocidade de A", value: `${fmt(after ? p.uA : v.vA, 2)} m/s`, color: C.A },
      { label: "velocidade de B", value: `${fmt(after ? p.uB : v.vB, 2)} m/s`, color: C.B },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const p = phys(v);
    plain(ctx, w, h);
    const lA = 1.6 + v.mA * 0.45, lB = 1.6 + v.mB * 0.45; // comprimento dos vagões (m)
    // posições (frente de A encosta na traseira de B no instante do choque)
    const xA = (tt: number) => (p.collide && tt > T_APPROACH ? v.vA * T_APPROACH + p.uA * (tt - T_APPROACH) : v.vA * tt);
    const xB = (tt: number) => p.gap + (p.collide && tt > T_APPROACH ? v.vB * T_APPROACH + p.uB * (tt - T_APPROACH) : v.vB * tt);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 50; i++) { const tt = ((T_APPROACH + T_AFTER) * i) / 50; lo = Math.min(lo, xA(tt) - lA); hi = Math.max(hi, xB(tt) + lB); }
    const pad = (hi - lo) * 0.06, s = (w - 60) / (hi - lo + 2 * pad);
    const X = (x: number) => 30 + (x - lo + pad) * s;
    const railY = h * 0.38;
    // trilho e dormentes
    ctx.fillStyle = "#3a4688";
    for (let x = 0; x < w; x += 22) ctx.fillRect(x, railY + 4, 12, 8);
    ctx.fillStyle = "#9aa6d6"; ctx.fillRect(0, railY, w, 4);
    const wagon = (x0: number, len: number, color: string, name: string, m: number) => {
      const x = X(x0), L = len * s, hgt = Math.min(64, 26 + m * 6);
      ctx.fillStyle = color; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, railY - 10 - hgt, L, hgt, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#11182e"; ctx.beginPath(); ctx.arc(x + L * 0.22, railY - 6, 7, 0, 7); ctx.arc(x + L * 0.78, railY - 6, 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#06102a"; ctx.font = "800 13px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${name} · ${fmt(m, m % 1 ? 1 : 0)} t`, x + L / 2, railY - 10 - hgt / 2);
      labels.reserve({ x: x - 2, y: railY - 12 - hgt, w: L + 4, h: hgt + 20 });
      return { x, L, top: railY - 10 - hgt };
    };
    const a = wagon(xA(t) - lA, lA, C.A, "A", v.mA);
    const b = wagon(xB(t), lB, C.B, "B", v.mB);
    if (p.collide && v.e === 0 && t >= T_APPROACH) { ctx.fillStyle = "#c3cbe4"; ctx.fillRect(a.x + a.L - 2, railY - 26, b.x - a.x - a.L + 4, 5); }
    const after = p.collide && t >= T_APPROACH;
    const vel = [after ? p.uA : v.vA, after ? p.uB : v.vB];
    const k = Math.min(26, 120 / Math.max(1, Math.abs(v.vA), Math.abs(v.vB), Math.abs(p.uA), Math.abs(p.uB)));
    ([[a, vel[0], C.A, "A"], [b, vel[1], C.B, "B"]] as const).forEach(([wg, u, color, name]) => {
      const cx = wg.x + wg.L / 2, y = wg.top - 22;
      if (Math.abs(u * k) > 8) { arrow(ctx, cx, y, cx + u * k, y, color, 5); labels.reserveLine(cx, y, cx + u * k, y, 8); }
      labels.place({ text: `v${name === "A" ? "ᴬ" : "ᴮ"} = ${fmt(u, 2)} m/s`, color }, [[cx, y - 26], [cx + 70, y - 26], [cx - 70, y - 26]]);
    });
    // barras: quantidade de movimento e energia cinética, antes e depois
    const base = h - 40, top = railY + 50, maxH = base - top - 26;
    const pMax = Math.max(Math.abs(p.mA * v.vA) + Math.abs(p.mB * v.vB), 1);
    const eMax = Math.max(p.Ek0, 1);
    const groupW = Math.min(260, (w - 80) / 2), bw = Math.min(34, groupW / 6);
    const drawGroup = (gx: number, title: string, before: [number, number], afterVals: [number, number], max: number, signed: boolean, extra?: number) => {
      const mid = signed ? base - maxH / 2 : base;
      const sc = (signed ? maxH / 2 : maxH) / max;
      ctx.fillStyle = "#8592b5"; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(title, gx, top - 8);
      ctx.fillStyle = "#2e3b78"; ctx.fillRect(gx, mid, groupW - 10, 2);
      const col = (x: number, vals: [number, number], label: string, show: boolean) => {
        let up = mid, down = mid;
        vals.forEach((val, i) => {
          const hpx = val * sc;
          if (!show) return;
          if (hpx >= 0) { bar(ctx, x, up, bw, hpx, i ? C.B : C.A); up -= hpx; }
          else { bar(ctx, x, down, bw, hpx, i ? C.B : C.A); down -= hpx; }
        });
        ctx.fillStyle = "#c3cbe4"; ctx.font = "600 10.5px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(label, x + bw / 2, base + 16);
      };
      col(gx + 10, before, "antes", true);
      col(gx + 10 + bw + 24, afterVals, "depois", after);
      if (extra !== undefined && after && extra > 1) {
        const x = gx + 10 + 2 * (bw + 24);
        bar(ctx, x, mid, bw, extra * sc, C.Ed);
        ctx.fillStyle = "#c3cbe4"; ctx.font = "600 10.5px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.fillText("dissipada", x + bw / 2, base + 16);
      }
      labels.reserve({ x: gx, y: top - 20, w: groupW, h: base - top + 40 });
    };
    drawGroup(30, "QUANTIDADE DE MOVIMENTO", [p.mA * v.vA, p.mB * v.vB], [p.mA * p.uA, p.mB * p.uB], pMax, true);
    drawGroup(30 + groupW + 30, "ENERGIA CINÉTICA", [(p.mA * v.vA ** 2) / 2, (p.mB * v.vB ** 2) / 2], [(p.mA * p.uA ** 2) / 2, (p.mB * p.uB ** 2) / 2], eMax, false, p.Ek0 - p.Ek1);
    if (!p.collide) labels.place({ text: "B não está sendo alcançado: não há choque", color: C.e }, [[w / 2, 26]]);
  },
};
