import type { AppDispatch } from "@/store";
import type { AssetWithTrustline } from "@/entities/asset";
import { addCoin } from "@/entities/coin";
import {
  buildCoinItemFromSdkDeposit,
  prepareSdkDeposit,
} from "@/shared/lib/privacy-sdk/execute-sdk-deposit.js";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops.js";
import { readWalletScalarFromState } from "@/shared/lib/privacy-sdk/read-wallet-scalar-from-state.js";
import {
  resolveSpendAddress,
  type ResolvedSpendAddress,
} from "@/shared/lib/privacy-sdk/resolve-spend-address.js";
import { runWithSpendKeyOnboarding } from "@/shared/lib/privacy-sdk/spend-key-kyt-onboarding.js";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { store } from "@/store";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { bindDepositRelayPorts } from "./bind-deposit-relay-ports.js";
import type { DepositTransactionResult } from "../model/deposit-transaction-types.js";

type DepositInput = {
  dispatch: AppDispatch;
  asset: AssetWithTrustline;
  amountDisplay: number;
  privateAddress: string;
  walletPublicKey: string;
};

export async function runDepositMutation(
  input: DepositInput,
): Promise<DepositTransactionResult> {
  const privateAddress = input.privateAddress.trim();
  if (!privateAddress) {
    throw new Error("Private address required");
  }
  const spend = await resolveSpendAddress({
    owner: input.walletPublicKey,
    spendScalarHex: readWalletScalarFromState({
      getState: store.getState,
      publicKey: input.walletPublicKey,
      privateAddressStpl1: privateAddress,
    }),
    fallbackPrivateAddress: privateAddress,
  });
  return runWithSpendKeyOnboarding(spend.onboarding, () =>
    submitDeposit(input, spend),
  );
}

async function submitDeposit(
  input: DepositInput,
  spend: ResolvedSpendAddress,
): Promise<DepositTransactionResult> {
  const poolContract = getRequiredPrivacyPoolContractId();
  const preparedOperation = await prepareSdkDeposit({
    walletPublicKey: input.walletPublicKey,
    privateAddress: spend.privateAddress,
    assetId: input.asset.assetId,
    amountStroops: displayAmountToStroops(input.amountDisplay),
  });
  const routed = await routePreparedTransact({
    ports: bindDepositRelayPorts({
      dispatch: input.dispatch,
      execute: async () => {
        const receipt = await preparedOperation.execute();
        return { operationId: receipt.operationId };
      },
    }),
    walletPublicKey: input.walletPublicKey,
    prepared: preparedOperation.prepared,
    ...(spend.onboarding ? { spendKeyOnboarding: spend.onboarding } : {}),
    display: {
      kind: "deposit",
      assetId: input.asset.assetId,
      amountDisplay: input.amountDisplay,
      counterparty: input.walletPublicKey,
      senderPrivateAddress: spend.privateAddress,
    },
  });
  const coinItem = buildCoinItemFromSdkDeposit({
    prepared: preparedOperation.prepared,
    privateAddress: spend.privateAddress,
    assetId: input.asset.assetId,
    poolContract,
    txId: routed.txId,
  });
  input.dispatch(addCoin(coinItem));
  return {
    txId: routed.txId,
    commitmentHex: coinItem.commitmentHex,
    assetId: input.asset.assetId,
    poolContract,
    amountDisplay: input.amountDisplay,
  };
}
