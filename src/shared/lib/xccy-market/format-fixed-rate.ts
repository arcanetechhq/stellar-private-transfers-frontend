const PERCENT_PLACES = 3;
const PERCENT_SCALE = 100;
const SECONDS_PER_HOUR = 3600n;
const SECONDS_PER_DAY = 86_400n;

export function formatFixedRatePercent(rate: number): string {
  if (!Number.isFinite(rate)) {
    return "";
  }
  return `${(rate * PERCENT_SCALE).toFixed(PERCENT_PLACES)}%`;
}

export type MarketTerm = {
  unit: "hours" | "days";
  count: number;
};

export function marketTerm(
  termStart: string,
  closingStart: string,
): MarketTerm | undefined {
  const start = wholeSeconds(termStart);
  const end = wholeSeconds(closingStart);
  if (start === undefined || end === undefined || end <= start) {
    return undefined;
  }
  const span = end - start;
  if (span < SECONDS_PER_DAY) {
    return { unit: "hours", count: Number(span / SECONDS_PER_HOUR) };
  }
  return { unit: "days", count: Number(span / SECONDS_PER_DAY) };
}

function wholeSeconds(value: string): bigint | undefined {
  const trimmed = value.trim();
  if (!digitsOnly(trimmed)) {
    return undefined;
  }
  return BigInt(trimmed);
}

function digitsOnly(value: string): boolean {
  return (
    value.length > 0 &&
    [...value].every((character) => character >= "0" && character <= "9")
  );
}
