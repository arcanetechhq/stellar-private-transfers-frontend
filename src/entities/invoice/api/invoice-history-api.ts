import { z } from "zod";
import type { HistoryProof } from "../lib/history-access";
import { openOwnerKey } from "../lib/history-key";
import { readInvoiceKey, rememberInvoiceKey } from "../lib/invoice-keys";
import { type OpenedTerms, openTerms } from "../lib/sealed-terms";
import { type InvoiceStatus, readInvoiceStatus } from "../model/invoice";
import { postInvoiceRequest, type InvoiceFetch } from "./invoice-request";

const rowSchema = z.object({
  invoiceId: z.string().min(1),
  asset: z.string().min(1),
  status: z.string(),
  createdAt: z.string().optional(),
  expiresAt: z.string().optional(),
  paidAt: z.string().optional(),
  ownerKey: z.string().optional(),
  amount: z.string().optional(),
  description: z.string().optional(),
  sealedTerms: z.string().optional(),
  amountHash: z.string().optional(),
  descriptionHash: z.string().optional(),
});
const historySchema = z.object({ invoices: z.array(rowSchema) });

export type HistoryRow = z.infer<typeof rowSchema>;
export type HistoryStatus = InvoiceStatus | "expired";

// NOTE: An invoice without amount is sealed, and neither this browser nor the wallet has its key.
export type HistoryInvoice = {
  invoiceId: string;
  asset: string;
  status: HistoryStatus;
  createdAt: string | undefined;
  expiresAt: string | undefined;
  paidAt: string | undefined;
  amount: string | undefined;
  description: string | undefined;
  key: string | undefined;
  terms: OpenedTerms | undefined;
};

export async function postInvoiceHistory(input: {
  apiBaseUrl: string;
  proof: HistoryProof;
  fetchInvoice?: InvoiceFetch;
}): Promise<HistoryRow[]> {
  const body = await postInvoiceRequest({
    url: `${input.apiBaseUrl}/invoices/history`,
    body: input.proof,
    fetchInvoice: input.fetchInvoice,
  });
  return historySchema.parse(body).invoices;
}

type Owner = { accountAddress: string; historyKey: CryptoKey };

async function openRow(
  row: HistoryRow,
  owner: Owner,
): Promise<HistoryInvoice> {
  const { invoiceId, asset, createdAt, expiresAt, paidAt } = row;
  const listed = {
    invoiceId,
    asset,
    createdAt,
    expiresAt,
    paidAt,
    status:
      row.status === "expired"
        ? ("expired" as const)
        : readInvoiceStatus(row.status),
  };
  const { sealedTerms, amountHash, descriptionHash, ownerKey } = row;
  if (!sealedTerms || !amountHash || !descriptionHash) {
    const { amount, description } = row;
    return {
      ...listed,
      amount,
      description,
      key: undefined,
      terms: undefined,
    };
  }
  const restored = ownerKey
    ? await openOwnerKey({
        historyKey: owner.historyKey,
        amountHash,
        ownerKey,
      })
    : undefined;
  const key = restored ?? readInvoiceKey(invoiceId);
  const terms = await openTerms(
    {
      sealedTerms,
      amountHash,
      descriptionHash,
      accountAddress: owner.accountAddress,
      asset,
    },
    key ?? "",
  );
  if (!terms || !key) {
    return {
      ...listed,
      amount: undefined,
      description: undefined,
      key: undefined,
      terms: undefined,
    };
  }
  rememberInvoiceKey(invoiceId, key);
  const { amount, description } = terms;
  return { ...listed, amount, description, key, terms };
}

export function openHistory(
  rows: HistoryRow[],
  owner: Owner,
): Promise<HistoryInvoice[]> {
  return Promise.all(rows.map((row) => openRow(row, owner)));
}
