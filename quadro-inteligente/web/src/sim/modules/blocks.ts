import { arrow, fmt, plain, Q } from "../kit";
import type { Frame, SimModule, V } from "../types";

const G = 10;
const C = { F: Q.white, A: Q.gold, B: Q.cyan, a: Q.orange, pair: Q.mint, fat: Q.coral, v: Q.sky, t: Q.pink };

function phys(v: V) {
  const M = v.mA + v.mB, fA = v.mu * v.mA * G, fB = v.mu * v.mB * G;
  const moves = v.F > v.mu * M * G + 1e-9;
  if (!moves) return { a: 0, FAB: Math.max(0, Math.min(v.F - fA, fB)), moves, fA: Math.min(v.F, fA), fB: Math.max(0, Math.min(v.F - fA, fB)) };
  const a = (v.F - v.mu * M * G) / M;
  return { a, FAB: v.mB * a + fB, moves, fA, fB };
}

function block(ctx: CanvasRenderingContext2D, x: number, base: number, size: number, color: string, name: string, mass: number) {
  ctx.save();
  ctx.fillStyle = color; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, base - size, size, size, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#06102a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `800 ${Math.round(size * 0.3)}px Bricolage Grotesque Variable, Figtree, sans-serif`;
  ctx.fillText(name, x + size / 2, base - size * 0.58);
  ctx.font = `700 ${Math.round(size * 0.16)}px Figtree Variable, Figtree, sans-serif`;
  ctx.fillText(`${fmt(mass, mass % 1 ? 1 : 0)} kg`, x + size / 2, base - size * 0.26);
  ctx.restore();
}

const size = (m: number, k: number) => k * Math.sqrt(m);
const scale0 = (N: number) => Math.min(120, 16 + N * 3);

export const blocks: SimModule = {
  action: "Empurrar",
  duration: () => 3,
  results(v) {
    const p = phys(v);
    return [
      { label: "Aceleração do conjunto", value: p.moves ? `${fmt(p.a, 2)} m/s²` : "0 (não se movem)", color: C.a },
      { label: "Força de A em B (F_AB)", value: `${fmt(p.FAB, 1)} N`, color: C.pair },
      { label: "Força de B em A (F_BA)", value: `${fmt(p.FAB, 1)} N, para trás`, color: C.pair },
      ...(v.mu > 0 ? [{ label: "Atrito total", value: `${fmt(p.fA + p.fB, 1)} N`, color: C.fat }] : []),
    ];
  },
  live(v, t) {
    const p = phys(v);
    return [
      { label: "tempo t", value: `${fmt(t, 2)} s`, color: C.t },
      { label: "velocidade", value: `${fmt(p.a * t, 2)} m/s`, color: C.v },
      { label: "deslocamento", value: `${fmt((p.a * t * t) / 2, 2)} m`, color: Q.coral },
    ];
  },
  draw(f: Frame, v, t) {
    const { ctx, w, h, labels } = f;
    const p = phys(v);
    plain(ctx, w, h);
    const k = Math.min(w / 9, h / 6.2) / Math.sqrt(Math.max(v.mA, v.mB, 4));
    const sA = size(v.mA, k), sB = size(v.mB, k);
    // cena de cima: blocos andando (o chão desliza: câmera acompanha)
    const floor = h * 0.42;
    const d = (p.a * t * t) / 2;
    ctx.fillStyle = "#1a2550"; ctx.fillRect(0, floor, w, 8);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    const pxPerM = 60, off = (d * pxPerM) % 40;
    for (let x = -off; x < w; x += 40) ctx.fillRect(x, floor + 8, 20, 4);
    if (v.mu > 0) { ctx.fillStyle = "rgba(255,107,94,.25)"; ctx.fillRect(0, floor, w, 3); }
    const total = sA + sB, x0 = (w - total) / 2 + 40;
    block(ctx, x0, floor, sA, C.A, "A", v.mA);
    block(ctx, x0 + sA, floor, sB, C.B, "B", v.mB);
    labels.reserve({ x: x0 - 4, y: floor - Math.max(sA, sB) - 4, w: total + 8, h: Math.max(sA, sB) + 20 });
    // força aplicada
    const fLen = Math.min(170, 30 + v.F * 2.4);
    const fy = floor - sA / 2;
    if (v.F > 0) {
      arrow(ctx, x0 - fLen - 6, fy, x0 - 6, fy, C.F, 7);
      labels.reserveLine(x0 - fLen - 6, fy, x0 - 6, fy, 9);
      labels.place({ text: `F = ${fmt(v.F, 0)} N`, color: C.F }, [[x0 - fLen / 2 - 6, fy - 30], [x0 - fLen / 2 - 6, fy + 30]]);
    }
    if (p.a > 0) {
      arrow(ctx, x0 + total / 2 - 40, floor - Math.max(sA, sB) - 34, x0 + total / 2 + 40, floor - Math.max(sA, sB) - 34, C.a, 5);
      labels.place({ text: `a = ${fmt(p.a, 2)} m/s²`, color: C.a }, [[x0 + total / 2 + 110, floor - Math.max(sA, sB) - 34], [x0 + total / 2, floor - Math.max(sA, sB) - 62]]);
    } else labels.place({ text: v.F > 0 ? "o atrito segura: não se movem" : "sem força: repouso", color: C.fat }, [[w / 2, floor - Math.max(sA, sB) - 40]]);

    // diagramas de corpo livre (separados)
    const base2 = h * 0.86;
    ctx.fillStyle = "#8592b5"; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("DIAGRAMAS DE CORPO LIVRE (forças horizontais)", 20, h * 0.53);
    const gap = Math.max(2 * scale0(phys(v).FAB) + 60, w * 0.22);
    const xa = w / 2 - gap / 2 - sA, xb = w / 2 + gap / 2;
    block(ctx, xa, base2, sA, C.A, "A", v.mA);
    block(ctx, xb, base2, sB, C.B, "B", v.mB);
    labels.reserve({ x: xa - 2, y: base2 - sA - 2, w: sA + 4, h: sA + 4 });
    labels.reserve({ x: xb - 2, y: base2 - sB - 2, w: sB + 4, h: sB + 4 });
    const scale = scale0;
    const ya = base2 - sA / 2, yb = base2 - sB / 2;
    if (v.F > 0) { arrow(ctx, xa - scale(v.F) - 6, ya, xa - 6, ya, C.F, 5); labels.reserveLine(xa - scale(v.F) - 6, ya, xa - 6, ya, 8); labels.place({ text: "F", vec: true, color: C.F }, [[xa - scale(v.F) / 2 - 6, ya - 26], [xa - scale(v.F) / 2 - 6, ya + 26]]); }
    if (p.FAB > 0) {
      const L = scale(p.FAB);
      // B empurra A para trás; A empurra B para a frente (mesmo módulo)
      // seta empurrando a face: B empurra A para trás (à direita de A), A empurra B para a frente (à esquerda de B)
      arrow(ctx, xa + sA + 6 + L, ya, xa + sA + 6, ya, C.pair, 5);
      arrow(ctx, xb - 6 - L, yb, xb - 6, yb, C.pair, 5);
      labels.reserveLine(xa + sA + 6 + L, ya, xa + sA + 6, ya, 8);
      labels.reserveLine(xb - 6 - L, yb, xb - 6, yb, 8);
      labels.place({ text: "F", sub: "BA", vec: true, color: C.pair }, [[xa + sA + 6 + L / 2, ya - 26], [xa + sA + 6 + L / 2, ya + 26]]);
      labels.place({ text: "F", sub: "AB", vec: true, color: C.pair }, [[xb - 6 - L / 2, yb + 26], [xb - 6 - L / 2, yb - 26]]);
    }
    if (v.mu > 0) {
      const fa = Math.min(110, 10 + p.fA * 3), fb = Math.min(110, 10 + p.fB * 3);
      if (p.fA > 0) { arrow(ctx, xa + sA / 2, base2 + 12, xa + sA / 2 - fa, base2 + 12, C.fat, 4); labels.reserveLine(xa + sA / 2, base2 + 12, xa + sA / 2 - fa, base2 + 12, 7); }
      if (p.fB > 0) { arrow(ctx, xb + sB / 2, base2 + 12, xb + sB / 2 - fb, base2 + 12, C.fat, 4); labels.reserveLine(xb + sB / 2, base2 + 12, xb + sB / 2 - fb, base2 + 12, 7); }
    }
    labels.place({ text: `par ação–reação: ${fmt(p.FAB, 1)} N cada`, color: C.pair }, [[w / 2, base2 + 36], [w / 2, h - 14]]);
  },
};

