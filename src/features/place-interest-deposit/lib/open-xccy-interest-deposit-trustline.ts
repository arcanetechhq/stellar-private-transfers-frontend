import { deriveInterestDepositSeed } from "@arcanetech/privacy-sdk-xccy";
import {
  Account,
  Asset,
  Keypair,
  Operation,
  rpc,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import { contractBytes, hexBytes } from "@/entities/interest-deposit";
import { getDefaultStellarNetworkConfig } from "@/shared/stellar/stellar-network-environment";

const TRUSTLINE_FEE = "100";
const TRUSTLINE_TIMEOUT_SECONDS = 180;
const ACCOUNT_POLL_ATTEMPTS = 20;
const ACCOUNT_POLL_DELAY_MS = 1000;

export async function openXccyInterestDepositTrustline(input: {
  spendScalarHex: string;
  marketId: string;
  token: string;
  chainIndex: number;
  assetCode: string;
  issuer: string;
}): Promise<void> {
  const issuer = input.issuer.trim();
  if (issuer.length === 0) {
    throw new Error("Interest Deposit asset issuer is missing");
  }
  const network = getDefaultStellarNetworkConfig();
  const seed = await deriveInterestDepositSeed({
    spendScalar: hexBytes(input.spendScalarHex),
    marketId: marketIdBytes(input.marketId),
    tokenContractId: contractBytes(input.token),
    chainIndex: input.chainIndex,
  });
  const keypair = Keypair.fromRawEd25519Seed(Buffer.from(seed));
  const server = new rpc.Server(network.sorobanRpcUrl, {
    allowHttp: network.sorobanRpcUrl.startsWith("http://"),
  });
  const account = await loadCreatedAccount(server, keypair.publicKey());
  await submitTrustline({
    server,
    keypair,
    account,
    assetCode: input.assetCode,
    issuer,
    networkPassphrase: network.networkPassphrase,
  });
}

function marketIdBytes(marketId: string): Uint8Array {
  return Uint8Array.from(Buffer.from(marketId.replace(/^0x/iu, ""), "hex"));
}

async function loadCreatedAccount(
  server: rpc.Server,
  publicKey: string,
): Promise<Account> {
  for (let attempt = 0; attempt < ACCOUNT_POLL_ATTEMPTS; attempt += 1) {
    try {
      return await server.getAccount(publicKey);
    } catch (error) {
      if (!isMissingAccount(error) || attempt + 1 === ACCOUNT_POLL_ATTEMPTS) {
        throw error;
      }
      await delay(ACCOUNT_POLL_DELAY_MS);
    }
  }
  throw new Error("Interest Deposit account was not found");
}

async function submitTrustline(input: {
  server: rpc.Server;
  keypair: Keypair;
  account: Account;
  assetCode: string;
  issuer: string;
  networkPassphrase: string;
}): Promise<void> {
  const transaction = new TransactionBuilder(input.account, {
    fee: TRUSTLINE_FEE,
    networkPassphrase: input.networkPassphrase,
  })
    .addOperation(
      Operation.changeTrust({
        asset: new Asset(input.assetCode.toUpperCase(), input.issuer),
      }),
    )
    .setTimeout(TRUSTLINE_TIMEOUT_SECONDS)
    .build();
  transaction.sign(input.keypair);
  const sent = await input.server.sendTransaction(transaction);
  if (sent.status !== "PENDING" && sent.status !== "DUPLICATE") {
    throw new Error(
      `Interest Deposit trustline was not created: ${sent.status}`,
    );
  }
  await waitForTrustline(input.server, sent.hash);
}

async function waitForTrustline(server: rpc.Server, hash: string): Promise<void> {
  for (let attempt = 0; attempt < ACCOUNT_POLL_ATTEMPTS; attempt += 1) {
    const status = await server.getTransaction(hash);
    if (status.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return;
    }
    if (status.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error("Interest Deposit trustline failed");
    }
    await delay(ACCOUNT_POLL_DELAY_MS);
  }
  throw new Error("Interest Deposit trustline timed out");
}

function isMissingAccount(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "NotFoundError" || /not found/i.test(error.message))
  );
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
