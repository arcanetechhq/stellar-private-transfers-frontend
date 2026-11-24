import { privateAssetRowAmount } from "./private-asset-row-holding";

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
