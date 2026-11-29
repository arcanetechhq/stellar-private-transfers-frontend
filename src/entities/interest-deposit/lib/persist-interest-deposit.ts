import type { SavedInterestDeposit } from "../model/interest-deposit";

function storageKey(publicKey: string): string {
  return `stellar-payment-interest-deposit-v1:${publicKey}`;
}

function hasMarket(record: Partial<SavedInterestDeposit>): boolean {
  if (record.protocolId === "xccy") {
    return typeof record.marketId === "string";
  }
  return typeof record.blendPool === "string";
}

function isSavedInterestDeposit(value: unknown): value is SavedInterestDeposit {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Partial<SavedInterestDeposit>;
  return (
    typeof record.assetId === "string" &&
    typeof record.chainIndex === "number" &&
    typeof record.account === "string" &&
    hasMarket(record) &&
    typeof record.reserve === "string" &&
    typeof record.underlying === "number"
  );
}

export function loadInterestDeposits(
  publicKey: string,
): SavedInterestDeposit[] | undefined {
  try {
    const raw = localStorage.getItem(storageKey(publicKey));
    if (!raw) {
      return undefined;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return undefined;
    }
    return parsed.filter((item) => isSavedInterestDeposit(item));
  } catch {
    return undefined;
  }
}

export function saveInterestDeposits(
  publicKey: string,
  items: SavedInterestDeposit[],
): void {
  try {
    localStorage.setItem(storageKey(publicKey), JSON.stringify(items));
  } catch {
    return;
  }
}
