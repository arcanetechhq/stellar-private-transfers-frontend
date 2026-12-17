import React from "react";
import { useParams } from "react-router";
import { getInvoice, type InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import { invoicePageView } from "../model/invoice-page-view";
import { InvoicePayPanel } from "./invoice-pay-panel";

export function InvoicePage(): React.JSX.Element {
  const { invoiceId = "" } = useParams();
  const [read, setRead] = React.useState<InvoiceRead | undefined>();

  React.useEffect(() => {
    let cancelled = false;
    if (!invoiceId) {
      setRead({ known: false });
      return;
    }
    void (async () => {
      try {
        const result = await getInvoice({
          apiBaseUrl: getRequiredApiBaseUrl(),
          invoiceId,
        });
        if (!cancelled) {
          setRead(result);
        }
      } catch {
        if (!cancelled) {
          setRead({ known: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invoiceId]);

  if (!read) {
    return (
      <div className="workspace__inner">
        <div className="send-money-card" data-testid="invoice-page-loading">
          <h1 className="transfer-flow__title">Invoice</h1>
        </div>
      </div>
    );
  }

  const view = invoicePageView(read);
  const unknown = view.heading === "Unknown invoice";

  return (
    <div className="workspace__inner">
      <div className="send-money-card" data-testid="invoice-page">
        <h1 className="transfer-flow__title">{view.heading}</h1>
        {unknown ? undefined : (
          <dl data-testid="invoice-fields">
            <div>
              <dt>Asset</dt>
              <dd data-testid="invoice-asset">{view.asset}</dd>
            </div>
            <div>
              <dt>Amount</dt>
              <dd data-testid="invoice-amount">{view.amount}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd data-testid="invoice-description">{view.description}</dd>
            </div>
          </dl>
        )}
      </div>
      {unknown || view.heading !== "Invoice" ? undefined : (
        <InvoicePayPanel
          invoiceId={invoiceId}
          invoice={{
            asset: view.asset,
            amount: view.amount,
            description: view.description,
          }}
        />
      )}
    </div>
  );
}
