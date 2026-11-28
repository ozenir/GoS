import { ASSIST_ACTIONS, ASSIST_LABELS, type AssistAction } from "@qi/shared";
import { BookOpenCheck, GitCompareArrows, Lightbulb, ListChecks, RefreshCw, Sigma, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Popover } from "../components/ui";

const ASSIST_ICONS: Record<AssistAction, ReactNode> = {
  explain_differently: <RefreshCw className="size-4" />,
  formula_origin: <Sigma className="size-4" />,
  analogy: <Lightbulb className="size-4" />,
  alternative_solution: <GitCompareArrows className="size-4" />,
  extra_example: <BookOpenCheck className="size-4" />,
  similar_exercises: <ListChecks className="size-4" />,
};

const ASSIST_HINT: Record<AssistAction, string> = {
  explain_differently: "Nova abordagem para a etapa atual",
  formula_origin: "Dedução da fórmula usada nesta etapa",
  analogy: "Comparação com o cotidiano",
  alternative_solution: "Outro método e conferência do resultado",
  extra_example: "Um exemplo resolvido parecido",
  similar_exercises: "Três exercícios para praticar",
};

export function AssistMenu({ disabled, reason, onPick }: { disabled: boolean; reason?: string; onPick: (a: AssistAction) => void }) {
  return (
    <Popover
      trigger={(open, toggle) => (
        <button
          onClick={toggle}
          title={disabled ? reason : "Recursos didáticos para a etapa atual"}
          className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium tracking-tight transition-all duration-150 ease-fluid ${open ? "border-accent/50 bg-accent/10 text-fg" : "border-edge-strong text-muted hover:border-white/20 hover:text-fg"}`}
        >
          <Sparkles className="size-3.5 text-accent" />
          <span className="hidden sm:inline">Recursos didáticos</span>
        </button>
      )}
    >
      {(close) => (
        <div className="w-80">
          <p className="eyebrow px-3 pb-1 pt-2">Inserir após a etapa atual</p>
          {disabled && <p className="mx-2 my-1 rounded-lg border border-warn/25 bg-warn/[0.07] px-2.5 py-2 text-xs text-warn">{reason}</p>}
          {ASSIST_ACTIONS.map((a) => (
            <button
              key={a}
              disabled={disabled}
              onClick={() => {
                close();
                onPick(a);
              }}
              className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="mt-0.5 text-accent">{ASSIST_ICONS[a]}</span>
              <span>
                <span className="block text-[13px] font-medium text-fg">{ASSIST_LABELS[a]}</span>
                <span className="block text-[11.5px] text-faint">{ASSIST_HINT[a]}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}

