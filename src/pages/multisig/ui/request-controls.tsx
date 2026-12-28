import React, { useState } from "react";
import { ArrowUpRight, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { myAddress } from "@/features/shared-accounts";
import { requestStage } from "../lib/activity";
import {
  useDecision,
  type Decision,
  type DecisionKind,
} from "../model/use-decision";
import { usePeople } from "../model/use-people";
import { Confirmation, Issue, Notice, Spinner } from "./primitives";
import { RequestProgress } from "./request-progress";
import type { RequestProperties } from "./request-properties";

const ICON_SIZE = 17;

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
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { kind, decision, run, disabled } = properties;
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
        <Icon size={ICON_SIZE} aria-hidden="true" />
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
    return "hint.waitConfirm";
  }
  if (request.canSend) {
    return "hint.send";
  }
  if (me && request.approvedBy.includes(me)) {
    return "hint.signed";
  }
  return request.kind === "team-change" ? "hint.approveTeam" : "hint.approve";
}

function allowedDecisions(
  { account, request }: RequestProperties,
  me: string,
): DecisionKind[] {
  const isAuthor = request.author === me;
  const hasAnswered =
    request.approvedBy.includes(me) || request.declinedBy.includes(me);
  const canDecline = !isAuthor && !hasAnswered;
  const allowed: Record<DecisionKind, boolean> = {
    cancel: account.isMember && isAuthor,
    decline: account.isMember && canDecline,
    confirm: request.canConfirm,
    approve: request.canApprove && !request.canSend,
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
            disabled={kind === "approve" && needsAttention && !checked}
          />
        ))}
      </div>
    </>
  );
}

export function RequestControls({
  account,
  request,
}: RequestProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const decision = useDecision(account, request);
  const { active } = decision;
  const asksWallet = active !== undefined && active !== "decline";
  const hint = asksWallet ? "hint.wallet" : hintOf({ account, request });
  if (decision.active === "send") {
    return <RequestProgress />;
  }
  if (request.status !== "open") {
    return (
      <p role="status" className="tre-muted">
        {translate(`closed.${request.status}`)}
      </p>
    );
  }
  const { errorKey, needsAttention } = decision;
  return (
    <div className="gd-controls" aria-busy={decision.busy}>
      <p role="status" className="tre-muted">
        {translate(hint)}
      </p>
      <Issue issue={needsAttention ? undefined : errorKey} />
      <Buttons account={account} request={request} decision={decision} />
    </div>
  );
}
