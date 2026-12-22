import { Buffer } from "buffer";
import { Keypair } from "@stellar/stellar-sdk";
import {
  randomSwapSalt,
  randomSwapSessionId,
  swapCancelMessage,
  swapConsentMessage,
} from "@arcanetech/stellar-privacy-pool-zk-sdk";
import {
  normalizeCommitmentHex,
  pickPrivateSpendCoins,
  type CoinWithMetadata,
} from "@/entities/coin";
import type {
  SwapAcceptance,
  SwapOffer,
  SwapRecord,
  SwapRole,
  SwapSession,
} from "../model/swap-types";
import { proveLeg } from "./prove-leg";
import { sealMessage } from "./sealed-message";
import { swapApi } from "./swap-api";
import { latestLedger } from "./swap-chain";
import {
  buildFill,
  buildOrder,
  fieldHex,
  ownerCommitment,
  sessionPublicKeyHex,
  swapNetwork,
} from "./swap-fill-builder";
import { saveSwapRecord } from "./swap-records";

const SESSION_ID_BYTES = 16;
const KEY_BYTES = 32;
const OFFER_TTL_LEDGERS = 720;
const MIN_REMAINING_LEDGERS = 24;

export type SwapParty = {
  walletPublicKey: string;
  privateAddress: string;
  coins: CoinWithMetadata[];
};

export type SwapAsset = { assetId: string; contract: string };

export type SwapTerms = {
  sell: SwapAsset;
  sellAmount: bigint;
  buy: SwapAsset;
  buyAmount: bigint;
};

function hex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("hex");
}

function randomHex(length: number): string {
  return hex(crypto.getRandomValues(new Uint8Array(length)));
}

export function pickSwapNotes(input: {
  party: SwapParty;
  assetId: string;
  amount: bigint;
}): CoinWithMetadata[] {
  return pickPrivateSpendCoins({
    finalizedCoins: input.party.coins.filter(
      (coin) =>
        coin.status === "finalized" &&
        coin.assetId === input.assetId &&
        coin.privateAddress === input.party.privateAddress,
    ),
    spendStroops: input.amount,
    insufficientBalanceMessage: "insufficient_balance",
  });
}

function newRecord(input: {
  id: string;
  keyHex: string;
  role: SwapRole;
  privateAddress: string;
}): SwapRecord {
  return {
    ...input,
    sessionSecret: Keypair.random().secret(),
    ownerSalt: randomSwapSalt().toString(),
    spentCommitments: [],
    receivedNotes: [],
    applied: false,
  };
}

export async function createSwap(
  party: SwapParty,
  terms: SwapTerms,
): Promise<SwapRecord> {
  pickSwapNotes({
    party,
    assetId: terms.sell.assetId,
    amount: terms.sellAmount,
  });
  const record = newRecord({
    id: randomHex(SESSION_ID_BYTES),
    keyHex: randomHex(KEY_BYTES),
    role: "maker",
    privateAddress: party.privateAddress,
  });
  const sessionId = randomSwapSessionId().toString();
  const offer: SwapOffer = {
    version: 1,
    ...swapNetwork(),
    sessionId,
    salt: randomSwapSalt().toString(),
    expirationLedger: (await latestLedger()) + OFFER_TTL_LEDGERS,
    sellAsset: terms.sell.contract,
    sellAmount: terms.sellAmount.toString(),
    buyAsset: terms.buy.contract,
    buyAmount: terms.buyAmount.toString(),
    ownerCommitment: await ownerCommitment({ ...record, sessionId }),
    sessionPublicKeyHex: sessionPublicKeyHex(record.sessionSecret),
  };
  saveSwapRecord(party.walletPublicKey, record);
  await swapApi.create({
    id: record.id,
    offer: await sealMessage(
      { keyHex: record.keyHex, swapId: record.id, kind: "offer" },
      offer,
    ),
  });
  return record;
}

export type AgreedSwap = {
  offer: SwapOffer;
  acceptance: SwapAcceptance;
};

export async function requireLiveOffer(offer: SwapOffer): Promise<void> {
  const network = swapNetwork();
  if (
    offer.networkPassphrase !== network.networkPassphrase ||
    offer.poolContract !== network.poolContract
  ) {
    throw new Error("wrong_network");
  }
  if (offer.expirationLedger < (await latestLedger()) + MIN_REMAINING_LEDGERS) {
    throw new Error("offer_expired");
  }
}

export async function acceptSwap(
  party: SwapParty,
  input: { id: string; keyHex: string; offer: SwapOffer },
): Promise<{ record: SwapRecord; agreed: AgreedSwap }> {
  const { id, keyHex, offer } = input;
  await requireLiveOffer(offer);
  const record = newRecord({
    id,
    keyHex,
    role: "taker",
    privateAddress: party.privateAddress,
  });
  const acceptance: SwapAcceptance = {
    version: 1,
    ownerCommitment: await ownerCommitment({
      ...record,
      sessionId: offer.sessionId,
    }),
    sessionPublicKeyHex: sessionPublicKeyHex(record.sessionSecret),
  };
  saveSwapRecord(party.walletPublicKey, record);
  await swapApi.accept(
    id,
    await sealMessage({ keyHex, swapId: id, kind: "acceptance" }, acceptance),
  );
  return { record, agreed: { offer, acceptance } };
}

export function acceptedByMe(
  record: SwapRecord,
  acceptance: SwapAcceptance | undefined,
): boolean {
  return (
    acceptance?.sessionPublicKeyHex === sessionPublicKeyHex(record.sessionSecret)
  );
}

export async function submitOwnLeg(input: {
  party: SwapParty;
  record: SwapRecord;
  agreed: AgreedSwap;
  assetId: string;
  scalarHex: string;
}): Promise<SwapSession> {
  const { party, record, agreed } = input;
  await requireLiveOffer(agreed.offer);
  const fill = buildFill(agreed.offer, agreed.acceptance);
  const { fillId, order } = await buildOrder(fill);
  const notes = pickSwapNotes({
    party,
    assetId: input.assetId,
    amount: fill[record.role].sellAmount,
  });
  const { leg, receivedNotes } = await proveLeg({
    fill,
    role: record.role,
    ownerSalt: record.ownerSalt,
    notes,
    scalarHex: input.scalarHex,
    privateAddress: party.privateAddress,
    walletPublicKey: party.walletPublicKey,
  });
  const consent = Keypair.fromSecret(record.sessionSecret).sign(
    swapConsentMessage(fill, fillId, record.role, leg),
  );
  saveSwapRecord(party.walletPublicKey, {
    ...record,
    receivedNotes,
    spentCommitments: notes.map(
      (note) => normalizeCommitmentHex(note.commitmentHex) ?? "",
    ),
  });
  return swapApi.submitLeg(record.id, {
    role: record.role,
    fillId: fieldHex(fillId),
    order,
    leg: {
      proof: hex(leg.proof),
      signals: hex(leg.signals),
      ciphertext: hex(leg.ciphertext),
      consent: hex(consent),
    },
  });
}

export async function cancelSwap(
  record: SwapRecord,
  fillIdHex: string | null,
): Promise<SwapSession> {
  if (!fillIdHex) {
    return swapApi.cancel(record.id);
  }
  const signature = Keypair.fromSecret(record.sessionSecret).sign(
    swapCancelMessage(swapNetwork(), BigInt(`0x${fillIdHex}`)),
  );
  return swapApi.cancel(record.id, {
    role: record.role,
    signature: Buffer.from(signature).toString("hex"),
  });
}
