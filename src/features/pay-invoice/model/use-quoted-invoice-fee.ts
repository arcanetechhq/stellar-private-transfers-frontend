import { useEffect, useState } from "react";
import {
  formatRequiredFeeDisplay,
  protocolFeeDecimals,
} from "@/shared/lib/protocol-fee/format-required-fee-display.js";
import {
  protocolFeeQuoteRequest,
  type ProtocolFeeKind,
} from "@/shared/lib/protocol-fee/quote-request.js";
import {
  type ProtocolFeeQuote,
  quoteProtocolFee,
} from "@/shared/lib/protocol-fee/quote-protocol-fee.js";
import { depositFeeOnTop } from "@/shared/lib/protocol-fee/deposit-fee-on-top.js";
import { amountInputToStroops } from "@/shared/lib/stellar/stroops.js";
import { ZERO_STROOPS } from "@/shared/lib/privacy-sdk/constants.js";
import { getRequiredApiBaseUrl } from "@/shared/stellar/stellar-network-environment.js";

export type QuotedInvoiceFee = {
  feeStroops: bigint | undefined;
  feeDisplay: string;
  totalDisplay: string;
};

function feeOnTop(input: {
  kind: ProtocolFeeKind;
  amountMinor: bigint;
  quote: ProtocolFeeQuote;
}): bigint {
  const { kind, amountMinor, quote } = input;
  const requiredFee = BigInt(quote.requiredFee);
  return kind === "deposit" && requiredFee > ZERO_STROOPS
    ? depositFeeOnTop({ amountMinor, feeRate: quote.feeRate })
    : requiredFee;
}

const NO_QUOTE: QuotedInvoiceFee = {
  feeStroops: undefined,
  feeDisplay: "",
  totalDisplay: "",
};

export function useQuotedInvoiceFee(input: {
  kind: ProtocolFeeKind;
  amount: string;
  feeAsset: string | null | undefined;
  decimals: number | null | undefined;
  ticker: string;
  attempt: number;
}): QuotedInvoiceFee {
  const [quoted, setQuoted] = useState(NO_QUOTE);
  const { kind, amount, attempt } = input;
  const feeAsset = input.feeAsset?.trim() ?? "";
  const decimals = protocolFeeDecimals(input.decimals);
  const ticker = input.ticker.trim();

  useEffect(() => {
    setQuoted(NO_QUOTE);
    const amountMinor = amountInputToStroops(amount);
    if (!feeAsset || amountMinor === undefined || amountMinor <= ZERO_STROOPS) {
      return;
    }
    const display = (minor: bigint) =>
      formatRequiredFeeDisplay({
        requiredFeeMinor: minor.toString(),
        decimals,
        ticker,
      }) ?? "";
    let cancelled = false;
    void quoteProtocolFee({
      apiBaseUrl: getRequiredApiBaseUrl(),
      request: protocolFeeQuoteRequest({
        kind,
        feeAsset,
        instructedMinor: amountMinor.toString(),
      }),
    })
      .then((quote) => {
        const feeStroops = feeOnTop({ kind, amountMinor, quote });
        return {
          feeStroops,
          feeDisplay: display(feeStroops),
          totalDisplay: display(amountMinor + feeStroops),
        };
      })
      .catch(() => NO_QUOTE)
      .then((next) => {
        if (!cancelled) {
          setQuoted(next);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [kind, amount, feeAsset, decimals, ticker, attempt]);

  return quoted;
}
