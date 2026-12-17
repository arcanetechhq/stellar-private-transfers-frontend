import { incomingInvoicePaymentFromOpenedNote } from "./incoming-invoice-payment";
import type { OpenedInvoicePaymentNote } from "./receipt-view";

const PAYER_ACCOUNT = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";
const OPENED: OpenedInvoicePaymentNote = {
  asset: "CASSET",
  amount: "40",
  invoiceId: "invoice-1",
  paymentLinkId: "link-1",
  revealedAccountAddress: PAYER_ACCOUNT,
  commitment: "aa".repeat(32),
  secret: "secret",
  nullifier: "nullifier",
};

function expectIncomingOffersReceiptAndInvoiceWithoutDescriptionOrWarning(): void {
  const view = incomingInvoicePaymentFromOpenedNote({ opened: OPENED });
  expect(view).toEqual({
    revealedAccountAddress: PAYER_ACCOUNT,
    receiptPath: "/payment-links/link-1",
    invoicePath: "/invoices/invoice-1",
  });
  expect(view).not.toHaveProperty("addressWarning");
  expect(view).not.toHaveProperty("description");
}

describe("incoming invoice payment", () => {
  it(
    "offers the receipt and the invoice, shows the address, and keeps the description off the row",
    expectIncomingOffersReceiptAndInvoiceWithoutDescriptionOrWarning,
  );
});
