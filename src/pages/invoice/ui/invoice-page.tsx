import React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { ReceiptFilePicker } from "@/features/invoice-receipt";
import { InvoiceOutcome } from "./invoice-outcome";
import { ExpiredInvoice } from "./own-payment-card";
import { InvoicePayReviewRows } from "./invoice-pay-review-rows";
import { PayReviewCard } from "./invoice-pay-review-card";
import "@/shared/styles/transfer-flow.css";
import "./payment-link-review.css";
import "@/shared/styles/payment-links.css";

function ConfirmLoadingCard(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="send-money-card" data-testid="invoice-pay-panel">
      <InvoicePayReviewRows
        amount=""
        ticker=""
        description=""
        recipient=""
        expiresAt={undefined}
        invoiceLoading
        feeDisplay=""
        totalDisplay=""
        balanceDisplay=""
        balanceReady={false}
        balanceLabel={translate("privateBalance")}
      />
    </div>
  );
}

function ConfirmBody(properties: { invoiceId: string }): React.JSX.Element {
  const { read, refresh } = useInvoiceRead(properties.invoiceId);
  if (!read) {
    return <ConfirmLoadingCard />;
  }
  const view = invoicePageView(read);
  const { invoiceId } = properties;
  if (view.heading === "Invoice") {
    return (
      <PayReviewCard
        invoiceId={invoiceId}
        invoice={view.invoice}
        refresh={refresh}
      />
    );
  }
  if (
    view.heading !== "Expired invoice" &&
    view.heading !== "Cancelled invoice"
  ) {
    return (
      <>
        <div className="pl-payment ui-card">
          <InvoiceOutcome invoiceId={invoiceId} view={view} />
        </div>
        {view.heading === "Paid invoice" ? (
          <ReceiptFilePicker invoiceId={invoiceId} />
        ) : undefined}
      </>
    );
  }
  return view.invoice ? (
    <PayReviewCard
      invoiceId={invoiceId}
      invoice={view.invoice}
      closedAs={view.heading}
      refresh={refresh}
    />
  ) : (
    <ExpiredInvoice invoiceId={invoiceId} />
  );
}

export function InvoicePage(): React.JSX.Element {
  const { invoiceId = "" } = useParams();
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="workspace__inner">
      <div className="transfer-route">
        <div
          className="transfer-flow payment-link-review"
          data-testid="invoice-page"
        >
          <h2 className="transfer-flow__title">{translate("reviewTitle")}</h2>
          <ConfirmBody key={invoiceId} invoiceId={invoiceId} />
        </div>
      </div>
    </div>
  );
}

export function InvoiceConfirmPage(): React.JSX.Element {
  return <InvoicePage />;
}
