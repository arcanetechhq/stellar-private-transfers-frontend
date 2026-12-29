import { returnTransaction } from "@arcanetech/privacy-sdk-blend";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import { createAppRelayPorts } from "@/features/submit-private-operation";
import {
  blendAdapterContractId,
  blendRelayAccount,
} from "@/shared/config/blend-placement";
import { mapPrivacySdkErrors } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import { resolveSpendAddress } from "@/shared/lib/privacy-sdk/resolve-spend-address";
import { runWithSpendKeyOnboarding } from "@/shared/lib/privacy-sdk/spend-key-kyt-onboarding";
import {
  routePreparedTransact,
  type SpendKeyOnboarding,
} from "@/shared/lib/protocol-relay";
import { displayAmountToStroops } from "@/shared/lib/stellar/stroops";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";
import type { AppDispatch } from "@/store";
import {
  readInterestDepositRelayClock,
  rejectDirectInterestDepositSubmission,
} from "./interest-deposit-relay";
import {
  contractBytes,
  hexBytes,
  readRecordedUnderlying,
} from "@/entities/interest-deposit";
import { returnDepositIntent } from "./return-deposit-intent";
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
  const spend = await resolveSpendAddress({
    owner: input.walletPublicKey,
    spendScalarHex: input.spendScalarHex,
    fallbackPrivateAddress: input.privateAddress,
  });
  const resolved = { ...input, privateAddress: spend.privateAddress };
  const submitted = await runWithSpendKeyOnboarding(
    spend.onboarding,
    async () => {
      const prepared = await prepareReturnDeposit(resolved);
      const envelope = await signReturn({
        ...resolved,
        blendPool,
        reserve,
        prepared,
      });
      return submitReturn({
        ...resolved,
        prepared,
        envelope,
        ...(spend.onboarding ? { onboarding: spend.onboarding } : {}),
      });
    },
  );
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
  privateAddress: string;
  assetId: string;
  amountDisplay: string;
}): Promise<StellarPreparedOperation> {
  const client = getPrivacySdkClientOrThrow();
  const prepared = await client.deposit(
    returnDepositIntent({
      adapterContractId: blendAdapterContractId(),
      privateAddress: input.privateAddress.trim(),
      assetId: input.assetId,
      amountStroops: displayAmountToStroops(Number(input.amountDisplay)),
    }),
  );
  if (prepared.status === "rejected") {
    throw new Error(mapPrivacySdkErrors(prepared.errors), { cause: prepared.errors });
  }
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
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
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
  onboarding?: SpendKeyOnboarding;
}): Promise<{ txId: string }> {
  return routePreparedTransact({
    placementEnvelope: input.envelope,
    ...(input.onboarding ? { spendKeyOnboarding: input.onboarding } : {}),
    ports: createAppRelayPorts({
      dispatch: input.dispatch,
      submitDirect: rejectDirectInterestDepositSubmission,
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
