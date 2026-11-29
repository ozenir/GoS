import { arrow, bar, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { k: Q.lilac, x: Q.orange, m: Q.white, F: Q.gold, Ep: Q.lilac, Ec: Q.mint, v: Q.cyan };

function calc(v: V) {
  const x = v.x / 100, w = Math.sqrt(v.k / v.m);
  return { x, w, F: v.k * x, E: (v.k * x * x) / 2, vmax: x * w, tRel: Math.PI / (2 * w) };
}
/** Compressão restante e velocidade no instante t (solta em t = 0). */
function state(v: V, t: number) {
  const c = calc(v);
  if (t < c.tRel) return { comp: c.x * Math.cos(c.w * t), vel: c.vmax * Math.sin(c.w * t), s: c.x - c.x * Math.cos(c.w * t) };
  return { comp: 0, vel: c.vmax, s: c.x + c.vmax * (t - c.tRel) };
}

export const spring: SimModule = {
  action: "Soltar",
  duration: (v) => calc(v).tRel + 1.6,
  timeScale: (v) => Math.min(1, 1.6 / (calc(v).tRel + 1.6)) * 1.2,
  results(v) {
    const c = calc(v);
    return [
      { label: "Força elástica F = kx", value: `${fmt(c.F, 1)} N`, color: C.F },
      { label: "Energia potencial elástica kx²/2", value: `${fmt(c.E, 2)} J`, color: C.Ep },
      { label: "Velocidade de lançamento x√(k/m)", value: `${fmt(c.vmax, 2)} m/s`, color: C.v },
      { label: "Energia cinética final mv²/2", value: `${fmt((v.m * c.vmax * c.vmax) / 2, 2)} J (igual)`, color: C.Ec },
    ];
  },
  live(v, t) {
    const s = state(v, t), c = calc(v);
    return [
      { label: "compressão", value: `${fmt(s.comp * 100, 1)} cm`, color: C.x },
      { label: "velocidade", value: `${fmt(s.vel, 2)} m/s`, color: C.v },
      { label: "Ep elástica", value: `${fmt((v.k * s.comp * s.comp) / 2, 2)} J`, color: C.Ep },
      { label: "Ec", value: `${fmt(c.E - (v.k * s.comp * s.comp) / 2, 2)} J`, color: C.Ec },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v), s = state(v, t);
    plain(ctx, w, h);
    const floorY = h * 0.5, wallX = 40, natural = 170; // comprimento natural da mola (px)
    const ppm = Math.min(500, 120 / Math.max(c.x, 0.01)); // compressão visível
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, floorY, w, 8);
    ctx.fillStyle = "#5b6aa8"; ctx.fillRect(wallX - 14, floorY - 110, 14, 118);
    // mola
    const springEnd = wallX + natural - Math.min(s.comp * ppm, natural - 30);
    ctx.strokeStyle = C.k; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wallX, floorY - 30);
    const coils = 12, seg = (springEnd - wallX) / (coils * 2);
    for (let i = 1; i <= coils * 2; i++) ctx.lineTo(wallX + i * seg, floorY - 30 + (i === coils * 2 ? 0 : i % 2 ? -14 : 14));
    ctx.stroke();
    labels.reserve({ x: wallX, y: floorY - 48, w: springEnd - wallX, h: 36 });
    // bloco: encostado na mola até soltar, depois segue
    const bx = t < c.tRel || t === 0 ? springEnd : springEnd + (s.s - c.x) * Math.min(ppm, 220);
    const bw = 54;
    ctx.fillStyle = Q.gold; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx, floorY - 56, bw, 56, 6); ctx.fill(); ctx.stroke();
    labels.reserve({ x: bx - 2, y: floorY - 58, w: bw + 4, h: 60 });
    if (s.comp > 1e-4) {
      arrow(ctx, bx + bw / 2, floorY - 70, bx + bw / 2 + 30 + (v.k * s.comp) / Math.max(c.F, 1) * 60, floorY - 70, C.F, 5);
      labels.around({ text: `F = kx`, color: C.F, size: 12 }, bx + bw / 2 + 60, floorY - 70, 16);
    } else if (t > 0) {
      arrow(ctx, bx + bw / 2, floorY - 70, bx + bw / 2 + 70, floorY - 70, C.v, 5);
      labels.around({ text: "v", vec: true, color: C.v }, bx + bw / 2 + 70, floorY - 70, 10);
    }
    // natural length mark
    ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(wallX + natural, floorY - 90); ctx.lineTo(wallX + natural, floorY + 14); ctx.stroke(); ctx.setLineDash([]);
    labels.place({ text: "comprimento natural", color: "#aab4d4", size: 11 }, [[wallX + natural, floorY + 28]]);
    // barras de energia
    const Ep = (v.k * s.comp * s.comp) / 2, Ec = c.E - Ep, base = h - 34, H = h * 0.3;
    bar(ctx, w / 2 - 70, base, 50, (Ep / Math.max(c.E, 1e-9)) * H, C.Ep);
    bar(ctx, w / 2 + 20, base, 50, (Ec / Math.max(c.E, 1e-9)) * H, C.Ec);
    labels.reserve({ x: w / 2 - 74, y: base - H - 4, w: 148, h: H + 8 });
    labels.place({ text: "Ep elástica", color: C.Ep, size: 12 }, [[w / 2 - 45, base + 14]]);
    labels.place({ text: "Ec", color: C.Ec, size: 12 }, [[w / 2 + 45, base + 14]]);
  },
};
