import { blendRateForEnabledPair } from "./blend-rate";

describe("Blend rate", () => {
  it("shows the percent only when the token has an enabled pair", () => {
    expect(
      blendRateForEnabledPair({ annualPercent: "5", enabledPairCount: 1 }),
    ).toBe("5");
    expect(
      blendRateForEnabledPair({ annualPercent: "5", enabledPairCount: 0 }),
    ).toBeUndefined();
    expect(
      blendRateForEnabledPair({ annualPercent: "  ", enabledPairCount: 1 }),
    ).toBeUndefined();
  });
});
