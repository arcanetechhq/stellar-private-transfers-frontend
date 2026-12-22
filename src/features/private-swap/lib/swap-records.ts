import type { SwapRecord } from "../model/swap-types";

const STORAGE_PREFIX = "arcane.private-swap.";

function storageKey(walletPublicKey: string, id: string): string {
  return `${STORAGE_PREFIX}${walletPublicKey}.${id}`;
}

export function saveSwapRecord(
  walletPublicKey: string,
  record: SwapRecord,
): void {
  localStorage.setItem(
    storageKey(walletPublicKey, record.id),
    JSON.stringify(record),
  );
}

export function loadSwapRecord(
  walletPublicKey: string,
  id: string,
): SwapRecord | undefined {
  const raw = localStorage.getItem(storageKey(walletPublicKey, id));
  return raw ? (JSON.parse(raw) as SwapRecord) : undefined;
}
