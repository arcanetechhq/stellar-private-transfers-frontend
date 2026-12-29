import type {
  SharedAccountRequest,
  SharedAccountView,
} from "@arcanetech/privacy-sdk-stellar";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export type AssetMoney = {
  total: bigint;
  inRequests: bigint;
  available: bigint;
  spendableAtOnce: bigint;
};

export function requestCost({ summary }: SharedAccountRequest): bigint {
  return summary.amount + summary.fee;
}

function openCosts(
  account: SharedAccountView,
  query: { asset: string; except?: string },
): bigint {
  let costs = NO_STROOPS;
  for (const request of account.requests) {
    if (
      request.status === "open" &&
      request.id !== query.except &&
      request.summary.asset === query.asset
    ) {
      costs += requestCost(request);
    }
  }
  return costs;
}

export function assetMoney(
  account: SharedAccountView,
  query: { asset: string; except?: string },
): AssetMoney {
  const balance = account.balances.find((row) => row.asset === query.asset);
  const total = balance?.amount ?? NO_STROOPS;
  const inRequests = openCosts(account, query);
  return {
    total,
    inRequests,
    available: total > inRequests ? total - inRequests : NO_STROOPS,
    spendableAtOnce: balance?.spendableAtOnce ?? NO_STROOPS,
  };
}

export type MoneyIssue = "notEnough" | "notEnoughWithOthers" | "mergeFirst";

export function moneyIssue(
  money: AssetMoney,
  cost: bigint,
): MoneyIssue | undefined {
  if (cost > money.total) {
    return "notEnough";
  }
  if (cost > money.spendableAtOnce) {
    return "mergeFirst";
  }
  return cost > money.available ? "notEnoughWithOthers" : undefined;
}
