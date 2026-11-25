import type { SavedInterestDeposit } from "../model/interest-deposit";

export type ListedInterestDeposit = {
  account: string;
  chainIndex: number;
  underlying: string;
  txId: string;
  blendPool: string;
  feeSource?: string;
  recipient?: string;
};

export function listedInterestDeposit(
  item: SavedInterestDeposit,
): ListedInterestDeposit {
  return {
    account: item.account,
    chainIndex: item.chainIndex,
    underlying: String(item.underlying),
    txId: item.txId ?? "",
    blendPool: item.blendPool,
    ...(item.recipient ? { recipient: item.recipient } : {}),
  };
}
