import { DEPOSIT_DISCLOSURE } from "@/shared/lib/privacy-sdk/operation-adapters.js";

describe("public invoice deposit disclosure", () => {
  it("keeps the payer account address, asset, and amount public on the deposit", () => {
    expect(DEPOSIT_DISCLOSURE).toEqual({
      senderAddress: "public",
      recipientAddress: "private",
      assetAddress: "public",
      amount: "public",
    });
  });
});
