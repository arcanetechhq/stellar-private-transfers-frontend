import React from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { InvoicePayReviewRows } from "./invoice-pay-review-rows";
import { PayReviewCard } from "./invoice-pay-review-card";
import { InvoiceStatusPage } from "./invoice-status-page";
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
        addressReveal={false}
        expiresAt={undefined}
        invoiceLoading
        walletAddress={undefined}
        feeDisplay=""
        balanceDisplay=""
        balanceReady={false}
        balanceLabel={translate("privateBalance")}
      />
    </div>
  );
}

function ConfirmBody(properties: { invoiceId: string }): React.JSX.Element {
  const read = useInvoiceRead(properties.invoiceId);
  if (!read) {
    return <ConfirmLoadingCard />;
  }
  const view = invoicePageView(read);
  if (view.heading !== "Invoice") {
    return <InvoiceStatusPage heading={view.heading} testId="invoice-page" />;
  }
  return (
    <PayReviewCard
      invoiceId={properties.invoiceId}
      amount={view.amount}
      asset={view.asset}
      description={view.description}
      addressReveal={view.addressReveal}
      expiresAt={view.expiresAt}
    />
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
          <ConfirmBody invoiceId={invoiceId} />
        </div>
      </div>
    </div>
  );
}

export function InvoiceConfirmPage(): React.JSX.Element {
  return <InvoicePage />;
}
