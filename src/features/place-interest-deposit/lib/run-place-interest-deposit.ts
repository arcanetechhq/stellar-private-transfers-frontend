import { placementTransaction } from "@arcanetech/privacy-sdk-blend";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import {
  blendAdapterContractId,
  blendRelayAccount,
} from "@/shared/config/blend-placement";
import { mapPrivacySdkErrors } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";
import {
  addInterestDeposit,
  contractBytes,
  fromMinor,
  hexBytes,
  nextPlacementAccount,
  readRecordedUnderlying,
  rememberInterestDeposit,
} from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import {
  readInterestDepositRelayClock,
  rejectDirectInterestDepositSubmission,
} from "./interest-deposit-relay";

const SIGNATURE_LEDGER_WINDOW = 100_000;
const KYT_SIGNATURE_BYTES = 64;
const UNRECORDED_SHARES = 0n;
const PLACEMENT_ATTEMPTS = 3;
const PLACEMENT_RETRY_DELAY_MS = 2000;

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
}): Promise<{
  account: string;
  chainIndex: number;
  underlying: bigint;
  txId: string;
}> {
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
  const submitted = await signAndSubmitPlacement({
    ...input,
    blendPool,
    reserve,
    prepared,
    account: next.account,
    chainIndex: next.chainIndex,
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
      ...(submitted.txId ? { txId: submitted.txId } : {}),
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
    throw new Error(mapPrivacySdkErrors(operation.errors), { cause: operation.errors });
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
  assetId: string;
  issuer: string;
}): Promise<{ envelope: string; setup: string }> {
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
    ...trustlineFor(input),
  });
  return { envelope: placement.envelope, setup: placement.setup };
}

function trustlineFor(input: {
  assetId: string;
  issuer: string;
}):
  | { trustline: { assetCode: string; issuer: string } }
  | Record<string, never> {
  const issuer = input.issuer.trim();
  if (issuer.length === 0) {
    return {};
  }
  return {
    trustline: {
      assetCode: input.assetId.toUpperCase(),
      issuer,
    },
  };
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

async function signAndSubmitPlacement(input: {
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
}): Promise<{ txId: string }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= PLACEMENT_ATTEMPTS; attempt += 1) {
    const placement = await signPlacement(input);
    try {
      return await submitPlacement({
        ...input,
        envelope: placement.envelope,
        setup: placement.setup,
      });
    } catch (error) {
      if (!isSimulationFailure(error)) {
        throw error;
      }
      lastError = error;
      if (attempt < PLACEMENT_ATTEMPTS) {
        await delay(PLACEMENT_RETRY_DELAY_MS);
      }
    }
  }
  throw new Error(
    `Blend deposit failed after ${PLACEMENT_ATTEMPTS} attempts: the relayer could not simulate the placement into position account ${input.account}. Check the relayer balance and Blend pool state, then try again.`,
    { cause: lastError },
  );
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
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
  setup: string;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    placementSetup: input.setup,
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
