import {
  nextInterestDeposit,
  placementTransaction,
  readInterestDeposit,
  readInterestDepositRecorded,
} from "@arcanetech/privacy-sdk-xccy";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { Buffer } from "buffer";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import { addInterestDeposit, contractBytes, hexBytes } from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import { mapPrivacySdkErrors } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { xccyAdapterContractId, xccyRelayAccount } from "@/shared/config/xccy-placement";
import {
  readInterestDepositRelayClock,
  rejectDirectInterestDepositSubmission,
} from "./interest-deposit-relay";
import { openXccyInterestDepositTrustline } from "./open-xccy-interest-deposit-trustline";
import { belowDustFloor, tokenBaseUnits } from "./token-base-units";

const SIGNATURE_LEDGER_WINDOW = 100_000;
const KYT_SIGNATURE_BYTES = 64;

export async function runPlaceXccyInterestDeposit(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  issuer: string;
  amountDisplay: string;
  decimals: number;
  token: string;
  marketId: string;
  sqrtPriceLimit: string;
}): Promise<{ account: string; txId: string }> {
  if (input.walletPublicKey.trim().length === 0) {
    throw new Error("Connect a wallet before placing.");
  }
  const units = placedUnits(input);
  const next = await nextDeposit(input);
  const account = next.account;
  const prepared = await prepareWithdrawal({ ...input, account, units });
  const envelope = await signPlacement({
    ...input,
    prepared,
    units,
    chainIndex: next.chainIndex,
  });
  const submitted = await submitPlacementRecovering({
    ...input,
    account,
    chainIndex: next.chainIndex,
    prepared,
    envelope,
  });
  const opened = await readInterestDeposit({
    sorobanRpcUrl: getDefaultStellarNetworkConfig().sorobanRpcUrl,
    networkPassphrase: getDefaultStellarNetworkConfig().networkPassphrase,
    sourceAccount: xccyRelayAccount(),
    adapterContractId: xccyAdapterContractId(),
    position: account,
    marketId: marketIdBytes(input.marketId),
  });
  input.dispatch(
    addInterestDeposit({
      assetId: input.assetId,
      chainIndex: next.chainIndex,
      account,
      blendPool: input.marketId,
      reserve: input.token,
      underlying: Number(input.amountDisplay),
      protocolId: "xccy",
      marketId: input.marketId,
      lockedRate: opened.lockedRate,
      exitTime: opened.exitTime,
      ...(submitted.txId ? { txId: submitted.txId } : {}),
    }),
  );
  return { account, txId: submitted.txId };
}

function placedUnits(input: { amountDisplay: string; decimals: number }): bigint {
  const units = tokenBaseUnits({
    amount: input.amountDisplay,
    decimals: input.decimals,
  });
  if (units === undefined || belowDustFloor(units)) {
    throw new Error("Amount must be at least 1000 base units.");
  }
  return units;
}

async function nextDeposit(input: {
  spendScalarHex: string;
  marketId: string;
  token: string;
}): Promise<{ chainIndex: number; account: string }> {
  const marketId = marketIdBytes(input.marketId);
  const network = getDefaultStellarNetworkConfig();
  return nextInterestDeposit({
    spendScalar: hexBytes(input.spendScalarHex),
    marketId,
    tokenContractId: contractBytes(input.token),
    recorded: (account) =>
      readInterestDepositRecorded({
        sorobanRpcUrl: network.sorobanRpcUrl,
        networkPassphrase: network.networkPassphrase,
        sourceAccount: xccyRelayAccount(),
        adapterContractId: xccyAdapterContractId(),
        position: account,
        marketId,
      }),
  });
}

async function prepareWithdrawal(input: {
  walletPublicKey: string;
  senderPrivateAddress: string;
  assetId: string;
  account: string;
  units: bigint;
}): Promise<StellarPreparedOperation> {
  const privacyClient = getPrivacySdkClientOrThrow();
  await privacyClient.syncPoolMerkleState({
    poolContractId: getRequiredPrivacyPoolContractId(),
    walletPublicKey: input.walletPublicKey,
  });
  const operation = await privacyClient.withdraw({
    from: input.senderPrivateAddress.trim(),
    to: input.account,
    asset: input.assetId,
    amount: input.units,
    disclosure: {
      senderAddress: "private",
      recipientAddress: "public",
      assetAddress: "public",
      amount: "public",
    },
  });
  if (operation.status === "rejected") {
    throw new Error(mapPrivacySdkErrors(operation.errors));
  }
  return operation.prepared;
}

async function signPlacement(input: {
  spendScalarHex: string;
  token: string;
  marketId: string;
  sqrtPriceLimit: string;
  prepared: StellarPreparedOperation;
  units: bigint;
  chainIndex: number;
}): Promise<string> {
  const artifacts = requiredArtifacts(input.prepared);
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const placement = await placementTransaction({
    spendScalar: hexBytes(input.spendScalarHex),
    marketId: marketIdBytes(input.marketId),
    tokenContractId: contractBytes(input.token),
    publicSignals: artifacts.publicHex,
    ciphertext: hexBytes(artifacts.ciphertextHex),
    proof: hexBytes(artifacts.proofHex),
    amount: input.units,
    sqrtPriceLimit: BigInt(input.sqrtPriceLimit),
    adapterContractId: xccyAdapterContractId(),
    token: input.token,
    poolContractId: getRequiredPrivacyPoolContractId(),
    relayAccount: xccyRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytSignature: new Uint8Array(KYT_SIGNATURE_BYTES),
    applicationIdHints: artifacts.applicationIdsPlaintext,
    chainIndex: input.chainIndex,
  });
  return placement.envelope;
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
    throw new Error("Placement proof is missing.");
  }
  return {
    publicHex: artifacts.publicHex,
    ciphertextHex: artifacts.ciphertextHex,
    proofHex: artifacts.proofHex,
    applicationIdsPlaintext: artifacts.applicationIdsPlaintext,
  };
}

async function submitPlacementRecovering(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  issuer: string;
  amountDisplay: string;
  account: string;
  chainIndex: number;
  token: string;
  marketId: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  try {
    return await submitPlacement(input);
  } catch (error) {
    if (!isSimulationFailure(error)) {
      throw error;
    }
    await openXccyInterestDepositTrustline({
      spendScalarHex: input.spendScalarHex,
      marketId: input.marketId,
      token: input.token,
      chainIndex: input.chainIndex,
      assetCode: input.assetId,
      issuer: input.issuer,
    });
    return submitPlacement(input);
  }
}

function isSimulationFailure(error: unknown): boolean {
  return error instanceof Error && error.message.includes("simulation_failed");
}

async function submitPlacement(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  assetId: string;
  amountDisplay: string;
  account: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    ports: createAppRelayPorts({
      dispatch: input.dispatch,
      submitDirect: rejectDirectInterestDepositSubmission,
    }),
    walletPublicKey: input.walletPublicKey,
    prepared: input.prepared,
    display: {
      kind: "withdraw",
      assetId: input.assetId,
      amountDisplay: Number(input.amountDisplay),
      counterparty: input.account,
      senderPrivateAddress: input.senderPrivateAddress.trim(),
    },
  });
}

function marketIdBytes(marketId: string): Uint8Array {
  return Uint8Array.from(Buffer.from(marketId.replace(/^0x/iu, ""), "hex"));
}
