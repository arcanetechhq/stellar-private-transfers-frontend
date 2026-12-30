import React from "react";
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
import { useWalletHint } from "../model/use-wallet-hint";
import { AccountScreen } from "./account-screen";
import { useAccountAssets } from "../model/use-account-assets";
import { PaymentFields } from "./payment-fields";
import { PaymentPreview, PaymentTerms } from "./payment-preview";
import { PaymentWarnings, SplitMoney } from "./payment-warnings";
import { BackButton, Spinner } from "./primitives";
import { StatusLine } from "./status-line";

const ICON_SIZE = 17;
const SMALL_ICON_SIZE = 16;

function isBlocked(review: PaymentReview | undefined): boolean {
  return (
    review?.issue === "notEnough" ||
    review?.issue === "mergeFirst" ||
    blocksPayment(review?.notice)
  );
}

function SignControls({ state }: { state: PaymentState }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, review } = state;
  const walletHint = useWalletHint();
  const waiting = walletHint === "hint.saving" ? "saving" : "checkWallet";
  return (
    <>
      <StatusLine id="gt-message" issue={state.issue}>
        {translate(busy ? walletHint : "firstApproval")}
      </StatusLine>
      <div className="tre-actions">
        <BackButton
          disabled={busy}
          back={() => {
            state.edit({});
          }}
        >
          {translate("edit")}
        </BackButton>
        <button
          type="button"
          className="tre-primary"
          disabled={busy || isBlocked(review) || state.issue !== undefined}
          onClick={state.propose}
        >
          {busy ? <Spinner /> : <Wallet size={ICON_SIZE} />}
          {translate(busy ? waiting : "reviewInWallet")}
        </button>
      </div>
    </>
  );
}

function DraftControls({ state }: { state: PaymentState }): React.JSX.Element {
  const { t: translate } = useTranslation("multisig");
  const { busy, issue, maximum, draft } = state;
  const { ticker } = useAccountAssets().describe(draft.asset);
  const isShort = issue === "notEnough" || issue === "aboveLimit";
  return (
    <>
      <StatusLine
        id="gt-message"
        issue={issue}
        values={{ maximum, asset: ticker }}
      >
        {translate(busy ? "checkingQuote" : "draftHint")}
      </StatusLine>
      <button className="tre-primary" type="submit" disabled={busy || isShort}>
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
        <PaymentFields account={account} kind={kind} state={state} />
      )}
      <ApprovalPolicy account={account} review={review} />
      <PaymentWarnings review={review} />
      {review?.issue === "mergeFirst" ? (
        <SplitMoney
          busy={state.busy}
          disabled={state.issue !== undefined}
          merge={state.merge}
        />
      ) : undefined}
      {review ? (
        <SignControls state={state} />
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
