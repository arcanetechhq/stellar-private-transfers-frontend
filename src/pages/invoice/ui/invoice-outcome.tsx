import React from "react";
import { thisClientPaymentRecords } from "@/features/pay-invoice";
import { PaidInvoice } from "@/features/invoice-receipt";
import type { InvoicePageView } from "../model/invoice-page-view";
import { InvoiceStatusPage } from "./invoice-status-page";

export function InvoiceOutcome(properties: {
  invoiceId: string;
  view: Exclude<InvoicePageView, { heading: "Invoice" }>;
}): React.JSX.Element {
  const { invoiceId, view } = properties;
  if (view.heading === "Paid invoice") {
    return (
      <PaidInvoice
        invoiceId={invoiceId}
        operationId={thisClientPaymentRecords().read(invoiceId).operationId}
      />
    );
  }
  return <InvoiceStatusPage heading={view.heading} testId="invoice-page" />;
}
