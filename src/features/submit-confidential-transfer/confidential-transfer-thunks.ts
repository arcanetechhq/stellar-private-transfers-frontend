import { createAsyncThunk } from "@reduxjs/toolkit";
import type { AppDispatch, RootState } from "@/store";
import { selectCoinItems } from "@/entities/coin";
import { selectWalletPublicKey } from "@/entities/wallet";
import { mapPrivacySdkError } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors.js";
import {
  isOutcomeUnknown,
  OUTCOME_UNKNOWN,
} from "@/shared/lib/protocol-relay";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";
import { runConfidentialTransferMutation } from "./lib/run-confidential-transfer-mutation";

export interface SubmitConfidentialTransferPayload {
  senderPrivateAddress: string;
  recipientStellarAddress: string;
  assetId: string;
  tokenContractRaw: string;
  amountDisplay: number;
  paymentLinkTransfer?: true;
  invoicePayment?: {
    invoiceId: string;
    spendScalarHex: string;
    payerPrivateAddress: string;
  };
}

export const submitConfidentialTransferThunk = createAsyncThunk<
  {
    txId: string;
    coinDeliveryWarning?: string;
    recipientCommitment?: string;
    escrowNonce?: string;
    recipientNullifier?: string;
  },
  SubmitConfidentialTransferPayload,
  { state: RootState; dispatch: AppDispatch; rejectValue: string }
>(
  "createTransfer/submitConfidential",
  async (payload, { getState, dispatch, rejectWithValue }) => {
    const state = getState();
    const walletPublicKey = selectWalletPublicKey(state);
    if (!walletPublicKey?.trim()) {
      return rejectWithValue("Wallet not connected");
    }
    const senderTrim = payload.senderPrivateAddress.trim();
    const finalizedCoinsForSenderAndAsset = selectCoinItems(state).filter(
      (item) =>
        item.privateAddress === senderTrim &&
        item.status === "finalized" &&
        item.assetId === payload.assetId,
    );
    const { sorobanRpcUrl, networkPassphrase } =
      getDefaultStellarNetworkConfig();
    try {
      return await runConfidentialTransferMutation({
        dispatch,
        walletPublicKey,
        networkPassphrase,
        sorobanRpcUrl,
        senderPrivateAddress: senderTrim,
        recipientStellarAddress: payload.recipientStellarAddress.trim(),
        recipientPrivateAddressStpl1: "",
        assetId: payload.assetId,
        tokenContractRaw: payload.tokenContractRaw,
        amountDisplay: payload.amountDisplay,
        finalizedCoinsForSenderAndAsset,
        ...(payload.paymentLinkTransfer === true
          ? { paymentLinkTransfer: true as const }
          : {}),
        ...(payload.invoicePayment
          ? { invoicePayment: payload.invoicePayment }
          : {}),
      });
    } catch (error: unknown) {
      if (isOutcomeUnknown(error)) {
        return rejectWithValue(OUTCOME_UNKNOWN);
      }
      const message = mapPrivacySdkError(error);
      return rejectWithValue(
        message === "Operation failed" ? "Transfer failed" : message,
      );
    }
  },
);
