import React from "react";
import { useTranslation } from "react-i18next";
import { usePeople } from "../model/use-people";
import { RosterItem, Vote, type VoteState } from "./policy";
import { requestStage } from "../lib/activity";
import { votersOf } from "../lib/voters";
import type { RequestProperties } from "./request-properties";
import { Progress } from "./request-status";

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
  const { status, approvedBy, approvalsNeeded } = request;
  const isComplete =
    approvalsNeeded > 0 && approvedBy.length >= approvalsNeeded;
  return status === "open" && !isComplete ? "waiting" : "none";
}

const VISIBLE_MEMBERS = 3;

const VOTE_TEXT = {
  yes: "approved",
  no: "rejected",
  waiting: "waiting",
  none: "noVote",
} as const;

function Approvals({
  request,
}: Pick<RequestProperties, "request">): React.JSX.Element | undefined {
  const { approvalsNeeded, approvedBy } = request;
  return approvalsNeeded > 0 ? (
    <Progress approved={approvedBy.length} required={approvalsNeeded} />
  ) : undefined;
}

function VoteList({ account, request }: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const people = usePeople(account);
  const isPayment = request.kind !== "team-change";
  const textOf = (address: string) => {
    const vote = voteOf({ request }, address);
    const isAuthor = request.author === address;
    const hasSigned = isPayment ? vote === "yes" : vote === "waiting";
    if (isAuthor && hasSigned) {
      return "proposed";
    }
    return isPayment && vote === "none" ? "didNotVote" : VOTE_TEXT[vote];
  };
  const markOf = (address: string) => {
    const vote = voteOf({ request }, address);
    return vote === "none" && !isPayment ? "waiting" : vote;
  };
  const voters = votersOf(account, request);
  return (
    <ol
      aria-label={translate("members")}
      tabIndex={isPayment && voters.length > VISIBLE_MEMBERS ? 0 : undefined}
    >
      {voters.map(({ address, index }) => (
        <RosterItem
          key={address}
          address={address}
          index={index}
          people={people}
        >
          <Vote state={markOf(address)}>{translate(textOf(address))}</Vote>
        </RosterItem>
      ))}
    </ol>
  );
}

export function PaymentMembers({
  account,
  request,
}: RequestProperties): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  return votersOf(account, request).length > 0 ? (
    <div className="tre-roster gd-members">
      <div className="tre-bar">
        <h3>{translate("members")}</h3>
        <Approvals request={request} />
      </div>
      <VoteList account={account} request={request} />
    </div>
  ) : undefined;
}

function AuthorHint({
  account,
  request,
}: RequestProperties): React.JSX.Element | undefined {
  const { t: translate } = useTranslation("multisig");
  const { me, labelOf } = usePeople(account);
  const { author, approvedBy, declinedBy } = request;
  const hasAnswered =
    author === undefined || [...approvedBy, ...declinedBy].includes(author);
  if (hasAnswered || author === me || requestStage(request) !== "open") {
    return undefined;
  }
  return (
    <p className="tre-muted">
      {translate("authorApprovalHint", { name: labelOf(author) })}
    </p>
  );
}

export function ChangeMembers(
  properties: RequestProperties,
): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <>
      <div className="tre-bar">
        <h2>{translate("approvals")}</h2>
        <Approvals request={properties.request} />
      </div>
      <div className="tre-roster">
        <div className="tre-bar">
          <h3>{translate("members")}</h3>
        </div>
        <VoteList {...properties} />
        <AuthorHint {...properties} />
      </div>
    </>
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
    <div className="tre-roster">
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
