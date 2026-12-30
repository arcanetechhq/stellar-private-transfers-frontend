import { describe, expect, it } from "@jest/globals";
import { spendLimit } from "./spend-limit";

const NOTHING = 0n;
const ONE = 1n;
const RATES = ["0/1", "1/100", "3/1000", "25/10000"];
const BALANCES = ["1", "99", "101", "9999999", "9726000001", "50000000000"];
const PARTS = ["1", "2", "3"];

const cases = RATES.flatMap((rate) =>
  BALANCES.flatMap((total) => PARTS.map((parts) => ({ rate, total, parts }))),
);

function feeAt(rate: string) {
  const [top, bottom] = rate.split("/").map(BigInt);
  return (amount: bigint) => (amount * top + bottom - ONE) / bottom;
}

function moneyOf(total: bigint, spendableAtOnce: bigint) {
  return { total, spendableAtOnce, inRequests: NOTHING, available: total };
}

describe("the largest payment", () => {
  it.each(cases)(
    "fits a balance of $total in $parts parts with the fee $rate",
    ({ rate, total: text, parts }) => {
      const feeOf = feeAt(rate);
      const total = BigInt(text);
      const atOnce = total / BigInt(parts);
      const limit = spendLimit(moneyOf(total, atOnce), feeOf(total));
      expect(limit.atOnce + feeOf(limit.atOnce)).toBeLessThanOrEqual(atOnce);
      expect(limit.overall + feeOf(limit.overall)).toBeLessThanOrEqual(total);
      const tooMuch = limit.overall + ONE + ONE;
      expect(tooMuch + feeOf(tooMuch)).toBeGreaterThan(total);
    },
  );

  it("is zero without money", () => {
    expect(spendLimit(moneyOf(NOTHING, NOTHING), NOTHING)).toEqual({
      atOnce: NOTHING,
      overall: NOTHING,
    });
  });
});
