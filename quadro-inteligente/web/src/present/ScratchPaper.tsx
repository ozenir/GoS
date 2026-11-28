import type { Scratchpad } from "@qi/shared";
import { NotebookPen, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BoardContext } from "../board/context";
import { LeafElement } from "../board/elements/layout";
import { Rich } from "../board/Rich";
import { Timeline } from "../board/anim/timeline";

/**
 * Papel de rascunho: folha de caderno pautada que flutua sobre o quadro e
 * escreve sozinha a dedução auxiliar (salto lógico ou demonstração primitiva).
 */
export function ScratchPaper({ pad, onClose, fontSize, font, math, colorStyle }: { pad: Scratchpad; onClose: () => void; fontSize: number; font: string; math: string; colorStyle: CSSProperties }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let tl: Timeline | null = null;
    let cancelled = false;
    root.style.visibility = "hidden";
    (async () => {
      await document.fonts?.ready.catch(() => {});
      await new Promise((r) => setTimeout(r, 260)); // espera a folha "pousar"
      if (cancelled) return;
      tl = new Timeline(root, [pad.elements.map((e) => e.id)], (id) => {
        const n = root.querySelector(`[data-el="${CSS.escape(id)}"]`);
        return n ? [n] : [];
      }, 1);
      root.style.visibility = "";
      tl.play();
    })();
    return () => {
      cancelled = true;
      tl?.destroy();
      root.style.visibility = "";
    };
  }, [pad, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="animate-fade absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-label={`Rascunho: ${pad.title}`}
        className="qi-board qi-notebook absolute left-1/2 top-1/2 max-h-[86%] w-[min(92%,34em)] overflow-y-auto rounded-[3px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] ring-1 ring-black/10"
        data-theme="paper"
        data-font={font}
        data-math={math}
        style={{ fontSize: Math.min(fontSize, 26), animation: "qi-paper 420ms cubic-bezier(0.16,1,0.3,1) both", ...colorStyle }}
      >
        <div className="sticky top-0 z-10 flex items-center justify-end gap-1 p-2">
          <button onClick={() => setRun((r) => r + 1)} title="Escrever de novo" className="rounded-md p-1.5 text-[#8b857a] transition-colors hover:bg-black/5 hover:text-[#1f1d1a]">
            <RotateCcw className="size-4" />
          </button>
          <button onClick={onClose} title="Fechar (Esc)" className="rounded-md p-1.5 text-[#8b857a] transition-colors hover:bg-black/5 hover:text-[#1f1d1a]">
            <X className="size-4" />
          </button>
        </div>
        <div className="-mt-9 pb-[1.6em] pl-[3.4em] pr-[1.4em] pt-[0.5em]">
          <p className="ink-red mb-[0.2em] flex items-center gap-[0.35em] text-[0.72em] uppercase tracking-wider">
            <NotebookPen className="size-[1em]" /> Rascunho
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
        </div>
      </div>
    </div>
  );
}
