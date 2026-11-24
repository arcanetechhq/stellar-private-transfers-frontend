export type PrivateAssetHolding = {
  assetId: string;
  noteBalance: number;
  interestDepositUnderlying: number;
};

export function privateAssetRowAmount(holding: PrivateAssetHolding): number {
  return holding.noteBalance;
}

export function privateAssetRowPath(input: {
  assetId: string;
  noteBalance: number;
  hasRemainingInterestDeposit: boolean;
}): string {
  if (input.noteBalance > 0 || !input.hasRemainingInterestDeposit) {
    return `/create-transfer?assetId=${encodeURIComponent(input.assetId)}`;
  }
  return `/create-transfer?assetId=${encodeURIComponent(input.assetId)}`;
}
