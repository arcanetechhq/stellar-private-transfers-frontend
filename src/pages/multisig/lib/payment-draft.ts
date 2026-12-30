import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  assetMoney,
  moneyIssue,
  type AssetMoney,
  type MoneyIssue,
} from "@/features/shared-accounts";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";
import { amountOf } from "./payment-amount";
import type { SpendLimit } from "./spend-limit";
import { isAccountAddress } from "./team-rules";

export type PaymentKind = "payment" | "withdrawal";

export type PaymentDraft = {
  asset: string;
  amount: string;
  recipient: string;
  days: number;
};

export type DraftIssue =
  "invalidAmount" | "invalidAddress" | "sameAccount" | "chooseAsset";

export function draftIssue(
  draft: PaymentDraft,
  account: Pick<SharedAccountView, "address">,
): DraftIssue | undefined {
  if (!draft.asset) {
    return "chooseAsset";
  }
  if (amountOf(draft.amount) === undefined) {
    return "invalidAmount";
  }
  if (!isAccountAddress(draft.recipient)) {
    return "invalidAddress";
  }
  return draft.recipient === account.address ? "sameAccount" : undefined;
}

export function draftShortage(
  { asset, amount }: PaymentDraft,
  source: { account: SharedAccountView; limit: SpendLimit | undefined },
): "notEnough" | undefined {
  const value = amountOf(amount);
  const { total } = assetMoney(source.account, { asset });
  const isShort =
    value !== undefined && value > (source.limit?.overall ?? total);
  return isShort ? "notEnough" : undefined;
}

export function shortageKey(
  issue: string | undefined,
  limit: SpendLimit | undefined,
): string | undefined {
  const isKnown = limit !== undefined && limit.atOnce > NO_STROOPS;
  return issue === "notEnough" && isKnown ? "aboveLimit" : issue;
}

export type PaymentCheck = {
  money: AssetMoney;
  issue: MoneyIssue | undefined;
};

export function checkMoney(
  account: SharedAccountView,
  payment: { asset: string; amount: bigint; fee: bigint },
): PaymentCheck {
  const money = assetMoney(account, { asset: payment.asset });
  return { money, issue: moneyIssue(money, payment.amount + payment.fee) };
}
