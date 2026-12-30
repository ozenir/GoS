import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from 'react';
import { shortDay } from './text.ts';

interface Props {
  label: string; unit: [string, string]; days: string[]; values: (number | null)[]; kind: 'area' | 'bars';
  /** Sem estes dois, `days` são dias e os valores são contagens. */
  tick?(d: string): string; full?(d: string): string; show?(v: number): string; max?: number;
}
const nice = (max: number) => { if (max <= 4) return { top: Math.max(max, 1), step: 1 }; const raw = max / 4; const p = 10 ** Math.floor(Math.log10(raw)); const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw)!; return { top: Math.ceil(max / step) * step, step }; };

/** Uma série por dia. O valor de cada dia aparece ao passar, ao tocar e pelas setas do teclado, e há sempre a tabela. */
export function Chart({ label, unit, days, values, kind, tick = shortDay, full = (d) => `${shortDay(d)}/${d.slice(0, 4)}`, show, max }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  useLayoutEffect(() => { const o = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width))); if (box.current) o.observe(box.current); return () => o.disconnect(); }, [table]);
  const H = 220, L = 50, R = 10, T = 14, B = 26, n = days.length;
  const { top, step } = max ? { top: max, step: max / 4 } : nice(Math.max(1, ...values.map((v) => v ?? 0)));
  const band = (width - L - R) / n;
  const x = (i: number) => L + band * (i + 0.5);
  const y = (v: number) => H - B - (v / top) * (H - T - B);
  const pts = values.flatMap((v, i) => (v === null ? [] : [[x(i), y(v)] as const]));
  // Um buraco na medição é um buraco na linha: ligar os dois lados inventaria valores.
  const runs = values.reduce<(readonly [number, number])[][]>((all, v, i) => { if (v === null) return all; if (i === 0 || values[i - 1] === null) all.push([]); all.at(-1)!.push([x(i), y(v)]); return all; }, []);
  const path = (run: (readonly [number, number])[]) => run.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((width - L) / 64))));
  const say = (v: number | null) => (v === null ? 'sem medição' : show ? show(v) : `${v.toLocaleString('pt-BR')} ${v === 1 ? unit[0] : unit[1]}`);
  const move = (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left - L) / band)))); };
  const key = (e: KeyboardEvent) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setAt((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + (i === null ? 0 : d)))); } else if (e.key === 'Escape') setAt(null); };
  return (
    <div className="chart">
      {table ? (
        <div className="chart-table" tabIndex={0} role="region" aria-label={`${label}, tabela`}><table><thead><tr><th scope="col">Quando</th><th scope="col">{label}</th></tr></thead><tbody>{days.map((d, i) => <tr key={d}><td>{full(d)}</td><td>{values[i] === null ? 'sem medição' : show ? show(values[i]!) : values[i]!.toLocaleString('pt-BR')}</td></tr>).reverse()}</tbody></table></div>
      ) : (
        <div ref={box} className="plot" tabIndex={0} role="group" aria-label={`${label}. Use as setas para percorrer.`} onKeyDown={key} onBlur={() => setAt(null)}>
          {width ? (
            <svg width={width} height={H} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} aria-hidden="true">
              {Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).map((v) => <g key={v}><line className={v ? 'grid' : 'axis'} x1={L} x2={width - R} y1={Math.round(y(v)) + 0.5} y2={Math.round(y(v)) + 0.5} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v.toLocaleString('pt-BR', v >= 1000 ? { notation: 'compact' } : {})}</text></g>)}
              {days.map((d, i) => ((n - 1 - i) % every === 0 && x(i) > L + 14 ? <text key={d} x={Math.min(x(i), width - 16)} y={H - 6} textAnchor="middle">{tick(d)}</text> : null))}
              {kind === 'bars' ? values.map((v, i) => {
                if (!v) return null;
                const w = Math.max(1, Math.min(24, band - 2)), r = Math.min(4, w / 2), h = H - B - y(v), a = x(i) - w / 2;
                return <path key={i} className={`bar ${at === i ? 'on' : ''}`} d={`M${a} ${H - B}V${y(v) + Math.min(r, h)}q0 ${-Math.min(r, h)} ${r} ${-Math.min(r, h)}h${w - 2 * r}q${r} 0 ${r} ${Math.min(r, h)}V${H - B}z`} />;
              }) : pts.length ? <>{runs.map((r) => (r.length > 1 ? <g key={r[0][0]}><path className="wash" d={`${path(r)}L${r.at(-1)![0]} ${H - B}L${r[0][0]} ${H - B}z`} /><path className="line" d={path(r)} /></g> : <circle key={r[0][0]} className="dot" cx={r[0][0]} cy={r[0][1]} r={4} />))}</> : null}
              {at !== null ? <><line className="cross" x1={x(at)} x2={x(at)} y1={T} y2={H - B} />{kind === 'area' && values[at] !== null ? <circle className="dot" cx={x(at)} cy={y(values[at]!)} r={5} /> : null}</> : kind === 'area' && pts.length ? <circle className="dot" cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r={5} /> : null}
            </svg>
          ) : <div style={{ height: H }} />}
          {at !== null ? <div className="tip" role="status" style={{ left: Math.min(Math.max(x(at), 74), width - 74) }}><b>{say(values[at])}</b><span>{full(days[at])}</span></div> : null}
        </div>
      )}
      <button type="button" className="text" onClick={() => setTable(!table)}>{table ? 'Ver gráfico' : 'Ver como tabela'}</button>
    </div>
  );
}
