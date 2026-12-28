export type InvoiceRead =
  | { known: false }
  | {
      known: true;
      asset: string;
      amount: string;
      description: string;
      addressReveal: boolean;
    };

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

function invoiceFetch(fetchInvoice?: InvoiceFetch): InvoiceFetch {
  return (
    fetchInvoice ??
    ((url, init) =>
      fetch(url, init as unknown as RequestInit) as unknown as ReturnType<
        InvoiceFetch
      >)
  );
}

export function invoiceCreateProofMessage(input: {
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  time: string;
}): string {
  return [
    "invoice",
    input.accountAddress,
    input.asset,
    input.amount,
    input.description,
    input.addressReveal ? "reveal" : "hide",
    input.time,
  ].join("\n");
}

export async function postInvoice(input: {
  apiBaseUrl: string;
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  time: string;
  signature: string;
  fetchInvoice?: InvoiceFetch;
}): Promise<{ invoiceId: string }> {
  const response = await invoiceFetch(input.fetchInvoice)(
    `${input.apiBaseUrl}/invoices`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.accountAddress,
        asset: input.asset,
        amount: input.amount,
        description: input.description,
        addressReveal: input.addressReveal,
        time: input.time,
        signature: input.signature,
      }),
    },
  );
  if (!response.ok) {
    throw new Error("The invoice was not created.");
  }
  const parsed = JSON.parse(await response.text()) as { invoiceId?: unknown };
  if (typeof parsed.invoiceId !== "string" || parsed.invoiceId.length === 0) {
    throw new Error("The invoice was not created.");
  }
  return { invoiceId: parsed.invoiceId };
}

export function invoicePayeeAccountProofMessage(input: {
  invoiceId: string;
  accountAddress: string;
  time: string;
}): string {
  return [
    "invoice-payee-account",
    input.invoiceId,
    input.accountAddress,
    input.time,
  ].join("\n");
}

export async function getInvoicePayeeAccount(input: {
  apiBaseUrl: string;
  invoiceId: string;
  payerAccountAddress: string;
  time: string;
  signature: string;
  fetchInvoice?: InvoiceFetch;
}): Promise<{ accountAddress: string }> {
  const response = await invoiceFetch(input.fetchInvoice)(
    `${input.apiBaseUrl}/invoices/${encodeURIComponent(input.invoiceId)}/payee-account`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accountAddress: input.payerAccountAddress,
        time: input.time,
        signature: input.signature,
      }),
    },
  );
  if (!response.ok) {
    throw new Error("The payee account was not returned.");
  }
  const parsed = JSON.parse(await response.text()) as {
    accountAddress?: unknown;
  };
  if (
    typeof parsed.accountAddress !== "string" ||
    parsed.accountAddress.length === 0
  ) {
    throw new Error("The payee account was not returned.");
  }
  return { accountAddress: parsed.accountAddress };
}

export async function getInvoice(input: {
  apiBaseUrl: string;
  invoiceId: string;
  fetchInvoice?: InvoiceFetch;
}): Promise<InvoiceRead> {
  const response = await invoiceFetch(input.fetchInvoice)(
    `${input.apiBaseUrl}/invoices/${encodeURIComponent(input.invoiceId)}`,
    { method: "GET" },
  );
  if (!response.ok) {
    return { known: false };
  }
  return parseInvoiceRead(await response.text());
}

function parseInvoiceRead(text: string): InvoiceRead {
  try {
    const parsed = JSON.parse(text) as {
      asset?: unknown;
      amount?: unknown;
      description?: unknown;
      addressReveal?: unknown;
    };
    if (
      typeof parsed.asset !== "string" ||
      typeof parsed.amount !== "string" ||
      typeof parsed.description !== "string"
    ) {
      return { known: false };
    }
    if (parsed.asset.length === 0 || parsed.amount.length === 0) {
      return { known: false };
    }
    return {
      known: true,
      asset: parsed.asset,
      amount: parsed.amount,
      description: parsed.description,
      addressReveal: parsed.addressReveal !== false,
    };
  } catch {
    return { known: false };
  }
}
