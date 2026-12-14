/**
 * Posicionamento automático dos rótulos das ilustrações do quadro
 * (diagramas e gráficos). Cada rótulo nasce na posição pedida pela aula;
 * se ali ele cobrir um traço, outro rótulo ou sair da figura, testamos
 * posições em volta do seu ponto de ancoragem e usamos a melhor. O que
 * ainda sobrar para cima/baixo vira margem da figura, para não invadir o
 * elemento vizinho do quadro.
 *
 * Rótulos de vetores e segmentos (nome ou módulo) ficam AO LADO do traço:
 * os candidatos deslizam ao longo dele, dos dois lados, e só em último caso
 * vão para além das pontas. Para não confundir a leitura, um rótulo mantém
 * uma folga mínima dos outros rótulos e nunca fica mais perto de outro
 * traço do que do traço a que pertence.
 */
import { useLayoutEffect, type RefObject } from "react";

interface Box { l: number; t: number; r: number; b: number }
interface Pt { x: number; y: number; layer: string }

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, -1], [0, 1], [0.8, -0.8], [-0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
const GAPS = [0.2, 0.55, 1.0, 1.6, 2.3];
/** Afastamento lateral (em em) dos rótulos de traços e posições ao longo deles (fração do comprimento). */
const SIDE_GAPS = [0.3, 0.6, 1.0, 1.5];
/** Rótulos de ângulo: folga além do arco (em em) e posições dentro da abertura (fração dela, a partir de um lado). */
const WEDGE_DIST = [0.15, 0.4, 0.75, 1.2, 1.8];
const WEDGE_FRAC = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8];
/** Abertura mínima (rad, ~35°) para o rótulo do ângulo ir dentro dela. */
export const WEDGE_MIN = 0.6;
const ALONG = [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78];
/** Folga mínima entre rótulos e entre um rótulo e traços de outras formas (em em). */
const LABEL_CLEAR = 0.45;
const STROKE_CLEAR = 0.3;

function area(a: Box, b: Box) {
  return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
}
const grow = (a: Box, d: number): Box => ({ l: a.l - d, t: a.t - d, r: a.r + d, b: a.b + d });
/** Distância de um ponto à caixa (0 se dentro). */
const distTo = (a: Box, x: number, y: number) => Math.hypot(Math.max(a.l - x, 0, x - a.r), Math.max(a.t - y, 0, y - a.b));

/** Pontos dos traços desenhados (coordenadas da caixa), exceto camadas suaves (grade). */
function obstaclePoints(box: HTMLElement, base: DOMRect, scale: number): Pt[] {
  const pts: Pt[] = [];
  box.querySelectorAll<SVGPathElement>("svg path.qi-stroke, svg path.qi-fill, svg circle.qi-fill").forEach((p) => {
    if (p.closest("[data-soft]")) return;
    const g = p.closest("g[opacity]");
    if (p.classList.contains("qi-fill") && g && Number(g.getAttribute("opacity")) < 0.5) return; // sombreamentos claros
    const ctm = p.getScreenCTM();
    if (!ctm) return;
    let L = 0;
    try { L = p.getTotalLength(); } catch { return; }
    const layer = p.closest<SVGElement>("[data-layer]")?.dataset.layer ?? "";
    const n = Math.min(240, Math.max(2, Math.ceil((L * Math.abs(ctm.a)) / 3))); // ~1 ponto a cada 3 px, também nos tracinhos das linhas tracejadas
    for (let k = 0; k <= n; k++) {
      const q = p.getPointAtLength((L * k) / n);
      pts.push({ x: (ctm.a * q.x + ctm.c * q.y + ctm.e - base.left) / scale, y: (ctm.b * q.x + ctm.d * q.y + ctm.f - base.top) / scale, layer });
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
  const regions: { layer: string; r: Box; solid: boolean }[] = [];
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
    // preenchida (bloco, bola; o destaque claro de líquido não conta): texto nunca vai por cima; só contorno (recipiente, porta vista de cima): pode conter rótulos do que está dentro
    const solid = [...svg.querySelectorAll<SVGPathElement>("path.qi-fill:not(.hl)")].some((p) => Number(p.closest("g[opacity]")?.getAttribute("opacity") ?? 1) >= 0.5);
    if (u) regions.push({ layer: svg.dataset.layer ?? "", r: u, solid });
  });
  const placed: Box[] = [];
  // rótulos fixos (marcas dos eixos) entram como obstáculos
  labels.filter((l) => l.dataset.fixed).forEach((l) => placed.push(rectOf(l)));

  // rótulos de ângulo primeiro: eles só cabem dentro da abertura; os de traços podem deslizar
  const free = labels.filter((x) => !x.dataset.fixed);
  const inWedge = (x: HTMLElement) => Number(x.dataset.wedge?.split(",")[4] ?? 0) >= WEDGE_MIN;
  const order = [...free.filter(inWedge), ...free.filter((x) => !inWedge(x))];
  for (const l of order) {
    const nat = rectOf(l);
    const w = nat.r - nat.l, h = nat.b - nat.t;
    const em = parseFloat(getComputedStyle(l).fontSize) || 16;
    const ax = (parseFloat(l.style.left) / 100) * W, ay = (parseFloat(l.style.top) / 100) * H;
    const dir = (l.dataset.dir ?? "0,0").split(",").map(Number) as [number, number];
    // rótulos centrados (nome da forma) podem ficar dentro de formas; os demais evitam o interior das formas de outras camadas
    const layer = l.closest<HTMLElement>("[data-layer]")?.dataset.layer ?? "";
    const attached = !!(dir[0] || dir[1]);
    // (contornos vazados que já contêm o ponto de ancoragem não contam: um vetor desenhado dentro de um recipiente é rotulado ali dentro)
    const avoid = attached ? regions.filter((g) => g.layer !== layer && (g.solid || !(ax > g.r.l + 2 && ax < g.r.r - 2 && ay > g.r.t + 2 && ay < g.r.b - 2))) : [];
    const own = attached ? pts.filter((p) => p.layer === layer) : [];
    const others = attached ? pts.filter((p) => p.layer !== layer) : [];
    const ncx = (nat.l + nat.r) / 2, ncy = (nat.t + nat.b) / 2;
    const cands: [number, number][] = [[ncx, ncy]];
    const seg = l.dataset.seg?.split(",").map(Number);
    if (seg && seg.length === 4) {
      // rótulo de vetor/segmento: ao lado do traço, deslizando ao longo dele, dos dois lados
      const x1 = (seg[0] / 100) * W, y1 = (seg[1] / 100) * H, x2 = (seg[2] / 100) * W, y2 = (seg[3] / 100) * H;
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      // meia-largura da caixa medida na direção d (para encostar a borda, não o centro, no traço)
      const half = (dx: number, dy: number) => Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2);
      const sides: [number, number][] = [dir, [-dir[0], -dir[1]]];
      for (const g of SIDE_GAPS) for (const t of ALONG) for (const [nx, ny] of sides) {
        const d = half(nx, ny) + g * em;
        cands.push([x1 + (x2 - x1) * t + nx * d, y1 + (y2 - y1) * t + ny * d]);
      }
      // último recurso: além das pontas, na direção do traço
      for (const g of GAPS) {
        const d = half(ux, uy) + g * em;
        cands.push([x2 + ux * d, y2 + uy * d], [x1 - ux * d, y1 - uy * d]);
      }
    }
    // rótulo de ângulo: dentro da abertura, perto da bissetriz, logo depois do arco. Ângulo estreito
    // (menos de ~35°) não comporta o texto: aí ele fica ao lado do arco, como os demais rótulos.
    const wedge = l.dataset.wedge?.split(",").map(Number);
    let outsideWedge: ((x: number, y: number) => number) | null = null;
    let reach = 1.2; // custo por em de afastamento da posição pedida
    if (wedge && wedge.length === 5 && wedge[4] >= WEDGE_MIN) {
      const vx = (wedge[0] / 100) * W, vy = (wedge[1] / 100) * H, rr = (wedge[2] / 100) * W, a0 = wedge[3], span = wedge[4];
      const half = (dx: number, dy: number) => Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2);
      for (const k of WEDGE_DIST) for (const f of WEDGE_FRAC) {
        const a = a0 + span * f, ux = Math.cos(a), uy = Math.sin(a);
        const d = rr + half(ux, uy) + k * em;
        cands.push([vx + ux * d, vy + uy * d]);
      }
      reach = 0.4; // dentro da abertura, afastar um pouco do arco é barato
      // fora da abertura o α deixa de "apontar" para o seu ângulo: custo alto (texto sobre texto ainda é pior)
      outsideWedge = (x, y) => {
        let t = Math.atan2(y - vy, x - vx) - a0;
        while (t < 0) t += 2 * Math.PI;
        while (t >= 2 * Math.PI) t -= 2 * Math.PI;
        return 40 * (t <= span ? 0 : Math.min(t - span, 2 * Math.PI - t));
      };
    }
    if (!seg || seg.length !== 4) {
      const order = [dir, ...DIRS.filter(([x, y]) => x !== dir[0] || y !== dir[1])];
      for (const g of GAPS) for (const [dx, dy] of order) {
        if (!dx && !dy) continue;
        cands.push([ax + dx * (w / 2 + g * em), ay + dy * (h / 2 + g * em)]);
      }
    }
    let best = cands[0], bestScore = Infinity;
    for (const [cx, cy] of cands) {
      const r: Box = { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2 };
      const inner = grow(r, 1);
      let hits = 0;
      for (const p of pts) if (p.x > inner.l && p.x < inner.r && p.y > inner.t && p.y < inner.b) hits++;
      // sobreposição com outros rótulos e, mais leve, proximidade demais (sem folga entre eles)
      const halo = grow(r, LABEL_CLEAR * em);
      let over = 0, near = 0;
      for (const q of placed) { over += area(r, q); near += area(halo, q); }
      let inside = 0;
      for (const g of avoid) inside += area(r, g.r);
      // ambiguidade: o rótulo precisa estar visivelmente mais perto do seu traço do que de qualquer outro
      let ambig = 0, crowd = 0;
      if (own.length && others.length) {
        let dOwn = Infinity, dOther = Infinity;
        for (const p of own) dOwn = Math.min(dOwn, distTo(r, p.x, p.y));
        for (const p of others) {
          const d = distTo(r, p.x, p.y);
          if (d < dOther) dOther = d;
          if (d > 0 && d < STROKE_CLEAR * em) crowd++;
        }
        ambig = Math.max(0, dOwn + 0.25 * em - dOther) / em;
      }
      const outX = Math.max(0, -r.l) + Math.max(0, r.r - W);
      const outY = Math.max(0, -r.t) + Math.max(0, r.b - H);
      // texto sobre texto é o pior caso: custa mais que cruzar qualquer traço
      const score = (over > 0.5 ? 120 + (over / (w * h)) * 200 : 0) + hits * 5 + (inside / (w * h)) * 9 + (near / (w * h)) * 8 + ambig * 12 + crowd * 0.4
        + (outX / em) * 10 + (outY / em) * 1.5 + (Math.hypot(cx - ncx, cy - ncy) / em) * reach
        + (outsideWedge ? outsideWedge(cx, cy) : 0);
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
