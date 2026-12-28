import type { AppDispatch } from "@/store";
import { bindDepositRelayPorts } from "@/features/deposit";
import type { PaymentSenders } from "@/features/pay-invoice";
import { submitConfidentialTransferThunk } from "@/features/submit-confidential-transfer";
import { prepareSdkDeposit } from "@/shared/lib/privacy-sdk/execute-sdk-deposit.js";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops.js";

async function sendPublicDeposit(
  dispatch: AppDispatch,
  input: Parameters<PaymentSenders["deposit"]>[0],
): Promise<{ txId: string }> {
  const payeePrivateAddress = input.payeePrivateAddress.trim();
  if (!payeePrivateAddress) {
    throw new Error("Payee private address required");
  }
  const deposit = await prepareSdkDeposit({
    walletPublicKey: input.payerAccountAddress,
    privateAddress: payeePrivateAddress,
    assetId: input.assetId,
    amountStroops: displayAmountToStroops(input.amountDisplay),
  });
  const operationId = crypto.randomUUID();
  input.onSubmitting({
    walletPublicKey: input.payerAccountAddress,
    operationId,
  });
  return routePreparedTransact({
    operationId,
    ports: bindDepositRelayPorts({
      dispatch,
      execute: async () => {
        const receipt = await deposit.execute();
        return { operationId: receipt.operationId };
      },
    }),
    walletPublicKey: input.payerAccountAddress,
    prepared: deposit.prepared,
    display: {
      kind: "deposit",
      assetId: input.assetId,
      amountDisplay: input.amountDisplay,
      counterparty: payeePrivateAddress,
      senderPrivateAddress: payeePrivateAddress,
    },
  });
}

export function paymentSenders(dispatch: AppDispatch): PaymentSenders {
  return {
    transfer: (payment) =>
      dispatch(submitConfidentialTransferThunk(payment)).unwrap(),
    deposit: (payment) => sendPublicDeposit(dispatch, payment),
  };
}
