import type { OpenedInvoicePaymentNote } from "./receipt-view";

export type IncomingInvoicePaymentView = {
  revealedAccountAddress?: string;
  addressWarning?: undefined;
  receiptPath: string;
  invoicePath: string;
  description?: undefined;
};

export function incomingInvoicePaymentFromOpenedNote(input: {
  opened: OpenedInvoicePaymentNote;
}): IncomingInvoicePaymentView {
  return {
    ...(input.opened.revealedAccountAddress
      ? { revealedAccountAddress: input.opened.revealedAccountAddress }
      : {}),
    receiptPath: `/payment-links/${input.opened.paymentLinkId}`,
    invoicePath: `/invoices/${input.opened.invoiceId}`,
  };
}
