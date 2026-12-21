import React from "react";
import { useTranslation } from "react-i18next";
import type { InvoicePayerPaymentsView } from "../model/invoice-outgoing-payments";
import { InvoiceShareCard } from "./invoice-share-card";

export function InvoicePayerLinkPanel(properties: {
  payerPayments: InvoicePayerPaymentsView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("invoice");
  const latest = properties.payerPayments.latest;
  if (!latest) {
    return undefined;
  }
  return (
    <InvoiceShareCard
      url={latest.paymentLinkUrl}
      urlLabel={translate("paymentLinkUrl")}
      urlTestId="invoice-payment-link-url"
      qrTestId="invoice-payment-link-qr"
      qrLabel={translate("paymentLinkUrl")}
      cardTestId="invoice-payer-payment-link"
    >
      {properties.payerPayments.earlierCollapsed.length > 0 ? (
        <details
          className="invoice-earlier-payments"
          data-testid="invoice-earlier-payments"
        >
          <summary>{translate("paymentLinkUrl")}</summary>
          <ul>
            {properties.payerPayments.earlierCollapsed.map((payment) => (
              <li key={payment.linkId}>{payment.paymentLinkUrl}</li>
            ))}
          </ul>
        </details>
      ) : undefined}
    </InvoiceShareCard>
  );
}
