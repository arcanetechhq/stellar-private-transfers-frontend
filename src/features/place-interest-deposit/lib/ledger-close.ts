import { rpc } from "@stellar/stellar-sdk";
import { ledgerCloseSeconds } from "./ledger-close-seconds";

export async function readLedgerCloseSeconds(sorobanRpcUrl: string): Promise<bigint> {
  const server = new rpc.Server(sorobanRpcUrl, {
    allowHttp: sorobanRpcUrl.startsWith("http://"),
  });
  const latest = await server.getLatestLedger();
  return ledgerCloseSeconds(latest.closeTime);
}
