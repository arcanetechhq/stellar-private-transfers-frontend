import { type XccyMarketOffer } from "./offered-markets";

export function selectedXccyMarket(input: {
  assetId: string;
  markets: XccyMarketOffer[];
  chosenMarketId: string;
}): XccyMarketOffer | undefined {
  if (input.assetId.trim().length === 0) {
    return undefined;
  }
  return (
    input.markets.find((market) => market.marketId === input.chosenMarketId) ??
    input.markets[0]
  );
}
