import React from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Eye } from "lucide-react";
import { PaymentTicket } from "@/shared/ui/payment-composer";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { Destination } from "./identity";

type SummaryProperties = {
  assetId: string;
  amount: string;
  note: string;
  recipient: string;
  preview?: boolean;
  paid?: boolean;
  pending?: boolean;
  expiry?: string;
  identity?: React.ReactNode;
  noteTestId?: string;
  amountTestId?: string;
};

function amountLabelKey(properties: SummaryProperties): string {
  if (properties.paid) {
    return "amountPaid";
  }
  return properties.pending ? "amountSubmitted" : "amountDue";
}

export function PaymentSummary(
  properties: SummaryProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const identity =
    properties.identity ??
    (properties.recipient ? (
      <Destination recipient={properties.recipient} />
    ) : (
      <span>{translate("yourWallet")}</span>
    ));
  return (
    <PaymentTicket
      label={translate(properties.preview ? "preview" : "checkoutTitle")}
      identity={identity}
      badge={
        properties.preview ? (
          <span className="pl-preview">
            <Eye size={15} />
            {translate("preview")}
          </span>
        ) : undefined
      }
      amountLabel={translate(amountLabelKey(properties))}
      formattedAmount={formatInvoiceAmount(properties.amount)}
      assetId={properties.assetId}
      amountTestId={properties.amountTestId}
    >
      <bdi
        {...(properties.noteTestId
          ? { "data-testid": properties.noteTestId }
          : {})}
      >
        {properties.note.trim() || translate("defaultName")}
      </bdi>
      {properties.expiry ? (
        <span className="pl-term">
          <CalendarDays size={15} aria-hidden />
          {properties.expiry}
        </span>
      ) : undefined}
    </PaymentTicket>
  );
}
