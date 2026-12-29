import React from "react";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { requestStage } from "../lib/activity";
import { closedTime } from "../lib/closed-time";
import { formatMoment } from "../lib/format";
import { changeOf } from "../lib/team-change";
import { usePeople } from "../model/use-people";
import { ChangeLine } from "./change-line";
import { PaymentEntry } from "./payment-entry";
import { Progress, RequestStatus } from "./request-status";
import type { RequestProperties } from "./request-properties";
import { ChangeIcon } from "./team-difference";

const CHEVRON_SIZE = 15;

type EntryProperties = RequestProperties & {
  hidden: boolean;
  showAccount?: boolean;
};

function useEntryTime({ request }: RequestProperties): string {
  const { t: translate } = useTranslation("multisig");
  const { status, createdAt, expiresAt } = request;
  if (status === "open" && createdAt === undefined) {
    return translate("until", { time: formatMoment(expiresAt) });
  }
  const time = status === "open" ? createdAt : closedTime(request);
  return time === undefined ? translate("dateUnknown") : formatMoment(time);
}

function ChangeProgress({
  request,
}: Pick<RequestProperties, "request">): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const isConfirming = requestStage(request) === "confirming";
  return (
    <span className="tre-bar tre-next">
      {isConfirming ? (
        <Progress
          label="confirmations"
          approved={request.confirmedBy.length}
          required={request.newTeam?.members.length ?? 0}
        />
      ) : (
        <Progress
          approved={request.approvedBy.length}
          required={request.approvalsNeeded}
        />
      )}
      <span className="tre-review">
        {translate("reviewNow")}
        <ChevronRight size={CHEVRON_SIZE} />
      </span>
    </span>
  );
}

function ChangeEntry(properties: EntryProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request, showAccount } = properties;
  const { labelOf } = usePeople(account);
  const { author, status } = request;
  const time = useEntryTime({ account, request });
  const change = changeOf(request);
  const isOpen = status === "open" && account.isMember;
  return (
    <li>
      <Link
        className="tre-entry"
        to={sharedAccountPaths.request(account.id, request.id)}
      >
        {showAccount ? (
          <span className="tre-destinations">
            {translate("fromAccount")} <bdi>{account.name}</bdi>
          </span>
        ) : undefined}
        <span className="tre-bar">
          <span className="tre-row tre-amount">
            <ChangeIcon kind={change ?? "replace"} />
            {translate(change ? `change.${change}` : "kind.team-change")}
          </span>
          <RequestStatus account={account} request={request} isPersonal />
        </span>
        {status === "open" && !showAccount ? undefined : (
          <ChangeLine account={account} request={request} />
        )}
        <span className="tre-bar tre-destinations">
          <span>
            {author ? translate("shortFrom", { name: labelOf(author) }) : ""}
          </span>
          <span>{time}</span>
        </span>
        {isOpen ? <ChangeProgress request={request} /> : undefined}
      </Link>
    </li>
  );
}

function OtherEntry(properties: EntryProperties): React.JSX.Element {
  const time = useEntryTime(properties);
  return <PaymentEntry {...properties} time={time} />;
}

export function RequestEntry(properties: EntryProperties): React.JSX.Element {
  return properties.request.kind === "team-change" ? (
    <ChangeEntry {...properties} />
  ) : (
    <OtherEntry {...properties} />
  );
}
