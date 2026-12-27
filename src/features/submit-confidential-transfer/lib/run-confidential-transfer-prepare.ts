import { recipientNullifierFromOutputRecords } from "@/shared/lib/payment-link/recipient-nullifier";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import type {
  RunConfidentialTransferInput,
  RunConfidentialTransferResult,
} from "./confidential-transfer-mutation-types";
import type { RecipientTransferTarget } from "./run-confidential-transfer-mutation";
import { prepareSdkTransfer } from "./run-confidential-transfer-sdk-execute";
import { bindInvoicePaymentFromPrepared } from "@/shared/lib/invoice/bind-invoice-payment";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";

export async function prepareTransferExecution(parameters: {
  input: RunConfidentialTransferInput;
  recipientTarget: RecipientTransferTarget;
}): Promise<RunConfidentialTransferResult> {
  const { input, recipientTarget } = parameters;
  const poolContractId = getRequiredPrivacyPoolContractId();
  const recipientStellarAddress = input.recipientStellarAddress.trim();
  const senderTrim = input.senderPrivateAddress.trim();
  const isEscrowSend = recipientTarget.escrowSend !== undefined;
  const recipientAddress = recipientStellarAddress;
  const privacyClient = getPrivacySdkClientOrThrow();
  await privacyClient.syncPoolMerkleState({
    poolContractId,
    walletPublicKey: input.walletPublicKey,
  });
  const prepared = await prepareSdkTransfer({
    client: privacyClient,
    senderPrivateAddress: senderTrim,
    recipientAddress,
    assetId: input.assetId,
    amountStroops: displayAmountToStroops(input.amountDisplay),
  });
  await bindPreparedInvoicePayment({
    input,
    prepared: prepared.prepared,
  });
  const submitted = await routePreparedTransact({
    ports: createAppRelayPorts({
      dispatch: input.dispatch,
      submitDirect: async () => {
        const receipt = await prepared.execute();
        if (!receipt.operationId) {
          throw new Error("SDK transfer execute did not return operation id");
        }
        return { txId: receipt.operationId };
      },
    }),
    walletPublicKey: input.walletPublicKey,
    prepared: prepared.prepared,
    ...(isEscrowSend ? { escrowSend: true } : {}),
    ...(input.paymentLinkTransfer === true
      ? { paymentLinkTransfer: true as const }
      : {}),
    display: {
      kind: "transfer",
      assetId: input.assetId,
      amountDisplay: input.amountDisplay,
      counterparty: recipientStellarAddress,
      senderPrivateAddress: senderTrim,
    },
  });
  return withRecipientCommitment(submitted, prepared.prepared);
}

async function bindPreparedInvoicePayment(input: {
  input: RunConfidentialTransferInput;
  prepared: StellarPreparedOperation;
}): Promise<void> {
  const invoicePayment = input.input.invoicePayment;
  if (!invoicePayment) {
    return;
  }
  await bindInvoicePaymentFromPrepared({
    invoiceId: invoicePayment.invoiceId,
    owner: input.input.walletPublicKey,
    prepared: input.prepared,
    spendScalarHex: invoicePayment.spendScalarHex,
    payerPrivateAddress: invoicePayment.payerPrivateAddress,
  });
}

type PreparedRecipientOutput = {
  id?: string;
  commitmentHex?: string;
  coinNote?: { nullifier?: string };
};

function recipientCommitmentFromOutput(
  recipient: PreparedRecipientOutput | undefined,
): string {
  const fromHex = recipient?.commitmentHex?.trim() ?? "";
  if (fromHex) {
    return fromHex;
  }
  const id = recipient?.id?.trim() ?? "";
  if (id && !id.startsWith("pending-output:")) {
    return id;
  }
  return "";
}

function withRecipientCommitment(
  submitted: RunConfidentialTransferResult,
  preparedOperation: { outputRecords: PreparedRecipientOutput[] },
): RunConfidentialTransferResult {
  const recipient = preparedOperation.outputRecords[0];
  const recipientCommitment = recipientCommitmentFromOutput(recipient);
  const recipientNullifier = recipientNullifierFromOutputRecords(
    preparedOperation.outputRecords,
  );
  if (!recipientCommitment && !recipientNullifier) {
    return submitted;
  }
  return {
    ...submitted,
    ...(recipientCommitment ? { recipientCommitment } : {}),
    ...(recipientNullifier ? { recipientNullifier } : {}),
  };
}
