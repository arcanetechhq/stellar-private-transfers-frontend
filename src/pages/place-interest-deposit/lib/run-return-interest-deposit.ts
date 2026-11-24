import { returnTransaction } from "@arcanetech/privacy-sdk-blend";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { rpc } from "@stellar/stellar-sdk";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import {
  blendAdapterContractId,
  blendRelayAccount,
} from "@/shared/config/blend-placement";
import { prepareSdkDeposit } from "@/shared/lib/privacy-sdk/execute-sdk-deposit";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";
import type { AppDispatch } from "@/store";
import { contractBytes, hexBytes } from "./placement-account";
import { readRecordedUnderlying } from "./read-recorded-underlying";

const SIGNATURE_LEDGER_WINDOW = 100_000;
const KYT_SIGNATURE_BYTES = 64;

export async function runReturnInterestDeposit(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  spendScalarHex: string;
  assetId: string;
  amountDisplay: string;
  privateAddress: string;
  chainIndex: number;
  account: string;
  blendPool: string;
  reserve: string;
}): Promise<{ txId: string; underlying: bigint }> {
  if (input.walletPublicKey.trim().length === 0) {
    throw new Error("Connect a wallet before returning.");
  }
  const blendPool = normalizeSorobanContractId(input.blendPool);
  const reserve = normalizeSorobanContractId(input.reserve);
  const prepared = await prepareReturnDeposit(input);
  const envelope = await signReturn({
    ...input,
    blendPool,
    reserve,
    prepared,
  });
  const submitted = await submitReturn({ ...input, prepared, envelope });
  return {
    txId: submitted.txId,
    underlying: await readRecordedUnderlying({
      sourceAccount: blendRelayAccount(),
      position: input.account,
      blendPool,
      reserve,
    }),
  };
}

async function prepareReturnDeposit(input: {
  walletPublicKey: string;
  privateAddress: string;
  assetId: string;
  amountDisplay: string;
}): Promise<StellarPreparedOperation> {
  const prepared = await prepareSdkDeposit({
    walletPublicKey: input.walletPublicKey,
    privateAddress: input.privateAddress.trim(),
    assetId: input.assetId,
    amountStroops: displayAmountToStroops(Number(input.amountDisplay)),
  });
  return prepared.prepared;
}

async function signReturn(input: {
  spendScalarHex: string;
  blendPool: string;
  reserve: string;
  amountDisplay: string;
  chainIndex: number;
  prepared: StellarPreparedOperation;
}): Promise<string> {
  const artifacts = requiredArtifacts(input.prepared);
  const network = getDefaultStellarNetworkConfig();
  const clock = await relayClock(network.sorobanRpcUrl);
  const signed = await returnTransaction({
    legs: [
      {
        spendScalar: hexBytes(input.spendScalarHex),
        chainIndex: input.chainIndex,
        amount: displayAmountToStroops(Number(input.amountDisplay)),
      },
    ],
    blendPoolContractId: contractBytes(input.blendPool),
    tokenContractId: contractBytes(input.reserve),
    publicSignals: artifacts.publicHex,
    ciphertext: hexBytes(artifacts.ciphertextHex),
    proof: hexBytes(artifacts.proofHex),
    adapterContractId: blendAdapterContractId(),
    blendPool: input.blendPool,
    reserve: input.reserve,
    poolContractId: getRequiredPrivacyPoolContractId(),
    relayAccount: blendRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytSignature: new Uint8Array(KYT_SIGNATURE_BYTES),
    applicationIdHints: artifacts.applicationIdsPlaintext,
  });
  return signed.envelope;
}

function requiredArtifacts(prepared: StellarPreparedOperation): {
  publicHex: string;
  ciphertextHex: string;
  proofHex: string;
  applicationIdsPlaintext: string[];
} {
  const artifacts = prepared.transactArtifacts;
  if (
    !artifacts?.proofHex ||
    !artifacts.publicHex ||
    !artifacts.ciphertextHex ||
    !artifacts.applicationIdsPlaintext
  ) {
    throw new Error("Return proof is missing.");
  }
  return {
    publicHex: artifacts.publicHex,
    ciphertextHex: artifacts.ciphertextHex,
    proofHex: artifacts.proofHex,
    applicationIdsPlaintext: artifacts.applicationIdsPlaintext,
  };
}

async function submitReturn(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  privateAddress: string;
  assetId: string;
  amountDisplay: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    ports: createAppRelayPorts({
      dispatch: input.dispatch,
      submitDirect: rejectDirectSubmission,
    }),
    walletPublicKey: input.walletPublicKey,
    prepared: input.prepared,
    display: {
      kind: "deposit",
      assetId: input.assetId,
      amountDisplay: Number(input.amountDisplay),
      counterparty: input.privateAddress.trim(),
      senderPrivateAddress: input.privateAddress.trim(),
    },
  });
}

function rejectDirectSubmission(): Promise<{ txId: string }> {
  return Promise.reject(
    new Error("Interest Deposit return is submitted by the relay."),
  );
}

async function relayClock(sorobanRpcUrl: string): Promise<{
  ledger: number;
  sourceSequence: string;
}> {
  const server = new rpc.Server(sorobanRpcUrl, {
    allowHttp: sorobanRpcUrl.startsWith("http://"),
  });
  const [latest, account] = await Promise.all([
    server.getLatestLedger(),
    server.getAccount(blendRelayAccount()),
  ]);
  return {
    ledger: latest.sequence,
    sourceSequence: account.sequenceNumber(),
  };
}
