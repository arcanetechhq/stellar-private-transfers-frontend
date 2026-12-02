import { apyFromAnnualRate } from "@/shared/lib/xccy-market/apy-from-annual-rate";
import { exitUnixSeconds } from "@/shared/lib/xccy-market/exit-unix-seconds";
import { formatFixedRatePercent } from "@/shared/lib/xccy-market/format-fixed-rate";

const MILLISECONDS_PER_SECOND = 1000;

const EXIT_CLOCK: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

export function formatLockedAnnualRate(lockedRate: string | undefined): string {
  const parts = lockedRate === undefined ? undefined : decimalParts(lockedRate);
  if (parts === undefined) {
    return lockedRate?.trim() ?? "";
  }
  const fraction = parts.fraction.length > 0 ? `.${parts.fraction}` : "";
  return formatFixedRatePercent(
    apyFromAnnualRate(Number(`${parts.whole}${fraction}`)),
  );
}

export function formatExitClock(
  exitTime: string | undefined,
  language: string,
): string {
  const seconds = exitUnixSeconds(exitTime);
  if (seconds === undefined || !Number.isSafeInteger(Number(seconds))) {
    return exitTime?.trim() ?? "";
  }
  return new Date(Number(seconds) * MILLISECONDS_PER_SECOND).toLocaleString(
    language,
    EXIT_CLOCK,
  );
}

function decimalParts(
  value: string,
): { whole: string; fraction: string } | undefined {
  const trimmed = value.trim();
  const [whole = "", fraction = "", extra] = trimmed.split(".");
  if (
    trimmed.length === 0 ||
    extra !== undefined ||
    whole.length === 0 ||
    !digitsOnly(whole) ||
    !digitsOnly(fraction)
  ) {
    return undefined;
  }
  return { whole, fraction };
}

function digitsOnly(value: string): boolean {
  return [...value].every((character) => character >= "0" && character <= "9");
}

