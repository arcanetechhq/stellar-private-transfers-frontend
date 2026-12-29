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
  sharedAccountPaths,
} from "@/features/shared-accounts";
import { requestStage } from "../lib/activity";
import { formatMoment } from "../lib/format";
import { useAccountAssets } from "../model/use-account-assets";
import { usePeople } from "../model/use-people";
import { AssetIcon, Money } from "./primitives";

const ICON_SIZE = 17;
const CHEVRON_SIZE = 15;

const STAGE_LOOK = {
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
  const { approved, required, label = "progress" } = properties;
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

function statusLabel(
  account: SharedAccountView,
  request: SharedAccountRequest,
): string {
  const stage = requestStage(request);
  if (stage !== "open") {
    return `status.${stage}`;
  }
  const me = myAddress(account);
  if (me && request.approvedBy.includes(me)) {
    return "approvalSent";
  }
  if (me && request.declinedBy.includes(me)) {
    return "rejectionSent";
  }
  return needsMe(account, request) ? "yourTurn" : "status.open";
}

export function RequestStatus(properties: {
  account: SharedAccountView;
  request: SharedAccountRequest;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request } = properties;
  return (
    <span className="tre-status" data-state={STAGE_LOOK[requestStage(request)]}>
      {translate(statusLabel(account, request))}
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
  const isOpen = request.status === "open";
  const time = request.receipt
    ? formatMoment(request.receipt.time)
    : translate("until", { time: formatMoment(request.expiresAt) });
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
