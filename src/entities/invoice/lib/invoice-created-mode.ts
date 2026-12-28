export const INVOICE_CREATED_QUERY = "created";


export function invoiceSharePath(invoiceId: string): string {
  return `/pay/${encodeURIComponent(invoiceId)}`;
}

export function invoiceCreatedPath(invoiceId: string): string {
  return `/payment-links?${INVOICE_CREATED_QUERY}=${encodeURIComponent(invoiceId)}`;
}

export function invoiceCreatedId(search: string): string {
  const parameters = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  return parameters.get(INVOICE_CREATED_QUERY)?.trim() ?? "";
}

export function invoiceShareUrl(input: {
  origin: string;
  invoiceId: string;
}): string {
  const origin = input.origin.replace(/\/$/u, "");
  return `${origin}${invoiceSharePath(input.invoiceId)}`;
}
