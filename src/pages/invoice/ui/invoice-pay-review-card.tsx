import { Loader2, LockKeyhole } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { useCatalogAssetIdentity } from "@/entities/asset";
import type { KnownInvoice } from "@/entities/invoice";
import { type PayInvoiceModel, usePayInvoice } from "@/features/pay-invoice";
import { useAppDispatch } from "@/store";
import { TransferAssetBadge } from "@/shared/ui/transfer-asset-badge";
import { paymentSenders } from "../lib/payment-senders";
import { FrozenReveal } from "./frozen-reveal";
import { InvoicePayReviewRows } from "./invoice-pay-review-rows";
import { InvoicePaySourceRow } from "./invoice-pay-source-row";
import { InvoiceStatusPage } from "./invoice-status-page";
import { OwnPaymentCard } from "./own-payment-card";
import { PayReviewNotices } from "./pay-review-notices";

function PayButton(properties: { model: PayInvoiceModel }): React.JSX.Element {
  const { model } = properties;
  return (
    <button
      type="button"
      className="send-money-continue"
      data-testid="invoice-pay-button"
      disabled={!model.canPay}
      onClick={() => {
        void model.pay();
      }}
    >
      {model.isBusy ? (
        <Loader2 className="animate-spin" size={18} />
      ) : (
        <LockKeyhole size={18} />
      )}
      {model.buttonLabel}
    </button>
  );
}

function PayAction(properties: {
  ticker: string;
  model: PayInvoiceModel;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { pathname, hash } = useLocation();
  const { gate, selectedSource, isBusy } = properties.model;
  const isShort =
    !isBusy &&
    selectedSource === "private" &&
    !gate.canPay &&
    gate.reason === "insufficient_balance";
  if (!isShort) {
    return <PayButton model={properties.model} />;
  }
  return (
    <>
      <p className="pl-needed" data-testid="invoice-pay-needed">
        {translate("privateNeeded", {
          amount: properties.model.neededDisplay,
          asset: properties.ticker,
        })}
      </p>
      <Link
        to={"/deposit?assetId=" + encodeURIComponent(properties.ticker)}
        state={{ invoiceReturn: { pathname, hash } }}
        className="send-money-continue"
        data-testid="invoice-pay-deposit"
      >
        {translate("depositToPay", { asset: properties.ticker })}
      </Link>
    </>
  );
}

function PayReviewCardBody(properties: {
  invoice: KnownInvoice;
  model: PayInvoiceModel;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice, model } = properties;
  const identity = useCatalogAssetIdentity(invoice.asset);
  const ticker = identity.ticker || invoice.asset;
  return (
    <>
      <div className="send-money-card" data-testid="invoice-pay-panel">
        <div className="send-review-modal__summary">
          <div>
            <p className="send-review-modal__eyebrow">
              {translate("recipientGets")}
            </p>
            <p className="send-review-modal__amount">
              {invoice.amount} {ticker}
            </p>
          </div>
          {ticker ? (
            <TransferAssetBadge
              asset={{ assetId: ticker, logoUrl: identity.logoUrl }}
            />
          ) : undefined}
        </div>
        <InvoicePayReviewRows
          ticker={ticker}
          description={invoice.description}
          recipient={invoice.accountAddress}
          expiresAt={invoice.expiresAt}
          invoiceLoading={false}
          feeDisplay={model.feeDisplay}
          totalDisplay={model.totalDisplay}
          balanceDisplay={model.balanceDisplay}
          balanceReady={model.isBalanceReady}
          balanceLabel={translate(
            model.selectedSource === "public"
              ? "publicBalance"
              : "privateBalance",
          )}
        />
        <div className="invoice-pay-controls">
          <InvoicePaySourceRow
            gate={model.gate}
            selectedSource={model.selectedSource}
            isBusy={model.isBusy}
            onSelectSource={model.selectSource}
          />
          <FrozenReveal addressReveal={invoice.addressReveal} />
        </div>
        <small>{translate("paymentSharing")}</small>
        <PayReviewNotices status={invoice.status} model={model} />
      </div>
      <PayAction ticker={ticker} model={model} />
    </>
  );
}

export function PayReviewCard(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
  closedAs?: "Expired invoice" | "Cancelled invoice";
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const dispatch = useAppDispatch();
  const model = usePayInvoice({
    ...properties,
    senders: paymentSenders(dispatch),
  });
  return (
    <OwnPaymentCard
      payment={model.payment}
      isInvoiceClosed={Boolean(properties.closedAs)}
    >
      {properties.closedAs && !model.isPaying ? (
        <InvoiceStatusPage
          heading={properties.closedAs}
          testId="invoice-page"
        />
      ) : (
        <PayReviewCardBody invoice={properties.invoice} model={model} />
      )}
    </OwnPaymentCard>
  );
}
