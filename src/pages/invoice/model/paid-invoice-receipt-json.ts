import type { StellarTransactionDetails } from "@arcanetech/privacy-sdk-stellar";
import type { InvoiceRead } from "@/shared/lib/invoice/invoice-api";
import {
  invoiceReceiptScope,
  type InvoiceReceiptJson,
} from "@/shared/lib/invoice/invoice-receipt-json";
import { invoicePayerBindingFor } from "@/shared/lib/invoice/invoice-payer-binding-store";
import { resolvePoolApplicationId } from "@/shared/lib/privacy-sdk";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";

const MILLISECONDS_PER_SECOND = 1000;

function settledSeconds(createdAt: string | undefined): number {
  const parsed = createdAt ? Date.parse(createdAt) : Number.NaN;
  if (Number.isNaN(parsed)) {
    return Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
  }
  return Math.floor(parsed / MILLISECONDS_PER_SECOND);
}

function firstText(values: Array<string | undefined>): string {
  for (const value of values) {
    const trimmed = value?.trim() ?? "";
    if (trimmed) {
      return trimmed;
    }
  }
  return "";
}

function receiptEvidenceFields(input: {
  invoiceId: string;
  commitment?: string;
  revealedAccountAddress?: string;
  details: StellarTransactionDetails;
}):
  | {
      commitment: string;
      passageId: string;
      publicSignals: string;
      owner: string;
    }
  | undefined {
  const binding = invoicePayerBindingFor(input.invoiceId);
  const commitment = firstText([
    input.commitment,
    binding?.commitment,
    input.details.commitments?.[0],
  ]);
  const passageId = firstText([binding?.passageId]);
  const publicSignals = firstText([
    input.details.publicSignals,
    binding?.publicSignals,
  ]);
  const owner = firstText([
    binding?.owner,
    input.revealedAccountAddress,
    input.details.owner,
  ]);
  if (!commitment || !passageId || !publicSignals || !owner) {
    return undefined;
  }
  return { commitment, passageId, publicSignals, owner };
}

function receiptEvidence(input: {
  invoiceId: string;
  txId: string;
  commitment?: string;
  revealedAccountAddress?: string;
  details: StellarTransactionDetails;
}): InvoiceReceiptJson["evidence"] | undefined {
  const fields = receiptEvidenceFields(input);
  if (!fields || input.details.ledger === undefined) {
    return undefined;
  }
  return {
    txId: input.txId,
    ledger: input.details.ledger,
    settled: settledSeconds(input.details.createdAt),
    ...fields,
  };
}

function signedInvoiceTerms(
  invoice: Extract<InvoiceRead, { known: true }>,
  invoiceId: string,
): InvoiceReceiptJson["invoice"] | undefined {
  if (
    !invoice.signature ||
    !invoice.time ||
    invoice.expiresInDays === undefined
  ) {
    return undefined;
  }
  return {
    invoiceId,
    accountAddress: invoice.accountAddress,
    asset: invoice.asset,
    amount: invoice.amount,
    description: invoice.description,
    addressReveal: invoice.addressReveal,
    expiresInDays: invoice.expiresInDays,
    time: invoice.time,
    signature: invoice.signature,
    ...(invoice.expiresAt ? { expiresAt: invoice.expiresAt } : {}),
  };
}

export function paidInvoiceReceiptJson(input: {
  invoiceId: string;
  linkId: string;
  amount: string;
  asset: string;
  txId: string;
  commitment?: string;
  revealedAccountAddress?: string;
  invoice: Extract<InvoiceRead, { known: true }>;
  details: StellarTransactionDetails;
}): InvoiceReceiptJson | undefined {
  const invoice = signedInvoiceTerms(input.invoice, input.invoiceId);
  const evidence = receiptEvidence(input);
  if (!invoice || !evidence) {
    return undefined;
  }
  const binding = invoicePayerBindingFor(input.invoiceId);
  return {
    version: 1,
    scope: invoiceReceiptScope({
      applicationId: resolvePoolApplicationId(),
      poolContract: getRequiredPrivacyPoolContractId(),
    }),
    invoice,
    evidence,
    display: {
      asset: input.asset,
      amount: input.amount,
      paymentLinkId: input.linkId,
      ...(input.revealedAccountAddress
        ? { revealedAccountAddress: input.revealedAccountAddress }
        : {}),
    },
    ...(input.invoice.addressReveal && binding
      ? {
          payerBinding: {
            stpl1: binding.payerPrivateAddress,
            message: binding.payerBindingMessage,
            signature: binding.payerBindingSignature,
          },
        }
      : {}),
  };
}
