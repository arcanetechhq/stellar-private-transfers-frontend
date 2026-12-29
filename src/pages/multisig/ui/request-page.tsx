import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  markOutcomesSeen,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import { isFormer } from "../lib/activity";
import { AccountScreen } from "./account-screen";
import { PassRequest } from "./pass-on";
import { RequestControls } from "./request-controls";
import { RequestStatus } from "./request-entry";
import { ConfirmationRoster, VoteRoster } from "./request-members";
import type { RequestProperties } from "./request-properties";
import { RequestSide } from "./request-side";
import { RequestTerms } from "./request-terms";
import { RequestWarnings } from "./request-warnings";
import { usePeople } from "../model/use-people";
import { TeamDifference } from "./team-difference";

function RequestPanel({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { newTeam, kind, status, formerTeam } = request;
  const { nameOf, me } = usePeople(account);
  const isOpen = status === "open" && !isFormer(account, me);
  return (
    <div className="tre-stack tre-panel ui-card">
      <div className="tre-bar">
        <h2>{translate(`kind.${kind}`)}</h2>
        <RequestStatus account={account} request={request} />
      </div>
      {newTeam ? (
        <TeamDifference before={formerTeam} next={newTeam} nameOf={nameOf} />
      ) : undefined}
      <RequestTerms account={account} request={request} />
      {isOpen && request.sendingBy === undefined ? (
        <RequestWarnings account={account} request={request} />
      ) : undefined}
      <VoteRoster account={account} request={request} />
      {newTeam ? (
        <ConfirmationRoster account={account} request={request} />
      ) : undefined}
      <RequestControls account={account} request={request} />
      {isOpen || request.isUnsent ? (
        <PassRequest account={account} request={request} />
      ) : undefined}
    </div>
  );
}

function RequestContent({
  account,
}: {
  account: SharedAccountView;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { requestId } = useParams();
  const request = account.requests.find(({ id }) => id === requestId);
  const isFinished = request !== undefined && request.status !== "open";
  useEffect(() => {
    if (requestId && isFinished) {
      markOutcomesSeen([requestId]);
    }
  }, [requestId, isFinished]);
  if (!request) {
    return (
      <section className="groups-decision tre-panel ui-card gd-status">
        <p role="status">{translate("requestMissing")}</p>
      </section>
    );
  }
  return (
    <section className="groups-decision pl-create tre-compose tre-proposal-detail">
      <RequestPanel account={account} request={request} />
      <RequestSide account={account} request={request} />
    </section>
  );
}

export function MultisigRequestPage(): React.JSX.Element {
  return (
    <AccountScreen back={{ to: sharedAccountPaths.account, label: "back" }}>
      {(account) => <RequestContent account={account} />}
    </AccountScreen>
  );
}
