import type { AssetMoney } from "@/features/shared-accounts";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export type SpendLimit = { atOnce: bigint; overall: bigint };

type QuoteFee = (amount: bigint) => Promise<bigint>;

async function largestPayment(
  money: bigint,
  quoteFee: QuoteFee,
): Promise<bigint> {
  if (money <= NO_STROOPS) {
    return NO_STROOPS;
  }
  const fee = await quoteFee(money);
  const byRate = (money * money) / (money + fee);
  if (byRate + (await quoteFee(byRate)) <= money) {
    return byRate;
  }
  return money > fee ? money - fee : NO_STROOPS;
}

export async function findSpendLimit(
  { total, spendableAtOnce }: Pick<AssetMoney, "total" | "spendableAtOnce">,
  quoteFee: QuoteFee,
): Promise<SpendLimit> {
  const overall = await largestPayment(total, quoteFee);
  const atOnce =
    spendableAtOnce === total
      ? overall
      : await largestPayment(spendableAtOnce, quoteFee);
  return { atOnce, overall };
}
