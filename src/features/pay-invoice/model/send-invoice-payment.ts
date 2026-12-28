import { isOutcomeUnknown } from "@/shared/lib/protocol-relay/outcome-unknown";
import { type PayFailure, payFailure } from "./pay-failure";
import type { SentPayment, UnsettledPayment } from "./payment-records";

export type SendingPorts = {
  submit: (
    onSubmitting: (payment: UnsettledPayment) => void,
  ) => Promise<{ txId: string; escrowNonce?: string }>;
  createCollectLink: (note: {
    nonce: string;
    transactionId: string;
  }) => Promise<string>;
  remember: (sent: SentPayment) => void;
  rememberUnsettled: (payment: UnsettledPayment) => void;
  forgetUnsettled: () => void;
};

// NOTE: A payee without a private address collects the money with this link. The payment has already been sent, so a failed link must stay retryable.
export async function withCollectLink(
  sent: SentPayment,
  createCollectLink: SendingPorts["createCollectLink"],
): Promise<SentPayment> {
  if (!sent.escrowNonce || sent.paymentLinkUrl) {
    return sent;
  }
  try {
    const paymentLinkUrl = await createCollectLink({
      nonce: sent.escrowNonce,
      transactionId: sent.transactionId,
    });
    return { ...sent, paymentLinkUrl };
  } catch {
    return sent;
  }
}

// NOTE: The server cannot confirm these payments yet: a public balance, a payee without a private address, or a server without invoice payments. It cannot stop a second payment either, so an unknown result stays in the record.
export async function sendInvoicePayment(
  ports: SendingPorts,
): Promise<PayFailure | undefined> {
  let sent: SentPayment;
  try {
    const { txId, escrowNonce } = await ports.submit(ports.rememberUnsettled);
    sent = {
      transactionId: txId,
      ...(escrowNonce ? { escrowNonce } : {}),
    };
  } catch (error) {
    if (isOutcomeUnknown(error)) {
      return undefined;
    }
    ports.forgetUnsettled();
    return payFailure(error);
  }
  ports.remember(sent);
  ports.remember(await withCollectLink(sent, ports.createCollectLink));
  return undefined;
}
