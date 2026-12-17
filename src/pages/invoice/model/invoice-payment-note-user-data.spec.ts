import {
  decodeInvoicePaymentNoteUserData,
  encodeInvoicePaymentNoteUserData,
} from "./invoice-payment-note-user-data";

const INVOICE_ID = "invoice-abc";
const LINK_ID = "link-def";
const PAYER_ACCOUNT = "GPAYERACCOUNTADDRESS000000000000000000000000000000000000";

function expectEncodeDecodeRoundTripsWithReveal(): void {
  const encoded = encodeInvoicePaymentNoteUserData({
    invoiceId: INVOICE_ID,
    paymentLinkId: LINK_ID,
    revealedAccountAddress: PAYER_ACCOUNT,
  });
  expect(decodeInvoicePaymentNoteUserData(encoded)).toEqual({
    invoiceId: INVOICE_ID,
    paymentLinkId: LINK_ID,
    revealedAccountAddress: PAYER_ACCOUNT,
  });
}

function expectEncodeDecodeOmitsRevealWhenOff(): void {
  const encoded = encodeInvoicePaymentNoteUserData({
    invoiceId: INVOICE_ID,
    paymentLinkId: LINK_ID,
  });
  expect(decodeInvoicePaymentNoteUserData(encoded)).toEqual({
    invoiceId: INVOICE_ID,
    paymentLinkId: LINK_ID,
  });
  expect(encoded).not.toContain("revealedAccountAddress");
}

function expectCorruptPayloadIsUnknown(): void {
  expect(decodeInvoicePaymentNoteUserData("")).toBeUndefined();
  expect(decodeInvoicePaymentNoteUserData("{")).toBeUndefined();
  expect(decodeInvoicePaymentNoteUserData("{}")).toBeUndefined();
}

describe("invoice payment note user data", () => {
  it(
    "carries the invoice id, payment link id, and revealed account address",
    expectEncodeDecodeRoundTripsWithReveal,
  );
  it(
    "omits the revealed account address when reveal is off",
    expectEncodeDecodeOmitsRevealWhenOff,
  );
  it("refuses a corrupt payload", expectCorruptPayloadIsUnknown);
});
