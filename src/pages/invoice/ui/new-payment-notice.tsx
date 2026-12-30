import { CircleCheck, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import type { HistoryInvoice } from "@/entities/invoice";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";

// NOTE: Only a payment that arrives while the page is open counts. The first history read is the starting point.
function useNewPayment(invoices: HistoryInvoice[] | undefined) {
  const seen = useRef<Set<string>>(undefined);
  const [received, setReceived] = useState<HistoryInvoice>();
  useEffect(() => {
    if (!invoices) {
      return;
    }
    const paid = invoices.filter((invoice) => invoice.status === "paid");
    const known = seen.current;
    seen.current = new Set(paid.map((invoice) => invoice.invoiceId));
    const fresh = known && paid.find((item) => !known.has(item.invoiceId));
    if (fresh) {
      setReceived(fresh);
    }
  }, [invoices]);
  return { received, dismiss: () => setReceived(undefined) };
}

function Notice(properties: {
  invoice: HistoryInvoice;
  open: () => void;
  dismiss: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation(["paymentLinks", "common"]);
  const { asset, amount, description } = properties.invoice;
  const identity = useCatalogAssetIdentity(asset);
  const value = amount === undefined ? "—" : formatInvoiceAmount(amount);
  return (
    <div role="status" className="pl-notice">
      <CircleCheck size={19} />
      <button type="button" onClick={properties.open}>
        {translate("newPayment", {
          amount: `${value} ${identity.ticker}`,
          name: description || translate("defaultName"),
        })}
      </button>
      <button
        type="button"
        aria-label={translate("common:a11y.close")}
        onClick={properties.dismiss}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function NewPaymentNotice(properties: {
  invoices: HistoryInvoice[] | undefined;
  open: (invoiceId: string) => void;
}): React.JSX.Element | undefined {
  const { received, dismiss } = useNewPayment(properties.invoices);
  if (!received) {
    return undefined;
  }
  return (
    <Notice
      invoice={received}
      dismiss={dismiss}
      open={() => {
        properties.open(received.invoiceId);
        dismiss();
      }}
    />
  );
}
