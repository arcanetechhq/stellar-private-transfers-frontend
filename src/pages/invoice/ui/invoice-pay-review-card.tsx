import { Info, Loader2, LockKeyhole, Share2 } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useAppSelector } from "@/store";
import { useInvoicePay } from "../model/use-invoice-pay";
import { ShareDialog } from "./details";
import { InvoicePayReviewRows } from "./invoice-pay-review-rows";
import { InvoicePaySourceRow } from "./invoice-pay-source-row";
import { ShareLink } from "./share";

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

function PayReviewShare(properties: {
  paidUrl: string;
  shareOpen: boolean;
  onClose: () => void;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  if (!properties.shareOpen) {
    return undefined;
  }
  return (
    <ShareDialog title={translate("shareReceipt")} close={properties.onClose}>
      <ShareLink
        url={properties.paidUrl}
        urlTestId="invoice-payment-link-url"
        qrTestId="invoice-payment-link-qr"
        cardTestId="invoice-payer-payment-link"
      />
    </ShareDialog>
  );
}

export function PayReviewCard(properties: {
  invoiceId: string;
  amount: string;
  asset: string;
  description: string;
  addressReveal: boolean;
  expiresAt: string | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const identity = useCatalogAssetIdentity(properties.asset);
  const ticker = identity.ticker || properties.asset;
  const walletAddress = useAppSelector(selectWalletPublicKey);
  const model = useInvoicePay({
    invoiceId: properties.invoiceId,
    invoice: {
      known: true,
      asset: properties.asset,
      amount: properties.amount,
      description: properties.description,
      addressReveal: properties.addressReveal,
      expiresAt: properties.expiresAt,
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
      <PayReviewCardBody
        amount={properties.amount}
        ticker={ticker}
        description={properties.description}
        addressReveal={properties.addressReveal}
        expiresAt={properties.expiresAt}
        walletAddress={walletAddress}
        model={model}
        paidUrl={paidUrl}
        onShare={() => {
          setShareOpen(true);
        }}
        recipientGets={translate("recipientGets")}
      />
      {paidUrl ? (
        <PayReviewShare
          paidUrl={paidUrl}
          shareOpen={shareOpen}
          onClose={() => {
            setShareOpen(false);
          }}
        />
      ) : undefined}
    </>
  );
}

function PayReviewCardBody(properties: {
  amount: string;
  ticker: string;
  description: string;
  addressReveal: boolean;
  expiresAt: string | undefined;
  walletAddress: string | undefined;
  model: ReturnType<typeof useInvoicePay>;
  paidUrl: string | undefined;
  onShare: () => void;
  recipientGets: string;
}): React.JSX.Element {
  return (
    <div className="send-money-card" data-testid="invoice-pay-panel">
      <div className="send-review-modal__summary">
        <div>
          <p className="send-review-modal__eyebrow">{properties.recipientGets}</p>
          <p className="send-review-modal__amount">
            {properties.amount} {properties.ticker}
          </p>
        </div>
      </div>
      <InvoicePayReviewRows
        amount={properties.amount}
        ticker={properties.ticker}
        description={properties.description}
        addressReveal={properties.addressReveal}
        expiresAt={properties.expiresAt}
        invoiceLoading={false}
        walletAddress={properties.walletAddress}
        feeDisplay={properties.model.feeDisplay}
        balanceDisplay={properties.model.balanceDisplay}
        balanceReady={properties.model.balanceReady}
        balanceLabel={properties.model.balanceLabel}
      />
      <div className="invoice-pay-controls">
        <InvoicePaySourceRow
          gate={properties.model.gate}
          selectedSource={properties.model.selectedSource}
          lock={properties.model.lock}
          onSelectSource={properties.model.onSelectSource}
        />
        <FrozenReveal
          addressReveal={properties.addressReveal}
          label={properties.model.addressRevealLabel}
        />
      </div>
      <PayReviewNotices model={properties.model} />
      <PayReviewActions
        paidUrl={properties.paidUrl}
        model={properties.model}
        onShare={properties.onShare}
      />
    </div>
  );
}
