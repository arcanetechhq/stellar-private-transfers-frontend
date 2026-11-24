import { useEffect } from "react";
import { replaceInterestDeposits } from "@/entities/interest-deposit";
import { selectWalletPublicKey } from "@/entities/wallet";
import { rememberInterestDeposit } from "@/pages/place-interest-deposit/lib/remember-interest-deposit";
import {
  restoreOpenedInterestDeposits,
  type RestoredListedDeposit,
} from "@/pages/place-interest-deposit/lib/restore-interest-deposit-list";
import { blendPairs } from "@/shared/config/blend-placement";
import { listWalletScalarsForOwnerFromSdkState } from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state";
import { useAppDispatch, useAppSelector } from "@/store";

const SCALAR_SEPARATOR = "\n";

export function useInterestDepositOverviewScan(): void {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const scalarKey = useAppSelector((state) =>
    listWalletScalarsForOwnerFromSdkState({
      state,
      owner: walletPublicKey,
    })
      .map((entry) => entry.scalarHex)
      .join(SCALAR_SEPARATOR),
  );

  useEffect(() => {
    let cancelled = false;
    void scanOverviewDeposits({
      walletPublicKey,
      scalarKey,
    }).then((rows) => {
      if (cancelled || !rows) {
        return;
      }
      dispatch(replaceInterestDeposits(rows.map(savedFromRestored)));
      for (const row of rows) {
        void rememberInterestDeposit(row).catch(() => undefined);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dispatch, scalarKey, walletPublicKey]);
}

async function scanOverviewDeposits(input: {
  walletPublicKey: string;
  scalarKey: string;
}): Promise<RestoredListedDeposit[] | undefined> {
  const pairs = blendPairs();
  const spendScalarHexes = uniqueScalars(input.scalarKey.split(SCALAR_SEPARATOR));
  if (pairs.length === 0 || spendScalarHexes.length === 0) {
    return undefined;
  }
  if (input.walletPublicKey.trim().length === 0) {
    return undefined;
  }
  return restoreOpenedInterestDeposits({ spendScalarHexes, pairs });
}

function savedFromRestored(deposit: RestoredListedDeposit) {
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
