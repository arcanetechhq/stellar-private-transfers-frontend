import React, { useState } from "react";
import { Check, ChevronRight, Copy, Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  type HistoryInvoice,
  invoiceReference,
  invoiceSharePath,
  invoiceShareUrl,
} from "@/entities/invoice";
import { CancelInvoice } from "@/features/cancel-invoice";
import { CurrencyIcon } from "@/shared/ui/payment-composer";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";

const STATUS_TONE = {
  free: "active",
  reserved: "pending",
  submitting: "processing",
  paid: "paid",
  cancelled: "cancelled",
  expired: "expired",
} as const;

const listDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatListDate(value: string | undefined): string {
  return value ? listDate.format(new Date(value)) : "";
}

function CopyLink(properties: { url: string }): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const [isCopied, setIsCopied] = useState(false);
  const label = translate(isCopied ? "copied" : "copy");
  return (
    <button
      type="button"
      className="pl-icon"
      title={label}
      aria-label={label}
      onClick={() => {
        void navigator.clipboard.writeText(properties.url).then(() => {
          setIsCopied(true);
        });
      }}
    >
      {isCopied ? <Check size={17} /> : <Copy size={17} />}
    </button>
  );
}

function RowActions(properties: {
  invoice: HistoryInvoice;
  accountAddress: string;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, status, key, amount } = properties.invoice;
  const isOpen = status === "free" || status === "reserved";
  const canOpen = amount !== undefined && status !== "expired";
  return (
    <div className="pl-row-actions">
      {canOpen && status === "free" ? (
        <CopyLink
          url={invoiceShareUrl({
            origin: globalThis.location.origin,
            invoiceId,
            key,
          })}
        />
      ) : undefined}
      {canOpen ? (
        <Link
          className="pl-icon"
          to={invoiceSharePath(invoiceId, key)}
          title={translate("history.open")}
          aria-label={translate("history.open")}
        >
          <ChevronRight size={18} />
        </Link>
      ) : undefined}
      {isOpen ? (
        <CancelInvoice
          compact
          invoiceId={invoiceId}
          payeeAccountAddress={properties.accountAddress}
          refresh={properties.refresh}
        />
      ) : undefined}
    </div>
  );
}

export function HistoryRow(properties: {
  invoice: HistoryInvoice;
  accountAddress: string;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, asset, amount, description, status } = properties.invoice;
  const identity = useCatalogAssetIdentity(asset);
  const name =
    amount === undefined
      ? translate("history.lockedName")
      : description || translate("defaultName");
  return (
    <tr data-testid="history-invoice">
      <td>
        <div className="pl-entity" title={name}>
          <span className="pl-row-icon">
            <Link2 size={19} />
          </span>
          <span>
            <bdi>{name}</bdi>
            <small>{invoiceReference(invoiceId)}</small>
          </span>
        </div>
      </td>
      <td>
        <span className="pl-money">
          <CurrencyIcon code={identity.ticker} />
          {amount === undefined ? "—" : formatInvoiceAmount(amount)}{" "}
          {identity.ticker}
        </span>
      </td>
      <td>
        <span className="pl-status" data-status={STATUS_TONE[status]}>
          {translate(`history.status.${status}`)}
        </span>
      </td>
      <td className="pl-created">
        {formatListDate(properties.invoice.createdAt)}
      </td>
      <td className="pl-expiry">
        {formatListDate(properties.invoice.expiresAt) ||
          translate("noExpiry")}
      </td>
      <td>
        <RowActions {...properties} />
      </td>
    </tr>
  );
}
