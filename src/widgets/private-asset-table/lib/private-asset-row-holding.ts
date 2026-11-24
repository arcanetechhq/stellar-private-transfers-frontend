export type PrivateAssetHolding = {
  assetId: string;
  noteBalance: number;
  interestDepositUnderlying: number;
};

export function privateAssetRowAmount(holding: PrivateAssetHolding): number {
  return holding.noteBalance;
}
