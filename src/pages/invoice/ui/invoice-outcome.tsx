import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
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

// NOTE: The server does not know payments it cannot confirm. The payer still needs that payment and the link with which the payee collects it.
function OwnPaymentLink(properties: {
  invoiceId: string;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const { hash } = useLocation();
  const { invoiceId } = properties;
  const { sent, unsettled } = thisClientPaymentRecords().read(invoiceId);
  if (!sent && !unsettled) {
    return undefined;
  }
  return (
    <Link
      to={{ pathname: `/pay/${invoiceId}/confirm`, hash }}
      className="pl-secondary"
      data-testid="invoice-own-payment"
    >
      {translate("yourPayment")}
    </Link>
  );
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
  return (
    <>
      <InvoiceStatusPage heading={view.heading} testId="invoice-page" />
      {view.heading === "Cancelled invoice" ||
      view.heading === "Expired invoice" ? (
        <OwnPaymentLink invoiceId={invoiceId} />
      ) : undefined}
    </>
  );
}
