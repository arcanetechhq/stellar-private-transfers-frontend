import { apyFromAnnualRate } from "./apy-from-annual-rate";

const FIVE_PERCENT = 0.05;
const PERCENT_SCALE = 100;
const PERCENT_PLACES = 3;

describe("annual rate as APY", () => {
  it("compounds a 5% annual rate once per second", () => {
    const shown = (apyFromAnnualRate(FIVE_PERCENT) * PERCENT_SCALE).toFixed(
      PERCENT_PLACES,
    );
    expect(`${shown}%`).toBe("5.127%");
  });

  it("leaves a non-finite rate non-finite", () => {
    expect(apyFromAnnualRate(Number.NaN)).toBeNaN();
  });
});
