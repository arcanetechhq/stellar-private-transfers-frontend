import { stroopsToAmountInputString } from "./stroops";

const MIN_FRACTION_DIGITS = 2;

export function formatStroops(stroops: bigint): string {
  const [whole, fraction = ""] = stroopsToAmountInputString(stroops).split(".");
  return `${BigInt(whole).toLocaleString("en-US")}.${fraction.padEnd(
    MIN_FRACTION_DIGITS,
    "0",
  )}`;
}
