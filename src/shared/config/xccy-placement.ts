import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";

export type XccyMarketOffer = {
  assetId: string;
  token: string;
  marketId: string;
  name: string;
  termStart: number;
  closingStart: number;
  tokenListed: boolean;
  marketListed: boolean;
  approved: boolean;
  feeBuffer: string;
  quote: string;
};

export function xccyAdapterContractId(): string {
  return normalizeSorobanContractId(readRequired(readAdapter()));
}

export function xccyRelayAccount(): string {
  return readRequired(import.meta.env.VITE_RELAYER_PUBLIC_KEY as string | undefined);
}

export function xccyMarkets(): XccyMarketOffer[] {
  const parsed = readEnvironmentJson(
    import.meta.env.VITE_XCCY_MARKETS as string | undefined,
  );
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(isXccyMarket);
}

function isXccyMarket(value: unknown): value is XccyMarketOffer {
  if (!isRecord(value)) {
    return false;
  }
  return hasIdentity(value) && hasWindow(value) && hasListing(value);
}

function hasIdentity(value: Record<string, unknown>): boolean {
  return (
    typeof value.assetId === "string" &&
    typeof value.token === "string" &&
    typeof value.marketId === "string" &&
    typeof value.name === "string" &&
    typeof value.feeBuffer === "string" &&
    typeof value.quote === "string"
  );
}

function hasWindow(value: Record<string, unknown>): boolean {
  return typeof value.termStart === "number" && typeof value.closingStart === "number";
}

function hasListing(value: Record<string, unknown>): boolean {
  return (
    typeof value.tokenListed === "boolean" &&
    typeof value.marketListed === "boolean" &&
    typeof value.approved === "boolean"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readAdapter(): string | undefined {
  return import.meta.env.VITE_XCCY_ADAPTER as string | undefined;
}

function readRequired(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    throw new Error("xccy placement is not configured.");
  }
  return trimmed;
}

function readEnvironmentJson(raw: string | undefined): unknown {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return undefined;
  }
}
