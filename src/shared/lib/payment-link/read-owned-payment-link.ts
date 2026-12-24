import {
  paymentLinkProofMessage,
  postPrivatePaymentLinkRead,
  type PaymentLinkFetch,
  type PrivatePaymentLinkRead,
} from "./payment-link-api";

export async function readOwnedPrivatePaymentLink(input: {
  linkId: string;
  accountAddress: string;
  privateAddress: string;
  apiBaseUrl: string;
  sign: (message: string) => Promise<string>;
  now?: () => Date;
  fetchPaymentLink?: PaymentLinkFetch;
}): Promise<PrivatePaymentLinkRead> {
  const time = (input.now ?? (() => new Date()))().toISOString();
  const signature = await input.sign(
    paymentLinkProofMessage({
      linkId: input.linkId,
      privateAddress: input.privateAddress,
      accountAddress: input.accountAddress,
      time,
    }),
  );
  return postPrivatePaymentLinkRead({
    apiBaseUrl: input.apiBaseUrl,
    linkId: input.linkId,
    accountAddress: input.accountAddress,
    privateAddress: input.privateAddress,
    signature,
    time,
    fetchPaymentLink: input.fetchPaymentLink,
  });
}
