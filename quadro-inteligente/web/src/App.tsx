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

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect x="1.5" y="3" width="21" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5.5 13c2-4.4 3.6-4.4 5 0s3 4.4 5 0" fill="none" stroke="var(--color-accent)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M8.5 21.5h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="text-[14px] font-semibold tracking-[-0.02em] text-fg">Quadro Inteligente</span>
    </span>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(false);
  const [prefs, setPrefs] = usePresentPrefs();
  const link = ({ isActive }: { isActive: boolean }) =>
    `inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium tracking-tight transition-all duration-150 ease-fluid ${isActive ? "bg-white/[0.07] text-fg" : "text-faint hover:text-fg"}`;
  return (
    <div className="min-h-full">
      <header className="glass sticky top-0 z-30 border-b border-edge">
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
