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
  const txId = item.txId || saved?.txId;
  const recipient = item.recipient || saved?.recipient;
  return {
    ...item,
    ...(txId ? { txId } : {}),
    ...(recipient ? { recipient } : {}),
  };
}
