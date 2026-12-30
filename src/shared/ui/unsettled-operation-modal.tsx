import { Clock } from "lucide-react";
import React from "react";

export function UnsettledOperationModal(properties: {
  open: boolean;
  testId: string;
  title: string;
  description: string;
  note?: string | undefined;
  doneLabel: string;
  onDone: () => void;
}): React.JSX.Element | undefined {
  if (!properties.open) {
    return undefined;
  }
  return (
    <div className="send-success-backdrop" role="presentation">
      <div
        className="send-success-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsettled-operation-title"
        data-testid={properties.testId}
      >
        <div className="send-success-content">
          <span className="send-success-icon" aria-hidden="true">
            <Clock size={48} strokeWidth={1.7} />
          </span>
          <div className="send-success-text">
            <h2 id="unsettled-operation-title" className="send-success-title">
              {properties.title}
            </h2>
            <p className="send-success-description">{properties.description}</p>
          </div>
        </div>
        {properties.note ? (
          <div role="status" className="send-success-warning">
            {properties.note}
          </div>
        ) : undefined}
        <div className="send-success-footer">
          <button
            type="button"
            className="send-money-continue"
            data-testid={`${properties.testId}-done`}
            onClick={properties.onDone}
          >
            {properties.doneLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
