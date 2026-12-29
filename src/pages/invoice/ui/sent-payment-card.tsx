import { Clock3, Loader2 } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SentPayment } from "@/features/pay-invoice";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";
import { ShareLink } from "./share";

function CollectLinkRetry(properties: {
  retry: (() => Promise<void>) | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [isRetrying, setIsRetrying] = useState(false);
  const { retry } = properties;
  if (!retry) {
    return <p role="alert">{translate("collectLinkFailed")}</p>;
  }
  return (
    <>
      <p role="alert">{translate("collectLinkFailed")}</p>
      <button
        type="button"
        className="pl-primary"
        data-testid="invoice-collect-link-retry"
        disabled={isRetrying}
        onClick={() => {
          setIsRetrying(true);
          void retry().finally(() => {
            setIsRetrying(false);
          });
        }}
      >
        {isRetrying ? (
          <Loader2 className="animate-spin" size={18} />
        ) : undefined}
        {translate("retry")}
      </button>
    </>
  );
}

export function SentPaymentCard(properties: {
  sent: SentPayment;
  retryCollectLink: (() => Promise<void>) | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { sent } = properties;
  return (
    <div className="send-money-card" data-testid="invoice-payment-sent">
      <div className="pl-confirmed" role="status">
        <span>
          <Clock3 size={25} />
        </span>
        <h1>{translate("paymentSent.title")}</h1>
        <p>{translate("paymentSent.notice")}</p>
      </div>
      <dl className="pl-info">
        <div>
          <dt>{translate("transaction")}</dt>
          <dd
            data-testid="invoice-sent-transaction"
            title={sent.transactionId}
          >
            {shortenStellarAddress(sent.transactionId)}
          </dd>
        </div>
      </dl>
      {sent.paymentLinkUrl ? (
        <>
          <p>{translate("collectLinkHint")}</p>
          <ShareLink
            url={sent.paymentLinkUrl}
            urlTestId="invoice-payment-link-url"
            qrTestId="invoice-payment-link-qr"
            cardTestId="invoice-payer-payment-link"
          />
        </>
      ) : undefined}
      {sent.escrowNonce && !sent.paymentLinkUrl ? (
        <CollectLinkRetry retry={properties.retryCollectLink} />
      ) : undefined}
    </div>
  );
}
