import React from "react";
import { thisClientPaymentRecords } from "@/features/pay-invoice";
import { PaidInvoice } from "@/features/invoice-receipt";
import type { InvoicePageView } from "../model/invoice-page-view";
import type { KnownInvoice, OpenedTerms } from "@/entities/invoice";
import { InvoiceStatusPage } from "./invoice-status-page";

function openedTerms(
  invoice: KnownInvoice | undefined,
): OpenedTerms | undefined {
  if (!invoice?.seal) {
    return undefined;
  }
  const { amount, description, seal } = invoice;
  const { amountSalt, descriptionSalt } = seal;
  return { amount, description, amountSalt, descriptionSalt };
}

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
        terms={openedTerms(view.invoice)}
      />
    );
  }
  return <InvoiceStatusPage heading={view.heading} testId="invoice-page" />;
}
