import type { StellarTransactionDetails } from "@arcanetech/privacy-sdk-stellar";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops";
import {
  formatRawAmountToDecimalString,
  STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS,
} from "@/shared/lib/stellar/format-stellar-raw-amount";
import type { InvoiceRead } from "./invoice-api";
import { invoiceSellerSignatureHolds } from "./invoice-seller-signature";
import { sameReceiptHex } from "./same-receipt-hex";

export type ReceivedInvoicePayment = {
  asset: string;
  amount: string;
};

export type InvoicePaymentCheck =
  | { status: "confirmed" | "mismatched"; received: ReceivedInvoicePayment }
  | { status: "unchecked"; received?: ReceivedInvoicePayment };

export type OpenedPaymentNote = {
  asset: string;
  value: string;
  recomputedCommitment: string;
};

export type InvoicePaymentEvidence = {
  walletAddress: string;
  poolContract: string;
  linkCommitment: string;
  note: OpenedPaymentNote | undefined;
  transaction: StellarTransactionDetails | undefined;
  invoice: InvoiceRead | undefined;
};

type KnownInvoice = Extract<InvoiceRead, { known: true }>;

const CLOCK_TOLERANCE_MS = 300_000;
const ZERO_STROOPS = 0n;

function noteIsInTransaction(input: {
  evidence: InvoicePaymentEvidence;
  commitment: string;
}): boolean {
  const { transaction, poolContract } = input.evidence;
  return (
    transaction?.status === "success" &&
    transaction.invokedPoolContractId === poolContract &&
    (transaction.commitments ?? []).some((item) =>
      sameReceiptHex(item, input.commitment),
    )
  );
}

function receivedPayment(
  evidence: InvoicePaymentEvidence,
): ReceivedInvoicePayment | undefined {
  const { note } = evidence;
  const commitment = note?.recomputedCommitment.trim() ?? "";
  if (
    !note ||
    !commitment ||
    !sameReceiptHex(commitment, evidence.linkCommitment) ||
    !noteIsInTransaction({ evidence, commitment })
  ) {
    return undefined;
  }
  const amount = formatRawAmountToDecimalString(
    note.value,
    STELLAR_DEFAULT_ISSUED_ASSET_DECIMALS,
  );
  return amount ? { asset: note.asset, amount } : undefined;
}

async function signedByWallet(
  invoice: KnownInvoice,
  walletAddress: string,
): Promise<boolean> {
  const { signature, time, expiresInDays } = invoice;
  if (
    invoice.accountAddress !== walletAddress ||
    !signature ||
    !time ||
    expiresInDays === undefined
  ) {
    return false;
  }
  return invoiceSellerSignatureHolds({
    ...invoice,
    signature,
    time,
    expiresInDays,
  });
}

function paidAfterInvoice(
  invoice: KnownInvoice,
  transaction: StellarTransactionDetails | undefined,
): boolean {
  const created = Date.parse(invoice.time ?? "");
  const paid = Date.parse(transaction?.createdAt ?? "");
  return paid >= created - CLOCK_TOLERANCE_MS;
}

export async function checkInvoicePayment(
  evidence: InvoicePaymentEvidence,
): Promise<InvoicePaymentCheck> {
  const received = receivedPayment(evidence);
  if (!received) {
    return { status: "unchecked" };
  }
  const { invoice } = evidence;
  if (
    !invoice?.known ||
    !paidAfterInvoice(invoice, evidence.transaction) ||
    !(await signedByWallet(invoice, evidence.walletAddress))
  ) {
    return { status: "unchecked", received };
  }
  const due = amountInputToStroops(invoice.amount);
  const matches =
    due !== undefined &&
    due > ZERO_STROOPS &&
    due === amountInputToStroops(received.amount) &&
    received.asset === invoice.asset;
  return { status: matches ? "confirmed" : "mismatched", received };
}
