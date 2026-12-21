import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { InvoicePaymentLinks } from "@/entities/transaction";
import { TransactionDetailRow } from "./transaction-detail-row";

export function IncomingInvoicePaymentLinks(properties: {
  invoicePayment: InvoicePaymentLinks;
}): React.JSX.Element {
  const { invoicePayment } = properties;
  const { t: translate } = useTranslation("invoice");
  return (
    <>
      {invoicePayment.revealedAccountAddress ? (
        <TransactionDetailRow
          label={translate("senderAddress")}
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
          {translate("receiptLink")}
        </Link>
        <Link
          to={`/invoices/${invoicePayment.invoiceId}`}
          data-testid="incoming-invoice-link"
        >
          {translate("invoiceLink")}
        </Link>
      </div>
    </>
  );
}
