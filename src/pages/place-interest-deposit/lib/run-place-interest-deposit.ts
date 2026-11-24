import { placementTransaction } from "@arcanetech/privacy-sdk-blend";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import {
  blendAdapterContractId,
  blendRelayAccount,
} from "@/shared/config/blend-placement";
import {
  mapPrivacySdkErrors,
} from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";
import { addInterestDeposit } from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import {
  readInterestDepositRelayClock,
  rejectDirectInterestDepositSubmission,
} from "./interest-deposit-relay";
import {
  contractBytes,
  hexBytes,
  nextPlacementAccount,
} from "./placement-account";
import { rememberInterestDeposit } from "./remember-interest-deposit";
import { fromMinor } from "./placement-amount";
import { openInterestDepositTrustline } from "./open-interest-deposit-trustline";
import { readRecordedUnderlying } from "./read-recorded-underlying";

const SIGNATURE_LEDGER_WINDOW = 100_000;
const KYT_SIGNATURE_BYTES = 64;
const UNRECORDED_SHARES = 0n;

export async function runPlaceInterestDeposit(input: {
  dispatch: AppDispatch;
  walletPublicKey: string;
  senderPrivateAddress: string;
  spendScalarHex: string;
  assetId: string;
  issuer: string;
  amountDisplay: string;
  blendPool: string;
  reserve: string;
}): Promise<{ account: string; chainIndex: number; underlying: bigint; txId: string }> {
  if (input.walletPublicKey.trim().length === 0) {
    throw new Error("Connect a wallet before placing.");
  }
  const blendPool = normalizeSorobanContractId(input.blendPool);
  const reserve = normalizeSorobanContractId(input.reserve);
  const next = await nextPlacementAccount({
    spendScalarHex: input.spendScalarHex,
    blendPool,
    reserve,
  });
  const prepared = await prepareWithdrawal({ ...input, account: next.account });
  const placement = await signPlacement({
    ...input,
    blendPool,
    reserve,
    prepared,
    chainIndex: next.chainIndex,
  });
  const submitted = await submitPlacementRecovering({
    ...input,
    account: next.account,
    chainIndex: next.chainIndex,
    prepared,
    envelope: placement.envelope,
  });
  const underlying = await readRecordedUnderlying({
    sourceAccount: blendRelayAccount(),
    position: next.account,
    blendPool,
    reserve,
  });
  input.dispatch(
    addInterestDeposit({
      assetId: input.assetId,
      chainIndex: next.chainIndex,
      account: next.account,
      blendPool,
      reserve,
      underlying: Number(fromMinor(underlying)),
    }),
  );
  await rememberInterestDeposit({
    chainIndex: next.chainIndex,
    account: next.account,
    blendPool,
    reserve,
  });
  return {
    account: next.account,
    chainIndex: next.chainIndex,
    txId: submitted.txId,
    underlying,
  };
}

async function prepareWithdrawal(input: {
  walletPublicKey: string;
  senderPrivateAddress: string;
  assetId: string;
  amountDisplay: string;
  account: string;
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
    amount: displayAmountToStroops(Number(input.amountDisplay)),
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
  blendPool: string;
  reserve: string;
  amountDisplay: string;
  prepared: StellarPreparedOperation;
  chainIndex: number;
}): Promise<{ envelope: string }> {
  const artifacts = requiredArtifacts(input.prepared);
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const placement = await placementTransaction({
    spendScalar: hexBytes(input.spendScalarHex),
    blendPoolContractId: contractBytes(input.blendPool),
    tokenContractId: contractBytes(input.reserve),
    publicSignals: artifacts.publicHex,
    ciphertext: hexBytes(artifacts.ciphertextHex),
    proof: hexBytes(artifacts.proofHex),
    amount: displayAmountToStroops(Number(input.amountDisplay)),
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
    recordedShares: UNRECORDED_SHARES,
    exchangeRate: UNRECORDED_SHARES,
    chainIndex: input.chainIndex,
  });
  return { envelope: placement.envelope };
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
  blendPool: string;
  reserve: string;
  prepared: StellarPreparedOperation;
  envelope: string;
}): Promise<{ txId: string }> {
  try {
    return await submitPlacement(input);
  } catch (error) {
    if (!isSimulationFailure(error)) {
      throw error;
    }
    await openInterestDepositTrustline({
      spendScalarHex: input.spendScalarHex,
      blendPool: input.blendPool,
      reserve: input.reserve,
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
