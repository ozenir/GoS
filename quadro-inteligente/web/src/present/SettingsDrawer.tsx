import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import type { BoardTheme } from "../board/Board";
import { Drawer, Segmented, Toggle } from "../components/ui";
import { COLOR_ROLES, colorVars, THEME_DEFAULTS, type ColorRole, type PresentPrefs } from "../lib/prefs";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="text-[13px] text-muted">{label}</span>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-edge px-5 py-4">
      <p className="eyebrow mb-2">{title}</p>
      {children}
    </section>
  );
}

const THEMES: { value: BoardTheme; label: string; swatch: string }[] = [
  { value: "paper", label: "Papel", swatch: "#f7f3e8" },
  { value: "whiteboard", label: "Branco", swatch: "#fdfdfc" },
  { value: "chalkboard", label: "Lousa", swatch: "#22392f" },
  { value: "graphite", label: "Grafite", swatch: "#111319" },
];

/** Painel de configurações do quadro: tema, tipografia e cores pedagógicas. */
export function SettingsDrawer({ open, onClose, prefs, onChange }: { open: boolean; onClose: () => void; prefs: PresentPrefs; onChange: (p: PresentPrefs) => void }) {
  const set = <K extends keyof PresentPrefs>(k: K, v: PresentPrefs[K]) => onChange({ ...prefs, [k]: v });
  const custom = prefs.colors?.[prefs.theme] ?? {};
  const setColor = (role: ColorRole, value: string | undefined) => {
    const themeColors = { ...custom, [role]: value };
    if (!value) delete themeColors[role];
    onChange({ ...prefs, colors: { ...prefs.colors, [prefs.theme]: themeColors } });
  };
  const defaults = THEME_DEFAULTS[prefs.theme];

  return (
    <Drawer open={open} onClose={onClose} title="Configurações do quadro">
      <Section title="Tema do quadro">
        <div className="grid grid-cols-4 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.value}
              onClick={() => set("theme", t.value)}
              className={`group flex flex-col items-center gap-1.5 rounded-lg border p-2 transition-all duration-200 ease-fluid ${prefs.theme === t.value ? "border-accent/60 bg-accent/[0.06]" : "border-edge hover:border-edge-strong"}`}
            >
              <span className="h-9 w-full rounded-md border border-black/20" style={{ background: t.swatch }} />
              <span className={`text-[11.5px] ${prefs.theme === t.value ? "text-fg" : "text-faint group-hover:text-muted"}`}>{t.label}</span>
            </button>
          ))}
        </div>
        <Row label="Fórmulas">
          <Segmented size="sm" value={prefs.math} onChange={(v) => set("math", v)} options={[{ value: "hand", label: "Manuscritas" }, { value: "classic", label: "Tipográficas" }]} />
        </Row>
        <Row label="Letra">
          <Segmented size="sm" value={prefs.font} onChange={(v) => set("font", v)} options={[{ value: "patrick", label: "Arredondada" }, { value: "kalam", label: "Cursiva" }]} />
        </Row>
      </Section>

      <Section title="Cores pedagógicas">
        <div className="qi-board mb-3 rounded-lg border border-black/20 px-4 py-3 text-[17px]" data-theme={prefs.theme} data-font={prefs.font} style={colorVars(prefs)}>
          <span className="ink-data">m = 2 kg</span>
          <span className="ink-ink"> ⇒ </span>
          <span className="ink-intermediate">a = 5 m/s²</span>
          <span className="ink-ink"> · </span>
          <span className="ink-variable">θ</span>
          <span className="ink-ink"> ⇒ </span>
          <span className="relative isolate px-1">
            <span className="ink-result">F = 10 N</span>
            <span className="qi-hl-marker" />
          </span>
          <span className="ink-red ml-2 text-[0.8em]">← atenção ao sinal</span>
        </div>
        <ul className="space-y-0.5">
          {COLOR_ROLES.map((r) => {
            const value = custom[r.key] ?? defaults[r.key];
            return (
              <li key={r.key} className="flex items-center gap-3 rounded-lg px-1 py-1.5 transition-colors hover:bg-white/[0.03]">
                <label className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-edge-strong" style={{ background: value }}>
                  <input type="color" value={value} onChange={(e) => setColor(r.key, e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={`Cor de ${r.label}`} />
                </label>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-fg">{r.label}</p>
                  <p className="text-[11.5px] text-faint">{r.hint}</p>
                </div>
                <span className="font-mono text-[11px] uppercase text-faint">{value}</span>
                {custom[r.key] && (
                  <button onClick={() => setColor(r.key, undefined)} className="rounded p-1 text-faint transition-colors hover:text-fg" title="Restaurar padrão">
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Apresentação">
        <Row label="Numerar etapas no quadro">
          <Toggle label="Numerar etapas" value={prefs.showStepNumbers} onChange={(v) => set("showStepNumbers", v)} />
        </Row>
        <Row label="Mostrar roteiro (S)">
          <Toggle label="Mostrar roteiro" value={prefs.showScript} onChange={(v) => set("showScript", v)} />
        </Row>
      </Section>

      <Section title="Formato Reels 9:16">
        <Row label="Guias de área segura">
          <Toggle label="Guias de área segura" value={prefs.guides} onChange={(v) => set("guides", v)} />
        </Row>
        <Row label="Cabeçalho da etapa">
          <Toggle label="Cabeçalho da etapa" value={prefs.reelsHeader} onChange={(v) => set("reelsHeader", v)} />
        </Row>
        <input
          value={prefs.signature}
          maxLength={40}
          onChange={(e) => set("signature", e.target.value)}
          placeholder="Assinatura (ex.: @prof.ana)"
          className="mt-2 h-9 w-full rounded-lg border border-edge-strong bg-white/[0.02] px-3 text-[13px] text-fg placeholder:text-faint focus:border-accent/60 focus:outline-none"
        />
      </Section>
    </Drawer>
  );
}
