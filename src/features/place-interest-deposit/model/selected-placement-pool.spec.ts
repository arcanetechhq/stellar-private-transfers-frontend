import { selectedPlacementPool } from "./selected-placement-pool";

const FIRST = {
  assetId: "usdc",
  blendPool: "CPOOLONE",
  reserve: "CTOKEN",
};
const SECOND = {
  assetId: "usdc",
  blendPool: "CPOOLTWO",
  reserve: "CTOKEN",
};

describe("placement pool", () => {
  it("is already selected when one pair is enabled", () => {
    expect(selectedPlacementPool([FIRST])).toEqual(FIRST);
  });

  it("selects the first enabled pair when the address is not shown", () => {
    expect(selectedPlacementPool([FIRST, SECOND])).toEqual(FIRST);
    expect(selectedPlacementPool([FIRST, SECOND], SECOND.blendPool)).toEqual(
      SECOND,
    );
  });

  it("falls back to the first enabled pair when the choice is unknown", () => {
    expect(selectedPlacementPool([FIRST, SECOND], "CNOTENABLED")).toEqual(FIRST);
  });
});

