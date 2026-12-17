import { submitConfidentialTransferThunk } from "@/pages/create-transfer/model/confidential-transfer-thunks";
import type { useAppDispatch } from "@/store";
import type { InvoicePrivatePaymentSubmit } from "./complete-invoice-private-payment";

type SubmitDispatch = ReturnType<typeof useAppDispatch>;

export function buildInvoicePaySubmit(input: {
  dispatch: SubmitDispatch;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): InvoicePrivatePaymentSubmit {
  return async (arguments_) => {
    const noteUserData = arguments_.noteUserData;
    if (!noteUserData) {
      throw new Error("Invoice payment note user data is required.");
    }
    const stpl1 = await input.ensureWalletPrivateAddress();
    await input.ensureWalletScalar();
    const result = await input
      .dispatch(
        submitConfidentialTransferThunk({
          senderPrivateAddress: stpl1,
          recipientStellarAddress: arguments_.recipientAccountAddress,
          assetId: arguments_.assetId,
          tokenContractRaw: arguments_.tokenContractRaw,
          amountDisplay: arguments_.amountDisplay,
        }),
      )
      .unwrap();
    return {
      txId: result.txId,
      recipientNullifier: result.recipientNullifier ?? "",
      recipientCommitment: result.recipientCommitment ?? "",
      ...(result.escrowNonce ? { escrowNonce: result.escrowNonce } : {}),
    };
  };
}
