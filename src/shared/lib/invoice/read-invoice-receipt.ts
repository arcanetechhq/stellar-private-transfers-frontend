import {
  INVOICE_RECEIPT_VERSION,
  type InvoiceReceiptDisplay,
  type InvoiceReceiptEvidence,
  type InvoiceReceiptInvoice,
  type InvoiceReceiptJson,
  type InvoiceReceiptPayerBinding,
} from "./invoice-receipt-json";

function record(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function invoiceTerms(body: Record<string, unknown>):
  | {
      description: string;
      addressReveal: boolean;
      expiresInDays: number;
    }
  | undefined {
  if (
    typeof body.description !== "string" ||
    typeof body.addressReveal !== "boolean" ||
    typeof body.expiresInDays !== "number"
  ) {
    return undefined;
  }
  return {
    description: body.description,
    addressReveal: body.addressReveal,
    expiresInDays: body.expiresInDays,
  };
}

function invoiceIds(body: Record<string, unknown>):
  | {
      invoiceId: string;
      accountAddress: string;
      asset: string;
      amount: string;
      time: string;
      signature: string;
    }
  | undefined {
  const invoiceId = text(body.invoiceId);
  const accountAddress = text(body.accountAddress);
  const asset = text(body.asset);
  const amount = text(body.amount);
  const time = text(body.time);
  const signature = text(body.signature);
  if (!invoiceId || !accountAddress || !asset || !amount || !time || !signature) {
    return undefined;
  }
  return { invoiceId, accountAddress, asset, amount, time, signature };
}

function readInvoice(value: unknown): InvoiceReceiptInvoice | undefined {
  const body = record(value);
  if (!body) {
    return undefined;
  }
  const terms = invoiceTerms(body);
  const ids = invoiceIds(body);
  if (!terms || !ids) {
    return undefined;
  }
  const expiresAt = text(body.expiresAt);
  return {
    ...ids,
    ...terms,
    ...(expiresAt ? { expiresAt } : {}),
  };
}

function readEvidence(value: unknown): InvoiceReceiptEvidence | undefined {
  const body = record(value);
  if (!body) {
    return undefined;
  }
  const txId = text(body.txId);
  const commitment = text(body.commitment);
  const passageId = text(body.passageId);
  const publicSignals = text(body.publicSignals);
  const owner = text(body.owner);
  if (
    !txId ||
    !commitment ||
    !passageId ||
    !publicSignals ||
    !owner ||
    typeof body.ledger !== "number" ||
    typeof body.settled !== "number"
  ) {
    return undefined;
  }
  return {
    txId,
    ledger: body.ledger,
    settled: body.settled,
    commitment,
    passageId,
    publicSignals,
    owner,
  };
}

function readDisplay(value: unknown): InvoiceReceiptDisplay | undefined {
  const body = record(value);
  if (!body) {
    return undefined;
  }
  const asset = text(body.asset);
  const amount = text(body.amount);
  const paymentLinkId = text(body.paymentLinkId);
  if (!asset || !amount || !paymentLinkId) {
    return undefined;
  }
  const revealedAccountAddress = text(body.revealedAccountAddress);
  return {
    asset,
    amount,
    paymentLinkId,
    ...(revealedAccountAddress ? { revealedAccountAddress } : {}),
  };
}

function readBinding(value: unknown): InvoiceReceiptPayerBinding | undefined {
  const body = record(value);
  if (!body) {
    return undefined;
  }
  const stpl1 = text(body.stpl1);
  const message = text(body.message);
  const signature = text(body.signature);
  if (!stpl1 || !message || !signature) {
    return undefined;
  }
  return { stpl1, message, signature };
}

export function readInvoiceReceipt(
  value: unknown,
): InvoiceReceiptJson | undefined {
  const body = record(value);
  if (!body || body.version !== INVOICE_RECEIPT_VERSION) {
    return undefined;
  }
  const scope = text(body.scope);
  const invoice = readInvoice(body.invoice);
  const evidence = readEvidence(body.evidence);
  const display = readDisplay(body.display);
  if (!scope || !invoice || !evidence || !display) {
    return undefined;
  }
  if (body.payerBinding === undefined) {
    return {
      version: INVOICE_RECEIPT_VERSION,
      scope,
      invoice,
      evidence,
      display,
    };
  }
  const payerBinding = readBinding(body.payerBinding);
  if (!payerBinding) {
    return undefined;
  }
  return {
    version: INVOICE_RECEIPT_VERSION,
    scope,
    invoice,
    evidence,
    display,
    payerBinding,
  };
}
