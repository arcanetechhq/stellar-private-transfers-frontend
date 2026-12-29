import type { InvoiceStatus, KnownInvoice } from "@/entities/invoice";
import { invoicePageView } from "./invoice-page-view";

function invoiceWith(status: InvoiceStatus): KnownInvoice {
  return {
    known: true,
    asset: "CASSET",
    amount: "40",
    description: "Coffee and a croissant",
    addressReveal: true,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: "2026-12-24T12:00:00.000Z",
    status,
    acceptsPayments: true,
  };
}

describe("invoicePageView", () => {
  it.each(["free", "reserved", "submitting"] as const)(
    "keeps a %s invoice on the payment page",
    (status) => {
      const invoice = invoiceWith(status);
      expect(invoicePageView(invoice)).toEqual({ heading: "Invoice", invoice });
    },
  );

  it("shows the paid page only when the server says paid", () => {
    expect(invoicePageView(invoiceWith("paid")).heading).toBe("Paid invoice");
  });

  it("shows a cancelled invoice as cancelled", () => {
    const invoice = invoiceWith("cancelled");
    expect(invoicePageView(invoice)).toEqual({
      heading: "Cancelled invoice",
      invoice,
    });
  });

  it("tells an unknown invoice from an expired one", () => {
    expect(invoicePageView({ known: false, expired: false })).toEqual({
      heading: "Unknown invoice",
    });
    expect(invoicePageView({ known: false, expired: true })).toEqual({
      heading: "Expired invoice",
    });
  });

  it("asks for the full link when the terms do not open", () => {
    const locked = { known: false, expired: false, isLocked: true } as const;
    expect(invoicePageView({ ...locked, isPaid: false })).toEqual({
      heading: "Locked invoice",
    });
    expect(invoicePageView({ ...locked, isPaid: true })).toEqual({
      heading: "Paid invoice",
      invoice: undefined,
    });
  });
});
