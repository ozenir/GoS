import { arrow, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

const C = { R: Q.white, f: Q.pink, T: Q.pink, w: Q.lilac, v: Q.gold, ac: Q.coral, phi: Q.orange };
const phys = (v: V) => {
  const w = 2 * Math.PI * v.f, vel = w * v.R;
  return { T: 1 / v.f, w, v: vel, ac: (vel * vel) / v.R };
};
/** Comprimento visual de uma seta que cresce com o valor, sem explodir. */
const grow = (x: number, x0: number, L: number) => (L * x) / (x + x0);

export const circular: SimModule = {
  action: null,
  duration: () => Infinity,
  timeScale: (v) => v.slow,
  results(v) {
    const p = phys(v);
    return [
      { label: "Período T", value: `${fmt(p.T, 2)} s`, color: C.T },
      { label: "Velocidade angular ω", value: `${fmt(p.w, 1)} rad/s`, color: C.w },
      { label: "Velocidade v = ωR", value: `${fmt(p.v, 2)} m/s (${fmt(p.v * 3.6, 1)} km/h)`, color: C.v },
      { label: "Aceleração centrípeta a꜀ = v²/R", value: `${fmt(p.ac, 1)} m/s²`, color: C.ac },
    ];
  },
  live(v, t) {
    const p = phys(v);
    const ang = (p.w * t) % (2 * Math.PI);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: Q.pink },
      { label: "voltas", value: fmt(Math.floor(t * v.f), 0), color: C.f },
      { label: "ângulo varrido", value: `${fmt(ang, 2)} rad (${fmt((ang * 180) / Math.PI, 0)}°)`, color: C.phi },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const p = phys(v);
    plain(ctx, w, h);
    const cx = w / 2, cy = h * 0.52, r = Math.min(w, h) * 0.3;
    const phi = p.w * t; // anti-horário na tela: ângulo positivo para cima
    // chão e bicicleta estilizada (só a roda)
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, cy + r + 6, w, h);
    // pneu e aro
    ctx.lineWidth = 12; ctx.strokeStyle = "#11182e"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = "#5b6aa8"; ctx.beginPath(); ctx.arc(cx, cy, r - 8, 0, 7); ctx.stroke();
    // raios girando
    ctx.strokeStyle = "rgba(200,210,240,.35)"; ctx.lineWidth = 1.5;
    for (let k = 0; k < 16; k++) {
      const a = phi + (k * Math.PI) / 8;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 9), cy - Math.sin(a) * (r - 9)); ctx.stroke();
    }
    ctx.fillStyle = "#c3cbe4"; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    labels.reserveCircle(cx, cy, 12);
    // ângulo varrido nesta volta
    const turn = phi % (2 * Math.PI);
    ctx.strokeStyle = C.phi; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.28, 0, -turn, true); ctx.stroke();
    // raio até o ponto marcado
    const Px = cx + Math.cos(phi) * r, Py = cy - Math.sin(phi) * r;
    ctx.strokeStyle = C.R; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(Px, Py); ctx.stroke(); ctx.setLineDash([]);
    // velocidade (tangente) e aceleração centrípeta (para o centro)
    const Lv = grow(p.v, 6, r * 1.5), La = grow(p.ac, 120, r * 0.95);
    const tx = -Math.sin(phi), ty = -Math.cos(phi); // tangente no sentido do giro (tela)
    arrow(ctx, Px, Py, Px + tx * Lv, Py + ty * Lv, C.v, 6);
    arrow(ctx, Px, Py, Px + (cx - Px) / r * La, Py + (cy - Py) / r * La, C.ac, 6);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(Px, Py, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2.5; ctx.stroke();
    labels.reserveLine(Px, Py, Px + tx * Lv, Py + ty * Lv, 8);
    labels.reserveLine(Px, Py, Px + (cx - Px) / r * La, Py + (cy - Py) / r * La, 8);
    labels.reserveCircle(Px, Py, 12);
    labels.around({ text: "v", vec: true, color: C.v }, Px + tx * Lv, Py + ty * Lv, 10);
    labels.around({ text: "a", sub: "c", vec: true, color: C.ac }, Px + (cx - Px) / r * La * 0.6, Py + (cy - Py) / r * La * 0.6, 12);
    // legenda do raio fora da roda
    labels.place({ text: `R = ${fmt(v.R, 2)} m`, color: C.R }, [[cx, cy + r + 30], [cx - r - 60, cy], [cx + r + 60, cy]]);
    labels.place({ text: v.slow < 1 ? `câmera lenta: ${fmt(1 / v.slow, 0)}× mais devagar` : "tempo real", color: Q.sand }, [[w - 120, 22], [120, 22]]);
  },
};
