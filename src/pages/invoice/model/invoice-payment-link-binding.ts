import type { InvoicePayerBindingFields } from "@/shared/lib/payment-link/payment-link-api";
import { invoicePayerBindingFor } from "@/shared/lib/invoice/invoice-payer-binding-store";

export function invoicePaymentLinkBinding(input: {
  invoiceId: string;
  revealedAccountAddress?: string;
}): InvoicePayerBindingFields {
  if (!input.revealedAccountAddress) {
    return {};
  }
  const binding = invoicePayerBindingFor(input.invoiceId);
  if (!binding) {
    return {};
  }
  return {
    passageId: binding.passageId,
    payerPrivateAddress: binding.payerPrivateAddress,
    payerBindingMessage: binding.payerBindingMessage,
    payerBindingSignature: binding.payerBindingSignature,
  };
}
