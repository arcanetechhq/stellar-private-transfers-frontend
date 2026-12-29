import {
  depositBatchTransaction,
  depositTransaction,
  type ExitBatchLeg,
} from "@arcanetech/privacy-sdk-xccy";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import {
  contractBytes,
  hexBytes,
  type SavedInterestDeposit,
} from "@/entities/interest-deposit";
import {
  xccyAdapterContractId,
  xccyRelayAccount,
} from "@/shared/config/xccy-placement";
import { mapPrivacySdkErrors } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import {
  resolveSpendAddress,
  type ResolvedSpendAddress,
} from "@/shared/lib/privacy-sdk/resolve-spend-address";
import { runWithSpendKeyOnboarding } from "@/shared/lib/privacy-sdk/spend-key-kyt-onboarding";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import { routePreparedTransact } from "@/shared/lib/protocol-relay";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import { relayPorts, rowDisplay, type ExitContext } from "./exit-context";
import { readInterestDepositRelayClock } from "./interest-deposit-relay";
import { returnDepositIntent } from "./return-deposit-intent";
import { marketIdBytes } from "./spend-scalar-for-xccy";
import { displayFromBaseUnits } from "./token-base-units";

const SIGNATURE_LEDGER_WINDOW = 100_000;
const KYT_SIGNATURE_BYTES = 64;

export async function depositCreditedPayout(input: {
  context: ExitContext;
  amount: bigint;
}): Promise<string> {
  const spend = await resolveExitSpendAddress(input.context);
  const context = { ...input.context, privateAddress: spend.privateAddress };
  return runWithSpendKeyOnboarding(spend.onboarding, async () => {
    const prepared = await prepareDeposit(context, input.amount);
    const envelope = await signDeposit({
      context,
      amount: input.amount,
      prepared,
    });
    const submitted = await routePreparedTransact({
      placementEnvelope: envelope,
      ...onboardingOf(spend),
      ports: relayPorts(context),
      walletPublicKey: context.walletPublicKey,
      prepared,
      display: rowDisplay(context, "deposit"),
    });
    return submitted.txId;
  });
}

export async function depositCreditedBatch(input: {
  context: ExitContext;
  deposits: SavedInterestDeposit[];
  amount: bigint;
}): Promise<string> {
  const spend = await resolveExitSpendAddress(input.context);
  const context = { ...input.context, privateAddress: spend.privateAddress };
  return runWithSpendKeyOnboarding(spend.onboarding, async () => {
    const prepared = await prepareDeposit(context, input.amount);
    const envelope = await signBatchDeposit({
      context,
      deposits: input.deposits,
      amount: input.amount,
      prepared,
    });
    const submitted = await routePreparedTransact({
      placementEnvelope: envelope,
      ...onboardingOf(spend),
      ports: relayPorts(context),
      walletPublicKey: context.walletPublicKey,
      prepared,
      display: {
        kind: "deposit",
        assetId: context.deposit.assetId,
        amountDisplay: Number(
          displayFromBaseUnits({
            baseUnits: input.amount,
            decimals: context.decimals,
          }),
        ),
        counterparty: context.privateAddress.trim(),
        senderPrivateAddress: context.privateAddress.trim(),
      },
    });
    return submitted.txId;
  });
}

function resolveExitSpendAddress(
  context: ExitContext,
): Promise<ResolvedSpendAddress> {
  return resolveSpendAddress({
    owner: context.walletPublicKey,
    spendScalarHex: context.spendScalarHex,
    fallbackPrivateAddress: context.privateAddress,
  });
}

function onboardingOf(spend: ResolvedSpendAddress) {
  return spend.onboarding ? { spendKeyOnboarding: spend.onboarding } : {};
}

async function prepareDeposit(
  context: ExitContext,
  amount: bigint,
): Promise<StellarPreparedOperation> {
  const client = getPrivacySdkClientOrThrow();
  const prepared = await client.deposit(
    returnDepositIntent({
      adapterContractId: xccyAdapterContractId(),
      privateAddress: context.privateAddress.trim(),
      assetId: context.deposit.assetId,
      amountStroops: amount,
    }),
  );
  if (prepared.status === "rejected") {
    throw new Error(mapPrivacySdkErrors(prepared.errors), { cause: prepared.errors });
  }
  return prepared.prepared;
}

async function signDeposit(input: {
  context: ExitContext;
  amount: bigint;
  prepared: StellarPreparedOperation;
}): Promise<string> {
  const artifacts = requiredArtifacts(input.prepared);
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const signed = await depositTransaction({
    spendScalar: hexBytes(input.context.spendScalarHex),
    marketId: marketIdBytes(input.context.marketId),
    tokenContractId: contractBytes(input.context.deposit.reserve),
    chainIndex: input.context.deposit.chainIndex,
    adapterContractId: xccyAdapterContractId(),
    relayAccount: xccyRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    amount: input.amount,
    publicSignals: artifacts.publicHex,
    ciphertext: hexBytes(artifacts.ciphertextHex),
    proof: hexBytes(artifacts.proofHex),
    token: input.context.deposit.reserve,
    poolContractId: getRequiredPrivacyPoolContractId(),
    kytExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytSignature: new Uint8Array(KYT_SIGNATURE_BYTES),
    applicationIdHints: artifacts.applicationIdsPlaintext,
  });
  return signed.envelope;
}

async function signBatchDeposit(input: {
  context: ExitContext;
  deposits: SavedInterestDeposit[];
  amount: bigint;
  prepared: StellarPreparedOperation;
}): Promise<string> {
  const artifacts = requiredArtifacts(input.prepared);
  const network = getDefaultStellarNetworkConfig();
  const clock = await readInterestDepositRelayClock(network.sorobanRpcUrl);
  const signed = await depositBatchTransaction({
    legs: input.deposits.map((deposit) => batchLeg(input.context, deposit)),
    adapterContractId: xccyAdapterContractId(),
    relayAccount: xccyRelayAccount(),
    networkPassphrase: network.networkPassphrase,
    sourceSequence: clock.sourceSequence,
    signatureExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    amount: input.amount,
    publicSignals: artifacts.publicHex,
    ciphertext: hexBytes(artifacts.ciphertextHex),
    proof: hexBytes(artifacts.proofHex),
    token: input.context.deposit.reserve,
    poolContractId: getRequiredPrivacyPoolContractId(),
    kytExpirationLedger: clock.ledger + SIGNATURE_LEDGER_WINDOW,
    kytSignature: new Uint8Array(KYT_SIGNATURE_BYTES),
    applicationIdHints: artifacts.applicationIdsPlaintext,
  });
  return signed.envelope;
}

function batchLeg(
  context: ExitContext,
  deposit: SavedInterestDeposit,
): ExitBatchLeg {
  return {
    spendScalar: hexBytes(context.spendScalarHex),
    marketId: marketIdBytes(deposit.marketId ?? deposit.blendPool),
    tokenContractId: contractBytes(deposit.reserve),
    chainIndex: deposit.chainIndex,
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
    throw new Error("Private-pool deposit proof is missing.");
  }
  return {
    publicHex: artifacts.publicHex,
    ciphertextHex: artifacts.ciphertextHex,
    proofHex: artifacts.proofHex,
    applicationIdsPlaintext: artifacts.applicationIdsPlaintext,
  };
}
