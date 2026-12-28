import { FileCheck2 } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  formatInvoiceExpiry,
  type InvoiceReceiptFile,
} from "@/entities/invoice";
import { shortenStellarAddress } from "@/shared/lib/shorten-stellar-address";

export function ReceiptSummary(properties: {
  receipt: InvoiceReceiptFile;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoice, payment, terms } = properties.receipt;
  const identity = useCatalogAssetIdentity(invoice.asset);
  const rows = [
    {
      label: "amountPaid",
      value: `${terms.amount} ${identity.ticker || invoice.asset}`,
      testId: "receipt-amount",
    },
    {
      label: "sender",
      value: payment.payerAddress
        ? shortenStellarAddress(payment.payerAddress)
        : translate("unknownSender"),
      testId: "receipt-revealed-address",
    },
    {
      label: "recipientLabel",
      value: shortenStellarAddress(invoice.accountAddress),
      testId: "receipt-recipient",
    },
    {
      label: "paidAt",
      value: formatInvoiceExpiry(payment.settledAt),
      testId: "receipt-paid-at",
    },
  ];
  return (
    <div data-testid="invoice-receipt">
      <div className="pl-confirmed pl-success" role="status">
        <span>
          <FileCheck2 size={25} />
        </span>
        <h1>{translate("paymentFile.title")}</h1>
        <p>{translate("paymentFile.notice")}</p>
      </div>
      <dl className="pl-info">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{translate(row.label)}</dt>
            <dd data-testid={row.testId}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
