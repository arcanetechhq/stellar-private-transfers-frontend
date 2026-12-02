import type { XccyChainReading } from "../lib/xccy-chain-book";
import { readLiveXccyMarket } from "../lib/read-live-xccy-market";
import { useEffect, useState } from "react";
import {
  xccyAdapterContractId,
  xccyLockYieldContractId,
  xccyMarkets,
  xccyRelayAccount,
  type XccyMarketIdentity,
} from "@/shared/config/xccy-placement";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";
import { readLedgerCloseSeconds } from "../lib/ledger-close";
import { offeredMarkets, type XccyMarketOffer } from "../lib/offered-markets";
import { marketIdBytes } from "../lib/spend-scalar-for-xccy";
import { DUST_BASE_UNITS, tokenBaseUnits } from "../lib/token-base-units";

export function useXccyMarketOffers(input: {
  assetId: string;
  amount: string;
  decimals: number;
}): XccyMarketOffer[] {
  const [book, setBook] = useState<LoadedBook>({ assetId: "", offers: [] });
  const principal = previewPrincipal(input.amount, input.decimals);
  useEffect(() => {
    let cancelled = false;
    const identities = xccyMarkets().filter(
      (market) => market.assetId === input.assetId,
    );
    void loadOffers({ identities, principal, assetId: input.assetId }).then(
      (next) => {
        if (!cancelled) {
          setBook({ assetId: input.assetId, offers: next });
        }
      },
      () => {
        if (!cancelled) {
          setBook({ assetId: input.assetId, offers: [] });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [input.assetId, principal]);
  return book.assetId === input.assetId ? book.offers : [];
}

type LoadedBook = {
  assetId: string;
  offers: XccyMarketOffer[];
};

type MarketBook = XccyChainReading & {
  marketId: string;
};

async function loadOffers(input: {
  identities: XccyMarketIdentity[];
  principal: bigint;
  assetId: string;
}): Promise<XccyMarketOffer[]> {
  if (input.identities.length === 0) {
    return [];
  }
  const network = getDefaultStellarNetworkConfig();
  const ledgerTime = await readLedgerCloseSeconds(network.sorobanRpcUrl);
  const books = await Promise.all(
    input.identities.map((market) =>
      readBook({ market, principal: input.principal, ledgerTime }),
    ),
  );
  return offeredMarkets({
    markets: input.identities,
    books: books.flatMap((book) => (book ? [book] : [])),
    assetId: input.assetId,
  });
}

async function readBook(input: {
  market: XccyMarketIdentity;
  principal: bigint;
  ledgerTime: bigint;
}): Promise<MarketBook | undefined> {
  try {
    const network = getDefaultStellarNetworkConfig();
    const read = await readLiveXccyMarket({
      sorobanRpcUrl: network.sorobanRpcUrl,
      networkPassphrase: network.networkPassphrase,
      sourceAccount: xccyRelayAccount(),
      adapterContractId: xccyAdapterContractId(),
      lockYieldContractId: xccyLockYieldContractId(),
      token: input.market.token,
      marketId: marketIdBytes(input.market.marketId),
      principal: input.principal,
      ledgerTime: input.ledgerTime,
    });
    return read ? { marketId: input.market.marketId, ...read } : undefined;
  } catch {
    return undefined;
  }
}

function previewPrincipal(amount: string, decimals: number): bigint {
  const units = tokenBaseUnits({ amount, decimals });
  if (units === undefined || units < DUST_BASE_UNITS) {
    return DUST_BASE_UNITS;
  }
  return units;
}
