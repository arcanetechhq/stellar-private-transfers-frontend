import { useEffect, useRef, useState } from "react";
import {
  replaceInterestDeposits,
  selectSavedInterestDeposits,
} from "@/entities/interest-deposit";
import { blendPairsForAsset } from "@/shared/config/blend-placement";
import { listWalletScalarsForOwnerFromSdkState } from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state";
import { useAppDispatch, useAppSelector } from "@/store";
import type { ListedInterestDeposit } from "../lib/list-after-placement";
import { rememberInterestDeposit } from "../lib/remember-interest-deposit";
import {
  mergeRestoredInterestDeposits,
  restoreOpenedInterestDeposits,
  type RestoredListedDeposit,
} from "../lib/restore-interest-deposit-list";

const SCALAR_SEPARATOR = "\n";

export function useRestoredInterestDeposits(input: {
  assetId: string;
  walletPublicKey: string;
  privateAddress: string;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
}): {
  deposits: ListedInterestDeposit[];
  replaceDeposits: (deposits: ListedInterestDeposit[]) => void;
} {
  const dispatch = useAppDispatch();
  const saved = useAppSelector(selectSavedInterestDeposits);
  const savedDeposits = useRef(saved);
  savedDeposits.current = saved;
  const [deposits, setDeposits] = useState<ListedInterestDeposit[]>([]);
  const edited = useRef(false);
  const scalarKey = useAppSelector((state) =>
    listWalletScalarsForOwnerFromSdkState({
      state,
      owner: input.walletPublicKey,
    })
      .map((entry) => entry.scalarHex)
      .join(SCALAR_SEPARATOR),
  );

  useEffect(() => {
    if (edited.current) {
      return;
    }
    let cancelled = false;
    void loadRestored({
      assetId: input.assetId,
      walletPublicKey: input.walletPublicKey,
      privateAddress: input.privateAddress,
      scalarKey,
      ensureWalletScalar: input.ensureWalletScalar,
    })
      .then((rows) => {
        if (cancelled || edited.current || !rows) {
          return;
        }
        setDeposits(rows);
        dispatch(
          replaceInterestDeposits(
            mergeRestoredInterestDeposits({
              saved: savedDeposits.current,
              restored: rows,
              assetId: input.assetId,
            }),
          ),
        );
        for (const row of rows) {
          void rememberInterestDeposit(row).catch(() => undefined);
        }
      })
      .catch(() => {
        return;
      });
    return () => {
      cancelled = true;
    };
  }, [
    dispatch,
    input.assetId,
    input.ensureWalletScalar,
    input.privateAddress,
    input.walletPublicKey,
    scalarKey,
  ]);

  return {
    deposits,
    replaceDeposits: (next) => {
      edited.current = true;
      setDeposits(next);
    },
  };
}

async function loadRestored(input: {
  assetId: string;
  walletPublicKey: string;
  privateAddress: string;
  scalarKey: string;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
}): Promise<RestoredListedDeposit[] | undefined> {
  const pairs = blendPairsForAsset(input.assetId);
  const spendScalarHexes = await spendScalarHexesFor(input);
  if (!spendScalarHexes || pairs.length === 0) {
    return undefined;
  }
  return restoreOpenedInterestDeposits({ spendScalarHexes, pairs });
}

async function spendScalarHexesFor(input: {
  walletPublicKey: string;
  privateAddress: string;
  scalarKey: string;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
}): Promise<string[] | undefined> {
  const stored = uniqueScalars(input.scalarKey.split(SCALAR_SEPARATOR));
  if (stored.length > 0) {
    return stored;
  }
  if (input.walletPublicKey.trim().length === 0 || input.privateAddress.trim().length === 0) {
    return undefined;
  }
  return uniqueScalars([await input.ensureWalletScalar(input.privateAddress)]);
}

function uniqueScalars(values: string[]): string[] {
  const seen = new Set<string>();
  const scalars: string[] = [];
  for (const value of values) {
    const scalarHex = value.trim();
    if (scalarHex.length === 0 || seen.has(scalarHex)) {
      continue;
    }
    seen.add(scalarHex);
    scalars.push(scalarHex);
  }
  return scalars;
}
