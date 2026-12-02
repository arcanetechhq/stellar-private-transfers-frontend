import type { SavedInterestDeposit } from "./interest-deposit";
import {
  filterInterestDepositGroups,
  groupInterestDeposits,
  openInterestDeposits,
} from "./interest-deposit-groups";
import { preservePlacementMeta } from "../lib/placement-meta";

const TEN = 10;
const FOUR = 4;
const ONE = 1;
const USDC = saved({ assetId: "usdc", account: "G-USDC", underlying: TEN });
const USDT = saved({ assetId: "usdt", account: "G-USDT", underlying: FOUR });
const AGAIN = saved({ assetId: "usdc", account: "G-USDC-2", underlying: ONE });

describe("interest deposit groups", () => {
  it("groups positions by protocol and reserve asset", () => {
    expect(groupInterestDeposits([USDC, USDT, AGAIN])).toEqual([
      {
        protocolId: "blend",
        assetId: "usdc",
        instrument: "USDC",
        amount: TEN + ONE,
        positions: [USDC, AGAIN],
      },
      {
        protocolId: "blend",
        assetId: "usdt",
        instrument: "USDT",
        amount: FOUR,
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

describe("open interest deposits", () => {
  it("drops zero balances and hides an instrument that has none left", () => {
    const closed = saved({
      assetId: "usdc",
      account: "G-CLOSED",
      underlying: 0,
    });
    const empty = saved({ assetId: "usdt", account: "G-EMPTY", underlying: 0 });
    expect(
      groupInterestDeposits(openInterestDeposits([USDC, closed, empty])),
    ).toEqual([
      {
        protocolId: "blend",
        assetId: "usdc",
        instrument: "USDC",
        amount: TEN,
        positions: [USDC],
      },
    ]);
  });
});

describe("xccy Interest Deposit groups", () => {
  it("sums the row amounts and does not collapse them into one rate", () => {
    const seven = xccy({
      account: "G-SEVEN",
      underlying: TEN,
      lockedRate: "0.05",
    });
    const thirty = xccy({
      account: "G-THIRTY",
      underlying: FOUR,
      lockedRate: "0.07",
    });
    expect(groupInterestDeposits([seven, thirty])).toEqual([
      {
        protocolId: "xccy",
        assetId: "usdc",
        instrument: "USDC",
        amount: TEN + FOUR,
        positions: [seven, thirty],
      },
    ]);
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

function xccy(input: {
  account: string;
  underlying: number;
  lockedRate: string;
}): SavedInterestDeposit {
  return {
    ...saved({
      assetId: "usdc",
      account: input.account,
      underlying: input.underlying,
    }),
    protocolId: "xccy",
    marketId: input.account,
    lockedRate: input.lockedRate,
    exitTime: "1735689600",
  };
}

function saved(input: {
  assetId: string;
  account: string;
  underlying: number;
}): SavedInterestDeposit {
  return {
    assetId: input.assetId,
    chainIndex: 0,
    account: input.account,
    blendPool: "CPOOL",
    reserve: "CTOKEN",
    underlying: input.underlying,
  };
}
