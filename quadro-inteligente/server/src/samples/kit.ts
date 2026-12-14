/**
 * Atalhos para escrever aulas à mão (aulas modelo do sistema), no mesmo
 * vocabulário que a IA usa. Cada função devolve um elemento do quadro.
 */
import type { BoardEl, Ink, LeafEl, ScratchpadInput, Shape, Step } from "@qi/shared";

type Size = "sm" | "md" | "lg" | "xl";
type Variant = "title" | "subtitle" | "body" | "note" | "label";
type Connector = "none" | "implies" | "equals" | "therefore" | "equivalent";
type Anchor = "center" | "left" | "right" | "above" | "below";
type Arrow = "none" | "end" | "start" | "both";
type P = [number, number];

/** Lacuna para o aluno completar: uma linha em branco (o □ parecia caractere quebrado). */
export const BLANK = "______";

export const T = (id: string, content: string, variant: Variant = "body", ink: Ink = "ink"): LeafEl => ({ id, type: "text", variant, content, ink, align: "left" });
export const EQ = (id: string, latex: string, ink: Ink = "ink", size: Size = "lg", label = ""): LeafEl => ({ id, type: "equation", latex, ink, size, align: "left", label, marks: [] });
/** Equação com marcações (\qimark{id}{trecho} no LaTeX). */
export const EQM = (id: string, latex: string, marks: { id: string; shape: "circle" | "underline" | "box"; ink: Ink; note: string }[], ink: Ink = "ink", size: Size = "lg", label = ""): LeafEl => ({ id, type: "equation", latex, ink, size, align: "left", label, marks });
export type Line = [latex: string, connector?: Connector, annotation?: string, ink?: Ink];
export const DER = (id: string, lines: Line[], layout: "vertical" | "horizontal" = "vertical", size: "sm" | "md" | "lg" = "md"): LeafEl => ({
  id, type: "derivation", layout, size,
  lines: lines.map(([latex, connector = "none", annotation = "", ink = "ink"]) => ({ latex, connector, annotation, ink })),
});
export const LIST = (id: string, items: string[], style: "bullet" | "number" | "check" | "arrow" = "bullet", ink: Ink = "ink"): LeafEl => ({ id, type: "list", style, ink, items });
export const TAB = (id: string, headers: string[], rows: string[][], caption = "", highlightRow = -1): LeafEl => ({ id, type: "table", caption, headers, rows, ink: "ink", highlightRow });
export const RES = (id: string, label: string, latex: string, text = ""): LeafEl => ({ id, type: "result", label, latex, text, ink: "result" });
export const NOTE = (id: string, tone: "definition" | "tip" | "warning" | "remember" | "info", title: string, content: string): LeafEl => ({ id, type: "note", tone, title, content });
export const DIAG = (id: string, xRange: P, yRange: P, shapes: Shape[], width: "sm" | "md" | "lg" | "full" = "lg", caption = ""): LeafEl => ({ id, type: "diagram", caption, xRange, yRange, width, shapes });
export const DIV = (id: string): LeafEl => ({ id, type: "divider", ink: "gray" });
export const ROW = (id: string, ...columns: LeafEl[][]): BoardEl => ({ id, type: "row", columns: columns.map((elements) => ({ weight: 1, elements })) });
export const ROWW = (id: string, columns: [number, LeafEl[]][]): BoardEl => ({ id, type: "row", columns: columns.map(([weight, elements]) => ({ weight, elements })) });
export const LINK = (id: string, from: string, to: string, label = "", ink: Ink = "red"): BoardEl => ({ id, type: "connector", from, to, ink, style: "arrow", label });

export interface GraphOpts {
  caption?: string; x: P; y: P; xLabel?: string; yLabel?: string; grid?: boolean; aspect?: "wide" | "square" | "tall"; width?: "sm" | "md" | "lg" | "full";
  fns?: { expr: string; ink: Ink; label?: string; domain: P; dashed?: boolean }[];
  pts?: { x: number; y: number; label?: string; ink?: Ink; guides?: boolean }[];
  segs?: { from: P; to: P; ink?: Ink; dashed?: boolean; arrow?: Arrow; label?: string }[];
}
export const GRAPH = (id: string, o: GraphOpts): LeafEl => ({
  id, type: "graph", caption: o.caption ?? "", xRange: o.x, yRange: o.y, xLabel: o.xLabel ?? "", yLabel: o.yLabel ?? "",
  grid: o.grid ?? true, aspect: o.aspect ?? "wide", width: o.width ?? "lg",
  functions: (o.fns ?? []).map((f) => ({ expr: f.expr, ink: f.ink, label: f.label ?? "", domain: f.domain, dashed: f.dashed ?? false })),
  points: (o.pts ?? []).map((p) => ({ x: p.x, y: p.y, label: p.label ?? "", ink: p.ink ?? "ink", guides: p.guides ?? false })),
  segments: (o.segs ?? []).map((s) => ({ from: s.from, to: s.to, ink: s.ink ?? "ink", dashed: s.dashed ?? false, arrow: s.arrow ?? "none", label: s.label ?? "" })),
});

// Formas de diagrama
export const lbl = (at: P, text: string, ink: Ink = "ink", anchor: Anchor = "center", size: "sm" | "md" | "lg" = "md"): Shape => ({ kind: "label", at, text, ink, size, anchor });
export const sg = (from: P, to: P, ink: Ink = "ink", arrow: Arrow = "none", label = "", dashed = false, weight: "thin" | "normal" | "bold" = "normal"): Shape => ({ kind: "segment", from, to, ink, dashed, arrow, label, weight });
export const vc = (from: P, to: P, ink: Ink, label = ""): Shape => ({ kind: "vector", from, to, ink, label });
export const pt = (at: P, ink: Ink = "ink", label = ""): Shape => ({ kind: "point", at, label, ink });
export const ball = (at: P, size: number, ink: Ink = "blue", label = ""): Shape => ({ kind: "body", shape: "ball", at, size, ink, label });
export const block = (at: P, size: number, ink: Ink = "blue", label = ""): Shape => ({ kind: "body", shape: "block", at, size, ink, label });
export const ground = (from: P, to: P, side: "above" | "below" | "left" | "right" = "below", ink: Ink = "ink"): Shape => ({ kind: "support", from, to, ink, side });
export const rect = (from: P, to: P, ink: Ink = "ink", fill: "none" | Ink | "highlight" = "none", label = "", dashed = false): Shape => ({ kind: "rect", from, to, ink, fill, dashed, label });
export const poly = (points: P[], ink: Ink = "ink", fill: "none" | Ink | "highlight" = "none", label = "", closed = true, dashed = false): Shape => ({ kind: "polygon", points, closed, ink, fill, dashed, label });
export const circ = (center: P, radius: number, ink: Ink = "ink", fill: "none" | Ink | "highlight" = "none", label = "", dashed = false): Shape => ({ kind: "circle", center, radius, ink, fill, dashed, label });
export const arc = (center: P, radius: number, startDeg: number, endDeg: number, ink: Ink = "ink", arrow: Arrow = "none", label = "", dashed = false): Shape => ({ kind: "arc", center, radius, startDeg, endDeg, ink, dashed, arrow, label });
export const ang = (vertex: P, from: P, to: P, radius: number, label = "", ink: Ink = "ink", right = false, arrow = false): Shape => ({ kind: "angle", vertex, from, to, radius, label, ink, arrow, right });
export const axes = (origin: P, xLength: number, yLength: number, xLabel: string, yLabel: string, ink: Ink = "ink"): Shape => ({ kind: "axes", origin, xLength, yLength, xLabel, yLabel, ink });
export const curve = (points: P[], ink: Ink = "ink", smooth = true, arrow: Arrow = "none", label = "", dashed = false): Shape => ({ kind: "curve", points, ink, dashed, arrow, smooth, label });
export const spring = (from: P, to: P, coils = 8, ink: Ink = "ink", label = ""): Shape => ({ kind: "spring", from, to, ink, coils, label });

/** Fala: [texto, ids escritos durante a fala, orientação pedagógica antes da fala (opcional)]. */
export type Say = [string, string[], string?];
const toSegment = ([text, elements, cue]: Say) => (cue ? { text, elements, cue } : { text, elements });
export type QA = [string, string];

/**
 * Papel de rascunho com fala própria, dúvidas prováveis e sub-rascunhos.
 * `anchor` é o id do elemento (do quadro ou da folha-mãe) que ele justifica.
 */
export function pad(
  id: string,
  title: string,
  reason: string,
  o: { anchor?: string; elements: LeafEl[]; say: Say[]; questions?: QA[]; subpads?: ScratchpadInput[] },
): ScratchpadInput {
  return {
    id, title, reason,
    anchor: o.anchor ?? "",
    elements: o.elements,
    script: o.say.map(toSegment),
    studentQuestions: (o.questions ?? []).map(([question, answer]) => ({ question, answer })),
    subpads: o.subpads ?? [],
  };
}

export function step(
  id: string,
  kind: Step["kind"],
  title: string,
  goal: string,
  board: BoardEl[],
  say: Say[],
  extra: { notes?: string; questions?: QA[]; pads?: ScratchpadInput[]; newPage?: boolean } = {},
) {
  return {
    id, kind, title, goal, newPage: extra.newPage ?? false, board,
    script: say.map(toSegment),
    teacherNotes: extra.notes ?? "",
    studentQuestions: (extra.questions ?? []).map(([question, answer]) => ({ question, answer })),
    scratchpads: extra.pads ?? [],
  };
}
