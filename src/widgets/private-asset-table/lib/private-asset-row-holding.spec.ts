import {
  assetsForPoolPickers,
  overviewPrivateAssetRows,
  privateAssetRowAmount,
  privateAssetRowPath,
} from "./private-asset-row-holding";

const USDC = "usdc";
const NOTE_BALANCE = 1;
const INTEREST_DEPOSIT_UNDERLYING = 2;

describe("private asset row amount", () => {
  it("stays the private-note balance when an Interest Deposit has underlying", () => {
    expect(
      privateAssetRowAmount({
        assetId: USDC,
        noteBalance: NOTE_BALANCE,
        interestDepositUnderlying: INTEREST_DEPOSIT_UNDERLYING,
      }),
    ).toBe(NOTE_BALANCE);
  });
});

describe("private asset row action", () => {
  it("opens transfer while the private balance is above zero", () => {
    expect(
      privateAssetRowPath({
        assetId: USDC,
        noteBalance: NOTE_BALANCE,
        hasRemainingInterestDeposit: true,
      }),
    ).toBe(`/create-transfer?assetId=${USDC}`);
  });

  it("opens the placement page when the private balance is zero and an Interest Deposit remains", () => {
    expect(
      privateAssetRowPath({
        assetId: USDC,
        noteBalance: 0,
        hasRemainingInterestDeposit: true,
      }),
    ).toBe(`/place?assetId=${USDC}`);
  });
});

const POOL = "CPOOL";

describe("private asset overview", () => {
  it("keeps a zero private balance when an Interest Deposit remains without adding its underlying", () => {
    expect(
      overviewPrivateAssetRows({
        aggregates: [],
        catalogAssetIds: [],
        poolContract: POOL,
        interestDeposits: [
          { assetId: USDC, underlying: INTEREST_DEPOSIT_UNDERLYING },
        ],
      }),
    ).toEqual([
      {
        assetId: USDC,
        poolContract: POOL,
        totalAmountDisplay: 0,
        hasRemainingInterestDeposit: true,
        interestDepositUnderlying: INTEREST_DEPOSIT_UNDERLYING,
      },
    ]);
  });

  it("still lists a catalog asset that has no notes and no Interest Deposit", () => {
    expect(
      overviewPrivateAssetRows({
        aggregates: [],
        catalogAssetIds: ["xlm"],
        poolContract: POOL,
        interestDeposits: [],
      }),
    ).toEqual([
      {
        assetId: "xlm",
        poolContract: POOL,
        totalAmountDisplay: 0,
        hasRemainingInterestDeposit: false,
        interestDepositUnderlying: 0,
      },
    ]);
  });
});

const EURC = "eurc";
const RATE_PERCENT = "5";

describe("deposit, transfer, and private-pool withdraw pickers", () => {
  it("omits the rate and a zero private balance that still has an Interest Deposit", () => {
    expect(
      assetsForPoolPickers({
        assets: [
          { assetId: USDC, balance: "1", annualPercent: RATE_PERCENT },
          { assetId: EURC, balance: "0", annualPercent: RATE_PERCENT },
        ],
        aggregates: [
          { assetId: USDC, totalAmountDisplay: NOTE_BALANCE },
        ],
        interestDeposits: [
          { assetId: USDC, underlying: INTEREST_DEPOSIT_UNDERLYING },
          { assetId: EURC, underlying: INTEREST_DEPOSIT_UNDERLYING },
        ],
      }),
    ).toEqual([{ assetId: USDC, balance: "1" }]);
  });
});
