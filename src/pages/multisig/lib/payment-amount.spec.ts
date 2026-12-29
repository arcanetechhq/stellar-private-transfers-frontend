import { describe, expect, it } from "@jest/globals";
import { amountOf } from "./payment-amount";

const THOUSAND = 10_000_000_000n;
const THOUSAND_AND_HALF = 10_005_000_000n;
const HALF = 5_000_000n;

describe("amount of a payment", () => {
  it.each([
    ["1000", THOUSAND],
    ["1,000", THOUSAND],
    ["1,000.5", THOUSAND_AND_HALF],
    ["0.5", HALF],
  ])("reads %s", (input, amount) => {
    expect(amountOf(input)).toBe(amount);
  });

  it.each(["1,5", "0,500", "10,00", "1,00", "1,000,00", "0", "", "1 000"])(
    "refuses %s instead of guessing",
    (input) => {
      expect(amountOf(input)).toBeUndefined();
    },
  );
});
