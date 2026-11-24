import { returnDepositIntent } from "./return-deposit-intent";

const ADAPTER = "CADAPTER00000000000000000000000000000000000000000000000001";
const WALLET = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const PRIVATE_ADDRESS = "stpl1return";
const ASSET = "usdc";
const AMOUNT = 4_000_000n;

describe("return deposit", () => {
  it("deposits from the adapter and quotes the public-withdrawal fee", () => {
    const intent = returnDepositIntent({
      adapterContractId: ADAPTER,
      privateAddress: PRIVATE_ADDRESS,
      assetId: ASSET,
      amountStroops: AMOUNT,
    });

    expect(intent.from).toBe(ADAPTER);
    expect(intent.from).not.toBe(WALLET);
    expect(intent.feeSchedule).toBe("public-withdrawal");
    expect(intent.to).toBe(PRIVATE_ADDRESS);
    expect(intent.amount).toBe(AMOUNT);
  });
});
