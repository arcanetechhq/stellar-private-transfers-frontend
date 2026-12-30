import React, { useState } from "react";
import { ArrowUpRight, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SharedAccountRequest } from "@arcanetech/privacy-sdk-stellar";
import {
  isFundedNow,
  myAddress,
  useSharedAccounts,
} from "@/features/shared-accounts";
import { isFormer, requestStage } from "../lib/activity";
import { changeOf } from "../lib/team-change";
import {
  useDecision,
  type Decision,
  type DecisionKind,
} from "../model/use-decision";
import { usePeople } from "../model/use-people";
import { useWalletHint } from "../model/use-wallet-hint";
import { Confirmation, Issue, Notice, Spinner } from "./primitives";
import { RequestProgress } from "./request-progress";
import type { RequestProperties } from "./request-properties";
import { StatusLine } from "./status-line";

const ICON_SIZE = 17;
const SMALL_ICON_SIZE = 16;

const ICONS = {
  approve: Check,
  confirm: Check,
  decline: X,
  cancel: X,
  send: ArrowUpRight,
};

const DECISION_ORDER: readonly DecisionKind[] = [
  "cancel",
  "decline",
  "confirm",
  "approve",
  "send",
];

function DecisionButton(properties: {
  kind: DecisionKind;
  decision: Decision;
  run: () => unknown;
  disabled?: boolean;
  isSmall: boolean;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { kind, decision, run, disabled, isSmall } = properties;
  const isNegative = kind === "decline" || kind === "cancel";
  const Icon = ICONS[kind];
  return (
    <button
      type="button"
      className={isNegative ? "tre-secondary tre-danger" : "tre-primary"}
      disabled={decision.busy || disabled}
      onClick={run}
    >
      {decision.active === kind ? (
        <Spinner />
      ) : (
        <Icon
          size={isNegative || isSmall ? SMALL_ICON_SIZE : ICON_SIZE}
          aria-hidden="true"
        />
      )}
      {translate(`action.${kind}`)}
    </button>
  );
}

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

function allowedDecisions(
  { account, request }: RequestProperties,
  me: string,
): DecisionKind[] {
  const isAuthor = request.author === me;
  const hasAnswered =
    request.approvedBy.includes(me) || request.declinedBy.includes(me);
  const canDecline = !isAuthor && !hasAnswered;
  if (request.sendingBy !== undefined) {
    return [];
  }
  const allowed: Record<DecisionKind, boolean> = {
    cancel: request.canCancel,
    decline: account.isMember && canDecline && !request.canSend,
    confirm: request.canConfirm,
    approve: request.canApprove && !request.canSend && !request.willApprove,
    send: request.canSend,
  };
  return DECISION_ORDER.filter((kind) => allowed[kind]);
}

function Buttons({
  account,
  request,
  decision,
}: RequestProperties & { decision: Decision }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [checked, setChecked] = useState(false);
  const { me } = usePeople();
  const { needsAttention } = decision;
  const isStopped = (kind: DecisionKind) =>
    (kind === "approve" && needsAttention && !checked) ||
    (kind === "send" && !isFundedNow(account, request));
  return (
    <>
      {needsAttention ? (
        <Notice>
          <p>{translate("teamWarning")}</p>
          <Confirmation checked={checked} change={setChecked}>
            {translate("warningRead")}
          </Confirmation>
        </Notice>
      ) : undefined}
      <div className="tre-actions">
        {allowedDecisions({ account, request }, me).map((kind) => (
          <DecisionButton
            key={kind}
            kind={kind}
            decision={decision}
            run={() =>
              kind === "approve" ? decision.approve(checked) : decision[kind]()
            }
            disabled={isStopped(kind)}
            isSmall={request.kind === "team-change"}
          />
        ))}
      </div>
    </>
  );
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

function Closed(
  properties: RequestProperties & { decision: Decision },
): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { request, decision } = properties;
  return (
    <>
      <StatusLine
        issue={decision.errorKey}
        outcome={request.status === "done" ? "confirmed" : undefined}
      >
        {translate(request.canCancel ? "closed.wasOut" : closedKey(request))}
      </StatusLine>
      {request.canCancel ? <Buttons {...properties} /> : undefined}
    </>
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
  const { errorKey, needsAttention } = decision;
  const { sendingBy } = request;
  if (sendingBy !== undefined) {
    return (
      <SendingNow
        text={translate(sendingHint(request, me), {
          name: labelOf(sendingBy),
        })}
        errorKey={errorKey}
      />
    );
  }
  return (
    <div className="gd-controls" aria-busy={decision.busy}>
      <StatusLine issue={needsAttention ? undefined : errorKey}>
        {translate(hint)}
      </StatusLine>
      <Buttons account={account} request={request} decision={decision} />
    </div>
  );
}
