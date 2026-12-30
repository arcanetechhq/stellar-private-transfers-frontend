import { Clock3 } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";

export function UnsettledPaymentCard(properties: {
  canPayAgain: boolean;
  isInvoiceClosed: boolean;
  payAgain: () => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { canPayAgain, isInvoiceClosed, payAgain } = properties;
  const unknownText = isInvoiceClosed ? "unknownClosed" : "unknown";
  return (
    <div className="send-money-card" data-testid="invoice-payment-unsettled">
      <div className="pl-confirmed" role="status">
        <span>
          <Clock3 size={25} />
        </span>
        <h1>{translate("paymentUnsettled.title")}</h1>
        <p>
          {translate(
            canPayAgain
              ? `paymentUnsettled.${unknownText}`
              : "paymentUnsettled.waiting",
          )}
        </p>
      </div>
      {canPayAgain && !isInvoiceClosed ? (
        <button
          type="button"
          className="pl-secondary"
          data-testid="invoice-pay-again"
          onClick={payAgain}
        >
          {translate("paymentUnsettled.payAgain")}
        </button>
      ) : undefined}
    </div>
  );
}
