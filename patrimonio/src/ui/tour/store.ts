import { create } from 'zustand';

import { useFinance } from '@/core';

import { CHAPTERS, stepsFor, type Chapter, type Step } from './chapters';

export interface Run {
  chapter: Chapter;
  /** Só os passos que fazem sentido com os dados atuais. */
  steps: Step[];
  /** Igual a `steps.length` na tela de fim do capítulo. */
  index: number;
}

export const useTour = create<{ run: Run | null }>(() => ({ run: null }));

const remember = (id?: string) => {
  const { settings, setSettings } = useFinance.getState();
  const done = settings.tutorial ?? [];
  if (settings.tutorial && (!id || done.includes(id))) return;
  setSettings({ tutorial: id ? [...done, id] : done });
};

export function startTour(id: string) {
  const chapter = CHAPTERS.find((x) => x.id === id);
  if (chapter) useTour.setState({ run: { chapter, steps: stepsFor(chapter, useFinance.getState()), index: 0 } });
}

export function moveTour(by: 1 | -1) {
  const { run } = useTour.getState();
  if (!run) return;
  if (by < 0 && run.index === 0) {
    // Antes do primeiro passo vem o fim do capítulo anterior.
    const chapter = CHAPTERS[CHAPTERS.indexOf(run.chapter) - 1];
    if (!chapter) return;
    const steps = stepsFor(chapter, useFinance.getState());
    useTour.setState({ run: { chapter, steps, index: steps.length } });
    return;
  }
  const index = Math.max(0, Math.min(run.steps.length, run.index + by));
  if (index === run.index) return;
  remember(index === run.steps.length ? run.chapter.id : undefined);
  useTour.setState({ run: { ...run, index } });
}

export function stopTour() {
  if (!useTour.getState().run) return;
  remember();
  useTour.setState({ run: null });
}

export const atStart = (run: Run) => run.index === 0 && run.chapter === CHAPTERS[0];
export const nextChapter = (id: string): Chapter | undefined => CHAPTERS[CHAPTERS.findIndex((x) => x.id === id) + 1];
