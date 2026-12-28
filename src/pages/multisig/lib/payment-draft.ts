import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import {
  assetMoney,
  moneyIssue,
  type AssetMoney,
  type MoneyIssue,
} from "@/features/shared-accounts";
import { amountInputToStroops, NO_STROOPS } from "@/shared/lib/stellar/stroops";
import { isAccountAddress } from "./team-rules";

export type PaymentKind = "payment" | "withdrawal";

export type PaymentDraft = {
  asset: string;
  amount: string;
  recipient: string;
  comment: string;
  days: number;
};

const AMOUNT = /^\d{1,12}(?:\.\d{1,7})?$/u;

export function draftAmount(draft: PaymentDraft): bigint | undefined {
  if (!AMOUNT.test(draft.amount)) {
    return undefined;
  }
  const amount = amountInputToStroops(draft.amount);
  return amount && amount > NO_STROOPS ? amount : undefined;
}

export type DraftIssue =
  | "invalidAmount"
  | "invalidAddress"
  | "sameAccount"
  | "chooseAsset";

export function draftIssue(
  draft: PaymentDraft,
  account: Pick<SharedAccountView, "address">,
): DraftIssue | undefined {
  if (!draft.asset) {
    return "chooseAsset";
  }
  if (draftAmount(draft) === undefined) {
    return "invalidAmount";
  }
  if (!isAccountAddress(draft.recipient)) {
    return "invalidAddress";
  }
  return draft.recipient === account.address ? "sameAccount" : undefined;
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
