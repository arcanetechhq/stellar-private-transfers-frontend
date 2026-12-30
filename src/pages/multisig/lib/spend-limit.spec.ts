import { describe, expect, it } from "@jest/globals";
import { findSpendLimit } from "./spend-limit";

const NOTHING = 0n;
const ONE = 1n;
const FLAT_FEE = 1_000_000n;
const STAND_BALANCE = 9_726_000_000n;
const STAND_LIMIT = 9_725_000_000n;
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

describe("the largest payment", () => {
  it.each(cases)(
    "fits a balance of $total in $parts parts with the fee $rate",
    async ({ rate, total: text, parts }) => {
      const feeOf = feeAt(rate);
      const total = BigInt(text);
      const spendableAtOnce = total / BigInt(parts);
      const limit = await findSpendLimit(
        { total, spendableAtOnce },
        async (amount) => feeOf(amount),
      );
      expect(limit.atOnce + feeOf(limit.atOnce)).toBeLessThanOrEqual(
        spendableAtOnce,
      );
      expect(limit.overall + feeOf(limit.overall)).toBeLessThanOrEqual(total);
      const tooMuch = limit.overall + ONE + ONE;
      expect(tooMuch + feeOf(tooMuch)).toBeGreaterThan(total);
    },
  );

  it("leaves exactly the fee when the fee is fixed", async () => {
    const money = { total: STAND_BALANCE, spendableAtOnce: STAND_BALANCE };
    expect(await findSpendLimit(money, async () => FLAT_FEE)).toEqual({
      atOnce: STAND_LIMIT,
      overall: STAND_LIMIT,
    });
  });

  it("is zero when a fixed fee takes everything", async () => {
    const money = { total: ONE, spendableAtOnce: ONE };
    expect(await findSpendLimit(money, async () => FLAT_FEE)).toEqual({
      atOnce: NOTHING,
      overall: NOTHING,
    });
  });
});
