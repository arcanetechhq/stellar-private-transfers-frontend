import React, { useState } from "react";
import { ArrowRight, Clock3, Users, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { sharedAccountPaths } from "@/features/shared-accounts";
import { blocksPayment } from "../lib/check-recipient";
import { formatDeadline } from "../lib/format";
import type { PaymentKind } from "../lib/payment-draft";
import {
  usePayment,
  type PaymentReview,
  type PaymentState,
} from "../model/use-payment";
import { AccountScreen } from "./account-screen";
import { PaymentFields } from "./payment-fields";
import { PaymentPreview, PaymentTerms } from "./payment-preview";
import { PaymentWarnings, SplitMoney } from "./payment-warnings";
import { Confirmation, Issue, Spinner } from "./primitives";

const ICON_SIZE = 17;
const SMALL_ICON_SIZE = 16;

type ControlsProperties = {
  kind: PaymentKind;
  state: PaymentState;
};

function isBlocked(review: PaymentReview | undefined): boolean {
  return (
    review?.issue === "notEnough" ||
    review?.issue === "mergeFirst" ||
    blocksPayment(review?.notice)
  );
}

function SignControls({ kind, state }: ControlsProperties): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const [checked, setChecked] = useState(false);
  const { busy, review } = state;
  const isPublic = kind === "withdrawal";
  return (
    <>
      {isPublic ? (
        <Confirmation checked={checked} change={setChecked} disabled={busy}>
          {translate("publicConfirmation")}
        </Confirmation>
      ) : undefined}
      <p id="gt-message" role="status" className="tre-muted">
        {translate(busy ? "hint.wallet" : "firstApproval")}
      </p>
      <Issue issue={state.issue} />
      <div className="tre-actions">
        <button
          type="button"
          className="tre-back"
          disabled={busy}
          onClick={() => {
            state.edit({});
          }}
        >
          {translate("edit")}
        </button>
        <button
          type="button"
          className="tre-primary"
          disabled={busy || isBlocked(review) || (isPublic && !checked)}
          onClick={state.propose}
        >
          {busy ? <Spinner /> : <Wallet size={ICON_SIZE} />}
          {translate(busy ? "checkWallet" : "reviewInWallet")}
        </button>
      </div>
    </>
  );
}

function DraftControls({ state }: { state: PaymentState }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, issue } = state;
  return (
    <>
      <p
        id="gt-message"
        role={issue ? "alert" : "status"}
        className="tre-muted"
      >
        {translate(issue ?? "draftHint")}
      </p>
      <button className="tre-primary" type="submit" disabled={busy}>
        {translate("reviewProposal")}
        {busy ? <Spinner /> : <ArrowRight size={ICON_SIZE} />}
      </button>
    </>
  );
}

function ApprovalPolicy(properties: {
  account: SharedAccountView;
  review: PaymentReview | undefined;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, review } = properties;
  const deadline = review && new Date(review.expiresAt);
  return (
    <dl className="tre-details tre-approval-policy">
      <div>
        <dt>
          <Users size={SMALL_ICON_SIZE} />
          {translate("threshold")}
        </dt>
        <dd>
          {translate("policy", {
            required: account.team?.threshold,
            total: account.team?.members.length,
          })}
        </dd>
      </div>
      <div>
        <dt>
          <Clock3 size={SMALL_ICON_SIZE} />
          {translate("expiry")}
        </dt>
        <dd>
          {deadline ? (
            <time dateTime={deadline.toISOString()}>
              {formatDeadline(deadline)}
            </time>
          ) : (
            "—"
          )}
        </dd>
      </div>
    </dl>
  );
}

function PaymentForm(properties: {
  account: SharedAccountView;
  kind: PaymentKind;
  state: PaymentState;
}): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { account, kind, state } = properties;
  const { review, draft } = state;
  const title = kind === "payment" ? "propose" : "withdrawTitle";
  return (
    <form
      className="pl-form ui-card"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!review) {
          void state.startReview();
        }
      }}
    >
      <h2>{translate(review ? "reviewProposal" : title)}</h2>
      {review ? (
        <PaymentTerms account={account} draft={draft} review={review} />
      ) : (
        <PaymentFields account={account} state={state} />
      )}
      <ApprovalPolicy account={account} review={review} />
      <PaymentWarnings kind={kind} review={review} />
      {review?.issue === "mergeFirst" ? (
        <SplitMoney busy={state.busy} merge={state.merge} />
      ) : undefined}
      {review ? (
        <SignControls kind={kind} state={state} />
      ) : (
        <DraftControls state={state} />
      )}
    </form>
  );
}

function PaymentContent(properties: {
  account: SharedAccountView;
  kind: PaymentKind;
}): React.JSX.Element {
  const { account, kind } = properties;
  const [parameters] = useSearchParams();
  const state = usePayment({
    account,
    kind,
    asset: parameters.get("asset") ?? undefined,
  });
  return (
    <section className="pl-create tre-compose tre-panel groups-transfer">
      <PaymentForm account={account} kind={kind} state={state} />
      <PaymentPreview account={account} state={state} />
    </section>
  );
}

function PaymentPage({ kind }: { kind: PaymentKind }): React.JSX.Element {
  return (
    <AccountScreen back={sharedAccountPaths.account} needsOpenAccount>
      {(account) => <PaymentContent account={account} kind={kind} />}
    </AccountScreen>
  );
}

export function MultisigTransferPage(): React.JSX.Element {
  return <PaymentPage kind="payment" />;
}

export function MultisigWithdrawPage(): React.JSX.Element {
  return <PaymentPage kind="withdrawal" />;
}
