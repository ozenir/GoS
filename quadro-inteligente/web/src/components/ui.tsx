import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2, X } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-navy font-semibold hover:bg-accent-hover shadow-[0_8px_24px_-12px_rgb(245_179_1/0.7)] disabled:bg-white/15 disabled:text-white/40 disabled:shadow-none",
  secondary: "bg-raised text-fg border border-edge-strong hover:bg-hover hover:border-white/20 disabled:text-faint",
  ghost: "text-muted hover:text-fg hover:bg-white/[0.05] disabled:text-faint",
  danger: "bg-bad/10 text-bad border border-bad/25 hover:bg-bad/15",
  accent: "bg-accent text-navy hover:bg-accent-hover disabled:opacity-40",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading,
  icon,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode }) {
  const sizes = { sm: "h-8 px-2.5 text-[13px] gap-1.5", md: "h-9 px-3.5 text-[13.5px] gap-2", lg: "h-11 px-5 text-sm gap-2" };
  return (
    <button
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-[10px] font-medium tracking-tight transition-all duration-150 ease-fluid active:scale-[0.98] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANTS[variant]} ${sizes[size]} ${className}`}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ label, children, active, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg transition-all duration-150 ease-fluid active:scale-95 focus-visible:outline-1 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30 ${
        active ? "bg-white/[0.08] text-fg" : "text-muted hover:bg-white/[0.05] hover:text-fg"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";
const TONES: Record<Tone, string> = {
  neutral: "text-muted border-edge-strong bg-white/[0.03]",
  accent: "text-accent border-accent/30 bg-accent/[0.08]",
  ok: "text-ok border-ok/25 bg-ok/[0.07]",
  warn: "text-warn border-warn/25 bg-warn/[0.07]",
  bad: "text-bad border-bad/25 bg-bad/[0.07]",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex h-[22px] items-center gap-1 rounded-full border px-2 text-[11px] font-bold tracking-wide ${TONES[tone]}`}>{children}</span>;
}

export function Card({ title, icon, actions, children, className = "", pad = true }: { title?: ReactNode; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`rounded-[18px] border border-edge bg-panel ${className}`}>
      {title && (
        <header className="flex items-center gap-2 border-b border-edge px-4 py-3">
          {icon && <span className="text-faint">{icon}</span>}
          <h2 className="font-display text-[14px] font-bold tracking-tight text-fg">{title}</h2>
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </section>
  );
}

function useDismiss(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, ref]);
}

/** Menu suspenso: fecha ao clicar fora ou com Esc. */
export function Popover({ trigger, children, align = "right" }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false), ref);
  return (
    <div ref={ref} className="relative">
      {trigger(open, () => setOpen((o) => !o))}
      {open && (
        <div className={`glass animate-enter absolute top-full z-50 mt-2 min-w-64 rounded-xl border border-edge-strong p-1 text-fg ${align === "right" ? "right-0" : "left-0"}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Janela modal centralizada. */
export function Modal({ open, onClose, children, width = "max-w-lg", label }: { open: boolean; onClose: () => void; children: ReactNode; width?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="animate-fade fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-label={label} className={`animate-enter relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-edge-strong bg-raised ${width}`}>
        <button onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3 rounded-md p-1.5 text-faint transition-colors hover:bg-white/5 hover:text-fg">
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

/** Painel lateral deslizante. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="animate-fade fixed inset-0 z-[60] bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-label={title} className="animate-sheet absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-edge-strong bg-[#0d0f15]/[0.97] backdrop-blur-xl">
        <header className="flex h-14 items-center justify-between border-b border-edge px-5">
          <h2 className="text-sm font-medium tracking-tight">{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = "md" }: { value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-lg border border-edge bg-white/[0.02] p-0.5" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`inline-flex items-center gap-1.5 rounded-md font-medium tracking-tight transition-all duration-200 ease-fluid ${size === "sm" ? "h-7 px-2.5 text-[12px]" : "h-8 px-3 text-[13px]"} ${
            value === o.value ? "bg-raised text-fg shadow-[inset_0_0_0_1px_rgb(245_179_1/0.35)]" : "text-faint hover:text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      aria-label={label}
      onClick={() => onChange(!value)}
      className={`relative h-[18px] w-8 shrink-0 rounded-full border transition-colors duration-200 ease-fluid ${value ? "border-accent/50 bg-accent/80" : "border-edge-strong bg-white/[0.06]"}`}
    >
      <span className={`absolute left-0 top-[2px] size-3 rounded-full bg-white transition-transform duration-200 ease-fluid ${value ? "translate-x-[15px]" : "translate-x-[2px]"}`} />
    </button>
  );
}

export function Spinner({ className = "size-5" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12.5px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[11.5px] text-faint">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "block w-full rounded-lg border border-edge-strong bg-white/[0.02] px-3 py-2 text-[13.5px] text-fg placeholder:text-faint transition-colors duration-150 focus:border-accent/60 focus:bg-white/[0.04] focus:outline-none";
