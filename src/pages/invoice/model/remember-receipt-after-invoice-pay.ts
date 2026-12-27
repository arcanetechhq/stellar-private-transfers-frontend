import type { AddressRevealChoice } from "./address-reveal-choice";
import { revealedAccountAddressForNote } from "./address-reveal-choice";
import type { CompleteInvoicePrivatePaymentOutcome } from "./complete-invoice-private-payment";
import { rememberPaidInvoiceReceipt } from "./remember-paid-invoice-receipt";

export async function rememberReceiptAfterInvoicePay(input: {
  outcome: CompleteInvoicePrivatePaymentOutcome;
  invoiceId: string;
  amount: string;
  asset: string;
  txId: string;
  commitment?: string;
  reveal: AddressRevealChoice;
  payerAccountAddress: string;
}): Promise<void> {
  if (input.outcome.kind !== "link_presented" || !input.txId) {
    return;
  }
  const revealedAccountAddress = revealedAccountAddressForNote({
    reveal: input.reveal,
    payerAccountAddress: input.payerAccountAddress,
  });
  try {
    await rememberPaidInvoiceReceipt({
      invoiceId: input.invoiceId,
      linkId: input.outcome.linkId,
      amount: input.amount,
      asset: input.asset,
      txId: input.txId,
      ...(input.commitment ? { commitment: input.commitment } : {}),
      ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
    });
  } catch {
    return;
  }
}
