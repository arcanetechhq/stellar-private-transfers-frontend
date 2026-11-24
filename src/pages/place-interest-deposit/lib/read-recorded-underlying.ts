import { underlyingFromShares } from "@arcanetech/privacy-sdk-blend";
import {
  Address,
  Contract,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { blendAdapterContractId } from "@/shared/config/blend-placement";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";

const SIMULATION_FEE = "100";
const SIMULATION_TIMEOUT_SECONDS = 30;

export async function readPositionRecorded(input: {
  sourceAccount: string;
  position: string;
  blendPool: string;
  reserve: string;
}): Promise<boolean> {
  const recorded = await simulateMethod({
    sourceAccount: input.sourceAccount,
    contractId: blendAdapterContractId(),
    method: "recorded",
    args: addressArguments([input.position, input.blendPool, input.reserve]),
  });
  return recorded === true;
}

export async function readPositionShares(input: {
  sourceAccount: string;
  position: string;
  blendPool: string;
  reserve: string;
}): Promise<bigint> {
  return asBigint(
    await simulateMethod({
      sourceAccount: input.sourceAccount,
      contractId: blendAdapterContractId(),
      method: "shares",
      args: addressArguments([input.position, input.blendPool, input.reserve]),
    }),
  );
}

export async function readReserveExchangeRate(input: {
  sourceAccount: string;
  blendPool: string;
  reserve: string;
}): Promise<bigint> {
  const reserveState = await simulateMethod({
    sourceAccount: input.sourceAccount,
    contractId: input.blendPool,
    method: "get_reserve",
    args: addressArguments([input.reserve]),
  });
  return exchangeRate(reserveState);
}

export async function readRecordedUnderlying(input: {
  sourceAccount: string;
  position: string;
  blendPool: string;
  reserve: string;
}): Promise<bigint> {
  const shares = await readPositionShares(input);
  return underlyingFromShares(shares, await readReserveExchangeRate(input));
}

async function simulateMethod(input: {
  sourceAccount: string;
  contractId: string;
  method: string;
  args: xdr.ScVal[];
}): Promise<unknown> {
  const network = getDefaultStellarNetworkConfig();
  const server = new rpc.Server(network.sorobanRpcUrl, {
    allowHttp: network.sorobanRpcUrl.startsWith("http://"),
  });
  return simulateNative({
    server,
    networkPassphrase: network.networkPassphrase,
    sourceAccount: input.sourceAccount,
    contractId: input.contractId,
    method: input.method,
    args: input.args,
  });
}

async function simulateNative(input: {
  server: rpc.Server;
  networkPassphrase: string;
  sourceAccount: string;
  contractId: string;
  method: string;
  args: xdr.ScVal[];
}): Promise<unknown> {
  const account = await input.server.getAccount(input.sourceAccount);
  const operation = new Contract(input.contractId).call(
    input.method,
    ...input.args,
  );
  const built = new TransactionBuilder(account, {
    fee: SIMULATION_FEE,
    networkPassphrase: input.networkPassphrase,
  })
    .addOperation(operation)
    .setTimeout(SIMULATION_TIMEOUT_SECONDS)
    .build();
  const simulated = await input.server.simulateTransaction(built);
  if (rpc.Api.isSimulationError(simulated) || !simulated.result?.retval) {
    throw new Error("Blend placement could not be read back.");
  }
  return scValToNative(simulated.result.retval);
}

function addressArguments(addresses: string[]): xdr.ScVal[] {
  return addresses.map((address) => new Address(address).toScVal());
}

function exchangeRate(value: unknown): bigint {
  if (!isRecord(value) || !isRecord(value.data)) {
    throw new Error("Blend reserve did not return an exchange rate.");
  }
  return asBigint(value.data.b_rate);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asBigint(value: unknown): bigint {
  if (
    typeof value === "bigint" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return BigInt(value);
  }
  throw new Error("Blend placement could not be read back.");
}
