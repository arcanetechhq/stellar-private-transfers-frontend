import type { AppDispatch } from "@/store";
import type { CoinWithMetadata } from "@/entities/coin";
import type { SubmissionContext } from "@/shared/lib/protocol-relay/submission-context";

export interface CheckedSubmission {
  context: SubmissionContext;
  beforeSubmit: (recipientCommitment: string) => Promise<void>;
}

// NOTE: The client learns these before the money moves. Later they are the only way to find the result of a transfer after the window was closed.
export interface StartedSubmission {
  walletPublicKey: string;
  operationId: string;
  recipientCommitment: string;
  recipientNullifier?: string;
  escrowNonce?: string;
}

export interface RunConfidentialTransferInput {
  dispatch: AppDispatch;
  walletPublicKey: string;
  networkPassphrase: string;
  sorobanRpcUrl: string;
  senderPrivateAddress: string;
  recipientStellarAddress: string;
  recipientPrivateAddressStpl1: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
  finalizedCoinsForSenderAndAsset: CoinWithMetadata[];
  submission?: CheckedSubmission;
  onSubmitting?: (started: StartedSubmission) => void;
}

export interface RunConfidentialTransferResult {
  txId: string;
  coinDeliveryWarning?: string;
  recipientCommitment?: string;
  escrowNonce?: string;
  recipientNullifier?: string;
}
