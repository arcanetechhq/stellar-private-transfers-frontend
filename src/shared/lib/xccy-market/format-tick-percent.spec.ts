jest.mock("xccy-sdk-ts", () => {
  const tickBase = 1.0001;
  const percentScale = 100;
  return {
    fixedRateFromTick: jest.fn((tick: number) => 1 / tickBase ** tick / percentScale),
  };
});

import { fixedRateFromTick } from "xccy-sdk-ts";
import { formatTickPercent } from "./format-tick-percent";

describe("tick percent", () => {
  it("formats the SDK fixed rate to three decimal places", () => {
    expect(formatTickPercent(0)).toBe("1.005%");
    expect(fixedRateFromTick).toHaveBeenCalledWith(0);
  });
});
