import { blendPairs } from "@/shared/config/blend-placement";
import type { SavedInterestDeposit } from "../model/interest-deposit";
import {
  restoreOpenedInterestDeposits,
  type RestoredListedDeposit,
} from "./restore-interest-deposit-list";

export async function scanOpenedInterestDeposits(input: {
  walletPublicKey: string;
  spendScalarHexes: string[];
}): Promise<SavedInterestDeposit[] | undefined> {
  const pairs = blendPairs();
  const spendScalarHexes = uniqueScalars(input.spendScalarHexes);
  if (
    input.walletPublicKey.trim().length === 0 ||
    pairs.length === 0 ||
    spendScalarHexes.length === 0
  ) {
    return undefined;
  }
  const restored = await restoreOpenedInterestDeposits({
    spendScalarHexes,
    pairs,
  });
  return restored.map(savedFromRestored);
}

function savedFromRestored(deposit: RestoredListedDeposit): SavedInterestDeposit {
  return {
    assetId: deposit.assetId,
    chainIndex: deposit.chainIndex,
    account: deposit.account,
    blendPool: deposit.blendPool,
    reserve: deposit.reserve,
    underlying: Number(deposit.underlying),
  };
}

function uniqueScalars(values: string[]): string[] {
  const scalars = values
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  return [...new Set(scalars)];
}
