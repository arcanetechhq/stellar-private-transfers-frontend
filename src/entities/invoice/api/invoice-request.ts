export type InvoiceFetch = (
  url: string,
  init: {
    method: "POST" | "GET";
    headers?: { "content-type": "application/json" };
    body?: string;
  },
) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

export class InvoiceRequestError extends Error {
  constructor(
    readonly status: number,
    readonly reason: string | undefined,
  ) {
    super(reason ?? `The invoice server answered ${String(status)}.`);
    this.name = "InvoiceRequestError";
  }
}

export function invoiceFetch(fetchInvoice?: InvoiceFetch): InvoiceFetch {
  return fetchInvoice ?? ((url, init) => fetch(url, init));
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function refusalReason(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("reason" in body)) {
    return undefined;
  }
  return typeof body.reason === "string" ? body.reason : undefined;
}

export async function postInvoiceRequest(input: {
  url: string;
  body: unknown;
  fetchInvoice?: InvoiceFetch;
}): Promise<unknown> {
  const response = await invoiceFetch(input.fetchInvoice)(input.url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input.body),
  });
  const body = parseJson(await response.text());
  if (!response.ok) {
    throw new InvoiceRequestError(response.status, refusalReason(body));
  }
  return body;
}
