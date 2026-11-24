import {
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
