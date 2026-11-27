import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGetAssetsQuery } from "@/entities/asset";
import type { SavedInterestDeposit } from "@/entities/interest-deposit";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { listWalletScalarsForOwnerFromSdkState } from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import { runExitXccyInterestDeposit } from "../lib/run-exit-xccy-interest-deposit";
import { runExitXccyTokenGroup } from "../lib/run-exit-xccy-token-group";
import { spendScalarOwningXccy } from "../lib/spend-scalar-for-xccy";

const DEFAULT_DECIMALS = 7;

export function useExitInterestDeposit(input: { privateAddress: string }) {
  const session = useExitSession();
  return {
    exiting: session.exiting,
    failure: session.failure,
    exit(deposit: SavedInterestDeposit) {
      void exitOne({
        ...session,
        deposit,
        privateAddress: input.privateAddress,
      });
    },
    exitGroup(deposits: SavedInterestDeposit[]) {
      void exitGroup({
        ...session,
        deposits,
        privateAddress: input.privateAddress,
      });
    },
  };
}

function useExitSession() {
  const { t: translate } = useTranslation("placement");
  const [exiting, setExiting] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const busy = useRef(false);
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey) ?? "";
  const { ensureWalletScalar } = useWalletPrivateAddress();
  const { data: assets } = useGetAssetsQuery();
  const storedScalars = useAppSelector((state) =>
    listWalletScalarsForOwnerFromSdkState({
      state,
      owner: walletPublicKey,
    }).map((entry) => entry.scalarHex),
  );
  return {
    exiting,
    failure,
    setExiting,
    setFailure,
    busy,
    dispatch,
    walletPublicKey,
    ensureWalletScalar,
    assets: assets ?? [],
    storedScalars,
    failedLabel: translate("exitFailed"),
  };
}

async function exitOne(input: {
  deposit: SavedInterestDeposit;
  privateAddress: string;
  busy: { current: boolean };
  setExiting: (exiting: boolean) => void;
  setFailure: (failure: string | undefined) => void;
  dispatch: AppDispatch;
  walletPublicKey: string;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
  assets: Array<{ assetId: string; decimals?: number | null }>;
  storedScalars: string[];
  failedLabel: string;
}): Promise<void> {
  if (input.busy.current || input.deposit.protocolId !== "xccy") {
    return;
  }
  input.busy.current = true;
  input.setExiting(true);
  input.setFailure(undefined);
  try {
    await runExitXccyInterestDeposit({
      dispatch: input.dispatch,
      walletPublicKey: input.walletPublicKey,
      privateAddress: input.privateAddress,
      decimals: decimalsFor(input.assets, input.deposit.assetId),
      spendScalarHex: await spendScalarOwningXccy({
        spendScalarHexes: [
          await input.ensureWalletScalar(input.privateAddress),
          ...input.storedScalars,
        ],
        account: input.deposit.account,
        marketId: input.deposit.marketId ?? input.deposit.blendPool,
        token: input.deposit.reserve,
        chainIndex: input.deposit.chainIndex,
      }),
      deposit: input.deposit,
    });
  } catch (error: unknown) {
    input.setFailure(messageOf(error, input.failedLabel));
  } finally {
    input.busy.current = false;
    input.setExiting(false);
  }
}

async function exitGroup(input: {
  deposits: SavedInterestDeposit[];
  privateAddress: string;
  busy: { current: boolean };
  setExiting: (exiting: boolean) => void;
  setFailure: (failure: string | undefined) => void;
  dispatch: AppDispatch;
  walletPublicKey: string;
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
  assets: Array<{ assetId: string; decimals?: number | null }>;
  storedScalars: string[];
  failedLabel: string;
}): Promise<void> {
  const deposit = input.deposits.find((item) => item.protocolId === "xccy");
  if (input.busy.current || !deposit) {
    return;
  }
  input.busy.current = true;
  input.setExiting(true);
  input.setFailure(undefined);
  try {
    await runExitXccyTokenGroup({
      dispatch: input.dispatch,
      walletPublicKey: input.walletPublicKey,
      privateAddress: input.privateAddress,
      decimals: decimalsFor(input.assets, deposit.assetId),
      spendScalarHex: await spendScalarOwningXccy({
        spendScalarHexes: [
          await input.ensureWalletScalar(input.privateAddress),
          ...input.storedScalars,
        ],
        account: deposit.account,
        marketId: deposit.marketId ?? deposit.blendPool,
        token: deposit.reserve,
        chainIndex: deposit.chainIndex,
      }),
      deposits: input.deposits.filter((item) => item.protocolId === "xccy"),
    });
  } catch (error: unknown) {
    input.setFailure(messageOf(error, input.failedLabel));
  } finally {
    input.busy.current = false;
    input.setExiting(false);
  }
}

function decimalsFor(
  assets: Array<{ assetId: string; decimals?: number | null }>,
  assetId: string,
): number {
  const decimals = assets.find((asset) => asset.assetId === assetId)?.decimals;
  return typeof decimals === "number" ? decimals : DEFAULT_DECIMALS;
}

function messageOf(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
