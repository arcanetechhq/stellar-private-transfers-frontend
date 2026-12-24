import React from "react";
import { useTranslation } from "react-i18next";
import { Eye } from "lucide-react";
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
  noteTestId?: string;
};

export function PaymentSummary(
  properties: SummaryProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <PaymentTicket
      label={translate(properties.preview ? "preview" : "checkoutTitle")}
      identity={
        properties.recipient ? (
          <Destination recipient={properties.recipient} />
        ) : (
          <span>{translate("yourWallet")}</span>
        )
      }
      badge={
        properties.preview ? (
          <span className="pl-preview">
            <Eye size={15} />
            {translate("preview")}
          </span>
        ) : undefined
      }
      amountLabel={translate(properties.paid ? "amountPaid" : "amountDue")}
      formattedAmount={formatInvoiceAmount(properties.amount)}
      assetId={properties.assetId}
    >
      <bdi
        {...(properties.noteTestId
          ? { "data-testid": properties.noteTestId }
          : {})}
      >
        {properties.note.trim() || translate("defaultName")}
      </bdi>
    </PaymentTicket>
  );
}
