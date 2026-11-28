import { ChevronLeft, ChevronRight, Eye, Maximize, Minimize, Pause, Play, RotateCcw } from "lucide-react";
import { IconButton, Segmented } from "../components/ui";

/** step: escreve a etapa inteira sozinho · segment: modo manual, uma fala por clique. */
export type AdvanceMode = "step" | "segment";

interface Props {
  index: number;
  total: number;
  progress: number;
  playing: boolean;
  ended: boolean;
  waiting: boolean;
  advance: AdvanceMode;
  rate: number;
  fullscreen: boolean;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onToggle: () => void;
  onReveal: () => void;
  onJump: (i: number) => void;
  onAdvance: (m: AdvanceMode) => void;
  onRate: (r: number) => void;
  onFullscreen: () => void;
}

const RATES = [0.5, 0.75, 1, 1.5, 2, 3];

export function ControlBar(p: Props) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const manual = p.advance === "segment";
  return (
    <div className="glass flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-edge px-4 py-2.5">
      <div className="flex min-w-48 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline gap-2 font-mono text-[11px]">
          <span className="font-medium uppercase tracking-[0.14em] text-fg tabular-nums">
            Etapa {pad(p.index + 1)} de {pad(p.total)}
          </span>
          <span className="text-faint tabular-nums">{Math.round(((p.index + (p.ended ? 1 : p.progress)) / p.total) * 100)}%</span>
        </div>
        <div className="flex h-1.5 gap-1" role="group" aria-label="Progresso da aula">
          {Array.from({ length: p.total }, (_, i) => (
            <button key={i} onClick={() => p.onJump(i)} title={`Ir para a etapa ${i + 1}`} className="relative h-full flex-1 overflow-hidden rounded-full bg-white/[0.08] transition-colors hover:bg-white/[0.16]">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-300 ease-fluid"
                style={{ width: i < p.index ? "100%" : i === p.index ? `${(p.ended ? 1 : p.progress) * 100}%` : "0%" }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-0.5">
        <IconButton label="Etapa anterior (←)" onClick={p.onPrev} disabled={p.index === 0}>
          <ChevronLeft className="size-[18px]" />
        </IconButton>
        <IconButton label="Repetir animação da etapa (R)" onClick={p.onReplay}>
          <RotateCcw className="size-4" />
        </IconButton>
        <IconButton label={p.playing ? "Pausar (espaço)" : "Continuar (espaço)"} onClick={p.onToggle}>
          {p.playing ? <Pause className="size-[18px]" /> : <Play className="size-[18px]" />}
        </IconButton>
        <IconButton label="Revelar tudo da etapa (A)" onClick={p.onReveal} disabled={p.ended}>
          <Eye className="size-[18px]" />
        </IconButton>
        <button
          onClick={p.onNext}
          className={`ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-lg pl-4 pr-3 text-[13px] font-medium tracking-tight transition-all duration-150 ease-fluid active:scale-[0.97] disabled:opacity-30 ${
            manual && p.waiting ? "bg-accent text-navy ring-4 ring-accent/25" : "bg-accent text-navy hover:bg-accent-hover"
          }`}
          disabled={p.index >= p.total - 1 && p.ended}
          title="Avançar (→)"
        >
          {manual && !p.ended ? "Próxima fala" : "Próxima etapa"}
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2">
        <Segmented
          size="sm"
          value={p.advance}
          onChange={p.onAdvance}
          options={[
            { value: "step", label: "Automático", title: "Cada etapa é escrita inteira, sozinha" },
            { value: "segment", label: "Manual", title: "Nada é escrito até você clicar: cada clique revela a próxima fala" },
          ]}
        />
        <select
          aria-label="Velocidade da escrita"
          title="Velocidade da escrita"
          value={p.rate}
          onChange={(e) => p.onRate(Number(e.target.value))}
          className="h-8 rounded-lg border border-edge bg-white/[0.02] px-2 font-mono text-[12px] text-muted transition-colors hover:text-fg focus:border-accent/60 focus:outline-none"
        >
          {RATES.map((r) => (
            <option key={r} value={r} className="bg-raised text-fg">
              {String(r).replace(".", ",")}×
            </option>
          ))}
        </select>
        <IconButton label={p.fullscreen ? "Sair da tela cheia (F)" : "Tela cheia (F)"} onClick={p.onFullscreen}>
          {p.fullscreen ? <Minimize className="size-[18px]" /> : <Maximize className="size-[18px]" />}
        </IconButton>
      </div>
    </div>
  );
}
