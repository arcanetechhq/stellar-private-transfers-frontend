export type InvoicePayerBinding = {
  passageId: string;
  payerPrivateAddress: string;
  payerBindingMessage: string;
  payerBindingSignature: string;
  publicSignals: string;
  owner: string;
  commitment?: string;
  ciphertextHex?: string;
  zkConfigNonce?: string;
};

const bindings = new Map<string, InvoicePayerBinding>();

export function rememberInvoicePayerBinding(input: {
  invoiceId: string;
  binding: InvoicePayerBinding;
}): void {
  bindings.set(input.invoiceId, { ...input.binding });
}

export function invoicePayerBindingFor(
  invoiceId: string,
): InvoicePayerBinding | undefined {
  const found = bindings.get(invoiceId);
  return found ? { ...found } : undefined;
}

export function clearInvoicePayerBinding(invoiceId: string): void {
  bindings.delete(invoiceId);
}
