import React, { useState } from "react";
import { Link2, Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { HistoryInvoice } from "@/entities/invoice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { filterHistory } from "../lib/filter-history";
import { HistoryRow } from "./history-row";

const PAGE_SIZE = 8;
const STATUSES = [
  "all",
  "free",
  "reserved",
  "submitting",
  "paid",
  "expired",
  "cancelled",
] as const;

type Filter = { search: string; status: string };
const NO_FILTER: Filter = { search: "", status: "all" };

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

function Rows(properties: {
  rows: HistoryInvoice[];
  accountAddress: string;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { rows, accountAddress, refresh } = properties;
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
        {rows.map((invoice) => (
          <HistoryRow
            key={invoice.invoiceId}
            invoice={invoice}
            accountAddress={accountAddress}
            refresh={refresh}
          />
        ))}
      </tbody>
    </table>
  );
}

export function HistoryTable(properties: {
  invoices: HistoryInvoice[];
  accountAddress: string;
  refresh: () => Promise<void>;
}): React.JSX.Element {
  const { t: translate } = useTranslation("paymentLinks");
  const { invoices, accountAddress, refresh } = properties;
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
          {translate("linksTitle")}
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
        <Rows
          rows={rows.slice(0, limit)}
          accountAddress={accountAddress}
          refresh={refresh}
        />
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
