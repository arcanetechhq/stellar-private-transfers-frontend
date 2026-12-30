import { Check } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import type { OpenedTerms } from "@/entities/invoice";
import { DownloadReceipt } from "./download-receipt";

export function PaidInvoice(properties: {
  invoiceId: string;
  operationId: string | undefined;
  terms: OpenedTerms | undefined;
  children: React.ReactNode;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="contents" data-testid="invoice-paid">
      <div className="pl-confirmed pl-success" role="status">
        <span>
          <Check size={25} />
        </span>
        <h1>{translate("paymentConfirmed.title")}</h1>
        <p>{translate("paymentConfirmed.notice")}</p>
      </div>
      {properties.children}
      {properties.terms ? (
        <DownloadReceipt
          invoiceId={properties.invoiceId}
          operationId={properties.operationId}
          terms={properties.terms}
        />
      ) : undefined}
    </div>
  );
}
