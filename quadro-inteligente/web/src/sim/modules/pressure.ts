import { arrow, ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { p: Q.mint, liq: "#2f6fd6", F1: Q.gold, F2: Q.lilac, h: Q.mint, d: Q.coral };
const G = 10, PATM = 1.0e5;

function calc(v: V) {
  const ph = v.rho * G * v.h;
  return { ph, pt: PATM + ph, atm: (PATM + ph) / PATM, F2: v.F1 * v.ratio, d1: 0.3, d2: 0.3 / v.ratio };
}

export const pressure: SimModule = {
  action: "Empurrar o êmbolo",
  duration: () => 2,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Pressão hidrostática ρgh", value: `${fmt(c.ph / 1000, 1)} kPa`, color: C.p },
      { label: "Pressão total p₀ + ρgh", value: `${fmt(c.pt / 1000, 0)} kPa ≈ ${fmt(c.atm, 2)} atm`, color: C.p },
      { label: "Cada 1 atm extra a cada", value: `${fmt(PATM / (v.rho * G), 2)} m de profundidade`, color: C.h },
      { label: "Força no êmbolo maior F₂ = F₁·A₂/A₁", value: `${fmt(c.F2, 0)} N`, color: C.F2 },
      { label: "Se o menor desce 30 cm, o maior sobe", value: `${fmt(c.d2 * 100, 2)} cm`, color: C.d },
      { label: "Trabalho: F₁·d₁ = F₂·d₂", value: `${fmt(v.F1 * c.d1, 1)} J = ${fmt(c.F2 * c.d2, 1)} J`, color: C.F1 },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v), f = ease(Math.min(1, t / 1.6));
    plain(ctx, w, h);
    // --- tanque (Stevin)
    const tx = 30, ty = 40, tw = w * 0.4, th = h - 90;
    const liquidColor = v.rho >= 13000 ? "#9aa4b8" : v.rho <= 800 ? "#c9a13d" : C.liq;
    ctx.fillStyle = liquidColor; ctx.globalAlpha = 0.55; ctx.fillRect(tx, ty + 20, tw, th - 20); ctx.globalAlpha = 1;
    ctx.strokeStyle = "#aab4d4"; ctx.lineWidth = 3; ctx.strokeRect(tx, ty, tw, th);
    labels.reserve({ x: tx, y: ty, w: tw, h: th });
    const depthPx = ((th - 50) * v.h) / 50;
    const dy = ty + 20 + depthPx;
    ctx.strokeStyle = C.h; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(tx + tw - 26, ty + 20); ctx.lineTo(tx + tw - 26, dy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = Q.gold; ctx.beginPath(); ctx.arc(tx + tw * 0.45, dy, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#06102a"; ctx.font = "700 12px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left";
    ctx.fillStyle = Q.white; ctx.fillText(`h = ${fmt(v.h, 1)} m`, tx + 10, Math.min(ty + th - 30, dy + 26));
    ctx.fillText(`p = ${fmt(c.atm, 2)} atm`, tx + 10, Math.min(ty + th - 12, dy + 44));
    // --- prensa hidráulica (Pascal)
    const bx = w * 0.5, by = h - 60, Wsmall = 26, Wbig = Math.min(w * 0.34, Wsmall * Math.sqrt(v.ratio) * 3.2), gap = 50;
    const left = bx + 20, right = left + Wsmall + gap;
    const y1 = by - 150 + 60 * f, y2 = by - 150 - (60 * f) / v.ratio;
    ctx.fillStyle = C.liq; ctx.globalAlpha = 0.55;
    ctx.fillRect(left, y1, Wsmall, by - y1); ctx.fillRect(right, y2, Wbig, by - y2); ctx.fillRect(left, by - 30, right + Wbig - left, 30);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#aab4d4"; ctx.lineWidth = 3; ctx.strokeRect(left, by - 200, Wsmall, 200); ctx.strokeRect(right, by - 200, Wbig, 200);
    ctx.fillStyle = "#5b6aa8"; ctx.fillRect(left, y1 - 8, Wsmall, 8); ctx.fillRect(right, y2 - 8, Wbig, 8);
    labels.reserve({ x: left - 4, y: by - 204, w: right + Wbig - left + 8, h: 208 });
    arrow(ctx, left + Wsmall / 2, y1 - 70, left + Wsmall / 2, y1 - 10, C.F1, 5);
    labels.around({ text: `F₁ = ${fmt(v.F1, 0)} N`, color: C.F1, size: 12 }, left + Wsmall / 2, y1 - 70, 12);
    const L2 = Math.min(110, 30 + Math.log10(v.ratio + 1) * 45);
    arrow(ctx, right + Wbig / 2, y2 - 10, right + Wbig / 2, y2 - 10 - L2, C.F2, 7);
    labels.around({ text: `F₂ = ${fmt(c.F2, 0)} N`, color: C.F2, size: 12 }, right + Wbig / 2, y2 - 10 - L2, 12);
    labels.place({ text: "Stevin: p = p₀ + ρgh", color: C.p, size: 13 }, [[tx + tw / 2, 22]]);
    labels.place({ text: "Pascal: a pressão se transmite igual", color: C.F2, size: 13 }, [[bx + (w - bx) / 2, 22]]);
  },
};
