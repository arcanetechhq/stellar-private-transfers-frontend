import React from "react";
import { useTranslation } from "react-i18next";
import { usePeople } from "../model/use-people";
import { RosterItem, Vote, type VoteState } from "./policy";
import { Progress } from "./request-entry";
import type { RequestProperties } from "./request-properties";

function voteOf(
  { request }: Pick<RequestProperties, "request">,
  address: string,
): VoteState {
  if (request.approvedBy.includes(address)) {
    return "yes";
  }
  if (request.declinedBy.includes(address)) {
    return "no";
  }
  return request.status === "open" ? "waiting" : "none";
}

const VOTE_TEXT = {
  yes: "approved",
  no: "rejected",
  waiting: "waiting",
  none: "noVote",
} as const;

export function VoteRoster({
  account,
  request,
}: RequestProperties): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const current = (account.team?.members ?? []).map(({ address }) => address);
  const voters =
    request.status === "open"
      ? current
      : [...new Set([...request.approvedBy, ...request.declinedBy])];
  if (voters.length === 0) {
    return undefined;
  }
  return (
    <div className="tre-roster gd-members">
      <div className="tre-bar">
        <h3>{translate("approvals")}</h3>
        {request.approvalsNeeded > 0 ? (
          <Progress
            approved={request.approvedBy.length}
            required={request.approvalsNeeded}
          />
        ) : undefined}
      </div>
      <ol aria-label={translate("approvals")}>
        {voters.map((address, index) => {
          const vote = voteOf({ request }, address);
          return (
            <RosterItem
              key={address}
              address={address}
              index={index}
              people={people}
            >
              <Vote state={vote}>{translate(VOTE_TEXT[vote])}</Vote>
            </RosterItem>
          );
        })}
      </ol>
    </div>
  );
}

export function ConfirmationRoster({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const members = request.newTeam?.members ?? [];
  return (
    <div className="tre-roster gd-members">
      <div className="tre-bar">
        <h3>{translate("nextTeam")}</h3>
        <Progress
          label="confirmations"
          approved={request.confirmedBy.length}
          required={members.length}
        />
      </div>
      <p className="tre-muted">{translate("nextTeamHint")}</p>
      <ol aria-label={translate("nextTeam")}>
        {members.map((address, index) => {
          const isConfirmed = request.confirmedBy.includes(address);
          return (
            <RosterItem
              key={address}
              address={address}
              index={index}
              people={people}
            >
              <Vote state={isConfirmed ? "yes" : "waiting"}>
                {translate(isConfirmed ? "confirmed" : "notConfirmed")}
              </Vote>
            </RosterItem>
          );
        })}
      </ol>
    </div>
  );
}
