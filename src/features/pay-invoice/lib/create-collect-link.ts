import {
  paymentAppOrigin,
  paymentLinkToPassOn,
} from "@/shared/lib/payment-link/payment-app-origin";
import { postEscrowPaymentLink } from "@/shared/lib/payment-link/payment-link-api";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment";

export async function createCollectLink(input: {
  payeeAccountAddress: string;
  nonce: string;
  transactionId: string;
}): Promise<string> {
  const { linkId } = await postEscrowPaymentLink({
    apiBaseUrl: getRequiredApiBaseUrl(),
    accountAddress: input.payeeAccountAddress,
    nonce: input.nonce,
    transactionId: input.transactionId,
  });
  return paymentLinkToPassOn({ origin: paymentAppOrigin(), linkId });
}
