import type { ProgressEvent } from "@qi/shared";
import { AlertTriangle, Brain, Check, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

export interface JobState {
  phase: string;
  message: string;
  thinking: string;
  steps: number;
  chars: number;
  warnings: string[];
  cache: string | null;
  error: string | null;
  retryable: boolean;
  running: boolean;
}

export const initialJob: JobState = { phase: "", message: "", thinking: "", steps: 0, chars: 0, warnings: [], cache: null, error: null, retryable: false, running: false };

export type JobAction = ProgressEvent | { type: "reset" };

export function reduceJob(s: JobState, e: JobAction): JobState {
  switch (e.type) {
    case "reset": return { ...initialJob, running: true };
    case "status": return { ...s, phase: e.phase, message: e.message };
    case "thinking": return { ...s, thinking: (s.thinking + e.text).slice(-6000) };
    case "progress": return { ...s, steps: e.steps, chars: e.chars };
    case "warning": return { ...s, warnings: [...s.warnings, e.message] };
    case "cache": return { ...s, cache: e.message };
    case "error": return { ...s, error: e.message, retryable: e.retryable, running: false };
    case "done": return { ...s, running: false };
    default: return s;
  }
}

export function PhaseList({ phases, current, done }: { phases: { id: string; label: string }[]; current: string; done?: boolean }) {
  const idx = phases.findIndex((p) => p.id === current);
  return (
    <ol className="space-y-3">
      {phases.map((p, i) => {
        const state = done || i < idx ? "done" : i === idx ? "active" : "todo";
        return (
          <li key={p.id} className="flex items-center gap-3 text-[13.5px]">
            <span className={`flex size-5 items-center justify-center rounded-full border transition-colors duration-300 ${state === "done" ? "border-ok/40 bg-ok/10 text-ok" : state === "active" ? "border-accent/50 text-accent" : "border-edge-strong text-faint"}`}>
              {state === "done" ? <Check className="size-3" /> : state === "active" ? <Loader2 className="size-3 animate-spin" /> : <span className="size-1 rounded-full bg-current" />}
            </span>
            <span className={state === "todo" ? "text-faint" : state === "active" ? "text-fg" : "text-muted"}>{p.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Resumo do raciocínio da IA, transmitido em tempo real. */
export function ThinkingFeed({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [text]);
  return (
    <div className={`rounded-xl border border-edge bg-black/30 ${className}`}>
      <div className="flex items-center gap-2 border-b border-edge px-4 py-2.5">
        <Brain className="size-3.5 text-accent" />
        <span className="eyebrow">Raciocínio da IA · tempo real</span>
      </div>
      <div ref={ref} className="h-52 overflow-y-auto whitespace-pre-wrap px-4 py-3 font-mono text-[12px] leading-relaxed text-muted">
        {text || <span className="text-faint">Aguardando o início do raciocínio…</span>}
      </div>
    </div>
  );
}

export function ErrorBox({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border border-bad/25 bg-bad/[0.06] p-4 text-[13.5px] text-fg">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bad" />
      <div className="flex-1">
        <p className="leading-relaxed">{message}</p>
        {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

/** Custo estimado em US$ (formato curto). */
export function formatCost(usd: number) {
  if (usd === 0) return "US$ 0";
  if (usd < 0.01) return "< US$ 0,01";
  return `US$ ${usd.toFixed(2).replace(".", ",")}`;
}
