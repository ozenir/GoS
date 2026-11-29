/**
 * Posicionamento automático dos rótulos das ilustrações do quadro
 * (diagramas e gráficos). Cada rótulo nasce na posição pedida pela aula;
 * se ali ele cobrir um traço, outro rótulo ou sair da figura, testamos
 * posições em volta do seu ponto de ancoragem e usamos a melhor. O que
 * ainda sobrar para cima/baixo vira margem da figura, para não invadir o
 * elemento vizinho do quadro.
 */
import { useLayoutEffect, type RefObject } from "react";

interface Box { l: number; t: number; r: number; b: number }

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, -1], [0, 1], [0.8, -0.8], [-0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
const GAPS = [0.2, 0.55, 1.0, 1.6];

function area(a: Box, b: Box) {
  return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
}

/** Pontos dos traços desenhados (coordenadas da caixa), exceto camadas suaves (grade). */
function obstaclePoints(box: HTMLElement, base: DOMRect, scale: number): [number, number][] {
  const pts: [number, number][] = [];
  box.querySelectorAll<SVGPathElement>("svg path.qi-stroke, svg path.qi-fill, svg circle.qi-fill").forEach((p) => {
    if (p.closest("[data-soft]")) return;
    const g = p.closest("g[opacity]");
    if (p.classList.contains("qi-fill") && g && Number(g.getAttribute("opacity")) < 0.5) return; // sombreamentos claros
    const ctm = p.getScreenCTM();
    if (!ctm) return;
    let L = 0;
    try { L = p.getTotalLength(); } catch { return; }
    const n = Math.min(240, Math.max(6, Math.ceil((L * Math.abs(ctm.a)) / 3)));
    for (let k = 0; k <= n; k++) {
      const q = p.getPointAtLength((L * k) / n);
      pts.push([(ctm.a * q.x + ctm.c * q.y + ctm.e - base.left) / scale, (ctm.b * q.x + ctm.d * q.y + ctm.f - base.top) / scale]);
    }
  });
  return pts;
}

export function layoutLabels(box: HTMLElement) {
  const figure = box.closest("figure") as HTMLElement | null;
  const base = box.getBoundingClientRect();
  if (!base.width || !box.offsetWidth) return;
  const scale = base.width / box.offsetWidth; // quadro pode estar escalado
  const W = box.offsetWidth, H = box.offsetHeight;
  const labels = [...box.querySelectorAll<HTMLElement>(".qi-lbl")].filter((l) => l.textContent?.trim());
  labels.forEach((l) => (l.style.translate = ""));
  const rectOf = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect();
    return { l: (r.left - base.left) / scale, t: (r.top - base.top) / scale, r: (r.right - base.left) / scale, b: (r.bottom - base.top) / scale };
  };
  const pts = obstaclePoints(box, base, scale);
  // áreas de formas fechadas (blocos, círculos, polígonos), por camada
  const regions: { layer: string; r: Box }[] = [];
  box.querySelectorAll<SVGSVGElement>("svg[data-region]").forEach((svg) => {
    let u: Box | null = null;
    svg.querySelectorAll<SVGGraphicsElement>("path").forEach((p) => {
      const ctm = p.getScreenCTM();
      if (!ctm) return;
      const bb = p.getBBox();
      const xs = [bb.x, bb.x + bb.width].map((x) => (ctm.a * x + ctm.e - base.left) / scale);
      const ys = [bb.y, bb.y + bb.height].map((y) => (ctm.d * y + ctm.f - base.top) / scale);
      const r = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
      u = u ? { l: Math.min(u.l, r.l), t: Math.min(u.t, r.t), r: Math.max(u.r, r.r), b: Math.max(u.b, r.b) } : r;
    });
    if (u) regions.push({ layer: svg.dataset.layer ?? "", r: u });
  });
  const placed: Box[] = [];
  // rótulos fixos (marcas dos eixos) entram como obstáculos
  labels.filter((l) => l.dataset.fixed).forEach((l) => placed.push(rectOf(l)));

  for (const l of labels.filter((x) => !x.dataset.fixed)) {
    const nat = rectOf(l);
    const w = nat.r - nat.l, h = nat.b - nat.t;
    const em = parseFloat(getComputedStyle(l).fontSize) || 16;
    const ax = (parseFloat(l.style.left) / 100) * W, ay = (parseFloat(l.style.top) / 100) * H;
    const dir = (l.dataset.dir ?? "0,0").split(",").map(Number) as [number, number];
    // rótulos centrados (nome da forma) podem ficar dentro de formas; os demais evitam o interior das formas de outras camadas
    const layer = l.closest<HTMLElement>("[data-layer]")?.dataset.layer;
    const avoid = dir[0] || dir[1] ? regions.filter((g) => g.layer !== layer) : [];
    const cands: [number, number][] = [[(nat.l + nat.r) / 2, (nat.t + nat.b) / 2]];
    const order = [dir, ...DIRS.filter(([x, y]) => x !== dir[0] || y !== dir[1])];
    for (const g of GAPS) for (const [dx, dy] of order) {
      if (!dx && !dy) continue;
      cands.push([ax + dx * (w / 2 + g * em), ay + dy * (h / 2 + g * em)]);
    }
    const ncx = (nat.l + nat.r) / 2, ncy = (nat.t + nat.b) / 2;
    let best = cands[0], bestScore = Infinity;
    for (const [cx, cy] of cands) {
      const r: Box = { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2 };
      const inner: Box = { l: r.l + 1.5, t: r.t + 1.5, r: r.r - 1.5, b: r.b - 1.5 };
      let hits = 0;
      for (const [x, y] of pts) if (x > inner.l && x < inner.r && y > inner.t && y < inner.b) hits++;
      let over = 0;
      for (const q of placed) over += area(r, q);
      let inside = 0;
      for (const g of avoid) inside += area(r, g.r);
      over += inside * 0.15;
      const outX = Math.max(0, -r.l) + Math.max(0, r.r - W);
      const outY = Math.max(0, -r.t) + Math.max(0, r.b - H);
      const score = hits * 3 + (over / (w * h)) * 60 + (outX / em) * 10 + (outY / em) * 1.5 + (Math.hypot(cx - ncx, cy - ncy) / em) * 1.2;
      if (score < bestScore - 1e-6) { bestScore = score; best = [cx, cy]; }
      if (score === 0) break;
    }
    const dx = best[0] - ncx, dy = best[1] - ncy;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) l.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    placed.push({ l: best[0] - w / 2, t: best[1] - h / 2, r: best[0] + w / 2, b: best[1] + h / 2 });
  }

  // o que ainda sai da área do desenho vira espaço reservado: margem em cima/embaixo da área
  // (entre o desenho, o elemento de cima e a legenda) e recuo nas laterais da figura
  let top = 0, bottom = 0, left = 0, right = 0;
  for (const q of placed) { top = Math.max(top, -q.t); bottom = Math.max(bottom, q.b - H); left = Math.max(left, -q.l); right = Math.max(right, q.r - W); }
  const px = (v: number) => (v > 0.5 ? `${Math.ceil(v + 3)}px` : "");
  if (box.style.marginTop !== px(top)) box.style.marginTop = px(top);
  if (box.style.marginBottom !== px(bottom)) box.style.marginBottom = px(bottom);
  if (figure) {
    if (figure.style.paddingLeft !== px(left)) figure.style.paddingLeft = px(left);
    if (figure.style.paddingRight !== px(right)) figure.style.paddingRight = px(right);
  }
}

/** Reposiciona os rótulos da caixa ao montar, ao redimensionar e quando as fontes carregam. */
export function useLabelLayout(ref: RefObject<HTMLElement | null>, key: unknown) {
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let raf = 0, lastW = -1;
    const run = () => layoutLabels(box);
    run();
    const ro = new ResizeObserver(() => {
      const w = box.offsetWidth;
      if (Math.abs(w - lastW) < 1) return;
      lastW = w;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(run);
    });
    ro.observe(box);
    document.fonts?.ready.then(() => requestAnimationFrame(run)).catch(() => {});
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [ref, key]);
}
