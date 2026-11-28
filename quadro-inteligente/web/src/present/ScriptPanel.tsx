import type { CommonMistake, Scratchpad, Step } from "@qi/shared";
import { AlertTriangle, Check, ChevronDown, Lightbulb, Loader2, Lock, MessageCircleQuestion, Minus, NotebookPen, Plus, Shuffle, Target } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ScriptText } from "../components/ScriptText";
import { IconButton } from "../components/ui";

const KIND_LABEL: Record<Step["kind"], string> = {
  introduction: "Apresentação",
  interpretation: "Interpretação",
  concepts: "Conceitos",
  definitions: "Definições",
  development: "Desenvolvimento",
  solution: "Resolução",
  verification: "Verificação",
  conclusion: "Conclusão",
  supplement: "Complemento",
};

export type SaveState = "idle" | "saving" | "saved" | "error";

interface Props {
  step: Step;
  index: number;
  total: number;
  /** Segmento em destaque (-1: nada escrito ainda, modo manual). */
  activeSegment: number;
  onSegmentClick: (i: number) => void;
  fontScale: number;
  onFontScale: (v: number) => void;
  mistakes: CommonMistake[];
  onScratch: (pad: Scratchpad) => void;
  sibling: boolean;
  onSibling: () => void;
  annotation: string;
  onAnnotation: (text: string) => void;
  saveState: SaveState;
}

function Block({ icon, title, tone = "neutral", children, defaultOpen = true }: { icon: ReactNode; title: string; tone?: "neutral" | "bad"; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-xl border ${tone === "bad" ? "border-bad/25 bg-bad/[0.05]" : "border-edge bg-white/[0.015]"}`}>
      <button className="flex w-full items-center gap-2 px-3.5 py-2.5 text-[12.5px] font-medium tracking-tight text-fg" onClick={() => setOpen((o) => !o)}>
        {icon}
        {title}
        <ChevronDown className={`ml-auto size-3.5 text-faint transition-transform duration-200 ease-fluid ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="animate-fade space-y-3 px-3.5 pb-3.5 text-[0.84em] leading-relaxed">{children}</div>}
    </div>
  );
}

/** Roteiro do professor: o que falar enquanto o quadro é construído, mais o apoio pedagógico. */
export function ScriptPanel(p: Props) {
  const { step } = p;
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Rola apenas a lista do roteiro (nunca a página), mantendo a fala ativa visível.
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-seg="${p.activeSegment}"]`);
    if (!list || !el || list.scrollHeight <= list.clientHeight) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: Math.max(0, top - list.clientHeight * 0.2), behavior: "smooth" });
    }
  }, [p.activeSegment, step.id]);

  const pads = step.scratchpads ?? [];
  return (
    <aside className="flex min-h-0 flex-col bg-panel lg:h-full">
      <header className="border-b border-edge px-5 pb-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="eyebrow">Roteiro do professor</span>
          <div className="ml-auto flex items-center">
            <IconButton label="Diminuir texto" onClick={() => p.onFontScale(Math.max(0.8, +(p.fontScale - 0.1).toFixed(2)))} className="size-7">
              <Minus className="size-3.5" />
            </IconButton>
            <IconButton label="Aumentar texto" onClick={() => p.onFontScale(Math.min(1.8, +(p.fontScale + 0.1).toFixed(2)))} className="size-7">
              <Plus className="size-3.5" />
            </IconButton>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-faint">
          <span className="text-muted tabular-nums">
            {String(p.index + 1).padStart(2, "0")}/{String(p.total).padStart(2, "0")}
          </span>
          <span>·</span>
          <span className={step.kind === "supplement" ? "text-warn" : ""}>{KIND_LABEL[step.kind]}</span>
        </div>
        <h2 className="mt-1 text-[17px] font-medium leading-snug tracking-tight text-fg">{step.title}</h2>
        {step.goal && (
          <p className="mt-1.5 flex gap-1.5 text-[12.5px] leading-snug text-faint">
            <Target className="mt-0.5 size-3.5 shrink-0" />
            {step.goal}
          </p>
        )}
      </header>

      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3" style={{ fontSize: `${p.fontScale}rem` }}>
        {p.activeSegment < 0 && (
          <p className="mb-2 rounded-lg border border-dashed border-edge-strong px-3 py-2 text-[0.8em] text-faint">Modo manual — o quadro está em branco. Clique em “Próxima fala” (→) para escrever o primeiro trecho.</p>
        )}
        <ol className="space-y-1">
          {step.script.map((seg, i) => {
            const state = i === p.activeSegment ? "active" : i < p.activeSegment ? "past" : "future";
            return (
              <li key={i} data-seg={i}>
                <button
                  onClick={() => p.onSegmentClick(i)}
                  className={`relative w-full rounded-lg px-3.5 py-2.5 text-left leading-relaxed transition-all duration-200 ease-fluid ${
                    state === "active" ? "bg-white/[0.06] text-fg" : state === "past" ? "text-faint hover:bg-white/[0.03]" : "text-muted hover:bg-white/[0.03]"
                  }`}
                  title="Ir para este trecho"
                >
                  <span className={`absolute inset-y-2 left-0 w-[2px] rounded-full transition-colors duration-200 ${state === "active" ? "bg-accent" : "bg-transparent"}`} />
                  <ScriptText text={seg.text} />
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 space-y-2.5">
          <p className="eyebrow px-1">Apoio pedagógico</p>

          {p.mistakes.length > 0 && (
            <Block icon={<AlertTriangle className="size-3.5 text-bad" />} title="Alerta de erro frequente" tone="bad">
              {p.mistakes.map((m, i) => (
                <div key={i}>
                  <p className="font-medium text-fg"><ScriptText text={m.mistake} /></p>
                  <p className="mt-0.5 text-faint"><span className="text-muted">Por quê: </span><ScriptText text={m.why} /></p>
                  <p className="mt-0.5 text-muted"><span className="text-ok">Correto: </span><ScriptText text={m.correction} /></p>
                </div>
              ))}
            </Block>
          )}

          {pads.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {pads.map((pad) => (
                <button
                  key={pad.id}
                  onClick={() => p.onScratch(pad)}
                  title={pad.reason}
                  className="group inline-flex max-w-full items-center gap-1.5 rounded-lg border border-edge px-2.5 py-1.5 text-left text-[12px] text-muted transition-all duration-200 ease-fluid hover:-translate-y-px hover:border-edge-strong hover:text-fg"
                >
                  <NotebookPen className="size-3.5 shrink-0 text-warn" />
                  <span className="truncate">Rascunho: <ScriptText text={pad.title} /></span>
                </button>
              ))}
            </div>
          )}

          {step.teacherNotes && (
            <Block icon={<Lightbulb className="size-3.5 text-warn" />} title="Notas pedagógicas">
              <p className="text-muted"><ScriptText text={step.teacherNotes} /></p>
            </Block>
          )}

          {step.studentQuestions.length > 0 && (
            <Block icon={<MessageCircleQuestion className="size-3.5 text-accent" />} title="Dúvidas prováveis do aluno" defaultOpen={false}>
              {step.studentQuestions.map((q, i) => (
                <div key={i}>
                  <p className="font-medium text-fg"><ScriptText text={q.question} /></p>
                  <p className="text-muted"><ScriptText text={q.answer} /></p>
                </div>
              ))}
            </Block>
          )}

          {p.sibling && p.index === p.total - 1 && (
            <button onClick={p.onSibling} className="flex w-full items-center gap-3 rounded-xl border border-accent/30 bg-accent/[0.06] px-3.5 py-3 text-left transition-all duration-200 ease-fluid hover:border-accent/50">
              <Shuffle className="size-4 text-accent" />
              <span>
                <span className="block text-[13px] font-medium text-fg">Problema irmão</span>
                <span className="block text-[11.5px] text-faint">Mesmo conceito, novos parâmetros — para o aluno praticar</span>
              </span>
            </button>
          )}

          <div className="rounded-xl border border-edge bg-white/[0.015]">
            <div className="flex items-center gap-2 px-3.5 pt-2.5 text-[12.5px] font-medium text-fg">
              <Lock className="size-3.5 text-faint" /> Minhas anotações
              <span className="ml-auto flex items-center gap-1 font-mono text-[10.5px] text-faint">
                {p.saveState === "saving" && <><Loader2 className="size-3 animate-spin" /> salvando</>}
                {p.saveState === "saved" && <><Check className="size-3 text-ok" /> salvo no arquivo da aula</>}
                {p.saveState === "error" && <span className="text-bad">erro ao salvar</span>}
              </span>
            </div>
            <textarea
              value={p.annotation}
              onChange={(e) => p.onAnnotation(e.target.value)}
              placeholder="Anotações privadas desta etapa (não aparecem no quadro)…"
              rows={3}
              className="block w-full resize-y bg-transparent px-3.5 pb-3 pt-1.5 text-[0.84em] leading-relaxed text-fg placeholder:text-faint focus:outline-none"
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
