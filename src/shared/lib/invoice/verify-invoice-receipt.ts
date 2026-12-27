import {
  invoicePaymentBindingMessage,
  type StellarTransactionDetails,
} from "@arcanetech/privacy-sdk-stellar";
import { resolvePoolApplicationId } from "@/shared/lib/privacy-sdk";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context.js";
import { getRequiredPrivacyPoolContractId } from "@/shared/stellar/stellar-network-environment";
import { invoiceSellerSignatureHolds } from "./invoice-seller-signature";
import {
  invoiceReceiptScope,
  MAX_INVOICE_RECEIPT_BYTES,
  type InvoiceReceiptJson,
} from "./invoice-receipt-json";
import { parseReceiptJson } from "./parse-receipt-json";
import { readInvoiceReceipt } from "./read-invoice-receipt";
import { sameReceiptHex } from "./same-receipt-hex";

const MILLISECONDS_PER_SECOND = 1000;

export type VerifiedInvoiceReceipt = {
  receipt: InvoiceReceiptJson;
};

function settledSeconds(createdAt: string | undefined): number | undefined {
  if (!createdAt) {
    return undefined;
  }
  const parsed = Date.parse(createdAt);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return Math.floor(parsed / MILLISECONDS_PER_SECOND);
}

function chainFieldsHold(input: {
  details: StellarTransactionDetails;
  receipt: InvoiceReceiptJson;
}): boolean {
  const { details, receipt } = input;
  if (details.status !== "success" || details.ledger !== receipt.evidence.ledger) {
    return false;
  }
  const pool = getRequiredPrivacyPoolContractId();
  if (details.invokedPoolContractId && details.invokedPoolContractId !== pool) {
    return false;
  }
  const settled = settledSeconds(details.createdAt);
  if (settled !== undefined && settled !== receipt.evidence.settled) {
    return false;
  }
  const commitments = details.commitments ?? [];
  return (
    commitments.length === 0 ||
    commitments.some((item) => sameReceiptHex(item, receipt.evidence.commitment))
  );
}

function passageHolds(input: {
  details: StellarTransactionDetails;
  receipt: InvoiceReceiptJson;
}): boolean {
  const publicSignals = input.details.publicSignals?.trim() ?? "";
  const owner = input.receipt.evidence.owner.trim();
  if (!owner || !publicSignals) {
    return false;
  }
  const passageId = getPrivacySdkClientOrThrow().deriveKytPassageId({
    owner,
    publicSignals,
    ...(input.details.zkConfigNonce
      ? { zkConfigNonce: BigInt(input.details.zkConfigNonce) }
      : {}),
    ...(input.details.ciphertextHex
      ? { ciphertextHex: input.details.ciphertextHex }
      : {}),
  });
  return (
    sameReceiptHex(passageId, input.receipt.evidence.passageId) &&
    publicSignals === input.receipt.evidence.publicSignals
  );
}

async function evidenceHolds(receipt: InvoiceReceiptJson): Promise<boolean> {
  const details = await getPrivacySdkClientOrThrow().getTransactionDetails(
    receipt.evidence.txId,
  );
  return (
    chainFieldsHold({ details, receipt }) && passageHolds({ details, receipt })
  );
}

async function bindingHolds(receipt: InvoiceReceiptJson): Promise<boolean> {
  const binding = receipt.payerBinding;
  if (!binding) {
    return !receipt.invoice.addressReveal;
  }
  const expected = invoicePaymentBindingMessage({
    invoiceId: receipt.invoice.invoiceId,
    passageId: receipt.evidence.passageId,
    privateAddress: binding.stpl1,
  });
  if (binding.message !== expected) {
    return false;
  }
  return getPrivacySdkClientOrThrow().verifyPrivateAddressMessage({
    privateAddress: binding.stpl1,
    message: binding.message,
    signature: binding.signature,
  });
}

async function receiptContent(file: Blob): Promise<InvoiceReceiptJson> {
  if (file.size > MAX_INVOICE_RECEIPT_BYTES) {
    throw new Error("receiptTooLarge");
  }
  const content = new TextDecoder("utf-8", { fatal: true }).decode(
    await file.arrayBuffer(),
  );
  const receipt = readInvoiceReceipt(parseReceiptJson(content));
  if (!receipt) {
    throw new Error("receiptInvalid");
  }
  return receipt;
}

export async function verifyInvoiceReceiptFile(input: {
  file: Blob;
  paymentLinkId: string;
}): Promise<VerifiedInvoiceReceipt> {
  const receipt = await receiptContent(input.file);
  const scope = invoiceReceiptScope({
    applicationId: resolvePoolApplicationId(),
    poolContract: getRequiredPrivacyPoolContractId(),
  });
  if (
    receipt.scope !== scope ||
    receipt.display.paymentLinkId !== input.paymentLinkId ||
    receipt.display.asset !== receipt.invoice.asset ||
    receipt.display.amount !== receipt.invoice.amount
  ) {
    throw new Error("receiptInvalid");
  }
  const seller = await invoiceSellerSignatureHolds(receipt.invoice);
  if (
    !seller ||
    !(await evidenceHolds(receipt)) ||
    !(await bindingHolds(receipt))
  ) {
    throw new Error("receiptInvalid");
  }
  return { receipt };
}
