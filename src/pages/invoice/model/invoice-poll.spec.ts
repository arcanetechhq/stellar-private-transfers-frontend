import type { InvoiceStatus, KnownInvoice } from "@/entities/invoice";
import { invoicePollAfter, nextInvoicePollMs } from "./invoice-poll";

const PAYMENT_POLL_MS = 3000;
const IDLE_POLL_MS = 10_000;
const NO_ANSWER = undefined;

function invoiceWith(status: InvoiceStatus): KnownInvoice {
  return {
    known: true,
    asset: "CASSET",
    amount: "40",
    description: "",
    addressReveal: false,
    accountAddress: "GPAYEEACCOUNT",
    expiresAt: undefined,
    status,
    acceptsPayments: true,
  };
}

function delayFor(status: InvoiceStatus): number | undefined {
  return nextInvoicePollMs(invoicePollAfter(undefined, invoiceWith(status)));
}

describe("invoice polling", () => {
  it("asks often during a payment and rarely before it", () => {
    expect(delayFor("free")).toBe(IDLE_POLL_MS);
    expect(delayFor("reserved")).toBe(PAYMENT_POLL_MS);
    expect(delayFor("submitting")).toBe(PAYMENT_POLL_MS);
  });

  it("stops when the answer cannot change", () => {
    expect(delayFor("paid")).toBeUndefined();
    expect(delayFor("cancelled")).toBeUndefined();
    const unknown = { known: false, expired: false } as const;
    expect(
      nextInvoicePollMs(invoicePollAfter(undefined, unknown)),
    ).toBeUndefined();
  });

  it("keeps the terms of an invoice that expires while the page is open", () => {
    const invoice = invoiceWith("free");
    const expired = { known: false, expired: true } as const;
    const first = invoicePollAfter(
      invoicePollAfter(undefined, invoice),
      expired,
    );
    expect(first.read).toEqual({ ...expired, invoice });
    expect(invoicePollAfter(first, expired).read).toEqual(first.read);
    expect(nextInvoicePollMs(first)).toBeUndefined();
    expect(invoicePollAfter(undefined, expired).read).toEqual(expired);
  });

  it("keeps the last answer in an outage and asks again", () => {
    const invoice = invoiceWith("submitting");
    const poll = invoicePollAfter(
      invoicePollAfter(undefined, invoice),
      NO_ANSWER,
    );
    expect(poll.read).toBe(invoice);
    expect(nextInvoicePollMs(poll)).toBe(PAYMENT_POLL_MS);
  });

  it("asks again when the first answer never came", () => {
    const poll = invoicePollAfter(undefined, NO_ANSWER);
    expect(poll.read).toEqual({ known: false, expired: false });
    expect(nextInvoicePollMs(poll)).toBe(IDLE_POLL_MS);
  });
});
