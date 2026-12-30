import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { thisClientPaymentRecords } from "@/features/pay-invoice";
import { PaidInvoice } from "@/features/invoice-receipt";
import type { InvoicePageView } from "../model/invoice-page-view";
import {
  formatInvoiceExpiry,
  invoiceReference,
  type KnownInvoice,
  type OpenedTerms,
} from "@/entities/invoice";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { PaymentSummary } from "./summary";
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

function InvoiceInfo(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { expiresAt } = properties.invoice;
  return (
    <dl className="pl-info">
      <div>
        <dt>{translate("reference")}</dt>
        <dd data-testid="receipt-reference">
          {invoiceReference(properties.invoiceId)}
        </dd>
      </div>
      <div>
        <dt>{translate("expiry")}</dt>
        <dd data-testid="receipt-expires">
          {expiresAt ? formatInvoiceExpiry(expiresAt) : translate("noExpiry")}
        </dd>
      </div>
    </dl>
  );
}

function PaidOrder(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
}): React.JSX.Element {
  const { invoice } = properties;
  const identity = useCatalogAssetIdentity(invoice.asset);
  return (
    <>
      <PaymentSummary
        paid
        amount={invoice.amount}
        assetId={identity.ticker || invoice.asset}
        note={invoice.description}
        recipient={invoice.accountAddress}
        amountTestId="receipt-amount"
      />
      <InvoiceInfo invoiceId={properties.invoiceId} invoice={invoice} />
    </>
  );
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
      >
        {view.invoice ? (
          <PaidOrder invoiceId={invoiceId} invoice={view.invoice} />
        ) : undefined}
      </PaidInvoice>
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
