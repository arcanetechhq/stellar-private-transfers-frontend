import React from "react";
import { useInvoicePay } from "../model/use-invoice-pay";
import { InvoicePaySourceRow } from "./invoice-pay-source-row";
import { InvoicePayerLinkPanel } from "./invoice-payer-link-panel";

export function InvoicePayPanel(input: {
  invoiceId: string;
  invoice: { asset: string; amount: string; description: string };
}): React.JSX.Element {
  const model = useInvoicePay({
    invoiceId: input.invoiceId,
    invoice: { ...input.invoice, known: true },
  });
  return (
    <div className="send-money-card" data-testid="invoice-pay-panel">
      <InvoicePaySourceRow
        gate={model.gate}
        selectedSource={model.selectedSource}
        lock={model.lock}
        onSelectSource={model.onSelectSource}
      />
      <div className="send-money-summary-row">
        <span>Fee</span>
        <span
          className="send-money-summary-row__value"
          data-testid="invoice-pay-fee"
        >
          {model.feeDisplay || "—"}
        </span>
      </div>
      {model.gate.source === "private" ? (
        <label
          className="send-money-summary-row"
          data-testid="invoice-address-reveal"
        >
          <span>Address reveal</span>
          <input
            type="checkbox"
            checked={model.reveal.on}
            disabled={model.reveal.frozen || model.lock === "locked"}
            onChange={(event) => {
              model.onRevealChange(event.target.checked);
            }}
          />
        </label>
      ) : undefined}
      {model.errorMessage ? (
        <p className="send-money-error" role="alert">
          {model.errorMessage}
        </p>
      ) : undefined}
      <button
        type="button"
        className="send-money-continue"
        data-testid="invoice-pay-button"
        disabled={model.payButtonDisabled}
        onClick={() => {
          void model.onPay();
        }}
      >
        {model.payButtonLabel}
      </button>
      <InvoicePayerLinkPanel payerPayments={model.payerPayments} />
    </div>
  );
}
