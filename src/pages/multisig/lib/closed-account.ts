import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export function hasMoney({ balances }: SharedAccountView): boolean {
  return balances.some(({ amount }) => amount > NO_STROOPS);
}

export function closedHintKey(account: SharedAccountView): string {
  return hasMoney(account) ? "closedMoneyHint" : "closedEmptyHint";
}
