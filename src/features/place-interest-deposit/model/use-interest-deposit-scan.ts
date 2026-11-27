import { useEffect, useRef } from "react";
import {
  preservePlacementMeta,
  rememberInterestDeposit,
  replaceInterestDeposits,
  scanOpenedInterestDeposits,
  selectSavedInterestDeposits,
} from "@/entities/interest-deposit";
import { keepXccyRows } from "../lib/keep-xccy-rows";
import { selectWalletPublicKey } from "@/entities/wallet";
import { listWalletScalarsForOwnerFromSdkState } from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state";
import { useAppDispatch, useAppSelector } from "@/store";

const SCALAR_SEPARATOR = "\n";

export function useInterestDepositScan(input?: {
  privateAddress?: string;
  ensureWalletScalar?: (privateAddress?: string) => Promise<string>;
}): void {
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const saved = useAppSelector(selectSavedInterestDeposits);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const ensureRef = useRef(input?.ensureWalletScalar);
  ensureRef.current = input?.ensureWalletScalar;
  const privateAddress = input?.privateAddress ?? "";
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
    void scanWalletDeposits({
      walletPublicKey,
      privateAddress,
      scalarKey,
      ensureWalletScalar: ensureRef.current,
    }).then((rows) => {
      if (cancelled || !rows) {
        return;
      }
      const next = preservePlacementMeta(
        savedRef.current,
        keepXccyRows({ saved: savedRef.current, scanned: rows }),
      );
      dispatch(replaceInterestDeposits(next));
      for (const row of next) {
        void rememberInterestDeposit(row).catch(() => undefined);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dispatch, privateAddress, scalarKey, walletPublicKey]);
}

async function scanWalletDeposits(input: {
  walletPublicKey: string;
  privateAddress: string;
  scalarKey: string;
  ensureWalletScalar?: (privateAddress?: string) => Promise<string>;
}) {
  const stored = uniqueScalars(input.scalarKey.split(SCALAR_SEPARATOR));
  const spendScalarHexes = await scalarsForScan({ ...input, stored });
  if (!spendScalarHexes) {
    return undefined;
  }
  return scanOpenedInterestDeposits({
    walletPublicKey: input.walletPublicKey,
    spendScalarHexes,
  });
}

async function scalarsForScan(input: {
  walletPublicKey: string;
  privateAddress: string;
  stored: string[];
  ensureWalletScalar?: (privateAddress?: string) => Promise<string>;
}): Promise<string[] | undefined> {
  if (input.stored.length > 0) {
    return input.stored;
  }
  if (
    !input.ensureWalletScalar ||
    input.walletPublicKey.trim().length === 0 ||
    input.privateAddress.trim().length === 0
  ) {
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
