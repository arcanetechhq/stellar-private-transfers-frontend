import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  quoteConfiguredFee,
  sharedAccountPaths,
} from "@/features/shared-accounts";
import {
  checkPrivateRecipient,
  checkPublicRecipient,
  type RecipientNotice,
} from "../lib/check-recipient";
import { amountOf } from "../lib/payment-amount";
import {
  checkMoney,
  draftIssue,
  draftShortage,
  shortageKey,
  type PaymentCheck,
  type PaymentDraft,
  type PaymentKind,
} from "../lib/payment-draft";
import { deadlineAfter, DEFAULT_TERM_DAYS } from "../lib/request-term";
import { useAccountAssets, type AssetLabel } from "./use-account-assets";
import { useAction } from "./use-action";
import { usePeople } from "./use-people";
import { useSpendLimit } from "./use-spend-limit";
import { unconfirmedKey } from "../lib/unconfirmed";
import {
  NO_STROOPS,
  stroopsToAmountInputString,
} from "@/shared/lib/stellar/stroops";

export type PaymentReview = PaymentCheck & {
  amount: bigint;
  fee: bigint;
  expiresAt: number;
  notice: RecipientNotice | undefined;
};

type Source = {
  account: SharedAccountView;
  kind: PaymentKind;
  asset: string | undefined;
};

function firstAsset(source: Source, assets: readonly AssetLabel[]): string {
  const funded = source.account.balances.find(
    ({ amount }) => amount > NO_STROOPS,
  );
  return source.asset ?? funded?.asset ?? assets[0]?.contract ?? "";
}

function useReview(source: Source) {
  const { account, kind } = source;
  const { describe } = useAccountAssets();
  const { me } = usePeople();
  return async (draft: PaymentDraft): Promise<PaymentReview> => {
    const { asset, recipient } = draft;
    const amount = amountOf(draft.amount) ?? NO_STROOPS;
    const [fee, notice] = await Promise.all([
      quoteConfiguredFee({ asset, amount, kind }),
      kind === "payment"
        ? checkPrivateRecipient(recipient, me)
        : checkPublicRecipient(recipient, {
            issuerAddress: describe(asset).dto?.issuerAddress,
          }),
    ]);
    return {
      amount,
      fee,
      notice,
      expiresAt: deadlineAfter(draft.days),
      ...checkMoney(account, { asset, amount, fee }),
    };
  };
}

function useSubmit(source: Source) {
  const { account, kind } = source;
  const navigate = useNavigate();
  const action = useAction();
  const open = (requestId: string | undefined) => {
    if (requestId) {
      void navigate(sharedAccountPaths.request(account.id, requestId));
    }
  };
  const propose = async (
    draft: PaymentDraft,
    { amount, expiresAt }: PaymentReview,
  ) => {
    open(
      await action.run((service) =>
        service.pay(account.id, {
          kind,
          recipient: draft.recipient,
          asset: draft.asset,
          amount,
          expiresAt,
        }),
      ),
    );
  };
  const merge = async (draft: PaymentDraft) => {
    open(
      await action.run((service) =>
        service.merge(account.id, {
          asset: draft.asset,
          expiresAt: deadlineAfter(draft.days),
        }),
      ),
    );
  };
  return { action, propose, merge };
}

export function usePayment(source: Source) {
  const { list } = useAccountAssets();
  const [draft, setDraft] = useState<PaymentDraft>({
    asset: firstAsset(source, list),
    amount: "",
    recipient: "",
    days: DEFAULT_TERM_DAYS,
  });
  const [review, setReview] = useState<PaymentReview>();
  const [issue, setIssue] = useState<string>();
  const [checking, setChecking] = useState(false);
  const attempt = useRef(0);
  const readReview = useReview(source);
  const { action, propose, merge } = useSubmit(source);

  const edit = (patch: Partial<PaymentDraft>) => {
    attempt.current += 1;
    setChecking(false);
    setReview(undefined);
    setIssue(undefined);
    action.reset();
    setDraft({ ...draft, ...patch });
  };
  const startReview = async () => {
    const problem = draftIssue(draft, source.account);
    setIssue(problem);
    if (problem || checking) {
      return;
    }
    attempt.current += 1;
    const current = attempt.current;
    setChecking(true);
    const [found] = await Promise.allSettled([readReview(draft)]);
    if (current !== attempt.current) {
      return;
    }
    setChecking(false);
    if (found.status === "rejected") {
      setIssue("quoteUnavailable");
    } else if (found.value.issue === "notEnough") {
      setIssue("notEnough");
    } else {
      setReview(found.value);
    }
  };
  const limit = useSpendLimit(source.account, {
    asset: draft.asset,
    kind: source.kind,
  });
  const shortage = review
    ? undefined
    : draftShortage(draft, { account: source.account, limit });
  const failure = unconfirmedKey(action.errorKey, { step: "proposal" });
  return {
    draft,
    edit,
    review,
    issue: shortageKey(issue ?? shortage, limit) ?? failure,
    maximum: stroopsToAmountInputString(limit?.atOnce ?? NO_STROOPS),
    busy: checking || action.busy,
    startReview,
    propose: () => (review ? propose(draft, review) : undefined),
    merge: () => merge(draft),
  };
}

export type PaymentState = ReturnType<typeof usePayment>;
