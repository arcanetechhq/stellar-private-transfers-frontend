import { formatExitClock, formatLockedAnnualRate } from "./format-xccy-facts";

const SAMPLE_EXIT = "1796124841";

describe("xccy position facts", () => {
  it("shows a locked decimal rate as an annual percent", () => {
    expect(formatLockedAnnualRate("0.05")).toBe("5.127%");
    expect(formatLockedAnnualRate("0.07")).toBe("7.251%");
    expect(formatLockedAnnualRate("0.055")).toBe("5.654%");
    expect(formatLockedAnnualRate("0.0525")).toBe("5.390%");
  });

  it("leaves a missing or unreadable rate blank or unchanged", () => {
    expect(formatLockedAnnualRate()).toBe("");
    expect(formatLockedAnnualRate("n/a")).toBe("n/a");
  });

  it("shows an exit unix time as a clock without seconds", () => {
    const formatted = formatExitClock(SAMPLE_EXIT, "en-US");
    expect(formatted).toContain("2026");
    expect(formatted).toMatch(/\d{1,2}:\d{2}/);
    expect(formatted).not.toMatch(/\d{1,2}:\d{2}:\d{2}/);
    expect(formatted).not.toBe(SAMPLE_EXIT);
    expect(formatted).not.toBe("Invalid Date");
  });

  it("shows a timestamp wad as the same clock", () => {
    const wadDigits = 18;
    const wad = `${SAMPLE_EXIT}${"0".repeat(wadDigits)}`;
    expect(formatExitClock(wad, "en-US")).toBe(formatExitClock(SAMPLE_EXIT, "en-US"));
  });
});
