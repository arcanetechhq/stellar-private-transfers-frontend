import { stroopsToAmountInputString } from "@/shared/lib/stellar/stroops";

const MIN_FRACTION_DIGITS = 2;

export function formatAmount(stroops: bigint): string {
  const [whole, fraction = ""] = stroopsToAmountInputString(stroops).split(".");
  return `${BigInt(whole).toLocaleString("en-US")}.${fraction.padEnd(
    MIN_FRACTION_DIGITS,
    "0",
  )}`;
}

export function formatMoment(time: number): string {
  return new Date(time).toLocaleString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
