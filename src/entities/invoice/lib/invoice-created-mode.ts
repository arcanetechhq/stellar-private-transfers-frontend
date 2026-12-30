export const INVOICE_CREATED_QUERY = "created";

// NOTE: Browsers do not send the part after "#" to a server, so the key stays with the people who have the link.
export function invoiceSharePath(
  invoiceId: string,
  key: string | undefined,
): string {
  const path = `/pay/${encodeURIComponent(invoiceId)}`;
  return key ? `${path}#${key}` : path;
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
  key: string | undefined;
}): string {
  const origin = input.origin.replace(/\/$/u, "");
  return `${origin}${invoiceSharePath(input.invoiceId, input.key)}`;
}
