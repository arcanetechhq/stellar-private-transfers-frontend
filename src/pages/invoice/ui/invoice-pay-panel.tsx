import React from "react";
import { useInvoicePay } from "../model/use-invoice-pay";
import { sourceLabelFor } from "../model/invoice-pay-labels";
import type { InvoicePaySource } from "../model/invoice-pay-gate";

export function InvoicePayPanel(input: {
  invoiceId: string;
  invoice: { asset: string; amount: string; description: string };
}): React.JSX.Element {
  const model = useInvoicePay({
    invoiceId: input.invoiceId,
    invoice: { ...input.invoice, known: true },
  });
  const offered =
    model.gate.source === "none" ? [] : model.gate.offeredSources;
  return (
    <div className="send-money-card" data-testid="invoice-pay-panel">
      {offered.length > 1 ? (
        <div
          className="send-money-summary-row"
          data-testid="invoice-pay-source-toggle"
        >
          <span>Source</span>
          <span className="send-money-summary-row__value">
            {offered.map((source) => (
              <SourceChoice
                key={source}
                source={source}
                selected={model.selectedSource === source}
                disabled={model.lock === "locked"}
                onSelect={model.onSelectSource}
              />
            ))}
          </span>
        </div>
      ) : (
        <div className="send-money-summary-row">
          <span>Source</span>
          <span
            className="send-money-summary-row__value"
            data-testid="invoice-pay-source"
          >
            {sourceLabelFor(model.gate.source)}
          </span>
        </div>
      )}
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

function SourceChoice(input: {
  source: InvoicePaySource;
  selected: boolean;
  disabled: boolean;
  onSelect: (source: InvoicePaySource) => void;
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="send-money-max"
      data-testid={`invoice-pay-source-${input.source}`}
      data-selected={input.selected ? "true" : "false"}
      disabled={input.disabled}
      onClick={() => {
        input.onSelect(input.source);
      }}
    >
      {sourceLabelFor(input.source)}
    </button>
  );
}
