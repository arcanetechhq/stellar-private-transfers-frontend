import { isRejectedWithValue } from "@reduxjs/toolkit";
import type { NavigateFunction } from "react-router";
import type { AssetWithTrustline } from "@/entities/asset";
import { mapPrivacySdkError } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors.js";
import { formatProtocolRelayError, ProtocolRelayClientError } from "@/shared/lib/protocol-relay";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import {
  thisClientOutgoingRecords,
  type OutgoingRecordStore,
} from "@/shared/lib/payment-link/outgoing-record";
import type { SealedPrivateNote } from "@/shared/lib/payment-link/sealed-private-note";
import type { EscrowPaymentLinkNote } from "./payment-link-transfer";
import type { RecipientRegistryStatus } from "./recipient-registry-status";
import type { NeededLinkTracker } from "@/features/needed-payment-link";
import { submitConfidentialTransferBesideLink } from "./submit-beside-payment-link";

type ConfidentialTransferSubmit = (payload: {
  senderPrivateAddress: string;
  recipientStellarAddress: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
  onSubmitting?: NeededLinkTracker["start"];
}) => Promise<{
  txId: string;
  coinDeliveryWarning?: string;
  recipientCommitment?: string;
  escrowNonce?: string;
  recipientNullifier?: string;
}>;

export function readConfidentialTransferSubmitError(error: unknown): string {
  if (error instanceof ProtocolRelayClientError) {
    return formatProtocolRelayError(error);
  }
  if (isRejectedWithValue(error)) {
    const payload = error.payload;
    if (typeof payload === "string") {
      return payload;
    }
    const mapped = mapPrivacySdkError(payload);
    return mapped === "Operation failed" ? "Transfer failed" : mapped;
  }
  const mapped = mapPrivacySdkError(error);
  return mapped === "Operation failed" ? "Transfer failed" : mapped;
}

async function prepareWalletTransferKeys(parameters: {
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: (privateAddressStpl1?: string) => Promise<string>;
}): Promise<{ senderPrivateAddress: string }> {
  const senderPrivateAddress = await parameters.ensureWalletPrivateAddress();
  await parameters.ensureWalletScalar(senderPrivateAddress);
  return { senderPrivateAddress };
}

async function submitPreparedConfidentialTransfer(parameters: {
  submit: ConfidentialTransferSubmit;
  selectedAsset: AssetWithTrustline;
  recipientTrim: string;
  numericAmount: number;
  senderPrivateAddress: string;
  neededLink: NeededLinkTracker | undefined;
}): Promise<{
  txId: string;
  coinDeliveryWarning?: string;
  recipientCommitment?: string;
  escrowNonce?: string;
  recipientNullifier?: string;
}> {
  return parameters.submit({
    senderPrivateAddress: parameters.senderPrivateAddress,
    recipientStellarAddress: parameters.recipientTrim,
    assetId: parameters.selectedAsset.assetId,
    tokenContractRaw: parameters.selectedAsset.clientContract ?? "",
    amountDisplay: parameters.numericAmount,
    ...(parameters.neededLink
      ? { onSubmitting: parameters.neededLink.start }
      : {}),
  });
}

export type ConfidentialTransferSuccess = {
  txId: string;
  amount: number;
  assetId: string;
  recipient: string;
  poolContract: string;
  coinDeliveryWarning?: string;
  paymentLink?: string;
  retryPaymentLink?: () => Promise<string>;
};

function recordSuccessfulTransfer(parameters: {
  navigate: NavigateFunction;
  selectedAsset: AssetWithTrustline;
  recipientTrim: string;
  numericAmount: number;
  txId: string;
  coinDeliveryWarning?: string;
  paymentLink?: string;
  retryPaymentLink?: () => Promise<string>;
  onSuccess?: (result: ConfidentialTransferSuccess) => void;
}): void {
  const poolContract = getRequiredPrivacyPoolContractId();
  const successResult: ConfidentialTransferSuccess = {
    txId: parameters.txId,
    amount: parameters.numericAmount,
    assetId: parameters.selectedAsset.assetId,
    recipient: parameters.recipientTrim,
    poolContract,
    coinDeliveryWarning: parameters.coinDeliveryWarning,
    ...(parameters.paymentLink ? { paymentLink: parameters.paymentLink } : {}),
    ...(parameters.retryPaymentLink
      ? { retryPaymentLink: parameters.retryPaymentLink }
      : {}),
  };
  if (parameters.onSuccess) {
    parameters.onSuccess(successResult);
    return;
  }
  parameters.navigate(
    `/transfer-success/${encodeURIComponent(parameters.txId)}`,
    {
      state: {
        txId: successResult.txId,
        amount: successResult.amount,
        assetId: successResult.assetId,
        poolContract: successResult.poolContract,
        coinDeliveryWarning: successResult.coinDeliveryWarning,
        flow: "transfer",
      },
    },
  );
}

function rememberCreatedLink(
  neededLink: NeededLinkTracker | undefined,
  submitted: Pick<
    ConfidentialTransferSuccess,
    "txId" | "paymentLink" | "retryPaymentLink"
  >,
): (() => Promise<string>) | undefined {
  neededLink?.sent(submitted.txId);
  if (submitted.paymentLink) {
    neededLink?.created(submitted.paymentLink);
  }
  const { retryPaymentLink } = submitted;
  if (!retryPaymentLink) {
    return undefined;
  }
  return async () => {
    const paymentLink = await retryPaymentLink();
    neededLink?.created(paymentLink);
    return paymentLink;
  };
}

export async function runConfidentialTransferSubmitFlow(parameters: {
  navigate: NavigateFunction;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: (privateAddressStpl1?: string) => Promise<string>;
  submit: ConfidentialTransferSubmit;
  selectedAsset: AssetWithTrustline;
  recipientTrim: string;
  numericAmount: number;
  onWalletReady: () => void;
  onSuccess?: (result: ConfidentialTransferSuccess) => void;
  linkGeneration?: boolean;
  registryStatus?: RecipientRegistryStatus;
  appOrigin?: string;
  readSealedPrivateNote?: (input: {
    txId: string;
    recipientCommitment: string;
  }) => Promise<SealedPrivateNote>;
  createPaymentLink?: (
    note: SealedPrivateNote & { accountAddress: string },
  ) => Promise<{ linkId: string }>;
  createEscrowPaymentLink?: (
    note: EscrowPaymentLinkNote,
  ) => Promise<{ linkId: string }>;
  outgoingRecords?: OutgoingRecordStore;
  neededLink?: NeededLinkTracker | undefined;
}): Promise<void> {
  const preparedWallet = await prepareWalletTransferKeys(parameters);
  parameters.onWalletReady();
  const submitted = await submitConfidentialTransferBesideLink({
    linkGeneration: parameters.linkGeneration === true,
    registryStatus: parameters.registryStatus ?? "idle",
    appOrigin: parameters.appOrigin ?? "",
    recipientTrim: parameters.recipientTrim,
    submitTransfer: () =>
      submitPreparedConfidentialTransfer({
        submit: parameters.submit,
        selectedAsset: parameters.selectedAsset,
        recipientTrim: parameters.recipientTrim,
        numericAmount: parameters.numericAmount,
        senderPrivateAddress: preparedWallet.senderPrivateAddress,
        neededLink: parameters.neededLink,
      }),
    readSealedPrivateNote: parameters.readSealedPrivateNote,
    createPaymentLink: parameters.createPaymentLink,
    createEscrowPaymentLink: parameters.createEscrowPaymentLink,
    amount: String(parameters.numericAmount),
    asset: parameters.selectedAsset.assetId,
    outgoingRecords: parameters.outgoingRecords ?? thisClientOutgoingRecords(),
  });
  const retryPaymentLink = rememberCreatedLink(parameters.neededLink, submitted);
  recordSuccessfulTransfer({
    navigate: parameters.navigate,
    selectedAsset: parameters.selectedAsset,
    recipientTrim: parameters.recipientTrim,
    numericAmount: parameters.numericAmount,
    txId: submitted.txId,
    coinDeliveryWarning: submitted.coinDeliveryWarning,
    paymentLink: submitted.paymentLink,
    retryPaymentLink,
    onSuccess: parameters.onSuccess,
  });
}
