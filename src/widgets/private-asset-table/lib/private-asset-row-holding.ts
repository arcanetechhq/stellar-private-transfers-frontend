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
  return `/place?assetId=${encodeURIComponent(input.assetId)}`;
}

const PLACEMENT_PATH = "/place?";

export function privateAssetRowView(input: PrivateAssetHolding & {
  hasRemainingInterestDeposit: boolean;
}): { amount: number; openPath: string; opensPlacement: boolean } {
  const amount = privateAssetRowAmount(input);
  const openPath = privateAssetRowPath({
    assetId: input.assetId,
    noteBalance: amount,
    hasRemainingInterestDeposit: input.hasRemainingInterestDeposit,
  });
  return {
    amount,
    openPath,
    opensPlacement: openPath.startsWith(PLACEMENT_PATH),
  };
}
