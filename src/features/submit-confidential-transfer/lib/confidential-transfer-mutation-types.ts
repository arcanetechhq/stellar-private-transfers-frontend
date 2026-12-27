import type { AppDispatch } from "@/store";
import type { CoinWithMetadata } from "@/entities/coin";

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
  paymentLinkTransfer?: true;
  invoicePayment?: {
    invoiceId: string;
    spendScalarHex: string;
    payerPrivateAddress: string;
  };
}

export interface RunConfidentialTransferResult {
  txId: string;
  coinDeliveryWarning?: string;
  recipientCommitment?: string;
  escrowNonce?: string;
  recipientNullifier?: string;
}
