const DAY = 1;
const WEEK = 7;
const MONTH = 30;

export const TERM_DAYS = [DAY, WEEK, MONTH] as const;
export const DEFAULT_TERM_DAYS = WEEK;

const DAY_MS = 86_400_000;

export function deadlineAfter(days: number): number {
  return Date.now() + days * DAY_MS;
}
