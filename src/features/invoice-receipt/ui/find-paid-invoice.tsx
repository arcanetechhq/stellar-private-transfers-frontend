import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  type InvoiceReceipt,
  invoiceSharePath,
  readInvoiceKey,
} from "@/entities/invoice";
import { requestReceiptByNote } from "../model/request-receipt";
import { useReceiptRequester } from "../model/use-receipt-requester";

type SearchState =
  | { kind: "idle" | "searching" | "none" | "failed" }
  | { kind: "found"; receipt: InvoiceReceipt };

function SearchResult(properties: {
  receipt: InvoiceReceipt;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const { invoice, payment } = properties.receipt;
  const key = readInvoiceKey(invoice.invoiceId);
  return (
    <div className="transaction-detail-row" data-testid="incoming-invoice">
      <Link
        to={invoiceSharePath(invoice.invoiceId, key)}
        data-testid="incoming-invoice-link"
      >
        {translate("invoiceLink")}
      </Link>
      {key ? undefined : <span>{translate("fullLinkHint")}</span>}
      {payment.payerAddress ? (
        <span data-testid="incoming-invoice-payer">
          {translate("senderAddress")}: {payment.payerAddress}
        </span>
      ) : undefined}
    </div>
  );
}

export function FindPaidInvoice(properties: {
  noteCommitment: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("invoice");
  const requester = useReceiptRequester();
  const [state, setState] = useState<SearchState>({ kind: "idle" });

  async function search(): Promise<void> {
    setState({ kind: "searching" });
    try {
      const receipt = await requestReceiptByNote(
        requester,
        properties.noteCommitment,
      );
      setState(receipt ? { kind: "found", receipt } : { kind: "none" });
    } catch {
      setState({ kind: "failed" });
    }
  }

  if (state.kind === "found") {
    return <SearchResult receipt={state.receipt} />;
  }
  return (
    <div className="transaction-detail-row">
      <button
        type="button"
        className="pl-secondary"
        data-testid="find-paid-invoice"
        disabled={state.kind === "searching" || !requester.accountAddress}
        onClick={() => {
          void search();
        }}
      >
        {translate("findInvoice")}
      </button>
      {state.kind === "none" || state.kind === "failed" ? (
        <span role="status">
          {translate(state.kind === "none" ? "noInvoice" : "findFailed")}
        </span>
      ) : undefined}
    </div>
  );
}
