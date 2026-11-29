import { arrow, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

/**
 * Tubo de Venturi: continuidade (A₁v₁ = A₂v₂) e Bernoulli (Δp = ½ρ(v₂² − v₁²)).
 * As partículas andam com a velocidade local (escala visual fixa para o trecho largo);
 * os manômetros mostram a coluna d'água sobre cada trecho, com o largo a 1,0 m.
 */
const C = { Q: Q.sky, v1: Q.gold, v2: Q.coral, p: Q.mint, water: "#2f6fd6", wall: "#aab4d4" };
const RHO = 1000, G = 10, H1 = 1.0; // kg/m³, m/s², coluna do manômetro do trecho largo (m)
/** Desnível em cm, ou em m a partir de 1 m. */
const alt = (m: number) => (Math.abs(m) >= 1 ? `${fmt(m, 2)} m` : `${fmt(m * 100, 1)} cm`);

function calc(v: V) {
  const A1 = (Math.PI * (v.d1 / 100) ** 2) / 4, A2 = (Math.PI * (v.d2 / 100) ** 2) / 4;
  const q = v.Q / 1000;
  const v1 = q / A1, v2 = q / A2;
  const dp = 0.5 * RHO * (v2 * v2 - v1 * v1);
  return { A1, A2, v1, v2, dp, dh: dp / (RHO * G), h2: H1 - dp / (RHO * G) };
}

/** Perfil do tubo (meia-altura em px) ao longo de x: largo, afunila, estreito, alarga, largo. */
function profile(w: number, r1: number, r2: number) {
  const xs = [0.05, 0.33, 0.43, 0.6, 0.7, 0.95].map((k) => k * w);
  const R = (x: number) => {
    if (x <= xs[1] || x >= xs[4]) return r1;
    if (x >= xs[2] && x <= xs[3]) return r2;
    const k = x < xs[2] ? (x - xs[1]) / (xs[2] - xs[1]) : 1 - (x - xs[3]) / (xs[4] - xs[3]);
    const s = (1 - Math.cos(Math.PI * k)) / 2;
    return r1 + (r2 - r1) * s;
  };
  return { xs, R };
}

export const flow: SimModule = {
  action: null,
  duration: () => Infinity,
  timeScale: () => 1,
  results(v) {
    const c = calc(v);
    return [
      { label: "Áreas A₁ e A₂", value: `${fmt(c.A1 * 1e4, 1)} cm² e ${fmt(c.A2 * 1e4, 1)} cm²`, color: C.v1 },
      { label: "Velocidade no trecho largo v₁ = Q/A₁", value: `${fmt(c.v1, 2)} m/s`, color: C.v1 },
      { label: "Velocidade no estreito v₂ = Q/A₂", value: `${fmt(c.v2, 2)} m/s`, color: C.v2 },
      { label: "v₂/v₁ = A₁/A₂ = (d₁/d₂)²", value: fmt(c.v2 / c.v1, 2), color: C.v2 },
      { label: "Δp = p₁ − p₂ = ½ρ(v₂² − v₁²)", value: `${fmt(c.dp / 1000, 2)} kPa`, color: C.p },
      { label: "Desnível nos manômetros Δh = Δp/ρg", value: `${alt(c.dh)} de água`, color: C.p },
    ];
  },
  live(v) {
    const c = calc(v);
    return [
      { label: "v₁", value: `${fmt(c.v1, 2)} m/s`, color: C.v1 },
      { label: "v₂", value: `${fmt(c.v2, 2)} m/s`, color: C.v2 },
      { label: "Δh", value: alt(c.dh), color: C.p },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const c = calc(v);
    plain(ctx, w, h);
    const y0 = h * 0.7;
    const k = (h * 0.13) / Math.max(v.d1, v.d2, 4); // px por cm de diâmetro (o trecho mais largo ocupa ~13% da altura)
    const r1 = Math.max(5, (v.d1 * k) / 2 + 3), r2 = Math.max(3, (v.d2 * k) / 2 + 2);
    const { xs, R } = profile(w, r1, r2);
    // água e paredes
    ctx.beginPath();
    for (let x = xs[0]; x <= xs[5]; x += 2) ctx.lineTo(x, y0 - R(x));
    for (let x = xs[5]; x >= xs[0]; x -= 2) ctx.lineTo(x, y0 + R(x));
    ctx.closePath();
    ctx.fillStyle = C.water; ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = C.wall; ctx.lineWidth = 3;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      for (let x = xs[0]; x <= xs[5]; x += 2) ctx.lineTo(x, y0 + sgn * R(x));
      ctx.stroke();
    }
    labels.reserve({ x: xs[0], y: y0 - r1 - 4, w: xs[5] - xs[0], h: 2 * r1 + 8 });
    // partículas: avançam em "volume" uniforme; a posição sai invertendo o volume acumulado ∝ ∫R²dx
    const step = 2, cum: number[] = [0];
    for (let x = xs[0] + step; x <= xs[5]; x += step) cum.push(cum[cum.length - 1] + R(x) ** 2 * step);
    const total = cum[cum.length - 1];
    const pxPerSecWide = Math.min(140, 30 + 45 * c.v1); // escala visual no trecho largo
    const rate = pxPerSecWide * r1 * r1;
    ctx.fillStyle = "#ffffff";
    for (let lane = -1; lane <= 1; lane++) {
      for (let i = 0; i < 14; i++) {
        const target = ((i / 14) * total + rate * t + lane * 0.37 * total) % total;
        let lo = 0, hi = cum.length - 1;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < target) lo = mid + 1; else hi = mid; }
        const x = xs[0] + lo * step;
        ctx.beginPath(); ctx.arc(x, y0 + lane * R(x) * 0.55, 2.6, 0, 7); ctx.fill();
      }
    }
    // manômetros (colunas d'água): largo a H1; estreito a H1 − Δh
    const pxPerM = h * 0.32;
    const tubes = [{ x: (xs[0] + xs[1]) / 2, H: H1, col: C.v1, name: "1" }, { x: (xs[2] + xs[3]) / 2, H: c.h2, col: C.v2, name: "2" }];
    for (const tb of tubes) {
      const top = y0 - R(tb.x);
      const tubeTop = top - pxPerM * 1.15;
      ctx.strokeStyle = C.wall; ctx.lineWidth = 2;
      ctx.strokeRect(tb.x - 6, tubeTop, 12, top - tubeTop);
      const hpx = Math.max(0, Math.min(top - tubeTop, tb.H * pxPerM));
      ctx.fillStyle = C.water; ctx.globalAlpha = 0.6; ctx.fillRect(tb.x - 5, top - hpx, 10, hpx); ctx.globalAlpha = 1;
      labels.reserve({ x: tb.x - 8, y: tubeTop, w: 16, h: top - tubeTop });
    }
    const [m1, m2] = tubes;
    const yh1 = y0 - R(m1.x) - Math.min(H1, 1.15) * pxPerM;
    const yh2 = y0 - R(m2.x) - Math.max(0, c.h2) * pxPerM;
    ctx.setLineDash([5, 5]); ctx.strokeStyle = C.p; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(m1.x, yh1); ctx.lineTo(m2.x + 30, yh1); ctx.stroke(); ctx.setLineDash([]);
    if (c.dh > 0.005) {
      arrow(ctx, m2.x + 24, yh1, m2.x + 24, Math.min(yh2, y0 - R(m2.x) - 2), C.p, 3);
      labels.place({ text: `Δh = ${alt(c.dh)}`, color: C.p, size: 12 }, [[m2.x + 78, (yh1 + yh2) / 2], [m2.x + 78, yh1 - 16]]);
    }
    if (c.h2 < 0) labels.place({ text: "p₂ abaixo da atmosférica: a coluna esvazia (sucção)", color: C.v2, size: 12 }, [[w / 2, 26], [w / 2, 50]]);
    // setas das velocidades
    const L1 = Math.min(80, 16 + 18 * c.v1), L2 = Math.min(150, 16 + 18 * c.v2);
    arrow(ctx, xs[4] + 20, y0 + r1 + 26, xs[4] + 20 + L1, y0 + r1 + 26, C.v1, 4);
    labels.place({ text: "v", sub: "1", color: C.v1, size: 12 }, [[xs[4] + 20 + L1 + 18, y0 + r1 + 26]]);
    arrow(ctx, m2.x - L2 / 2, y0 + r1 + 26, m2.x + L2 / 2, y0 + r1 + 26, C.v2, 4);
    labels.place({ text: "v", sub: "2", color: C.v2, size: 12 }, [[m2.x, y0 + r1 + 48]]);
    labels.place({ text: "continuidade: A₁v₁ = A₂v₂", color: C.v2, size: 13 }, [[w * 0.27, 22], [w * 0.27, h - 14]]);
    labels.place({ text: "Bernoulli: mais rápido, menos pressão", color: C.p, size: 13 }, [[w * 0.74, 22], [w * 0.74, h - 14]]);
  },
};
