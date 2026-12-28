import { verifiedInvoiceReceiptView } from "./verified-invoice-receipt-view";

describe("verifiedInvoiceReceiptView", () => {
  it("maps a verified file onto the invoice receipt view", () => {
    const view = verifiedInvoiceReceiptView({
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
        settled: 1,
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
    });
    expect(view.amount).toBe("40");
    expect(view.revealedAccountAddress).toBe("GPAYER");
    expect(view.heading).toBe("Receipt");
    expect(view.payment).toEqual({ status: "file" });
  });
});
