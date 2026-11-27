import { xccyGroupExitControl } from "./xccy-exit-control";

const EXIT_TIME = "1735689600";
const BEFORE_EXIT = 1_735_689_599n;
const AT_EXIT = 1_735_689_600n;

describe("token group exit control", () => {
  it("stays inactive when nothing is credited and nothing is past its exit time", () => {
    expect(
      xccyGroupExitControl({
        positions: [
          { underlying: 10, exitTime: EXIT_TIME },
          { underlying: 4, exitTime: EXIT_TIME },
        ],
        nowSeconds: BEFORE_EXIT,
      }),
    ).toBe("inactive");
  });

  it("is ready when a credited payout is waiting", () => {
    expect(
      xccyGroupExitControl({
        positions: [
          { underlying: 10, exitTime: EXIT_TIME },
          { underlying: 9, exitTime: EXIT_TIME, creditedPayout: "900" },
        ],
        nowSeconds: BEFORE_EXIT,
      }),
    ).toBe("ready");
  });

  it("is ready when one Interest Deposit is past its exit time", () => {
    expect(
      xccyGroupExitControl({
        positions: [
          { underlying: 10, exitTime: EXIT_TIME },
          { underlying: 4, exitTime: "1735776000" },
        ],
        nowSeconds: AT_EXIT,
      }),
    ).toBe("ready");
  });

  it("stays inactive when every amount is zero", () => {
    expect(
      xccyGroupExitControl({
        positions: [
          { underlying: 0, exitTime: EXIT_TIME, creditedPayout: "0" },
          { underlying: 0, exitTime: EXIT_TIME, creditedPayout: "0" },
        ],
        nowSeconds: AT_EXIT,
      }),
    ).toBe("inactive");
  });
});
