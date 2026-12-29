import type { SharedAccountView } from "@arcanetech/privacy-sdk-stellar";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export function closedHintKey(account: SharedAccountView): string {
  const isMoneyLeft = account.balances.some(
    ({ amount }) => amount > NO_STROOPS,
  );
  return isMoneyLeft ? "closedMoneyHint" : "closedEmptyHint";
}
