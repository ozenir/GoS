import type { CSSProperties } from "react";
import type { BoardTheme, HandFont, MathStyle } from "../board/Board";
import { usePref } from "./storage";

/** Papéis pedagógicos com cor personalizável. */
export const COLOR_ROLES = [
  { key: "data", label: "Dados", hint: "valores fornecidos" },
  { key: "intermediate", label: "Intermediários", hint: "resultados parciais" },
  { key: "variable", label: "Variáveis", hint: "incógnitas e grandezas" },
  { key: "result", label: "Resultados", hint: "respostas e conclusões" },
  { key: "red", label: "Anotações", hint: "setas, alertas, sinais" },
  { key: "highlight", label: "Marca-texto", hint: "fundo dos destaques" },
] as const;
export type ColorRole = (typeof COLOR_ROLES)[number]["key"];

/** Cores padrão por tema (usadas como referência no seletor). */
export const THEME_DEFAULTS: Record<BoardTheme, Record<ColorRole, string>> = {
  paper: { data: "#2f6fe0", intermediate: "#2e8b57", variable: "#e39a2d", result: "#c8372d", red: "#c8372d", highlight: "#f6cfc2" },
  whiteboard: { data: "#2f6fe0", intermediate: "#2e8b57", variable: "#e39a2d", result: "#c8372d", red: "#c8372d", highlight: "#f6cfc2" },
  chalkboard: { data: "#8ab8ff", intermediate: "#a8e6b4", variable: "#ffd27f", result: "#ff9a8f", red: "#ff9a8f", highlight: "#6b6a3f" },
  graphite: { data: "#8fb6ff", intermediate: "#7fe0a8", variable: "#ffc574", result: "#ff8a80", red: "#ff8a80", highlight: "#4a2a2c" },
};

export interface PresentPrefs {
  theme: BoardTheme;
  math: MathStyle;
  font: HandFont;
  showStepNumbers: boolean;
  showScript: boolean;
  guides: boolean;
  signature: string;
  reelsHeader: boolean;
  /** Cores personalizadas por tema (vazio = padrão do tema). */
  colors: Partial<Record<BoardTheme, Partial<Record<ColorRole, string>>>>;
}

export const DEFAULT_PREFS: PresentPrefs = {
  theme: "paper",
  math: "hand",
  font: "patrick",
  showStepNumbers: false,
  showScript: true,
  guides: false,
  signature: "",
  reelsHeader: true,
  colors: {},
};

export function usePresentPrefs() {
  return usePref<PresentPrefs>("present", DEFAULT_PREFS);
}

/** Variáveis CSS com as cores personalizadas do tema atual. */
export function colorVars(prefs: PresentPrefs): CSSProperties {
  const custom = prefs.colors?.[prefs.theme] ?? {};
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(custom)) {
    if (!v) continue;
    if (k === "highlight") {
      vars["--ink-highlight"] = v;
      vars["--ink-highlight-soft"] = `${v}cc`;
    } else vars[`--ink-${k}`] = v;
  }
  return vars as CSSProperties;
}
