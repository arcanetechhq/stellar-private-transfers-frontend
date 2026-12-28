import {
  type InvoiceCreateProof,
  type InvoiceRead,
  readInvoiceStatus,
} from "../model/invoice";
import {
  invoiceFetch,
  InvoiceRequestError,
  type InvoiceFetch,
} from "./invoice-request";

const HTTP_GONE = 410;
const HTTP_NOT_FOUND = 404;

export function invoiceCreateProofMessage(input: {
  accountAddress: string;
  asset: string;
  amount: string;
  description: string;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
}): string {
  return [
    "invoice",
    input.accountAddress,
    input.asset,
    input.amount,
    input.description,
    input.addressReveal ? "reveal" : "hide",
    String(input.expiresInDays),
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
  expiresInDays: number;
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
        expiresInDays: input.expiresInDays,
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

export async function getInvoice(input: {
  apiBaseUrl: string;
  invoiceId: string;
  fetchInvoice?: InvoiceFetch;
}): Promise<InvoiceRead> {
  const response = await invoiceFetch(input.fetchInvoice)(
    `${input.apiBaseUrl}/invoices/${encodeURIComponent(input.invoiceId)}`,
    { method: "GET" },
  );
  if (response.status === HTTP_GONE) {
    return { known: false, expired: true };
  }
  if (response.status === HTTP_NOT_FOUND) {
    return { known: false, expired: false };
  }
  if (!response.ok) {
    throw new InvoiceRequestError(response.status, undefined);
  }
  return parseInvoiceRead(await response.text());
}

function parseExpiresAt(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) {
    return undefined;
  }
  return value;
}

function optionalProofText(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function invoiceCreateProofFields(parsed: {
  signature?: unknown;
  time?: unknown;
  expiresInDays?: unknown;
}): InvoiceCreateProof {
  const signature = optionalProofText(parsed.signature);
  const time = optionalProofText(parsed.time);
  return {
    ...(signature ? { signature } : {}),
    ...(time ? { time } : {}),
    ...(typeof parsed.expiresInDays === "number"
      ? { expiresInDays: parsed.expiresInDays }
      : {}),
  };
}

function knownInvoiceFields<
  T extends {
    asset?: unknown;
    amount?: unknown;
    description?: unknown;
    accountAddress?: unknown;
  },
>(
  parsed: T,
): parsed is T & {
  asset: string;
  amount: string;
  description: string;
  accountAddress: string;
} {
  return (
    typeof parsed.asset === "string" &&
    parsed.asset.length > 0 &&
    typeof parsed.amount === "string" &&
    parsed.amount.length > 0 &&
    typeof parsed.description === "string" &&
    typeof parsed.accountAddress === "string" &&
    parsed.accountAddress.length > 0
  );
}

function parseInvoiceRead(text: string): InvoiceRead {
  try {
    const parsed = JSON.parse(text) as {
      asset?: unknown;
      amount?: unknown;
      description?: unknown;
      addressReveal?: unknown;
      accountAddress?: unknown;
      expiresAt?: unknown;
      signature?: unknown;
      time?: unknown;
      expiresInDays?: unknown;
      status?: unknown;
      acceptsPayments?: unknown;
    };
    if (!knownInvoiceFields(parsed)) {
      return { known: false, expired: false };
    }
    return {
      known: true,
      asset: parsed.asset,
      amount: parsed.amount,
      description: parsed.description,
      addressReveal: parsed.addressReveal !== false,
      accountAddress: parsed.accountAddress,
      expiresAt: parseExpiresAt(parsed.expiresAt),
      status: readInvoiceStatus(parsed.status),
      acceptsPayments: parsed.acceptsPayments === true,
      ...invoiceCreateProofFields(parsed),
    };
  } catch {
    return { known: false, expired: false };
  }
}
