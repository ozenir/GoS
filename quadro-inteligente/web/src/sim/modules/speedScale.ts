import { fmt, plain, Q, sci, sup } from "../kit";
import type { SimModule, V } from "../types";

const C = { v: Q.gold, ref: Q.cyan, ratio: Q.orange, og: Q.lilac };
const REFS = [
  { name: "Luz", ms: 3.0e8 },
  { name: "Som no ar", ms: 340 },
  { name: "Avião comercial", ms: 250 },
  { name: "Pessoa andando", ms: 1.4 },
  { name: "Satélite (ISS)", ms: 7660 },
];
const MARKS = [
  { name: "caracol", ms: 1e-3 },
  { name: "pessoa", ms: 1.4 },
  { name: "guepardo", ms: 30 },
  { name: "avião", ms: 250 },
  { name: "som", ms: 340 },
  { name: "ISS", ms: 7660 },
  { name: "luz", ms: 3e8 },
];
/** Ordem de grandeza pelo critério √10 ≈ 3,16. */
function og(x: number) {
  const e = Math.floor(Math.log10(x));
  return x / 10 ** e >= Math.sqrt(10) ? e + 1 : e;
}
function phys(v: V) {
  const ms = v.v / 3.6, ref = REFS[v.ref] ?? REFS[0];
  const ratio = ref.ms >= ms ? ref.ms / ms : ms / ref.ms;
  return { ms, ref, ratio, faster: ref.ms >= ms ? ref.name : "a sua velocidade", og: og(ratio) };
}

export const speedScale: SimModule = {
  action: null,
  duration: () => 0,
  results(v) {
    const p = phys(v);
    return [
      { label: "Em m/s (÷ 3,6)", value: `${fmt(p.ms, p.ms < 10 ? 2 : 1)} m/s`, color: C.v },
      { label: "Notação científica", value: `${sci(p.ms)} m/s`, color: C.v },
      { label: p.ref.ms >= p.ms ? `${p.ref.name} é mais rápido(a)` : `Mais rápido que ${p.ref.name.toLowerCase()}`, value: p.ratio < 1000 ? `${fmt(p.ratio, 2)} vezes (${sci(p.ratio)})` : `${sci(p.ratio)} vezes`, color: C.ratio },
      { label: "Ordem de grandeza da razão", value: `10${sup(p.og)}`, color: C.og },
    ];
  },
  draw({ ctx, w, h, labels }, v) {
    const p = phys(v);
    plain(ctx, w, h);
    // conversão no topo
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "700 20px Figtree Variable, Figtree, sans-serif";
    const conv = `${fmt(v.v, v.v % 1 ? 2 : 0)} km/h ÷ 3,6 = ${fmt(p.ms, p.ms < 10 ? 2 : 1)} m/s = ${sci(p.ms)} m/s`;
    ctx.fillStyle = C.v; ctx.fillText(conv, w / 2, 34);
    labels.reserve({ x: 0, y: 14, w, h: 40 });
    // régua logarítmica 10⁻³ … 10⁹ m/s
    const e0 = -3, e1 = 9, x0 = 40, x1 = w - 40, y = h * 0.55;
    const X = (ms: number) => x0 + ((Math.log10(ms) - e0) / (e1 - e0)) * (x1 - x0);
    ctx.strokeStyle = "#8c9ad6"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.font = "600 12px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = "#c3cbe4";
    for (let e = e0; e <= e1; e++) {
      const X0 = x0 + ((e - e0) / (e1 - e0)) * (x1 - x0);
      ctx.fillRect(X0 - 1, y - 8, 2, 16);
      ctx.fillText(`10${sup(e)}`, X0, y + 24);
    }
    labels.reserve({ x: 0, y: y - 10, w, h: 46 });
    ctx.fillStyle = "#8592b5"; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "right";
    ctx.fillText("m/s (escala logarítmica: cada marca vale 10 vezes a anterior)", x1, y + 50);
    labels.reserve({ x: x1 - 380, y: y + 38, w: 380, h: 20 });
    // a sua velocidade e a referência (rótulos acima da régua, antes de tudo)
    const xv = X(p.ms), xr = X(p.ref.ms);
    const tri = (x: number, color: string) => {
      ctx.fillStyle = color; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 9, y - 24); ctx.lineTo(x + 9, y - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    };
    tri(xv, C.v); tri(xr, C.ref);
    labels.reserveCircle(xv, y - 15, 12); labels.reserveCircle(xr, y - 15, 12);
    const top = y - 150;
    // arco entre as duas (desenhado antes: os rótulos ficam por cima, legíveis)
    ctx.save();
    ctx.strokeStyle = C.ratio; ctx.lineWidth = 2.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(xv, y - 28); ctx.bezierCurveTo(xv, top, xr, top, xr, y - 28); ctx.stroke();
    ctx.restore();
    labels.place({ text: `${fmt(p.ms, p.ms < 10 ? 2 : 1)} m/s`, color: C.v }, [[xv, y - 44], [xv - 60, y - 44], [xv + 60, y - 44], [xv, y - 72]]);
    labels.place({ text: `${p.ref.name}: ${sci(p.ref.ms)} m/s`, color: C.ref }, [[xr, y - 44], [xr - 90, y - 44], [xr + 90, y - 44], [xr, y - 72], [xr - 90, y - 72]]);
    labels.place({ text: `× ${sci(p.ratio)}  ·  ordem de grandeza 10${sup(p.og)}`, color: C.ratio }, [[(xv + xr) / 2, top - 14], [w / 2, top - 14], [w / 2, 80]]);
    // referências fixas, abaixo da régua (duas faixas)
    MARKS.forEach((m) => {
      const X0 = X(m.ms);
      ctx.fillStyle = "#aab4d4"; ctx.beginPath(); ctx.arc(X0, y, 4, 0, 7); ctx.fill();
      labels.place({ text: m.name, color: "#aab4d4", size: 11 }, [[X0, y + 76], [X0, y + 102], [X0, y + 128]]);
    });
  },
};
