import { ASSIST_LABELS, type AnyScratchpad, type AssistAction, type LessonRecord, type Scratchpad } from "@qi/shared";
import { ArrowLeft, ArrowRight, BrickWall, FileDown, FlaskConical, ListChecks, MonitorPlay, PanelRightClose, PanelRightOpen, Pencil, Settings2, Shuffle, Smartphone } from "lucide-react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Board, type EntryMode } from "../board/Board";
import type { BoardFormat } from "../board/context";
import { REELS, Stage } from "../board/Stage";
import type { Timeline } from "../board/anim/timeline";
import { ErrorBox, initialJob, reduceJob, ThinkingFeed } from "../components/JobProgress";
import { Button, IconButton, Modal, Segmented, Spinner } from "../components/ui";
import { api, type Health } from "../lib/api";
import { usePref } from "../lib/storage";
import { ControlBar, type AdvanceMode } from "../present/ControlBar";
import { AssistMenu } from "../present/menus";
import { ScriptPanel, type SaveState } from "../present/ScriptPanel";
import { ScratchPaper, type ScratchControls, type ScratchState } from "../present/ScratchPaper";
import { SimulatorOverlay, type SimControls } from "../sim/SimulatorOverlay";
import { SettingsDrawer } from "../present/SettingsDrawer";
import { SiblingModal } from "../present/SiblingModal";
import { colorVars, usePresentPrefs } from "../lib/prefs";

export function PresentPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState<LessonRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    setLesson(null);
    setLoadError(null);
    api.get(id).then(setLesson).catch((e) => setLoadError(e.message));
    api.health().then(setHealth).catch(() => setHealth(null));
  }, [id]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <ErrorBox message={loadError}>
          <Button onClick={() => navigate("/aulas")}>Ir para a biblioteca</Button>
        </ErrorBox>
      </div>
    );
  }
  if (!lesson) {
    return (
      <div className="flex h-full items-center justify-center bg-base text-faint">
        <Spinner />
      </div>
    );
  }
  if (!lesson.content) return <Navigate to={`/aulas/${lesson.id}/preparar`} replace />;
  // key: ao ir da aula para a de pré-requisitos (e de volta), a apresentação recomeça do zero.
  return <Presenter key={lesson.id} lesson={lesson} onLesson={setLesson} health={health} />;
}

function Presenter({ lesson, onLesson, health }: { lesson: LessonRecord; onLesson: (l: LessonRecord) => void; health: Health | null }) {
  const content = lesson.content!;
  const steps = content.steps;
  const [prefs, setPrefs] = usePresentPrefs();
  const [format, setFormat] = usePref<BoardFormat>("format", "wide");
  const [advance, setAdvance] = usePref<AdvanceMode>("advance", "step");
  const [rate, setRate] = usePref<number>("rate", 1);
  const [fontScale, setFontScale] = usePref<number>("scriptFont", 1);

  const [index, setIndex] = useState(0);
  const [entry, setEntry] = useState<EntryMode>("play");
  const [buildKey, setBuildKey] = useState(0);
  const [ui, setUi] = useState({ playing: false, ended: false, segment: 0, progress: 0 });
  // Modo manual: nada é escrito até o primeiro clique do professor na etapa.
  const startedRef = useRef(true);
  const [started, setStarted] = useState(true);
  const markStarted = useCallback((v: boolean) => {
    startedRef.current = v;
    setStarted(v);
  }, []);
  const tlRef = useRef<Timeline | null>(null);
  const entryRef = useRef(entry);
  entryRef.current = entry;
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  const rootRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const step = steps[Math.min(index, steps.length - 1)];

  const syncUi = useCallback((tl: Timeline) => {
    setUi({ playing: tl.isPlaying, ended: tl.ended, segment: tl.segmentAt(), progress: tl.total ? tl.time / tl.total : 0 });
  }, []);

  /** Toca a partir do tempo atual; no modo "por fala" para ao fim do segmento indicado. */
  const playFrom = useCallback((tl: Timeline, segment: number) => {
    const stop = advanceRef.current === "segment" ? (tl.segments[segment]?.end ?? null) : null;
    tl.play(stop);
  }, []);

  const onTimeline = useCallback(
    (tl: Timeline | null) => {
      tlRef.current = tl;
      if (!tl) return;
      let last = 0;
      tl.onTick = () => {
        const now = performance.now();
        if (now - last > 90) {
          last = now;
          syncUi(tl);
        }
      };
      tl.onStateChange = () => syncUi(tl);
      if (entryRef.current === "play") {
        if (advanceRef.current === "segment") markStarted(false);
        else {
          markStarted(true);
          playFrom(tl, 0);
        }
      } else markStarted(true);
      syncUi(tl);
    },
    [playFrom, syncUi, markStarted],
  );

  const goTo = useCallback(
    (i: number, mode: EntryMode) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, i));
      setEntry(mode);
      setIndex(clamped);
      setBuildKey((k) => k + 1);
    },
    [steps.length],
  );

  const next = useCallback(() => {
    const tl = tlRef.current;
    if (tl && !startedRef.current) {
      markStarted(true);
      playFrom(tl, 0);
      return;
    }
    if (advanceRef.current === "segment" && tl && !tl.ended) {
      const cur = tl.segmentAt();
      const seg = tl.segments[cur];
      if (tl.isPlaying || (seg && tl.time < seg.end - 1)) {
        // termina a fala atual imediatamente
        tl.pause();
        tl.seek(seg ? seg.end : tl.total);
        syncUi(tl);
        return;
      }
      if (cur + 1 < tl.segments.length) {
        playFrom(tl, cur + 1);
        return;
      }
    }
    if (index < steps.length - 1) goTo(index + 1, "play");
    else if (tl && !tl.ended) tl.finish();
  }, [goTo, index, playFrom, steps.length, syncUi, markStarted]);

  const prev = useCallback(() => {
    if (index > 0) goTo(index - 1, "revealed");
  }, [goTo, index]);

  const replay = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    tl.pause();
    tl.seek(0);
    markStarted(true);
    playFrom(tl, 0);
  }, [playFrom, markStarted]);

  const toggle = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (!startedRef.current) {
      markStarted(true);
      playFrom(tl, 0);
    } else if (tl.isPlaying) tl.pause();
    else if (tl.ended) replay();
    else {
      const cur = tl.segmentAt();
      const seg = tl.segments[cur];
      playFrom(tl, seg && tl.time >= seg.end - 1 ? cur + 1 : cur);
    }
  }, [playFrom, replay, markStarted]);

  const reveal = useCallback(() => {
    markStarted(true);
    tlRef.current?.finish();
  }, [markStarted]);

  const onSegmentClick = useCallback(
    (i: number) => {
      const tl = tlRef.current;
      if (!tl || !tl.segments[i]) return;
      markStarted(true);
      tl.pause();
      tl.seek(tl.segments[i].start);
      playFrom(tl, i);
    },
    [playFrom, markStarted],
  );

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else rootRef.current?.requestFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      if (overlayOpenRef.current) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (k === "ArrowRight" || k === "PageDown" || k === "Enter") next();
      else if (k === "ArrowLeft" || k === "PageUp") prev();
      else if (k === " ") toggle();
      else if (k === "r" || k === "R") replay();
      else if (k === "a" || k === "A") reveal();
      else if (k === "f" || k === "F") toggleFullscreen();
      else if (k === "s" || k === "S") setPrefs((p) => ({ ...p, showScript: !p.showScript }));
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, toggle, replay, reveal, toggleFullscreen, setPrefs]);

  // Recursos pedagógicos (etapas complementares geradas sob demanda)
  const [job, dispatch] = useReducer(reduceJob, initialJob);
  const [jobAction, setJobAction] = useState<AssistAction | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const overlayOpenRef = useRef(false);
  const runAssist = async (action: AssistAction) => {
    setJobAction(action);
    dispatch({ type: "reset" });
    dispatch({ type: "status", phase: "start", message: "Iniciando o preparo..." });
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const final = await api.assist(lesson.id, step.id, action, dispatch, ctrl.signal);
      if (final.type === "done") {
        onLesson(final.lesson);
        setJobAction(null);
        goTo(index + 1, "play");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") dispatch({ type: "error", message: (e as Error).message, retryable: true });
    }
  };

  // Rascunho, problema irmão, configurações
  // Pilha de folhas de rascunho abertas (rascunho → sub-rascunho).
  const [scratch, setScratchState] = useState<{ stack: AnyScratchpad[]; entry: "play" | "revealed" } | null>(null);
  const [scratchUi, setScratchUi] = useState<ScratchState>({ segment: 0, playing: false, ended: false });
  const scratchControls = useRef<ScratchControls | null>(null);
  const openScratch = useCallback((pad: Scratchpad) => {
    tlRef.current?.pause(); // o quadro espera enquanto o rascunho é explicado
    setScratchUi({ segment: 0, playing: false, ended: false });
    setScratchState({ stack: [pad], entry: "play" });
  }, []);
  const openSub = useCallback((pad: AnyScratchpad) => {
    setScratchUi({ segment: 0, playing: false, ended: false });
    setScratchState((cur) => (cur ? { stack: [...cur.stack, pad], entry: "play" } : cur));
  }, []);
  const scratchBack = useCallback(() => {
    setScratchState((cur) => (!cur || cur.stack.length <= 1 ? null : { stack: cur.stack.slice(0, -1), entry: "revealed" }));
  }, []);
  const closeScratch = useCallback(() => setScratchState(null), []);
  const [siblingOpen, setSiblingOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Simulador da aula (um por aula): cobre o quadro; o roteiro vira o roteiro da simulação.
  const simulator = content.simulator ?? null;
  const [simOpen, setSimOpen] = useState(false);
  const [simExperiment, setSimExperiment] = useState<string | null>(null);
  const simControls = useRef<SimControls | null>(null);
  const openSim = useCallback(() => {
    tlRef.current?.pause(); // o quadro espera enquanto a turma simula
    setScratchState(null);
    setSimExperiment(null);
    setSimOpen(true);
  }, []);
  const closeSim = useCallback(() => setSimOpen(false), []);
  overlayOpenRef.current = Boolean(scratch || simOpen || siblingOpen || settingsOpen || jobAction);
  useEffect(() => setScratchState(null), [index]);

  // Anotações privadas (salvas somente no arquivo JSON da aula)
  const [annotations, setAnnotations] = useState<Record<string, string>>(lesson.annotations ?? {});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onAnnotation = (text: string) => {
    const key = step.id;
    setAnnotations((a) => ({ ...a, [key]: text }));
    setSaveState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api.saveAnnotation(lesson.id, key, text).then(() => setSaveState("saved")).catch(() => setSaveState("error"));
    }, 600);
  };
  useEffect(() => setSaveState("idle"), [step.id]);

  // Renomear
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(lesson.title || content.plan.title);
  const saveTitle = async () => {
    setEditingTitle(false);
    const t = titleDraft.trim();
    if (!t || t === lesson.title) return setTitleDraft(lesson.title || content.plan.title);
    onLesson(await api.patch(lesson.id, { title: t }));
  };

  const mistakes = (content.plan.commonMistakes ?? []).filter((m) => m.stepId === step.id || (!m.stepId && index === steps.length - 1));
  const sibling = content.plan.siblingProblem;
  const hasSibling = Boolean(sibling?.statement);
  const colorStyle = useMemo(() => colorVars(prefs), [prefs]);
  const imageUrl = lesson.hasImage ? api.imageUrl(lesson.id) : null;
  const settings = useMemo(() => ({ theme: prefs.theme, math: prefs.math, font: prefs.font, showStepNumbers: prefs.showStepNumbers }), [prefs.theme, prefs.math, prefs.font, prefs.showStepNumbers]);
  const aiReady = Boolean(health?.ai.configured);

  return (
    <div ref={rootRef} className="flex h-full flex-col bg-base">
      <header className="glass relative z-20 flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-edge px-3 py-2">
        <Link to="/aulas" className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.05] hover:text-fg" title="Voltar à biblioteca">
          <ArrowLeft className="size-[18px]" />
        </Link>
        <div className="min-w-0 flex-1">
          {editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              maxLength={200}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") { setTitleDraft(lesson.title || content.plan.title); setEditingTitle(false); }
              }}
              className="h-7 w-full max-w-xl rounded-md border border-accent/50 bg-white/[0.04] px-2 text-[14px] font-medium tracking-tight text-fg focus:outline-none"
            />
          ) : (
            <button onClick={() => setEditingTitle(true)} className="group flex max-w-full items-center gap-1.5 text-left" title="Renomear aula">
              <h1 className="truncate text-[14px] font-medium tracking-tight text-fg">{lesson.title || content.plan.title}</h1>
              <Pencil className="size-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          )}
          <p className="truncate font-mono text-[11px] text-faint">
            {[content.plan.subject, content.plan.topic].filter(Boolean).join(" · ")}
            {lesson.sample && <span className="ml-2 rounded border border-edge-strong px-1 py-px text-[9.5px] uppercase tracking-wider text-muted">Modelo</span>}
          </p>
        </div>
        <Segmented
          value={format}
          onChange={(v) => setFormat(v)}
          options={[
            { value: "wide", label: <><MonitorPlay className="size-3.5" /> <span className="hidden md:inline">Tela completa</span></>, title: "Quadro ocupando toda a área (16:9)" },
            { value: "reels", label: <><Smartphone className="size-3.5" /> <span className="hidden md:inline">Reels 9:16</span></>, title: "Quadro vertical no tamanho do Instagram Reels (1080×1920)" },
          ]}
        />
        {simulator && (
          <button
            onClick={simOpen ? closeSim : openSim}
            title={simOpen ? "Fechar o simulador (Esc)" : `Abrir o simulador: ${simulator.title}`}
            aria-pressed={simOpen}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold tracking-tight transition-all duration-150 ease-fluid active:scale-[0.97] ${simOpen ? "bg-white/[0.08] text-fg ring-1 ring-accent/50" : "bg-accent text-navy hover:bg-accent-hover"}`}
          >
            <FlaskConical className="size-4" /> Simular
          </button>
        )}
        {lesson.prerequisiteLesson && (
          <Link
            to={`/aulas/${lesson.prerequisiteLesson}`}
            title="Aula de pré-requisitos: aquecimento, diagnóstico, um tijolo por etapa, exercícios misturados e ticket de saída"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/[0.08] px-3 text-[13px] font-semibold tracking-tight text-fg transition-all duration-150 ease-fluid hover:border-accent/70 hover:bg-accent/[0.14] active:scale-[0.97]"
          >
            <BrickWall className="size-4 text-accent" /> Pré-requisitos
          </Link>
        )}
        {lesson.prerequisiteFor && (
          <Link
            to={`/aulas/${lesson.prerequisiteFor}`}
            title="Ir para a aula que estes pré-requisitos preparam"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/[0.08] px-3 text-[13px] font-semibold tracking-tight text-fg transition-all duration-150 ease-fluid hover:border-accent/70 hover:bg-accent/[0.14] active:scale-[0.97]"
          >
            Ir para a aula <ArrowRight className="size-4 text-accent" />
          </Link>
        )}
        <AssistMenu disabled={!aiReady} reason="Configure o preparo de aulas (server/.env) para usar estes recursos." onPick={runAssist} />
        {hasSibling && (
          <IconButton label="Problema irmão" onClick={() => setSiblingOpen(true)}>
            <Shuffle className="size-[18px]" />
          </IconButton>
        )}
        <IconButton label="Material didático: lista de exercícios com gabarito" onClick={() => window.open(`/aulas/${lesson.id}/material`, "_blank")}>
          <ListChecks className="size-[18px]" />
        </IconButton>
        <IconButton label="Exportar aula em PDF" onClick={() => window.open(`/aulas/${lesson.id}/imprimir`, "_blank")}>
          <FileDown className="size-[18px]" />
        </IconButton>
        <IconButton label="Configurações do quadro" active={settingsOpen} onClick={() => setSettingsOpen(true)}>
          <Settings2 className="size-[18px]" />
        </IconButton>
        <IconButton label={prefs.showScript ? "Ocultar roteiro (S)" : "Mostrar roteiro (S)"} onClick={() => setPrefs({ ...prefs, showScript: !prefs.showScript })}>
          {prefs.showScript ? <PanelRightClose className="size-[18px]" /> : <PanelRightOpen className="size-[18px]" />}
        </IconButton>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <main className={`relative h-[68svh] shrink-0 lg:h-auto lg:flex-1 lg:shrink ${format === "reels" ? "bg-[radial-gradient(ellipse_at_center,#1a1d27_0%,#090a0f_72%)] p-4" : "bg-base p-3"}`}>
          <Stage format={format} guides={prefs.guides}>
            {({ width, height, fontSize }) => (
              <Board
                steps={steps}
                current={index}
                entry={entry}
                buildKey={buildKey}
                format={format}
                settings={settings}
                imageUrl={imageUrl}
                fontSize={fontSize}
                rate={rate}
                onTimeline={onTimeline}
                colorStyle={colorStyle}
                padding={
                  format === "reels"
                    ? `${height * (REELS.safeTop + (prefs.reelsHeader ? 0.075 : 0.01))}px ${width * 0.075}px ${height * REELS.safeBottom}px ${width * 0.075}px`
                    : undefined
                }
                overlayTop={
                  format === "reels" && prefs.reelsHeader ? (
                    <ReelsHeader height={height} width={width} title={step.title} index={index} total={steps.length} signature={prefs.signature} />
                  ) : null
                }
              />
            )}
          </Stage>
          {simOpen && simulator && (
            <SimulatorOverlay sim={simulator} controlsRef={simControls} activeExperiment={simExperiment} onExperiment={setSimExperiment} onClose={closeSim} />
          )}
          {scratch && !simOpen && (
            <ScratchPaper
              key={scratch.stack.map((p) => p.id).join("/")}
              stack={scratch.stack}
              entry={scratch.entry}
              advance={advance}
              rate={rate}
              onBack={scratchBack}
              onCloseAll={closeScratch}
              onOpenSub={openSub}
              onState={setScratchUi}
              controlsRef={scratchControls}
              fontSize={22}
              font={prefs.font}
              math={prefs.math}
              colorStyle={colorStyle}
            />
          )}
        </main>
        {prefs.showScript && (
          <div className="w-full shrink-0 border-t border-edge lg:h-auto lg:w-[400px] lg:border-l lg:border-t-0 xl:w-[440px]">
            <ScriptPanel
              step={step}
              index={index}
              total={steps.length}
              activeSegment={started ? ui.segment : -1}
              onSegmentClick={onSegmentClick}
              fontScale={fontScale}
              onFontScale={setFontScale}
              mistakes={mistakes}
              onScratch={openScratch}
              scratch={
                scratch
                  ? {
                      stack: scratch.stack,
                      segment: scratchUi.segment,
                      onSegmentClick: (i) => scratchControls.current?.seekSegment(i),
                      onOpenSub: openSub,
                      onBack: scratchBack,
                      onCloseAll: closeScratch,
                    }
                  : null
              }
              sim={
                simOpen && simulator
                  ? { sim: simulator, active: simExperiment, onRun: (ex) => simControls.current?.runExperiment(ex), onClose: closeSim }
                  : null
              }
              sibling={hasSibling}
              onSibling={() => setSiblingOpen(true)}
              annotation={annotations[step.id] ?? ""}
              onAnnotation={onAnnotation}
              saveState={saveState}
            />
          </div>
        )}
      </div>

      {!simOpen && <ControlBar
        index={index}
        total={steps.length}
        progress={ui.progress}
        playing={ui.playing}
        ended={ui.ended}
        waiting={!started || (!ui.playing && !ui.ended)}
        advance={advance}
        rate={rate}
        fullscreen={fullscreen}
        onPrev={prev}
        onNext={next}
        onReplay={replay}
        onToggle={toggle}
        onReveal={reveal}
        onJump={(i) => goTo(i, i < index ? "revealed" : "play")}
        onAdvance={setAdvance}
        onRate={setRate}
        onFullscreen={toggleFullscreen}
      />}

      <Modal open={Boolean(jobAction)} onClose={() => { abortRef.current?.abort(); setJobAction(null); }} label="Recurso didático">
        {jobAction && (
          <div className="p-6">
            <div className="flex items-center gap-3 pr-8">
              {!job.error && <Spinner className="size-4 text-accent" />}
              <div>
                <h3 className="text-[15px] font-medium tracking-tight">{ASSIST_LABELS[jobAction]}</h3>
                <p className="text-[13px] text-faint">{job.error ? "Não foi possível concluir." : job.message || "Preparando..."}</p>
              </div>
            </div>
            {job.error ? <div className="mt-4"><ErrorBox message={job.error} /></div> : <ThinkingFeed text={job.thinking} className="mt-4" />}
            <div className="mt-5 flex justify-end gap-2">
              {job.error && job.retryable && <Button variant="primary" onClick={() => runAssist(jobAction)}>Tentar novamente</Button>}
              <Button onClick={() => { abortRef.current?.abort(); setJobAction(null); }}>{job.error ? "Fechar" : "Cancelar"}</Button>
            </div>
          </div>
        )}
      </Modal>
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} prefs={prefs} onChange={setPrefs} />
      {hasSibling && (
        <SiblingModal open={siblingOpen} onClose={() => setSiblingOpen(false)} problem={sibling} subject={content.plan.subject} grade={lesson.grade} depth={lesson.depth} quality={lesson.quality} aiReady={aiReady} />
      )}
    </div>
  );
}

function ReelsHeader({ height, width, title, index, total, signature }: { height: number; width: number; title: string; index: number; total: number; signature: string }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-10"
      style={{
        height: height * (REELS.safeTop + 0.07),
        paddingTop: height * REELS.safeTop,
        paddingLeft: width * 0.075,
        paddingRight: width * 0.075,
        background: "linear-gradient(var(--paper) 85%, transparent)",
      }}
    >
      <div className="flex items-baseline gap-[0.5em]">
        <span className="ink-red shrink-0 text-[0.78em] tracking-wide">
          {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
        </span>
        <span className="ink-orange min-w-0 flex-1 truncate text-[1.05em]">{title}</span>
        {signature && <span className="ink-gray shrink-0 text-[0.72em]">{signature}</span>}
      </div>
    </div>
  );
}
