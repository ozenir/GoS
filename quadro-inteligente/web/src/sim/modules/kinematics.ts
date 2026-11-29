import { axes, dot, fmt, plain, Q, series, type Plot, px, py } from "../kit";
import type { Readout, SimModule, V } from "../types";

const C = { A: Q.gold, aA: Q.orange, B: Q.cyan, aB: Q.sky, t: Q.pink, meet: Q.white, stop: Q.coral };
const U = (v: V) => (v.units === 1 ? { s: "km", t: "h", v: "km/h", a: "km/h²" } : { s: "m", t: "s", v: "m/s", a: "m/s²" });

interface Mover { s0: number; v0: number; a: number }
const movers = (v: V): Mover[] => [{ s0: v.sA, v0: v.vA, a: v.aA }, ...(v.bOn ? [{ s0: v.sB, v0: v.vB, a: v.aB }] : [])];
const tStop = (m: Mover, stop: boolean) => (stop && m.a !== 0 && m.v0 * m.a < 0 ? -m.v0 / m.a : Infinity);
function pos(m: Mover, t: number, stop: boolean) { const tt = Math.min(t, tStop(m, stop)); return m.s0 + m.v0 * tt + (m.a * tt * tt) / 2; }
function vel(m: Mover, t: number, stop: boolean) { return t >= tStop(m, stop) ? 0 : m.v0 + m.a * t; }

/** Primeiro encontro (t > 0) entre A e B até tMax, por varredura + bissecção. */
function meeting(v: V): number | null {
  if (!v.bOn) return null;
  const [A, B] = movers(v), stop = !!v.stop;
  const d = (t: number) => pos(A, t, stop) - pos(B, t, stop);
  const n = 600;
  let prev = d(0);
  if (Math.abs(prev) < 1e-9) return 0;
  for (let i = 1; i <= n; i++) {
    const t = (v.tMax * i) / n, cur = d(t);
    if (Math.abs(cur) < 1e-9) return t;
    if (prev * cur < 0) {
      let lo = (v.tMax * (i - 1)) / n, hi = t;
      for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (d(lo) * d(mid) <= 0) hi = mid; else lo = mid; }
      return (lo + hi) / 2;
    }
    prev = cur;
  }
  return null;
}

function car(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, dir: number, name: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir < 0 ? -1 : 1, 1);
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, 13, 26, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = color; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-26, -10, 52, 18, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-12, -22, 26, 14, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#cfe9ff"; ctx.fillRect(-7, -18, 9, 8); ctx.fillRect(4, -18, 7, 8);
  ctx.fillStyle = "#11182e";
  ctx.beginPath(); ctx.arc(-14, 9, 6, 0, 7); ctx.arc(15, 9, 6, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#06102a"; ctx.font = "800 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(name, x, y);
}

export const kinematics: SimModule = {
  action: "Iniciar",
  duration: (v) => v.tMax,
  timeScale: (v) => v.tMax / 7,
  visible: (key, v) => (["sB", "vB", "aB"].includes(key) ? !!v.bOn : true),
  unit(key, v) {
    const u = U(v);
    if (key === "sA" || key === "sB") return u.s;
    if (key === "vA" || key === "vB") return u.v;
    if (key === "aA" || key === "aB") return u.a;
    if (key === "tMax") return u.t;
    return null;
  },
  results(v) {
    const u = U(v), stop = !!v.stop, [A, B] = movers(v);
    const out: Readout[] = [
      { label: `Posição de A em t = ${fmt(v.tMax, 1)} ${u.t}`, value: `${fmt(pos(A, v.tMax, stop))} ${u.s}`, color: C.A },
      { label: `Velocidade de A em t = ${fmt(v.tMax, 1)} ${u.t}`, value: `${fmt(vel(A, v.tMax, stop))} ${u.v}`, color: C.A },
    ];
    const ts = tStop(A, stop);
    if (Number.isFinite(ts)) {
      out.push({ label: "A para em", value: `t = ${fmt(ts, 2)} ${u.t}`, color: C.stop });
      out.push({ label: "Distância até parar", value: `${fmt(Math.abs(pos(A, ts, stop) - A.s0))} ${u.s}`, color: C.stop });
    }
    if (B) {
      const tm = meeting(v);
      out.push(tm === null
        ? { label: "Encontro", value: `não ocorre até ${fmt(v.tMax, 1)} ${u.t}`, color: C.meet }
        : { label: "Encontro", value: `t = ${fmt(tm, 2)} ${u.t}, s = ${fmt(pos(A, tm, stop))} ${u.s}`, color: C.meet });
    }
    return out;
  },
  live(v, t) {
    const u = U(v), stop = !!v.stop, [A, B] = movers(v);
    const out: Readout[] = [
      { label: "tempo t", value: `${fmt(t, 2)} ${u.t}`, color: C.t },
      { label: "posição de A", value: `${fmt(pos(A, t, stop))} ${u.s}`, color: C.A },
      { label: "velocidade de A", value: `${fmt(vel(A, t, stop))} ${u.v}`, color: C.A },
    ];
    if (B) out.push({ label: "posição de B", value: `${fmt(pos(B, t, stop))} ${u.s}`, color: C.B }, { label: "velocidade de B", value: `${fmt(vel(B, t, stop))} ${u.v}`, color: C.B });
    return out;
  },
  draw({ ctx, w, h, labels }, v, t) {
    const u = U(v), stop = !!v.stop, ms = movers(v);
    plain(ctx, w, h);
    // intervalo de posições e velocidades no tempo observado
    let sMin = Infinity, sMax = -Infinity, vMin = 0, vMax = 0;
    for (const m of ms) for (let i = 0; i <= 200; i++) {
      const tt = (v.tMax * i) / 200, s = pos(m, tt, stop), vv = vel(m, tt, stop);
      sMin = Math.min(sMin, s); sMax = Math.max(sMax, s); vMin = Math.min(vMin, vv); vMax = Math.max(vMax, vv);
    }
    if (sMax - sMin < 1) { sMax += 1; sMin -= 1; }
    const sPad = (sMax - sMin) * 0.08; sMin -= sPad; sMax += sPad;
    const vPad = Math.max(1, (vMax - vMin) * 0.12); vMin -= vPad; vMax += vPad;
    const tm = meeting(v);

    // estrada
    const roadY = Math.min(110, h * 0.27), roadL = 40, roadR = w - 40;
    const RX = (s: number) => roadL + ((s - sMin) / (sMax - sMin)) * (roadR - roadL);
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, roadY - 22, w, 44);
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.setLineDash([16, 14]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, roadY); ctx.lineTo(w, roadY); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#2e3b78"; ctx.fillRect(0, roadY + 22, w, 3);
    // marcos da estrada
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((k) => (k / (sMax - sMin)) * (roadR - roadL) >= 60) ?? 1000;
    ctx.font = "600 11px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = "#aab4d4"; ctx.textAlign = "center";
    for (let s = Math.ceil(sMin / step) * step; s <= sMax; s += step) {
      ctx.fillRect(RX(s) - 1, roadY + 25, 2, 6);
      ctx.fillText(`${fmt(s, 0)} ${u.s}`, RX(s), roadY + 44);
    }
    labels.reserve({ x: 0, y: roadY - 24, w, h: 72 });
    if (tm !== null && t >= tm) {
      const xm = RX(pos(ms[0], tm, stop));
      ctx.strokeStyle = C.meet; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(xm, roadY - 30); ctx.lineTo(xm, roadY + 22); ctx.stroke(); ctx.setLineDash([]);
    }
    ms.forEach((m, i) => car(ctx, RX(pos(m, t, stop)), roadY - 4 + (i ? 0 : 0), i ? C.B : C.A, vel(m, t, stop) || m.v0 || 1, i ? "B" : "A"));

    // gráficos s × t e v × t
    const top = roadY + 64, gh = h - top - 30;
    const narrow = w < 560;
    const gw = narrow ? w - 80 : (w - 120) / 2;
    const ps: Plot = { x: 52, y: top, w: gw, h: narrow ? (gh - 40) / 2 : gh, x0: 0, x1: v.tMax, y0: sMin, y1: sMax };
    const pv: Plot = narrow
      ? { x: 52, y: top + ps.h + 40, w: gw, h: ps.h, x0: 0, x1: v.tMax, y0: vMin, y1: vMax }
      : { x: 52 + gw + 64, y: top, w: gw, h: gh, x0: 0, x1: v.tMax, y0: vMin, y1: vMax };
    axes(ctx, ps, `t (${u.t})`, `s (${u.s})`);
    axes(ctx, pv, `t (${u.t})`, `v (${u.v})`);
    ms.forEach((m, i) => {
      const color = i ? C.B : C.A;
      const full: [number, number][] = [], doneS: [number, number][] = [], fullV: [number, number][] = [], doneV: [number, number][] = [];
      for (let k = 0; k <= 200; k++) {
        const tt = (v.tMax * k) / 200;
        full.push([tt, pos(m, tt, stop)]); fullV.push([tt, vel(m, tt, stop)]);
        if (tt <= t) { doneS.push([tt, pos(m, tt, stop)]); doneV.push([tt, vel(m, tt, stop)]); }
      }
      doneS.push([t, pos(m, t, stop)]); doneV.push([t, vel(m, t, stop)]);
      series(ctx, ps, full, color, { dashed: true, alpha: 0.3, width: 2 });
      series(ctx, pv, fullV, color, { dashed: true, alpha: 0.3, width: 2 });
      // área sob v × t (deslocamento) de A
      if (i === 0 && t > 0) {
        ctx.save();
        ctx.beginPath(); ctx.rect(pv.x, pv.y, pv.w, pv.h); ctx.clip();
        ctx.fillStyle = color + "2e";
        ctx.beginPath(); ctx.moveTo(px(pv, 0), py(pv, 0));
        doneV.forEach(([x, y]) => ctx.lineTo(px(pv, x), py(pv, y)));
        ctx.lineTo(px(pv, t), py(pv, 0)); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      series(ctx, ps, doneS, color, { width: 3 });
      series(ctx, pv, doneV, color, { width: 3 });
      dot(ctx, px(ps, t), py(ps, pos(m, t, stop)), color, 5);
      dot(ctx, px(pv, t), py(pv, vel(m, t, stop)), color, 5);
      labels.reserveCircle(px(ps, t), py(ps, pos(m, t, stop)), 8);
    });
    if (tm !== null && t >= tm) {
      const X = px(ps, tm), Y = py(ps, pos(ms[0], tm, stop));
      dot(ctx, X, Y, C.meet, 6);
      labels.around({ text: `encontro: ${fmt(tm, 2)} ${u.t}, ${fmt(pos(ms[0], tm, stop))} ${u.s}`, color: C.meet }, X, Y, 14);
    }
    const ts = tStop(ms[0], stop);
    if (Number.isFinite(ts) && t >= ts && ts <= v.tMax) {
      const X = px(pv, ts), Y = py(pv, 0);
      dot(ctx, X, Y, C.stop, 5);
      labels.around({ text: `para em ${fmt(ts, 2)} ${u.t}`, color: C.stop }, X, Y, 12);
      labels.place({ text: `área = ${fmt(Math.abs(pos(ms[0], ts, stop) - ms[0].s0))} ${u.s}`, color: C.A }, [[px(pv, ts / 3), py(pv, ms[0].v0 / 3)], [px(pv, ts / 2), py(pv, vMax * 0.85)]]);
    }
  },
};
