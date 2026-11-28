import { DEPTH_LABELS, type Depth, type LessonSummary, type Quality } from "@qi/shared";
import { ArrowRight, Camera, ImagePlus, RotateCcw, RotateCw, ScanSearch, Trash2, Type, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatCost } from "../components/JobProgress";
import { Button, Field, inputCls, Modal, Segmented } from "../components/ui";
import { api, type Created, type Duplicate, type Health } from "../lib/api";
import { usePref } from "../lib/storage";

const SUBJECTS = ["", "Matemática", "Física", "Química", "Biologia", "Geografia", "História", "Língua Portuguesa", "Inglês"];
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 15;

/** Estimativa por aula (análise + aula), a preços de tabela. */
const QUALITY_INFO: Record<Quality, { label: string; cost: string }> = {
  minimum: { label: "Mínimo", cost: "≈ US$ 0,02" },
  balanced: { label: "Equilibrado", cost: "≈ US$ 0,12" },
  maximum: { label: "Máxima qualidade", cost: "≈ US$ 0,50" },
};

/** Reduz fotos grandes no próprio navegador antes do envio (respeita a orientação EXIF). */
async function prepareImage(file: File): Promise<Blob> {
  if (file.size < 1.5 * 1024 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.9));
  } catch {
    return file;
  }
}

export function HomePage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"photo" | "text">("photo");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rotate, setRotate] = useState(0);
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = usePref("newLesson", { subject: "", depth: "intermediate" as Depth, quality: "balanced" as Quality });
  const [notes, setNotes] = useState("");
  const [health, setHealth] = useState<Health | null>(null);
  const [recent, setRecent] = useState<LessonSummary[]>([]);
  const [dup, setDup] = useState<{ created: Created; ready: Duplicate[] } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
    api.list().then(setRecent).catch(() => {});
  }, []);

  const pick = useCallback((f: File | null | undefined) => {
    setError(null);
    if (!f) return;
    if (!ACCEPT.includes(f.type)) return setError("Formato não suportado. Envie uma imagem JPG, JPEG, PNG ou WEBP.");
    if (f.size > MAX_MB * 1024 * 1024) return setError(`A imagem tem mais de ${MAX_MB} MB.`);
    setMode("photo");
    setFile(f);
    setRotate(0);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) pick(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pick]);

  const proceed = (c: Created) => navigate(`/aulas/${c.lesson.id}/preparar`, { state: { autostart: true } });

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const common = { subject: form.subject, depth: form.depth, quality: form.quality, teacherNotes: notes.trim() };
      const created =
        mode === "photo"
          ? await api.create({ ...common, image: await prepareImage(file!), level: "", rotate })
          : await api.createText({ ...common, text: text.trim() });
      const ready = created.duplicates.filter((d) => d.status === "ready");
      if (ready.length) {
        setDup({ created, ready });
        setBusy(false);
      } else proceed(created);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const canSubmit = mode === "photo" ? Boolean(file) : text.trim().length >= 10;
  const samples = recent.filter((l) => l.sample);
  const mine = recent.filter((l) => !l.sample).slice(0, 5);
  const presets = health?.ai.presets;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="animate-rise mb-10 max-w-2xl">
        <p className="eyebrow mb-3">Preparação de aula · IA</p>
        <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-fg sm:text-[44px]">
          Uma questão entra.
          <br />
          <span className="text-faint">Uma aula no quadro sai.</span>
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
          A IA lê, resolve e verifica a questão; depois escreve a explicação à mão no quadro, etapa por etapa, com o roteiro do que falar sincronizado.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="animate-rise rounded-2xl border border-edge bg-panel" style={{ animationDelay: "60ms" }}>
          <div className="flex items-center justify-between border-b border-edge px-4 py-3">
            <Segmented
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: "photo", label: <><ImagePlus className="size-3.5" /> Foto</> },
                { value: "text", label: <><Type className="size-3.5" /> Digitar enunciado</> },
              ]}
            />
            <span className="hidden font-mono text-[11px] text-faint sm:block">Ctrl+V cola uma imagem</span>
          </div>

          <div className="grid gap-6 p-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:p-5">
            <div>
              {mode === "text" ? (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={8000}
                  placeholder={"Digite ou cole o enunciado completo da questão.\nUse $...$ para fórmulas, ex.: $v = v_0 + at$."}
                  className={`${inputCls} h-full min-h-80 resize-none font-mono text-[13px] leading-relaxed`}
                />
              ) : !preview ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    pick(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex h-full min-h-80 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition-all duration-300 ease-fluid ${drag ? "scale-[0.99] border-accent/60 bg-accent/[0.05]" : "border-edge-strong bg-white/[0.015]"}`}
                >
                  <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-edge-strong bg-raised">
                    <ImagePlus className="size-5 text-muted" />
                  </div>
                  <p className="text-[14px] font-medium tracking-tight text-fg">Arraste a foto da questão</p>
                  <p className="mt-1 text-[12.5px] text-faint">JPG, PNG ou WEBP · até {MAX_MB} MB</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button variant="primary" size="sm" icon={<Upload className="size-3.5" />} onClick={() => fileInput.current?.click()}>
                      Selecionar imagem
                    </Button>
                    <Button size="sm" icon={<Camera className="size-3.5" />} onClick={() => cameraInput.current?.click()}>
                      Tirar foto
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col">
                  <div className="relative flex min-h-80 flex-1 items-center justify-center overflow-hidden rounded-xl border border-edge bg-black/30">
                    <img
                      src={preview}
                      alt="Pré-visualização da questão"
                      className="max-h-[420px] max-w-full object-contain transition-transform duration-300 ease-fluid"
                      style={{ transform: `rotate(${rotate}deg)`, maxWidth: rotate % 180 ? "420px" : undefined }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1">
                    <Button size="sm" variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={() => setRotate((r) => (r + 270) % 360)} aria-label="Girar à esquerda" />
                    <Button size="sm" variant="ghost" icon={<RotateCw className="size-3.5" />} onClick={() => setRotate((r) => (r + 90) % 360)} aria-label="Girar à direita" />
                    <span className="min-w-0 flex-1 truncate px-2 font-mono text-[11px] text-faint">{file?.name}</span>
                    <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => { setFile(null); setPreview(null); }}>
                      Remover
                    </Button>
                  </div>
                </div>
              )}
              <input ref={fileInput} type="file" accept={ACCEPT.join(",")} className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
              <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            </div>

            <div className="flex flex-col gap-5">
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Nível de ensino</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(DEPTH_LABELS) as Depth[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setForm({ ...form, depth: d })}
                      className={`rounded-lg border px-2 py-2 text-left transition-all duration-200 ease-fluid ${form.depth === d ? "border-accent/60 bg-accent/[0.07]" : "border-edge hover:border-edge-strong"}`}
                    >
                      <span className={`block text-[12.5px] font-medium tracking-tight ${form.depth === d ? "text-fg" : "text-muted"}`}>{DEPTH_LABELS[d].short}</span>
                      <span className="block text-[11px] text-faint">{DEPTH_LABELS[d].level}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Field label="Disciplina">
                <select className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s} className="bg-raised">
                      {s || "Detectar automaticamente"}
                    </option>
                  ))}
                </select>
              </Field>

              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-muted">Modelo de IA · custo</span>
                <div className="space-y-1">
                  {(Object.keys(QUALITY_INFO) as Quality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => setForm({ ...form, quality: q })}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-all duration-200 ease-fluid ${form.quality === q ? "border-accent/60 bg-accent/[0.07]" : "border-edge hover:border-edge-strong"}`}
                    >
                      <span className={`size-1.5 rounded-full ${form.quality === q ? "bg-accent" : "bg-white/20"}`} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[12.5px] font-medium ${form.quality === q ? "text-fg" : "text-muted"}`}>
                          {QUALITY_INFO[q].label}
                          {q === "balanced" && <span className="ml-1.5 font-mono text-[10px] uppercase tracking-wider text-accent">recomendado</span>}
                        </span>
                        <span className="block truncate font-mono text-[10.5px] text-faint">
                          {presets ? (presets[q].analysis === presets[q].lesson ? presets[q].analysis : `${presets[q].analysis} resolve · ${presets[q].lesson} monta`) : "—"}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-faint">{QUALITY_INFO[q].cost}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Field label="Observações para a IA" hint="Ex.: “o aluno confunde seno e cosseno”.">
                <textarea className={`${inputCls} min-h-16 resize-y`} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Opcional" />
              </Field>

              {error && <p className="rounded-lg border border-bad/25 bg-bad/[0.06] p-3 text-[13px] text-bad">{error}</p>}

              <Button variant="primary" size="lg" className="mt-auto w-full" disabled={!canSubmit} loading={busy} icon={<ScanSearch className="size-4" />} onClick={submit}>
                Analisar questão
              </Button>
            </div>
          </div>
        </section>

        <aside className="animate-rise flex flex-col gap-4" style={{ animationDelay: "120ms" }}>
          <div className="rounded-2xl border border-edge bg-panel p-4">
            <p className="eyebrow mb-2">Status</p>
            <div className="flex items-center gap-2 text-[13px]">
              <span className={`size-1.5 rounded-full ${health?.ai.configured ? "bg-ok shadow-[0_0_8px] shadow-ok/60" : "bg-warn"}`} />
              <span className="text-fg">{health?.ai.configured ? "IA conectada" : health ? "IA não configurada" : "Servidor indisponível"}</span>
            </div>
            {!health?.ai.configured && (
              <p className="mt-2 text-[12px] leading-relaxed text-faint">
                Defina <code className="font-mono text-muted">ANTHROPIC_API_KEY</code> em <code className="font-mono text-muted">server/.env</code>. As aulas de exemplo funcionam sem IA.
              </p>
            )}
            {health?.ai.cache && <p className="mt-2 text-[12px] text-faint">Cache local ativo: questões repetidas não gastam créditos.</p>}
          </div>

          {samples.map((s) => (
            <Link key={s.id} to={`/aulas/${s.id}`} className="group block rounded-2xl border border-edge bg-[#f7f3e8] p-4 transition-all duration-300 ease-fluid hover:-translate-y-0.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#a07a3a]">Exemplo · {s.subject}</p>
              <p className="mt-1 font-hand text-[22px] leading-tight text-[#1f1d1a]">{s.title}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1f1d1a]/70 group-hover:text-[#1f1d1a]">
                Assistir <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}

          {mine.length > 0 && (
            <div className="rounded-2xl border border-edge bg-panel">
              <div className="flex items-center justify-between border-b border-edge px-4 py-3">
                <p className="eyebrow">Recentes</p>
                <Link to="/aulas" className="text-[12px] text-faint transition-colors hover:text-fg">Ver todas</Link>
              </div>
              <ul className="p-1">
                {mine.map((l) => (
                  <li key={l.id}>
                    <Link to={l.status === "ready" ? `/aulas/${l.id}` : `/aulas/${l.id}/preparar`} className="block rounded-lg px-3 py-2 transition-colors hover:bg-white/[0.04]">
                      <span className="block truncate text-[13px] text-fg">{l.title || "Questão sem título"}</span>
                      <span className="font-mono text-[10.5px] text-faint">{l.subject || "—"} · {formatCost(l.usage.costUsd)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <Modal open={Boolean(dup)} onClose={() => setDup(null)} label="Questão já preparada">
        {dup && (
          <div className="p-6">
            <p className="eyebrow">Questão repetida</p>
            <h3 className="mt-1 text-[17px] font-medium tracking-tight">Você já preparou esta questão</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">Abra a aula salva sem gastar créditos — ou prepare de novo (se as configurações forem as mesmas, o cache local também evita custo).</p>
            <ul className="mt-4 space-y-1.5">
              {dup.ready.map((d) => (
                <li key={d.id}>
                  <button
                    onClick={async () => {
                      await api.remove(dup.created.lesson.id).catch(() => {});
                      navigate(`/aulas/${d.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-edge px-3 py-2.5 text-left transition-colors hover:border-edge-strong"
                  >
                    <span className="truncate text-[13.5px] text-fg">{d.title || "Aula salva"}</span>
                    <span className="font-mono text-[11px] text-faint">{new Date(d.updatedAt).toLocaleDateString("pt-BR")}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => proceed(dup.created)}>Preparar de novo</Button>
              <Button
                variant="primary"
                onClick={async () => {
                  await api.remove(dup.created.lesson.id).catch(() => {});
                  navigate(`/aulas/${dup.ready[0].id}`);
                }}
              >
                Abrir aula salva
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
