import { arrow, dashedLine, field, fmt, Q, sky } from "../kit";
import type { SimModule, V } from "../types";

const C = { v0: Q.white, th: Q.orange, h0: Q.sand, g: Q.periwinkle, target: Q.coral, t: Q.pink, x: Q.coral, y: Q.lilac, vx: Q.gold, vy: Q.cyan, dx: Q.mint };

function phys(v: V) {
  const th = (v.ang * Math.PI) / 180;
  const vx = v.v0 * Math.cos(th), vy = v.v0 * Math.sin(th);
  const tf = (vy + Math.sqrt(vy * vy + 2 * v.g * v.h0)) / v.g;
  const tTop = vy > 0 ? vy / v.g : 0;
  return { th, vx, vy, tf, A: vx * tf, H: v.h0 + (vy > 0 ? (vy * vy) / (2 * v.g) : 0), tTop };
}
const yAt = (v: V, p: ReturnType<typeof phys>, t: number) => Math.max(0, v.h0 + p.vy * t - (v.g / 2) * t * t);

export const projectile: SimModule = {
  action: "Lançar",
  keepHistory: true,
  duration: (v) => phys(v).tf,
  results(v) {
    const p = phys(v);
    return [
      { label: "Tempo de voo", value: `${fmt(p.tf, 2)} s`, color: C.t },
      { label: "Alcance A", value: `${fmt(p.A)} m`, color: C.x },
      { label: "Altura máxima H", value: `${fmt(p.H)} m`, color: C.y },
      { label: "vₓ (constante)", value: `${fmt(p.vx)} m/s`, color: C.vx },
      { label: "vᵧ inicial", value: `${fmt(p.vy)} m/s`, color: C.vy },
    ];
  },
  live(v, t) {
    const p = phys(v);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: C.t },
      { label: "distância x", value: `${fmt(p.vx * t)} m`, color: C.x },
      { label: "altura y", value: `${fmt(yAt(v, p, t))} m`, color: C.y },
      { label: "vₓ", value: `${fmt(p.vx)} m/s`, color: C.vx },
      { label: "vᵧ", value: `${fmt(p.vy - v.g * t)} m/s`, color: C.vy },
    ];
  },
  verdict(v) {
    if (!v.target) return null;
    const miss = phys(v).A - v.target;
    if (Math.abs(miss) <= Math.max(0.8, v.target * 0.02)) return `Na bandeira! Alcance de ${fmt(phys(v).A)} m.`;
    return `Alcance de ${fmt(phys(v).A)} m: ${miss > 0 ? "passou" : "faltaram"} ${fmt(Math.abs(miss))} m da bandeira.`;
  },
  draw({ ctx, w, h, labels }, v, t, history) {
    const runs = [...history, v];
    const ps = runs.map(phys);
    const oy = h - 92;
    let xm = Math.max(10, v.target ? v.target * 1.12 : 0), ym = 6;
    runs.forEach((r, i) => { xm = Math.max(xm, ps[i].A * 1.08); ym = Math.max(ym, ps[i].H * 1.15, r.h0 * 1.1); });
    const allVertical = ps.every((p) => p.A < 1);
    const s = Math.min((w - 110) / xm, (oy - 40) / ym);
    const ox = allVertical ? w / 2 : 66;
    const X = (x: number) => ox + x * s, Y = (y: number) => oy - y * s;

    sky(ctx, w, h);
    field(ctx, w, h, oy);
    labels.reserve({ x: 0, y: oy, w, h: 36 });
    // régua
    const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((k) => k * s >= 54) ?? 200;
    ctx.font = "600 11.5px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = "#c9ffe2"; ctx.textAlign = "center";
    for (let m = allVertical ? -Math.floor(ox / s / step) * step : 0; X(m) < w - 20; m += step) {
      if (X(m) < 20) continue;
      ctx.fillRect(X(m) - 1, oy + 6, 2, 7);
      ctx.fillText(`${fmt(m, step < 1 ? 1 : 0)} m`, X(m), oy + 27);
    }
    // régua vertical em lançamentos verticais
    if (allVertical) {
      const stepY = [1, 2, 5, 10, 20, 50, 100].find((k) => k * s >= 40) ?? 200;
      ctx.textAlign = "right"; ctx.fillStyle = "#c3cbe4";
      for (let m = stepY; Y(m) > 20; m += stepY) { ctx.fillRect(ox - 60, Y(m), 10, 1.5); ctx.fillText(`${m} m`, ox - 66, Y(m) + 4); }
    }
    // plataforma de saída
    if (v.h0 > 0) {
      ctx.fillStyle = "#3a45a8"; ctx.fillRect(X(0) - 24, Y(v.h0), 28, v.h0 * s);
      ctx.fillStyle = C.h0; ctx.fillRect(X(0) - 28, Y(v.h0) - 4, 36, 5);
    }
    // alvo
    if (v.target > 0) {
      const fx = X(v.target);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, oy); ctx.lineTo(fx, oy - 48); ctx.stroke();
      ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.moveTo(fx, oy - 48); ctx.lineTo(fx + 26, oy - 40); ctx.lineTo(fx, oy - 32); ctx.fill();
      labels.reserve({ x: fx - 4, y: oy - 50, w: 32, h: 50 });
    }
    const trail = (r: V, p: ReturnType<typeof phys>, upto: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.setLineDash([2, 8]); ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const tt = (upto * i) / 120; const x = X(p.vx * tt), y = Y(yAt(r, p, tt)) - 8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      for (let tt = 0.25; tt < upto - 1e-6; tt += 0.25) { ctx.globalAlpha = alpha * 0.45; ctx.beginPath(); ctx.arc(X(p.vx * tt), Y(yAt(r, p, tt)) - 8, 4.5, 0, 7); ctx.fill(); }
      ctx.restore();
    };
    // execuções anteriores, numeradas
    history.forEach((r, i) => {
      const p = ps[i];
      trail(r, p, p.tf, 0.35);
      ctx.fillStyle = C.y; ctx.beginPath(); ctx.arc(X(p.vx * p.tTop), Y(p.H) - 8, 4, 0, 7); ctx.fill();
    });
    const cur = ps[ps.length - 1];
    const done = t >= cur.tf - 1e-6 && t > 0;
    if (t > 0) trail(v, cur, t, 0.95);
    // ponto mais alto e altura máxima (quando já passou do topo)
    if (cur.vy > 0 && t >= cur.tTop) {
      const hx = X(cur.vx * cur.tTop), hy = Y(cur.H) - 8;
      dashedLine(ctx, hx, hy + 6, hx, oy - 2, C.y, 2);
      labels.reserveLine(hx, hy, hx, oy, 4);
      labels.place({ text: `H = ${fmt(cur.H)} m`, color: C.y }, [[hx + 52, (hy + oy) / 2], [hx - 52, (hy + oy) / 2], [hx + 52, hy + 20], [hx - 52, hy + 20]]);
    }
    // bola e vetores
    const bx = cur.vx * Math.min(t, cur.tf), by = yAt(v, cur, Math.min(t, cur.tf));
    const cx = X(bx), cy = Y(by) - 8;
    if (t === 0) {
      // antes do lançamento: direção e ângulo
      const L = 84;
      ctx.strokeStyle = C.th; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(cx, cy, 32, -cur.th, 0); ctx.stroke();
      arrow(ctx, cx, cy, cx + Math.cos(cur.th) * L, cy - Math.sin(cur.th) * L, C.v0, 6);
      labels.reserveLine(cx, cy, cx + Math.cos(cur.th) * L, cy - Math.sin(cur.th) * L, 8);
      labels.place({ text: "v", sub: "0", vec: true, color: C.v0 }, [[cx + Math.cos(cur.th) * (L + 22), cy - Math.sin(cur.th) * (L + 22)], [cx + Math.cos(cur.th) * L + 28, cy - Math.sin(cur.th) * L]]);
      labels.place({ text: `θ = ${v.ang}°`, color: C.th }, [[cx + 74, cy - 18], [cx + 90, cy + 14], [cx + 120, cy - 30]]);
    } else if (!done || by > 0.3) {
      const vyNow = cur.vy - v.g * t;
      const k = Math.min(3.2, 90 / Math.max(cur.vx, Math.abs(cur.vy), 1));
      const room = oy - cy - 10;
      const dy = vyNow < 0 ? Math.min(-vyNow * k, room) : vyNow * k;
      if (cur.vx * k > 12) {
        arrow(ctx, cx, cy, cx + cur.vx * k, cy, C.vx, 5.5);
        labels.reserveLine(cx, cy, cx + cur.vx * k, cy, 8);
      }
      if (dy > 12) {
        const ey = cy + (vyNow < 0 ? dy : -dy);
        arrow(ctx, cx, cy, cx, ey, C.vy, 5.5);
        labels.reserveLine(cx, cy, cx, ey, 8);
      }
      labels.reserveCircle(cx, cy, 11);
      if (cur.vx * k > 30) labels.place({ text: "v", sub: "x", vec: true, color: C.vx }, [[cx + cur.vx * k * 0.5, vyNow >= 0 ? cy + 24 : cy - 24], [cx + cur.vx * k * 0.5, vyNow >= 0 ? cy - 24 : cy + 24]]);
      if (dy > 44) labels.place({ text: "v", sub: "y", vec: true, color: C.vy }, [[cx - 26, cy + (vyNow < 0 ? dy : -dy) * 0.5], [cx + 26, cy + (vyNow < 0 ? dy : -dy) * 0.5]]);
    }
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.fill();
    ctx.fillStyle = "#0a1838"; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
    labels.reserveCircle(cx, cy, 10);
    // rótulos de alcance na faixa sob a régua (iguais viram um só)
    const groups: { A: number; n: number[] }[] = [];
    runs.forEach((r, i) => {
      if (i === runs.length - 1 && !done) return;
      const A = ps[i].A;
      if (A < 0.05) return;
      const g0 = groups.find((g) => Math.abs(g.A - A) < 0.05);
      g0 ? g0.n.push(i + 1) : groups.push({ A, n: [i + 1] });
    });
    groups.sort((a, b) => a.A - b.A).forEach((g) => {
      const who = runs.length > 1 ? `${g.n.map((n) => `${n}º`).join(" e ")} · ` : "";
      labels.inLanes({ text: `${who}A = ${fmt(g.A)} m`, color: C.x }, X(g.A), [oy + 50, oy + 72]);
    });
  },
};
