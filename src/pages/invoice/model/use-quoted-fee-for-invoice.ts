import { useEffect, useState } from "react";
import {
  formatRequiredFeeDisplay,
  protocolFeeDecimals,
} from "@/shared/lib/protocol-fee/format-required-fee-display.js";
import {
  protocolFeeQuoteRequest,
  type ProtocolFeeKind,
} from "@/shared/lib/protocol-fee/quote-request.js";
import { quoteProtocolFee } from "@/shared/lib/protocol-fee/quote-protocol-fee.js";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment.js";

export type QuotedInvoiceFee = {
  feeStroops: bigint | undefined;
  feeDisplay: string;
};

export function useQuotedInvoiceFee(input: {
  kind: ProtocolFeeKind;
  amount: string;
  feeAsset: string | null | undefined;
  decimals: number | null | undefined;
  ticker: string;
}): QuotedInvoiceFee {
  const [feeStroops, setFeeStroops] = useState<bigint | undefined>();
  const [feeDisplay, setFeeDisplay] = useState<string>("");
  const feeAsset = input.feeAsset?.trim() ?? "";
  const decimals = protocolFeeDecimals(input.decimals);
  const ticker = input.ticker.trim();

  useEffect(() => {
    const instructed = amountInputToStroops(input.amount);
    if (!feeAsset || instructed === undefined || instructed <= ZERO_STROOPS) {
      setFeeStroops(undefined);
      setFeeDisplay("");
      return;
    }
    let cancelled = false;
    setFeeStroops(undefined);
    setFeeDisplay("");
    void quoteProtocolFee({
      apiBaseUrl: getRequiredApiBaseUrl(),
      request: protocolFeeQuoteRequest({
        kind: input.kind,
        feeAsset,
        instructedMinor: instructed.toString(),
      }),
    })
      .then((quote) => {
        if (cancelled) {
          return;
        }
        const formatted =
          formatRequiredFeeDisplay({
            requiredFeeMinor: quote.requiredFee,
            decimals,
            ticker,
          }) ?? "";
        setFeeDisplay(formatted);
        try {
          setFeeStroops(BigInt(quote.requiredFee));
        } catch {
          setFeeStroops(undefined);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFeeStroops(undefined);
          setFeeDisplay("");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [input.kind, input.amount, feeAsset, decimals, ticker]);

  return { feeStroops, feeDisplay };
}

export function useQuotedTransferFee(input: {
  amount: string;
  feeAsset: string | null | undefined;
  decimals: number | null | undefined;
  ticker: string;
}): QuotedInvoiceFee {
  return useQuotedInvoiceFee({ ...input, kind: "transfer" });
}
