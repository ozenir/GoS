import {
  OTHER_SUBJECT,
  ROLE_LABELS,
  SUBJECTS,
  SUBJECT_COLOR,
  areasOf,
  findUnit,
  subjectFolder,
  subjectSlug,
  type Area,
  type LessonRole,
  type LessonSummary,
  type Unit,
} from "@qi/shared";
import { BookOpen, Check, ChevronRight, Folder, FolderInput, FolderOpen, Library, NotebookPen, Pencil, Play, Plus, Search, Trash2, Wand2, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ErrorBox, formatCost } from "../components/JobProgress";
import { Badge, Button, Field, inputCls, Modal, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { LessonIcon } from "../components/LessonIcon";

const STATUS: Record<LessonSummary["status"], { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  uploaded: { label: "Aguardando", tone: "neutral" },
  analyzing: { label: "Analisando", tone: "accent" },
  analyzed: { label: "Revisar", tone: "warn" },
  generating: { label: "Gerando", tone: "accent" },
  ready: { label: "Pronta", tone: "ok" },
  error: { label: "Erro", tone: "bad" },
};

const colorOf = (folder: string) => SUBJECT_COLOR[folder] ?? "#8A8F9C";
const sortLessons = (a: LessonSummary, b: LessonSummary) => b.updatedAt.localeCompare(a.updatedAt);
/** Aulas do sistema primeiro (na ordem do currículo, que é a da API), depois as do professor, mais recentes antes. */
const sortShelf = (list: LessonSummary[]) => [...list].sort((a, b) => Number(b.sample) - Number(a.sample) || (a.sample ? 0 : sortLessons(a, b)));
/** Caminho da aula na biblioteca, para a busca ("Física › Gravitação · Aula de exercícios"). */
function pathOf(l: LessonSummary) {
  const folder = subjectFolder(l.subject);
  const u = l.unit ? findUnit(folder, l.unit) : null;
  return u ? `${folder} › ${u.unit.name}${l.role ? ` · ${ROLE_LABELS[l.role]}` : ""}` : folder;
}
/** Parâmetros de "Nova aula" a partir de uma pasta (disciplina, fundamento e tipo). */
function newHref(folder: string | null, unit?: string, role?: LessonRole) {
  const sp = new URLSearchParams();
  if (folder && folder !== OTHER_SUBJECT) sp.set("disciplina", folder);
  if (unit) sp.set("fundamento", unit);
  if (role === "exercises") sp.set("tipo", "exercicios");
  const q = sp.toString();
  return q ? `/?${q}` : "/";
}

function MoveModal({ lesson, onClose, onMoved }: { lesson: LessonSummary | null; onClose: () => void; onMoved: () => void }) {
  const [subject, setSubject] = useState("");
  const [unit, setUnit] = useState("");
  const [role, setRole] = useState<LessonRole>("lesson");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!lesson) return;
    const f = subjectFolder(lesson.subject);
    setSubject(f === OTHER_SUBJECT ? lesson.subject : f);
    setUnit(lesson.unit);
    setRole(lesson.role || "lesson");
  }, [lesson]);
  const areas = areasOf(subject);
  const validUnit = areas.length && unit && findUnit(subject, unit) ? unit : "";
  const save = async () => {
    if (!lesson) return;
    setBusy(true);
    await api.patch(lesson.id, { subject: subject.trim(), unit: validUnit, role: validUnit ? role : "" }).catch(() => {});
    setBusy(false);
    onMoved();
    onClose();
  };
  return (
    <Modal open={Boolean(lesson)} onClose={onClose} label="Mover aula">
      {lesson && (
        <div className="p-6">
          <p className="eyebrow">Mover aula</p>
          <h3 className="mt-1 truncate pr-8 text-[17px] font-medium tracking-tight">{lesson.title || "Questão sem título"}</h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Disciplina">
              <select className={inputCls} value={(SUBJECTS as readonly string[]).includes(subject) ? subject : ""} onChange={(e) => setSubject(e.target.value)}>
                <option value="" className="bg-raised">{OTHER_SUBJECT}</option>
                {SUBJECTS.map((s) => <option key={s} value={s} className="bg-raised">{s}</option>)}
              </select>
            </Field>
            {areas.length > 0 && (
              <Field label="Fundamento">
                <select className={inputCls} value={validUnit} onChange={(e) => setUnit(e.target.value)}>
                  <option value="" className="bg-raised">Aula avulsa</option>
                  {areas.map((a) => (
                    <optgroup key={a.slug} label={a.name} className="bg-raised">
                      {a.units.map((u) => <option key={u.slug} value={u.slug} className="bg-raised">{u.name}</option>)}
                    </optgroup>
                  ))}
                </select>
              </Field>
            )}
            {validUnit && (
              <Field label="Tipo">
                <select className={inputCls} value={role || "lesson"} onChange={(e) => setRole(e.target.value as LessonRole)}>
                  {(Object.keys(ROLE_LABELS) as (keyof typeof ROLE_LABELS)[]).map((r) => <option key={r} value={r} className="bg-raised">{ROLE_LABELS[r]}</option>)}
                </select>
              </Field>
            )}
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button variant="primary" loading={busy} icon={<FolderInput className="size-4" />} onClick={save}>Mover</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Row({ l, onChanged, onMove, showPath }: { l: LessonSummary; onChanged: () => void; onMove: (l: LessonSummary) => void; showPath?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(l.title);
  const st = STATUS[l.status];
  const href = l.status === "ready" ? `/aulas/${l.id}` : `/aulas/${l.id}/preparar`;
  const save = async () => {
    setEditing(false);
    if (title.trim() && title.trim() !== l.title) {
      await api.patch(l.id, { title: title.trim() }).catch(() => {});
      onChanged();
    } else setTitle(l.title);
  };
  const remove = async () => {
    if (!confirm(`Excluir “${l.title || "sem título"}”? O arquivo da aula será apagado do disco.`)) return;
    await api.remove(l.id).catch(() => {});
    onChanged();
  };
  return (
    <li className="group flex items-center gap-4 border-b border-edge px-4 py-3 transition-colors last:border-0 hover:bg-white/[0.02]">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-edge bg-[#f7f3e8]" title={l.icon === "questoes" ? "Lista de questões" : undefined}>
        {l.hasImage ? (
          <img src={api.imageUrl(l.id)} alt="" className="h-full w-full object-cover object-top" loading="lazy" />
        ) : (
          l.icon && <LessonIcon name={l.icon} className="absolute inset-[3px] top-[5px]" />
        )}
        <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: colorOf(subjectFolder(l.subject)) }} />
      </div>
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") { setTitle(l.title); setEditing(false); }
              }}
              className="h-7 w-full max-w-md rounded-md border border-accent/50 bg-white/[0.04] px-2 text-[13.5px] text-fg focus:outline-none"
            />
            <button onClick={save} className="rounded p-1 text-ok" aria-label="Salvar"><Check className="size-4" /></button>
            <button onClick={() => { setTitle(l.title); setEditing(false); }} className="rounded p-1 text-faint" aria-label="Cancelar"><X className="size-4" /></button>
          </div>
        ) : (
          <Link to={href} className="block truncate text-[13.5px] font-medium tracking-tight text-fg hover:text-white">
            {l.title || "Questão sem título"}
          </Link>
        )}
        <p className="mt-0.5 truncate font-mono text-[11px] text-faint">
          {showPath ? pathOf(l) : l.topic || l.subject || "—"} · {l.stepCount ? `${l.stepCount} etapas · ` : ""}
          {new Date(l.updatedAt).toLocaleDateString("pt-BR")}
        </p>
      </div>
      <span className="hidden sm:block">
        <Badge tone={st.tone}>{st.label}</Badge>
      </span>
      <span className="hidden w-24 text-right font-mono text-[11px] text-faint md:block" title={`${l.usage.calls} chamada(s) · ${l.usage.cacheHits} do cache`}>
        {l.sample ? "modelo" : formatCost(l.usage.costUsd)}
      </span>
      <div className="flex items-center gap-0.5">
        {!l.sample && (
          <>
            <button onClick={() => onMove(l)} className="rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-white/5 hover:text-fg focus:opacity-100 group-hover:opacity-100" title="Mover para outra pasta">
              <FolderInput className="size-3.5" />
            </button>
            <button onClick={() => setEditing(true)} className="rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-white/5 hover:text-fg focus:opacity-100 group-hover:opacity-100" title="Renomear">
              <Pencil className="size-3.5" />
            </button>
            <button onClick={remove} className="rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-bad/10 hover:text-bad focus:opacity-100 group-hover:opacity-100" title="Excluir">
              <Trash2 className="size-3.5" />
            </button>
          </>
        )}
        <Link to={href} className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-md border border-edge-strong px-2.5 text-[12px] font-medium text-muted transition-all duration-150 hover:border-white/25 hover:text-fg">
          {l.status === "ready" ? <><Play className="size-3" />Apresentar</> : <><Wand2 className="size-3" />Continuar</>}
        </Link>
      </div>
    </li>
  );
}

function FolderCard({ to, name, detail, count, color, chips, muted }: { to: string; name: string; detail: string; count: number; color: string; chips?: string[]; muted?: boolean }) {
  const Icon = count ? FolderOpen : Folder;
  return (
    <li>
      <Link
        to={to}
        className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-edge bg-panel p-4 transition-all duration-200 ease-fluid hover:-translate-y-0.5 hover:border-edge-strong ${muted && !count ? "opacity-60 hover:opacity-100" : ""}`}
      >
        <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: color }} />
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 size-5 shrink-0" style={{ color }} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14.5px] font-semibold tracking-tight text-fg">{name}</p>
            <p className="truncate text-[11.5px] text-faint">{detail}</p>
          </div>
          <span className="font-mono text-[12px] tabular-nums text-muted">{count}</span>
        </div>
        {chips && chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {chips.map((c) => <span key={c} className="rounded-full border border-edge px-2 py-px font-mono text-[10px] text-faint">{c}</span>)}
          </div>
        )}
        <ChevronRight className="absolute bottom-3 right-3 size-4 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
      </Link>
    </li>
  );
}

function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="mb-2 flex flex-wrap items-center gap-1 text-[12px] text-faint" aria-label="Caminho">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3" />}
          {it.to ? <Link to={it.to} className="transition-colors hover:text-fg">{it.label}</Link> : <span className="text-muted">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/** Fundamento na pasta da disciplina: número na ordem do currículo e o que já existe (aula, exercícios). */
function UnitCard({ folder, unit, n, lessons }: { folder: string; unit: Unit; n: number; lessons: LessonSummary[] }) {
  const has = (r: LessonRole) => lessons.some((l) => l.role === r);
  const empty = lessons.length === 0;
  const color = colorOf(folder);
  return (
    <li>
      <Link
        to={`/aulas?disciplina=${subjectSlug(folder)}&fundamento=${unit.slug}`}
        className={`group relative flex h-full items-start gap-3 overflow-hidden rounded-2xl border border-edge bg-panel p-4 transition-all duration-200 ease-fluid hover:-translate-y-0.5 hover:border-edge-strong ${empty ? "opacity-60 hover:opacity-100" : ""}`}
      >
        <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: empty ? "transparent" : color }} />
        <span className="mt-px font-mono text-[12px] tabular-nums text-faint">{String(n).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug tracking-tight text-fg">{unit.name}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {empty ? (
              <span className="rounded-full border border-dashed border-edge-strong px-2 py-px text-[10.5px] text-faint">em preparação</span>
            ) : (
              (["lesson", "exercises"] as const).map((r) => (
                <span key={r} className={`flex items-center gap-1 rounded-full border px-2 py-px text-[10.5px] ${has(r) ? "border-edge-strong text-muted" : "border-dashed border-edge text-faint"}`}>
                  {r === "lesson" ? <BookOpen className="size-3" /> : <NotebookPen className="size-3" />}
                  {ROLE_LABELS[r]}
                </span>
              ))
            )}
          </div>
        </div>
        <ChevronRight className="mt-0.5 size-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
      </Link>
    </li>
  );
}

/** Dentro do fundamento: a aula ou a aula de exercícios (ou o convite para prepará-la). */
function RoleCard({ folder, unit, role, lesson }: { folder: string; unit: Unit; role: Exclude<LessonRole, "">; lesson: LessonSummary | undefined }) {
  const Icon = role === "lesson" ? BookOpen : NotebookPen;
  const color = colorOf(folder);
  const ready = lesson?.status === "ready";
  const href = lesson ? (ready ? `/aulas/${lesson.id}` : `/aulas/${lesson.id}/preparar`) : newHref(folder, unit.slug, role);
  return (
    <Link
      to={href}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-panel p-5 transition-all duration-200 ease-fluid hover:-translate-y-0.5 ${lesson ? "border-edge hover:border-edge-strong" : "border-dashed border-edge-strong opacity-80 hover:opacity-100"}`}
    >
      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: lesson ? color : "transparent" }} />
      <div className="flex items-start gap-4">
        <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-edge bg-[#f7f3e8]">
          {lesson?.icon ? <LessonIcon name={lesson.icon} className="absolute inset-[4px] top-[6px]" /> : <Icon className="size-7 text-[#8a8f9c]" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="eyebrow flex items-center gap-1.5"><Icon className="size-3.5" />{ROLE_LABELS[role]}</p>
          <p className="mt-1 text-[16px] font-semibold leading-snug tracking-tight text-fg">{lesson ? lesson.title : "Em preparação"}</p>
          <p className="mt-1 text-[12px] text-faint">
            {lesson
              ? `${lesson.stepCount} etapas${lesson.sample ? " · aula do sistema" : ""}`
              : role === "lesson" ? `Ainda não há aula de ${unit.name}.` : `Ainda não há questões resolvidas de ${unit.name}.`}
          </p>
        </div>
      </div>
      <span className="mt-4 inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-edge-strong px-3 text-[12.5px] font-medium text-muted transition-colors group-hover:border-white/25 group-hover:text-fg">
        {lesson ? (ready ? <><Play className="size-3.5" />Apresentar</> : <><Wand2 className="size-3.5" />Continuar</>) : <><Plus className="size-3.5" />Preparar com IA</>}
      </span>
    </Link>
  );
}

export function LibraryPage() {
  const [items, setItems] = useState<LessonSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState("");
  const [query, setQuery] = useState("");
  const [moving, setMoving] = useState<LessonSummary | null>(null);
  const [params] = useSearchParams();
  const load = () => api.list().then(setItems).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api.health().then((h) => setStorage(h.storage)).catch(() => {});
  }, []);

  const all = items ?? [];
  const total = all.reduce((s, l) => s + l.usage.costUsd, 0);

  // Pastas: disciplina → (fundamento →) aulas
  const bySubject = useMemo(() => {
    const t = new Map<string, LessonSummary[]>();
    for (const l of all) {
      const f = subjectFolder(l.subject);
      if (!t.has(f)) t.set(f, []);
      t.get(f)!.push(l);
    }
    return t;
  }, [all]);
  const folders = [...SUBJECTS, ...(bySubject.has(OTHER_SUBJECT) ? [OTHER_SUBJECT] : [])];
  const inFolder = (f: string) => bySubject.get(f) ?? [];
  const inUnit = (f: string, u: string) => inFolder(f).filter((l) => l.unit === u);

  const folder = folders.find((f) => subjectSlug(f) === params.get("disciplina")) ?? null;
  const areas: Area[] = folder ? areasOf(folder) : [];
  const found = folder && areas.length ? findUnit(folder, params.get("fundamento") ?? "") : null;
  const q = query.trim().toLowerCase();
  const results = q ? all.filter((l) => [l.title, l.topic, l.subject, pathOf(l)].some((s) => s.toLowerCase().includes(q))).sort(sortLessons) : [];

  const crumbs: { label: string; to?: string }[] = [{ label: "Aulas salvas", to: folder ? "/aulas" : undefined }];
  if (folder) crumbs.push({ label: folder, to: found ? `/aulas?disciplina=${subjectSlug(folder)}` : undefined });
  if (found) crumbs.push({ label: found.area.name, to: `/aulas?disciplina=${subjectSlug(folder!)}#${found.area.slug}` }, { label: found.unit.name });

  const list = (ls: LessonSummary[], showPath = false) => (
    <ul className="animate-rise overflow-hidden rounded-2xl border border-edge bg-panel">
      {ls.map((l) => <Row key={l.id} l={l} onChanged={load} onMove={setMoving} showPath={showPath} />)}
    </ul>
  );

  let body: ReactNode;
  if (!items) body = <div className="flex justify-center p-16 text-faint"><Spinner /></div>;
  else if (q) {
    body = results.length ? list(results, true) : (
      <div className="rounded-2xl border border-dashed border-edge-strong p-12 text-center text-[13px] text-faint">Nenhuma aula encontrada para “{query}”.</div>
    );
  } else if (!folder) {
    body = (
      <ul className="animate-rise grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {folders.map((f) => {
          const n = inFolder(f).length;
          const units = areasOf(f).flatMap((a) => a.units);
          const covered = units.filter((u) => inUnit(f, u.slug).length > 0).length;
          const chips = units.length ? areasOf(f).map((a) => `${a.name} · ${covered}/${units.length} fundamentos`) : [];
          return <FolderCard key={f} to={`/aulas?disciplina=${subjectSlug(f)}`} name={f} detail={n ? `${n} aula${n > 1 ? "s" : ""}` : "Pasta vazia"} count={n} color={colorOf(f)} chips={chips} muted />;
        })}
      </ul>
    );
  } else if (found) {
    // Fundamento: a aula e a aula de exercícios; outras aulas do professor no mesmo fundamento logo abaixo
    const here = sortShelf(inUnit(folder, found.unit.slug));
    const main = (r: Exclude<LessonRole, "">) => here.find((l) => l.role === r && l.status === "ready") ?? here.find((l) => l.role === r);
    const shown = new Set([main("lesson")?.id, main("exercises")?.id]);
    const others = here.filter((l) => !shown.has(l.id));
    body = (
      <div className="animate-rise space-y-6">
        <div className="grid gap-3 md:grid-cols-2">
          <RoleCard folder={folder} unit={found.unit} role="lesson" lesson={main("lesson")} />
          <RoleCard folder={folder} unit={found.unit} role="exercises" lesson={main("exercises")} />
        </div>
        {others.length > 0 && (
          <section>
            <h2 className="eyebrow mb-2">Outras aulas de {found.unit.name}</h2>
            {list(others)}
          </section>
        )}
      </div>
    );
  } else if (areas.length) {
    // Disciplina organizada por fundamento: uma seção por área, fundamentos na ordem do currículo
    const loose = sortShelf(inFolder(folder).filter((l) => !l.unit || !findUnit(folder, l.unit)));
    body = (
      <div className="animate-rise space-y-8">
        {areas.map((a) => (
          <section key={a.slug} id={a.slug}>
            <h2 className="mb-3 flex items-baseline gap-2 text-[18px] font-bold tracking-tight text-fg">
              {a.name}
              <span className="font-mono text-[11.5px] font-normal text-faint">{a.units.filter((u) => inUnit(folder, u.slug).length).length}/{a.units.length} fundamentos com aula</span>
            </h2>
            <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {a.units.map((u, i) => <UnitCard key={u.slug} folder={folder} unit={u} n={i + 1} lessons={inUnit(folder, u.slug)} />)}
            </ul>
          </section>
        ))}
        {loose.length > 0 && (
          <section>
            <h2 className="mb-1 text-[18px] font-bold tracking-tight text-fg">Aulas avulsas</h2>
            <p className="mb-3 text-[12px] text-faint">Sem fundamento definido. Use <FolderInput className="inline size-3.5" /> para colocá-las num fundamento.</p>
            {list(loose)}
          </section>
        )}
      </div>
    );
  } else {
    const ls = sortShelf(inFolder(folder));
    body = ls.length ? list(ls) : (
      <div className="rounded-2xl border border-dashed border-edge-strong p-12 text-center">
        <p className="text-[13px] text-faint">Nenhuma aula de {folder} ainda.</p>
        <Link to={newHref(folder)} className="mt-3 inline-block"><Button size="sm" icon={<Plus className="size-3.5" />}>Preparar uma aula aqui</Button></Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Crumbs items={crumbs} />
          <h1 className="flex items-center gap-2.5 text-[30px] font-extrabold tracking-[-0.03em] text-white">
            {folder ? (
              <>
                <span className="inline-block size-3 shrink-0 rounded-full" style={{ background: colorOf(folder) }} />
                {found ? <span>{found.unit.name}</span> : folder}
              </>
            ) : (
              <>Aulas <span className="text-accent">salvas</span></>
            )}
          </h1>
          <p className="mt-1 font-mono text-[11.5px] text-faint">
            {storage ? `Arquivos locais em ${storage}` : "Arquivos locais no servidor"} · {all.length} aula{all.length === 1 ? "" : "s"} · gasto total {formatCost(total)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar aulas" className={`${inputCls} h-9 w-48 pl-8`} />
          </label>
          <Link to={newHref(folder, found?.unit.slug)}><Button variant="primary" icon={<Plus className="size-4" />}>Nova aula</Button></Link>
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      {body}
      {items && !q && !folder && all.length === 0 && (
        <p className="mt-6 flex items-center justify-center gap-2 text-[13px] text-faint"><Library className="size-4" /> Nenhuma aula ainda.</p>
      )}
      <MoveModal lesson={moving} onClose={() => setMoving(null)} onMoved={load} />
    </div>
  );
}
