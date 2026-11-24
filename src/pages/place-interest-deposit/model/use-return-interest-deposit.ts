import { useState } from "react";
import { useTranslation } from "react-i18next";
import { addInterestDeposit } from "@/entities/interest-deposit";
import { selectWalletPublicKey } from "@/entities/wallet";
import { useWalletPrivateAddress } from "@/features/register-private-address/wallet-private-address-context";
import {
  blendRelayAccount,
  type BlendPair,
} from "@/shared/config/blend-placement";
import { useAppDispatch, useAppSelector, type AppDispatch } from "@/store";
import type { ListedInterestDeposit } from "../lib/list-after-placement";
import { fromMinor } from "../lib/placement-amount";
import { runReturnInterestDeposit } from "../lib/run-return-interest-deposit";

export function useReturnInterestDeposit(input: {
  assetId: string;
  selectedPool: BlendPair | undefined;
  deposits: ListedInterestDeposit[];
  privateAddress: string;
  replaceDeposits: (deposits: ListedInterestDeposit[]) => void;
  releaseBalance: () => void;
}) {
  const { t: translate } = useTranslation("placement");
  const [recipient, setRecipient] = useState<string | undefined>();
  const [returning, setReturning] = useState(false);
  const [failure, setFailure] = useState<string | undefined>();
  const dispatch = useAppDispatch();
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const { ensureWalletScalar } = useWalletPrivateAddress();
  const address = recipient ?? input.privateAddress;

  async function send(deposit: ListedInterestDeposit) {
    if (!input.selectedPool || returning || deposit.underlying === "0") {
      return;
    }
    setReturning(true);
    setFailure(undefined);
    try {
      input.replaceDeposits(
        await returnOne({
          dispatch,
          walletPublicKey: walletPublicKey ?? "",
          spendScalarHex: await ensureWalletScalar(input.privateAddress),
          assetId: input.assetId,
          deposit,
          privateAddress: address,
          blendPool: input.selectedPool.blendPool,
          reserve: input.selectedPool.reserve,
          deposits: input.deposits,
        }),
      );
      input.releaseBalance();
    } catch (error: unknown) {
      setFailure(
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : translate("returnFailed"),
      );
    } finally {
      setReturning(false);
    }
  }

  return {
    address,
    mainAddress: input.privateAddress,
    setRecipient,
    returning,
    failure,
    send,
  };
}

async function returnOne(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  assetId: string;
  deposit: ListedInterestDeposit;
  privateAddress: string;
  blendPool: string;
  reserve: string;
  deposits: ListedInterestDeposit[];
}): Promise<ListedInterestDeposit[]> {
  const returned = await runReturnInterestDeposit({
    dispatch: input.dispatch,
    walletPublicKey: input.walletPublicKey,
    spendScalarHex: input.spendScalarHex,
    assetId: input.assetId,
    amountDisplay: input.deposit.underlying,
    privateAddress: input.privateAddress,
    chainIndex: input.deposit.chainIndex,
    account: input.deposit.account,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
  const underlying = fromMinor(returned.underlying);
  input.dispatch(
    addInterestDeposit({
      assetId: input.assetId,
      chainIndex: input.deposit.chainIndex,
      account: input.deposit.account,
      blendPool: input.blendPool,
      reserve: input.reserve,
      underlying: Number(underlying),
    }),
  );
  return input.deposits.map((deposit) =>
    returnedDeposit({
      deposit,
      account: input.deposit.account,
      underlying,
      txId: returned.txId,
      recipient: input.privateAddress,
    }),
  );
}

function returnedDeposit(input: {
  deposit: ListedInterestDeposit;
  account: string;
  underlying: string;
  txId: string;
  recipient: string;
}): ListedInterestDeposit {
  if (input.deposit.account !== input.account) {
    return input.deposit;
  }
  return {
    ...input.deposit,
    underlying: input.underlying,
    txId: input.txId,
    feeSource: blendRelayAccount(),
    recipient: input.recipient,
  };
}
