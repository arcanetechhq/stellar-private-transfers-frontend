import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  addInterestDeposit,
  fromMinor,
  type SavedInterestDeposit,
} from "@/entities/interest-deposit";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address";
import { listWalletScalarsForOwnerFromSdkState } from "@/shared/lib/privacy-sdk/wallet-scalar-sdk-state";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import { failureMessage, reportFailure } from "@/shared/lib/failure";
import { runReturnInterestDeposit } from "../lib/run-return-interest-deposit";
import { spendScalarOwningDeposit } from "../lib/spend-scalar-for-return";

export function useReturnInterestDeposit(input: { privateAddress: string }) {
  const { t: translate } = useTranslation("placement");
  const [returning, setReturning] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const busy = useRef(false);
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletScalar } = useWalletPrivateAddress();
  const storedScalars = useAppSelector((state) =>
    listWalletScalarsForOwnerFromSdkState({
      state,
      owner: walletPublicKey ?? "",
    }).map((entry) => entry.scalarHex),
  );

  async function send(deposit: SavedInterestDeposit) {
    await sendDeposits({
      deposits: deposit.underlying === 0 ? [] : [deposit],
      privateAddress: input.privateAddress,
      walletPublicKey: walletPublicKey ?? "",
      storedScalars,
      ensureWalletScalar,
      dispatch,
      busy,
      setReturning,
      setFailure,
      failedLabel: translate("returnFailed"),
    });
  }

  async function sendAll(deposits: SavedInterestDeposit[]) {
    await sendDeposits({
      deposits: deposits.filter((deposit) => deposit.underlying !== 0),
      privateAddress: input.privateAddress,
      walletPublicKey: walletPublicKey ?? "",
      storedScalars,
      ensureWalletScalar,
      dispatch,
      busy,
      setReturning,
      setFailure,
      failedLabel: translate("returnFailed"),
    });
  }

  return {
    mainAddress: input.privateAddress,
    returning,
    failure,
    send,
    sendAll,
  };
}

async function sendDeposits(input: {
  deposits: SavedInterestDeposit[];
  privateAddress: string;
  walletPublicKey: string;
  storedScalars: string[];
  ensureWalletScalar: (privateAddress?: string) => Promise<string>;
  dispatch: AppDispatch;
  busy: { current: boolean };
  setReturning: (returning: boolean) => void;
  setFailure: (failure: string | undefined) => void;
  failedLabel: string;
}): Promise<void> {
  if (input.busy.current || input.deposits.length === 0) {
    return;
  }
  input.busy.current = true;
  input.setReturning(true);
  input.setFailure(undefined);
  try {
    for (const deposit of input.deposits) {
      await returnOne({
        dispatch: input.dispatch,
        walletPublicKey: input.walletPublicKey,
        spendScalarHex: await spendScalarOwningDeposit({
          spendScalarHexes: [
            await input.ensureWalletScalar(input.privateAddress),
            ...input.storedScalars,
          ],
          account: deposit.account,
          blendPool: deposit.blendPool,
          reserve: deposit.reserve,
          chainIndex: deposit.chainIndex,
        }),
        deposit,
        privateAddress: input.privateAddress,
      });
    }
  } catch (error: unknown) {
    reportFailure("interest", error);
    input.setFailure(failureMessage(error, input.failedLabel));
  } finally {
    input.busy.current = false;
    input.setReturning(false);
  }
}

async function returnOne(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  deposit: SavedInterestDeposit;
  privateAddress: string;
}): Promise<void> {
  const returned = await runReturnInterestDeposit({
    dispatch: input.dispatch,
    walletPublicKey: input.walletPublicKey,
    spendScalarHex: input.spendScalarHex,
    assetId: input.deposit.assetId,
    amountDisplay: String(input.deposit.underlying),
    privateAddress: input.privateAddress,
    chainIndex: input.deposit.chainIndex,
    account: input.deposit.account,
    blendPool: input.deposit.blendPool,
    reserve: input.deposit.reserve,
  });
  input.dispatch(
    addInterestDeposit({
      assetId: input.deposit.assetId,
      chainIndex: input.deposit.chainIndex,
      account: input.deposit.account,
      blendPool: input.deposit.blendPool,
      reserve: input.deposit.reserve,
      underlying: Number(fromMinor(returned.underlying)),
      ...(returned.txId ? { txId: returned.txId } : {}),
      recipient: input.privateAddress,
    }),
  );
}
