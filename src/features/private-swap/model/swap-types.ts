import { z } from "zod";
import type { SwapRole } from "@arcanetech/stellar-privacy-pool-zk-sdk";
import type { CoinData } from "@/entities/coin";

const HEX_32 = /^[0-9a-f]{64}$/u;
const DECIMAL = /^[1-9]\d*$/u;
const CONTRACT = /^C[A-Z2-7]{55}$/u;

export const swapOfferSchema = z
  .object({
    version: z.literal(1),
    networkPassphrase: z.string(),
    poolContract: z.string().regex(CONTRACT),
    sessionId: z.string().regex(DECIMAL),
    salt: z.string().regex(DECIMAL),
    expirationLedger: z.number().int().positive(),
    sellAsset: z.string().regex(CONTRACT),
    sellAmount: z.string().regex(DECIMAL),
    buyAsset: z.string().regex(CONTRACT),
    buyAmount: z.string().regex(DECIMAL),
    ownerCommitment: z.string().regex(DECIMAL),
    sessionPublicKeyHex: z.string().regex(HEX_32),
  })
  .strict();

export const swapAcceptanceSchema = z
  .object({
    version: z.literal(1),
    ownerCommitment: z.string().regex(DECIMAL),
    sessionPublicKeyHex: z.string().regex(HEX_32),
  })
  .strict();

export type SwapOffer = z.infer<typeof swapOfferSchema>;
export type SwapAcceptance = z.infer<typeof swapAcceptanceSchema>;
export type { SwapRole } from "@arcanetech/stellar-privacy-pool-zk-sdk";

export type SwapRecord = {
  id: string;
  keyHex: string;
  role: SwapRole;
  privateAddress: string;
  sessionSecret: string;
  ownerSalt: string;
  spentCommitments: string[];
  receivedNotes: CoinData[];
  applied: boolean;
};

export type SwapStatus =
  | "open"
  | "settling"
  | "settled"
  | "cancelling"
  | "cancelled"
  | "failed";

export type SwapSession = {
  id: string;
  status: SwapStatus;
  offer: string;
  acceptance: string | null;
  fillId: string | null;
  legs: { maker: boolean; taker: boolean };
  transactionHash: string | null;
  reason: string | null;
};
