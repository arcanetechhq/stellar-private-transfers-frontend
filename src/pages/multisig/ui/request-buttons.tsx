import React, { useState } from "react";
import { ArrowUpRight, Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { isFundedNow, sharedAccountPaths } from "@/features/shared-accounts";
import type { Decision, DecisionKind } from "../model/use-decision";
import { usePeople } from "../model/use-people";
import { Confirmation, Notice, Spinner } from "./primitives";
import type { RequestProperties } from "./request-properties";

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

export function allowedDecisions(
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

function BackToQueue({ accountId }: { accountId: string }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  return (
    <div className="tre-actions">
      <Link
        className="tre-primary"
        aria-describedby="gd-message"
        to={sharedAccountPaths.account(accountId)}
      >
        {translate("backToQueue")}
      </Link>
    </div>
  );
}

export function DecisionButtons({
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
  if (decision.isLocked) {
    return <BackToQueue accountId={account.id} />;
  }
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
