import type { SharedAccountFee } from "@arcanetech/privacy-sdk-stellar";
import { protocolFeeQuoteRequest } from "@/shared/lib/protocol-fee/quote-request";
import { quoteProtocolFee } from "@/shared/lib/protocol-fee/quote-protocol-fee";
import { NO_STROOPS } from "@/shared/lib/stellar/stroops";

export type SharedAccountFeeRequest = {
  asset: string;
  amount: bigint;
  kind: "payment" | "withdrawal";
};

export async function quoteSharedAccountFee(
  request: SharedAccountFeeRequest,
  service: { apiBaseUrl: string; collector: string | undefined },
): Promise<SharedAccountFee | undefined> {
  const quote = await quoteProtocolFee({
    apiBaseUrl: service.apiBaseUrl,
    request: protocolFeeQuoteRequest({
      kind: request.kind === "payment" ? "transfer" : "withdraw",
      feeAsset: request.asset,
      instructedMinor: request.amount.toString(),
    }),
  });
  const amount = BigInt(quote.requiredFee);
  if (amount === NO_STROOPS) {
    return undefined;
  }
  if (!service.collector) {
    throw new Error("The address of the fee collector is not configured.");
  }
  return { amount, collector: service.collector };
}
