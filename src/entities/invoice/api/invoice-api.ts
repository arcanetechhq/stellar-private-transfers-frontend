import { z } from "zod";
import {
  isInvoiceKey,
  openTerms,
  type SealedTerms,
} from "../lib/sealed-terms";
import {
  type InvoiceCreateProof,
  type InvoiceRead,
  type KnownInvoice,
  readInvoiceStatus,
} from "../model/invoice";
import {
  invoiceFetch,
  InvoiceRequestError,
  parseJson,
  type InvoiceFetch,
} from "./invoice-request";

const HTTP_GONE = 410;
const HTTP_NOT_FOUND = 404;

export async function postInvoice(input: {
  apiBaseUrl: string;
  accountAddress: string;
  asset: string;
  sealed: SealedTerms;
  addressReveal: boolean;
  expiresInDays: number;
  time: string;
  signature: string;
  ownerKey?: string | undefined;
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
        ...input.sealed,
        addressReveal: input.addressReveal,
        expiresInDays: input.expiresInDays,
        time: input.time,
        signature: input.signature,
        ownerKey: input.ownerKey,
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
  key?: string | undefined;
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
  return parseInvoiceRead(await response.text(), input.key);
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

const commonSchema = z.object({
  asset: z.string().min(1),
  accountAddress: z.string().min(1),
  addressReveal: z.unknown(),
  expiresAt: z.unknown(),
  signature: z.unknown(),
  time: z.unknown(),
  expiresInDays: z.unknown(),
  status: z.unknown(),
  acceptsPayments: z.unknown(),
});
const openSchema = z.object({
  amount: z.string().min(1),
  description: z.string(),
});
const sealedSchema = z.object({
  asset: z.string().min(1),
  accountAddress: z.string().min(1),
  sealedTerms: z.string().min(1),
  amountHash: z.string().min(1),
  descriptionHash: z.string().min(1),
});

type ReadableTerms = Pick<KnownInvoice, "amount" | "description" | "seal">;

// NOTE: The key in a link says that the terms are sealed. A server that answers such a link with open terms did not get them from the payee.
async function readTerms(
  body: unknown,
  key: string | undefined,
): Promise<ReadableTerms | "locked" | undefined> {
  const sealed = sealedSchema.safeParse(body).data;
  if (!sealed) {
    return key && isInvoiceKey(key) ? "locked" : openSchema.safeParse(body).data;
  }
  const opened = await openTerms(sealed, key ?? "");
  if (!opened) {
    return "locked";
  }
  const { amount, description, amountSalt, descriptionSalt } = opened;
  const { amountHash, descriptionHash } = sealed;
  return {
    amount,
    description,
    seal: { amountHash, descriptionHash, amountSalt, descriptionSalt },
  };
}

async function parseInvoiceRead(
  text: string,
  key: string | undefined,
): Promise<InvoiceRead> {
  const body = parseJson(text);
  const common = commonSchema.safeParse(body).data;
  const terms = await readTerms(body, key);
  if (!common || !terms) {
    return { known: false, expired: false };
  }
  const status = readInvoiceStatus(common.status);
  if (terms === "locked") {
    return {
      known: false,
      expired: false,
      isLocked: true,
      isPaid: status === "paid",
    };
  }
  return {
    known: true,
    ...terms,
    asset: common.asset,
    addressReveal: common.addressReveal !== false,
    accountAddress: common.accountAddress,
    expiresAt: parseExpiresAt(common.expiresAt),
    status,
    acceptsPayments: common.acceptsPayments === true,
    ...invoiceCreateProofFields(common),
  };
}
