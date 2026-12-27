import { submitConfidentialTransferThunk } from "@/features/submit-confidential-transfer";
import type { useAppDispatch } from "@/store";
import type { InvoicePrivatePaymentSubmit } from "./complete-invoice-private-payment";

type SubmitDispatch = ReturnType<typeof useAppDispatch>;

export function buildInvoicePaySubmit(input: {
  dispatch: SubmitDispatch;
  invoiceId: string;
  ensureWalletPrivateAddress: () => Promise<string>;
  ensureWalletScalar: () => Promise<string>;
}): InvoicePrivatePaymentSubmit {
  return async (arguments_) => {
    const noteUserData = arguments_.noteUserData;
    if (!noteUserData) {
      throw new Error("Invoice payment note user data is required.");
    }
    const stpl1 = await input.ensureWalletPrivateAddress();
    const spendScalarHex = await input.ensureWalletScalar();
    const result = await input
      .dispatch(
        submitConfidentialTransferThunk({
          senderPrivateAddress: stpl1,
          recipientStellarAddress: arguments_.recipientAccountAddress,
          assetId: arguments_.assetId,
          tokenContractRaw: arguments_.tokenContractRaw,
          amountDisplay: arguments_.amountDisplay,
          invoicePayment: {
            invoiceId: input.invoiceId,
            spendScalarHex,
            payerPrivateAddress: stpl1,
          },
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
