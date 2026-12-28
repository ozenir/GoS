import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import type { DateISO } from '../types';
import { makeDate } from '../domain/dates';

/** Único lugar que lê o relógio. Data no fuso do aparelho. */
export function systemToday(): DateISO {
  const d = new Date();
  return makeDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

let current = systemToday();
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

function refresh() {
  const next = systemToday();
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
}

export function subscribeToday(listener: () => void): () => void {
  listeners.add(listener);
  if (!stop) {
    refresh();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    const timer = setInterval(refresh, 60_000); // virada do dia com o app aberto
    stop = () => { sub.remove(); clearInterval(timer); };
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) { stop?.(); stop = null; }
  };
}

export const useToday = (): DateISO => useSyncExternalStore(subscribeToday, () => current, () => current);
