import {
  addInterestDeposit,
  interestDepositReducer,
  replaceInterestDeposits,
  selectInterestDepositHoldings,
} from "./interest-deposit";

const USDC = "usdc";
const UNDERLYING = 2;
const CHAIN_INDEX = 0;
const ACCOUNT = "GACCOUNT";
const BLEND_POOL = "CPOOL";
const RESERVE = "CTOKEN";

describe("saved Interest Deposits", () => {
  it("keeps the underlying available without replacing the private-note balance", () => {
    const state = interestDepositReducer(
      undefined,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        blendPool: BLEND_POOL,
        reserve: RESERVE,
        underlying: UNDERLYING,
      }),
    );

    expect(selectInterestDepositHoldings({ interestDeposit: state })).toEqual([
      { assetId: USDC, underlying: UNDERLYING },
    ]);
  });

  it("keeps the placement transaction when a later update omits it", () => {
    const placed = interestDepositReducer(
      undefined,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        blendPool: BLEND_POOL,
        reserve: RESERVE,
        underlying: UNDERLYING,
        txId: "tx-1",
      }),
    );
    const refreshed = interestDepositReducer(
      placed,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        blendPool: BLEND_POOL,
        reserve: RESERVE,
        underlying: UNDERLYING + 1,
      }),
    );
    expect(refreshed.items[0]?.txId).toBe("tx-1");
    expect(refreshed.items[0]?.underlying).toBe(UNDERLYING + 1);
  });

  it("keeps the placement transaction when a scan replaces the record", () => {
    const placed = interestDepositReducer(
      undefined,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        blendPool: BLEND_POOL,
        reserve: RESERVE,
        underlying: UNDERLYING,
        txId: "tx-1",
      }),
    );
    const replaced = interestDepositReducer(
      placed,
      replaceInterestDeposits([
        {
          assetId: USDC,
          chainIndex: CHAIN_INDEX,
          account: ACCOUNT,
          blendPool: BLEND_POOL,
          reserve: RESERVE,
          underlying: UNDERLYING + 1,
        },
      ]),
    );
    expect(replaced.items[0]?.txId).toBe("tx-1");
    expect(replaced.items[0]?.underlying).toBe(UNDERLYING + 1);
  });
});

describe("xccy Interest Deposit market", () => {
  it("stores an xccy market without a blend pool", () => {
    const placed = interestDepositReducer(
      undefined,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        reserve: RESERVE,
        underlying: UNDERLYING,
        protocolId: "xccy",
        marketId: "aa",
        blendPool: "aa",
      }),
    );
    const saved = interestDepositReducer(
      placed,
      addInterestDeposit({
        assetId: USDC,
        chainIndex: CHAIN_INDEX,
        account: ACCOUNT,
        reserve: RESERVE,
        underlying: UNDERLYING,
        protocolId: "xccy",
        marketId: "aa",
      }),
    );
    expect(saved.items[0]?.marketId).toBe("aa");
    expect(saved.items[0]?.blendPool).toBeUndefined();
  });
});
