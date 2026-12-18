import { i18n } from "@/shared/config/i18n-instance";
import type { InvoicePayGate } from "./invoice-pay-gate";
import type { InvoicePayLock } from "./invoice-pay-lock";

function invoiceLabel(key: string): string {
  return i18n.t(key, { ns: "invoice" });
}

export function payButtonLabelFor(
  gate: InvoicePayGate,
  lock: InvoicePayLock,
): string {
  if (lock === "locked") {
    return invoiceLabel("paying");
  }
  if (gate.source === "none") {
    if (gate.reason === "not_connected") {
      return invoiceLabel("connectAnAccount");
    }
    return invoiceLabel("pay");
  }
  if (gate.canPay === false) {
    if (gate.reason === "insufficient_balance") {
      return invoiceLabel("insufficientBalance");
    }
    if (gate.reason === "unknown_asset") {
      return invoiceLabel("unknownAsset");
    }
    if (gate.reason === "quoting_fee") {
      return invoiceLabel("quotingFee");
    }
    return invoiceLabel("pay");
  }
  return invoiceLabel("pay");
}

export function unlockMessage(
  kind: "not_built" | "wallet_rejected" | "network_rejected",
): string {
  if (kind === "not_built") {
    return invoiceLabel("notBuilt");
  }
  if (kind === "wallet_rejected") {
    return invoiceLabel("walletRejected");
  }
  return invoiceLabel("networkRejected");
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
