import type { InvoiceStatus } from "@/entities/invoice";
import { i18n } from "@/shared/config/i18n-instance";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { PayFailure } from "./pay-failure";

const BLOCKED_LABELS = {
  not_connected: "connectAnAccount",
  insufficient_balance: "insufficientBalance",
  unknown_asset: "unknownAsset",
  quoting_fee: "quotingFee",
} as const;

function invoiceLabel(key: string): string {
  return i18n.t(key, { ns: "invoice" });
}

export function payButtonLabel(input: {
  gate: InvoicePayGate;
  isPaying: boolean;
  status: InvoiceStatus;
}): string {
  if (input.status === "submitting") {
    return invoiceLabel("confirming");
  }
  if (input.isPaying) {
    return invoiceLabel("paying");
  }
  if (input.status === "reserved") {
    return invoiceLabel("beingPaid");
  }
  return invoiceLabel(
    input.gate.canPay ? "pay" : BLOCKED_LABELS[input.gate.reason],
  );
}

export function payFailureMessage(failure: PayFailure): string {
  return invoiceLabel(`failures.${failure}`);
}

export function sourceLabelFor(source: InvoicePayGate["source"]): string {
  if (source === "private") {
    return invoiceLabel("privateBalance");
  }
  if (source === "public") {
    return invoiceLabel("publicBalance");
  }
  return invoiceLabel("noSource");
}
