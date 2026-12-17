import React from "react";
import { sourceLabelFor } from "../model/invoice-pay-labels";
import type { InvoicePayGate, InvoicePaySource } from "../model/invoice-pay-gate";

export function InvoicePaySourceRow(input: {
  gate: InvoicePayGate;
  selectedSource: InvoicePaySource;
  lock: "idle" | "locked";
  onSelectSource: (source: InvoicePaySource) => void;
}): React.JSX.Element {
  const offered =
    input.gate.source === "none" ? [] : input.gate.offeredSources;
  if (offered.length > 1) {
    return (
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
              selected={input.selectedSource === source}
              disabled={input.lock === "locked"}
              onSelect={input.onSelectSource}
            />
          ))}
        </span>
      </div>
    );
  }
  return (
    <div className="send-money-summary-row">
      <span>Source</span>
      <span
        className="send-money-summary-row__value"
        data-testid="invoice-pay-source"
      >
        {sourceLabelFor(input.gate.source)}
      </span>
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
