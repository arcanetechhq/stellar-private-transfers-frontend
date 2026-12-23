import { adapterListing } from "@arcanetech/privacy-sdk-xccy";
import {
  Address,
  Contract,
  nativeToScVal,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import { vammCompoundToken, xccyChainBook, type XccyChainReading } from "./xccy-chain-book";
import { xccyVenue } from "./xccy-venue";

const SIMULATION_FEE = "100";
const SIMULATION_TIMEOUT_SECONDS = 30;

export async function readLiveXccyMarket(input: {
  sorobanRpcUrl: string;
  networkPassphrase: string;
  sourceAccount: string;
  adapterContractId: string;
  lockYieldContractId: string;
  token: string;
  marketId: Uint8Array;
  principal: bigint;
  ledgerTime: bigint;
}): Promise<XccyChainReading | undefined> {
  const poolId = poolIdScValue(input.marketId);
  const [approved, feeBuffer, vamm] = await Promise.all([
    simulate({
      ...input,
      contractId: input.lockYieldContractId,
      method: "is_pool_approved",
      args: [poolId],
    }),
    simulate({
      ...input,
      contractId: input.lockYieldContractId,
      method: "calculate_fee",
      args: [poolId, nativeToScVal(input.principal, { type: "i128" })],
    }),
    simulate({
      ...input,
      contractId: input.lockYieldContractId,
      method: "vamm",
      args: [],
    }),
  ]);
  const vammId = contractAddress(vamm);
  const [poolKey, vammState, listing] = await Promise.all([
    simulate({
      ...input,
      contractId: vammId,
      method: "get_pool_key",
      args: [poolId],
    }),
    simulate({
      ...input,
      contractId: vammId,
      method: "get_vamm_state",
      args: [poolId],
    }),
    readAdapterListing(input),
  ]);
  const wrapper = vammCompoundToken(vammState);
  const poolReadable = await wrapperAnswers({
    sorobanRpcUrl: input.sorobanRpcUrl,
    networkPassphrase: input.networkPassphrase,
    sourceAccount: input.sourceAccount,
    contractId: wrapper,
    method: "pool",
  });
  const accountReadable = poolReadable
    ? false
    : await wrapperAnswers({
        sorobanRpcUrl: input.sorobanRpcUrl,
        networkPassphrase: input.networkPassphrase,
        sourceAccount: input.sourceAccount,
        contractId: wrapper,
        method: "get_account_id",
      });
  return xccyChainBook({
    approved,
    feeBuffer,
    poolKey,
    vammState,
    tokenListed: listing.tokenListed,
    marketListed: listing.marketListed,
    ledgerTime: input.ledgerTime,
    venue: xccyVenue({ poolReadable, accountReadable }),
  });
}

async function wrapperAnswers(input: {
  sorobanRpcUrl: string;
  networkPassphrase: string;
  sourceAccount: string;
  contractId: string;
  method: string;
}): Promise<boolean> {
  try {
    await simulate({ ...input, args: [] });
    return true;
  } catch {
    return false;
  }
}

async function readAdapterListing(input: {
  sorobanRpcUrl: string;
  adapterContractId: string;
  token: string;
  marketId: Uint8Array;
}): Promise<{ tokenListed: boolean; marketListed: boolean }> {
  const server = rpcServer(input.sorobanRpcUrl);
  const tokenKey = storageKey({
    contractId: input.adapterContractId,
    variant: "Token",
    field: new Address(input.token).toScVal(),
  });
  const marketKey = storageKey({
    contractId: input.adapterContractId,
    variant: "Market",
    field: xdr.ScVal.scvBytes(Buffer.from(input.marketId)),
  });
  const found = await server.getLedgerEntries(tokenKey, marketKey);
  return adapterListing({
    token: input.token,
    tokenValue: entryValue(found.entries, tokenKey),
    marketValue: entryValue(found.entries, marketKey),
  });
}

function storageKey(input: {
  contractId: string;
  variant: string;
  field: xdr.ScVal;
}): xdr.LedgerKey {
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(input.contractId).toScAddress(),
      key: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(input.variant), input.field]),
      durability: xdr.ContractDataDurability.persistent,
    }),
  );
}

function entryValue(
  entries: readonly { key: xdr.LedgerKey; val: xdr.LedgerEntryData }[],
  key: xdr.LedgerKey,
): xdr.ScVal | undefined {
  const wanted = key.toXdr("base64");
  const found = entries.find((entry) => entry.key.toXdr("base64") === wanted);
  if (!found) {
    return undefined;
  }
  if (found.val.type !== "contractData") {
    return undefined;
  }
  return found.val.contractData.val;
}

async function simulate(input: {
  sorobanRpcUrl: string;
  networkPassphrase: string;
  sourceAccount: string;
  contractId: string;
  method: string;
  args: xdr.ScVal[];
}): Promise<unknown> {
  const server = rpcServer(input.sorobanRpcUrl);
  const account = await server.getAccount(input.sourceAccount);
  const built = new TransactionBuilder(account, {
    fee: SIMULATION_FEE,
    networkPassphrase: input.networkPassphrase,
  })
    .addOperation(
      new Contract(input.contractId).call(input.method, ...input.args),
    )
    .setTimeout(SIMULATION_TIMEOUT_SECONDS)
    .build();
  const simulated = await server.simulateTransaction(built);
  if (rpc.Api.isSimulationError(simulated) || !simulated.result?.retval) {
    throw new Error("xccy market could not be read.");
  }
  return scValToNative(simulated.result.retval);
}

function poolIdScValue(marketId: Uint8Array): xdr.ScVal {
  return xdr.ScVal.scvVec([xdr.ScVal.scvBytes(Buffer.from(marketId))]);
}

function contractAddress(value: unknown): string {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  throw new Error("xccy market could not be read.");
}

function rpcServer(sorobanRpcUrl: string): rpc.Server {
  return new rpc.Server(sorobanRpcUrl, {
    allowHttp: sorobanRpcUrl.startsWith("http://"),
  });
}
