import type { DateISO, Goal, GoalProgress } from '../types';
import { addMonths, fullMonthsBetween } from './dates';

const MAX_MONTHS = 1200;

/** Projeção sem juros: conservadora, já que a meta não informa onde o dinheiro rende. */
export function goalProgress(goal: Goal, today: DateISO): GoalProgress {
  const remaining = Math.max(0, goal.target - goal.saved);
  const monthsLeft = Math.max(0, fullMonthsBetween(today, goal.deadline));
  let projectedDate: DateISO | null = null;
  if (remaining === 0) projectedDate = today;
  else if (goal.monthlyContribution > 0) {
    const n = Math.ceil(remaining / goal.monthlyContribution);
    if (n <= MAX_MONTHS) projectedDate = addMonths(today, n);
  }
  return {
    goal,
    pct: goal.target > 0 ? Math.min(1, Math.max(0, goal.saved / goal.target)) : 1,
    monthsLeft,
    requiredMonthly: Math.ceil(remaining / Math.max(1, monthsLeft)),
    projectedDate,
    onTrack: remaining === 0 || (projectedDate !== null && projectedDate <= goal.deadline),
  };
}
