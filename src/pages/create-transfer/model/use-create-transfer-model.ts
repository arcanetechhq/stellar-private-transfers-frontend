import { useState } from "react";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";
import {
  postEscrowPaymentLink,
  postPrivatePaymentLink,
} from "@/shared/lib/payment-link/payment-link-api";
import { readSealedPrivateNoteAfterSubmit } from "@/shared/lib/payment-link/read-sealed-private-note";
import type { ConfidentialTransferSuccess } from "./confidential-transfer-submit-flow";
import { linkGenerationChoice } from "./link-generation-choice";
import { paymentAppOrigin } from "./payment-link-transfer";
import { useConfidentialTransferSubmitHandler } from "./use-confidential-transfer-submit-handler";
import { useTransferFormSlice } from "./use-transfer-form-slice";

export function useCreateTransferModel() {
  const form = useTransferFormSlice();
  const [linkGeneration, setLinkGeneration] = useState(
    linkGenerationChoice("transfer").on,
  );
  const [isLinkLater, setIsLinkLater] = useState(false);
  const {
    submitError,
    setSubmitError,
    handleConfirmSend,
    relayAction,
    handleRetry,
    handleFallback,
  } = useConfidentialTransferSubmitHandler({
    dispatch: form.dispatch,
    canSubmit: form.validation.canSubmit,
    setIsSubmitting: form.setIsSubmitting,
    setIsPreparingWallet: form.setIsPreparingWallet,
    selectedAsset: form.selectedAsset,
    submit: form.submit,
    navigate: form.navigate,
    ensureWalletPrivateAddress: form.wallet.ensureWalletPrivateAddress,
    ensureWalletScalar: form.wallet.ensureWalletScalar,
    recipientTrim: form.validation.recipientTrim,
    numericAmount: form.validation.numericAmount,
    walletPublicKey: form.publicKey ?? "",
    linkGeneration,
    registryStatus: form.recipientRegistryStatus,
    appOrigin: paymentAppOrigin(),
    readSealedPrivateNote: readSealedPrivateNoteAfterSubmit,
    createPaymentLink: (note) =>
      postPrivatePaymentLink({
        ...note,
        apiBaseUrl: getRequiredApiBaseUrl(),
      }),
    createEscrowPaymentLink: (note) =>
      postEscrowPaymentLink({
        ...note,
        apiBaseUrl: getRequiredApiBaseUrl(),
      }),
    onSuccess: (result: ConfidentialTransferSuccess) => {
      form.setSuccessResult(result);
      form.setStep("success");
    },
    onUnsettled: (isLater) => {
      setIsLinkLater(isLater);
      form.setStep("unsettled");
    },
  });
  return {
    navigate: form.navigate,
    assets: form.assets,
    tokenUi: form.tokenUi,
    amountInputs: form.amountInputs,
    selectedAsset: form.selectedAsset,
    validation: form.validation,
    recipientRegistryStatus: form.recipientRegistryStatus,
    senderPrivateAddress: form.wallet.privateAddressStpl1,
    senderNonce: form.wallet.defaultNonce,
    publicKey: form.publicKey,
    step: form.step,
    successResult: form.successResult,
    submitError,
    setSubmitError,
    setStep: form.setStep,
    handleConfirmSend,
    handleRetry,
    handleFallback,
    relayAction,
    noteLimitAlert: form.noteLimitAlert,
    isActionPending: form.isSubmitting || form.isPreparingWallet,
    linkGeneration,
    setLinkGeneration,
    isLinkLater,
  };
}
