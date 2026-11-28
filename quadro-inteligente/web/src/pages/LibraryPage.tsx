import type { LessonSummary } from "@qi/shared";
import { Check, Pencil, Play, Plus, Trash2, Wand2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBox, formatCost } from "../components/JobProgress";
import { Badge, Button, Spinner } from "../components/ui";
import { api } from "../lib/api";

const STATUS: Record<LessonSummary["status"], { label: string; tone: "neutral" | "accent" | "ok" | "warn" | "bad" }> = {
  uploaded: { label: "Aguardando", tone: "neutral" },
  analyzing: { label: "Analisando", tone: "accent" },
  analyzed: { label: "Revisar", tone: "warn" },
  generating: { label: "Gerando", tone: "accent" },
  ready: { label: "Pronta", tone: "ok" },
  error: { label: "Erro", tone: "bad" },
};

function Row({ l, onChanged }: { l: LessonSummary; onChanged: () => void }) {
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
      <div className="size-11 shrink-0 overflow-hidden rounded-lg border border-edge bg-[#f7f3e8]">
        {l.hasImage && <img src={api.imageUrl(l.id)} alt="" className="h-full w-full object-cover object-top" loading="lazy" />}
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
          {[l.subject, l.level].filter(Boolean).join(" · ") || "—"} · {l.stepCount ? `${l.stepCount} etapas · ` : ""}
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
            <button onClick={() => setEditing(true)} className="rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-white/5 hover:text-fg group-hover:opacity-100" title="Renomear">
              <Pencil className="size-3.5" />
            </button>
            <button onClick={remove} className="rounded-md p-1.5 text-faint opacity-0 transition-all hover:bg-bad/10 hover:text-bad group-hover:opacity-100" title="Excluir">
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

export function LibraryPage() {
  const [items, setItems] = useState<LessonSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState("");
  const load = () => api.list().then(setItems).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api.health().then((h) => setStorage(h.storage)).catch(() => {});
  }, []);
  const total = (items ?? []).reduce((s, l) => s + l.usage.costUsd, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Biblioteca</p>
          <h1 className="text-[30px] font-extrabold tracking-[-0.03em] text-white">Aulas <span className="text-accent">salvas</span></h1>
          <p className="mt-1 font-mono text-[11.5px] text-faint">
            {storage ? `Arquivos locais em ${storage}` : "Arquivos locais no servidor"} · gasto total {formatCost(total)}
          </p>
        </div>
        <Link to="/"><Button variant="primary" icon={<Plus className="size-4" />}>Nova aula</Button></Link>
      </div>
      {error && <ErrorBox message={error} />}
      {!items ? (
        <div className="flex justify-center p-16 text-faint"><Spinner /></div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-edge-strong p-16 text-center text-[13px] text-faint">Nenhuma aula ainda.</div>
      ) : (
        <ul className="animate-rise overflow-hidden rounded-2xl border border-edge bg-panel">
          {items.map((l) => <Row key={l.id} l={l} onChanged={load} />)}
        </ul>
      )}
    </div>
  );
}
