import { subpadsOf, type AnyScratchpad } from "@qi/shared";
import { ArrowLeft, CornerDownRight, NotebookPen, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject } from "react";
import { BoardContext } from "../board/context";
import { LeafElement } from "../board/elements/layout";
import { Rich } from "../board/Rich";
import { groupBySpeech } from "../board/anim/order";
import { Timeline } from "../board/anim/timeline";
import type { AdvanceMode } from "./ControlBar";

export interface ScratchState {
  segment: number;
  playing: boolean;
  ended: boolean;
}

/** Comandos do rascunho aberto, usados pelo roteiro (clique numa fala) e pelo teclado. */
export interface ScratchControls {
  next: () => void;
  prev: () => void;
  toggle: () => void;
  replay: () => void;
  reveal: () => void;
  seekSegment: (i: number) => void;
}

interface Props {
  /** Pilha de folhas abertas; a última é a visível (sub-rascunhos ficam por cima). */
  stack: AnyScratchpad[];
  /** "play" escreve a folha; "revealed" mostra pronta (ao voltar de um sub-rascunho). */
  entry: "play" | "revealed";
  advance: AdvanceMode;
  rate: number;
  onBack: () => void;
  onCloseAll: () => void;
  onOpenSub: (pad: AnyScratchpad) => void;
  onState: (s: ScratchState) => void;
  controlsRef: MutableRefObject<ScratchControls | null>;
  fontSize: number;
  font: string;
  math: string;
  colorStyle: CSSProperties;
}

/**
 * Papel de rascunho: folha de caderno pautada que flutua sobre o quadro e
 * escreve a demonstração auxiliar no ritmo da fala do professor (o roteiro
 * da folha aparece no painel do professor). Pode abrir sub-rascunhos.
 */
export function ScratchPaper({ stack, entry, advance, rate, onBack, onCloseAll, onOpenSub, onState, controlsRef, fontSize, font, math, colorStyle }: Props) {
  const pad = stack[stack.length - 1];
  const depth = stack.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const [run, setRun] = useState(0);
  const tlRef = useRef<Timeline | null>(null);
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  const onStateRef = useRef(onState);
  onStateRef.current = onState;

  const report = useCallback(() => {
    const tl = tlRef.current;
    if (tl) onStateRef.current({ segment: tl.segmentAt(), playing: tl.isPlaying, ended: tl.ended });
  }, []);

  const playFrom = useCallback((tl: Timeline, segment: number) => {
    const stop = advanceRef.current === "segment" ? (tl.segments[segment]?.end ?? null) : null;
    tl.play(stop);
  }, []);

  // A folha é remontada a cada mudança da pilha; "revealed" vale só até o professor pedir para escrever de novo.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let tl: Timeline | null = null;
    let cancelled = false;
    const reveal = entry === "revealed" && run === 0;
    root.style.visibility = "hidden";
    (async () => {
      await document.fonts?.ready.catch(() => {});
      if (!reveal) await new Promise((r) => setTimeout(r, 260)); // espera a folha "pousar"
      if (cancelled) return;
      const groups = groupBySpeech(pad.elements.map((e) => e.id), pad.script);
      tl = new Timeline(root, groups, (id) => {
        const n = root.querySelector(`[data-el="${CSS.escape(id)}"]`);
        return n ? [n] : [];
      }, rate);
      tlRef.current = tl;
      let last = 0;
      tl.onTick = () => {
        const now = performance.now();
        if (now - last > 90) {
          last = now;
          report();
        }
      };
      tl.onStateChange = report;
      tl.onElement = (slot) => {
        // mantém visível o trecho que está sendo escrito
        const sheet = sheetRef.current;
        if (!sheet) return;
        const r = slot.el.getBoundingClientRect();
        const box = sheet.getBoundingClientRect();
        if (r.bottom > box.bottom - 24 || r.top < box.top + 40) sheet.scrollBy({ top: r.top - box.top - box.height * 0.3, behavior: "smooth" });
      };
      root.style.visibility = "";
      if (reveal) tl.finish();
      else playFrom(tl, 0);
      report();
    })();
    return () => {
      cancelled = true;
      tl?.destroy();
      if (tlRef.current === tl) tlRef.current = null;
      root.style.visibility = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pad, run]);

  useEffect(() => {
    tlRef.current?.setRate(rate);
  }, [rate]);

  const controls: ScratchControls = {
    next: () => {
      const tl = tlRef.current;
      if (!tl || tl.ended) return;
      const cur = tl.segmentAt();
      const seg = tl.segments[cur];
      if (tl.isPlaying || (seg && tl.time < seg.end - 1)) {
        tl.pause();
        tl.seek(advanceRef.current === "segment" && seg ? seg.end : tl.total);
        report();
        return;
      }
      if (cur + 1 < tl.segments.length) playFrom(tl, cur + 1);
    },
    prev: () => {
      const tl = tlRef.current;
      if (!tl) return;
      const target = Math.max(0, tl.segmentAt() - (tl.isPlaying ? 0 : 1));
      tl.pause();
      tl.seek(tl.segments[target]?.start ?? 0);
      playFrom(tl, target);
    },
    toggle: () => {
      const tl = tlRef.current;
      if (!tl) return;
      if (tl.isPlaying) tl.pause();
      else if (tl.ended) setRun((r) => r + 1);
      else {
        const cur = tl.segmentAt();
        const seg = tl.segments[cur];
        playFrom(tl, seg && tl.time >= seg.end - 1 ? cur + 1 : cur);
      }
    },
    replay: () => setRun((r) => r + 1),
    reveal: () => {
      tlRef.current?.finish();
      report();
    },
    seekSegment: (i: number) => {
      const tl = tlRef.current;
      if (!tl || !tl.segments[i]) return;
      tl.pause();
      tl.seek(tl.segments[i].start);
      playFrom(tl, i);
    },
  };
  controlsRef.current = controls;
  useEffect(() => () => {
    controlsRef.current = null;
  }, [controlsRef]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable=true]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const c = controlsRef.current;
      if (!c) return;
      const k = e.key;
      if (k === "Escape") onBack();
      else if (k === "ArrowRight" || k === "PageDown" || k === "Enter") c.next();
      else if (k === "ArrowLeft" || k === "PageUp") c.prev();
      else if (k === " ") c.toggle();
      else if (k === "r" || k === "R") c.replay();
      else if (k === "a" || k === "A") c.reveal();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onBack, controlsRef]);

  const subs = subpadsOf(pad);
  return (
    <div className="animate-fade absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onCloseAll()}>
      {/* bordas das folhas de baixo, quando há sub-rascunho aberto */}
      {stack.slice(0, -1).map((p, i) => (
        <div
          key={p.id}
          aria-hidden
          className="qi-notebook absolute left-1/2 top-1/2 h-[80%] w-[min(92%,34em)] rounded-[3px] opacity-90 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-1 ring-black/10"
          data-theme="paper"
          style={{ fontSize: Math.min(fontSize, 26), transform: `translate(calc(-50% - ${(depth - 1 - i) * 0.9}em), calc(-50% - ${(depth - 1 - i) * 0.7}em)) rotate(${-1.6 * (depth - 1 - i)}deg)` }}
        />
      ))}
      <div
        ref={sheetRef}
        key={pad.id}
        role="dialog"
        aria-label={`Rascunho: ${pad.title}`}
        className="qi-board qi-notebook absolute left-1/2 top-1/2 max-h-[86%] w-[min(92%,34em)] overflow-y-auto rounded-[3px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] ring-1 ring-black/10"
        data-theme="paper"
        data-font={font}
        data-math={math}
        style={{ fontSize: Math.min(fontSize, 26), animation: "qi-paper 420ms cubic-bezier(0.16,1,0.3,1) both", ...colorStyle }}
      >
        <div className="sticky top-0 z-10 flex items-center gap-1 p-2">
          {depth > 1 && (
            <button onClick={onBack} title="Voltar ao rascunho anterior (Esc)" className="rounded-md p-1.5 text-[#8b857a] transition-colors hover:bg-black/5 hover:text-[#1f1d1a]">
              <ArrowLeft className="size-4" />
            </button>
          )}
          <span className="flex-1" />
          <button onClick={() => setRun((r) => r + 1)} title="Escrever de novo (R)" className="rounded-md p-1.5 text-[#8b857a] transition-colors hover:bg-black/5 hover:text-[#1f1d1a]">
            <RotateCcw className="size-4" />
          </button>
          <button onClick={onCloseAll} title="Fechar e voltar ao quadro" className="rounded-md p-1.5 text-[#8b857a] transition-colors hover:bg-black/5 hover:text-[#1f1d1a]">
            <X className="size-4" />
          </button>
        </div>
        <div className="-mt-9 pb-[1.6em] pl-[3.4em] pr-[1.4em] pt-[0.5em]">
          <p className="ink-red mb-[0.2em] flex items-center gap-[0.35em] text-[0.72em] uppercase tracking-wider">
            <NotebookPen className="size-[1em]" /> {depth > 1 ? "Rascunho do rascunho" : "Rascunho"}
          </p>
          <h3 className="mb-[0.6em] text-[1.15em] leading-tight">
            <Rich text={pad.title} />
          </h3>
          <BoardContext.Provider value={{ format: "wide", imageUrl: null, contentRef, overlay }}>
            <div ref={contentRef} className="relative">
              <div key={run} ref={rootRef}>
                {pad.elements.map((el) => (
                  <LeafElement key={el.id} el={el} />
                ))}
              </div>
              <div ref={setOverlay} className="pointer-events-none absolute inset-0" />
            </div>
          </BoardContext.Provider>
          {subs.length > 0 && (
            <div className="mt-[1em] flex flex-col items-start gap-[0.3em] border-t border-dashed border-black/15 pt-[0.6em]">
              {subs.map((s) => (
                <button key={s.id} onClick={() => onOpenSub(s)} className="ink-gray flex items-start gap-[0.3em] text-left text-[0.72em] leading-snug transition-colors hover:text-[#1f1d1a]" title={s.reason}>
                  <CornerDownRight className="mt-[0.15em] size-[1em] shrink-0" />
                  <span><Rich text={s.title} /></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
