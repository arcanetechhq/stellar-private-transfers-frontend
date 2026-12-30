import React from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { openRequests } from "../lib/activity";
import { EmptyActivity, type ActivityTab } from "./empty-activity";
import { History } from "./history";
import { useIsChecking } from "../model/use-is-checking";
import { Spinner } from "./primitives";
import { RequestEntry } from "./request-entry";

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

function CheckingActivity({ tab }: { tab: ActivityTab }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <p className="tre-empty" role="status">
      <Spinner />
      {translate(tab === "queue" ? "checkingQueue" : "checkingHistory")}
    </p>
  );
}

function Queue({
  account,
  hidden,
}: {
  account: SharedAccountView;
  hidden: boolean;
}): React.JSX.Element {
  const queue = openRequests(account);
  if (queue.length === 0) {
    return <EmptyActivity tab="queue" />;
  }
  return (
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
  );
}

function Activity(properties: {
  account: SharedAccountView;
  hidden: boolean;
  tab: ActivityTab;
}): React.JSX.Element {
  const { account, hidden, tab } = properties;
  const isChecking = useIsChecking();
  if (isChecking) {
    return <CheckingActivity tab={tab} />;
  }
  return tab === "queue" ? (
    <Queue account={account} hidden={hidden} />
  ) : (
    <History key={account.id} account={account} hidden={hidden} />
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
  const isChecking = useIsChecking();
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
          {isChecking ? undefined : (
            <small>{openRequests(account).length}</small>
          )}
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
        <Activity account={account} hidden={hidden} tab={tab} />
      </div>
    </section>
  );
}
