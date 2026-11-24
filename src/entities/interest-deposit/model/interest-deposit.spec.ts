import {
  addInterestDeposit,
  interestDepositReducer,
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
});
