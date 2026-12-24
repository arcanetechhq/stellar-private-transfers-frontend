import { useAppSelector } from "@/store";
import { selectWalletPublicKey } from "@/entities/wallet";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import {
  invoicePayGate,
  type InvoicePayGate,
  type InvoicePaySource,
} from "./invoice-pay-gate";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";
import { useQuotedInvoiceFee } from "./use-quoted-fee-for-invoice";
import type { ProtocolFeeKind } from "@/shared/lib/protocol-fee/quote-request.js";

function feeKindForSource(source: InvoicePaySource): ProtocolFeeKind {
  if (source === "public") {
    return "deposit";
  }
  return "transfer";
}

function assetQuoteFields(asset: SelectedPayAsset | undefined) {
  return {
    feeAsset: asset?.clientContract,
    decimals: asset?.decimals,
    ticker: asset?.assetId?.toUpperCase() ?? "",
    balanceStroops: asset?.balanceStroops ?? ZERO_STROOPS,
    assetKnown: Boolean(asset),
  };
}

export function useInvoicePayGate(input: {
  amount: string;
  hasPrivateAddress: boolean;
  selectedSource: InvoicePaySource;
  selectedAsset: SelectedPayAsset | undefined;
  balancesReady: boolean;
}): { gate: InvoicePayGate; feeDisplay: string } {
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const amountStroops = amountInputToStroops(input.amount) ?? ZERO_STROOPS;
  const quote = assetQuoteFields(input.selectedAsset);
  const { feeStroops, feeDisplay } = useQuotedInvoiceFee({
    kind: feeKindForSource(input.selectedSource),
    amount: input.amount,
    feeAsset: quote.feeAsset,
    decimals: quote.decimals,
    ticker: quote.ticker,
  });
  return {
    feeDisplay,
    gate: invoicePayGate({
      walletConnected: Boolean(walletPublicKey?.trim()),
      hasPrivateAddress: input.hasPrivateAddress,
      selectedSource: input.selectedSource,
      assetKnown: quote.assetKnown,
      balanceStroops: quote.balanceStroops,
      amountStroops,
      feeStroops,
      balancesReady: input.balancesReady,
    }),
  };
}
