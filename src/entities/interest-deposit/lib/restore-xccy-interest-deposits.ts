import {
  readInterestDepositRecord,
  restoreInterestDeposits,
  type InterestDepositQuery,
  type RestoredInterestDeposit,
} from "@arcanetech/privacy-sdk-xccy";
import type { SavedInterestDeposit } from "../model/interest-deposit";
import {
  xccyAdapterContractId,
  xccyRelayAccount,
  type XccyMarketOffer,
} from "@/shared/config/xccy-placement";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";
import { contractBytes, hexBytes } from "./placement-account";
import { fromMinor } from "./placement-amount";

export async function restoreOpenedXccyInterestDeposits(input: {
  spendScalarHexes: string[];
  markets: XccyMarketOffer[];
}): Promise<SavedInterestDeposit[]> {
  if (input.markets.length === 0) {
    return [];
  }
  const network = getDefaultStellarNetworkConfig();
  const restored = await restoreInterestDeposits({
    spendScalars: input.spendScalarHexes.map((scalarHex) => hexBytes(scalarHex)),
    markets: input.markets.map((offer) => ({
      marketId: hexBytes(offer.marketId),
      tokenContractId: contractBytes(offer.token),
    })),
    read: (query) =>
      readInterestDepositRecord({
        sorobanRpcUrl: network.sorobanRpcUrl,
        networkPassphrase: network.networkPassphrase,
        sourceAccount: xccyRelayAccount(),
        adapterContractId: xccyAdapterContractId(),
        position: query.account,
        marketId: query.marketId,
      }),
  });
  return restored.map((deposit) => savedDeposit(deposit, input.markets));
}

function savedDeposit(
  deposit: RestoredInterestDeposit,
  markets: XccyMarketOffer[],
): SavedInterestDeposit {
  const offer = offerFor(markets, deposit);
  return {
    assetId: offer.assetId,
    chainIndex: deposit.chainIndex,
    account: deposit.account,
    blendPool: offer.marketId,
    reserve: offer.token,
    underlying: Number(fromMinor(rowAmount(deposit))),
    protocolId: "xccy",
    marketId: offer.marketId,
    lockedRate: deposit.lockedRate,
    exitTime: deposit.exitTime,
    ...credited(deposit),
  };
}

function credited(deposit: RestoredInterestDeposit): Partial<SavedInterestDeposit> {
  if (deposit.creditedPayout <= 0n) {
    return {};
  }
  return { creditedPayout: fromMinor(deposit.creditedPayout) };
}

function rowAmount(deposit: RestoredInterestDeposit): bigint {
  return deposit.creditedPayout > 0n ? deposit.creditedPayout : deposit.principal;
}

function offerFor(
  markets: XccyMarketOffer[],
  query: Pick<InterestDepositQuery, "marketId" | "tokenContractId">,
): XccyMarketOffer {
  const match = markets.find(
    (offer) =>
      sameBytes(hexBytes(offer.marketId), query.marketId) &&
      sameBytes(contractBytes(offer.token), query.tokenContractId),
  );
  if (!match) {
    throw new Error("xccy placement could not be read back.");
  }
  return match;
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) {
    return false;
  }
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left.at(index) !== right.at(index)) {
      return false;
    }
  }
  return true;
}
