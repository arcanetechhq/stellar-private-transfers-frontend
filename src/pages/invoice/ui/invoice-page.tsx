import { Info, Loader2, LockKeyhole, Share2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { invoicePageView } from "../model/invoice-page-view";
import { useInvoicePay } from "../model/use-invoice-pay";
import { useInvoiceRead } from "../lib/use-invoice-read";
import { ShareDialog } from "./details";
import { InvoicePaySourceRow } from "./invoice-pay-source-row";
import { ShareLink } from "./share";
import "@/shared/styles/transfer-flow.css";
import "./payment-link-review.css";
import "@/shared/styles/payment-links.css";

function FrozenReveal(properties: {
  addressReveal: boolean;
  label: string;
}): React.JSX.Element {
  return (
    <label className="pl-reveal" data-testid="invoice-address-reveal">
      <input
        type="checkbox"
        checked={properties.addressReveal}
        disabled
        readOnly
      />
      <span>{properties.label}</span>
    </label>
  );
}

function PayReviewDetails(properties: {
  description: string;
  model: ReturnType<typeof useInvoicePay>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <div className="send-review-details">
      {properties.description ? (
        <div className="send-review-detail-row">
          <span>{translate("note")}</span>
          <span dir="auto" data-testid="invoice-description">
            {properties.description}
          </span>
        </div>
      ) : undefined}
      <div className="send-review-detail-row">
        <span>{translate("fee")}</span>
        <span data-testid="invoice-pay-fee">
          {properties.model.feeDisplay || "—"}
        </span>
      </div>
    </div>
  );
}

function PayReviewNotices(properties: {
  model: ReturnType<typeof useInvoicePay>;
}): React.JSX.Element {
  return (
    <>
      {properties.model.unregisteredNotice ? (
        <div
          className="transfer-privacy-notice transfer-privacy-notice--warning"
          data-testid="invoice-unregistered-notice"
        >
          <Info className="transfer-privacy-notice__icon" aria-hidden="true" />
          <div>
            <p className="transfer-privacy-notice__title">
              {properties.model.unregisteredNotice.title}
            </p>
            <p className="transfer-privacy-notice__text">
              {properties.model.unregisteredNotice.description}
            </p>
          </div>
        </div>
      ) : undefined}
      {properties.model.errorMessage ? (
        <p className="send-money-error" role="alert">
          {properties.model.errorMessage}
        </p>
      ) : undefined}
    </>
  );
}

function PayReviewActions(properties: {
  paidUrl: string | undefined;
  model: ReturnType<typeof useInvoicePay>;
  onShare: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  if (properties.paidUrl) {
    return (
      <button
        type="button"
        className="send-money-continue"
        data-testid="invoice-share-receipt"
        onClick={properties.onShare}
      >
        <Share2 size={18} />
        {translate("shareAction")}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="send-money-continue"
      data-testid="invoice-pay-button"
      disabled={properties.model.payButtonDisabled}
      onClick={() => {
        void properties.model.onPay();
      }}
    >
      {properties.model.lock === "locked" ? (
        <Loader2 className="animate-spin" size={18} />
      ) : (
        <LockKeyhole size={18} />
      )}
      {properties.model.payButtonLabel}
    </button>
  );
}

function PayReviewCard(properties: {
  invoiceId: string;
  amount: string;
  asset: string;
  description: string;
  addressReveal: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const identity = useCatalogAssetIdentity(properties.asset);
  const ticker = identity.ticker || properties.asset;
  const model = useInvoicePay({
    invoiceId: properties.invoiceId,
    invoice: {
      known: true,
      asset: properties.asset,
      amount: properties.amount,
      description: properties.description,
      addressReveal: properties.addressReveal,
    },
  });
  const paidUrl = model.payerPayments.latest?.paymentLinkUrl;
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => {
    if (paidUrl) {
      setShareOpen(true);
    }
  }, [paidUrl]);
  return (
    <>
      <div className="send-money-card" data-testid="invoice-pay-panel">
        <div className="send-review-modal__summary">
          <div>
            <p className="send-review-modal__eyebrow">
              {translate("recipientGets")}
            </p>
            <p className="send-review-modal__amount">
              {properties.amount} {ticker}
            </p>
          </div>
        </div>
        <PayReviewDetails description={properties.description} model={model} />
        <div className="invoice-pay-controls">
          <InvoicePaySourceRow
            gate={model.gate}
            selectedSource={model.selectedSource}
            lock={model.lock}
            onSelectSource={model.onSelectSource}
          />
          <FrozenReveal
            addressReveal={properties.addressReveal}
            label={model.addressRevealLabel}
          />
        </div>
        <PayReviewNotices model={model} />
        <PayReviewActions
          paidUrl={paidUrl}
          model={model}
          onShare={() => {
            setShareOpen(true);
          }}
        />
      </div>
      {paidUrl && shareOpen ? (
        <ShareDialog
          title={translate("shareReceipt")}
          close={() => {
            setShareOpen(false);
          }}
        >
          <ShareLink
            url={paidUrl}
            urlTestId="invoice-payment-link-url"
            qrTestId="invoice-payment-link-qr"
            cardTestId="invoice-payer-payment-link"
          />
        </ShareDialog>
      ) : undefined}
    </>
  );
}

export function InvoicePage(): React.JSX.Element {
  const { invoiceId = "" } = useParams();
  const { t: translate } = useTranslation("paymentLinks");
  const read = useInvoiceRead(invoiceId);
  if (!read) {
    return (
      <div className="workspace__inner">
        <p role="status">{translate("loading")}</p>
      </div>
    );
  }
  const view = invoicePageView(read);
  return (
    <div className="workspace__inner">
      <div className="transfer-route">
        <div
          className="transfer-flow payment-link-review"
          data-testid="invoice-page"
        >
          <h2 className="transfer-flow__title">{translate("reviewTitle")}</h2>
          {view.heading === "Invoice" ? (
            <PayReviewCard
              invoiceId={invoiceId}
              amount={view.amount}
              asset={view.asset}
              description={view.description}
              addressReveal={view.addressReveal}
            />
          ) : (
            <p role="alert">{translate("missing")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function InvoiceConfirmPage(): React.JSX.Element {
  return <InvoicePage />;
}
