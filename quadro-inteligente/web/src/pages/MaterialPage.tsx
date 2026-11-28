import { subpadsOf, type AnyScratchpad, type BoardEl, type LeafEl, type LessonRecord, type Step } from "@qi/shared";
import { Printer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { BoardContext } from "../board/context";
import { MathView } from "../board/Math";
import { LeafElement } from "../board/elements/layout";
import { ScriptText } from "../components/ScriptText";
import { Spinner } from "../components/ui";
import { api } from "../lib/api";

const CONNECTOR: Record<string, string> = { implies: "\\Rightarrow", equals: "=", therefore: "\\therefore", equivalent: "\\Leftrightarrow" };

/** Extrai as expressões matemáticas-chave de uma etapa (equações, deduções, resultados). */
function keyMath(board: BoardEl[]): string[] {
  const out: string[] = [];
  const visit = (el: LeafEl | BoardEl) => {
    switch (el.type) {
      case "row": el.columns.forEach((c) => c.elements.forEach(visit)); break;
      case "equation": out.push(el.latex.replace(/\\qimark\{[^}]*\}/g, "")); break;
      case "derivation": out.push(el.lines.map((l) => `${l.connector !== "none" ? CONNECTOR[l.connector] + "\\;" : ""}${l.latex}`).join("\\quad ")); break;
      case "result": if (el.latex) out.push(el.latex); break;
      case "matrix": out.push(`${el.prefix} \\begin{pmatrix} ${el.rows.map((r) => r.join(" & ")).join(" \\\\ ")} \\end{pmatrix}`); break;
    }
  };
  board.forEach(visit);
  return out;
}

/** Material didático: lista de exercícios com gabarito comentado, pronta para imprimir/PDF. */
export function MaterialPage() {
  const { id = "" } = useParams();
  const [lesson, setLesson] = useState<LessonRecord | null>(null);
  useEffect(() => {
    api.get(id).then(setLesson).catch(() => {});
  }, [id]);
  useEffect(() => {
    if (lesson) document.title = `Lista — ${lesson.title || lesson.content?.plan.title}`;
  }, [lesson]);
  if (!lesson?.content) return <div className="flex justify-center p-16 text-faint"><Spinner /></div>;
  const { plan, steps } = lesson.content;
  const statement = plan.statement || lesson.analysis?.transcription.statement || lesson.sourceText;
  const alternatives = lesson.analysis?.transcription.alternatives ?? [];
  const sib = plan.siblingProblem;
  const solved = steps.filter((s) => s.kind !== "introduction");

  return (
    <div className="min-h-full bg-[#f4f4f5] py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[190mm] justify-end">
        <button onClick={() => window.print()} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#09090b] px-4 text-[13px] font-medium text-white transition-transform active:scale-[0.98]">
          <Printer className="size-4" /> Imprimir / salvar PDF
        </button>
      </div>
      <article className="mx-auto max-w-[190mm] bg-white px-[14mm] py-[12mm] text-[#18181b] shadow-[0_1px_3px_rgba(0,0,0,0.08)] print:max-w-none print:p-0 print:shadow-none">
        <header className="border-b border-[#e4e4e7] pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#71717a]">{[plan.subject, plan.level].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">Lista de exercícios — {plan.topic || plan.title}</h1>
          <p className="mt-1 text-[12.5px] text-[#52525b]"><ScriptText text={plan.learningObjective} /></p>
        </header>

        <section className="mt-6">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#71717a]">Exercícios</h2>
          <ol className="mt-3 space-y-5 text-[13.5px] leading-relaxed">
            <li className="print-avoid">
              <p><b className="font-mono">1.</b> <ScriptText text={statement} /></p>
              {alternatives.length > 0 && (
                <ul className="mt-1.5 space-y-0.5 pl-5">
                  {alternatives.map((a) => <li key={a.label}><b className="font-mono">{a.label})</b> <ScriptText text={a.text} /></li>)}
                </ul>
              )}
            </li>
            {sib?.statement && (
              <li className="print-avoid">
                <p><b className="font-mono">2.</b> <ScriptText text={sib.statement} /></p>
                {sib.data.length > 0 && <p className="mt-1 text-[12.5px] text-[#52525b]">Dados: {sib.data.map((d, i) => <span key={i}>{i ? "; " : ""}<ScriptText text={d} /></span>)}</p>}
              </li>
            )}
          </ol>
        </section>

        <section className="mt-8 break-before-page">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#71717a]">Gabarito comentado</h2>

          <h3 className="mt-3 text-[15px] font-semibold">Exercício 1</h3>
          <ol className="mt-2 space-y-4">
            {solved.map((s, i) => <SolutionStep key={s.id} step={s} n={i + 1} />)}
          </ol>
          <p className="print-avoid mt-4 rounded-md border-l-2 border-[#18181b] bg-[#fafafa] px-3 py-2 text-[13px]"><b>Resposta:</b> <ScriptText text={plan.finalAnswer} /></p>

          {plan.commonMistakes.length > 0 && (
            <div className="print-avoid mt-4 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5 text-[12.5px]">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#b91c1c]">Erros frequentes</p>
              <ul className="mt-1 space-y-1.5">
                {plan.commonMistakes.map((m, i) => (
                  <li key={i}><b><ScriptText text={m.mistake} /></b> — <ScriptText text={m.correction} /></li>
                ))}
              </ul>
            </div>
          )}

          {sib?.statement && (
            <div className="print-avoid mt-6">
              <h3 className="text-[15px] font-semibold">Exercício 2</h3>
              {sib.hint && <p className="mt-1 text-[13px] text-[#52525b]"><b>Dica:</b> <ScriptText text={sib.hint} /></p>}
              <p className="mt-1 text-[13px]"><b>Resposta:</b> <ScriptText text={sib.answer} /></p>
            </div>
          )}
        </section>
      </article>
    </div>
  );
}

function SolutionStep({ step, n }: { step: Step; n: number }) {
  const math = keyMath(step.board);
  return (
    <li className="print-avoid text-[13px] leading-relaxed">
      <p className="font-medium">Passo {n} — {step.title}</p>
      <p className="mt-0.5 text-[#3f3f46]"><ScriptText text={step.script.map((s) => s.text).join(" ")} /></p>
      {math.map((l, i) => <MathView key={i} latex={l} display className="my-1 overflow-x-auto text-[#18181b]" />)}
      {(step.scratchpads ?? []).map((sp) => <PadPrint key={sp.id} pad={sp} />)}
    </li>
  );
}

/** Dedução auxiliar (rascunho) no material: folha, explicação e sub-rascunhos. */
function PadPrint({ pad, nested = false }: { pad: AnyScratchpad; nested?: boolean }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [overlay, setOverlay] = useState<HTMLDivElement | null>(null);
  return (
    <div className={`print-avoid mt-2 rounded-md border border-dashed border-[#d4d4d8] px-3 py-2 ${nested ? "ml-4" : ""}`}>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#71717a]">{nested ? "Dedução auxiliar (complemento)" : "Dedução auxiliar"}</p>
      <p className="font-medium"><ScriptText text={pad.title} /></p>
      <BoardContext.Provider value={{ format: "wide", imageUrl: null, contentRef, overlay }}>
        <div ref={contentRef} className="qi-board relative mt-1 !bg-transparent text-[14px]" data-theme="whiteboard" data-math="classic">
          {pad.elements.map((el) => <LeafElement key={el.id} el={el} />)}
          <div ref={setOverlay} className="pointer-events-none absolute inset-0" />
        </div>
      </BoardContext.Provider>
      {pad.script.length > 0 && <p className="mt-1 text-[#3f3f46]"><ScriptText text={pad.script.map((s) => s.text).join(" ")} /></p>}
      {subpadsOf(pad).map((sub) => <PadPrint key={sub.id} pad={sub} nested />)}
    </div>
  );
}
