import { fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

/** Arco e setor circular: a fração da volta α/360 aplicada ao contorno e à área. */
const C = { R: Q.cyan, a: Q.gold, arc: Q.coral, sector: Q.gold, C: Q.white, A: Q.mint, per: Q.lilac };
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const n = (x: number) => fmt(x, Math.abs(x) >= 100 ? 1 : 2);
/** Número com π: "4π", "2,5π". */
const piStr = (k: number) => (Math.abs(k - Math.round(k)) < 1e-9 ? `${Math.round(k)}π` : `${fmt(k, 2)}π`);

function calc(v: V) {
  const R = v.R, a = Math.max(0, Math.min(360, v.alpha));
  const f = a / 360;
  return { R, a, f, C: 2 * Math.PI * R, A: Math.PI * R * R, l: f * 2 * Math.PI * R, As: f * Math.PI * R * R };
}
function fraction(a: number) {
  if (!Number.isInteger(a) || a === 0) return fmt(a / 360, 3);
  const g = gcd(a, 360);
  return a === 360 ? "1 (a volta inteira)" : `${a}/360 = ${a / g}/${360 / g}`;
}

export const circleSector: SimModule = {
  action: null,
  duration: () => 0,
  results(v) {
    const p = calc(v);
    return [
      { label: "Fração da volta α/360", value: fraction(p.a), color: C.a },
      { label: "Contorno C = 2πR", value: `${piStr(2 * p.R)} ≈ ${n(p.C)} cm`, color: C.C },
      { label: "Área do círculo A = πR²", value: `${piStr(p.R * p.R)} ≈ ${n(p.A)} cm²`, color: C.A },
      { label: "Arco ℓ = fração × 2πR", value: `${piStr(p.f * 2 * p.R)} ≈ ${n(p.l)} cm`, color: C.arc },
      { label: "Área do setor = fração × πR²", value: `${piStr(p.f * p.R * p.R)} ≈ ${n(p.As)} cm²`, color: C.sector },
      { label: "Perímetro do setor 2R + ℓ", value: `≈ ${n(2 * p.R + p.l)} cm`, color: C.per },
    ];
  },
  draw({ ctx, w, h, labels }, v) {
    const p = calc(v);
    plain(ctx, w, h);
    const cx = w * 0.42, cy = h * 0.54;
    const r = Math.min(w * 0.3, h * 0.36) * (0.45 + 0.55 * Math.min(1, p.R / 30));
    const a1 = (-p.a * Math.PI) / 180; // canvas: ângulo cresce no sentido horário
    // marcas de 30° (fatias de 1/12)
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 1;
    for (let k = 0; k < 12; k++) {
      const t = (k * Math.PI) / 6;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(t), cy + r * Math.sin(t)); ctx.stroke();
    }
    // setor
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, 0, a1, true); ctx.closePath();
    ctx.fillStyle = "rgba(245,179,1,.28)"; ctx.fill();
    // círculo
    ctx.strokeStyle = C.C; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.stroke();
    // arco
    if (p.a > 0) { ctx.strokeStyle = C.arc; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, a1, true); ctx.stroke(); }
    // raios
    ctx.strokeStyle = C.R; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * Math.cos(a1), cy + r * Math.sin(a1)); ctx.stroke();
    // ângulo
    if (p.a > 0) { ctx.strokeStyle = C.a; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, Math.min(34, r * 0.3), 0, a1, true); ctx.stroke(); }
    ctx.fillStyle = C.C; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
    labels.reserveCircle(cx, cy, r + 4);
    // rótulos fora do círculo
    const mid = a1 / 2;
    const out = (t: number, d: number): [number, number] => [cx + (r + d) * Math.cos(t), cy + (r + d) * Math.sin(t)];
    labels.place({ text: `ℓ ≈ ${n(p.l)} cm`, color: C.arc }, [out(mid, 44), out(mid, 70), out(mid - 0.5, 60), out(mid + 0.5, 60)]);
    labels.place({ text: `R = ${fmt(p.R, p.R % 1 ? 1 : 0)} cm`, color: C.R }, [[cx + r + 50, cy + 18], [cx + r + 50, cy - 18], [cx + r / 2, cy + 22]]);
    labels.place({ text: `α = ${fmt(p.a, 0)}°`, color: C.a }, [[w - 90, 30], [w - 90, 64]]);
    labels.place({ text: `setor ≈ ${n(p.As)} cm²`, color: C.sector }, [[w - 110, h - 60], [w - 110, h - 26], [110, h - 26]]);
    labels.place({ text: `fração ${fraction(p.a).split(" = ").pop()}`, color: C.a }, [[110, 30], [110, 64]]);
  },
};
