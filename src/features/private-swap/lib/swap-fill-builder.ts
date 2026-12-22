import { Buffer } from "buffer";
import { Keypair } from "@stellar/stellar-sdk";
import {
  commitSwapFill,
  decodeStealthAddress,
  swapOwnerCommitment,
  type SwapFill,
  type SwapRole,
} from "@arcanetech/stellar-privacy-pool-zk-sdk";
import {
  getDefaultStellarNetworkConfig,
  getRequiredPrivacyPoolContractId,
} from "@/shared/stellar/stellar-network-environment";
import type { SwapAcceptance, SwapOffer } from "../model/swap-types";
import type { SwapOrderBody } from "./swap-api";

const HEX_RADIX = 16;
const FIELD_HEX_LENGTH = 64;

export function fieldHex(value: bigint): string {
  return value.toString(HEX_RADIX).padStart(FIELD_HEX_LENGTH, "0");
}

export function sessionPublicKeyHex(sessionSecret: string): string {
  return Buffer.from(
    Keypair.fromSecret(sessionSecret).rawPublicKey(),
  ).toString("hex");
}

export function swapNetwork(): {
  networkPassphrase: string;
  poolContract: string;
} {
  return {
    networkPassphrase: getDefaultStellarNetworkConfig().networkPassphrase,
    poolContract: getRequiredPrivacyPoolContractId(),
  };
}

export async function ownerCommitment(input: {
  privateAddress: string;
  sessionId: string;
  role: SwapRole;
  ownerSalt: string;
}): Promise<string> {
  const point = decodeStealthAddress(input.privateAddress);
  const commitment = await swapOwnerCommitment(
    { ...swapNetwork(), sessionId: BigInt(input.sessionId) },
    { ["x"]: BigInt(`0x${point.x}`), ["y"]: BigInt(`0x${point.y}`) },
    input.role,
    BigInt(input.ownerSalt),
  );
  return commitment.toString();
}

export function buildFill(
  offer: SwapOffer,
  acceptance: SwapAcceptance,
): SwapFill {
  return {
    ...swapNetwork(),
    sessionId: BigInt(offer.sessionId),
    salt: BigInt(offer.salt),
    expirationLedger: offer.expirationLedger,
    maker: {
      ownerCommitment: BigInt(offer.ownerCommitment),
      sellAsset: offer.sellAsset,
      sellAmount: BigInt(offer.sellAmount),
      sessionPublicKeyHex: offer.sessionPublicKeyHex,
      disclosesIdentity: false,
    },
    taker: {
      ownerCommitment: BigInt(acceptance.ownerCommitment),
      sellAsset: offer.buyAsset,
      sellAmount: BigInt(offer.buyAmount),
      sessionPublicKeyHex: acceptance.sessionPublicKeyHex,
      disclosesIdentity: false,
    },
  };
}

export async function buildOrder(
  fill: SwapFill,
): Promise<{ fillId: bigint; order: SwapOrderBody }> {
  const committed = await commitSwapFill(fill);
  return {
    fillId: committed.fillId,
    order: {
      expires: fill.expirationLedger,
      disclosure: Number(committed.disclosurePolicy),
      terms: fieldHex(committed.termsCommitment),
      makerKey: fill.maker.sessionPublicKeyHex,
      takerKey: fill.taker.sessionPublicKeyHex,
    },
  };
}
