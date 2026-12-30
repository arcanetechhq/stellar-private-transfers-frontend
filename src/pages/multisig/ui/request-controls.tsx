import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";
import {
  isFundedNow,
  myAddress,
  sharedAccountPaths,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { isFormer, requestStage } from "../lib/activity";
import { changeOf } from "../lib/team-change";
import { useDecision, type Decision } from "../model/use-decision";
import { usePeople } from "../model/use-people";
import { useWalletHint } from "../model/use-wallet-hint";
import { Issue } from "./primitives";
import { allowedDecisions, DecisionButtons } from "./request-buttons";
import { RequestProgress } from "./request-progress";
import type { RequestProperties } from "./request-properties";
import { StatusLine } from "./status-line";

function hintOf({ account, request }: RequestProperties): string {
  const me = myAddress(account);
  if (request.canConfirm) {
    return "hint.confirm";
  }
  const stage = requestStage(request);
  if (stage === "confirming") {
    return request.willApprove ? "hint.willApprove" : "hint.waitConfirm";
  }
  if (request.canSend) {
    return isFundedNow(account, request) ? "hint.send" : "hint.notFunded";
  }
  if (me && request.approvedBy.includes(me)) {
    return "hint.signed";
  }
  if (request.kind !== "team-change") {
    return "hint.approve";
  }
  return changeOf(request) === "threshold"
    ? "hint.approveThreshold"
    : "hint.approveTeam";
}

function sendingHint(request: SharedAccountRequest, me: string): string {
  if (request.isStopLate) {
    return "hint.stopLate";
  }
  return request.sendingBy === me ? "hint.sendingMe" : "hint.sending";
}

function SendingNow(properties: {
  text: string;
  errorKey: string | undefined;
}): React.JSX.Element {
  return (
    <div className="gd-execution-progress">
      <p role="status">{properties.text}</p>
      <div className="gd-progress-segments" aria-hidden="true">
        <span data-segment="current" />
      </div>
      <Issue issue={properties.errorKey} />
    </div>
  );
}

function closedKey({ status, kind }: SharedAccountRequest): string {
  if (status === "done") {
    return `closed.done.${kind}`;
  }
  return status === "outdated" && kind !== "team-change"
    ? "closed.waitsForAuthor"
    : `closed.${status}`;
}

function openIssue(
  properties: RequestProperties & { decision: Decision },
  me: string,
): string | undefined {
  const { errorKey, failed, needsAttention, isLocked } = properties.decision;
  const isStillOpen =
    failed !== undefined && allowedDecisions(properties, me).includes(failed);
  return !needsAttention && (isLocked || isStillOpen) ? errorKey : undefined;
}

function HistoryLink({ accountId }: { accountId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <div className="tre-actions">
      <Link className="tre-primary" to={sharedAccountPaths.history(accountId)}>
        {translate("viewHistory")}
      </Link>
    </div>
  );
}

function Closed(
  properties: RequestProperties & { decision: Decision },
): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, request, decision } = properties;
  const isDone = request.status === "done";
  return (
    <div className="gd-controls">
      <StatusLine
        issue={request.canCancel ? decision.errorKey : undefined}
        outcome={isDone ? "confirmed" : undefined}
      >
        {translate(request.canCancel ? "closed.wasOut" : closedKey(request))}
      </StatusLine>
      {request.canCancel ? <DecisionButtons {...properties} /> : undefined}
      {isDone ? <HistoryLink accountId={account.id} /> : undefined}
    </div>
  );
}

export function RequestControls({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const decision = useDecision(account, request);
  const { labelOf, me } = usePeople(account);
  const { sending } = useSharedAccounts();
  const { active } = decision;
  const asksWallet = active !== undefined && active !== "decline";
  const walletHint = useWalletHint(request.kind === "team-change");
  const hint = asksWallet ? walletHint : hintOf({ account, request });
  const progress = sending[request.id];
  if (progress) {
    return <RequestProgress sending={progress} request={request} />;
  }
  if (request.status !== "open") {
    return <Closed account={account} request={request} decision={decision} />;
  }
  if (isFormer(account, me)) {
    return <StatusLine>{translate("hint.former")}</StatusLine>;
  }
  const { sendingBy } = request;
  if (sendingBy !== undefined) {
    return (
      <SendingNow
        text={translate(sendingHint(request, me), {
          name: labelOf(sendingBy),
        })}
        errorKey={decision.errorKey}
      />
    );
  }
  return (
    <div className="gd-controls" aria-busy={decision.busy}>
      <StatusLine issue={openIssue({ account, request, decision }, me)}>
        {translate(hint)}
      </StatusLine>
      <DecisionButtons
        account={account}
        request={request}
        decision={decision}
      />
    </div>
  );
}
