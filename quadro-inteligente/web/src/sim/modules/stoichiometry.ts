import { ease, fmt, plain, Q } from "../kit";
import type { SimModule, V } from "../types";

type El = "C" | "H" | "O" | "N";
interface Mol { formula: string; atoms: { el: El; x: number; y: number }[]; bonds: [number, number, number][] }
interface Reaction { name: string; r: [Mol, number][]; p: [Mol, number][] }

const ATOM: Record<El, { fill: string; r: number; text: string }> = {
  H: { fill: "#f2f4fb", r: 11, text: "#1b2340" },
  C: { fill: "#3b3f4a", r: 16, text: "#ffffff" },
  O: { fill: "#ff5a4f", r: 15, text: "#ffffff" },
  N: { fill: "#4f7bff", r: 15, text: "#ffffff" },
};
const u = 22; // distância de ligação (px)
const M = {
  CH4: { formula: "CH₄", atoms: [{ el: "C", x: 0, y: 0 }, { el: "H", x: u, y: 0 }, { el: "H", x: -u, y: 0 }, { el: "H", x: 0, y: u }, { el: "H", x: 0, y: -u }], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  O2: { formula: "O₂", atoms: [{ el: "O", x: -u * 0.62, y: 0 }, { el: "O", x: u * 0.62, y: 0 }], bonds: [[0, 1, 2]] },
  CO2: { formula: "CO₂", atoms: [{ el: "C", x: 0, y: 0 }, { el: "O", x: -u * 1.25, y: 0 }, { el: "O", x: u * 1.25, y: 0 }], bonds: [[0, 1, 2], [0, 2, 2]] },
  H2O: { formula: "H₂O", atoms: [{ el: "O", x: 0, y: -4 }, { el: "H", x: -u * 0.85, y: u * 0.6 }, { el: "H", x: u * 0.85, y: u * 0.6 }], bonds: [[0, 1, 1], [0, 2, 1]] },
  H2: { formula: "H₂", atoms: [{ el: "H", x: -u * 0.5, y: 0 }, { el: "H", x: u * 0.5, y: 0 }], bonds: [[0, 1, 1]] },
  N2: { formula: "N₂", atoms: [{ el: "N", x: -u * 0.62, y: 0 }, { el: "N", x: u * 0.62, y: 0 }], bonds: [[0, 1, 3]] },
  NH3: { formula: "NH₃", atoms: [{ el: "N", x: 0, y: -3 }, { el: "H", x: -u, y: u * 0.55 }, { el: "H", x: u, y: u * 0.55 }, { el: "H", x: 0, y: -u * 1.05 }], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
} satisfies Record<string, Mol>;

const REACTIONS: Reaction[] = [
  { name: "Combustão do metano", r: [[M.CH4, 1], [M.O2, 2]], p: [[M.CO2, 1], [M.H2O, 2]] },
  { name: "Formação da água", r: [[M.H2, 2], [M.O2, 1]], p: [[M.H2O, 2]] },
  { name: "Síntese da amônia", r: [[M.N2, 1], [M.H2, 3]], p: [[M.NH3, 2]] },
];
const C = { n1: Q.gold, n2: Q.cyan, prod: Q.mint, left: Q.coral, eq: Q.white };

function plan(v: V) {
  const rx = REACTIONS[v.reaction] ?? REACTIONS[0];
  const n = [v.n1, v.n2];
  const xi = Math.min(...rx.r.map(([, c], i) => Math.floor(n[i] / c)));
  const used = rx.r.map(([, c]) => c * xi);
  const left = n.map((k, i) => k - used[i]);
  const made = rx.p.map(([, c]) => c * xi);
  const limiting = xi === 0 ? -1 : left.findIndex((l, i) => l < rx.r[i][1]);
  return { rx, n, xi, used, left, made, limiting };
}
const coef = (k: number) => (k === 1 ? "" : `${k} `);
const equation = (rx: Reaction) => `${rx.r.map(([m, c]) => coef(c) + m.formula).join(" + ")} → ${rx.p.map(([m, c]) => coef(c) + m.formula).join(" + ")}`;

function countAtoms(list: [Mol, number][]) {
  const out: Partial<Record<El, number>> = {};
  for (const [m, k] of list) for (const a of m.atoms) out[a.el] = (out[a.el] ?? 0) + k;
  return out;
}

function drawMol(ctx: CanvasRenderingContext2D, m: Mol, x: number, y: number, alpha = 1, outline?: string) {
  ctx.save(); ctx.globalAlpha = alpha;
  for (const [i, j, order] of m.bonds) {
    const a = m.atoms[i], b = m.atoms[j];
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.strokeStyle = "#c3cbe4"; ctx.lineWidth = 2.2;
    for (let k = 0; k < order; k++) {
      const o = (k - (order - 1) / 2) * 4.5;
      ctx.beginPath(); ctx.moveTo(x + a.x + nx * o, y + a.y + ny * o); ctx.lineTo(x + b.x + nx * o, y + b.y + ny * o); ctx.stroke();
    }
  }
  for (const a of m.atoms) atom(ctx, a.el, x + a.x, y + a.y);
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.stroke(); }
  ctx.restore();
}
function atom(ctx: CanvasRenderingContext2D, el: El, x: number, y: number) {
  const s = ATOM[el];
  ctx.fillStyle = s.fill; ctx.strokeStyle = "#06102a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, s.r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = s.text; ctx.font = `800 ${s.r}px Figtree Variable, Figtree, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(el, x, y + 0.5);
}

/** Posições das moléculas numa grade dentro de uma caixa. */
function grid(count: number, box: { x: number; y: number; w: number; h: number }, row0 = 0, rowsTotal = 1) {
  const cols = Math.max(1, Math.floor(box.w / 104));
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, count - r * cols);
    const x = box.x + box.w / 2 + (c - (inRow - 1) / 2) * 104;
    const y = box.y + ((row0 + r + 0.5) / rowsTotal) * box.h;
    pts.push([x, y]);
  }
  return pts;
}

export const stoichiometry: SimModule = {
  action: "Reagir",
  duration: () => 4,
  results(v) {
    const p = plan(v);
    const atomsBefore = countAtoms(p.rx.r.map(([m], i) => [m, p.n[i]] as [Mol, number]));
    return [
      { label: "Equação balanceada", value: equation(p.rx), color: C.eq },
      { label: "Vezes que a reação acontece", value: fmt(p.xi, 0), color: C.prod },
      { label: "Produtos formados", value: p.xi ? p.rx.p.map(([m], i) => `${p.made[i]} ${m.formula}`).join(" e ") : "nenhum", color: C.prod },
      { label: "Reagente limitante", value: p.limiting >= 0 ? p.rx.r[p.limiting][0].formula : p.xi === 0 ? "falta reagente para uma reação completa" : "nenhum (proporção exata)", color: C.left },
      { label: "Sobra (excesso)", value: p.left.some((l) => l > 0) ? p.rx.r.map(([m], i) => (p.left[i] ? `${p.left[i]} ${m.formula}` : "")).filter(Boolean).join(" e ") : "nada", color: C.left },
      { label: "Átomos (antes = depois)", value: Object.entries(atomsBefore).map(([el, k]) => `${k} ${el}`).join(", "), color: Q.white },
    ];
  },
  draw({ ctx, w, h, labels }, v, t) {
    const p = plan(v);
    plain(ctx, w, h);
    // equação
    ctx.font = "700 18px Figtree Variable, Figtree, sans-serif"; ctx.fillStyle = C.eq; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(equation(p.rx), w / 2, 24);
    labels.reserve({ x: 0, y: 8, w, h: 34 });
    const top = 52, bottom = h - 64, mid = w / 2;
    const L = { x: 16, y: top, w: mid - 56, h: bottom - top }, R = { x: mid + 40, y: top, w: mid - 56, h: bottom - top };
    for (const [b, name] of [[L, "REAGENTES"], [R, "PRODUTOS"]] as const) {
      ctx.fillStyle = "rgba(6,16,42,.5)"; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill();
      ctx.fillStyle = "#8592b5"; ctx.font = "700 11px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "left"; ctx.fillText(name, b.x + 12, b.y + 16);
    }
    ctx.fillStyle = "#c3cbe4"; ctx.font = "700 26px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.fillText("→", mid - 8, (top + bottom) / 2);
    const inner = (b: typeof L) => ({ x: b.x + 6, y: b.y + 26, w: b.w - 12, h: b.h - 32 });
    // posições dos reagentes (uma faixa por espécie) e dos produtos
    const rPos = p.rx.r.map((_, i) => grid(p.n[i], inner(L), i, p.rx.r.length));
    const prodRows = p.rx.p.length + (p.left.some((l) => l > 0) ? 1 : 0);
    const pPos = p.rx.p.map((_, i) => grid(p.made[i], inner(R), i, prodRows));
    const leftPos = grid(p.left.reduce((a, b) => a + b, 0), inner(R), prodRows - 1, prodRows);
    const k = t <= 1 ? 0 : t >= 3 ? 1 : ease((t - 1) / 2);
    // origem dos átomos que reagem (por elemento) e destino nos produtos
    const from: Record<string, [number, number][]> = {}, to: Record<string, [number, number][]> = {};
    p.rx.r.forEach(([m], i) => rPos[i].slice(0, p.used[i]).forEach(([x, y]) => m.atoms.forEach((a) => (from[a.el] ??= []).push([x + a.x, y + a.y]))));
    p.rx.p.forEach(([m], i) => pPos[i].forEach(([x, y]) => m.atoms.forEach((a) => (to[a.el] ??= []).push([x + a.x, y + a.y]))));
    if (k === 0) {
      p.rx.r.forEach(([m], i) => rPos[i].forEach(([x, y]) => drawMol(ctx, m, x, y)));
    } else {
      // sobras saem para o lado dos produtos, intactas
      let li = 0;
      p.rx.r.forEach(([m], i) => rPos[i].slice(p.used[i]).forEach(([x, y]) => {
        const [tx, ty] = leftPos[li++] ?? [x, y];
        drawMol(ctx, m, x + (tx - x) * k, y + (ty - y) * k, 1, k === 1 ? C.left : undefined);
      }));
      if (k < 1) {
        for (const el of Object.keys(from)) from[el].forEach(([x, y], j) => { const [tx, ty] = to[el][j] ?? [x, y]; atom(ctx, el as El, x + (tx - x) * k, y + (ty - y) * k); });
      } else {
        p.rx.p.forEach(([m], i) => pPos[i].forEach(([x, y]) => drawMol(ctx, m, x, y)));
      }
    }
    // contagem de átomos (antes = depois)
    const before = countAtoms(p.rx.r.map(([m], i) => [m, p.n[i]] as [Mol, number]));
    const after = countAtoms([...p.rx.p.map(([m], i) => [m, p.made[i]] as [Mol, number]), ...p.rx.r.map(([m], i) => [m, p.left[i]] as [Mol, number])]);
    const els = Object.keys(before) as El[];
    const txt = (o: Partial<Record<El, number>>) => els.map((el) => `${o[el] ?? 0} ${el}`).join(" · ");
    ctx.font = "600 13px Figtree Variable, Figtree, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#dfe4f5";
    ctx.fillText(`átomos: ${txt(before)}`, L.x + L.w / 2, bottom + 22);
    ctx.fillText(k === 1 ? `átomos: ${txt(after)}` : "…", R.x + R.w / 2, bottom + 22);
    if (k === 1) {
      const msg = p.left.some((l) => l > 0) ? `sobra: ${p.rx.r.map(([m], i) => (p.left[i] ? `${p.left[i]} ${m.formula}` : "")).filter(Boolean).join(" e ")}` : "nada sobra: proporção exata";
      labels.place({ text: msg, color: C.left }, [[w / 2, bottom + 46]]);
    }
  },
};
