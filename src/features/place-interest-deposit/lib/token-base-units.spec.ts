import {
  belowDustFloor,
  DUST_BASE_UNITS,
  tokenBaseUnits,
} from "./token-base-units";

const STELLAR_DECIMALS = 7;

describe("Interest Deposit dust floor", () => {
  it("refuses a principal below 1000 base units", () => {
    const below = tokenBaseUnits({ amount: "0.0000999", decimals: STELLAR_DECIMALS });
    const floor = tokenBaseUnits({ amount: "0.0001", decimals: STELLAR_DECIMALS });
    expect(floor).toBe(DUST_BASE_UNITS);
    expect(below).toBeDefined();
    expect(below !== undefined && below < DUST_BASE_UNITS).toBe(true);
    expect(belowDustFloor(floor ?? DUST_BASE_UNITS)).toBe(false);
    if (below !== undefined) {
      expect(belowDustFloor(below)).toBe(true);
    }
  });
});
