import { DEPTH_LABELS, type Analysis, type Depth, type LessonRecord, type Quality } from "@qi/shared";
import { AlertTriangle, BookOpen, CheckCircle2, ChevronDown, ClipboardList, Database, FileText, HelpCircle, ListOrdered, Play, RefreshCw, Sigma, Wand2 } from "lucide-react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { MathView } from "../board/Math";
import { ErrorBox, formatCost, initialJob, PhaseList, reduceJob, ThinkingFeed } from "../components/JobProgress";
import { ScriptText } from "../components/ScriptText";
import { Badge, Button, Card, Field, inputCls, Segmented, Spinner } from "../components/ui";
import { api } from "../lib/api";

type Job = "analyze" | "generate" | null;

const ANALYZE_PHASES = [
  { id: "reading", label: "Lendo a imagem e transcrevendo a questão" },
  { id: "solving", label: "Resolvendo e verificando cálculos, unidades e hipóteses" },
  { id: "writing", label: "Organizando a estrutura pedagógica" },
  { id: "repair", label: "Revisão final" },
];
const GENERATE_PHASES = [
  { id: "planning", label: "Planejando os blocos da aula" },
  { id: "writing", label: "Escrevendo o quadro e o roteiro do professor" },
  { id: "repair", label: "Conferindo fórmulas, desenhos e sincronização" },
];

const CONFIDENCE = { high: { tone: "ok", label: "Confiança alta" }, medium: { tone: "warn", label: "Confiança média" }, low: { tone: "bad", label: "Confiança baixa" } } as const;
const QUALITY_LABEL: Record<Quality, string> = { minimum: "Mínimo", balanced: "Equilibrado", maximum: "Máxima" };

export function PrepPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [lesson, setLesson] = useState<LessonRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [job, setJob] = useState<Job>(null);
  const [state, dispatch] = useReducer(reduceJob, initialJob);
  const abortRef = useRef<AbortController | null>(null);
  const started = useRef(false);

  const run = useCallback(
    async (kind: "analyze" | "generate", corrections = "", force = false) => {
      setJob(kind);
      dispatch({ type: "reset" });
      dispatch({ type: "status", phase: kind === "analyze" ? "reading" : "planning", message: "Conectando à IA..." });
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const final = kind === "analyze" ? await api.analyze(id, corrections, dispatch, ctrl.signal, force) : await api.generate(id, dispatch, ctrl.signal, force);
        if (final.type === "done") {
          setLesson(final.lesson);
          setJob(null);
          if (kind === "generate") navigate(`/aulas/${id}`);
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") {
          setJob(null);
          api.get(id).then(setLesson).catch(() => {});
        } else dispatch({ type: "error", message: (e as Error).message, retryable: true });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, navigate],
  );

  useEffect(() => {
    api
      .get(id)
      .then((l) => {
        setLesson(l);
        const auto = (location.state as { autostart?: boolean } | null)?.autostart;
        if (!started.current && l.status === "uploaded" && (auto || l.hasImage || l.sourceText)) {
          started.current = true;
          run("analyze");
        }
      })
      .catch((e) => setLoadError(e.message));
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loadError) return <div className="mx-auto max-w-xl p-10"><ErrorBox message={loadError} /></div>;
  if (!lesson) return <div className="flex justify-center p-16 text-faint"><Spinner /></div>;

  const image = lesson.hasImage ? api.imageUrl(lesson.id) : null;

  if (job) {
    const phases = job === "analyze" ? ANALYZE_PHASES : GENERATE_PHASES;
    return (
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card>{image ? <img src={image} alt="Questão" className="mx-auto max-h-[60vh] rounded-lg object-contain" /> : <p className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-muted">{lesson.sourceText}</p>}</Card>
        <div className="flex flex-col gap-5">
          <div>
            <p className="eyebrow">{job === "analyze" ? "Fase A · Análise e resolução" : "Fase B · Construção da aula"}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-fg">{job === "analyze" ? "Analisando a questão" : "Montando a aula"}</h1>
            <p className="mt-1 text-[13.5px] text-faint">{state.error ? "O processo foi interrompido." : state.message}</p>
          </div>
          {state.error ? (
            <ErrorBox message={state.error}>
              {state.retryable && <Button variant="primary" icon={<RefreshCw className="size-4" />} onClick={() => run(job)}>Tentar novamente</Button>}
              <Button onClick={() => { setJob(null); api.get(id).then(setLesson); }}>Voltar</Button>
            </ErrorBox>
          ) : (
            <Card>
              <PhaseList phases={phases} current={state.phase} />
              {job === "generate" && (
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between font-mono text-[11px] text-faint">
                    <span>Etapas escritas: <b className="text-fg">{state.steps}</b>{lesson.analysis ? ` de ~${lesson.analysis.recommendedSteps}` : ""}</span>
                    <span>{(state.chars / 1000).toFixed(1)} mil caracteres</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-fg transition-all duration-500 ease-fluid" style={{ width: `${Math.min(97, (state.steps / Math.max(1, lesson.analysis?.recommendedSteps ?? 8)) * 100)}%` }} />
                  </div>
                </div>
              )}
            </Card>
          )}
          {state.warnings.map((w, i) => (
            <p key={i} className="flex gap-2 rounded-lg border border-warn/25 bg-warn/[0.06] p-3 text-[13px] text-warn"><AlertTriangle className="size-4 shrink-0" />{w}</p>
          ))}
          {!state.error && <ThinkingFeed text={state.thinking} />}
          {!state.error && (
            <div>
              <Button variant="ghost" onClick={() => abortRef.current?.abort()}>Cancelar</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!lesson.analysis) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Card>
          <div className="flex flex-col items-center text-center">
            {image && <img src={image} alt="Questão" className="mb-5 max-h-72 rounded-lg border border-edge object-contain" />}
            {lesson.error ? <ErrorBox message={lesson.error} /> : <p className="text-muted">A questão ainda não foi analisada.</p>}
            <Button className="mt-5" variant="primary" icon={<Wand2 className="size-4" />} onClick={() => run("analyze")}>
              {lesson.error ? "Tentar novamente" : "Analisar questão"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <Review
      lesson={lesson}
      image={image}
      cacheNote={state.cache}
      onLesson={setLesson}
      onReanalyze={(c) => run("analyze", c, true)}
      onGenerate={(force) => run("generate", "", force)}
    />
  );
}

function Review({ lesson, image, cacheNote, onLesson, onReanalyze, onGenerate }: { lesson: LessonRecord; image: string | null; cacheNote: string | null; onLesson: (l: LessonRecord) => void; onReanalyze: (corrections: string) => void; onGenerate: (force: boolean) => void }) {
  const a = lesson.analysis as Analysis;
  const [statement, setStatement] = useState(a.transcription.statement);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState("");
  const [useAssumptions, setUseAssumptions] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const corrections = [
    statement.trim() !== a.transcription.statement.trim() ? `Enunciado corrigido pelo professor:\n${statement.trim()}` : "",
    ...a.uncertainties.filter((u) => answers[u.id]?.trim()).map((u) => `Sobre "${u.issue}": ${answers[u.id].trim()}`),
    extra.trim() ? `Outras observações: ${extra.trim()}` : "",
  ].filter(Boolean).join("\n\n");

  const pendingBlocking = a.uncertainties.filter((u) => u.blocking && !answers[u.id]?.trim());
  const canGenerate = !corrections && (pendingBlocking.length === 0 || useAssumptions) && a.legibility !== "poor";
  const conf = CONFIDENCE[a.verification.confidence];

  const save = (patch: { depth?: Depth; quality?: Quality }) => api.patch(lesson.id, patch).then(onLesson).catch(() => {});

  const u = lesson.usage;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="animate-rise mb-6 flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Revisão antes de gerar a aula</p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-fg">{a.topic || "Questão analisada"}</h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">{a.subject}</Badge>
            <Badge tone={conf.tone}>{conf.label}</Badge>
            {a.legibility !== "good" && <Badge tone={a.legibility === "poor" ? "bad" : "warn"}>{a.legibility === "poor" ? "Imagem ilegível" : "Leitura parcial"}</Badge>}
            {lesson.content && <Badge tone="ok">Aula já gerada</Badge>}
            <span className="ml-1 font-mono text-[11px] text-faint" title={`${u.inputTokens.toLocaleString("pt-BR")} tokens de entrada · ${u.outputTokens.toLocaleString("pt-BR")} de saída`}>
              {formatCost(u.costUsd)} · {u.calls} chamada(s){u.cacheHits ? ` · ${u.cacheHits} do cache` : ""}
            </span>
          </div>
        </div>
        {lesson.content && (
          <Link to={`/aulas/${lesson.id}`}><Button icon={<Play className="size-4" />}>Abrir aula</Button></Link>
        )}
      </div>

      {cacheNote && (
        <p className="animate-enter mb-5 flex items-center gap-2 rounded-xl border border-ok/25 bg-ok/[0.06] px-4 py-3 text-[13px] text-ok">
          <Database className="size-4" /> {cacheNote}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)]">
        <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <Card>
            {image ? (
              <a href={image} target="_blank" rel="noreferrer" title="Abrir em tamanho real">
                <img src={image} alt="Questão enviada" className="mx-auto max-h-[52vh] rounded-lg object-contain" />
              </a>
            ) : (
              <p className="whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-muted">{lesson.sourceText}</p>
            )}
          </Card>
          <Card title="Configuração da aula" icon={<BookOpen className="size-3.5" />}>
            <div className="space-y-4">
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Nível de ensino</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(DEPTH_LABELS) as Depth[]).map((d) => (
                    <button key={d} onClick={() => save({ depth: d })} className={`rounded-lg border px-2 py-1.5 text-left transition-all duration-200 ease-fluid ${lesson.depth === d ? "border-accent/60 bg-accent/[0.07]" : "border-edge hover:border-edge-strong"}`}>
                      <span className={`block text-[12px] font-medium ${lesson.depth === d ? "text-fg" : "text-muted"}`}>{DEPTH_LABELS[d].short}</span>
                      <span className="block text-[10.5px] text-faint">{DEPTH_LABELS[d].level}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Modelo de IA</span>
                <Segmented size="sm" value={lesson.quality} onChange={(v) => save({ quality: v })} options={(Object.keys(QUALITY_LABEL) as Quality[]).map((q) => ({ value: q, label: QUALITY_LABEL[q] }))} />
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          {a.uncertainties.length > 0 && (
            <Card title="A IA precisa da sua confirmação" icon={<HelpCircle className="size-3.5 text-warn" />} className="border-warn/30">
              <ul className="space-y-3">
                {a.uncertainties.map((q) => (
                  <li key={q.id} className="rounded-lg border border-edge bg-white/[0.02] p-3.5">
                    <div className="flex items-start gap-2">
                      {q.blocking && <Badge tone="bad">Afeta a resposta</Badge>}
                      <p className="text-[13.5px] font-medium text-fg"><ScriptText text={q.question || q.issue} /></p>
                    </div>
                    <p className="mt-1 text-[12.5px] text-muted"><ScriptText text={q.issue} /></p>
                    <p className="mt-1 text-[12px] text-faint">Suposição da IA: <ScriptText text={q.assumption} /></p>
                    <input className={`${inputCls} mt-2`} placeholder="Sua resposta (em branco = aceitar a suposição)" value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Transcrição da questão" icon={<FileText className="size-3.5" />} actions={<span className="font-mono text-[10.5px] text-faint">EDITÁVEL</span>}>
            <textarea className={`${inputCls} min-h-36 resize-y leading-relaxed`} value={statement} onChange={(e) => setStatement(e.target.value)} />
            {a.transcription.alternatives.length > 0 && (
              <ul className="mt-3 space-y-1 text-[13.5px] text-muted">
                {a.transcription.alternatives.map((alt) => (
                  <li key={alt.label}><b className="font-mono text-fg">{alt.label})</b> <ScriptText text={alt.text} /></li>
                ))}
              </ul>
            )}
            {a.transcription.figureDescription && <p className="mt-3 rounded-lg border border-edge bg-white/[0.02] p-3 text-[12px] text-faint"><b className="text-muted">Figura:</b> <ScriptText text={a.transcription.figureDescription} /></p>}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title="Dados e incógnitas" icon={<ClipboardList className="size-3.5" />}>
              <table className="w-full font-mono text-[12.5px]">
                <tbody className="divide-y divide-white/[0.06]">
                  {a.givens.map((g, i) => (
                    <tr key={i}>
                      <td className="py-1.5 pr-3 text-[var(--color-accent)]"><MathView latex={g.symbol || "?"} /></td>
                      <td className="py-1.5 pr-3 text-fg">{g.value} {g.unit}</td>
                      <td className="py-1.5 font-sans text-[11.5px] text-faint">{g.description}</td>
                    </tr>
                  ))}
                  {a.unknowns.map((q, i) => (
                    <tr key={`u${i}`}>
                      <td className="py-1.5 pr-3 text-warn"><MathView latex={q.symbol || "?"} /></td>
                      <td className="py-1.5 pr-3 text-warn">?</td>
                      <td className="py-1.5 font-sans text-[11.5px] text-faint">{q.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="Resposta final" icon={<CheckCircle2 className="size-3.5 text-ok" />}>
              {a.finalAnswer.latex && <div className="text-lg text-fg"><MathView latex={a.finalAnswer.latex} display /></div>}
              <p className="mt-2 text-[13px] text-muted"><ScriptText text={a.finalAnswer.text} /></p>
              {a.finalAnswer.alternative && <p className="mt-2 font-mono text-[12px] text-ok">ALTERNATIVA {a.finalAnswer.alternative}</p>}
            </Card>
          </div>

          <Card title="Plano pedagógico" icon={<ListOrdered className="size-3.5" />} actions={<span className="font-mono text-[11px] text-faint">~{a.recommendedSteps} etapas</span>}>
            <dl className="space-y-4 text-[13px]">
              <div><dt className="font-medium text-fg">Objetivo de aprendizagem</dt><dd className="mt-0.5 text-muted"><ScriptText text={a.learningObjective} /></dd></div>
              {a.prerequisites.length > 0 && (
                <div><dt className="font-medium text-fg">Conhecimentos prévios</dt><dd className="mt-1.5 flex flex-wrap gap-1.5">{a.prerequisites.map((p) => <Badge key={p}>{p}</Badge>)}</dd></div>
              )}
              {a.concepts.length > 0 && (
                <div><dt className="font-medium text-fg">Conceitos e definições</dt>
                  <dd className="mt-1 space-y-1 text-muted">{a.concepts.map((c) => <p key={c.term}><b className="text-fg">{c.term}:</b> <ScriptText text={c.definition} /></p>)}</dd>
                </div>
              )}
              <div><dt className="font-medium text-fg">Estratégia</dt><dd className="mt-0.5 text-muted"><ScriptText text={a.strategy} /></dd></div>
            </dl>
          </Card>

          {a.formulas.length > 0 && (
            <Card title="Fórmulas e suas origens" icon={<Sigma className="size-3.5" />}>
              <ul className="space-y-2.5">
                {a.formulas.map((f, i) => (
                  <li key={i} className="rounded-lg border border-edge bg-white/[0.02] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-fg">{f.name}</span>
                      <span className="text-fg"><MathView latex={f.latex} /></span>
                    </div>
                    <p className="mt-2 text-[12px] leading-relaxed text-muted"><b className="text-fg/80">Origem:</b> <ScriptText text={f.origin} /></p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted"><b className="text-fg/80">Por que vale aqui:</b> <ScriptText text={f.whyApplicable} /></p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <button className="flex w-full items-center gap-2 text-[13px] font-medium text-fg" onClick={() => setShowSolution((v) => !v)}>
              <CheckCircle2 className="size-3.5 text-faint" /> Resolução verificada pela IA
              <ChevronDown className={`ml-auto size-4 text-faint transition-transform duration-200 ease-fluid ${showSolution ? "rotate-180" : ""}`} />
            </button>
            {showSolution && (
              <ol className="animate-fade mt-4 space-y-4">
                {a.solution.map((st, i) => (
                  <li key={i}>
                    <p className="text-[13px] font-medium text-fg">{i + 1}. {st.title}</p>
                    <p className="mt-0.5 text-[13px] text-muted"><ScriptText text={st.explanation} /></p>
                    {st.latex.map((l, k) => <MathView key={k} latex={l} display className="my-1 text-fg" />)}
                  </li>
                ))}
                <li className="rounded-lg border border-ok/20 bg-ok/[0.05] p-3 text-[12px] leading-relaxed text-muted">
                  <p><b className="text-ok">Unidades:</b> <ScriptText text={a.verification.unitsCheck} /></p>
                  <p className="mt-1"><b className="text-ok">Cálculos:</b> <ScriptText text={a.verification.calculationCheck} /></p>
                  <p className="mt-1"><b className="text-ok">Atende ao pedido:</b> <ScriptText text={a.verification.answersTheQuestion} /></p>
                </li>
              </ol>
            )}
          </Card>

          <Card title="Correções adicionais" icon={<Wand2 className="size-3.5" />}>
            <textarea className={`${inputCls} min-h-20`} placeholder="Algo que a IA leu ou interpretou errado? Descreva aqui." value={extra} onChange={(e) => setExtra(e.target.value)} />
          </Card>

          <div className="glass sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-edge-strong p-3.5">
            {corrections ? (
              <>
                <p className="flex-1 text-[13px] text-muted">Você fez correções. A IA vai refazer a análise considerando-as.</p>
                <Button variant="primary" icon={<RefreshCw className="size-4" />} onClick={() => onReanalyze(corrections)}>Reanalisar com correções</Button>
              </>
            ) : (
              <>
                {pendingBlocking.length > 0 ? (
                  <label className="flex flex-1 items-center gap-2 text-[13px] text-muted">
                    <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={useAssumptions} onChange={(e) => setUseAssumptions(e.target.checked)} />
                    Usar as suposições da IA nos pontos não confirmados
                  </label>
                ) : (
                  <p className="flex-1 text-[13px] text-muted">{a.legibility === "poor" ? "A imagem não pôde ser lida. Envie outra foto ou digite o enunciado." : "Tudo certo? A IA transforma a resolução em uma aula em etapas."}</p>
                )}
                <Button variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => onReanalyze("")} title="Nova análise (usa créditos)">Reanalisar</Button>
                {lesson.content && (
                  <Button variant="ghost" disabled={!canGenerate} onClick={() => onGenerate(true)} title="Ignora o cache e gera outra versão (usa créditos)">Nova versão</Button>
                )}
                <Button variant="primary" size="lg" disabled={!canGenerate} icon={<Wand2 className="size-4" />} onClick={() => onGenerate(false)}>
                  {lesson.content ? "Gerar aula" : "Gerar aula"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
