import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useCatalogAssetIdentity } from "@/entities/asset";
import { invoiceSharePath, invoiceShareUrl } from "@/entities/invoice";
import { selectWalletPublicKey } from "@/entities/wallet";
import { CancelInvoice } from "@/features/cancel-invoice";
import { useAppSelector } from "@/store";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { type MyInvoice, useMyInvoices } from "../lib/use-my-invoices";

function CopyLink(properties: { url: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [isCopied, setIsCopied] = useState(false);
  return (
    <button
      type="button"
      className="pl-secondary"
      onClick={() => {
        void navigator.clipboard.writeText(properties.url).then(() => {
          setIsCopied(true);
        });
      }}
    >
      {translate(isCopied ? "mine.copied" : "mine.copy")}
    </button>
  );
}

function InvoiceRow(properties: {
  own: MyInvoice;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, key, invoice } = properties.own;
  const identity = useCatalogAssetIdentity(invoice.asset);
  const isOpen = invoice.status === "free" || invoice.status === "reserved";
  return (
    <li className="pl-mine-row" data-testid="my-invoice">
      <div>
        <strong>
          {formatInvoiceAmount(invoice.amount)}{" "}
          {identity.ticker || invoice.asset}
        </strong>
        <p dir="auto">{invoice.description || translate("defaultName")}</p>
        <small>{translate(`mine.status.${invoice.status}`)}</small>
      </div>
      <div className="pl-mine-actions">
        <CopyLink
          url={invoiceShareUrl({
            origin: globalThis.location.origin,
            invoiceId,
            key,
          })}
        />
        <Link className="pl-secondary" to={invoiceSharePath(invoiceId, key)}>
          {translate("mine.open")}
        </Link>
        {isOpen ? (
          <CancelInvoice
            invoiceId={invoiceId}
            payeeAccountAddress={invoice.accountAddress}
            refresh={properties.refresh}
          />
        ) : undefined}
      </div>
    </li>
  );
}

export function MyInvoices(): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("paymentLinks");
  const wallet = useAppSelector(selectWalletPublicKey)?.trim();
  const { invoices, refresh } = useMyInvoices(wallet);
  if (invoices.length === 0) {
    return undefined;
  }
  return (
    <section className="pl-mine ui-card" data-testid="my-invoices">
      <h2>{translate("mine.title")}</h2>
      <p>{translate("mine.notice")}</p>
      <ul>
        {invoices.map((own) => (
          <InvoiceRow key={own.invoiceId} own={own} refresh={refresh} />
        ))}
      </ul>
    </section>
  );
}
