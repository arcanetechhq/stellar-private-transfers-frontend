import { Info } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "@/entities/invoice";
import type { PayInvoiceModel } from "@/features/pay-invoice";
import { ordinaryUnregisteredNotice } from "@/shared/lib/transfer/ordinary-unregistered-notice";

function Notice(properties: {
  title: string;
  text: string;
  testId: string;
}): React.JSX.Element {
  return (
    <div
      className="transfer-privacy-notice transfer-privacy-notice--warning"
      data-testid={properties.testId}
      role="status"
    >
      <Info className="transfer-privacy-notice__icon" aria-hidden="true" />
      <div>
        <p className="transfer-privacy-notice__title">{properties.title}</p>
        <p className="transfer-privacy-notice__text">{properties.text}</p>
      </div>
    </div>
  );
}

function StatusNotice(properties: {
  status: InvoiceStatus;
  isPaying: boolean;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  if (properties.status === "submitting") {
    return (
      <Notice
        title={translate("submitting.title")}
        text={translate("submitting.notice")}
        testId="invoice-submitting-notice"
      />
    );
  }
  if (properties.status === "reserved" && !properties.isPaying) {
    return (
      <Notice
        title={translate("reserved.title")}
        text={translate("reserved.notice")}
        testId="invoice-reserved-notice"
      />
    );
  }
  return undefined;
}

export function PayReviewNotices(properties: {
  status: InvoiceStatus;
  model: PayInvoiceModel;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { status, model } = properties;
  const unregistered = ordinaryUnregisteredNotice();
  const isUnconfirmed =
    status === "free" &&
    model.gate.source !== "none" &&
    !model.isConfirmedByServer;
  return (
    <>
      <StatusNotice status={status} isPaying={model.isPaying} />
      {model.isPayeeUnregistered ? (
        <Notice
          title={unregistered.title}
          text={unregistered.description}
          testId="invoice-unregistered-notice"
        />
      ) : undefined}
      {isUnconfirmed ? (
        <Notice
          title={translate("unconfirmed.title")}
          text={translate("unconfirmed.notice")}
          testId="invoice-unconfirmed-notice"
        />
      ) : undefined}
      {model.errorMessage ? (
        <p className="send-money-error" role="alert">
          {model.errorMessage}
        </p>
      ) : undefined}
    </>
  );
}
