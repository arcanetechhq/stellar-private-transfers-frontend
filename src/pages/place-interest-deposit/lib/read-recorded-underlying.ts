import {
  readInterestDepositUnderlying,
  readPositionRecorded as readAdapterRecorded,
  readPositionShares as readAdapterShares,
  readReserveExchangeRate as readAdapterExchangeRate,
} from "@arcanetech/privacy-sdk-blend";
import { blendAdapterContractId } from "@/shared/config/blend-placement";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";

type PositionRead = {
  sourceAccount: string;
  position: string;
  blendPool: string;
  reserve: string;
};

export async function readPositionRecorded(input: PositionRead): Promise<boolean> {
  return readAdapterRecorded(chainRead(input));
}

export async function readPositionShares(input: PositionRead): Promise<bigint> {
  return readAdapterShares(chainRead(input));
}

export async function readReserveExchangeRate(input: {
  sourceAccount: string;
  blendPool: string;
  reserve: string;
}): Promise<bigint> {
  const network = getDefaultStellarNetworkConfig();
  return readAdapterExchangeRate({
    sorobanRpcUrl: network.sorobanRpcUrl,
    networkPassphrase: network.networkPassphrase,
    sourceAccount: input.sourceAccount,
    blendPool: input.blendPool,
    reserve: input.reserve,
  });
}

export async function readRecordedUnderlying(input: PositionRead): Promise<bigint> {
  return readInterestDepositUnderlying(chainRead(input));
}

function chainRead(input: PositionRead) {
  const network = getDefaultStellarNetworkConfig();
  return {
    sorobanRpcUrl: network.sorobanRpcUrl,
    networkPassphrase: network.networkPassphrase,
    sourceAccount: input.sourceAccount,
    adapterContractId: blendAdapterContractId(),
    position: input.position,
    blendPool: input.blendPool,
    reserve: input.reserve,
  };
}
