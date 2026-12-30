import React, { useState } from "react";
import { ChevronRight, Link2, Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCatalogAssetIdentity } from "@/entities/asset";
import {
  type HistoryInvoice,
  invoiceReference,
  invoiceShareUrl,
} from "@/entities/invoice";
import { CurrencyIcon } from "@/shared/ui/payment-composer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { filterHistory } from "../lib/filter-history";
import { formatInvoiceAmount } from "../lib/format-invoice-amount";
import { LinkStatus } from "./history-details";
import { CopyLink } from "./share";

const STATUSES = [
  "all",
  "free",
  "reserved",
  "submitting",
  "paid",
  "expired",
  "cancelled",
] as const;
const PAGE_SIZE = 8;
const NO_FILTER = { search: "", status: "all" };
type Filter = typeof NO_FILTER;
type OpenDetails = (invoiceId: string) => void;

const listDate = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatListDate(value: string | undefined): string {
  return value ? listDate.format(new Date(value)) : "";
}

function HistoryRow(properties: {
  invoice: HistoryInvoice;
  open: OpenDetails;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoiceId, asset, amount, description, status, key } =
    properties.invoice;
  const identity = useCatalogAssetIdentity(asset);
  const name =
    amount === undefined
      ? translate("history.lockedName")
      : description || translate("defaultName");
  const show = () => {
    properties.open(invoiceId);
  };
  return (
    <tr onClick={show} data-testid="history-invoice">
      <td>
        <button
          type="button"
          className="pl-entity"
          title={name}
          aria-label={translate("history.showDetails", { name })}
        >
          <span className="pl-row-icon">
            <Link2 size={19} />
          </span>
          <span>
            <bdi>{name}</bdi>
            <small>{invoiceReference(invoiceId)}</small>
          </span>
        </button>
      </td>
      <td>
        <span className="pl-money">
          <CurrencyIcon code={identity.ticker} />
          {amount === undefined ? "—" : formatInvoiceAmount(amount)}{" "}
          {identity.ticker}
        </span>
      </td>
      <td>
        <LinkStatus status={status} />
      </td>
      <td className="pl-created">
        {formatListDate(properties.invoice.createdAt)}
      </td>
      <td className="pl-expiry">
        {formatListDate(properties.invoice.expiresAt) || translate("noExpiry")}
      </td>
      <td>
        <div
          className="pl-row-actions"
          onClick={(event) => event.stopPropagation()}
        >
          {status === "free" && amount !== undefined ? (
            <CopyLink
              compact
              fallback={show}
              url={invoiceShareUrl({
                origin: globalThis.location.origin,
                invoiceId,
                key,
              })}
            />
          ) : undefined}
          <button
            className="pl-icon"
            type="button"
            title={translate("history.view")}
            aria-label={translate("history.view")}
            onClick={show}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </td>
    </tr>
  );
}

function Filters(properties: {
  filter: Filter;
  change: (filter: Filter) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { filter, change } = properties;
  return (
    <div className="pl-filters">
      <div className="pl-search">
        <Search size={17} />
        <input
          aria-label={translate("history.searchLabel")}
          placeholder={translate("history.search")}
          data-testid="history-search"
          value={filter.search}
          onChange={(event) => {
            change({ ...filter, search: event.target.value });
          }}
        />
        {filter.search || filter.status !== "all" ? (
          <button
            type="button"
            aria-label={translate("history.clear")}
            onClick={() => {
              change(NO_FILTER);
            }}
          >
            <X size={15} />
          </button>
        ) : undefined}
      </div>
      <Select
        value={filter.status}
        onValueChange={(status) => {
          change({ ...filter, status });
        }}
      >
        <SelectTrigger
          className="pl-status-trigger"
          aria-label={translate("history.statusLabel")}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          className="pl-menu pl-status-menu"
          align="end"
          sideOffset={6}
          collisionPadding={12}
        >
          {STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {translate(`history.status.${status}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Table(properties: {
  rows: HistoryInvoice[];
  open: OpenDetails;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  return (
    <table className="pl-table">
      <thead>
        <tr>
          <th>{translate("note")}</th>
          <th>{translate("amount")}</th>
          <th>{translate("history.statusLabel")}</th>
          <th className="pl-created">{translate("history.created")}</th>
          <th className="pl-expiry">{translate("expiry")}</th>
          <th aria-label={translate("details")} />
        </tr>
      </thead>
      <tbody>
        {properties.rows.map((invoice) => (
          <HistoryRow
            key={invoice.invoiceId}
            invoice={invoice}
            open={properties.open}
          />
        ))}
      </tbody>
    </table>
  );
}

export function History(properties: {
  invoices: HistoryInvoice[];
  open: OpenDetails;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoices, open } = properties;
  const [filter, setFilter] = useState(NO_FILTER);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const rows = filterHistory(invoices, {
    ...filter,
    fallbackName: translate("defaultName"),
  });
  return (
    <section className="pl-history ui-card" data-testid="invoice-history">
      <div className="pl-toolbar">
        <h2>
          {translate("history.title")}
          <span>{invoices.length}</span>
        </h2>
        {invoices.length > 0 ? (
          <Filters
            filter={filter}
            change={(next) => {
              setFilter(next);
              setLimit(PAGE_SIZE);
            }}
          />
        ) : undefined}
      </div>
      {rows.length > 0 ? (
        <Table rows={rows.slice(0, limit)} open={open} />
      ) : (
        <div className="pl-message pl-no-links">
          <Link2 size={22} aria-hidden="true" />
          {translate(
            invoices.length > 0 ? "history.noResults" : "history.empty",
          )}
        </div>
      )}
      {rows.length > limit ? (
        <button
          type="button"
          className="pl-more"
          onClick={() => {
            setLimit(limit + PAGE_SIZE);
          }}
        >
          {translate("history.showMore")}
        </button>
      ) : undefined}
    </section>
  );
}
