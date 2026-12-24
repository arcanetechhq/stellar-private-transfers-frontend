import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import { invoicePayGate, type InvoicePayGate } from "./invoice-pay-gate";
import type { SelectedPayAsset } from "./use-selected-pay-asset";

export function computeInvoicePayGate(input: {
  walletConnected: boolean;
  registryActive: boolean;
  privateAddressStpl1: string;
  selectedAsset: SelectedPayAsset | undefined;
  amountStroops: bigint;
  feeStroops: bigint | undefined;
}): InvoicePayGate {
  return invoicePayGate({
    walletConnected: input.walletConnected,
    hasPrivateAddress:
      input.registryActive && Boolean(input.privateAddressStpl1),
    assetKnown: Boolean(input.selectedAsset),
    privateBalanceStroops: input.selectedAsset?.balanceStroops ?? ZERO_STROOPS,
    amountStroops: input.amountStroops,
    feeStroops: input.feeStroops,
  });
}
