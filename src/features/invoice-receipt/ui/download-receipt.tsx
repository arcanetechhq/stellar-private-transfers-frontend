import { FileDown } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { OpenedTerms } from "@/entities/invoice";
import { saveReceipt } from "../lib/save-receipt";
import { requestReceipt } from "../model/request-receipt";
import { useReceiptRequester } from "../model/use-receipt-requester";

type DownloadState = "idle" | "loading" | "receiptNotYours" | "receiptSaveError";

export function DownloadReceipt(properties: {
  invoiceId: string;
  operationId: string | undefined;
  terms: OpenedTerms;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const requester = useReceiptRequester();
  const [state, setState] = useState<DownloadState>("idle");
  const { invoiceId, operationId, terms } = properties;
  if (!operationId && !requester.accountAddress) {
    return undefined;
  }

  async function download(): Promise<void> {
    setState("loading");
    try {
      const receipt = await requestReceipt(requester, {
        invoiceId,
        ...(operationId ? { operationId } : {}),
      });
      if (receipt) {
        saveReceipt({ ...receipt, terms });
      }
      setState(receipt ? "idle" : "receiptNotYours");
    } catch {
      setState("receiptSaveError");
    }
  }

  return (
    <>
      <button
        type="button"
        className="pl-secondary"
        data-testid="invoice-receipt-download"
        disabled={state === "loading"}
        onClick={() => {
          void download();
        }}
      >
        <FileDown size={16} aria-hidden="true" />
        {translate("downloadReceipt")}
      </button>
      {state === "receiptNotYours" || state === "receiptSaveError" ? (
        <p role="alert" className="pl-receipt-error">
          {translate(state)}
        </p>
      ) : undefined}
    </>
  );
}
