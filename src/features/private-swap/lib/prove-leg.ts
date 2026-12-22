import {
  decodeStealthAddress,
  decryptOutputNoteEvent,
  PrivacyPoolSDK,
  scalarHexToFrDecimal,
  SWAP_LEG_NONCE,
  SWAP_LEG_ZK_CIRCUITS,
  withdrawObjectFromMerkleWitness,
  type SwapFill,
  type SwapLegPackage,
  type SwapRole,
} from "@arcanetech/stellar-privacy-pool-zk-sdk";
import { fetchAndMergeMerkleState } from "@arcanetech/privacy-sdk-stellar/transact";
import { Buffer } from "buffer";
import type { CoinData, CoinWithMetadata } from "@/entities/coin";
import { loadSdkWasm } from "./load-sdk-wasm";
import { getPrivacyTransactEnvironment } from "@/shared/lib/privacy-sdk/transact-context";
import { readPoolApplicationIdFromEnvironment } from "@/shared/lib/privacy-sdk/build-transact-environment";
import { readClientEnvironment } from "@/shared/lib/privacy-sdk/read-client-environment";

const COUNT_BYTES = 4;
const FIELD_BYTES = 32;
const AUDIT_CIPHERTEXT_FIELDS = 52;
const NOTE_CIPHERTEXT_FIELDS = 7;
const COMMITMENTS_AT = 2;
const OUTPUT_KEYS_AT = 4;
const OUTPUT_TAGS_AT = 14;
const OUTPUT_SLOTS = [0, 1];

let swapSdk: Promise<PrivacyPoolSDK> | undefined;

async function loadSwapSdk(): Promise<PrivacyPoolSDK> {
  const zkArtifactBaseUrl = readClientEnvironment("VITE_ZK_ARTIFACT_BASE_URL");
  return PrivacyPoolSDK.init({
    wasmBinary: await loadSdkWasm(),
    zkCircuits: SWAP_LEG_ZK_CIRCUITS,
    zkConfigNonce: SWAP_LEG_NONCE,
    ...(zkArtifactBaseUrl ? { zkArtifactBaseUrl } : {}),
  });
}

function packedFields(bytes: Uint8Array): string[] {
  const buffer = Buffer.from(bytes);
  return Array.from({ length: buffer.readUInt32BE(0) }, (_field, index) => {
    const start = COUNT_BYTES + FIELD_BYTES * index;
    return buffer.subarray(start, start + FIELD_BYTES).toString("hex");
  });
}

async function openOwnNotes(
  leg: SwapLegPackage,
  scalarHex: string,
): Promise<CoinData[]> {
  const signals = packedFields(leg.signals);
  const ciphertext = packedFields(leg.ciphertext);
  const notes = await Promise.all(
    OUTPUT_SLOTS.map((slot) => {
      const start = AUDIT_CIPHERTEXT_FIELDS + NOTE_CIPHERTEXT_FIELDS * slot;
      return decryptOutputNoteEvent({
        recipientScalarHex: scalarHex,
        commitmentHashHex: signals[COMMITMENTS_AT + slot],
        createdEphemeralKey: [
          signals[OUTPUT_KEYS_AT + 2 * slot],
          signals[OUTPUT_KEYS_AT + 2 * slot + 1],
        ],
        ciphertext: ciphertext.slice(start, start + NOTE_CIPHERTEXT_FIELDS),
        tag: signals[OUTPUT_TAGS_AT + slot],
      });
    }),
  );
  return notes
    .filter((note) => note.value !== "0")
    .map((note) => ({
      value: note.value,
      nullifier: note.nullifier,
      secret: note.secret,
      commitment: BigInt(`0x${note.commitmentHex}`).toString(),
      asset_hi: note.assetHi,
      asset_lo: note.assetLo,
      application_id: note.applicationId,
    }));
}

export async function proveLeg(input: {
  fill: SwapFill;
  role: SwapRole;
  ownerSalt: string;
  notes: CoinWithMetadata[];
  scalarHex: string;
  privateAddress: string;
  walletPublicKey: string;
}): Promise<{ leg: SwapLegPackage; receivedNotes: CoinData[] }> {
  swapSdk ??= loadSwapSdk();
  const sdk = await swapSdk;
  const environment = getPrivacyTransactEnvironment();
  if (!environment.auditPublicKey) {
    throw new Error("Audit public key is not configured");
  }
  const { commitments } = await fetchAndMergeMerkleState({
    poolContractId: input.fill.poolContract,
    walletPublicKey: input.walletPublicKey,
    transactEnvironment: environment,
  });
  const privKeyScalar = scalarHexToFrDecimal(input.scalarHex);
  const applicationId = readPoolApplicationIdFromEnvironment();
  const owner = decodeStealthAddress(input.privateAddress);
  const witnesses = input.notes.map((note) =>
    sdk.buildWithdrawMerkleWitness(note.coin, { commitments }),
  );
  const { leg } = await sdk.proveSwapLeg({
    fill: input.fill,
    role: input.role,
    ownerSalt: BigInt(input.ownerSalt),
    privKeyScalar,
    notes: witnesses.map((witness) =>
      withdrawObjectFromMerkleWitness(
        witness,
        owner,
        applicationId,
        privKeyScalar,
      ),
    ),
    stateRoot: witnesses[0].stateRoot,
    applicationId,
    noteAuditPublicKey: environment.auditPublicKey,
  });
  return { leg, receivedNotes: await openOwnNotes(leg, input.scalarHex) };
}
