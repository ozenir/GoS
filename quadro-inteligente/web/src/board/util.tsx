import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { PathSpec } from "./rough";

/** Desenha caminhos gerados pelo rough.js como unidades de animação. */
export function Paths({ specs, className = "" }: { specs: PathSpec[]; className?: string }) {
  return (
    <>
      {specs.map((s, i) =>
        s.kind === "stroke" ? (
          <path key={i} d={s.d} className={`qi-stroke ${className}`} data-u="stroke" pathLength={1} />
        ) : (
          <path key={i} d={s.d} className={`qi-fill ${className}`} data-u="fill" />
        ),
      )}
    </>
  );
}

/**
 * Mede a geometria derivada do DOM (posições de partes de equações, células
 * de tabelas etc.) e a recalcula quando o tamanho muda. `measure` deve ser
 * determinística; o estado só é atualizado quando o resultado muda.
 */
export function useMeasured<T>(ref: RefObject<HTMLElement | null>, measure: (el: HTMLElement) => T, initial: T): T {
  const [value, setValue] = useState<T>(initial);
  const last = useRef("");
  const fn = useRef(measure);
  fn.current = measure;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => {
      const v = fn.current(el);
      const key = JSON.stringify(v);
      if (key !== last.current) {
        last.current = key;
        setValue(v);
      }
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    document.fonts?.ready.then(run).catch(() => {});
    return () => ro.disconnect();
  });
  return value;
}

export function relRect(el: Element, base: Element) {
  const r = el.getBoundingClientRect();
  const b = base.getBoundingClientRect();
  return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
}

export function emPx(el: Element) {
  return parseFloat(getComputedStyle(el).fontSize) || 16;
}

export const SIZE_EM: Record<string, string> = { sm: "0.9em", md: "1.05em", lg: "1.28em", xl: "1.55em" };

/** Rótulo posicionado sobre um SVG, em porcentagem da área. */
/**
 * Rótulo sobreposto à figura, ancorado em (x, y) em % da caixa. `seg` (em %, [x1, y1, x2, y2])
 * diz que o rótulo pertence a um traço (vetor/segmento): o posicionamento automático procura
 * lugar ao lado dele, ao longo do seu comprimento.
 */
export function OverlayLabel({ x, y, dir, children, className = "", fixed = false, seg, wedge }: { x: number; y: number; dir: [number, number]; children: React.ReactNode; className?: string; fixed?: boolean; seg?: [number, number, number, number]; wedge?: [number, number, number, number, number] }) {
  const [dx, dy] = dir;
  const tx = -50 + 50 * dx;
  const ty = -50 + 50 * dy;
  return (
    <div
      className={`qi-lbl pointer-events-none absolute whitespace-nowrap leading-none ${className}`}
      data-dir={`${dx},${dy}`}
      data-fixed={fixed ? "1" : undefined}
      data-seg={seg ? seg.map((v) => v.toFixed(3)).join(",") : undefined}
      data-wedge={wedge ? wedge.map((v) => v.toFixed(4)).join(",") : undefined}
      style={{ left: `${x}%`, top: `${y}%`, transform: `translate(${tx}%, ${ty}%) translate(${dx * 0.25}em, ${dy * 0.25}em)` }}
    >
      {children}
    </div>
  );
}

/**
 * Largura natural (sem quebra de linha nem encolhimento) de um elemento, em px de layout.
 * Não depende da largura disponível: é a base das regras de organização (linhas lado a lado,
 * anotações ao lado ou embaixo), que assim não oscilam ao redimensionar.
 */
export function naturalWidth(el: HTMLElement) {
  const prev = el.style.width;
  el.style.width = "max-content";
  const w = el.offsetWidth;
  el.style.width = prev;
  return w;
}

/** Fórmula mais larga que o espaço: reduz só aquela linha (até 60%), em vez de cortá-la. */
export function fitMathToWidth(display: HTMLElement) {
  display.style.fontSize = "";
  const avail = display.clientWidth;
  const need = display.scrollWidth;
  // o KaTeX deixa sobras de poucos px (setas de vetor, raízes, \ce) que não são conteúdo cortado
  const slack = 0.3 * (parseFloat(getComputedStyle(display).fontSize) || 16);
  if (avail > 0 && need > avail + slack) display.style.fontSize = `${Math.max(0.6, (avail - 1) / need).toFixed(3)}em`;
}

/**
 * Equações dentro de `ref`: publica a largura mínima de que o bloco precisa (data-need-min,
 * lido pela linha lado a lado) e encolhe as fórmulas que ainda assim não couberem.
 */
export function useFitMath(ref: RefObject<HTMLElement | null>, extra: (root: HTMLElement) => number = () => 0) {
  const fn = useRef(extra);
  fn.current = extra;
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const run = () => {
      const maths = [...root.querySelectorAll<HTMLElement>(".qi-display")];
      maths.forEach((d) => (d.style.fontSize = ""));
      const need = Math.max(0, ...maths.map(naturalWidth)) + fn.current(root);
      root.dataset.needMin = String(Math.ceil(need));
      root.dataset.needIdeal = String(Math.ceil(need));
      maths.forEach(fitMathToWidth);
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(root);
    document.fonts?.ready.then(run).catch(() => {});
    return () => ro.disconnect();
  });
}

/**
 * Largura de uma figura (diagrama, gráfico, molécula) como fração da coluna. Numa linha lado a
 * lado que cedeu espaço de uma coluna de desenho para as contas, a coluna informa em --qi-col-w
 * a largura que teria pelos pesos pedidos: a figura mantém esse tamanho enquanto couber.
 */
export function figureWidth(frac: number) {
  return `max(${frac * 100}%, min(100%, calc(var(--qi-col-w, 0px) * ${frac})))`;
}
