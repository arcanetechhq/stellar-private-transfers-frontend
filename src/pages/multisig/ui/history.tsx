import React, { useState } from "react";
import { ArrowDownLeft, Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountDeposit,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { accountHistory, type HistoryItem } from "../lib/activity";
import { formatAmount, formatMoment } from "../lib/format";
import { historyCsv } from "../lib/history-csv";
import { fileNameOf, saveTextFile } from "../lib/save-file";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { EmptyActivity } from "./empty-activity";
import { Money } from "./primitives";
import { RequestEntry } from "./request-entry";

const ICON_SIZE = 17;
const CSV_ICON_SIZE = 14;
const BYTE_ORDER_MARK = "\uFEFF";
const PAGE_LENGTH = 24;

function DepositEntry(properties: {
  deposit: SharedAccountDeposit;
  hidden: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { deposit, hidden } = properties;
  const { receipt } = deposit;
  return (
    <li className="tre-entry">
      <div className="tre-bar">
        <span className="tre-row tre-amount">
          <ArrowDownLeft size={ICON_SIZE} aria-hidden="true" />
          <span data-credit="true">
            {hidden ? "" : "+"}
            <Money
              amount={deposit.amount}
              asset={describe(deposit.asset)}
              hidden={hidden}
            />
          </span>
        </span>
        <span className="tre-status" data-state="confirmed">
          {translate("status.done")}
        </span>
      </div>
      <div className="tre-bar tre-destinations">
        <span>{translate("kind.deposit")}</span>
        <span>
          {receipt ? formatMoment(receipt.time) : translate("dateUnknown")}
        </span>
      </div>
    </li>
  );
}

function ExportButton(properties: {
  account: SharedAccountView;
  items: readonly HistoryItem[];
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { account, items } = properties;
  const people = usePeople(account);
  const save = () => {
    const text = historyCsv(items, {
      asset: (contract) => describe(contract).ticker,
      amount: (value) => formatAmount(value).replaceAll(",", ""),
      person: (address) => {
        const name = people.nameOf(address);
        return name ? `${name} (${address})` : address;
      },
      text: (key) => translate(key),
    });
    saveTextFile(`${fileNameOf(account.name)}-history.csv`, {
      text: BYTE_ORDER_MARK + text,
      type: "text/csv;charset=utf-8",
    });
  };
  return (
    <button type="button" className="tre-text" onClick={save}>
      <Download size={CSV_ICON_SIZE} aria-hidden="true" />
      {translate("exportHistory")}
    </button>
  );
}

function itemKey(item: HistoryItem, index: number): string {
  return item.kind === "request" ? item.request.id : `deposit-${index}`;
}

export function History(properties: {
  account: SharedAccountView;
  hidden: boolean;
}): React.JSX.Element {
  const { account, hidden } = properties;
  const { t: translate } = useTranslation("multisig");
  const [limit, setLimit] = useState(PAGE_LENGTH);
  const items = accountHistory(account, Date.now());
  if (items.length === 0) {
    return <EmptyActivity tab="history" />;
  }
  return (
    <>
      <div className="tre-bar tre-destinations groups-activity-note">
        <span>
          {translate("historyFor")} <bdi>{account.name}</bdi>
        </span>
        <span className="tre-row groups-history-tools">
          {translate("entries", { count: items.length })}
          <ExportButton account={account} items={items} />
        </span>
      </div>
      <ul>
        {items
          .slice(0, limit)
          .map((item, index) =>
            item.kind === "request" ? (
              <RequestEntry
                key={itemKey(item, index)}
                account={account}
                request={item.request}
                hidden={hidden}
              />
            ) : (
              <DepositEntry
                key={itemKey(item, index)}
                deposit={item.deposit}
                hidden={hidden}
              />
            ),
          )}
      </ul>
      {items.length > limit ? (
        <button
          type="button"
          className="tre-more"
          onClick={() => {
            setLimit(limit + PAGE_LENGTH);
          }}
        >
          {translate("olderActivity")}
        </button>
      ) : undefined}
    </>
  );
}
