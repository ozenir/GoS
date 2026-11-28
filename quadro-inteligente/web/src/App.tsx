import { Library, Plus, Settings2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { IconButton } from "./components/ui";
import { usePresentPrefs } from "./lib/prefs";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { MaterialPage } from "./pages/MaterialPage";
import { PrepPage } from "./pages/PrepPage";
import { PresentPage } from "./pages/PresentPage";
import { PrintPage } from "./pages/PrintPage";
import { SettingsDrawer } from "./present/SettingsDrawer";

/** Marca Elementar (mesmo símbolo do Instituto). */
export function ElementarMark({ className = "h-8 w-[28px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 92 104" className={className} aria-hidden>
      <defs>
        <linearGradient id="elA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#63C0FF" /><stop offset="1" stopColor="#2D86EE" /></linearGradient>
        <linearGradient id="elB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2557C9" /><stop offset="1" stopColor="#3DA2F4" /></linearGradient>
      </defs>
      <polygon points="8.0,30.0 26.2,19.5 26.2,69.5 8.0,80.0" fill="url(#elB)" />
      <polygon points="8.0,56.0 14.1,52.5 14.1,63.5 8.0,67.0" fill="#D4E9FF" />
      <polygon points="8.0,30.0 49.6,54.0 67.8,43.5 26.2,19.5" fill="url(#elA)" />
      <polygon points="26.2,63.5 47.8,76.0 64.3,66.5 42.6,54.0" fill="#45AFFF" />
      <polygon points="8.0,80.0 32.2,94.0 50.4,83.5 26.2,69.5" fill="url(#elA)" />
      <polygon points="32.2,94.0 47.8,103.0 66.0,92.5 50.4,83.5" fill="#F5B301" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <ElementarMark />
      <span className="leading-none">
        <span className="block font-display text-[17px] font-extrabold tracking-[0.06em] text-white">ELEMENTAR</span>
        <span className="mt-1 block text-[9.5px] font-semibold uppercase tracking-[0.16em] text-faint">Quadro de aulas</span>
      </span>
    </span>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(false);
  const [prefs, setPrefs] = usePresentPrefs();
  const link = ({ isActive }: { isActive: boolean }) =>
    `inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium tracking-tight transition-all duration-150 ease-fluid ${isActive ? "bg-accent/[0.12] text-accent" : "text-muted hover:text-fg"}`;
  return (
    <div className="min-h-full">
      <header className="glass grid-paper sticky top-0 z-30 border-b border-edge">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <NavLink to="/" aria-label="Início" className="text-fg">
            <Logo />
          </NavLink>
          <nav className="ml-auto flex items-center gap-1">
            <NavLink to="/" end className={link}>
              <Plus className="size-3.5" /> <span className="hidden sm:inline">Nova aula</span>
            </NavLink>
            <NavLink to="/aulas" end className={link}>
              <Library className="size-3.5" /> <span className="hidden sm:inline">Biblioteca</span>
            </NavLink>
            <IconButton label="Configurações do quadro" onClick={() => setSettings(true)} className="size-8">
              <Settings2 className="size-4" />
            </IconButton>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <SettingsDrawer open={settings} onClose={() => setSettings(false)} prefs={prefs} onChange={setPrefs} />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Shell><HomePage /></Shell>} />
      <Route path="/aulas" element={<Shell><LibraryPage /></Shell>} />
      <Route path="/aulas/:id/preparar" element={<Shell><PrepPage /></Shell>} />
      <Route path="/aulas/:id" element={<PresentPage />} />
      <Route path="/aulas/:id/imprimir" element={<PrintPage />} />
      <Route path="/aulas/:id/material" element={<MaterialPage />} />
      <Route path="*" element={<Shell><div className="p-10 text-center text-faint">Página não encontrada.</div></Shell>} />
    </Routes>
  );
}
