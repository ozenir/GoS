import { fmt, Q, sci } from "../kit";
import type { SimModule, V } from "../types";

const GM = 3.986e14, RE = 6.371; // m³/s², mil km
const C = { r: Q.white, T: Q.pink, v: Q.gold, alt: Q.lilac, g: Q.periwinkle, k: Q.mint, t: Q.pink };
const REFS = [
  { name: "Estação Espacial", r: 6.8 },
  { name: "GPS", r: 26.6 },
  { name: "geoestacionária", r: 42.2 },
  { name: "Lua", r: 384.4 },
];
const period = (rk: number) => 2 * Math.PI * Math.sqrt((rk * 1e6) ** 3 / GM);
function dur(T: number) {
  if (T < 2 * 3600) return `${fmt(T / 60, 0)} min`;
  if (T < 3 * 86400) return `${fmt(T / 3600, 1)} h`;
  return `${fmt(T / 86400, 1)} dias`;
}

export const orbit: SimModule = {
  action: null,
  duration: () => Infinity,
  timeScale: (v) => period(v.r) / 6, // uma volta a cada 6 s na tela
  results(v) {
    const r = v.r * 1e6, T = period(v.r);
    return [
      { label: "Período T", value: dur(T), color: C.T },
      { label: "Velocidade orbital", value: `${fmt((2 * Math.PI * r) / T / 1000, 2)} km/s`, color: C.v },
      { label: "Altitude", value: `${fmt((v.r - RE) * 1000, 0)} km`, color: C.alt },
      { label: "Gravidade nessa altura", value: `${fmt(GM / (r * r), 2)} m/s²`, color: C.g },
      { label: "T² / r³ (o mesmo para todos)", value: `${sci((T * T) / r ** 3, 2)} s²/m³`, color: C.k },
    ];
  },
  live(v, t) {
    const T = period(v.r);
    return [
      { label: "tempo decorrido", value: dur(t), color: C.t },
      { label: "voltas", value: fmt(Math.floor(t / T), 0), color: C.T },
      { label: "1 s na tela", value: `= ${dur(T / 6)}`, color: Q.sand },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    ctx.fillStyle = "#050b1f"; ctx.fillRect(0, 0, w, h);
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 110; i++) { ctx.globalAlpha = 0.15 + rnd() * 0.6; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.1, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.4;
    const s = R / v.r; // px por mil km
    // Terra
    const re = Math.max(4, RE * s);
    const g = ctx.createRadialGradient(cx - re * 0.3, cy - re * 0.3, re * 0.1, cx, cy, re);
    g.addColorStop(0, "#7fc8ff"); g.addColorStop(0.6, "#2a6fd6"); g.addColorStop(1, "#123a8a");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, re, 0, 7); ctx.fill();
    if (re > 20) {
      ctx.fillStyle = "rgba(69,220,156,.75)";
      ctx.beginPath(); ctx.ellipse(cx - re * 0.25, cy - re * 0.15, re * 0.32, re * 0.22, 0.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + re * 0.3, cy + re * 0.3, re * 0.22, re * 0.3, -0.3, 0, 7); ctx.fill();
    }
    labels.reserveCircle(cx, cy, re + 4);
    // órbitas de referência visíveis
    const T = period(v.r);
    for (const ref of REFS) {
      const rr = ref.r * s;
      if (rr > Math.min(w, h) * 0.49 || rr < re + 6 || Math.abs(ref.r - v.r) / v.r < 0.03) continue;
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const Tr = period(ref.r), turnsPerSec = (T / 6) / Tr;
      if (turnsPerSec < 3) {
        const a = (2 * Math.PI * t) / Tr;
        ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy - Math.sin(a) * rr, 3, 0, 7); ctx.fill();
      }
      labels.place({ text: `${ref.name}: ${dur(Tr)}`, color: "#aab4d4", size: 11 }, [[cx + rr * 0.72, cy - rr * 0.72], [cx - rr * 0.72, cy + rr * 0.72], [cx - rr * 0.72, cy - rr * 0.72]]);
    }
    // órbita escolhida e satélite
    ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    const a = (2 * Math.PI * t) / T;
    const sx = cx + Math.cos(a) * R, sy = cy - Math.sin(a) * R;
    ctx.strokeStyle = C.r; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(sx, sy); ctx.stroke();
    labels.reserveLine(cx, cy, sx, sy, 6);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-a);
    ctx.fillStyle = "#7fc8ff"; ctx.fillRect(-18, -4, 12, 8); ctx.fillRect(6, -4, 12, 8);
    ctx.fillStyle = C.v; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-6, -6, 12, 12, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
    labels.reserveCircle(sx, sy, 20);
    labels.around({ text: `T = ${dur(T)}`, color: C.T }, sx, sy, 16);
    const mx = (cx + sx) / 2, my = (cy + sy) / 2;
    labels.around({ text: `r = ${fmt(v.r, 1)} mil km`, color: C.r }, mx, my, 10);
  },
};
