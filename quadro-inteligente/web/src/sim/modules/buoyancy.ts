import { arrow, ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { P: Q.white, E: Q.mint, Pa: Q.coral, body: Q.gold, frac: Q.sky };
const G = 10;

function calc(v: V) {
  const Vm3 = v.V / 1000, m = v.rhoC * 1000 * Vm3;
  const P = m * G, Emax = v.rhoL * 1000 * Vm3 * G;
  const floats = v.rhoC < v.rhoL;
  const frac = floats ? v.rhoC / v.rhoL : 1;
  return { m, P, Emax, floats, frac, E: floats ? P : Emax, Pap: floats ? 0 : P - Emax };
}

export const buoyancy: SimModule = {
  action: "Soltar no líquido",
  duration: () => 2.4,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Peso P = ρ_c·V·g", value: `${fmt(c.P, 1)} N`, color: C.P },
      { label: "Empuxo máximo ρ_L·V·g (todo submerso)", value: `${fmt(c.Emax, 1)} N`, color: C.E },
      { label: "Resultado", value: c.floats ? "flutua (ρ_c < ρ_L)" : Math.abs(v.rhoC - v.rhoL) < 1e-6 ? "fica em equilíbrio em qualquer profundidade" : "afunda (ρ_c > ρ_L)", color: c.floats ? C.E : C.Pa },
      { label: "Fração submersa ρ_c/ρ_L", value: c.floats ? `${fmt(c.frac * 100, 0)}%` : "100%", color: C.frac },
      { label: "Empuxo no equilíbrio", value: `${fmt(c.E, 1)} N`, color: C.E },
      { label: "Peso aparente (no fundo)", value: c.floats ? "—" : `${fmt(c.Pap, 1)} N`, color: C.Pa },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v), f = ease(Math.min(1, t / 2));
    plain(ctx, w, h);
    const tx = w * 0.18, tw = w * 0.5, ty = 70, th = h - 110, surf = ty + 60;
    const liquid = v.rhoL >= 13 ? "#9aa4b8" : v.rhoL <= 0.85 ? "#c9a13d" : "#2f6fd6";
    ctx.fillStyle = liquid; ctx.globalAlpha = 0.5; ctx.fillRect(tx, surf, tw, ty + th - surf); ctx.globalAlpha = 1;
    ctx.strokeStyle = "#aab4d4"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.lineTo(tx + tw, ty); ctx.stroke();
    // bloco cúbico
    const side = Math.min(130, 40 + Math.cbrt(v.V) * 42), bx = tx + tw / 2 - side / 2;
    const yStart = ty - side + 10;
    const yEnd = c.floats ? surf - side + c.frac * side : ty + th - side - 2;
    const y = yStart + (yEnd - yStart) * f;
    ctx.fillStyle = C.body; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, y, side, side, 4); ctx.fill(); ctx.stroke();
    // parte submersa sombreada
    const sub = Math.max(0, Math.min(side, y + side - surf));
    if (sub > 0) { ctx.fillStyle = "rgba(47,111,214,.35)"; ctx.fillRect(bx, y + side - sub, side, sub); }
    labels.reserve({ x: tx - 4, y: ty - 4, w: tw + 8, h: th + 8 });
    // forças (escala comum)
    const subFrac = sub / side, E = Math.min(c.Emax, c.Emax * subFrac);
    const k = Math.min(120, h * 0.28) / Math.max(c.P, c.Emax, 1);
    const cx = bx + side / 2;
    arrow(ctx, cx - 14, y + side / 2, cx - 14, y + side / 2 + c.P * k, C.P, 6);
    if (E > 0.01) arrow(ctx, cx + 14, y + side / 2, cx + 14, y + side / 2 - E * k, C.E, 6);
    // rótulos fora do tanque, ligados por cor
    const lx = tx + tw + 30;
    labels.place({ text: `P = ${fmt(c.P, 1)} N`, color: C.P }, [[lx + 60, ty + 30]]);
    labels.place({ text: `E = ${fmt(E, 1)} N`, color: C.E }, [[lx + 60, ty + 62]]);
    if (t >= 2 && !c.floats) labels.place({ text: `peso aparente = ${fmt(c.Pap, 1)} N`, color: C.Pa }, [[lx + 80, ty + 94]]);
    if (t >= 2 && c.floats) labels.place({ text: `${fmt(c.frac * 100, 0)}% submerso`, color: C.frac }, [[lx + 60, ty + 94]]);
    labels.place({ text: "Arquimedes: E = ρ_líquido · V_submerso · g", color: C.E, size: 13 }, [[w / 2, 24], [w / 2, h - 14]]);
  },
};
