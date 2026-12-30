import React from "react";
import { useTranslation } from "react-i18next";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { openRequests } from "../lib/activity";
import { EmptyActivity, type ActivityTab } from "./empty-activity";
import { History } from "./history";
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
        {isQueue && queue.length === 0 ? (
          <EmptyActivity tab="queue" />
        ) : undefined}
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
          <History key={account.id} account={account} hidden={hidden} />
        )}
      </div>
    </section>
  );
}
