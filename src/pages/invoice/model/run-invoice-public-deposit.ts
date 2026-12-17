import type { AppDispatch } from "@/store";
import { prepareSdkDeposit } from "@/shared/lib/privacy-sdk/execute-sdk-deposit.js";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops.js";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { bindDepositRelayPorts } from "@/features/deposit/lib/bind-deposit-relay-ports.js";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";

export async function resolvePayeePrivateAddressForInvoice(input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}): Promise<string> {
  const privacyClient = getPrivacySdkClientOrThrow();
  const resolved = await privacyClient.resolveTransferRecipient({
    recipientStellarAddress: input.payeeAccountAddress.trim(),
    walletPublicKey: input.payerAccountAddress.trim(),
  });
  return resolved.recipientPrivateAddressStpl1;
}

export async function submitInvoicePublicDeposit(input: {
  dispatch: AppDispatch;
  payeePrivateAddress: string;
  payerAccountAddress: string;
  assetId: string;
  amountDisplay: number;
}): Promise<{ txId: string }> {
  const payeePrivateAddress = input.payeePrivateAddress.trim();
  if (!payeePrivateAddress) {
    throw new Error("Payee private address required");
  }
  const preparedOperation = await prepareSdkDeposit({
    walletPublicKey: input.payerAccountAddress,
    privateAddress: payeePrivateAddress,
    assetId: input.assetId,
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
    walletPublicKey: input.payerAccountAddress,
    prepared: preparedOperation.prepared,
    display: {
      kind: "deposit",
      assetId: input.assetId,
      amountDisplay: input.amountDisplay,
      counterparty: payeePrivateAddress,
      senderPrivateAddress: payeePrivateAddress,
    },
  });
  return { txId: routed.txId };
}
