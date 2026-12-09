import { subpadsOf, type AnyScratchpad, type CommonMistake, type LessonSimulator, type Scratchpad, type ScriptSegment, type SimExperiment, type Step, type StudentQuestion } from "@qi/shared";
import { AlertTriangle, ArrowLeft, Check, ChevronDown, ChevronRight, CornerDownRight, Eye, FlaskConical, Lightbulb, Loader2, Lock, MessageCircleQuestion, Minus, NotebookPen, Play, Plus, Shuffle, Target } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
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

/** Estado do rascunho aberto (o roteiro passa a mostrar a fala da folha). */
export interface ScratchView {
  stack: AnyScratchpad[];
  segment: number;
  onSegmentClick: (i: number) => void;
  onOpenSub: (pad: AnyScratchpad) => void;
  /** Volta um nível (fecha a folha do topo). */
  onBack: () => void;
  onCloseAll: () => void;
}

/** Simulador aberto (o painel passa a mostrar o roteiro da simulação). */
export interface SimView {
  sim: LessonSimulator;
  active: string | null;
  onRun: (ex: SimExperiment) => void;
  onClose: () => void;
}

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
  scratch: ScratchView | null;
  sim: SimView | null;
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

/** Botão que abre um rascunho (ou sub-rascunho), mostrado logo abaixo da fala que escreve o elemento justificado. */
function PadChip({ pad, onOpen, live, sub }: { pad: AnyScratchpad; onOpen: () => void; live?: boolean; sub?: boolean }) {
  return (
    <button
      onClick={onOpen}
      title={pad.reason}
      className={`group inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-[12px] transition-all duration-200 ease-fluid hover:-translate-y-px hover:text-fg ${
        live ? "border-warn/50 bg-warn/[0.08] text-fg" : "border-edge text-muted hover:border-edge-strong"
      }`}
    >
      {sub ? <CornerDownRight className="size-3.5 shrink-0 text-warn" /> : <NotebookPen className="size-3.5 shrink-0 text-warn" />}
      <span className="min-w-0 truncate">
        <span className="text-faint">{sub ? "Outro rascunho: " : "Rascunho: "}</span>
        <ScriptText text={pad.title} />
      </span>
      <ChevronRight className="size-3 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

/**
 * Orientação pedagógica (para o professor, não é falada): grifada em âmbar,
 * logo antes da fala a que se refere, para seguir a ordem da aula.
 */
function Cue({ text, state }: { text: string; state: "active" | "past" | "future" }) {
  return (
    <div
      className={`mb-1 ml-1 mt-2 flex gap-2 rounded-md border-l-[3px] border-warn bg-warn/[0.13] px-2.5 py-1.5 text-[0.84em] leading-snug text-warn transition-opacity duration-200 ${
        state === "past" ? "opacity-55" : ""
      }`}
    >
      <Lightbulb className="mt-[0.2em] size-3.5 shrink-0" />
      <span>
        <span className="mr-1 font-semibold uppercase tracking-wide text-[0.8em]">Orientação</span>
        <ScriptText text={text} />
      </span>
    </div>
  );
}

/** Legenda das duas vozes do roteiro, mostrada quando a etapa tem orientações. */
function CueLegend() {
  return (
    <div className="mb-2 flex items-center gap-3 px-1 text-[0.72em] text-faint">
      <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-warn/60" /> orientação ao professor</span>
      <span className="flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm border border-edge-strong bg-white/[0.08]" /> fala ao aluno</span>
    </div>
  );
}

/** Lista de falas com destaque da fala ativa; rascunhos ancorados aparecem sob a fala que escreve o elemento. */
function SegmentList({ script, active, onClick, pads, onOpenPad, sub }: {
  script: ScriptSegment[];
  active: number;
  onClick: (i: number) => void;
  pads: AnyScratchpad[];
  onOpenPad: (pad: AnyScratchpad) => void;
  sub?: boolean;
}) {
  const anchoredAt = (i: number) => pads.filter((pad) => pad.anchor && script[i].elements.includes(pad.anchor));
  return (
    <ol className="space-y-1">
      {script.map((seg, i) => {
        const state = i === active ? "active" : i < active ? "past" : "future";
        const here = anchoredAt(i);
        return (
          <li key={i} data-seg={i}>
            {seg.cue && <Cue text={seg.cue} state={state} />}
            <button
              onClick={() => onClick(i)}
              className={`relative w-full rounded-lg px-3.5 py-2.5 text-left leading-relaxed transition-all duration-200 ease-fluid ${
                state === "active" ? "bg-white/[0.06] text-fg" : state === "past" ? "text-faint hover:bg-white/[0.03]" : "text-muted hover:bg-white/[0.03]"
              }`}
              title="Ir para este trecho"
            >
              <span className={`absolute inset-y-2 left-0 w-[2px] rounded-full transition-colors duration-200 ${state === "active" ? "bg-accent" : "bg-transparent"}`} />
              <ScriptText text={seg.text} />
            </button>
            {here.length > 0 && (
              <div className="flex flex-wrap gap-1.5 py-1 pl-3.5">
                {here.map((pad) => <PadChip key={pad.id} pad={pad} sub={sub} live={i <= active} onOpen={() => onOpenPad(pad)} />)}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Questions({ items, defaultOpen }: { items: StudentQuestion[]; defaultOpen: boolean }) {
  if (!items.length) return null;
  return (
    <Block icon={<MessageCircleQuestion className="size-3.5 text-accent" />} title="Dúvidas prováveis do aluno" defaultOpen={defaultOpen}>
      {items.map((q, i) => (
        <div key={i}>
          <p className="font-medium text-fg"><ScriptText text={q.question} /></p>
          <p className="text-muted"><ScriptText text={q.answer} /></p>
        </div>
      ))}
    </Block>
  );
}

/** Roteiro da simulação: experimentos guiados (montar e rodar), pergunta à turma e resposta. */
function SimScript({ view, fontScale }: { view: SimView; fontScale: number }) {
  const { sim } = view;
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  return (
    <>
      <header className="border-b border-edge px-5 pb-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="eyebrow flex items-center gap-1.5 text-accent"><FlaskConical className="size-3.5" /> Roteiro da simulação</span>
          <button onClick={view.onClose} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-faint transition-colors hover:bg-white/[0.05] hover:text-fg" title="Esc">
            <ArrowLeft className="size-3.5" /> Voltar à aula
          </button>
        </div>
        <h2 className="mt-1.5 text-[17px] font-medium leading-snug tracking-tight text-fg"><ScriptText text={sim.title} /></h2>
        {sim.goal && (
          <p className="mt-1.5 flex gap-1.5 text-[12.5px] leading-snug text-faint">
            <Target className="mt-0.5 size-3.5 shrink-0" />
            <span><ScriptText text={sim.goal} /></span>
          </p>
        )}
      </header>
      <div className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3" style={{ fontSize: `${fontScale}rem` }}>
        <p className="eyebrow px-1 pb-2">Experimentos guiados</p>
        <ol className="space-y-2">
          {sim.experiments.map((ex, i) => {
            const on = view.active === ex.id;
            return (
              <li key={ex.id} className={`rounded-xl border px-3 py-2.5 transition-colors duration-200 ${on ? "border-accent/45 bg-accent/[0.07]" : "border-edge bg-white/[0.015]"}`}>
                <div className="flex items-start gap-2.5">
                  <span className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10.5px] tabular-nums ${on ? "bg-accent text-navy" : "bg-white/[0.07] text-muted"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.92em] font-medium leading-snug text-fg"><ScriptText text={ex.title} /></p>
                    <p className="mt-0.5 text-[0.84em] leading-relaxed text-muted"><ScriptText text={ex.instruction} /></p>
                    {on && (
                      <div className="animate-fade mt-2 space-y-1.5 text-[0.84em] leading-relaxed">
                        <p className="rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-fg"><span className="font-semibold text-accent">Pergunte à turma: </span><ScriptText text={ex.question} /></p>
                        {revealed[ex.id] ? (
                          <p className="rounded-lg bg-ok/[0.08] px-2.5 py-1.5 text-fg"><span className="font-semibold text-ok">Resposta: </span><ScriptText text={ex.answer} /></p>
                        ) : (
                          <button onClick={() => setRevealed((r) => ({ ...r, [ex.id]: true }))} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[0.95em] text-faint transition-colors hover:text-fg">
                            <Eye className="size-3.5" /> Mostrar resposta
                          </button>
                        )}
                      </div>
                    )}
                    <button onClick={() => view.onRun(ex)} className={`mt-2 inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors ${on ? "bg-white/[0.06] text-fg hover:bg-white/[0.1]" : "bg-accent text-navy hover:bg-accent-hover"}`}>
                      <Play className="size-3" /> {on ? "Rodar de novo" : "Montar e rodar"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 space-y-2.5">
          <Questions items={sim.studentQuestions} defaultOpen={false} />
          <p className="px-1 text-[11px] leading-relaxed text-faint">Espaço pausa · Enter roda · R recomeça · Esc volta à aula</p>
        </div>
      </div>
    </>
  );
}

/** Roteiro do rascunho aberto: a fala da folha, as dúvidas e os sub-rascunhos. */
function ScratchScript({ view, step, index, fontScale, listRef }: { view: ScratchView; step: Step; index: number; fontScale: number; listRef: RefObject<HTMLDivElement | null> }) {
  const pad = view.stack[view.stack.length - 1];
  const subs = subpadsOf(pad);
  const unanchored = subs.filter((s) => !s.anchor || !pad.script.some((g) => g.elements.includes(s.anchor)));
  return (
    <>
      <header className="border-b border-edge px-5 pb-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="eyebrow flex items-center gap-1.5 text-warn"><NotebookPen className="size-3.5" /> Roteiro do rascunho</span>
          <button onClick={view.onBack} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-faint transition-colors hover:bg-white/[0.05] hover:text-fg" title="Esc">
            <ArrowLeft className="size-3.5" /> {view.stack.length > 1 ? "Rascunho anterior" : "Voltar à aula"}
          </button>
        </div>
        <nav className="mt-2 flex flex-wrap items-center gap-1 font-mono text-[11px] text-faint">
          <button onClick={view.onCloseAll} className="hover:text-fg">Etapa {String(index + 1).padStart(2, "0")}</button>
          {view.stack.map((sp, i) => (
            <span key={sp.id} className="flex min-w-0 items-center gap-1">
              <ChevronRight className="size-3 shrink-0" />
              {i < view.stack.length - 1 ? (
                <button onClick={view.onBack} className="max-w-[12em] truncate hover:text-fg">rascunho {i + 1}</button>
              ) : (
                <span className="text-muted">{i ? "sub-rascunho" : "rascunho"}</span>
              )}
            </span>
          ))}
        </nav>
        <h2 className="mt-1 text-[17px] font-medium leading-snug tracking-tight text-fg"><ScriptText text={pad.title} /></h2>
        {pad.reason && (
          <p className="mt-1.5 flex gap-1.5 text-[12.5px] leading-snug text-faint">
            <Target className="mt-0.5 size-3.5 shrink-0" />
            <span><ScriptText text={pad.reason} /></span>
          </p>
        )}
      </header>
      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3" style={{ fontSize: `${fontScale}rem` }}>
        {pad.script.length > 0 ? (
          <SegmentList script={pad.script} active={view.segment} onClick={view.onSegmentClick} pads={subs} onOpenPad={view.onOpenSub} sub />
        ) : (
          <p className="rounded-lg border border-dashed border-edge-strong px-3 py-2 text-[0.84em] text-faint">Esta folha não tem fala própria: explique cada linha à medida que ela é escrita.</p>
        )}
        <div className="mt-4 space-y-2.5">
          {unanchored.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {unanchored.map((s) => <PadChip key={s.id} pad={s} sub onOpen={() => view.onOpenSub(s)} />)}
            </div>
          )}
          <Questions items={pad.studentQuestions} defaultOpen />
          <p className="px-1 text-[11px] leading-relaxed text-faint">
            → avança a fala da folha · Espaço pausa · Esc {view.stack.length > 1 ? "volta ao rascunho anterior" : `volta à etapa “${step.title}”`}
          </p>
        </div>
      </div>
    </>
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

  const scratchListRef = useRef<HTMLDivElement>(null);
  const scratchSeg = p.scratch?.segment ?? -1;
  const scratchTop = p.scratch?.stack[p.scratch.stack.length - 1]?.id;
  useEffect(() => {
    const list = scratchListRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-seg="${scratchSeg}"]`);
    if (!list || !el || list.scrollHeight <= list.clientHeight) return;
    const top = el.offsetTop;
    if (top < list.scrollTop || top + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTo({ top: Math.max(0, top - list.clientHeight * 0.2), behavior: "smooth" });
  }, [scratchSeg, scratchTop]);

  const pads = step.scratchpads ?? [];
  const unanchored = pads.filter((pad) => !pad.anchor || !step.script.some((g) => g.elements.includes(pad.anchor)));
  if (p.sim) {
    return (
      <aside className="flex min-h-0 flex-col bg-panel lg:h-full">
        <SimScript key={p.sim.sim.title} view={p.sim} fontScale={p.fontScale} />
      </aside>
    );
  }
  if (p.scratch) {
    return (
      <aside className="flex min-h-0 flex-col bg-panel lg:h-full">
        <ScratchScript view={p.scratch} step={step} index={p.index} fontScale={p.fontScale} listRef={scratchListRef} />
      </aside>
    );
  }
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
        <h2 className="mt-1 text-[17px] font-medium leading-snug tracking-tight text-fg"><ScriptText text={step.title} /></h2>
        {step.goal && (
          <p className="mt-1.5 flex gap-1.5 text-[12.5px] leading-snug text-faint">
            <Target className="mt-0.5 size-3.5 shrink-0" />
            <span><ScriptText text={step.goal} /></span>
          </p>
        )}
      </header>

      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto px-3 py-3" style={{ fontSize: `${p.fontScale}rem` }}>
        {p.activeSegment < 0 && (
          <p className="mb-2 rounded-lg border border-dashed border-edge-strong px-3 py-2 text-[0.8em] text-faint">Modo manual — o quadro está em branco. Clique em “Próxima fala” (→) para escrever o primeiro trecho.</p>
        )}
        {step.script.some((g) => g.cue) && <CueLegend />}
        <SegmentList script={step.script} active={p.activeSegment} onClick={p.onSegmentClick} pads={pads} onOpenPad={(pad) => p.onScratch(pad as Scratchpad)} />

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

          {unanchored.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {unanchored.map((pad) => <PadChip key={pad.id} pad={pad} onOpen={() => p.onScratch(pad)} />)}
            </div>
          )}

          {step.teacherNotes && (
            <Block icon={<Lightbulb className="size-3.5 text-warn" />} title="Notas pedagógicas">
              <p className="text-muted"><ScriptText text={step.teacherNotes} /></p>
            </Block>
          )}

          <Questions items={step.studentQuestions} defaultOpen={false} />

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
