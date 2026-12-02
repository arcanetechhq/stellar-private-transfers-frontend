const SECONDS_PER_YEAR = 31_536_000;

export function apyFromAnnualRate(annualRate: number): number {
  if (!Number.isFinite(annualRate)) {
    return Number.NaN;
  }
  return (1 + annualRate / SECONDS_PER_YEAR) ** SECONDS_PER_YEAR - 1;
}
