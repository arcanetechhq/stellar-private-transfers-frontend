import React from "react";
import { Link } from "react-router";
import type { InvoicePaymentLinks } from "@/entities/transaction";
import { TransactionDetailRow } from "./transaction-detail-row";

export function IncomingInvoicePaymentLinks(properties: {
  invoicePayment: InvoicePaymentLinks;
}): React.JSX.Element {
  const { invoicePayment } = properties;
  return (
    <>
      {invoicePayment.revealedAccountAddress ? (
        <TransactionDetailRow
          label="Account address"
          value={invoicePayment.revealedAccountAddress}
        />
      ) : undefined}
      <div
        className="transaction-detail-row"
        data-testid="incoming-invoice-links"
      >
        <Link
          to={`/payment-links/${invoicePayment.paymentLinkId}`}
          data-testid="incoming-receipt-link"
        >
          Receipt
        </Link>
        <Link
          to={`/invoices/${invoicePayment.invoiceId}`}
          data-testid="incoming-invoice-link"
        >
          Invoice
        </Link>
      </div>
    </>
  );
}
