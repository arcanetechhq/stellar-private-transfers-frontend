import { xccyExitControl } from "./xccy-exit-control";

const EXIT_TIME = "1735689600";
const BEFORE_EXIT = 1_735_689_599n;
const AT_EXIT = 1_735_689_600n;
const WAD_DIGITS = 18;

describe("one Interest Deposit exit control", () => {
  it("stays inactive before the exit time", () => {
    expect(
      xccyExitControl({
        underlying: 10,
        exitTime: EXIT_TIME,
        nowSeconds: BEFORE_EXIT,
      }),
    ).toBe("inactive");
  });

  it("is ready once the exit time has passed", () => {
    expect(
      xccyExitControl({
        underlying: 10,
        exitTime: EXIT_TIME,
        nowSeconds: AT_EXIT,
      }),
    ).toBe("ready");
  });

  it("reads a timestamp wad as the same unlock instant", () => {
    expect(
      xccyExitControl({
        underlying: 10,
        exitTime: `${EXIT_TIME}${"0".repeat(WAD_DIGITS)}`,
        nowSeconds: AT_EXIT,
      }),
    ).toBe("ready");
  });

  it("is ready while a credited payout is waiting", () => {
    expect(
      xccyExitControl({
        underlying: 9,
        exitTime: EXIT_TIME,
        creditedPayout: "900",
        nowSeconds: BEFORE_EXIT,
      }),
    ).toBe("ready");
  });

  it("stays inactive until the ledger close time is known", () => {
    expect(
      xccyExitControl({
        underlying: 10,
        exitTime: EXIT_TIME,
        nowSeconds: undefined,
      }),
    ).toBe("inactive");
  });

  it("is gone when the amount is zero", () => {
    expect(
      xccyExitControl({
        underlying: 0,
        exitTime: EXIT_TIME,
        creditedPayout: "0",
        nowSeconds: AT_EXIT,
      }),
    ).toBe("hidden");
  });
});
