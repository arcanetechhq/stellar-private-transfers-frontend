import {
  restoreInterestDeposits,
  type InterestDepositBalanceQuery,
  type RestoredInterestDeposit,
} from "@arcanetech/privacy-sdk-blend";
import type { SavedInterestDeposit } from "../model/interest-deposit";
import {
  blendRelayAccount,
  type BlendPair,
} from "@/shared/config/blend-placement";
import type { ListedInterestDeposit } from "./listed-deposits";
import { preservePlacementMeta } from "./placement-meta";
import { contractBytes, hexBytes } from "./placement-account";
import { fromMinor } from "./placement-amount";
import {
  readPositionRecorded,
  readPositionShares,
  readReserveExchangeRate,
} from "./read-recorded-underlying";

export type RestoredListedDeposit = ListedInterestDeposit & {
  assetId: string;
  blendPool: string;
  reserve: string;
};

type PreparedMarket = {
  pair: BlendPair;
  blendPoolContractId: Uint8Array;
  tokenContractId: Uint8Array;
  exchangeRate: bigint;
};

type ShareReader = {
  recorded: (query: {
    position: string;
    blendPool: string;
    reserve: string;
  }) => Promise<boolean>;
  shares: (query: {
    position: string;
    blendPool: string;
    reserve: string;
  }) => Promise<bigint>;
};

export async function restoreInterestDepositList(input: {
  spendScalarHexes: string[];
  pairs: BlendPair[];
  exchangeRate: (pair: BlendPair) => Promise<bigint>;
  recorded: ShareReader["recorded"];
  shares: ShareReader["shares"];
}): Promise<RestoredListedDeposit[]> {
  const markets = await prepareMarkets(input.pairs, input.exchangeRate);
  const restored = await restoreInterestDeposits({
    spendScalars: input.spendScalarHexes.map((scalarHex) => hexBytes(scalarHex)),
    markets,
    recorded: (query) =>
      readRecorded({ markets, recorded: input.recorded, query }),
    shares: (query) => readShares({ markets, shares: input.shares, query }),
  });
  return restored.map((deposit) =>
    listedDeposit(deposit, pairFor(markets, deposit).pair),
  );
}

export async function restoreOpenedInterestDeposits(input: {
  spendScalarHexes: string[];
  pairs: BlendPair[];
}): Promise<RestoredListedDeposit[]> {
  const sourceAccount = blendRelayAccount();
  return restoreInterestDepositList({
    spendScalarHexes: input.spendScalarHexes,
    pairs: input.pairs,
    exchangeRate: (pair) =>
      readReserveExchangeRate({
        sourceAccount,
        blendPool: pair.blendPool,
        reserve: pair.reserve,
      }),
    recorded: (query) =>
      readPositionRecorded({
        sourceAccount,
        position: query.position,
        blendPool: query.blendPool,
        reserve: query.reserve,
      }),
    shares: (query) =>
      readPositionShares({
        sourceAccount,
        position: query.position,
        blendPool: query.blendPool,
        reserve: query.reserve,
      }),
  });
}

export function mergeRestoredInterestDeposits(input: {
  saved: SavedInterestDeposit[];
  restored: RestoredListedDeposit[];
  assetId: string;
}): SavedInterestDeposit[] {
  const next = input.restored.map((deposit) => savedDeposit(deposit));
  const kept =
    input.assetId.length === 0
      ? []
      : input.saved.filter((item) => item.assetId !== input.assetId);
  return preservePlacementMeta(input.saved, [...kept, ...next]);
}

async function prepareMarkets(
  pairs: BlendPair[],
  exchangeRate: (pair: BlendPair) => Promise<bigint>,
): Promise<PreparedMarket[]> {
  return Promise.all(
    pairs.map(async (pair) => ({
      pair,
      blendPoolContractId: contractBytes(pair.blendPool),
      tokenContractId: contractBytes(pair.reserve),
      exchangeRate: await exchangeRate(pair),
    })),
  );
}

function readRecorded(input: {
  markets: PreparedMarket[];
  recorded: ShareReader["recorded"];
  query: InterestDepositBalanceQuery;
}): Promise<boolean> {
  const pair = pairFor(input.markets, input.query).pair;
  return input.recorded({
    position: input.query.account,
    blendPool: pair.blendPool,
    reserve: pair.reserve,
  });
}

function readShares(input: {
  markets: PreparedMarket[];
  shares: ShareReader["shares"];
  query: InterestDepositBalanceQuery;
}): Promise<bigint> {
  const pair = pairFor(input.markets, input.query).pair;
  return input.shares({
    position: input.query.account,
    blendPool: pair.blendPool,
    reserve: pair.reserve,
  });
}

function pairFor(
  markets: PreparedMarket[],
  query: Pick<InterestDepositBalanceQuery, "blendPoolContractId" | "tokenContractId">,
): PreparedMarket {
  const match = markets.find(
    (market) =>
      sameBytes(market.blendPoolContractId, query.blendPoolContractId) &&
      sameBytes(market.tokenContractId, query.tokenContractId),
  );
  if (!match) {
    throw new Error("Blend placement could not be read back.");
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

function listedDeposit(
  deposit: RestoredInterestDeposit,
  pair: BlendPair,
): RestoredListedDeposit {
  return {
    account: deposit.account,
    chainIndex: deposit.chainIndex,
    underlying: fromMinor(deposit.underlying),
    txId: "",
    assetId: pair.assetId,
    blendPool: pair.blendPool,
    reserve: pair.reserve,
  };
}

function savedDeposit(deposit: RestoredListedDeposit): SavedInterestDeposit {
  return {
    assetId: deposit.assetId,
    chainIndex: deposit.chainIndex,
    account: deposit.account,
    blendPool: deposit.blendPool,
    reserve: deposit.reserve,
    underlying: Number(deposit.underlying),
  };
}
