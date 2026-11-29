import type { XccyMarketIdentity } from "@/shared/config/xccy-placement";

export type XccyMarketOffer = XccyMarketIdentity & {
  feeBuffer: string;
  quote: string;
  termStart: string;
  closingStart: string;
};

export function offeredMarkets(input: {
  markets: XccyMarketIdentity[];
  books: ReadonlyArray<{ marketId: string } & Omit<XccyMarketOffer, keyof XccyMarketIdentity>>;
  assetId: string;
}): XccyMarketOffer[] {
  const offers: XccyMarketOffer[] = [];
  for (const market of input.markets) {
    const book = input.books.find((item) => item.marketId === market.marketId);
    if (market.assetId !== input.assetId || !book) {
      continue;
    }
    offers.push({ ...market, ...book });
  }
  return offers;
}
