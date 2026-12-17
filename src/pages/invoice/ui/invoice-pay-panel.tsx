import React from "react";
import { useInvoicePay } from "../model/use-invoice-pay";

export function InvoicePayPanel(input: {
  invoiceId: string;
  invoice: { asset: string; amount: string; description: string };
}): React.JSX.Element {
  const model = useInvoicePay({
    invoiceId: input.invoiceId,
    invoice: { ...input.invoice, known: true },
  });
  const sourceLabel =
    model.gate.source === "private" ? "Private balance" : "No private source";
  return (
    <div className="send-money-card" data-testid="invoice-pay-panel">
      <div className="send-money-summary-row">
        <span>Source</span>
        <span
          className="send-money-summary-row__value"
          data-testid="invoice-pay-source"
        >
          {sourceLabel}
        </span>
      </div>
      <div className="send-money-summary-row">
        <span>Fee</span>
        <span
          className="send-money-summary-row__value"
          data-testid="invoice-pay-fee"
        >
          {model.feeDisplay || "—"}
        </span>
      </div>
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
    </div>
  );
}
