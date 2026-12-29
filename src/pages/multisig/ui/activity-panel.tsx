import React from "react";
import { ArrowDownLeft, Download, Inbox } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountDeposit,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  accountHistory,
  openRequests,
  type HistoryItem,
} from "../lib/activity";
import { formatAmount, formatMoment } from "../lib/format";
import { historyCsv } from "../lib/history-csv";
import { fileNameOf, saveTextFile } from "../lib/save-file";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { Money } from "./primitives";
import { RequestEntry } from "./request-entry";

const ICON_SIZE = 17;
const EMPTY_ICON_SIZE = 25;
const CSV_ICON_SIZE = 14;
const BYTE_ORDER_MARK = "\uFEFF";

export type ActivityTab = "queue" | "history";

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

function Empty({ tab }: { tab: ActivityTab }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const isQueue = tab === "queue";
  return (
    <div className="tre-empty">
      <Inbox size={EMPTY_ICON_SIZE} strokeWidth={1.4} />
      <p>{translate(isQueue ? "emptyQueue" : "emptyHistory")}</p>
      <p className="tre-muted">
        {translate(isQueue ? "emptyQueueHint" : "emptyHistoryHint")}
      </p>
    </div>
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

function History(properties: {
  account: SharedAccountView;
  hidden: boolean;
}): React.JSX.Element {
  const { account, hidden } = properties;
  const items = accountHistory(account, Date.now());
  if (items.length === 0) {
    return <Empty tab="history" />;
  }
  return (
    <>
      <div className="tre-bar groups-history-tools">
        <ExportButton account={account} items={items} />
      </div>
      <ul>
        {items.map((item, index) =>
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
    </>
  );
}

export function FormerRequests({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <section className="tre-list ui-card" aria-label={translate("history")}>
      <div className="tre-tabs">
        <h3>{translate("history")}</h3>
      </div>
      <div className="tre-activity-body" tabIndex={0}>
        <History account={account} hidden={false} />
      </div>
    </section>
  );
}

export function ActivityPanel(properties: {
  account: SharedAccountView;
  hidden: boolean;
  tab: ActivityTab;
  change: (tab: ActivityTab) => void;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, hidden, tab, change } = properties;
  const queue = openRequests(account);
  const isQueue = tab === "queue";
  return (
    <section className="tre-list ui-card">
      <div className="tre-tabs">
        <button
          type="button"
          aria-pressed={isQueue}
          onClick={() => {
            change("queue");
          }}
        >
          {translate("queue")}
          <small>{queue.length}</small>
        </button>
        <button
          type="button"
          aria-pressed={!isQueue}
          onClick={() => {
            change("history");
          }}
        >
          {translate("history")}
        </button>
      </div>
      <div
        className="tre-activity-body"
        role="region"
        aria-label={translate(tab)}
        tabIndex={0}
      >
        {isQueue && queue.length === 0 ? <Empty tab="queue" /> : undefined}
        {isQueue ? (
          <ul>
            {queue.map((request) => (
              <RequestEntry
                key={request.id}
                account={account}
                request={request}
                hidden={hidden}
              />
            ))}
          </ul>
        ) : (
          <History account={account} hidden={hidden} />
        )}
      </div>
    </section>
  );
}
