import { Buffer } from "buffer";
import {
  Account,
  Contract,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";

const SETTLED = 1;
const READ_FEE = "100";
const READ_TIMEOUT_SECONDS = 30;

function rpcServer(): rpc.Server {
  return new rpc.Server(getDefaultStellarNetworkConfig().sorobanRpcUrl);
}

export async function latestLedger(): Promise<number> {
  const { sequence } = await rpcServer().getLatestLedger();
  return sequence;
}

export async function isSettledOnChain(
  walletPublicKey: string,
  fillIdHex: string,
): Promise<boolean> {
  const call = new Contract(getRequiredPrivacyPoolContractId()).call(
    "get_swap_status",
    xdr.ScVal.scvBytes(Buffer.from(fillIdHex, "hex")),
  );
  const transaction = new TransactionBuilder(new Account(walletPublicKey, "0"), {
    fee: READ_FEE,
    networkPassphrase: getDefaultStellarNetworkConfig().networkPassphrase,
  })
    .addOperation(call)
    .setTimeout(READ_TIMEOUT_SECONDS)
    .build();
  const result = await rpcServer().simulateTransaction(transaction);
  if (!rpc.Api.isSimulationSuccess(result) || !result.result) {
    throw new Error("swap_status_unavailable");
  }
  return Number(scValToNative(result.result.retval)) === SETTLED;
}
