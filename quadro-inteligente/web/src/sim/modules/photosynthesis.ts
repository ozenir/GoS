import { axes, dot, fmt, plain, Q, series, type Plot, px, py } from "../kit";
import type { SimModule, V } from "../types";

const C = { light: Q.gold, co2: Q.cyan, temp: Q.coral, rate: Q.mint };
const fT = (T: number) => (T <= 30 ? Math.exp(-(((T - 30) / 12) ** 2)) : Math.exp(-(((T - 30) / 7) ** 2)));
function rate(light: number, co2: number, temp: number) {
  const terms = [light * 1.0, co2 * 1.5, 100 * fT(temp)];
  const r = Math.min(...terms);
  return { r, limiting: terms.indexOf(r) };
}
const LIMIT = [
  { name: "luz", color: C.light },
  { name: "CO₂", color: C.co2 },
  { name: "temperatura (velocidade das enzimas)", color: C.temp },
];

export const photosynthesis: SimModule = {
  action: null,
  duration: () => Infinity,
  results(v) {
    const { r, limiting } = rate(v.light, v.co2, v.temp);
    return [
      { label: "Taxa de fotossíntese", value: `${fmt(r, 0)} bolhas de O₂ por minuto`, color: C.rate },
      { label: "Fator limitante", value: r < 0.5 && v.light === 0 ? "luz (sem luz não há fotossíntese)" : LIMIT[limiting].name, color: LIMIT[limiting].color },
      { label: "Em 1 hora", value: `${fmt(r * 60, 0)} bolhas`, color: C.rate },
    ];
  },
  live(v, t) {
    const { r } = rate(v.light, v.co2, v.temp);
    return [
      { label: "tempo", value: `${fmt(t, 0)} s`, color: Q.pink },
      { label: "bolhas liberadas", value: fmt(Math.floor((t * r) / 60), 0), color: C.rate },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const { r, limiting } = rate(v.light, v.co2, v.temp);
    plain(ctx, w, h);
    const sceneW = w * 0.52;
    // bancada
    const benchY = h - 40;
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, benchY, w, h - benchY);
    // lâmpada e luz
    const lx = 54, ly = h * 0.3;
    const glow = v.light / 100;
    if (glow > 0) {
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, sceneW * 0.9);
      g.addColorStop(0, `rgba(255,214,102,${0.55 * glow})`); g.addColorStop(1, "rgba(255,214,102,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.arc(lx, ly, sceneW * 0.9, -0.5, 0.75); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#5b6aa8"; ctx.fillRect(lx - 4, ly, 8, benchY - ly);
    ctx.fillStyle = glow > 0 ? `rgba(255,220,120,${0.35 + 0.65 * glow})` : "#3a4688";
    ctx.beginPath(); ctx.arc(lx, ly, 16, 0, 7); ctx.fill();
    labels.place({ text: `luz ${fmt(v.light, 0)}%`, color: C.light }, [[lx + 10, ly - 38]]);
    // béquer com água
    const bx = sceneW * 0.38, bw = sceneW * 0.5, by = h * 0.18, bh = benchY - by;
    ctx.fillStyle = "rgba(127,200,255,.16)"; ctx.fillRect(bx, by + bh * 0.12, bw, bh * 0.88);
    ctx.strokeStyle = "rgba(220,235,255,.6)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, benchY); ctx.lineTo(bx + bw, benchY); ctx.lineTo(bx + bw, by); ctx.stroke();
    labels.reserve({ x: bx - 4, y: by - 4, w: bw + 8, h: bh + 8 });
    // elódea (ramos com folhas)
    const stems = [bx + bw * 0.35, bx + bw * 0.55, bx + bw * 0.72];
    const leafTips: [number, number][] = [];
    stems.forEach((sx, i) => {
      const topY = by + bh * (0.3 + i * 0.06);
      ctx.strokeStyle = "#2e8b57"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx, benchY - 4); ctx.quadraticCurveTo(sx + (i - 1) * 18, (topY + benchY) / 2, sx + (i - 1) * 8, topY); ctx.stroke();
      for (let k = 0; k < 7; k++) {
        const yy = benchY - 14 - k * ((benchY - topY) / 7), xx = sx + (i - 1) * 8 * (k / 7);
        ctx.fillStyle = k % 2 ? "#45dc9c" : "#3cbf86";
        ctx.beginPath(); ctx.ellipse(xx - 9, yy, 11, 4, -0.5, 0, 7); ctx.ellipse(xx + 9, yy, 11, 4, 0.5, 0, 7); ctx.fill();
        if (k > 3) leafTips.push([xx + (k % 2 ? 12 : -12), yy - 2]);
      }
    });
    // bolhas de O₂: emissão regular conforme a taxa
    if (r > 0.3) {
      const every = 60 / r, rise = 3.2;
      const first = Math.max(0, Math.floor((t - rise) / every));
      for (let k = first; k * every <= t; k++) {
        const age = t - k * every;
        if (age < 0 || age > rise) continue;
        const [sx, sy] = leafTips[k % leafTips.length];
        const yy = sy - (age / rise) * (sy - (by + bh * 0.13));
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.strokeStyle = "rgba(127,200,255,.9)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sx + Math.sin(age * 5 + k) * 3, yy, 3 + (k % 3), 0, 7); ctx.fill(); ctx.stroke();
      }
    }
    // termômetro e CO₂
    const tx = bx + bw + 26;
    ctx.fillStyle = "#c3cbe4"; ctx.fillRect(tx - 3, by + 10, 6, bh - 40);
    const tf = Math.min(1, v.temp / 50);
    ctx.fillStyle = C.temp; ctx.fillRect(tx - 3, by + 10 + (bh - 40) * (1 - tf), 6, (bh - 40) * tf);
    ctx.beginPath(); ctx.arc(tx, by + bh - 26, 8, 0, 7); ctx.fill();
    labels.reserve({ x: tx - 10, y: by + 6, w: 20, h: bh - 20 });
    labels.place({ text: `${fmt(v.temp, 0)} °C`, color: C.temp }, [[tx + 2, by - 14], [tx + 40, by + 20]]);
    labels.place({ text: `CO₂ ${fmt(v.co2, 0)}%`, color: C.co2 }, [[bx + bw / 2, by - 14], [bx + bw / 2, by + 20]]);
    // gráfico taxa × luz (CO₂ e temperatura atuais)
    const pl: Plot = { x: sceneW + 50, y: 40, w: w - sceneW - 80, h: h - 120, x0: 0, x1: 100, y0: 0, y1: 105 };
    axes(ctx, pl, "luz (%)", "taxa (bolhas/min)");
    const pts: [number, number][] = [];
    for (let L = 0; L <= 100; L += 1) pts.push([L, rate(L, v.co2, v.temp).r]);
    series(ctx, pl, pts, C.rate, { width: 3 });
    const X = px(pl, v.light), Y = py(pl, r);
    dot(ctx, X, Y, C.light, 6);
    labels.reserve({ x: pl.x, y: pl.y, w: pl.w, h: pl.h + 26 });
    const lim = LIMIT[limiting];
    labels.place({ text: `limitante: ${v.light === 0 ? "luz" : lim.name}`, color: lim.color }, [[pl.x + pl.w / 2, pl.y + pl.h + 44], [pl.x + pl.w / 2, h - 12]]);
    labels.place({ text: `${fmt(r, 0)} bolhas/min`, color: C.rate }, [[bx + bw / 2, benchY + 20]]);
  },
};
