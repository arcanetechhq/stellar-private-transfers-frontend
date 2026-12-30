import type { AssetMoney } from "@/features/shared-accounts";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export type SpendLimit = { atOnce: bigint; overall: bigint };

export function spendLimit(
  { total, spendableAtOnce }: AssetMoney,
  feeOnTotal: bigint,
): SpendLimit {
  if (total <= NO_STROOPS) {
    return { atOnce: NO_STROOPS, overall: NO_STROOPS };
  }
  const withoutFee = (money: bigint) => (money * total) / (total + feeOnTotal);
  return { atOnce: withoutFee(spendableAtOnce), overall: withoutFee(total) };
}
