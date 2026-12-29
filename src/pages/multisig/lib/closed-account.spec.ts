import { describe, expect, it } from "@jest/globals";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { closedHintKey } from "./closed-account";

const NOTHING = 0n;
const STROOP = 1n;

const accountWith = (...amounts: bigint[]) =>
  ({
    balances: amounts.map((amount) => ({ asset: "XLM", amount })),
  } as unknown as SharedAccountView);

describe("closed account", () => {
  it("reminds of the money that is left", () => {
    expect(closedHintKey(accountWith(NOTHING, STROOP))).toBe("closedMoneyHint");
    expect(closedHintKey(accountWith(NOTHING))).toBe("closedEmptyHint");
    expect(closedHintKey(accountWith())).toBe("closedEmptyHint");
  });
});
