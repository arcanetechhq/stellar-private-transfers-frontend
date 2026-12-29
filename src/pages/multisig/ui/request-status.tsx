import React from "react";
import { useTranslation } from "react-i18next";
import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import {
  myAddress,
  needsMe,
  requestMoneyIssue,
} from "@/features/shared-accounts";
import { requestStage } from "../lib/activity";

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

type StatusProperties = {
  account: SharedAccountView;
  request: SharedAccountRequest;
  isPersonal?: boolean;
};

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

function statusLabel(properties: StatusProperties): string {
  const { account, request, isPersonal } = properties;
  const stage = requestStage(request);
  if (stage === "open") {
    return isPersonal || !account.isMember
      ? openLabel(account, request)
      : "status.open";
  }
  if (stage === "done" && request.kind === "team-change") {
    return "status.applied";
  }
  const isShort =
    stage === "ready" && requestMoneyIssue(account, request) === "notEnough";
  return isShort ? "status.unfunded" : `status.${stage}`;
}

export function RequestStatus(properties: StatusProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const label = statusLabel(properties);
  const { request } = properties;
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
