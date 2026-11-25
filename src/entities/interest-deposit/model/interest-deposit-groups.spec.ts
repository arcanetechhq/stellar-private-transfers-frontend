import type { SavedInterestDeposit } from "./interest-deposit";
import {
  filterInterestDepositGroups,
  groupInterestDeposits,
} from "./interest-deposit-groups";
import { preservePlacementMeta } from "../lib/placement-meta";

const USDC = saved("usdc", "G-USDC", 10);
const USDT = saved("usdt", "G-USDT", 4);
const AGAIN = saved("usdc", "G-USDC-2", 1);

describe("interest deposit groups", () => {
  it("groups positions by protocol and reserve asset", () => {
    expect(groupInterestDeposits([USDC, USDT, AGAIN])).toEqual([
      {
        protocolId: "blend",
        assetId: "usdc",
        instrument: "USDC",
        amount: 11,
        positions: [USDC, AGAIN],
      },
      {
        protocolId: "blend",
        assetId: "usdt",
        instrument: "USDT",
        amount: 4,
        positions: [USDT],
      },
    ]);
  });

  it("filters by protocol, asset, and instrument name", () => {
    const groups = groupInterestDeposits([USDC, USDT]).map((group) => ({
      ...group,
      instrumentName: group.assetId === "usdc" ? "USD Coin" : "Tether",
    }));
    expect(
      filterInterestDepositGroups({
        groups,
        protocolId: "blend",
        assetId: "",
        query: "coin",
      }).map((group) => group.assetId),
    ).toEqual(["usdc"]);
    expect(
      filterInterestDepositGroups({
        groups,
        protocolId: "",
        assetId: "usdt",
        query: "",
      }).map((group) => group.instrument),
    ).toEqual(["USDT"]);
  });
});

describe("placement meta", () => {
  it("keeps the recorded transaction when a chain scan has none", () => {
    const previous = [{ ...USDC, txId: "tx-place", recipient: "stpl1" }];
    const next = [{ ...USDC, underlying: 0 }];
    expect(preservePlacementMeta(previous, next)).toEqual([
      { ...USDC, underlying: 0, txId: "tx-place", recipient: "stpl1" },
    ]);
  });
});

function saved(
  assetId: string,
  account: string,
  underlying: number,
): SavedInterestDeposit {
  return {
    assetId,
    chainIndex: 0,
    account,
    blendPool: "CPOOL",
    reserve: "CTOKEN",
    underlying,
  };
}
