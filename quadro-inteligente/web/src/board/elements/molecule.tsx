import type { MoleculeEl } from "@qi/shared";
import { Fragment } from "react";
import { HandText, Rich } from "../Rich";
import * as R from "../rough";
import { figureWidth, OverlayLabel, Paths } from "../util";
import { useBoard } from "../context";

const S = 100;
const WIDTH = { sm: 0.3, md: 0.45, lg: 0.65, full: 1 } as const;

/** Estrutura molecular 2D desenhada à mão: ligações traçadas e símbolos escritos. */
export function MoleculeBlock({ el }: { el: MoleculeEl }) {
  const { format } = useBoard();
  const xs = el.atoms.map((a) => a.at[0]);
  const ys = el.atoms.map((a) => a.at[1]);
  const m = 0.6;
  const x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m;
  const y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
  const W = (x1 - x0) * S, H = (y1 - y0) * S;
  const P = (p: number[]) => [(p[0] - x0) * S, (y1 - p[1]) * S];
  const byId = new Map(el.atoms.map((a) => [a.id, a]));
  const labeled = (id: string) => {
    const a = byId.get(id);
    return Boolean(a && !(el.skeletal && a.element.toUpperCase() === "C" && !a.charge));
  };
  const seed0 = R.seedFrom(el.id);

  const bonds = el.bonds.map((b, i) => {
    const A = byId.get(b.from), B = byId.get(b.to);
    if (!A || !B) return { ink: b.ink, specs: [] as R.PathSpec[] };
    let p = P(A.at), q = P(B.at);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    const n = [-u[1], u[0]];
    const gap = 0.27 * S;
    if (labeled(b.from)) p = [p[0] + u[0] * gap, p[1] + u[1] * gap];
    if (labeled(b.to)) q = [q[0] - u[0] * gap, q[1] - u[1] * gap];
    const off = (d: number) => [[p[0] + n[0] * d, p[1] + n[1] * d], [q[0] + n[0] * d, q[1] + n[1] * d]];
    const seed = seed0 + i * 5;
    let specs: R.PathSpec[] = [];
    const d = 0.09 * S;
    switch (b.kind) {
      case "single": specs = R.line(p, q, seed); break;
      case "double": specs = [...R.line(...(off(-d) as [number[], number[]]), seed), ...R.line(...(off(d) as [number[], number[]]), seed + 1)]; break;
      case "triple": specs = [...R.line(...(off(-d * 1.6) as [number[], number[]]), seed), ...R.line(p, q, seed + 1), ...R.line(...(off(d * 1.6) as [number[], number[]]), seed + 2)]; break;
      case "aromatic": specs = [...R.line(p, q, seed), ...R.dashedLine(off(d * 1.8)[0], off(d * 1.8)[1], seed + 1, 0.08 * S)]; break;
      case "wedge": {
        const w = 0.11 * S;
        specs = R.filledPolygon([p, [q[0] + n[0] * w, q[1] + n[1] * w], [q[0] - n[0] * w, q[1] - n[1] * w]], seed, false);
        break;
      }
      case "dash": {
        const k = 6;
        for (let j = 1; j <= k; j++) {
          const t = j / k, w = 0.11 * S * t;
          const c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          specs.push({ d: `M${c[0] - n[0] * w},${c[1] - n[1] * w}L${c[0] + n[0] * w},${c[1] + n[1] * w}`, kind: "stroke", len: 2 * w });
        }
        break;
      }
    }
    return { ink: b.ink, specs };
  });

  const width = format === "reels" ? Math.max(WIDTH[el.width], 0.55) : WIDTH[el.width];
  const maxH = format === "reels" ? 12 : 9;
  return (
    <figure className="max-w-full" style={{ width: `min(${figureWidth(width)}, ${(maxH * W) / H}em)` }}>
      <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
        {bonds.map((b, i) => (
          <svg key={i} className={`qi-svg ink-${b.ink} absolute inset-0 h-full w-full`} viewBox={`0 0 ${W} ${H}`}>
            <Paths specs={b.specs} />
          </svg>
        ))}
        {el.atoms.map((a) =>
          labeled(a.id) ? (
            <Fragment key={a.id}>
              <div className="pointer-events-none absolute inset-0 text-[1.05em]">
                <OverlayLabel x={(P(a.at)[0] / W) * 100} y={(P(a.at)[1] / H) * 100} dir={[0, 0]} className={`ink-${a.ink}`}>
                  <HandText text={a.element} />
                  {a.charge && <sup className="text-[0.6em]"><HandText text={a.charge} /></sup>}
                </OverlayLabel>
              </div>
            </Fragment>
          ) : null,
        )}
      </div>
      {el.caption && (
        <figcaption className="ink-gray mt-[0.2em] text-center text-[0.78em]">
          <Rich text={el.caption} />
        </figcaption>
      )}
    </figure>
  );
}
