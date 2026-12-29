import { depositFeeOnTop } from "./deposit-fee-on-top.js";

const FORTY = 400_000_000n;
const FEE_FOR_FORTY = 4_040_405n;
const ZERO = 0n;
const ONE = 1n;
const SMALL_AMOUNTS = 2000;

function received(input: {
  deposit: bigint;
  numerator: string;
  denominator: string;
}): bigint {
  const numerator = BigInt(input.numerator);
  const denominator = BigInt(input.denominator);
  const fee =
    (input.deposit * numerator + denominator - ONE) / denominator;
  return input.deposit - fee;
}

describe("depositFeeOnTop", () => {
  it("leaves the recipient the whole amount after a one percent fee", () => {
    const fee = depositFeeOnTop({ amountMinor: FORTY, feeRate: "0.01" });
    expect(fee).toBe(FEE_FOR_FORTY);
    expect(
      received({ deposit: FORTY + fee, numerator: "1", denominator: "100" }),
    ).toBe(FORTY);
  });

  it.each([
    { feeRate: "0.01", numerator: "1", denominator: "100" },
    { feeRate: "0.003", numerator: "3", denominator: "1000" },
    { feeRate: "0.0025", numerator: "25", denominator: "10000" },
    { feeRate: ".5", numerator: "5", denominator: "10" },
    { feeRate: "0", numerator: "0", denominator: "1" },
  ])(
    "is exact for every small amount at the rate $feeRate",
    ({ feeRate, ...rate }) => {
      const amounts = Array.from({ length: SMALL_AMOUNTS }, (_item, index) =>
        BigInt(index + 1),
      );
      expect(
        amounts.map((amountMinor) =>
          received({
            deposit: amountMinor + depositFeeOnTop({ amountMinor, feeRate }),
            ...rate,
          }),
        ),
      ).toEqual(amounts);
    },
  );

  it("adds nothing at a zero rate", () => {
    expect(depositFeeOnTop({ amountMinor: FORTY, feeRate: "0" })).toBe(ZERO);
  });

  it.each(["", ".", "abc", "-0.1", "1", "1.5"])(
    "refuses the rate %j",
    (feeRate) => {
      expect(() => depositFeeOnTop({ amountMinor: FORTY, feeRate })).toThrow();
    },
  );
});
