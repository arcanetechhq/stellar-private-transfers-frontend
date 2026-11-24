import {
  mergeListedDeposits,
  placementPageListing,
  type ListedInterestDeposit,
} from "../lib/listed-deposits";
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

  it("lets the holder choose when two pairs are enabled", () => {
    expect(selectedPlacementPool([FIRST, SECOND])).toBeUndefined();
    expect(selectedPlacementPool([FIRST, SECOND], SECOND.blendPool)).toEqual(
      SECOND,
    );
  });

  it("does not select a pool that is not enabled for the token", () => {
    expect(selectedPlacementPool([FIRST, SECOND], "CNOTENABLED")).toBeUndefined();
  });
});

describe("Interest Deposits on the placement page", () => {
  it("lists every Interest Deposit and returns only the selected pool", () => {
    const first = listed("G-ONE", FIRST.blendPool);
    const second = listed("G-TWO", SECOND.blendPool);
    const added = listed("G-THREE", SECOND.blendPool);

    expect(
      placementPageListing({
        deposits: [first, second],
        selectedPool: SECOND.blendPool,
      }),
    ).toEqual({
      listed: [first, second],
      returnAccounts: ["G-TWO"],
    });
    expect(
      placementPageListing({ deposits: [first, second] }).returnAccounts,
    ).toEqual([]);
    expect(mergeListedDeposits([first, second], [second, added])).toEqual([
      first,
      second,
      added,
    ]);
  });
});

function listed(account: string, blendPool: string): ListedInterestDeposit {
  return {
    account,
    chainIndex: 0,
    underlying: "10",
    txId: "tx",
    blendPool,
  };
}
