export type InvoiceReturn = { pathname: string; hash: string };

// NOTE: The hash of an invoice link is the key of its terms, so the way back has to carry it.
export function readInvoiceReturn(state: unknown): InvoiceReturn | undefined {
  if (typeof state !== "object" || state === null) {
    return undefined;
  }
  const { invoiceReturn } = state as { invoiceReturn?: Partial<InvoiceReturn> };
  const { pathname, hash } = invoiceReturn ?? {};
  return typeof pathname === "string" &&
    pathname.startsWith("/pay/") &&
    typeof hash === "string"
    ? { pathname, hash }
    : undefined;
}
