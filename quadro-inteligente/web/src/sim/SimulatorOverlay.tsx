import { SIM_SPECS, simValues, type LessonSimulator, type SimExperiment, type SimParamSpec } from "@qi/shared";
import { ArrowLeft, Eraser, FlaskConical, Pause, Play, RotateCcw, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { fmt, fmtAuto, Placer } from "./kit";
import { SIM_MODULES } from "./registry";
import type { Readout, V } from "./types";

/** Comandos do simulador aberto, usados pelo roteiro da simulação. */
export interface SimControls {
  runExperiment: (ex: SimExperiment) => void;
}

interface Props {
  sim: LessonSimulator;
  controlsRef: MutableRefObject<SimControls | null>;
  activeExperiment: string | null;
  onExperiment: (id: string | null) => void;
  onClose: () => void;
}

const SPEEDS = [0.25, 0.5, 1, 2];
const MAX_HISTORY = 5;

function digits(p: SimParamSpec) {
  return p.step >= 1 ? 0 : p.step >= 0.1 ? 1 : 2;
}
function show(p: SimParamSpec, value: number) {
  return p.log ? fmtAuto(value) : fmt(value, Number.isInteger(value) ? 0 : digits(p));
}

/**
 * Simulador da aula: cobre o quadro de apresentação. A cena é desenhada
 * num canvas pelo módulo do catálogo; aqui ficam o relógio (tocar, pausar,
 * reiniciar, velocidade), os controles e os resultados.
 */
export function SimulatorOverlay({ sim, controlsRef, activeExperiment, onExperiment, onClose }: Props) {
  const spec = SIM_SPECS[sim.kind];
  const mod = SIM_MODULES[sim.kind];
  const lessonValues = useMemo(() => simValues(sim.kind, sim.params), [sim]);
  const [values, setValues] = useState<V>(lessonValues);
  const [history, setHistory] = useState<V[]>([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState<string | null>(null);
  const [live, setLive] = useState<Readout[] | null>(null);
  const tRef = useRef(0);
  const finishedRef = useRef<V | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dur = mod.duration(values);
  const kind: "static" | "loop" | "run" = dur === 0 ? "static" : Number.isFinite(dur) ? "run" : "loop";

  const valuesRef = useRef(values);
  valuesRef.current = values;
  const historyRef = useRef(history);
  historyRef.current = history;

  const draw = useCallback(() => {
    const cv = canvasRef.current, box = boxRef.current;
    if (!cv || !box) return;
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const d = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const labels = new Placer(ctx, { x: 4, y: 4, w: w - 8, h: h - 8 });
    mod.draw({ ctx, w, h, labels }, valuesRef.current, tRef.current, historyRef.current);
  }, [mod]);

  const pushFinished = useCallback(() => {
    if (mod.keepHistory && finishedRef.current) {
      const done = finishedRef.current;
      setHistory((hs) => [...hs, done].slice(-MAX_HISTORY));
      historyRef.current = [...historyRef.current, done].slice(-MAX_HISTORY);
    }
    finishedRef.current = null;
  }, [mod]);

  const refreshLive = useCallback(() => setLive(mod.live ? mod.live(valuesRef.current, tRef.current) : null), [mod]);

  /** Troca os valores; recomeça do zero. autoplay: já roda (experimento guiado). */
  const applyValues = useCallback((v: V, autoplay: boolean) => {
    pushFinished();
    valuesRef.current = v;
    setValues(v);
    tRef.current = 0;
    setStatus(null);
    const d0 = mod.duration(v);
    setPlaying(autoplay ? d0 !== 0 : !Number.isFinite(d0) && d0 !== 0);
    refreshLive();
  }, [mod, pushFinished, refreshLive]);

  controlsRef.current = {
    runExperiment: (ex) => {
      onExperiment(ex.id);
      applyValues(simValues(sim.kind, [...sim.params, ...ex.params]), true);
    },
  };
  useEffect(() => () => { controlsRef.current = null; }, [controlsRef]);

  // contínuos começam rodando
  useEffect(() => {
    if (kind === "loop") setPlaying(true);
    refreshLive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // relógio
  useEffect(() => {
    if (!playing) { draw(); return; }
    let raf = 0, last = performance.now(), lastLive = 0;
    const scale = (mod.timeScale?.(valuesRef.current) ?? (Number.isFinite(dur) && dur > 8 ? dur / 8 : 1)) * speed;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      tRef.current += dt * scale;
      const d0 = mod.duration(valuesRef.current);
      if (Number.isFinite(d0) && tRef.current >= d0) {
        tRef.current = d0;
        draw();
        refreshLive();
        finishedRef.current = valuesRef.current;
        setStatus(mod.verdict?.(valuesRef.current) ?? null);
        setPlaying(false);
        return;
      }
      draw();
      if (now - lastLive > 100) { lastLive = now; refreshLive(); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, values, draw, dur, mod, refreshLive]);

  // redesenha ao mudar valores/histórico e ao redimensionar
  useEffect(() => { if (!playing) draw(); }, [values, history, playing, draw]);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(box);
    document.fonts?.ready.then(() => draw()).catch(() => {});
    return () => ro.disconnect();
  }, [draw]);

  const setParam = (key: string, value: number) => {
    onExperiment(null);
    applyValues({ ...valuesRef.current, [key]: value }, false);
  };

  const primary = () => {
    if (kind === "run") {
      if (playing) { setPlaying(false); return; }
      if (tRef.current > 0 && tRef.current < dur) { setPlaying(true); return; }
      pushFinished();
      tRef.current = 0;
      setStatus(null);
      setPlaying(true);
    } else if (kind === "loop") setPlaying((p) => !p);
  };
  const restart = () => {
    tRef.current = 0;
    setStatus(null);
    if (kind === "loop") setPlaying(true);
    else { pushFinished(); setPlaying(kind === "run"); }
    draw();
    refreshLive();
  };
  const clearHistory = () => { setHistory([]); historyRef.current = []; finishedRef.current = null; draw(); };
  const backToLesson = () => { onExperiment(null); setHistory([]); historyRef.current = []; finishedRef.current = null; applyValues(lessonValues, false); };

  // teclado: Esc volta, Espaço pausa, Enter roda, R reinicia
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); return; }
      if (t.closest("input, textarea, select, button, [contenteditable=true]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " " || e.key === "Enter") primaryRef.current();
      else if (e.key === "r" || e.key === "R") restartRef.current();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const primaryRef = useRef(primary);
  primaryRef.current = primary;
  const restartRef = useRef(restart);
  restartRef.current = restart;

  const results = mod.results(values);
  const primaryLabel = kind === "run" ? (playing ? "Pausar" : tRef.current > 0 && tRef.current < dur ? "Continuar" : mod.action ?? "Iniciar") : playing ? "Pausar" : "Continuar";

  return (
    <div className="animate-fade absolute inset-0 z-30 flex flex-col bg-base" role="dialog" aria-label={`Simulador: ${sim.title}`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-edge bg-panel px-3 py-2">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-accent/15 text-accent"><FlaskConical className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-[10px]">Simulador · {spec.title}</p>
          <h2 className="truncate text-[14.5px] font-medium tracking-tight text-fg">{sim.title}</h2>
        </div>
        {sim.experiments.length > 0 && (
          <select
            aria-label="Experimento guiado"
            value={activeExperiment ?? ""}
            onChange={(e) => { const ex = sim.experiments.find((x) => x.id === e.target.value); if (ex) controlsRef.current?.runExperiment(ex); }}
            className="h-8 max-w-[14rem] rounded-lg border border-edge bg-white/[0.02] px-2 text-[12.5px] text-muted focus:border-accent/60 focus:outline-none"
          >
            <option value="" className="bg-raised">Experimento guiado…</option>
            {sim.experiments.map((ex, i) => <option key={ex.id} value={ex.id} className="bg-raised">{i + 1}. {ex.title}</option>)}
          </select>
        )}
        {kind !== "static" && (
          <select aria-label="Velocidade da simulação" title="Velocidade da simulação" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="h-8 rounded-lg border border-edge bg-white/[0.02] px-2 font-mono text-[12px] text-muted focus:border-accent/60 focus:outline-none">
            {SPEEDS.map((s) => <option key={s} value={s} className="bg-raised">{String(s).replace(".", ",")}×</option>)}
          </select>
        )}
        <button onClick={onClose} title="Voltar à aula (Esc)" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-edge-strong bg-raised px-3 text-[12.5px] font-medium text-fg transition-colors hover:bg-hover">
          <ArrowLeft className="size-3.5" /> Voltar à aula
        </button>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 lg:grid-cols-[minmax(0,1fr)_288px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          {live && (
            <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))" }}>
              {live.map((r) => (
                <div key={r.label} className="min-w-0 rounded-lg border border-edge bg-panel px-2.5 py-1.5">
                  <p className="truncate text-[10.5px] text-faint">{r.label}</p>
                  <p className="truncate font-display text-[15px] font-semibold tabular-nums" style={{ color: r.color }}>{r.value}</p>
                </div>
              ))}
            </div>
          )}
          <div ref={boxRef} className="relative min-h-[280px] flex-1 overflow-hidden rounded-xl border border-edge bg-[#0b1736]">
            <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-label={spec.description} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {kind !== "static" && (
              <button onClick={primary} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-[13px] font-semibold text-navy transition-all hover:bg-accent-hover active:scale-[0.97]">
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />} {primaryLabel}
              </button>
            )}
            {kind !== "static" && (
              <button onClick={restart} title="Recomeçar (R)" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-edge bg-raised px-3 text-[12.5px] text-muted transition-colors hover:text-fg">
                <RotateCcw className="size-3.5" /> Recomeçar
              </button>
            )}
            {mod.keepHistory && history.length > 0 && (
              <button onClick={clearHistory} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-edge bg-raised px-3 text-[12.5px] text-muted transition-colors hover:text-fg">
                <Eraser className="size-3.5" /> Limpar anteriores
              </button>
            )}
            <button onClick={backToLesson} title="Volta aos valores do exercício da aula" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-edge bg-raised px-3 text-[12.5px] text-muted transition-colors hover:text-fg">
              <Undo2 className="size-3.5" /> Valores da aula
            </button>
            <p className="min-w-0 flex-1 text-[13px] text-muted" aria-live="polite">
              {status ?? (kind === "run" && !playing && tRef.current === 0 ? `Ajuste os controles e clique em ${mod.action ?? "Iniciar"}.` : kind === "static" ? "Os resultados mudam enquanto você mexe nos controles." : "")}
            </p>
          </div>
        </div>

        <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-xl border border-edge bg-panel p-3.5">
          <p className="eyebrow">Controles</p>
          {spec.params.filter((p) => mod.visible?.(p.key, values) ?? true).map((p) => (
            <ParamControl key={p.key} p={p} value={values[p.key]} unit={mod.unit?.(p.key, values) ?? p.unit} onChange={(x) => setParam(p.key, x)} />
          ))}
          <p className="eyebrow mt-1">Resultados</p>
          <div className="flex flex-col gap-1.5">
            {results.map((r) => (
              <div key={r.label} className="rounded-lg border border-edge bg-white/[0.02] px-3 py-2">
                <p className="text-[11px] leading-snug text-faint">{r.label}</p>
                <p className="font-display text-[15px] font-semibold leading-snug tabular-nums" style={{ color: r.color }}>{r.value}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function ParamControl({ p, value, unit, onChange }: { p: SimParamSpec; value: number; unit: string; onChange: (v: number) => void }) {
  const id = `sim-${p.key}`;
  if (p.choices?.length) {
    return (
      <div>
        <p className="text-[12.5px] font-medium text-muted">{p.label}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={p.label}>
          {p.choices.map((c) => (
            <button
              key={c.value}
              aria-pressed={value === c.value}
              onClick={() => onChange(c.value)}
              className={`rounded-full border px-2.5 py-1 text-[12px] transition-colors ${value === c.value ? "border-transparent font-semibold text-navy" : "border-edge text-muted hover:text-fg"}`}
              style={value === c.value ? { background: p.color } : undefined}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const toPos = (v: number) => (p.log ? (Math.log(v / p.min) / Math.log(p.max / p.min)) * 1000 : v);
  const fromPos = (pos: number) => {
    if (!p.log) return pos;
    const v = p.min * (p.max / p.min) ** (pos / 1000);
    const mag = 10 ** Math.floor(Math.log10(v) - 1);
    return Math.min(p.max, Math.max(p.min, Math.round(v / mag) * mag));
  };
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-[12.5px] font-medium text-muted">
        <span>{p.label}{p.symbol && <span className="ml-1 font-semibold" style={{ color: p.color }}>{p.symbol}</span>}</span>
        <output htmlFor={id} className="whitespace-nowrap font-display text-[14px] font-semibold tabular-nums" style={{ color: p.color }}>
          {show(p, value)}{unit ? ` ${unit}` : ""}
        </output>
      </label>
      <input
        id={id}
        type="range"
        min={p.log ? 0 : p.min}
        max={p.log ? 1000 : p.max}
        step={p.log ? 1 : p.step}
        value={toPos(value)}
        onChange={(e) => onChange(fromPos(Number(e.target.value)))}
        className="mt-1 w-full"
        style={{ accentColor: p.color }}
      />
    </div>
  );
}
