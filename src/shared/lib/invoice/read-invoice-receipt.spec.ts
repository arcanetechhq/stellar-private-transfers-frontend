import { readInvoiceReceipt } from "./read-invoice-receipt";

const RECEIPT = {
  version: 1,
  scope: "app:pool",
  invoice: {
    invoiceId: "inv1",
    accountAddress: "GSELLER",
    asset: "CUSDT",
    amount: "40",
    description: "March rent",
    addressReveal: true,
    expiresInDays: 7,
    time: "2026-12-17T12:00:00.000Z",
    signature: "c2ln",
  },
  evidence: {
    txId: "abc",
    ledger: 12,
    settled: 1_700_000_000,
    commitment: "aa",
    passageId: "bb",
    publicSignals: "cc",
    owner: "GPAYER",
  },
  display: {
    asset: "CUSDT",
    amount: "40",
    paymentLinkId: "link1",
    revealedAccountAddress: "GPAYER",
  },
};

describe("readInvoiceReceipt", () => {
  it("reads a complete receipt", () => {
    expect(readInvoiceReceipt(RECEIPT)?.display.amount).toBe("40");
  });

  it("rejects a receipt without seller signature", () => {
    expect(
      readInvoiceReceipt({
        ...RECEIPT,
        invoice: { ...RECEIPT.invoice, signature: "" },
      }),
    ).toBeUndefined();
  });
});
