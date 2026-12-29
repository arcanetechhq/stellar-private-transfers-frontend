import React from "react";
import { ArrowRightLeft, ChevronRight, Combine, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  myAddress,
  needsMe,
  requestMoneyIssue,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import { closedTime, requestStage } from "../lib/activity";
import { formatMoment } from "../lib/format";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { ChangeLine } from "./change-line";
import { AssetIcon, Money } from "./primitives";

const ICON_SIZE = 17;
const CHEVRON_SIZE = 15;

const STAGE_LOOK = {
  sending: "executing",
  ready: "ready",
  confirming: "pending",
  open: "pending",
  done: "confirmed",
  cancelled: "cancelled",
  declined: "rejected",
  expired: "expired",
  outdated: "expired",
  invalid: "rejected",
  closed: "expired",
} as const;

export function Progress(properties: {
  approved: number;
  required: number;
  label?: "progress" | "confirmations";
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { required, label = "progress" } = properties;
  const approved = Math.min(properties.approved, required);
  return (
    <span className="tre-progress">
      {translate(label, { approved, required })}
      <span aria-hidden="true">
        {Array.from({ length: required }, (_unused, index) => (
          <i key={index} data-active={index < approved} />
        ))}
      </span>
    </span>
  );
}

function openLabel(
  account: SharedAccountView,
  request: SharedAccountRequest,
): string {
  const me = myAddress(account);
  if (me === undefined) {
    return request.newTeam ? "status.open" : "status.left";
  }
  if (request.approvedBy.includes(me)) {
    return "approvalSent";
  }
  if (request.declinedBy.includes(me)) {
    return "rejectionSent";
  }
  return needsMe(account, request) ? "yourTurn" : "status.open";
}

function statusLabel(
  account: SharedAccountView,
  request: SharedAccountRequest,
): string {
  const stage = requestStage(request);
  if (stage === "open") {
    return openLabel(account, request);
  }
  const isShort =
    stage === "ready" && requestMoneyIssue(account, request) === "notEnough";
  return isShort ? "status.unfunded" : `status.${stage}`;
}

export function RequestStatus(properties: {
  account: SharedAccountView;
  request: SharedAccountRequest;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request } = properties;
  const label = statusLabel(account, request);
  const look = STAGE_LOOK[requestStage(request)];
  return (
    <span
      className="tre-status"
      data-state={label === "status.unfunded" ? "pending" : look}
    >
      {translate(label)}
    </span>
  );
}

function RequestIcon({
  kind,
}: {
  kind: SharedAccountRequest["kind"];
}): React.JSX.Element {
  if (kind === "merge") {
    return <Combine size={ICON_SIZE} aria-hidden="true" />;
  }
  return kind === "team-change" ? (
    <Users size={ICON_SIZE} aria-hidden="true" />
  ) : (
    <ArrowRightLeft size={ICON_SIZE} aria-hidden="true" />
  );
}

export function RequestSummaryLine(properties: {
  request: SharedAccountRequest;
  hidden: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { describe } = useAccountAssets();
  const { request, hidden } = properties;
  const { summary, kind } = request;
  if (!summary.asset) {
    return (
      <span className="tre-row tre-amount">
        <RequestIcon kind={kind} />
        {translate(`kind.${kind}`)}
      </span>
    );
  }
  const asset = describe(summary.asset);
  return (
    <span className="tre-row tre-amount">
      <AssetIcon asset={asset} />
      <Money amount={summary.amount} asset={asset} hidden={hidden} />
    </span>
  );
}

function ProgressRow({
  request,
}: {
  request: SharedAccountRequest;
}): React.JSX.Element {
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

function useEntryTime(request: SharedAccountRequest): string {
  const { t: translate } = useTranslation("multisig");
  if (request.status === "open") {
    return translate("until", { time: formatMoment(request.expiresAt) });
  }
  const closed = closedTime(request);
  return closed === undefined
    ? translate("dateUnknown")
    : formatMoment(closed);
}

export function RequestEntry(properties: {
  account: SharedAccountView;
  request: SharedAccountRequest;
  hidden: boolean;
  showAccount?: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request, hidden, showAccount } = properties;
  const people = usePeople(account);
  const { recipient } = request;
  const isOpen = request.status === "open" && account.isMember;
  const time = useEntryTime(request);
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
          <RequestSummaryLine request={request} hidden={hidden} />
          <RequestStatus account={account} request={request} />
        </span>
        {recipient ? (
          <span className="tre-destinations">
            {translate(`kind.${request.kind}`)} · {translate("to")}{" "}
            <bdi>{people.labelOf(recipient)}</bdi>
          </span>
        ) : undefined}
        <ChangeLine account={account} request={request} />
        <span className="tre-bar tre-destinations">
          <span>
            {request.author
              ? translate("shortFrom", { name: people.labelOf(request.author) })
              : undefined}
          </span>
          <span>{time}</span>
        </span>
        {isOpen ? <ProgressRow request={request} /> : undefined}
      </Link>
    </li>
  );
}
