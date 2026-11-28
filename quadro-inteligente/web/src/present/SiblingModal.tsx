import type { Depth, Grade, Quality, SiblingProblem } from "@qi/shared";
import { Eye, Lightbulb, Shuffle, Wand2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScriptText } from "../components/ScriptText";
import { Button, Modal } from "../components/ui";
import { api } from "../lib/api";

/** "Problema irmão": mesma ideia, novos parâmetros — com atalho para preparar a aula dele. */
export function SiblingModal({ open, onClose, problem, subject, grade, depth, quality, aiReady }: { open: boolean; onClose: () => void; problem: SiblingProblem; subject: string; grade: Grade; depth: Depth; quality: Quality; aiReady: boolean }) {
  const navigate = useNavigate();
  const [hint, setHint] = useState(false);
  const [answer, setAnswer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prepare = async () => {
    setBusy(true);
    setError(null);
    try {
      const text = [problem.statement, problem.data.length ? `Dados: ${problem.data.join("; ")}` : ""].filter(Boolean).join("\n\n");
      const { lesson } = await api.createText({ text, subject, grade, depth, quality, teacherNotes: "" });
      navigate(`/aulas/${lesson.id}/preparar`, { state: { autostart: true } });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} label="Problema irmão" width="max-w-xl">
      <div className="p-6">
        <p className="eyebrow flex items-center gap-1.5">
          <Shuffle className="size-3" /> Problema irmão
        </p>
        <h3 className="mt-1 text-lg font-medium tracking-tight">Mesmo conceito, novos parâmetros</h3>
        <p className="mt-4 text-[14.5px] leading-relaxed text-fg">
          <ScriptText text={problem.statement} />
        </p>
        {problem.data.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {problem.data.map((d, i) => (
              <li key={i} className="rounded-md border border-edge bg-white/[0.03] px-2 py-1 font-mono text-[12px] text-muted">
                <ScriptText text={d} />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 space-y-2">
          <button onClick={() => setHint((h) => !h)} className="flex w-full items-start gap-2 rounded-lg border border-edge px-3 py-2.5 text-left text-[13px] transition-colors hover:border-edge-strong">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-warn" />
            {hint ? <span className="text-muted"><ScriptText text={problem.hint} /></span> : <span className="text-faint">Mostrar dica</span>}
          </button>
          <button onClick={() => setAnswer((a) => !a)} className="flex w-full items-start gap-2 rounded-lg border border-edge px-3 py-2.5 text-left text-[13px] transition-colors hover:border-edge-strong">
            <Eye className="mt-0.5 size-4 shrink-0 text-ok" />
            {answer ? <span className="text-muted"><ScriptText text={problem.answer} /></span> : <span className="text-faint">Mostrar resposta (gabarito)</span>}
          </button>
        </div>
        {error && <p className="mt-3 text-[13px] text-bad">{error}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          {!aiReady && <span className="mr-auto text-[12px] text-faint">Configure o preparo de aulas para gerar a aula deste problema.</span>}
          <Button variant="ghost" onClick={onClose}>Fechar</Button>
          <Button variant="primary" icon={<Wand2 className="size-4" />} loading={busy} disabled={!aiReady} onClick={prepare}>
            Preparar aula deste problema
          </Button>
        </div>
      </div>
    </Modal>
  );
}
