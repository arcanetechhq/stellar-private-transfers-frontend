import {
  nextInterestDeposit,
  placementTransaction,
  readInterestDeposit,
  readInterestDepositRecorded,
} from "@arcanetech/privacy-sdk-xccy";
import type { StellarPreparedOperation } from "@arcanetech/privacy-sdk-stellar";
import {
  addInterestDeposit,
  contractBytes,
  hexBytes,
} from "@/entities/interest-deposit";
import type { AppDispatch } from "@/store";
import { mapPrivacySdkErrors } from "@/shared/lib/privacy-sdk/map-privacy-sdk-errors";
import { getPrivacySdkClientOrThrow } from "@/shared/lib/privacy-sdk/transact-context";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import {
  xccyAdapterContractId,
  xccyRelayAccount,
} from "@/shared/config/xccy-placement";
import { readInterestDepositRelayClock } from "./interest-deposit-relay";
import { marketIdBytes } from "./spend-scalar-for-xccy";
import { submitXccyPlacement } from "./submit-xccy-placement";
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
  const prepared = await prepareWithdrawal({
    ...input,
    account: next.account,
    units,
  });
  const signed = await signPlacement({
    ...input,
    prepared,
    units,
    chainIndex: next.chainIndex,
  });
  const submitted = await submitXccyPlacement({
    ...input,
    account: next.account,
    chainIndex: next.chainIndex,
    prepared,
    envelope: signed.envelope,
    setup: signed.setup,
  });
  const opened = await readInterestDeposit({
    sorobanRpcUrl: getDefaultStellarNetworkConfig().sorobanRpcUrl,
    networkPassphrase: getDefaultStellarNetworkConfig().networkPassphrase,
    sourceAccount: xccyRelayAccount(),
    adapterContractId: xccyAdapterContractId(),
    position: next.account,
    marketId: marketIdBytes(input.marketId),
  });
  input.dispatch(
    addInterestDeposit({
      assetId: input.assetId,
      chainIndex: next.chainIndex,
      account: next.account,
      reserve: input.token,
      underlying: Number(input.amountDisplay),
      protocolId: "xccy",
      marketId: input.marketId,
      lockedRate: opened.lockedRate,
      exitTime: opened.exitTime,
      ...(submitted.txId ? { txId: submitted.txId } : {}),
    }),
  );
  return { account: next.account, txId: submitted.txId };
}

function placedUnits(input: {
  amountDisplay: string;
  decimals: number;
}): bigint {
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
    throw new Error(mapPrivacySdkErrors(operation.errors), { cause: operation.errors });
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
  assetId: string;
  issuer: string;
}): Promise<{ envelope: string; setup: string }> {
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
