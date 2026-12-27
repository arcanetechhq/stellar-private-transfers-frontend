import type { InvoicePayerBindingFields } from "./payment-link-api";

export function invoicePayerBindingFields(
  input: InvoicePayerBindingFields,
): InvoicePayerBindingFields {
  return {
    ...(input.passageId ? { passageId: input.passageId } : {}),
    ...(input.payerPrivateAddress
      ? { payerPrivateAddress: input.payerPrivateAddress }
      : {}),
    ...(input.payerBindingMessage
      ? { payerBindingMessage: input.payerBindingMessage }
      : {}),
    ...(input.payerBindingSignature
      ? { payerBindingSignature: input.payerBindingSignature }
      : {}),
  };
}
