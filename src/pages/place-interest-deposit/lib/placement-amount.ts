import { STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS } from "@/shared/lib/stellar/format-stellar-raw-amount";

const DISPLAY_SCALE = STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS;

export function feeAmount(display: string): string {
  const match = /^-?\d+(?:\.\d+)?/.exec(display.trim());
  return match?.[0] ?? "0";
}

export function subtractDebit(input: {
  balance: string;
  amount: string;
  fee: string;
}): string | undefined {
  const current = toMinor(input.balance);
  const placed = toMinor(input.amount);
  const feeMinor = toMinor(input.fee);
  if (current === undefined || placed === undefined || feeMinor === undefined) {
    return undefined;
  }
  return fromMinor(current - placed - feeMinor);
}

export function fromMinor(value: bigint): string {
  const text = value.toString();
  const negative = text.startsWith("-");
  const absolute = (negative ? text.slice(1) : text).padStart(
    DISPLAY_SCALE + 1,
    "0",
  );
  const whole = absolute.slice(0, -DISPLAY_SCALE);
  const fraction = trimTrailingZeros(absolute.slice(-DISPLAY_SCALE));
  const rendered = fraction.length > 0 ? `${whole}.${fraction}` : whole;
  return negative ? `-${rendered}` : rendered;
}

function toMinor(value: string): bigint | undefined {
  const parts = value.trim().split(".");
  const whole = parts[0];
  const fraction = parts[1] ?? "";
  if (
    parts.length > 2 ||
    whole === undefined ||
    !isDigits(whole) ||
    whole.length === 0 ||
    !isDigits(fraction)
  ) {
    return undefined;
  }
  const padded = fraction.padEnd(DISPLAY_SCALE, "0").slice(0, DISPLAY_SCALE);
  return BigInt(`${whole}${padded}`);
}

function isDigits(value: string): boolean {
  return [...value].every((character) => character >= "0" && character <= "9");
}

function trimTrailingZeros(value: string): string {
  let end = value.length;
  while (end > 0 && value.at(end - 1) === "0") {
    end -= 1;
  }
  return value.slice(0, end);
}
