import React from "react";
import { useTranslation } from "react-i18next";
import { isStellarTestnet } from "@/features/wallet-onboarding";
import { Skeleton } from "@/shared/ui/skeleton";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { formatInvoiceExpiry } from "../lib/format-invoice-expiry";

function ReviewValue(properties: {
  loading: boolean;
  value: string;
  testId?: string;
}): React.JSX.Element {
  if (properties.loading) {
    return <Skeleton className="h-4 w-24" />;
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
          value={properties.feeDisplay || "—"}
          testId="invoice-pay-fee"
        />
      </div>
    </>
  );
}

export function InvoicePayReviewRows(properties: {
  amount: string;
  ticker: string;
  description: string;
  addressReveal: boolean;
  expiresAt: string | undefined;
  invoiceLoading: boolean;
  walletAddress: string | undefined;
  feeDisplay: string;
  balanceDisplay: string;
  balanceReady: boolean;
  balanceLabel: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const revealedSender = properties.walletAddress
    ? shortenStellarAddress(properties.walletAddress)
    : "";
  const sender = properties.addressReveal
    ? revealedSender
    : translate("unknownSender");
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
        <span>{translate("sender")}</span>
        <ReviewValue
          loading={properties.invoiceLoading}
          value={sender}
          testId="invoice-pay-sender"
        />
      </div>
      <ExpiryAndFeeRows
        invoiceLoading={properties.invoiceLoading}
        expiry={expiry}
        feeDisplay={properties.feeDisplay}
      />
    </div>
  );
}
