import { formatFixedRatePercent, marketTerm } from "./format-fixed-rate";

const DAY = 86_400n;
const HOUR = 3600n;
const FIVE_PERCENT = 0.05;
const FIVE_AND_QUARTER_PERCENT = 0.0525;
const FIVE_AND_HALF_PERCENT = 0.055;
const LONG_TERM_DAYS = 180n;
const OFFSET_SECONDS = 10n;
const SHORT_TERM_HOURS = 5n;

describe("fixed rate percent", () => {
  it("rounds every percent to three decimal places", () => {
    expect(formatFixedRatePercent(FIVE_PERCENT)).toBe("5.000%");
    expect(formatFixedRatePercent(FIVE_AND_QUARTER_PERCENT)).toBe("5.250%");
    expect(formatFixedRatePercent(FIVE_AND_HALF_PERCENT)).toBe("5.500%");
  });

  it("leaves a non-finite rate blank", () => {
    expect(formatFixedRatePercent(Number.NaN)).toBe("");
  });
});

describe("market term", () => {
  it("counts whole days once the span reaches a day", () => {
    expect(marketTerm("0", (LONG_TERM_DAYS * DAY).toString())).toEqual({
      unit: "days",
      count: 180,
    });
    expect(marketTerm("10", (OFFSET_SECONDS + DAY).toString())).toEqual({
      unit: "days",
      count: 1,
    });
  });

  it("counts whole hours when the span is shorter than a day", () => {
    expect(marketTerm("0", (SHORT_TERM_HOURS * HOUR).toString())).toEqual({
      unit: "hours",
      count: 5,
    });
  });

  it("drops a term that has not started", () => {
    expect(marketTerm("20", "20")).toBeUndefined();
  });
});
