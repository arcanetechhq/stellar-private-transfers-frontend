export type ListedInterestDeposit = {
  account: string;
  chainIndex: number;
  underlying: string;
  txId: string;
  blendPool: string;
  feeSource?: string;
  recipient?: string;
};

export function depositsForPool(
  deposits: ListedInterestDeposit[],
  blendPool?: string,
): ListedInterestDeposit[] {
  if (!blendPool) {
    return [];
  }
  return deposits.filter((deposit) => deposit.blendPool === blendPool);
}

export function mergeListedDeposits(
  current: ListedInterestDeposit[],
  next: ListedInterestDeposit[],
): ListedInterestDeposit[] {
  const replaced = new Set(next.map((deposit) => deposit.account));
  return [
    ...current.filter((deposit) => !replaced.has(deposit.account)),
    ...next,
  ];
}
