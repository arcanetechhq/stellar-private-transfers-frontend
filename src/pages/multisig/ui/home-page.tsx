import React from "react";
import {
  ChevronRight,
  FileUp,
  Inbox,
  Plus,
  RotateCcw,
  Vault,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  runOnSharedAccounts,
  sharedAccountPaths,
  useSharedAccountNews,
  useSharedAccounts,
  type AccountRequest,
} from "@/features/shared-accounts";
import { closedHintKey } from "../lib/closed-account";
import { nameMarkers } from "../lib/similar-names";
import { CreateLink, Welcome } from "./gate";
import { Invitation } from "./invitation";
import { MyKey } from "./my-key";
import { ExchangeNotice } from "./pass-on";
import { ActionButton, Issue } from "./primitives";
import { RequestEntry } from "./request-entry";

const TITLE_ICON_SIZE = 23;
const EMPTY_ICON_SIZE = 25;
const ICON_SIZE = 16;
const CHEVRON_SIZE = 15;

function OpenLink(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <Link className="tre-secondary" to={sharedAccountPaths.open}>
      <FileUp size={ICON_SIZE} aria-hidden="true" />
      {translate("pass.openLink")}
    </Link>
  );
}

function RequestList({
  items,
}: {
  items: readonly AccountRequest[];
}): React.JSX.Element {
  return (
    <ul>
      {items.map(({ account, request }) => (
        <RequestEntry
          key={request.id}
          account={account}
          request={request}
          hidden={false}
          showAccount
        />
      ))}
    </ul>
  );
}

function WaitingRequests(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { waiting, outcomes } = useSharedAccountNews();
  return (
    <section
      className="tre-list ui-card"
      aria-label={translate("yourRequests")}
    >
      <div className="tre-tabs">
        <h3>{translate("yourRequests")}</h3>
        <small>{waiting.length}</small>
      </div>
      <div className="tre-activity-body">
        {waiting.length + outcomes.length === 0 ? (
          <div className="tre-empty">
            <Inbox size={EMPTY_ICON_SIZE} strokeWidth={1.4} />
            <p>{translate("nothingWaits")}</p>
          </div>
        ) : undefined}
        <RequestList items={waiting} />
        {outcomes.length > 0 ? (
          <h4 className="groups-activity-note tre-destinations">
            {translate("results")} · {outcomes.length}
          </h4>
        ) : undefined}
        <RequestList items={outcomes} />
      </div>
    </section>
  );
}

function AccountRow(properties: {
  account: SharedAccountView;
  marker: string | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, marker } = properties;
  const { team } = account;
  const policy = team
    ? translate("policyLabel", {
        required: team.threshold,
        total: team.members.length,
      })
    : translate("notMember");
  return (
    <li>
      <Link className="tre-entry" to={sharedAccountPaths.account(account.id)}>
        <span className="tre-bar">
          <span className="tre-row tre-amount">
            <Vault size={ICON_SIZE} aria-hidden="true" />
            <bdi>{account.name}</bdi>
            {marker ? (
              <span className="groups-name-marker">{marker}</span>
            ) : undefined}
            {account.isClosed ? (
              <span className="groups-name-marker">
                {translate("closedLabel")}
              </span>
            ) : undefined}
          </span>
          <ChevronRight size={CHEVRON_SIZE} aria-hidden="true" />
        </span>
        <span className="tre-destinations">
          {account.isClosed ? translate(closedHintKey(account)) : policy}
        </span>
      </Link>
    </li>
  );
}

function Accounts({
  accounts,
}: {
  accounts: readonly SharedAccountView[];
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const markers = nameMarkers(accounts);
  return (
    <section className="tre-list ui-card" aria-label={translate("title")}>
      <div className="tre-tabs">
        <h3>{translate("title")}</h3>
      </div>
      <div className="tre-activity-body">
        <ul>
          {accounts.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              marker={markers.get(account.id)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

function HiddenAccounts({
  accounts,
}: {
  accounts: readonly SharedAccountView[];
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  if (accounts.length === 0) {
    return undefined;
  }
  return (
    <details className="tre-panel ui-card groups-hidden">
      <summary>
        {translate("hiddenAccounts", { total: accounts.length })}
      </summary>
      <ul>
        {accounts.map(({ id, name }) => (
          <li key={id} className="tre-bar">
            <bdi>{name}</bdi>
            <ActionButton
              className="tre-text"
              run={() =>
                runOnSharedAccounts((service) => service.setStatus(id, "added"))
              }
              icon={<RotateCcw size={ICON_SIZE} aria-hidden="true" />}
            >
              {translate("restore")}
            </ActionButton>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Invitations({
  accounts,
}: {
  accounts: readonly SharedAccountView[];
}): React.JSX.Element | undefined {
  return accounts.length > 0 ? (
    <div className="groups-invitations">
      {accounts.map((account) => (
        <Invitation key={account.id} account={account} />
      ))}
    </div>
  ) : undefined;
}

export function MultisigHomePage(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { accounts, errorKey } = useSharedAccounts();
  const { waiting } = useSharedAccountNews();
  const added = accounts.filter(({ status }) => status === "added");
  const invitations = accounts.filter(({ status }) => status === "new");
  const hidden = accounts.filter(({ status }) => status === "hidden");
  if (added.length + invitations.length === 0) {
    return (
      <>
        <Welcome title={translate("empty")} hint={translate("emptyHint")}>
          <CreateLink />
          <OpenLink />
        </Welcome>
        <HiddenAccounts accounts={hidden} />
        <MyKey />
      </>
    );
  }
  return (
    <>
      <div className="tre-bar tre-identity">
        <div className="tre-row">
          <span className="tre-avatar">
            <Vault size={TITLE_ICON_SIZE} strokeWidth={1.7} />
          </span>
          <h2>{translate("title")}</h2>
        </div>
        <div className="tre-row">
          <OpenLink />
          <Link className="tre-secondary" to={sharedAccountPaths.create}>
            <Plus size={ICON_SIZE} aria-hidden="true" />
            {translate("create")}
          </Link>
        </div>
      </div>
      <Issue issue={errorKey} />
      <ExchangeNotice />
      <div className="groups-home">
        {waiting.length === 0 ? <Invitations accounts={invitations} /> : undefined}
        {added.length > 0 ? <WaitingRequests /> : undefined}
        {waiting.length > 0 ? <Invitations accounts={invitations} /> : undefined}
        {added.length > 0 ? <Accounts accounts={added} /> : undefined}
      </div>
      <HiddenAccounts accounts={hidden} />
      <MyKey />
    </>
  );
}
