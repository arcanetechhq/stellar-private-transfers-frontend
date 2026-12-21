export const INVOICE_CREATED_QUERY = "created";

export function invoiceCreatedMode(search: string): boolean {
  const parameters = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const value = parameters.get(INVOICE_CREATED_QUERY);
  return value === "1" || value === "true";
}

export function invoiceSharePath(invoiceId: string): string {
  return `/invoices/${encodeURIComponent(invoiceId)}`;
}

export function invoiceCreatedPath(invoiceId: string): string {
  return `${invoiceSharePath(invoiceId)}?${INVOICE_CREATED_QUERY}=1`;
}

export function invoiceShareUrl(input: {
  origin: string;
  invoiceId: string;
}): string {
  const origin = input.origin.replace(/\/$/u, "");
  return `${origin}${invoiceSharePath(input.invoiceId)}`;
}
