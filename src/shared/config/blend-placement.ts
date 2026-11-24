import { normalizeSorobanContractId } from "@/shared/stellar/normalize-soroban-contract-id";

export type BlendPair = {
  assetId: string;
  blendPool: string;
  reserve: string;
};

export function blendAdapterContractId(): string {
  return normalizeSorobanContractId(readRequiredEnvironment(readAdapterEnvironment()));
}

export function blendRelayAccount(): string {
  return readRequiredEnvironment(readRelayEnvironment());
}

type AnnualPercents = Record<string, string>;

export function blendAnnualPercent(assetId: string): string | undefined {
  const percents = readAnnualPercents();
  const percent = percents[assetId];
  if (!percent || percent.trim().length === 0) {
    return undefined;
  }
  return percent.trim();
}

export function blendPairs(): BlendPair[] {
  return readPairs();
}

export function blendPairsForAsset(assetId: string): BlendPair[] {
  return blendPairs().filter((pair) => pair.assetId === assetId);
}

function readAnnualPercents(): AnnualPercents {
  const parsed = readEnvironmentJson(
    import.meta.env.VITE_BLEND_ANNUAL_PERCENTS as string | undefined,
  );
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  const percents: AnnualPercents = {};
  for (const [assetId, percent] of Object.entries(parsed)) {
    if (typeof percent === "string") {
      percents[assetId] = percent;
    }
  }
  return percents;
}

function readPairs(): BlendPair[] {
  const parsed = readEnvironmentJson(
    import.meta.env.VITE_BLEND_PAIRS as string | undefined,
  );
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(isBlendPair);
}

function isBlendPair(value: unknown): value is BlendPair {
  if (!value || typeof value !== "object") {
    return false;
  }
  const pair = value as Partial<BlendPair>;
  return (
    typeof pair.assetId === "string" &&
    typeof pair.blendPool === "string" &&
    typeof pair.reserve === "string"
  );
}

function readAdapterEnvironment(): string | undefined {
  return import.meta.env.VITE_BLEND_ADAPTER as string | undefined;
}

function readRelayEnvironment(): string | undefined {
  return import.meta.env.VITE_RELAYER_PUBLIC_KEY as string | undefined;
}

function readRequiredEnvironment(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    throw new Error("Blend placement is not configured.");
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
