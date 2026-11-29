import { arrow, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { v: Q.cyan, Fc: Q.gold, fat: Q.coral, R: Q.white, ok: Q.mint, bad: Q.coral };
const G = 10;

function calc(v: V) {
  const vs = v.v / 3.6;
  const Fc = (v.m * vs * vs) / v.R, fmax = v.mu * v.m * G;
  const vmax = Math.sqrt(v.mu * G * v.R);
  return { vs, Fc, fmax, vmax, ok: Fc <= fmax + 1e-9, ac: (vs * vs) / v.R };
}

export const curve: SimModule = {
  action: "Fazer a curva",
  duration: () => 5,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Velocidade", value: `${fmt(c.vs, 1)} m/s`, color: C.v },
      { label: "Aceleração centrípeta v²/R", value: `${fmt(c.ac, 2)} m/s²`, color: C.Fc },
      { label: "Força centrípeta necessária mv²/R", value: `${fmt(c.Fc, 0)} N`, color: C.Fc },
      { label: "Atrito estático máximo μmg", value: `${fmt(c.fmax, 0)} N`, color: C.fat },
      { label: "Velocidade máxima √(μgR)", value: `${fmt(c.vmax, 1)} m/s = ${fmt(c.vmax * 3.6, 0)} km/h`, color: C.ok },
      { label: "Resultado", value: c.ok ? "faz a curva: o atrito dá conta" : "derrapa: o atrito não basta", color: c.ok ? C.ok : C.bad },
    ];
  },
  verdict(v) {
    const c = calc(v);
    return c.ok ? `Fez a curva. Margem até derrapar: ${fmt(c.vmax * 3.6 - v.v, 0)} km/h.` : `Derrapou: precisaria de ${fmt(c.Fc, 0)} N e o atrito só dá ${fmt(c.fmax, 0)} N.`;
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v);
    plain(ctx, w, h);
    const cx = w * 0.42, cy = h * 0.55, Rpx = Math.min(w * 0.3, h * 0.38);
    // pista vista de cima
    ctx.strokeStyle = "#2a3670"; ctx.lineWidth = 46; ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, 7); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(cx, cy, Rpx, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#1f9a5f"; ctx.beginPath(); ctx.arc(cx, cy, Rpx - 24, 0, 7); ctx.fill();
    labels.reserveCircle(cx, cy, Rpx + 26);
    // raio
    ctx.strokeStyle = C.R; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - Rpx); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.R; ctx.font = "600 13px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`R = ${fmt(v.R, 0)} m`, cx + 6, cy - Rpx / 2);
    // movimento (ângulo em tela, velocidade angular visual fixa)
    const wvis = 1.1, tSlip = 1.2;
    let x: number, y: number, dirx: number, diry: number;
    const ang0 = -Math.PI / 2;
    if (c.ok || t < tSlip) {
      const a = ang0 + wvis * t;
      x = cx + Rpx * Math.cos(a); y = cy + Rpx * Math.sin(a);
      dirx = -Math.sin(a); diry = Math.cos(a);
    } else {
      const a = ang0 + wvis * tSlip;
      const x0 = cx + Rpx * Math.cos(a), y0 = cy + Rpx * Math.sin(a);
      dirx = -Math.sin(a); diry = Math.cos(a);
      const s = (t - tSlip) * wvis * Rpx;
      x = x0 + dirx * s; y = y0 + diry * s;
      ctx.strokeStyle = "rgba(255,107,94,.6)"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    }
    // carro
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(diry, dirx));
    ctx.fillStyle = Q.white; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-20, -11, 40, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3fd5f2"; ctx.fillRect(4, -8, 9, 16);
    ctx.restore();
    // vetores: velocidade (tangente) e força para o centro
    arrow(ctx, x, y, x + dirx * 70, y + diry * 70, C.v, 5);
    labels.around({ text: "v", vec: true, color: C.v }, x + dirx * 70, y + diry * 70, 10);
    if (c.ok || t < tSlip) {
      const ux = (cx - x) / Rpx, uy = (cy - y) / Rpx, L = Math.min(Rpx * 0.8, 40 + 60 * (c.Fc / Math.max(c.fmax, 1)));
      arrow(ctx, x, y, x + ux * L, y + uy * L, C.fat, 6);
      labels.around({ text: "f", sub: "at", vec: true, color: C.fat }, x + ux * L, y + uy * L, 10);
    }
    // barras: necessária × disponível
    const bx = w - 150, by = h - 40, H = h * 0.55, top = Math.max(c.Fc, c.fmax) * 1.1;
    const barH = (F: number) => (F / top) * H;
    ctx.fillStyle = C.Fc; ctx.fillRect(bx, by - barH(c.Fc), 40, barH(c.Fc));
    ctx.fillStyle = C.fat; ctx.fillRect(bx + 60, by - barH(c.fmax), 40, barH(c.fmax));
    labels.reserve({ x: bx - 4, y: by - H - 4, w: 108, h: H + 8 });
    ctx.fillStyle = "#cfd6f0"; ctx.font = "600 12px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("precisa", bx + 20, by + 16); ctx.fillText("atrito máx.", bx + 80, by + 16);
    labels.place({ text: c.ok ? "mv²/R ≤ μmg: faz a curva" : "mv²/R > μmg: derrapa pela tangente", color: c.ok ? C.ok : C.bad }, [[w / 2, 22], [w / 2, h - 16]]);
  },
};
