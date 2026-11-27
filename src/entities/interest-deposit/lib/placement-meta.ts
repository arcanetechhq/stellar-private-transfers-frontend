import type { SavedInterestDeposit } from "../model/interest-deposit";

export function preservePlacementMeta(
  previous: SavedInterestDeposit[],
  next: SavedInterestDeposit[],
): SavedInterestDeposit[] {
  const prior = new Map(previous.map((item) => [item.account, item]));
  return next.map((item) => keptMeta(item, prior.get(item.account)));
}

function keptMeta(
  item: SavedInterestDeposit,
  saved: SavedInterestDeposit | undefined,
): SavedInterestDeposit {
  return {
    ...item,
    ...kept("txId", item.txId, saved?.txId),
    ...kept("recipient", item.recipient, saved?.recipient),
    ...kept("creditedPayout", item.creditedPayout, saved?.creditedPayout),
    ...kept("settleTx", item.settleTx, saved?.settleTx),
    ...kept("depositTx", item.depositTx, saved?.depositTx),
    ...kept("lockedRate", item.lockedRate, saved?.lockedRate),
    ...kept("exitTime", item.exitTime, saved?.exitTime),
    ...kept("marketId", item.marketId, saved?.marketId),
  };
}

function kept(
  key:
    | "txId"
    | "recipient"
    | "creditedPayout"
    | "settleTx"
    | "depositTx"
    | "lockedRate"
    | "exitTime"
    | "marketId",
  next: string | undefined,
  previous: string | undefined,
): Partial<SavedInterestDeposit> {
  const value = next || previous;
  return value ? { [key]: value } : {};
}
