import React from "react";
import { EyeOff, LogOut, Vault, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  runOnSharedAccounts,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { isJoining } from "../lib/activity";
import { usePeople } from "../model/use-people";
import { FormerRequests } from "./activity-panel";
import { ClosedAccount } from "./closed-account";
import { Welcome } from "./gate";
import { Invitation } from "./invitation";
import { ActionButton, BackLink, CopyValue } from "./primitives";
import { TeamDifference } from "./team-difference";

const ICON_SIZE = 17;
const SMALL_ICON_SIZE = 16;

function AllAccounts(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <Link className="tre-secondary" to={sharedAccountPaths.home}>
      {translate("allAccounts")}
    </Link>
  );
}

function WrongWallet(): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { me } = usePeople();
  return (
    <Welcome title={translate("noAccess")} hint={translate("noAccessHint")}>
      <div className="tre-stack groups-current-wallet">
        <span className="tre-row tre-muted">
          <Wallet size={ICON_SIZE} aria-hidden="true" />
          {translate("currentWallet")}
        </span>
        <CopyValue value={me} compact />
        <AllAccounts />
      </div>
    </Welcome>
  );
}

function JoinTeam(properties: {
  account: SharedAccountView;
  request: SharedAccountRequest;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request } = properties;
  const { nameOf, labelOf } = usePeople(account);
  const { newTeam, formerTeam } = request;
  return (
    <Welcome
      title={translate("joinTitle", { name: account.name })}
      hint={translate("joinHint")}
      details={
      <div className="tre-stack groups-welcome-details ui-card">
        {request.author ? (
          <span className="tre-muted">
            {translate("by")} · <bdi>{labelOf(request.author)}</bdi>
          </span>
        ) : undefined}
        {newTeam ? (
          <TeamDifference before={formerTeam} next={newTeam} nameOf={nameOf} />
        ) : undefined}
      </div>
      }
    >
      <Link
        className="tre-primary"
        to={sharedAccountPaths.request(account.id, request.id)}
      >
        {translate("reviewNow")}
      </Link>
      <AllAccounts />
    </Welcome>
  );
}

function Outside({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { me } = usePeople();
  const waiting = account.requests.find(({ canConfirm }) => canConfirm);
  if (waiting) {
    return <JoinTeam account={account} request={waiting} />;
  }
  const key = isJoining(account, me) ? "joining" : "former";
  const welcome = (
    <Welcome
      title={translate(`${key}Title`, { name: account.name })}
      hint={translate(`${key}Hint`)}
    >
      <ActionButton
        className="tre-secondary"
        run={() =>
          runOnSharedAccounts((service) =>
            service.setStatus(account.id, "hidden"),
          )
        }
        icon={
          key === "former" ? (
            <LogOut size={ICON_SIZE} aria-hidden="true" />
          ) : (
            <EyeOff size={ICON_SIZE} aria-hidden="true" />
          )
        }
      >
        {translate("hide")}
      </ActionButton>
      <AllAccounts />
    </Welcome>
  );
  return key === "former" && account.requests.length > 0 ? (
    <>
      {welcome}
      <FormerRequests account={account} />
    </>
  ) : (
    welcome
  );
}

function canOpen(account: SharedAccountView, requestId?: string): boolean {
  return (
    account.isMember || account.requests.some(({ id }) => id === requestId)
  );
}

export function AccountScreen(properties: {
  back?: { to: (accountId: string) => string; label: string };
  needsOpenAccount?: boolean;
  children: (account: SharedAccountView) => React.ReactNode;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { accountId, requestId } = useParams();
  const { accounts } = useSharedAccounts();
  const account = accounts.find(({ id }) => id === accountId);
  const { back, needsOpenAccount, children } = properties;
  if (!account) {
    return <WrongWallet />;
  }
  if (account.status === "new") {
    return <Invitation account={account} />;
  }
  if (!canOpen(account, requestId)) {
    return <Outside account={account} />;
  }
  return (
    <>
      {back ? (
        <div className="tre-bar">
          <BackLink to={back.to(account.id)}>{translate(back.label)}</BackLink>
          <strong className="tre-context">
            <Vault size={SMALL_ICON_SIZE} />
            <bdi>{account.name}</bdi>
          </strong>
        </div>
      ) : undefined}
      {needsOpenAccount && account.isClosed ? (
        <ClosedAccount account={account} />
      ) : (
        children(account)
      )}
    </>
  );
}
