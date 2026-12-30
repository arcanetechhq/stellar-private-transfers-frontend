import React from "react";
import { type OwnPayment, useOwnPayment } from "@/features/pay-invoice";
import { InvoiceStatusPage } from "./invoice-status-page";
import { SentPaymentCard } from "./sent-payment-card";
import { UnsettledPaymentCard } from "./unsettled-payment-card";

export function OwnPaymentCard(properties: {
  payment: Pick<
    OwnPayment,
    "sent" | "unsettled" | "forgetUnsettled" | "retryCollectLink"
  >;
  isInvoiceClosed: boolean;
  children: React.JSX.Element;
}): React.JSX.Element {
  const { payment, isInvoiceClosed, children } = properties;
  if (payment.sent) {
    return (
      <SentPaymentCard
        sent={payment.sent}
        retryCollectLink={payment.retryCollectLink}
      />
    );
  }
  if (payment.unsettled) {
    return (
      <UnsettledPaymentCard
        canPayAgain={payment.unsettled.canPayAgain}
        isInvoiceClosed={isInvoiceClosed}
        payAgain={payment.forgetUnsettled}
      />
    );
  }
  return children;
}

export function ExpiredInvoice(properties: {
  invoiceId: string;
}): React.JSX.Element {
  const payment = useOwnPayment({ invoiceId: properties.invoiceId });
  return (
    <OwnPaymentCard payment={payment} isInvoiceClosed>
      <InvoiceStatusPage heading="Expired invoice" testId="invoice-page" />
    </OwnPaymentCard>
  );
}
