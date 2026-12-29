import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  markOutcomesSeen,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { isFormer } from "../lib/activity";
import { changeOf } from "../lib/team-change";
import { AccountScreen } from "./account-screen";
import { PassRequest } from "./pass-on";
import { RequestControls } from "./request-controls";
import {
  ChangeMembers,
  ConfirmationRoster,
  PaymentMembers,
} from "./request-members";
import { Spinner } from "./primitives";
import type { RequestProperties } from "./request-properties";
import { RequestDates, RequestSide } from "./request-side";
import { RequestStatus } from "./request-status";
import { StatusLine } from "./status-line";
import { RequestTerms } from "./request-terms";
import { RequestWarnings } from "./request-warnings";
import { usePeople } from "../model/use-people";
import { TeamDifference } from "./team-difference";

function Answers({ account, request }: RequestProperties): React.JSX.Element {
  const { me } = usePeople(account);
  const isOpen = request.status === "open" && !isFormer(account, me);
  return (
    <>
      {isOpen && request.sendingBy === undefined ? (
        <RequestWarnings account={account} request={request} />
      ) : undefined}
      <RequestControls account={account} request={request} />
      {isOpen || request.isUnsent ? (
        <PassRequest account={account} request={request} />
      ) : undefined}
    </>
  );
}

function PaymentRequest({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { kind } = request;
  return (
    <section className="groups-decision pl-create tre-compose tre-proposal-detail">
      <div className="tre-stack tre-panel ui-card">
        <div className="tre-bar">
          <h2>{translate(kind === "payment" ? "transfer" : `kind.${kind}`)}</h2>
          <RequestStatus account={account} request={request} />
        </div>
        <RequestTerms account={account} request={request} />
        <PaymentMembers account={account} request={request} />
        <Answers account={account} request={request} />
      </div>
      <RequestSide account={account} request={request} />
    </section>
  );
}

function ChangeRequest({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { newTeam, formerTeam, status } = request;
  const { nameOf } = usePeople(account);
  const change = changeOf(request);
  return (
    <div className="tre-pair groups-compose">
      <section className="tre-panel tre-stack ui-card">
        <div className="tre-bar">
          <h2>{translate(change ? `change.${change}` : "kind.team-change")}</h2>
          <RequestStatus account={account} request={request} />
        </div>
        {newTeam ? (
          <TeamDifference before={formerTeam} next={newTeam} nameOf={nameOf} />
        ) : undefined}
        <RequestDates account={account} request={request} />
        {status === "open" ? (
          <p className="tre-muted">{translate("otherRequestsStay")}</p>
        ) : undefined}
        <Answers account={account} request={request} />
      </section>
      <section className="tre-panel tre-stack ui-card">
        <ChangeMembers account={account} request={request} />
        <ConfirmationRoster account={account} request={request} />
      </section>
    </div>
  );
}

function MissingRequest({
  accountId,
}: {
  accountId: string;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <section className="groups-decision tre-panel tre-stack ui-card">
      <h2>{translate("transfer")}</h2>
      <StatusLine>{translate("requestMissing")}</StatusLine>
      <div className="tre-actions">
        <Link
          className="tre-primary"
          to={sharedAccountPaths.account(accountId)}
        >
          {translate("openQueue")}
        </Link>
      </div>
    </section>
  );
}

function RequestContent({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { requestId } = useParams();
  const { isFirstLook } = useSharedAccounts();
  const request = account.requests.find(({ id }) => id === requestId);
  const isFinished = request !== undefined && request.status !== "open";
  useEffect(() => {
    if (requestId && isFinished) {
      markOutcomesSeen([requestId]);
    }
  }, [requestId, isFinished]);
  if (!request) {
    return isFirstLook ? (
      <section className="groups-decision tre-panel ui-card gd-status">
        <p className="tre-row" role="status">
          <Spinner />
          {translate("requestLoading")}
        </p>
      </section>
    ) : (
      <MissingRequest accountId={account.id} />
    );
  }
  return request.kind === "team-change" ? (
    <ChangeRequest account={account} request={request} />
  ) : (
    <PaymentRequest account={account} request={request} />
  );
}

export function MultisigRequestPage(): React.JSX.Element {
  return (
    <AccountScreen back={sharedAccountPaths.account}>
      {(account) => <RequestContent account={account} />}
    </AccountScreen>
  );
}
