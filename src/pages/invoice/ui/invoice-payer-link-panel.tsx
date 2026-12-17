import React from "react";
import { QRCodeSVG } from "qrcode.react";
import type { InvoicePayerPaymentsView } from "../model/invoice-outgoing-payments";

export function InvoicePayerLinkPanel(properties: {
  payerPayments: InvoicePayerPaymentsView;
}): React.JSX.Element | undefined {
  const latest = properties.payerPayments.latest;
  if (!latest) {
    return undefined;
  }
  return (
    <div data-testid="invoice-payer-payment-link">
      <p data-testid="invoice-payment-link-url">{latest.paymentLinkUrl}</p>
      <QRCodeSVG
        className="deposit-qr"
        value={latest.paymentLinkUrl}
        size={200}
        level="M"
        bgColor="var(--deposit-qr-background, #f1f5f9)"
        fgColor="#05070d"
        role="img"
        aria-label="Payment link QR code"
        data-testid="invoice-payment-link-qr"
      />
      {properties.payerPayments.earlierCollapsed.length > 0 ? (
        <details data-testid="invoice-earlier-payments">
          <summary>Earlier payments</summary>
          <ul>
            {properties.payerPayments.earlierCollapsed.map((payment) => (
              <li key={payment.linkId}>{payment.paymentLinkUrl}</li>
            ))}
          </ul>
        </details>
      ) : undefined}
    </div>
  );
}
