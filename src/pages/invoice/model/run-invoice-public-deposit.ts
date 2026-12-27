import { bindDepositRelayPorts } from "@/features/deposit";
import type { AppDispatch } from "@/store";
import { prepareSdkDeposit } from "@/shared/lib/privacy-sdk/execute-sdk-deposit.js";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops.js";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { bindInvoicePaymentFromPrepared } from "@/shared/lib/invoice/bind-invoice-payment";

export async function resolvePayeeDepositTargetForInvoice(input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}): Promise<{
  payeePrivateAddress: string;
  escrowNonce?: string;
}> {
  const privacyClient = getPrivacySdkClientOrThrow();
  const resolved = await privacyClient.resolveTransferRecipient({
    recipientStellarAddress: input.payeeAccountAddress.trim(),
    walletPublicKey: input.payerAccountAddress.trim(),
  });
  const escrowNonce = resolved.escrowSend?.nonceDecimal.trim() ?? "";
  return {
    payeePrivateAddress: resolved.recipientPrivateAddressStpl1,
    ...(escrowNonce ? { escrowNonce } : {}),
  };
}

export async function resolvePayeePrivateAddressForInvoice(input: {
  payeeAccountAddress: string;
  payerAccountAddress: string;
}): Promise<string> {
  const resolved = await resolvePayeeDepositTargetForInvoice(input);
  return resolved.payeePrivateAddress;
}

export async function submitInvoicePublicDeposit(input: {
  dispatch: AppDispatch;
  invoiceId: string;
  payeePrivateAddress: string;
  payerAccountAddress: string;
  assetId: string;
  amountDisplay: number;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): Promise<{ txId: string; recipientCommitment: string }> {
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
  const payerPrivateAddress = await input.ensureWalletPrivateAddress();
  const spendScalarHex = await input.ensureWalletScalar();
  await bindInvoicePaymentFromPrepared({
    invoiceId: input.invoiceId,
    owner: input.payerAccountAddress,
    prepared: preparedOperation.prepared,
    spendScalarHex,
    payerPrivateAddress,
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
  const recipientCommitment =
    preparedOperation.prepared.transactArtifacts?.commitmentHex?.trim() ??
    preparedOperation.prepared.outputRecords[0]?.commitmentHex?.trim() ??
    "";
  return { txId: routed.txId, recipientCommitment };
}
