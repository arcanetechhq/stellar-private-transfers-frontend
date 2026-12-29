import { Loader2, LockKeyhole } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import type { KnownInvoice } from "@/entities/invoice";
import { type PayInvoiceModel, usePayInvoice } from "@/features/pay-invoice";
import { useAppDispatch } from "@/store";
import { paymentSenders } from "../lib/payment-senders";
import { FrozenReveal } from "./frozen-reveal";
import { InvoicePayReviewRows } from "./invoice-pay-review-rows";
import { InvoicePaySourceRow } from "./invoice-pay-source-row";
import { PayReviewNotices } from "./pay-review-notices";
import { SentPaymentCard } from "./sent-payment-card";
import { UnsettledPaymentCard } from "./unsettled-payment-card";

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

function PayReviewCardBody(properties: {
  invoice: KnownInvoice;
  model: PayInvoiceModel;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice, model } = properties;
  const identity = useCatalogAssetIdentity(invoice.asset);
  const ticker = identity.ticker || invoice.asset;
  return (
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
      </div>
      <InvoicePayReviewRows
        amount={invoice.amount}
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
      <PayReviewNotices status={invoice.status} model={model} />
      <PayButton model={model} />
    </div>
  );
}

export function PayReviewCard(properties: {
  invoiceId: string;
  invoice: KnownInvoice;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const dispatch = useAppDispatch();
  const model = usePayInvoice({
    ...properties,
    senders: paymentSenders(dispatch),
  });
  if (model.sent) {
    return (
      <SentPaymentCard
        sent={model.sent}
        retryCollectLink={model.retryCollectLink}
      />
    );
  }
  if (model.unsettled) {
    return (
      <UnsettledPaymentCard
        canPayAgain={model.unsettled.canPayAgain}
        payAgain={model.payAgain}
      />
    );
  }
  return <PayReviewCardBody invoice={properties.invoice} model={model} />;
}
