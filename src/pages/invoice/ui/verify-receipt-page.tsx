import React from "react";
import { useTranslation } from "react-i18next";
import { ReceiptCheck } from "@/features/invoice-receipt";
import "@/shared/styles/payment-links.css";

export function VerifyReceiptPage(): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <main className="pl-public">
      <div className="pl-checkout">
        <div className="pl-payment ui-card">
          <h1 className="pl-dialog-title">{translate("verifyReceipt")}</h1>
          <p className="pl-dialog-subtitle">{translate("receiptIntro")}</p>
          <ReceiptCheck />
        </div>
      </div>
    </main>
  );
}
