import { ShieldCheck } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  invoiceReference,
  type InvoiceReceiptFile,
} from "@/entities/invoice";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";

export function ReceiptSummary(properties: {
  receipt: InvoiceReceiptFile;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice, payment, terms } = properties.receipt;
  const identity = useCatalogAssetIdentity(invoice.asset);
  return (
    <section
      className="pl-receipt-result"
      role="status"
      data-testid="invoice-receipt"
    >
      <div className="pl-receipt-valid">
        <ShieldCheck size={20} aria-hidden="true" />
        {translate("paymentFile.title")}
      </div>
      <div className="pl-order">
        <div>
          <p>{translate("amountPaid")}</p>
          <strong data-testid="receipt-amount">
            {terms.amount} {identity.ticker || invoice.asset}
          </strong>
        </div>
      </div>
      <dl className="pl-info">
        <div>
          <dt>{translate("history.reference")}</dt>
          <dd>{invoiceReference(invoice.invoiceId)}</dd>
        </div>
        <div>
          <dt>{translate("sender")}</dt>
          <dd data-testid="receipt-revealed-address">
            {payment.payerAddress
              ? shortenStellarAddress(payment.payerAddress)
              : translate("unknownSender")}
          </dd>
        </div>
        <div>
          <dt>{translate("paidAt")}</dt>
          <dd data-testid="receipt-paid-at">
            {formatInvoiceExpiry(payment.settledAt)}
          </dd>
        </div>
      </dl>
      <div className="pl-receipt-signer">
        <h3>{translate("recipientLabel")}</h3>
        <p>{translate("paymentFile.compare")}</p>
        <code dir="ltr" data-testid="receipt-recipient">
          {invoice.accountAddress}
        </code>
      </div>
    </section>
  );
}
