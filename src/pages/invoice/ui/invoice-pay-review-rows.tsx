import React from "react";
import { useTranslation } from "react-i18next";
import { formatInvoiceExpiry } from "@/entities/invoice";
import { isStellarTestnet } from "@/features/wallet-onboarding";
import { Skeleton } from "@/shared/ui/skeleton";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";

function ReviewValue(properties: {
  loading: boolean;
  value: string;
  testId?: string;
}): React.JSX.Element {
  if (properties.loading) {
    return <Skeleton className="h-4 w-24 justify-self-end" />;
  }
  return (
    <span {...(properties.testId ? { "data-testid": properties.testId } : {})}>
      {properties.value}
    </span>
  );
}

function ExpiryAndFeeRows(properties: {
  invoiceLoading: boolean;
  expiry: string;
  feeDisplay: string;
  totalDisplay: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <>
      <div className="send-review-detail-row">
        <span>{translate("expiry")}</span>
        <ReviewValue
          loading={properties.invoiceLoading}
          value={properties.expiry}
          testId="invoice-expires"
        />
      </div>
      <div className="send-review-detail-row">
        <span>{translate("fee")}</span>
        <ReviewValue
          loading={!properties.feeDisplay}
          value={properties.feeDisplay}
          testId="invoice-pay-fee"
        />
      </div>
      <div className="send-review-detail-row">
        <span>{translate("total")}</span>
        <ReviewValue
          loading={!properties.totalDisplay}
          value={properties.totalDisplay}
          testId="invoice-pay-total"
        />
      </div>
    </>
  );
}

export function InvoicePayReviewRows(properties: {
  amount: string;
  ticker: string;
  description: string;
  recipient: string;
  expiresAt: string | undefined;
  invoiceLoading: boolean;
  feeDisplay: string;
  totalDisplay: string;
  balanceDisplay: string;
  balanceReady: boolean;
  balanceLabel: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const recipient = properties.recipient
    ? shortenStellarAddress(properties.recipient)
    : "";
  const expiry = properties.expiresAt
    ? formatInvoiceExpiry(properties.expiresAt)
    : translate("noExpiry");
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
        <span>{translate("network")}</span>
        <ReviewValue
          loading={properties.invoiceLoading}
          value={translate(isStellarTestnet() ? "testnet" : "mainnet")}
        />
      </div>
      <div className="send-review-detail-row">
        <span>{translate("amount")}</span>
        <ReviewValue
          loading={properties.invoiceLoading}
          value={`${properties.amount} ${properties.ticker}`}
        />
      </div>
      <div className="send-review-detail-row">
        <span>{properties.balanceLabel}</span>
        <ReviewValue
          loading={!properties.balanceReady}
          value={`${properties.balanceDisplay} ${properties.ticker}`}
          testId="invoice-pay-balance"
        />
      </div>
      <div className="send-review-detail-row">
        <span>{translate("recipientLabel")}</span>
        <ReviewValue
          loading={properties.invoiceLoading || !recipient}
          value={recipient}
          testId="invoice-pay-recipient"
        />
      </div>
      <ExpiryAndFeeRows
        invoiceLoading={properties.invoiceLoading}
        expiry={expiry}
        feeDisplay={properties.feeDisplay}
        totalDisplay={properties.totalDisplay}
      />
    </div>
  );
}
