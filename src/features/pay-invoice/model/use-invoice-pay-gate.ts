import { useAppSelector } from "@/store";
import { useCatalogAsset } from "@/entities/asset";
import { selectWalletPublicKey } from "@/entities/wallet";
import {
  amountInputToStroops,
  stroopsToAmountInputString,
} from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import type { ProtocolFeeKind } from "@/shared/lib/protocol-fee/quote-request.js";
import {
  invoicePayGate,
  privateBalanceNeeded,
  type InvoicePayGate,
  type InvoicePaySource,
} from "./invoice-pay-gate";
import type { SelectedPayAsset } from "./use-invoice-pay-assets";
import { useQuotedInvoiceFee } from "./use-quoted-invoice-fee";

function feeKindForSource(source: InvoicePaySource): ProtocolFeeKind {
  if (source === "public") {
    return "deposit";
  }
  return "transfer";
}

function catalogQuoteFields(catalog: ReturnType<typeof useCatalogAsset>) {
  return {
    feeAsset: catalog?.clientContract,
    decimals: catalog?.decimals,
    ticker: catalog?.assetId?.toUpperCase() ?? "",
  };
}

export function useInvoicePayGate(input: {
  amount: string;
  invoiceAsset: string;
  hasPrivateAddress: boolean;
  selectedSource: InvoicePaySource;
  selectedAsset: SelectedPayAsset | undefined;
  balancesReady: boolean;
  quoteAttempt: number;
}): {
  gate: InvoicePayGate;
  feeStroops: bigint | undefined;
  feeDisplay: string;
  totalDisplay: string;
  neededDisplay: string;
} {
  const walletPublicKey = useAppSelector(selectWalletPublicKey);
  const catalogAsset = useCatalogAsset(input.invoiceAsset);
  const amountStroops = amountInputToStroops(input.amount) ?? ZERO_STROOPS;
  const quote = catalogQuoteFields(catalogAsset);
  const { feeStroops, feeDisplay, totalDisplay } = useQuotedInvoiceFee({
    kind: feeKindForSource(input.selectedSource),
    amount: input.amount,
    feeAsset: quote.feeAsset,
    decimals: quote.decimals,
    ticker: quote.ticker,
    attempt: input.quoteAttempt,
  });
  return {
    feeStroops,
    feeDisplay,
    totalDisplay,
    neededDisplay:
      feeStroops === undefined
        ? ""
        : stroopsToAmountInputString(
            privateBalanceNeeded(amountStroops, feeStroops),
          ),
    gate: invoicePayGate({
      walletConnected: Boolean(walletPublicKey?.trim()),
      hasPrivateAddress: input.hasPrivateAddress,
      selectedSource: input.selectedSource,
      assetKnown: Boolean(input.selectedAsset),
      balanceStroops: input.selectedAsset?.balanceStroops ?? ZERO_STROOPS,
      amountStroops,
      feeStroops,
      balancesReady: input.balancesReady,
    }),
  };
}
