import { blendPairs } from "@/shared/config/blend-placement";
import { xccyMarkets } from "@/shared/config/xccy-placement";
import type { SavedInterestDeposit } from "../model/interest-deposit";
import {
  restoreOpenedInterestDeposits,
  type RestoredListedDeposit,
} from "./restore-interest-deposit-list";
import { restoreOpenedXccyInterestDeposits } from "./restore-xccy-interest-deposits";

export async function scanOpenedInterestDeposits(input: {
  walletPublicKey: string;
  spendScalarHexes: string[];
}): Promise<SavedInterestDeposit[] | undefined> {
  const pairs = blendPairs();
  const markets = xccyMarkets();
  const spendScalarHexes = uniqueScalars(input.spendScalarHexes);
  if (
    input.walletPublicKey.trim().length === 0 ||
    spendScalarHexes.length === 0 ||
    (pairs.length === 0 && markets.length === 0)
  ) {
    return undefined;
  }
  const blend =
    pairs.length === 0
      ? []
      : await restoreOpenedInterestDeposits({
          spendScalarHexes,
          pairs,
        });
  const xccy = await restoreOpenedXccyInterestDeposits({
    spendScalarHexes,
    markets,
  });
  return [...blend.map(savedFromRestored), ...xccy];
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
