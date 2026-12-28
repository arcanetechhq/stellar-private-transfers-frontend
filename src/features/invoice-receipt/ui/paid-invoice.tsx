import { Check } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { InvoiceReceiptFile, OpenedTerms } from "@/entities/invoice";
import { DownloadReceipt } from "./download-receipt";
import { ReceiptFilePicker } from "./receipt-file-picker";
import { ReceiptSummary } from "./receipt-summary";

export function PaidInvoice(properties: {
  invoiceId: string;
  operationId: string | undefined;
  terms: OpenedTerms | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [receipt, setReceipt] = useState<InvoiceReceiptFile | undefined>();
  if (receipt) {
    return <ReceiptSummary receipt={receipt} />;
  }
  return (
    <div data-testid="invoice-paid">
      <div className="pl-confirmed pl-success" role="status">
        <span>
          <Check size={25} />
        </span>
        <h1>{translate("paymentConfirmed.title")}</h1>
        <p>{translate("paymentConfirmed.notice")}</p>
      </div>
      <div className="pl-actions pl-paid-actions">
        {properties.terms ? (
          <DownloadReceipt
            invoiceId={properties.invoiceId}
            operationId={properties.operationId}
            terms={properties.terms}
          />
        ) : undefined}
        <ReceiptFilePicker
          invoiceId={properties.invoiceId}
          onVerified={setReceipt}
        />
      </div>
    </div>
  );
}
