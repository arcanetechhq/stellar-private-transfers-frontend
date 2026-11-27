import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import { keepXccyRows } from "./keep-xccy-rows";

const BLEND: SavedInterestDeposit = {
  assetId: "usdc",
  chainIndex: 0,
  account: "G-BLEND",
  blendPool: "CBLEND",
  reserve: "CUSDC",
  underlying: 10,
  protocolId: "blend",
};

const XCCY: SavedInterestDeposit = {
  assetId: "usdc",
  chainIndex: 0,
  account: "G-XCCY",
  blendPool: "market",
  reserve: "CUSDC",
  underlying: 10,
  protocolId: "xccy",
  marketId: "market",
  lockedRate: "0.05",
  exitTime: "1735689600",
  creditedPayout: "900",
};

describe("blend scan keeps an xccy Interest Deposit", () => {
  it("appends the xccy row the blend scan does not return", () => {
    expect(keepXccyRows({ saved: [BLEND, XCCY], scanned: [BLEND] })).toEqual([
      BLEND,
      XCCY,
    ]);
  });
});
