import {
  createMemoryInvoiceOutgoingPaymentsStore,
  invoicePayerPaymentsView,
} from "./invoice-outgoing-payments";

const INVOICE_ID = "invoice-1";
const ORIGIN = "https://pay.example";

function payment(linkId: string) {
  return {
    invoiceId: INVOICE_ID,
    linkId,
    paymentLinkUrl: `${ORIGIN}/payment-links/${linkId}`,
    amount: "40",
    asset: "CASSET",
  };
}

function expectLatestPaymentIsPresentedAndEarlierOnesStayCollapsed(): void {
  const store = createMemoryInvoiceOutgoingPaymentsStore();
  store.remember(payment("link-1"));
  store.remember(payment("link-2"));
  const view = invoicePayerPaymentsView({ invoiceId: INVOICE_ID, store });
  expect(view.latest).toEqual({
    paymentLinkUrl: `${ORIGIN}/payment-links/link-2`,
    linkId: "link-2",
  });
  expect(view.earlierCollapsed).toEqual([
    {
      linkId: "link-1",
      paymentLinkUrl: `${ORIGIN}/payment-links/link-1`,
    },
  ]);
}

function expectAnotherInvoiceDoesNotSeeThesePayments(): void {
  const store = createMemoryInvoiceOutgoingPaymentsStore();
  store.remember(payment("link-1"));
  expect(
    invoicePayerPaymentsView({ invoiceId: "other", store }).latest,
  ).toBeUndefined();
}

describe("payer invoice outgoing payments on this client", () => {
  it(
    "presents the latest payment link and keeps earlier ones collapsed",
    expectLatestPaymentIsPresentedAndEarlierOnesStayCollapsed,
  );
  it(
    "keeps payments scoped to their invoice",
    expectAnotherInvoiceDoesNotSeeThesePayments,
  );
});
