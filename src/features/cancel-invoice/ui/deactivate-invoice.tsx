import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { signInvoiceMessage } from "@/entities/invoice";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { cancelInvoice, type CancelResult } from "../model/cancel-invoice";

type State = "idle" | "confirm" | "pending" | Exclude<CancelResult, "cancelled">;

export function DeactivateInvoice(properties: {
  invoiceId: string;
  payeeAccountAddress: string;
  refresh: () => Promise<unknown>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [state, setState] = useState<State>("idle");
  const { invoiceId, payeeAccountAddress, refresh } = properties;

  async function cancel(): Promise<void> {
    setState("pending");
    const result = await cancelInvoice(
      {
        apiBaseUrl: getRequiredApiBaseUrl(),
        accountAddress: payeeAccountAddress,
        now: () => new Date(),
        sign: (message) =>
          signInvoiceMessage({ message, accountAddress: payeeAccountAddress }),
      },
      invoiceId,
    );
    setState(result === "cancelled" ? "idle" : result);
    await refresh();
  }

  if (state === "idle") {
    return (
      <button
        type="button"
        className="pl-deactivate"
        data-testid="invoice-deactivate"
        onClick={() => {
          setState("confirm");
        }}
      >
        {translate("cancel.action")}
      </button>
    );
  }
  const notice =
    state === "confirm" || state === "pending" ? "notice" : state;
  return (
    <div className="pl-confirm">
      <p role="alert">{translate(`cancel.${notice}`)}</p>
      <div className="pl-actions">
        <button
          type="button"
          className="pl-secondary"
          disabled={state === "pending"}
          onClick={() => {
            setState("idle");
          }}
        >
          {translate("cancel.keep")}
        </button>
        <button
          type="button"
          className="pl-secondary pl-danger"
          data-testid="invoice-deactivate-confirm"
          disabled={state === "pending"}
          onClick={() => {
            void cancel();
          }}
        >
          {translate("cancel.action")}
        </button>
      </div>
    </div>
  );
}
