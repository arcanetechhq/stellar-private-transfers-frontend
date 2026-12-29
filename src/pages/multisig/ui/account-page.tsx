import React, { useEffect, useState } from "react";
import { Plus, Users, Vault } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  needsMe,
  runOnSharedAccounts,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { hasMoney } from "../lib/closed-account";
import { rememberAccount } from "../lib/last-account";
import { AccountScreen } from "./account-screen";
import { ClosedNotice } from "./closed-account";
import { AccountSelect } from "./account-select";
import { ActivityPanel } from "./activity-panel";
import { Invitations } from "./invitation";
import { BalancePanel, BalanceTable } from "./balances";
import { ExchangeNotice } from "./pass-on";
import { ActionButton, Issue, Notice } from "./primitives";

const TITLE_ICON_SIZE = 23;
const ICON_SIZE = 16;
const HIDE_KEY = "arcane-multisig-hide-amounts";

function Identity({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { syncedAt, errorKey } = useSharedAccounts();
  const members = account.team?.members ?? [];
  const opened = members.filter(({ hasOpened }) => hasOpened).length;
  return (
    <div className="tre-bar tre-identity">
      <div className="tre-row">
        <span className="tre-avatar">
          <Vault size={TITLE_ICON_SIZE} strokeWidth={1.7} />
        </span>
        <div className="tre-title">
          <AccountSelect account={account} />
          <div className="tre-row">
            <span className="tre-quorum">
              <Users size={ICON_SIZE} />
              {translate("policyLabel", {
                required: account.team?.threshold,
                total: members.length,
              })}
            </span>
            {opened < members.length ? (
              <span>
                {translate("openedCount", { opened, total: members.length })}
              </span>
            ) : undefined}
            {syncedAt === undefined && errorKey === undefined ? (
              <span role="status">{translate("updating")}</span>
            ) : undefined}
          </div>
        </div>
      </div>
      <div className="tre-row tre-links">
        <Link to={sharedAccountPaths.members(account.id)}>
          <Users size={ICON_SIZE} />
          {translate("members")}
        </Link>
        <Link to={sharedAccountPaths.create} state={{ from: account.id }}>
          <Plus size={ICON_SIZE} />
          {translate("create")}
        </Link>
      </div>
    </div>
  );
}

function OldCopyNotice({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const isNeeded = !account.isClosed || hasMoney(account);
  return account.oldCopy && isNeeded ? (
    <Notice>
      <div className="tre-bar">
        <p>{translate(`oldCopy.${account.oldCopy}`)}</p>
        <Link
          className="tre-secondary"
          to={sharedAccountPaths.settings(account.id)}
        >
          {translate("downloadCopy")}
        </Link>
      </div>
    </Notice>
  ) : undefined;
}

function UnsentInvitations({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  return account.unsentInvitations > 0 && !account.isClosed ? (
    <Notice>
      <div className="tre-bar">
        <p>{translate("pass.invitationNeeded")}</p>
        <Link
          className="tre-secondary"
          to={sharedAccountPaths.members(account.id)}
        >
          {translate("members")}
        </Link>
      </div>
    </Notice>
  ) : undefined;
}

function Warnings({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { errorKey, behind } = useSharedAccounts();
  const members = account.team?.members ?? [];
  const opened = members.filter(({ hasOpened }) => hasOpened).length;
  const required = account.team?.threshold ?? 0;
  return (
    <>
      <Issue issue={errorKey} />
      <ExchangeNotice />
      <UnsentInvitations account={account} />
      <ClosedNotice account={account} />
      {account.status === "hidden" ? (
        <Notice>
          <div className="tre-bar">
            <p>{translate("hiddenHint")}</p>
            <ActionButton
              className="tre-secondary"
              run={() =>
                runOnSharedAccounts((service) =>
                  service.setStatus(account.id, "added"),
                )
              }
            >
              {translate("restore")}
            </ActionButton>
          </div>
        </Notice>
      ) : undefined}
      {behind.includes(account.id) ? (
        <Notice>
          <p>{translate("behindHint")}</p>
        </Notice>
      ) : undefined}
      {opened < required && !account.isClosed ? (
        <Notice>
          <p>{translate("fewOpened", { opened, required })}</p>
        </Notice>
      ) : undefined}
      <OldCopyNotice account={account} />
      {account.unreadablePayments > 0 ? (
        <Notice>
          <p>
            {translate("unreadable", { total: account.unreadablePayments })}
          </p>
        </Notice>
      ) : undefined}
    </>
  );
}

function useHiddenAmounts() {
  const [hidden, setHidden] = useState(
    () => localStorage.getItem(HIDE_KEY) === "true",
  );
  const toggle = () => {
    localStorage.setItem(HIDE_KEY, String(!hidden));
    setHidden(!hidden);
  };
  return { hidden, toggle };
}

function Dashboard({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const [parameters, setParameters] = useSearchParams();
  const { hidden, toggle } = useHiddenAmounts();
  const tab = parameters.get("tab") === "history" ? "history" : "queue";
  const { accounts } = useSharedAccounts();
  const isNeeded = account.requests.some((request) =>
    needsMe(account, request),
  );
  const invitations = (
    <Invitations accounts={accounts.filter(({ status }) => status === "new")} />
  );
  useEffect(() => {
    rememberAccount(account.id);
  }, [account.id]);
  return (
    <>
      {isNeeded ? undefined : invitations}
      <Identity account={account} />
      <Warnings account={account} />
      <div className="tre-dashboard">
        <BalancePanel account={account} hidden={hidden} toggle={toggle} />
        <ActivityPanel
          account={account}
          hidden={hidden}
          tab={tab}
          change={(next) => {
            setParameters(next === "history" ? { tab: next } : {}, {
              replace: true,
            });
          }}
        />
        <BalanceTable account={account} hidden={hidden} />
      </div>
      {isNeeded ? invitations : undefined}
    </>
  );
}

export function MultisigAccountPage(): React.JSX.Element {
  return (
    <AccountScreen>
      {(account) => <Dashboard account={account} />}
    </AccountScreen>
  );
}
