import React from "react";
import { useTranslation } from "react-i18next";
import { sourceLabelFor } from "../model/invoice-pay-labels";
import type { InvoicePayGate, InvoicePaySource } from "../model/invoice-pay-gate";

const SOURCE_OPTIONS: InvoicePaySource[] = ["private", "public"];

export function InvoicePaySourceRow(input: {
  gate: InvoicePayGate;
  selectedSource: InvoicePaySource;
  lock: "idle" | "locked";
  onSelectSource: (source: InvoicePaySource) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const offered =
    input.gate.source === "none" ? [] : input.gate.offeredSources;
  return (
    <div
      className="send-money-summary-row"
      data-testid="invoice-pay-source-toggle"
    >
      <span>{translate("source")}</span>
      <div
        className="invoice-source-switch"
        data-testid="invoice-pay-source"
        role="group"
        aria-label={translate("source")}
      >
        {SOURCE_OPTIONS.filter((source) => offered.includes(source)).map((source) => {
          const selected = input.selectedSource === source;
          const inactive =
            input.lock === "locked" || !offered.includes(source);
          return (
            <button
              key={source}
              type="button"
              className="invoice-source-switch__option"
              data-testid={`invoice-pay-source-${source}`}
              data-selected={selected ? "true" : "false"}
              data-inactive={!selected || inactive ? "true" : "false"}
              disabled={inactive}
              onClick={() => {
                input.onSelectSource(source);
              }}
            >
              {sourceLabelFor(source)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
