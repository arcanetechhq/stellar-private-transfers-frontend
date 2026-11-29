import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";

export type XccyMarketIdentity = {
  assetId: string;
  token: string;
  marketId: string;
  name: string;
};

export function xccyAdapterContractId(): string {
  return normalizeSorobanContractId(readRequired(adapterEnvironment()));
}

export function xccyLockYieldContractId(): string {
  return normalizeSorobanContractId(readRequired(lockYieldEnvironment()));
}

export function xccyRelayAccount(): string {
  return readRequired(import.meta.env.VITE_RELAYER_PUBLIC_KEY as string | undefined);
}

export function xccyMarkets(): XccyMarketIdentity[] {
  const parsed = readEnvironmentJson(import.meta.env.VITE_XCCY_MARKETS as string | undefined);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(isXccyMarket);
}

function isXccyMarket(value: unknown): value is XccyMarketIdentity {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.assetId === "string" &&
    typeof value.token === "string" &&
    typeof value.marketId === "string" &&
    typeof value.name === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function adapterEnvironment(): string | undefined {
  return import.meta.env.VITE_XCCY_ADAPTER as string | undefined;
}

function lockYieldEnvironment(): string | undefined {
  return import.meta.env.VITE_XCCY_LOCK_YIELD as string | undefined;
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
