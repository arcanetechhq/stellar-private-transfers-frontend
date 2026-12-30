import { recipientNullifierFromOutputRecords } from "@/shared/lib/payment-link/recipient-nullifier";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import type {
  RunConfidentialTransferInput,
  RunConfidentialTransferResult,
  StartedSubmission,
} from "./confidential-transfer-mutation-types";
import type { RecipientTransferTarget } from "./run-confidential-transfer-mutation";
import { prepareSdkTransfer } from "./run-confidential-transfer-sdk-execute";

export async function prepareTransferExecution(parameters: {
  input: RunConfidentialTransferInput;
  recipientTarget: RecipientTransferTarget;
  readEscrowNonce: () => string | undefined;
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
  await input.submission?.beforeSubmit(
    recipientCommitmentFromOutput(prepared.prepared.outputRecords[0]),
  );
  const operationId = crypto.randomUUID();
  input.onSubmitting?.(
    startedSubmission({
      walletPublicKey: input.walletPublicKey,
      operationId,
      outputRecords: prepared.prepared.outputRecords,
      escrowNonce: parameters.readEscrowNonce(),
    }),
  );
  const submitted = await routePreparedTransact({
    operationId,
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
    ...(input.submission
      ? { submissionContext: input.submission.context }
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

type PreparedRecipientOutput = {
  id?: string;
  commitmentHex?: string;
  coinNote?: { nullifier?: string };
};

function startedSubmission(input: {
  walletPublicKey: string;
  operationId: string;
  outputRecords: PreparedRecipientOutput[];
  escrowNonce: string | undefined;
}): StartedSubmission {
  const recipientNullifier = recipientNullifierFromOutputRecords(
    input.outputRecords,
  );
  return {
    walletPublicKey: input.walletPublicKey,
    operationId: input.operationId,
    recipientCommitment: recipientCommitmentFromOutput(input.outputRecords[0]),
    ...(recipientNullifier ? { recipientNullifier } : {}),
    ...(input.escrowNonce ? { escrowNonce: input.escrowNonce } : {}),
  };
}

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
