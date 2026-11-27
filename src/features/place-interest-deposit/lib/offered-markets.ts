import type { XccyMarketOffer } from "@/shared/config/xccy-placement";

export type { XccyMarketOffer } from "@/shared/config/xccy-placement";

export function offeredMarkets(input: {
  markets: XccyMarketOffer[];
  assetId: string;
  now: number;
}): XccyMarketOffer[] {
  return input.markets.filter((market) =>
    marketIsOpen({ market, assetId: input.assetId, now: input.now }),
  );
}

function marketIsOpen(input: {
  market: XccyMarketOffer;
  assetId: string;
  now: number;
}): boolean {
  const { market } = input;
  return (
    market.assetId === input.assetId &&
    input.now >= market.termStart &&
    input.now < market.closingStart &&
    market.tokenListed &&
    market.marketListed &&
    market.approved
  );
}
